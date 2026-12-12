# -*- coding: utf-8 -*-
"""embaralhar_simulado.py — reordena as alternativas de um simulado.

Motivo (2026-10-26): os Simulados 05 a 08 nasceram com o gabarito quase todo em A
(o 06, o 07 e o 08 com as 14 respostas em A). Uma prova assim deixa de medir —
ensina a marcar a primeira letra. Este script reordena as quatro alternativas de
cada questão, recalcula o gabarito, limpa as marcas e garante uma distribuição
equilibrada entre A, B, C e D (nenhuma letra mais de 5 vezes em 14 questões).

Uso:
    python embaralhar_simulado.py <origem.md> <destino.md> [--semente N]
"""

import io
import random
import re
import sys
from collections import Counter

ALVO_MAX = 5
MARCA = re.compile(r'^- \[[ x]\] ([A-D])\) (.*)$', re.M)
CABECA_Q = re.compile(r'^### (\d+)\.', re.M)
LINHA_GAB = re.compile(r'^\|\s*(\d{2})\s*\|\s*\*\*([A-D])\*\*', re.M)


def ler(caminho):
    with io.open(caminho, encoding='utf-8') as f:
        return f.read()


def separar(texto):
    corte = texto.index('## GABARITO')
    antes, depois = texto[:corte], texto[corte:]
    i = depois.index('\n|')
    cabecalho, linhas = depois[:i], depois[i:]
    gabarito = {}
    for m in LINHA_GAB.finditer(linhas):
        gabarito[int(m.group(1))] = m.group(2)
    return antes, cabecalho, linhas, gabarito


def embaralhar_uma(bloco, letra_certa, rng):
    linhas = bloco.split('\n')
    indices = [i for i, ln in enumerate(linhas) if MARCA.match(ln)]
    if len(indices) != 4 or letra_certa not in 'ABCD':
        return bloco, letra_certa

    textos = [MARCA.match(linhas[i]).group(2) for i in indices]
    certo = textos['ABCD'.index(letra_certa)]
    rng.shuffle(textos)
    for k, i in enumerate(indices):
        linhas[i] = '- [ ] %s) %s' % ('ABCD'[k], textos[k])
    return '\n'.join(linhas), 'ABCD'[textos.index(certo)]


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 1
    origem, destino = argv[1], argv[2]
    semente = None
    if '--semente' in argv:
        semente = int(argv[argv.index('--semente') + 1])
    rng = random.Random(semente)

    antes, cabecalho, linhas_gab, gabarito = separar(ler(origem))
    partes_originais = re.split(r'(?m)^(?=### \d+\.)', antes)

    corpo = None
    novo_gab = None
    for _ in range(600):
        blocos = []
        candidato = {}
        for bloco in partes_originais:
            m = CABECA_Q.match(bloco)
            if not m:
                blocos.append(bloco)
                continue
            numero = int(m.group(1))
            if numero in gabarito:
                novo_bloco, letra = embaralhar_uma(bloco, gabarito[numero], rng)
                blocos.append(novo_bloco)
                candidato[numero] = letra
            else:
                blocos.append(bloco)
        dist = Counter(candidato.values())
        if dist and max(dist[l] for l in 'ABCD' if l in dist) <= ALVO_MAX:
            corpo, novo_gab = ''.join(blocos), candidato
            break

    if corpo is None:
        print('não consegui equilibrar a distribuição')
        return 2

    saida_linhas = []
    for ln in linhas_gab.split('\n'):
        m = LINHA_GAB.match(ln)
        if m:
            numero = int(m.group(1))
            if numero in novo_gab:
                ln = ln.replace('**%s**' % m.group(2), '**%s**' % novo_gab[numero], 1)
        saida_linhas.append(ln)

    with io.open(destino, 'w', encoding='utf-8', newline='') as f:
        f.write(corpo + cabecalho + '\n'.join(saida_linhas))

    dist = Counter(novo_gab.values())
    print('escrito: %s' % destino)
    print('distribuição: A=%d B=%d C=%d D=%d' % tuple(dist[l] for l in 'ABCD'))
    print('gabarito: %s' % ' '.join('%02d%s' % (n, novo_gab[n]) for n in sorted(novo_gab)))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
