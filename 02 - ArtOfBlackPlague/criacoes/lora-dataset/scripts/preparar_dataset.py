import json
import unicodedata
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

SRC_ROOT = Path(r"C:\Users\marcu\Downloads\Flash Sheets-20261127T193338Z-1-001\Flash Sheets")
DST_ROOT = Path(r"C:\Users\marcu\Raven\02 - ArtOfBlackPlague\criacoes\lora-dataset")
DIR_CORE = DST_ROOT / "01_gravura_pronto"
DIR_PAPER = DST_ROOT / "02_revisar_fotos_papel"
DIR_BIOMECH = DST_ROOT / "03_fora_do_nucleo" / "biomecanico_escuro"
DIR_OTHER = DST_ROOT / "03_fora_do_nucleo" / "cute_e_texto"
SCRATCH_DIR = Path(r"C:\Users\marcu\.gemini\antigravity\brain\d2e3bc05-c631-46b6-ba56-7e30da62a392\scratch")

TRIGGER_CORE = "blackplague_gravura"
TRIGGER_BIOMECH = "blackplague_biomech"

for d in (DIR_CORE, DIR_PAPER, DIR_BIOMECH, DIR_OTHER, SCRATCH_DIR):
    d.mkdir(parents=True, exist_ok=True)


def load_rgb_white_bg(path: Path) -> np.ndarray:
    with Image.open(path) as im:
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
            im = Image.alpha_composite(bg, im).convert("RGB")
        else:
            im = im.convert("RGB")
        return np.array(im)


def remove_border_gray_bg(rgb: np.ndarray, tol: int = 14) -> np.ndarray:
    """Flood-fill uniform light-gray canvas connected to image borders to pure white (255)."""
    out = rgb.copy()
    h, w = out.shape[:2]
    gray = cv2.cvtColor(out, cv2.COLOR_RGB2GRAY)
    # Sample corner median brightness
    corners = [gray[5, 5], gray[5, w - 6], gray[h - 6, 5], gray[h - 6, w - 6]]
    bg_val = int(np.median(corners))
    if bg_val >= 252 or bg_val < 180:
        return out
    # Flood fill from all 4 corners
    ff_mask = np.zeros((h + 2, w + 2), np.uint8)
    work = gray.copy()
    for sx, sy in [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]:
        if abs(int(work[sy, sx]) - bg_val) <= tol:
            cv2.floodFill(work, ff_mask, (sx, sy), 255, loDiff=tol, upDiff=tol, flags=cv2.FLOODFILL_MASK_ONLY)
    bg_region = ff_mask[1:-1, 1:-1] > 0
    out[bg_region] = 255
    return out


def save_padded_on_white(
    rgb: np.ndarray,
    mask: np.ndarray | None,
    out_path: Path,
    pad_ratio: float = 0.06,
    bg_whiten_thresh: int | None = None,
    max_side: int = 2048,
) -> tuple[int, int]:
    """Crop tightly around mask (or non-white ink), pad nicely on pure white, save PNG."""
    if mask is not None:
        ys, xs = np.where(mask > 0)
        if len(xs) == 0:
            raise ValueError(f"Empty mask for {out_path.name}")
        x0, x1 = int(xs.min()), int(xs.max()) + 1
        y0, y1 = int(ys.min()), int(ys.max()) + 1
        crop = rgb[y0:y1, x0:x1].copy()
        crop_mask = mask[y0:y1, x0:x1]
        crop[crop_mask == 0] = 255
    else:
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        ink = gray < 245
        ys, xs = np.where(ink)
        if len(xs) == 0:
            crop = rgb.copy()
        else:
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            y0, y1 = int(ys.min()), int(ys.max()) + 1
            crop = rgb[y0:y1, x0:x1].copy()

    if bg_whiten_thresh is not None:
        gray_c = cv2.cvtColor(crop, cv2.COLOR_RGB2GRAY)
        crop[gray_c >= bg_whiten_thresh] = 255

    ch, cw = crop.shape[:2]
    pad = max(24, int(max(ch, cw) * pad_ratio))
    canvas = np.full((ch + 2 * pad, cw + 2 * pad, 3), 255, dtype=np.uint8)
    canvas[pad : pad + ch, pad : pad + cw] = crop

    im_out = Image.fromarray(canvas)
    if max(im_out.size) > max_side:
        im_out.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    im_out.save(out_path, format="PNG", compress_level=4)
    return im_out.size


