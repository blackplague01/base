import argparse
import io
import json
import re
import struct
from pathlib import Path

from PIL import Image

DEFAULT_BASE = Path(r"C:\Users\marcu\Raven\04 - Estacao\consola\public\assets\raven_oficial.vrm")
DEFAULT_TEX = Path(r"C:\Users\marcu\Raven\04 - Estacao\avatar-texturas\raven_realista_teste\texturas")
DEFAULT_OUT = Path(r"C:\Users\marcu\Raven\04 - Estacao\consola\public\assets\raven_realista_teste.vrm")


def find_texture_replacements(tex_dir: Path, num_images: int) -> dict[int, tuple[Path, bytes]]:
    """Match PNG files prefixed with NN_ or imgNN_ to their exact VRM image index."""
    replacements: dict[int, tuple[Path, bytes]] = {}
    for png in sorted(tex_dir.glob("*.png")):
        m = re.match(r"^(?:img)?(\d{2})_", png.name)
        if not m:
            continue
        idx = int(m.group(1))
        if not (0 <= idx < num_images):
            continue
        raw = png.read_bytes()
        # Validate PNG before packing
        with Image.open(io.BytesIO(raw)) as im:
            im.verify()
        replacements[idx] = (png, raw)
    return replacements


def pack_vrm(
    base_vrm: Path,
    tex_dir: Path,
    out_vrm: Path,
    mtoon_suave: bool = False,
    meta_name: str | None = None,
) -> dict:
    data = base_vrm.read_bytes()
    if data[:4] != b"glTF":
        raise ValueError(f"Base inválida (não é GLB): {base_vrm}")

    json_len, json_type = struct.unpack_from("<II", data, 12)
    if json_type != 0x4E4F534A:
        raise ValueError("Chunk JSON ausente no GLB base.")
    j = json.loads(data[20 : 20 + json_len].decode("utf-8"))

    bin_offset = (20 + json_len + 3) & ~3
    bin_len, bin_type = struct.unpack_from("<II", data, bin_offset)
    if bin_type != 0x004E4942:
        raise ValueError("Chunk BIN ausente no GLB base.")
    old_bin = data[bin_offset + 8 : bin_offset + 8 + bin_len]

    images = j.get("images", [])
    replacements = find_texture_replacements(tex_dir, len(images))
    if not replacements:
        raise ValueError(f"Nenhum PNG com prefixo NN_ encontrado em {tex_dir}")

    bv_replacements: dict[int, bytes] = {}
    for img_idx, (png_path, raw_png) in replacements.items():
        bv_idx = images[img_idx]["bufferView"]
        bv_replacements[bv_idx] = raw_png
        print(f"  PACK [{img_idx:02d}] <- {png_path.name} ({len(raw_png)//1024} KB)")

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

    if mtoon_suave:
        for mat in j.get("materials", []):
            mname = mat.get("name", "")
            mt = mat.get("extensions", {}).get("VRMC_materials_mtoon")
            if not mt or "EyeHighlight" in mname:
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

    if meta_name and "VRMC_vrm" in j.get("extensions", {}):
        j["extensions"]["VRMC_vrm"].setdefault("meta", {})["name"] = meta_name

    json_bytes = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    j_pad = (4 - (len(json_bytes) % 4)) % 4
    if j_pad:
        json_bytes += b" " * j_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(new_bin)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(new_bin), 0x004E4942) + new_bin

    out_vrm.parent.mkdir(parents=True, exist_ok=True)
    out_vrm.write_bytes(header + json_chunk + bin_chunk)

    # Full post-write verification
    verify_bytes = out_vrm.read_bytes()
    m, v, tl = struct.unpack_from("<4sII", verify_bytes, 0)
    assert m == b"glTF" and v == 2 and tl == len(verify_bytes)
    vjl, _ = struct.unpack_from("<II", verify_bytes, 12)
    vj = json.loads(verify_bytes[20 : 20 + vjl])
    vbo = 20 + vjl
    vbl, vbt = struct.unpack_from("<II", verify_bytes, vbo)
    assert vbt == 0x004E4942 and vbo + 8 + vbl == len(verify_bytes)
    vbd = verify_bytes[vbo + 8 : vbo + 8 + vbl]
    for im in vj["images"]:
        bv = vj["bufferViews"][im["bufferView"]]
        with Image.open(io.BytesIO(vbd[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]])) as pim:
            pim.verify()

    vr = vj["extensions"]["VRMC_vrm"]
    return {
        "out": str(out_vrm),
        "size_mb": round(len(verify_bytes) / (1024 * 1024), 2),
        "replaced_count": len(replacements),
        "total_images": len(vj["images"]),
        "bones": len(vr["humanoid"]["humanBones"]),
        "custom_expressions": len(vr["expressions"]["custom"]),
        "name": vr["meta"].get("name"),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Empacota texturas PNG editadas de volta em um modelo VRM 1.0.")
    parser.add_argument("--base", type=Path, default=DEFAULT_BASE, help="VRM 1.0 base")
    parser.add_argument("--texturas", type=Path, default=DEFAULT_TEX, help="Pasta com PNGs editados (NN_*.png)")
    parser.add_argument("--saida", type=Path, default=DEFAULT_OUT, help="Caminho do .vrm de saída")
    parser.add_argument("--mtoon-suave", action="store_true", help="Suaviza cel-shading MToon e remove outline cartoon")
    parser.add_argument("--nome", type=str, default="raven_realista_teste", help="Nome gravado nos metadados VRM")
    args = parser.parse_args()

    res = pack_vrm(args.base, args.texturas, args.saida, mtoon_suave=args.mtoon_suave, meta_name=args.nome)
    print(
        f"OK! {res['out']} ({res['size_mb']} MB) | trocadas: {res['replaced_count']}/{res['total_images']} "
        f"| ossos: {res['bones']} | expressoes Raven_*: {res['custom_expressions']} | meta: {res['name']}"
    )


if __name__ == "__main__":
    main()
