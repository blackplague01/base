"""Micro-Gateway HTTP blindado da Ponte Mercúrio (Meta Muse) <-> Raven.

Escuta estritamente em loopback (`127.0.0.1:8776`) atrás do Tailscale Funnel
(`https://blackplague.tail05a46b.ts.net/muse`), completamente isolado do Hub
principal (`:8770`) para garantir:

1. Zero exposição de `/api/comando`, `/api/rede/shell` ou `/admin/mordomo`.
2. Autenticação obrigatória por `Authorization: Bearer <MUSE_TOKEN>` (ou
   `X-Muse-Token`) em 100% das rotas de negócio — sem exceção para `127.0.0.1`.
3. Princípio do menor privilégio: leitura de status/fila/agenda, upsert
   idempotente de leads sem duplicar (`@instagram` / `whats`), registo na
   timeline e preparação de rascunhos dos 2 Atos. Rotas `DELETE` são bloqueadas
   por design (`403 Forbidden`).
4. Auditoria append-only sem PII em `04 - Estacao/visor/muse_auditoria.log`.
5. Suporte híbrido: servidor HTTP + modo CLI `--ingerir-drive` (drop-and-burn
   de `I:\\Meu Drive\\mercurio\\03 - Atendimento\\leads_entrada.json`).
"""

from __future__ import annotations

import argparse
import base64
import collections
import csv
import hashlib
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
import urllib.error
import urllib.request
from urllib.parse import parse_qs, quote, urlparse

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import __version__, api, chamados_higiene, chamados_store, clientes as clientes_mod, db, interacoes as interacoes_mod, passes, ponte_crm, ponte_openapi
else:
    from . import __version__, api, chamados_higiene, chamados_store, clientes as clientes_mod, db, interacoes as interacoes_mod, passes, ponte_crm, ponte_openapi

PASTA_ATENDIMENTO = Path(__file__).resolve().parent
PASTA_VISOR = PASTA_ATENDIMENTO.parent
TOKEN_PATH_PADRAO = PASTA_ATENDIMENTO / "muse_token.txt"
GEMINI_KEY_PATH = PASTA_ATENDIMENTO / "gemini_key.txt"
AUDITORIA_PATH_PADRAO = PASTA_VISOR / "muse_auditoria.log"
CHAMADOS_PATH_PADRAO = chamados_store.CHAMADOS_PATH_PADRAO
CHAMADOS_FOTOS_PADRAO = chamados_store.CHAMADOS_FOTOS_PADRAO
MESA_LOCAL_PADRAO = PASTA_VISOR / "mesa_debate.md"
DRIVE_MERCURIO_PADRAO = Path(r"I:\Meu Drive\mercurio")
ARTE_DESKTOP_PADRAO = Path(r"C:\Users\marcu\Desktop\todos_desenhos_transparentes")


def _pastas_artes_debug(pasta_drive: Path) -> dict[str, tuple[str, Path]]:
    pub = pasta_drive / "02 - Mercurio para Raven" / "publicacoes"
    return {
        "acervo": ("Acervo PNG", ARTE_DESKTOP_PADRAO),
        "previas": ("Prévias JPG", pub / "catalogo-completo-1-1-62"),
        "flash": ("Composições flash reais", pub / "composicoes-flash-reais-2026-12-11-31"),
        "curadoria": ("Curadoria", pub / "curadoria-catalogo-2026-12-10"),
        "recortes": ("Recortes do PDF", Path.home() / "Downloads" / "acervo-62-pngs"),
        "posts": ("Storys e posts", CHAMADOS_FOTOS_PADRAO),
        "fundos": ("Fundos e texturas", CHAMADOS_FOTOS_PADRAO / "fundos"),
    }
PORTA_PADRAO = 8776
PUBLIC_BASE_URL_PADRAO = "https://blackplague.tail05a46b.ts.net/muse"

MAX_BODY_BYTES = 262_144  # 256 KB
MAX_ADMIN_BODY_BYTES = 20_000_000  # 20 MB de corpo (base64) para upload de imagem no painel local
RATE_LIMIT_JANELA_S = 60.0
RATE_LIMIT_MAX_REQ = 120

_SITUACOES_PROTEGIDAS = ponte_crm._SITUACOES_PROTEGIDAS
_CATEGORIAS_HISTORICAS = ponte_crm._CATEGORIAS_HISTORICAS
_CATEGORIA_ALIASES = ponte_crm._CATEGORIA_ALIASES
_SITUACAO_ALIASES = ponte_crm._SITUACAO_ALIASES

PRIORIDADES_CHAMADO = chamados_store.PRIORIDADES_CHAMADO
CATEGORIAS_CHAMADO = chamados_store.CATEGORIAS_CHAMADO
_PESO_PRIORIDADE = chamados_store.PESO_PRIORIDADE
_EXTS_FOTO = chamados_store.EXTS_FOTO

_AUDIT_LOCK = threading.Lock()
_RATE_LOCK = threading.Lock()
_RATE_HIST: collections.deque[float] = collections.deque()

normalizar_instagram = ponte_crm.normalizar_instagram
normalizar_whats = ponte_crm.normalizar_whats
_chave_whats = ponte_crm._chave_whats


def ler_ou_criar_token(caminho: Path = TOKEN_PATH_PADRAO) -> str:
    """Lê `MUSE_TOKEN` do ambiente ou do ficheiro local (criando-o se faltar)."""
    env_tok = os.environ.get("MUSE_TOKEN", "").strip()
    if env_tok:
        return env_tok
    try:
        existente = caminho.read_text(encoding="utf-8").strip()
        if len(existente) >= 24:
            return existente
    except OSError:
        pass
    novo = secrets.token_urlsafe(32)
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(novo + "\n", encoding="utf-8")
    return novo


def extrair_token_headers(headers: Any) -> str:
    """Extrai token tolerando variações de conectores (Bearer, raw, Basic, X-Api-Key)."""
    auth = str(headers.get("Authorization") or "").strip()
    if auth:
        # Tolera "Bearer <tok>" ou colagem dupla "Bearer Bearer <tok>"
        while auth.lower().startswith("bearer "):
            auth = auth[7:].strip()
        if auth.lower().startswith("basic "):
            b64 = auth[6:].strip()
            try:
                dec = base64.b64decode(b64).decode("utf-8", errors="ignore")
                user, _, pwd = dec.partition(":")
                candidato = (pwd.strip() or user.strip())
                if candidato:
                    return candidato
            except Exception:  # noqa: BLE001
                pass
        elif auth and " " not in auth:
            return auth

    for cabecalho in ("X-Muse-Token", "X-Panel-Token", "X-Api-Key", "Api-Key", "X-Auth-Token"):
        candidato = str(headers.get(cabecalho) or "").strip()
        while candidato.lower().startswith("bearer "):
            candidato = candidato[7:].strip()
        if candidato:
            return candidato
    return ""


def diagnostico_auth_headers(headers: Any) -> str:
    """Resumo seguro do formato de auth recebido (NUNCA expõe o segredo)."""
    partes: list[str] = []
    auth = str(headers.get("Authorization") or "").strip()
    if auth:
        esquema = auth.split(" ", 1)[0].lower() if " " in auth else "raw"
        partes.append(f"Authorization({esquema},len={len(auth)})")
    for cab in ("X-Muse-Token", "X-Panel-Token", "X-Api-Key", "Api-Key", "X-Auth-Token"):
        val = str(headers.get(cab) or "").strip()
        if val:
            partes.append(f"{cab}(len={len(val)})")
    return ",".join(partes) if partes else "sem_header_auth"


def autenticado(headers: Any, token_esperado: str) -> bool:
    if not token_esperado:
        return False
    recebido = extrair_token_headers(headers)
    if not recebido:
        return False
    return secrets.compare_digest(recebido, token_esperado)


ROTAS_GET_AUTENTICADAS = frozenset(
    {
        "/status",
        "/clientes",
        "/clientes/blocos",
        "/cliente/interacoes",
        "/cliente/publicacoes",
        "/agenda",
        "/chamados",
        "/mesa",
        "/entregas",
        "/pauta-agenda",
        "/index",
    }
)


def normalizar_rota(path_bruto: str) -> str:
    """Aceita `/muse/...`, `/muse/api/atendimento/...` ou `/api/atendimento/...`."""
    rota = urlparse(path_bruto).path or "/"
    if rota == "/muse":
        rota = "/"
    elif rota.startswith("/muse/"):
        rota = rota[len("/muse"):]
    if rota == "/api/atendimento":
        rota = "/"
    elif rota.startswith("/api/atendimento/"):
        rota = rota[len("/api/atendimento"):]
    if len(rota) > 1 and rota.endswith("/"):
        rota = rota.rstrip("/")
    return rota


def _verificar_rate_limit() -> bool:
    agora = time.monotonic()
    with _RATE_LOCK:
        while _RATE_HIST and (agora - _RATE_HIST[0]) > RATE_LIMIT_JANELA_S:
            _RATE_HIST.popleft()
        if len(_RATE_HIST) >= RATE_LIMIT_MAX_REQ:
            return False
        _RATE_HIST.append(agora)
        return True


def _auditar(
    caminho_log: Path,
    *,
    metodo: str,
    rota: str,
    status_http: int,
    origem_ip: str,
    detalhe: str = "",
) -> None:
    """Regista evento sem expor PII nem tokens."""
    evento = {
        "quando": db.iso(),
        "metodo": metodo,
        "rota": rota,
        "status": status_http,
        "ip": origem_ip,
        "detalhe": detalhe[:200],
    }
    linha = json.dumps(evento, ensure_ascii=False) + "\n"
    try:
        caminho_log.parent.mkdir(parents=True, exist_ok=True)
        with _AUDIT_LOCK:
            with caminho_log.open("a", encoding="utf-8") as fp:
                fp.write(linha)
    except OSError:
        pass


def estado_drive(caminho: Path | None = None) -> dict[str, Any]:
    """Diz, sem adivinhar, se a pasta-ponte do Drive existe nesta máquina.

    O Mercúrio afirma «sincronizado» do lado dele; do lado da Estação a
    verdade é esta — e sem `montado: True` nenhuma sincronização é real.
    """
    alvo = caminho or DRIVE_MERCURIO_PADRAO
    montado = alvo.is_dir()
    return {
        "montado": montado,
        "caminho": str(alvo),
        "motivo": ""
        if montado
        else "pasta-ponte inacessivel nesta maquina (I: nao montado)",
        "leads_entrada": (
            (alvo / "03 - Atendimento" / "leads_entrada.json").is_file()
            if montado
            else False
        ),
    }


# --------------------------------------------------------- operações Mercúrio

_procurar_existente = ponte_crm._procurar_existente
_buscar_candidatos_ambiguos = ponte_crm._buscar_candidatos_ambiguos
clientes_filtrados = ponte_crm.clientes_filtrados
lead_upsert = ponte_crm.lead_upsert
leads_lote = ponte_crm.leads_lote
palacio_item_mercurio = ponte_crm.palacio_item_mercurio
palacio_update_mercurio = ponte_crm.palacio_update_mercurio


def _gravar_caixa_chamados(dados: dict[str, Any], caminho: Path | None = None) -> None:
    alvo = caminho or CHAMADOS_PATH_PADRAO
    alvo.parent.mkdir(parents=True, exist_ok=True)
    alvo.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if alvo.resolve() == CHAMADOS_PATH_PADRAO.resolve():
        _espelhar_chamados_no_drive(dados)


def _ler_caixa_chamados(caminho: Path | None = None, *, aplicar_higiene: bool = True) -> dict[str, Any]:
    return chamados_store.ler_caixa_chamados(
        caminho or CHAMADOS_PATH_PADRAO,
        aplicar_higiene=aplicar_higiene,
        ao_gravar=_gravar_caixa_chamados,
    )


_normalizar_prioridade = chamados_store.normalizar_prioridade
_normalizar_categoria = chamados_store.normalizar_categoria
_prioridade_efetiva = chamados_store.prioridade_efetiva
_eh_urgente_real = chamados_store.eh_urgente_real
_eh_prioritario_aberto = chamados_store.eh_prioritario_aberto
_ordenar_chamados = chamados_store.ordenar_chamados


def _espelhar_chamados_no_drive(
    caixa: dict[str, Any],
    pasta_drive: Path | None = None,
) -> None:
    """Mantém `00 - Ponte/QUADRO_VIVO_CHAMADOS.md` sincronizado automaticamente."""
    pasta_drive = pasta_drive or DRIVE_MERCURIO_PADRAO
    try:
        if not pasta_drive.is_dir():
            return
        msgs = _ordenar_chamados(caixa.get("mensagens", []))
        urgentes = [m for m in msgs if _eh_prioritario_aberto(m)]
        linhas = [
            "# Quadro Vivo de Chamados — Raven <-> Mercúrio",
            f"Atualizado automaticamente pela Estação em `{db.iso()}`.",
            "",
            "> Toda mensagem emitida no painel **Mercúrio** do Atendimento ou respondida via `POST /muse/chamados/responder` fica espelhada aqui (sem PII).",
            "",
        ]
        if urgentes:
            linhas.append(f"## ALERTAS URGENTES / PRIORIDADE ABERTOS ({len(urgentes)})")
            for u in urgentes:
                acao = f" | **Ação requerida:** {u['acao_requerida']}" if u.get("acao_requerida") else ""
                prazo = f" | **Prazo:** {u['prazo_em']}" if u.get("prazo_em") else ""
                linhas.append(
                    f"- **[{u['prioridade'].upper()}]** `{u['id']}` ({u.get('de')} -> {u.get('para')}) · "
                    f"**{u.get('assunto')}** (`{u['categoria']}`){acao}{prazo}"
                )
            linhas.extend(["", "---", ""])

        for m in msgs[:30]:
            prio_tag = f"[{m['prioridade'].upper()}] " if m["prioridade"] != "normal" else ""
            estado_tag = "RESOLVIDO" if m.get("resolvido") else "ABERTO"
            status_leitura = ""
            if m.get("para") == "Mercurio":
                status_leitura = (
                    f" · Lido em `{m.get('lido_em')}`"
                    if m.get("lido_por_mercurio")
                    else " · **AGUARDANDO LEITURA DO MERCÚRIO**"
                )
            linhas.append(
                f"## {prio_tag}[{m.get('quando', '')}] {m.get('de', '?')} -> {m.get('para', '?')} "
                f"({estado_tag}){status_leitura}"
            )
            linhas.append(
                f"- **ID:** `{m.get('id', '')}` | **Prioridade:** `{m['prioridade']}` | "
                f"**Categoria:** `{m['categoria']}` | **Assunto:** {m.get('assunto', '')}"
            )
            if m.get("acao_requerida"):
                linhas.append(f"- **Ação requerida:** {m['acao_requerida']}")
            if m.get("prazo_em"):
                linhas.append(f"- **Prazo:** `{m['prazo_em']}`")
            if m.get("em_resposta_a"):
                linhas.append(f"- **Em resposta a:** `{m.get('em_resposta_a')}`")
            linhas.append("")
            linhas.append(str(m.get("mensagem", "")))
            linhas.append("")
            linhas.append("---")
            linhas.append("")

        alvo_quadro = pasta_drive / "00 - Ponte" / "QUADRO_VIVO_CHAMADOS.md"
        alvo_quadro.parent.mkdir(parents=True, exist_ok=True)
        alvo_quadro.write_text("\n".join(linhas), encoding="utf-8")

        ultimos_raven = [m for m in caixa.get("mensagens", []) if m.get("de") == "Raven"]
        if ultimos_raven:
            u = ultimos_raven[-1]
            prio_u = _prioridade_efetiva(u).upper()
            acao_u = f"**Ação requerida:** {u.get('acao_requerida')}  \n" if u.get("acao_requerida") else ""
            alvo_ult = pasta_drive / "01 - Raven para Mercurio" / "ultimo-chamado-raven.md"
            alvo_ult.parent.mkdir(parents=True, exist_ok=True)
            alvo_ult.write_text(
                f"# Último Chamado da Raven (`{u.get('id')}`) [{prio_u}]\n"
                f"**Quando:** `{u.get('quando')}`  \n"
                f"**Prioridade:** `{prio_u}` | **Categoria:** `{_normalizar_categoria(u.get('categoria'))}`  \n"
                f"{acao_u}"
                f"**Assunto:** {u.get('assunto')}\n\n"
                f"{u.get('mensagem')}\n\n"
                f"---\n"
                f"Para responder direto na interface visual da Estação: `POST https://blackplague.tail05a46b.ts.net/muse/chamados/responder` "
                f"com `{{\"em_resposta_a\": \"{u.get('id')}\", \"prioridade\": \"normal|alta|urgente\", \"acao_requerida\": \"...\", \"assunto\": \"...\", \"mensagem\": \"...\"}}`.\n",
                encoding="utf-8",
            )

        _espelhar_index_operacional_drive(caixa, pasta_drive)
    except OSError:
        pass


_VERBOS_DE_ESPERA = (
    "aguardar", "esperar", "acompanhar", "monitorar", "observar",
    "manter", "ficar atento", "sem ação", "sem acao", "nenhuma ação",
)


def _acao_e_espera(acao: str) -> bool:
    """Verbo de espera não é ação: quem espera não tem pendência, tem uma condição."""
    texto = str(acao or "").strip().lower()
    return any(texto.startswith(v) for v in _VERBOS_DE_ESPERA)


def _eh_pendencia_acionavel(m: dict[str, Any]) -> bool:
    """Aberto que exige ação real (não é só informativo/observado)."""
    acao = str(m.get("acao_requerida") or "").strip()
    urgente = _prioridade_efetiva(m) in {"alta", "urgente"}
    categoria = _normalizar_categoria(m.get("categoria"))
    if acao and not (_acao_e_espera(acao) and not urgente and categoria not in {"aprovacao", "incidente", "lead_quente"}):
        return True
    if urgente:
        return True
    if categoria in {"aprovacao", "incidente", "lead_quente"}:
        return True
    return False