def isolate_components(
    rgb: np.ndarray,
    ink_thresh: int = 225,
    dilate_px: int = 28,
    min_w_ratio: float = 0.08,
    min_h_ratio: float = 0.08,
    roi: tuple[float, float, float, float] | None = None,
) -> list[dict]:
    """Return isolated connected-component pieces with clean masks (no neighbor bleed)."""
    h, w = rgb.shape[:2]
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    ink = (gray < ink_thresh).astype(np.uint8) * 255

    if roi is not None:
        rx0, ry0, rx1, ry1 = roi
        roi_mask = np.zeros_like(ink)
        roi_mask[int(ry0 * h) : int(ry1 * h), int(rx0 * w) : int(rx1 * w)] = 255
        ink = cv2.bitwise_and(ink, roi_mask)

    k = max(3, dilate_px)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    dil = cv2.dilate(ink, kernel, iterations=1)
    num, labels, stats, centroids = cv2.connectedComponentsWithStats(dil)

    edge_kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    pieces = []
    for i in range(1, num):
        x, y, bw, bh, _ = stats[i]
        if bw < w * min_w_ratio or bh < h * min_h_ratio:
            continue
        comp_dil = (labels == i).astype(np.uint8) * 255
        comp_ink = cv2.bitwise_and(ink, comp_dil)
        comp_mask = cv2.dilate(comp_ink, edge_kernel, iterations=1)
        contours, _ = cv2.findContours(comp_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        filled = np.zeros_like(comp_mask)
        cv2.drawContours(filled, contours, -1, 255, thickness=cv2.FILLED)
        pieces.append(
            {
                "bbox": (x, y, x + bw, y + bh),
                "cx": float(centroids[i][0]) / w,
                "cy": float(centroids[i][1]) / h,
                "mask": filled,
            }
        )
    pieces.sort(key=lambda p: (round(p["cy"] * 3), p["cx"]))
    return pieces


def clean_paper_photo(rgb: np.ndarray) -> np.ndarray:
    """Detect white paper sheet on dark background, deskew/perspective-warp, normalize white paper."""
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    blur = cv2.GaussianBlur(gray, (9, 9), 0)
    _, paper_bin = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(paper_bin, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return rgb
    largest = max(contours, key=cv2.contourArea)
    peri = cv2.arcLength(largest, True)
    approx = cv2.approxPolyDP(largest, 0.02 * peri, True)

    if len(approx) == 4:
        pts = approx.reshape(4, 2).astype(np.float32)
        s = pts.sum(axis=1)
        diff = np.diff(pts, axis=1).reshape(-1)
        ordered = np.array(
            [
                pts[np.argmin(s)],
                pts[np.argmin(diff)],
                pts[np.argmax(s)],
                pts[np.argmax(diff)],
            ],
            dtype=np.float32,
        )
        wt = np.linalg.norm(ordered[1] - ordered[0])
        wb = np.linalg.norm(ordered[2] - ordered[3])
        hl = np.linalg.norm(ordered[3] - ordered[0])
        hr = np.linalg.norm(ordered[2] - ordered[1])
        out_w = int(max(wt, wb))
        out_h = int(max(hl, hr))
        dst = np.array(
            [[0, 0], [out_w - 1, 0], [out_w - 1, out_h - 1], [0, out_h - 1]],
            dtype=np.float32,
        )
        M = cv2.getPerspectiveTransform(ordered, dst)
        warped = cv2.warpPerspective(rgb, M, (out_w, out_h))
        mx, my = int(out_w * 0.025), int(out_h * 0.025)
        warped = warped[my : out_h - my, mx : out_w - mx]
    else:
        x, y, bw, bh = cv2.boundingRect(largest)
        warped = rgb[y : y + bh, x : x + bw]

    g = cv2.cvtColor(warped, cv2.COLOR_RGB2GRAY).astype(np.float32)
    bg = cv2.GaussianBlur(g, (0, 0), sigmaX=45, sigmaY=45)
    norm = np.clip((g / np.maximum(bg, 1.0)) * 255.0, 0, 255).astype(np.uint8)
    norm = np.clip((norm.astype(np.float32) - 35.0) * (255.0 / 195.0), 0, 255).astype(np.uint8)
    return cv2.cvtColor(norm, cv2.COLOR_GRAY2RGB)


def crop_biomech_frame(rgb: np.ndarray) -> np.ndarray:
    """Precisely crop the vertical white-framed biomechanical canvas inside 09.jpg using brightness profiles."""
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    h, w = gray.shape
    # Sample middle horizontal band (25%..75% height) to find exact left/right edges of the bright canvas
    col_profile = gray[int(h * 0.25) : int(h * 0.75), :].mean(axis=0)
    bright_cols = np.where(col_profile > 55)[0]
    x0, x1 = int(bright_cols.min()), int(bright_cols.max())
    # Sample inside [x0..x1] to find exact top/bottom edges
    row_profile = gray[:, x0 + 20 : x1 - 20].mean(axis=1)
    bright_rows = np.where(row_profile > 55)[0]
    y0, y1 = int(bright_rows.min()), int(bright_rows.max())
    # Slight 6px inward trim to remove thin dark frame border
    return rgb[y0 + 6 : y1 - 6, x0 + 6 : x1 - 6]


def write_caption(img_path: Path, category: str, subject: str) -> str:
    if category in ("core", "review_paper"):
        caption = (
            f"{TRIGGER_CORE}, black and white dark art tattoo flash illustration on pure white background, "
            f"{subject}, dry directional engraving hatching and cross-hatching shading, "
            f"organic hand-drawn ink linework, high contrast woodcut blackwork style, monochrome, no color"
        )
    elif category == "biomech":
        caption = (
            f"{TRIGGER_BIOMECH}, dark monochrome biomechanical horror illustration, "
            f"{subject}, dense organic sinew and ribbed ink hatching, high contrast dark surrealism, no color"
        )
    else:
        return ""
    cap_path = img_path.with_suffix(".txt")
    cap_path.write_text(caption + "\n", encoding="utf-8")
    return caption


def find_file(files: list[Path], rel_ascii_match: str) -> Path:
    def norm(s: str) -> str:
        return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii").lower()

    target = norm(rel_ascii_match)
    for f in files:
        if norm(str(f.relative_to(SRC_ROOT))) == target:
            return f
    raise FileNotFoundError(f"Could not find {rel_ascii_match}")


def main():
    files = sorted([p for p in SRC_ROOT.rglob("*") if p.is_file()])
    manifest = []

    def record(out_path: Path, source: Path, category: str, size: tuple[int, int], desc: str):
        caption = write_caption(out_path, category, desc)
        manifest.append(
            {
                "file": str(out_path.relative_to(DST_ROOT)).replace("\\", "/"),
                "caption_file": str(out_path.with_suffix(".txt").relative_to(DST_ROOT)).replace("\\", "/") if caption else None,
                "category": category,
                "source": str(source.relative_to(SRC_ROOT)).replace("\\", "/"),
                "width": size[0],
                "height": size[1],
                "subject": desc,
            }
        )
        print(f"OK [{category:12s}] {out_path.name} ({size[0]}x{size[1]}) <- {source.name}")

    # =========================================================================
    # A. SINGLE-PIECE CLEAN CORE ENGRAVING ARTWORKS
    # =========================================================================
    singles = [
        ("2.jpg", "bp_01_morte_e_mulher.png", True, 246, "grim reaper dark cloaked figure embracing pale nude woman with flowing black hair"),
        ("Ilustracao_Sem_Titulo (9).png", "bp_02_retrato_punk_expressivo.png", False, 245, "expressive macabre portrait of screaming punk man wearing vest with pins and chains"),
        ("Ilustracao_Sem_Titulo(1).png", "bp_03_bode_ritualistico.png", True, 246, "ritualistic horned goat skull wrapped in branches leather straps and talismans"),
        ("Ilustracao_Sem_Titulo(15).png", "bp_04_chatterer_hellraiser.png", False, 245, "horrific cenobite bust with stretched scarred skin bared teeth and split armored ribcage dripping black ink"),
        ("Ilustracao_Sem_Titulo.png", "bp_05_espantalho_caveira_milho.png", True, 246, "macabre scarecrow skull wearing tattered witch hat with corn husks and hangman noose"),
        ("IMG-20251011-WA0035.jpg", "bp_06_espectro_encapuzado.png", False, 242, "gaunt skeletal hooded specter in tattered robes with clawed hands"),
        ("IMG-20251011-WA0037.jpg", "bp_07_coruja_gravura.png", False, 242, "dark barn owl with dense ruffled feathers and sharp curved talons"),
        ("IMG-20251104-WA0030.jpg", "bp_08_dracula_caixao.png", False, 242, "nosferatu vampire standing inside ornate coffin above winged horned skull crest"),
    ]
    for src_name, dst_name, flood_gray, whiten, desc in singles:
        fp = find_file(files, src_name)
        rgb = load_rgb_white_bg(fp)
        if flood_gray:
            rgb = remove_border_gray_bg(rgb, tol=14)
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        ink = (gray < whiten).astype(np.uint8) * 255
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
        mask = cv2.dilate(ink, k, iterations=1)
        out = DIR_CORE / dst_name
        sz = save_padded_on_white(rgb, mask, out, bg_whiten_thresh=whiten)
        record(out, fp, "core", sz, desc)

    # #16 Vampire Queen (IMG_4680.jpeg) — remove subtle gray background watermark ghosts
    fp_vq = find_file(files, "IMG_4680.jpeg")
    rgb_vq = load_rgb_white_bg(fp_vq)
    pieces_vq = isolate_components(rgb_vq, ink_thresh=205, dilate_px=35, min_w_ratio=0.35, min_h_ratio=0.50)
    out_vq = DIR_CORE / "bp_09_rainha_vampira.png"
    sz = save_padded_on_white(rgb_vq, pieces_vq[0]["mask"], out_vq, bg_whiten_thresh=228)
    record(out_vq, fp_vq, "core", sz, "crowned vampire queen portrait with hollow black eyes fangs hoop earrings and triple skull necklace")

    # =========================================================================
    # B. MULTI-PIECE SHEETS -> ISOLATED INDIVIDUAL PIECES
    # =========================================================================

    # #04 Ilustracao_Sem_Titulo(1).jpg -> haunted mirror + succubus on lantern
    fp = find_file(files, "Ilustracao_Sem_Titulo(1).jpg")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=220, dilate_px=20, min_w_ratio=0.20, min_h_ratio=0.30)
    pcs.sort(key=lambda p: p["cx"])
    for p, dst_name, desc in zip(
        pcs,
        ["bp_10_espelho_assombrado.png", "bp_11_succubus_lampiao.png"],
        [
            "ornate gothic hand mirror showing screaming trapped ghostly face inside",
            "horned winged demon woman succubus perched atop gothic hanging lantern",
        ],
    ):
        out = DIR_CORE / dst_name
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=240)
        record(out, fp, "core", sz, desc)

    # #07 Ilustracao_Sem_Titulo.jpg -> floating woman in black ink smoke + spiked flail & armored skull
    fp = find_file(files, "Ilustracao_Sem_Titulo.jpg")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=220, dilate_px=24, min_w_ratio=0.20, min_h_ratio=0.30)
    pcs.sort(key=lambda p: p["cx"])
    for p, dst_name, desc in zip(
        pcs,
        ["bp_12_mulher_tinta_flutuante.png", "bp_13_maca_medieval_caveira.png"],
        [
            "ethereal woman floating inside dark billowing black ink cloud with botanical stems",
            "medieval spiked morningstar flail wrapped around screaming chainmail knight skull",
        ],
    ):
        out = DIR_CORE / dst_name
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=240)
        record(out, fp, "core", sz, desc)

    # #17 SMALL/Ilustracao_Sem_Titulo(1).png -> heart of skulls, thorny wolf (core), matchstick (other)
    fp = find_file(files, r"SMALL\Ilustracao_Sem_Titulo(1).png")
    rgb = load_rgb_white_bg(fp)
    pcs_heart = isolate_components(rgb, ink_thresh=220, dilate_px=20, min_w_ratio=0.25, min_h_ratio=0.20, roi=(0.0, 0.0, 0.78, 0.50))
    pcs_wolf = isolate_components(rgb, ink_thresh=220, dilate_px=20, min_w_ratio=0.25, min_h_ratio=0.20, roi=(0.0, 0.45, 0.78, 1.0))
    pcs_match = isolate_components(rgb, ink_thresh=220, dilate_px=30, min_w_ratio=0.06, min_h_ratio=0.20, roi=(0.68, 0.25, 1.0, 0.80))
    if pcs_heart:
        out = DIR_CORE / "bp_14_coracao_caveiras.png"
        sz = save_padded_on_white(rgb, pcs_heart[0]["mask"], out, bg_whiten_thresh=245)
        record(out, fp, "core", sz, "dripping black heart filled with detailed tangled human skulls")
    if pcs_wolf:
        out = DIR_CORE / "bp_15_lobo_espinhos.png"
        sz = save_padded_on_white(rgb, pcs_wolf[0]["mask"], out, bg_whiten_thresh=245)
        record(out, fp, "core", sz, "snarling wolf head framed by jagged crown of black thorns")
    if pcs_match:
        out = DIR_OTHER / "other_01_fosforo_fumaca.png"
        sz = save_padded_on_white(rgb, pcs_match[0]["mask"], out, bg_whiten_thresh=245)
        record(out, fp, "other", sz, "burning matchstick with curling ink smoke")

    # #18 SMALL/Ilustracao_Sem_Titulo(2).png -> twin eye creatures, eclipse hands (core), text hearts (other)
    fp = find_file(files, r"SMALL\Ilustracao_Sem_Titulo(2).png")
    rgb = load_rgb_white_bg(fp)
    pcs_eyes = isolate_components(rgb, ink_thresh=220, dilate_px=24, min_w_ratio=0.15, min_h_ratio=0.15, roi=(0.15, 0.0, 0.85, 0.34))
    pcs_hands = isolate_components(rgb, ink_thresh=220, dilate_px=26, min_w_ratio=0.25, min_h_ratio=0.12, roi=(0.05, 0.31, 0.95, 0.67))
    pcs_txt = isolate_components(rgb, ink_thresh=220, dilate_px=55, min_w_ratio=0.20, min_h_ratio=0.15, roi=(0.05, 0.66, 0.95, 1.0))
    if pcs_eyes:
        comb_mask = np.zeros(rgb.shape[:2], dtype=np.uint8)
        for p in pcs_eyes:
            comb_mask = cv2.bitwise_or(comb_mask, p["mask"])
        out = DIR_CORE / "bp_16_criaturas_olhos_gemeos.png"
        sz = save_padded_on_white(rgb, comb_mask, out, bg_whiten_thresh=245)
        record(out, fp, "core", sz, "surreal pair of organic avocado-shaped eyeball creatures with thin insect legs")
    if pcs_hands:
        comb_mask = np.zeros(rgb.shape[:2], dtype=np.uint8)
        for p in pcs_hands:
            comb_mask = cv2.bitwise_or(comb_mask, p["mask"])
        out = DIR_CORE / "bp_17_maos_eclipse_sangrando.png"
        sz = save_padded_on_white(rgb, comb_mask, out, bg_whiten_thresh=245)
        record(out, fp, "core", sz, "pair of hands cradling bleeding cracked dark sphere and radiating eclipse orb")
    for idx_t, p in enumerate(sorted(pcs_txt, key=lambda x: x["cx"]), start=1):
        out = DIR_OTHER / f"other_02_coracao_texto_{idx_t}.png"
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=245)
        record(out, fp, "other", sz, "heart with thorns and lettering text")

    # #19 SMALL/Ilustracao_Sem_Titulo(3).png -> winged heart, faceless cowboy, framed plague doctor (core), astronaut cat (other)
    fp = find_file(files, r"SMALL\Ilustracao_Sem_Titulo(3).png")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=220, dilate_px=20, min_w_ratio=0.15, min_h_ratio=0.15)
    for p in pcs:
        cx, cy = p["cx"], p["cy"]
        if cy < 0.5 and cx < 0.65:
            out = DIR_CORE / "bp_18_coracao_alado.png"
            cat, desc = "core", "anatomical human heart with heavy bat-like demon wings"
        elif cy < 0.5 and cx >= 0.65:
            out = DIR_OTHER / "other_03_gato_astronauta.png"
            cat, desc = "other", "cute tiny cat inside astronaut spacesuit"
        elif cy >= 0.5 and cx < 0.45:
            out = DIR_CORE / "bp_19_cowboy_sem_rosto.png"
            cat, desc = "core", "eerie faceless cowboy specter with hollow black void face and dripping tattered hat"
        else:
            out = DIR_CORE / "bp_20_medico_peste_moldura.png"
            cat, desc = "core", "plague doctor profile portrait inside ornate oval gothic frame"
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=245)
        record(out, fp, cat, sz, desc)

    # #20 SMALL/Ilustracao_Sem_Titulo(4).png -> crescent bat, horned moth, draped ghost (all 3 core)
    fp = find_file(files, r"SMALL\Ilustracao_Sem_Titulo(4).png")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=220, dilate_px=20, min_w_ratio=0.20, min_h_ratio=0.20)
    for p in pcs:
        cx, cy = p["cx"], p["cy"]
        if cy < 0.48:
            out = DIR_CORE / "bp_21_morcego_lua.png"
            desc = "snarling winged bat framed by solid black crescent moon"
        elif cx > 0.62:
            out = DIR_CORE / "bp_22_fantasma_manto.png"
            desc = "floating shadowy ghost figure draped in heavily hatched flowing shroud"
        else:
            out = DIR_CORE / "bp_23_mariposa_chifres.png"
            desc = "dark horned moth with intricate hatched wings and skull thorax"
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=245)
        record(out, fp, "core", sz, desc)

    # #21 SMALL/Ilustracao_Sem_Titulo.png -> cracked bleeding wine glass (core), cats (other)
    fp = find_file(files, r"SMALL\Ilustracao_Sem_Titulo.png")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=220, dilate_px=24, min_w_ratio=0.10, min_h_ratio=0.12)
    other_cat_idx = 0
    for p in pcs:
        cx, cy = p["cx"], p["cy"]
        if cy < 0.45 and cx < 0.45:
            out = DIR_CORE / "bp_24_taca_quebrada_tinta.png"
            sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=245)
            record(out, fp, "core", sz, "cracked wine glass overflowing with dripping black ink")
        else:
            other_cat_idx += 1
            out = DIR_OTHER / f"other_04_gatos_flash_{other_cat_idx}.png"
            sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=245)
            record(out, fp, "other", sz, "stylized dark or cute cat flash illustration")

    # #22 SMALL/IMG_4670.JPG -> spider-woman horror creature (bottom-left) + helmeted skull pierced by saber (top-right)
    # Use a clean diagonal polygon divider so the spider's rightmost leg stays 100% intact with bp_25 and zero bleed enters bp_26
    fp = find_file(files, r"SMALL\IMG_4670.JPG")
    rgb = load_rgb_white_bg(fp)
    h22, w22 = rgb.shape[:2]
    gray22 = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    ink22 = (gray22 < 228).astype(np.uint8) * 255
    ink22[: int(0.05 * h22), :] = 0
    ink22[int(0.95 * h22) :, :] = 0
    ink22[:, : int(0.06 * w22)] = 0
    ink22[:, int(0.96 * w22) :] = 0
    # Diagonal boundary from (0.45*w, 0.25*h) -> (0.56*w, 0.56*h) -> (0.60*w, h)
    poly_spider = np.array(
        [
            [0, int(0.25 * h22)],
            [int(0.45 * w22), int(0.25 * h22)],
            [int(0.56 * w22), int(0.56 * h22)],
            [int(0.60 * w22), h22],
            [0, h22],
        ],
        dtype=np.int32,
    )
    mask_spider_zone = np.zeros((h22, w22), dtype=np.uint8)
    cv2.fillPoly(mask_spider_zone, [poly_spider], 255)
    mask_skull_zone = cv2.bitwise_not(mask_spider_zone)

    def _largest_blob(bin_mask: np.ndarray, merge_k: int = 55) -> np.ndarray:
        km = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (merge_k, merge_k))
        dil = cv2.dilate(bin_mask, km, iterations=1)
        _, lbls, st, _ = cv2.connectedComponentsWithStats(dil)
        best = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        return cv2.bitwise_and(bin_mask, (lbls == best).astype(np.uint8) * 255)

    k_soft = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    m_sp = _largest_blob(cv2.dilate(cv2.bitwise_and(ink22, mask_spider_zone), k_soft, iterations=1))
    m_sk = _largest_blob(cv2.dilate(cv2.bitwise_and(ink22, mask_skull_zone), k_soft, iterations=1))

    out = DIR_CORE / "bp_25_cabeca_aranha_horror.png"
    sz = save_padded_on_white(rgb, m_sp, out, bg_whiten_thresh=238)
    record(out, fp, "core", sz, "grotesque horror spider-woman creature with severed upper torso sprouting long jagged spider legs and trailing organic tendrils")

    out = DIR_CORE / "bp_26_caveira_capacete_espada.png"
    sz = save_padded_on_white(rgb, m_sk, out, bg_whiten_thresh=238)
    record(out, fp, "core", sz, "cracked military helmeted skull pierced vertically by antique saber sword")

    # #23 SMALL/IMG_4723.JPG -> demon baker, Baphomet, leaping goblin (3 core pieces)
    fp = find_file(files, r"SMALL\IMG_4723.JPG")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=195, dilate_px=22, min_w_ratio=0.18, min_h_ratio=0.25)
    pcs.sort(key=lambda p: p["cx"])
    for p, dst_name, desc in zip(
        pcs,
        ["bp_27_demonio_padeiro.png", "bp_28_baphomet_gravura.png", "bp_29_goblin_saltando.png"],
        [
            "emaciated horned demon wearing chef hat holding rolling pin and bread loaf in medieval woodcut style",
            "seated winged horned baphomet goat deity with pentagram forehead and caduceus torso",
            "snarling leaping medieval goblin imp with pointed hood and clawed hands",
        ],
    ):
        out = DIR_CORE / dst_name
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=222)
        record(out, fp, "core", sz, desc)

    # #24 SMALL/IMG_4728.JPG -> haunted ventriloquist dummy + hatched velociraptor
    fp = find_file(files, r"SMALL\IMG_4728.JPG")
    rgb = load_rgb_white_bg(fp)
    pcs = isolate_components(rgb, ink_thresh=215, dilate_px=12, min_w_ratio=0.22, min_h_ratio=0.40, roi=(0.04, 0.0, 1.0, 1.0))
    pcs.sort(key=lambda p: p["cx"])
    for p, dst_name, desc in zip(
        pcs,
        ["bp_30_boneco_ventriloquo.png", "bp_31_velociraptor_gravura.png"],
        [
            "eerie haunted ventriloquist dummy sitting stiffly in wooden chair wearing dark suit",
            "snarling prehistoric velociraptor dinosaur rendered in dense woodcut hatching",
        ],
    ):
        out = DIR_CORE / dst_name
        sz = save_padded_on_white(rgb, p["mask"], out, bg_whiten_thresh=235)
        record(out, fp, "core", sz, desc)

    # =========================================================================
    # C. PAPER PHOTOS (.webp) -> DESKEWED + WHITENED FOR REVIEW
    # =========================================================================
    paper_photos = [
        ("IMG_20250908_195227_098.webp", "rev_01_bode_cruz_invertida.png", "dark horned goat head with cross engraved on forehead and shaggy black fur"),
        ("IMG_20250908_195331_049.webp", "rev_02_espantalho_caveira_papel.png", "grinning tattered scarecrow skull wearing pointed witch hat and shredded straw collar"),
        ("IMG_20250908_195347_376.webp", "rev_03_bobo_da_corte_sol.png", "macabre medieval court jester dancing while holding sun-headed staff"),
        ("IMG_20250908_195837_876.webp", "rev_04_medico_da_peste_papel.png", "floating gaunt plague doctor in tattered cloak with exposed ribcage and clawed hands"),
    ]
    for src_name, dst_name, desc in paper_photos:
        fp = find_file(files, src_name)
        rgb = load_rgb_white_bg(fp)
        cleaned = clean_paper_photo(rgb)
        pcs = isolate_components(cleaned, ink_thresh=205, dilate_px=25, min_w_ratio=0.25, min_h_ratio=0.30)
        out = DIR_PAPER / dst_name
        if pcs:
            comb = np.zeros(cleaned.shape[:2], dtype=np.uint8)
            for p in pcs:
                comb = cv2.bitwise_or(comb, p["mask"])
            sz = save_padded_on_white(cleaned, comb, out, bg_whiten_thresh=232)
        else:
            sz = save_padded_on_white(cleaned, None, out, bg_whiten_thresh=232)
        record(out, fp, "review_paper", sz, desc)

    # =========================================================================
    # D. BIOMECHANICAL DARK PANEL (09.jpg) -> SEPARATE STYLE FOLDER
    # =========================================================================
    fp_bio = find_file(files, "09.jpg")
    rgb_bio = load_rgb_white_bg(fp_bio)
    cropped_bio = crop_biomech_frame(rgb_bio)
    im_bio = Image.fromarray(cropped_bio)
    if max(im_bio.size) > 2048:
        im_bio.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
    out_bio = DIR_BIOMECH / "bio_01_entidade_biomecanica_craneo.png"
    im_bio.save(out_bio, format="PNG", compress_level=4)
    record(out_bio, fp_bio, "biomech", im_bio.size, "dark biomechanical horned skull entity intertwined with sinewy ribbed tendrils and embedded eyes")

    # Save manifest JSON
    manifest_path = DST_ROOT / "dataset_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDONE! Total extracted items: {len(manifest)}")
    for cat in ("core", "review_paper", "biomech", "other"):
        cnt = sum(1 for m in manifest if m["category"] == cat)
        print(f"  - {cat}: {cnt}")

    # Build targeted verification contact sheet of the newly fixed items + full overview
    fixed_names = {
        "bp_01_morte_e_mulher.png",
        "bp_03_bode_ritualistico.png",
        "bp_05_espantalho_caveira_milho.png",
        "bp_25_cabeca_aranha_horror.png",
        "bp_26_caveira_capacete_espada.png",
        "bio_01_entidade_biomecanica_craneo.png",
    }
    fixed_items = [m for m in manifest if Path(m["file"]).name in fixed_names]
    cell_w, cell_h, label_h = 400, 400, 38
    cols, rows = 3, 2
    sheet = Image.new("RGB", (cols * cell_w, rows * (cell_h + label_h)), (210, 210, 218))
    draw = ImageDraw.Draw(sheet)
    for i, item in enumerate(fixed_items):
        r, c = divmod(i, cols)
        x0, y0 = c * cell_w, r * (cell_h + label_h)
        fp = DST_ROOT / item["file"]
        with Image.open(fp) as im:
            im = im.convert("RGB")
            im.thumbnail((cell_w - 16, cell_h - 16), Image.Resampling.LANCZOS)
            px = x0 + (cell_w - im.width) // 2
            py = y0 + (cell_h - im.height) // 2
            sheet.paste(im, (px, py))
        tag = f"{Path(item['file']).stem} ({item['width']}x{item['height']})"
        draw.rectangle([x0, y0 + cell_h, x0 + cell_w, y0 + cell_h + label_h], fill=(22, 22, 26))
        draw.text((x0 + 8, y0 + cell_h + 10), tag, fill=(240, 240, 240))
    p_fix = SCRATCH_DIR / "verify_fixed_6.jpg"
    sheet.save(p_fix, quality=92)
    print("VERIFY_FIXED:", p_fix)


if __name__ == "__main__":
    main()
