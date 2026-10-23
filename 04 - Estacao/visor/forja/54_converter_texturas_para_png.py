import os
from PIL import Image

pasta_tex = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"

print("=== CONVERTENDO TEXTURAS TGA/TIF PARA PNG Khronos COMPLIANT ===")

arquivos_para_converter = [
    "PC_019_A0101_Hair_P_o.tga",
    "PC_019_A0101_Hair_P_s.tga",
    "G9TearNormal.tif",
    "PC_019_A_Body_000_WIng_ID_g.tga",
    "PC_019_A_Body_000_Wing_P_o.tga"
]

for nome in arquivos_para_converter:
    caminho_orig = os.path.join(pasta_tex, nome)
    if os.path.exists(caminho_orig):
        nome_base, _ = os.path.splitext(nome)
        caminho_png = os.path.join(pasta_tex, nome_base + ".png")
        try:
            with Image.open(caminho_orig) as img:
                img.save(caminho_png, "PNG")
                print(f"  + Convertido com sucesso: {nome} -> {nome_base}.png ({img.size[0]}x{img.size[1]})")
        except Exception as e:
            print(f"  ! Erro ao converter {nome}: {e}")
    else:
        print(f"  ! Arquivo {nome} não encontrado em {pasta_tex}")
