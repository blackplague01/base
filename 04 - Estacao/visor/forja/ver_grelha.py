"""Imprime uma grelha de cores de uma imagem: a minha forma de 'ver'.

Cada celula e a cor media daquele bloco. Uma cara aparece como pele no centro,
escuro em volta (cabelo), e duas manchas escuras pequenas (pupilas).
"""
import sys
import os
import numpy as np
from PIL import Image


def grelha(caminho, n=14):
    im = Image.open(caminho).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    h, w, _ = a.shape
    print(f"--- {os.path.basename(caminho)}  {w}x{h} ---")
    linhas = []
    for j in range(n):
        linha = []
        for i in range(n):
            bloco = a[j * h // n:(j + 1) * h // n, i * w // n:(i + 1) * w // n]
            m = bloco.reshape(-1, 3).mean(axis=0)
            linha.append("%02x%02x%02x" % (int(m[0]), int(m[1]), int(m[2])))
        linhas.append(" ".join(linha))
    for l in linhas:
        print("   " + l)

    # resumo por zona
    lum = a.mean(axis=2)
    print(f"    brilho: min={lum.min():.0f} p10={np.percentile(lum,10):.0f} "
          f"mediana={np.median(lum):.0f} p90={np.percentile(lum,90):.0f} max={lum.max():.0f}")


if __name__ == "__main__":
    n = 14
    args = sys.argv[1:]
    if args and args[0].startswith("--n="):
        n = int(args[0][4:])
        args = args[1:]
    for p in args:
        if os.path.isfile(p):
            grelha(p, n)
        else:
            print(f"{p} -> AUSENTE")
