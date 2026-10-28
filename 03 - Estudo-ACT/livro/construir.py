# -*- coding: utf-8 -*-
"""construir.py — monta o livro impresso (HTML A4) a partir das aulas e do caderno.

Fontes:
  aulas/01..05*.md                      -> capítulos 1 a 5 (matéria explicada)
  caderno_estudo_act_2027_arte.md       -> a "fonte, palavra por palavra" de cada capítulo
                                           + o índice de páginas (apêndice)
  livro/00-abertura.md                  -> capa, como usar, o que a prova pede
  livro/06-erros.md                     -> capítulo 6 (mecanismos) com tabelas geradas
  livro/99-apendice.md                  -> apêndices
  erros_act_2027_arte.md                -> lista dos erros + cartões (gerados)

Saída:
  livro/caderno.html   (imprimir em A4, com paginação no rodapé)
"""

import io
import os
import re
import sys

from markdown_it import MarkdownIt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from numeros import converter as numeros_para_digitos  # noqa: E402

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # 03 - Estudo-ACT
AULAS = os.path.join(BASE, 'aulas')
LIVRO = os.path.join(BASE, 'livro')
CADERNO = os.path.join(BASE, 'caderno_estudo_act_2027_arte.md')
ERROS = os.path.join(BASE, 'erros_act_2027_arte.md')

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:      # noqa: BLE001
    pass


def ler(caminho):
    with io.open(caminho, encoding='utf-8') as f:
        return f.read()


def normalizar(texto):
    """Wikilinks e destaques -> markdown simples."""
    t = re.sub(r'\[\[([^\]|]*)\|([^\]]*)\]\]', r'\2', texto)
    t = re.sub(r'\[\[([^\]]*)\]\]', r'\1', t)
    return t


def seccoes_caderno():
    bruto = ler(CADERNO)
    partes = re.split(r'(?m)^# ', bruto)
    saida = {}
    for p in partes[1:]:
        titulo = p.split('\n', 1)[0]
        m = re.match(r'^(\d+)\.', titulo)
        if m:
            saida[int(m.group(1))] = p
    return saida


def cortar(texto, inicio, fim=None):
    """Devolve (antes, bloco, depois) partindo em dois marcadores de heading."""
    i = texto.find(inicio)
    if i < 0:
        return texto, '', ''
    j = texto.find(fim, i) if fim else -1
    if j < 0:
        return texto[:i], texto[i:], ''
    return texto[:i], texto[i:j], texto[j:]


def sem_banner(texto):
    linhas = [l for l in texto.split('\n') if not l.startswith('> **O que é este bloco:**')]
    return '\n'.join(linhas)


def capitulos():
    """Devolve [(numero, titulo_do_livro, caminho_da_aula)]."""
    return [
        (1, 'Fundamentos da Proposta', '01-fundamentos.md'),
        (2, 'A LDB: os artigos 3º, 12, 13 e 14', '02-ldb.md'),
        (3, 'O ECA: o direito à educação', '03-eca.md'),
        (4, 'Arte: a Seção da Proposta', '04-arte.md'),
        (5, 'História da Arte: as três gavetas', '05-historia-da-arte.md'),
    ]


def aula_como_capitulo(caminho, numero, titulo):
    texto = ler(caminho)
    linhas = texto.split('\n')
    # a primeira linha é "# Aula de X — ..." : substitui pelo título do capítulo
    if linhas[0].startswith('# '):
        linhas[0] = '# Capítulo %d — %s' % (numero, titulo)
    corpo = '\n'.join(linhas).strip()
    # as sub-secções da aula passam a nível 2 (já são ##) — mantém-se
    return corpo


def fonte_do_caderno(sec, numero):
    """A "fonte" de cada capítulo, extraída do caderno."""
    sec = sem_banner(sec)
    if numero == 1:
        antes, _, _ = cortar(sec, '## Onde Está o Que')
        return antes.strip()
    if numero == 4:
        _, materia, _ = cortar(sec, '## 2. Os Quatro Eixos')
        _, corpo, _ = cortar(materia, '### Onde cada linguagem está na matriz')
        return corpo.strip()
    return sec.strip()


