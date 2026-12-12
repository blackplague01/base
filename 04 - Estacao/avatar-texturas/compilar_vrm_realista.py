import io
import json
import struct
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

SRC_VRM = Path(r"C:\Users\marcu\Raven\04 - Estacao\consola\public\assets\raven_oficial.vrm")
SRC_TEX_DIR = Path(r"C:\Users\marcu\Raven\04 - Estacao\avatar-texturas\raven_oficial")
OUT_ROOT = Path(r"C:\Users\marcu\Raven\04 - Estacao\avatar-texturas\raven_realista_teste")
OUT_TEX_DIR = OUT_ROOT / "texturas"
OUT_VRM = OUT_ROOT / "raven_realista_teste.vrm"

OUT_TEX_DIR.mkdir(parents=True, exist_ok=True)
RNG = np.random.default_rng(42)


def load_rgba(path: Path) -> np.ndarray:
    with Image.open(path) as im:
        return np.array(im.convert("RGBA"), dtype=np.uint8)


def save_rgba(arr: np.ndarray, path: Path) -> bytes:
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")
    buf = io.BytesIO()
    im.save(buf, format="PNG", compress_level=5)
    raw = buf.getvalue()
    path.write_bytes(raw)
    return raw


def multi_scale_grain(h: int, w: int, fine_amp: float = 4.5, mid_amp: float = 3.0) -> np.ndarray:
    fine = RNG.normal(0.0, fine_amp, (h, w))
    mid = cv2.GaussianBlur(RNG.normal(0.0, mid_amp * 2.5, (h, w)).astype(np.float32), (0, 0), 3.0)
    broad = cv2.GaussianBlur(RNG.normal(0.0, mid_amp * 1.5, (h, w)).astype(np.float32), (0, 0), 14.0)
    return (fine + mid + broad).astype(np.float32)


