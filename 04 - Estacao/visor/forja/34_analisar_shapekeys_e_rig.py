import json
import re

caminho = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\relatorios\dissecacao_serena.json"

with open(caminho, 'r', encoding='utf-8') as f:
    data = json.load(f)

# Encontrar Serena Mesh
serena_mesh = next(m for m in data['malhas'] if m['nome'] == 'Serena Mesh')
shape_keys = serena_mesh['shape_keys_todos']

print("=" * 60)
print(f"ANÁLISE DE SHAPE KEYS EM SERENA MESH (Total: {len(shape_keys)})")
print("=" * 60)

categorias = {
    "ARKit / Apple": [],
    "FACS / Expressões": [],
    "Boca / Lábios / Mandíbula": [],
    "Olhos / Pálpebras / Sobrancelhas": [],
    "Visemas / Fala": [],
    "Corpo / Anatomia": [],
    "Outros": []
}

padroes_arkit = ['eyeBlink', 'eyeLook', 'eyeWide', 'eyeSquint', 'jawOpen', 'jawForward', 'mouthClose', 'mouthSmile', 'mouthFrown', 'mouthPucker', 'mouthFunnel', 'browDown', 'browInnerUp', 'browOuterUp', 'cheekPuff', 'cheekSquint', 'noseSneer', 'tongueOut']

for sk in shape_keys:
    sk_lower = sk.lower()
    
    # Checar se é ARKit padrão
    eh_arkit = any(p.lower() in sk_lower for p in padroes_arkit)
    
    if eh_arkit:
        categorias["ARKit / Apple"].append(sk)
    elif any(k in sk_lower for k in ['viseme', 'aa', 'ee', 'ih', 'oh', 'ou', 'nn', 'dd', 'kk', 'ff', 'ss', 'th', 'ch']):
        categorias["Visemas / Fala"].append(sk)
    elif any(k in sk_lower for k in ['mouth', 'lip', 'jaw', 'smile', 'frown', 'kiss', 'pout', 'chew']):
        categorias["Boca / Lábios / Mandíbula"].append(sk)
    elif any(k in sk_lower for k in ['eye', 'lid', 'brow', 'blink', 'squint', 'wink', 'glare']):
        categorias["Olhos / Pálpebras / Sobrancelhas"].append(sk)
    elif any(k in sk_lower for k in ['happy', 'sad', 'angry', 'fear', 'disgust', 'surpris', 'pain', 'scream', 'rage', 'smirk']):
        categorias["FACS / Expressões"].append(sk)
    elif any(k in sk_lower for k in ['butt', 'breast', 'body', 'arm', 'leg', 'thigh', 'waist', 'glute', 'hip', 'belly', 'sl_', 'a9 -']):
        categorias["Corpo / Anatomia"].append(sk)
    else:
        categorias["Outros"].append(sk)

for cat, itens in categorias.items():
    print(f"\n[{cat}] - Total: {len(itens)}")
    if itens:
        print("  Amostra (até 15):")
        for item in itens[:15]:
            print(f"    * {item}")

print("\n" + "=" * 60)
print("ANÁLISE DETALHADA DO RIG PRINCIPAL ('Rig')")
print("=" * 60)
rig = next(a for a in data['armatures'] if a['nome'] == 'Rig')
print(f"Total de ossos: {rig['ossos_total']}")
print(f"Ossos faciais detectados: {rig['ossos_faciais_count']}")
print("Lista completa de ossos faciais no Rig:")
for b in rig['ossos_faciais']:
    print(f"  * {b}")
