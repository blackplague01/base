# -*- coding: utf-8 -*-
"""narrar.py — a voz do Caderno de Estudo (ACT 2027 · Arte)

Lê `caderno_estudo_act_2027_arte.md`, limpa o markdown que não se pode ler em
voz alta (tabelas, negritos, wikilinks), corta em blocos de fala e pede cada
bloco ao tts_bridge (Kokoro, voz `dora`, 24 kHz mono). Junta tudo num WAV por
secção e, se houver ffmpeg, converte para MP3 64 kbps.

Uso:
    python narrar.py            # todas as secções
    python narrar.py 5          # só a secção 5 (História da Arte)
    python narrar.py 4 5        # secções 4 e 5

O servidor tem de estar de pé em http://127.0.0.1:8123 (tts_bridge/iniciar.ps1).
Nada é inventado: o texto narrado é o do caderno, palavra por palavra — só sai
o que é formatação.
"""

import json
import os
import re
import subprocess
import sys
import time
import urllib.request
import wave

BASE = os.path.dirname(os.path.abspath(__file__))
CADERNO = os.path.join(BASE, 'caderno_estudo_act_2027_arte.md')
SAIDA = os.path.join(BASE, 'audio')
URL = 'http://127.0.0.1:8123/tts'
VOZ = 'dora'
ANDAMENTO = 1.05          # 1.0 = natural
TETO = 700                # chars por bloco de síntese


def limpar(texto: str) -> str:
    """Markdown -> prosa que se pode ouvir."""
    linhas = []
    for bruta in texto.replace('\r', '').split('\n'):
        s = bruta.strip()
        if not s:
            linhas.append('')
            continue
        if s.startswith('|'):                      # tabelas são navegação, não matéria
            continue
        if re.match(r'^[-=*_]{3,}$', s):           # réguas
            continue
        if re.match(r'^\[\[.*\]\]$', s):           # axiomas soltos
            continue
        s = re.sub(r'^#+\s*', '', s)
        s = re.sub(r'^>\s*', '', s)
        s = re.sub(r'^\d+(\.\d+)*\.?\s+', '', s)   # "1. O Mapa" lê-se mal
        s = re.sub(r'^[-*]\s+', '', s)
        linhas.append(s)
    t = '\n'.join(linhas)

    t = re.sub(r'\[\[([^\]|]*)\|([^\]]*)\]\]', r'\2', t)
    t = re.sub(r'\[\[([^\]]*)\]\]', r'\1', t)
    t = t.replace('**', '').replace('==', '').replace('`', '')
    t = t.replace('→', ' para ').replace('←', ' de ')
    t = t.replace('×', ' versus ')
    t = t.replace('·', ', ').replace('§', ' parágrafo ')
    t = t.replace('«', '').replace('»', '').replace('“', '').replace('”', '')
    t = re.sub(r'\bart\.\s*', 'artigo ', t)
    t = re.sub(r'\barts\.\s*', 'artigos ', t)
    t = re.sub(r'\bp\.\s*', 'página ', t)
    t = re.sub(r'\bpp\.\s*', 'páginas ', t)
    t = t.replace('nº', 'número ').replace('Nº', 'número ')
    t = re.sub(r'(?<=\d)\s*[–—]\s*(?=\d)', ' a ', t)   # 476–613 -> 476 a 613
    t = re.sub(r'(?<=\d)\s*-\s*(?=\d)', ' a ', t)      # 25-26   -> 25 a 26
    t = t.replace('—', ', ').replace('–', ', ')
    t = re.sub(r'[^\x00-\x7FáàâãéêíóôõúüçÁÀÂÃÉÊÍÓÔÕÚÜÇ'
               r'0-9\s.,;:!?()\'"\-%]', ' ', t)
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r'\n{2,}', '\n', t)
    return t.strip()


def blocos(texto: str, teto: int = TETO):
    """Corta em blocos que terminam em pontuação — nunca a meio de uma ideia."""
    frases = re.split(r'(?<=[.!?;:])\s+', texto.replace('\n', ' '))
    actual = ''
    for f in frases:
        f = f.strip()
        if not f:
            continue
        if len(actual) + len(f) + 1 <= teto:
            actual = (actual + ' ' + f).strip()
        else:
            if actual:
                yield actual
            actual = f
    if actual:
        yield actual


