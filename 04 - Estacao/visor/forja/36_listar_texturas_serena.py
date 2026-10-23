import os

pasta_tex = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"

for arq in sorted(os.listdir(pasta_tex)):
    if any(k in arq.lower() for k in ['head', 'face', 'pc_019', 'serena']):
        tamanho_mb = round(os.path.getsize(os.path.join(pasta_tex, arq)) / (1024 * 1024), 2)
        print(f"  * {arq} ({tamanho_mb} MB)")