def _classificar_obrigacoes_abertas(caixa: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    """Separa chamados nao resolvidos por responsavel. 'pendencias' = acionaveis; informativos contam separado."""
    abertos = [m for m in _ordenar_chamados(caixa.get("mensagens", [])) if not m.get("resolvido")]
    grupos: dict[str, list[dict[str, Any]]] = {
        "mercurio": [], "raven": [], "marcus": [],
        "mercurio_informativos": [], "raven_informativos": [],
    }
    for m in abertos:
        cat = _normalizar_categoria(m.get("categoria"))
        acao_low = str(m.get("acao_requerida") or "").lower()
        assunto_low = str(m.get("assunto") or "").lower()
        item_resumo = {
            "id": m.get("id", ""),
            "quando": m.get("quando", ""),
            "de": m.get("de", ""),
            "para": m.get("para", ""),
            "prioridade": _prioridade_efetiva(m),
            "categoria": cat,
            "assunto": m.get("assunto", ""),
            "acao_requerida": m.get("acao_requerida", ""),
            "lido_por_mercurio": bool(m.get("lido_por_mercurio")),
            "acionavel": _eh_pendencia_acionavel(m),
        }
        acionavel = item_resumo["acionavel"]
        if cat == "aprovacao" or any(
            p in f"{acao_low} {assunto_low}"
            for p in ("aval do marcus", "aprova��o do marcus", "aprovacao do marcus", "decis�o do marcus")
        ):
            grupos["marcus"].append(item_resumo)
        if m.get("para") == "Mercurio":
            (grupos["mercurio"] if acionavel else grupos["mercurio_informativos"]).append(item_resumo)
        elif m.get("para") == "Raven" or m.get("de") == "Mercurio":
            (grupos["raven"] if acionavel else grupos["raven_informativos"]).append(item_resumo)
        else:
            (grupos["mercurio"] if acionavel else grupos["mercurio_informativos"]).append(item_resumo)
    return grupos


def _contar_entregas_arte_feitas() -> int:
    """Conta tarefas concluídas de publicação ou criação no banco local do Palácio."""
    try:
        with db.connect() as con:
            row = con.execute(
                "SELECT COUNT(*) AS n FROM palacio_itens WHERE feito = 1 AND tipo IN ('publicacao', 'criacao')"
            ).fetchone()
            return int(row["n"]) if row else 0
    except Exception:
        return 0


def _montar_placar_agentes(
    caixa: dict[str, Any],
    *,
    chamados_path: Path | None = None,
    st: dict[str, Any] | None = None,
) -> dict[str, Any]:
    hist_dir = (
        chamados_path.parent / "historico_chamados"
        if chamados_path is not None
        else chamados_higiene.HISTORICO_LOCAL_PADRAO
    )
    estado = st if st is not None else api.status()
    palacio_feitas = int((estado.get("palacio_hoje") or {}).get("feitas") or 0)
    return chamados_higiene.calcular_placar_agentes(
        caixa,
        historico_dir=hist_dir,
        palacio_feitas=palacio_feitas,
        entregas_arte_feitas=_contar_entregas_arte_feitas(),
    )


def index_operacional(
    *,
    chamados_path: Path | None = None,
    pasta_drive: Path | None = None,
    _caixa: dict[str, Any] | None = None,
    _st: dict[str, Any] | None = None,
    _pauta: dict[str, Any] | None = None,
    _mesa: dict[str, Any] | None = None,
    _placar: dict[str, Any] | None = None,
    _hoje_blocos: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Indice operacional unificado: chamados abertos e divisao de obrigacoes (Raven/Muse/Marcus)."""
    caixa = _caixa if _caixa is not None else _ler_caixa_chamados(chamados_path)
    grupos = _classificar_obrigacoes_abertas(caixa)
    st = _st if _st is not None else api.status()
    pauta = _pauta if _pauta is not None else pauta_agenda()
    mesa = _mesa if _mesa is not None else ler_mesa_debate(pasta_drive=pasta_drive)
    placar = _placar if _placar is not None else _montar_placar_agentes(caixa, chamados_path=chamados_path, st=st)
    pasta = pasta_drive or DRIVE_MERCURIO_PADRAO
    drive_ok = pasta.is_dir()
    lote_pend = (pasta / "03 - Atendimento" / "leads_entrada.json").is_file() if drive_ok else False
    urgentes = [
        m
        for m in _ordenar_chamados(caixa.get("mensagens", []))
        if _eh_urgente_real(m)
    ]
    prioritarios = [
        m
        for m in _ordenar_chamados(caixa.get("mensagens", []))
        if _eh_prioritario_aberto(m)
    ]
    hoje_blocos = _hoje_blocos if _hoje_blocos is not None else chamados_store.publicacoes_e_atividades_hoje(caixa)

    return {
        "ok": True,
        "atualizado_em": db.iso(),
        "regra_index": (
            "Ao iniciar turno ou tarefa, ler este indice (`placar_agentes` + `regras_gamificacao`) "
            "e comparar TODA resposta com o sistema ao vivo (`/muse/*` + MCP `palacio_ler`/`palacio_buscar`/`assets_listar`) "
            "conforme a skill, atuando com profissionalismo, sigilo (zero PII/token) e rigor artistico em "
            "`@artofblackplague` (Blackwork/Sketch/Dark Art, sem 'catalogo'/'promocao'/'Laia Flash', 62 PNGs/PDF oficial); "
            "tratar urgentes/alta abertos primeiro, agir no proprio dominio e marcar resolvido via POST /muse/chamados/resolver. "
            "Pendencia = chamado aberto com acao_requerida (ou alta/urgente/aprovacao/incidente); informativo sem acao nao conta como pendencia."
        ),
        "chamados_abertos_total": sum(
            1 for m in caixa.get("mensagens", []) if not m.get("resolvido")
        ),
        "urgentes_abertos": len(urgentes),
        "prioritarios_abertos": len(prioritarios),
        "placar_agentes": placar,
        "meta_do_turno": chamados_higiene.calcular_meta_do_turno(caixa, placar=placar),
        "publicacoes_hoje": hoje_blocos["publicacoes_hoje"],
        "publicacoes_mercurio": hoje_blocos["publicacoes_mercurio"],
        "atividades_hoje": hoje_blocos["atividades_hoje"],
        "divisao_obrigacoes": {
            "mercurio": {
                "pendencias_chamados": len(grupos["mercurio"]),
                "informativos_abertos": len(grupos["mercurio_informativos"]),
                "chamados": grupos["mercurio"],
                "modo_pauta": pauta.get("modo"),
                "leads_drive_pendentes": lote_pend,
            },
            "raven": {
                "pendencias_chamados": len(grupos["raven"]),
                "informativos_abertos": len(grupos["raven_informativos"]),
                "chamados": grupos["raven"],
                "palacio_atrasados": st.get("palacio_atrasados", 0),
            },
            "marcus": {
                "aprovacoes_pendentes": len(grupos["marcus"]),
                "chamados": grupos["marcus"],
                "vencidos": st.get("vencidos", 0),
                "a_agendar": st.get("a_agendar", 0),
                "retoques": st.get("retoques", 0),
            },
        },
        "mesa_atualizada_em": mesa.get("atualizado_em", ""),
        "drive_conectado": drive_ok,
    }


def _espelhar_index_operacional_drive(
    caixa: dict[str, Any],
    pasta_drive: Path | None = None,
) -> None:
    pasta = pasta_drive or DRIVE_MERCURIO_PADRAO
    if not pasta.is_dir():
        return
    grupos = _classificar_obrigacoes_abertas(caixa)
    placar = _montar_placar_agentes(caixa)
    pm = placar["mercurio"]
    pr = placar["raven"]
    total_abertos = sum(1 for m in caixa.get("mensagens", []) if not m.get("resolvido"))
    linhas = [
        "# Index Operacional — Chamados Abertos & Divisão de Obrigações",
        f"Atualizado automaticamente pela Estação em `{db.iso()}`.",
        "",
        "## Regra Obrigatória (Raven · Mercúrio · Marcus)",
        "1. Antes de agir, responder ou propor tarefas, ler `GET /muse/index` (ou este arquivo + `QUADRO_VIVO_CHAMADOS.md`) e **comparar TODA resposta com os dados reais do sistema** (`/muse/*` + MCP `palacio_ler`/`palacio_buscar`/`assets_listar`), conforme sua skill — nunca inventar números, prazos ou rankings.",
        "2. Atender chamados `urgente`/`alta` abertos primeiro e dividir obrigações por domínio:",
        "   - **Mercúrio (Muse):** Instagram `@artofblackplague`, triagem de DMs, lotes `/muse/leads/lote`, campanhas, pautas e propostas no Drive (nunca interface visual nem código Git).",
        "   - **Raven (Estação):** código React/Python, `atendimento.db`, painel `:8443`, Palácio `01 - Raven` e testes.",
        "   - **Marcus (Criador):** aprovar projetos, publicações, mensagens externas, agendamentos e `git push`.",
        "3. Quando concluir um chamado, atualizar `resolvido=true` (`POST /muse/chamados/resolver` ou botão no painel) para limpar a fila.",
        "",
        "## Gamificação & Critérios Obrigatórios (Mercúrio)",
        f"- **Placar atual:** Mercúrio `Nv.{pm['nivel']} {pm['titulo']}` ({pm['xp']} XP · {pm['concluidas']} concluídas · {pm.get('entregas_arte', 0)} artes/posts) | Raven `Nv.{pr['nivel']} {pr['titulo']}` ({pr['xp']} XP · {pr['concluidas']} concluídas)",
    ]
    for pilar in placar["regras_gamificacao"]["pilares"]:
        linhas.append(f"- **{pilar['titulo']} (peso {pilar['peso']}):** {pilar['regra']}")
    linhas.extend([
        "",
        f"## Resumo Atual ({total_abertos} chamado(s) em aberto)",
        f"- **Mercúrio:** {len(grupos['mercurio'])} chamado(s) em aberto",
        f"- **Raven:** {len(grupos['raven'])} chamado(s) em aberto",
        f"- **Marcus (aprovações):** {len(grupos['marcus'])} pendência(s)",
        "",
    ])
    for chave, titulo in (
        ("mercurio", "Obrigações abertas · Mercúrio"),
        ("raven", "Obrigações abertas · Raven"),
        ("marcus", "Pendências de aprovação · Marcus"),
    ):
        linhas.append(f"### {titulo} ({len(grupos[chave])})")
        if not grupos[chave]:
            linhas.append("- Nenhuma pendência aberta.")
        else:
            for item in grupos[chave]:
                acao = f" — Ação: {item['acao_requerida']}" if item.get("acao_requerida") else ""
                linhas.append(
                    f"- `[{item['prioridade'].upper()}]` `{item['id']}` **{item['assunto']}**{acao}"
                )
        linhas.append("")

    alvo_idx = pasta / "00 - Ponte" / "INDEX_OPERACIONAL.md"
    alvo_idx.parent.mkdir(parents=True, exist_ok=True)
    alvo_idx.write_text("\n".join(linhas), encoding="utf-8")


def ler_atendimento_token() -> str:
    """Lê `atendimento_token` de `visor/rede.json` para validar o painel visual."""
    try:
        d = json.loads((PASTA_VISOR / "rede.json").read_text(encoding="utf-8"))
        return str(d.get("atendimento_token") or "").strip()
    except (OSError, ValueError):
        return ""


def painel_admin_dados(
    *,
    auditoria_path: Path = AUDITORIA_PATH_PADRAO,
    chamados_path: Path = CHAMADOS_PATH_PADRAO,
    public_base_url: str = PUBLIC_BASE_URL_PADRAO,
) -> dict[str, Any]:
    """Snapshot completo da Ponte Mercúrio para a aba visual do Atendimento."""
    caixa = _ler_caixa_chamados(chamados_path)
    msgs = caixa.get("mensagens", [])
    pendentes_mercurio = sum(
        1 for m in msgs if m.get("para") == "Mercurio" and not m.get("lido_por_mercurio")
    )
    respostas_mercurio = sum(1 for m in msgs if m.get("de") == "Mercurio")

    eventos: list[dict[str, Any]] = []
    try:
        if auditoria_path.is_file():
            linhas = auditoria_path.read_text(encoding="utf-8", errors="replace").splitlines()
            for ln in linhas[-40:]:
                ln = ln.strip()
                if not ln:
                    continue
                try:
                    eventos.append(json.loads(ln))
                except ValueError:
                    continue
    except OSError:
        pass
    eventos.reverse()

    drive_ok = DRIVE_MERCURIO_PADRAO.is_dir()
    lote_pendente = (
        (DRIVE_MERCURIO_PADRAO / "03 - Atendimento" / "leads_entrada.json").is_file()
        if drive_ok
        else False
    )

    ultimo_contato_externo = next(
        (
            ev
            for ev in eventos
            if ev.get("ip") not in ("127.0.0.1", "::1", "local", "100.78.167.99")
        ),
        None,
    )

    mesa_info = ler_mesa_debate()
    st_info = api.status()
    pauta_info = pauta_agenda()
    entregas_bruto = (
        gerar_manifesto_entregas()
        if drive_ok
        else {"ok": True, "total_entregas": 0, "entregas": []}
    )
    entregas_topo = [
        e for e in (entregas_bruto.get("entregas") or [])
        if not str(e.get("nome") or "").startswith("todos_desenhos_transparentes/")
    ]
    entregas_info = {
        "ok": entregas_bruto.get("ok", True),
        "total_entregas": entregas_bruto.get("total_entregas", 0),
        "pngs_transparentes": sum(
            1 for e in (entregas_bruto.get("entregas") or [])
            if str(e.get("nome") or "").startswith("todos_desenhos_transparentes/")
        ),
        "entregas": entregas_topo,
    }
    ordenadas = _ordenar_chamados(msgs)
    urgentes_estritos = [m for m in ordenadas if _eh_urgente_real(m)]
    prioritarios_msgs = [m for m in ordenadas if _eh_prioritario_aberto(m)]
    # Radar por fio: uma entrada por raiz (a raiz representa a thread; respostas
    # continuam a vir de `mensagens`). Prioridade do cartao = maior entre as mensagens.
    _por_id = {m.get("id"): m for m in msgs if m.get("id")}

    def _raiz_de(m: dict[str, Any]) -> dict[str, Any]:
        vistos: set[str] = set()
        atual = m
        while atual is not None:
            pai = str(atual.get("em_resposta_a") or "")
            if not pai or pai in vistos or pai not in _por_id:
                return atual
            vistos.add(str(atual.get("id") or ""))
            atual = _por_id[pai]
        return m

    _threads: dict[str, dict[str, Any]] = {}
    for m in prioritarios_msgs:
        r = _raiz_de(m)
        rid = str(r.get("id") or "")
        slot = _threads.setdefault(rid, {"raiz": r, "membros": []})
        slot["membros"].append(m)
    urgentes_lista = []
    for slot in _threads.values():
        raiz = slot["raiz"]
        membros = slot["membros"]
        item = dict(raiz)
        if any(_eh_urgente_real(x) for x in membros):
            item["prioridade"] = "urgente"
        elif any(str(x.get("prioridade") or "").lower() == "alta" for x in membros):
            item["prioridade"] = "alta"
        item["_thread_msgs"] = len(membros)
        item["_thread_ultima"] = max(
            [str(raiz.get("quando") or "")]
            + [str(x.get("quando") or "") for x in membros]
        )
        urgentes_lista.append(item)
    urgentes_lista.sort(key=lambda x: x.get("_thread_ultima") or "", reverse=True)
    resolvidos_total = sum(1 for m in msgs if m.get("resolvido"))
    placar = _montar_placar_agentes(caixa, chamados_path=chamados_path, st=st_info)
    hoje_blocos = chamados_store.publicacoes_e_atividades_hoje(caixa)
    idx_completo = index_operacional(
        chamados_path=chamados_path,
        _caixa=caixa,
        _st=st_info,
        _pauta=pauta_info,
        _mesa=mesa_info,
        _placar=placar,
        _hoje_blocos=hoje_blocos,
    )
    # Remove chaves pesadas já expostas na raiz do /ponte-admin/painel (~14.9 KB duplicados/poll)
    _chaves_duplicadas_painel = {"placar_agentes", "publicacoes_hoje", "publicacoes_mercurio", "atividades_hoje"}
    idx_painel = {k: v for k, v in idx_completo.items() if k not in _chaves_duplicadas_painel}

    return {
        "ok": True,
        "funnel_url": public_base_url,
        "drive_conectado": drive_ok,
        "leads_drive_pendentes": lote_pendente,
        "pendentes_mercurio": pendentes_mercurio,
        "respostas_mercurio": respostas_mercurio,
        "resolvidos_total": resolvidos_total,
        "placar_agentes": placar,
        "meta_do_turno": chamados_higiene.calcular_meta_do_turno(caixa, placar=placar),
        "urgentes_abertos": len(urgentes_estritos),
        "prioritarios_abertos": len(prioritarios_msgs),
        "urgentes_lista": urgentes_lista[:100],
        "publicacoes_hoje": hoje_blocos["publicacoes_hoje"],
        "publicacoes_mercurio": hoje_blocos["publicacoes_mercurio"],
        "atividades_hoje": hoje_blocos["atividades_hoje"],
        "ultimo_contato_externo": ultimo_contato_externo,
        "mensagens": ordenadas[:120],
        "auditoria": eventos,
        "mesa": mesa_info,
        "pauta_agenda": pauta_info,
        "entregas": entregas_info,
        "debug_artes": debug_artes_dados(),
        "commits_recentes": _ultimos_commits_atendimento(),
        "index_operacional": idx_painel,
    }


def _identificar_autor_commit(autor_git: str, assunto: str) -> str:
    txt = f"{assunto} {autor_git}".lower()
    if "(raven" in txt or "por raven" in txt:
        return "Raven"
    if "(mercurio" in txt or "por mercurio" in txt:
        return "Mercúrio"
    if "atendimento:" in assunto.lower() or "feat(" in assunto.lower() or "fix(" in assunto.lower():
        return "Raven"
    return autor_git or "Marcus"


def _ultimos_commits_atendimento(limite: int = 8) -> dict[str, Any]:
    """Lê os últimos commits locais do módulo Atendimento (sem PII)."""
    raiz = PASTA_VISOR.parent.parent
    try:
        rem = subprocess.run(
            ["git", "-C", str(raiz), "remote"],
            capture_output=True,
            text=True,
            timeout=2,
            check=False,
        )
        remote_cfg = bool(rem.stdout.strip())
        branch_res = subprocess.run(
            ["git", "-C", str(raiz), "branch", "--show-current"],
            capture_output=True,
            text=True,
            timeout=2,
            check=False,
        )
        branch = branch_res.stdout.strip() or "master"
        res = subprocess.run(
            [
                "git",
                "-C",
                str(raiz),
                "log",
                f"-n{max(1, min(limite, 15))}",
                "--date=iso-strict",
                "--format=%x1e%h%x1f%an%x1f%ad%x1f%s",
                "--name-only",
                "--",
                "04 - Estacao/consola/atendimento",
                "04 - Estacao/visor/atendimento",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=3,
            check=False,
        )
        if res.returncode != 0:
            return {"ok": False, "branch": branch, "remote_configurado": remote_cfg, "itens": []}
        itens: list[dict[str, Any]] = []
        for bloco in res.stdout.split("\x1e"):
            bloco = bloco.strip()
            if not bloco:
                continue
            linhas = [ln.strip() for ln in bloco.splitlines() if ln.strip()]
            partes = linhas[0].split("\x1f")
            if len(partes) < 4:
                continue
            h, autor_git, quando, assunto = partes[0], partes[1], partes[2], partes[3]
            arquivos = [ln.rsplit("/", 1)[-1] for ln in linhas[1:]][:5]
            itens.append(
                {
                    "hash": h,
                    "autor": _identificar_autor_commit(autor_git, assunto),
                    "autor_git": autor_git,
                    "quando": quando,
                    "assunto": assunto,
                    "arquivos": arquivos,
                    "total_arquivos": len(linhas[1:]),
                }
            )
        return {"ok": True, "branch": branch, "remote_configurado": remote_cfg, "itens": itens}
    except Exception:  # noqa: BLE001
        return {"ok": False, "branch": "master", "remote_configurado": False, "itens": []}


def _mesa_padrao_texto() -> str:
    return (
        "# Mesa do Debate — Marcus, Raven & Mercúrio\n\n"
        "- **Foco atual:** Campanha Projetos Exclusivos · Condição Especial de Fim de Ano (40 DMs de 07/12).\n"
        "- **Pendência imediata:** Confirmar os `@instagram` reais faltantes dos 40 contatos para subir no Atendimento.\n"
        "- **Regra:** Zero PII pública; preços fechados (piso R$ 200/h só interno); sinal pago antes do esboço.\n"
    )


def _listar_historico_mesa(
    caminho_local: Path,
    pasta_drive: Path,
    limite: int = 20,
) -> tuple[list[dict[str, Any]], int]:
    """Lista snapshots em `historico_mesa` (local e Drive) sem expor o corpo inteiro."""
    mapa: dict[str, Path] = {}
    for pasta_hist in (
        caminho_local.parent / "historico_mesa",
        pasta_drive / "00 - Ponte" / "historico_mesa" if pasta_drive.is_dir() else None,
    ):
        if pasta_hist is None or not pasta_hist.is_dir():
            continue
        for arq in pasta_hist.glob("*.md"):
            mapa.setdefault(arq.name, arq)

    ordenados = sorted(
        mapa.values(),
        key=lambda p: (p.stat().st_mtime, p.name),
        reverse=True,
    )
    itens: list[dict[str, Any]] = []
    for arq in ordenados[:limite]:
        st = arq.stat()
        try:
            primeira = next(
                (ln.lstrip("# ").strip() for ln in arq.read_text(encoding="utf-8", errors="replace").splitlines() if ln.strip()),
                arq.stem,
            )
        except OSError:
            primeira = arq.stem
        itens.append(
            {
                "arquivo": arq.name,
                "atualizado_em": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(timespec="seconds"),
                "resumo": primeira[:120],
                "tamanho_bytes": st.st_size,
            }
        )
    return itens, len(ordenados)


def ler_mesa_debate(
    pasta_drive: Path | None = None,
    caminho_local: Path | None = None,
) -> dict[str, Any]:
    """Lê a Mesa do Debate (priorizando `00 - Ponte/MESA_DO_DEBATE.md` no Drive) e seu histórico."""
    pasta_drive = pasta_drive or DRIVE_MERCURIO_PADRAO
    caminho_local = caminho_local or MESA_LOCAL_PADRAO
    caminho_drive = pasta_drive / "00 - Ponte" / "MESA_DO_DEBATE.md"
    alvo_lido = None
    origem = "padrao"
    if pasta_drive.is_dir() and caminho_drive.is_file():
        alvo_lido = caminho_drive
        origem = "drive"
    elif caminho_local.is_file():
        alvo_lido = caminho_local
        origem = "local"

    if alvo_lido is not None:
        conteudo = alvo_lido.read_text(encoding="utf-8", errors="replace")
        atualizado_em = datetime.fromtimestamp(
            alvo_lido.stat().st_mtime, tz=timezone.utc
        ).isoformat(timespec="seconds")
    else:
        conteudo = _mesa_padrao_texto()
        atualizado_em = db.iso()
        salvar_mesa_debate(
            {"conteudo": conteudo, "autor": "Raven"},
            pasta_drive=pasta_drive,
            caminho_local=caminho_local,
        )

    historico, historico_total = _listar_historico_mesa(caminho_local, pasta_drive)
    return {
        "ok": True,
        "origem": origem,
        "drive_sincronizado": pasta_drive.is_dir() and caminho_drive.is_file(),
        "atualizado_em": atualizado_em,
        "conteudo": conteudo,
        "historico_total": historico_total,
        "historico": historico,
    }


def _registrar_snapshot_mesa(
    anterior: str,
    caminho_local: Path,
    pasta_drive: Path,
) -> str:
    primeira = next((ln.lstrip("# ").strip() for ln in anterior.splitlines() if ln.strip()), "mesa")
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", primeira.lower()).strip("-")[:36] or "mesa"
    snap_nome = f"mesa_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{slug}.md"
    hist_local = caminho_local.parent / "historico_mesa"
    hist_local.mkdir(parents=True, exist_ok=True)
    (hist_local / snap_nome).write_text(anterior, encoding="utf-8")
    if pasta_drive.is_dir():
        hist_drive = pasta_drive / "00 - Ponte" / "historico_mesa"
        hist_drive.mkdir(parents=True, exist_ok=True)
        (hist_drive / snap_nome).write_text(anterior, encoding="utf-8")
    return snap_nome


def salvar_mesa_debate(
    payload: dict[str, Any],
    *,
    pasta_drive: Path | None = None,
    caminho_local: Path | None = None,
) -> dict[str, Any]:
    """Grava ou acumula na Mesa do Debate preservando snapshot anterior e resolvidos."""
    pasta_drive = pasta_drive or DRIVE_MERCURIO_PADRAO
    caminho_local = caminho_local or MESA_LOCAL_PADRAO
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")

    autor = str(payload.get("autor") or "Marcus").strip()[:60] or "Marcus"
    modo = str(payload.get("modo") or "substituir").strip().lower()
    conteudo_bruto = str(payload.get("conteudo") or payload.get("texto") or payload.get("item") or "")
    if not conteudo_bruto.strip():
        raise ValueError("campo 'conteudo' nao pode ficar vazio")
    if len(conteudo_bruto) > 40_000:
        raise ValueError("conteudo excede limite de 40000 caracteres")

    anterior = ""
    caminho_drive = pasta_drive / "00 - Ponte" / "MESA_DO_DEBATE.md"
    if caminho_local.is_file():
        anterior = caminho_local.read_text(encoding="utf-8", errors="replace")
    elif pasta_drive.is_dir() and caminho_drive.is_file():
        anterior = caminho_drive.read_text(encoding="utf-8", errors="replace")

    if modo == "anexar" and anterior.strip():
        selo = datetime.now().strftime("%Y-%m-%d %H:%M")
        texto_final = f"{anterior.rstrip()}\n\n### [{selo}] {autor}\n{conteudo_bruto.strip()}\n"
    elif modo == "arquivar_resolvido":
        alvo_linha = conteudo_bruto.strip()
        selo = datetime.now().strftime("%Y-%m-%d %H:%M")
        entrada_arq = f"- [x] `{selo}` **{autor}** — {alvo_linha}\n"
        for pasta_hist in (
            caminho_local.parent / "historico_mesa",
            pasta_drive / "00 - Ponte" / "historico_mesa" if pasta_drive.is_dir() else None,
        ):
            if pasta_hist is None:
                continue
            pasta_hist.mkdir(parents=True, exist_ok=True)
            arq_res = pasta_hist / "mesa_resolvidos.md"
            prev_res = arq_res.read_text(encoding="utf-8", errors="replace") if arq_res.is_file() else "# Resolvidos da Mesa\n\n"
            arq_res.write_text(prev_res + entrada_arq, encoding="utf-8")
        if anterior.strip():
            linhas_filtradas = [ln for ln in anterior.splitlines() if alvo_linha.casefold() not in ln.casefold()]
            texto_final = "\n".join(linhas_filtradas).rstrip() + "\n"
        else:
            texto_final = anterior or _mesa_padrao_texto()
    else:
        texto_final = conteudo_bruto.rstrip() + "\n"

    caminho_local.parent.mkdir(parents=True, exist_ok=True)
    snapshot_anterior = ""
    if anterior.strip() and anterior != texto_final:
        snapshot_anterior = _registrar_snapshot_mesa(anterior, caminho_local, pasta_drive)

    caminho_local.write_text(texto_final, encoding="utf-8")

    sincronizado_drive = False
    arquivo_extra = ""
    nome_arq = Path(str(payload.get("arquivo") or "").strip()).name
    if nome_arq and not nome_arq.endswith(".md"):
        nome_arq = f"{nome_arq}.md"
    if pasta_drive.is_dir():
        caminho_drive.parent.mkdir(parents=True, exist_ok=True)
        caminho_drive.write_text(texto_final, encoding="utf-8")
        if nome_arq and nome_arq.lower() != "mesa_do_debate.md":
            extra_drive = pasta_drive / "02 - Mercurio para Raven" / "publicacoes" / nome_arq
            extra_drive.parent.mkdir(parents=True, exist_ok=True)
            extra_drive.write_text(texto_final, encoding="utf-8")
            arquivo_extra = str(extra_drive)
        sincronizado_drive = True

    historico, historico_total = _listar_historico_mesa(caminho_local, pasta_drive)
    return {
        "ok": True,
        "modo": modo,
        "snapshot_anterior": snapshot_anterior,
        "sincronizado_drive": sincronizado_drive,
        "arquivo_extra": arquivo_extra,
        "atualizado_em": db.iso(),
        "autor": autor,
        "conteudo": texto_final,
        "historico_total": historico_total,
        "historico": historico,
    }


def _hash_arquivo_entrega(arq: Path, tamanho: int) -> str:
    if tamanho > 20_000_000:
        return ""
    h = hashlib.sha256()
    with arq.open("rb") as fp:
        for bloco in iter(lambda: fp.read(65536), b""):
            h.update(bloco)
    return h.hexdigest()[:12]


def _numero_de_nome(nome: str) -> int | None:
    achado = re.match(r"^(\d+)", nome)
    return int(achado.group(1)) if achado else None


def _copiar_para_chamados_fotos(grupo: str, nome: str, numero: int | None) -> str:
    pastas = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO)
    base = pastas.get(grupo, (None, None))[1]
    fonte = (base / Path(nome).name) if base is not None and nome else None
    if fonte is None or not fonte.is_file():
        fonte = None
        for _rotulo, pasta in pastas.values():
            cand = pasta / Path(nome).name
            if cand.is_file():
                fonte = cand
                break
    if fonte is None:
        return ""
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    if fonte.parent.resolve() == CHAMADOS_FOTOS_PADRAO.resolve():
        return f"/ponte-admin/chamado/foto?arq={fonte.name}"
    prefixo = f"arte-{numero}-" if numero else "arte-"
    destino_nome = f"{prefixo}{seguro}{fonte.suffix.lower()}"
    destino = CHAMADOS_FOTOS_PADRAO / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    if not destino.exists() and fonte.resolve() != destino.resolve():
        shutil.copy2(fonte, destino)
    return f"/ponte-admin/chamado/foto?arq={destino_nome}"


def _garantir_tabelas_unidade(con) -> None:
    con.execute(
        "CREATE TABLE IF NOT EXISTS arte_unidades ("
        "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
        " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
        " atualizado_em TEXT NOT NULL DEFAULT '')"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
        "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
        " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
        " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
        " atualizado_em TEXT NOT NULL DEFAULT '')"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
        "id INTEGER PRIMARY KEY, palacio_id INTEGER NOT NULL, ordem INTEGER NOT NULL,"
        " arte_numero INTEGER, nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT '',"
        " papel TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')"
    )
    for tabela in ("arte_unidades", "arte_unidades_nome"):
        cols = {r[1] for r in con.execute(f"PRAGMA table_info({tabela})")}
        if "valor" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN valor REAL")
        if "finalidade" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN finalidade TEXT NOT NULL DEFAULT ''")
        if "agente" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN agente TEXT NOT NULL DEFAULT ''")
        if "correcao" not in cols:
            con.execute(f"ALTER TABLE {tabela} ADD COLUMN correcao TEXT NOT NULL DEFAULT ''")
        if "correcao_chamado_id" not in cols:
            con.execute(
                f"ALTER TABLE {tabela} ADD COLUMN correcao_chamado_id TEXT NOT NULL DEFAULT ''"
            )


def _vinculos_publicacao() -> dict[tuple[str, Any], list[dict[str, Any]]]:
    try:
        with db.connect() as con:
            _garantir_tabelas_unidade(con)
            rows = con.execute(
                "SELECT palacio_id, ordem, arte_numero, nome, papel"
                " FROM publicacao_imagens ORDER BY palacio_id, ordem"
            ).fetchall()
            pubs_vinc = {
                int(rp[0]): {
                    "dia": rp[1] or "",
                    "hora": rp[2] or "",
                    "formato": rp[3] or "",
                    "estado_post": rp[4] or "",
                    "feito": bool(rp[5]),
                    "texto": rp[6] or "",
                }
                for rp in con.execute(
                    "SELECT id, dia, hora, formato, estado_post, feito, texto FROM palacio_itens"
                ).fetchall()
            }
    except Exception:
        return {}
    vinculos: dict[tuple[str, Any], list[dict[str, Any]]] = {}
    for r in rows:
        entrada = {
            "palacio_id": int(r[0]),
            "ordem": int(r[1]),
            "papel": r[4] or "",
            "dia": "",
            "hora": "",
            "formato": "",
            "estado_post": "",
            "feito": False,
            "texto": "",
            **pubs_vinc.get(int(r[0]), {}),
        }
        if r[2] is not None:
            vinculos.setdefault(("numero", int(r[2])), []).append(entrada)
        if r[3]:
            vinculos.setdefault(("nome", str(r[3]).lower()), []).append(entrada)
    return vinculos


def _recompactar_publicacao(con, palacio_id: int) -> None:
    rows = con.execute(
        "SELECT id FROM publicacao_imagens WHERE palacio_id=? ORDER BY ordem, id",
        (palacio_id,),
    ).fetchall()
    for pos, r in enumerate(rows, start=1):
        con.execute("UPDATE publicacao_imagens SET ordem=? WHERE id=?", (pos, r[0]))


def _sincronizar_publicacao(con, palacio_id: int, palacio_mod) -> None:
    _garantir_tabelas_unidade(con)
    rows = con.execute(
        "SELECT ordem, arte_numero, nome, grupo, papel FROM publicacao_imagens"
        " WHERE palacio_id=? ORDER BY ordem, id",
        (palacio_id,),
    ).fetchall()
    if not rows:
        palacio_mod.atualizar(con, palacio_id, {"foto": ""})
        return
    primeira = rows[0]
    foto_path = _copiar_para_chamados_fotos(
        str(primeira[3] or ""), str(primeira[2] or ""), primeira[1]
    )
    dados: dict[str, Any] = {"foto": foto_path} if foto_path else {}
    if (primeira[4] or "") == "reel":
        dados["formato"] = "reels"
    elif len(rows) > 1:
        dados["formato"] = "story" if (primeira[4] or "") == "story" else "carrossel"
    elif (primeira[4] or "") == "story":
        dados["formato"] = "story"
    if dados:
        palacio_mod.atualizar(con, palacio_id, dados)


def _adicionar_membership(con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, titulo="") -> None:
    _garantir_tabelas_unidade(con)
    existe = con.execute(
        "SELECT id FROM publicacao_imagens WHERE palacio_id=?"
        " AND ((arte_numero IS NOT NULL AND arte_numero=?) OR nome=?)",
        (palacio_id, arte_numero, (nome or "").lower()),
    ).fetchone()
    if existe:
        return
    ordem = int(
        con.execute(
            "SELECT COALESCE(MAX(ordem),0)+1 FROM publicacao_imagens WHERE palacio_id=?",
            (palacio_id,),
        ).fetchone()[0]
    )
    papel_m = papel or ("capa" if ordem == 1 else "lamina")
    con.execute(
        "INSERT INTO publicacao_imagens(palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
        " VALUES(?,?,?,?,?,?,?)",
        (palacio_id, ordem, arte_numero, nome, grupo, papel_m, db.iso()),
    )
    _sincronizar_publicacao(con, palacio_id, palacio_mod)
    if titulo:
        palacio_mod.atualizar(con, palacio_id, {"texto": titulo})


def _unidades_artes() -> dict[int, dict[str, Any]]:
    try:
        with db.connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_unidades ("
                "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
                " atualizado_em TEXT NOT NULL DEFAULT '')"
            )
            _garantir_tabelas_unidade(con)
            rows = con.execute(
                "SELECT numero, titulo, palacio_id, papel, valor, finalidade,"
                " agente, correcao, correcao_chamado_id FROM arte_unidades"
            ).fetchall()
    except Exception:
        return {}
    return {
        int(r[0]): {
            "titulo": r[1] or "",
            "palacio_id": r[2],
            "papel": r[3] or "",
            "valor": r[4],
            "finalidade": r[5] or "",
            "agente": r[6] or "",
            "correcao": r[7] or "",
            "correcao_chamado_id": r[8] or "",
        }
        for r in rows
    }


_ESTADO_ARTE_CACHE: dict[tuple[str, int], tuple[str, float]] = {}


def _estado_e_transparencia(caminho: Path, grupo: str) -> tuple[str, float]:
    """Estado pelo conteudo: 'matriz' (PNG transparente) ou 'final' (design opaco com moldura)."""
    if grupo == "previas":
        return "matriz", 0.0
    try:
        chave_cache = (str(caminho), caminho.stat().st_mtime_ns)
    except OSError:
        chave_cache = (str(caminho), 0)
    if chave_cache in _ESTADO_ARTE_CACHE:
        return _ESTADO_ARTE_CACHE[chave_cache]
    resultado = ("final" if grupo in ("posts", "flash", "curadoria") else "matriz", 0.0)
    try:
        from PIL import Image

        with Image.open(caminho) as img:
            if "A" not in img.getbands():
                resultado = ("final", 0.0)
            else:
                alpha = img.getchannel("A")
                extrema = alpha.getextrema()
                if extrema == (255, 255):
                    resultado = ("final", 0.0)
                else:
                    histograma = alpha.histogram()
                    total_px = img.width * img.height
                    pct = round(100.0 * histograma[0] / total_px, 1) if total_px else 0.0
                    resultado = ("matriz" if extrema[0] == 0 else "final", pct)
    except Exception:
        pass
    if len(_ESTADO_ARTE_CACHE) > 400:
        _ESTADO_ARTE_CACHE.pop(next(iter(_ESTADO_ARTE_CACHE)))
    _ESTADO_ARTE_CACHE[chave_cache] = resultado
    return resultado


def _nomes_arte_confirmada() -> set[str]:
    """Ficheiros validados (acervo PNG + Story 09/12). Conjunto vazio = sem filtro."""
    try:
        with db.connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_confirmada ("
                "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
                " criado_em TEXT NOT NULL DEFAULT '')"
            )
            return {str(r[0]).lower() for r in con.execute("SELECT nome FROM arte_confirmada")}
    except Exception:
        return set()


def _garantir_tabelas_pilhas(con: Any) -> None:
    con.execute(
        "CREATE TABLE IF NOT EXISTS pilhas_arte ("
        "chave TEXT PRIMARY KEY, rotulo TEXT NOT NULL,"
        " criado_em TEXT NOT NULL DEFAULT '', atualizado_em TEXT NOT NULL DEFAULT '')"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS pilhas_arte_itens ("
        "chave TEXT NOT NULL, grupo TEXT NOT NULL, nome TEXT NOT NULL,"
        " ordem INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (chave, grupo, nome))"
    )


def _pilhas_arte_bd() -> list[dict[str, Any]]:
    try:
        with db.connect() as con:
            _garantir_tabelas_pilhas(con)
            rotulos = {str(r[0]): str(r[1] or "") for r in con.execute("SELECT chave, rotulo FROM pilhas_arte")}
            itens: dict[str, list[str]] = {}
            for r in con.execute("SELECT chave, grupo, nome FROM pilhas_arte_itens ORDER BY ordem, nome"):
                itens.setdefault(str(r[0]), []).append(f"{r[1]}:{r[2]}")
            return [
                {"chave": k, "rotulo": rotulos.get(k, k), "itens": v}
                for k, v in itens.items()
                if k in rotulos
            ]
    except Exception:
        return []


def _sincronizar_pilhas(payload: dict[str, Any]) -> dict[str, Any]:
    """Upsert das pilhas combinadas criadas no painel (mapa 'grupo:nome' -> rotulo)."""
    mapa = payload.get("pilhas") if isinstance(payload, dict) else None
    if not isinstance(mapa, dict):
        raise ValueError("pilhas obrigatorio (mapa grupo:nome -> rotulo)")
    por_rotulo: dict[str, list[str]] = {}
    for chave_item, rotulo in mapa.items():
        rot = str(rotulo or "").strip()[:80]
        ci = str(chave_item or "").strip()
        if not rot or ":" not in ci:
            continue
        por_rotulo.setdefault(rot, []).append(ci)
    if not por_rotulo:
        return {"ok": True, "pilhas": 0}
    agora = db.iso()
    with db.connect() as con:
        _garantir_tabelas_pilhas(con)
        for rotulo, itens_p in por_rotulo.items():
            existente = con.execute("SELECT chave FROM pilhas_arte WHERE rotulo=?", (rotulo,)).fetchone()
            if existente:
                chave_p = str(existente[0])
            else:
                chave_p = "pilha-" + hashlib.sha1(f"{rotulo}|{agora}".encode("utf-8")).hexdigest()[:10]
                con.execute(
                    "INSERT INTO pilhas_arte (chave, rotulo, criado_em, atualizado_em) VALUES (?,?,?,?)",
                    (chave_p, rotulo, agora, agora),
                )
            for ordem, ci in enumerate(itens_p):
                grupo_i, nome_i = ci.split(":", 1)
                con.execute(
                    "INSERT OR IGNORE INTO pilhas_arte_itens (chave, grupo, nome, ordem) VALUES (?,?,?,?)",
                    (chave_p, grupo_i.strip(), nome_i.strip(), ordem),
                )
            con.execute("UPDATE pilhas_arte SET atualizado_em=? WHERE chave=?", (agora, chave_p))
        con.commit()
    return {"ok": True, "pilhas": len(por_rotulo)}


def _unidades_por_nome() -> dict[str, dict[str, Any]]:
    try:
        with db.connect() as con:
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
                "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
                " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
                " atualizado_em TEXT NOT NULL DEFAULT '')"
            )
            _garantir_tabelas_unidade(con)
            rows = con.execute(
                "SELECT nome, titulo, serie, preco, arte_numero, palacio_id, papel, valor, finalidade,"
                " agente, correcao, correcao_chamado_id"
                " FROM arte_unidades_nome"
            ).fetchall()
    except Exception:
        return {}
    return {
        str(r[0]).lower(): {
            "titulo": r[1] or "",
            "serie": r[2] or "",
            "preco": r[3] or "",
            "arte_numero": r[4],
            "palacio_id": r[5],
            "papel": r[6] or "",
            "valor": r[7],
            "finalidade": r[8] or "",
            "agente": r[9] or "",
            "correcao": r[10] or "",
            "correcao_chamado_id": r[11] or "",
        }
        for r in rows
    }


def _montar_composicao(payload: dict[str, Any]) -> dict[str, Any]:
    """Monta a imagem no formato da pilha (post 4:5 / story ou reel 9:16) com a moldura oficial."""
    from io import BytesIO

    from PIL import Image, ImageDraw, ImageFont

    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    base = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
    fonte = (base / nome) if base is not None and nome else None
    if fonte is None or not fonte.is_file():
        raise ValueError("arquivo da arte nao encontrado")
    serie = str(payload.get("serie") or "").strip()
    preco = str(payload.get("preco") or "").strip()
    titulo = str(payload.get("titulo") or fonte.stem).strip()[:120]

    largura, altura = (1408, 1760) if formato == "post" else (1080, 1920)
    papel = (238, 231, 212)
    tinta = (32, 26, 18)
    osso = (232, 220, 195)
    fundo_nome = Path(str(payload.get("fundo") or "")).name
    fundo_escuro = False
    if fundo_nome:
        caminho_fundo = _pasta_fundos() / fundo_nome
        if not caminho_fundo.is_file():
            raise ValueError("fundo nao encontrado - envia o fundo primeiro")
        fundo_img = Image.open(caminho_fundo).convert("RGB")
        proporcao_alvo = largura / altura
        proporcao_fundo = fundo_img.width / fundo_img.height
        if proporcao_fundo > proporcao_alvo:
            nova_largura = int(fundo_img.height * proporcao_alvo)
            x0 = (fundo_img.width - nova_largura) // 2
            fundo_img = fundo_img.crop((x0, 0, x0 + nova_largura, fundo_img.height))
        elif proporcao_fundo < proporcao_alvo:
            nova_altura = int(fundo_img.width / proporcao_alvo)
            y0 = (fundo_img.height - nova_altura) // 2
            fundo_img = fundo_img.crop((0, y0, fundo_img.width, y0 + nova_altura))
        tela = fundo_img.resize((largura, altura), Image.LANCZOS)
        fundo_escuro = tela.convert("L").resize((1, 1)).getpixel((0, 0)) < 110
    else:
        tela = Image.new("RGB", (largura, altura), papel)
    arte = Image.open(fonte).convert("RGBA")
    bbox = arte.getbbox()
    if bbox:
        arte = arte.crop(bbox)
    margem = int(largura * 0.085)
    alvo_w = largura - margem * 2
    escala = alvo_w / arte.width
    nova_h = int(arte.height * escala)
    max_h = int(altura * 0.72)
    if nova_h > max_h:
        escala = max_h / arte.height
        alvo_w = int(arte.width * escala)
        nova_h = max_h
    arte_r = arte.resize((alvo_w, nova_h), Image.LANCZOS)
    tela.paste(arte_r, ((largura - alvo_w) // 2, int(altura * 0.16)), arte_r)

    def _fonte(size):
        for nome_f in ("arialbd.ttf", "DejaVuSans-Bold.ttf"):
            try:
                return ImageFont.truetype(nome_f, size)
            except OSError:
                continue
        return ImageFont.load_default()

    moldura_nome = (
        "05b_moldura_serie_principal_TRANSPARENTE.png"
        if "principal" in serie.lower()
        else "06b_moldura_serie_300_TRANSPARENTE.png"
    )
    raiz_repo = PASTA_VISOR.parent.parent
    pasta_moldura = None
    for cand_mol in (
        raiz_repo
        / "02 - ArtOfBlackPlague"
        / "criacoes"
        / "laia-flash-2026-12"
        / "templates_limpos"
        / moldura_nome,
        DRIVE_MERCURIO_PADRAO
        / "01 - Raven para Mercurio"
        / "laia-flash-2026-12"
        / "transparentes"
        / moldura_nome,
    ):
        if cand_mol.is_file():
            pasta_moldura = cand_mol
            break
    if pasta_moldura is not None:
        mol = Image.open(pasta_moldura).convert("RGBA").resize((largura, altura), Image.LANCZOS)
        tela.paste(mol, (0, 0), mol)
    else:
        d0 = ImageDraw.Draw(tela)
        linha_moldura = osso if fundo_escuro else tinta
        d0.rectangle([36, 36, largura - 37, altura - 37], outline=linha_moldura, width=4)
        d0.rectangle([52, 52, largura - 53, altura - 53], outline=linha_moldura, width=2)
    d = ImageDraw.Draw(tela)
    rotulo = " ".join(x for x in [serie.upper() if serie else "", preco] if x).strip(" ·")
    if rotulo:
        f_selo = _fonte(max(20, largura // 46))
        caixa = d.textbbox((0, 0), rotulo, font=f_selo)
        tw = caixa[2] - caixa[0]
        th = caixa[3] - caixa[1]
        pad = 14
        sx1 = largura - 64 - tw - pad * 2
        sy1 = 64
        sx2 = largura - 64
        sy2 = sy1 + th + pad * 2
        d.rounded_rectangle([sx1, sy1, sx2, sy2], radius=10, fill=tinta, outline=tinta, width=2)
        d.text((sx1 + pad - caixa[0], sy1 + pad - caixa[1]), rotulo, font=f_selo, fill=papel)
    if titulo:
        f_tit = _fonte(max(24, largura // 34))
        caixa_t = d.textbbox((0, 0), titulo.upper(), font=f_tit)
        twt = caixa_t[2] - caixa_t[0]
        d.text(
            ((largura - twt) // 2 - caixa_t[0], altura - 118 - caixa_t[1]),
            titulo.upper(),
            font=f_tit,
            fill=(osso if fundo_escuro else tinta),
        )
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    sufixo_destino = "fundo" if fundo_nome else "montado"
    destino_nome = f"{seguro}-{formato}-{sufixo_destino}.png"
    destino = CHAMADOS_FOTOS_PADRAO / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    buf = BytesIO()
    tela.save(buf, format="PNG", optimize=True)
    destino.write_bytes(buf.getvalue())
    con_cf = db.connect(db.DB_PATH)
    try:
        con_cf.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cf.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (
                destino_nome.lower(),
                "montado no Palco com fundo" if fundo_nome else "montado no Palco",
                db.iso(),
            ),
        )
        con_cf.commit()
    finally:
        con_cf.close()
    palacio_id_montar: int | None = None
    bruto_pal_montar = payload.get("palacio_id")
    if bruto_pal_montar not in (None, ""):
        try:
            palacio_id_montar = int(bruto_pal_montar)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
        papel_montar = str(payload.get("papel") or "capa").strip().lower()
        if papel_montar not in ("capa", "post", "story", "reel"):
            raise ValueError("papel invalido")
        con_pm = db.connect(db.DB_PATH)
        try:
            if (
                con_pm.execute(
                    "SELECT id FROM palacio_itens WHERE id=?", (palacio_id_montar,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            con_pm.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            if papel_montar == "capa":
                capa_ex_pm = con_pm.execute(
                    "SELECT id FROM publicacao_imagens WHERE palacio_id=? AND papel='capa' ORDER BY ordem LIMIT 1",
                    (palacio_id_montar,),
                ).fetchone()
                if capa_ex_pm:
                    con_pm.execute(
                        "UPDATE publicacao_imagens SET nome=?, grupo='posts', arte_numero=NULL WHERE id=?",
                        (destino_nome, capa_ex_pm[0]),
                    )
                else:
                    con_pm.execute(
                        "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                        " VALUES (?,?,?,?,?,?,?)",
                        (palacio_id_montar, 1, None, destino_nome, "posts", "capa", db.iso()),
                    )
            else:
                ordem_pm = con_pm.execute(
                    "SELECT COALESCE(MAX(ordem),0)+1 FROM publicacao_imagens WHERE palacio_id=?",
                    (palacio_id_montar,),
                ).fetchone()[0]
                con_pm.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?,?)",
                    (palacio_id_montar, int(ordem_pm), None, destino_nome, "posts", papel_montar, db.iso()),
                )
            con_pm.commit()
        finally:
            con_pm.close()
    retorno_montar: dict[str, Any] = {
        "ok": True,
        "arquivo": destino_nome,
        "formato": formato,
    }
    if fundo_nome:
        retorno_montar["fundo"] = fundo_nome
    if palacio_id_montar is not None:
        retorno_montar["palacio_id"] = palacio_id_montar
    return retorno_montar


_CORES_CAMADA = {"papel": (238, 231, 212), "tinta": (32, 26, 18), "osso": (232, 220, 195)}


def _frac_cam(v: Any, padrao: float) -> float:
    try:
        return max(0.0, min(1.0, float(v)))
    except (TypeError, ValueError):
        return padrao


def _cor_camada(valor: Any, padrao: tuple[int, int, int]) -> tuple[int, int, int]:
    txt = str(valor or "").strip().lower()
    if txt in _CORES_CAMADA:
        return _CORES_CAMADA[txt]
    if re.fullmatch(r"#[0-9a-f]{6}", txt):
        return (int(txt[1:3], 16), int(txt[3:5], 16), int(txt[5:7], 16))
    return padrao


def _fonte_camada(size: int):
    from PIL import ImageFont

    for nome_f in ("arialbd.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(nome_f, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _resolver_imagem_camada(grupo: str, nome: str) -> Path:
    seguro = Path(str(nome or "")).name
    if not seguro:
        raise ValueError("camada sem nome de ficheiro")
    if grupo == "fundos":
        base = _pasta_fundos()
    else:
        base = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
    caminho = (base / seguro) if base is not None else None
    if caminho is None or not caminho.is_file():
        raise ValueError(f"imagem da camada nao encontrada: {grupo}:{seguro}")
    return caminho


def _desenhar_moldura_e_rotulos(tela, serie: str, preco: str, titulo: str, fundo_escuro: bool) -> None:
    from PIL import Image, ImageDraw

    largura, altura = tela.size
    papel = (238, 231, 212)
    tinta = (32, 26, 18)
    osso = (232, 220, 195)
    moldura_nome = (
        "05b_moldura_serie_principal_TRANSPARENTE.png"
        if "principal" in serie.lower()
        else "06b_moldura_serie_300_TRANSPARENTE.png"
    )
    raiz_repo = PASTA_VISOR.parent.parent
    pasta_moldura = None
    for cand_mol in (
        raiz_repo / "02 - ArtOfBlackPlague" / "criacoes" / "laia-flash-2026-12" / "templates_limpos" / moldura_nome,
        DRIVE_MERCURIO_PADRAO / "01 - Raven para Mercurio" / "laia-flash-2026-12" / "transparentes" / moldura_nome,
    ):
        if cand_mol.is_file():
            pasta_moldura = cand_mol
            break
    if pasta_moldura is not None:
        mol = Image.open(pasta_moldura).convert("RGBA").resize((largura, altura), Image.LANCZOS)
        tela.paste(mol, (0, 0), mol)
    else:
        d0 = ImageDraw.Draw(tela)
        linha_moldura = osso if fundo_escuro else tinta
        d0.rectangle([36, 36, largura - 37, altura - 37], outline=linha_moldura, width=4)
        d0.rectangle([52, 52, largura - 53, altura - 53], outline=linha_moldura, width=2)
    d = ImageDraw.Draw(tela)
    rotulo = " ".join(x for x in [serie.upper() if serie else "", preco] if x).strip(" ·")
    if rotulo:
        f_selo = _fonte_camada(max(20, largura // 46))
        caixa = d.textbbox((0, 0), rotulo, font=f_selo)
        tw = caixa[2] - caixa[0]
        th = caixa[3] - caixa[1]
        pad = 14
        sx1 = largura - 64 - tw - pad * 2
        sy1 = 64
        sx2 = largura - 64
        sy2 = sy1 + th + pad * 2
        d.rounded_rectangle([sx1, sy1, sx2, sy2], radius=10, fill=tinta, outline=tinta, width=2)
        d.text((sx1 + pad - caixa[0], sy1 + pad - caixa[1]), rotulo, font=f_selo, fill=papel)
    if titulo:
        f_tit = _fonte_camada(max(24, largura // 34))
        caixa_t = d.textbbox((0, 0), titulo.upper(), font=f_tit)
        twt = caixa_t[2] - caixa_t[0]
        d.text(
            ((largura - twt) // 2 - caixa_t[0], altura - 118 - caixa_t[1]),
            titulo.upper(),
            font=f_tit,
            fill=(osso if fundo_escuro else tinta),
        )


def _render_camadas(payload: dict[str, Any]):
    """Renderiza fundo -> matriz -> camadas. Nunca escreve no disco."""
    from PIL import Image, ImageDraw

    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    fonte = _resolver_imagem_camada(grupo, nome)
    serie = str(payload.get("serie") or "").strip()
    preco = str(payload.get("preco") or "").strip()
    titulo = str(payload.get("titulo") or fonte.stem).strip()[:120]
    largura, altura = (1408, 1760) if formato == "post" else (1080, 1920)
    papel = (238, 231, 212)
    tinta = (32, 26, 18)
    fundo_escuro = False
    fundo_nome = Path(str(payload.get("fundo") or "")).name
    if fundo_nome:
        caminho_fundo = _pasta_fundos() / fundo_nome
        if not caminho_fundo.is_file():
            raise ValueError("fundo nao encontrado - envia o fundo primeiro")
        fundo_img = Image.open(caminho_fundo).convert("RGB")
        proporcao_alvo = largura / altura
        proporcao_fundo = fundo_img.width / fundo_img.height
        if proporcao_fundo > proporcao_alvo:
            nova_largura = int(fundo_img.height * proporcao_alvo)
            x0 = (fundo_img.width - nova_largura) // 2
            fundo_img = fundo_img.crop((x0, 0, x0 + nova_largura, fundo_img.height))
        elif proporcao_fundo < proporcao_alvo:
            nova_altura = int(fundo_img.width / proporcao_alvo)
            y0 = (fundo_img.height - nova_altura) // 2
            fundo_img = fundo_img.crop((0, y0, fundo_img.width, y0 + nova_altura))
        tela = fundo_img.resize((largura, altura), Image.LANCZOS)
        fundo_escuro = tela.convert("L").resize((1, 1)).getpixel((0, 0)) < 110
    else:
        tela = Image.new("RGB", (largura, altura), papel)
    arte = Image.open(fonte).convert("RGBA")
    bbox = arte.getbbox()
    if bbox:
        arte = arte.crop(bbox)
    margem = int(largura * 0.085)
    alvo_w = largura - margem * 2
    escala = alvo_w / arte.width
    nova_h = int(arte.height * escala)
    max_h = int(altura * 0.72)
    if nova_h > max_h:
        escala = max_h / arte.height
        alvo_w = int(arte.width * escala)
        nova_h = max_h
    arte_r = arte.resize((alvo_w, nova_h), Image.LANCZOS)
    tela.paste(arte_r, ((largura - alvo_w) // 2, int(altura * 0.16)), arte_r)

    camadas = payload.get("camadas") or []
    if not isinstance(camadas, list) or len(camadas) > 12:
        raise ValueError("camadas invalidas (lista de ate 12)")
    viu_moldura = False
    for camada in camadas:
        if not isinstance(camada, dict):
            raise ValueError("camada invalida")
        tipo = str(camada.get("tipo") or "").strip().lower()
        if tipo == "imagem":
            caminho = _resolver_imagem_camada(
                str(camada.get("grupo") or "posts").strip(),
                str(camada.get("nome") or ""),
            )
            sobre = Image.open(caminho).convert("RGBA")
            bbox_s = sobre.getbbox()
            if bbox_s:
                sobre = sobre.crop(bbox_s)
            frac_larg = _frac_cam(camada.get("largura"), 0.3) or 0.3
            alvo_w_s = max(8, int(largura * frac_larg))
            alvo_h_s = max(8, int(sobre.height * alvo_w_s / max(1, sobre.width)))
            sobre = sobre.resize((alvo_w_s, alvo_h_s), Image.LANCZOS)
            opacidade = _frac_cam(camada.get("opacidade"), 1.0)
            if opacidade < 1.0:
                alfa = sobre.split()[3].point(lambda p: int(p * opacidade))
                sobre.putalpha(alfa)
            cx = int(largura * _frac_cam(camada.get("x"), 0.5))
            cy = int(altura * _frac_cam(camada.get("y"), 0.5))
            tela.paste(sobre, (cx - alvo_w_s // 2, cy - alvo_h_s // 2), sobre)
        elif tipo == "texto":
            texto_c = str(camada.get("texto") or "").strip()[:200]
            if not texto_c:
                raise ValueError("camada de texto vazia")
            try:
                tam = int(camada.get("tamanho") or max(24, largura // 34))
            except (TypeError, ValueError):
                tam = max(24, largura // 34)
            tam = max(12, min(220, tam))
            cor_c = _cor_camada(camada.get("cor"), tinta)
            f_c = _fonte_camada(tam)
            d_c = ImageDraw.Draw(tela)
            caixa_c = d_c.textbbox((0, 0), texto_c, font=f_c)
            tw_c = caixa_c[2] - caixa_c[0]
            px = int(largura * _frac_cam(camada.get("x"), 0.5)) - tw_c // 2 - caixa_c[0]
            py = int(altura * _frac_cam(camada.get("y"), 0.5))
            d_c.text((px, py), texto_c, font=f_c, fill=cor_c)
        elif tipo == "moldura":
            _desenhar_moldura_e_rotulos(tela, serie, preco, titulo, fundo_escuro)
            viu_moldura = True
        else:
            raise ValueError(f"tipo de camada invalido: {tipo}")
    if not viu_moldura:
        _desenhar_moldura_e_rotulos(tela, serie, preco, titulo, fundo_escuro)
    return tela


def _compor_camadas(payload: dict[str, Any], gravar: bool) -> dict[str, Any]:
    """Preview (gravar=False) nao escreve nada; salvar regista versao."""
    from io import BytesIO

    import json as _json

    tela = _render_camadas(payload)
    formato = str(payload.get("formato") or "post").strip().lower()
    buf = BytesIO()
    tela.save(buf, format="PNG", optimize=True)
    dados_png = buf.getvalue()
    if not gravar:
        return {
            "ok": True,
            "preview": True,
            "formato": formato,
            "imagem_base64": base64.b64encode(dados_png).decode("ascii"),
        }
    fonte = _resolver_imagem_camada(
        str(payload.get("grupo") or "").strip(),
        Path(str(payload.get("nome") or "")).name,
    )
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    destino_nome = f"{seguro}-{formato}-camadas.png"
    destino = CHAMADOS_FOTOS_PADRAO / destino_nome
    versao = 1
    while destino.is_file():
        versao += 1
        destino_nome = f"{seguro}-{formato}-camadas-v{versao}.png"
        destino = CHAMADOS_FOTOS_PADRAO / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(dados_png)

    palacio_id_c: int | None = None
    bruto_pal = payload.get("palacio_id")
    if bruto_pal not in (None, ""):
        try:
            palacio_id_c = int(bruto_pal)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
    papel_c = str(payload.get("papel") or "capa").strip().lower()
    if papel_c not in ("capa", "post", "story", "reel"):
        raise ValueError("papel invalido")

    con_cv = db.connect(db.DB_PATH)
    try:
        con_cv.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cv.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (destino_nome.lower(), "composto por camadas no Palco", db.iso()),
        )
        con_cv.execute(
            "CREATE TABLE IF NOT EXISTS arte_versoes ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER,"
            " arquivo TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL DEFAULT '',"
            " autor TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cv.execute(
            "INSERT INTO arte_versoes (palacio_id, arquivo, payload, autor, criado_em)"
            " VALUES (?,?,?,?,?)",
            (
                palacio_id_c,
                destino_nome,
                _json.dumps(payload, ensure_ascii=False)[:8000],
                str(payload.get("autor") or "painel")[:60],
                db.iso(),
            ),
        )
        if palacio_id_c is not None:
            if con_cv.execute("SELECT id FROM palacio_itens WHERE id=?", (palacio_id_c,)).fetchone() is None:
                raise ValueError("publicacao nao encontrada")
            con_cv.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            if papel_c == "capa":
                capa_ex = con_cv.execute(
                    "SELECT id FROM publicacao_imagens WHERE palacio_id=? AND papel='capa' ORDER BY ordem LIMIT 1",
                    (palacio_id_c,),
                ).fetchone()
                if capa_ex:
                    con_cv.execute(
                        "UPDATE publicacao_imagens SET nome=?, grupo='posts', arte_numero=NULL WHERE id=?",
                        (destino_nome, capa_ex[0]),
                    )
                else:
                    con_cv.execute(
                        "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                        " VALUES (?,?,?,?,?,?,?)",
                        (palacio_id_c, 1, None, destino_nome, "posts", "capa", db.iso()),
                    )
            else:
                ordem_c = con_cv.execute(
                    "SELECT COALESCE(MAX(ordem),0)+1 FROM publicacao_imagens WHERE palacio_id=?",
                    (palacio_id_c,),
                ).fetchone()[0]
                con_cv.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?,?)",
                    (palacio_id_c, int(ordem_c), None, destino_nome, "posts", papel_c, db.iso()),
                )
        con_cv.commit()
    finally:
        con_cv.close()
    retorno_cv: dict[str, Any] = {
        "ok": True,
        "arquivo": destino_nome,
        "formato": formato,
        "versao": versao,
    }
    if palacio_id_c is not None:
        retorno_cv["palacio_id"] = palacio_id_c
    return retorno_cv


def _listar_versoes(payload: dict[str, Any]) -> dict[str, Any]:
    """Lista as ultimas versoes de composicao (sem o payload pesado)."""
    bruto = payload.get("palacio_id")
    con_vs = db.connect(db.DB_PATH)
    try:
        con_vs.execute(
            "CREATE TABLE IF NOT EXISTS arte_versoes ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER,"
            " arquivo TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL DEFAULT '',"
            " autor TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')"
        )
        if bruto not in (None, ""):
            try:
                pid = int(bruto)  # type: ignore[arg-type]
            except (TypeError, ValueError) as exc:
                raise ValueError("palacio_id invalido") from exc
            linhas = con_vs.execute(
                "SELECT id, palacio_id, arquivo, autor, criado_em FROM arte_versoes"
                " WHERE palacio_id=? ORDER BY id DESC LIMIT 10",
                (pid,),
            ).fetchall()
        else:
            linhas = con_vs.execute(
                "SELECT id, palacio_id, arquivo, autor, criado_em FROM arte_versoes"
                " ORDER BY id DESC LIMIT 10"
            ).fetchall()
    finally:
        con_vs.close()
    return {
        "ok": True,
        "versoes": [
            {"id": r[0], "palacio_id": r[1], "arquivo": r[2], "autor": r[3], "criado_em": r[4]}
            for r in linhas
        ],
    }


def _ler_gemini_key() -> str:
    try:
        return GEMINI_KEY_PATH.read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def _gerar_com_gemini(payload: dict[str, Any]) -> dict[str, Any]:
    """Gera/edita uma imagem com Gemini (Nano Banana 3) a partir da arte indicada.

    A chave vive em gemini_key.txt (local, ignorada pelo git). O custo e
    confirmado no cliente antes do clique; aqui so executamos. A arte
    original nunca e alterada: o resultado e um ficheiro novo em
    chamados_fotos.
    """
    chave = _ler_gemini_key()
    if not chave:
        raise ValueError("chave Gemini nao configurada (gemini_key.txt)")
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    base = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
    fonte = (base / nome) if base is not None and nome else None
    if fonte is None or not fonte.is_file():
        raise ValueError("arquivo da arte nao encontrado")
    mime_origem = _EXTS_FOTO.get(fonte.suffix.lower(), "image/png")
    prompt_base = (
        "Edit this blackwork tattoo flash composition. Keep the exact same drawing "
        "and linework unchanged; only improve the presentation: clean aged-paper "
        "background, double thin frame, balanced margins, and the series badge "
        "in the top-right corner. Do not redraw the artwork."
    )
    prompt_extra = str(payload.get("prompt") or "").strip()[:600]
    if prompt_extra:
        prompt_base += f" Additional instruction: {prompt_extra}"
    aspecto = "4:5" if formato == "post" else "9:16"
    corpo = {
        "contents": [
            {
                "parts": [
                    {"text": prompt_base},
                    {
                        "inline_data": {
                            "mime_type": mime_origem,
                            "data": base64.b64encode(fonte.read_bytes()).decode("ascii"),
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": aspecto, "imageSize": "1K"},
        },
    }
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-nano-banana-3:generateContent?key={chave}"
    )
    req = urllib.request.Request(
        url,
        data=json.dumps(corpo).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            dados = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detalhe = exc.read().decode("utf-8", "replace")[:300]
        raise ValueError(f"Gemini HTTP {exc.code}: {detalhe}") from exc
    b64_saida = None
    for cand in dados.get("candidates") or []:
        for parte in (cand.get("content") or {}).get("parts") or []:
            blob = parte.get("inlineData") or parte.get("inline_data") or {}
            if blob.get("data"):
                b64_saida = blob["data"]
                break
        if b64_saida:
            break
    if not b64_saida:
        raise ValueError("Gemini nao devolveu imagem")
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    destino_nome = f"{seguro}-{formato}-gemini.png"
    destino = CHAMADOS_FOTOS_PADRAO / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(base64.b64decode(b64_saida))
    return {"ok": True, "arquivo": destino_nome, "formato": formato, "custo_usd": 0.0336}


def _gerar_com_pollinations(payload: dict[str, Any]) -> dict[str, Any]:
    """Gera imagem grátis via Pollinations (sem chave) a partir de prompt textual."""
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    titulo = str(payload.get("titulo") or "").strip()[:120]
    prompt = str(payload.get("prompt") or "").strip()[:600]
    if not prompt:
        prompt = (
            f"blackwork tattoo flash illustration of {titulo or 'dark art creature'}, "
            "fine engraving linework on aged paper background, no text"
        )
    largura, altura = (1024, 1280) if formato == "post" else (768, 1365)
    url = (
        "https://image.pollinations.ai/prompt/"
        + quote(prompt)
        + f"?width={largura}&height={altura}&nologo=true&model=flux"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            dados_img = resp.read()
    except urllib.error.HTTPError as exc:
        detalhe = exc.read().decode("utf-8", "replace")[:200]
        raise ValueError(f"Pollinations HTTP {exc.code}: {detalhe}") from exc
    if not dados_img[:3] == b"\xff\xd8\xff" and not dados_img[:4] == b"\x89PNG":
        raise ValueError("Pollinations nao devolveu imagem")
    base_slug = re.sub(r"[^A-Za-z0-9_.-]+", "-", Path(str(payload.get("nome") or "arte")).stem).strip("-") or "arte"
    destino_nome = f"{base_slug}-{formato}-pollinations.png"
    destino = CHAMADOS_FOTOS_PADRAO / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    from io import BytesIO as _BytesIO

    from PIL import Image as _Img

    _Img.open(_BytesIO(dados_img)).convert("RGB").save(destino, format="PNG", optimize=True)
    return {"ok": True, "arquivo": destino_nome, "formato": formato, "provedor": "pollinations", "custo_usd": 0}


def _gerar_imagem(payload: dict[str, Any]) -> dict[str, Any]:
    provedor = str(payload.get("provedor") or "gemini").strip().lower()
    if provedor == "pollinations":
        return _gerar_com_pollinations(payload)
    return _gerar_com_gemini(payload)


def _criar_chamado_correcao(payload: dict[str, Any]) -> dict[str, Any]:
    """Transforma a correcao da unidade num chamado direto ao agente responsavel."""
    _AG = {"raven": "Raven", "mercurio": "Mercurio", "mercúrio": "Mercurio", "marcus": "Marcus"}
    bruto_ag = str(payload.get("agente") or "").strip().lower()
    agente = _AG.get(bruto_ag, "")
    if not agente:
        raise ValueError("agente obrigatorio")
    correcao = str(payload.get("correcao") or "").strip()[:2000]
    if not correcao:
        raise ValueError("correcao obrigatoria")
    prio = str(payload.get("prioridade") or "normal").strip().lower()
    if prio not in ("normal", "alta", "urgente"):
        raise ValueError("prioridade invalida")
    nome = Path(str(payload.get("nome") or "")).name
    titulo = str(payload.get("titulo") or "").strip()[:160]
    try:
        numero = int(payload.get("numero") or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("numero invalido") from exc
    rotulo_art = f"arte #{numero}" if numero > 0 else nome
    assunto = f"Correcao: {(titulo or nome)[:80]} ({rotulo_art})"[:160]
    mensagem = (
        f"Correcao pedida na imagem {rotulo_art} ({nome}).\n\n{correcao}\n\n"
        "Definida na Unidade do Debug das artes (Palco)."
    )
    item = emitir_chamado_raven(
        assunto,
        mensagem,
        prioridade=prio,
        categoria="sistema",
        acao_requerida=f"{agente}: corrigir a imagem indicada e reconfirmar.",
    )
    chamado_id = str(item.get("id") or "")
    if agente != "Mercurio" and chamado_id:
        caixa = _ler_caixa_chamados()
        for m in caixa.get("mensagens", []):
            if m.get("id") == chamado_id:
                m["para"] = agente
                break
        _gravar_caixa_chamados(caixa)
        item["para"] = agente
    with db.connect() as con:
        _garantir_tabelas_unidade(con)
        if numero > 0:
            con.execute(
                "INSERT INTO arte_unidades(numero, titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?,?,?)"
                " ON CONFLICT(numero) DO UPDATE SET agente=excluded.agente,"
                " correcao=excluded.correcao, correcao_chamado_id=excluded.correcao_chamado_id,"
                " atualizado_em=excluded.atualizado_em",
                (numero, titulo, None, "", None, "", agente, correcao, chamado_id, db.iso()),
            )
        elif nome:
            con.execute(
                "INSERT INTO arte_unidades_nome(nome, titulo, serie, preco, arte_numero, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
                " ON CONFLICT(nome) DO UPDATE SET agente=excluded.agente,"
                " correcao=excluded.correcao, correcao_chamado_id=excluded.correcao_chamado_id,"
                " atualizado_em=excluded.atualizado_em",
                (nome, titulo, "", "", None, None, "", None, "", agente, correcao, chamado_id, db.iso()),
            )
        con.commit()
    return {"ok": True, "chamado": item}


MAX_ARTE_UPLOAD_BYTES = 12_000_000
_EXTS_ARTE_UPLOAD = {".png", ".jpg", ".jpeg", ".webp"}


def _guardar_arte_upload(payload: dict[str, Any]) -> dict[str, Any]:
    """Recebe um PNG/JPG/WEBP em base64, grava no acervo local e confirma a carta."""
    nome_txt = str(payload.get("nome") or "").strip()
    b64 = str(payload.get("base64") or "").strip()
    if not nome_txt or not b64:
        raise ValueError("nome e base64 obrigatorios")
    if b64.lower().startswith("data:") and "," in b64:
        b64 = b64.split(",", 1)[1]
    try:
        dados = base64.b64decode(b64, validate=True)
    except Exception as exc:
        raise ValueError("base64 invalido") from exc
    if not dados:
        raise ValueError("arquivo vazio")
    if len(dados) > MAX_ARTE_UPLOAD_BYTES:
        raise ValueError("arquivo acima de 12 MB")
    sufixo = Path(nome_txt).suffix.lower()
    if sufixo not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    palacio_alvo: int | None = None
    bruto_pal_up = payload.get("palacio_id")
    if bruto_pal_up not in (None, ""):
        try:
            palacio_alvo = int(bruto_pal_up)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
        with db.connect() as _con_up:
            if (
                _con_up.execute(
                    "SELECT id FROM palacio_itens WHERE id=?", (palacio_alvo,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(dados)) as img:
            img.verify()
    except ImportError:
        pass
    except Exception as exc:
        raise ValueError("arquivo nao e uma imagem valida") from exc
    base = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(nome_txt).stem).strip("._-")[:60] or "arte"
    ARTE_DESKTOP_PADRAO.mkdir(parents=True, exist_ok=True)
    alvo = ARTE_DESKTOP_PADRAO / f"{base}{sufixo}"
    indice = 2
    while alvo.exists():
        alvo = ARTE_DESKTOP_PADRAO / f"{base}_{indice}{sufixo}"
        indice += 1
    alvo.write_bytes(dados)
    with db.connect() as con:
        con.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (alvo.name.lower(), "upload do painel", db.iso()),
        )
        if palacio_alvo is not None:
            con.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'acervo',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            numero_alvo = _numero_de_nome(alvo.name)
            capa_ex = con.execute(
                "SELECT id FROM publicacao_imagens WHERE palacio_id=? AND papel='capa' ORDER BY ordem LIMIT 1",
                (palacio_alvo,),
            ).fetchone()
            if capa_ex:
                con.execute(
                    "UPDATE publicacao_imagens SET nome=?, grupo='acervo', arte_numero=? WHERE id=?",
                    (alvo.name, numero_alvo, capa_ex[0]),
                )
            else:
                con.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?,?)",
                    (palacio_alvo, 1, numero_alvo, alvo.name, "acervo", "capa", db.iso()),
                )
        con.commit()
    retorno_up: dict[str, Any] = {"ok": True, "nome": alvo.name, "bytes": len(dados), "grupo": "acervo"}
    if palacio_alvo is not None:
        retorno_up["palacio_id"] = palacio_alvo
    return retorno_up


def _pasta_fundos() -> Path:
    pasta = CHAMADOS_FOTOS_PADRAO / "fundos"
    pasta.mkdir(parents=True, exist_ok=True)
    return pasta


def _guardar_fundo_upload(payload: dict[str, Any]) -> dict[str, Any]:
    """Recebe um fundo de post em base64 e guarda em chamados_fotos/fundos.

    O fundo nao e uma carta do acervo: nao entra em arte_confirmada nem em
    publicacao_imagens. So e usado quando nomeado no campo `fundo` de
    _montar_composicao (endpoint /ponte-admin/arte/montar).
    """
    nome_txt = str(payload.get("nome") or "").strip()
    b64 = str(payload.get("base64") or "").strip()
    if not nome_txt or not b64:
        raise ValueError("nome e base64 obrigatorios")
    if b64.lower().startswith("data:") and "," in b64:
        b64 = b64.split(",", 1)[1]
    try:
        dados = base64.b64decode(b64, validate=True)
    except Exception as exc:
        raise ValueError("base64 invalido") from exc
    if not dados:
        raise ValueError("arquivo vazio")
    if len(dados) > MAX_ARTE_UPLOAD_BYTES:
        raise ValueError("arquivo acima de 12 MB")
    sufixo = Path(nome_txt).suffix.lower()
    if sufixo not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(dados)) as img:
            img.verify()
    except ImportError:
        pass
    except Exception as exc:
        raise ValueError("arquivo nao e uma imagem valida") from exc
    base = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(nome_txt).stem).strip("._-")[:60] or "fundo"
    pasta = _pasta_fundos()
    alvo = pasta / f"{base}{sufixo}"
    indice = 2
    while alvo.exists():
        alvo = pasta / f"{base}_{indice}{sufixo}"
        indice += 1
    alvo.write_bytes(dados)
    return {"ok": True, "nome": alvo.name, "bytes": len(dados), "grupo": "fundos"}


def _apagar_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Apaga uma imagem da pasta do seu grupo (o inverso do upload).

    So painel local. Bloqueia quando a imagem esta ligada a uma publicacao
    (publicacao_imagens, foto de item do Palacio ou unidade com palacio_id):
    primeiro desliga-se, depois apaga-se. Nome sem caminho (basename) e
    extensao de imagem; o ficheiro tem de estar dentro da pasta do grupo.
    """
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    if not grupo or not nome:
        raise ValueError("grupo e nome obrigatorios")
    if Path(nome).suffix.lower() not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    pasta = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
    if pasta is None:
        raise ValueError("grupo desconhecido")
    alvo = pasta / nome
    if not alvo.is_file():
        raise ValueError("arquivo nao encontrado")

    def _existe(sql: str, params: tuple) -> bool:
        con_ap = db.connect(db.DB_PATH)
        try:
            return con_ap.execute(sql, params).fetchone() is not None
        except Exception:
            return False
        finally:
            con_ap.close()

    ligado = _existe(
        "SELECT 1 FROM publicacao_imagens WHERE lower(nome) = ? LIMIT 1",
        (nome.lower(),),
    ) or _existe(
        "SELECT 1 FROM palacio_itens WHERE foto LIKE ? LIMIT 1",
        (f"%{nome}%",),
    )
    if ligado:
        raise ValueError(
            "imagem ligada a uma publicacao - desliga-a primeiro e depois apaga"
        )
    tamanho = alvo.stat().st_size
    alvo.unlink()
    con_ap_del = None
    try:
        con_ap_del = db.connect(db.DB_PATH)
        con_ap_del.execute(
            "DELETE FROM arte_confirmada WHERE nome = ?", (nome.lower(),)
        )
        con_ap_del.commit()
    except Exception:
        pass
    finally:
        if con_ap_del is not None:
            con_ap_del.close()
    return {"ok": True, "nome": nome, "grupo": grupo, "bytes": tamanho}


def _copiar_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Copia uma imagem na mesma pasta do grupo (o original fica intacto).

    A copia nasce confirmada e sem ligacao a publicacao: renomear,
    categorizar e vincular a copia nao mexe no ficheiro fechado/original.
    """
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    if not grupo or not nome:
        raise ValueError("grupo e nome obrigatorios")
    if Path(nome).suffix.lower() not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    pasta = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
    if pasta is None:
        raise ValueError("grupo desconhecido")
    origem = pasta / nome
    if not origem.is_file():
        raise ValueError("arquivo nao encontrado")
    sufixo = Path(nome).suffix.lower()
    bruto_novo = str(payload.get("nome_novo") or "").strip()
    if bruto_novo:
        base_nova = (
            re.sub(r"[^A-Za-z0-9._-]+", "_", Path(bruto_novo).stem).strip("._-")[:80]
            or "imagem"
        )
        alvo = pasta / f"{base_nova}{sufixo}"
        if alvo.exists():
            raise ValueError("ja existe um ficheiro com esse nome nesta pasta")
    else:
        base = Path(nome).stem
        alvo = pasta / f"{base}_copia{sufixo}"
        indice = 2
        while alvo.exists():
            alvo = pasta / f"{base}_copia_{indice}{sufixo}"
            indice += 1
    dados_copia = origem.read_bytes()
    alvo.write_bytes(dados_copia)
    con_cp = db.connect(db.DB_PATH)
    try:
        con_cp.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cp.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (alvo.name.lower(), "copia no Palco", db.iso()),
        )
        con_cp.commit()
    finally:
        con_cp.close()
    return {"ok": True, "nome": alvo.name, "nome_antigo": nome, "grupo": grupo, "bytes": len(dados_copia)}


def _renomear_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Renomeia o ficheiro fisico da carta e guarda a categoria no mesmo gesto.

    A pasta e a verdade: depois disto o ficheiro chama-se `nome_novo` na pasta
    do grupo e todas as referencias no banco apontam para o nome novo
    (publicacao_imagens, arte_confirmada, arte_unidades_nome, foto do item).
    A extensao fica a mesma. Categoria opcional (titulo, serie, preco,
    arte_numero, finalidade, valor) e gravada nas unidades (nome e numero).
    """
    grupo = str(payload.get("grupo") or "").strip()
    nome_atual = Path(str(payload.get("nome_atual") or payload.get("nome") or "")).name
    nome_pedido = Path(str(payload.get("nome_novo") or "")).name
    if not grupo or not nome_atual or not nome_pedido:
        raise ValueError("grupo, nome_atual e nome_novo obrigatorios")
    if Path(nome_atual).suffix.lower() not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    pasta = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
    if pasta is None:
        raise ValueError("grupo desconhecido")
    origem = pasta / nome_atual
    if not origem.is_file():
        raise ValueError("arquivo nao encontrado")
    sufixo_atual = Path(nome_atual).suffix.lower()
    sufixo_pedido = Path(nome_pedido).suffix.lower()
    if sufixo_pedido and sufixo_pedido != sufixo_atual:
        raise ValueError("a extensao fica a mesma")
    base_nova = (
        re.sub(r"[^A-Za-z0-9._-]+", "_", Path(nome_pedido).stem).strip("._-")[:80]
        or "imagem"
    )
    nome_novo = f"{base_nova}{sufixo_atual}"
    destino = pasta / nome_novo
    renomeado = nome_novo.lower() != nome_atual.lower()
    if renomeado and destino.exists():
        raise ValueError("ja existe um ficheiro com esse nome nesta pasta")
    if renomeado:
        origem.rename(destino)
        con_rn = db.connect(db.DB_PATH)
        try:
            con_rn.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            con_rn.execute(
                "CREATE TABLE IF NOT EXISTS arte_confirmada ("
                "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
                " criado_em TEXT NOT NULL DEFAULT '')"
            )
            con_rn.execute(
                "UPDATE publicacao_imagens SET nome = ? WHERE lower(nome) = ?",
                (nome_novo, nome_atual.lower()),
            )
            con_rn.execute(
                "DELETE FROM arte_confirmada WHERE nome = ?", (nome_novo.lower(),)
            )
            con_rn.execute(
                "UPDATE arte_confirmada SET nome = ? WHERE nome = ?",
                (nome_novo.lower(), nome_atual.lower()),
            )
            try:
                con_rn.execute(
                    "UPDATE arte_unidades_nome SET nome = ? WHERE lower(nome) = ?",
                    (nome_novo, nome_atual.lower()),
                )
            except Exception:
                pass
            for _id_foto, _foto in con_rn.execute(
                "SELECT id, foto FROM palacio_itens WHERE foto LIKE ?",
                (f"%{nome_atual}%",),
            ).fetchall():
                con_rn.execute(
                    "UPDATE palacio_itens SET foto = ? WHERE id = ?",
                    (str(_foto).replace(nome_atual, nome_novo), _id_foto),
                )
            con_rn.commit()
        finally:
            con_rn.close()
    categoria: dict[str, Any] = {}
    for _chave in ("titulo", "serie", "preco", "arte_numero", "finalidade", "valor"):
        if _chave in payload:
            categoria[_chave] = payload.get(_chave)
    if categoria:
        numero_cat = _numero_de_nome(nome_novo)
        con_cat = db.connect(db.DB_PATH)
        try:
            _garantir_tabelas_unidade(con_cat)
            atual_cat = con_cat.execute(
                "SELECT titulo, serie, preco, arte_numero, valor, finalidade"
                " FROM arte_unidades_nome WHERE nome = ?",
                (nome_novo,),
            ).fetchone()

            def _cat(chave: str, idx: int, padrao=None):
                if chave in categoria:
                    return categoria.get(chave)
                return atual_cat[idx] if atual_cat is not None else padrao

            valor_cat = _cat("valor", 4)
            if valor_cat in (None, ""):
                valor_cat = None
            else:
                valor_cat = float(str(valor_cat).replace(",", "."))
            con_cat.execute(
                "INSERT INTO arte_unidades_nome(nome, titulo, serie, preco, arte_numero, valor, finalidade, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?)"
                " ON CONFLICT(nome) DO UPDATE SET titulo=excluded.titulo,"
                " serie=excluded.serie, preco=excluded.preco,"
                " arte_numero=excluded.arte_numero, valor=excluded.valor,"
                " finalidade=excluded.finalidade, atualizado_em=excluded.atualizado_em",
                (
                    nome_novo,
                    str(_cat("titulo", 0, "") or "")[:200],
                    str(_cat("serie", 1, "") or "")[:120],
                    str(_cat("preco", 2, "") or "")[:80],
                    _cat("arte_numero", 3),
                    valor_cat,
                    str(_cat("finalidade", 5, "") or "").strip().lower(),
                    db.iso(),
                ),
            )
            if numero_cat is not None:
                atual_u = con_cat.execute(
                    "SELECT titulo, palacio_id, papel, valor, finalidade"
                    " FROM arte_unidades WHERE numero = ?",
                    (numero_cat,),
                ).fetchone()
                titulo_u = (
                    categoria.get("titulo")
                    if "titulo" in categoria
                    else (atual_u[0] if atual_u is not None else "")
                )
                valor_u = (
                    valor_cat
                    if "valor" in categoria
                    else (atual_u[3] if atual_u is not None else None)
                )
                finalidade_u = (
                    categoria.get("finalidade")
                    if "finalidade" in categoria
                    else (atual_u[4] if atual_u is not None else "")
                )
                con_cat.execute(
                    "INSERT INTO arte_unidades(numero, titulo, palacio_id, papel, valor, finalidade, atualizado_em)"
                    " VALUES(?,?,?,?,?,?,?)"
                    " ON CONFLICT(numero) DO UPDATE SET titulo=excluded.titulo,"
                    " valor=excluded.valor, finalidade=excluded.finalidade,"
                    " atualizado_em=excluded.atualizado_em",
                    (
                        numero_cat,
                        str(titulo_u or "")[:200],
                        atual_u[1] if atual_u is not None else None,
                        atual_u[2] if atual_u is not None else "",
                        valor_u,
                        str(finalidade_u or "").strip().lower(),
                        db.iso(),
                    ),
                )
            con_cat.commit()
        finally:
            con_cat.close()
    palacio_id_int: int | None = None
    bruto_pal_int = payload.get("palacio_id")
    if bruto_pal_int not in (None, ""):
        try:
            palacio_id_int = int(bruto_pal_int)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
        papel_int = str(payload.get("papel") or "").strip().lower()
        if papel_int not in ("", "capa", "post", "story", "reel", "lamina"):
            raise ValueError("papel invalido")
        try:
            from . import palacio as palacio_mod
        except ImportError:
            from atendimento import palacio as palacio_mod
        con_int = db.connect(db.DB_PATH)
        try:
            if (
                con_int.execute(
                    "SELECT id FROM palacio_itens WHERE id=?", (palacio_id_int,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            _adicionar_membership(
                con_int,
                palacio_id_int,
                _numero_de_nome(nome_novo),
                nome_novo,
                grupo,
                papel_int,
                palacio_mod,
                "",
            )
            con_int.commit()
        finally:
            con_int.close()
    retorno_ren: dict[str, Any] = {
        "ok": True,
        "nome_antigo": nome_atual,
        "nome": nome_novo,
        "grupo": grupo,
        "renomeado": renomeado,
        "numero": _numero_de_nome(nome_novo),
    }
    if palacio_id_int is not None:
        retorno_ren["palacio_id"] = palacio_id_int
    return retorno_ren


def _guardar_unidade_arte(payload: dict[str, Any]) -> dict[str, Any]:
    """Unidade mutavel da imagem: nome, papel (capa/post/story) e ligacao a publicacao."""
    try:
        from . import palacio as palacio_mod
    except ImportError:
        from atendimento import palacio as palacio_mod

    try:
        bruto_numero = payload.get("numero")
        numero = int(bruto_numero) if bruto_numero not in (None, "") else 0
    except (TypeError, ValueError) as exc:
        raise ValueError("numero invalido") from exc
    if numero < 0:
        raise ValueError("numero invalido")
    titulo = str(payload.get("titulo") or "").strip()[:200]
    papel = str(payload.get("papel") or "").strip().lower()
    if papel not in ("", "capa", "post", "story", "reel", "lamina"):
        raise ValueError("papel invalido")
    bruto_valor = payload.get("valor")
    valor: float | None = None
    if bruto_valor not in (None, ""):
        try:
            valor = float(bruto_valor)
        except (TypeError, ValueError) as exc:
            raise ValueError("valor invalido") from exc
        if valor < 0:
            raise ValueError("valor invalido")
    finalidade = str(payload.get("finalidade") or "").strip().lower()
    if finalidade not in ("", "fotografia", "desenho", "post", "composicao", "textura", "fundo", "frame"):
        raise ValueError("finalidade invalida")
    bruto_camp = payload.get("campanha_id")
    campanha_id: int | None = None
    if bruto_camp not in (None, ""):
        try:
            campanha_id = int(bruto_camp)
        except (TypeError, ValueError) as exc:
            raise ValueError("campanha_id invalido") from exc
    _AGENTES = {"raven": "Raven", "mercurio": "Mercurio", "mercúrio": "Mercurio", "marcus": "Marcus"}
    bruto_agente = str(payload.get("agente") or "").strip().lower()
    agente = _AGENTES.get(bruto_agente, "")
    if bruto_agente and bruto_agente not in _AGENTES:
        raise ValueError("agente invalido")
    correcao = str(payload.get("correcao") or "").strip()[:2000]
    bruto_pal = payload.get("palacio_id")
    palacio_id: int | None = None
    if bruto_pal not in (None, ""):
        try:
            palacio_id = int(bruto_pal)
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
    grupo = str(payload.get("grupo") or "acervo").strip()
    nome = Path(str(payload.get("nome") or "")).name

    with db.connect() as con:
        con.execute(
            "CREATE TABLE IF NOT EXISTS arte_unidades ("
            "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
            " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
            " atualizado_em TEXT NOT NULL DEFAULT '')"
        )
        _garantir_tabelas_unidade(con)
        if str(payload.get("acao") or "").strip() == "criar_campanha":
            dia_c = palacio_mod.hoje()
            prazo_c = (datetime.fromisoformat(dia_c).date() + timedelta(days=30)).isoformat()
            nova_c = palacio_mod.adicionar(
                con,
                {
                    "dia": dia_c,
                    "tipo": "campanha",
                    "texto": titulo or "Campanha",
                    "prioridade": "alta",
                    "prazo": prazo_c,
                    "origem": "arte-unidade",
                },
            )
            con.commit()
            return {"ok": True, "acao": "criar_campanha", "campanha_id": int(nova_c["id"])}
        acao_pub = str(payload.get("acao") or "").strip()
        if acao_pub in ("adicionar", "remover", "mover"):
            if palacio_id is None:
                raise ValueError("palacio_id obrigatorio")
            if (
                con.execute(
                    "SELECT id FROM palacio_itens WHERE id = ?", (palacio_id,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            bruto_arte = payload.get("arte_numero")
            arte_numero: int | None = None
            if bruto_arte not in (None, ""):
                arte_numero = int(bruto_arte)
            elif numero > 0:
                arte_numero = numero
            if arte_numero is not None:
                cond = "(arte_numero = ? OR nome = ?)"
                params: tuple[Any, ...] = (arte_numero, nome.lower())
            else:
                cond = "nome = ?"
                params = (nome.lower(),)
            if acao_pub == "adicionar":
                _adicionar_membership(
                    con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, titulo
                )
            elif acao_pub == "remover":
                con.execute(
                    f"DELETE FROM publicacao_imagens WHERE palacio_id=? AND {cond}",
                    (palacio_id, *params),
                )
                _recompactar_publicacao(con, palacio_id)
                _sincronizar_publicacao(con, palacio_id, palacio_mod)
                if (
                    con.execute(
                        "SELECT 1 FROM publicacao_imagens WHERE lower(nome) = ? LIMIT 1",
                        (nome.lower(),),
                    ).fetchone()
                    is None
                ):
                    con.execute(
                        "UPDATE arte_unidades_nome SET palacio_id = NULL, papel = ''"
                        " WHERE lower(nome) = ?",
                        (nome.lower(),),
                    )
                if arte_numero is not None and (
                    con.execute(
                        "SELECT 1 FROM publicacao_imagens WHERE arte_numero = ? LIMIT 1",
                        (arte_numero,),
                    ).fetchone()
                    is None
                ):
                    con.execute(
                        "UPDATE arte_unidades SET palacio_id = NULL, papel = '' WHERE numero = ?",
                        (arte_numero,),
                    )
            else:
                direcao = int(payload.get("direcao") or 1)
                rows = con.execute(
                    "SELECT id, ordem FROM publicacao_imagens WHERE palacio_id=?"
                    " ORDER BY ordem, id",
                    (palacio_id,),
                ).fetchall()
                alvo = con.execute(
                    f"SELECT id, ordem FROM publicacao_imagens WHERE palacio_id=? AND {cond}",
                    (palacio_id, *params),
                ).fetchone()
                if alvo is None:
                    raise ValueError("imagem nao esta nesta publicacao")
                idx = [r[1] for r in rows].index(alvo[1])
                jdx = idx + direcao
                if 0 <= jdx < len(rows):
                    rows[idx], rows[jdx] = rows[jdx], rows[idx]
                    for pos, (rid, _ord) in enumerate(rows, start=1):
                        con.execute(
                            "UPDATE publicacao_imagens SET ordem=? WHERE id=?",
                            (pos, rid),
                        )
                _sincronizar_publicacao(con, palacio_id, palacio_mod)
            con.commit()
            return {"ok": True, "acao": acao_pub, "palacio_id": palacio_id}

        atual = con.execute(
            "SELECT titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id"
            " FROM arte_unidades WHERE numero = ?",
            (numero,),
        ).fetchone()
        if palacio_id is None and atual is not None:
            palacio_id = atual[1]
        if not titulo and atual is not None:
            titulo = atual[0] or ""
        formato = "story" if papel == "story" else ("reels" if papel == "reel" else ("post" if papel == "post" else "feed"))

        def _copiar_foto() -> str:
            caminho = _copiar_para_chamados_fotos(
                grupo, nome, numero if numero > 0 else None
            )
            if not caminho:
                raise ValueError("arquivo da arte nao encontrado")
            return caminho

        if numero <= 0:
            if not nome:
                raise ValueError("numero ou nome obrigatorio")
            con.execute(
                "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
                "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
                " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
                " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
                " atualizado_em TEXT NOT NULL DEFAULT '')"
            )
            atual_n = con.execute(
                "SELECT palacio_id, valor, finalidade, agente, correcao, correcao_chamado_id"
                " FROM arte_unidades_nome WHERE nome = ?",
                (nome,),
            ).fetchone()
            if palacio_id is None and atual_n is not None:
                palacio_id = atual_n[0]
            serie_u = str(payload.get("serie") or "").strip()[:120]
            preco_u = str(payload.get("preco") or "").strip()[:80]
            bruto_arte = payload.get("arte_numero")
            arte_numero: int | None = None
            if bruto_arte not in (None, ""):
                try:
                    arte_numero = int(bruto_arte)
                except (TypeError, ValueError) as exc:
                    raise ValueError("arte_numero invalido") from exc
            formato_nome = "story" if papel == "story" else ("reels" if papel == "reel" else ("post" if papel == "post" else "feed"))
            if payload.get("criar_publicacao"):
                novo_n = palacio_mod.adicionar(
                    con,
                    {
                        "dia": palacio_mod.normalizar_dia(payload.get("dia")) or palacio_mod.hoje(),
                        "tipo": "publicacao",
                        "texto": titulo or nome,
                        "formato": formato_nome,
                        "foto": _copiar_foto(),
                        "origem": "arte-unidade",
                    },
                )
                palacio_id = int(novo_n["id"])
                _adicionar_membership(
                    con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, ""
                )
            elif palacio_id is not None:
                _adicionar_membership(
                    con, palacio_id, arte_numero, nome, grupo, papel, palacio_mod, titulo
                )
            if "valor" not in payload and atual_n is not None:
                valor = atual_n[1]
            if "finalidade" not in payload and atual_n is not None:
                finalidade = atual_n[2] or ""
            if "agente" not in payload and atual_n is not None:
                agente = atual_n[3] or ""
            if "correcao" not in payload and atual_n is not None:
                correcao = atual_n[4] or ""
            correcao_chamado_id_exist_n = (atual_n[5] or "") if atual_n is not None else ""
            if campanha_id is not None and palacio_id is not None:
                if con.execute(
                    "SELECT id FROM palacio_itens WHERE id = ?", (campanha_id,)
                ).fetchone() is None:
                    raise ValueError("campanha nao encontrada")
                palacio_mod.atualizar(con, palacio_id, {"subtarefa_de": campanha_id})
            con.execute(
                "INSERT INTO arte_unidades_nome(nome, titulo, serie, preco, arte_numero, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
                " ON CONFLICT(nome) DO UPDATE SET titulo=excluded.titulo,"
                " serie=excluded.serie, preco=excluded.preco, arte_numero=excluded.arte_numero,"
                " palacio_id=excluded.palacio_id, papel=excluded.papel,"
                " valor=excluded.valor, finalidade=excluded.finalidade,"
                " agente=excluded.agente, correcao=excluded.correcao,"
                " correcao_chamado_id=excluded.correcao_chamado_id,"
                " atualizado_em=excluded.atualizado_em",
                (nome, titulo, serie_u, preco_u, arte_numero, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id_exist_n, db.iso()),
            )
            con.commit()
            return {
                "ok": True,
                "numero": None,
                "nome": nome,
                "titulo": titulo,
                "palacio_id": palacio_id,
                "papel": papel,
            }

        if payload.get("criar_publicacao"):
            novo = palacio_mod.adicionar(
                con,
                {
                    "dia": palacio_mod.normalizar_dia(payload.get("dia")) or palacio_mod.hoje(),
                    "tipo": "publicacao",
                    "texto": titulo or nome,
                    "formato": formato,
                    "foto": _copiar_foto(),
                    "origem": "arte-unidade",
                },
            )
            palacio_id = int(novo["id"])
            _adicionar_membership(
                con, palacio_id, numero if numero > 0 else None, nome, grupo, papel, palacio_mod, ""
            )
        elif palacio_id is not None:
            _adicionar_membership(
                con,
                palacio_id,
                numero if numero > 0 else None,
                nome,
                grupo,
                papel,
                palacio_mod,
                titulo,
            )
        if "valor" not in payload and atual is not None:
            valor = atual[3]
        if "finalidade" not in payload and atual is not None:
            finalidade = atual[4] or ""
        if "agente" not in payload and atual is not None:
            agente = atual[5] or ""
        if "correcao" not in payload and atual is not None:
            correcao = atual[6] or ""
        correcao_chamado_id_exist = (atual[7] or "") if atual is not None else ""
        if campanha_id is not None and palacio_id is not None:
            if con.execute(
                "SELECT id FROM palacio_itens WHERE id = ?", (campanha_id,)
            ).fetchone() is None:
                raise ValueError("campanha nao encontrada")
            palacio_mod.atualizar(con, palacio_id, {"subtarefa_de": campanha_id})
        con.execute(
            "INSERT INTO arte_unidades(numero, titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id, atualizado_em)"
            " VALUES(?,?,?,?,?,?,?,?,?,?)"
            " ON CONFLICT(numero) DO UPDATE SET titulo=excluded.titulo,"
            " palacio_id=excluded.palacio_id, papel=excluded.papel,"
            " valor=excluded.valor, finalidade=excluded.finalidade,"
            " agente=excluded.agente, correcao=excluded.correcao,"
            " correcao_chamado_id=excluded.correcao_chamado_id,"
            " atualizado_em=excluded.atualizado_em",
            (numero, titulo, palacio_id, papel, valor, finalidade, agente, correcao, correcao_chamado_id_exist, db.iso()),
        )
        con.commit()
    return {"ok": True, "numero": numero, "titulo": titulo, "palacio_id": palacio_id, "papel": papel}


def debug_artes_dados(pasta_drive: Path | None = None) -> dict[str, Any]:
    """Acervo para a seção Debug das artes do Palco: metadados do CSV + listagens do disco (só leitura)."""
    pasta_drive = pasta_drive or DRIVE_MERCURIO_PADRAO
    defs = _pastas_artes_debug(pasta_drive)
    grupos: dict[str, Any] = {}
    series: set[str] = set()
    por_png: dict[str, dict[str, Any]] = {}

    def _nomes_pasta(pasta: Path) -> list[str]:
        if not pasta.is_dir():
            return []
        return sorted(
            arq.name
            for arq in pasta.iterdir()
            if arq.is_file() and arq.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
        )

    nomes_acervo = _nomes_pasta(defs["acervo"][1])
    nomes_previas = _nomes_pasta(defs["previas"][1])

    def _campo(item: dict[str, Any], *nomes: str) -> str:
        for nome in nomes:
            valor = item.get(nome)
            if valor not in (None, ""):
                return str(valor)
        return ""

    # DB das imagens do Mercurio (catalogo-imagens.json, 73 artes): quando ele sincronizar
    # para o Drive, tem prioridade sobre o CSV espelho de 62.
    for cand in (
        defs["previas"][1] / "catalogo-imagens.json",
        defs["previas"][1].parent / "catalogo-imagens.json",
        Path.home() / "Downloads" / "catalogo-imagens.json",
    ):
        if not cand.is_file():
            continue
        try:
            bruto = json.loads(cand.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        lista = bruto if isinstance(bruto, list) else next(
            (
                bruto.get(k)
                for k in ("itens", "artes", "catalogo", "imagens")
                if isinstance(bruto.get(k), list)
            ),
            [],
        )
        for item in lista:
            if not isinstance(item, dict):
                continue
            png = _campo(item, "png", "png_original", "arquivo_png", "arquivo")
            jpg = _campo(item, "jpg", "arquivo_jpg")
            nome = jpg or png
            if not nome:
                continue
            serie = _campo(item, "serie", "série")
            if serie and not serie.lower().startswith("a confirmar"):
                series.add(serie)
            numero_txt = _campo(item, "numero", "id", "n")
            por_png[(png or nome).lower()] = {
                "numero": int(numero_txt) if str(numero_txt).isdigit() else _numero_de_nome(png or nome),
                "nome": nome,
                "titulo": _campo(item, "nome", "titulo"),
                "png": png,
                "serie": serie,
                "preco": _campo(item, "preco_texto", "preco", "preço", "price"),
                "dimensoes": _campo(item, "dimensoes", "dimensoes_originais"),
                "proporcao": _campo(item, "proporcao", "proporcao_bbox"),
                "uso": _campo(item, "uso", "uso_conhecido", "status", "estado"),
                "observacao": _campo(item, "observacao", "observação"),
            }
        break

    # DB das imagens do Mercurio em Markdown (73 artes): Drive apos sync; senao, Downloads desta maquina.
    for cand_md in (
        defs["previas"][1].parent / "catalogo-imagens.md",
        Path.home() / "Downloads" / "catalogo-imagens.md",
    ):
        if not cand_md.is_file():
            continue
        try:
            linhas = cand_md.read_text(encoding="utf-8-sig").splitlines()
        except OSError:
            continue
        for linha in linhas:
            t = linha.strip()
            if not t.startswith("|"):
                continue
            partes = [p.strip() for p in t.strip("|").split("|")]
            if len(partes) < 6 or partes[0].lower() in ("id", "#", "numero", "número"):
                continue
            if set(partes[0]) <= {"-", ":", " "}:
                continue
            id_txt, nome_disp, serie, preco, pag, status_md = partes[:6]
            if not id_txt.isdigit():
                continue
            numero_md = int(id_txt)
            png_md = next((n for n in nomes_acervo if _numero_de_nome(n) == numero_md), "")
            jpg_md = next((n for n in nomes_previas if _numero_de_nome(n) == numero_md), "")
            chave_md = (png_md or jpg_md or nome_disp).lower()
            if chave_md in por_png or any(
                v.get("numero") == numero_md for v in por_png.values()
            ):
                continue
            if serie and not serie.lower().startswith("a confirmar"):
                series.add(serie)
            por_png[chave_md] = {
                "numero": numero_md,
                "nome": jpg_md or png_md or nome_disp,
                "png": png_md,
                "serie": serie,
                "preco": preco,
                "dimensoes": "",
                "proporcao": "",
                "uso": status_md,
                "observacao": f"Pág. PDF {pag}" if pag else "",
            }
        break
    csv_path = defs["previas"][1] / "catalogo-completo.csv"
    if csv_path.is_file():
        try:
            with csv_path.open("r", encoding="utf-8-sig", newline="") as fh:
                for row in csv.DictReader(fh):
                    numero_txt = str(row.get("numero") or "").strip()
                    jpg = str(row.get("arquivo_jpg") or "").strip()
                    png = str(row.get("png_original") or "").strip()
                    serie = str(row.get("serie_se_conhecida") or "").strip()
                    if serie and not serie.lower().startswith("a confirmar"):
                        series.add(serie)
                    por_png.setdefault(png.lower(), {
                        "numero": int(numero_txt) if numero_txt.isdigit() else None,
                        "nome": jpg or png,
                        "png": png,
                        "serie": serie,
                        "preco": str(row.get("preco_se_conhecido") or "").strip(),
                        "dimensoes": str(row.get("dimensoes_originais") or "").strip(),
                        "proporcao": str(row.get("proporcao_bbox") or "").strip(),
                        "uso": str(row.get("uso_conhecido") or "").strip(),
                        "observacao": str(row.get("observacao") or "").strip(),
                    })
        except (OSError, csv.Error):
            por_png = {}
    foto_para_item: dict[str, dict[str, Any]] = {}
    try:
        with db.connect() as _conn:
            for r in _conn.execute(
                "SELECT id, texto, dia, feito, formato, foto, observacao FROM palacio_itens WHERE foto != ''"
            ):
                foto_txt = str(r[5] or "")
                nome_arq = (
                    foto_txt.rsplit("arq=", 1)[-1].split("&")[0]
                    if "arq=" in foto_txt
                    else Path(foto_txt).name
                )
                if nome_arq:
                    foto_para_item[nome_arq.lower()] = {
                        "numero": int(r[0]),
                        "titulo": str(r[1] or ""),
                        "uso": f"Palácio #{int(r[0])} · {r[2]}",
                        "postado": bool(r[3]),
                        "formato": str(r[4] or ""),
                        "dia_palacio": str(r[2] or ""),
                        "observacao": str(r[6] or ""),
                        "palacio_id": int(r[0]),
                    }
    except Exception:
        foto_para_item = {}

    por_numero = {
        v["numero"]: v for v in por_png.values() if v.get("numero") is not None
    }
    for chave, (rotulo, pasta) in defs.items():
        itens: list[dict[str, Any]] = []
        if chave == "previas" and por_png:
            vistos_num_pv: set[int] = set()
            if pasta.is_dir():
                for arq in sorted(pasta.iterdir(), key=lambda p: p.name.lower()):
                    if not arq.is_file() or arq.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
                        continue
                    numero_pv = _numero_de_nome(arq.name)
                    meta_pv = por_numero.get(numero_pv or -1) or {}
                    estado_i, pct_i = _estado_e_transparencia(arq, chave)
                    itens.append(
                        {
                            "numero": numero_pv,
                            "nome": arq.name,
                            "titulo": meta_pv.get("titulo", ""),
                            "grupo": chave,
                            "pasta": str(pasta),
                            "estado_arte": estado_i,
                            "transparente_pct": pct_i,
                            "serie": meta_pv.get("serie", ""),
                            "preco": meta_pv.get("preco", ""),
                            "dimensoes": meta_pv.get("dimensoes", ""),
                            "proporcao": meta_pv.get("proporcao", ""),
                            "uso": meta_pv.get("uso", ""),
                            "postado": False,
                            "formato": "",
                            "dia_palacio": "",
                            "observacao": meta_pv.get("observacao", ""),
                            "palacio_id": None,
                            "tamanho_bytes": arq.stat().st_size,
                            "thumb": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=200",
                            "full": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=1200",
                        }
                    )
                    if numero_pv is not None:
                        vistos_num_pv.add(numero_pv)
            for item in sorted(
                por_png.values(), key=lambda x: (x["numero"] is None, x["numero"] or 0, x["nome"])
            ):
                if item.get("numero") is not None and item.get("numero") in vistos_num_pv:
                    continue
                arq_thumb = item["nome"]
                g_thumb = "previas"
                if (
                    item.get("png")
                    and not (defs["previas"][1] / arq_thumb).is_file()
                    and (defs["acervo"][1] / item["png"]).is_file()
                ):
                    arq_thumb = item["png"]
                    g_thumb = "acervo"
                tem_arquivo = (defs[g_thumb][1] / arq_thumb).is_file()
                if not tem_arquivo:
                    continue
                estado_i, pct_i = (
                    _estado_e_transparencia(defs[g_thumb][1] / arq_thumb, chave)
                    if tem_arquivo
                    else ("matriz", 0.0)
                )
                itens.append(
                    {
                        **item,
                        "grupo": chave,
                        "estado_arte": estado_i,
                        "transparente_pct": pct_i,
                        "pasta": str(defs[g_thumb][1]),
                        "thumb": f"/ponte-admin/arte/foto?g={g_thumb}&a={quote(arq_thumb)}&w=200" if tem_arquivo else "",
                        "full": f"/ponte-admin/arte/foto?g={g_thumb}&a={quote(arq_thumb)}&w=1200" if tem_arquivo else "",
                    }
                )
            nomes_vistos_pv = {str(it.get("nome") or "").lower() for it in itens}
            numeros_vistos_pv = {it.get("numero") for it in itens}
            for arq in sorted(pasta.iterdir() if pasta.is_dir() else [], key=lambda p: p.name.lower()):
                if not arq.is_file() or arq.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
                    continue
                if arq.name.lower() in nomes_vistos_pv or _numero_de_nome(arq.name) in numeros_vistos_pv:
                    continue
                estado_i, pct_i = _estado_e_transparencia(arq, chave)
                itens.append(
                    {
                        "numero": _numero_de_nome(arq.name),
                        "nome": arq.name,
                        "titulo": "",
                        "grupo": chave,
                        "pasta": str(pasta),
                        "estado_arte": estado_i,
                        "transparente_pct": pct_i,
                        "serie": "",
                        "preco": "",
                        "dimensoes": "",
                        "proporcao": "",
                        "uso": "",
                        "postado": False,
                        "formato": "",
                        "dia_palacio": "",
                        "observacao": "",
                        "palacio_id": None,
                        "tamanho_bytes": arq.stat().st_size,
                        "thumb": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=200",
                        "full": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=1200",
                    }
                )
        elif pasta.is_dir():
            for arq in sorted(pasta.iterdir(), key=lambda p: p.name.lower()):
                if not arq.is_file() or arq.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
                    continue
                if chave in ("acervo", "recortes"):
                    meta = por_png.get(arq.name.lower()) or por_numero.get(
                        _numero_de_nome(arq.name) or -1
                    )
                elif chave == "posts":
                    meta = foto_para_item.get(arq.name.lower())
                elif chave in ("flash", "curadoria"):
                    achado = re.search(r"(\d+)$", arq.stem)
                    meta = por_numero.get(int(achado.group(1))) if achado else None
                else:
                    meta = None
                estado_i, pct_i = _estado_e_transparencia(arq, chave)
                itens.append(
                    {
                        "numero": (meta or {}).get("numero")
                        if meta
                        else (_numero_de_nome(arq.name) if chave in ("acervo", "recortes") else None),
                        "nome": arq.name,
                        "titulo": (meta or {}).get("titulo", ""),
                        "grupo": chave,
                        "pasta": str(pasta),
                        "estado_arte": estado_i,
                        "transparente_pct": pct_i,
                        "serie": (meta or {}).get("serie", ""),
                        "preco": (meta or {}).get("preco", ""),
                        "dimensoes": (meta or {}).get("dimensoes", ""),
                        "proporcao": (meta or {}).get("proporcao", ""),
                        "uso": (meta or {}).get("uso", ""),
                        "postado": bool((meta or {}).get("postado")),
                        "formato": (meta or {}).get("formato", "")
                        or ("story" if "story" in arq.name.lower() else ""),
                        "dia_palacio": (meta or {}).get("dia_palacio", ""),
                        "observacao": (meta or {}).get("observacao", ""),
                        "palacio_id": (meta or {}).get("palacio_id"),
                        "tamanho_bytes": arq.stat().st_size,
                        "thumb": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=200",
                        "full": f"/ponte-admin/arte/foto?g={chave}&a={quote(arq.name)}&w=1200",
                    }
                )
        grupos[chave] = {"rotulo": rotulo, "total": len(itens), "itens": itens}
    unidades = _unidades_artes()
    if unidades:
        for chave in ("acervo", "previas", "recortes"):
            for item in grupos.get(chave, {}).get("itens", []):
                u = unidades.get(item.get("numero") or -1)
                if not u:
                    continue
                if u["titulo"]:
                    item["titulo"] = u["titulo"]
                item["palacio_id"] = u["palacio_id"]
                item["papel"] = u["papel"]
                if u.get("valor") is not None:
                    item["valor"] = u["valor"]
                if u.get("finalidade"):
                    item["finalidade"] = u["finalidade"]
                if u.get("agente"):
                    item["agente"] = u["agente"]
                if u.get("correcao"):
                    item["correcao"] = u["correcao"]
                if u.get("correcao_chamado_id"):
                    item["correcao_chamado_id"] = u["correcao_chamado_id"]
    unidades_nome = _unidades_por_nome()
    if unidades_nome:
        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                u = unidades_nome.get(str(item.get("nome") or "").lower())
                if not u:
                    continue
                if u["titulo"]:
                    item["titulo"] = u["titulo"]
                if u["serie"]:
                    item["serie"] = u["serie"]
                if u["preco"]:
                    item["preco"] = u["preco"]
                if u["arte_numero"] is not None:
                    item["arte_numero"] = u["arte_numero"]
                if u["palacio_id"] is not None:
                    item["palacio_id"] = u["palacio_id"]
                if u["papel"]:
                    item["papel"] = u["papel"]
                if u.get("valor") is not None:
                    item["valor"] = u["valor"]
                if u.get("finalidade"):
                    item["finalidade"] = u["finalidade"]
                if u.get("agente"):
                    item["agente"] = u["agente"]
                if u.get("correcao"):
                    item["correcao"] = u["correcao"]
                if u.get("correcao_chamado_id"):
                    item["correcao_chamado_id"] = u["correcao_chamado_id"]
    vinculos = _vinculos_publicacao()
    if vinculos:
        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                lst: list[dict[str, Any]] = []
                if chave in ("acervo", "previas", "recortes"):
                    lst = vinculos.get(("numero", item.get("numero"))) or []
                if not lst:
                    lst = vinculos.get(("nome", str(item.get("nome") or "").lower())) or []
                if not lst:
                    continue
                item["publicacoes"] = lst
                if item.get("palacio_id") is None:
                    item["palacio_id"] = lst[0]["palacio_id"]
                    if not item.get("papel"):
                        item["papel"] = lst[0]["papel"]
    try:
        with db.connect() as _conn:
            _pub_map = {
                int(rp[0]): {
                    "palacio_id": int(rp[0]),
                    "dia": rp[1] or "",
                    "hora": rp[2] or "",
                    "formato": rp[3] or "",
                    "estado_post": rp[4] or "",
                    "feito": bool(rp[5]),
                    "texto": rp[6] or "",
                }
                for rp in _conn.execute(
                    "SELECT id, dia, hora, formato, estado_post, feito, texto FROM palacio_itens"
                ).fetchall()
            }
        for _g_pub in grupos.values():
            for _item_pub in _g_pub.get("itens", []):
                _pid_pub = _item_pub.get("palacio_id")
                if _pid_pub is not None and int(_pid_pub) in _pub_map:
                    _item_pub["pub"] = _pub_map[int(_pid_pub)]
    except Exception:
        pass
    try:
        with db.connect() as _conn:
            submap = {
                int(r[0]): int(r[1])
                for r in _conn.execute(
                    "SELECT id, subtarefa_de FROM palacio_itens"
                    " WHERE subtarefa_de IS NOT NULL AND subtarefa_de != ''"
                )
                if r[1] is not None
            }
    except Exception:
        submap = {}
    if submap:
        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                pid = item.get("palacio_id")
                if pid is None and chave == "posts":
                    pid = item.get("numero")
                cid = submap.get(pid) if pid is not None else None
                if cid is not None:
                    item["campanha_id"] = cid
    if vinculos:
        try:
            with db.connect() as _conn:
                feito_map = {
                    int(r[0]): bool(r[1])
                    for r in _conn.execute("SELECT id, feito FROM palacio_itens")
                }
        except Exception:
            feito_map = {}
        if feito_map:
            for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
                for item in grupos.get(chave, {}).get("itens", []):
                    pubs = item.get("publicacoes") or []
                    if any(feito_map.get(v["palacio_id"]) for v in pubs):
                        item["postado"] = True
    try:
        with db.connect() as _conn:
            camps = {
                int(r[0]): str(r[1] or "")
                for r in _conn.execute(
                    "SELECT id, texto FROM palacio_itens WHERE tipo='campanha'"
                )
            }
            filhos_camp: dict[int, list[int]] = {}
            for r in _conn.execute(
                "SELECT id, subtarefa_de FROM palacio_itens"
                " WHERE subtarefa_de IS NOT NULL ORDER BY dia, id"
            ):
                if r[1] is not None:
                    filhos_camp.setdefault(int(r[1]), []).append(int(r[0]))
            fmt_map = {
                int(r[0]): str(r[1] or "")
                for r in _conn.execute("SELECT id, formato FROM palacio_itens")
            }
    except Exception:
        camps, filhos_camp, fmt_map = {}, {}, {}
    if camps and filhos_camp:
        def _ref_post(pid):
            if pid is None:
                return None
            for cid_camp, lst in filhos_camp.items():
                if pid in lst:
                    pos = lst.index(pid) + 1
                    palavra = {"story": "Story", "reels": "Reel", "carrossel": "Carrossel"}.get(
                        fmt_map.get(pid, ""), "Post"
                    )
                    return {
                        "campanha_id": cid_camp,
                        "campanha_nome": camps.get(cid_camp, ""),
                        "posicao": pos,
                        "total": len(lst),
                        "rotulo": f"{palavra} {pos}/{len(lst)}",
                    }
            return None

        for chave in ("acervo", "previas", "recortes", "flash", "curadoria", "posts"):
            for item in grupos.get(chave, {}).get("itens", []):
                pid = item.get("numero") if chave == "posts" else item.get("palacio_id")
                ref = _ref_post(pid)
                if ref:
                    item["post_ref"] = ref
    # Verdade do Palco = conteudo das pastas (decisao do Marcus, 11/12): nada
    # se esconde por allowlist. `confirmados` segue no retorno so como
    # metadado (quem o upload/montagem marcou), nunca como filtro.
    confirmados = _nomes_arte_confirmada()
    pilhas_debug: list[dict[str, Any]] = []
    avulsas_debug: list[dict[str, Any]] = list(grupos.get("acervo", {}).get("itens", []))
    for _it_posts in grupos.get("posts", {}).get("itens", []):
        _pid_posts = _it_posts.get("palacio_id")
        if _pid_posts is None:
            _pid_posts = _it_posts.get("numero")
        if _pid_posts is None and not _it_posts.get("publicacoes"):
            avulsas_debug.append(_it_posts)
    avulsas_debug.extend(grupos.get("fundos", {}).get("itens", []))

    def _pilha(
        chave_p: str, rotulo_p: str, itens_p: list[dict[str, Any]], tipo_p: str = "post"
    ) -> dict[str, Any]:
        return {
            "chave": chave_p,
            "rotulo": rotulo_p,
            "tipo": tipo_p,
            "itens": sorted(itens_p, key=lambda x: str(x.get("nome") or "")),
            "postados": sum(1 for it in itens_p if it.get("postado")),
        }

    for chave, g in grupos.items():
        if chave == "acervo" or not g["total"]:
            continue
        if chave in ("posts", "fundos"):
            continue
        else:
            pilhas_debug.append(_pilha(chave, g["rotulo"], g["itens"], "colecao"))

    try:
        with db.connect() as _conn_sub:
            texto_map = {
                int(r[0]): str(r[1] or "")
                for r in _conn_sub.execute("SELECT id, texto FROM palacio_itens")
            }
            dia_map = {
                int(r[0]): str(r[1] or "")
                for r in _conn_sub.execute("SELECT id, dia FROM palacio_itens")
            }
    except Exception:
        texto_map, dia_map = {}, {}

    subpilhas: list[dict[str, Any]] = []
    try:
        por_pid2: dict[int, list[dict[str, Any]]] = {}
        for _g in grupos.values():
            for _it in _g["itens"]:
                _pid = _it.get("palacio_id")
                if _pid is not None:
                    por_pid2.setdefault(int(_pid), []).append(_it)

        def _montar_sub(
            chave_s: str,
            rotulo_s: str,
            tipo_s: str,
            pids_s: list[int],
            itens_s: list[dict[str, Any]],
        ) -> dict[str, Any]:
            d = _pilha(chave_s, rotulo_s, itens_s, tipo_s)
            d["campanha_id"] = submap.get(pids_s[0]) if pids_s else None
            d["pais"] = sorted({f"campanha-{submap[p]}" for p in pids_s if p in submap})
            d["palacio_ids"] = sorted(pids_s)
            if not d["pais"] and tipo_s == "post" and pids_s:
                _pid0 = pids_s[0]
                _dia0 = dia_map.get(_pid0, "")
                _dia_curto = f"{_dia0[8:10]}/{_dia0[5:7]}" if len(_dia0) >= 10 else ""
                _base0 = (texto_map.get(_pid0, "") or "").strip()
                _palavra0 = {"story": "Story", "reels": "Reel", "carrossel": "Carrossel"}.get(
                    fmt_map.get(_pid0, ""), "Post"
                )
                if _dia_curto and not _base0.lower().startswith(
                    ("post", "carrossel", "story", "reel")
                ):
                    d["rotulo"] = (
                        f"{_palavra0} dia {_dia_curto} — {_base0[:48]}"
                        if _base0
                        else f"{_palavra0} dia {_dia_curto} (#{_pid0})"
                    )
            return d

        grupos_story: dict[str, list[int]] = {}
        for _pid in por_pid2:
            if fmt_map.get(_pid) == "story":
                _dia = dia_map.get(_pid, "")
                _chave_story = f"story-{_dia.replace('-', '')}" if _dia else f"story-{_pid}"
                grupos_story.setdefault(_chave_story, []).append(_pid)
        for _chave_story, _pids in grupos_story.items():
            _itens_story: list[dict[str, Any]] = []
            _vistos_story: set[str] = set()
            for _pid in _pids:
                for _it in por_pid2[_pid]:
                    _marca = f'{_it.get("grupo")}:{_it.get("nome")}'
                    if _marca not in _vistos_story:
                        _vistos_story.add(_marca)
                        _itens_story.append(_it)
            _dia0 = dia_map.get(_pids[0], "") if _pids else ""
            _rot_story = f"Story {_dia0[8:10]}/{_dia0[5:7]}" if len(_dia0) >= 10 else "Story"
            subpilhas.append(
                _montar_sub(_chave_story, _rot_story, "story", sorted(_pids), _itens_story)
            )
        _pids_story = {p for _lst in grupos_story.values() for p in _lst}
        for _pid in sorted(por_pid2):
            if _pid in _pids_story:
                continue
            _fmt = fmt_map.get(_pid, "post")
            _tipo_post = "story" if _fmt == "story" else "post"
            _rot_post = (texto_map.get(_pid, "") or f"#{_pid}")[:48]
            subpilhas.append(
                _montar_sub(f"post-{_pid}", _rot_post, _tipo_post, [_pid], por_pid2[_pid])
            )
    except Exception:
        subpilhas = []

    if camps and filhos_camp:
        _rotulos_bd = {str(pb.get("rotulo") or "") for pb in _pilhas_arte_bd()}
        _final_ano_existe = "Campanha Final de Ano" in _rotulos_bd
        por_pid: dict[int, list[dict[str, Any]]] = {}
        for g in grupos.values():
            for it in g["itens"]:
                pid = it.get("palacio_id")
                if pid is None:
                    continue
                por_pid.setdefault(int(pid), []).append(it)
        for cid, nome_camp in camps.items():
            itens_c: list[dict[str, Any]] = []
            vistos: set[str] = set()
            for pid in filhos_camp.get(cid, []):
                for it in por_pid.get(int(pid), []):
                    marca = f'{it.get("grupo")}:{it.get("nome")}'
                    if marca in vistos:
                        continue
                    vistos.add(marca)
                    itens_c.append(it)
            if itens_c and not (cid == 96 and _final_ano_existe):
                pilhas_debug.append(_pilha(f"campanha-{cid}", nome_camp, itens_c, "campanha"))

    try:
        pilhas_bd = _pilhas_arte_bd()
    except Exception:
        pilhas_bd = []
    if pilhas_bd:
        por_item: dict[str, dict[str, Any]] = {}
        for g in grupos.values():
            for it in g["itens"]:
                por_item[f'{it.get("grupo")}:{it.get("nome")}'] = it
        for pb in pilhas_bd:
            itens_b = [por_item[m] for m in pb["itens"] if m in por_item]
            if not itens_b:
                continue
            tipo_b = (
                "campanha"
                if str(pb["rotulo"]).strip().lower().startswith("campanha")
                else "minha"
            )
            pilhas_debug.append(_pilha(pb["chave"], pb["rotulo"], itens_b, tipo_b))

    _camp_bd: dict[str, int] = {}
    for _p in pilhas_debug:
        if _p.get("tipo") != "campanha":
            continue
        _rot_camp = str(_p.get("rotulo") or "").strip().lower()
        for _cid_camp, _nome_camp in (camps or {}).items():
            _nc_camp = str(_nome_camp).strip().lower()
            if _rot_camp and _nc_camp and (
                _rot_camp in _nc_camp
                or _nc_camp in _rot_camp
                or ("final de ano" in _rot_camp and "fim de ano" in _nc_camp)
            ):
                _camp_bd[_p["chave"]] = int(_cid_camp)
                break
    for _p in pilhas_debug:
        if _p.get("tipo") not in ("campanha", "minha"):
            continue
        _marcas_pilha = {f'{_it.get("grupo")}:{_it.get("nome")}' for _it in _p["itens"]}
        _pids_pilha = {
            int(_it["palacio_id"])
            for _it in _p["itens"]
            if _it.get("palacio_id") is not None
        }
        _cid_vinculado = _camp_bd.get(_p["chave"])
        if _cid_vinculado is not None:
            _p["campanha_id"] = _cid_vinculado
        for _sp in subpilhas:
            _marcas_sp = {f'{_it.get("grupo")}:{_it.get("nome")}' for _it in _sp["itens"]}
            _pids_sp = {int(x) for x in (_sp.get("palacio_ids") or [])}
            _mesma_campanha = _cid_vinculado is not None and (
                _sp.get("campanha_id") == _cid_vinculado
                or f"campanha-{_cid_vinculado}" in (_sp.get("pais") or [])
            )
            if (
                _marcas_sp
                and (
                    _marcas_sp <= _marcas_pilha
                    or (_pids_sp and _pids_sp & _pids_pilha)
                    or _mesma_campanha
                )
                and _p["chave"] not in _sp["pais"]
            ):
                _sp["pais"] = sorted([*_sp["pais"], _p["chave"]])
    for _sp in subpilhas:
        if not _sp["pais"]:
            pilhas_debug.append(_sp)
    for _p in pilhas_debug:
        _filhas = [_sp for _sp in subpilhas if _p["chave"] in _sp.get("pais", [])]
        _p["cartas"] = len(_p["itens"])
        _p["posts"] = sum(1 for _sp in _filhas if _sp.get("tipo") == "post")
        _p["stories"] = sum(1 for _sp in _filhas if _sp.get("tipo") == "story")

    return {
        "ok": True,
        "drive_ok": pasta_drive.is_dir(),
        "gerado_em": db.iso(),
        "grupos": grupos,
        "series": sorted(series),
        "pilhas": pilhas_debug,
        "subpilhas": subpilhas,
        "avulsas": avulsas_debug,
        "confirmados": sorted(confirmados),
    }


_ARTES_THUMB_CACHE: dict[tuple[str, int, int], tuple[bytes, str]] = {}


def _miniatura_arte(alvo: Path, largura: int) -> tuple[bytes, str]:
    mime = _EXTS_FOTO.get(alvo.suffix.lower(), "application/octet-stream")
    try:
        chave = (str(alvo), alvo.stat().st_mtime_ns, largura)
    except OSError:
        return alvo.read_bytes(), mime
    em_cache = _ARTES_THUMB_CACHE.get(chave)
    if em_cache is not None:
        return em_cache
    dados = alvo.read_bytes()
    resultado: tuple[bytes, str] = (dados, mime)
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(dados)) as img:
            if img.width > largura:
                img.thumbnail((largura, largura))
                saida = BytesIO()
                if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                    img.save(saida, format="PNG", optimize=True)
                    resultado = (saida.getvalue(), "image/png")
                else:
                    img.convert("RGB").save(saida, format="JPEG", quality=82)
                    resultado = (saida.getvalue(), "image/jpeg")
    except Exception:
        resultado = (dados, mime)
    if len(_ARTES_THUMB_CACHE) > 400:
        _ARTES_THUMB_CACHE.pop(next(iter(_ARTES_THUMB_CACHE)))
    _ARTES_THUMB_CACHE[chave] = resultado
    return resultado


def gerar_manifesto_entregas(pasta_drive: Path | None = None) -> dict[str, Any]:
    """Gera `01 - Raven para Mercurio/manifesto_entregas.json` (incluindo os 62 PNGs) sem vazar PII."""
    pasta_drive = pasta_drive or DRIVE_MERCURIO_PADRAO
    pasta_entregas = pasta_drive / "01 - Raven para Mercurio"
    manifesto_path = pasta_entregas / "manifesto_entregas.json"

    cache_sha: dict[tuple[str, int, str], str] = {}
    assinatura_anterior: list[tuple[str, int, str]] = []
    if manifesto_path.is_file():
        try:
            ant = json.loads(manifesto_path.read_text(encoding="utf-8"))
            for item in ant.get("entregas", []):
                chave = (
                    str(item.get("nome") or ""),
                    int(item.get("tamanho_bytes") or 0),
                    str(item.get("atualizado_em") or ""),
                )
                cache_sha[chave] = str(item.get("sha256_curto") or "")
                assinatura_anterior.append(chave)
        except (OSError, ValueError):
            pass

    entregas: list[dict[str, Any]] = []
    assinatura_atual: list[tuple[str, int, str]] = []
    if pasta_entregas.is_dir():
        ignorar = {"desktop.ini", "manifesto_entregas.json", "credencial-ponte-tailscale.md"}
        candidatos: list[tuple[str, Path]] = []
        for arq in sorted(pasta_entregas.iterdir()):
            if arq.is_file() and arq.name.lower() not in ignorar:
                candidatos.append((arq.name, arq))
        pasta_pngs = pasta_entregas / "todos_desenhos_transparentes"
        if pasta_pngs.is_dir():
            for arq in sorted(pasta_pngs.iterdir()):
                if arq.is_file() and arq.suffix.lower() == ".png":
                    candidatos.append((f"todos_desenhos_transparentes/{arq.name}", arq))

        for nome_rel, arq in candidatos:
            stat = arq.stat()
            atual_em = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(timespec="seconds")
            chave = (nome_rel, stat.st_size, atual_em)
            assinatura_atual.append(chave)
            sha = cache_sha.get(chave)
            if sha is None:
                sha = _hash_arquivo_entrega(arq, stat.st_size)
            entregas.append(
                {
                    "nome": nome_rel,
                    "extensao": arq.suffix.lower().lstrip("."),
                    "tamanho_bytes": stat.st_size,
                    "atualizado_em": atual_em,
                    "sha256_curto": sha,
                }
            )

    manifesto = {
        "ok": True,
        "gerado_em": db.iso(),
        "pasta": "01 - Raven para Mercurio",
        "total_entregas": len(entregas),
        "entregas": entregas,
    }
    if pasta_drive.is_dir() and (assinatura_atual != assinatura_anterior or not manifesto_path.is_file()):
        pasta_entregas.mkdir(parents=True, exist_ok=True)
        manifesto_path.write_text(
            json.dumps(manifesto, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    return manifesto


def _pauta_palacio_estendida() -> dict[str, Any]:
    """Itens abertos do Palácio até ao fim da temporada estendida (15/01/2027)."""
    inicio = datetime.now().date().isoformat()
    fim = "2027-01-15"
    try:
        with db.connect() as con:
            rows = con.execute(
                "SELECT id, dia, hora, tipo, texto, materia, prioridade, status, estado_post, formato "
                "FROM palacio_itens WHERE feito = 0 AND dia BETWEEN ? AND ? ORDER BY dia, hora, id",
                (inicio, fim),
            ).fetchall()
        itens = [dict(r) for r in rows]
    except Exception:
        itens = []
    return {
        "de": inicio,
        "ate": fim,
        "total": len(itens),
        "itens_2027": [i for i in itens if str(i.get("dia") or "") >= "2027-01-01"],
        "itens": itens,
    }


def _dms_listas() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Listas operacionais da cota: enviadas hoje (UTC) e pendentes de DM."""
    try:
        with db.connect() as con:
            enviadas = [
                dict(r)
                for r in con.execute(
                    "SELECT i.id AS id, i.cliente_id AS cliente_id, c.nome AS nome, "
                    "c.instagram AS instagram, i.quando AS quando, i.texto AS texto "
                    "FROM interacoes i LEFT JOIN clientes c ON c.id = i.cliente_id "
                    "WHERE i.tipo = 'mensagem' AND i.canal = 'instagram' AND i.direcao = 'saiu' "
                    "AND i.quando >= date('now') AND i.quando < date('now', '+1 day') "
                    "ORDER BY i.quando, i.id"
                ).fetchall()
            ]
            pendentes = [
                dict(r)
                for r in con.execute(
                    "SELECT i.id AS id, i.cliente_id AS cliente_id, c.nome AS nome, "
                    "c.instagram AS instagram, i.quando AS quando, i.texto AS texto "
                    "FROM interacoes i LEFT JOIN clientes c ON c.id = i.cliente_id "
                    "WHERE i.tipo = 'mensagem' AND i.canal = 'instagram' AND i.direcao = 'pendente' "
                    "ORDER BY i.id"
                ).fetchall()
            ]
    except Exception:
        return [], []
    for item in enviadas + pendentes:
        if item.get("texto"):
            item["texto"] = str(item["texto"])[:160]
    return enviadas, pendentes


def pauta_agenda(pasta_drive: Path | None = None) -> dict[str, Any]:
    """Calcula a pauta editorial semanal a partir da agenda real + consentimentos."""
    pasta_drive = pasta_drive or DRIVE_MERCURIO_PADRAO
    ag = api.agenda_unificada({"fonte": "estudio"})
    semana = ag.get("semana") or {}
    dias = semana.get("dias") or []
    sessoes_semana = sum(int(d.get("total") or 0) for d in dias)
    horas_semana = round(sum(float(d.get("horas") or 0.0) for d in dias), 2)

    dados_cli = api.clientes()
    sit = dados_cli.get("contagens_situacao") or {}
    consentidos_anon: list[dict[str, str]] = []
    for c in dados_cli.get("clientes") or []:
        if c.get("consentimento"):
            consentidos_anon.append(
                {
                    "categoria": str(c.get("categoria") or ""),
                    "ideia": str(c.get("ideia") or "Projeto autoral"),
                    "ultima_tatuagem": str(c.get("ultima_tatuagem") or ""),
                }
            )

    modo = "agenda_vazia" if sessoes_semana == 0 else "agenda_ativa"
    diretriz = (
        "Agenda da semana vazia: priorizar follow-up de Ato 1/Ato 2 e posts com CTA direto para Ver Projetos Disponíveis."
        if modo == "agenda_vazia"
        else "Agenda da semana ativa: publicar inscrições na pele com consentimento registrado e abrir horários da próxima semana."
    )
    manifesto = gerar_manifesto_entregas(pasta_drive)
    dms_enviadas_hoje, dms_pendentes_lista = _dms_listas()
    try:
        with db.connect() as _con:
            dms_hoje = interacoes_mod.contar_dms_hoje(_con)
            dms_pendentes = interacoes_mod.contar_dms_pendentes(_con)
    except Exception:
        dms_hoje = 0
        dms_pendentes = 0
    return {
        "ok": True,
        "semana_inicio": semana.get("inicio", ""),
        "semana_fim": semana.get("fim", ""),
        "temporada": {
            "curitiba_ate": "2026-12-15",
            "tribo_do_sol_sc_inicio": "2026-12-16",
            "tribo_do_sol_sc_fim": "2027-01-15",
            "estendida_ate": "2027-01-15",
            "resumo": "Curitiba até 15/12/2026 · Estúdio Tribo do Sol (SC) de 16/12/2026 a 15/01/2027",
        },
        "pauta_palacio": _pauta_palacio_estendida(),
        "dms_hoje": dms_hoje,
        "dms_pendentes": dms_pendentes,
        "teto_dms": interacoes_mod.TETO_DMS_DIA,
        "dms_enviadas_hoje": dms_enviadas_hoje,
        "dms_pendentes_lista": dms_pendentes_lista,
        "modo": modo,
        "diretriz": diretriz,
        "sessoes_semana": sessoes_semana,
        "horas_semana": horas_semana,
        "funil": {
            "aguardando_ato1": int(sit.get("aguardando", 0)),
            "mostrei_ato2": int(sit.get("mostrei", 0)),
            "respondeu": int(sit.get("respondeu", 0)),
            "vencidos": int(dados_cli.get("vencidos_total", 0)),
        },
        "arquivo_vivo_consentidos_total": len(consentidos_anon),
        "arquivo_vivo_elegiveis": consentidos_anon,
        "total_entregas_manifesto": manifesto["total_entregas"],
    }


def emitir_chamado_raven(
    assunto: str,
    mensagem: str,
    *,
    prioridade: str = "",
    categoria: str = "geral",
    acao_requerida: str = "",
    prazo_em: str = "",
    expira_em: str = "",
    foto: str = "",
    foto_base64: str = "",
    foto_nome: str = "",
    tipo_midia: str = "",
    cliente_id: Any = None,
    cliente_nome: str = "",
    caminho: Path | None = None,
    em_resposta_a: str = "",
    palacio_id: Any = None,
) -> dict[str, Any]:
    """Regista um chamado direto da Raven para o Mercúrio com prioridade e ação requerida."""
    alvo = caminho or CHAMADOS_PATH_PADRAO
    caixa = _ler_caixa_chamados(alvo)
    item = chamados_store.emitir_item_raven(
        assunto,
        mensagem,
        prioridade=prioridade,
        categoria=categoria,
        acao_requerida=acao_requerida,
        prazo_em=prazo_em,
        expira_em=expira_em,
        foto=foto,
        foto_base64=foto_base64,
        foto_nome=foto_nome,
        tipo_midia=tipo_midia,
        cliente_id=cliente_id,
        cliente_nome=cliente_nome,
        caminho=alvo,
        caixa=caixa,
        em_resposta_a=em_resposta_a,
        palacio_id=palacio_id,
    )
    _gravar_caixa_chamados(caixa, alvo)
    _registrar_passe_do_chamado(item)
    return item


def listar_chamados(caminho: Path | None = None) -> dict[str, Any]:
    """Lista a caixa. Um GET é só leitura: ==nunca marca como lido==.

    Quem marca é a ação (responder/resolver). Assim «o que está pendente para
    mim» sobrevive à ausência do agente — olhar não consome estado. E as
    contagens correm sobre a caixa inteira, não sobre a última página, para que
    `/chamados` e `/index` nunca discordem sobre a mesma verdade.
    """
    alvo = caminho or CHAMADOS_PATH_PADRAO
    caixa = _ler_caixa_chamados(alvo)
    msgs = caixa.get("mensagens", [])
    abertas = [m for m in msgs if not m.get("resolvido")]
    urgentes = [m for m in msgs if _eh_urgente_real(m)]
    prioritarios = [m for m in msgs if _eh_prioritario_aberto(m)]
    nao_lidos_para_mercurio = sum(
        1 for m in abertas if m.get("para") == "Mercurio" and not m.get("lido_por_mercurio")
    )
    return {
        "ok": True,
        "total": len(msgs),
        "abertos_total": len(abertas),
        "urgentes_abertos": len(urgentes),
        "prioritarios_abertos": len(prioritarios),
        "nao_lidos_para_mercurio": nao_lidos_para_mercurio,
        "mensagens": _ordenar_chamados(msgs[-30:]),
    }


def argumentar_chamado(
    payload: dict[str, Any],
    caminho: Path | None = None,
) -> dict[str, Any]:
    """Regista um argumento/resposta num chamado existente (compositor do Radar).

    Modos: `comentar` (observador — sem acao_requerida, nao transfere a vez)
    e `passar` (pede acao ao outro — transfere a obrigacao). Carimba no
    chamado-pai o visto real de quem argumentou (`visto_por[autor]`).
    """
    alvo = Path(caminho) if caminho else CHAMADOS_PATH_PADRAO
    parent_id = str(payload.get("id") or payload.get("em_resposta_a") or "").strip()
    texto = str(payload.get("mensagem") or payload.get("texto") or "").strip()
    if not parent_id:
        raise ValueError("id do chamado obrigatorio")
    modo = str(payload.get("modo") or "comentar").strip().lower()
    if modo not in ("comentar", "passar", "pausar", "retomar"):
        raise ValueError("modo invalido (comentar|passar|pausar|retomar)")
    autor = str(payload.get("autor") or "Marcus").strip() or "Marcus"
    if autor not in ("Raven", "Mercurio", "Marcus"):
        autor = "Marcus"
    if modo in ("pausar", "retomar") and autor != "Marcus":
        raise ValueError("pausa e do admin (Marcus)")

    caixa = _ler_caixa_chamados(alvo)
    pai = next((m for m in caixa.get("mensagens", []) if m.get("id") == parent_id), None)
    if pai is None:
        raise ValueError("chamado pai nao encontrado")

    if autor == pai.get("de"):
        para = str(pai.get("para") or "Mercurio")
    elif autor == "Marcus":
        para = str(pai.get("para") or pai.get("de") or "Raven")
    else:
        para = str(pai.get("de") or "Raven")

    para_pedido = str(payload.get("para") or "").strip()
    if para_pedido in ("Raven", "Mercurio", "Marcus") and para_pedido != autor:
        para = para_pedido

    if not texto:
        if modo == "passar":
            texto = str(payload.get("acao_requerida") or f"Passar a vez para {para}.")[:4000]
        elif modo == "pausar":
            texto = f"{autor} pausou este chamado."
        elif modo == "retomar":
            texto = f"{autor} retomou este chamado."
        else:
            raise ValueError("mensagem obrigatoria")

    acao = ""
    if modo == "passar":
        acao = str(payload.get("acao_requerida") or texto)[:240]

    # O argumento herda a tarefa do pai (ou a do payload): sem `palacio_id`
    # nao ha passe registado, mesmo em modo `passar`.
    palacio_id = chamados_store.normalizar_palacio_id(
        payload.get("palacio_id") if payload.get("palacio_id") is not None else pai.get("palacio_id")
    )

    # Anti-duplicado: repetir o mesmo argumento no mesmo pai em <120s (ex.:
    # duplo clique no Passar) devolve o registo existente, nao cria outro.
    agora = datetime.now(timezone.utc)
    for existente in reversed(caixa.get("mensagens", [])):
        if (
            existente.get("em_resposta_a") == parent_id
            and existente.get("de") == autor
            and existente.get("modo") == modo
            and existente.get("mensagem") == texto
        ):
            try:
                qdo = datetime.fromisoformat(str(existente.get("quando") or ""))
            except ValueError:
                continue
            if qdo.tzinfo is None:
                qdo = qdo.replace(tzinfo=timezone.utc)
            if abs((agora - qdo).total_seconds()) <= 120:
                return {"ok": True, "chamado": existente, "registrado": existente, "duplicado": True}

    item = {
        "id": f"chm_{int(time.time())}_{secrets.token_hex(3)}",
        "quando": db.iso(),
        "de": autor,
        "para": para,
        "em_resposta_a": parent_id,
        "palacio_id": palacio_id,
        "prioridade": pai.get("prioridade") or "normal",
        "categoria": pai.get("categoria") or "geral",
        "acao_requerida": acao,
        "prazo_em": str(payload.get("prazo_em") or pai.get("prazo_em") or ""),
        "expira_em": "",
        "foto": "",
        "fotos": [],
        "tipo_midia": "",
        "cliente_id": pai.get("cliente_id"),
        "cliente_nome": str(pai.get("cliente_name") or pai.get("cliente_nome") or ""),
        "assunto": f"Re: {pai.get('assunto') or 'chamado'}"[:160],
        "mensagem": texto[:4000],
        "modo": modo,
        "lido_por_mercurio": False,
        "resolvido": False,
    }
    caixa.setdefault("mensagens", []).append(item)

    vistos = dict(pai.get("visto_por") or {})
    vistos[autor] = item["quando"]
    pai["visto_por"] = vistos
    pai["ultimo_visto_por"] = autor
    pai["ultimo_visto_em"] = item["quando"]
    if autor == "Mercurio":
        pai["lido_por_mercurio"] = True
        pai["lido_em"] = item["quando"]

    if modo in ("pausar", "retomar"):
        por_id_local = {m.get("id"): m for m in caixa.get("mensagens", []) if m.get("id")}
        raiz_pausa = pai
        vistos_p: set[str] = set()
        while True:
            pai_id_raiz = str(raiz_pausa.get("em_resposta_a") or "")
            if not pai_id_raiz or pai_id_raiz in vistos_p or pai_id_raiz not in por_id_local:
                break
            vistos_p.add(str(raiz_pausa.get("id") or ""))
            raiz_pausa = por_id_local[pai_id_raiz]
        pausas = raiz_pausa.get("pausas") or []
        if modo == "pausar":
            if pausas and not pausas[-1].get("ate"):
                raise ValueError("chamado ja esta pausado")
            pausas.append({"de": item["quando"], "ate": None, "por": autor})
        else:
            if not pausas or pausas[-1].get("ate"):
                raise ValueError("chamado nao esta pausado")
            pausas[-1]["ate"] = item["quando"]
        raiz_pausa["pausas"] = pausas

    _gravar_caixa_chamados(caixa, alvo)
    resposta: dict[str, Any] = {"ok": True, "chamado": item, "registrado": item}
    passe = _registrar_passe_do_chamado(item)
    if passe is not None:
        resposta["passe"] = passe
    return resposta


def _registrar_passe_do_chamado(item: dict[str, Any]) -> dict[str, Any] | None:
    """Sinal (i): se o chamado e' um passe, regista-o na tarefa do Palacio.

    O passe e' derivado do chamado, nunca o contrario: uma falha aqui
    (banco fechado, tarefa inexistente) nunca quebra o chamado.
    """
    try:
        # Passar db.DB_PATH explicito: o default de db.connect() fica preso
        # ao valor do import, e o teste aponta db.DB_PATH para um banco temp.
        conn = db.connect(db.DB_PATH)
    except Exception:
        return None
    try:
        return passes.detectar_e_registrar_passe(conn, item)
    except Exception:
        return None
    finally:
        conn.close()


def responder_chamado_mercurio(
    payload: dict[str, Any],
    caminho: Path | None = None,
) -> dict[str, Any]:
    alvo = caminho or CHAMADOS_PATH_PADRAO
    caixa = _ler_caixa_chamados(alvo)
    item = chamados_store.criar_item_mercurio(payload, caixa, exigir_resposta=True)
    _gravar_caixa_chamados(caixa, alvo)
    resposta: dict[str, Any] = {"ok": True, "registrado": item}
    passe = _registrar_passe_do_chamado(item)
    if passe is not None:
        resposta["passe"] = passe
    return resposta


def criar_chamado_mercurio(
    payload: dict[str, Any],
    caminho: Path | None = None,
) -> dict[str, Any]:
    """Permite ao Mercúrio abrir um chamado avulso do zero sem depender de `em_resposta_a`."""
    alvo = caminho or CHAMADOS_PATH_PADRAO
    caixa = _ler_caixa_chamados(alvo)
    item = chamados_store.criar_item_mercurio(payload, caixa, exigir_resposta=False)
    _gravar_caixa_chamados(caixa, alvo)
    resposta: dict[str, Any] = {"ok": True, "chamado": item, "registrado": item}
    passe = _registrar_passe_do_chamado(item)
    if passe is not None:
        resposta["passe"] = passe
    return resposta


def _xp_ganho_no_fecho(m: dict[str, Any], mensagens: list[dict[str, Any]] | None = None) -> int:
    """Pontos que o fecho deste chamado vale no placar (espelha calcular_placar_agentes).

    Penalidade de espera REAL: 1 pt por cada 30 min de vida do fio (raiz,
    pausas descontadas), teto 25; o credito nunca desce abaixo de +2 quando
    ha base — no teto qualquer agente ainda coleta o minimo ao resolver.
    """
    try:
        obs = chamados_higiene._eh_observado_sem_acao(m)
    except Exception:
        obs = False
    prio = str(m.get("prioridade") or "normal").lower()
    correcao = prio in ("urgente", "alta") or str(m.get("categoria") or "").lower() == "incidente"
    extra = max(0, int(m.get("xp_bonus") or 0))
    para = str(m.get("para") or "")
    de = str(m.get("de") or "")
    base = 0
    if para == "Raven":
        if not obs:
            base = 10 + (15 if correcao else 0)
    elif para == "Mercurio":
        base = 10 + (15 if correcao else 0)
    elif de == "Mercurio" and not obs:
        base = 10 + (15 if correcao else 0)
    bruto = base + extra
    if bruto <= 0:
        return 0
    por_id_local = {x.get("id"): x for x in (mensagens or []) if x.get("id")}
    raiz = m
    vistos: set[str] = set()
    while True:
        pai_id = str(raiz.get("em_resposta_a") or "")
        if not pai_id or pai_id in vistos or pai_id not in por_id_local:
            break
        vistos.add(str(raiz.get("id") or ""))
        raiz = por_id_local[pai_id]
    ini = chamados_higiene._parse_iso(str(raiz.get("quando") or ""))
    if ini is None:
        return max(2, bruto)
    agora = datetime.now(timezone.utc)
    pausa_seg = 0.0
    for p in raiz.get("pausas") or []:
        p_ini = chamados_higiene._parse_iso(str(p.get("de") or ""))
        if p_ini is None:
            continue
        p_fim = chamados_higiene._parse_iso(str(p.get("ate") or "")) or agora
        pausa_seg += max(0.0, (min(p_fim, agora) - max(p_ini, ini)).total_seconds())
    espera_min = max(0.0, (agora - ini).total_seconds() / 60.0 - pausa_seg / 60.0)
    penalidade = min(25, int(espera_min // 30))
    return max(2, bruto - penalidade)


def resolver_chamado(
    payload: dict[str, Any],
    caminho: Path | None = None,
) -> dict[str, Any]:
    """Marca ou reabre um chamado como resolvido para limpar o alerta de urgência."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    alvo = caminho or CHAMADOS_PATH_PADRAO
    alvo_id = str(payload.get("id") or "").strip()
    if not alvo_id:
        raise ValueError("campo 'id' obrigatorio")
    resolvido = bool(payload.get("resolvido", True))
    autor = str(payload.get("autor") or payload.get("resolvido_por") or "Mercurio").strip()[:60]
    caixa = _ler_caixa_chamados(alvo)
    encontrado = None
    for m in caixa.get("mensagens", []):
        if m.get("id") == alvo_id:
            if resolvido and m.get("resolvido"):
                # Ja resolvido/expirado: nao reescreve auditoria nem credita outra vez.
                encontrado = m
                break
            if any(k in payload for k in ("prioridade", "para", "xp_bonus")):
                chamados_store.aplicar_edicao_chamado(payload, caixa, caminho=alvo)
            if resolvido and not m.get("resolvido"):
                m["xp_ganho"] = _xp_ganho_no_fecho(m, caixa.get("mensagens"))
                m["xp_por"] = autor
            if not resolvido:
                m["xp_ganho"] = 0
                m["xp_por"] = ""
            m["resolvido"] = resolvido
            m["resolvido_em"] = db.iso() if resolvido else ""
            m["resolvido_por"] = autor if resolvido else ""
            encontrado = m
            break
    if encontrado is None:
        raise ValueError(f"chamado nao encontrado: {alvo_id}")
    _gravar_caixa_chamados(caixa, alvo)
    return {"ok": True, "chamado": encontrado}


def editar_chamado(
    payload: dict[str, Any],
    caminho: Path | None = None,
) -> dict[str, Any]:
    """Edita assunto, mensagem, prioridade, categoria, acao_requerida, cliente_id ou foto."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    alvo = caminho or CHAMADOS_PATH_PADRAO
    caixa = _ler_caixa_chamados(alvo)
    encontrado = chamados_store.aplicar_edicao_chamado(payload, caixa, caminho=alvo)
    _gravar_caixa_chamados(caixa, alvo)
    return {"ok": True, "chamado": encontrado}


def remover_chamado(
    payload: dict[str, Any],
    caminho: Path | None = None,
) -> dict[str, Any]:
    """Remove um chamado pelo painel administrativo do Marcus."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")
    alvo = caminho or CHAMADOS_PATH_PADRAO
    alvo_id = str(payload.get("id") or "").strip()
    if not alvo_id:
        raise ValueError("campo 'id' obrigatorio")
    caixa = _ler_caixa_chamados(alvo)
    antes = caixa.get("mensagens", [])
    depois = [m for m in antes if m.get("id") != alvo_id]
    if len(depois) == len(antes):
        raise ValueError(f"chamado nao encontrado: {alvo_id}")
    caixa["mensagens"] = depois
    _gravar_caixa_chamados(caixa, alvo)
    return {"ok": True, "removido_id": alvo_id}


def higienizar_chamados(
    payload: dict[str, Any] | None = None,
    caminho: Path | None = None,
    historico_dir: Path | None = None,
) -> dict[str, Any]:
    """Expira vencidos/Observados antigos e arquiva resolvidos para o Macbunto."""
    opts = payload if isinstance(payload, dict) else {}
    alvo = caminho or CHAMADOS_PATH_PADRAO
    caixa = _ler_caixa_chamados(alvo, aplicar_higiene=False)
    resumo = chamados_higiene.higienizar_caixa(
        caixa,
        manter_resolvidos=int(opts.get("manter_resolvidos", 12)),
        forcar_observados=bool(opts.get("forcar_observados", False)),
        historico_dir=historico_dir,
        sincronizar_macbunto=bool(opts.get("sincronizar_macbunto", True)),
    )
    _gravar_caixa_chamados(caixa, alvo)
    return resumo


def ingerir_lote_drive(pasta_drive: Path | None = None) -> dict[str, Any]:
    """Modo Drop-and-Burn local: delega para `ponte_crm.ingerir_lote_drive`."""
    return ponte_crm.ingerir_lote_drive(pasta_drive or DRIVE_MERCURIO_PADRAO)


# ------------------------------------------------------------ OpenAPI 3.1.0


def gerar_openapi(public_base_url: str = PUBLIC_BASE_URL_PADRAO) -> dict[str, Any]:
    """Schema OpenAPI 3.1.0 (delegado para `ponte_openapi`)."""
    return ponte_openapi.gerar_openapi(public_base_url)


# --------------------------------------------------------------- Servidor HTTP


class PonteMuseServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(
        self,
        server_address: tuple[str, int],
        token: str,
        *,
        auditoria_path: Path = AUDITORIA_PATH_PADRAO,
        public_base_url: str = PUBLIC_BASE_URL_PADRAO,
    ):
        super().__init__(server_address, PonteMuseHandler)
        self.muse_token = token
        self.auditoria_path = auditoria_path
        self.public_base_url = public_base_url


class PonteMuseHandler(BaseHTTPRequestHandler):
    server: PonteMuseServer

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return

    def _origem_ip(self) -> str:
        xff = str(self.headers.get("X-Forwarded-For") or "").split(",", 1)[0].strip()
        if xff:
            return xff[:64]
        return self.client_address[0] if self.client_address else "local"

    def _aplicar_cors_painel(self) -> None:
        origem = str(self.headers.get("Origin") or "").strip()
        permitidas = {
            "http://127.0.0.1:8770",
            "http://localhost:8770",
            "http://127.0.0.1:5173",
            "http://localhost:5173",
            "http://127.0.0.1:5174",
            "http://localhost:5174",
        }
        if origem in permitidas:
            self.send_header("Access-Control-Allow-Origin", origem)
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Panel-Token, Authorization")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

    def _responder_json(
        self,
        dados: dict[str, Any],
        status_http: int = 200,
        *,
        rota: str = "",
        detalhe: str = "",
        auditar: bool = True,
    ) -> None:
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(status_http)
        self._aplicar_cors_painel()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(corpo)
        if auditar:
            detalhe_log = detalhe
            consulta = urlparse(self.path).query
            if consulta:
                # Só as CHAVES da query: prova que houve filtro, sem PII.
                chaves = sorted(
                    {par.split("=", 1)[0][:24] for par in consulta.split("&") if par}
                )
                if chaves:
                    detalhe_log = f"{detalhe} | q={','.join(chaves)}".strip(" |")
            _auditar(
                self.server.auditoria_path,
                metodo=self.command or "HTTP",
                rota=rota or normalizar_rota(self.path),
                status_http=status_http,
                origem_ip=self._origem_ip(),
                detalhe=detalhe_log,
            )

    @staticmethod
    def _eh_loopback_ip(bruto: str) -> bool:
        ip = str(bruto or "").strip().lower()
        if ip.startswith("::ffff:"):
            ip = ip[7:]
        return ip in ("127.0.0.1", "::1", "localhost") or ip.startswith("127.")

    def _exigir_auth_painel(self, rota: str) -> bool:
        """Autentica o painel visual do Marcus (bloqueado se vier do Funnel público)."""
        if self.headers.get("Tailscale-Funnel-Request"):
            self._responder_json(
                {"ok": False, "error": "rota exclusiva da Tailnet privada"},
                403,
                rota=rota,
                detalhe="painel_bloqueado_funnel",
            )
            return False
        ip_cliente = self.client_address[0] if self.client_address else ""
        xff = str(self.headers.get("X-Forwarded-For") or "").split(",", 1)[0].strip()
        loopback_puro = self._eh_loopback_ip(ip_cliente) and (
            not xff or self._eh_loopback_ip(xff)
        )
        if loopback_puro:
            return True
        tok_painel = ler_atendimento_token()
        recebido = extrair_token_headers(self.headers)
        if (tok_painel and recebido and secrets.compare_digest(recebido, tok_painel)) or (
            recebido and secrets.compare_digest(recebido, self.server.muse_token)
        ):
            return True
        self._responder_json(
            {"ok": False, "error": "token do painel necessario"},
            401,
            rota=rota,
            detalhe="painel_401",
            auditar=False,
        )
        return False

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self._aplicar_cors_painel()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _exigir_auth(self, rota: str) -> bool:
        if not _verificar_rate_limit():
            self._responder_json(
                {"ok": False, "error": "rate limit excedido, aguarde 60s"},
                429,
                rota=rota,
                detalhe="rate_limit",
            )
            return False
        if not autenticado(self.headers, self.server.muse_token):
            diag = diagnostico_auth_headers(self.headers)
            self._responder_json(
                {
                    "ok": False,
                    "error": "bearer token da Ponte Mercurio invalido ou ausente",
                    "diagnostico_header": diag,
                },
                401,
                rota=rota,
                detalhe=f"auth_falhou:{diag}",
            )
            return False
        return True

    def _ler_json(self, rota: str, limite_bytes: int = MAX_BODY_BYTES) -> dict[str, Any] | None:
        try:
            tamanho = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            tamanho = -1
        if tamanho < 0 or tamanho > limite_bytes:
            self._responder_json(
                {"ok": False, "error": f"payload invalido ou acima de {limite_bytes} bytes"},
                413,
                rota=rota,
                detalhe="payload_grande",
            )
            return None
        bruto = self.rfile.read(tamanho) if tamanho > 0 else b"{}"
        try:
            dados = json.loads(bruto.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._responder_json(
                {"ok": False, "error": "JSON malformado"},
                400,
                rota=rota,
                detalhe="json_invalido",
            )
            return None
        if not isinstance(dados, dict):
            self._responder_json(
                {"ok": False, "error": "corpo JSON deve ser um objeto"},
                400,
                rota=rota,
                detalhe="json_nao_objeto",
            )
            return None
        return dados

    def do_GET(self) -> None:  # noqa: N802
        rota_bruta = urlparse(self.path).path.rstrip("/") or "/"
        if rota_bruta == "/ponte-admin/painel":
            if not self._exigir_auth_painel(rota_bruta):
                return
            self._responder_json(
                painel_admin_dados(
                    auditoria_path=self.server.auditoria_path,
                    public_base_url=self.server.public_base_url,
                ),
                200,
                rota=rota_bruta,
                auditar=False,
            )
            return
        if rota_bruta == "/ponte-admin/arte/chave-gemini":
            if not self._exigir_auth_painel(rota_bruta):
                return
            self._responder_json(
                {"ok": True, "configurada": bool(_ler_gemini_key())},
                200,
                rota=rota_bruta,
                auditar=False,
            )
            return
        if rota_bruta == "/ponte-admin/chamado/foto":
            if not self._exigir_auth_painel(rota_bruta):
                return
            qs = parse_qs(urlparse(self.path).query)
            nome = Path(str((qs.get("arq") or [""])[0])).name
            alvo = CHAMADOS_FOTOS_PADRAO / nome
            if not nome or not alvo.is_file():
                self._responder_json({"ok": False, "error": "foto nao encontrada"}, 404, rota=rota_bruta, auditar=False)
                return
            mime = _EXTS_FOTO.get(alvo.suffix.lower(), "application/octet-stream")
            dados_bin = alvo.read_bytes()
            self.send_response(200)
            self._aplicar_cors_painel()
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(dados_bin)))
            self.send_header("Cache-Control", "private, max-age=300")
            self.end_headers()
            self.wfile.write(dados_bin)
            return
        if rota_bruta == "/ponte-admin/arte/foto":
            if not self._exigir_auth_painel(rota_bruta):
                return
            qs = parse_qs(urlparse(self.path).query)
            grupo = str((qs.get("g") or [""])[0]).strip()
            nome = Path(str((qs.get("a") or [""])[0])).name
            try:
                largura = max(50, min(1200, int(str((qs.get("w") or ["200"])[0]))))
            except ValueError:
                largura = 200
            base = _pastas_artes_debug(DRIVE_MERCURIO_PADRAO).get(grupo, (None, None))[1]
            alvo = (base / nome).resolve() if base is not None and nome else None
            if (
                base is None
                or alvo is None
                or alvo.suffix.lower() not in _EXTS_FOTO
                or not alvo.is_relative_to(base.resolve())
                or not alvo.is_file()
            ):
                self._responder_json({"ok": False, "error": "arte nao encontrada"}, 404, rota=rota_bruta, auditar=False)
                return
            dados_bin, mime = _miniatura_arte(alvo, largura)
            self.send_response(200)
            self._aplicar_cors_painel()
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(dados_bin)))
            self.send_header("Cache-Control", "private, max-age=300")
            self.end_headers()
            self.wfile.write(dados_bin)
            return

        rota = normalizar_rota(self.path)
        if rota in ("/", "/health"):
            caixa = _ler_caixa_chamados()
            msgs_h = caixa.get("mensagens", [])
            pendentes_raven = sum(
                1
                for m in msgs_h
                if not m.get("resolvido") and m.get("para") == "Raven"
            )
            nao_lidos_mercurio = sum(
                1
                for m in msgs_h
                if not m.get("resolvido")
                and m.get("para") == "Mercurio"
                and not m.get("lido_por_mercurio")
            )
            urgentes_h = sum(1 for m in msgs_h if _eh_urgente_real(m))
            prioritarios_h = sum(1 for m in msgs_h if _eh_prioritario_aberto(m))
            self._responder_json(
                {
                    "ok": True,
                    "servico": "ponte-muse-raven",
                    "agente_remoto": "Mercurio",
                    "versao": __version__,
                    "chamados_pendentes_raven": pendentes_raven,
                    "nao_lidos_para_mercurio": nao_lidos_mercurio,
                    "urgentes_abertos": urgentes_h,
                    "prioritarios_abertos": prioritarios_h,
                },
                200,
                rota=rota,
                detalhe="health",
            )
            return

        if rota == "/openapi.json":
            self._responder_json(
                gerar_openapi(self.server.public_base_url),
                200,
                rota=rota,
                detalhe="openapi",
            )
            return

        if rota in ("/docs", "/redoc"):
            self.send_response(302)
            self.send_header("Location", "/muse/openapi.json")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        # Rota que não existe devolve 404 ANTES da auth: assim o Mercúrio
        # distingue «rota inventada» de «token errado» (antes tudo caía em 401).
        if rota not in ROTAS_GET_AUTENTICADAS:
            self._responder_json(
                {
                    "ok": False,
                    "error": f"rota GET desconhecida: {rota}",
                    "dica": "GET /muse/docs devolve o schema OpenAPI 3.1",
                },
                404,
                rota=rota,
                detalhe="404_rota",
            )
            return

        if not self._exigir_auth(rota):
            return

        params = parse_qs(urlparse(self.path).query)
        try:
            if rota == "/status":
                res = api.status()
                res["drive"] = estado_drive()
                self._responder_json(res, 200, rota=rota, detalhe="status")
            elif rota == "/clientes":
                res = clientes_filtrados(params)
                self._responder_json(
                    res,
                    200,
                    rota=rota,
                    detalhe=f"clientes={len(res.get('clientes', []))}",
                )
            elif rota == "/clientes/blocos":
                bloco = (params.get("bloco") or [""])[0]
                res = api.blocos({"bloco": bloco})
                self._responder_json(res, 200, rota=rota, detalhe=f"bloco={bloco or 'resumo'}")
            elif rota == "/cliente/interacoes":
                cid = (params.get("id") or ["0"])[0]
                res = api.cliente_interacoes(int(cid))
                self._responder_json(res, 200, rota=rota, detalhe=f"cliente_id={cid}")
            elif rota == "/cliente/publicacoes":
                cid = (params.get("id") or [None])[0]
                pid = (params.get("palacio_id") or [None])[0]
                if cid is not None:
                    res = api.publicacoes({"cliente_id": int(cid)})
                elif pid is not None:
                    res = api.publicacoes({"palacio_id": int(pid)})
                else:
                    res = {"ok": False, "error": "informe id (cliente) ou palacio_id"}
                self._responder_json(res, 200, rota=rota, detalhe=f"cliente_id={cid}")
            elif rota == "/agenda":
                res = api.agenda_unificada(params)
                self._responder_json(res, 200, rota=rota, detalhe="agenda")
            elif rota == "/chamados":
                res = listar_chamados()
                self._responder_json(res, 200, rota=rota, detalhe=f"chamados={res['total']}")
            elif rota == "/mesa":
                res = ler_mesa_debate()
                self._responder_json(res, 200, rota=rota, detalhe=f"mesa={res['origem']}")
            elif rota == "/entregas":
                res = gerar_manifesto_entregas()
                self._responder_json(res, 200, rota=rota, detalhe=f"entregas={res['total_entregas']}")
            elif rota == "/pauta-agenda":
                res = pauta_agenda()
                self._responder_json(res, 200, rota=rota, detalhe=f"pauta={res['modo']}")
            elif rota == "/index":
                res = index_operacional()
                self._responder_json(
                    res,
                    200,
                    rota=rota,
                    detalhe=f"abertos={res['chamados_abertos_total']}",
                )
            else:
                self._responder_json(
                    {"ok": False, "error": f"rota GET desconhecida: {rota}"},
                    404,
                    rota=rota,
                    detalhe="404",
                )
        except ValueError as exc:
            self._responder_json(
                {"ok": False, "error": str(exc)},
                400,
                rota=rota,
                detalhe=f"erro:{exc}",
            )

    def do_POST(self) -> None:  # noqa: N802
        rota_bruta = urlparse(self.path).path.rstrip("/") or "/"
        if rota_bruta in (
            "/ponte-admin/chamado",
            "/ponte-admin/chamado/resolver",
            "/ponte-admin/chamado/argumentar",
            "/ponte-admin/chamado/editar",
            "/ponte-admin/chamado/remover",
            "/ponte-admin/chamados/higienizar",
            "/ponte-admin/palacio/foto",
            "/ponte-admin/ingerir-drive",
            "/ponte-admin/mesa",
            "/ponte-admin/arte/unidade",
            "/ponte-admin/arte/chave-gemini",
            "/ponte-admin/arte/gerar",
            "/ponte-admin/arte/montar",
            "/ponte-admin/arte/preview",
            "/ponte-admin/arte/versoes",
            "/ponte-admin/arte/correcao",
            "/ponte-admin/arte/upload",
            "/ponte-admin/arte/fundo/upload",
            "/ponte-admin/arte/apagar",
            "/ponte-admin/arte/renomear",
            "/ponte-admin/arte/copiar",
            "/ponte-admin/arte/pilhas-sync",
        ):
            if not self._exigir_auth_painel(rota_bruta):
                return
            limite = (
                MAX_ADMIN_BODY_BYTES
                if rota_bruta in (
                    "/ponte-admin/chamado",
                    "/ponte-admin/chamado/editar",
                    "/ponte-admin/palacio/foto",
                    "/ponte-admin/arte/upload",
                    "/ponte-admin/arte/fundo/upload",
                )
                else MAX_BODY_BYTES
            )
            payload = self._ler_json(rota_bruta, limite_bytes=limite)
            if payload is None:
                return
            try:
                if rota_bruta == "/ponte-admin/ingerir-drive":
                    res = ingerir_lote_drive()
                elif rota_bruta == "/ponte-admin/arte/chave-gemini":
                    chave_txt = str(payload.get("chave") or "").strip()
                    if len(chave_txt) < 20:
                        raise ValueError("chave invalida (curta demais)")
                    GEMINI_KEY_PATH.write_text(chave_txt + "\n", encoding="utf-8")
                    res = {"ok": True, "configurada": True}
                elif rota_bruta == "/ponte-admin/arte/gerar":
                    res = _gerar_imagem(payload)
                elif rota_bruta == "/ponte-admin/arte/preview":
                    res = _compor_camadas(payload, gravar=False)
                elif rota_bruta == "/ponte-admin/arte/versoes":
                    res = _listar_versoes(payload)
                elif rota_bruta == "/ponte-admin/arte/montar":
                    if isinstance(payload.get("camadas"), list) and payload.get("camadas"):
                        res = _compor_camadas(payload, gravar=True)
                    else:
                        res = _montar_composicao(payload)
                elif rota_bruta == "/ponte-admin/arte/correcao":
                    res = _criar_chamado_correcao(payload)
                elif rota_bruta == "/ponte-admin/arte/unidade":
                    res = _guardar_unidade_arte(payload)
                elif rota_bruta == "/ponte-admin/arte/upload":
                    res = _guardar_arte_upload(payload)
                elif rota_bruta == "/ponte-admin/arte/fundo/upload":
                    res = _guardar_fundo_upload(payload)
                elif rota_bruta == "/ponte-admin/arte/apagar":
                    res = _apagar_arte(payload)
                elif rota_bruta == "/ponte-admin/arte/renomear":
                    res = _renomear_arte(payload)
                elif rota_bruta == "/ponte-admin/arte/copiar":
                    res = _copiar_arte(payload)
                elif rota_bruta == "/ponte-admin/arte/pilhas-sync":
                    res = _sincronizar_pilhas(payload)
                elif rota_bruta == "/ponte-admin/mesa":
                    res = salvar_mesa_debate({**payload, "autor": payload.get("autor") or "Marcus"})
                elif rota_bruta == "/ponte-admin/chamado/resolver":
                    res = resolver_chamado({**payload, "autor": payload.get("autor") or "Marcus"})
                elif rota_bruta == "/ponte-admin/chamado/argumentar":
                    res = argumentar_chamado({**payload, "autor": payload.get("autor") or "Marcus"})
                elif rota_bruta == "/ponte-admin/chamado/editar":
                    res = editar_chamado({**payload, "autor": payload.get("autor") or "Marcus"})
                elif rota_bruta == "/ponte-admin/chamado/remover":
                    res = remover_chamado(payload)
                elif rota_bruta == "/ponte-admin/chamados/higienizar":
                    res = higienizar_chamados(payload)
                elif rota_bruta == "/ponte-admin/palacio/foto":
                    res = chamados_store.editar_foto_palacio_item(payload)
                else:
                    assunto = str(payload.get("assunto") or "Chamado da Estação Raven").strip()
                    msg = str(payload.get("mensagem") or "").strip()
                    if not msg:
                        raise ValueError("mensagem obrigatoria")
                    item = emitir_chamado_raven(
                        assunto,
                        msg,
                        prioridade=str(payload.get("prioridade") or ""),
                        categoria=str(payload.get("categoria") or "geral"),
                        acao_requerida=str(payload.get("acao_requerida") or ""),
                        prazo_em=str(payload.get("prazo_em") or ""),
                        foto=str(payload.get("foto") or ""),
                        foto_base64=str(payload.get("foto_base64") or ""),
                        foto_nome=str(payload.get("foto_nome") or ""),
                        tipo_midia=str(payload.get("tipo_midia") or ""),
                        cliente_id=payload.get("cliente_id"),
                        cliente_nome=str(payload.get("cliente_nome") or ""),
                        em_resposta_a=str(payload.get("em_resposta_a") or ""),
                        palacio_id=payload.get("palacio_id"),
                    )
                    res = {"ok": True, "chamado": item}
                self._responder_json(res, 200, rota=rota_bruta, auditar=False)
            except ValueError as exc:
                self._responder_json({"ok": False, "error": str(exc)}, 400, rota=rota_bruta, auditar=False)
            return

        rota = normalizar_rota(self.path)
        if not self._exigir_auth(rota):
            return

        if rota.endswith("/delete") or rota in ("/palacio/fechar", "/palacio/reabrir"):
            self._responder_json(
                {
                    "ok": False,
                    "error": "operacao destrutiva bloqueada na Ponte Mercurio — exclusiva do Marcus na Consola local",
                },
                403,
                rota=rota,
                detalhe="bloqueado_403",
            )
            return

        payload = self._ler_json(rota)
        if payload is None:
            return

        rotas_post = {
            "/lead": lead_upsert,
            "/cliente/add": lead_upsert,
            "/leads/lote": leads_lote,
            "/cliente/update": api.cliente_update,
            "/interacao": api.cliente_interacao,
            "/cliente/interacao": api.cliente_interacao,
            "/cliente/interacao/classificar": api.classificar_interacao,
            "/cliente/publicacao/ligar": api.publicacao_ligar,
            "/cliente/publicacao/desligar": api.publicacao_desligar,
            "/mensagem": api.mensagem,
            "/sessao/add": api.sessao_add,
            "/sessao/update": api.sessao_update,
            "/palacio/add": palacio_item_mercurio,
            "/palacio/update": palacio_update_mercurio,
            "/palacio/feito": api.palacio_feito,
            "/chamados/novo": criar_chamado_mercurio,
            "/chamados/responder": responder_chamado_mercurio,
            "/chamados/resolver": resolver_chamado,
            "/mesa": salvar_mesa_debate,
        }
        funcao = rotas_post.get(rota)
        if funcao is None:
            self._responder_json(
                {"ok": False, "error": f"rota POST desconhecida: {rota}"},
                404,
                rota=rota,
                detalhe="404",
            )
            return

        try:
            res = funcao(payload)
            detalhe = "ok"
            if isinstance(res, dict):
                if "acao" in res and isinstance(res.get("cliente"), dict):
                    detalhe = f"acao={res['acao']} cliente_id={res['cliente'].get('id')}"
                elif "criados" in res:
                    detalhe = f"lote criados={res.get('criados')} atualizados={res.get('atualizados')}"
            self._responder_json(res, 200, rota=rota, detalhe=detalhe)
        except ValueError as exc:
            self._responder_json(
                {"ok": False, "error": str(exc)},
                400,
                rota=rota,
                detalhe=f"erro:{exc}",
            )

    def do_DELETE(self) -> None:  # noqa: N802
        rota = normalizar_rota(self.path)
        self._responder_json(
            {
                "ok": False,
                "error": "metodo DELETE bloqueado na Ponte Mercurio",
            },
            403,
            rota=rota,
            detalhe="delete_bloqueado",
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Ponte Mercúrio (Meta Muse) <-> Raven Atendimento")
    parser.add_argument("--host", default="127.0.0.1", help="Host de escuta (padrão: 127.0.0.1)")
    parser.add_argument("--porta", type=int, default=PORTA_PADRAO, help=f"Porta local (padrão: {PORTA_PADRAO})")
    parser.add_argument("--public-url", default=PUBLIC_BASE_URL_PADRAO, help="URL pública do Tailscale Funnel")
    parser.add_argument("--ingerir-drive", action="store_true", help="Ingere e apaga leads_entrada.json do Drive Mercúrio")
    parser.add_argument("--gerar-openapi", default="", help="Grava o openapi.json no caminho indicado e sai")
    args = parser.parse_args(argv)

    if args.gerar_openapi:
        alvo = Path(args.gerar_openapi)
        alvo.parent.mkdir(parents=True, exist_ok=True)
        alvo.write_text(
            json.dumps(gerar_openapi(args.public_url), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"[ponte_muse] OpenAPI gravado em {alvo}")
        return 0

    if args.ingerir_drive:
        resultado = ingerir_lote_drive()
        print(json.dumps(resultado, ensure_ascii=False, indent=2))
        return 0 if resultado.get("ok") else 1

    token = ler_ou_criar_token()
    servidor = PonteMuseServer(
        (args.host, args.porta),
        token,
        public_base_url=args.public_url,
    )
    print(
        f"[ponte_muse] Viva em http://{args.host}:{args.porta} "
        f"(funnel -> {args.public_url})",
        flush=True,
    )
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        servidor.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
