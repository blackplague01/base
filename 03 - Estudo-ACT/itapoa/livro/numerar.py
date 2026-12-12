# -*- coding: utf-8 -*-
"""numerar.py — preenche os números de página do sumário.

Duas passagens: o livro imprime-se uma vez sem números, este script lê esse PDF,
descobre em que página começa cada capítulo e escreve os números no HTML. Depois
o HTML imprime-se outra vez.

Uso:
    python numerar.py <pdf-da-primeira-passagem>
"""

import io
import os
import re
import sys

from pypdf import PdfReader

LIVRO = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(LIVRO, 'caderno.html')

CAPITULOS = {
    'CAP1': 'Capítulo 1',
    'CAP2': 'Capítulo 2',
    'CAP3': 'Capítulo 3',
    'CAP4': 'Capítulo 4',
    'CAP5': 'Capítulo 5',
    'CAP6': 'Capítulo 6',
    'APENDICE': 'Apêndices',
}

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:      # noqa: BLE001
    pass


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 1
    pdf = argv[1]
    leitor = PdfReader(pdf)
    paginas = [(i + 1, p.extract_text() or '') for i, p in enumerate(leitor.pages)]

    # a página do sumário não conta: começamos a procurar depois dela
    inicio = 0
    for numero, texto in paginas:
        if 'Sumário' in texto:
            inicio = numero

    achados = {}
    for chave, marca in CAPITULOS.items():
        for numero, texto in paginas:
            if numero <= inicio:
                continue
            # o título aparece no início de uma linha
            if re.search(r'(?m)^\s*' + re.escape(marca) + r'\b', texto):
                achados[chave] = numero
                break

    html = io.open(HTML, encoding='utf-8').read()
    for chave, numero in achados.items():
        html = html.replace('__PAG_%s__' % chave, str(numero))

    faltam = re.findall(r'__PAG_[A-Z0-9]+__', html)
    io.open(HTML, 'w', encoding='utf-8', newline='').write(html)

    print('páginas encontradas: %s' % ', '.join('%s=%d' % (k, v) for k, v in sorted(achados.items())))
    if faltam:
        print('ATENÇÃO — marcadores por preencher: %s' % faltam)
        return 2
    print('sumário numerado (%d páginas no total)' % len(paginas))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
