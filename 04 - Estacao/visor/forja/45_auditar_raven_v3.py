import json

caminho_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"

with open(caminho_glb, "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

print("=" * 60)
print("       AUDITORIA TÉCNICA CORRIGIDA: RAVEN V3 MASTER       ")
print("=" * 60)

todos_morphs = set()
for m in data.get("meshes", []):
    tns = m.get("extras", {}).get("targetNames", [])
    print(f"Malha: {m.get('name')} | Morph Targets: {len(tns)}")
    if tns:
        todos_morphs.update(tns)
        print(f"  Primeiras 15 chaves: {tns[:15]}")

print(f"\nTotal de Morph Targets únicos em Raven V3: {len(todos_morphs)}")

chaves_arkit = [
    'jawOpen', 'jawOpenWide', 'jawForward', 'jawLeft', 'jawRight',
    'mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight',
    'mouthPucker', 'mouthFunnel', 'mouthClose', 'mouthDimpleLeft',
    'eyeBlinkLeft', 'eyeBlinkRight', 'eyeSquintLeft', 'eyeSquintRight',
    'browInnerUp', 'browDownLeft', 'browDownRight', 'browOuterUpLeft',
    'cheekSquintLeft', 'cheekSquintRight', 'cheekPuff', 'noseSneerLeft',
    'viseme_aa', 'viseme_oh', 'viseme_ee'
]

print("\n--- STATUS DAS CHAVES CANÔNICAS ARKit/FACS ---")
encontradas = 0
for k in chaves_arkit:
    presente = k in todos_morphs
    if presente:
        encontradas += 1
    status = "PRESENTE [OK]" if presente else "AUSENTE [!]"
    print(f"  * {k}: {status}")

print(f"\nResumo: {encontradas} de {len(chaves_arkit)} chaves canônicas ARKit ativas e operacionais!")
