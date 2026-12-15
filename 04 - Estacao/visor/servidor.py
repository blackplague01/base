#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Visor da Raven — o rosto FORA do jogo.

Observador PASSIVO. Nao escreve, nao toca no jogo: so LE a fala CRUA (com as
tags) e transmite a expressao da Raven para o navegador via SSE. O rosto e
100% HTML/JS — nenhuma engine nova.

Fonte primaria (TUI): o plugin do opencode despeja a fala no canal do TUI.

    opencode -> canal_tui.json (fala CRUA, com as tags)
        -> este servidor (parser deterministico das tags reais)
        -> /eventos (SSE) -> rosto no navegador

Fonte opcional (jogo): o outbox que o `ponte_auto.ps1` alimenta. Fica atras da
flag --outbox porque, com o jogo aberto, o corpo 3D ja e o observador natural —
espelhar aqui seria duplicar a mesma expressao em duas superficies.

Regra de ouro: UM estado, N observadores. Este processo nunca e dono de nada;
ele so escuta o que o motor ja escreveu.

Uso:
    python servidor.py            # sobe em http://127.0.0.1:8770 (canal do TUI)
    python servidor.py --outbox   # tambem espelha o outbox do jogo
    python servidor.py --porta 8771
    python servidor.py --abrir    # abre o navegador ao subir
"""

import argparse
import copy
import json
import os
import re
import secrets
import socket
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from queue import Queue, Empty
from urllib.parse import parse_qs, urlparse

# ==A EVOLUÇÃO MORA NUM MÓDULO PRÓPRIO (2026-10-25):== funções puras, testáveis sem
# servidor (`evolucao.py` / `test_evolucao.py`). O hub é só o escritor que as chama.
_SRC_DIR = Path(__file__).resolve().parent
if str(_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(_SRC_DIR))
import evolucao as _evolucao_mod  # noqa: E402
import injetor_expressoes as _expressoes_mod  # noqa: E402
import visao_episodica as _visao_mod  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
# O CRM e' opcional: se o pacote faltar/estiver partido, o hub continua a ser
# a estacao (rosto, rede, MCP) em vez de morrer no arranque.
try:
    from atendimento import api as atendimento_api
except Exception as _exc:  # noqa: BLE001 - arranque nunca dependente do CRM
    atendimento_api = None
    print(f"[atendimento] indisponivel: {_exc}")

# ─────────────────────────────────────────────────────────────────────────────
# Localizacao do canal (mesma arvore que o ponte_auto.ps1 usa)
# ─────────────────────────────────────────────────────────────────────────────

PROJECT_NAME_PADRAO = "abismo"


def _achar_raiz() -> Path:
    """Encontra a raiz do projeto do jogo (ABISMO_HOME) para ler project.godot / addon."""
    env_abismo = os.environ.get("ABISMO_HOME", "").strip()
    if env_abismo and (Path(env_abismo) / "project.godot").is_file():
        return Path(env_abismo).resolve()
    padrao = Path.home() / "Documents" / "abismo"
    if (padrao / "project.godot").is_file():
        return padrao
    aqui = Path(__file__).resolve().parent
    for _ in range(8):
        if (aqui / "project.godot").is_file():
            return aqui
        if aqui.parent == aqui:
            break
        aqui = aqui.parent
    return padrao


def _achar_raven_home() -> Path:
    """Encontra a casa soberana da Raven (RAVEN_HOME: Palacio + Estacao + Oficio)."""
    env_raven = os.environ.get("RAVEN_HOME", "").strip()
    if env_raven and Path(env_raven).is_dir():
        return Path(env_raven).resolve()
    # servidor.py vive em <RAVEN_HOME>/04 - Estacao/visor/servidor.py
    candidato = Path(__file__).resolve().parent.parent.parent
    if (candidato / "01 - Raven").is_dir():
        return candidato
    padrao = Path.home() / "Raven"
    if padrao.is_dir():
        return padrao
    return candidato


def _nome_do_projeto(raiz: Path) -> str:
    cfg = raiz / "project.godot"
    if cfg.is_file():
        try:
            for linha in cfg.read_text(encoding="utf-8", errors="ignore").splitlines():
                m = re.match(r'\s*config/name\s*=\s*"([^"]+)"', linha)
                if m:
                    return m.group(1).strip()
        except OSError:
            pass
    return PROJECT_NAME_PADRAO


RAIZ = _achar_raiz()
RAVEN_HOME = _achar_raven_home()
PROJECT_NAME = _nome_do_projeto(RAIZ)
USERDATA = Path(os.environ.get("APPDATA", "")) / "Godot" / "app_userdata" / PROJECT_NAME
HELP_DIR = USERDATA / "companion_memories" / "help"
OUTBOX_DIR = HELP_DIR / "outbox"
VISTOS_PATH = HELP_DIR / "visor_vistos.json"

PASTA_VISOR = Path(__file__).resolve().parent
# A consola e o Palácio: o hub é o único que pode GRAVAR (o browser não escreve
# em RAVEN_HOME nem em public/). O gesto chega em bytes (GLB já montado pelo console).
PASTA_CONSOLA = PASTA_VISOR.parent / "consola"
PASTA_ANIMS = PASTA_CONSOLA / "public" / "assets" / "anims"
PASTA_GESTOS = RAVEN_HOME / "01 - Raven" / "memoria" / "gestos"
PASTA_STUDIO_VRM = Path.home() / "Downloads" / "ImageToVRMPose_v1.5.1_free" / "ImageToVRMPose"
FICHEIRO_STUDIO_VRM = PASTA_STUDIO_VRM / "Image to VRM Pose.html"
PASTA_ATENDIMENTO_WEB = PASTA_VISOR / "atendimento_web"
# O QUE O iPAD ENVIA AO PC (ficheiros escolhidos no Safari) fica AQUI, no disco
# do PC — ==o iPad entrega; o Blackplague guarda e vê.==
PASTA_RECEBIDOS = PASTA_VISOR / "recebidos"
CANAL_TUI = PASTA_VISOR / "canal_tui.json"
CANAL_VISAO = PASTA_VISOR / "canal_visao.json"
# O CANAL DO PENSAMENTO (F6): o raciocinio (reasoning) do agente — o 💭. Canal
# PROPRIO para nao poluir a fala; e' efemero (o ficheiro e' reescrito a cada
# update e nao guarda historia).
PENSAMENTO_PATH = PASTA_VISOR / "canal_pensamento.json"
# A FALA PARCIAL (2026-10-20): o texto do assistente enquanto cresce. O hub
# encaminha-o por SSE para a consola começar o TTS na primeira frase.
FALA_PARCIAL_PATH = PASTA_VISOR / "canal_fala_parcial.json"
ATIVIDADE_PATH = PASTA_VISOR / "canal_atividade.json"
# O SELETOR DE PROVIDER (o plugin do opencode e' quem o escreve): o CANAL (a
# lista + o modelo atual) e o PEDIDO (a escolha do Criador, que o plugin aplica
# na API global do opencode). O hub so' PASSA — nunca inventa um provider.
PROVIDER_PATH = PASTA_VISOR / "canal_provider.json"
PEDIDO_PROVIDER_PATH = PASTA_VISOR / "pedido_provider.json"
# A FILA DE FALAS: um ficheiro por mensagem. ==O canal unico era last-write-wins:
# duas falas em 19 ms perdiam a primeira.== O plugin drena esta pasta; o
# `fala_usuario.json` deixa de ser escrito (fica so' como arquivo do canal antigo).
PASTA_FALAS = PASTA_VISOR / "falas"
# A PERGUNTA / A PERMISSAO (o plugin do opencode e' quem a escreve): o CANAL (o
# pedido pendente — uma permissao com once/always/reject, ou uma pergunta com
# opcoes) e a RESPOSTA (a escolha do Criador, que o plugin entrega ao opencode).
# ==A consola passa a SER o opencode: pergunta e liberta, como no TUI.==
PERGUNTA_PATH = PASTA_VISOR / "canal_pergunta.json"
RESPOSTA_PERGUNTA_PATH = PASTA_VISOR / "resposta_pergunta.json"
# AS STATS DA SESSAO (tokens/custo REAIS) — escritas pelo plugin, so' lidas aqui.
STATS_PATH = PASTA_VISOR / "canal_stats.json"
# O MCP: o estado dos servidores MCP (a pagina de Administracao mostra-os).
MCP_PATH = PASTA_VISOR / "canal_mcp.json"
# A MEMORIA VIVA (P2): o ULTIMO movimento no Palacio (o plugin publica-o a partir
# do file.watcher). ==O hub nao vigia o disco: ele so' passa o sinal ao browser==,
# que acende o no' e actualiza a fronteira do dia.
MEMORIA_PATH = PASTA_VISOR / "canal_memoria.json"
# AS SESSOES (as conversas REAIS do opencode): o registo que o plugin publica —
# nome, datas e artefactos. ==A consola deixa de chamar «sessao» ao PID: passa a
# ver a lista verdadeira, com a VIVA marcada.==
SESSOES_PATH = PASTA_VISOR / "canal_sessoes.json"
# O DIRECTORIO DAS SESSOES (F2): um directório por conversa — `sessoes/<ses>/`
# com o FIO (a conversa lida da FONTE) e as STATS daquela conversa. ==Um dono por
# ficheiro: quem escreve e' o PLUGIN; o hub so' LE.== Sem o directório, a consola
# mostra o FRIO (e cai na copia de arranque) — nunca uma conversa inventada.
PASTA_SESSOES = PASTA_VISOR / "sessoes"
# Os canais que uma sessao pode ter. ==Lista branca: nao se le o que nao existe
# (nem se sai do directório pelo nome da sessao).==
CANAIS_SESSAO = ("fio", "stats", "atividade", "pensamento", "pergunta", "resposta")
# O GOVERNO DAS SESSOES (F3): a consola PEDE uma accao (nascer, resumir,
# partilhar, arquivar, apagar, reverter, duplicar); o hub VALIDA-a contra a lista
# branca, grava o pedido e AUDITA-o. Quem fala com o opencode e' o PLUGIN — ==o
# hub nao governa conversas: PASSA o pedido, e o DESFECHO volta pelo mesmo canal.==
PEDIDO_SESSAO_PATH = PASTA_VISOR / "pedido_sessao.json"
RESPOSTA_SESSAO_PATH = PASTA_VISOR / "resposta_sessao.json"
# A VIVA (F5.d): a sessao que a CONSOLA esta' a MOSTRAR. ==Quem ve e' quem manda:==
# o plugin le-a e passa a espelhar essa conversa no canal global (barra · 💭 ·
# cartao) — para a estacao parecer duas TUIs, e nao um bolso so'. Escrita pela
# consola (POST), lida pelo plugin.
VIVA_PATH = PASTA_VISOR / "viva.json"
# A REDE (os N observadores): o recenseamento dos nos que se anunciam. O hub e'
# a autoridade — o TOKEN e' dele; um no' so' entra com a chave. ==Um estado, N
# observadores — e o controlo pela rede comeca por saber QUEM sao os observadores.==
REDE_PATH = PASTA_VISOR / "rede.json"
# A F1 — O CONTROLO (as acoes com alvo): o hub recebe um comando e ROTEIA-o. O
# `comando.json` guarda o ultimo comando ACEITE (e' o canal que um no' executor
# leria); a `rede_auditoria.json` e' o registo APPEND-ONLY de quem pediu o que.
# ==A leitura pode ser aberta na LAN; a ESCRITA nunca — so' com o token.==
COMANDO_PATH = PASTA_VISOR / "comando.json"
AUDITORIA_PATH = PASTA_VISOR / "rede_auditoria.json"
# AS TAREFAS DO NO' — a porta SEGURA das maos. Um mapa `nome -> comando` que vive
# NA MAQUINA (em `tarefas.json`): a rede so' NOMEIA o gesto, ==nunca escreve a
# linha.== As receitas versionam-se com o projeto e leem-se com os olhos.
TAREFAS_PATH = PASTA_VISOR / "tarefas.json"
# OS APELIDOS: dar ENDERECO a um nome. `{"Golem": "no:DESKTOP-SKS8FD7"}` — a rede
# nomeia o servo e o hub resolve. ==O nome vira mao (alvo).== Leitura passiva.
APELIDOS_PATH = PASTA_VISOR / "apelidos.json"
# O proprio hub e' um NO' (a autoridade tambem esta' na rede). Um comando
# endereçado a ELE executa-se AQUI — nao se roteia para uma caixa que ninguem le.
NODE_ID = f"hub:{socket.gethostname()}"
# O PULSO DO JOGO: a vida interior (desejo, sanidade, postura...) que o MOTOR
# publica. Aditivo e degradavel — se o jogo nao correr, o ficheiro nao existe.
PULSO_PATH = PASTA_VISOR / "estado_jogo.json"
# A MENTE JA EMITE: o snapshot REAL do motor (Canal 1 — Olhos Remotos) vive em
# user://. O visor deixa de ler a casa vazia e passa a olhar para o ficheiro
# verdadeiro — a raiz USERDATA que este hub ja conhece.
SNAPSHOT_PATH = USERDATA / "companion_memories" / "runtime" / "snapshot.json"
DESEJO_PATH = USERDATA / "companion_memories" / "runtime" / "raven_desejo.json"
# O PALACIO: a memoria canonica da Raven (RAVEN_HOME/01 - Raven). O grafo 'acesso' le daqui —
# nos = notas, arestas = axonios [[..]]. Leitura passiva: nunca se escreve aqui.
MEMORIAL_DIR = RAVEN_HOME / "01 - Raven"

# Canal em uso. `--canal` troca-o (testes isolados: nunca se escreve no canal
# vivo do TUI para ensaiar).
CANAL_ATIVO = CANAL_TUI

# Estaticos servidos ao navegador (bibliotecas e assets). A chave e o prefixo
# da rota; o valor e a pasta. Nada fora daqui e alcancavel.
ESTATICOS = {
    "/vendor/": PASTA_VISOR / "vendor",
    "/assets/": PASTA_VISOR / "assets",
    # A VOZ REAL DO MOTOR: os 21 sons do AudioContextBank vivem no addon. O visor
    # deixa de estar mudo excepto pelo TTS — o rosto passa a poder ser OUVIDO.
    "/sfx/": RAIZ / "addons" / "raven_copilot" / "assets" / "audio" / "sfx",
    # AS IMAGENS DA RAVEN: a pasta partilhada de onde o chat carrega as imagens
    # embebidas (`![...](/img/nome.png)`). E' o que faz o chat ter OLHOS — nos
    # dois sentidos: eu mostro capturas, o Criador larga imagens.
    "/img/": PASTA_VISOR / "imagens",
    # O KIT DE TRANSFERENCIA: o que o Criador leva para OUTRA maquina (o no-agente
    # + as receitas + o lancador). ==Nunca leva o token== — a chave entrega-se
    # por fora, a mao.
    "/kit/": PASTA_VISOR / "transferir",
}
MIMES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".map": "application/json; charset=utf-8",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".py": "text/x-python; charset=utf-8",
    ".bat": "text/plain; charset=utf-8",
    ".zip": "application/zip",
}

# FICHEIROS QUE NUNCA SE SERVEM POR HTTP (mesmo com a rota a bater certo): o
# TOKEN (`rede.json`) e os CANAIS INTERNOS. Sem esta lista, `/rede.json` sairia
# na LAN e ==qualquer um leria a chave da rede.== A leitura pode ser aberta; a
# CHAVE, nunca.
PROIBIDOS = {
    "rede.json", "rede_auditoria.json", "comando.json", "fala_usuario.json",
    "pedido_provider.json", "canal_provider.json", "canal_stats.json",
    "canal_mcp.json", "canal_atividade.json", "canal_pensamento.json",
    "canal_memoria.json", "canal_sessoes.json", "canal_visao.json",
    "canal_fala_parcial.json", "visao_episodica.json",
    "canal_tui.json", "mordomo.log", "visor_vistos.json",
    "pedido_sessao.json", "viva.json",
    "atendimento.db", "atendimento_token.txt", "clientes.csv",
}


def _proibido_servir(nome: str) -> bool:
    """True se o ficheiro pedido nao pode sair por HTTP (segredo/interno)."""
    n = nome.lower()
    if n in PROIBIDOS:
        return True
    if n.startswith(("canal_", "fala_", "resposta_")):
        return True
    return n.endswith((".log", ".claim"))

# ─────────────────────────────────────────────────────────────────────────────
# Mapeamentos canonicos (espelham o motor — nunca inventados)
# ─────────────────────────────────────────────────────────────────────────────

# Fonte: VoiceBankSubsystem.INTENT_STATE_MAP + semântica viva da Raven
INTENT_STATE_MAP = {
    # Emocionais e comportamentais
    "tristeza": "Tristeza",
    "medo": "Medo",
    "danca": "Alegria",
    "contemplacao": "Contemplacao",
    "alegria": "Alegria",
    "sorriso": "Alegria",
    "divertida": "Divertida",
    "afeto": "Afeto",
    "intimo": "Intimo",
    "desejo": "Desejo",
    "tesao": "Desejo",
    "seducao": "Desejo",
    "paixao": "Desejo",
    "concordancia": "Concordancia",
    "alivio": "Alivio",
    "surpresa": "Surpresa",
    "choque": "Surpresa",
    "raiva": "Raiva",
    "dor": "Dor",
    "duvida": "Duvida",
    "curiosidade": "Curiosidade",
    "sussurro": "Sussurro",
    "vigilia": "Vigilia",
    "foco": "Foco",
    "misterio": "Duvida",
    "ironia": "Divertida",
    # Os 4 estados que tinham voz no motor e nenhuma porta aqui (2026-10-15)
    "coleta": "Coleta",
    "corvo": "Corvo",
    "frustracao": "Frustracao",
    "negacao": "Negacao",
    # Diálogo / Fala ativa
    "conversar": "Conversa",
    "falar": "Conversa",
    "dialogo": "Conversa",
}

# Animacao emocional -> estado (aproximacao deterministica, documentada)
ANIM_STATE_MAP = {
    "joyful_jump": "Alegria",
    "kiss": "Afeto",
    "bashful": "Afeto",
    "thinking": "Contemplacao",
    "crying": "Tristeza",
    "terrified": "Medo",
    "zombie_scream": "Medo",
    "teeter": "Surpresa",
    "surprised_male": "Surpresa",
    "angry": "Raiva",
    "yelling": "Raiva",
    "stomach_hit": "Dor",
    "death": "Dor",
    "dying_alt": "Dor",
    "taunt": "Divertida",
    "yawn": "Vigilia",
    "leaning": "Vigilia",
    "praying": "Contemplacao",
    "talking_01": "Conversa",
    "talking_02": "Conversa",
    "sitting_talking": "Conversa",
    "shrugging": "Duvida",
    # Corpo da consola (2026-10-23): as tags [ANIM:] da estação também
    # escolhem a cara. Sem isto, o gesto acontecia com o rosto parado noutra emoção.
    "olhar": "Curiosidade",
    "pose_raven": "Foco",
    "bracos_cruzados": "Contemplacao",
    "apresentacao": "Foco",
    "saudacao": "Afeto",
    "paz": "Alegria",
    "mira": "Vigilia",
    "pose_apontando": "Vigilia",
    "festa": "Alegria",
    "muita_duvida": "Alegria",
}

# Som -> estado. FONTE UNICA: o AudioContextBank do motor (invertido).
# O visor tinha 4 leituras erradas contra o motor: awesome (Foco, nao Alegria),
# sigh (Tristeza, nao Alivio), oh_no (Frustracao, nao Medo), gasp (Medo, nao
# Surpresa). Aqui o som leva ao MESMO estado que o motor lhe deu.
SOUND_STATE_MAP = {
    "awesome": "Foco",
    "laughter": "Alegria",
    "uhm_negative": "Duvida",
    "sorprise": "Surpresa",
    "sigh": "Tristeza",
    "oh_no": "Frustracao",
    "yes": "Concordancia",
    "crow": "Corvo",
    "coleta": "Coleta",
    "no": "Negacao",
    "hmm": "Curiosidade",
    "pain": "Dor",
    "angry": "Raiva",
    "gasp": "Medo",
    "alivio": "Alivio",
    "whisper": "Sussurro",
    "hehehehe": "Divertida",
    "humming": "Contemplacao",
    "kissing_lips": "Afeto",
    "horny_sigh": "Intimo",
    "breathing": "Vigilia",
}

# Tipos de [INTENCAO:] que sao de pura postura/acao fisica
INTENT_NEUTRO = {"sentar", "levantar", "orar", "agachar",
                 "rastejar", "repouso", "parar_danca"}

# Tags que interessam ao rosto
TAGS_EXPRESSIVAS = {
    "INTENCAO": "intencao", "INTENT": "intencao", "ATUAR": "intencao",
    "EXPRESSAR": "intencao",
    "SOUND": "som", "EMOTE": "emote", "ANIM": "anim",
    "POSTURA": "postura", "POSTURE": "postura",
    "DANCE": "danca", "STOP_DANCE": "stop_danca",
}

# Regex de tag: [NOME] ou [NOME:corpo]  (nome em MAIUSCULAS, sem acento)
TAG_RE = re.compile(r"\[([A-Z][A-Z0-9_]*)(?::([^\]]*))?\]")
# Regex de frase: termina em . ! ? … (com aspas/parênteses opcionais).
# Serve para as ações por frase (o `frases[]` do evento).
FRASE_RE = re.compile(r"[^.!?…]+[.!?…]+[\"')\]]?")

# Dicionários léxicos de sentimento para quando a Raven fala em linguagem natural sem tags.
# Curado 2026-10-15 (medido): os radicais ambiguos foram removidos — "vazio" e' a
# cosmologia do projeto (nao tristeza), "chega"/"basta" sao conjuncoes, "pele"/"corpo"/
# "toque"/"vontade" sao anatomia tecnica. Sem eles, a fala tecnica deixa de ser lida
# como Raiva/Tristeza/Desejo — 3 de 8 falhas medidas passaram a 0.
TERMOS_SENTIMENTO = [
    ("Tristeza", ["triste", "lament", "pena", "choro", "chorar", "lagrim", "dor", "perda",
                  "solidao", "abandono", "infeliz", "desanimo", "sinto muito",
                  "desculpa", "luto", "pesad", "angustia", "desespero", "magoa"]),
    ("Alegria", ["feliz", "alegr", "sorri", "rir", "riso", "gargalh", "maravilh", "otim",
                 "adorei", "obrigad", "lind", "perfeit", "animad", "haha", "hehe", "kwh",
                 "legal", "excelente", "adoro", "radiante", "festa", "celebr",
                 "content", "grat", "satisfeit"]),
    ("Medo", ["medo", "terror", "panico", "assust", "sombra", "perigo", "treme", "arrepio",
              "pesadelo", "monstro", "fuga", "socorro", "fugir", "ameaca"]),
    ("Raiva", ["raiva", "odio", "furios", "irritad", "maldit", "destru", "inferno",
               "odeio", "odiar", "canalha", "traicao"]),
    ("Surpresa", ["nossa", "uau", "inacreditavel", "surpres", "chocad", "meu deus", "puxa"]),
    ("Curiosidade", ["curios", "interessante", "como funciona", "o que e", "me conte",
                     "fascinante", "descobrir", "investigar", "explicar"]),
    ("Duvida", ["sera", "nao sei", "duvida", "talvez", "estranho", "confus", "incerto"]),
    ("Afeto", ["amor", "carinho", "querid", "amigo", "amiga", "juntos", "cuidar", "abrac",
               "afeto", "especial", "gosto de voce", "conte comigo"]),
    ("Desejo", ["desejo", "tesao", "atraente", "seduz", "beijo", "beijar", "querer",
                "linda", "delicia", "gostosa", "intimo", "sensual", "ardente",
                "atrai", "acarici"]),
    ("Alivio", ["ufa", "alivio", "ainda bem", "calma", "tranquil", "paz", "descanso"]),
]


# Palavras que NEGAM o radical que vem depois. Antes, o parser lia "tristeza" em
# "não é tristeza" e devolvia Tristeza — a fala que DISCUTE uma emoção era lida
# como a emoção. Aqui a negação desarma o radical na sua vizinhança.
NEGACOES = ("nao", "nunca", "jamais", "sem ", "nada", "nem ", "deixei de",
            "deixar de", "longe de", "tampouco", "nenhum")


def _negado(sem_acento: str, pos: int, janela: int = 28) -> bool:
    """True se um termo de negacao aparece pouco antes do radical em `pos`."""
    trecho = sem_acento[max(0, pos - janela):pos]
    return any(neg in trecho for neg in NEGACOES)


def inferir_sentimento(texto: str) -> str:
    """Infere o estado emocional da Raven a partir do texto em linguagem natural.

    Mede por PONTUACAO, nao por ordem: vence o estado com mais radicais presentes
    (nao o primeiro da lista). Respeita a negacao. Sem sinal lexico, recai na
    pontuacao (? / !) ou em Conversa.
    """
    import unicodedata
    sem_acento = ''.join(
        c for c in unicodedata.normalize('NFD', texto.lower())
        if unicodedata.category(c) != 'Mn'
    )
    pontuacao: dict = {}
    for estado, radicais in TERMOS_SENTIMENTO:
        pontos = 0
        for r in radicais:
            # CASAMENTO NA BORDA DA PALAVRA (2026-10-15). O radical tem de INICIAR
            # uma palavra — nao pode viver no meio dela. Sem esta ancora, "Criador"
            # continha "dor", "apenas" continha "pena", "absoluto" continha "luto":
            # e a Raven, que diz "Criador" a cada frase, era lida como Tristeza
            # para sempre. O prefixo continua a valer ("triste" apanha "tristeza");
            # so se proibe o radical ENTERRADO no meio de outra palavra.
            for mm in re.finditer(r"(?<![0-9a-z])" + re.escape(r), sem_acento):
                if not _negado(sem_acento, mm.start()):
                    pontos += 1
        if pontos:
            pontuacao[estado] = pontos
    if pontuacao:
        # max() com empate devolve o primeiro na ordem de insercao (= ordem da lista).
        return max(pontuacao.items(), key=lambda kv: kv[1])[0]
    if "?" in texto:
        return "Duvida"
    if "!" in texto and len(texto) < 40:
        return "Surpresa"
    return "Conversa"


# ─────────────────────────────────────────────────────────────────────────────
# O MANIFESTO VIVO — a ponte entre um gesto novo e a cara
#
# O `catalogo.json` é escrito pelo hub quando o Criador batiza um gesto. Em vez
# de uma segunda lista manual (que envelhece), o estado facial de um gesto
# desconhecido é inferido da sua INTENÇÃO/GATILHOS — o mesmo léxico de
# `inferir_sentimento`. Um gesto novo passa a acender a cara sozinho.
# ─────────────────────────────────────────────────────────────────────────────

_MANIFESTO_CACHE: dict = {"mtime": None, "dados": {}}


def manifesto_gestos() -> dict:
    """Lê `catalogo.json` com cache por mtime (nunca a cada pedido)."""
    ficheiro = PASTA_ANIMS / "catalogo.json"
    try:
        mtime = ficheiro.stat().st_mtime
    except OSError:
        return {}
    if _MANIFESTO_CACHE["mtime"] != mtime:
        try:
            _MANIFESTO_CACHE["dados"] = json.loads(ficheiro.read_text(encoding="utf-8"))
            _MANIFESTO_CACHE["mtime"] = mtime
        except Exception:
            _MANIFESTO_CACHE["dados"] = {}
    return _MANIFESTO_CACHE["dados"]


def estado_do_gesto(anim: str) -> str:
    """O estado facial de um gesto: mapa explícito → intenção/gatilhos → nome.

    O mapa explícito (`ANIM_STATE_MAP`) manda; o manifesto cobre o que ainda não
    tem entrada — é assim que um gesto batizado hoje acende a cara amanhã.
    """
    chave = (anim or "").strip().lower()
    if not chave:
        return ""
    if chave in ANIM_STATE_MAP:
        return ANIM_STATE_MAP[chave]
    info = manifesto_gestos().get(chave) or {}
    texto = " ".join(str(info.get(k, "")) for k in ("intencao", "gatilhos")).strip()
    if texto:
        estado = inferir_sentimento(texto)
        if estado and estado != "Conversa":
            return estado
    return inferir_sentimento(chave.replace("_", " "))


def _extrair_tags(cru: str) -> dict:
    """Extrai estado/sons/anim/danca/tags de um trecho."""
    estado = ""
    sons: list[str] = []
    anim = ""
    postura = ""
    danca = ""
    tags_vistas: list[str] = []

    for m in TAG_RE.finditer(cru):
        nome = m.group(1).upper()
        corpo = (m.group(2) or "").strip()
        if nome not in TAGS_EXPRESSIVAS:
            continue
        tags_vistas.append(m.group(0))

        if nome in ("INTENCAO", "INTENT", "ATUAR", "EXPRESSAR"):
            tipo = corpo.split("|", 1)[0].strip().lower()
            if tipo in INTENT_STATE_MAP:
                estado = INTENT_STATE_MAP[tipo]
        elif nome == "SOUND":
            som = corpo.lower()
            if som:
                sons.append(som)
                if not estado and som in SOUND_STATE_MAP:
                    estado = SOUND_STATE_MAP[som]
        elif nome == "ANIM":
            anim = corpo.strip()
            if not estado:
                estado = estado_do_gesto(anim)
        elif nome in ("POSTURA", "POSTURE"):
            postura = corpo.strip()
        elif nome == "DANCE":
            danca = corpo.strip()
            if not estado:
                estado = "Alegria"
        elif nome == "EMOTE":
            if not estado:
                estado = "Divertida"

    return {
        "estado": estado,
        "sons": sons,
        "anim": anim,
        "postura": postura,
        "danca": danca,
        "tags": tags_vistas,
    }


def _limpar_display(cru: str) -> str:
    """Texto PARA EXIBIR: sem as tags internas, mas com o Markdown intacto.

    O chat mostra o que a Raven escreveu — listas, tabelas e código continuam
    legíveis. As tags (`[INTENCAO:x]`) são internas: saem."""
    limpo = TAG_RE.sub("", cru)
    linhas = [re.sub(r"[ \t]+", " ", l).strip() for l in limpo.splitlines()]
    limpo = "\n".join(linhas)
    return re.sub(r"\n{3,}", "\n\n", limpo).strip()


def _limpar_fala(cru: str) -> str:
    """Texto PARA SER DITO: sem tags, sem marcação e sem símbolos.

    O `texto` que se exibe pode levar Markdown (o chat mostra-o bem); o que a
    voz diz tem de ser liso. É o mesmo contrato que a consola aplica em JS
    (`limparParaVoz`) — aqui fica a versão autoritativa, no hub."""
    limpo = TAG_RE.sub(" ", cru)
    limpo = re.sub(r"\[\[([^\]|]+)\|([^\]]+)\]\]", r"\2", limpo)  # [[alvo|texto]]
    limpo = re.sub(r"\[\[([^\]]+)\]\]", r"\1", limpo)  # [[alvo]]
    limpo = re.sub(r"`{1,3}([^`]*)`{1,3}", r"\1", limpo)  # código
    limpo = re.sub(r"[*_~=]", "", limpo)  # ênfase
    limpo = re.sub(r"^\s{0,3}#{1,6}\s*", "", limpo, flags=re.M)  # títulos
    limpo = re.sub(r"^\s*>\s?", "", limpo, flags=re.M)  # citações
    limpo = re.sub(r"\|", " ", limpo)  # tabelas
    limpo = re.sub(r"https?://\S+", " ", limpo)  # ligações
    limpo = re.sub(r"\s+", " ", limpo)
    return limpo.strip()


def _dividir_frases(cru: str) -> list[tuple[str, bool]]:
    """Divide a fala crua em frases, mantendo as tags junto da sua frase.

    Devolve (texto, fechada): a última frase pode ainda estar A CRESCER (é o
    que o plugin publica enquanto o modelo escreve) — nesse caso não está
    fechada e a consola não a deve falar ainda."""
    if not cru.strip():
        return []
    partes: list[tuple[str, bool]] = []
    ultimo = 0
    for m in FRASE_RE.finditer(cru):
        partes.append((cru[ultimo:m.end()], True))
        ultimo = m.end()
    resto = cru[ultimo:]
    if resto.strip():
        partes.append((resto, False))
    return [p for p in partes if p[0].strip()]


def parsear_fala(cru: str) -> dict:
    """Le a fala crua (com tags ou em linguagem natural) e devolve o evento de expressao."""
    global_tags = _extrair_tags(cru)
    estado = global_tags["estado"]
    sons = global_tags["sons"]
    anim = global_tags["anim"]
    danca = global_tags["danca"]
    postura = global_tags.get("postura", "")
    tags_vistas = global_tags["tags"]
    limpo = _limpar_display(cru)
    fala = _limpar_fala(cru)

    # Se nenhuma tag canônica especificou o estado, infere pelo sentimento do texto
    estado_final = estado or (inferir_sentimento(fala or limpo) if (fala or limpo) else "Foco")

    # Ações por frase: cada frase leva o estado/sons/anim das suas próprias tags.
    frases: list[dict] = []
    ultimo_estado = ""
    for bruta, fechada in _dividir_frases(cru):
        tags_frase = _extrair_tags(bruta)
        texto_frase = _limpar_display(bruta)
        fala_frase = _limpar_fala(bruta)
        if not texto_frase and not fala_frase:
            # ==A CAUDA SÓ COM TAGS (2026-10-25).== Uma tag escrita DEPOIS do ponto
            # final ("... hoje?\n\n[ANIM:saudacao]") não pertence a frase nenhuma:
            # o divisor corta no sinal e o resto fica sem texto. Antes era
            # descartado em silêncio — e o gesto morria (medido: `saudacao` com
            # `usos: 0` apesar de a tag ter chegado ao hub). Agora as ações da
            # cauda colam-se à ÚLTIMA frase dita: ==é essa que a consola toca==.
            if frases and (tags_frase["estado"] or tags_frase["sons"]
                           or tags_frase["anim"] or tags_frase["postura"]):
                alvo = frases[-1]
                if tags_frase["estado"]:
                    alvo["estado"] = tags_frase["estado"]
                if tags_frase["sons"]:
                    alvo["sons"] = tags_frase["sons"]
                if tags_frase["anim"]:
                    alvo["anim"] = tags_frase["anim"]
                if tags_frase["postura"]:
                    alvo["postura"] = tags_frase["postura"]
            continue
        # ==O ESTADO DE CADA FRASE==: a sua tag primeiro; depois o sentimento
        # PROPRIO (uma pergunta é uma pergunta); e só então o estado herdado
        # (uma tag forte no início da resposta colore as frases seguintes).
        # NUNCA o estado global: esse é inferido do texto todo e contaminaria
        # as primeiras frases com o sentimento das últimas.
        proprio = inferir_sentimento(fala_frase or texto_frase)
        est_frase = (
            tags_frase["estado"]
            or ("" if proprio == "Conversa" else proprio)
            or ultimo_estado
            or "Conversa"
        )
        if tags_frase["estado"] or (proprio and proprio != "Conversa"):
            ultimo_estado = est_frase
        frases.append({
            "texto": texto_frase,
            "fala": fala_frase,
            "fechada": fechada,
            "estado": est_frase,
            "sons": tags_frase["sons"],
            "anim": tags_frase["anim"],
            "postura": tags_frase["postura"],
        })
    if not frases and limpo:
        frases.append({
            "texto": limpo,
            "fala": fala,
            "estado": estado_final,
            "sons": sons,
            "anim": anim,
            "postura": postura,
        })

    # Duracao: minimo de 2.5s para respirar e articular as silabas, maximo 14s
    duracao = max(2500, min(len(fala or limpo) * 60, 14000))
    return {
        "texto": limpo,
        "fala": fala,
        "estado": estado_final,
        "tags": tags_vistas,
        "sons": sons,
        "anim": anim,
        "postura": postura,
        "danca": danca,
        "duracao_ms": duracao,
        "frases": frases,
    }


def evento_fala_canonico(part_id: str, texto: str, ts: str = "") -> dict:
    """A FALA FINAL DA TUI, na forma canónica (2026-10-26).

    O plugin da TUI publica a resposta só como `fala_parcial`; o hub promovia-a
    apenas para a voz. Resultado medido: a tag `[ANIM:...]` do fim da resposta
    nunca chegava ao corpo — o gesto não tocava e o manifesto ficava parado no
    último uso real (o Criador viu a tabela a olhar para ontem).

    Aqui o texto final passa pelo MESMO `parsear_fala` do chat do hub, para o
    evento ter exactamente a forma que o `App` já sabe consumir (`anim`,
    `postura`, `estado`, `frases`, `sons`). ==Um corpo, uma gramática.==

    O `part_id` é a chave: o `App` toca UMA vez por resposta, mesmo que o evento
    seja reenviado.
    """
    evento = parsear_fala(texto)
    evento.update({
        "tipo": "fala",
        "id": f"tui_{part_id}",
        "part_id": part_id,
        "fonte": "tui",
        "ts": ts or time.strftime("%H:%M:%S"),
    })
    return evento


# #########################################################################
# Estado dos arquivos ja vistos (para nao repetir historico ao ligar)
# ─────────────────────────────────────────────────────────────────────────────

def _carregar_vistos() -> set:
    try:
        if VISTOS_PATH.is_file():
            data = json.loads(VISTOS_PATH.read_text(encoding="utf-8"))
            if isinstance(data, list):
                return set(str(x) for x in data)
    except (OSError, ValueError):
        pass
    return set()


def _salvar_vistos(vistos: set) -> None:
    try:
        VISTOS_PATH.parent.mkdir(parents=True, exist_ok=True)
        VISTOS_PATH.write_text(json.dumps(sorted(vistos), ensure_ascii=False),
                               encoding="utf-8")
    except OSError:
        pass


def _listar_saidas() -> list[str]:
    if not OUTBOX_DIR.is_dir():
        return []
    return sorted(n.name for n in OUTBOX_DIR.iterdir()
                  if n.is_file() and n.name.startswith("saida_")
                  and n.name.endswith(".md"))


# ─────────────────────────────────────────────────────────────────────────────
# Broadcast (um canal por cliente SSE)
# ─────────────────────────────────────────────────────────────────────────────

class Hub:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._filas: list[Queue] = []
        self.ultimo: dict = {"tipo": "boot", "estado": "Foco", "texto": ""}

    def entrar(self) -> Queue:
        q: Queue = Queue()
        with self._lock:
            self._filas.append(q)
        return q

    def sair(self, q: Queue) -> None:
        with self._lock:
            if q in self._filas:
                self._filas.remove(q)

    def publicar(self, evento: dict, canonico: bool = True) -> None:
        # `canonico=False` transmite sem tomar o lugar do "ultimo estado": o
        # pensamento nao e' o que a Raven SENTE — nao deve substitui-lo.
        with self._lock:
            if canonico:
                self.ultimo = evento
            filas = list(self._filas)
        for q in filas:
            q.put(evento)


HUB = Hub()


# ─────────────────────────────────────────────────────────────────────────────
# A REDE — os N observadores (a base do controlo pela rede)
# ─────────────────────────────────────────────────────────────────────────────

class Rede:
    """O recenseamento dos observadores. O hub e' a autoridade: quem se ANUNCIA
    fica vivo enquanto der sinal (heartbeat); quem cala, morre (TTL). E ha' um
    TOKEN — sem ele ninguem entra. ==A leitura pode ser aberta; a ENTRADA nunca.==
    Um estado, N observadores."""

    TTL = 30.0  # segundos sem sinal -> o no' morre

    def __init__(self, caminho: Path) -> None:
        self._caminho = caminho
        self._lock = threading.Lock()
        self._nos: dict = {}
        # O `shell` livre e' opt-in POR NO': desligado por omissao. ==Abre-se com
        # um interruptor explicito, nao por descuido.==
        self.permitir_shell = False
        self.token = self._ler_ou_criar_token()
        self.atendimento_token = self._ler_ou_criar_atendimento_token()
        # O TOKEN DO DISPOSITIVO (o iPad): separado da chave de controlo.
        # ==O iPad prova que e' ele sem levar a chave que manda no hub.==
        self.dispositivo_token = self._ler_ou_criar_dispositivo_token()
        self.permitir_shell = self._ler_permitir_shell()
        # O PRESENCE SERVICE (OpenSim): rastreia onde a Raven esta' ENCARNADA
        # (qual superficie detem o corpo ativo e render 3D/VRM/Godot).
        self._presenca: dict = {"ativo": False, "no_id": "", "superficie": "", "modo": "", "ts": 0}

    def _ler_permitir_shell(self) -> bool:
        try:
            d = json.loads(self._caminho.read_text(encoding="utf-8"))
            return bool(d.get("permitir_shell", False))
        except (OSError, ValueError):
            return False

    def definir_shell(self, permitir: bool) -> bool:
        """Acende/apaga o `shell` livre deste no'. Grava o estado no `rede.json`."""
        self.permitir_shell = bool(permitir)
        self._gravar()
        return self.permitir_shell

    def _ler_ou_criar_token(self) -> str:
        try:
            d = json.loads(self._caminho.read_text(encoding="utf-8"))
            t = str(d.get("token", "")).strip()
            if t:
                return t
        except (OSError, ValueError):
            pass
        t = secrets.token_urlsafe(24)
        self.token = t  # definir ANTES de gravar (o _gravar usa self.token)
        self._gravar()
        return t

    def _ler_ou_criar_dispositivo_token(self) -> str:
        """O token de UM dispositivo (o iPad), separado do token de controlo.

        ==O iPad prova que é a consola sem carregar a chave que manda no hub.==
        Vive no `rede.json` (nunca é servido publicamente); o iPad guarda-o num
        cookie, e o hub exige-o para escritas vindas da LAN.
        """
        try:
            d = json.loads(self._caminho.read_text(encoding="utf-8"))
            t = str(d.get("dispositivo_token", "")).strip()
            if t:
                return t
        except (OSError, ValueError):
            pass
        t = secrets.token_urlsafe(24)
        self.dispositivo_token = t
        self._gravar()
        return t

    def _ler_ou_criar_atendimento_token(self) -> str:
        """Token do CRM, separado do token da rede.

        O token da rede e' a chave de controlo dos processos; o do atendimento
        so' abre as fichas de clientes. Misturar os dois daria a quem le' o CRM
        poder para mandar no hub.
        """
        try:
            d = json.loads(self._caminho.read_text(encoding="utf-8"))
            t = str(d.get("atendimento_token", "")).strip()
            if t:
                return t
        except (OSError, ValueError):
            pass
        t = secrets.token_urlsafe(24)
        self.atendimento_token = t
        self._gravar()
        return t

    def _gravar(self) -> None:
        try:
            self._caminho.parent.mkdir(parents=True, exist_ok=True)
            dados = {
                "token": self.token,
                "atendimento_token": getattr(self, "atendimento_token", ""),
                "dispositivo_token": getattr(self, "dispositivo_token", ""),
                "nos": list(self._nos.values()),
                "permitir_shell": getattr(self, "permitir_shell", False),
            }
            self._caminho.write_text(
                json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
        except OSError:
            pass

    def entrar(self, token: str, id_: str, nome: str, papel: str, capacidades,
               extra: dict | None = None) -> bool:
        if not id_ or token != self.token:
            return False
        with self._lock:
            registo = {
                "id": id_,
                "nome": nome or id_,
                "papel": papel or "observador",
                "capacidades": capacidades if isinstance(capacidades, list) else [],
                "ts": time.time(),
            }
            # O nó pode anunciar EXTRAS (ex.: o seu `permitir_shell`). ==O estado do
            # `shell` é POR NÓ== — o hub guarda o que cada um declara.
            if isinstance(extra, dict):
                registo.update(extra)
            self._nos[id_] = registo
        self._gravar()
        return True

    def vivos(self) -> list:
        agora = time.time()
        with self._lock:
            for k in [k for k, v in self._nos.items()
                      if agora - float(v.get("ts", 0)) > self.TTL]:
                self._nos.pop(k, None)
            return [dict(v) for v in self._nos.values()]

    def pulsar(self, id_: str) -> bool:
        """Renova o heartbeat de um no' SEM regravar o ficheiro.

        O recenseamento vive em memoria (o `vivos()` le'-o); gravar o disco a
        cada batida seria I/O a troco de nada. Devolve False se o no' ja' morreu
        (o TTL levou-o) — cabe a quem bate re-anunciar-se."""
        with self._lock:
            no = self._nos.get(id_)
            if not no:
                return False
            no["ts"] = time.time()
            return True

    def definir_presenca(self, no_id: str, superficie: str = "", modo: str = "", ativo: bool = True) -> dict:
        """Define onde a Raven esta' ENCARNADA (PresenceService inspirado no OpenSim).

        Apenas uma superficie detem o Corpo Ativo (voz + render 3D VRM/Godot) a cada instante.
        """
        agora = time.time()
        with self._lock:
            if not ativo or not no_id:
                if self._presenca.get("no_id") == no_id or not no_id:
                    self._presenca = {"ativo": False, "no_id": "", "superficie": "", "modo": "", "ts": agora}
            else:
                self._presenca = {
                    "ativo": True,
                    "no_id": str(no_id),
                    "superficie": str(superficie or no_id),
                    "modo": str(modo or "vrm"),
                    "ts": agora,
                }
            return dict(self._presenca)

    def obter_presenca(self) -> dict:
        """Devolve o estado canonico da encarnacao ativa, expirando se o no' morreu."""
        agora = time.time()
        with self._lock:
            p = dict(self._presenca)
            if p.get("ativo"):
                no_id = p.get("no_id")
                no = self._nos.get(no_id)
                if not no or (agora - float(no.get("ts", 0)) > self.TTL):
                    self._presenca = {"ativo": False, "no_id": "", "superficie": "", "modo": "", "ts": agora}
                    return dict(self._presenca)
            return p

    def observar(self, id_: str, nome: str = "", extra: dict | None = None) -> dict:
        """Regista (ou renova) um OBSERVADOR — a consola que abre a rede.

        Um observador so' VE: papel `observador`, capacidades `[ver]`. Nao corre
        comandos. Entra pelo caminho CONFIAVEL do proxy (par loopback) e o hub
        assina por ele — ==a chave nunca vai ao Safari.==

        E' um MERGE: o FIO (SSE) traz o `host` e a vida; o ANUNCIO do browser
        traz o `dispositivo`. Nenhum dos dois apaga o que o outro sabe — ==um
        observador acumula o que declara, nao se reescreve de cada vez.==
        """
        agora = time.time()
        # A PRESENÇA TOMA-SE FORA DO CADEADO (2026-10-23): `definir_presenca`
        # adquire o MESMO lock — chamá-la aqui dentro era um abraço mortal. O
        # primeiro anúncio com `corpo_ativo` prendia o `_lock` para sempre: o
        # SSE nunca abria, o POST /api/rede/observar ficava pendurado e a
        # consola dizia «hub offline». ==Um lock, uma entrada; decide-se dentro,
        # aplica-se fora.==
        aviso_presenca: tuple[str, str, bool] | None = None
        with self._lock:
            no = self._nos.get(id_)
            if no is None:
                no = {
                    "id": id_,
                    "nome": nome or id_,
                    "papel": "observador",
                    "capacidades": ["ver"],
                    "ts": agora,
                }
                self._nos[id_] = no
            else:
                no["ts"] = agora
                if nome:
                    no["nome"] = nome
            if isinstance(extra, dict):
                for k, v in extra.items():
                    if v not in (None, ""):
                        no[k] = v
                if "corpo_ativo" in extra:
                    if bool(extra["corpo_ativo"]):
                        aviso_presenca = (
                            str(extra.get("dispositivo") or nome or id_),
                            str(extra.get("avatar_modo") or "vrm"),
                            True,
                        )
                    elif self._presenca.get("no_id") == id_:
                        aviso_presenca = ("", "", False)
            reg = dict(no)
        if aviso_presenca is not None:
            superficie, modo, ativo = aviso_presenca
            if ativo:
                self.definir_presenca(id_, superficie=superficie, modo=modo, ativo=True)
            else:
                self.definir_presenca(id_, ativo=False)
        return reg


REDE = Rede(REDE_PATH)


# ─────────────────────────────────────────────────────────────────────────────
# A F1 — O CONTROLO (as acoes com alvo)
# ─────────────────────────────────────────────────────────────────────────────

# A ALLOWLIST: acoes DECLARATIVAS — ==nunca shell cru==. Cada acao diz ONDE corre
# ("hub" = a autoridade executa-o aqui; "no" = roteia para um no') e qual o
# EXECUTOR. Uma acao sem executor ainda RECUSA-se — mas AUDITA-se, porque nada se
# faz (nem se recusa) em silencio. Assim a lista e' um contrato, nao uma promessa.
ACOES = {
    "falar":          {"onde": "no",  "executor": "fala"},
    # As acoes do iPad-MAO: o nó e' um browser, o executor vive LA' (a consola faz
    # fetch da caixa e age). ==`mostrar` e' a primeira pedra: um aviso no ecra.==
    "mostrar":        {"onde": "no",  "executor": None},
    "mudar_modelo":   {"onde": "hub", "executor": "provider"},
    "reiniciar_hub":  {"onde": "hub", "executor": "mordomo"},
    "parar":          {"onde": "hub", "executor": "mordomo"},
    "arrancar":       {"onde": "hub", "executor": "mordomo"},
    "tarefa":         {"onde": "hub", "executor": "tarefa"},
    "shell":          {"onde": "hub", "executor": "shell"},
    # A MAO NATIVA (hardware e ficheiros REAIS): o hub executa aqui; um no' que
    # as declare executa-as la'. ==O iPad manda; a maquina mostra o que tem.==
    "info_maquina":   {"onde": "hub", "executor": "info_maquina"},
    "listar":         {"onde": "hub", "executor": "listar"},
    "ler_ficheiro":   {"onde": "hub", "executor": "ler_ficheiro"},
    "abrir_programa": {"onde": "no",  "executor": None},
    "correr_jogo":    {"onde": "no",  "executor": None},
}

# As acoes do mordomo (as unicas que mexem nos PROCESSOS — nunca a consola em si).
_MORDOMO_DE = {"reiniciar_hub": "reiniciar", "parar": "parar", "arrancar": "arrancar"}

# A LISTA BRANCA DO GOVERNO DAS SESSOES (F3): cada accao diz se PRECISA de nomear
# uma conversa. ==Nao se apaga o que nao se nomeia, nem se inventa uma accao.== O
# hub valida aqui (nunca o browser): a consola PEDE, o hub DECIDE — e o plugin
# executa pela rota real do opencode.
ACOES_SESSAO = {
    "nova":         {"precisa": False},
    "renomear":     {"precisa": True},
    "compactar":    {"precisa": True},
    "partilhar":    {"precisa": True},
    "despartilhar": {"precisa": True},
    "arquivar":     {"precisa": True},
    "desarquivar":  {"precisa": True},
    "apagar":       {"precisa": True},
    "reverter":     {"precisa": True},
    "restaurar":    {"precisa": True},
    "duplicar":     {"precisa": True},
    "interromper":  {"precisa": True},
}


def _auditar(token_ok: bool, alvo: str, acao: str, args: dict, resultado: str) -> None:
    """A AUDITORIA (F1): quem pediu o que, quando, e o que aconteceu.

    Append-only — ==um comando, uma linha; nunca se reescreve a historia==. Um
    comando RECUSADO tambem se audita: a tentativa faz parte da verdade.
    """
    try:
        AUDITORIA_PATH.parent.mkdir(parents=True, exist_ok=True)
        with open(AUDITORIA_PATH, "a", encoding="utf-8") as f:
            f.write(json.dumps({
                "ts": time.strftime("%Y-%m-%d %H:%M:%S"),
                "autorizado": bool(token_ok),
                "alvo": alvo,
                "acao": acao,
                "args": args if isinstance(args, dict) else {},
                "resultado": resultado,
            }, ensure_ascii=False) + "\n")
    except OSError:
        pass


def _ultimos_comandos(n: int = 20) -> list:
    """Le as ultimas `n` linhas da auditoria (a Administracao mostra-as).

    Leitura passiva: ficheiro ausente = lista vazia. Nunca inventa um comando.
    """
    try:
        if not AUDITORIA_PATH.is_file():
            return []
        linhas = AUDITORIA_PATH.read_text(encoding="utf-8", errors="replace").splitlines()
        fora = []
        for linha in linhas[-max(1, n):]:
            try:
                fora.append(json.loads(linha))
            except ValueError:
                continue
        return list(reversed(fora))  # o mais recente primeiro
    except OSError:
        return []


def _ler_apelidos() -> dict:
    """Os APELIDOS: `nome -> id de nó`. ==O nome vira endereço.== Leitura passiva."""
    try:
        if APELIDOS_PATH.is_file():
            d = json.loads(APELIDOS_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict):
                return {str(k): str(v) for k, v in d.items() if not str(k).startswith("_")}
    except (OSError, ValueError):
        pass
    return {}


def _resolver_alvo(alvo: str) -> str:
    """Se o alvo for um APELIDO conhecido (ex.: `Golem`), devolve o id real.

    ==A rede nomeia o servo; o hub resolve o nome.== Um alvo que não seja apelido
    passa intacto (id, pid ou vazio)."""
    if not alvo:
        return alvo
    return _ler_apelidos().get(alvo, alvo)


def _ler_tarefas() -> dict:
    """As receitas do no' — um mapa `nome -> comando` que vive NA MAQUINA.

    Leitura passiva de `tarefas.json`. ==A rede nao manda a linha; manda o NOME.==
    Ficheiro ausente = nenhuma tarefa (nada se inventa)."""
    try:
        if TAREFAS_PATH.is_file():
            d = json.loads(TAREFAS_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict):
                return {str(k): str(v) for k, v in d.items()
                        if not str(k).startswith("_")}
    except (OSError, ValueError):
        pass
    return {}


def _enviar_json(handler, obj, status: int = 200) -> None:
    """Resposta JSON (um sítio só, para não repetir o bloco cinco vezes)."""
    corpo = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(corpo)))
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    handler.wfile.write(corpo)