def navegacao_do_caderno(sec1, sec4):
    """Os blocos de índice de páginas, que vão para o apêndice."""
    pedacos = []
    _, onde, _ = cortar(sem_banner(sec1), '## Onde Está o Que', '## O Materialismo')
    if onde:
        pedacos.append(onde.strip())
    _, mapa, _ = cortar(sec4, '## 1. O Mapa da Seção', '## 2. Os Quatro Eixos')
    if mapa:
        pedacos.append(re.sub(r'(?m)^## ', '### ', mapa.strip()))
    _, matriz, _ = cortar(sec4, '### Onde cada linguagem está na matriz', '## 6. Autores')
    if matriz:
        pedacos.append('## Matrizes: onde está cada linguagem e cada ano\n\n' +
                       re.sub(r'(?m)^### ', '### ', matriz).strip())
    return '\n\n'.join(pedacos)


def tabela_de_erros():
    """Converte as entradas do Caderno de Erros numa lista para o livro."""
    texto = ler(ERROS)
    blocos = re.split(r'(?m)^### ', texto)[1:]
    linhas = []
    for bloco in blocos:
        m = re.match(r'([0-9A-Za-z]{2,5}-[0-9]{2})\s*·\s*(.*)', bloco)
        if not m:
            continue
        codigo, titulo = m.group(1), m.group(2).strip()
        ancora = re.search(r'\*\*Âncora:\*\*\s*(.*)', bloco)
        marquei = re.search(r'\*\*Marquei:\*\*\s*(.*)', bloco)
        correto = re.search(r'\*\*Correto:\*\*\s*(.*)', bloco)

        def limpa(s, limite=160):
            if not s:
                return ''
            s = s.group(1).strip()
            s = re.sub(r'\s+', ' ', s)
            return (s[:limite].rstrip() + '…') if len(s) > limite else s

        marq = limpa(marquei, 120)
        cert = limpa(correto, 230)
        anc = limpa(ancora, 60)
        linha = '- **%s · %s**' % (codigo, titulo)
        if marq:
            linha += ' — marcou: «%s»' % marq
        if cert:
            linha += '. **Certo:** «%s»' % cert
        if anc:
            linha += ' *(%s)*' % anc
        linha += '.'
        linhas.append(linha)
    return '\n'.join(linhas)


def cartoes():
    texto = ler(ERROS)
    i = texto.find('## Anotações para revisar antes da prova')
    if i < 0:
        return ''
    bloco = texto[i:]
    j = bloco.find('\n---')
    if j > 0:
        bloco = bloco[:j]
    linhas = [l for l in bloco.split('\n') if l.strip().startswith('- ')]
    return '\n'.join(linhas)


def sumario(markdown):
    """Sumário simples: os capítulos, na ordem em que aparecem."""
    itens = []
    for linha in markdown.split('\n'):
        if linha.startswith('# ') and not linha.startswith('## '):
            titulo = linha[2:].strip()
            if titulo.lower().startswith('sumário'):
                continue
            itens.append(titulo)
    return '\n'.join('**%s**' % t for t in itens)


CSS = """
@page { size: A4; }

* { box-sizing: border-box; }

body {
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  font-size: 10.8pt;
  line-height: 1.55;
  color: #1a1a1a;
  margin: 0;
  text-align: justify;
  hyphens: auto;
}

h1 {
  font-size: 20pt;
  line-height: 1.2;
  margin: 0 0 14pt;
  padding-bottom: 6pt;
  border-bottom: 1.5pt solid #1a1a1a;
  page-break-before: always;
  page-break-after: avoid;
  text-align: left;
}
h1.capa { page-break-before: avoid; border-bottom: none; font-size: 34pt; margin-top: 60pt; }
h2 {
  font-size: 13pt;
  margin: 20pt 0 8pt;
  page-break-after: avoid;
  text-align: left;
  color: #111;
}
h3 {
  font-size: 11pt;
  margin: 14pt 0 6pt;
  page-break-after: avoid;
  text-align: left;
  color: #333;
  text-transform: uppercase;
  letter-spacing: .04em;
}
p { margin: 0 0 8pt; orphans: 2; widows: 2; }
ul, ol { margin: 0 0 10pt 16pt; padding: 0; }
li { margin-bottom: 4pt; }

blockquote {
  margin: 10pt 0;
  padding: 6pt 12pt;
  border-left: 2.5pt solid #999;
  background: #f6f4ef;
  font-size: 10pt;
  page-break-inside: avoid;
}
blockquote p { margin-bottom: 4pt; }

mark { background: #f2e6b8; }

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 8.8pt;
  line-height: 1.35;
  margin: 10pt 0 12pt;
  page-break-inside: avoid;
}
th, td { border: 0.5pt solid #bbb; padding: 3pt 5pt; text-align: left; vertical-align: top; }
th { background: #ecebe6; font-weight: 600; }

hr { border: none; border-top: 0.5pt solid #ccc; margin: 16pt 0; }

code {
  font-family: Consolas, "Courier New", monospace;
  font-size: 9pt;
  background: #f2f2f2;
  padding: 0 2pt;
}

.nova-pagina { page-break-before: always; }

.sumario { font-size: 10pt; }
.sumario p { margin: 10pt 0 2pt; }
.sumario ul { margin: 0 0 6pt 14pt; }
.sumario li { margin-bottom: 1pt; color: #333; }

.toc { list-style: none; margin: 10pt 0 0 0; padding: 0; }
.toc li {
  display: flex;
  align-items: baseline;
  margin-bottom: 11pt;
  font-size: 11.5pt;
}
.toc .p {
  margin-left: auto;
  padding-left: 12pt;
  color: #333;
  font-variant-numeric: tabular-nums;
}

.capa-meta { font-size: 11pt; line-height: 1.8; margin-top: 24pt; }
.capa-meta strong { display: inline-block; }
"""


