import json

caminho_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"

with open(caminho_glb, "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

print("=== INSPEÇÃO DE TEXTURAS E MATERIAIS NO GLB ===")
print("Imagens embutidas no GLB:", len(data.get("images", [])))
for idx, img in enumerate(data.get("images", [])):
    print(f"  [{idx}] Nome: {img.get('name')} | mimeType: {img.get('mimeType')}")

print("\nTexturas no GLB:", len(data.get("textures", [])))

print("\nMateriais no GLB:")
for mat in data.get("materials", []):
    nome = mat.get("name")
    pbr = mat.get("pbrMetallicRoughness", {})
    base_color_tex = pbr.get("baseColorTexture")
    base_color_factor = pbr.get("baseColorFactor")
    print(f"  * Mat: {nome} | BaseColorTex: {base_color_tex} | BaseColorFactor: {base_color_factor}")

print("\nNós (Nodes) no GLB associados a cabelo:")
for n in data.get("nodes", []):
    if "hair" in n.get("name", "").lower():
        print(f"  * Node Cabelo: {n.get('name')} | Mesh: {n.get('mesh')}")
