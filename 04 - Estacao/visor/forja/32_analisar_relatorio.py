import json
import os

caminho = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\relatorios\dissecacao_serena.json"

with open(caminho, 'r', encoding='utf-8') as f:
    data = json.load(f)

print("=" * 60)
print("       ANATOMIA REAL DE SERENA (THE FIRST DESCENDANT)       ")
print("=" * 60)

print("\n--- MALHAS PRINCIPAIS (ISOLADAS DE WIDGETS) ---")
malhas_reais = [m for m in data['malhas'] if not m['nome'].startswith('WGT-')]
for m in malhas_reais:
    print(f"\n[MALHA]: {m['nome']}")
    print(f"  * Vertices: {m['vertices']} | Poligonos: {m['poligonos']}")
    print(f"  * Dimensoes (m): {m['dimensoes']}")
    print(f"  * Modificadores: {m['modificadores']}")
    print(f"  * Materiais: {m['materiais']}")
    print(f"  * Shape Keys ({m['shape_keys_count']}):")
    if m['shape_keys_count'] > 0:
        for sk in m['shape_keys_todos']:
            print(f"      - {sk}")
    print(f"  * Grupos de Vertices ({m['vertex_groups_count']}): Amostra: {m['vertex_groups_amostra'][:10]}")

print("\n" + "=" * 60)
print("--- ARMATURES & HIERARQUIA DE OSSOS ---")
for a in data['armatures']:
    print(f"\n[ARMATURE]: {a['nome']} (Total de ossos: {a['ossos_total']})")
    print(f"  * Ossos Faciais Detectados ({a['ossos_faciais_count']}):")
    for b in a['ossos_faciais']:
        print(f"      - {b}")
    print(f"  * Amostra Geral de Ossos (primeiros 25):")
    for b in a['ossos_amostra'][:25]:
        print(f"      - {b}")

print("\n" + "=" * 60)
print("--- MATERIAIS E TEXTURAS MAPEADAS ---")
for mat in data['materiais']:
    if mat['usuarios'] > 0:
        texs = [t['imagem'] for t in mat['texturas']]
        print(f"[MAT]: {mat['nome']} (Users: {mat['usuarios']}) -> Texturas: {texs}")
