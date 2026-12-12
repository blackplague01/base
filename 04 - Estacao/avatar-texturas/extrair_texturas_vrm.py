import io
import json
import re
import struct
from pathlib import Path

from PIL import Image, ImageDraw

VRM_PATH = Path(r"C:\Users\marcu\Raven\04 - Estacao\consola\public\assets\raven_oficial.vrm")
OUT_DIR = Path(r"C:\Users\marcu\Raven\04 - Estacao\avatar-texturas\raven_oficial")

BODY_PART_MAP = [
    ("Face_SKIN", "pele do rosto"),
    ("Body_SKIN", "pele do corpo"),
    ("Onepiece_CLOTH", "vestido"),
    ("Shoes", "sapato"),
    ("HairBack", "cabelo de trás"),
    ("Hair", "cabelo frente"),
    ("EyeIris", "íris"),
    ("EyeWhite", "esclera"),
    ("EyeHighlight", "brilho dos olhos"),
    ("FaceBrow", "sobrancelha"),
    ("FaceEyelash", "cílios"),
    ("FaceEyeline", "delineado"),
    ("FaceMouth", "boca/dentes"),
    ("Thumbnail", "capa do arquivo"),
]


def short_mat_name(mat_name: str) -> str:
    """Turn a VRoid material name into a compact readable identifier."""
    s = re.sub(r"\s*\(Instance\)\s*$", "", mat_name).strip()
    parts = [p for p in s.split("_") if p]
    # Drop VRoid numeric prefixes like N00, 000, 010, 00, 01 while preserving trailing _01/_02 distinguishers
    cleaned = []
    for idx, p in enumerate(parts):
        if idx == 0 and re.fullmatch(r"N\d+", p):
            continue
        if idx < len(parts) - 1 and re.fullmatch(r"\d+", p):
            continue
        cleaned.append(p)
    res = "_".join(cleaned) if cleaned else s
    return re.sub(r"[^A-Za-z0-9_.-]+", "_", res)


def infer_body_part(short_names: list[str], orig_name: str, roles: list[str]) -> str:
    if "Shader_None" in orig_name:
        return "placeholder interno do shader (não pintar)"
    if "Matcap" in orig_name or roles == ["matcap"]:
        return "matcap de iluminação interna (não pintar)"
    joined = " ".join(short_names) + " " + orig_name
    for key, label in BODY_PART_MAP:
        if key.lower() in joined.lower():
            return label
    return "recurso auxiliar / não mapeado"


def parse_glb(vrm_path: Path) -> tuple[dict, bytes]:
    data = vrm_path.read_bytes()
    if data[:4] != b"glTF":
        raise ValueError(f"Arquivo não é GLB válido: {vrm_path}")
    json_len, json_type = struct.unpack_from("<II", data, 12)
    if json_type != 0x4E4F534A:
        raise ValueError("Chunk JSON ausente no GLB.")
    j = json.loads(data[20 : 20 + json_len].decode("utf-8"))

    bin_offset = (20 + json_len + 3) & ~3
    if bin_offset + 8 > len(data):
        raise ValueError("Chunk BIN ausente no GLB.")
    bin_len, bin_type = struct.unpack_from("<II", data, bin_offset)
    if bin_type != 0x004E4942:
        raise ValueError(f"Chunk BIN inválido (tipo 0x{bin_type:08X}).")
    bin_data = data[bin_offset + 8 : bin_offset + 8 + bin_len]
    return j, bin_data


