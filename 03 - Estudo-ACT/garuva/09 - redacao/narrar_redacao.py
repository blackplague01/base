import os, sys, json, urllib.request, wave, subprocess, time, re

URL = 'http://127.0.0.1:8123/tts'
VOZ = 'dora'
ANDAMENTO = 1.0
SAIDA = r'C:\Users\marcu\Raven\03 - Estudo-ACT\garuva\09 - redacao\audio'

TEXTOS = {
    "01-molde-curinga-redacao": """
Molde Curinga de Redação Modular para o Concurso de Garuva.
Quatro parágrafos de cinco a seis linhas cada.

Primeiro parágrafo. Introdução.
A Constituição Federal de 1988 assegura a educação como um direito de todos e dever do Estado, visando ao pleno desenvolvimento da pessoa e ao exercício da cidadania. Nesse cenário, ao analisar o tema proposto, percebe-se um desafio essencial para o cotidiano escolar. Torna-se imperativo, portanto, refletir sobre a importância da mediação pedagógica dos docentes, bem como o compromisso com a inclusão e a equidade social.

Segundo parágrafo. Desenvolvimento um. O papel da escola e do professor.
Em primeiro lugar, é fundamental destacar o papel mediador da escola no processo de ensino e aprendizagem. Sob essa ótica, os educadores atuam de forma intencional para transformar informações em conhecimento significativo e aplicável à vida. Quando a comunidade escolar negligencia ações direcionadas ao tema em questão, compromete-se a qualidade da formação dos estudantes. Dessa maneira, um planejamento pedagógico consistente é indispensável para promover o senso crítico e a emancipação dos educandos.

Terceiro parágrafo. Desenvolvimento dois. A função social e a inclusão.
Ademais, vale ressaltar a função social da escola pública no acolhimento à diversidade e na redução das desigualdades. Conforme preconiza a legislação educacional, a educação integral abrange o respeito às diferenças individuais e às distintas realidades dos educandos. Por essa razão, enfrentar os obstáculos atinentes ao tema requer práticas democráticas e humanizadas. Somente assim será garantido o direito fundamental de acesso, permanência e sucesso de todos os alunos.

Quarto parágrafo. Conclusão. A solução integrada.
Infere-se, portanto, que superar os desafios relacionados ao tema exige uma atuação conjunta e contínua. Cabe à equipe gestora e ao corpo docente elaborar projetos interdisciplinares que estimulem o diálogo e a participação ativa dos educandos, com o engajamento direto das famílias e da comunidade. Com essas medidas coordenadas, a escola cumprirá o seu compromisso republicano de construir uma sociedade mais justa, solidária e consciente.
""",

    "02-redacao-modelo-arte": """
Redação Modelo de Aplicação. Tema: O papel da Arte na formação integral do estudante da Educação Básica.

Introdução.
A Constituição Federal de 1988 e a Lei de Diretrizes e Bases da Educação Nacional, LDB número 9.394 de 1996, consagram a educação como um direito fundamental e instrumento indispensável para o pleno desenvolvimento humano. Nesse contexto, ao analisar o papel da Arte na formação integral do estudante da Educação Básica, evidencia-se a necessidade de superar concepções que tratam essa linguagem como mero entretenimento. Desse modo, torna-se premente examinar não apenas o potencial da Arte como instrumento pedagógico de expressão e mediação cultural, mas também sua dimensão inclusiva e plural, capaz de valorizar a diversidade sociocultural dos educandos.

Desenvolvimento um.
Em primeiro lugar, cabe destacar que a Arte constitui uma área de conhecimento sistematizado, conforme preconiza o Currículo Base do Território Catarinense, que reconhece as linguagens artísticas, Artes Visuais, Música, Teatro e Dança, como formas legítimas de apropriação do patrimônio cultural da humanidade. Sob a ótica histórico-crítica, o professor de Arte atua como mediador intencional, proporcionando ao estudante o desenvolvimento da sensibilidade estética, da criatividade e do pensamento crítico. Quando a escola negligencia o ensino qualificado de Arte, compromete a formação omnilateral dos sujeitos, reduzindo o currículo a uma perspectiva tecnicista e fragmentada, incapaz de responder às múltiplas dimensões do ser humano.

Desenvolvimento dois.
Ademais, é imperioso ressaltar a função social da Arte na garantia da equidade e no respeito à diversidade. Conforme determina a legislação educacional vigente, em especial as Leis 10.639 de 2003 e 11.645 de 2008, o ensino de Arte deve contemplar a história e a cultura afro-brasileira e indígena, reconhecendo a contribuição dessas matrizes à identidade nacional. Portanto, o enfrentamento da exclusão e do apagamento cultural demanda práticas pedagógicas dialógicas, que valorizem a singularidade de cada estudante e assegurem a todos o direito à fruição, à criação e à contextualização das produções artísticas, independentemente de origem social ou étnica.

Conclusão.
Infere-se, portanto, que consolidar o papel transformador da Arte na Educação Básica requer ações coordenadas e contínuas. Cabe à equipe gestora e ao corpo docente, em consonância com as diretrizes do Currículo Base do Território Catarinense e da Base Nacional Comum Curricular, implementar projetos interdisciplinares que integrem a comunidade local, valorizem a produção artística regional e ampliem o acesso dos estudantes às linguagens artísticas em suas múltiplas expressões. Por meio dessa atuação articulada e democrática, a escola pública cumprirá efetivamente seu papel republicano de formar cidadãos sensíveis, criativos e comprometidos com uma sociedade mais justa e plural.
"""
}

def blocos(texto, teto=600):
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
    with urllib.request.urlopen(pedido, timeout=300) as r:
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
        if os.path.exists(wav_path): os.remove(wav_path)
        return True
    except Exception as e:
        print(f'  ffmpeg erro ({e})')
        return False

def main():
    os.makedirs(SAIDA, exist_ok=True)
    print(f"Iniciando síntese de redação · voz '{VOZ}' · destino: {SAIDA}")
    
    for nome, txt in TEXTOS.items():
        print(f"\nGerando: {nome}...")
        peds = list(blocos(txt.strip()))
        wavs = []
        for i, ped in enumerate(peds, 1):
            print(f"  Bloco {i}/{len(peds)} ({len(ped)} caracteres)...", flush=True)
            wavs.append(sintetizar(ped))
            time.sleep(0.1)
        
        wav_file = os.path.join(SAIDA, f"{nome}.wav")
        dur = juntar(wavs, wav_file)
        tmp = os.path.join(SAIDA, '_tmp.wav')
        if os.path.exists(tmp): os.remove(tmp)
        print(f"  Juntado com sucesso: {dur:.1f} segundos ({dur/60:.2f} min)")
        if para_mp3(wav_file):
            print(f"  MP3 final: {os.path.join(SAIDA, f'{nome}.mp3')}")

    print("\nTodos os áudios foram gerados com sucesso!")

if __name__ == '__main__':
    main()