def skin_grade_realistic(rgb_f: np.ndarray, grain_amp: float = 4.2) -> np.ndarray:
    """Shift flat anime peach toward natural pale-gothic porcelain skin with organic micro-pores."""
    h, w = rgb_f.shape[:2]
    # Convert RGB -> HSV to desaturate cartoon orange slightly and cool midtones subtly
    hsv = cv2.cvtColor(np.clip(rgb_f, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    hsv[:, :, 1] *= 0.62  # reduce plastic anime orange saturation
    hsv[:, :, 2] = np.clip(hsv[:, :, 2] * 0.94 + 6.0, 0, 255)
    out = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32)

    # Subtle cool/porcelain balance (slightly less yellow/green, delicate subsurface warmth)
    out[:, :, 0] *= 0.99
    out[:, :, 1] *= 0.965
    out[:, :, 2] *= 0.985

    # Add multi-scale skin pores & subtle tonal variation
    grain = multi_scale_grain(h, w, fine_amp=grain_amp, mid_amp=2.4)
    out[:, :, 0] += grain * 1.05
    out[:, :, 1] += grain * 0.92
    out[:, :, 2] += grain * 0.95
    return np.clip(out, 0, 255)


def enhance_face_skin(rgba: np.ndarray) -> np.ndarray:
    out = rgba.astype(np.float32)
    rgb = out[:, :, :3]
    alpha = out[:, :, 3]
    h, w = rgb.shape[:2]

    # Identify actual lips cleanly: darker pixels inside the lower-center mouth UV band (y: 0.70..0.82)
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    skin_ref_luma = float(np.median(luma[int(h * 0.20) : int(h * 0.40), int(w * 0.30) : int(w * 0.70)]))
    yy, xx = np.mgrid[0:h, 0:w]
    lip_roi = (yy > h * 0.70) & (yy < h * 0.82) & (xx > w * 0.40) & (xx < w * 0.60)
    lip_strength = np.clip((skin_ref_luma - 14.0 - luma) / 38.0, 0.0, 1.0) * lip_roi.astype(np.float32)
    lip_mask = cv2.GaussianBlur(lip_strength, (7, 7), 1.8)

    graded = skin_grade_realistic(rgb, grain_amp=4.0)

    # Enrich lips to realistic deep muted crimson-plum with fine vertical lip texture
    lip_color = graded.copy()
    lip_color[:, :, 0] = lip_color[:, :, 0] * 0.74
    lip_color[:, :, 1] = lip_color[:, :, 1] * 0.38
    lip_color[:, :, 2] = lip_color[:, :, 2] * 0.44
    lip_lines = cv2.GaussianBlur(RNG.normal(0.0, 6.0, (h, w)).astype(np.float32), (1, 7), 0)
    for c in range(3):
        lip_color[:, :, c] = np.clip(lip_color[:, :, c] + lip_lines, 0, 255)

    graded = graded * (1.0 - lip_mask[:, :, None]) + lip_color * lip_mask[:, :, None]

    # Subtle realistic gothic contour hugging the actual eye UV positions (y ~ 0.535, cx ~ 0.355 / 0.645)
    eye_shade = np.zeros((h, w), dtype=np.float32)
    for cx_r in (0.355, 0.645):
        dx = (xx - w * cx_r) / (w * 0.085)
        dy = (yy - h * 0.535) / (h * 0.048)
        d2 = dx * dx + dy * dy
        eye_shade += np.exp(-d2 * 1.9) * 0.09
    eye_shade = np.clip(eye_shade, 0.0, 0.12)
    graded *= 1.0 - eye_shade[:, :, None]

    out[:, :, :3] = np.clip(graded, 0, 255)
    out[:, :, 3] = alpha
    return out.astype(np.uint8)


def enhance_body_skin(rgba: np.ndarray) -> np.ndarray:
    out = rgba.astype(np.float32)
    rgb = out[:, :, :3]
    alpha = out[:, :, 3]
    h, w = rgb.shape[:2]

    # Separate skin pixels (bright warm peach) from dark straps/garters/stockings and beauty mark
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    skin_mask = ((luma > 135) & (rgb[:, :, 0] > rgb[:, :, 2] + 8)).astype(np.float32)
    skin_mask = cv2.GaussianBlur(skin_mask, (9, 9), 2.0)

    # Preserve and sculpt anatomical bust/cleavage/collarbone/waist shadows instead of washing them out
    skin_part = skin_grade_realistic(rgb, grain_amp=3.4)
    # Extract existing warm anatomical shading from the original VRoid body UV (local contrast vs broad skin tone)
    orig_luma = luma
    broad_luma = cv2.GaussianBlur(orig_luma, (0, 0), 85.0)
    anat_shadow = np.clip((broad_luma - orig_luma) / 42.0, 0.0, 1.0) * skin_mask
    # Deepen natural sculptural bust/underbust/waist/pelvic shading with realistic warm-rose subsurface tone
    skin_part[:, :, 0] *= 1.0 - anat_shadow * 0.16
    skin_part[:, :, 1] *= 1.0 - anat_shadow * 0.28
    skin_part[:, :, 2] *= 1.0 - anat_shadow * 0.26

    # Dark cloth/straps/lingerie on body UV: matte leather/fabric micro-grain & rich deep obsidian contrast
    dark_part = rgb * 0.86
    leather_grain = multi_scale_grain(h, w, fine_amp=5.5, mid_amp=2.0)
    for c in range(3):
        dark_part[:, :, c] = np.clip(dark_part[:, :, c] + leather_grain, 0, 255)

    merged = skin_part * skin_mask[:, :, None] + dark_part * (1.0 - skin_mask[:, :, None])
    out[:, :, :3] = np.clip(merged, 0, 255)
    out[:, :, 3] = alpha
    return out.astype(np.uint8)


def enhance_iris(rgba: np.ndarray) -> np.ndarray:
    """Transform flat anime purple iris into realistic fibrous dark-crimson/amethyst iris preserving exact UV discs."""
    out = rgba.astype(np.float32)
    rgb = out[:, :, :3]
    alpha = out[:, :, 3]
    h, w = rgb.shape[:2]

    # Find each eye disc (left half and right half) via alpha > 20
    res_rgb = rgb.copy()
    for x_start, x_end in [(0, w // 2), (w // 2, w)]:
        sub_a = alpha[:, x_start:x_end]
        ys, xs = np.where(sub_a > 20)
        if len(xs) == 0:
            continue
        cx = x_start + float(xs.mean())
        cy = float(ys.mean())
        rad = max(float(xs.max() - xs.min()), float(ys.max() - ys.min())) * 0.5
        if rad < 10:
            continue

        yy, xx = np.mgrid[0:h, x_start:x_end]
        dx = xx - cx
        dy = yy - cy
        r_norm = np.sqrt(dx * dx + dy * dy) / rad
        theta = np.arctan2(dy, dx)

        # Radial stroma fibers (sum of multi-frequency angular waves + noise)
        n_ang = 720
        ang_noise = cv2.GaussianBlur(RNG.normal(0.0, 1.0, (1, n_ang)).astype(np.float32), (1, 5), 0)[0]
        ang_idx = ((theta + np.pi) / (2 * np.pi) * (n_ang - 1)).astype(np.int32)
        fibers = ang_noise[ang_idx]
        fine_fibers = np.sin(theta * 47.0 + r_norm * 5.0) * 0.35 + np.cos(theta * 89.0 - r_norm * 3.0) * 0.25
        stroma = np.clip(0.55 + 0.28 * fibers + 0.22 * fine_fibers, 0.1, 1.0)

        # Realistic dark crimson-violet / nocturnal wine iris palette
        # Deep dark limbal ring near r_norm ~ 0.85..1.0, rich fibrous iris 0.35..0.85, dark pupil < 0.34
        limbal = np.clip((r_norm - 0.78) / 0.20, 0.0, 1.0)
        pupil = np.clip((0.36 - r_norm) / 0.08, 0.0, 1.0)
        inner_glow = np.exp(-((r_norm - 0.48) / 0.16) ** 2)

        ir = (88.0 + 78.0 * inner_glow) * stroma * (1.0 - 0.72 * limbal) * (1.0 - 0.94 * pupil)
        ig = (18.0 + 22.0 * inner_glow) * stroma * (1.0 - 0.75 * limbal) * (1.0 - 0.95 * pupil)
        ib = (58.0 + 52.0 * inner_glow) * stroma * (1.0 - 0.68 * limbal) * (1.0 - 0.94 * pupil)

        # Subtle upper eyelid shadow gradient
        top_shadow = np.clip((dy / rad + 0.55) / 0.95, 0.42, 1.0)
        sub_rgb = np.stack([ir * top_shadow, ig * top_shadow, ib * top_shadow], axis=-1)

        mask = (sub_a > 10).astype(np.float32)[:, :, None]
        res_rgb[:, x_start:x_end, :] = res_rgb[:, x_start:x_end, :] * (1.0 - mask) + np.clip(sub_rgb, 0, 255) * mask

    out[:, :, :3] = res_rgb
    out[:, :, 3] = alpha
    return out.astype(np.uint8)


def enhance_hair(rgba: np.ndarray) -> np.ndarray:
    """Deep realistic raven-black hair with subtle nocturnal plum sheen and fine vertical strand grain."""
    out = rgba.astype(np.float32)
    rgb = out[:, :, :3]
    alpha = out[:, :, 3]
    h, w = rgb.shape[:2]

    # Darken bright anime purple into deep obsidian with subtle nocturnal violet highlight
    hsv = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    hsv[:, :, 1] *= 0.42
    hsv[:, :, 2] = np.clip((hsv[:, :, 2] ** 1.18) * 0.24 + 6.0, 0, 255)
    dark = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32)

    # Fine vertical hair strands (high-frequency in X, stretched smoothly in Y)
    strands_fine = cv2.GaussianBlur(RNG.normal(0.0, 14.0, (h, w)).astype(np.float32), (1, 31), 0)
    strands_med = cv2.GaussianBlur(RNG.normal(0.0, 10.0, (h, w)).astype(np.float32), (3, 61), 0)
    strand_pattern = strands_fine * 0.65 + strands_med * 0.35

    dark[:, :, 0] += strand_pattern * 0.95
    dark[:, :, 1] += strand_pattern * 0.78
    dark[:, :, 2] += strand_pattern * 1.10

    out[:, :, :3] = np.clip(dark, 0, 255)
    out[:, :, 3] = alpha
    return out.astype(np.uint8)


def enhance_cloth(rgba: np.ndarray) -> np.ndarray:
    """Add realistic dark matte-woven fabric / subtle leather micro-texture preserving alpha and silhouette."""
    out = rgba.astype(np.float32)
    rgb = out[:, :, :3]
    alpha = out[:, :, 3]
    h, w = rgb.shape[:2]

    # Subtle woven micro-grid + fine leather grain
    yy, xx = np.mgrid[0:h, 0:w]
    weave = (np.sin(xx * 1.55) * np.sin(yy * 1.55)) * 2.8
    grain = multi_scale_grain(h, w, fine_amp=4.0, mid_amp=1.8)

    # Slightly increase local contrast so folds read more sculpted and realistic
    blur = cv2.GaussianBlur(rgb, (0, 0), 9.0)
    sharpened = rgb + (rgb - blur) * 0.35
    for c in range(3):
        sharpened[:, :, c] = np.clip(sharpened[:, :, c] * 0.92 + weave + grain, 0, 255)

    out[:, :, :3] = sharpened
    out[:, :, 3] = alpha
    return out.astype(np.uint8)


def enhance_dark_makeup(rgba: np.ndarray) -> np.ndarray:
    """Shift anime purple eyebrows/eyeliner to realistic charcoal-obsidian."""
    out = rgba.astype(np.float32)
    rgb = out[:, :, :3]
    hsv = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    hsv[:, :, 1] *= 0.25
    hsv[:, :, 2] *= 0.55
    out[:, :, :3] = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32)
    return np.clip(out, 0, 255).astype(np.uint8)


def recompile_vrm(src_vrm: Path, replacements: dict[int, bytes], out_vrm: Path) -> None:
    data = src_vrm.read_bytes()
    json_len, json_type = struct.unpack_from("<II", data, 12)
    assert json_type == 0x4E4F534A
    j = json.loads(data[20 : 20 + json_len].decode("utf-8"))

    bin_offset = (20 + json_len + 3) & ~3
    bin_len, bin_type = struct.unpack_from("<II", data, bin_offset)
    assert bin_type == 0x004E4942
    old_bin = data[bin_offset + 8 : bin_offset + 8 + bin_len]

    # Map bufferView index -> replacement bytes for modified images
    bv_replacements: dict[int, bytes] = {}
    for img_idx, raw_png in replacements.items():
        bv_idx = j["images"][img_idx]["bufferView"]
        bv_replacements[bv_idx] = raw_png

    # Rebuild BIN buffer cleanly with 4-byte alignment for every bufferView
    new_bin_parts: list[bytes] = []
    cursor = 0
    for bv_idx, bv in enumerate(j["bufferViews"]):
        if bv_idx in bv_replacements:
            chunk = bv_replacements[bv_idx]
        else:
            off = bv.get("byteOffset", 0)
            length = bv["byteLength"]
            chunk = old_bin[off : off + length]

        bv["byteOffset"] = cursor
        bv["byteLength"] = len(chunk)
        new_bin_parts.append(chunk)
        cursor += len(chunk)
        pad = (4 - (cursor % 4)) % 4
        if pad:
            new_bin_parts.append(b"\x00" * pad)
            cursor += pad

    new_bin = b"".join(new_bin_parts)
    j["buffers"][0]["byteLength"] = len(new_bin)

    # Soften MToon shading from harsh anime cel-shading (0.91-0.95) to smooth realistic wrap lighting
    for mat in j.get("materials", []):
        mname = mat.get("name", "")
        mt = mat.get("extensions", {}).get("VRMC_materials_mtoon")
        if not mt:
            continue
        if "EyeHighlight" in mname:
            continue
        if "Face_00_SKIN" in mname or "Body_00_SKIN" in mname:
            mt["shadingToonyFactor"] = 0.25
            mt["shadingShiftFactor"] = -0.10
            mt["outlineWidthMode"] = "none"
            mt.pop("outlineWidthFactor", None)
        elif "Hair" in mname:
            mt["shadingToonyFactor"] = 0.35
            mt["shadingShiftFactor"] = -0.15
            mt["outlineWidthMode"] = "none"
            mt.pop("outlineWidthFactor", None)
        elif "Onepiece" in mname or "Shoes" in mname:
            mt["shadingToonyFactor"] = 0.30
            mt["shadingShiftFactor"] = -0.12
            mt["outlineWidthMode"] = "none"
            mt.pop("outlineWidthFactor", None)
        elif "Eye" in mname or "Face" in mname:
            mt["shadingToonyFactor"] = 0.35
            mt["shadingShiftFactor"] = -0.05

    # Tag metadata clearly as realistic test build
    if "VRMC_vrm" in j.get("extensions", {}):
        j["extensions"]["VRMC_vrm"].setdefault("meta", {})["name"] = "raven_realista_teste"

    json_bytes = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    j_pad = (4 - (len(json_bytes) % 4)) % 4
    if j_pad:
        json_bytes += b" " * j_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(new_bin)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(new_bin), 0x004E4942) + new_bin

    out_vrm.write_bytes(header + json_chunk + bin_chunk)


