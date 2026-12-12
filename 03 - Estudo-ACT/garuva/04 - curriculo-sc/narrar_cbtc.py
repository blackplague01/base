import re, json, urllib.request, wave, os, subprocess, sys, time

SAFE = re.compile(r'[^\x00-\x7F\u00C0-\u024F\s.,;:!?()\'"%-]')
CADERNO = r'C:\Users\marcu\Raven\03 - Estudo-ACT\garuva\04 - curriculo-sc\caderno_cbtc_garuva_2026.md'
SAIDA = r'C:\Users\marcu\Raven\03 - Estudo-ACT\garuva\04 - curriculo-sc\audio'
URL = 'http://127.0.0.1:8123/tts'
VOZ = 'dora'
ANDAMENTO = 1.05
TETO = 700

def limpar(texto):
    linhas = []
    skip_code = False
    for bruta in texto.replace('\r','').split('\n'):
        s = bruta.strip()
        if s.startswith('```'):
            skip_code = not skip_code
            continue
        if skip_code:
            continue
        if not s:
            linhas.append(''); continue
        if s.startswith('|'): continue
        if re.match(r'^[-=*_]{3,}$', s): continue
        s = re.sub(r'^#+\s*', '', s)
        s = re.sub(r'^>\s*\[!.*?\]\s*$', '', s)
        s = re.sub(r'^>\s*', '', s)
        s = re.sub(r'^\d+(\.\d+)*\.?\s+', '', s)
        s = re.sub(r'^[-*]\s+', '', s)
        linhas.append(s)
    t = '\n'.join(linhas)
    t = re.sub(r'\[([^\]]*)\]\([^\)]*\)', r'\1', t)
    t = t.replace('**', '').replace('*', '').replace('==', '').replace('`', '')
    t = t.replace('\u2192', ' para ').replace('\u2190', ' de ')
    t = t.replace('\u00d7', ' versus ')
    t = t.replace('\u00b7', ', ').replace('\u00a7', ' paragrafo ')
    t = t.replace('\u00ab', '').replace('\u00bb', '')
    t = re.sub(r'\bart\.\s*', 'artigo ', t)
    t = re.sub(r'\barts\.\s*', 'artigos ', t)
    t = t.replace('n\u00ba', 'numero ')
    t = re.sub(r'(?<=\d)\s*[\u2013\u2014]\s*(?=\d)', ' a ', t)
    t = re.sub(r'(?<=\d)\s*-\s*(?=\d)', ' a ', t)
    t = t.replace('\u2013', ', ').replace('\u2014', ', ')
    t = SAFE.sub(' ', t)
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r'\n{2,}', '\n', t)
    return t.strip()

def blocos(texto, teto=TETO):
    frases = re.split(r'(?<=[.!?;:])\s+', texto.replace('\n', ' '))
    actual = ''
    for f in frases:
        f = f.strip()
        if not f: continue
        if len(actual) + len(f) + 1 <= teto:
            actual = (actual + ' ' + f).strip()
        else:
            if actual: yield actual
            actual = f
    if actual: yield actual

def sintetizar(texto):
    corpo = json.dumps({'text': texto, 'voice': VOZ, 'speed': ANDAMENTO}).encode('utf-8')
    pedido = urllib.request.Request(URL, data=corpo, headers={'Content-Type': 'application/json; charset=utf-8'})
    with urllib.request.urlopen(pedido, timeout=900) as r:
        return r.read()

def juntar(wavs, destino):
    total = 0
    with wave.open(destino, 'wb') as saida:
        saida.setnchannels(1); saida.setsampwidth(2); saida.setframerate(24000)
        for dados in wavs:
            tmp = os.path.join(SAIDA, '_tmp.wav')
            with open(tmp, 'wb') as f: f.write(dados)
            with wave.open(tmp, 'rb') as ent:
                saida.writeframes(ent.readframes(ent.getnframes()))
                total += ent.getnframes() / float(ent.getframerate())
    return total

def para_mp3(wav_path):
    mp3 = wav_path[:-4] + '.mp3'
    try:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav_path,
                        '-codec:a', 'libmp3lame', '-b:a', '64k', '-ac', '1', '-ar', '24000', mp3], check=True)
        os.remove(wav_path)
        return True
    except Exception as e:
        print(f'  ffmpeg falhou ({e})')
        return False

def seccoes():
    with open(CADERNO, encoding='utf-8') as f:
        bruto = f.read()
    partes = re.split(r'(?m)^## ', bruto)
    result = []
    for i, p in enumerate(partes[1:], 1):
        titulo = p.split('\n',1)[0].strip()
        m = re.match(r'^(\d+)\.\s*(.+)$', titulo)
        numero = int(m.group(1)) if m else i
        nome = (m.group(2) if m else titulo).strip()
        result.append({'numero': numero, 'titulo': nome, 'corpo': p})
    return result

def main(argv):
    os.makedirs(SAIDA, exist_ok=True)
    queridas = [int(a) for a in argv[1:] if a.isdigit()]
    lista = [s for s in seccoes() if not queridas or s['numero'] in queridas]
    if not lista:
        print('Nenhuma secção.'); return 1

    print(f'Secções: {[s["numero"] for s in lista]} · voz {VOZ}', flush=True)
    for s in lista:
        texto = limpar(s['corpo'])
        peds = list(blocos(texto))
        letras = sum(len(p) for p in peds)
        print(f'\n[{s["numero"]}] {s["titulo"]} — {len(peds)} blocos · {letras} chars', flush=True)
        wavs = []
        t0 = time.time()
        for i, ped in enumerate(peds, 1):
            wavs.append(sintetizar(ped))
            d = time.time()-t0; prev = d/i*len(peds)
            print(f'  {i}/{len(peds)} · {len(ped)} chars · {d:.0f}s (falta ~{max(0,prev-d):.0f}s)', flush=True)
        slug = re.sub(r'[^a-z0-9]+', '-', s['titulo'].lower()).strip('-')
        destino = os.path.join(SAIDA, f'{s["numero"]:02d}-{slug}.wav')
        dur = juntar(wavs, destino)
        tmp = os.path.join(SAIDA, '_tmp.wav')
        if os.path.exists(tmp): os.remove(tmp)
        print(f'  WAV: {destino} · {dur/60:.1f} min', flush=True)
        if para_mp3(destino): print(f'  MP3: {destino[:-4]}.mp3', flush=True)

    print('\nFim.', flush=True)
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv))
