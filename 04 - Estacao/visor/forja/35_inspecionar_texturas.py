import os
from PIL import Image

pasta_tex = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"

print("=" * 60)
print(f"INVENTÁRIO DE TEXTURAS: {pasta_tex}")
print("=" * 60)

arquivos = os.listdir(pasta_tex)
print(f"Total de arquivos na pasta textures: {len(arquivos)}")

categorias = {
    "Pele & Rosto": [],
    "Olhos & Lágrimas": [],
    "Boca & Dentes": [],
    "Cabelo & Pelos": [],
    "Roupas & Armadura": [],
    "Micro & Efeitos": []
}

for arq in sorted(arquivos):
    caminho = os.path.join(pasta_tex, arq)
    if not os.path.isfile(caminho):
        continue
    
    tamanho_mb = round(os.path.getsize(caminho) / (1024 * 1024), 2)
    dimensoes = "N/A"
    try:
        with Image.open(caminho) as img:
            dimensoes = f"{img.size[0]}x{img.size[1]}"
    except Exception:
        pass
    
    info = f"{arq} ({dimensoes}, {tamanho_mb} MB)"
    arq_low = arq.lower()
    
    if any(k in arq_low for k in ['eye', 'tear', 'iris', 'sclera', 'cornea']):
        categorias["Olhos & Lágrimas"].append(info)
    elif any(k in arq_low for k in ['mouth', 'teeth', 'tongue', 'lip']):
        categorias["Boca & Dentes"].append(info)
    elif any(k in arq_low for k in ['hair', 'eyebrow', 'eyelash']):
        categorias["Cabelo & Pelos"].append(info)
    elif any(k in arq_low for k in ['head', 'face', 'body', 'arm', 'leg', 'skin', 'malimali', 'sss']):
        categorias["Pele & Rosto"].append(info)
    elif any(k in arq_low for k in ['micro']):
        categorias["Micro & Efeitos"].append(info)
    else:
        categorias["Roupas & Armadura"].append(info)

for cat, lista in categorias.items():
    print(f"\n--- {cat} (Total: {len(lista)}) ---")
    for item in lista[:15]:
        print(f"  * {item}")
    if len(lista) > 15:
        print(f"  ... e mais {len(lista) - 15} arquivos.")