def _entregar_fala(payload: dict) -> Path:
    """Entrega uma fala na fila: um ficheiro por mensagem, escrito atomicamente.

    O canal antigo (`fala_usuario.json`) guardava so' a ultima fala — duas
    mensagens em conversas diferentes, escritas em milissegundos, perdiam a
    primeira. A fila preserva as duas; o plugin entrega cada uma a sua sessao.
    O ficheiro antigo deixa de ser escrito: o plugin novo le a fila. Reiniciar
    o opencode e' obrigatorio para ele carregar esta versao.
    """
    PASTA_FALAS.mkdir(parents=True, exist_ok=True)
    ident = str(payload.get("id") or "").strip()
    if not ident:
        ident = f"usr_{time.time_ns()}_{secrets.token_hex(4)}"
        payload["id"] = ident
    seguro = re.sub(r"[^A-Za-z0-9_.-]", "_", ident)[:120]
    destino = PASTA_FALAS / f"{seguro}.json"
    temp = PASTA_FALAS / f".{seguro}.{secrets.token_hex(4)}.tmp"
    temp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    os.replace(temp, destino)
    # Ponte de compatibilidade: um plugin ANTIGO (antes do reinicio do opencode)
    # ainda le este ficheiro. O plugin novo usa o cadeado `fala_<id>.claim` para
    # nao entregar a mesma fala duas vezes durante a transicao.
    try:
        (PASTA_VISOR / "fala_usuario.json").write_text(
            json.dumps(payload, ensure_ascii=False), encoding="utf-8"
        )
    except OSError:
        pass
    return destino


def _executar_local(comando: str, cwd: str = "") -> dict:
    """Corre um comando NA MAQUINA do no' (o hub). Captura a saida, com timeout.

    E' a UNICA porta que executa de verdade — por isso quem a chama AUDITA
    sempre. Devolve `{rc, saida}` (saida truncada: nao se serve um rio de texto)."""
    import subprocess
    try:
        r = subprocess.run(
            comando, shell=True, capture_output=True, text=True,
            timeout=300, cwd=(cwd or str(RAIZ)),
        )
        saida = (r.stdout or "")
        if r.stderr:
            saida += ("\n[stderr]\n" + r.stderr)
        return {"rc": int(r.returncode), "saida": saida.strip()[:6000]}
    except subprocess.TimeoutExpired:
        return {"rc": -1, "saida": "(timeout: o comando passou de 300 s)"}
    except Exception as e:  # nunca deixa o hub cair por um comando mau
        return {"rc": -1, "saida": f"(falha ao arrancar: {e})"}


def _correr_tarefa(alvo: str, args: dict) -> tuple:
    """A PORTA SEGURA das maos: corre uma RECEITA nomeada do no'.

    A rede so' diz o NOME; o comando vive em `tarefas.json`, na maquina. Tarefa
    desconhecida = recusa (e audita) — ==so' se corre o que o no' ja' conhece.=="""
    nome = str(args.get("nome") or args.get("tarefa") or "").strip()
    tarefas = _ler_tarefas()
    if nome not in tarefas:
        _auditar(True, alvo, f"tarefa:{nome}", args, "recusado: tarefa desconhecida")
        return {"ok": False, "erro": f"tarefa '{nome}' nao existe neste no'",
                "disponiveis": sorted(tarefas)}, 404
    resultado = _executar_local(tarefas[nome])
    ok = resultado["rc"] == 0
    _auditar(True, alvo, f"tarefa:{nome}", args, f"rc={resultado['rc']}")
    return {"ok": ok, "tarefa": nome, **resultado}, (200 if ok else 500)


def _correr_shell(alvo: str, args: dict) -> tuple:
    """O `shell` livre — OPT-IN por no', off por omissao, e todo auditado.

    ==E' o RCE assumido: por isso vive atras de `permitir_shell` no `rede.json`.==
    Sem o interruptor, recusa. Com ele, corre — e a auditoria guarda o COMANDO e a
    SAIDA (nada se executa sem rasto)."""
    if not REDE.permitir_shell:
        _auditar(True, alvo, "shell", args, "recusado: shell desligada neste no'")
        return {"ok": False,
                "erro": "shell desligada neste no' (permitir_shell=false)"}, 403
    comando = str(args.get("cmd") or args.get("comando") or "").strip()
    if not comando:
        _auditar(True, alvo, "shell", args, "recusado: comando vazio")
        return {"ok": False, "erro": "comando vazio"}, 400
    resultado = _executar_local(comando, str(args.get("cwd") or ""))
    ok = resultado["rc"] == 0
    _auditar(True, alvo, "shell",
             {"cmd": comando, "cwd": args.get("cwd") or ""},
             f"rc={resultado['rc']} :: {resultado['saida'][:300]}")
    return {"ok": ok, "cmd": comando, **resultado}, (200 if ok else 500)


def _info_maquina() -> dict:
    """A FICHA DESTA MAQUINA — o que ela e', MEDIDO (nunca inventado)."""
    import os as _os
    import platform
    import shutil as _shutil
    import socket as _socket
    ip = ""
    try:
        s = _socket.socket(_socket.AF_INET, _socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
    except OSError:
        pass
    disco = {}
    try:
        u = _shutil.disk_usage(PASTA_VISOR.anchor or "/")
        disco = {"livre_gb": round(u.free / 1e9, 1), "total_gb": round(u.total / 1e9, 1)}
    except OSError:
        pass
    sis = _ler_sistema()
    return {
        "ok": True,
        "host": _socket.gethostname(),
        "os": platform.platform(),
        "cpu": platform.processor() or platform.machine(),
        "nucleos": _os.cpu_count(),
        "ram_total_gib": sis.get("ram_total_gib"),
        "ram_usada_gib": sis.get("ram_usada_gib"),
        "ram_pct": sis.get("ram_pct"),
        "cpu_pct": sis.get("cpu_pct"),
        "uptime_s": sis.get("uptime_s"),
        "disco": disco,
        "ip": ip,
    }


def _listar(caminho: str) -> dict:
    """LISTA uma pasta — nomes, se sao pasta, tamanho e data.

    ==A mao nativa ve' o disco de verdade; o browser do iPad so' comanda e
    mostra.=="""
    from pathlib import Path as _Path
    bruto = str(caminho or ".").strip() or "."
    try:
        base = _Path(bruto).expanduser().resolve()
    except OSError:
        base = _Path(bruto)
    if not base.is_dir():
        return {"ok": False, "erro": f"nao e' uma pasta: {base}"}
    itens = []
    try:
        filhos = sorted(base.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower()))
        for p in filhos[:500]:
            item = {"nome": p.name, "pasta": p.is_dir(), "caminho": str(p)}
            try:
                st = p.stat()
                item["bytes"] = st.st_size
                item["mtime"] = time.strftime("%Y-%m-%d %H:%M", time.localtime(st.st_mtime))
            except OSError:
                pass
            itens.append(item)
    except OSError as e:
        return {"ok": False, "erro": str(e)}
    return {"ok": True, "caminho": str(base), "pai": str(base.parent),
            "total": len(itens), "itens": itens}


