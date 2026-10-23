"""Le uma captura do visor e diz o que se ve — por medicao, nao por olho.

Assinatura da frente de uma cara: muita pele, duas manchas claras (esclerotica)
com centro escuro (pupila), e pouco cabelo. Atras: cabelo escuro a dominar.
"""
import sys
import os
import numpy as np
from PIL import Image


def analisar(caminho):
    im = Image.open(caminho).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mx = a.max(axis=2)
    mn = a.min(axis=2)
    total = a.shape[0] * a.shape[1]

    pele = (R > G) & (G > B) & (R > 70) & ((R - B) > 18) & ((R - B) < 150) & (R < 250)
    claro = (mn > 150) & ((mx - mn) < 70)
    escuro = mx < 55
    medio = ~escuro & ~claro

    # conteudo = o que nao e o fundo (fundo da pagina e azul-escuro uniforme)
    fundo = (B >= R) & (mx < 40)
    conteudo = ~fundo

    return {
        "ficheiro": os.path.basename(caminho),
        "tamanho": f"{a.shape[1]}x{a.shape[0]}",
        "media": [int(x) for x in a.reshape(-1, 3).mean(axis=0)],
        "pele_pct": round(100 * pele.sum() / total, 2),
        "claro_pct": round(100 * claro.sum() / total, 2),
        "escuro_pct": round(100 * escuro.sum() / total, 2),
        "conteudo_pct": round(100 * conteudo.sum() / total, 2),
        "pele_sobre_conteudo_pct": round(100 * pele.sum() / max(conteudo.sum(), 1), 2),
    }


def veredicto(s):
    if s["conteudo_pct"] < 3:
        return "VAZIO — nada desenhado (so o fundo da pagina)"
    if s["pele_sobre_conteudo_pct"] > 35 and s["claro_pct"] > 0.4:
        return "CARA PROVAVEL A FRENTE (muita pele + brilho dos olhos)"
    if s["pele_sobre_conteudo_pct"] > 20:
        return "cara de lado / enquadramento parcial"
    if s["escuro_pct"] > 60:
        return "N UCA / de costas (escuro a dominar)"
    return "inconclusivo"


if __name__ == "__main__":
    for p in sys.argv[1:]:
        if not os.path.isfile(p):
            print(f"{p} -> AUSENTE")
            continue
        s = analisar(p)
        print(f"{s['ficheiro']:<28} {s['tamanho']:<10} media={s['media']}")
        print(f"    pele={s['pele_pct']}%  claro={s['claro_pct']}%  escuro={s['escuro_pct']}%  "
              f"conteudo={s['conteudo_pct']}%  pele/conteudo={s['pele_sobre_conteudo_pct']}%")
        print(f"    -> {veredicto(s)}")
