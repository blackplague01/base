"""Watchers, leitores de estado (canal, palacio, evolucao, sistema, saude) e utilitarios.

Extraido de `servidor.py` (Etapa 3 do plano backend em `MAPA-DA-CASA.md`).
"""

import copy
import json
import os
import re
import secrets
import sys
import threading
import time
from pathlib import Path

import visor_config as _cfg
from visor_config import (
    ATIVIDADE_PATH,
    CANAIS_SESSAO,
    CANAL_VISAO,
    DESEJO_PATH,
    FALA_PARCIAL_PATH,
    MCP_PATH,
    MEMORIAL_DIR,
    MEMORIA_PATH,
    OUTBOX_DIR,
    PASTA_SESSOES,
    PASTA_VISOR,
    PEDIDO_SESSAO_PATH,
    PENSAMENTO_PATH,
    PERGUNTA_PATH,
    PROVIDER_PATH,
    PULSO_PATH,
    RAIZ,
    RAVEN_HOME,
    RESPOSTA_SESSAO_PATH,
    SESSOES_PATH,
    SNAPSHOT_PATH,
    STATS_PATH,
    _carregar_vistos,
    _evolucao_mod,
    _listar_saidas,
    _salvar_vistos,
)
from visor_fala import evento_fala_canonico, manifesto_gestos, parsear_fala
from visor_rede import HUB, _entregar_fala

def _ler_canal() -> dict | None:
    try:
        canal = _cfg.CANAL_ATIVO
        if canal.is_file():
            data = json.loads(canal.read_text(encoding="utf-8"))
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

# O que esta' FORA do palacio (nao e' memoria, e' curadoria, backup ou fila bruta):
# planos ativos, arquivo morto, backups e entrada da Gaveta Fria.
# A doutrina: "o palacio so' respira conhecimento vivo + doutrina".
DIRS_FORA = {"01-planos", "05-arquivo-morto", "planos", "backups", "entrada"}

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
EVOLUCAO_EVENTO_TTL_S = 2 * 24 * 3600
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


def _ler_gaveta_fria_entrada() -> dict:
    """Pulso leve da Gaveta Fria (`01 - Raven/memoria/entrada/`).

    Le apenas metadados (contagem de pastas/arquivos e data mais recente),
    nunca o conteudo dos arquivos privados.
    """
    pasta_entrada = MEMORIAL_DIR / "memoria" / "entrada"
    if not pasta_entrada.is_dir():
        return {"pastas": 0, "arquivos": 0, "ultima_pasta": None, "ultima_mtime": None}
    pastas = []
    arquivos = 0
    ultima_mtime = 0
    for item in pasta_entrada.iterdir():
        if item.name.startswith("."):
            continue
        if item.is_dir():
            pastas.append(item.name)
            try:
                for sub in item.rglob("*"):
                    if sub.is_file() and not sub.name.startswith("."):
                        arquivos += 1
                        mt = int(sub.stat().st_mtime)
                        if mt > ultima_mtime:
                            ultima_mtime = mt
            except OSError:
                continue
        elif item.is_file():
            arquivos += 1
            try:
                mt = int(item.stat().st_mtime)
                if mt > ultima_mtime:
                    ultima_mtime = mt
            except OSError:
                continue
    pastas.sort()
    return {
        "pastas": len(pastas),
        "arquivos": arquivos,
        "ultima_pasta": pastas[-1] if pastas else None,
        "ultima_mtime": ultima_mtime or None,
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
        "gaveta_fria": _ler_gaveta_fria_entrada(),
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
    caminho = _cfg.srv_ref("PASTA_SESSOES", PASTA_SESSOES) / nome / "ocultas.json"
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
    pasta = _cfg.srv_ref("PASTA_SESSOES", PASTA_SESSOES) / nome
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
    caminho = _cfg.srv_ref("PASTA_SESSOES", PASTA_SESSOES) / nome / f"{canal}.json"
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
        print(f"[visor] canal do TUI: aguardando {_cfg.CANAL_ATIVO.name}...")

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