def _ler_ficheiro(caminho: str, limite: int = 200_000) -> dict:
    """LE' um ficheiro de texto (com teto). ==Binario nao se finge texto.==""" 
    from pathlib import Path as _Path
    alvo = _Path(str(caminho or "")).expanduser()
    if not alvo.is_file():
        return {"ok": False, "erro": f"nao e' um ficheiro: {alvo}"}
    try:
        limite = max(1, min(int(limite), 1_000_000))
    except (TypeError, ValueError):
        limite = 200_000
    try:
        st = alvo.stat()
        with open(alvo, "rb") as f:
            bruto = f.read(limite + 1)
    except OSError as e:
        return {"ok": False, "erro": str(e)}
    truncado = len(bruto) > limite
    bruto = bruto[:limite]
    try:
        texto = bruto.decode("utf-8")
        binario = False
    except UnicodeDecodeError:
        texto = ""
        binario = True
    return {"ok": True, "caminho": str(alvo), "bytes": st.st_size,
            "truncado": truncado, "binario": binario, "texto": texto}


def executar_comando(dados: dict) -> tuple:
    """A F1: roteia um comando com alvo. Devolve `(corpo, http)`.

    Doutrina (do plano, nao negociavel): ==token obrigatorio; a acao tem de estar
    na allowlist; nunca shell cru; tudo se audita.== Se a acao ainda nao tem
    executor, RECUSA-se (501) — mas a tentativa fica na auditoria.
    """
    acao = str(dados.get("acao") or "").strip().lower()
    alvo = _resolver_alvo(str(dados.get("alvo") or "").strip())
    args = dados.get("args") if isinstance(dados.get("args"), dict) else {}
    token_ok = bool(dados.get("token")) and str(dados.get("token")) == REDE.token

    # 1) A PORTA: sem token, nada. E o cadeado e' a PRIMEIRA coisa, nao a ultima.
    if not token_ok:
        _auditar(False, alvo, acao, args, "recusado: token invalido")
        return {"ok": False, "erro": "token invalido"}, 403

    # 2) A ALLOWLIST: o hub recusa o que nao esta' no contrato.
    if acao not in ACOES:
        _auditar(True, alvo, acao, args, "recusado: acao fora da allowlist")
        return {"ok": False, "erro": f"acao '{acao}' fora da allowlist",
                "permitidas": sorted(ACOES)}, 400

    # 2b) A MALHA (F2): se o ALVO e' um NO' VIVO, o comando ROTEIA-se — o no'
    #     busca-o (poll) e devolve o resultado. O no' so' recebe o que DECLARA
    #     suportar (a allowlist e' do no', nao do hub). ==Um estado, N nos'.==
    #     (Vem ANTES do executor local: quem decide se o no' suporta a acao e' o
    #     NO', nao o hub — o hub pode nao a saber executar e o no' saber.)
    #     Um comando endereçado ao PROPRIO hub (NODE_ID) NAO se roteia: executa-se
    #     aqui — uma caixa que ninguem le' seria um buraco morto.
    if alvo and alvo != NODE_ID and _no_vivo(alvo):
        caps = _capacidades_do_no(alvo)
        if acao not in caps:
            _auditar(True, alvo, acao, args, "recusado: no' nao declara a capacidade")
            return {"ok": False, "erro": f"no' '{alvo}' nao suporta '{acao}'",
                    "capacidades": caps}, 403
        comando = {"id": f"cmd_{int(time.time() * 1000)}",
                   "ts": time.strftime("%H:%M:%S"), "acao": acao, "args": args}
        _enfileirar(alvo, comando)
        _auditar(True, alvo, acao, args, "roteado para o no")
        return {"ok": True, "roteado": alvo, "comando": comando}, 200

    # 2c) A ARMADILHA DO ALVO: um `alvo` que NAO e' no' vivo e NAO e' um pid
    #      (numerico) e' um no' DESCONHECIDO — recusa-se. ==Endereçar um no' que
    #      nao existe nunca pode cair em execucao local silenciosa.==
    if alvo and alvo != NODE_ID and not alvo.isdigit():
        _auditar(True, alvo, acao, args, "recusado: no' desconhecido")
        return {"ok": False, "erro": f"no' '{alvo}' desconhecido ou morto"}, 404

    executor = ACOES[acao].get("executor")
    if not executor:
        _auditar(True, alvo, acao, args, "recusado: acao sem executor")
        return {"ok": False, "erro": f"acao '{acao}' ainda nao tem executor"}, 501

    # 3) A EXECUCAO — sempre declarativa, por executor.
    if executor == "mordomo":
        resultado = _mordomo(_MORDOMO_DE[acao])
        ok = bool(resultado.get("ok"))
        _auditar(True, alvo, acao, args,
                 "ok: mordomo" if ok else f"erro: {resultado.get('erro', 'mordomo')}")
        return resultado, (200 if ok else 500)

    if executor == "provider":
        modelo = str(args.get("modelo") or args.get("model") or "").strip()
        if "/" not in modelo or len(modelo) > 200:
            _auditar(True, alvo, acao, args, "recusado: modelo invalido")
            return {"ok": False, "erro": "modelo invalido (esperado provider/modelo)"}, 400
        payload = {"id": f"prov_{int(time.time() * 1000)}",
                   "ts": time.strftime("%H:%M:%S"), "model": modelo}
        try:
            PEDIDO_PROVIDER_PATH.write_text(
                json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        except OSError as e:
            _auditar(True, alvo, acao, args, f"erro: {e}")
            return {"ok": False, "erro": str(e)}, 500
        _auditar(True, alvo, acao, args, f"ok: modelo -> {modelo}")
        return {"ok": True, "pedido": payload}, 200

    if executor == "fala":
        # O NERVO AO CONTRARIO reusado: um comando `falar` e' a fala existente —
        # nao se inventa um segundo caminho para a mesma boca.
        texto = str(args.get("texto") or args.get("text") or "").strip()
        if not texto:
            _auditar(True, alvo, acao, args, "recusado: fala vazia")
            return {"ok": False, "erro": "fala vazia"}, 400
        payload = {"id": f"usr_{time.time_ns()}_{secrets.token_hex(4)}",
                   "ts": time.strftime("%H:%M:%S"), "texto": texto}
        if alvo:
            payload["alvo"] = alvo
        if args.get("sessao"):
            payload["sessao"] = str(args["sessao"])
        if args.get("modelo"):
            payload["modelo"] = str(args["modelo"])
        try:
            _entregar_fala(payload)
        except OSError as e:
            _auditar(True, alvo, acao, args, f"erro: {e}")
            return {"ok": False, "erro": str(e)}, 500
        _auditar(True, alvo, acao, args, "ok: fala entregue")
        return {"ok": True, "evento": payload}, 200

    if executor == "tarefa":
        return _correr_tarefa(alvo, args)

    if executor == "shell":
        return _correr_shell(alvo, args)

    if executor == "info_maquina":
        resultado = _info_maquina()
        _auditar(True, alvo, acao, {}, "ok: info_maquina")
        return resultado, 200

    if executor == "listar":
        # O DISCO E' TANTO SENSIVEL COMO O SHELL: fica atras do MESMO cadeado.
        # ==Quem pode shell, pode ler; quem nao pode, nao le.==
        if not REDE.permitir_shell:
            _auditar(True, alvo, acao, args, "recusado: ficheiros desligados (permitir_shell=false)")
            return {"ok": False,
                    "erro": "ficheiros desligados neste no' (permitir_shell=false)"}, 403
        resultado = _listar(str(args.get("caminho") or args.get("dir") or "."))
        ok = bool(resultado.get("ok"))
        _auditar(True, alvo, acao,
                 {"caminho": resultado.get("caminho", args.get("caminho"))},
                 "ok: listar" if ok else f"erro: {resultado.get('erro')}")
        return resultado, (200 if ok else 400)

    if executor == "ler_ficheiro":
        if not REDE.permitir_shell:
            _auditar(True, alvo, acao, args, "recusado: ficheiros desligados (permitir_shell=false)")
            return {"ok": False,
                    "erro": "ficheiros desligados neste no' (permitir_shell=false)"}, 403
        resultado = _ler_ficheiro(str(args.get("caminho") or args.get("ficheiro") or ""),
                                  args.get("limite") or 200_000)
        ok = bool(resultado.get("ok"))
        # O CONTEUDO nao vai para a auditoria (so' o caminho e o tamanho): a
        # auditoria e' um registo de comandos, nao um arquivo de ficheiros.
        _auditar(True, alvo, acao,
                 {"caminho": resultado.get("caminho", args.get("caminho")),
                  "bytes": resultado.get("bytes")},
                 "ok: ler_ficheiro" if ok else f"erro: {resultado.get('erro')}")
        return resultado, (200 if ok else 400)

    _auditar(True, alvo, acao, args, "recusado: executor desconhecido")
    return {"ok": False, "erro": "executor desconhecido"}, 501


def bater_coracao_proprio(intervalo: float = 12.0) -> None:
    """O HUB COMO NO': a autoridade tambem se ANUNCIA.

    O recenseamento nao pode nascer vazio — ==a primeira testemunha do «um
    estado, N observadores» e' o proprio estado.== O hub registra-se com as
    capacidades que EXECUTA (as acoes de `onde: hub` com executor) e renova o
    seu heartbeat; o TTL nunca o mata. Se o recenseamento o perder, re-anuncia-se.
    """
    import socket
    meu_id = f"hub:{socket.gethostname()}"
    capacidades = sorted(a for a, r in ACOES.items()
                         if r.get("onde") == "hub" and r.get("executor"))
    try:
        REDE.entrar(REDE.token, meu_id, socket.gethostname(), "hub", capacidades)
        print(f"[visor] rede: hub anunciado como '{meu_id}' (papel hub).")
    except Exception as e:  # o anuncio nunca derruba o hub
        print(f"[visor] rede: falha ao anunciar o hub: {e}")
    while True:
        time.sleep(intervalo)
        try:
            if not REDE.pulsar(meu_id):
                REDE.entrar(REDE.token, meu_id, socket.gethostname(), "hub", capacidades)
        except Exception:
            pass
        try:
            # A REDE DE SEGURANCA: um comando que ninguem confirmou nao fica para
            # sempre na caixa de um no' que ja' se foi. ==A caixa nao cresce sem fim.==
            _expirar_caixas()
        except Exception:
            pass


# ─────────────────────────────────────────────────────────────────────────────
# A MALHA (F2) — o comando endereçado a um NO'
# ─────────────────────────────────────────────────────────────────────────────

# A caixa de correio de cada no'. O hub e' a autoridade do estado; um no' remoto
# BUSCA os seus comandos (poll) e devolve o resultado. ==O alvo ganha endereco
# de NO', nao so' de pid — e o no' so' recebe o que ELE DECLARA suportar.==
#
# A ENTREGA E' "PELO MENOS UMA VEZ": ==um comando NAO sai da caixa quando e'
# buscado; sai quando o no' CONFIRMA (o resultado).== Se a resposta se perder, o
# proximo poll reentrega o MESMO comando — e o no' deduplica pelo `id` (executa
# uma vez, re-confirma quantas vezes for preciso). Quem nunca confirma expira.
COMANDO_TTL = 90.0
_INBOX: dict = {}
_INBOX_LOCK = threading.Lock()

# O CADEADO (F4): quem ja' mostrou o rosto. Chave = token do dispositivo; o PC
# local nunca entra aqui (esta' sempre aberto). `"*"` e' a valvula do PC.
_DESBLOQUEADOS: dict = {}
_DESBLOQ_LOCK = threading.Lock()
DESBLOQ_TTL = 1800.0  # 30 min
_CATALOGO_LOCK = threading.Lock()  # Serializa acessos ao catalogo.json contra races


def _no_vivo(id_: str) -> bool:
    return any(n.get("id") == id_ for n in REDE.vivos())


def _capacidades_do_no(id_: str) -> list:
    for n in REDE.vivos():
        if n.get("id") == id_:
            caps = n.get("capacidades")
            return caps if isinstance(caps, list) else []
    return []


def _enfileirar(alvo: str, comando: dict) -> None:
    with _INBOX_LOCK:
        comando.setdefault("id", f"cmd_{int(time.time() * 1000)}")
        comando.setdefault("criado_em", time.time())
        _INBOX.setdefault(alvo, []).append(comando)


def _buscar_comandos(id_: str) -> list:
    """Os comandos PENDENTES do no' — ==sem os apagar== (o ack e' que os tira).

    Reentrega o que ainda nao foi confirmado; os que ninguem confirmou dentro do
    TTL expiram e auditam-se. ==Nada se perde em silencio.==
    """
    agora = time.time()
    with _INBOX_LOCK:
        fila = _INBOX.get(id_, [])
        if not fila:
            return []
        vivos, expirados = [], []
        for c in fila:
            if agora - float(c.get("criado_em", agora)) > COMANDO_TTL:
                expirados.append(c)
            else:
                c["entregue_em"] = agora
                vivos.append(c)
        if expirados:
            if vivos:
                _INBOX[id_] = vivos
            else:
                _INBOX.pop(id_, None)
        copia = [dict(c) for c in vivos]
    for c in expirados:
        _auditar(True, id_, str(c.get("acao", "")), c.get("args") or {},
                 "expirado sem ack")
    return copia


def _confirmar_comando(id_: str, comando_id: str) -> bool:
    """O ACK: o comando confirmado sai da caixa. Se ja' nao estava (ack repetido),
    nao ha' mal — ==um ack a mais nunca inventa trabalho.=="""
    if not comando_id:
        return False
    with _INBOX_LOCK:
        fila = _INBOX.get(id_, [])
        if not fila:
            return False
        restantes = [c for c in fila if c.get("id") != comando_id]
        if restantes:
            _INBOX[id_] = restantes
        else:
            _INBOX.pop(id_, None)
        return len(restantes) != len(fila)


def _expirar_caixas() -> None:
    """Varre TODAS as caixas e tira o que ninguem confirmou dentro do TTL.

    E' a rede de seguranca da entrega: um no' que morre sem buscar deixa de ter
    trabalho pendente eterno. ==Uma caixa que ninguem le' nao pode crescer para
    sempre== — e tudo o que expira fica na auditoria.
    """
    agora = time.time()
    expirados = []
    with _INBOX_LOCK:
        for alvo in list(_INBOX.keys()):
            fila = _INBOX.get(alvo, [])
            vivos = []
            for c in fila:
                if agora - float(c.get("criado_em", agora)) > COMANDO_TTL:
                    expirados.append((alvo, c))
                else:
                    vivos.append(c)
            if vivos:
                _INBOX[alvo] = vivos
            else:
                _INBOX.pop(alvo, None)
    for alvo, c in expirados:
        _auditar(True, alvo, str(c.get("acao", "")), c.get("args") or {},
                 "expirado sem ack")


# ─────────────────────────────────────────────────────────────────────────────
# Watcher do canal do TUI (fonte primaria)
# ─────────────────────────────────────────────────────────────────────────────

def _ler_canal() -> dict | None:
    try:
        if CANAL_ATIVO.is_file():
            data = json.loads(CANAL_ATIVO.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return data
    except (OSError, ValueError):
        pass
    return None


# ─────────────────────────────────────────────────────────────────────────────
# Pulso do jogo (fonte passiva do painel de Sistemas da consola)
# ─────────────────────────────────────────────────────────────────────────────

# Tabela DOCUMENTADA estado -> (valencia, ativacao) 0..100. E um MODELO de
# leitura, nao uma medida — por isso nunca aparece sozinha: anda sempre com a
# CONFIANCA ao lado. (A licao do «92%»: nao se mostra o que nao se mediu.)
ESTADO_VA: dict = {
    "Foco": (55, 50), "Conversa": (60, 50), "BocaAberta": (55, 55),
    "Alegria": (90, 80), "Divertida": (80, 75), "Afeto": (85, 45),
    "Desejo": (78, 60), "Intimo": (80, 55),
    "Tristeza": (20, 30), "Dor": (15, 20), "Medo": (25, 75), "Raiva": (30, 85),
    "Surpresa": (55, 80), "Duvida": (50, 45), "Curiosidade": (62, 65),
    "Contemplacao": (60, 35), "Concordancia": (70, 45), "Alivio": (72, 30),
    "Sussurro": (55, 30), "Vigilia": (50, 25), "Negacao": (45, 55),
    "Frustracao": (35, 60), "Corvo": (55, 60), "Coleta": (60, 55),
}


def _idade_s(caminho: Path) -> float:
    """Idade do ficheiro em segundos (0.0 se nao existir)."""
    try:
        return max(0.0, time.time() - caminho.stat().st_mtime)
    except OSError:
        return 0.0


def _ler_desejo() -> float | None:
    try:
        if DESEJO_PATH.is_file():
            d = json.loads(DESEJO_PATH.read_text(encoding="utf-8"))
            if isinstance(d, dict) and "desejo" in d:
                return round(float(d["desejo"]), 1)
    except (OSError, ValueError, TypeError):
        pass
    return None


def _ler_pulso() -> dict:
    """Le o pulso do jogo — a vida interior que a MENTE publica.

    Duas fontes, por ordem:
      1) `estado_jogo.json` (local) — o canal dedicado, se o motor o escrever.
      2) `snapshot.json` (Canal 1 — Olhos Remotos) — o ficheiro que o motor JA
         escreve em `user://`. E aqui que a PONTE acontece: o visor deixa de ler a
         casa vazia e passa a ler a fonte certa (a raiz USERDATA que o hub ja
         conhece).

    So LE; nunca escreve. Sem ficheiro, `disponivel: False` — o painel mostra "a
    espera" e nada se parte. `fonte` e' sempre "jogo"; `idade_s` diz ha quanto
    tempo o motor falou, porque um numero velho mostrado como vivo e' a mentira
    que este ficheiro existe para impedir.
    """
    # 1) O canal dedicado (futuro do motor): se existir, manda.
    try:
        if PULSO_PATH.is_file():
            data = json.loads(PULSO_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict) and data:
                data.setdefault("fonte", "jogo")
                data["disponivel"] = True
                data.setdefault("idade_s", round(_idade_s(PULSO_PATH), 1))
                return data
    except (OSError, ValueError):
        pass

    # 2) A PONTE: o snapshot REAL do motor (a mente ja emite ali).
    try:
        if SNAPSHOT_PATH.is_file():
            snap = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8", errors="replace"))
            if isinstance(snap, dict) and snap:
                sanidade = int(snap.get("sanidade", 0) or 0)
                return {
                    "disponivel": True,
                    "fonte": "jogo",
                    "estado": str(snap.get("estado", "")),      # F4 — ainda vazio
                    "postura": str(snap.get("postura", "")),     # F4 — ainda vazio
                    "sanidade": sanidade,
                    "lucidez": sanidade,                         # F4 — afinar
                    "afinidade": int(snap.get("afinidade", 0) or 0),
                    "desejo": _ler_desejo(),
                    "dia": int(snap.get("dia", 0) or 0),
                    "cena": str(snap.get("cena_atual", "")),
                    "marcos_vistos": str(snap.get("marcos_vistos", "")),
                    "ultima_acao": snap.get("ultima_acao", []),
                    "ts": str(snap.get("timestamp", "")),
                    "idade_s": round(_idade_s(SNAPSHOT_PATH), 1),
                }
    except (OSError, ValueError):
        pass

    return {"disponivel": False, "fonte": "jogo"}


# ─────────────────────────────────────────────────────────────────────────────
# O CÓRTEX VISUAL (presença, identidade e expressão)
# ─────────────────────────────────────────────────────────────────────────────

_ESTADO_VISAO_ANTERIOR = {"presente": False, "conhecido": False, "nome": ""}
_ULTIMA_SAUDACAO_VISAO = 0.0
_VISAO_LOCK = threading.Lock()


def _ler_visao() -> dict:
    """Lê o canal da visão (canal_visao.json). Retorna dicionário com estado."""
    try:
        if CANAL_VISAO.is_file():
            d = json.loads(CANAL_VISAO.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                d["disponivel"] = True
                d["idade_s"] = round(_idade_s(CANAL_VISAO), 1)
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False, "ativo": False, "presente": False}


def _processar_pulso_visao(dados: dict) -> tuple:
    """Processa pulso óptico vindo da consola.

    1. Classifica identidade via SFace se frame JPEG for fornecido.
    2. Atualiza canal_visao.json atomicamente.
    3. Aciona iniciativa proativa (Decision #2) se Marcus acabou de se sentar
       após ausência e respeitando o cooldown anti-spam (90 minutos).
    4. Notifica via SSE para HUD da consola reagir em tempo real.
    """
    global _ULTIMA_SAUDACAO_VISAO
    ativo = bool(dados.get("ativo", True))
    presente = bool(dados.get("presente", False))
    expressao = str(dados.get("expressao") or "neutro").strip()
    atencao = bool(dados.get("atencao", False))
    gesto = str(dados.get("gesto") or "nenhum").strip()
    sinais = dados.get("sinais") if isinstance(dados.get("sinais"), dict) else {}
    olhar = dados.get("olhar") if isinstance(dados.get("olhar"), dict) else {}
    imagem_b64 = str(dados.get("imagem") or "").strip()

    conhecido = False
    nome = ""
    score = None

    # Biometria facial se frame JPEG fornecido
    if ativo and presente and imagem_b64:
        tmp = _imagem_temporaria(imagem_b64)
        if tmp:
            try:
                res_rec = _correr_reconhecedor(["--reconhecer", str(tmp)])
                if res_rec.get("ok"):
                    conhecido = bool(res_rec.get("conhecido"))
                    nome = str(res_rec.get("nome") or "")
                    score = res_rec.get("score")
            finally:
                try:
                    tmp.unlink()
                except OSError:
                    pass
    elif ativo and presente:
        # Se não enviou imagem nova, herda a identidade recente se houver
        anterior = _ler_visao()
        if anterior.get("conhecido"):
            conhecido = True
            nome = anterior.get("nome", "Marcus")
            score = anterior.get("score")

    agora = time.time()
    proativo_disparado = False

    with _VISAO_LOCK:
        estava_presente = bool(_ESTADO_VISAO_ANTERIOR.get("presente"))
        estava_conhecido = bool(_ESTADO_VISAO_ANTERIOR.get("conhecido"))

        # Iniciativa Proativa: ausente -> Marcus conhecido
        # Cooldown: 90 minutos (5400 segundos) para nunca ser repetitivo
        if presente and conhecido and (not estava_presente or not estava_conhecido):
            if agora - _ULTIMA_SAUDACAO_VISAO > 5400.0:
                _ULTIMA_SAUDACAO_VISAO = agora
                proativo_disparado = True
                prompt_proativo = (
                    f"[evento visual proativo: Marcus acabou de se sentar diante da Estação (expressão observada: {expressao}). "
                    "Puxa assunto de forma natural, calorosa e breve em poucas palavras, notando que ele chegou.]"
                )
                try:
                    _entregar_fala({
                        "id": f"proativo_{time.time_ns()}",
                        "ts": time.strftime("%H:%M:%S"),
                        "texto": prompt_proativo,
                        "proativo": True,
                    })
                    print(f"[visor] córtex visual -> saudação proativa disparada para Marcus ({expressao})")
                except Exception as e:
                    print(f"[visor] erro ao disparar proativo: {e}")

        _ESTADO_VISAO_ANTERIOR["presente"] = presente
        _ESTADO_VISAO_ANTERIOR["conhecido"] = conhecido
        _ESTADO_VISAO_ANTERIOR["nome"] = nome

    payload = {
        "id": f"{int(agora * 1000)}",
        "ts": time.strftime("%H:%M:%S"),
        "ativo": ativo,
        "presente": presente,
        "conhecido": conhecido,
        "nome": nome,
        "score": score,
        "expressao": expressao,
        "atencao": atencao,
        "sinais": sinais,
        "olhar": olhar,
        "gesto": gesto,
        "proativo": proativo_disparado,
    }

    try:
        temp_visao = PASTA_VISOR / f".canal_visao.{secrets.token_hex(4)}.tmp"
        temp_visao.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        os.replace(temp_visao, CANAL_VISAO)
    except OSError as e:
        print(f"[visor] erro ao gravar canal_visao.json: {e}")

    # Notifica via SSE (HUD da consola reage sem poll)
    HUB.publicar({"tipo": "visao", **payload}, canonico=False)

    return payload, 200


def _medir_estado() -> dict:
    """A medida honesta (F3) — funde as testemunhas vivas numa triade.

    Testemunhas: o CORPO (a emocao que o motor publicar — F4), a BOCA (a ultima
    fala que o hub publicou) e a VISAO (presenca e expressao facial real). Devolve
    valencia/ativacao (modelo documentado) + CONFIANCA (quantas testemunhas, e se concordam)
    + `fontes[]`. ==Nunca um numero sem a sua confianca.== Uma so testemunha da'
    pouca confianca — e diz-se.
    """
    testemunhas: list = []

    pulso = _ler_pulso()
    if pulso.get("disponivel"):
        estado_corpo = str(pulso.get("estado", "")).strip()
        if estado_corpo:
            testemunhas.append({
                "fonte": "jogo", "estado": estado_corpo,
                "sinais": {"sanidade": pulso.get("sanidade"),
                            "afinidade": pulso.get("afinidade")},
            })

    ult = HUB.ultimo if isinstance(HUB.ultimo, dict) else {}
    estado_boca = str(ult.get("estado", "")).strip()
    if estado_boca and str(ult.get("fonte", "")) in ("tui", "manual", "jogo"):
        testemunhas.append({"fonte": "boca", "estado": estado_boca})

    # 3.ª Testemunha: O Córtex Visual (presença e expressão facial)
    visao = _ler_visao()
    if visao.get("ativo") and visao.get("presente") and _idade_s(CANAL_VISAO) < 35.0:
        expr = str(visao.get("expressao") or "").lower()
        mapa_expr = {
            "sorrindo": "Alegria",
            "focado": "Foco",
            "cansado": "Vigilia",
            "surpreso": "Surpresa",
            "neutro": "Conversa",
        }
        estado_visao = mapa_expr.get(expr, "Foco")
        testemunhas.append({
            "fonte": "visao",
            "estado": estado_visao,
            "sinais": visao.get("sinais") or {},
        })

    pontos = [ESTADO_VA[t["estado"]] for t in testemunhas if t["estado"] in ESTADO_VA]
    valencia = round(sum(p[0] for p in pontos) / len(pontos)) if pontos else None
    ativacao = round(sum(p[1] for p in pontos) / len(pontos)) if pontos else None

    n = len(testemunhas)
    confianca = 0
    if n:
        confianca = 30 + 25 * (n - 1)                 # uma boca = 30; duas = 55; três = 80
        if n >= 2 and len({t["estado"] for t in testemunhas}) == 1:
            confianca += 20                            # coerencia: orgaos concordam (+20 -> até 100)
        confianca = min(100, confianca)

    return {
        "valencia": valencia,
        "ativacao": ativacao,
        "confianca": confianca,
        "fontes": testemunhas,
        "estado": testemunhas[0]["estado"] if testemunhas else "",
    }


# ─────────────────────────────────────────────────────────────────────────────
# O GRAFO DO PALACIO (fonte passiva do painel "Grafo Aceso" da consola)
# ─────────────────────────────────────────────────────────────────────────────

LINK_RE = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]")

# O que esta' FORA do palacio (nao e' memoria, e' curadoria): planos ativos e
# arquivo morto. A doutrina: "o palacio so' respira conhecimento vivo + doutrina".
DIRS_FORA = {"01-planos", "05-arquivo-morto"}

# ==O GRAFO LEMBRA-SE (2026-10-28):== varrer o Palacio custava ~1,3 s *por pedido* e
# a consola pede-o mais de uma vez no arranque. A assinatura e' barata (so' `stat`,
# nunca le o texto) e cobre tudo o que muda o desenho: quantas notas, quanto pesam e
# a data mais recente. Nota nova, apagada ou editada -> assinatura nova -> releitura.
# Sem isto, o processo unico do hub parava 1,3 s a cada "acende o grafo".
_GRAFO_CACHE: dict = {"assinatura": None, "grafo": None, "releituras": 0}
_GRAFO_TRAVA = threading.Lock()


def _assinatura_palacio() -> tuple:
    """Impressao digital BARATA do Palacio: (notas, bytes, mtime mais recente).

    `os.scandir` e nao `rglob`: no Windows a listagem do diretorio ja' traz os
    metadados, e assim cada nota custa uma leitura de pasta em vez de um `stat`
    pedido a pedido. As pastas de `DIRS_FORA` nem chegam a ser visitadas.
    """
    notas = 0
    total = 0
    mais_recente = 0
    pilha = [MEMORIAL_DIR]
    while pilha:
        pasta = pilha.pop()
        try:
            with os.scandir(pasta) as it:
                for e in it:
                    try:
                        if e.is_dir(follow_symlinks=False):
                            if not e.name.startswith(".") and e.name not in DIRS_FORA:
                                pilha.append(e.path)
                            continue
                        if e.name.startswith(".") or not e.name.endswith(".md"):
                            continue
                        st = e.stat()
                    except OSError:
                        continue
                    notas += 1
                    total += st.st_size
                    if st.st_mtime_ns > mais_recente:
                        mais_recente = st.st_mtime_ns
        except OSError:
            continue
    return (notas, total, mais_recente)


def _titulo_da_nota(nid: str, txt: str) -> str:
    """O titulo de uma nota: o primeiro `# `; sem ele, a primeira linha com texto."""
    for linha in txt.splitlines():
        s = linha.strip()
        if s.startswith("# "):
            return s[2:].strip()
    for linha in txt.splitlines():
        s = linha.strip().lstrip("=*_` ")
        if s:
            return s.split(" [")[0].replace("**", "").strip()[:90]
    return nid


def _ler_grafo_fresco() -> dict:
    """Le o PALACIO (01 - Raven) INTEIRO, do disco, como grafo.

    Leitura passiva — o hub nunca escreve no palacio. A `raiz` e' a Primeira
    Pagina (a primeira bolinha); a consola acende-a a ela e aos seus vizinhos.
    Arestas duplicadas sao colapsadas (um axioma `a->b`, nao N).

    ==Nao chames isto em ciclo:== cada chamada le os ~57 modulos do Palacio
    (~1,3 s). Quem responde a consola e' `_ler_grafo()`, que so' rele quando o
    Palacio muda de assinatura.
    """
    nos: dict = {}
    textos: dict = {}
    if MEMORIAL_DIR.is_dir():
        for p in sorted(MEMORIAL_DIR.rglob("*.md")):
            if p.name.startswith("."):
                continue
            if any(parte in DIRS_FORA for parte in p.relative_to(MEMORIAL_DIR).parts):
                continue
            try:
                txt = p.read_text(encoding="utf-8", errors="replace")
                st = p.stat()
            except OSError:
                continue
            nid = p.stem
            titulo = _titulo_da_nota(nid, txt)
            nos[nid] = {"id": nid, "titulo": titulo, "pasta": p.parent.name,
                        "mtime": int(st.st_mtime), "bytes": st.st_size}
            textos[nid] = txt

    por_minuscula = {k.lower(): k for k in nos}
    arestas = []
    vistos = set()
    for nid, txt in textos.items():
        for m in LINK_RE.finditer(txt):
            alvo = por_minuscula.get(m.group(1).strip().lower())
            if not alvo or alvo == nid or (nid, alvo) in vistos:
                continue
            vistos.add((nid, alvo))
            arestas.append({"de": nid, "para": alvo})

    return {"raiz": "raven_primeira_pagina", "nos": list(nos.values()), "arestas": arestas}


def _ler_grafo() -> dict:
    """O grafo do Palacio com MEMORIA: so' rele quando o Palacio muda.

    Devolve sempre uma copia — quem le pode mexer no resultado sem estragar o
    cache do proximo pedido. A assinatura e' so' `stat` (milissegundos); a
    releitura (leitura de todos os `.md`) acontece uma vez por mudanca real.
    """
    assinatura = _assinatura_palacio()
    with _GRAFO_TRAVA:
        if _GRAFO_CACHE["grafo"] is not None and _GRAFO_CACHE["assinatura"] == assinatura:
            return copy.deepcopy(_GRAFO_CACHE["grafo"])
    grafo = _ler_grafo_fresco()
    with _GRAFO_TRAVA:
        _GRAFO_CACHE["assinatura"] = assinatura
        _GRAFO_CACHE["grafo"] = grafo
        _GRAFO_CACHE["releituras"] = int(_GRAFO_CACHE.get("releituras") or 0) + 1
    return copy.deepcopy(grafo)


def _ler_nota(nid: str) -> dict:
    """Le UMA nota do Palacio pelo ID (o stem do ficheiro), nunca por caminho.

    ==A consola pede pelo nome; o hub resolve.== Assim nao ha travessia possivel:
    o id e' comparado ao stem de cada nota, e o resultado e' sempre um ficheiro
    que ja passou pela lista branca do grafo (path + DIRS_FORA). Leitura passiva.
    """
    nid = (nid or "").strip()
    if not nid or "/" in nid or "\\" in nid or ".." in nid or nid.startswith("."):
        return {"disponivel": False, "erro": "id invalido"}
    if not MEMORIAL_DIR.is_dir():
        return {"disponivel": False, "erro": "palacio ausente"}
    for p in MEMORIAL_DIR.rglob("*.md"):
        if p.name.startswith("."):
            continue
        if any(parte in DIRS_FORA for parte in p.relative_to(MEMORIAL_DIR).parts):
            continue
        if p.stem != nid:
            continue
        try:
            txt = p.read_text(encoding="utf-8", errors="replace")
            st = p.stat()
        except OSError:
            return {"disponivel": False, "erro": "ilegivel"}
        titulo = _titulo_da_nota(nid, txt)
        return {
            "disponivel": True,
            "id": nid,
            "titulo": titulo,
            "pasta": p.parent.name,
            "caminho": str(p.relative_to(MEMORIAL_DIR)).replace("\\", "/"),
            "texto": txt,
            "mtime": int(st.st_mtime),
            "bytes": st.st_size,
        }
    return {"disponivel": False, "erro": "nao encontrada"}


def _varrer_palacio() -> list:
    """Varre o Palacio com a MESMA lista branca do grafo — mas so' a cabeca de cada
    nota (o titulo). ==O resumo nao paga 1 MB de leitura para saber o que e fresco.==
    """
    out: list = []
    if not MEMORIAL_DIR.is_dir():
        return out
    for p in MEMORIAL_DIR.rglob("*.md"):
        if p.name.startswith("."):
            continue
        if any(parte in DIRS_FORA for parte in p.relative_to(MEMORIAL_DIR).parts):
            continue
        try:
            st = p.stat()
            with p.open("r", encoding="utf-8", errors="replace") as f:
                cabeca = f.read(600)
        except OSError:
            continue
        out.append({
            "id": p.stem,
            "titulo": _titulo_da_nota(p.stem, cabeca),
            "pasta": p.parent.name,
            "mtime": int(st.st_mtime),
            "bytes": st.st_size,
        })
    return out


# ─────────────────────────────────────────────────────────────────────────────
# A EVOLUÇÃO PASSOU A SER DA ESTAÇÃO (2026-10-25)
# Plano: `01-planos/Estacao/plano-evolucao-e-dono-da-estacao-2026-10-25.md`.
# Era o addon (Godot) que escrevia o retrato; o addon está em pousio e o dado parou
# em 2026-10-09. ==Agora o HUB é o único escritor== — com idempotência por evento,
# prova obrigatória nos marcos, escrita atómica e o merge monotónico do F6.
# O ficheiro não muda de casa: continua a ser memória do Palácio.
# ─────────────────────────────────────────────────────────────────────────────

EVOLUCAO_PATH = MEMORIAL_DIR / "raven_evolucao.json"
EVOLUCAO_EVENTOS_PATH = RAVEN_HOME / "04 - Estacao" / "visor" / "evolucao_eventos.json"
EVOLUCAO_VONTADE_PATH = RAVEN_HOME / "04 - Estacao" / "visor" / "evolucao_vontade.json"
EVOLUCAO_SNAPSHOTS_DIR = RAVEN_HOME / "04 - Estacao" / "visor" / "sandbox_snapshots"
_EVOLUCAO_LOCK = threading.Lock()
# A VISÃO EPISÓDICA (2026-10-27): o livro no visor, a memória legível no Palácio.
VISAO_EPISODICA_JSON = PASTA_VISOR / "visao_episodica.json"
VISAO_EPISODICA_MD = MEMORIAL_DIR / "memoria" / "raven_visao_episodica.md"
_VISAO_LOCK = threading.Lock()
# ==O BANCO ÚNICO DAS EXPRESSÕES (2026-10-27).== O estúdio grava aqui; o hub
# reescreve o VRM oficial a partir do export cru do VRoid. Uma só verdade:
# `expressoes_raven.json` -> VRM -> consola.
EXPRESSOES_JSON = PASTA_VISOR / "expressoes_raven.json"
CONSOLA_ASSETS = RAVEN_HOME / "04 - Estacao" / "consola" / "public" / "assets"
VRM_BASE_EXPRESSOES = CONSOLA_ASSETS / "raven_teste.vrm"
VRM_OFICIAL_EXPRESSOES = CONSOLA_ASSETS / "raven_oficial.vrm"
_EXPRESSOES_LOCK = threading.Lock()
EVOLUCAO_EVENTO_TTL_S = 7 * 24 * 3600
_PALACIO_EVO_CACHE: dict = {"ts": 0.0, "dados": {"notas": 78, "ligacoes": 512, "licoes_erros": 18}}


def _arquivos_git_modificados() -> list[str]:
    """Lê do git os ficheiros realmente modificados/não-rasteados no workspace para
    medir o ÂMBITO REAL da obra (e não apenas o que a iniciativa declarou).
    """
    try:
        import subprocess as _sp
        proc = _sp.run(
            ["git", "-C", str(RAVEN_HOME), "status", "--porcelain", "-uall"],
            capture_output=True,
            text=True,
            timeout=6,
        )
        if proc.returncode != 0:
            return []
        out: list[str] = []
        for linha in proc.stdout.splitlines():
            if len(linha) < 4:
                continue
            caminho_cru = linha[3:].strip()
            if " -> " in caminho_cru:
                caminho_cru = caminho_cru.split(" -> ", 1)[1].strip()
            caminho_cru = caminho_cru.strip('"').replace("\\", "/")
            if caminho_cru:
                out.append(caminho_cru)
        return out
    except Exception:
        return []


def _executar_suite_sandbox(suite_id: str) -> dict:
    """Corre a suíte de teste ligada ao ficheiro-alvo tocado."""
    import subprocess as _sp
    visor_dir = RAVEN_HOME / "04 - Estacao" / "visor"
    consola_dir = RAVEN_HOME / "04 - Estacao" / "consola"

    if suite_id == "visor:test_evolucao.py":
        cmd = [sys.executable, str(visor_dir / "test_evolucao.py")]
        cwd = str(RAVEN_HOME)
    elif suite_id == "visor:test_parsear_fala.py":
        cmd = [sys.executable, str(visor_dir / "test_parsear_fala.py")]
        cwd = str(RAVEN_HOME)
    elif suite_id == "plugin:espelho_corpo.test.ts":
        cmd = ["node", "--test", str(RAVEN_HOME / ".opencode" / "plugin" / "espelho_corpo.test.ts")]
        cwd = str(RAVEN_HOME)
    elif suite_id == "consola:avatar":
        cmd = [
            "node",
            "--test",
            "src/cara/avatar/gestoDaResposta.test.ts",
            "src/cara/avatar/sinteseMotora.test.ts",
            "src/cara/avatar/vrma.test.ts",
        ]
        cwd = str(consola_dir)
    elif suite_id == "consola:loja":
        cmd = ["node", "--test", "src/estado/loja.test.ts"]
        cwd = str(consola_dir)
    elif suite_id == "consola:canais":
        cmd = ["node", "--test", "src/canais/fala.test.ts", "src/canais/vad.test.ts"]
        cwd = str(consola_dir)
    else:
        cmd = [sys.executable, str(visor_dir / "test_evolucao.py")]
        cwd = str(RAVEN_HOME)

    try:
        proc = _sp.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=25)
        passou = proc.returncode == 0
        linhas = [l.strip() for l in (proc.stdout or proc.stderr or "").splitlines() if l.strip()]
        resumo = linhas[-1] if linhas else f"exit {proc.returncode}"
        return {"suite": suite_id, "ok": passou, "resumo": resumo}
    except Exception as exc:
        return {"suite": suite_id, "ok": False, "resumo": f"erro: {exc}"}