HTML = """<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<title>Caderno de Estudo — ACT 2027 · Arte</title>
<style>%s</style>
</head>
<body>
%s
</body>
</html>
"""


def main():
    sec = seccoes_caderno()

    partes = []
    partes.append(normalizar(ler(os.path.join(LIVRO, '00-abertura.md'))).strip())
    partes.append('# Sumário\n\n<div class="sumario">')

    corpo_capitulos = []
    for numero, titulo, ficheiro in capitulos():
        aula = aula_como_capitulo(os.path.join(AULAS, ficheiro), numero, titulo)
        aula = numeros_para_digitos(aula)
        fonte = normalizar(fonte_do_caderno(sec[numero], numero))
        corpo_capitulos.append(aula + '\n\n## A fonte, palavra por palavra\n\n' + fonte)

    erros = normalizar(ler(os.path.join(LIVRO, '06-erros.md')))
    erros = erros.replace('<!--ERROS-->', tabela_de_erros())
    erros = erros.replace('<!--CARTOES-->', cartoes())

    apendice = normalizar(ler(os.path.join(LIVRO, '99-apendice.md')))
    apendice = apendice.replace('<!--PAGINAS-->', navegacao_do_caderno(sec[1], sec[4]))

    # sumário: lista HTML com marcadores que a segunda passagem preenche
    entradas = [('CAP%d' % n, 'Capítulo %d — %s' % (n, t)) for n, t, _ in capitulos()]
    entradas.append(('CAP6', 'Capítulo 6 — O caderno de erros'))
    entradas.append(('APENDICE', 'Apêndices'))
    itens = '\n'.join(
        '  <li><span class="t">%s</span><span class="p">__PAG_%s__</span></li>' % (t, k)
        for k, t in entradas)
    partes[1] = ('# Sumário\n\n<div class="sumario">\n<ul class="toc">\n'
                 + itens + '\n</ul>\n</div>')

    markdown = '\n\n---\n\n'.join([partes[0], partes[1]] + corpo_capitulos + [erros, apendice])

    md = MarkdownIt('gfm-like', {'linkify': False})
    markdown = re.sub(r'==(.+?)==', r'<mark>\1</mark>', markdown)
    corpo_html = md.render(markdown)

    # a capa não leva quebra de página antes
    corpo_html = corpo_html.replace('<h1>Caderno de Estudo</h1>', '<h1 class="capa">Caderno de Estudo</h1>', 1)

    # a abertura começa em página nova; «O que a prova pede» segue na mesma página
    corpo_html = corpo_html.replace('<h2>Como usar este livro</h2>',
                                    '<h2 class="nova-pagina">Como usar este livro</h2>', 1)

    destino = os.path.join(LIVRO, 'caderno.html')
    with io.open(destino, 'w', encoding='utf-8', newline='') as f:
        f.write(HTML % (CSS, corpo_html))

    palavras = len(re.sub(r'<[^>]+>', ' ', corpo_html).split())
    print('escrito: %s' % destino)
    print('palavras: %d  (aprox. %d páginas A4 a ~450 palavras/página)' % (palavras, palavras / 450))
    return 0


if __name__ == '__main__':
    sys.exit(main())
