# -*- coding: utf-8 -*-
"""numeros.py — para o livro impresso: números soletrados -> dígitos.

As aulas foram escritas para ser ouvidas («artigo cinquenta e quatro»), e o áudio
precisa disso. No papel, não: aqui converte-se só em contextos seguros —
artigos, incisos, leis, séculos e anos — e deixa-se a prosa em paz.
"""

import re

VAL = {
    'um': 1, 'uma': 1, 'dois': 2, 'duas': 2, 'três': 3, 'tres': 3, 'quatro': 4, 'cinco': 5,
    'seis': 6, 'sete': 7, 'oito': 8, 'nove': 9, 'dez': 10, 'onze': 11, 'doze': 12,
    'treze': 13, 'catorze': 14, 'quatorze': 14, 'quinze': 15, 'dezasseis': 16, 'dezesseis': 16,
    'dezassete': 17, 'dezessete': 17, 'dezoito': 18, 'dezanove': 19, 'dezenove': 19,
    'vinte': 20, 'trinta': 30, 'quarenta': 40, 'cinquenta': 50, 'sessenta': 60,
    'setenta': 70, 'oitenta': 80, 'noventa': 90, 'cem': 100, 'cento': 100,
    'duzentos': 200, 'trezentos': 300, 'quatrocentos': 400, 'quinhentos': 500,
    'seiscentos': 600, 'setecentos': 700, 'oitocentos': 800, 'novecentos': 900,
}

ROMANOS = {18: 'XVIII', 19: 'XIX', 20: 'XX', 21: 'XXI'}

_PALAVRAS = '|'.join(sorted(VAL, key=len, reverse=True))
_CORPO = r'(?:(?:%s)|mil)(?:\s+e\s+(?:(?:%s)|mil))*' % (_PALAVRAS, _PALAVRAS)
FRASE = re.compile(r'\b' + _CORPO + r'\b', re.I)
INTERVALO = re.compile(r'\b(artigos?)\s+(' + _CORPO + r')\s+a\s+(' + _CORPO + r')\b', re.I)


def valor(frase):
    total = 0
    for palavra in frase.lower().split():
        if palavra == 'e':
            continue
        if palavra == 'mil':
            total = (total or 1) * 1000
        else:
            total += VAL[palavra]
    return total


def _lei(n):
    return '{:,}'.format(n).replace(',', '.')


def converter(texto):
    # 1) intervalos: «artigos cinquenta e três a cinquenta e nove» -> «artigos 53 a 59»
    texto = INTERVALO.sub(lambda m: '%s %d a %d' % (m.group(1), valor(m.group(2)), valor(m.group(3))),
                          texto)

    # 2) número isolado, conforme a palavra que o anuncia
    def troca(m):
        antes = texto[max(0, m.start() - 12):m.start()].lower().rstrip()
        n = valor(m.group(0))
        if re.search(r'artigos?$', antes) or re.search(r'incisos?$', antes):
            return str(n)
        if re.search(r'(lei|ldb|resolução|decreto)$', antes):
            return _lei(n)
        if re.search(r'século$', antes) and n in ROMANOS:
            return ROMANOS[n]
        if n >= 1000:
            return str(n)
        return m.group(0)

    texto = FRASE.sub(troca, texto)
    texto = re.sub(r'\b(\d+)\s+por cento\b', r'\1%', texto)
    return texto