def collect_image_usages(j: dict) -> dict[int, list[dict]]:
    textures = j.get("textures", [])
    usages: dict[int, list[dict]] = {}

    def link(tex_idx: int | None, mat_name: str, role: str) -> None:
        if tex_idx is None or not (0 <= tex_idx < len(textures)):
            return
        img_idx = textures[tex_idx].get("source")
        if img_idx is None:
            return
        usages.setdefault(img_idx, []).append(
            {"material": mat_name, "short": short_mat_name(mat_name), "role": role}
        )

    for mat in j.get("materials", []):
        mname = mat.get("name") or "unnamed"
        pbr = mat.get("pbrMetallicRoughness", {})
        if "baseColorTexture" in pbr:
            link(pbr["baseColorTexture"].get("index"), mname, "baseColor")
        if "normalTexture" in mat:
            link(mat["normalTexture"].get("index"), mname, "normal")
        if "emissiveTexture" in mat:
            link(mat["emissiveTexture"].get("index"), mname, "emissive")

        mtoon = mat.get("extensions", {}).get("VRMC_materials_mtoon", {})
        mtoon_fields = [
            ("shadeMultiplyTexture", "shade"),
            ("matcapTexture", "matcap"),
            ("rimMultiplyTexture", "rim"),
            ("outlineWidthMultiplyTexture", "outline"),
            ("shadingShiftTexture", "shadingShift"),
            ("uvAnimationMaskTexture", "uvAnimMask"),
        ]
        for field, role in mtoon_fields:
            if field in mtoon:
                link(mtoon[field].get("index"), mname, role)

    return usages


