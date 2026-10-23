import json, struct

GLB = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face\raven_face.glb"
data = open(GLB, "rb").read()
off = 12
gltf = None
while off < len(data):
    clen, ctype = struct.unpack_from("<I4s", data, off)
    if ctype == b"JSON":
        gltf = json.loads(data[off + 8:off + 8 + clen].decode("utf-8"))
        break
    off += 8 + clen

nodes = gltf["nodes"]
accs = gltf["accessors"]
meshes = gltf["meshes"]
mats = gltf.get("materials", [])


def nome_material(pr):
    return mats[pr["material"]].get("name") if "material" in pr else "?"


print("=== RAIZES (nos sem pai) ===")
filhos = set()
for n in nodes:
    for c in n.get("children", []):
        filhos.add(c)
for i, n in enumerate(nodes):
    if i in filhos:
        continue
    print(f"  [{i}] {n.get('name')} scale={n.get('scale')} rot={n.get('rotation')} "
          f"trans={n.get('translation')} filhos={len(n.get('children', []))}")

print()
print("=== NOS COM ESCALA != 1 ===")
for i, n in enumerate(nodes):
    s = n.get("scale")
    if s and any(abs(v - 1.0) > 1e-6 for v in s):
        print(f"  [{i}] {n.get('name')} scale={s}")

print()
print("=== EXTENSAO LOCAL DE CADA MALHA (metros, apos escala do no) ===")


def escala_acumulada(idx):
    """Sobe a arvore multiplicando escalas (aprox.: ignora rotacao)."""
    pai = {}
    for i, n in enumerate(nodes):
        for c in n.get("children", []):
            pai[c] = i
    s = [1.0, 1.0, 1.0]
    cur = idx
    while cur is not None:
        ns = nodes[cur].get("scale")
        if ns:
            for k in range(3):
                s[k] *= ns[k]
        cur = pai.get(cur)
    return s


for i, n in enumerate(nodes):
    if "mesh" not in n:
        continue
    m = meshes[n["mesh"]]
    pr = m["primitives"][0]
    acc = accs[pr["attributes"]["POSITION"]]
    mn, mx = acc.get("min"), acc.get("max")
    ext_local = [mx[k] - mn[k] for k in range(3)]
    esc = escala_acumulada(i)
    ext_m = [round(ext_local[k] * esc[k], 4) for k in range(3)]
    print(f"  {n.get('name'):<28} mat={nome_material(pr):<20} "
          f"ext_local={[round(e,2) for e in ext_local]} escala={[round(e,4) for e in esc]} "
          f"ext_metros={ext_m}")

print()
print("=== MORPH TARGET: amostra de deltas do morph de sorriso (Face) ===")
for i, n in enumerate(nodes):
    if "mesh" not in n:
        continue
    m = meshes[n["mesh"]]
    pr = m["primitives"][0]
    tn = (pr.get("extras") or {}).get("targetNames") or []
    if "eJCMSmileFullFace_HD_div2" not in tn:
        continue
    k = tn.index("eJCMSmileFullFace_HD_div2")
    tgt = pr["targets"][k]
    acc = accs[tgt["POSITION"]]
    mn, mx = acc.get("min"), acc.get("max")
    esc = escala_acumulada(i)
    maior = max(abs(mn[j]) for j in range(3)), max(abs(mx[j]) for j in range(3))
    print(f"  {n.get('name'):<28} delta_local_min={[round(x,3) for x in mn]} "
          f"max={[round(x,3) for x in mx]}")
    print(f"     -> maior delta em metros = {round(max(maior)*esc[0], 5)} m "
          f"({round(max(maior)*esc[0]*1000, 2)} mm)")
    break
