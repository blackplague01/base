import os
from PIL import Image

pasta_orig = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"
pasta_raiz_serena = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant"
pasta_dest = r"C:\Users\marcu\AppData\Local\Temp\opencode\tex_titanium"
os.makedirs(pasta_dest, exist_ok=True)

print("=" * 60)
print("  [FORJA DO VAZIO] OTIMIZAÇÃO TOTAL DE TEXTURAS (TITANIUM)  ")
print("=" * 60)

tarefas = [
    # 1. Cabeça / Pele
    ("Serena-G9-Malimali_Head_D 1.png", "head_d.jpg", (2048, 2048), "JPEG", 86),
    ("Serena-G9-Malimali_Head_N.png", "head_n.jpg", (2048, 2048), "JPEG", 86),
    ("G9Feminine01_Head_R_1001.jpg", "head_r.jpg", (1024, 1024), "JPEG", 80),
    # 2. Cabelo e Sobrancelha
    ("PC_019_A0101_Hair_P_o.png", "hair_alpha.png", (1024, 1024), "PNG", None),
    ("T_eyebrow_d.png", "eyebrow_d.png", (512, 512), "PNG", None),
    ("T_eyebrow_d_g.png", "eyebrow_g.png", (512, 512), "PNG", None),
    # 3. Boca / Dentes
    ("Genesis9_Mouth_D_1001.jpg", "mouth_d.jpg", (512, 512), "JPEG", 80),
    ("Genesis9_Mouth_NM_1001.jpg", "mouth_nm.jpg", (512, 512), "JPEG", 75),
    ("Genesis9_Mouth_R_1001.jpg", "mouth_r.jpg", (512, 512), "JPEG", 75),
    # 4. Olhos e Lágrima
    ("Genesis9_Eyes_Iris_01.png", "eyes_iris.jpg", (512, 512), "JPEG", 85),
    ("Genesis9_Eyes_Iris_01_NM.png", "eyes_iris_nm.jpg", (512, 512), "JPEG", 80),
    ("G9_Eyes_SLW.jpg", "eyes_slw.jpg", (512, 512), "JPEG", 80),
    ("G9TearNormal.png", "tear_n.png", (256, 256), "PNG", None),
    # 5. Traje / Roupas do busto
    ("PC_019_A_Body_000_PartA_C.png", "parta_c.jpg", (1024, 1024), "JPEG", 80),
    ("PC_019_A_Body_000_PartA_N.png", "parta_n.jpg", (1024, 1024), "JPEG", 75),
    ("PC_019_A_Body_000_PartB_C.png", "partb_c.jpg", (1024, 1024), "JPEG", 80),
    ("PC_019_A_Body_000_PartB_N.png", "partb_n.jpg", (1024, 1024), "JPEG", 75),
    ("PC_019_A_Body_000_Lace_Alpha.png", "lace_alpha.png", (512, 512), "PNG", None),
    ("PC_019_A_Body_000_Lace_Cover_C_s.png", "lace_c.jpg", (512, 512), "JPEG", 80),
    ("PC_019_A_Body_000_Lace_Cover_N.png", "lace_n.jpg", (512, 512), "JPEG", 75),
]

total_orig_kb = 0
total_dest_kb = 0

for orig_nome, dest_nome, size, fmt, qual in tarefas:
    # Buscar em pasta_orig ou pasta_raiz_serena
    c_orig = os.path.join(pasta_orig, orig_nome)
    if not os.path.exists(c_orig):
        c_orig = os.path.join(pasta_raiz_serena, orig_nome)
    
    c_dest = os.path.join(pasta_dest, dest_nome)
    
    if os.path.exists(c_orig):
        tam_orig = os.path.getsize(c_orig)
        total_orig_kb += tam_orig / 1024
        with Image.open(c_orig) as img:
            img_res = img.resize(size, Image.Resampling.LANCZOS)
            if fmt == "JPEG":
                img_res = img_res.convert("RGB")
                img_res.save(c_dest, "JPEG", quality=qual, optimize=True)
            else:
                img_res.save(c_dest, "PNG", optimize=True)
            tam_dest = os.path.getsize(c_dest)
            total_dest_kb += tam_dest / 1024
            print(f"  + {orig_nome:38} -> {dest_nome:16} ({size[0]}x{size[1]}) | {tam_orig//1024:5} KB -> {tam_dest//1024:4} KB")
    else:
        print(f"  ! AVISO: Não encontrado: {orig_nome}")

print("-" * 60)
print(f"  Total original: {total_orig_kb / 1024:.2f} MB")
print(f"  Total otimizado: {total_dest_kb / 1024:.2f} MB")
print(f"  Economia de VRAM/Disco: {100 - (total_dest_kb / total_orig_kb * 100):.1f}%!")
print("=" * 60)
