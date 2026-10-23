import json

caminho = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\relatorios\dissecacao_serena.json"

with open(caminho, 'r', encoding='utf-8') as f:
    data = json.load(f)

print("=== LISTA DE MALHAS (MESHEs) ===")
malhas = [m for m in data['malhas'] if not m['nome'].startswith('WGT-')]
for m in malhas:
    print(f"Nome: {m['nome']}")
    print(f"  Vértices: {m['vertices']} | Polígonos: {m['poligonos']}")
    print(f"  Shape Keys ({m['shape_keys_count']}): {m['shape_keys_amostra'][:10]}")
    print(f"  Materiais: {m['materiais']}")
    print(f"  Dimensões (XYZ): {m['dimensoes']}")
    print("-" * 50)