def sintetizar(texto: str) -> bytes:
    corpo = json.dumps({'text': texto, 'voice': VOZ, 'speed': ANDAMENTO}).encode('utf-8')
    pedido = urllib.request.Request(
        URL, data=corpo, headers={'Content-Type': 'application/json; charset=utf-8'}
    )
    with urllib.request.urlopen(pedido, timeout=900) as r:
        return r.read()


def juntar(wavs, destino: str) -> float:
    """Escreve um WAV único (todos vêm do mesmo motor: 24 kHz mono 16-bit)."""
    total = 0
    with wave.open(destino, 'wb') as saida:
        saida.setnchannels(1)
        saida.setsampwidth(2)
        saida.setframerate(24000)
        for dados in wavs:
            caminho = open_temp(dados)
            with wave.open(caminho, 'rb') as ent:
                saida.writeframes(ent.readframes(ent.getnframes()))
                total += ent.getnframes() / float(ent.getframerate())
    return total


def open_temp(dados: bytes) -> str:
    caminho = os.path.join(SAIDA, '_tmp_bloco.wav')
    with open(caminho, 'wb') as f:
        f.write(dados)
    return caminho


def para_mp3(wav_path: str) -> bool:
    mp3 = wav_path[:-4] + '.mp3'
    try:
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav_path,
             '-codec:a', 'libmp3lame', '-b:a', '64k', '-ac', '1', '-ar', '24000', mp3],
            check=True,
        )
        return True
    except Exception as e:  # noqa: BLE001
        print(f'  ffmpeg falhou ({e}); fica o WAV', flush=True)
        return False


def seccoes():
    with open(CADERNO, encoding='utf-8') as f:
        bruto = f.read()
    partes = re.split(r'(?m)^# ', bruto)
    saida = []
    for p in partes[1:]:
        titulo = p.split('\n', 1)[0].strip()
        m = re.match(r'^(\d+)\.\s*(.+)$', titulo)
        numero = int(m.group(1)) if m else len(saida) + 1
        nome = (m.group(2) if m else titulo).strip()
        saida.append({'numero': numero, 'titulo': nome, 'corpo': p})
    return saida


def main(argv):
    os.makedirs(SAIDA, exist_ok=True)
    queridas = [int(a) for a in argv[1:] if a.isdigit()]
    lista = [s for s in seccoes() if not queridas or s['numero'] in queridas]
    if not lista:
        print('nada a narrar')
        return 1

    print(f'secções: {[s["numero"] for s in lista]} · voz {VOZ} · andamento {ANDAMENTO}', flush=True)
    for s in lista:
        texto = limpar(s['corpo'])
        pedacos = list(blocos(texto))
        letras = sum(len(p) for p in pedacos)
        print(f'\n[{s["numero"]}] {s["titulo"]} — {len(pedacos)} blocos · {letras} chars', flush=True)

        wavs = []
        t0 = time.time()
        for i, pedaco in enumerate(pedacos, 1):
            wavs.append(sintetizar(pedaco))
            decorrido = time.time() - t0
            previsto = decorrido / i * len(pedacos)
            print(f'  {i}/{len(pedacos)} · {len(pedaco)} chars · '
                  f'{decorrido:.0f}s (falta ~{max(0, previsto - decorrido):.0f}s)', flush=True)

        nome = f'{s["numero"]:02d}-{re.sub(r"[^a-z0-9]+", "-", s["titulo"].lower()).strip("-")}'
        destino = os.path.join(SAIDA, nome + '.wav')
        duracao = juntar(wavs, destino)
        tmp = os.path.join(SAIDA, '_tmp_bloco.wav')
        if os.path.exists(tmp):
            os.remove(tmp)
        print(f'  WAV: {destino} · {duracao/60:.1f} min', flush=True)
        if para_mp3(destino):
            print(f'  MP3: {destino[:-4]}.mp3', flush=True)

    print('\nfim', flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
