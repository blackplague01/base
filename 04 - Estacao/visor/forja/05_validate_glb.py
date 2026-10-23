import json, struct, os

GLB = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face\raven_face.glb"
data = open(GLB, "rb").read()
print("tamanho MB:", round(len(data) / 1048576, 2))

off = 12
gltf = None
bin_len = 0
while off < len(data):
    clen, ctype = struct.unpack_from("<I4s", data, off)
    if ctype == b"JSON":
        gltf = json.loads(data[off + 8:off + 8 + clen].decode("utf-8"))
    elif ctype == b"BIN\x00":
        bin_len = clen
    off += 8 + clen

print("JSON+BIN MB:", round((len(data) - bin_len) / 1048576, 2), "+", round(bin_len / 1048576, 2))
print("meshes:", len(gltf.get("meshes", [])))
print("nodes:", len(gltf.get("nodes", [])))
print("skins:", len(gltf.get("skins", [])))
print("animations:", len(gltf.get("animations", [])))
print("materials:", len(gltf.get("materials", [])))
print("images:", len(gltf.get("images", [])))
print("accessors:", len(gltf.get("accessors", [])))
print("bufferViews:", len(gltf.get("bufferViews", [])))
for s in gltf.get("skins", []):
    print("  skin:", s.get("name"), "joints:", len(s.get("joints", [])))
for i in gltf.get("images", []):
    print("  imagem:", i.get("name"), i.get("mimeType"))

print()
print("=== MESHES ===")
for m in gltf.get("meshes", []):
    tn = None
    for pr in m.get("primitives", []):
        tn = (pr.get("extras") or {}).get("targetNames") or tn
    tn = tn or (m.get("extras") or {}).get("targetNames") or []
    mats = [gltf["materials"][pr["material"]].get("name") if "material" in pr else "?"
            for pr in m.get("primitives", [])]
    print(f"  {m.get('name')}: prims={len(m.get('primitives', []))} morphs={len(tn)} mats={mats}")
    if tn:
        print("     morphs:", ", ".join(tn))
