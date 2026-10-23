import os
from PIL import Image

pasta_orig = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"
pasta_dest = r"C:\Users\marcu\AppData\Local\Temp\opencode\tex_opt"
os.makedirs(pasta_dest, exist_ok=True)

print("=== OTIMIZANDO TEXTURAS VIA PYTHON DO SISTEMA ===")
tarefas = [
    ("Serena-G9-Malimali_Head_D 1.png", "head_d_opt.jpg", (2048, 2048), "JPEG", 88),
    ("Serena-G9-Malimali_Head_N.png", "head_n_opt.jpg", (2048, 2048), "JPEG", 88),
    ("G9Feminine01_Head_R_1001.jpg", "head_r_opt.jpg", (1024, 1024), "JPEG", 80),
    ("PC_019_A0101_Hair_P_o.png", "hair_alpha_opt.png", (1024, 1024), "PNG", None),
    ("PC_019_A_Body_000_Lace_Alpha.png", "lace_alpha_opt.png", (1024, 1024), "PNG", None)
]

for orig, dest, size, fmt, qual in tarefas:
    c_orig = os.path.join(pasta_orig, orig)
    c_dest = os.path.join(pasta_dest, dest)
    if os.path.exists(c_orig):
        with Image.open(c_orig) as img:
            img_res = img.resize(size, Image.Resampling.LANCZOS)
            if fmt == "JPEG":
                img_res = img_res.convert("RGB")
                img_res.save(c_dest, "JPEG", quality=qual, optimize=True)
            else:
                img_res.save(c_dest, "PNG", optimize=True)
            peso_kb = round(os.path.getsize(c_dest) / 1024)
            print(f"  + {orig} -> {dest} ({size[0]}x{size[1]}, {peso_kb} KB)")
    else:
        print(f"  ! Não encontrado: {c_orig}")

print("Otimização de texturas concluída com sucesso.")