def make_checkerboard(w: int, h: int, cell: int = 16) -> Image.Image:
    board = Image.new("RGB", (w, h), (210, 210, 214))
    draw = ImageDraw.Draw(board)
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            if ((x // cell) + (y // cell)) % 2 == 1:
                draw.rectangle([x, y, x + cell - 1, y + cell - 1], fill=(165, 165, 172))
    return board


def main() -> None:
    if not VRM_PATH.exists():
        raise FileNotFoundError(f"VRM não encontrado: {VRM_PATH}")

    j, bin_data = parse_glb(VRM_PATH)
    ext = j.get("extensions", {})
    if "VRMC_vrm" not in ext:
        raise ValueError("Modelo não contém extensão VRMC_vrm (VRM 1.0).")

    images = j.get("images", [])
    if len(images) != 24:
        raise ValueError(f"Esperado 24 imagens no VRM, encontrado {len(images)}.")

    for idx, im in enumerate(images):
        if "bufferView" not in im or "uri" in im:
            raise ValueError(f"Imagem {idx} usa URI ou não tem bufferView.")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    buffer_views = j.get("bufferViews", [])
    usages = collect_image_usages(j)
    thumb_idx = ext.get("VRMC_vrm", {}).get("meta", {}).get("thumbnailImage")

    records: list[dict] = []
    for idx, im_meta in enumerate(images):
        orig_name = im_meta.get("name") or f"unnamed_{idx:02d}"
        bv = buffer_views[im_meta["bufferView"]]
        offset = bv.get("byteOffset", 0)
        length = bv["byteLength"]
        raw = bin_data[offset : offset + length]

        img_usages = usages.get(idx, [])
        if img_usages:
            # Prefer baseColor / primary material name for concise filename
            unique_shorts = list(dict.fromkeys(u["short"] for u in img_usages))
            unique_roles = list(dict.fromkeys(u["role"] for u in img_usages))
            mat_tag = unique_shorts[0] if len(unique_shorts) == 1 else f"{unique_shorts[0]}_etc"
            role_tag = unique_roles[0] if len(unique_roles) == 1 else "_".join(unique_roles[:2])
            out_name = f"{idx:02d}_{mat_tag}_{role_tag}.png"
        else:
            safe_orig = re.sub(r"[^A-Za-z0-9_.-]+", "_", orig_name)
            out_name = f"img{idx:02d}_{safe_orig}.png"

        out_path = OUT_DIR / out_name
        out_path.write_bytes(raw)

        with Image.open(io.BytesIO(raw)) as pil_im:
            w, h = pil_im.size
            mode = pil_im.mode

        mat_list = list(dict.fromkeys(u["material"] for u in img_usages))
        short_list = list(dict.fromkeys(u["short"] for u in img_usages))
        role_list = list(dict.fromkeys(u["role"] for u in img_usages))
        if idx == thumb_idx and "thumbnail" not in role_list:
            role_list.append("thumbnail")

        part_pt = infer_body_part(short_list, orig_name, role_list)
        records.append(
            {
                "index": idx,
                "file": out_name,
                "original_name": orig_name,
                "width": w,
                "height": h,
                "mode": mode,
                "size_bytes": length,
                "size_kb": round(length / 1024.0, 2),
                "materials": mat_list,
                "roles": role_list,
                "body_part_pt": part_pt,
            }
        )

    # Write mapa_texturas.json
    (OUT_DIR / "mapa_texturas.json").write_text(
        json.dumps(
            {
                "source_vrm": str(VRM_PATH),
                "total_textures": len(records),
                "textures": records,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    # Write mapa_texturas.md
    md_lines = [
        "# Mapa de Texturas — `raven_oficial.vrm` (VRM 1.0)",
        "",
        f"> **Fonte:** `{VRM_PATH}`  ",
        f"> **Total extraído:** {len(records)} texturas PNG embutidas",
        "",
        "## Como pintar sem quebrar o modelo",
        "",
        "- **Pinte apenas os arquivos `baseColor`** (e `shade`, se quiser ajustar a cor da sombra do toon shading). Mantenha **exatamente a mesma resolução** em pixels e **preserve as áreas transparentes (canal alfa)**.",
        "- **Não pinte** arquivos com papel `normal` (relevo), `matcap` (reflexo interno) ou placeholders `Shader_None*`.",
        "",
        "## Inventário completo",
        "",
        "| # | Arquivo extraído | Nome original | Resolução | Tamanho (KB) | Material(is) | Papel | Parte do corpo |",
        "|---:|---|---|---|---:|---|---|---|",
    ]
    for r in records:
        mats = ", ".join(r["materials"]) if r["materials"] else "—"
        roles = ", ".join(r["roles"]) if r["roles"] else "—"
        md_lines.append(
            f"| {r['index']:02d} | `{r['file']}` | `{r['original_name']}` | {r['width']}x{r['height']} | {r['size_kb']:.2f} | `{mats}` | `{roles}` | {r['body_part_pt']} |"
        )
    (OUT_DIR / "mapa_texturas.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")

    # Build folha_referencia.jpg (4x6 grid on checkerboard background)
    cols, rows = 4, 6
    cell_w, cell_h, label_h = 380, 380, 52
    sheet = Image.new("RGB", (cols * cell_w, rows * (cell_h + label_h)), (24, 24, 28))
    draw = ImageDraw.Draw(sheet)

    for i, r in enumerate(records):
        row, col = divmod(i, cols)
        x0, y0 = col * cell_w, row * (cell_h + label_h)
        checker = make_checkerboard(cell_w - 12, cell_h - 12, cell=14)
        with Image.open(OUT_DIR / r["file"]) as im:
            im_rgba = im.convert("RGBA")
            im_rgba.thumbnail((cell_w - 20, cell_h - 20), Image.Resampling.LANCZOS)
            px = (checker.width - im_rgba.width) // 2
            py = (checker.height - im_rgba.height) // 2
            checker_rgba = checker.convert("RGBA")
            checker_rgba.paste(im_rgba, (px, py), im_rgba)
            sheet.paste(checker_rgba.convert("RGB"), (x0 + 6, y0 + 6))

        roles_str = ",".join(r["roles"]) if r["roles"] else "aux"
        line1 = f"#{r['index']:02d} {r['file'][:36]}"
        line2 = f"{r['width']}x{r['height']} | {roles_str} | {r['body_part_pt'][:24]}"
        draw.rectangle([x0 + 6, y0 + cell_h - 6, x0 + cell_w - 6, y0 + cell_h + label_h - 4], fill=(18, 18, 22))
        draw.text((x0 + 12, y0 + cell_h - 1), line1, fill=(235, 220, 175))
        draw.text((x0 + 12, y0 + cell_h + 18), line2, fill=(210, 210, 215))

    sheet.save(OUT_DIR / "folha_referencia.jpg", quality=92)
    print(f"OK: {len(records)} texturas extraidas em {OUT_DIR}")


if __name__ == "__main__":
    main()