def build_comparison_sheet(pairs: list[tuple[str, Path, Path]], out_path: Path) -> None:
    cell = 340
    lbl_h = 36
    w = cell * 2 + 24
    h = len(pairs) * (cell + lbl_h) + 40
    sheet = Image.new("RGB", (w, h), (18, 18, 22))
    draw = ImageDraw.Draw(sheet)
    draw.text((16, 10), "ORIGINAL (Anime VRoid)", fill=(200, 185, 150))
    draw.text((cell + 28, 10), "TESTE REALISTA (UV-Locked + MToon Suave)", fill=(201, 162, 39))

    for row, (label, orig_p, new_p) in enumerate(pairs):
        y0 = 40 + row * (cell + lbl_h)
        for col, fp in enumerate((orig_p, new_p)):
            x0 = 8 + col * (cell + 8)
            bg = Image.new("RGBA", (cell, cell), (36, 36, 42, 255))
            with Image.open(fp) as im:
                im = im.convert("RGBA")
                im.thumbnail((cell - 12, cell - 12), Image.Resampling.LANCZOS)
                px = (cell - im.width) // 2
                py = (cell - im.height) // 2
                bg.paste(im, (px, py), im)
            sheet.paste(bg.convert("RGB"), (x0, y0))
        draw.text((14, y0 + cell + 8), label, fill=(230, 230, 235))

    sheet.save(out_path, quality=92)


