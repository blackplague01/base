import os
import shutil
from PIL import Image

dir_v4 = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\texturas_pbr_v4"
dir_v5 = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\texturas_pbr_v5"
dir_orig = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"

os.makedirs(dir_v5, exist_ok=True)

# 1. Copiar texturas existentes do v4
for f in os.listdir(dir_v4):
    orig = os.path.join(dir_v4, f)
    dest = os.path.join(dir_v5, f)
    if os.path.isfile(orig):
        shutil.copy2(orig, dest)

print("[1/2] Texturas v4 clonadas para v5 com sucesso.")

# 2. Processar pernas e unhas
def processar_tex(nome_orig, nome_dest, tamanho, qualidade=88):
    caminho_in = os.path.join(dir_orig, nome_orig)
    caminho_out = os.path.join(dir_v5, nome_dest)
    if not os.path.exists(caminho_in):
        print(f"AVISO: Arquivo não encontrado: {caminho_in}")
        return
    im = Image.open(caminho_in)
    if im.mode not in ("RGB", "L"):
        im = im.convert("RGB")
    im_resized = im.resize(tamanho, Image.Resampling.LANCZOS)
    im_resized.save(caminho_out, "JPEG", quality=qualidade, optimize=True)
    print(f"  * Gerada: {nome_dest} ({tamanho[0]}x{tamanho[1]}) de {nome_orig}")

print("[2/2] Processando texturas de pernas e unhas...")
processar_tex("G9Feminine01_Legs_D_1003.jpg", "legs_d.jpg", (2048, 2048), qualidade=88)
processar_tex("G9Feminine01_Legs_NM_1003.jpg", "legs_n.jpg", (2048, 2048), qualidade=88)
processar_tex("G9Feminine01_Legs_R_1003.jpg", "legs_r.jpg", (1024, 1024), qualidade=85)
processar_tex("G9Feminine01_Nails_D_1005.jpg", "nails_d.jpg", (512, 512), qualidade=85)
processar_tex("G9Feminine01_Nails_R_1005.jpg", "nails_r.jpg", (512, 512), qualidade=85)

print("\n--- TEXTURAS V5 PREPARADAS COM SUCESSO ---")
