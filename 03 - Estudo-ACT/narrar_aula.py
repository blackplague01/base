# -*- coding: utf-8 -*-
"""narrar_aula.py — narra as aulas escritas em `aulas/` (prosa falada).

Usa o mesmo motor e a mesma limpeza do `narrar.py`, mas a fonte são os textos
escritos para o ouvido: sem números de página, sem tabelas, sem listas soltas.
Saída em `audio/aulas/`.

Uso:
    python narrar_aula.py              # todas as aulas
    python narrar_aula.py 04 05        # só as que tiverem "04" ou "05" no nome
"""

import glob
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import narrar  # noqa: E402

try:                                    # o redirect do PowerShell abre em cp1252
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:                       # noqa: BLE001
    pass

AULAS = os.path.join(narrar.BASE, 'aulas')
DESTINO = os.path.join(narrar.SAIDA, 'aulas')


def main(argv):
    os.makedirs(DESTINO, exist_ok=True)
    alvos = sorted(glob.glob(os.path.join(AULAS, '*.md')))
    filtros = argv[1:]
    if filtros:
        alvos = [a for a in alvos if any(f in os.path.basename(a) for f in filtros)]
    if not alvos:
        print('nenhuma aula encontrada')
        return 1

    print('aulas: %s' % [os.path.basename(a) for a in alvos], flush=True)

    for f in alvos:
        with open(f, encoding='utf-8') as h:
            texto = narrar.limpar(h.read())
        pedacos = list(narrar.blocos(texto))
        print('\n%s — %d blocos · %d chars (~%.0f min)' % (
            os.path.basename(f), len(pedacos), len(texto), len(texto) / 14.0 / 60), flush=True)

        wavs = []
        t0 = time.time()
        for i, pedaco in enumerate(pedacos, 1):
            wavs.append(narrar.sintetizar(pedaco))
            decorrido = time.time() - t0
            previsto = decorrido / i * len(pedacos)
            print('  %d/%d · %ds (falta ~%ds)' % (
                i, len(pedacos), decorrido, max(0, previsto - decorrido)), flush=True)

        nome = os.path.splitext(os.path.basename(f))[0]
        destino = os.path.join(DESTINO, nome + '.wav')
        duracao = narrar.juntar(wavs, destino)
        tmp = os.path.join(narrar.SAIDA, '_tmp_bloco.wav')
        if os.path.exists(tmp):
            os.remove(tmp)
        print('  WAV %.1f min: %s' % (duracao / 60, destino), flush=True)
        if narrar.para_mp3(destino):
            print('  MP3: %s' % (destino[:-4] + '.mp3'), flush=True)

    print('\nfim', flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