def main() -> None:
    jobs = [
        (3, "03_EyeIris_EYE_baseColor_shade.png", enhance_iris, "Iris (fibrosa carmesim/ametista)"),
        (5, "05_Face_SKIN_baseColor_shade.png", enhance_face_skin, "Pele do rosto (porcelana + poros + labios)"),
        (8, "08_FaceBrow_FACE_baseColor_shade.png", enhance_dark_makeup, "Sobrancelha (obsidiana)"),
        (10, "10_FaceEyeline_FACE_baseColor_shade.png", enhance_dark_makeup, "Delineado (obsidiana)"),
        (11, "11_Body_SKIN_baseColor_shade.png", enhance_body_skin, "Pele do corpo + couro/faixas"),
        (13, "13_Onepiece_CLOTH_01_baseColor_shade.png", enhance_cloth, "Vestido parte 1 (tecido/couro)"),
        (14, "14_HairBack_HAIR_baseColor_shade.png", enhance_hair, "Cabelo tras (preto corvo + fios)"),
        (17, "17_Onepiece_CLOTH_02_baseColor_shade.png", enhance_cloth, "Vestido parte 2 (trama + contraste)"),
        (18, "18_Hair_HAIR_baseColor_shade.png", enhance_hair, "Cabelo frente (preto corvo + fios)"),
    ]

    replacements: dict[int, bytes] = {}
    for img_idx, fname, fn, desc in jobs:
        src_p = SRC_TEX_DIR / fname
        dst_p = OUT_TEX_DIR / fname
        arr = load_rgba(src_p)
        mod = fn(arr)
        raw = save_rgba(mod, dst_p)
        replacements[img_idx] = raw
        print(f"OK [{img_idx:02d}] {fname} -> {len(raw)//1024} KB ({desc})")

    recompile_vrm(SRC_VRM, replacements, OUT_VRM)
    print(f"VRM COMPILADO: {OUT_VRM} ({OUT_VRM.stat().st_size / (1024*1024):.2f} MB)")

    comp_pairs = [
        ("Rosto (Face_SKIN)", SRC_TEX_DIR / "05_Face_SKIN_baseColor_shade.png", OUT_TEX_DIR / "05_Face_SKIN_baseColor_shade.png"),
        ("Iris (EyeIris)", SRC_TEX_DIR / "03_EyeIris_EYE_baseColor_shade.png", OUT_TEX_DIR / "03_EyeIris_EYE_baseColor_shade.png"),
        ("Corpo (Body_SKIN)", SRC_TEX_DIR / "11_Body_SKIN_baseColor_shade.png", OUT_TEX_DIR / "11_Body_SKIN_baseColor_shade.png"),
        ("Cabelo (Hair)", SRC_TEX_DIR / "18_Hair_HAIR_baseColor_shade.png", OUT_TEX_DIR / "18_Hair_HAIR_baseColor_shade.png"),
        ("Vestido (Onepiece_02)", SRC_TEX_DIR / "17_Onepiece_CLOTH_02_baseColor_shade.png", OUT_TEX_DIR / "17_Onepiece_CLOTH_02_baseColor_shade.png"),
    ]
    comp_path = OUT_ROOT / "comparacao_antes_depois.jpg"
    build_comparison_sheet(comp_pairs, comp_path)
    print("COMPARACAO:", comp_path)


if __name__ == "__main__":
    main()
