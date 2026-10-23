import json, struct, os

GLB = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face\raven_v2_original.glb"
data = open(GLB, "rb").read()
off = 12
gltf = None
while off < len(data):
    clen, ctype = struct.unpack_from("<I4s", data, off)
    if ctype == b"JSON":
        gltf = json.loads(data[off + 8:off + 8 + clen].decode("utf-8"))
        break
    off += 8 + clen

tex = gltf.get("textures", [])
imgs = gltf.get("images", [])
mats = gltf.get("materials", [])

KEEP = ("Face-1.003", "Lips-1.003", "Mouth-1.003", "Teeth.003", "Ears-1.003",
        "EyeSocket-1.003", "Pupils-1.003", "Irises-1.003", "Sclera-1.003",
        "Cornea-1.003", "EyeMoisture-2.003", "Torso-1.003")
DROP = ("Legs-1.003", "Arms-2.003", "Arms-3.003", "Fingernails-1.003",
        "Toenails-1.003", "Inner-1.003", "Breast-1.003", "GP_Torso-1.003")

out = {"materiais_cara": [], "materiais_corpo_descartados": [], "resumo": {}}


def describe(m):
    d = {"nome": m.get("name")}
    pbr = m.get("pbrMetallicRoughness", {})
    d["baseColorFactor"] = pbr.get("baseColorFactor")
    d["metallic"] = pbr.get("metallicFactor")
    d["roughness"] = pbr.get("roughnessFactor")
    slots = {}
    if "baseColorTexture" in pbr:
        ti = pbr["baseColorTexture"]["index"]
        slots["baseColor"] = imgs[tex[ti]["source"]].get("name", "?") if "source" in tex[ti] else "?"
    for key in ("normalTexture", "occlusionTexture", "emissiveTexture"):
        if key in m:
            ti = m[key]["index"]
            slots[key] = imgs[tex[ti]["source"]].get("name", "?") if "source" in tex[ti] else "?"
    if "metallicRoughnessTexture" in pbr:
        ti = pbr["metallicRoughnessTexture"]["index"]
        slots["metalRough"] = imgs[tex[ti]["source"]].get("name", "?") if "source" in tex[ti] else "?"
    d["texturas"] = slots
    return d


for m in mats:
    n = m.get("name", "")
    if n in KEEP:
        out["materiais_cara"].append(describe(m))
    elif n in DROP:
        out["materiais_corpo_descartados"].append(describe(m))

cara_com_tex = [d["nome"] for d in out["materiais_cara"] if d["texturas"]]
out["resumo"] = {
    "materiais_cara": len(out["materiais_cara"]),
    "cara_com_textura": cara_com_tex,
    "cara_sem_textura": [d["nome"] for d in out["materiais_cara"] if not d["texturas"]],
    "total_texturas_no_glb": len(tex),
    "total_imagens_no_glb": len(imgs),
    "total_materiais": len(mats),
}

print(json.dumps(out, ensure_ascii=False, indent=1))