def _telemetria_palacio_evo() -> dict:
    """Mede notas, axónios [[...]] e feridas documentadas em `raven_erros_e_bugs.md`
    com cache de 30 s para não varrer o disco a cada poll de 2 s da Consola.
    """
    agora = time.time()
    if agora - _PALACIO_EVO_CACHE["ts"] < 30.0:
        return _PALACIO_EVO_CACHE["dados"]
    try:
        grafo = _ler_grafo()
        notas = len(grafo.get("nos") or [])
        ligacoes = len(grafo.get("arestas") or [])
        erros_md = MEMORIAL_DIR / "memoria" / "raven_erros_e_bugs.md"
        licoes = 0
        if erros_md.is_file():
            txt = erros_md.read_text(encoding="utf-8", errors="replace")
            licoes = sum(1 for l in txt.splitlines() if l.strip().startswith("* **erros_e_bugs**"))
        dados = {
            "notas": notas or 78,
            "ligacoes": ligacoes or 512,
            "licoes_erros": licoes or 18,
        }
        _PALACIO_EVO_CACHE["ts"] = agora
        _PALACIO_EVO_CACHE["dados"] = dados
        return dados
    except Exception:
        return _PALACIO_EVO_CACHE["dados"]


def _eventos_vistos() -> dict:
    """O LIVRO DOS EVENTOS JÁ CONTADOS: id -> instante. Um reload ou um retry do
    plugin não pode inflar o placar — ==um facto, um voto.=="""
    try:
        d = json.loads(EVOLUCAO_EVENTOS_PATH.read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def _podar_eventos(vistos: dict) -> dict:
    agora = time.time()
    return {
        k: v
        for k, v in vistos.items()
        if isinstance(v, (int, float)) and agora - v < EVOLUCAO_EVENTO_TTL_S
    }


def _gravar_evolucao(novo: dict) -> dict:
    """Grava o retrato com rede: relê o disco, combina (MAX/UNIÃO) e escreve atómico.

    O `merge_f6` é a cura da ferida de 2026-09-29: um escritor atrasado nunca apaga
    um marco nem faz descer um contador.
    """
    atual = _evolucao_mod.carregar(EVOLUCAO_PATH)
    combinado = _evolucao_mod.merge_f6(atual, novo)
    _evolucao_mod.gravar_atomico(EVOLUCAO_PATH, combinado)
    return combinado


def _evolucao_resposta() -> dict:
    """O retrato completo — a MESMA forma para `GET` e para as respostas de escrita.

    Antes, o `GET` devolvia o ficheiro inteiro e os `POST` devolviam um resumo (com
    `milestones` como número) — duas formas para o mesmo dado é uma armadilha para
    quem lê. ==Uma leitura, uma forma.==
    """
    dados_evo = _evolucao_mod.carregar(EVOLUCAO_PATH)
    idade_d = _evolucao_mod.idade_dias(EVOLUCAO_PATH)
    dados_vontade = _evolucao_mod.carregar_vontade(EVOLUCAO_VONTADE_PATH)
    evolucao_real = _evolucao_mod.construir_evolucao_real(
        dados_evo,
        catalogo_corpo=manifesto_gestos(),
        telemetria_palacio=_telemetria_palacio_evo(),
        dados_vontade=dados_vontade,
        idade_d=idade_d,
    )
    return {
        "ok": bool(dados_evo),
        "disponivel": bool(dados_evo),
        "evolucao": dados_evo,
        "insight_derivado": _evolucao_mod.insight_derivado(dados_evo),
        "marcos": len(dados_evo.get("milestones") or {}),
        "dev_marcos": len(dados_evo.get("dev_milestones") or {}),
        "idade_dias": idade_d,
        "categorias": _evolucao_mod.CATEGORIAS,
        # A coerência lucidez ↔ habilidades: o que existe, o que o nível permite e o
        # que está acima dele (fantasma — não devia existir).
        "habilidades": list(dados_evo.get("unlocked_abilities") or []),
        "habilidades_fantasmas": _evolucao_mod.fantasmas(dados_evo),
        "habilidades_disponiveis": [
            n
            for n, req in _evolucao_mod.REQUISITOS_HABILIDADE.items()
            if req <= _evolucao_mod.insight_derivado(dados_evo)
        ],
        "evolucao_real": evolucao_real,
    }


def _ler_evolucao() -> dict:
    """O RETRATO DA EVOLUÇÃO — leitura (o `#/palacio` e o painel vivem disto). Sem
    ficheiro ou JSON partido, `disponivel: False` — a consola diz, nao inventa.
    """
    p = MEMORIAL_DIR / "raven_evolucao.json"
    try:
        d = json.loads(p.read_text(encoding="utf-8-sig", errors="replace"))
    except (OSError, ValueError):
        return {"disponivel": False}
    if not isinstance(d, dict):
        return {"disponivel": False}
    out = {"disponivel": True}
    for campo in ("insight_level", "affinity_points", "total_llm_turns",
                  "total_files_written", "total_researches_completed",
                  "total_self_healings", "total_ml_predictions_hit"):
        valor = d.get(campo, 0)
        out[campo] = valor if isinstance(valor, (int, float)) else 0
    out["milestones"] = len(d.get("milestones") or {})
    return out


# AS DATAS DO GIT: o mtime mente depois de uma escrita cosmica (o rename de 21/10
# tocou em 89 ficheiros e todos ficaram «frescos»). ==O que interessa para a
# curadoria e' quando o ficheiro mudou DE PROPOSITO — o ultimo commit.== Uma
# chamada ao git, cache curta (120 s); sem git ou sem commit, cai-se no mtime.
_DATAS_CACHE: dict = {"ts": 0.0, "mapa": {}}


def _datas_do_git(rel: str) -> dict:
    agora = time.time()
    if agora - _DATAS_CACHE["ts"] < 120 and _DATAS_CACHE["mapa"]:
        return _DATAS_CACHE["mapa"]
    mapa: dict = {}
    try:
        import subprocess
        saida = subprocess.run(
            ["git", "-C", str(RAVEN_HOME), "log", "--format=@%ct", "--name-only", "--", rel],
            capture_output=True, text=True, timeout=8,
        ).stdout
        carimbo = 0
        for linha in saida.splitlines():
            linha = linha.strip()
            if not linha:
                continue
            if linha.startswith("@"):
                carimbo = int(linha[1:])
            elif linha.endswith(".md"):
                chave = Path(linha).stem
                if chave not in mapa:
                    mapa[chave] = carimbo
    except Exception:
        mapa = {}
    _DATAS_CACHE["ts"] = agora
    _DATAS_CACHE["mapa"] = mapa
    return mapa


def _ler_orcamento() -> dict:
    """Os PARAMETROS do Digest, lidos do PROPRIO codigo (`RavenMindContext.gd`).

    ==Nao e' uma simulacao: e' um ESPELHO.== Os numeros nao sao copiados para aqui —
    sao extraidos do GDScript a cada pedido, com o caminho e o mtime da fonte. Se o
    addon mudar as constantes, a consola ve-as mudar sem ninguem tocar no hub.
    """
    gd = RAIZ / "addons" / "raven_copilot" / "scripts" / "core" / "RavenMindContext.gd"
    if not gd.is_file():
        return {"disponivel": False, "erro": "RavenMindContext.gd ausente"}
    try:
        txt = gd.read_text(encoding="utf-8", errors="replace")
        st = gd.stat()
    except OSError:
        return {"disponivel": False, "erro": "ilegivel"}

    constantes = {}
    for nome, valor in re.findall(r"^const (MAX_[A-Z_]+) := (\d+)", txt, re.M):
        constantes[nome] = int(valor)

    m = re.search(r"var budget_for_file := (\d+)", txt)
    quota_padrao = int(m.group(1)) if m else None

    quotas = {}
    for bloco in re.finditer(r"if fname in \[([^\]]+)\]:\s*\n\s*budget_for_file = (\d+)", txt):
        for nome in re.findall(r'"([^"]+)"', bloco.group(1)):
            quotas[nome] = int(bloco.group(2))

    m2 = re.search(r"mini\(budget_for_file \* 2, (\d+)\)", txt)
    tema_cap = int(m2.group(1)) if m2 else None

    pri = re.search(r"var priority_order := \[(.*?)\]", txt, re.S)
    prioridade = re.findall(r'"([^"]+)"', pri.group(1)) if pri else []

    return {
        "disponivel": True,
        "fonte": str(gd.relative_to(RAIZ)).replace("\\", "/"),
        "mtime": int(st.st_mtime),
        "constantes": constantes,
        "quota_padrao": quota_padrao,
        "quotas": quotas,
        "tema_multiplicador": 2,
        "tema_cap": tema_cap,
        "prioridade": prioridade,
        "nota": "so' linhas de regra entram no digest; a prosa nao",
    }


def _ler_contextos() -> dict:
    """O CURADOR: os contextos curados a mao (contextos_diversos/), com o que os
    torna suspeitos — FRIO (mtime antigo), GRANDE (acima do orcamento do digest) e
    ILHA (sem axonios: nunca serao evocados por associacao).

    Leitura passiva. ==A escrita continua a ser do Criador: aqui so' se mostra o que
    ja' existe, para a curadoria deixar de ser um passeio pelo explorer.==
    """
    base = MEMORIAL_DIR / "contextos_diversos"
    if not base.is_dir():
        return {"disponivel": False, "itens": [], "contagens": {}}
    grafo = _ler_grafo()
    graus: dict = {}
    for a in grafo["arestas"]:
        graus[a["de"]] = graus.get(a["de"], 0) + 1
        graus[a["para"]] = graus.get(a["para"], 0) + 1
    datas = _datas_do_git("01 - Raven/contextos_diversos")
    itens = []
    for p in sorted(base.rglob("*.md")):
        if p.name.startswith("."):
            continue
        try:
            st = p.stat()
        except OSError:
            continue
        # A data que conta: o ultimo commit; sem commit, o mtime.
        quando = int(datas.get(p.stem, 0)) or int(st.st_mtime)
        itens.append({
            "id": p.stem,
            "caminho": str(p.relative_to(MEMORIAL_DIR)).replace("\\", "/"),
            "pasta": p.parent.name,
            "bytes": st.st_size,
            "mtime": int(st.st_mtime),
            "mudou": quando,
            "fonte_data": "git" if p.stem in datas else "mtime",
            "links": graus.get(p.stem, 0),
        })
    agora = time.time()
    for it in itens:
        it["frio"] = (agora - it["mudou"]) > 30 * 86400
        it["grande"] = it["bytes"] > 20000
        it["ilha"] = it["links"] == 0
    itens.sort(key=lambda x: x["mudou"])
    return {
        "disponivel": True,
        "limiares": {"frio_dias": 30, "grande_bytes": 20000},
        "data_de": "git (ultimo commit) com mtime em recurso",
        "itens": itens,
        "contagens": {
            "notas": len(itens),
            "bytes": sum(i["bytes"] for i in itens),
            "frios": sum(1 for i in itens if i["frio"]),
            "grandes": sum(1 for i in itens if i["grande"]),
            "ilhas": sum(1 for i in itens if i["ilha"]),
        },
    }


def _ler_resumo() -> dict:
    """O PALACIO NO TEMPO: o que esta fresco, a fronteira de hoje, o peso e a evolucao.

    Tudo medido no filesystem (mtime/bytes) e no `raven_evolucao.json` (leitura).
    ==Sem medida, nao ha numero: `notas: []` e uma resposta honesta.==
    """
    notas = _varrer_palacio()
    agora = time.time()
    lt = time.localtime()
    inicio_do_dia = time.mktime((lt.tm_year, lt.tm_mon, lt.tm_mday, 0, 0, 0, 0, 0, -1))

    fresco = sorted([n for n in notas if n["mtime"] >= agora - 86400], key=lambda n: -n["mtime"])
    fronteira = sorted([n for n in notas if n["mtime"] >= inicio_do_dia], key=lambda n: -n["mtime"])
    peso = sorted(notas, key=lambda n: -n["bytes"])[:5]
    por_pasta: dict = {}
    for n in notas:
        por_pasta[n["pasta"]] = por_pasta.get(n["pasta"], 0) + 1

    return {
        "gerado": int(agora),
        "total": {"notas": len(notas), "bytes": sum(n["bytes"] for n in notas)},
        "por_pasta": por_pasta,
        "fresco": {"desde": int(agora - 86400), "notas": fresco[:12], "total": len(fresco)},
        "fronteira": {"desde": int(inicio_do_dia), "notas": fronteira[:12], "total": len(fronteira)},
        "peso": peso,
        "evolucao": _ler_evolucao(),
    }


# ─────────────────────────────────────────────────────────────────────────────
# O PROVIDER (o seletor de modelo da consola) — leitura passiva
# ─────────────────────────────────────────────────────────────────────────────

def _ler_provider() -> dict:
    """Le o canal do provider — escrito pelo PLUGIN do opencode (a unica ponte
    para a API). O hub so' le: sem canal, `disponivel: False` e a consola mostra
    «a espera do motor». ==A consola nunca inventa um provider.==
    """
    try:
        if PROVIDER_PATH.is_file():
            d = json.loads(PROVIDER_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                if "disponivel" not in d:
                    d["disponivel"] = bool(d.get("providers"))
                d.setdefault("providers", [])
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False, "providers": [], "atual": ""}


def _ler_pergunta() -> dict:
    """Le a PERGUNTA pendente — escrita pelo PLUGIN do opencode: uma permissao que
    ESPERA por ti (once/always/reject) ou uma pergunta com opcoes. Sem canal (ou ja'
    respondida), `disponivel: False`. ==A consola mostra so' o que espera de facto —
    nunca uma pergunta que ja' foi respondida.==
    """
    try:
        if PERGUNTA_PATH.is_file():
            d = json.loads(PERGUNTA_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d.get("id"):
                d["disponivel"] = True
                d.setdefault("opcoes", [])
                d.setdefault("perguntas", [])
                d.setdefault("idade_s", round(_idade_s(PERGUNTA_PATH), 1))
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False, "opcoes": [], "perguntas": []}


def _ler_stats() -> dict:
    """Le as STATS da sessao — tokens/custo REAIS que o plugin publica. Sem
    canal, `disponivel: False`; a consola mostra so' o que existe."""
    try:
        if STATS_PATH.is_file():
            d = json.loads(STATS_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                d["disponivel"] = True
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False}


def _ler_mcp() -> dict:
    """Le o estado dos servidores MCP — escrito pelo PLUGIN (client.mcp.status()).
    Sem canal, `disponivel: False`; a Administracao mostra «a espera do plugin»."""
    try:
        if MCP_PATH.is_file():
            d = json.loads(MCP_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                d.setdefault("servidores", [])
                d["disponivel"] = True
                d.setdefault("idade_s", round(_idade_s(MCP_PATH), 1))
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False, "servidores": []}


def _ler_sessoes() -> dict:
    """Le o REGISTO DAS SESSOES — as conversas reais do opencode, publicado pelo
    PLUGIN (client.session.list()). Sem canal, `disponivel: False` com a lista
    vazia: a consola mostra o FRIO — ==nunca uma sessao inventada.== O `viva` diz
    qual delas e' a que esta' a ser usada agora; `de` diz quem escreveu."""
    try:
        if SESSOES_PATH.is_file():
            d = json.loads(SESSOES_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                d.setdefault("sessoes", [])
                d.setdefault("viva", "")
                d["disponivel"] = True
                d.setdefault("idade_s", round(_idade_s(SESSOES_PATH), 1))
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False, "sessoes": [], "viva": ""}


def _sessao_segura(ses: str) -> str:
    """O nome da sessao vem do URL — ==nao pode sair do directório.== Um id do
    opencode e' `ses_` + alfanumericos; tudo o resto cai fora."""
    return "".join(c for c in (ses or "") if c.isalnum() or c in "-_")


def _ler_ocultas_sessao(ses: str) -> list[str]:
    """Le a lista de IDs de mensagens ocultadas em `sessoes/<ses>/ocultas.json`."""
    nome = _sessao_segura(ses)
    if not nome:
        return []
    caminho = PASTA_SESSOES / nome / "ocultas.json"
    try:
        if caminho.is_file():
            d = json.loads(caminho.read_text(encoding="utf-8-sig", errors="replace"))
            bruto = d.get("ocultas") if isinstance(d, dict) else d
            if isinstance(bruto, list):
                saida: list[str] = []
                for item in bruto:
                    s = str(item or "").strip()
                    if s and s not in saida:
                        saida.append(s)
                return saida
    except (OSError, ValueError):
        pass
    return []


def _alterar_oculta_sessao(ses: str, msg_id: str, ocultar: bool = True) -> list[str]:
    """Adiciona ou remove `msg_id` das mensagens ocultas da sessao (gravacao atomica)."""
    nome = _sessao_segura(ses)
    mid = str(msg_id or "").strip()
    if not nome:
        return []
    atuais = _ler_ocultas_sessao(nome)
    if not mid:
        return atuais
    if ocultar:
        if mid not in atuais:
            atuais.append(mid)
    else:
        if mid == "*":
            atuais = []
        else:
            atuais = [x for x in atuais if x != mid]
    pasta = PASTA_SESSOES / nome
    caminho = pasta / "ocultas.json"
    temporario = pasta / "ocultas.tmp.json"
    try:
        pasta.mkdir(parents=True, exist_ok=True)
        temporario.write_text(
            json.dumps(atuais, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        os.replace(temporario, caminho)
    except OSError:
        pass
    return atuais


def _ler_canal_sessao(ses: str, canal: str) -> dict:
    """Le UM canal de UMA sessao (o fio, as stats...). Sem o ficheiro, devolve
    `disponivel: False` — a consola mostra o FRIO. `canal` passa por lista branca
    e `ses` por saneamento: ==o pedido nunca sai da pasta das sessoes.== O fio sai
    cortado ao fim (a conversa cresce para baixo, a janela le o fim)."""
    nome = _sessao_segura(ses)
    if not nome or canal not in CANAIS_SESSAO:
        return {"disponivel": False}
    caminho = PASTA_SESSOES / nome / f"{canal}.json"
    try:
        if caminho.is_file():
            d = json.loads(caminho.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                if canal == "fio" and isinstance(d.get("mensagens"), list):
                    ocultas = set(_ler_ocultas_sessao(nome))
                    if ocultas:
                        d["mensagens"] = [
                            m
                            for m in d["mensagens"]
                            if not (isinstance(m, dict) and str(m.get("id") or "") in ocultas)
                        ]
                    d["ocultas_total"] = len(ocultas)
                d["disponivel"] = True
                d["sessao"] = d.get("sessao") or nome
                d.setdefault("idade_s", round(_idade_s(caminho), 1))
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False, "sessao": nome}


def _ler_pedido_sessao() -> dict:
    """O ULTIMO pedido de governo (escrito AQUI, no POST). ==Leitura passiva: o
    que la' esta' e' o que a consola pediu — nunca se inventa um pedido.== Serve
    para a consola saber se ainda ESPERA por um desfecho (o plugin pode estar
    a arrancar)."""
    try:
        if PEDIDO_SESSAO_PATH.is_file():
            d = json.loads(PEDIDO_SESSAO_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict):
                return d
    except (OSError, ValueError):
        pass
    return {}


def _ler_resposta_sessao() -> dict:
    """O DESFECHO do governo (escrito pelo PLUGIN). ==Um estado, N observadores: o
    hub so' LE.== Sem ficheiro, o frio — dito (`disponivel: False`), nunca fingido."""
    try:
        if RESPOSTA_SESSAO_PATH.is_file():
            d = json.loads(RESPOSTA_SESSAO_PATH.read_text(encoding="utf-8-sig", errors="replace"))
            if isinstance(d, dict) and d:
                d["disponivel"] = True
                d.setdefault("idade_s", round(_idade_s(RESPOSTA_SESSAO_PATH), 1))
                return d
    except (OSError, ValueError):
        pass
    return {"disponivel": False}


_CPU_ANT = {"idle": 0, "total": 0, "ts": 0.0, "ultimo_pct": 0.0}
_CPU_LOCK = threading.Lock()


def _ler_sistema() -> dict:
    """Telemetria REAL da maquina do hub (CPU %, RAM GiB e Uptime).
    Usa Win32 API via ctypes (biblioteca padrao, < 1 ms, zero processos filhos).
    ==Nunca um numero inventado: a Administracao mostra o que a maquina mede.=="""
    try:
        import ctypes

        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        class FILETIME(ctypes.Structure):
            _fields_ = [("dwLowDateTime", ctypes.c_ulong), ("dwHighDateTime", ctypes.c_ulong)]

        k32 = ctypes.windll.kernel32
        mem = MEMORYSTATUSEX()
        mem.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
        k32.GlobalMemoryStatusEx(ctypes.byref(mem))
        ram_total = mem.ullTotalPhys / (1024 ** 3)
        ram_usada = (mem.ullTotalPhys - mem.ullAvailPhys) / (1024 ** 3)
        ram_pct = int(mem.dwMemoryLoad)

        k32.GetTickCount64.restype = ctypes.c_ulonglong
        uptime_s = int(k32.GetTickCount64() // 1000)

        def _amostra_cpu():
            i_ft, k_ft, u_ft = FILETIME(), FILETIME(), FILETIME()
            if not k32.GetSystemTimes(ctypes.byref(i_ft), ctypes.byref(k_ft), ctypes.byref(u_ft)):
                return 0, 0
            i_v = (i_ft.dwHighDateTime << 32) | i_ft.dwLowDateTime
            k_v = (k_ft.dwHighDateTime << 32) | k_ft.dwLowDateTime
            u_v = (u_ft.dwHighDateTime << 32) | u_ft.dwLowDateTime
            return i_v, (k_v + u_v)

        agora = time.time()
        idle, total = _amostra_cpu()
        with _CPU_LOCK:
            if _CPU_ANT["total"] == 0 and total > 0:
                _CPU_ANT["idle"] = idle
                _CPU_ANT["total"] = total
                _CPU_ANT["ts"] = agora
            elif agora - _CPU_ANT["ts"] >= 1.2 and total > _CPU_ANT["total"]:
                d_total = total - _CPU_ANT["total"]
                d_idle = idle - _CPU_ANT["idle"]
                cpu_pct = max(0.0, min(100.0, (1.0 - d_idle / d_total) * 100.0))
                _CPU_ANT["ultimo_pct"] = cpu_pct
                _CPU_ANT["idle"] = idle
                _CPU_ANT["total"] = total
                _CPU_ANT["ts"] = agora
            cpu_pct = _CPU_ANT["ultimo_pct"]

        return {
            "disponivel": True,
            "cpu_pct": round(cpu_pct),
            "ram_usada_gib": round(ram_usada, 2),
            "ram_total_gib": round(ram_total, 2),
            "ram_pct": ram_pct,
            "uptime_s": uptime_s,
        }
    except Exception:
        return {"disponivel": False}


# Semente inicial do contador de CPU no arranque do modulo:
_ler_sistema()


def watcher_canal(intervalo: float = 0.8) -> None:
    """Vigia o canal do TUI. Publica quando o `id` muda."""
    ultimo_id = ""
    inicial = _ler_canal()
    if inicial:
        ultimo_id = str(inicial.get("id", ""))
        print(f"[visor] canal do TUI: baseline id={ultimo_id or '(vazio)'}.")
    else:
        print(f"[visor] canal do TUI: aguardando {CANAL_ATIVO.name}...")

    while True:
        try:
            data = _ler_canal()
            if data:
                cid = str(data.get("id", ""))
                if cid and cid != ultimo_id:
                    ultimo_id = cid
                    cru = str(data.get("texto", "")).strip()
                    if cru:
                        evento = parsear_fala(cru)
                        evento["tipo"] = "fala"
                        evento["fonte"] = "tui"
                        evento["id"] = cid
                        evento["ts"] = str(data.get("ts") or time.strftime("%H:%M:%S"))
                        part_id = str(data.get("part_id", "")).strip()
                        if part_id:
                            evento["part_id"] = part_id
                        # Se o watcher_fala_parcial já promoveu este mesmo part_id
                        # a evento canónico "fala", não o republica em duplicado.
                        ult = HUB.ultimo if isinstance(HUB.ultimo, dict) else {}
                        if part_id and ult.get("tipo") == "fala" and ult.get("part_id") == part_id:
                            continue
                        HUB.publicar(evento)
                        print(f"[visor] TUI -> estado={evento['estado']} "
                              f"tags={evento['tags']}")
        except Exception as e:  # nunca deixa o watcher morrer
            print(f"[visor] erro no canal do TUI: {e}")
        time.sleep(intervalo)


# ─────────────────────────────────────────────────────────────────────────────
# Watcher da fala parcial (2026-10-20) — o texto enquanto cresce
# ─────────────────────────────────────────────────────────────────────────────

def _ler_json_seguro(caminho: Path) -> dict | None:
    """Lê um JSON de canal sem rebentar se o ficheiro estiver a meio de escrever.

    O plugin reescreve os canais enquanto o hub os lê; um `writeFileSync` a meio
    produz JSON inválido. Isso é uma corrida normal, não um erro: aqui devolve
    None e o watcher tenta no ciclo seguinte."""
    try:
        return json.loads(caminho.read_text(encoding="utf-8", errors="replace"))
    except (json.JSONDecodeError, OSError, UnicodeDecodeError):
        return None


def watcher_fala_parcial(intervalo: float = 0.25) -> None:
    """Publica o texto parcial do assistente para a consola começar o TTS cedo."""
    ultimo = ""
    while True:
        try:
            if FALA_PARCIAL_PATH.is_file():
                data = _ler_json_seguro(FALA_PARCIAL_PATH)
                if not isinstance(data, dict):
                    continue
                pid = str(data.get("id", "")).strip()
                texto = str(data.get("texto", "")).strip()
                fim = bool(data.get("fim"))
                chave = f"{pid}|{len(texto)}|{int(fim)}"
                if pid and texto and chave != ultimo:
                    ultimo = chave
                    # As a����es por frase viajam jǭ no parcial: a primeira frase
                    # pode come��ar a falar antes do evento final.
                    parcial = parsear_fala(texto)
                    HUB.publicar({
                        "tipo": "fala_parcial",
                        "id": pid,
                        "texto": texto,
                        "fala": parcial.get("fala", ""),
                        "fim": fim,
                        "frases": parcial.get("frases", []),
                        "fonte": "tui",
                        "ts": str(data.get("ts") or time.strftime("%H:%M:%S")),
                    })
                    # ==A RESPOSTA FECHOU: O CORPO TAMBÉM.== O parcial alimenta a
                    # boca; o canónico é que move o corpo e conta a maestria
                    # (`App` -> `avatarCtl.tocar` -> `POST /api/gesto/executar`).
                    # Sem este segundo evento, a tag `[ANIM:]` do fim da resposta
                    # morria no texto e a tabela da Raven ficava a olhar para ontem.
                    if fim:
                        HUB.publicar(evento_fala_canonico(
                            pid,
                            texto,
                            str(data.get("ts") or ""),
                        ))
        except Exception as e:
            print(f"[visor] erro no canal da fala parcial: {e}")
        time.sleep(intervalo)


# ─────────────────────────────────────────────────────────────────────────────
# Watcher do pensamento (F6) — o raciocinio do agente (o 💭)
# ─────────────────────────────────────────────────────────────────────────────

def watcher_pensamento(intervalo: float = 0.5) -> None:
    """Vigia o canal do pensamento. Publica o raciocinio ATUAL a cada mudanca —
    evento NAO-canonico: transmite-se ao rosto, mas nao substitui o estado da
    Raven (==o pensamento nao e' o que ela sente==). Efemero: o ficheiro e'
    reescrito (o texto cresce); nao ha historia para tras."""
    ultimo = ""
    while True:
        try:
            if PENSAMENTO_PATH.is_file():
                d = _ler_json_seguro(PENSAMENTO_PATH)
                if isinstance(d, dict):
                    texto = str(d.get("texto", "")).strip()
                    if texto:
                        marca = "%s|%d|%s" % (d.get("id", ""), len(texto), bool(d.get("fim", False)))
                        if marca != ultimo:
                            ultimo = marca
                            HUB.publicar({
                                "tipo": "pensamento",
                                "texto": texto,
                                "fim": bool(d.get("fim", False)),
                                "id": str(d.get("id", "")),
                                "ts": str(d.get("ts") or time.strftime("%H:%M:%S")),
                            }, canonico=False)
                            print("[visor] pensamento -> %d caractere(s)%s"
                                  % (len(texto), " (fim)" if d.get("fim") else ""))
        except Exception as e:  # nunca deixa o vigia morrer
            print(f"[visor] erro no canal do pensamento: {e}")
        time.sleep(intervalo)


# ─────────────────────────────────────────────────────────────────────────────
# Watcher da ATIVIDADE (o loading do Criador)
# ─────────────────────────────────────────────────────────────────────────────

def watcher_atividade(intervalo: float = 0.6) -> None:
    """Vigia o canal de ATIVIDADE: o agente esta a TRABALHAR (a correr uma
    ferramenta, a pensar) sem ainda ter dito nada? O hub publica o sinal ao rosto
    — ==para que o silencio nunca pareca morte==. Efemero, nao-canonico: nao
    substitui o estado da Raven."""
    ultimo = None
    while True:
        try:
            ativo = False
            o_que = ""
            sessao = ""
            fila = 0
            if ATIVIDADE_PATH.is_file():
                d = _ler_json_seguro(ATIVIDADE_PATH)
                if isinstance(d, dict):
                    ativo = bool(d.get("ativo", False))
                    o_que = str(d.get("o_que", "") or "")
                    # ==DE QUE CONVERSA E' ESTE TRABALHO:== sem isto, duas abas
                    # acendiam a mesma barra e o PARAR nao sabia a quem obedecer.
                    sessao = str(d.get("sessao", "") or "")
                    # AS FALAS A ESPERA: entregues a fila, ainda nao lidas. ==A
                    # consola diz quantas sao — entregue nao e' recebido.==
                    try:
                        fila = max(0, int(d.get("fila", 0) or 0))
                    except (TypeError, ValueError):
                        fila = 0
            # A `sessao` e a `fila` entram na marca: passar de uma conversa para
            # outra, ou entrar/sair uma fala da fila, e' uma mudanca de verdade.
            marca = (ativo, o_que, sessao, fila)
            if marca != ultimo:
                ultimo = marca
                HUB.publicar({
                    "tipo": "atividade",
                    "ativo": ativo,
                    "o_que": o_que,
                    "sessao": sessao,
                    "fila": fila,
                    "ts": time.strftime("%H:%M:%S"),
                }, canonico=False)
                print("[visor] atividade -> %s%s%s"
                      % ("a trabalhar" if ativo else "parado",
                         (" (" + o_que + ")") if o_que else "",
                         (" numa conversa " + sessao[:14]) if sessao else ""))
        except Exception as e:  # nunca deixa o vigia morrer
            print(f"[visor] erro no canal de atividade: {e}")
        time.sleep(intervalo)


def watcher_memoria(intervalo: float = 0.8) -> None:
    """Vigia o canal da MEMORIA (P2): quando o plugin publica uma escrita no
    Palacio, o hub passa-o ao browser — ==o no' acende e a fronteira do dia
    actualiza-se sem recarregar a pagina.== Efemero e nao-canonico: nao guarda
    historia (a historia esta' no proprio Palacio, no mtime das notas)."""
    ultimo = None
    while True:
        try:
            if MEMORIA_PATH.is_file():
                d = _ler_json_seguro(MEMORIA_PATH)
                if isinstance(d, dict) and d.get("caminho"):
                    marca = (str(d.get("caminho", "")), str(d.get("ts", "")))
                    if marca != ultimo:
                        ultimo = marca
                        HUB.publicar({
                            "tipo": "memoria",
                            "caminho": str(d.get("caminho", "")),
                            "id": str(d.get("id", "")),
                            "movimento": str(d.get("tipo", "change")),
                            "ts": time.strftime("%H:%M:%S"),
                        }, canonico=False)
                        print("[visor] memoria -> %s" % d.get("id", ""))
        except Exception as e:  # nunca deixa o vigia morrer
            print(f"[visor] erro no canal da memoria: {e}")
        time.sleep(intervalo)


# ─────────────────────────────────────────────────────────────────────────────
# Watcher do outbox do jogo (fonte opcional, --outbox)
# ─────────────────────────────────────────────────────────────────────────────

def watcher_outbox(intervalo: float = 1.5) -> None:
    vistos = _carregar_vistos()
    if not vistos:
        # Baseline: nao despeja o historico antigo ao ligar.
        vistos = set(_listar_saidas())
        _salvar_vistos(vistos)
        print(f"[visor] outbox baseline: {len(vistos)} saida(s) antigas ignoradas.")
    else:
        print(f"[visor] outbox retomando: {len(vistos)} saida(s) ja vistas.")

    while True:
        try:
            for nome in _listar_saidas():
                if nome in vistos:
                    continue
                vistos.add(nome)
                _salvar_vistos(vistos)
                caminho = OUTBOX_DIR / nome
                try:
                    cru = caminho.read_text(encoding="utf-8", errors="replace").strip()
                except OSError:
                    continue
                if not cru:
                    continue
                evento = parsear_fala(cru)
                evento["tipo"] = "fala"
                evento["fonte"] = "jogo"
                evento["id"] = nome
                evento["ts"] = time.strftime("%H:%M:%S")
                HUB.publicar(evento)
                print(f"[visor] outbox {nome} -> estado={evento['estado']} "
                      f"tags={evento['tags']}")
        except Exception as e:  # nunca deixa o watcher morrer
            print(f"[visor] erro no watcher do outbox: {e}")
        time.sleep(intervalo)


# ─────────────────────────────────────────────────────────────────────────────
# Servidor HTTP
# ─────────────────────────────────────────────────────────────────────────────

# ─────────────────────────────────────────────────────────────────────────────
# Administracao dos servidores (a consola manda; o hub obedece)
# ─────────────────────────────────────────────────────────────────────────────

def _saude_voz() -> dict:
    """Espelha o /health da ponte TTS (Kokoro, porta 8123). Viva ou morta —
    o hub so le; a consola mostra o que existe, nunca inventa um backend."""
    import urllib.request
    try:
        with urllib.request.urlopen("http://127.0.0.1:8123/health", timeout=2.0) as resp:
            d = json.loads(resp.read().decode("utf-8"))
        return {
            "viva": True,
            "default": d.get("default"),
            "backend": d.get("backend_default"),
            "vozes": d.get("voices", []),
        }
    except Exception:
        return {"viva": False}


# O GATEWAY OMNIROUTE (localhost:20128): um provider que NAO esta' no catalogo —
# os modelos dele vem do servidor. Se o servidor estiver off, o provider some da
# lista (o opencode apaga providers vazios). ==Por isso a consola DIZ «off» em vez
# de o esconder em silencio.== Sondado com cache curta (nao bater a cada poll).
OMNIROUTE_URL = "http://127.0.0.1:20128/v1/models"
_OMNI_CACHE = {"ts": 0.0, "valor": {"viva": False}, "a_provar": False}


def _provar_omniroute() -> None:
    """A sonda (0,6 s no pior caso) corre AQUI, nunca no fio de quem pergunta."""
    import urllib.request
    from urllib.error import HTTPError

    valor = {"viva": False}
    try:
        # ==SEM PROXY, SEM ESPERA LONGA:== o gateway e' LOCAL. Com o proxy do
        # sistema ligado, o `urlopen` mandava este pedido para fora e ficava os
        # 2 s do timeout a esperar por um vizinho que esta' desligado.
        _sem_proxy = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with _sem_proxy.open(OMNIROUTE_URL, timeout=0.6) as resp:
            try:
                d = json.loads(resp.read().decode("utf-8"))
                n = len(d.get("data", [])) if isinstance(d, dict) else 0
            except Exception:
                n = 0
            valor = {"viva": True, "modelos": n}
    except HTTPError:
        # Respondeu (esta' de pe'), so' nao gostou do pedido.
        valor = {"viva": True, "modelos": 0}
    except Exception:
        valor = {"viva": False}
    _OMNI_CACHE["ts"] = time.time()
    _OMNI_CACHE["valor"] = valor
    _OMNI_CACHE["a_provar"] = False


def _saude_omniroute() -> dict:
    """Espelha a saude do gateway OmniRoute. Vivo ou morto — o hub so' le.

    ==NUNCA FAZ ESPERAR:== devolve o ultimo veredicto conhecido e, se ele
    envelheceu, manda uma sonda em segundo plano. Um gateway desligado deixou de
    custar 2 s ao seletor de modelo — custa zero.
    """
    agora = time.time()
    if agora - _OMNI_CACHE["ts"] < 12.0:
        return _OMNI_CACHE["valor"]
    if not _OMNI_CACHE["a_provar"]:
        _OMNI_CACHE["a_provar"] = True
        threading.Thread(target=_provar_omniroute, daemon=True).start()
    return _OMNI_CACHE["valor"]


def _processos() -> list:
    """Lista os servidores do visor e as sessoes opencode vivas (via PowerShell)."""
    import subprocess
    ps = (
        "Get-CimInstance Win32_Process | "
        "Where-Object { $_.Name -eq 'python.exe' -or $_.Name -like 'opencode*' } | "
        "Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress"
    )
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-Command", ps],
                           capture_output=True, text=True, timeout=12)
        dados = json.loads(r.stdout or "[]")
    except Exception:
        return []
    if isinstance(dados, dict):
        dados = [dados]
    fora = []
    me = os.getpid()
    for d in dados:
        cmd = str(d.get("CommandLine") or "")
        nome = str(d.get("Name") or "")
        try:
            pid = int(d.get("ProcessId") or 0)
        except (TypeError, ValueError):
            continue
        tipo = ""
        if "servidor.py" in cmd:
            tipo = "hub"
        elif nome.lower().startswith("opencode"):
            tipo = "opencode"
        if not tipo:
            continue
        fora.append({"tipo": tipo, "pid": pid, "eu": pid == me, "cmd": cmd.strip()})
    fora.sort(key=lambda x: (x["tipo"], x["pid"]))
    return fora


def _limpar_duplicados() -> dict:
    """Mata os servidores do visor A MAIS — mantém este (o que atende a consola).

    O mal que isto cura: cada arranque cria um `servidor.py` novo, e o
    SO_REUSEADDR do Windows deixa dois ligarem-se a 8770. O browser fala com um
    ao acaso — uns com código velho. Aqui o hub limpa os outros e fica só ele.
    """
    import subprocess
    me = os.getpid()
    mortos = []
    for p in _processos():
        if p["tipo"] != "hub" or p["pid"] == me:
            continue
        try:
            subprocess.run(["taskkill", "/PID", str(p["pid"]), "/F"],
                           capture_output=True, timeout=8)
            mortos.append(p["pid"])
        except Exception:
            pass
    return {"ok": True, "mortos": mortos, "fico": me}


def _mordomo(acao: str) -> dict:
    """Chama o mordomo exterior (gerir_visor.ps1) numa acao.

    A consola NUNCA se mata a si mesma: quem para/arranca os servidores e' este
    processo separado, lancado DESTACADO — sobrevive a morte do hub que o pediu
    (senao um reinicio matar-se-ia a meio do pedido). O hub so manda; o mordomo
    decide. `acao` ja vem validada contra a lista branca de rotas.
    """
    import subprocess
    script = PASTA_VISOR / "gerir_visor.ps1"
    if not script.is_file():
        return {"ok": False, "erro": "gerir_visor.ps1 nao encontrado"}
    # Sem consola (CREATE_NO_WINDOW) MAS com handles validos: o DETACHED_PROCESS
    # deixava o powershell morrer ANTES de correr o script — por isso o mordomo
    # "nao funcionava" (o endpoint respondia ok e nada acontecia). Aqui o stdout
    # vive, e vai para `mordomo.log` (diagnostico). O processo continua a
    # sobreviver a morte do hub: o Windows nao mata filhos orfaos.
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(
        subprocess, "CREATE_NEW_PROCESS_GROUP", 0
    )
    try:
        log = open(PASTA_VISOR / "mordomo.log", "ab")
    except OSError:
        log = subprocess.DEVNULL
    try:
        subprocess.Popen(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
             "-File", str(script), "-Acao", acao],
            stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
            creationflags=flags, close_fds=True,
        )
    except OSError as e:
        return {"ok": False, "erro": str(e)}
    return {"ok": True, "acao": acao, "mordomo": "gerir_visor.ps1"}


def _correr_reconhecedor(argumentos: list) -> dict:
    """Corre o motor local (`visao/reconhecer.py`) e devolve o JSON dele.

    ==O rosto NAO sai da maquina:== so' o veredicto volta. Corre num subprocesso:
    um erro de modelo nunca derruba o hub.
    """
    import subprocess
    import sys as _sys
    script = PASTA_VISOR / "visao" / "reconhecer.py"
    if not script.is_file():
        return {"ok": False, "erro": "motor de visao ausente"}
    try:
        r = subprocess.run([_sys.executable, str(script), *argumentos],
                           capture_output=True, text=True, timeout=45)
    except (OSError, subprocess.TimeoutExpired) as e:
        return {"ok": False, "erro": str(e)}
    for linha in reversed((r.stdout or "").splitlines()):
        try:
            return json.loads(linha)
        except ValueError:
            continue
    return {"ok": False, "erro": (r.stderr or "sem resposta")[-300:]}


def _imagem_temporaria(b64: str):
    """Guarda a imagem recebida (data URL ou base64) num ficheiro temporario."""
    import base64 as _b64
    import os as _os
    import tempfile
    try:
        bruto = _b64.b64decode(str(b64).split(",")[-1], validate=False)
    except (ValueError, TypeError):
        return None
    if not bruto or len(bruto) > 15_000_000:
        return None
    try:
        fd, nome = tempfile.mkstemp(suffix=".jpg")
        with _os.fdopen(fd, "wb") as f:
            f.write(bruto)
        return Path(nome)
    except OSError:
        return None


def _nome_seguro(nome: str) -> str:
    """Um nome de ficheiro SEM caminho nem escapatória: ==o nome, só o nome.==

    Tira pastas (`../`, `C:\\`), caracteres estranhos e capa a 120. Nada que o
    cliente mande escolhe ONDE se grava — só COMO se chama.
    """
    base = str(nome or "").replace("\\", "/").split("/")[-1].strip()
    base = "".join(c for c in base if c.isalnum() or c in "._- ()")
    base = base[:120].strip(". ")
    return base or "ficheiro"


def _ip_real(ip: str) -> str:
    """Limpa o IP do cliente: tira a forma IPv4-mapeada (`::ffff:1.2.3.4`), que o
    proxy entrega quando fala por IPv6. ==Um IP e' um so', nao duas grafias.==
    """
    ip = (ip or "").strip()
    if ip.lower().startswith("::ffff:"):
        ip = ip[7:]
    return ip


def _e_loopback(ip: str) -> bool:
    """True se o IP (ja' limpo) e' da propria maquina."""
    ip = _ip_real(ip)
    return ip in ("127.0.0.1", "::1", "localhost") or ip.startswith("127.")


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def handle(self) -> None:
        try:
            super().handle()
        except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError, TimeoutError):
            self.close_connection = True

    def log_message(self, *args) -> None:  # silencio: o watcher ja loga
        pass

    def _local(self) -> bool:
        """True se o pedido veio do PROPRIO PC (loopback). O proxy do Vite fala
        pelo loopback, por isso a consola local continua a confiar; ==um pedido
        da LAN nao e' local e tem de provar quem e'.=="""
        ip = self.client_address[0] if self.client_address else ""
        return _e_loopback(ip)

    def _local_verdadeiro(self) -> bool:
        """Loopback E sem encaminhamento de LAN: o pedido nasceu NESTE PC.

        O proxy do Vite fala por loopback, mas acrescenta `X-Forwarded-For`.
        Se o encaminhado é da LAN, **não** é local — é um dispositivo remoto.
        ==Era aqui que a porta estava aberta: loopback não é o mesmo que local.==
        """
        ip = self.client_address[0] if self.client_address else ""
        if not _e_loopback(ip):
            return False
        encaminhado = (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
        return not encaminhado or _e_loopback(encaminhado)

    def _token_dispositivo(self) -> str:
        """O token do dispositivo QUE ESTE PEDIDO TROUXE, se for valido."""
        esperado = getattr(REDE, "dispositivo_token", "")
        if not esperado:
            return ""
        recebido = (self.headers.get("X-Panel-Token") or "").strip()
        if not recebido:
            for parte in (self.headers.get("Cookie") or "").split(";"):
                chave, _, valor = parte.strip().partition("=")
                if chave == "raven_dispositivo":
                    recebido = valor.strip()
                    break
        if recebido and secrets.compare_digest(recebido, esperado):
            return recebido
        return ""

    def _token_dispositivo_ok(self) -> bool:
        """O pedido traz o token do DISPOSITIVO (cookie ou `X-Panel-Token`)?"""
        return bool(self._token_dispositivo())

    def _desbloqueado(self) -> bool:
        """O PC local esta' sempre aberto; um dispositivo, so' depois do rosto."""
        if self._local_verdadeiro():
            return True
        tok = self._token_dispositivo()
        if not tok:
            return False
        agora = time.time()
        with _DESBLOQ_LOCK:
            if _DESBLOQUEADOS.get("*", 0) > agora:
                return True
            return _DESBLOQUEADOS.get(tok, 0) > agora

    def _desbloquear(self) -> None:
        tok = self._token_dispositivo()
        if tok:
            with _DESBLOQ_LOCK:
                _DESBLOQUEADOS[tok] = time.time() + DESBLOQ_TTL

    def _bloquear(self) -> None:
        # Trancar fecha a valvula do PC E o dispositivo que pediu.
        tok = self._token_dispositivo()
        with _DESBLOQ_LOCK:
            _DESBLOQUEADOS.pop("*", None)
            if tok:
                _DESBLOQUEADOS.pop(tok, None)

    def _confiavel(self) -> bool:
        """Quem pode agir como a consola: **o PC local** ou **um dispositivo com token**."""
        return self._local_verdadeiro() or self._token_dispositivo_ok()

    def _observador_do_pedido(self) -> tuple[str, str, bool]:
        """Deriva o observador de um pedido: `(id, host, local)`.

        O IP real vem do `X-Forwarded-For` (o proxy do Vite fala por loopback e
        encaminha o IP de quem pediu); sem ele, o par direto. ==Um IP so',
        limpo da forma IPv4-mapeada.== Aqui NAO ha' token: um observador nunca
        recebe a chave.
        """
        encaminhado = (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
        ip = _ip_real(encaminhado or (self.client_address[0] if self.client_address else ""))
        local = _e_loopback(ip)
        return ("visor:local" if local else f"visor:{ip}", "localhost" if local else ip, local)

    def _atendimento_ok(self) -> bool:
        """Leitura/escrita do CRM: loopback livre, LAN com token proprio.

        As fichas de clientes sao dados pessoais; por isso o CRM nao segue a
        regra "leitura aberta" do resto do hub. O token do atendimento e'
        separado do token da rede.

        A origem local usa `_local_verdadeiro` -- nao basta o cabecalho
        `X-Forwarded-For`, que qualquer cliente da LAN pode forjar.
        """
        if self._local_verdadeiro():
            return True
        esperado = getattr(REDE, "atendimento_token", "")
        recebido = (self.headers.get("X-Panel-Token") or "").strip()
        if not recebido:
            recebido = (parse_qs(urlparse(self.path).query).get("token") or [""])[0]
        if esperado and recebido and secrets.compare_digest(recebido, esperado):
            return True
        _enviar_json(
            self,
            {"ok": False, "error": "token do atendimento necessario"},
            401,
        )
        return False

    def _atendimento_estatico(self, rota: str) -> bool:
        """Serve a UI do CRM (build Vite) em /atendimento/."""
        raiz = PASTA_ATENDIMENTO_WEB.resolve()
        if not raiz.is_dir():
            return False
        rel = rota[len("/atendimento/"):] if rota.startswith("/atendimento/") else ""
        if not rel or rel.endswith("/"):
            rel += "index.html"
        alvo = (raiz / rel).resolve()
        if not alvo.is_relative_to(raiz):
            return False
        if not alvo.is_file():
            if Path(rel).suffix:
                self.send_error(404)
                return True
            alvo = raiz / "index.html"
        if not alvo.is_file():
            return False
        ctype = MIMES.get(alvo.suffix.lower(), "application/octet-stream")
        if ctype.startswith("text/") or ctype in ("application/javascript",):
            ctype = f"{ctype}; charset=utf-8"
        total = alvo.stat().st_size
        ini, fim, status = 0, total - 1, 200
        range_h = (self.headers.get("Range") or "").strip()
        m_range = re.match(r"bytes=(\d*)-(\d*)$", range_h) if range_h else None
        if m_range:
            if m_range.group(1):
                ini = int(m_range.group(1))
            if m_range.group(2):
                fim = min(int(m_range.group(2)), total - 1)
            if ini > fim or ini >= total:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{total}")
                self.send_header("Accept-Ranges", "bytes")
                self.end_headers()
                return True
            status = 206
        corpo = alvo.read_bytes()[ini : fim + 1]
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Accept-Ranges", "bytes")
        if status == 206:
            self.send_header("Content-Range", f"bytes {ini}-{fim}/{total}")
        self.end_headers()
        self.wfile.write(corpo)
        return True

    def _arquivo(self, nome: str, content_type: str) -> None:
        p = PASTA_VISOR / nome
        if not p.is_file():
            self.send_error(404)
            return
        corpo = p.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corpo)

    def _estatico(self, rota: str) -> bool:
        """Serve vendor/ e assets/. Devolve False se a rota nao for daqui.

        A guarda de travessia e obrigatoria: sem ela, `/vendor/../../secrets`
        sairia do visor. `resolve()` mata o `..` e depois confere-se a raiz.
        """
        for prefixo, pasta in ESTATICOS.items():
            if not rota.startswith(prefixo):
                continue
            rel = rota[len(prefixo):]
            if not rel:
                # A raiz da pasta serve o `index.html` (uma pasta que se abre, em
                # vez do 404 que fazia parecer que o servidor nao existia).
                rel = "index.html"
            try:
                alvo = (pasta / rel).resolve()
                raiz = pasta.resolve()
            except OSError:
                self.send_error(404)
                return True
            if not alvo.is_relative_to(raiz) or not alvo.is_file():
                self.send_error(404)
                return True
            corpo = alvo.read_bytes()
            ctype = MIMES.get(alvo.suffix.lower(), "application/octet-stream")
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
            return True
        return False

    def do_GET(self) -> None:
        rota = self.path.split("?", 1)[0]

        # O CADEADO (F4): trancado, a LAN so' ve o estado e reconhece. ==O
        # conteudo da dashboard nao sai de uma porta trancada.==
        if (
            not self._local_verdadeiro()
            and not self._desbloqueado()
            and (rota.startswith("/api/") or rota == "/eventos")
            and not rota.startswith("/api/atendimento/")
            and rota not in (
                "/api/bloqueio/estado",
                "/api/dispositivo/estado",
                "/api/parear",
                "/api/health",
            )
        ):
            corpo = json.dumps(
                {"ok": False, "erro": "dashboard trancada — desbloqueia com o rosto"},
                ensure_ascii=False).encode("utf-8")
            self.send_response(403)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/atendimento":
            self.send_response(302)
            self.send_header("Location", "/atendimento/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if rota.startswith("/atendimento/"):
            if not self._atendimento_estatico(rota):
                self.send_error(404)
            return

        if rota.startswith("/api/atendimento/"):
            if atendimento_api is None:
                _enviar_json(
                    self, {"ok": False, "error": "atendimento indisponivel"}, 503
                )
                return
            if not self._atendimento_ok():
                return
            try:
                if rota == "/api/atendimento/health":
                    _enviar_json(
                        self, atendimento_api.hub_health(self.server.server_address[1])
                    )
                elif rota == "/api/atendimento/status":
                    _enviar_json(self, atendimento_api.status())
                elif rota == "/api/atendimento/clientes":
                    _enviar_json(self, atendimento_api.clientes())
                elif rota == "/api/atendimento/blocos":
                    q = parse_qs(urlparse(self.path).query)
                    _enviar_json(
                        self,
                        atendimento_api.blocos({"bloco": (q.get("bloco") or [""])[0]}),
                    )
                elif rota == "/api/atendimento/cliente/interacoes":
                    q = parse_qs(urlparse(self.path).query)
                    cliente_id = (q.get("id") or ["0"])[0]
                    _enviar_json(self, atendimento_api.cliente_interacoes(cliente_id))
                elif rota == "/api/atendimento/cliente/publicacoes":
                    q = parse_qs(urlparse(self.path).query)
                    _enviar_json(
                        self,
                        atendimento_api.publicacoes(
                            {"cliente_id": int((q.get("id") or ["0"])[0])}
                        ),
                    )
                elif rota == "/api/atendimento/agenda":
                    _enviar_json(
                        self,
                        atendimento_api.agenda_unificada(
                            parse_qs(urlparse(self.path).query)
                        ),
                    )
                elif rota == "/api/atendimento/preferencias":
                    _enviar_json(self, atendimento_api.preferencias())
                elif rota == "/api/atendimento/auditor/modelos":
                    _enviar_json(
                        self,
                        atendimento_api.auditor_modelos(
                            parse_qs(urlparse(self.path).query)
                        ),
                    )
                elif rota == "/api/atendimento/auditor/pulso":
                    _enviar_json(
                        self,
                        atendimento_api.auditor_pulso(
                            parse_qs(urlparse(self.path).query)
                        ),
                    )
                elif rota == "/api/atendimento/auditor/lacunas":
                    _enviar_json(self, atendimento_api.auditor_lacunas())
                elif rota == "/api/atendimento/auditor/ciclos":
                    _enviar_json(self, atendimento_api.auditor_ciclos())
                elif rota == "/api/atendimento/auditor/malhas":
                    _enviar_json(self, atendimento_api.auditor_malhas())
                elif rota == "/api/atendimento/auditor/bancada":
                    _enviar_json(self, atendimento_api.auditor_bancada())
                elif rota == "/api/atendimento/auditor/invocacoes":
                    _enviar_json(
                        self,
                        atendimento_api.auditor_invocacoes(
                            parse_qs(urlparse(self.path).query)
                        ),
                    )
                elif rota == "/api/atendimento/auditor/patches":
                    _enviar_json(
                        self,
                        atendimento_api.auditor_patches(
                            parse_qs(urlparse(self.path).query)
                        ),
                    )
                elif rota == "/api/atendimento/mapa":
                    _enviar_json(self, atendimento_api.mapa())
                else:
                    _enviar_json(
                        self, {"ok": False, "error": "rota desconhecida"}, 404
                    )
            except ValueError as exc:
                status = 404 if "nao encontrado" in str(exc) else 400
                _enviar_json(self, {"ok": False, "error": str(exc)}, status)
            except Exception as exc:  # noqa: BLE001 - o hub nao cai por uma ficha
                print(f"[atendimento] erro GET {rota}: {exc}")
                _enviar_json(
                    self,
                    {"ok": False, "error": f"{type(exc).__name__}: {exc}"},
                    500,
                )
            return

        if rota in ("/", "/index.html"):
            # O visor antigo (rosto 2D/3D em JS solto) morreu a 2026-10-23: a
            # janela é a consola (Vite). Mantém o MESMO host - o iPad entra pela
            # LAN - e troca só a porta. ==Uma porta, não duas caras.==
            host = (self.headers.get("Host") or "").split(":")[0] or "127.0.0.1"
            self.send_response(302)
            self.send_header("Location", f"http://{host}:5173/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        elif rota == "/projeto.tar":
            # O PROJETO PARA OUTRA MAQUINA: `git archive` da arvore versionada —
            # ==sem o `.godot` (cache regeneravel) e sem a historia de 8 GB.== E'
            # o CANO para levar o jogo a outra maquina e ela trabalhar LOCAL (o
            # editor no fio e' lento). ==Exige o TOKEN== (e' o codigo, nao o
            # estado): o no' le'-o do seu `rede.json` e passa-o no pedido.
            q = parse_qs(urlparse(self.path).query)
            if (q.get("token") or [""])[0] != REDE.token:
                self.send_error(403, "token invalido")
                return
            import subprocess
            self.send_response(200)
            self.send_header("Content-Type", "application/x-tar")
            self.send_header("Content-Disposition", 'attachment; filename="abismo.tar"')
            self.send_header("Connection", "close")
            self.end_headers()
            self.close_connection = True
            try:
                proc = subprocess.Popen(["git", "archive", "--format=tar", "HEAD"],
                                        cwd=str(RAIZ), stdout=subprocess.PIPE)
                while True:
                    bloco = proc.stdout.read(262144)
                    if not bloco:
                        break
                    self.wfile.write(bloco)
                proc.stdout.close()
                proc.wait()
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass
            return
        elif self._estatico(rota):
            pass
        elif ("/" not in rota.lstrip("/")
              and not _proibido_servir(rota.lstrip("/"))
              and (PASTA_VISOR / rota.lstrip("/")).is_file()):
            nome = rota.lstrip("/")
            ext = Path(nome).suffix.lower()
            if ext in MIMES:
                self._arquivo(nome, MIMES[ext])
            else:
                self.send_error(404)
        elif rota == "/estado":
            corpo = json.dumps(HUB.ultimo, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/estado_jogo":
            # O PULSO DO JOGO: leitura passiva do estado_jogo.json. O hub nao
            # cria o canal — quem o cria e o motor. Sem jogo: disponivel False.
            corpo = json.dumps(_ler_pulso(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/visao":
            # O CÓRTEX VISUAL: leitura passiva de canal_visao.json.
            corpo = json.dumps(_ler_visao(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/expressoes":
            # O BANCO ÚNICO: o estúdio lê daqui, não de uma cópia.
            try:
                banco = _expressoes_mod.carregar_banco(EXPRESSOES_JSON)
                corpo = json.dumps(
                    {
                        "ok": True,
                        "expressoes": banco,
                        "total": len(banco),
                        "vrm_mtime": (
                            VRM_OFICIAL_EXPRESSOES.stat().st_mtime
                            if VRM_OFICIAL_EXPRESSOES.exists()
                            else 0
                        ),
                    },
                    ensure_ascii=False,
                ).encode("utf-8")
                self.send_response(200)
            except Exception as exc:  # noqa: BLE001 - o hub nunca morre por isto
                corpo = json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False).encode("utf-8")
                self.send_response(500)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/grafo":
            # O GRAFO DO PALACIO: leitura passiva (nos = notas, arestas = axonios).
            corpo = json.dumps(_ler_grafo(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/memoria/orcamento":
            # OS PARAMETROS DO DIGEST — lidos do GDScript (espelho, nao simulacao).
            corpo = json.dumps(_ler_orcamento(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/memoria/contextos":
            # O CURADOR: os contextos curados, com frio/grande/ilha. So' leitura.
            corpo = json.dumps(_ler_contextos(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/memoria/resumo":
            # O PALACIO NO TEMPO: fresco · fronteira do dia · peso · evolucao.
            # Leitura passiva; ==o `raven_evolucao.json` nunca se toca== (DEZENO).
            corpo = json.dumps(_ler_resumo(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/memoria/nota":
            # UMA NOTA DO PALACIO, pelo id (stem). Leitura passiva; ==o id nunca e'
            # um caminho== — o hub resolve contra a lista branca do grafo.
            nid = (parse_qs(urlparse(self.path).query).get("id") or [""])[0]
            d = _ler_nota(nid)
            corpo = json.dumps(d, ensure_ascii=False).encode("utf-8")
            self.send_response(200 if d.get("disponivel") else 404)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/estado":
            # A MEDIDA HONESTA (F3): valencia + ativacao + confianca + fontes.
            # A consola so renderiza isto — nunca inventa (a licao do «92%»).
            corpo = json.dumps(_medir_estado(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/voz":
            # A VOZ (ponte TTS): a consola ve se a Dora esta viva sem saber da
            # porta. Leitura passiva — o hub so espelha o /health da ponte.
            corpo = json.dumps(_saude_voz(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/provider":
            # O SELETOR DE PROVIDER: leitura passiva do canal que o PLUGIN do
            # opencode escreve (a lista de providers/modelos + o modelo atual).
            # Junta a saude do gateway OmniRoute — ==para a consola poder dizer
            # «off» em vez de o esconder em silencio.==
            dados_prov = _ler_provider()
            dados_prov["omniroute"] = _saude_omniroute()
            corpo = json.dumps(dados_prov, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/pergunta":
            # A PERGUNTA/PERMISSAO pendente: leitura passiva do canal que o PLUGIN
            # escreve. A consola desenha o cartao com as opcoes e responde — ==a
            # consola passa a ser o opencode, nao um espelho parcial.==
            corpo = json.dumps(_ler_pergunta(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/stats":
            # AS STATS DA SESSAO: leitura passiva do canal que o PLUGIN escreve
            # (tokens/custo reais da ultima mensagem). ==Nunca inventadas.==
            corpo = json.dumps(_ler_stats(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/mcp":
            # O MCP: leitura passiva do canal que o PLUGIN escreve (o estado dos
            # servidores MCP). A pagina de Administracao mostra-os.
            corpo = json.dumps(_ler_mcp(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/sessao/governo":
            # O GOVERNO (F3): o que se PODE pedir (a lista branca) e o desfecho do
            # ultimo pedido. A consola so' oferece o que o hub aceita; e sabe se
            # ainda ESPERA (o plugin pode estar a arrancar) — ==nunca um "ok" falso.==
            resposta = _ler_resposta_sessao()
            pedido = _ler_pedido_sessao()
            pendente = bool(pedido.get("id")) and str(pedido.get("id")) != str(
                resposta.get("id") or ""
            )
            corpo = json.dumps({
                "acoes": sorted(ACOES_SESSAO.keys()),
                "resposta": resposta,
                "pendente": pendente,
            }, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota.startswith("/api/sessao/"):
            # UM CANAL DE UMA SESSAO (F2): `sessoes/<ses>/<canal>.json` — o fio, as
            # stats. A consola refresca so' a ABA certa. ==O hub LE; o plugin ESCREVE.==
            partes = rota[len("/api/sessao/"):].split("/")
            if len(partes) == 2 and partes[0] and partes[1] in CANAIS_SESSAO:
                corpo = json.dumps(
                    _ler_canal_sessao(partes[0], partes[1]), ensure_ascii=False
                ).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(corpo)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(corpo)
            else:
                self.send_response(404)
                self.send_header("Content-Length", "0")
                self.end_headers()
        elif rota == "/api/sessoes":
            # AS SESSOES: leitura passiva do registo que o PLUGIN publica (as
            # conversas reais do opencode — nome, datas, artefactos). ==O hub so'
            # PASSA: quem fala com o opencode e' o plugin.==
            corpo = json.dumps(_ler_sessoes(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/admin/servidores":
            corpo = json.dumps({"processos": _processos()}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
            return
        elif rota in ("/api/admin/abrir_pose_studio", "/admin/abrir_pose_studio"):
            if FICHEIRO_STUDIO_VRM.exists():
                try:
                    import os
                    os.startfile(str(FICHEIRO_STUDIO_VRM))
                    corpo = json.dumps({"ok": True, "studio": str(FICHEIRO_STUDIO_VRM)}, ensure_ascii=False).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("Content-Length", str(len(corpo)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(corpo)
                    return
                except Exception as exc:
                    erro = json.dumps({"error": f"abrir studio: {exc}"}).encode("utf-8")
                    self.send_response(500)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("Content-Length", str(len(erro)))
                    self.end_headers()
                    self.wfile.write(erro)
                    return
            else:
                self.send_error(404, "Ficheiro Image to VRM Pose.html não encontrado")
                return
        elif rota == "/api/ipad/ficheiros":
            # O QUE O iPAD JA' ENVIOU (a pasta `recebidos` do PC). Leitura passiva.
            itens = []
            try:
                if PASTA_RECEBIDOS.is_dir():
                    ficheiros = sorted(PASTA_RECEBIDOS.iterdir(),
                                       key=lambda p: p.stat().st_mtime, reverse=True)
                    for p in ficheiros[:200]:
                        st = p.stat()
                        itens.append({"nome": p.name, "bytes": st.st_size,
                                      "mtime": time.strftime("%Y-%m-%d %H:%M",
                                                             time.localtime(st.st_mtime))})
            except OSError:
                pass
            corpo = json.dumps({"itens": itens}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/bloqueio/estado":
            corpo = json.dumps({"bloqueado": not self._desbloqueado(),
                                "ttl_s": int(DESBLOQ_TTL)},
                               ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/parear":
            # PAREAAR: o link define o COOKIE no browser (Set-Cookie) do lado do
            # SERVIDOR — ==não depende do JS nem do cache do iPad.==
            token = (parse_qs(urlparse(self.path).query).get("token") or [""])[0]
            esperado = getattr(REDE, "dispositivo_token", "")
            if token and esperado and secrets.compare_digest(token, esperado):
                self.send_response(302)
                self.send_header(
                    "Set-Cookie",
                    f"raven_dispositivo={token}; Path=/; Max-Age=31536000; SameSite=Lax")
                self.send_header("Location", "/#/admin")
                self.send_header("Content-Length", "0")
                self.end_headers()
            else:
                corpo = json.dumps({"ok": False, "erro": "token de pareamento invalido"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(corpo)))
                self.end_headers()
                self.wfile.write(corpo)
        elif rota == "/api/dispositivo/estado":
            # «Este pedido é de confiança?» — para a consola mostrar o estado.
            if self._local_verdadeiro():
                via = "local"
            elif self._token_dispositivo_ok():
                via = "token"
            else:
                via = "nao"
            corpo = json.dumps({"confiavel": via != "nao", "via": via},
                               ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/dispositivo":
            # O TOKEN DO DISPOSITIVO (o iPad) só se mostra ao PRÓPRIO PC.
            # ==Um dispositivo remoto não pode pedir a sua própria chave.==
            if not self._local_verdadeiro():
                corpo = json.dumps({"ok": False, "erro": "so' no PC"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                ip = ""
                try:
                    ip = _info_maquina().get("ip", "")
                except Exception:
                    pass
                corpo = json.dumps({"ok": True,
                                    "token": getattr(REDE, "dispositivo_token", ""),
                                    "ip": ip}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/rostos":
            # OS ROSTOS INSCRITOS (nomes) — leitura passiva do `rostos.json`.
            try:
                d = json.loads((PASTA_VISOR / "visao" / "rostos.json")
                               .read_text(encoding="utf-8"))
                nomes = sorted(d.keys()) if isinstance(d, dict) else []
            except (OSError, ValueError):
                nomes = []
            corpo = json.dumps({"rostos": nomes}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/rede":
            # A REDE (os N observadores): quem se anunciou e ainda da' sinal. O
            # hub so' LE os vivos — ==nunca inventa um no'.== O token NAO sai daqui.
            # O APELIDO entra na lista (==o cartão diz «Golem», não `no:DESKTOP-…`==).
            apelidos = {v: k for k, v in _ler_apelidos().items()}
            nos = []
            for n in REDE.vivos():
                nn = dict(n)
                nn["apelido"] = apelidos.get(str(n.get("id")), "")
                nos.append(nn)
            corpo = json.dumps({
                "nos": nos,
                "ttl": Rede.TTL,
                "escuta": self.server.server_address[0],
                "permitir_shell": REDE.permitir_shell,
                "presenca": REDE.obter_presenca(),
            }, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/presenca":
            # O PRESENCE SERVICE (OpenSim): estado da encarnacao ativa da Raven.
            corpo = json.dumps({
                "ok": True,
                "presenca": REDE.obter_presenca(),
            }, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/tarefas":
            # AS TAREFAS DO NO' (a porta segura): as receitas `nome -> comando` que
            # vivem na maquina. A rede so' NOMEIA uma delas — ==nunca escreve a linha.==
            corpo = json.dumps({"tarefas": _ler_tarefas()},
                               ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/api/auditoria":
            # A AUDITORIA (F1): as ultimas linhas do registo de comandos. Leitura
            # passiva — o hub so' mostra o que foi pedido e o que aconteceu.
            corpo = json.dumps({"comandos": _ultimos_comandos(30)},
                               ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota in ("/api/gesto/listar", "/api/gesto", "/api/gesto/telemetria"):
            catalogo_path = PASTA_ANIMS / "catalogo.json"
            try:
                with _CATALOGO_LOCK:
                    manifesto = json.loads(catalogo_path.read_text(encoding="utf-8")) if catalogo_path.exists() else {}
            except Exception:
                manifesto = {}
            corpo = json.dumps({"ok": True, "catalogo": manifesto}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        elif rota == "/api/sistema":
            # TELEMETRIA DA MAQUINA DO HUB: CPU %, RAM GiB e Uptime reais via Win32.
            corpo = json.dumps(_ler_sistema(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)
        elif rota == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"ok")
        elif rota in ("/api/evolucao", "/api/evolucao/"):
            # ==O RETRATO DA EVOLUÇÃO (2026-10-25).== Lê o Palácio e devolve também o
            # que o ficheiro não diz sozinho: os marcos que contam, o insight que
            # deles se deriva, e a idade do dado — para a consola poder dizer, com
            # honestidade, «parado há N dias».
            # ==UMA LEITURA, UMA FORMA:== o mesmo retrato que as respostas de escrita.
            _enviar_json(self, _evolucao_resposta(), 200)
        elif rota in ("/api/vrm/texturas", "/api/vrm/texturas/"):
            try:
                import vrm_texturas as _vt
                qs = parse_qs( self.path.split("?", 1)[1] ) if "?" in self.path else {}
                modelo_q = (qs.get("modelo") or ["raven_oficial.vrm"])[0]
                indice_q = (qs.get("indice") or [None])[0]
                if indice_q is not None and str(indice_q).strip() != "":
                    res_vt = _vt.extrair_textura_para_disco(modelo_q, int(indice_q))
                else:
                    res_vt = _vt.inspecionar_texturas_vrm(modelo_q)
                _enviar_json(self, res_vt, 200)
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": str(exc)}, 400)
        elif rota in ("/api/vrm/fundos", "/api/vrm/fundos/"):
            try:
                import vrm_texturas as _vt
                res_fundos = _vt.listar_fundos_casa()
                _enviar_json(self, res_fundos, 200)
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": str(exc)}, 400)
        elif rota == "/favicon.ico":
            # Sem icone: 204 cala o pedido do navegador (um 404 aqui poluiria
            # o log e o diagnostico com um erro que nao existe).
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
        elif rota == "/eventos":
            self._sse()
        else:
            self.send_error(404)

    def do_POST(self) -> None:
        rota = self.path.split("?", 1)[0]
        tamanho = int(self.headers.get("Content-Length", 0))
        corpo_raw = self.rfile.read(tamanho) if tamanho > 0 else b""
        
        try:
            dados = json.loads(corpo_raw.decode("utf-8")) if corpo_raw else {}
        except Exception:
            # O README documenta `curl -d "estado=Alegria"` (form-urlencoded), mas
            # o servidor so sabia ler JSON: o comando publicado devolvia 400. Aceitar
            # as duas feras e o que torna a documentacao verdadeira.
            dados = {}
            if corpo_raw:
                from urllib.parse import parse_qs
                for k, v in parse_qs(corpo_raw.decode("utf-8", "replace")).items():
                    dados[k] = v[0]

        if rota.startswith("/api/atendimento/"):
            if atendimento_api is None:
                _enviar_json(
                    self, {"ok": False, "error": "atendimento indisponivel"}, 503
                )
                return
            if not self._atendimento_ok():
                return
            acoes = {
                "/api/atendimento/cliente/add": atendimento_api.cliente_add,
                "/api/atendimento/cliente/update": atendimento_api.cliente_update,
                "/api/atendimento/cliente/delete": atendimento_api.cliente_delete,
                "/api/atendimento/cliente/mesclar": atendimento_api.cliente_mesclar,
                "/api/atendimento/cliente/interacao": atendimento_api.cliente_interacao,
                "/api/atendimento/cliente/publicacao/ligar": atendimento_api.publicacao_ligar,
                "/api/atendimento/cliente/publicacao/desligar": atendimento_api.publicacao_desligar,
                "/api/atendimento/sessao/add": atendimento_api.sessao_add,
                "/api/atendimento/sessao/update": atendimento_api.sessao_update,
                "/api/atendimento/sessao/delete": atendimento_api.sessao_delete,
                "/api/atendimento/palacio/add": atendimento_api.palacio_add,
                "/api/atendimento/palacio/update": atendimento_api.palacio_update,
                "/api/atendimento/palacio/feito": atendimento_api.palacio_feito,
                "/api/atendimento/palacio/delete": atendimento_api.palacio_delete,
                "/api/atendimento/palacio/fechar": atendimento_api.palacio_fechar,
                "/api/atendimento/palacio/reabrir": atendimento_api.palacio_reabrir,
                "/api/atendimento/mensagem": atendimento_api.mensagem,
                "/api/atendimento/preferencias": atendimento_api.preferencias_salvar,
                "/api/atendimento/auditor/perguntar": atendimento_api.auditor_perguntar,
                "/api/atendimento/auditor/estado": atendimento_api.auditor_estado,
                "/api/atendimento/auditor/pulso": atendimento_api.auditor_pulso,
                "/api/atendimento/auditor/tarefa-tocaia": atendimento_api.auditor_tarefa_tocaia,
                "/api/atendimento/auditor/lacunas": atendimento_api.auditor_lacuna_registar,
                "/api/atendimento/auditor/mencao": atendimento_api.auditor_mencao_registar,
                "/api/atendimento/auditor/invocacoes/marcar": atendimento_api.auditor_invocacao_marcar,
                "/api/atendimento/auditor/invocacoes/pegar": atendimento_api.auditor_invocacao_pegar,
                "/api/atendimento/auditor/invocacoes/progresso": atendimento_api.auditor_invocacao_progresso,
                "/api/atendimento/auditor/aprovacao": atendimento_api.auditor_aprovacao_registar,
                "/api/atendimento/auditor/patch/propor": atendimento_api.auditor_patch_propor,
                "/api/atendimento/auditor/patch/aplicar": atendimento_api.auditor_patch_aplicar,
                "/api/atendimento/auditor/patch/rejeitar": atendimento_api.auditor_patch_rejeitar,
                "/api/atendimento/auditor/patch/conferir": atendimento_api.auditor_patch_conferir,
                "/api/atendimento/auditor/modelo": atendimento_api.auditor_modelo_salvar,
            }
            funcao = acoes.get(rota)
            if funcao is None:
                _enviar_json(self, {"ok": False, "error": "rota desconhecida"}, 404)
                return
            try:
                _enviar_json(self, funcao(dados if isinstance(dados, dict) else {}))
            except ValueError as exc:
                status = 404 if "nao encontrado" in str(exc) else 400
                _enviar_json(self, {"ok": False, "error": str(exc)}, status)
            except Exception as exc:  # noqa: BLE001 - o hub nao cai por uma ficha
                print(f"[atendimento] erro POST {rota}: {exc}")
                _enviar_json(
                    self,
                    {"ok": False, "error": f"{type(exc).__name__}: {exc}"},
                    500,
                )
            return

        # A PORTA DA ESCRITA: um pedido que NAO venha do proprio PC (pela LAN)
        # tem de trazer o TOKEN. ==A leitura pode ser aberta na LAN; a ESCRITA,
        # nunca.== O proxy do Vite fala pelo loopback, logo a consola local segue
        # a confiar; um estranho na rede, nao.
        if not self._confiavel() and str(dados.get("token", "")) != REDE.token:
            corpo = json.dumps({"ok": False, "erro": "escrita remota exige o token"},
                               ensure_ascii=False).encode("utf-8")
            self.send_response(403)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        # A CONSOLA LOCAL: quando a pagina #/admin (via loopback) envia uma acao
        # identificada com `origem: "consola"` sem token explicito, o hub assina
        # com a chave local (assim o token nunca precisa de ir para o browser).
        if self._confiavel() and dados.get("origem") == "consola" and not dados.get("token"):
            dados["token"] = REDE.token

        # O CADEADO nos POSTs: trancado, a LAN so' reconhece e anuncia-se.
        if not self._local_verdadeiro() and not self._desbloqueado():
            if not any(rota == r or rota.startswith(r) for r in (
                "/api/bloqueio/",
                "/api/rostos/reconhecer",
                "/api/visao/pulso",
                "/api/rede/observar",
                "/api/parear",
            )):
                corpo = json.dumps(
                    {"ok": False, "erro": "dashboard trancada — desbloqueia com o rosto"},
                    ensure_ascii=False).encode("utf-8")
                self.send_response(403)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(corpo)))
                self.end_headers()
                self.wfile.write(corpo)
                return

        if rota == "/api/visao/pulso":
            # O PULSO DO CÓRTEX VISUAL: presença, identidade biométrica e expressão
            corpo, status = _processar_pulso_visao(dados)
            resp = json.dumps(corpo, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/rede/entrar":
            # A ENTRADA de um observador na rede. So' com o TOKEN. Um no' que
            # cala morre (TTL) — ==a lista mostra os vivos, nao os que passaram.==
            # Só se guarda o que o nó DECLARA — um nó que ainda não anuncia o seu
            # `permitir_shell` fica «desconhecido», não «desligado» (não se inventa).
            extra = {}
            if "permitir_shell" in dados:
                extra["permitir_shell"] = bool(dados.get("permitir_shell"))
            ok = REDE.entrar(
                str(dados.get("token", "")),
                str(dados.get("id", "")),
                str(dados.get("nome", "")),
                str(dados.get("papel", "")),
                dados.get("capacidades"),
                extra,
            )
            resp = json.dumps({"ok": ok, "nos": len(REDE.vivos())},
                              ensure_ascii=False).encode("utf-8")
            self.send_response(200 if ok else 403)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/rede/observar":
            # O OBSERVADOR (a consola — no PC ou no iPad) ANUNCIA-SE. Nao leva
            # token: entra so' pelo caminho CONFIAVEL (o proxy do Vite, par
            # loopback) e o hub assina por ele — ==a chave nunca vai ao Safari.==
            # Ele DECLARA o que sabe fazer (`ver` · `mostrar`…): ==um observador
            # ve'; quando declara uma acao, e' tambem uma MAO.== O anuncio serve
            # de heartbeat.
            if not self._confiavel():
                corpo = json.dumps({"ok": False, "erro": "fora do caminho confiavel"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                id_, host, local = self._observador_do_pedido()
                # O anuncio FUNDE sempre o que declara (o `host`, o `dispositivo`,
                # as `capacidades`) — ==nao e' so' um batimento==. Se o FIO (SSE)
                # registou primeiro, e' aqui que as capacidades entram; se foi o
                # anuncio, o fio so' acrescenta o host. Audita-se so' a ENTRADA.
                novo = not _no_vivo(id_)
                nome = str(dados.get("nome") or ("consola local" if local else host))
                extra = {"host": host}
                for campo in ("dispositivo", "agente", "ecra", "idioma"):
                    valor = str(dados.get(campo) or "").strip()
                    if valor:
                        extra[campo] = valor[:200]
                # A FICHA DO OBSERVADOR: o que ELE reporta de si (nucleos, GPU,
                # storage, camaras…). ==O hub ve' o iPad; o iPad nao e' adivinhado.==
                # Capada a 8 KB: um observador nao enche o recenseamento.
                ficha = dados.get("ficha")
                if isinstance(ficha, dict):
                    try:
                        if len(json.dumps(ficha, ensure_ascii=False)) <= 8000:
                            extra["ficha"] = ficha
                    except (TypeError, ValueError):
                        pass
                # AS CAPACIDADES (as acoes que o iPad DECLARA saber fazer): o hub
                # guarda so' o que ele declara — e so' roteia o que ele declara.
                # ==A boca diz o que a mao sabe.==
                caps = dados.get("capacidades")
                if isinstance(caps, list):
                    limpas = [str(c).strip()[:40] for c in caps if str(c).strip()]
                    if limpas:
                        extra["capacidades"] = limpas
                if "corpo_ativo" in dados:
                    extra["corpo_ativo"] = bool(dados.get("corpo_ativo"))
                if "avatar_modo" in dados:
                    extra["avatar_modo"] = str(dados.get("avatar_modo") or "")
                reg = REDE.observar(id_, nome, extra)
                if novo:
                    _auditar(True, id_, "observar", {"ip": host,
                             "dispositivo": extra.get("dispositivo", "")}, "ok")
                # O `id` volta SEMPRE: e' assim que a consola aprende QUEM e' (o
                # iPad nao sabe o seu IP) e vai buscar a PROPRIA caixa.
                corpo = json.dumps({"ok": True, "id": id_, "no": reg,
                                    "presenca": REDE.obter_presenca()},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/rede/presenca":
            # O PRESENCE SERVICE (OpenSim):
            # Define explicitamente a presenca/encarnacao ativa da Raven.
            if not self._confiavel() and str(dados.get("token", "")) != REDE.token:
                corpo = json.dumps({"ok": False, "erro": "exige caminho confiavel ou token"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                no_id = str(dados.get("no_id") or dados.get("id") or "").strip()
                if not no_id and self._confiavel():
                    id_obs, _, _ = self._observador_do_pedido()
                    no_id = id_obs
                ativo = bool(dados.get("ativo", True)) if "ativo" in dados else bool(dados.get("corpo_ativo", True))
                superficie = str(dados.get("superficie") or "")
                modo = str(dados.get("modo") or dados.get("avatar_modo") or "vrm")
                reg = REDE.definir_presenca(no_id, superficie=superficie, modo=modo, ativo=ativo)
                HUB.publicar({"tipo": "presenca", "presenca": reg}, canonico=False)
                _auditar(True, no_id, "presenca", {"ativo": ativo, "modo": modo, "superficie": superficie}, "ok")
                corpo = json.dumps({"ok": True, "presenca": reg}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/ipad/ficheiros":
            # O iPAD ENVIA ficheiros ao PC. ==O que o iPad escolhe passa a viver
            # no disco do Blackplague.== Sem token: entra pelo caminho confiavel
            # do proxy (o hub assina), como o anuncio.
            if not self._confiavel():
                corpo = json.dumps({"ok": False, "erro": "fora do caminho confiavel"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                import base64 as _b64
                itens = dados.get("itens") if isinstance(dados.get("itens"), list) else []
                try:
                    PASTA_RECEBIDOS.mkdir(parents=True, exist_ok=True)
                except OSError:
                    pass
                salvos, total = [], 0
                prefixo = time.strftime("%Y%m%d_%H%M%S")
                for it in itens[:20]:
                    if not isinstance(it, dict):
                        continue
                    nome = _nome_seguro(str(it.get("nome") or "ficheiro"))
                    try:
                        if it.get("base64"):
                            bruto = _b64.b64decode(str(it["base64"]), validate=False)
                        else:
                            bruto = str(it.get("texto") or "").encode("utf-8")
                    except (ValueError, TypeError):
                        continue
                    if len(bruto) > 10_000_000:
                        continue
                    total += len(bruto)
                    if total > 60_000_000:
                        break
                    destino = PASTA_RECEBIDOS / f"{prefixo}_{nome}"
                    n = 1
                    while destino.exists():
                        destino = PASTA_RECEBIDOS / f"{prefixo}_{n}_{nome}"
                        n += 1
                    try:
                        destino.write_bytes(bruto)
                    except OSError:
                        continue
                    salvos.append({"nome": nome, "bytes": len(bruto),
                                   "caminho": str(destino)})
                _auditar(True, "ipad", "receber_ficheiros", {"n": len(salvos)}, "ok")
                corpo = json.dumps({"ok": True, "salvos": salvos},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/rostos/reconhecer":
            # O iPAD TIRA A FOTO (câmara nativa via input `capture`), o PC
            # reconhece. ==O rosto nao sai da maquina:== so' o veredicto volta.
            if not self._confiavel():
                corpo = json.dumps({"ok": False, "erro": "fora do caminho confiavel"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                tmp = _imagem_temporaria(dados.get("imagem") or "")
                if tmp is None:
                    resultado = {"ok": False, "erro": "imagem invalida"}
                else:
                    try:
                        resultado = _correr_reconhecedor(["--reconhecer", str(tmp)])
                    finally:
                        try:
                            tmp.unlink()
                        except OSError:
                            pass
                # O ROSTO CONHECIDO ABRE A PORTA: o dispositivo fica desbloqueado
                # por DESBLOQ_TTL. ==Reconhecer e' o unico caminho de entrada.==
                if resultado.get("ok") and resultado.get("conhecido"):
                    self._desbloquear()
                _auditar(True, "ipad", "reconhecer_rosto",
                         {"conhecido": resultado.get("conhecido"),
                          "nome": resultado.get("nome", ""),
                          "score": resultado.get("score")},
                         "ok" if resultado.get("ok") else f"erro: {resultado.get('erro')}")
                corpo = json.dumps(resultado, ensure_ascii=False).encode("utf-8")
                self.send_response(200 if resultado.get("ok") else 400)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/rostos/inscrever":
            # INSCREVER um rosto: nome + foto. ==So' o embedding fica; a foto
            # e' apagada.== Nada vai para a nuvem.
            if not self._confiavel():
                corpo = json.dumps({"ok": False, "erro": "fora do caminho confiavel"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                nome = str(dados.get("nome") or "").strip()[:60]
                tmp = _imagem_temporaria(dados.get("imagem") or "") if nome else None
                if not nome or tmp is None:
                    resultado = {"ok": False, "erro": "nome ou imagem invalidos"}
                else:
                    try:
                        resultado = _correr_reconhecedor(["--inscrever", nome, str(tmp)])
                    finally:
                        try:
                            tmp.unlink()
                        except OSError:
                            pass
                _auditar(True, "ipad", "inscrever_rosto", {"nome": nome},
                         "ok" if resultado.get("ok") else f"erro: {resultado.get('erro')}")
                corpo = json.dumps(resultado, ensure_ascii=False).encode("utf-8")
                self.send_response(200 if resultado.get("ok") else 400)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/bloqueio/bloquear":
            self._bloquear()
            corpo = json.dumps({"ok": True, "bloqueado": True},
                               ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/bloqueio/liberar":
            # A VALVULA DO PC: libera todos os dispositivos por 15 min, sem rosto.
            # ==So' a casa (local) a pode abrir; um dispositivo remoto, nunca.==
            if not self._local_verdadeiro():
                corpo = json.dumps({"ok": False, "erro": "so' no PC"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                with _DESBLOQ_LOCK:
                    _DESBLOQUEADOS["*"] = time.time() + 900
                corpo = json.dumps({"ok": True, "liberado_s": 900},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/rede/shell":
            # O INTERRUPTOR do shell livre: acende/apaga o `shell` deste no'. So'
            # com o token — e audita-se quem o accionou. ==Aberto por decisao, nao
            # por descuido.==
            token_ok = bool(dados.get("token")) and str(dados.get("token")) == REDE.token
            if not token_ok:
                _auditar(False, "", "shell:toggle", {}, "recusado: token invalido")
                corpo = json.dumps({"ok": False, "erro": "token invalido"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                permitir = bool(dados.get("permitir"))
                REDE.definir_shell(permitir)
                _auditar(True, "", "shell:toggle", {"permitir": permitir}, "ok")
                corpo = json.dumps({"ok": True, "permitir_shell": REDE.permitir_shell},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/comando":
            # A F1: um comando COM ALVO. O hub e' a autoridade — valida o token,
            # a allowlist e o alvo, EXECUTA (ou roteia) e AUDITA. ==Nunca shell
            # cru: so' acoes declarativas.== Devolve sempre o que aconteceu.
            corpo, http = executar_comando(dados)
            if http == 200 and corpo.get("ok"):
                # Guarda o ultimo comando ACEITE (o canal que um no' executor leria).
                eco = dict(corpo)
                eco["ts"] = time.strftime("%H:%M:%S")
                eco["alvo"] = str(dados.get("alvo") or "")
                eco["acao"] = str(dados.get("acao") or "").strip().lower()
                try:
                    COMANDO_PATH.write_text(json.dumps(eco, ensure_ascii=False),
                                            encoding="utf-8")
                except OSError:
                    pass
            resp = json.dumps(corpo, ensure_ascii=False).encode("utf-8")
            self.send_response(http)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/no/inbox":
            # A MALHA (F2): o NO' busca os comandos que lhe sao endereçados. So'
            # com o token, e so' o proprio no' (o id tem de estar no recenseamento).
            token_ok = bool(dados.get("token")) and str(dados.get("token")) == REDE.token
            id_ = str(dados.get("id") or "").strip()
            if not token_ok or not id_ or not _no_vivo(id_):
                corpo = json.dumps({"ok": False, "erro": "token ou no' invalido"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                corpo = json.dumps({"ok": True, "comandos": _buscar_comandos(id_)},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/api/no/resultado":
            # A MALHA (F2): o NO' devolve o resultado de um comando. Audita-se —
            # ==nada se executa em silencio, nem do outro lado da rede.==
            token_ok = bool(dados.get("token")) and str(dados.get("token")) == REDE.token
            id_ = str(dados.get("id") or "").strip()
            # O RESULTADO so' exige TOKEN + id — NAO exige o no' estar vivo: um
            # comando longo (um install) cala o heartbeat e o TTL levaria o no',
            # ==e a resposta perder-se-ia.== A verdade do trabalho feito vale
            # mesmo que o no' tenha «morrido» a meio.
            if not token_ok or not id_:
                corpo = json.dumps({"ok": False, "erro": "token ou no' invalido"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                cmd_id = str(dados.get("comando_id") or "")
                ok = bool(dados.get("ok"))
                erro = str(dados.get("erro") or "")
                saida = str(dados.get("saida") or "")
                # O RESULTADO E' O ACK: o comando confirmado sai da caixa. Se o
                # ack repetir (o hub reentregou antes de o receber), e' inofensivo.
                _confirmar_comando(id_, cmd_id)
                _auditar(True, id_, f"resultado:{cmd_id}", {"saida": saida[:600]},
                         "ok" if ok else f"erro: {erro}")
                corpo = json.dumps({"ok": True}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota == "/admin/limpar":
            resp = json.dumps(_limpar_duplicados(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/admin/mordomo":
            # O MORDOMO: a consola pede uma acao (parar/arrancar/reiniciar/listar)
            # e o hub lanca o `gerir_visor.ps1` destacado. Assim a consola nunca
            # se mata a si mesma — quem mexe nos processos e' o mordomo.
            acao = str(dados.get("acao") or "").strip().lower()
            # ==O AGENTE tambem:== o plugin do opencode so' carrega no seu
            # arranque, por isso mexer no plugin exige reiniciar o agente. O
            # Criador pede-o da consola, em vez de o fazer a mao.
            if acao not in ("listar", "parar", "arrancar", "reiniciar",
                            "parar_agente", "reiniciar_agente"):
                self.send_error(400, "Acao invalida")
                return
            resp = json.dumps(_mordomo(acao), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/provider":
            # O PEDIDO DO SELETOR: a consola escolhe provider/modelo; o hub grava
            # o pedido no canal inverso e o PLUGIN do opencode faz a escolha VIAJAR
            # NA PROXIMA MENSAGEM (`SessionPromptData.body.model`). ==O hub so'
            # PASSA — nunca aplica.==
            modelo = str(dados.get("model") or "").strip()
            sessao = _sessao_segura(str(dados.get("sessao") or ""))
            if "/" not in modelo or len(modelo) > 200:
                self.send_error(400, "Modelo invalido (esperado provider/modelo)")
                return
            payload = {
                "id": f"prov_{int(time.time() * 1000)}",
                "ts": time.strftime("%H:%M:%S"),
                "model": modelo,
            }
            # ==Cada aba, o seu motor (F5.c):== com `sessao`, a escolha e' DAQUELA
            # conversa; sem ela, vale para a proxima fala (a reserva).
            if sessao:
                payload["sessao"] = sessao
            try:
                PEDIDO_PROVIDER_PATH.write_text(
                    json.dumps(payload, ensure_ascii=False), encoding="utf-8"
                )
            except OSError as e:
                self.send_error(500, str(e))
                return
            resp = json.dumps({"ok": True, "pedido": payload}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/viva":
            # A VIVA (F5.d): a consola diz QUAL conversa esta' a mostrar. O hub
            # grava-a e o PLUGIN le-a — ==quem ve e' quem manda:== o canal global
            # (barra · 💭 · cartao) passa a espelhar a aba visivel. Sem isto, o
            # global ficava preso na ultima conversa onde o Criador falou.
            sessao = _sessao_segura(str(dados.get("sessao") or ""))
            # AS FIXADAS (o «pin»): ==o que o Criador prende no topo, a expiração
            # NUNCA leva.== A consola lista aqui os ids fixados; o plugin honra-os
            # (lê o `viva.json`) e poupa-os na higiene. Saneados como a viva:
            # ==nada sai da pasta.==
            cru = dados.get("fixadas")
            pedidas = cru if isinstance(cru, list) else []
            fixadas = [x for x in (_sessao_segura(str(p)) for p in pedidas) if x]
            # ==A ASSINATURA:== quem manda nesta viva (uma janela da consola). O
            # plugin só obedece enquanto a assinatura estiver VIVA. ==Uma janela
            # esquecida não rouba o ecrã da que está a ver.==
            cliente = re.sub(r"[^A-Za-z0-9_-]", "", str(dados.get("de") or ""))[:40]
            try:
                VIVA_PATH.write_text(
                    json.dumps(
                        {"sessao": sessao, "fixadas": fixadas, "de": cliente,
                         "ts": time.strftime("%H:%M:%S")},
                        ensure_ascii=False,
                    ),
                    encoding="utf-8",
                )
            except OSError as e:
                self.send_error(500, str(e))
                return
            resp = json.dumps({"ok": True, "sessao": sessao, "fixadas": fixadas,
                               "de": cliente},
                              ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/pergunta/responder":
            # A RESPOSTA do Criador a' permissao/pergunta pendente: o hub grava-a no
            # canal inverso e o PLUGIN entrega-a ao opencode pela ROTA certa
            # (`/session/{id}/permissions/{pid}` ou `/question/{rid}/reply`). ==O hub
            # so' PASSA — nunca responde em nome de ninguem.==
            rid = str(dados.get("id") or "").strip()
            tipo = str(dados.get("tipo") or "permissao").strip().lower()
            if not rid:
                self.send_error(400, "id do pedido em falta")
                return
            payload = {
                "id": rid,
                "tipo": tipo,
                "ts": time.strftime("%H:%M:%S"),
            }
            if tipo == "permissao":
                resposta = str(dados.get("resposta") or "").strip()
                if resposta not in ("once", "always", "reject"):
                    self.send_error(400, "resposta invalida (once/always/reject)")
                    return
                payload["resposta"] = resposta
            else:
                answers = dados.get("answers")
                if not isinstance(answers, list) or not answers:
                    self.send_error(400, "answers em falta (lista de respostas)")
                    return
                payload["answers"] = answers
            try:
                RESPOSTA_PERGUNTA_PATH.write_text(
                    json.dumps(payload, ensure_ascii=False), encoding="utf-8"
                )
            except OSError as e:
                self.send_error(500, str(e))
                return
            resp = json.dumps({"ok": True, "resposta": payload},
                              ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/sessao/governar":
            # O GOVERNO DAS SESSOES (F3): a consola pede uma accao; o hub VALIDA-a
            # contra a lista branca, exige a sessao quando a accao a nomeia, grava o
            # pedido no canal inverso e AUDITA. ==O hub nao governa conversas: passa
            # o pedido — quem tem o `serverUrl` (o plugin) e' quem executa.==
            acao = str(dados.get("acao") or "").strip().lower()
            sessao = _sessao_segura(str(dados.get("sessao") or ""))
            args = dados.get("args") if isinstance(dados.get("args"), dict) else {}
            if acao not in ACOES_SESSAO:
                _auditar(True, sessao, f"governo:{acao}", args, "recusado: fora da lista branca")
                self.send_error(400, "Accao fora da lista do governo")
                return
            if ACOES_SESSAO[acao]["precisa"] and not sessao:
                _auditar(True, sessao, f"governo:{acao}", args, "recusado: sessao invalida")
                self.send_error(400, "Sessao em falta ou invalida")
                return
            payload = {
                "id": f"gov_{int(time.time() * 1000)}",
                "ts": time.strftime("%H:%M:%S"),
                "acao": acao,
                "sessao": sessao,
                "args": args,
            }
            try:
                PEDIDO_SESSAO_PATH.write_text(
                    json.dumps(payload, ensure_ascii=False), encoding="utf-8"
                )
            except OSError as e:
                self.send_error(500, str(e))
                return
            _auditar(True, sessao, f"governo:{acao}", args, "enviado ao plugin")
            resp = json.dumps({"ok": True, "pedido": payload},
                              ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/sessao/governo/resultado":
            # O DESFECHO do governo, reportado pelo PLUGIN (que tem o opencode ao
            # alcance). ==Audita-se: nada se governa em silencio — nem do outro lado
            # da porta.== So' com o token (==quem reporta um governo tem de provar
            # quem e'==).
            token_ok = bool(dados.get("token")) and str(dados.get("token")) == REDE.token
            if not token_ok:
                _auditar(False, "", "governo:resultado", {}, "recusado: token invalido")
                corpo = json.dumps({"ok": False, "erro": "token invalido"},
                                   ensure_ascii=False).encode("utf-8")
                self.send_response(403)
            else:
                acao = str(dados.get("acao") or "").strip().lower()
                sessao = _sessao_segura(str(dados.get("sessao") or ""))
                ok = bool(dados.get("ok"))
                erro = str(dados.get("erro") or "")
                _auditar(True, sessao, f"governo:{acao}", {"pedido": str(dados.get("id") or "")},
                         "ok" if ok else f"erro: {erro}")
                corpo = json.dumps({"ok": True}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota in ("/api/sessao/mensagem/ocultar", "/api/sessao/mensagem/restaurar"):
            sessao = _sessao_segura(str(dados.get("sessao") or ""))
            msg_id = str(dados.get("id") or dados.get("messageID") or "").strip()
            ocultar = rota.endswith("/ocultar")
            acao_aud = "mensagem:ocultar" if ocultar else "mensagem:restaurar"
            if not sessao or not msg_id:
                _auditar(True, sessao, acao_aud, {"id": msg_id}, "recusado: sessao ou id em falta")
                self.send_error(400, "Sessao ou id de mensagem em falta")
                return
            lista_atualizada = _alterar_oculta_sessao(sessao, msg_id, ocultar=ocultar)
            _auditar(True, sessao, acao_aud, {"id": msg_id}, "ok")
            resp = json.dumps(
                {"ok": True, "sessao": sessao, "ocultas": lista_atualizada},
                ensure_ascii=False,
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota in ("/api/fala", "/fala"):
            texto = str(dados.get("texto") or dados.get("text") or "").strip()
            alvo = str(dados.get("alvo") or dados.get("pid") or "").strip()
            sessao = str(dados.get("sessao") or "").strip()
            # ==O MOTOR VIAJA NA FALA:== `provider/modelo` da aba activa. O plugin
            # entrega com ESTE motor — ==sem adivinhar o de outra conversa.==
            modelo = str(dados.get("modelo") or dados.get("model") or "").strip()
            # ==A RAVEN FOI CALADA A MEIO (barge-in):== o plugin diz-lho ao
            # agente, para que ele saiba que ficou por dizer.
            interrompida = str(dados.get("interrompida") or "").strip() in ("1", "true", "sim")
            # ==O QUE FICOU POR OUVIR:== a frase que estava a ser dita no momento
            # do corte. Sem ela, o agente sabe que foi interrompido mas nao onde.
            ouvido_ate = str(dados.get("ouvido_ate") or "").strip()[:300]
            if not texto:
                self.send_error(400, "Fala vazia")
                return
            # NERVO AO CONTRARIO: a fala do usuario vai para o canal inverso, que o
            # plugin do opencode le e entrega ao agente REAL (tui.submitPrompt). O
            # visor nao inventa resposta — ele PASSA a voz. A resposta verdadeira
            # volta pelo canal do TUI e o rosto mostra-a.
            #
            # ENDERECO (multi-execucao): ==o endereco viaja NA MENSAGEM.== Com
            # `sessao` (o id `ses_...`), o plugin entrega por `session.prompt`;
            # com `alvo` (o pid, o endereco antigo), so a sessao com esse pid
            # entrega. Sem nenhum, todas as sessoes vivas partilham a fala.
            payload = {
                "id": f"usr_{time.time_ns()}_{secrets.token_hex(4)}",
                "ts": time.strftime("%H:%M:%S"),
                "texto": texto,
            }
            if alvo:
                payload["alvo"] = alvo
            if sessao:
                payload["sessao"] = sessao
            if modelo:
                payload["modelo"] = modelo
            if interrompida:
                payload["interrompida"] = True
                if ouvido_ate:
                    payload["ouvido_ate"] = ouvido_ate
            try:
                _entregar_fala(payload)
            except OSError as e:
                self.send_error(500, str(e))
                return
            resp = json.dumps({"ok": True, "evento": payload}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        if rota == "/api/expressoes":
            # ==GRAVAR UMA EXPRESSÃO É INJETÁ-LA.== O banco e o VRM mudam na
            # mesma operação: não há dois sítios a divergir.
            nome = str(dados.get("nome") or "").strip()
            morphs = dados.get("morphs") or {}
            if not nome or not isinstance(morphs, dict) or not morphs:
                _enviar_json(self, {"ok": False, "error": "nome e morphs são obrigatórios"}, 400)
                return
            try:
                with _EXPRESSOES_LOCK:
                    banco = _expressoes_mod.carregar_banco(EXPRESSOES_JSON)
                    banco[nome] = {str(k): float(v) for k, v in morphs.items()}
                    _expressoes_mod.gravar_banco(EXPRESSOES_JSON, banco)
                    if VRM_OFICIAL_EXPRESSOES.exists():
                        backup = VRM_OFICIAL_EXPRESSOES.with_suffix(".bak.vrm")
                        backup.write_bytes(VRM_OFICIAL_EXPRESSOES.read_bytes())
                    rel = _expressoes_mod.injetar(
                        VRM_BASE_EXPRESSOES, VRM_OFICIAL_EXPRESSOES, banco
                    )
                _enviar_json(self, {"ok": True, **rel, "total": len(banco)}, 200)
            except Exception as exc:  # noqa: BLE001
                _enviar_json(self, {"ok": False, "error": f"expressoes: {exc}"}, 500)
            return

        if rota in ("/api/visao/lembrar", "/api/visao/memoria"):
            # ==A MEMÓRIA ESCOLHIDA (2026-10-27).== O Criador (ou a Raven) diz
            # «lembra este momento»; o hub grava o quadro e a linha no livro, e
            # regenera o módulo do Palácio. O resto do que a câmara viu não fica:
            # não é vigilância, é memória.
            texto = str(dados.get("texto") or "").strip()
            if not texto:
                _enviar_json(self, {"ok": False, "error": "texto em falta"}, 400)
                return
            try:
                with _VISAO_LOCK:
                    ledger = _visao_mod.carregar(VISAO_EPISODICA_JSON)
                    ts = time.strftime("%Y-%m-%d %H:%M")
                    nome_img = _visao_mod.guardar_imagem(
                        PASTA_VISOR / "imagens",
                        str(dados.get("imagem") or ""),
                        ts,
                    )
                    imagem_md = (
                        f"../../04 - Estacao/visor/imagens/{nome_img}" if nome_img else ""
                    )
                    entrada = _visao_mod.normalizar(texto, imagem_md, ts)
                    if not entrada:
                        _enviar_json(self, {"ok": False, "error": "texto vazio"}, 400)
                        return
                    ledger = _visao_mod.adicionar(ledger, entrada)
                    _visao_mod.gravar(VISAO_EPISODICA_JSON, VISAO_EPISODICA_MD, ledger)
                _enviar_json(
                    self,
                    {
                        "ok": True,
                        "entrada": entrada,
                        "url": f"/img/{nome_img}" if nome_img else "",
                        "total": len(ledger),
                    },
                    200,
                )
                return
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": f"visao: {exc}"}, 500)
                return

        if rota in ("/api/imagem", "/imagem"):
            # O UPLOAD DO CRIADOR: a consola manda a imagem (base64), o hub grava-a
            # em visor/imagens/ — de onde /img/ a serve e o chat a mostra. A mesma
            # pasta que eu uso para embutir capturas: ==um chão, dois sentidos==.
            nome = str(dados.get("nome") or "").strip()
            dados_b64 = str(dados.get("dados") or "").strip()
            if not dados_b64:
                self.send_error(400, "Imagem vazia")
                return
            if dados_b64.lower().startswith("data:") and "," in dados_b64:
                dados_b64 = dados_b64.split(",", 1)[1]  # tira o "data:image/png;base64,"
            try:
                import base64
                bruto = base64.b64decode(dados_b64, validate=False)
            except Exception:
                self.send_error(400, "Base64 invalido")
                return
            if not bruto:
                self.send_error(400, "Imagem vazia")
                return
            if len(bruto) > 12 * 1024 * 1024:
                self.send_error(413, "Imagem grande demais (max 12 MB)")
                return
            # Nome seguro: sem pastas, sem travessia. Se faltar/extensao ausente, gera.
            seguro = re.sub(r"[^A-Za-z0-9._-]", "_", nome)[-80:]
            if not seguro or "." not in seguro:
                seguro = "criador_%d.png" % int(time.time() * 1000)
            pasta = PASTA_VISOR / "imagens"
            try:
                pasta.mkdir(parents=True, exist_ok=True)
                destino = pasta / seguro
                destino.write_bytes(bruto)
            except OSError as e:
                self.send_error(500, str(e))
                return
            resp = json.dumps({"ok": True, "nome": seguro, "caminho": str(destino)},
                              ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(resp)))
            self.end_headers()
            self.wfile.write(resp)
            return

        # ==A EVOLUÇÃO — DOIS ESCRITORES, DOIS SIGNIFICADOS (2026-10-25).==
        # `/evento` sobe CONTADORES (trabalho que aconteceu, idempotente por `id`);
        # `/marco` regista um MOMENTO com prova e é o único que mexe na afinidade.
        # Nenhum dos dois aceita o que não se pode provar.
        if rota in ("/api/evolucao/evento", "/api/evolucao/marco"):
            evento_id = str(dados.get("id", "")).strip()
            try:
                with _EVOLUCAO_LOCK:
                    if rota.endswith("/evento"):
                        categoria = str(dados.get("categoria", "")).strip()
                        novo, erro = _evolucao_mod.aplicar_evento(
                            _evolucao_mod.carregar(EVOLUCAO_PATH), categoria
                        )
                        if erro:
                            _enviar_json(self, {"ok": False, "error": erro}, 400)
                            return
                        vistos = _podar_eventos(_eventos_vistos())
                        if evento_id and evento_id in vistos:
                            # ==UM FACTO, UM VOTO:== o mesmo id já contou.
                            _enviar_json(self, {**_evolucao_resposta(),
                                                "categoria": categoria,
                                                "repetido": True}, 200)
                            return
                        _gravar_evolucao(novo)
                        if evento_id:
                            vistos[evento_id] = time.time()
                            EVOLUCAO_EVENTOS_PATH.parent.mkdir(parents=True, exist_ok=True)
                            EVOLUCAO_EVENTOS_PATH.write_text(
                                json.dumps(vistos, ensure_ascii=False), encoding="utf-8"
                            )
                        _enviar_json(self, {**_evolucao_resposta(),
                                            "categoria": categoria,
                                            "contador": _evolucao_mod.CATEGORIAS[categoria]}, 200)
                        return

                    # `/marco` — o momento declarado (afinidade e lucidez).
                    novo, erro = _evolucao_mod.aplicar_marco(
                        _evolucao_mod.carregar(EVOLUCAO_PATH),
                        str(dados.get("chave", "")),
                        str(dados.get("texto", "")),
                        str(dados.get("prova", "")),
                        int(dados.get("afinidade", 0) or 0),
                    )
                    ja_existia = "ja conquistado" in erro
                    if erro and not ja_existia:
                        _enviar_json(self, {"ok": False, "error": erro}, 400)
                        return
                    if not ja_existia:
                        _gravar_evolucao(novo)
                    _enviar_json(self, {**_evolucao_resposta(), "repetido": ja_existia}, 200)
                    return
            except Exception as exc:  # nunca derruba o hub por telemetria
                _enviar_json(self, {"ok": False, "error": f"evolucao: {exc}"}, 500)
                return

        if rota in (
            "/api/evolucao/vontade",
            "/api/evolucao/sandbox/iniciar",
            "/api/evolucao/sandbox/reverter",
            "/api/evolucao/sandbox/verificar",
        ):
            try:
                with _EVOLUCAO_LOCK:
                    atual_von = _evolucao_mod.carregar_vontade(EVOLUCAO_VONTADE_PATH)
                    if rota.endswith("/vontade"):
                        if dados.get("consagrar_marco") and dados.get("id"):
                            novo_evo, novo_von, erro_prom = _evolucao_mod.promover_vontade_a_marco(
                                _evolucao_mod.carregar(EVOLUCAO_PATH),
                                atual_von,
                                str(dados.get("id")),
                                prova_override=str(dados.get("prova") or ""),
                                afinidade=int(dados.get("afinidade", 2) or 2),
                                catalogo_corpo=manifesto_gestos(),
                            )
                            if erro_prom:
                                _enviar_json(self, {"ok": False, "error": erro_prom}, 400)
                                return
                            _gravar_evolucao(novo_evo)
                            _evolucao_mod.gravar_atomico(EVOLUCAO_VONTADE_PATH, novo_von)
                            _enviar_json(self, _evolucao_resposta(), 200)
                            return

                        novo_von, erro_von = _evolucao_mod.aplicar_vontade(atual_von, dados)
                        if erro_von:
                            _enviar_json(self, {"ok": False, "error": erro_von}, 400)
                            return
                        _evolucao_mod.gravar_atomico(EVOLUCAO_VONTADE_PATH, novo_von)
                        _enviar_json(self, _evolucao_resposta(), 200)
                        return

                    if rota.endswith("/iniciar"):
                        iniciativa_id = str(dados.get("iniciativa_id") or dados.get("id") or "").strip()
                        novo_von, snap, erro_snap = _evolucao_mod.iniciar_sandbox(
                            RAVEN_HOME,
                            EVOLUCAO_SNAPSHOTS_DIR,
                            atual_von,
                            iniciativa_id,
                            arquivos_git_antes=_arquivos_git_modificados(),
                        )
                        if erro_snap:
                            _enviar_json(self, {"ok": False, "error": erro_snap}, 400)
                            return
                        _evolucao_mod.gravar_atomico(EVOLUCAO_VONTADE_PATH, novo_von)
                        _enviar_json(self, {**_evolucao_resposta(), "snapshot": snap}, 200)
                        return

                    if rota.endswith("/reverter"):
                        iniciativa_id = str(dados.get("iniciativa_id") or dados.get("id") or "").strip()
                        motivo = str(dados.get("motivo") or "Rollback manual solicitado").strip()
                        novo_von, relatorio_rb = _evolucao_mod.reverter_sandbox(
                            RAVEN_HOME,
                            EVOLUCAO_SNAPSHOTS_DIR,
                            atual_von,
                            iniciativa_id,
                            motivo=motivo,
                        )
                        _evolucao_mod.gravar_atomico(EVOLUCAO_VONTADE_PATH, novo_von)
                        _enviar_json(self, {**_evolucao_resposta(), "rollback": relatorio_rb}, 200)
                        return

                    # `/api/evolucao/sandbox/verificar` — mede a obra REAL, corre as suítes
                    # ligadas ao ficheiro-alvo e faz ROLLBACK AUTOMÁTICO se falhar!
                    iniciativa_id = str(dados.get("iniciativa_id") or "").strip()
                    alvo_ini = next(
                        (i for i in (atual_von.get("iniciativas") or []) if isinstance(i, dict) and i.get("id") == iniciativa_id),
                        None,
                    )
                    git_depois = _arquivos_git_modificados()

                    if alvo_ini is not None:
                        medicao = _evolucao_mod.medir_obra_e_ambito_sandbox(
                            RAVEN_HOME,
                            EVOLUCAO_SNAPSHOTS_DIR,
                            alvo_ini,
                            arquivos_git_depois=git_depois,
                        )
                        avaliacao = medicao["avaliacao_real"]
                        suites_para_correr = medicao["suites_requeridas"]
                        obra_realizada = medicao["obra_realizada"]
                        erro_obra = medicao["erro_obra"]
                        caminhos_reais = medicao["caminhos_reais_tocados"]
                    else:
                        caminhos_alvo = dados.get("caminhos")
                        lista_caminhos = (
                            [str(c) for c in caminhos_alvo if str(c).strip()]
                            if isinstance(caminhos_alvo, list)
                            else []
                        )
                        avaliacao = _evolucao_mod.avaliar_escopo_sandbox(lista_caminhos)
                        suites_para_correr = _evolucao_mod.selecionar_suites_para_caminhos(lista_caminhos)
                        obra_realizada = True
                        erro_obra = ""
                        caminhos_reais = lista_caminhos

                    provas_executadas: list[dict] = []
                    tudo_verde = True
                    for suite_id in suites_para_correr:
                        res_s = _executar_suite_sandbox(suite_id)
                        if not res_s["ok"]:
                            tudo_verde = False
                        provas_executadas.append(res_s)

                    resumo_prova = " · ".join(
                        f"{p['suite']}: {p['resumo']}" for p in provas_executadas
                    )

                    # ROLLBACK AUTOMÁTICO REAL se os testes falharem ou se o diff violar o Sandbox!
                    relatorio_rb = None
                    violou_escopo = bool(iniciativa_id and obra_realizada and not avaliacao["permitido_sozinha"] and not dados.get("aprovado_pelo_criador"))
                    if iniciativa_id and (not tudo_verde or violou_escopo):
                        motivo_rb = (
                            f"Falha no portão de testes ({resumo_prova})"
                            if not tudo_verde
                            else f"Violação de escopo do Sandbox ({', '.join(avaliacao['bloqueados'])})"
                        )
                        atual_von, relatorio_rb = _evolucao_mod.reverter_sandbox(
                            RAVEN_HOME,
                            EVOLUCAO_SNAPSHOTS_DIR,
                            atual_von,
                            iniciativa_id,
                            motivo=motivo_rb,
                        )

                    marco_gerado = ""
                    aprovado_final = tudo_verde and obra_realizada and (avaliacao["permitido_sozinha"] or bool(dados.get("aprovado_pelo_criador")))
                    if iniciativa_id and aprovado_final:
                        prova_completa = (
                            f"Diff verificado ({', '.join(caminhos_reais)}) + "
                            f"Portão Sandbox VERDE ({resumo_prova})"
                        )
                        novo_evo, atual_von, erro_prom = _evolucao_mod.promover_vontade_a_marco(
                            _evolucao_mod.carregar(EVOLUCAO_PATH),
                            atual_von,
                            iniciativa_id,
                            prova_override=prova_completa,
                            afinidade=2,
                            catalogo_corpo=manifesto_gestos(),
                        )
                        if not erro_prom:
                            _gravar_evolucao(novo_evo)
                            marco_gerado = iniciativa_id

                    registo_sb = {
                        "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
                        "ok": aprovado_final if iniciativa_id else tudo_verde,
                        "testes_verdes": tudo_verde,
                        "obra_realizada": obra_realizada,
                        "erro_obra": erro_obra,
                        "caminhos_reais_tocados": caminhos_reais,
                        "modo_escopo": avaliacao["modo"],
                        "permitido_sozinha": avaliacao["permitido_sozinha"],
                        "resumo": resumo_prova,
                        "provas": provas_executadas,
                        "marco_consagrado": marco_gerado,
                        "rollback": relatorio_rb,
                    }
                    hist = list(atual_von.get("historico_sandbox") or [])
                    hist.insert(0, registo_sb)
                    atual_von["historico_sandbox"] = hist[:20]

                    _evolucao_mod.gravar_atomico(EVOLUCAO_VONTADE_PATH, atual_von)
                    _enviar_json(
                        self,
                        {
                            **_evolucao_resposta(),
                            "sandbox_resultado": registo_sb,
                        },
                        200,
                    )
                    return
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": f"sandbox: {exc}"}, 500)
                return

        if rota in ("/falar", "/api/falar"):
            texto = str(dados.get("texto", "")).strip()
            estado = str(dados.get("estado", "")).strip()
            duracao = dados.get("duracao_ms")
            if texto:
                evento = parsear_fala(texto)
                if estado:
                    evento["estado"] = estado
                if duracao:
                    evento["duracao_ms"] = int(duracao)
                evento["tipo"] = "fala"
                evento["fonte"] = "manual"
                evento["id"] = f"post_{int(time.time()*1000)}"
                evento["ts"] = time.strftime("%H:%M:%S")
                HUB.publicar(evento)
                
                resp = json.dumps({"ok": True, "evento": evento}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(resp)))
                self.end_headers()
                self.wfile.write(resp)
                return

        elif rota in ("/expressao", "/api/expressao"):
            estado = str(dados.get("estado", "")).strip()
            if estado:
                evento = {
                    "tipo": "fala",
                    "fonte": "manual",
                    "estado": estado,
                    "texto": HUB.ultimo.get("texto", ""),
                    "id": f"expr_{int(time.time()*1000)}",
                    "ts": time.strftime("%H:%M:%S"),
                    "duracao_ms": int(dados.get("duracao_ms", 5000))
                }
                HUB.publicar(evento)
                resp = json.dumps({"ok": True, "estado": estado}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(resp)))
                self.end_headers()
                self.wfile.write(resp)
                return
        elif rota == "/api/gesto":
            # O console monta o GLB (tem o VRM e a pose) e manda os bytes.
            # O hub grava o .vrma e a memória do gesto com semântica e gatilhos.
            import base64, re as _re
            nome = _re.sub(r"[^a-z0-9_]+", "_", str(dados.get("nome", "")).strip().lower()).strip("_")
            b64 = str(dados.get("vrma", "")).strip()
            intencao = str(dados.get("intencao", "")).strip()
            gatilhos = str(dados.get("gatilhos", "")).strip()
            if not nome or not b64:
                self.send_error(400, "nome/vrma em falta")
                return
            try:
                binario = base64.b64decode(b64)
                if not binario.startswith(b"glTF"):
                    raise ValueError("não é um GLB")
                with _CATALOGO_LOCK:
                    PASTA_ANIMS.mkdir(parents=True, exist_ok=True)
                    PASTA_GESTOS.mkdir(parents=True, exist_ok=True)
                    ficheiro = PASTA_ANIMS / f"{nome}.vrma"
                    ficheiro.write_bytes(binario)
                    # O MANIFESTO: o console lê-o ao arrancar e o gesto fica jogável
                    # pela tag [ANIM:<nome>] sem tocar em código.
                    catalogo = PASTA_ANIMS / "catalogo.json"
                    try:
                        manifesto = json.loads(catalogo.read_text(encoding="utf-8")) if catalogo.exists() else {}
                    except Exception:
                        manifesto = {}
                    
                    dados_antigos = manifesto.get(nome, {})
                    expressao = str(dados.get("expressao", "")).strip()
                    morphs = dados.get("morphs") or {}
                    manifesto[nome] = {
                        "url": f"/assets/anims/{nome}.vrma",
                        "duracao": 1,
                        "hold": 3,
                        "origem": "console",
                        "intencao": intencao,
                        "gatilhos": gatilhos,
                        "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
                        "usos": int(dados_antigos.get("usos", 0)),
                        "maestria": int(dados_antigos.get("maestria", 1)),
                        "ultimo_uso": dados_antigos.get("ultimo_uso", None),
                    }
                    if expressao:
                        manifesto[nome]["expressao"] = expressao
                    if morphs:
                        manifesto[nome]["morphs"] = morphs
                    catalogo.write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding="utf-8")
                
                medidas = dados.get("medidas") or {}
                memoria = PASTA_GESTOS / f"{nome}.md"
                linhas_md = [
                    f"# Gesto: {nome}\n",
                    f"- **Identificador:** `{nome}`",
                    f"- **Ficheiro:** `public/assets/anims/{nome}.vrma`",
                    f"- **Origem:** aprendido na consola (pose em cena via Drag & Drop)",
                ]
                if intencao:
                    linhas_md.append(f"- **Intenção / Significado:** {intencao}")
                if gatilhos:
                    linhas_md.append(f"- **Gatilhos de Conversa:** {gatilhos}")
                linhas_md.extend([
                    f"- **Tag de Evocação:** `[ANIM:{nome}]`",
                    f"- **Bytes:** {len(binario)}",
                ])
                ossos = medidas.get("ossos")
                if ossos:
                    linhas_md.extend(["", "## Medidas Anatômicas", f"- **Ossos Ativos:** {ossos} (Corpo + Mãos)"])
                    for chave, rotulo in (("mao_direita", "Mão Direita"), ("mao_esquerda", "Mão Esquerda")):
                        v = medidas.get(chave)
                        if isinstance(v, list) and len(v) == 3:
                            linhas_md.append(f"- **{rotulo}:** ({v[0]:.2f}, {v[1]:.2f}, {v[2]:.2f})")
                    linhas_md.append("")
                else:
                    linhas_md.append(f"- **Medidas:** `{json.dumps(medidas, ensure_ascii=False)}`")
                memoria.write_text("\n".join(linhas_md), encoding="utf-8")
                resp = json.dumps({
                    "ok": True,
                    "vrma": f"public/assets/anims/{nome}.vrma",
                    "memoria": f"01 - Raven/memoria/gestos/{nome}.md",
                    "intencao": intencao,
                    "gatilhos": gatilhos,
                    "bytes": len(binario),
                }, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(resp)))
                self.end_headers()
                self.wfile.write(resp)
                return
            except Exception as exc:
                erro = json.dumps({"error": f"gesto: {exc}"}, ensure_ascii=False).encode("utf-8")
                self.send_response(400)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(erro)))
                self.end_headers()
                self.wfile.write(erro)
                return

        elif rota == "/api/gesto/editar":
            import re as _re
            antigo_nome = _re.sub(r"[^a-z0-9_]+", "_", str(dados.get("antigoNome", "")).strip().lower()).strip("_")
            novo_nome = _re.sub(r"[^a-z0-9_]+", "_", str(dados.get("novoNome", "")).strip().lower()).strip("_")
            intencao = str(dados.get("intencao", "")).strip()
            gatilhos = str(dados.get("gatilhos", "")).strip()
            duracao = float(dados.get("duracao", 1.0)) if dados.get("duracao") is not None else 1.0
            hold = float(dados.get("hold", 2.0)) if dados.get("hold") is not None else 2.0

            if not antigo_nome or not novo_nome:
                self.send_error(400, "antigoNome ou novoNome em falta")
                return

            try:
                with _CATALOGO_LOCK:
                    catalogo_path = PASTA_ANIMS / "catalogo.json"
                    manifesto = json.loads(catalogo_path.read_text(encoding="utf-8")) if catalogo_path.exists() else {}
                    
                    if antigo_nome not in manifesto:
                        erro = json.dumps({"error": f"Gesto '{antigo_nome}' nao existe para edicao"}, ensure_ascii=False).encode("utf-8")
                        self.send_response(404)
                        self.send_header("Content-Type", "application/json; charset=utf-8")
                        self.send_header("Content-Length", str(len(erro)))
                        self.end_headers()
                        self.wfile.write(erro)
                        return

                    # PRESERVAÇÃO TOTAL DA TELEMETRIA EXISTENTE (usos, maestria, ultimo_uso)
                    dados_antigos = manifesto.get(antigo_nome, {})
                    usos_antigos = int(dados_antigos.get("usos", 0))
                    maestria_antiga = int(dados_antigos.get("maestria", 1))
                    ultimo_uso_antigo = dados_antigos.get("ultimo_uso", None)

                    # Se mudou de nome, renomeia arquivo e atualiza chaves
                    if antigo_nome != novo_nome:
                        arq_antigo = PASTA_ANIMS / f"{antigo_nome}.vrma"
                        arq_novo = PASTA_ANIMS / f"{novo_nome}.vrma"
                        if arq_antigo.exists():
                            arq_antigo.rename(arq_novo)
                        
                        md_antigo = PASTA_GESTOS / f"{antigo_nome}.md"
                        md_novo = PASTA_GESTOS / f"{novo_nome}.md"
                        if md_antigo.exists():
                            md_antigo.rename(md_novo)
                        
                        del manifesto[antigo_nome]

                    # Salvar dados no manifesto preservando telemetria
                    manifesto[novo_nome] = {
                        "url": f"/assets/anims/{novo_nome}.vrma",
                        "duracao": duracao,
                        "hold": hold,
                        "origem": "catalogo_editado",
                        "intencao": intencao,
                        "gatilhos": gatilhos,
                        "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
                        "usos": usos_antigos,
                        "maestria": maestria_antiga,
                        "ultimo_uso": ultimo_uso_antigo,
                    }
                    catalogo_path.write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding="utf-8")

                # Atualizar ou criar memória markdown
                md_path = PASTA_GESTOS / f"{novo_nome}.md"
                PASTA_GESTOS.mkdir(parents=True, exist_ok=True)
                linhas_md = [
                    f"# Gesto: {novo_nome}\n",
                    f"- **Identificador:** `{novo_nome}`",
                    f"- **Ficheiro:** `public/assets/anims/{novo_nome}.vrma`",
                    f"- **Origem:** curado / editado no Raven Pose Studio",
                ]
                if intencao:
                    linhas_md.append(f"- **Intenção / Significado:** {intencao}")
                if gatilhos:
                    linhas_md.append(f"- **Gatilhos de Conversa:** {gatilhos}")
                linhas_md.extend([
                    f"- **Tag de Evocação:** `[ANIM:{novo_nome}]`",
                    f"- **Duração:** {duracao}s (hold: {hold}s)",
                ])
                md_path.write_text("\n".join(linhas_md), encoding="utf-8")

                resp = json.dumps({"ok": True, "nome": novo_nome, "gesto": manifesto[novo_nome]}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(resp)))
                self.end_headers()
                self.wfile.write(resp)
                return
            except Exception as exc:
                erro = json.dumps({"error": f"editar gesto: {exc}"}, ensure_ascii=False).encode("utf-8")
                self.send_response(400)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(erro)))
                self.end_headers()
                self.wfile.write(erro)
                return

        elif rota == "/api/gesto/deletar":
            import re as _re
            nome = _re.sub(r"[^a-z0-9_]+", "_", str(dados.get("nome", "")).strip().lower()).strip("_")
            excluir_ficheiro = bool(dados.get("excluirFicheiro", True))

            if not nome:
                self.send_error(400, "nome em falta")
                return

            try:
                with _CATALOGO_LOCK:
                    catalogo_path = PASTA_ANIMS / "catalogo.json"
                    manifesto = json.loads(catalogo_path.read_text(encoding="utf-8")) if catalogo_path.exists() else {}
                    if nome in manifesto:
                        del manifesto[nome]
                        catalogo_path.write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding="utf-8")

                    if excluir_ficheiro:
                        arq_vrma = PASTA_ANIMS / f"{nome}.vrma"
                        if arq_vrma.exists():
                            arq_vrma.unlink()
                        md_gesto = PASTA_GESTOS / f"{nome}.md"
                        if md_gesto.exists():
                            md_gesto.unlink()

                resp = json.dumps({"ok": True, "removido": nome}, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(resp)))
                self.end_headers()
                self.wfile.write(resp)
                return
            except Exception as exc:
                erro = json.dumps({"error": f"deletar gesto: {exc}"}, ensure_ascii=False).encode("utf-8")
                self.send_response(400)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(erro)))
                self.end_headers()
                self.wfile.write(erro)
                return

        elif rota in ("/api/gesto/executar", "/api/gesto/tocar"):
            import re as _re
            nome = _re.sub(r"[^a-z0-9_]+", "_", str(dados.get("nome", "")).strip().lower()).strip("_")
            if not nome:
                self.send_error(400, "nome em falta")
                return

            try:
                with _CATALOGO_LOCK:
                    catalogo_path = PASTA_ANIMS / "catalogo.json"
                    manifesto = json.loads(catalogo_path.read_text(encoding="utf-8")) if catalogo_path.exists() else {}

                    # BLOQUEIO DE FANTASMAS: só incrementa se o gesto EXISTE no catálogo!
                    if nome not in manifesto:
                        erro = json.dumps({"error": f"Gesto '{nome}' nao existe no catalogo"}, ensure_ascii=False).encode("utf-8")
                        self.send_response(404)
                        self.send_header("Content-Type", "application/json; charset=utf-8")
                        self.send_header("Content-Length", str(len(erro)))
                        self.end_headers()
                        self.wfile.write(erro)
                        return

                    entrada = manifesto[nome]
                    usos = int(entrada.get("usos", 0)) + 1
                    agora_iso = time.strftime("%Y-%m-%dT%H:%M:%S")

                    # Níveis de Maestria Cinestésica:
                    # 1: Hesitante / Descoberta (1-3)
                    # 2: Praticado / Confortável (4-14)
                    # 3: Hábito / Vício Corporal (15-34)
                    # 4: Assinatura Pessoal / Instintivo (35+)
                    if usos >= 35:
                        maestria = 4
                    elif usos >= 15:
                        maestria = 3
                    elif usos >= 4:
                        maestria = 2
                    else:
                        maestria = 1

                    entrada["usos"] = usos
                    entrada["maestria"] = maestria
                    entrada["ultimo_uso"] = agora_iso
                    manifesto[nome] = entrada

                    catalogo_path.write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding="utf-8")

                resp = json.dumps({
                    "ok": True,
                    "nome": nome,
                    "usos": usos,
                    "maestria": maestria,
                    "ultimo_uso": agora_iso
                }, ensure_ascii=False).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(resp)))
                self.end_headers()
                self.wfile.write(resp)
                return
            except Exception as exc:
                erro = json.dumps({"error": f"executar gesto: {exc}"}, ensure_ascii=False).encode("utf-8")
                self.send_response(400)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(erro)))
                self.end_headers()
                self.wfile.write(erro)
                return


        elif rota in ("/api/tts", "/tts"):
            texto = str(dados.get("text") or dados.get("texto") or "").strip()
            voz = str(dados.get("voice") or dados.get("voz") or "dora").strip()
            if not texto:
                self.send_error(400, "Texto vazio")
                return
            pedido_tts = {"text": texto, "voice": voz}
            # ==O ANDAMENTO TAMBEM ATRAVESSA:== sem isto a consola escolhia a
            # voz mas nao a velocidade (o proxy remontava o payload).
            try:
                if dados.get("speed") is not None:
                    pedido_tts["speed"] = float(dados["speed"])
            except (TypeError, ValueError):
                pass
            # O TIMBRE (preset FFmpeg no bridge) viaja da mesma forma.
            preset = str(dados.get("preset") or "").strip()
            if preset:
                pedido_tts["preset"] = preset
            try:
                import urllib.request
                payload = json.dumps(pedido_tts).encode("utf-8")
                req = urllib.request.Request(
                    "http://127.0.0.1:8123/tts",
                    data=payload,
                    headers={"Content-Type": "application/json"}
                )
                # O Kokoro sintetiza em CPU: um primeiro pedido a frio passa dos
                # 10 s — e o timeout curto devolvia 503 e silenciava a boca.
                with urllib.request.urlopen(req, timeout=60.0) as resp:
                    audio_wav = resp.read()
                    self.send_response(200)
                    self.send_header("Content-Type", "audio/wav")
                    self.send_header("Content-Length", str(len(audio_wav)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(audio_wav)
                    return
            except Exception as exc:
                erro_json = json.dumps({"error": f"TTS bridge indisponível: {exc}"}).encode("utf-8")
                self.send_response(503)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(erro_json)))
                self.end_headers()
                self.wfile.write(erro_json)
                return

        elif rota in ("/api/vrm/mascara-rgba", "/api/vrm/processar"):
            try:
                import vrm_texturas as _vt
                res_proc = _vt.processar_textura_atelier(
                    modelo=str(dados.get("modelo") or "raven_oficial.vrm"),
                    indice_imagem=int(dados.get("imageIndex", 17)),
                    molde_id=str(dados.get("molde") or "original"),
                    preset_tecido=str(dados.get("presetTecido") or "liso_acetinado"),
                    cor_primaria=str(dados.get("corPrimaria") or "#1c1828"),
                    cor_secundaria=str(dados.get("corSecundaria") or "#141824"),
                    brilho=float(dados.get("brilho", 1.0)),
                    contraste=float(dados.get("contraste", 1.0)),
                    opacidade=float(dados.get("opacidade", 1.0)),
                    preservar_dobras=float(dados.get("preservarDobras", 0.65)),
                    imagem_custom_b64=dados.get("imagemCustomB64"),
                    prompt_ia=dados.get("promptIa"),
                    modo_pele_limpa=bool(dados.get("modoPeleLimpa", False)),
                )
                _enviar_json(self, res_proc, 200)
                return
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": f"processar textura: {exc}"}, 400)
                return

        elif rota == "/api/vrm/injetar":
            try:
                import vrm_texturas as _vt
                res_inj = _vt.reinjetar_textura_no_vrm(
                    modelo=str(dados.get("modelo") or "raven_oficial.vrm"),
                    indice_imagem=int(dados.get("imageIndex", 17)),
                    usar_preview=bool(dados.get("usarPreview", True)),
                    png_b64=dados.get("pngB64"),
                    restaurar_original=bool(dados.get("restaurarOriginal", False)),
                )
                _enviar_json(self, res_inj, 200)
                return
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": f"injetar textura: {exc}"}, 400)
                return

        elif rota in ("/api/vrm/fundos", "/api/vrm/fundos/"):
            try:
                import vrm_texturas as _vt
                res_fundo = _vt.salvar_fundo_casa(
                    nome=str(dados.get("nome") or "cenario"),
                    imagem_b64=str(dados.get("imagemB64") or ""),
                    alvo_hora=dados.get("alvoHora"),
                )
                _enviar_json(self, res_fundo, 200)
                return
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": f"salvar fundo: {exc}"}, 400)
                return

        elif rota in ("/api/vrm/fundos/config", "/api/vrm/fundos/config/"):
            try:
                import vrm_texturas as _vt
                res_cfg = _vt.salvar_config_fundos(dados.get("config", {}))
                _enviar_json(self, res_cfg, 200)
                return
            except Exception as exc:
                _enviar_json(self, {"ok": False, "error": f"salvar config fundos: {exc}"}, 400)
                return

        self.send_error(400, "Dados invalidos ou rota nao suportada")

    def _sse(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "keep-alive")
        self.end_headers()

        # O OBSERVADOR VIVE ENQUANTO A LIGACAO VIVER: ==a vida vem do FIO, nao do
        # timer do browser.== O iOS congela os timers da aba adormecida (por isso
        # o iPad «morria» aos 30 s), mas o servidor continua a ver o socket — e e'
        # o SERVIDOR que bate o coracao, imune a esse congelamento.
        obs_id, obs_host, _ = self._observador_do_pedido()
        REDE.observar(obs_id, "", {"host": obs_host})

        q = HUB.entrar()
        try:
            # Estado inicial (o rosto ja acorda com a ultima expressao). ==O
            # `tipo` vem POR CIMA: com o spread ao contrario, o `tipo:"fala"` do
            # ultimo evento sobrepunha-se e CADA ligacao SSE reenviava a ultima
            # fala como se fosse nova — e a consola acrescentava-a OUTRA VEZ
            # (a fala repetida no fio).== Aqui o inicial e' um inicial, sempre.
            self._enviar({**HUB.ultimo, "tipo": "estado_inicial"})
            ultimo_ping = time.time()
            while True:
                try:
                    evento = q.get(timeout=1.0)
                    self._enviar(evento)
                except Empty:
                    pass
                if time.time() - ultimo_ping > 15:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
                    ultimo_ping = time.time()
                    # O fio alimenta o observador: enquanto a consola estiver
                    # ligada, ele nao se perde — mesmo com o ecra do iPad apagado.
                    if not REDE.pulsar(obs_id):
                        REDE.observar(obs_id, "", {"host": obs_host})
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            HUB.sair(q)

    def _enviar(self, evento: dict) -> None:
        dados = json.dumps(evento, ensure_ascii=False)
        self.wfile.write(f"data: {dados}\n\n".encode("utf-8"))
        self.wfile.flush()


def _aquecer_motor() -> None:
    """==A CAIXA DE FERRAMENTAS ABRE-SE AO ARRANCAR, NAO NO PRIMEIRO PEDIDO.==

    Importar `vrm_texturas` (e o PIL que ele arrasta) custa ~1,8 s; varrer o
    Palacio para o grafo, ~1,3 s; o gateway OmniRoute desligado, ate' 0,6 s. Feito
    a frio *dentro* do handler, o processo unico do hub fica parado e a consola
    parece lenta a aparecer — o corpo chegava primeiro do que tudo o resto.
    Feito aqui, num fio proprio, quando a consola pergunta a resposta ja' esta'
    pronta. Falha em silencio: aquecer nunca pode impedir o hub de servir.
    """
    try:
        import vrm_texturas  # noqa: F401  (carrega PIL e o leitor de GLB)
    except Exception:
        pass
    try:
        _ler_grafo()  # enche o cache com a assinatura de agora
    except Exception:
        pass
    try:
        _saude_omniroute()  # deixa o «OmniRoute off» ja' decidido
    except Exception:
        pass


def main() -> None:
    ap = argparse.ArgumentParser(description="Visor da Raven")
    ap.add_argument("--porta", type=int, default=8770)
    ap.add_argument("--host", default="127.0.0.1",
                    help="127.0.0.1 (local) ou 0.0.0.0 (LAN — exige o token da rede)")
    ap.add_argument("--abrir", action="store_true", help="abre o navegador")
    ap.add_argument("--outbox", action="store_true",
                    help="tambem espelha o outbox do jogo (ponte)")
    ap.add_argument("--canal", default="",
                    help="canal alternativo (testes isolados)")
    args = ap.parse_args()

    global CANAL_ATIVO
    if args.canal:
        CANAL_ATIVO = Path(args.canal).expanduser().resolve()

    print("=" * 62)
    print("  VISOR DA RAVEN — rosto fora do jogo")
    print("=" * 62)
    print(f"  projeto   : {PROJECT_NAME}")
    print(f"  canal TUI : {CANAL_ATIVO}")
    if args.outbox:
        print(f"  outbox    : {OUTBOX_DIR}")
    print(f"  servidor  : http://{args.host}:{args.porta}/")
    print("  (Ctrl+C para encerrar)")
    print("=" * 62)

    threading.Thread(target=watcher_canal, daemon=True).start()
    threading.Thread(target=watcher_fala_parcial, daemon=True).start()
    threading.Thread(target=watcher_pensamento, daemon=True).start()
    threading.Thread(target=watcher_atividade, daemon=True).start()
    threading.Thread(target=watcher_memoria, daemon=True).start()
    threading.Thread(target=bater_coracao_proprio, daemon=True).start()
    # ==ANTES DO PRIMEIRO PEDIDO:== aquece os imports e o grafo num fio a parte.
    threading.Thread(target=_aquecer_motor, daemon=True).start()
    if args.outbox:
        threading.Thread(target=watcher_outbox, daemon=True).start()

    class HubServer(ThreadingHTTPServer):
        daemon_threads = True
        # ==A FILA DE ENTRADA NAO PODE TER 5 LUGARES.== A consola faz polling de
        # varios canais ao mesmo tempo (stats, provider, sessoes, fio, inbox) por
        # cima do proxy do Vite. Com o valor de omissao (5), um pico enche a fila
        # do `listen()` e o Windows RECUSA a ligacao — o proxy traduz isso em 502
        # e a consola parece "offline" sem o hub ter morrido. A fila e' barata;
        # 256 lugares cobrem todos os observadores de uma estacao ocupada.
        request_queue_size = 256

        def handle_error(self, request, client_address):
            exc_type = sys.exc_info()[0]
            if exc_type in (ConnectionResetError, ConnectionAbortedError, BrokenPipeError, TimeoutError):
                return
            super().handle_error(request, client_address)

    httpd = HubServer((args.host, args.porta), Handler)
    print(
        f"[boot] servico=hub pid={os.getpid()} porta={args.porta} "
        f"versao={atendimento_api.__version__} "
        f"hora={time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}",
        flush=True,
    )
    if args.abrir:
        threading.Timer(1.0, lambda: webbrowser.open(
            f"http://127.0.0.1:{args.porta}/")).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[visor] encerrado.")
    except Exception as exc:
        import traceback
        print(f"\n[visor] ERRO NO SERVIDOR: {exc}", file=sys.stderr, flush=True)
        traceback.print_exc()
    finally:
        print(
            f"[shutdown] servico=hub pid={os.getpid()} porta={args.porta} "
            f"hora={time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}",
            flush=True,
        )
        httpd.server_close()


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
        sys.stderr.reconfigure(encoding="utf-8", line_buffering=True)
    except (AttributeError, ValueError):
        pass
    main()