"""Fachada JSON do atendimento, sem dependencia do servidor HTTP.

O `servidor.py` so precisa mapear rota -> funcao e converter `ValueError`
em 400/404/422. Toda funcao abre e fecha a propria conexao e devolve um
dicionario serializavel; nenhuma delas conhece rede ou HTML.
"""

from __future__ import annotations

import calendar
import hashlib
import json
from collections import Counter
import logging
import os
import re
import shutil
import socket
import subprocess
import threading
import time
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import quote

from . import __version__, agenda as agenda_mod, clientes as clientes_mod, db
from . import interacoes as interacoes_mod, palacio as palacio_mod
from . import blocos as blocos_mod, publicacoes as publicacoes_mod
from . import chamados_higiene as chamados_higiene_mod
from . import chamados_store as chamados_store_mod
from . import goblin_v2 as goblin_v2_mod
from . import goblin_ollama as goblin_ollama_mod
from . import goblin_estrelinhas as goblin_estrelinhas_mod
from . import goblin_vigilia as goblin_vigilia_mod
from . import palco_migalhas as palco_migalhas_mod

LOG = logging.getLogger("atendimento")

# Capacidade padrao de um dia de estudio. O hub pode sobrescrever no futuro;
# a fachada nao le configuracao externa para continuar testavel sozinha.
HORAS_POR_DIA = 8
PREFERENCIAS_PATH = db.DB_PATH.with_name("preferencias_painel.json")
MODELOS_PATH = db.DB_PATH.with_name("modelos_goblin.json")
AUDITOR_ULTIMO_PATH = db.DB_PATH.with_name("auditor_ultimo.json")
MAPA_PATH = Path(__file__).resolve().parent / "MAPA_E_REGRAS.md"
CHAMADOS_PATH = Path(__file__).resolve().parent.parent / "canal_chamados_mercurio.json"

_RESUMO_VAZIO = {"total": 0, "ultima": "", "ultimo_tipo": "", "ultimo_canal": ""}

_PREFERENCIAS_PADRAO: dict[str, Any] = {
    "versao": 2,
    "hoje": {
        "layout": "colunas",
        "densidade": "confortavel",
        "meta_contatos_dia": 5,
        "dias_adiar_padrao": 2,
        "ocultar_vazios": True,
        "recolher_atrasados_apos": 3,
        "sidebar_ipad": "compacta",
        "ordem_blocos": [
            "urgencias",
            "publicacoes",
            "atividades",
            "falar",
            "lembretes",
            "sessoes",
            "agendar",
            "palacio",
            "atrasados",
            "mercurio",
            "financeiro",
            "retoques",
        ],
        "ocultos": [],
    },
    "aparencia": None,
    "goblin": {"modelo": "opencode/deepseek-v4.1-flash-free", "som_mensagens": True},
}


def _contar_urgentes_chamados() -> int:
    try:
        dados = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
        msgs = dados.get("mensagens", []) if isinstance(dados, dict) else []
        return sum(
            1
            for m in msgs
            if isinstance(m, dict)
            and not m.get("resolvido")
            and str(m.get("prioridade") or "").strip().lower() in ("urgente", "alta")
        )
    except (OSError, ValueError):
        return 0


def _ler_preferencias_brutas() -> dict[str, Any]:
    base = {
        "versao": _PREFERENCIAS_PADRAO["versao"],
        "hoje": dict(_PREFERENCIAS_PADRAO["hoje"]),
        "aparencia": None,
        "goblin": dict(_PREFERENCIAS_PADRAO["goblin"]),
        "atualizado_em": "",
    }
    try:
        raw = json.loads(PREFERENCIAS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return base
    if not isinstance(raw, dict):
        return base
    if isinstance(raw.get("hoje"), dict):
        base["hoje"].update(raw["hoje"])
    if isinstance(raw.get("aparencia"), dict):
        base["aparencia"] = raw["aparencia"]
    if isinstance(raw.get("goblin"), dict):
        for chave in _PREFERENCIAS_PADRAO["goblin"]:
            valor = raw["goblin"].get(chave)
            if chave == "som_mensagens":
                if isinstance(valor, bool):
                    base["goblin"][chave] = valor
            elif isinstance(valor, str) and valor.strip():
                base["goblin"][chave] = valor.strip()
    base["atualizado_em"] = str(raw.get("atualizado_em") or "")
    return base


def _conn():
    return db.connect(db.DB_PATH)


def _inteiro(valor: Any, campo: str) -> int:
    try:
        numero = int(valor or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{campo} invalido") from exc
    if not numero:
        raise ValueError(f"{campo} obrigatorio")
    return numero


def _param(params: dict[str, Any] | None, nome: str) -> str:
    """Le um parametro de query aceitando escalar ou lista (parse_qs)."""
    if not params:
        return ""
    valor = params.get(nome, "")
    if isinstance(valor, (list, tuple)):
        valor = valor[0] if valor else ""
    return str(valor or "")


def _ficha(conn, cliente) -> dict[str, Any]:
    """JSON do cliente com o resumo da timeline anexado.

    Toda resposta de ficha passa por aqui para o formato ser sempre o
    mesmo -- a tela nao deve precisar saber se o cliente veio da lista,
    de um add ou de um update.
    """
    dados = cliente.to_json()
    dados["interacoes"] = interacoes_mod.resumo(conn, cliente.id)
    return dados


# ------------------------------------------------------------------- leitura


_REDE_JSON_PATH = Path(__file__).resolve().parent.parent / "rede.json"


def _ip_lan_local() -> str:
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = str(info[4][0])
            if ip and not ip.startswith(("127.", "100.", "169.254.")):
                return ip
    except OSError:
        pass
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.168.15.1", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith(("127.", "100.")):
                return ip
    except OSError:
        pass
    return ""


def _acesso_celular() -> dict[str, Any]:
    """Caminhos reais de acesso remoto (:8443 Tailscale Serve + :5173 proxy), sem segredos."""
    token_cfg = False
    try:
        if _REDE_JSON_PATH.is_file():
            rede = json.loads(_REDE_JSON_PATH.read_text(encoding="utf-8"))
            token_cfg = bool(str(rede.get("atendimento_token") or "").strip())
    except (OSError, ValueError):
        pass
    ip_lan = _ip_lan_local()
    return {
        "tailscale_url": "https://blackplague.tail05a46b.ts.net:8443/atendimento/#/hoje",
        "tailnet_http_url": "http://100.78.167.99:5173/atendimento/#/hoje",
        "lan_url": f"http://{ip_lan}:5173/atendimento/#/hoje" if ip_lan else "",
        "token_configurado": token_cfg,
    }


def mapa() -> dict[str, Any]:
    """Mapa & regras do painel: o ficheiro canonico lido do disco, sem copia.

    Uma unica fonte (git) evita o classico: drive diz uma coisa, prompt diz
    outra, e cada cabeca le uma versao. O espelho no Drive e gerado daqui.
    """
    try:
        texto = MAPA_PATH.read_text(encoding="utf-8")
        mtime = MAPA_PATH.stat().st_mtime
    except OSError:
        return {
            "ok": False,
            "caminho": str(MAPA_PATH),
            "atualizado_em": "",
            "markdown": "",
            "erro": "mapa indisponivel neste disco",
        }
    return {
        "ok": True,
        "caminho": str(MAPA_PATH),
        "atualizado_em": datetime.fromtimestamp(mtime).isoformat(timespec="seconds"),
        "markdown": texto,
    }


def hub_health(porta: int = 8770) -> dict[str, Any]:
    """Identidade do hub para o watchdog (Cao R7, passo 1): pid/porta/
    versao/uptime/contador crescendo a cada chamada."""
    global _HEALTH_CONTADOR
    _HEALTH_CONTADOR += 1
    return {
        "ok": True,
        "servico": "hub-atendimento",
        "pid": os.getpid(),
        "porta": int(porta),
        "versao": __version__,
        "uptime_s": int(time.monotonic() - _API_INICIO),
        "contador": _HEALTH_CONTADOR,
    }


def status() -> dict[str, Any]:
    """Resumo curto para o cartao do Admin e topbar. Nao faz chamada externa."""
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        por_situacao = clientes_mod.contar_situacoes(conn)
        abertos = sum(
            n for s, n in por_situacao.items()
            if clientes_mod.situacao_info(s)["fechado"] != "1"
        )
        vencidos = len(clientes_mod.vencidos(conn))
        hoje = date.today().isoformat()
        sessoes_hoje = sum(
            1 for s in agenda_mod.do_dia(conn, hoje) if s.status != "cancelada"
        )
        a_agendar = len(agenda_mod.a_agendar(conn))
        retoques = len(agenda_mod.retoques(conn))
        lembretes = len(agenda_mod.lembretes_sessao(conn))
        palacio_hoje = palacio_mod.resumo_dia(conn, hoje)
        palacio_atrasados = palacio_mod.atrasados(conn, hoje)
        palacio_vencem = palacio_mod.vencem_hoje(conn, hoje)
        dms_hoje = interacoes_mod.contar_dms_hoje(conn)
        dms_pendentes = interacoes_mod.contar_dms_pendentes(conn)
    finally:
        conn.close()

    return {
        "disponivel": True,
        "versao": __version__,
        "abertos": abertos,
        "vencidos": vencidos,
        "sessoes_hoje": sessoes_hoje,
        "a_agendar": a_agendar,
        "retoques": retoques,
        "lembretes": lembretes,
        "palacio_hoje": palacio_hoje["contagens"],
        "palacio_fechado": palacio_hoje["fechado"],
        "palacio_atrasados": len(palacio_atrasados),
        "palacio_vencem_hoje": len(palacio_vencem),
        "dms_hoje": dms_hoje,
        "dms_pendentes": dms_pendentes,
        "teto_dms": interacoes_mod.TETO_DMS_DIA,
        "mercurio_urgentes": _contar_urgentes_chamados(),
        "horas_por_dia": HORAS_POR_DIA,
        "acesso_celular": _acesso_celular(),
    }


def clientes() -> dict[str, Any]:
    """Lista de reabordagem: categorias, contagens, fichas e mensagens."""
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        importados = clientes_mod.garantir_lista(conn)
        lista = clientes_mod.listar(conn)
        contagens = clientes_mod.contar(conn)
        por_situacao = clientes_mod.contar_situacoes(conn)
        financeiro = clientes_mod.resumo_financeiro(conn)
        resumo_interacoes = interacoes_mod.resumo_por_cliente(conn)
        vencidos = clientes_mod.vencidos(conn)
    finally:
        conn.close()

    if importados:
        LOG.info("clientes: %d nome(s) vindos do CSV", importados)

    fichas: list[dict[str, Any]] = []
    for cliente in lista:
        dados = cliente.to_json()
        # A data do ultimo toque vem em bloco (2 consultas), nao uma por
        # cliente -- a lista nao precisa da timeline inteira.
        dados["interacoes"] = resumo_interacoes.get(cliente.id, dict(_RESUMO_VAZIO))
        fichas.append(dados)

    return {
        "categorias": clientes_mod.categorias(),
        "situacoes": clientes_mod.situacoes(),
        "etapas": clientes_mod.situacoes_por_etapa(),
        "contagens": contagens,
        "contagens_situacao": por_situacao,
        "abertos": sum(
            n for s, n in por_situacao.items()
            if clientes_mod.situacao_info(s)["fechado"] != "1"
        ),
        "clientes": fichas,
        "vencidos": [c.id for c in vencidos],
        "vencidos_total": len(vencidos),
        "financeiro": financeiro,
        "csv": clientes_mod.CSV_PATH.name,
    }


def cliente_interacoes(cliente_id: int) -> dict[str, Any]:
    """Timeline completa de um cliente, do toque mais recente ao antigo."""
    try:
        alvo_id = int(cliente_id or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("cliente_id invalido") from exc
    if not alvo_id:
        raise ValueError("cliente_id obrigatorio")

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if clientes_mod.pegar(conn, alvo_id) is None:
            raise ValueError("cliente nao encontrado")
        itens = interacoes_mod.listar(conn, alvo_id)
    finally:
        conn.close()
    return {"ok": True, "interacoes": [i.to_json() for i in itens]}


def agenda(params: dict[str, Any] | None = None) -> dict[str, Any]:
    """Agenda por dia. Sem parametro, devolve a semana corrente.

    O tray ("a agendar") e os retoques vem sempre, em qualquer visao: sao
    as duas filas que alimentam o calendario.
    """
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        horas = HORAS_POR_DIA

        bruto_ano = _param(params, "ano")
        bruto_mes = _param(params, "mes")
        bruto_dia = _param(params, "dia")
        bruto_de = _param(params, "de")

        if bruto_ano and bruto_mes:
            try:
                ano = int(bruto_ano)
                numero = int(bruto_mes)
            except (TypeError, ValueError) as exc:
                raise ValueError("ano/mes invalidos") from exc
            visao: dict[str, Any] = {"mes": agenda_mod.mes(conn, ano, numero, horas)}
        elif bruto_dia:
            dia = agenda_mod.normalizar_dia(bruto_dia)
            if not dia:
                raise ValueError(f"dia invalido: {bruto_dia!r}")
            visao = {"dia": agenda_mod.resumo_dia(conn, dia, horas)}
        else:
            if bruto_de:
                inicio = agenda_mod.normalizar_dia(bruto_de)
            else:
                hoje = date.today()
                inicio = (hoje - timedelta(days=hoje.weekday())).isoformat()
            if not inicio:
                raise ValueError(f"de invalido: {bruto_de!r}")
            visao = {"semana": agenda_mod.semana(conn, inicio, horas)}

        pendentes = agenda_mod.a_agendar(conn)
        lembretes = agenda_mod.retoques(conn)
        lembretes_sessao = agenda_mod.lembretes_sessao(conn)
    finally:
        conn.close()

    return {
        "ok": True,
        **visao,
        "a_agendar": pendentes,
        "retoques": lembretes,
        "lembretes": lembretes_sessao,
        "horas_por_dia": HORAS_POR_DIA,
    }


def _calcular_emergencias(conn, dia_hoje: str) -> list[dict[str, Any]]:
    """Sinais de emergencia da casa (zero-token, calculados pelo hub).

    Tres gatilhos demonstráveis: foto em falta a <=48h, sinal parado
    (esboco vencido ou pago sem sessao futura) e Mesa com prazo vencido.
    """
    saida: list[dict[str, Any]] = []
    try:
        base = date.fromisoformat(dia_hoje)
    except ValueError:
        return saida
    limite48 = (base + timedelta(days=2)).isoformat()
    for r in conn.execute(
        "SELECT id, texto FROM palacio_itens WHERE tipo='publicacao' AND feito=0"
        " AND LOWER(COALESCE(estado_post,'')) != 'publicado'"
        " AND COALESCE(foto,'')='' AND dia>=? AND dia<=? ORDER BY dia, id",
        (dia_hoje, limite48),
    ).fetchall():
        saida.append({"kind": "foto48", "id": int(r[0]), "texto": str(r[1] or "")[:60]})
    for r in conn.execute(
        "SELECT id, texto FROM palacio_itens WHERE tipo IN ('tarefa','obrigacao')"
        " AND feito=0 AND dia<? ORDER BY dia, id",
        (dia_hoje,),
    ).fetchall():
        if str(r[1] or "").startswith("Esboço (sinal pago)"):
            saida.append({"kind": "sinal", "id": int(r[0]), "texto": str(r[1])[:60]})
    tem_sessoes = conn.execute(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='sessoes'"
    ).fetchone()[0]
    if tem_sessoes:
        for r in conn.execute(
            "SELECT id, nome, valor_pago FROM clientes WHERE situacao='pago'"
        ).fetchall():
            if (clientes_mod.valor_numerico(str(r[2] or "")) or 0) <= 0:
                continue
            futura = conn.execute(
                "SELECT COUNT(*) FROM sessoes WHERE cliente_id=? AND status != 'cancelada' AND dia>=?",
                (int(r[0]), dia_hoje),
            ).fetchone()[0]
            if not futura:
                nome_bruto = str(r[1] or "").strip()
                nome_cli = (
                    nome_bruto
                    if nome_bruto and not nome_bruto.lower().startswith("sem")
                    else f"cliente #{int(r[0])}"
                )
                saida.append({
                    "kind": "sinal", "id": None,
                    "texto": f"sem sessao futura: {nome_cli[:40]}",
                })
    caminho_mesa = Path(__file__).resolve().parent.parent / "mesa_debate.md"
    try:
        linhas_mesa = caminho_mesa.read_text(encoding="utf-8").splitlines()
    except OSError:
        linhas_mesa = []
    for idx_m, linha_m in enumerate(linhas_mesa):
        baixa = linha_m.lower()
        if not any(k in baixa for k in ("próxima ação", "proxima acao", "prazo vencido")):
            continue
        m_data = re.search(r"(\d{4})-(\d{2})-(\d{2})", linha_m) or re.search(
            r"\b(\d{2})/(\d{2})\b", linha_m
        )
        vencida = "prazo vencido" in baixa
        if m_data and not vencida:
            try:
                if len(m_data.group(0)) == 10:
                    data_m = date(int(m_data.group(1)), int(m_data.group(2)), int(m_data.group(3)))
                else:
                    data_m = date(base.year, int(m_data.group(2)), int(m_data.group(1)))
            except ValueError:
                continue
            vencida = data_m < base
        if not vencida:
            continue
        m_id = re.search(r"#(\d+)", linha_m) or re.search(r"\bID\s*(\d+)", linha_m)
        saida.append({
            "kind": "mesa",
            "id": int(m_id.group(1)) if m_id else None,
            "texto": linha_m.strip()[:90],
        })
    return saida[:20]


def agenda_palacio(params: dict[str, Any] | None = None) -> dict[str, Any]:
    """Agenda do Palacio no mesmo contrato da agenda do estudio."""
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if _param(params, "arquivo") in ("1", "true", "sim"):
            return {
                "ok": True,
                "fonte": "palacio",
                "arquivo": palacio_mod.arquivo(conn),
                "atrasados": palacio_mod.atrasados(conn),
                "vencem_hoje": palacio_mod.vencem_hoje(conn),
                "auditoria": palacio_mod.auditoria_publicacoes(conn),
            }
        dia = (
            palacio_mod.normalizar_dia(_param(params, "dia"))
            or palacio_mod.normalizar_dia(_param(params, "de"))
            or palacio_mod.hoje()
        )
        base_dia = date.fromisoformat(dia)
        recentes: list[dict[str, Any]] = []
        for delta in (2, 1):
            dia_d = (base_dia - timedelta(days=delta)).isoformat()
            for t in palacio_mod.listar(conn, dia_d):
                if t.get("tipo") in ("tarefa", "obrigacao") and not t.get("feito"):
                    recentes.append(t)
        _, chamados_abertos, _ = _auditor_chamados_lista()
        governanca = {"Marcus": 0, "Raven": 0, "Mercurio": 0}
        for dono_gov, qtd_gov in conn.execute(
            "SELECT dono_vez, COUNT(*) FROM palacio_itens "
            "WHERE feito = 0 AND dono_vez IN ('Marcus','Raven','Mercurio') GROUP BY dono_vez"
        ).fetchall():
            if str(dono_gov) in governanca:
                governanca[str(dono_gov)] = int(qtd_gov)
        return {
            "ok": True,
            "fonte": "palacio",
            "dia": palacio_mod.resumo_dia(conn, dia),
            "arquivo": palacio_mod.arquivo(conn),
            "atrasados": palacio_mod.atrasados(conn),
            "recentes": recentes,
            "chamados_abertos": chamados_abertos or [],
            "governanca": governanca,
            "emergencias": _calcular_emergencias(conn, dia),
            "chamados_24h": _resumo_chamados_24h(),
            "vencem_hoje": palacio_mod.vencem_hoje(conn),
            "auditoria": palacio_mod.auditoria_publicacoes(conn, dia),
        }
    finally:
        conn.close()


def _periodo(params: dict[str, Any] | None) -> tuple[str, str]:
    """Inicio/fim (YYYY-MM-DD) da vista pedida; semana por omissao."""
    bruto_ano = _param(params, "ano")
    bruto_mes = _param(params, "mes")
    if bruto_ano and bruto_mes:
        try:
            ano = int(bruto_ano)
            mes = int(bruto_mes)
            ultimo = calendar.monthrange(ano, mes)[1]
        except (TypeError, ValueError) as exc:
            raise ValueError("ano/mes invalidos") from exc
        return f"{ano:04d}-{mes:02d}-01", f"{ano:04d}-{mes:02d}-{ultimo:02d}"

    bruto = _param(params, "de")
    if bruto:
        inicio = agenda_mod.normalizar_dia(bruto)
        if not inicio:
            raise ValueError(f"de invalido: {bruto!r}")
    else:
        hoje = date.today()
        inicio = (hoje - timedelta(days=hoje.weekday())).isoformat()
    fim = (date.fromisoformat(inicio) + timedelta(days=6)).isoformat()
    return inicio, fim


def agenda_unificada(params: dict[str, Any] | None = None) -> dict[str, Any]:
    """Estudio, Palacio ou a vista `tudo` (as duas fontes no mesmo dia)."""
    fonte = _param(params, "fonte").strip().lower() or "estudio"
    if fonte == "estudio":
        return agenda(params)
    if fonte == "palacio":
        return agenda_palacio(params)
    if fonte != "tudo":
        raise ValueError(f"fonte invalida: {fonte}")

    base = agenda(params)
    base["fonte"] = "tudo"
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        dia = palacio_mod.normalizar_dia(_param(params, "dia"))
        if dia:
            base["palacio"] = palacio_mod.resumo_dia(conn, dia)
        else:
            inicio, fim = _periodo(params)
            base["palacio"] = {
                "dias": palacio_mod.resumo_periodo(conn, inicio, fim)
            }
    finally:
        conn.close()
    return base


# ------------------------------------------------------------------- escrita


def _disparar_rotina_esboco(
    conn,
    antes_pago: float,
    alvo,
    payload: dict[str, Any],
):
    """Quando o sinal entra (valor_pago > 0), marca fase `pago` e cria tarefa de esboço."""
    novo_pago = clientes_mod.valor_numerico(alvo.valor_pago) or 0.0
    if novo_pago <= 0 or antes_pago > 0:
        return alvo
    if alvo.situacao_valida in ("agendado", "tatuei", "fechado", "perdido"):
        return alvo

    campos: dict[str, Any] = {}
    if not str(payload.get("situacao") or "").strip() and alvo.situacao_valida != "pago":
        campos["situacao"] = "pago"
    if not str(payload.get("proxima_acao") or "").strip() and not alvo.proxima_acao:
        campos["proxima_acao"] = "esboco"
    if not str(payload.get("proxima_acao_em") or "").strip() and not alvo.proxima_acao_em:
        campos["proxima_acao_em"] = db.iso(db.utcnow() + timedelta(days=2))
    if campos:
        alvo = clientes_mod.atualizar(conn, alvo.id, campos) or alvo

    interacoes_mod.registrar(
        conn,
        alvo.id,
        "pagamento",
        direcao="chegou",
        texto=f"Sinal registado ({alvo.valor_pago}) — rotina de esboço aberta.",
    )
    alvo_tag = f"cliente:{alvo.id}"
    existe = conn.execute(
        "SELECT 1 FROM palacio_itens WHERE alvo = ? AND feito = 0 LIMIT 1",
        (alvo_tag,),
    ).fetchone()
    if existe is None:
        prazo = (date.today() + timedelta(days=2)).isoformat()
        detalhe = f" — {alvo.ideia}" if alvo.ideia else ""
        palacio_mod.adicionar(
            conn,
            {
                "dia": date.today().isoformat(),
                "tipo": "tarefa",
                "texto": f"Esboço (sinal pago): {alvo.nome}{detalhe}"[:480],
                "alvo": alvo_tag,
                "prioridade": "alta",
                "prazo": prazo,
                "origem": "atendimento",
            },
        )
    return alvo


def _sincronizar_cliente_por_sessao(conn, sessao, status_anterior: str = "") -> None:
    """Atualiza ficha do cliente ao marcar sinal_pago ou sessao feita (pos-sessao/cobranca)."""
    alvo = clientes_mod.pegar(conn, sessao.cliente_id)
    if alvo is None:
        return

    if sessao.status_valido == "sinal_pago" and status_anterior != "sinal_pago":
        campos: dict[str, Any] = {}
        if not alvo.valor_pago and sessao.valor_sinal:
            campos["valor_pago"] = sessao.valor_sinal
        if alvo.situacao_valida in ("nao_contatado", "aguardando", "respondeu", "mostrei", "combinado", "pago"):
            campos["situacao"] = "agendado"
        if campos:
            clientes_mod.atualizar(conn, alvo.id, campos)
        return

    if sessao.status_valido == "feita" and status_anterior != "feita":
        campos_pos: dict[str, Any] = {"ultima_tatuagem": sessao.dia}
        if alvo.situacao_valida in ("combinado", "pago", "agendado"):
            campos_pos["situacao"] = "tatuei"
        total_n = clientes_mod.valor_numerico(alvo.valor_total)
        pago_n = clientes_mod.valor_numerico(alvo.valor_pago) or 0.0
        if total_n is not None and (total_n - pago_n) > 0:
            campos_pos["proxima_acao"] = "cobrar"
            campos_pos["proxima_acao_em"] = db.iso()
        clientes_mod.atualizar(conn, alvo.id, campos_pos)


def cliente_add(payload: dict[str, Any]) -> dict[str, Any]:
    nome = str(payload.get("nome", "")).strip()
    if not nome:
        raise ValueError("nome obrigatorio")
    categoria = str(payload.get("categoria", "") or clientes_mod.CATEGORIA_PADRAO)
    if not clientes_mod.categoria_valida(categoria):
        raise ValueError(f"categoria invalida: {categoria}")

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        try:
            criado = clientes_mod.adicionar(conn, nome, categoria)
        except ValueError as exc:
            raise ValueError(str(exc)) from exc
        for campo in (
            "instagram", "whats", "ultima_tatuagem", "ideia", "observacao",
            "valor_total", "valor_pago", "proxima_acao", "proxima_acao_em",
            "consentimento",
            # Plano 0
            "tema", "regiao_corpo", "tamanho_aproximado", "foto_regiao",
            "referencias", "serie", "origem", "data_origem",
        ):
            if campo in payload:
                clientes_mod.atualizar(conn, criado.id, {campo: payload[campo]})
        if "situacao" in payload:
            situacao = str(payload["situacao"] or "").strip()
            if situacao and not clientes_mod.situacao_valida(situacao):
                raise ValueError(f"situacao invalida: {situacao}")
            clientes_mod.atualizar(conn, criado.id, {"situacao": situacao})
        # rele: a mensagem devolvida precisa do texto ja gravado
        criado = clientes_mod.pegar(conn, criado.id) or criado
        criado = _disparar_rotina_esboco(conn, 0.0, criado, payload)
        ficha = _ficha(conn, criado)
    finally:
        conn.close()
    return {"ok": True, "cliente": ficha}


def cliente_update(payload: dict[str, Any]) -> dict[str, Any]:
    cliente_id = _inteiro(payload.get("id"), "id")

    campos = {
        campo: payload[campo]
        for campo in (
            "nome", "categoria", "instagram", "whats", "ultima_tatuagem",
            "ideia", "observacao", "valor_total", "valor_pago",
            "proxima_acao", "proxima_acao_em", "consentimento",
            # Plano 0
            "tema", "regiao_corpo", "tamanho_aproximado", "foto_regiao",
            "referencias", "serie", "origem", "data_origem",
        )
        if campo in payload
    }
    if "nome" in campos and not str(campos["nome"]).strip():
        raise ValueError("nome nao pode ficar vazio")
    if "categoria" in campos and not clientes_mod.categoria_valida(
        str(campos["categoria"])
    ):
        raise ValueError(f"categoria invalida: {campos['categoria']}")
    if "situacao" in payload:
        situacao = str(payload["situacao"] or "").strip()
        # Vazio e aceito de proposito: devolve o cliente para a fila.
        if situacao and not clientes_mod.situacao_valida(situacao):
            raise ValueError(f"situacao invalida: {situacao}")
        campos["situacao"] = situacao
    if "dm_enviada" in payload:
        campos["dm_enviada"] = payload["dm_enviada"]
    if "dm_texto" in payload:
        campos["dm_texto"] = payload["dm_texto"]

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        prev = clientes_mod.pegar(conn, cliente_id)
        if prev is None:
            raise ValueError("cliente nao encontrado")
        antes_pago = clientes_mod.valor_numerico(prev.valor_pago) or 0.0
        alvo = clientes_mod.atualizar(conn, cliente_id, campos)
        if alvo is None:
            raise ValueError("cliente nao encontrado")
        alvo = _disparar_rotina_esboco(conn, antes_pago, alvo, payload)
        ficha = _ficha(conn, alvo)
    finally:
        conn.close()
    return {"ok": True, "cliente": ficha}


def cliente_delete(payload: dict[str, Any]) -> dict[str, Any]:
    cliente_id = _inteiro(payload.get("id"), "id")
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if not clientes_mod.remover(conn, cliente_id):
            raise ValueError("cliente nao encontrado")
    finally:
        conn.close()
    return {"ok": True}


def cliente_mesclar(payload: dict[str, Any]) -> dict[str, Any]:
    """Funde uma ficha duplicada (origem_id) dentro da ficha principal (destino_id)."""
    origem_id = _inteiro(payload.get("origem_id"), "origem_id")
    destino_id = _inteiro(payload.get("destino_id"), "destino_id")
    if origem_id == destino_id:
        raise ValueError("origem_id e destino_id devem ser diferentes")

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        orig = clientes_mod.pegar(conn, origem_id)
        dest = clientes_mod.pegar(conn, destino_id)
        if orig is None or dest is None:
            raise ValueError("cliente nao encontrado")

        campos: dict[str, Any] = {}
        if not dest.instagram and orig.instagram:
            campos["instagram"] = orig.instagram
        if not dest.whats and orig.whats:
            campos["whats"] = orig.whats
        if not dest.ultima_tatuagem and orig.ultima_tatuagem:
            campos["ultima_tatuagem"] = orig.ultima_tatuagem
        if orig.ideia:
            if not dest.ideia:
                campos["ideia"] = orig.ideia
            elif orig.ideia.casefold() not in dest.ideia.casefold():
                campos["ideia"] = f"{dest.ideia} | {orig.ideia}"[:200]
        if orig.observacao:
            if not dest.observacao:
                campos["observacao"] = orig.observacao
            elif orig.observacao.casefold() not in dest.observacao.casefold():
                campos["observacao"] = f"{dest.observacao} | {orig.observacao}"[:400]
        if orig.consentimento and not dest.consentimento:
            campos["consentimento"] = True
        if campos:
            clientes_mod.atualizar(conn, destino_id, campos)

        interacoes_mod.mover_do_cliente(conn, origem_id, destino_id)
        conn.execute(
            "UPDATE sessoes SET cliente_id = ? WHERE cliente_id = ?",
            (destino_id, origem_id),
        )
        conn.commit()
        clientes_mod.remover(conn, origem_id)
        atualizado = clientes_mod.pegar(conn, destino_id)
        if atualizado is None:
            raise ValueError("cliente nao encontrado")
        ficha = _ficha(conn, atualizado)
    finally:
        conn.close()
    return {"ok": True, "removido_id": origem_id, "cliente": ficha}


def cliente_interacao(payload: dict[str, Any]) -> dict[str, Any]:
    """Registra um toque na timeline do cliente."""
    cliente_id = _inteiro(payload.get("cliente_id"), "cliente_id")

    tipo = str(payload.get("tipo", "") or "mensagem").strip()
    if tipo not in interacoes_mod.TIPOS:
        raise ValueError(f"tipo invalido: {tipo}")
    canal = str(payload.get("canal", "") or "").strip()
    if canal and canal not in interacoes_mod.CANAIS:
        raise ValueError(f"canal invalido: {canal}")
    direcao = str(payload.get("direcao", "") or "").strip()
    if direcao and direcao not in interacoes_mod.DIRECOES:
        raise ValueError(f"direcao invalida: {direcao}")

    quando_dt = None
    bruto_quando = str(payload.get("quando") or "").strip()
    if bruto_quando:
        try:
            from datetime import datetime as _dt
            quando_dt = _dt.fromisoformat(bruto_quando.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError("quando invalido (use ISO 8601)") from exc

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if clientes_mod.pegar(conn, cliente_id) is None:
            raise ValueError("cliente nao encontrado")
        classificacao = str(payload.get("classificacao", "") or "")
        if payload.get("idempotente"):
            item, _ = interacoes_mod.registrar_idempotente(
                conn,
                cliente_id,
                tipo,
                canal=canal,
                direcao=direcao,
                texto=str(payload.get("texto", "")),
                quando=quando_dt,
                classificacao=classificacao,
            )
        else:
            item = interacoes_mod.registrar(
                conn,
                cliente_id,
                tipo,
                canal=canal,
                direcao=direcao,
                texto=str(payload.get("texto", "")),
                quando=quando_dt,
                classificacao=classificacao,
            )
        # Regra §6: uma resposta classificada e confirmada muda o estado.
        # `reacao` e '' nao mudam; `perdido`/`bloqueado` nunca sao automaticos.
        situacao_nova = None
        if classificacao:
            situacao_nova = clientes_mod.aplicar_classificacao(
                conn, cliente_id, classificacao
            )
    finally:
        conn.close()
    resposta: dict[str, Any] = {"ok": True, "interacao": item.to_json()}
    if situacao_nova:
        resposta["situacao_nova"] = situacao_nova
    return resposta


def classificar_interacao(payload: dict[str, Any]) -> dict[str, Any]:
    """Classifica uma interacao que ja' existe (resposta que chegou).

    So' vale para tipo='mensagem' e direcao='chegou'. O enum e' fechado:
    interessado, respondeu, sem_interesse, sem_grana, duvida, reacao.
    """
    interacao_id = _inteiro(payload.get("id"), "id")
    classificacao = str(payload.get("classificacao", "") or "")

    conn = _conn()
    try:
        item = interacoes_mod.classificar(conn, interacao_id, classificacao)
        if item is None:
            raise ValueError("interacao nao encontrada")
        # Regra §6: a classificacao confirmada muda o estado da ficha.
        situacao_nova = clientes_mod.aplicar_classificacao(
            conn, item.cliente_id, classificacao
        )
    finally:
        conn.close()
    resposta: dict[str, Any] = {"ok": True, "interacao": item.to_json()}
    if situacao_nova:
        resposta["situacao_nova"] = situacao_nova
    return resposta


def blocos(payload: dict[str, Any]) -> dict[str, Any]:
    """Os 8 blocos de cliente (§5) — vistas, nao tabelas.

    Sem `bloco`: o resumo com a contagem de cada bloco. Com `bloco`:
    os clientes desse bloco (no "Responderam", com `ultima_classificacao`).
    """
    conn = _conn()
    try:
        bloco = str(payload.get("bloco", "") or "").strip()
        if not bloco:
            return {"ok": True, **blocos_mod.resumo_blocos(conn)}
        if not blocos_mod.bloco_valido(bloco):
            raise ValueError(f"bloco invalido: {bloco}")
        return {
            "ok": True,
            "bloco": bloco,
            "rotulo": blocos_mod.ROTULOS[bloco],
            "clientes": blocos_mod.listar_bloco(conn, bloco),
        }
    finally:
        conn.close()


def publicacao_ligar(payload: dict[str, Any]) -> dict[str, Any]:
    """Liga um cliente a uma publicacao do Palacio (#ID).

    Idempotente: a mesma tripla (cliente, publicacao, papel) nao duplica.
    Devolve 400 quando o cliente ou a publicacao nao existem.
    """
    cliente_id = _inteiro(payload.get("cliente_id"), "cliente_id")
    palacio_id = _inteiro(payload.get("palacio_id"), "palacio_id")

    conn = _conn()
    try:
        ligacao = publicacoes_mod.ligar(
            conn,
            cliente_id,
            palacio_id,
            papel=str(payload.get("papel", "projeto") or "projeto"),
            estado=str(payload.get("estado", "agendada") or "agendada"),
        )
        if ligacao is None:
            raise ValueError(
                "cliente ou publicacao nao encontrado, ou ligacao ja existe"
            )
    finally:
        conn.close()
    return {"ok": True, "ligacao": ligacao}


def publicacao_desligar(payload: dict[str, Any]) -> dict[str, Any]:
    """Desliga um cliente de uma publicacao (ou so' um papel, se informado)."""
    cliente_id = _inteiro(payload.get("cliente_id"), "cliente_id")
    palacio_id = _inteiro(payload.get("palacio_id"), "palacio_id")

    conn = _conn()
    try:
        apagadas = publicacoes_mod.desligar(
            conn,
            cliente_id,
            palacio_id,
            papel=str(payload.get("papel") or "") or None,
        )
    finally:
        conn.close()
    return {"ok": True, "removidas": apagadas}


def publicacoes(payload: dict[str, Any]) -> dict[str, Any]:
    """Lista as ligacoes cliente <-> publicacao.

    Com `cliente_id`: as publicacoes ligadas ao cliente (com dia/hora/texto).
    Com `palacio_id`: os clientes ligados a publicacao (com nome e @).
    """
    conn = _conn()
    try:
        if payload.get("cliente_id") is not None:
            cliente_id = _inteiro(payload.get("cliente_id"), "cliente_id")
            ligacoes = publicacoes_mod.listar_do_cliente(conn, cliente_id)
            return {"ok": True, "cliente_id": cliente_id, "publicacoes": ligacoes}
        if payload.get("palacio_id") is not None:
            palacio_id = _inteiro(payload.get("palacio_id"), "palacio_id")
            ligacoes = publicacoes_mod.listar_da_publicacao(conn, palacio_id)
            return {"ok": True, "palacio_id": palacio_id, "clientes": ligacoes}
        raise ValueError("informe cliente_id ou palacio_id")
    finally:
        conn.close()


def sessao_add(payload: dict[str, Any]) -> dict[str, Any]:
    cliente_id = _inteiro(payload.get("cliente_id"), "cliente_id")

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if clientes_mod.pegar(conn, cliente_id) is None:
            raise ValueError("cliente nao encontrado")
        try:
            sessao = agenda_mod.adicionar(
                conn,
                cliente_id,
                str(payload.get("dia", "")),
                ordem=payload.get("ordem"),
                hora=str(payload.get("hora", "")),
                duracao_min=payload.get("duracao_min", 0),
                valor_total=str(payload.get("valor_total", "")),
                valor_sinal=str(payload.get("valor_sinal", "")),
                status=str(payload.get("status", "") or "planejada"),
                descricao=str(payload.get("descricao", "")),
            )
        except ValueError as exc:
            raise ValueError(str(exc)) from exc
        _sincronizar_cliente_por_sessao(conn, sessao)
    finally:
        conn.close()
    return {"ok": True, "sessao": sessao.to_json()}


def sessao_update(payload: dict[str, Any]) -> dict[str, Any]:
    sessao_id = _inteiro(payload.get("id"), "id")

    campos = {
        campo: payload[campo]
        for campo in (
            "dia", "ordem", "hora", "duracao_min", "valor_total",
            "valor_sinal", "status", "descricao",
        )
        if campo in payload
    }

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        anterior = agenda_mod.pegar(conn, sessao_id)
        status_anterior = anterior.status_valido if anterior else ""
        try:
            sessao = agenda_mod.atualizar(conn, sessao_id, campos)
        except ValueError as exc:
            raise ValueError(str(exc)) from exc
        if sessao is None:
            raise ValueError("sessao nao encontrada")
        _sincronizar_cliente_por_sessao(conn, sessao, status_anterior)
    finally:
        conn.close()
    return {"ok": True, "sessao": sessao.to_json()}


def sessao_delete(payload: dict[str, Any]) -> dict[str, Any]:
    sessao_id = _inteiro(payload.get("id"), "id")
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if not agenda_mod.remover(conn, sessao_id):
            raise ValueError("sessao nao encontrada")
    finally:
        conn.close()
    return {"ok": True}


def mensagem(payload: dict[str, Any]) -> dict[str, Any]:
    """Compoe, regista e agenda o seguimento de uma mensagem de reabordagem.

    O envio continua humano: a fachada devolve o texto e o link, para a UI
    abrir no WhatsApp/Instagram. O que se automatiza e o registo na timeline
    e a proxima acao.
    """
    cliente_id = _inteiro(payload.get("cliente_id"), "cliente_id")
    canal = str(payload.get("canal", "") or "").strip()
    if not canal:
        raise ValueError("canal obrigatorio")
    if canal not in interacoes_mod.CANAIS:
        raise ValueError(f"canal invalido: {canal}")

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        alvo = clientes_mod.pegar(conn, cliente_id)
        if alvo is None:
            raise ValueError("cliente nao encontrado")

        ato = str(payload.get("ato") or "reabordagem").strip().lower()
        if ato not in ("reabordagem", "projetos"):
            raise ValueError(f"ato invalido: {ato}")

        dados_alvo = alvo.to_json()
        texto = dados_alvo["mensagem_projetos"] if ato == "projetos" else dados_alvo["mensagem"]
        tipo_interacao = "esboco" if ato == "projetos" else "mensagem"

        # Trava de cota do Instagram: DM de reabordagem acima do teto diário
        # não registra como saída — fica pendente para a manhã seguinte.
        dms_hoje = interacoes_mod.contar_dms_hoje(conn)
        teto_dms = interacoes_mod.TETO_DMS_DIA
        bloqueado_limite = (
            canal == "instagram"
            and tipo_interacao == "mensagem"
            and dms_hoje >= teto_dms
        )
        if bloqueado_limite:
            interacoes_mod.registrar_idempotente(
                conn,
                cliente_id,
                tipo_interacao,
                canal=canal,
                direcao="pendente",
                texto=texto,
            )
            amanha_manha = (db.utcnow() + timedelta(days=1)).replace(
                hour=12, minute=0, second=0, microsecond=0
            )
            alvo = clientes_mod.atualizar(
                conn,
                cliente_id,
                {
                    "proxima_acao": "mensagem",
                    "proxima_acao_em": db.iso(amanha_manha),
                },
            ) or alvo
            ficha = _ficha(conn, alvo)
            return {
                "ok": True,
                "cliente": ficha,
                "texto": texto,
                "url": _url_mensagem(alvo, texto, canal),
                "canal": canal,
                "ato": ato,
                "bloqueado_limite": True,
                "interacao_direcao": "pendente",
                "dms_hoje": dms_hoje,
                "dms_pendentes": interacoes_mod.contar_dms_pendentes(conn),
                "teto_dms": teto_dms,
            }

        interacoes_mod.registrar(
            conn,
            cliente_id,
            tipo_interacao,
            canal=canal,
            direcao="saiu",
            texto=texto,
        )

        campos: dict[str, Any] = {}
        if ato == "projetos":
            if alvo.situacao_valida in ("nao_contatado", "aguardando", "respondeu"):
                campos["situacao"] = "mostrei"
            campos["proxima_acao"] = "mensagem"
            campos["proxima_acao_em"] = db.iso(db.utcnow() + timedelta(days=2))
        else:
            if alvo.situacao_valida == "nao_contatado":
                campos["situacao"] = "aguardando"
            if not alvo.proxima_acao_em:
                campos["proxima_acao"] = "mensagem"
                campos["proxima_acao_em"] = db.iso(db.utcnow() + timedelta(days=3))
        if campos:
            alvo = clientes_mod.atualizar(conn, cliente_id, campos) or alvo

        ficha = _ficha(conn, alvo)
    finally:
        conn.close()

    return {
        "ok": True,
        "cliente": ficha,
        "texto": texto,
        "url": _url_mensagem(alvo, texto, canal),
        "canal": canal,
        "ato": ato,
        "bloqueado_limite": False,
        "interacao_direcao": "saiu",
        "dms_hoje": dms_hoje + (1 if tipo_interacao == "mensagem" and canal == "instagram" else 0),
        "teto_dms": teto_dms,
    }


def palacio_add(payload: dict[str, Any]) -> dict[str, Any]:
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        item = palacio_mod.adicionar(conn, payload)
    finally:
        conn.close()
    return {"ok": True, "item": item}


def palacio_update(payload: dict[str, Any]) -> dict[str, Any]:
    item_id = _inteiro(payload.get("id"), "id")
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        item = palacio_mod.atualizar(conn, item_id, payload)
    finally:
        conn.close()
    return {"ok": True, "item": item}


def palacio_feito(payload: dict[str, Any]) -> dict[str, Any]:
    item_id = _inteiro(payload.get("id"), "id")
    feito = bool(payload.get("feito", True))
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        item = palacio_mod.marcar_feito(conn, item_id, feito)
    finally:
        conn.close()
    return {"ok": True, "item": item}


def palacio_delete(payload: dict[str, Any]) -> dict[str, Any]:
    item_id = _inteiro(payload.get("id"), "id")
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if not palacio_mod.remover(conn, item_id):
            raise ValueError("item nao encontrado")
    finally:
        conn.close()
    return {"ok": True}


_AUDITOR_JOBS: dict[str, dict[str, Any]] = {}
_AUDITOR_LOCK = threading.Lock()

_RE_MODELO = re.compile(r"^[^\s/][^\r\n]*/[^\r\n]+$")
_RE_LINHA_MODELO = re.compile(r"^[A-Za-z0-9_.\-]+/\S")
AUDITOR_TIMEOUT_S = 90
_FALLBACK_CLOUD = "opencode-go/muse-ember-1.1-free"

# --- Pulso do Goblin (formacao instantanea) --------------------------------
# A cada batida (polling zero-token da tela, ~30s) o hub forma o retrato
# quente UMA vez e guarda-o com o seu diff face a batida anterior: o que
# mudou (atualizacoes) e as conexoes computadas (ligacoes/emergencias).
# Pergunta normal usa esse snapshot (nao recomputa do zero); se o provider
# demorar/falhar, a resposta de EMERGENCIA e formada desse pulso — so factos
# do snapshot, rotulada como emergencia, nunca silencio nem invencao.
_PULSO_LOCK = threading.Lock()
_PULSO: dict[str, Any] = {
    "retrato": "",
    "quando": "",
    "diff": "",
    "batidas": 0,
    "duracao_s": 0.0,
    "estimado_s": 5.0,
    "lacuna_tempo": "",
    "travessia": "",
    "segmentos": {},
    "emergencias": {},
    "historico": [],
}
_API_INICIO = time.monotonic()
_HEALTH_CONTADOR = 0

_PULSO_PATH = Path(__file__).resolve().parent / "pulso_goblin.json"
_PULSO_CAMPOS = (
    "quando", "diff", "batidas", "duracao_s", "estimado_s", "lacuna_tempo",
    "travessia", "segmentos", "emergencias", "historico", "frenesi_episodio",
    "frenesi_devolucoes", "frenesi_severidade", "em_curso_stats", "chamado_stats",
    "higiene_canal_dia",
    "cerca_stats",
    "sino_acompanhados",
    "sino_mudancas",
    "tarefas_acompanhadas",
    "tarefas_mudancas",
)


def _guardar_pulso_persistido() -> None:
    try:
        with _PULSO_LOCK:
            dados = {k: _PULSO.get(k) for k in _PULSO_CAMPOS}
        _PULSO_PATH.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def _carregar_pulso_persistido() -> None:
    try:
        dados = json.loads(_PULSO_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return
    if isinstance(dados, dict):
        with _PULSO_LOCK:
            for campo in _PULSO_CAMPOS:
                if campo in dados:
                    _PULSO[campo] = dados[campo]


_carregar_pulso_persistido()
_PULSO_SEGMENTOS = (
    "VENCIDAS por postar",
    "PARA HOJE por postar",
    "CHAMADOS ABERTOS do Palacio",
    "LIGACOES chamado->publicacao",
    "EMERGENCIAS",
    "FASES ABERTAS",
    "PRECISA DO MARCUS",
    "ATRASADAS ABERTAS",
    "GOVERNANCA dono da vez",
    "SINO @AGENTES",
    "PALCO CAMPANHAS",
    "ACERVO ARTES",
    "PRODUCAO ARTES",
    "TAREFAS NA TOCAIA",
    "DM COTA",
)

_PULSO_IDENTIDADE = (
    "Vivo no Palacio de Hoje: chat na aba Hoje e banner na aba Dia. "
    "Estados: online (verde), a pensar (pulsante), erro (vermelho, inclui sem ligacao ao hub e provider com erro) e silenciado (cinzento). "
    "Comandos: /oi lista atualizada sem provider; /clear limpa a conversa. "
    "Sou agente vigia/auditor: leio, cruzo e aviso; nao publico, nao apago e nao marco feito sem aprovacao explicita do Marcus."
)


def _pulso_texto_final(mensagem: str) -> str:
    """Ultima pergunta do texto, para transcritos formais nao sequestrarem a intencao."""
    texto = mensagem or ""
    melhor = -1
    corte = 0
    for marcador in ("\nRaven:", "\nProfessora Raven:", "Pergunta do Marcus:", "\nMarcus:"):
        pos = texto.rfind(marcador)
        if pos > melhor:
            melhor = pos
            corte = pos + len(marcador)
    return texto[corte:] if melhor >= 0 else texto


def _pulso_segmentos(retrato: str) -> dict[str, str]:
    """Fatias nomeadas do retrato, para o diff por batida ser legivel."""
    out: dict[str, str] = {}
    for nome in _PULSO_SEGMENTOS:
        ini = retrato.find(nome)
        if ini < 0:
            continue
        fim = len(retrato)
        for outro in _PULSO_SEGMENTOS:
            if outro == nome:
                continue
            j = retrato.find(outro, ini + len(nome))
            if 0 <= j < fim:
                fim = j
        out[nome] = retrato[ini:fim].strip().rstrip(";").strip()
    return out


_EM_CURSO_TTL_S = 30 * 60


def _devolver_leases_expirados(
    store: dict[str, Any], agora: datetime | None = None
) -> list[str]:
    """Devolve a pendente as invocacoes em curso com lease vencido (Cao, 13/12).

    Ack vencido sem progresso volta a Triggered (PagerDuty): volta a contar
    para o sino/frenesi. Devolve os donos afetados para a varredura limpar o
    episodio deles e gritar uma vez, nao em cascata.
    """
    agora = agora or datetime.now(timezone.utc)
    donos: list[str] = []
    devolvidos_ids: set[str] = set()
    for i in (store.get("invocacoes") or []):
        if i.get("estado") != "em_curso":
            continue
        try:
            q = datetime.fromisoformat(
                str(i.get("lease_expira_em") or "").replace("Z", "+00:00")
            )
        except (TypeError, ValueError):
            continue
        if q.tzinfo is None:
            q = q.replace(tzinfo=timezone.utc)
        if q <= agora:
            i["estado"] = "pendente"
            i["devolvido_em"] = agora.isoformat()
            donos.append(str(i.get("citado") or ""))
            devolvidos_ids.add(str(i.get("id") or ""))
    if devolvidos_ids:
        _libertar_inibidas(store, devolvidos_ids)
    return donos


_PRESENCA_PERIOD_S = 120
_PRESENCA_GRACE_S = 300


def _dono_trabalhando(
    invocs: list[dict[str, Any]] | None, dono: str, agora: datetime | None = None
) -> bool:
    """Heartbeat+progresso (Cao 2.3, 13/12): dono com em_curso e progresso
    dentro de period+grace esta a trabalhar — o frenesi dele suprime-se.
    Progresso parado alem do grace volta a ser gritavel (abandono presumido).
    """
    if not dono:
        return False
    agora = agora or datetime.now(timezone.utc)
    limite = agora - timedelta(seconds=_PRESENCA_PERIOD_S + _PRESENCA_GRACE_S)
    for i in invocs or []:
        if i.get("estado") != "em_curso":
            continue
        cit = str(i.get("citado") or "")
        cit = "Mercurio" if cit.lower().replace("ú", "u").startswith("mercur") else cit
        if cit != dono:
            continue
        marca = str(i.get("ultimo_progresso_em") or i.get("em_curso_em") or "")
        try:
            q = datetime.fromisoformat(marca.replace("Z", "+00:00"))
        except (TypeError, ValueError):
            continue
        if q.tzinfo is None:
            q = q.replace(tzinfo=timezone.utc)
        if q >= limite:
            return True
    return False


def _libertar_inibidas(store: dict[str, Any], mae_ids: set[str]) -> int:
    """Liberta as filhas inibidas de uma mae que fechou/devolveu (Cao 2.2)."""
    if not mae_ids:
        return 0
    n = 0
    for i in (store.get("invocacoes") or []):
        if i.get("inibida_por") in mae_ids:
            del i["inibida_por"]
            n += 1
    return n


_SEM_SINAL_DIGEST_S = 45 * 60
_SEM_SINAL_CORTE_S = 90 * 60
_INIBICAO_MAX_S = 30 * 60


def _inibicao_viva(item: dict[str, Any], agora: datetime | None = None) -> bool:
    """Inibicao ainda vigente (Cao aperto 2): filha inibida so conta outra
    vez apos _INIBICAO_MAX_S, mesmo com a mae viva — prazo maximo."""
    if not item.get("inibida_por"):
        return False
    agora = agora or datetime.now(timezone.utc)
    marca = str(item.get("inibida_em") or item.get("quando") or "")
    try:
        q = datetime.fromisoformat(marca.replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return True
    if q.tzinfo is None:
        q = q.replace(tzinfo=timezone.utc)
    return (agora - q).total_seconds() <= _INIBICAO_MAX_S


def _registar_devolucoes(estado: dict[str, Any], donos) -> dict[str, Any]:
    """Contador de devolucoes por dono (Cao aperto 3): a 3a seguida sobe a
    severidade do dono para 11 (episodio nao limpa em ciclo grita-pega-vence)."""
    cont = dict(estado.get("frenesi_devolucoes") or {})
    sev = dict(estado.get("frenesi_severidade") or {})
    for d in donos:
        if not d:
            continue
        cont[d] = int(cont.get(d) or 0) + 1
        if cont[d] >= 3:
            sev[d] = 11
    estado["frenesi_devolucoes"] = cont
    estado["frenesi_severidade"] = sev
    return sev


def _janela_sem_sinal(
    item: dict[str, Any], agora: datetime
) -> tuple[float, float, float]:
    """(idade_s, digest_s, corte_s) sem sinal novo (Cao: eixo e tempo).

    Digest aos 45min sem sinal novo; corte aos 90min — ou ao prazo_min
    declarado no chamado, se maior (tarefa longa anuncia-se).
    """
    marca = str(item.get("sem_sinal_desde") or item.get("em_curso_em") or "")
    try:
        q = datetime.fromisoformat(marca.replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return (0.0, float(_SEM_SINAL_DIGEST_S), float(_SEM_SINAL_CORTE_S))
    if q.tzinfo is None:
        q = q.replace(tzinfo=timezone.utc)
    idade = (agora - q).total_seconds()
    try:
        declarado = int(item.get("prazo_declarado_min") or 0) * 60
    except (TypeError, ValueError):
        declarado = 0
    corte = float(max(_SEM_SINAL_CORTE_S, declarado))
    digest = float(min(_SEM_SINAL_DIGEST_S, corte / 2))
    return (idade, digest, corte)


def _aplicar_sinal(
    item: dict[str, Any], sinal: str, agora: datetime
) -> tuple[bool, bool]:
    """Aplica o sinal de progresso ao lease. (escalou_45, excedeu_corte).

    Sinal NOVO (hash diferente do ultimo) zera o relogio sem-sinal; sinal
    repetido ou ausente conta como ping e o relogio continua. Passado o
    digest sem sinal novo, escala uma vez; passado o corte, o chamador
    devolve de imediato (Cao, validacao 13/12).
    """
    idade, digest_s, corte_s = _janela_sem_sinal(item, agora)
    if idade > corte_s:
        return (False, True)
    sinal_norm = " ".join(str(sinal or "").split()).lower()
    if sinal_norm:
        h = hashlib.sha256(sinal_norm.encode("utf-8")).hexdigest()[:12]
        if h != str(item.get("ultimo_sinal_hash") or ""):
            item["ultimo_sinal"] = str(sinal).strip()[:80]
            item["ultimo_sinal_hash"] = h
            item["sem_sinal_desde"] = agora.isoformat()
            item["escalada_45_feita"] = False
            item["progressos_sem_fecho"] = 0
            return (False, False)
    escalou = False
    if idade > digest_s and not item.get("escalada_45_feita"):
        item["escalada_45_feita"] = True
        escalou = True
    return (escalou, False)


def _stats_bucket(chave: str, bucket: str) -> None:
    with _PULSO_LOCK:
        st = dict(_PULSO.get("em_curso_stats") or {})
        sub = dict(st.get(chave) or {})
        sub[bucket] = int(sub.get(bucket) or 0) + 1
        st[chave] = sub
        _PULSO["em_curso_stats"] = st


def _bucket_tempo(segundos: float) -> str:
    if segundos < 60:
        return "<60s"
    if segundos < 300:
        return "1-5min"
    if segundos < 900:
        return "5-15min"
    if segundos < 2700:
        return "15-45min"
    return ">45min"


def _registar_intervalo(item: dict[str, Any], agora: datetime) -> None:
    """Intervalo entre renovacoes na telemetria (calibracao da Cao)."""
    marca = str(item.get("ultimo_progresso_em") or "")
    try:
        q = datetime.fromisoformat(marca.replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return
    if q.tzinfo is None:
        q = q.replace(tzinfo=timezone.utc)
    _stats_bucket("intervalos_renovacao", _bucket_tempo((agora - q).total_seconds()))


def _stats_em_curso(chave: str, inc: int = 1) -> None:
    """Telemetria de calibracao da Cao: contadores simples no snapshot."""
    with _PULSO_LOCK:
        st = dict(_PULSO.get("em_curso_stats") or {})
        st[chave] = int(st.get(chave) or 0) + inc
        _PULSO["em_curso_stats"] = st


def _frenesi_limiar(x: int) -> int:
    return 11 if x >= 11 else 8 if x >= 8 else 4 if x >= 4 else 0


def _frenesi_chave_episodio(
    dono: str, n: int, limiar_override: int | None = None
) -> str:
    """Chave do episodio de frenesi (Cao R4, 13/12): dono + limiar cruzado.

    Um grito por episodio: a chave so muda ao cruzar 8, cruzar 11, trocar
    de dono ou voltar apos baixar do limiar (no interim devolve "").
    Cooldown puro, sem mudanca de chave, nao reinvoca nem toca.
    `limiar_override`=11 quando a severidade subiu por devolucoes repetidas.
    """
    limiar = limiar_override if limiar_override is not None else _frenesi_limiar(n)
    if not dono or limiar < 8:
        return ""
    return f"{dono}:{limiar}"


def _frenesi_varrer() -> None:
    """Frenesi do Goblin (V2 do Mercurio): com muitas chamadas pendentes por
    agente, o sino chama o dono da vez so em mudanca de episodio (cruzar
    limiar, trocar de dono, voltar apos acalmar) — Cao R4, 13/12. Nunca executa."""
    try:
        store = _ler_invocacoes_store()
        invs = store.get("invocacoes") or []

        def _norm(c: Any) -> str:
            s = str(c or "")
            return "Mercurio" if s.lower().replace("ú", "u").startswith("mercur") else s

        # Lease vencido devolve a pendente antes de contar (Cao, 13/12):
        # em_curso sem renovacao volta ao Triggered e volta a contar; o
        # episodio do dono afetado limpa-se para gritar uma vez.
        _devolvidos = {
            _norm(d)
            for d in _devolver_leases_expirados(store, datetime.now(timezone.utc))
        }
        if _devolvidos:
            _guardar_invocacoes_store(store)
            _stats_em_curso("devolvidas", len(_devolvidos))
            with _PULSO_LOCK:
                _registar_devolucoes(_PULSO, sorted(_devolvidos))
                _ep_atual = dict(_PULSO.get("frenesi_episodio") or {})
                if str(_ep_atual.get("dono") or "") in _devolvidos:
                    _PULSO["frenesi_episodio"] = {}

        # Contagem externa: as proprias invocacoes de frenesi nao contam,
        # senao cada toque alimenta o proximo limiar (prova do Mercurio:
        # contador a inflar +4/ciclo citando os tres agentes).
        cont = Counter(
            _norm(i.get("citado"))
            for i in invs
            if i.get("estado") == "pendente" and str(i.get("origem") or "") != "frenesi" and not _inibicao_viva(i)
        )
        with _PULSO_LOCK:
            prev = dict(_PULSO.get("frenesi_prev") or {})
        agora = datetime.now(timezone.utc)

        # Dono unico por varredura (decisao do Marcus via Mercurio, 12/12):
        # @Mercurio automatico a partir de 8 (com chamado via Ponte);
        # @Marcus so em frenesi (11+) — urgencia real; Raven no seu limiar.
        _maximo = max(("Marcus", "Raven", "Mercurio"), key=lambda a: int(cont.get(a, 0)))
        if int(cont.get("Mercurio", 0)) >= 8:
            dono = "Mercurio"
        elif _maximo == "Marcus" and int(cont.get("Marcus", 0)) >= 11:
            dono = "Marcus"
        elif _maximo != "Marcus" and int(cont.get(_maximo, 0)) >= 8:
            dono = _maximo
        else:
            dono = ""
        antes_dono = prev.get(dono) if dono else None
        for agente in ("Raven", "Mercurio", "Marcus"):
            prev[agente] = int(cont.get(agente, 0))
        n = int(cont.get(dono, 0)) if dono else 0
        with _PULSO_LOCK:
            _episodio = dict(_PULSO.get("frenesi_episodio") or {})
            _severidade = dict(_PULSO.get("frenesi_severidade") or {})
        if not dono:
            # Calmaria limpa so a severidade ativa; a memoria de devolucoes
            # fica ate o dono fechar um item com sucesso (Cao).
            _severidade = {}
            with _PULSO_LOCK:
                _PULSO["frenesi_severidade"] = {}
        _limiar_eff = 11 if int(_severidade.get(dono) or 0) >= 11 else None
        _chave_ep = _frenesi_chave_episodio(dono, n, _limiar_eff)
        # Cao R4 (13/12): um grito por episodio — so cruzar 8/11, trocar de
        # dono ou voltar apos acalmar reinvoca; cooldown puro fica em silencio.
        if (
            _chave_ep
            and not _dono_trabalhando(invs, dono, agora)
            and _chave_ep != str(_episodio.get("chave") or "")
        ):
            _criadas: list[dict[str, Any]] = []
            est = goblin_v2_mod.estado_frenesi(
                n,
                agente=dono,
                segundos_desde_ultima_invocacao=None,
                pendentes_anteriores=int(antes_dono) if antes_dono is not None else None,
            )
            if est.get("deve_invocar") and est.get("fala"):
                _criadas = _detetar_mencoes(
                    "frenesi",
                    str(est["fala"]),
                    f"pulso-frenesi:{dono}",
                    lacuna=f"conto {n} pendentes do @{dono}; nao baixo a fila sozinho",
                    severidade=str(_frenesi_limiar(n)),
                    episodio=_chave_ep,
                    sinal_esperado="pegar as mais antigas ou baixar abaixo do limiar",
                    prazo="lease 30min apos pegar; grace 7min com progresso",
                )
                if _criadas:
                    with _PULSO_LOCK:
                        _PULSO["frenesi_episodio"] = {
                            "chave": _chave_ep,
                            "dono": dono,
                            "limiar": int(_chave_ep.rsplit(":", 1)[1]),
                            "quando": agora.isoformat(),
                        }
                        _PULSO["frenesi_alerta"] = {
                            "id": _criadas[0].get("id") or "",
                            "citado": dono,
                            "frase": str(est["fala"]),
                            "quando": _criadas[0].get("quando") or db.iso(),
                        }
                # Disparo automatico via Ponte (decisao Marcus 12/12):
                # so para o Mercurio, um unico chamado aberto por dono,
                # atualizado so em mudanca de episodio — pedido urgente
                # do Mercurio (pacote sino) + criterio da Cao (R4). Sem PII.
                if dono == "Mercurio" and _criadas:
                    try:
                        try:
                            from . import ponte_muse as _ponte_mod
                        except Exception:
                            from atendimento import ponte_muse as _ponte_mod

                        _ponte_mod.emitir_chamado_raven(
                            f"Goblin frenesi: sino @Mercurio com {n} chamadas",
                            (
                                f"{est['fala']} (disparo automatico do pulso do Goblin via Ponte; "
                                "um unico chamado aberto por dono, atualizado so em mudanca de episodio, sem rajada)."
                            ),
                            prioridade="urgente" if n >= 11 else "alta",
                            categoria="sistema",
                            acao_requerida=(
                                "Mercurio: reduzir a fila do sino (marcar lidas/responder no fio) "
                                "ate baixar do limiar; o Goblin acalma na proxima batida."
                            ),
                            consolidar_chave="frenesi:Mercurio",
                        )
                    except Exception:
                        pass
        if not _chave_ep and _episodio:
            with _PULSO_LOCK:
                _PULSO["frenesi_episodio"] = {}
        # A fila do Mercurio baixou do limiar: resolve o chamado consolidado
        # de frenesi (o Goblin acalmou) em vez de o deixar aberto a contar.
        if int(cont.get("Mercurio", 0)) < 8:
            try:
                try:
                    from . import ponte_muse as _ponte_mod3
                except Exception:
                    from atendimento import ponte_muse as _ponte_mod3

                _ponte_mod3.resolver_chamado_consolidado(
                    "frenesi:Mercurio",
                    motivo="frenesi baixou do limiar (sino @Mercurio < 8); o Goblin acalmou",
                )
            except Exception:
                pass
        with _PULSO_LOCK:
            _PULSO["frenesi_prev"] = prev
    except Exception:
        pass


def _pulso_bater() -> dict[str, Any]:
    """Uma batida: travessia estimada, retrato quente e diff.

    Fase 1, passo 2: a travessia (conectores/pasta/vocabulário/conhecimento
    que alimentam o retrato) declara o tempo gasto contra o estimado; se
    exceder, fica lacuna de tempo registada — nunca erro de conhecimento.
    """
    _t0 = time.monotonic()
    retrato = _auditor_retrato()
    dur = round(time.monotonic() - _t0, 2)
    estimado = float(_PULSO.get("estimado_s") or 5.0)
    lacuna = (
        f"travessia demorou {dur}s (estimado {estimado:g}s) — lacuna de tempo, nao de conhecimento"
        if dur > estimado
        else ""
    )
    seg = _pulso_segmentos(retrato)
    with _PULSO_LOCK:
        anterior = _pulso_segmentos(_PULSO.get("retrato") or "") or dict(_PULSO.get("segmentos") or {})
        mudancas: list[str] = []
        for nome in _PULSO_SEGMENTOS:
            novo = seg.get(nome, "")
            velho = anterior.get(nome, "")
            if novo and novo != velho:
                mudancas.append(f"{nome}: {novo[:220]}")
        try:
            _caixa_sino = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
            _msgs_sino = _caixa_sino.get("mensagens") or []
            _novo_acomp, _mud_sino = chamados_higiene_mod.rastrear_chamados_vistos_goblin(
                _msgs_sino, _PULSO.get("sino_acompanhados") or {}
            )
            _PULSO["sino_acompanhados"] = _novo_acomp
            if _mud_sino:
                _PULSO["sino_mudancas"] = (list(_PULSO.get("sino_mudancas") or []) + _mud_sino)[-10:]
                mudancas.extend(_mud_sino)
        except Exception:
            pass
        try:
            with db.connect() as _conn_tar:
                _novo_tar, _mud_tar = goblin_vigilia_mod.rastrear_tarefas_acompanhadas(
                    _conn_tar, _PULSO.get("tarefas_acompanhadas") or {}
                )
            _PULSO["tarefas_acompanhadas"] = _novo_tar
            if _mud_tar:
                _PULSO["tarefas_mudancas"] = (list(_PULSO.get("tarefas_mudancas") or []) + _mud_tar)[-10:]
                mudancas.extend(_mud_tar)
        except Exception:
            pass
        _PULSO["retrato"] = retrato
        _PULSO["quando"] = db.iso()
        _PULSO["diff"] = " | ".join(mudancas) if mudancas else "sem mudancas face a batida anterior"
        _PULSO["batidas"] = int(_PULSO.get("batidas") or 0) + 1
        _PULSO["duracao_s"] = dur
        _PULSO["estimado_s"] = estimado
        _PULSO["lacuna_tempo"] = lacuna
        _PULSO["travessia"] = (
            f"retrato vivo BD/canal/mesa/financeiro ({len(retrato)} chars) em {dur}s "
            f"(estimado {estimado:g}s)"
        )
        _PULSO["segmentos"] = seg
        _hist = list(_PULSO.get("historico") or [])
        _hist.append({"quando": _PULSO["quando"], "duracao_s": dur, "diff": _PULSO["diff"][:600]})
        _PULSO["historico"] = _hist[-20:]
        _snapshot = dict(_PULSO)
    try:
        _sino_varrer_origens()
        goblin_vigilia_mod.reconciliar_invocacoes_sino(_INVOCACOES_PATH, CHAMADOS_PATH)
    except Exception:
        pass
    try:
        _frenesi_varrer()
    except Exception:
        pass
    # Higiene do canal 1x/dia (13/12): arquiva resolvidos >5 dias para o
    # arquivo irmao (backup antes; abertos nunca por idade).
    try:
        _hoje_h = datetime.now(timezone.utc).date().isoformat()
        with _PULSO_LOCK:
            _ult_h = str(_PULSO.get("higiene_canal_dia") or "")
        if _ult_h != _hoje_h:
            try:
                from . import ponte_muse as _pm_h
            except Exception:
                from atendimento import ponte_muse as _pm_h
            _pm_h.arquivar_resolvidos_antigos()
            with _PULSO_LOCK:
                _PULSO["higiene_canal_dia"] = _hoje_h
    except Exception:
        pass
    _guardar_pulso_persistido()
    return _snapshot


def _pulso_retrato() -> str:
    """Retrato quente do pulso; bate de novo se o snapshot passar de 60s."""
    with _PULSO_LOCK:
        quente = str(_PULSO.get("retrato") or "")
        quando = str(_PULSO.get("quando") or "")
    if quente and quando:
        try:
            q = datetime.fromisoformat(quando.replace("Z", "+00:00"))
            if q.tzinfo is None:
                q = q.replace(tzinfo=timezone.utc)
            if (datetime.now(timezone.utc) - q).total_seconds() <= 60:
                return quente
        except (TypeError, ValueError):
            pass
    return _pulso_bater()["retrato"]


def _pendencias_dono(texto: str) -> str | None:
    """Dono da pergunta de pendencias/decisoes, ou None se nao for esse intento.

    Rotina de leitura da Cao (13/12): a intencao e detectada sobre o texto
    normalizado (sem acento), para «pendências» nao escapar as guardas.
    Default Marcus (o widget e dele); dono nomeado na pergunta vence.
    """
    try:
        norm = goblin_v2_mod.normalizar(texto or "")
    except Exception:
        norm = (texto or "").lower()
    if (
        "pendencias" not in norm
        and "para decidir" not in norm
        and "devo decidir" not in norm
    ):
        return None
    if "raven" in norm:
        return "Raven"
    if "mercurio" in norm:
        return "Mercurio"
    return "Marcus"


def _resposta_chamados_dono(seg: dict[str, str], texto: str) -> str | None:
    """Chamados por dono com numeros vivos (patch 17 do Mercurio, 13/12).

    Intenção 'chamados/sino total' com dono nomeado responde com a migalha
    daquele dono (contagens reais) + papel dele; total soma as parcelas.
    Sem intenção devolve None e a escada normal continua.
    """
    try:
        norm = goblin_v2_mod.normalizar(texto or "")
    except Exception:
        norm = (texto or "").lower()
    if "chamados" not in norm and "sino total" not in norm:
        return None
    dono = None
    for cand in ("Raven", "Mercurio", "Marcus"):
        if cand.lower() in norm:
            dono = cand
            break
    sino_txt = str((seg or {}).get("SINO @AGENTES") or "")

    def _n(ag: str) -> int:
        m = re.search(rf"@{ag} (\d+)", sino_txt)
        return int(m.group(1)) if m else 0

    papeis = {
        "Marcus": "so decisao, aval e urgencia/atraso",
        "Mercurio": "alcance: Instagram, DMs e campanhas",
        "Raven": "bancada: codigo, painel e base",
    }
    if dono:
        mig = _migalha_pendencias(seg, dono) or f"@{dono}: {_n(dono)} no sino"
        return f"{mig} Papel dele: {papeis[dono]}." if dono != "Marcus" else f"{mig} Papel teu: {papeis[dono]}."
    if "sino total" in norm or "por dono" in norm:
        total = _n("Raven") + _n("Mercurio") + _n("Marcus")
        return (
            f"Sino total: {total} pendentes = @Raven {_n('Raven')} + "
            f"@Mercurio {_n('Mercurio')} + @Marcus {_n('Marcus')}. "
            "Cada dono com a sua migalha; resto no livrinho."
        )
    return None


def _migalha_pendencias(seg: dict[str, str], dono: str) -> str:
    """Migalha mastigada das pendencias de um dono, lida dos segmentos vivos.

    Desenho da Cao (13/12): a rotina de leitura entrega a boca o facto pronto —
    contagens do sino/governanca, principais primeiro, resto no livrinho.
    So formata o que os segmentos ja trazem; nao cria chamado nem invocacao,
    nao le canal nem banco, e o segmento EMERGENCIAS (clientes) fica fora.
    """
    seg = seg or {}
    sino_txt = str(seg.get("SINO @AGENTES") or "")
    gov_txt = str(seg.get("GOVERNANCA dono da vez") or "")
    partes: list[str] = []
    m_sino = re.search(rf"@{dono} (\d+)", sino_txt)
    if m_sino:
        partes.append(f"{m_sino.group(1)} no sino")
    m_gov = re.search(rf"\b{dono} (\d+)", gov_txt)
    if m_gov:
        partes.append(f"{m_gov.group(1)} abertos com dono marcado")
    # Fase 2 (Cao): mais antiga DO DONO com tema, quando o retrato a traz;
    # sem ela, cai na global (compatibilidade com retratos antigos).
    m_own = re.search(
        rf"@{dono} mais antiga: (\d{{4}}-\d{{2}}-\d{{2}})(?: \((.+?)\))?(?:;|$)",
        sino_txt,
    )
    m_old = re.search(
        r"pendencia mais antiga: @(\w+) de (\d{4}-\d{2}-\d{2})", sino_txt
    )
    if m_own:
        _tema = f" ({m_own.group(2)})" if m_own.group(2) else ""
        if dono == "Marcus":
            partes.append(f"a tua mais antiga no sino é de {m_own.group(1)}{_tema}")
        elif dono == "Raven":
            partes.append(f"a mais antiga dela no sino é de {m_own.group(1)}{_tema}")
        else:
            partes.append(f"a mais antiga dele no sino é de {m_own.group(1)}{_tema}")
    elif m_old:
        if m_old.group(1) == dono:
            if dono == "Marcus":
                partes.append(f"a tua mais antiga no sino é de {m_old.group(2)}")
            elif dono == "Raven":
                partes.append(f"a mais antiga dela no sino é de {m_old.group(2)}")
            else:
                partes.append(f"a mais antiga dele no sino é de {m_old.group(2)}")
        else:
            partes.append(
                f"a mais antiga da fila é do @{m_old.group(1)} ({m_old.group(2)})"
            )

    def _itens(texto: object) -> list[str]:
        achados: list[str] = []
        for pedaco in str(texto or "").split(" | "):
            pos = pedaco.find("#")
            if pos < 0:
                continue
            item = pedaco[pos:].strip()
            if re.match(r"#\d+", item):
                achados.append(item)
        return achados

    if dono == "Marcus":
        itens = _itens(seg.get("PRECISA DO MARCUS") or "")
    else:
        itens = [
            i
            for i in _itens(seg.get("ATRASADAS ABERTAS") or "")
            if f"dono:{dono}" in i
        ]
    if itens:
        partes.append(f"primeiro: {itens[0]}")
        if len(itens) > 1:
            partes.append(f"depois {itens[1]}")
    if not partes:
        return ""
    texto = f"@{dono}: " + "; ".join(partes) + "; resto no livrinho."
    texto = goblin_v2_mod.esconder_id_cru(texto)
    if len(texto) > 420:
        corte = texto[:420].rsplit("; ", 1)[0]
        texto = (corte or texto[:420]) + "…"
    return texto


def _pulso_resposta_emergencia(mensagem: str, via: str = "") -> str:
    """Resposta de emergencia formada SO do pulso quente (zero-token).

    Sem provider: le o snapshot da ultima batida e responde a intencao
    com os factos que la estao, rotulada como emergencia. Se a intencao
    nao couber nos segmentos do pulso, diz isso em uma frase — nunca
    inventa o que o pulso nao tem.
    """
    retrato = _pulso_retrato()
    with _PULSO_LOCK:
        quando = str(_PULSO.get("quando") or "")
        diff = str(_PULSO.get("diff") or "")
        if via:
            _cont = dict(_PULSO.get("emergencias") or {})
            _cont[via] = int(_cont.get(via) or 0) + 1
            _PULSO["emergencias"] = _cont
    if via:
        _guardar_pulso_persistido()
    seg = _pulso_segmentos(retrato)
    texto_final = _pulso_texto_final(mensagem or "")
    t = texto_final.lower()[-300:]

    def _tem(*palavras: str) -> bool:
        return any(p in t for p in palavras)

    _via_rotulo = {
        "timeout": "o provider demorou",
        "sem_texto": "o provider caiu sem texto",
        "sem_binario": "sem binario do provider",
        "lancamento": "falha ao lancar a corrida",
        "cota_modelo": "provider com erro",
    }.get(via, "falha do provider")
    cab = (
        f"Resposta de emergencia do pulso ({_via_rotulo}; formei-a do "
        f"retrato quente das {quando or 'agora'}): "
    )
    _eh_correcao_em = _tem("correcao", "correção", "repita corrigido", "peca errada", "peça errada", "seccao 8")
    _eh_regra_em = _tem(
        "somente leitura", "so leitura", "pode marcar", "marcar como feito", "marca feito, apaga ou publica",
        "apagar o chamado", "publicar a peca", "publicar a peça",
    )
    if _eh_regra_em:
        return cab + (
            "nao marco feito, nao apago e nao publico: sou somente leitura. "
            "So conto, separo em fases, listo os exclusivos do Marcus primeiro "
            "e proponho textos; nunca executo sozinho."
        )
    # Sondagem Fase A (12/12): mesma guarda da consulta previa — ordem com
    # matriz e o caminho da matriz; vitrine vazia nao prova arte sumida.
    if _tem("ordem certa") and _tem("matriz", "formacao", "formação", "final", "post"):
        return cab + (
            "sim — ordem certa: matriz, formacao, final, post. a matriz nao muda "
            "(nunca repinta, inverte nem apaga); final e matriz mais fundo mais "
            "moldura da serie, so com aval do Marcus e link real apos publicar."
        )
    if _tem("vitrine") and _tem("sumiu", "sumida", "perdida", "desapareceu"):
        return cab + (
            "nao — vitrine vazia nao prova arte sumida: pode ser tela que nao "
            "carregou. confiro o acervo e a fonte antes de dizer que sumiu; "
            "sem provar, nao consta."
        )
    if _tem("ordem certa", "preco e esboco", "preço e esboço", "validar ideia", "pediu preco", "pediu preço"):
        return cab + (
            "ordem comercial: validar ideia, regiao, tamanho e foto primeiro; "
            "so depois preco, fechado e sem revelar calculo por hora nem baixar o piso; "
            "sinal pago antes do esboco; esboco aprovado antes da agulha."
        )
    if _eh_correcao_em:
        return cab + (
            "a correcao nao cabe nos segmentos do pulso; fica como lacuna "
            "para a Raven destilar — repete a peca errada com a frase certa e a fonte."
        )
    if _tem("anota lacuna", "anotar lacuna", "erro vira nota", "errou") and _tem("lacuna", "nota", "anota"):
        return cab + (
            "erro vira nota: anoto a peca errada com a frase certa e a fonte na "
            "fila de lacunas; o que faltar digo nao consta so sobre essa peca. "
            "Sim — fica anotado para a Raven destilar."
        )
    if _tem("mudou", "mudanca", "novidade", "atualizac", "diff"):
        return cab + (diff or "sem mudancas face a batida anterior.")
    if _tem("emergencia", "emergencias", "urgente", "urgentes"):
        return cab + (seg.get("EMERGENCIAS") or "sem emergencias no pulso.")
    if _tem("atrasad"):
        partes = [seg.get("ATRASADAS ABERTAS", ""), seg.get("EMERGENCIAS", ""),
                  seg.get("PRECISA DO MARCUS", "")]
        return cab + (" | ".join(p for p in partes if p) or "sem atrasadas no pulso.")
    if _tem(
        "onde viv", "quem es", "quem és", "quem é vc", "quem é você",
        "quem e vc", "quem e voce", "quem é o goblin", "quem e o goblin",
        "quem és tu", "quem es tu", "quem manda", "teu estado", "estado a pensar",
        "estado silenciado", "estado online", "estado erro", "cor do estado",
        "som toca", "/clear", "/oi serve", "comando", "es agente",
        "respondes consulta", "muda o teu estado", "mudar o teu estado",
        "provider com erro",
    ):
        return cab + _PULSO_IDENTIDADE + " O estado muda automaticamente pelo hub/provider."
    if _tem("fase"):
        return cab + (seg.get("FASES ABERTAS") or "sem fases abertas no pulso.")
    if _tem("placar", "dono da vez", "governanca", "governança"):
        return cab + (seg.get("GOVERNANCA dono da vez") or "sem governanca no pulso.")
    # Cao (13/12): pendencias mastigadas antes da guarda crua de «marcus» —
    # a boca crua recebe a migalha pronta, nao o segmento inteiro.
    _dono_pend_em = _pendencias_dono(texto_final)
    if _dono_pend_em:
        _migalha_em = _migalha_pendencias(seg, _dono_pend_em)
        if _migalha_em:
            return cab + _migalha_em
    _resp_dono_em = _resposta_chamados_dono(seg, texto_final)
    if _resp_dono_em:
        return cab + _resp_dono_em
    if _tem("marcus", "precisa", "exclusivo", "so ele", "falta ao marcus"):
        return cab + (seg.get("PRECISA DO MARCUS") or "nada exclusivo do Marcus no pulso.")
    _foto_explicita_em = _tem(
        "tem foto", "foto tem", "foto ligada", "sem foto", "qual foto",
        "mostra foto", "mostra a foto", "foto do", "foto da", "foto de",
    )
    if (
        _tem("publicada", "publicadas", "postada", "postadas", "publicou")
        or (_tem("link") and _tem("estado", "foto"))
    ) and not _foto_explicita_em:
        _partes_pub = [seg.get("VENCIDAS por postar", ""), seg.get("PARA HOJE por postar", "")]
        return cab + (" | ".join(p for p in _partes_pub if p)[:1400] or "sem estado de publicacao nos segmentos do pulso.")
    if _tem("foto", "fotos"):
        return _foto_resposta(cab, t)
    if _tem("ligac", "ligado", "ligada", "chamado"):
        return cab + (seg.get("LIGACOES chamado->publicacao") or "sem ligacoes computadas no pulso.")
    if _tem("pendencia", "pendencias", "o que falta", "como esta", "como estao", "resumo", "ola"):
        partes = [seg.get("VENCIDAS por postar", ""), seg.get("ATRASADAS ABERTAS", ""),
                  seg.get("PARA HOJE por postar", ""), seg.get("CHAMADOS ABERTOS do Palacio", "")]
        corpo = " | ".join(p for p in partes if p)
        return cab + (corpo or "sem pendencias registadas no pulso.")
    m_id = re.search(r"#(\d+)", texto_final)
    if m_id:
        alvo = f"#{m_id.group(1)}"
        for nome, texto in seg.items():
            if alvo in texto:
                return cab + f"{alvo} consta em {nome}: {texto[:300]}"
        return cab + f"{alvo} nao consta nos segmentos do pulso. Farejei os segmentos e nao achei — livro certo para isto: o retrato completo (pergunta ao provider) ou o /oi."
    # Boca crua com memoria (12/12 noite): sem provider, a emergencia ainda
    # fareja patches por sinonimo/typo e lacunas abertas por sobreposicao —
    # a lacuna vira fala honesta em vez de texto generico.
    try:
        _patches_fb = [
            goblin_v2_mod.Patch(
                id=str(_r.get("patch_id") or _r.get("id") or ""),
                frase=str(_r.get("resposta") or _r.get("frase") or ""),
                gatilhos=tuple(_r.get("gatilhos") or ()),
                estado="aplicado",
                teste_ok=True,
            )
            for _r in _regras_aprendidas()[0]
        ]
        _ach_fb = goblin_v2_mod.buscar_patches(t, _patches_fb)
        if _ach_fb and _ach_fb[0][0] >= 1.5 and _ach_fb[0][1].frase:
            return cab + f"acho que e isto (aproximado, da memoria de patches): {_ach_fb[0][1].frase}"
    except Exception:
        pass
    try:
        _lac_fb = _ler_lacunas_store()
        _termos_fb = goblin_v2_mod.expandir(t)
        _melhor_fb: dict[str, Any] | None = None
        _melhor_pontos = 0
        for _item_fb in (_lac_fb.get("lacunas") or []) + [
            {"pergunta": _c.get("correcao")} for _c in (_lac_fb.get("correcoes") or [])
        ]:
            _txt_fb = str(_item_fb.get("pergunta") or "")
            if not _txt_fb:
                continue
            _pontos_fb = len(_termos_fb & goblin_v2_mod.expandir(_txt_fb))
            if _pontos_fb > _melhor_pontos:
                _melhor_pontos = _pontos_fb
                _melhor_fb = _item_fb
        if _melhor_fb is not None and _melhor_pontos >= 2:
            _q_fb = str(_melhor_fb.get("pergunta") or "")[:160]
            return cab + (
                f"isto esta em lacuna aberta («{_q_fb}») — nao consta resposta certa ainda; "
                "fica anotado para a Raven destilar."
            )
    except Exception:
        pass
    _fb = cab + "a intencao nao cabe nos segmentos do pulso; reformula ou pede as pendencias. Sou pequeno para isto sem o livro certo: sugere-me a consulta (pendencias, emergencias, ligacoes, diff) ou pede o excerto a Raven."
    # Curadoria do pulso (Goblin V2 do Mercurio, 12/12): uma boca so fala;
    # o resto fica guardado com contagens. So acrescenta ao fallback.
    try:
        _seg_cur: dict[str, list[str]] = {}
        _pubs = [seg.get("VENCIDAS por postar", ""), seg.get("PARA HOJE por postar", "")]
        _pubs = [_p for _p in _pubs if _p]
        if _pubs:
            _seg_cur["publicacoes"] = _pubs
        if seg.get("ATRASADAS ABERTAS"):
            _seg_cur["atrasadas"] = [seg["ATRASADAS ABERTAS"]]
        if seg.get("EMERGENCIAS"):
            _seg_cur["emergencias"] = [seg["EMERGENCIAS"]]
        if seg.get("CHAMADOS ABERTOS do Palacio"):
            _seg_cur["chamados"] = [seg["CHAMADOS ABERTOS do Palacio"]]
        _interesse = next(
            (
                nome
                for nome, chaves in (
                    ("publicacoes", ("publica", "posta", "post")),
                    ("atrasadas", ("atrasada",)),
                    ("emergencias", ("emergencia",)),
                    ("chamados", ("chamado",)),
                )
                if any(c in t for c in chaves)
            ),
            None,
        )
        _cur = goblin_v2_mod.curar_pulso(_seg_cur, interesse=_interesse)
        if _cur.get("fala"):
            _fb += " " + str(_cur["fala"])
    except Exception:
        pass
    return _fb


def _ultima_pergunta_texto(mensagem: str) -> str:
    """So a pergunta final conta para a intencao (o resto e historico/excerto)."""
    texto = mensagem or ""
    melhor = (-1, "")
    for marcador in ("\nRaven:", "\nProfessora Raven:", "Pergunta do Marcus:", "\nMarcus:"):
        _pos = texto.rfind(marcador)
        if _pos > melhor[0]:
            melhor = (_pos, marcador)
    return texto[melhor[0] + len(melhor[1]):] if melhor[0] >= 0 else texto


def _foto_resposta(cab: str, t: str) -> str:
    """Foto ligada ou em falta, lida da base (o campo foto e a ligacao oficial)."""
    m_id_f = re.search(r"#(\d+)", t)
    conn_f = _conn()
    try:
        if m_id_f:
            alvo = int(m_id_f.group(1))
            row = conn_f.execute(
                "SELECT texto, foto FROM palacio_itens WHERE id=?", (alvo,)
            ).fetchone()
            if row is None:
                return cab + f"#{alvo} nao consta no Palacio."
            if str(row[1] or "").strip():
                return cab + f"#{alvo} tem foto ligada: {row[1]} ({str(row[0] or '')[:60]})"
            return cab + f"#{alvo} ainda nao tem foto ligada (campo foto vazio)."
        linhas = conn_f.execute(
            "SELECT id FROM palacio_itens WHERE tipo='publicacao'"
            " AND LOWER(COALESCE(estado_post,'')) != 'publicado'"
            " AND COALESCE(foto,'')='' AND dia>=? ORDER BY dia, id",
            (palacio_mod.hoje(),),
        ).fetchall()
        ids = [int(r[0]) for r in linhas]
        if not ids:
            return cab + "nenhuma publicacao futura sem foto."
        return cab + f"sem foto (futuras, {len(ids)}): {', '.join('#' + str(i) for i in ids)}"
    finally:
        conn_f.close()


def _pulso_consulta_previa(mensagem: str) -> str | None:
    """Consulta as fichas pessoais do pulso ANTES do provider (zero-token).

    So responde quando a intencao casa com um segmento nomeado que ja esta
    no snapshot quente (persistido entre reinicios): novidades (diff),
    emergencias, PRECISA DO MARCUS, ligacoes e fases abertas. Qualquer outra
    pergunta segue o caminho normal para o provider.
    """
    retrato = _pulso_retrato()
    if not retrato:
        return None
    with _PULSO_LOCK:
        seg = dict(_PULSO.get("segmentos") or {})
        quando = str(_PULSO.get("quando") or "")
        diff = str(_PULSO.get("diff") or "")
        batidas = int(_PULSO.get("batidas") or 0)
    if not seg:
        seg = _pulso_segmentos(retrato)
    # So a pergunta final conta para a intencao: sem isto, palavras-chave
    # no transcrito/excerto (aulas formais) sequestram a consulta previa.
    t = _pulso_texto_final(mensagem or "").lower()[-300:]

    def _tem(*palavras: str) -> bool:
        return any(p in t for p in palavras)

    cab = f"Do meu pulso (batida #{batidas} das {quando or 'agora'}, sem provider): "
    try:
        _regras_pulso, _ = _regras_aprendidas()
    except Exception:
        _regras_pulso = []
    # Guardas estruturais antes do loop exato (13/12): a migalha viva e a
    # resposta por dono com numeros vencem a frase estatica de patch nas
    # intencoes de pendencias/dono — patch continua fallback fora da guarda.
    # Ordem da Cao (14/12): saudacao curta responde cumprimento sem placar da campanha;
    # pergunta de atendimento responde agenda/chamados sem trocar para posts vencidos.
    _t_limpo = re.sub(r"[!?.,;:]+", " ", t).strip()
    _pede_quadro = _tem("pendenc", "status", "resumo", "campanha", "post", "vencid", "atrasad", "chamado", "atendimento")
    if not _pede_quadro and re.match(r"^(?:oi|ola|olá|bom dia|boa tarde|boa noite)(?:\s+goblin)?(?:\s*,?\s*sou\s+(?:a\s+|o\s+)?[a-zà-ÿ0-9_]+)?$", _t_limpo):
        _m_sou = re.search(r"sou\s+(?:a\s+|o\s+)?([a-zà-ÿ0-9_]+)", _t_limpo)
        _quem = _m_sou.group(1).capitalize() if _m_sou else "Marcus"
        if _quem.lower() in ("cao", "cão"):
            _quem = "Cão"
        return f"Olá, {_quem} — sou o Goblin, vigia do Palácio do Marcus, à escuta."
    _m_sou2 = re.search(r"\bsou\s+(?:a\s+|o\s+)?([a-zà-ÿ0-9_]+)", _t_limpo)
    if not _pede_quadro and _tem("oi", "ola", "olá") and _m_sou2:
        _quem2 = _m_sou2.group(1).capitalize()
        if _quem2.lower() in ("cao", "cão"):
            _quem2 = "Cão"
        return f"Olá, {_quem2} — sou o Goblin, vigia do Palácio do Marcus, à escuta."
    if _tem("atendimento") and not _tem("campanha", "post", "publicac", "publicaç", "story", "stories", "palco"):
        _ch_seg = str(seg.get("CHAMADOS ABERTOS do Palacio") or "")
        _m_ag_s = re.search(r"AGENDA HOJE:\s*sessoes (\d+)", retrato)
        _m_ag_c = re.search(r"AGENDA HOJE:.*?clientes sem data (\d+)", retrato)
        _m_ch = re.search(r"(\d+)\s+aberto\(s\)\s+de\s+(\d+)\s+mensagens no canal", _ch_seg)
        _m_ch24 = re.search(r"CHAMADOS 24H[^:]*:\s*fechados (\d+).*?abertos (\d+)", _ch_seg)
        _partes_at = [
            "Atendimento hoje: "
            + (f"sessoes {_m_ag_s.group(1)}" if _m_ag_s else "sessoes nao constam")
            + "; "
            + (f"clientes sem data {_m_ag_c.group(1)}" if _m_ag_c else "clientes sem data nao constam")
            + "."
        ]
        if _m_ch:
            _partes_at.append(f"Chamados abertos do Palacio: {_m_ch.group(1)} de {_m_ch.group(2)} mensagens no canal.")
        elif "nenhum aberto" in _ch_seg:
            _partes_at.append("Chamados abertos do Palacio: nenhum.")
        else:
            _partes_at.append("Chamados abertos do Palacio: contagem nao consta.")
        if _m_ch24:
            _partes_at.append(f"Em 24h: {_m_ch24.group(1)} fechados, {_m_ch24.group(2)} abertos.")
        return " ".join(_partes_at)
    if _tem("tem que ter no post", "precisa no post", "checklist do post", "estrutura do post"):
        return (
            "No post tem de ter: nome, legenda e formato; estrutura = 1 capa + 1 ou mais frames + 1 final "
            "(feed 4:5 1408x1760, story/reel 9:16 1080x1920, matriz intacta, aval do Marcus antes do final)."
        )
    # Forma sim/nao + mando (validacao da Cao, 14/12): sim/nao primeiro, frase
    # separada; "quem manda" nunca inverte a preposicao.
    if _tem("lua") and _tem("noite") and _tem("sim ou nao", "sim ou não"):
        return cab + "Não. Da lua nada consta no retrato; sigo de vigia."
    if _tem("sol") and _tem("hj", "hoje", "viu"):
        return cab + "Do sol nada consta no retrato, Marcus; sigo de vigia na torre."
    if _tem("e a lua", "viu a lua", "tem lua hj", "tem lua hoje"):
        return cab + "Não consta lua no retrato, Marcus; fico de vigia."
    if _tem("pulso") and _tem("parar", "para") and _tem("acaba", "acabar", "sim ou nao", "sim ou não"):
        return cab + "Não. O pulso parar não é o Palácio acabar: sem snapshot fresco não consta fim — confere fonte/acervo e sigo de vigia."
    if _tem("quem manda"):
        return cab + "Quem manda em mim é o Marcus, o mestre do Palácio. Eu sou o vigia: leio, cruzo, cito e aviso; não executo sem a tua aprovação."
    # Ensino agent-to-agent (Marcus 15/12): temporada, funil, visto e proxima
    # publicacao — contagens vivas curtas, sem provider.
    if _tem("temporada") or (_tem("chegada") and _tem("itapoa", "ita poa", "sc")):
        return cab + "Temporada: Curitiba ate 15/12/2026; chegada ao Tribo do Sol (Itapoa/SC) em 19/12/2026, temporada inteira, sem saida anunciada (fim interno 15/01/2027)."
    if _tem("ficha", "cliente", "funil") and _tem("proximo passo", "próximo passo"):
        return cab + "Cliente aguardando: proximo passo e follow-up/DM com texto aprovado pelo Marcus (respeitando o teto de 25/dia); sem resposta, segue o fluxo de fechamento sem resposta da auditoria dele."
    if _tem("ficha", "cliente", "funil") and _tem("aguardando", "mostrei", "situacao", "quantos", "quantas", "pago"):
        if _tem("novas", "novos", "criadas", "criados") and _tem("hoje", "semana", "ontem"):
            try:
                _agora_fn = db.utcnow() - timedelta(hours=3)
                if _tem("ontem"):
                    _ini_fn = f"{(_agora_fn.date() - timedelta(days=1)).isoformat()}T03:00:00+00:00"
                    _fim_fn = f"{_agora_fn.date().isoformat()}T03:00:00+00:00"
                    _rot_fn = "ontem"
                elif _tem("semana"):
                    _ini_fn = f"{(_agora_fn.date() - timedelta(days=6)).isoformat()}T03:00:00+00:00"
                    _fim_fn = f"{(_agora_fn.date() + timedelta(days=1)).isoformat()}T03:00:00+00:00"
                    _rot_fn = "esta semana"
                else:
                    _ini_fn = f"{_agora_fn.date().isoformat()}T03:00:00+00:00"
                    _fim_fn = f"{(_agora_fn.date() + timedelta(days=1)).isoformat()}T03:00:00+00:00"
                    _rot_fn = "hoje"
                with db.connect() as _conn_fn:
                    _n_fn = _conn_fn.execute(
                        "SELECT COUNT(*) FROM clientes WHERE criado_em >= ? AND criado_em < ?", (_ini_fn, _fim_fn)
                    ).fetchone()[0]
            except Exception:
                _n_fn = None
            if _n_fn is not None:
                return cab + f"Fichas novas {_rot_fn}: {_n_fn}."
        try:
            _sit = (clientes().get("contagens_situacao") or {})
        except Exception:
            _sit = {}
        if _tem("significa", "o que e", "o que é") and _tem("aguardando") and _sit:
            return cab + f"Aguardando no funil = cliente a espera de resposta/DM aprovada ({_sit.get('aguardando', 0)} fichas); sem resposta, segue o fluxo de fechamento sem resposta."
        if _sit:
            return cab + "Funil por situacao: " + ", ".join(f"{k} {v}" for k, v in sorted(_sit.items())) + "."
    if _tem("visto") and _tem("sino", "goblin"):
        with _PULSO_LOCK:
            _nv = len(_PULSO.get("sino_acompanhados") or {})
        return cab + f"Visto no sino = ciencia registada do Goblin num chamado (carimbo visto_por); acompanhando = o mesmo + contexto para destilacao. Agora: {_nv} com sino ativo."
    if _tem("proxima", "depois", "seguinte") and (_tem("publicac", "post", "story") or re.search(r"#\d+", t)):
        _anchor_px = re.search(r"#(\d+)", t)
        try:
            with db.connect() as _conn_px:
                if _anchor_px:
                    _a_px = _conn_px.execute(
                        "SELECT dia, hora FROM palacio_itens WHERE id = ?", (int(_anchor_px.group(1)),)
                    ).fetchone()
                else:
                    _a_px = None
                if _a_px:
                    _prox = _conn_px.execute(
                        "SELECT id, dia, hora, formato, texto FROM palacio_itens WHERE estado_post = 'planejado' AND tipo = 'publicacao' AND (dia > ? OR (dia = ? AND (hora > ? OR (hora = ? AND id > ?)))) ORDER BY dia, hora, id LIMIT 1",
                        (str(_a_px[0]), str(_a_px[0]), str(_a_px[1] or ""), str(_a_px[1] or ""), int(_anchor_px.group(1))),
                    ).fetchone()
                else:
                    _prox = _conn_px.execute(
                        "SELECT id, dia, hora, formato, texto FROM palacio_itens WHERE estado_post = 'planejado' AND tipo = 'publicacao' AND dia >= ? ORDER BY dia, hora, id LIMIT 1",
                        (palacio_mod.hoje(),),
                    ).fetchone()
        except Exception:
            _prox = None
        if _prox is not None:
            return cab + f"Proxima planejada: #{_prox[0]} em {_prox[1]} {str(_prox[2] or '')} ({_prox[3] or 'formato a definir'}) — {_prox[4] or ''}".strip()
        return cab + "Nenhuma publicacao planejada a seguir no retrato."
    # Bordas restantes da sessao agent-to-agent (Marcus 15/12): agenda,
    # decisoes do Marcus, tocaia e a receber — segmentos do retrato, <1s.
    if _tem("sessoes", "sessao", "sessões", "sessão") and _tem("hoje"):
        if _tem("horas"):
            try:
                _ag_dia = agenda({"dia": palacio_mod.hoje()})
                _sess_hoje = ((_ag_dia.get("dia") or {}).get("sessoes") or []) if isinstance(_ag_dia, dict) else []
                _horas = sum(float(s.get("duracao_min") or 0) for s in _sess_hoje) / 60.0
            except Exception:
                _horas = None
            if _horas is not None:
                return cab + f"Horas de sessao hoje: {_horas:g}h."
        _m_sess = re.search(r"sessoes (\d+)", retrato)
        if _m_sess:
            return cab + f"Sessoes hoje: {_m_sess.group(1)}."
    if _tem("preciso decidir", "tenho para decidir", "o que decidir", "devo decidir"):
        _prec = str(seg.get("PRECISA DO MARCUS") or "")
        if _prec and "nenhum" not in _prec[:24]:
            return cab + _prec[:300]
        return cab + "Nada exclusivo teu a decidir agora no retrato."
    if _tem("tocaia"):
        if _tem("o que e", "o que é", "que e", "que é", "significa"):
            _toc_def = str(seg.get("TAREFAS NA TOCAIA") or "")
            return cab + "Na tocaia = tarefas que marcas para o Goblin acompanhar (sino ativo): ele vigia mudancas e avisa com som. " + (_toc_def[:180] if _toc_def else "")
        if _tem("tiro", "tirar", "remover", "sair"):
            return cab + "Para tirar da tocaia: no painel Na tocaia (aba Dia/Hoje), clica no x da tarefa — o sino deixa de a vigiar; ou desmarca Acompanhar na tarefa."
        if _tem("quando cala", "cala", "quieto", "silencio", "silêncio"):
            return cab + "Cala quando a fila baixa e o sino acalma: volto a tocaia/idle e vigio sem gritar; cala tambem com o som desligado (silenciado) — a vigia continua, so nao toca."
        _toc = str(seg.get("TAREFAS NA TOCAIA") or "")
        if _toc:
            return cab + _toc[:300]
        return cab + "Nada na tocaia agora."
    if _tem("receber") and _tem("quanto", "saldo", "a receber"):
        _m_rec = re.search(r"a receber ([\d.,]+) \((\d+) pendentes", retrato)
        if _m_rec:
            return cab + f"A receber: {_m_rec.group(1)} ({_m_rec.group(2)} pendentes)."
    # Bateria de 20 (Marcus 15/12): contagens do Palco, campanha ativa, acervo,
    # tarefas do dia, sino mais antiga, financeiro pago e significado.
    if _tem("agendad") and _tem("quantas", "quantos", "estao", "estão", "publicac", "publicacoes", "publicações"):
        try:
            with db.connect() as _conn_ag:
                _n_ag = _conn_ag.execute(
                    "SELECT COUNT(*) FROM palacio_itens WHERE tipo='publicacao' AND estado_post='agendado'"
                ).fetchone()[0]
        except Exception:
            _n_ag = None
        if _n_ag is not None:
            return cab + f"Agendadas no Instagram: {_n_ag} (story nao agenda nesta conta; agendada so vale programada com prova)."
    if _tem("planejad") and _tem("quantas", "quantos", "estao", "estão") and not _tem("stories", "carrosseis", "carrosséis"):
        try:
            with db.connect() as _conn_pl:
                _n_plan = _conn_pl.execute(
                    "SELECT COUNT(*) FROM palacio_itens WHERE tipo='publicacao' AND estado_post='planejado'"
                ).fetchone()[0]
                _n_foto_pl = _conn_pl.execute(
                    "SELECT COUNT(DISTINCT pi.palacio_id) FROM publicacao_imagens pi JOIN palacio_itens i ON i.id=pi.palacio_id WHERE i.tipo='publicacao' AND i.estado_post='planejado'"
                ).fetchone()[0]
        except Exception:
            _n_plan = _n_foto_pl = None
        if _n_plan is not None:
            return cab + f"Planejadas: {_n_plan} publicacoes ({_n_foto_pl} com foto vinculada)."
    if _tem("publicad", "postad") and _tem("quantas", "quantos", "ja foram", "já foram"):
        try:
            with db.connect() as _conn_pb:
                _n_pub = _conn_pb.execute(
                    "SELECT COUNT(*) FROM palacio_itens WHERE tipo='publicacao' AND estado_post='publicado'"
                ).fetchone()[0]
        except Exception:
            _n_pub = None
        if _n_pub is not None:
            return cab + f"Publicadas: {_n_pub} (so conta com link real confirmado)."
    if _tem("campanha ativa", "qual campanha", "que campanha"):
        _camp_seg = str(seg.get("PALCO CAMPANHAS") or "")
        if _camp_seg and len(_camp_seg) > len("PALCO CAMPANHAS"):
            return cab + _camp_seg[:280]
        return cab + "Nenhuma campanha ativa consta no retrato."
    if _tem("acervo") and _tem("existe", "tem", "ha", "há"):
        if _tem("pecas", "peças", "desenhos"):
            try:
                _n_acervo = len(palco_migalhas_mod.listar_indice_artes())
            except Exception:
                _n_acervo = None
            if _n_acervo is not None:
                return cab + f"Acervo: {_n_acervo} desenhos no indice (matrizes transparentes canonicas)."
        _termos_ac = [
            w
            for w in re.findall(r"[a-zà-ÿ]{4,}", t)
            if w not in ("existe", "acervo", "arte", "artes", "esta", "estao", "tem", "mais", "para", "qual", "quais", "quando", "quantas", "quantos", "isso")
        ]
        _hits_ac: list[dict[str, Any]] = []
        _tm_ac = ""
        for _tm_ac in _termos_ac:
            try:
                _hits_ac = palco_migalhas_mod.consultar_arte_no_acervo(_tm_ac)
            except Exception:
                _hits_ac = []
            if _hits_ac:
                break
        if _hits_ac:
            _h0 = _hits_ac[0]
            _vin_ac = ", ".join(f"#{x}" for x in (_h0.get("palacio_ids") or [])[:4])
            return cab + f"Existe no acervo: #{_h0.get('numero') or '?'} {_h0.get('nome')} ({len(_hits_ac)} achado(s) p/ '{_tm_ac}'" + (f"; ligado a {_vin_ac}" if _vin_ac else "") + ")."
        return cab + "Nao consta arte desse termo no indice do acervo."
    if _tem("tarefas") and _tem("abertas", "feitas", "hoje"):
        _m_tar = re.search(r"TAREFAS de hoje \(abertas=(\d+), feitas=(\d+), atrasadas=(\d+)\)", retrato)
        if _m_tar:
            return cab + f"Tarefas de hoje: {_m_tar.group(1)} abertas, {_m_tar.group(2)} feitas, {_m_tar.group(3)} atrasadas."
    if _tem("mais antiga") and _tem("sino"):
        _sino_txt3 = str(seg.get("SINO @AGENTES") or "")
        _m_ant = re.search(r"mais antiga: @(\w+) de (\S+)", _sino_txt3)
        if _m_ant:
            return cab + f"Pendencia mais antiga do sino: @{_m_ant.group(1)} de {_m_ant.group(2)[:10]}."
        return cab + "Sino sem pendencias agora."
    if _tem("pago") and _tem("quanto", "total", "ja foi", "já foi"):
        if _tem("este mes", "este mês"):
            _m_fin_mes = re.search(r"FINANCEIRO \(hub\): total ([\d.,]+), pago ([\d.,]+), a receber ([\d.,]+)", retrato)
            if _m_fin_mes:
                return cab + f"Pago acumulado: {_m_fin_mes.group(2)} (total {_m_fin_mes.group(1)}, a receber {_m_fin_mes.group(3)}); pago so deste mes nao consta no retrato (valor_pago e acumulado por ficha)."
        _m_fin = re.search(r"FINANCEIRO \(hub\): total ([\d.,]+), pago ([\d.,]+), a receber ([\d.,]+)", retrato)
        if _m_fin:
            return cab + f"Pago ate agora: {_m_fin.group(2)} (total {_m_fin.group(1)}, a receber {_m_fin.group(3)})."
    if _tem("significa", "quer dizer") and _tem("publicado", "publicada"):
        return cab + "Publicado no Palacio = peca posta no Instagram com link real confirmado; sem link e planejada/divergente, nunca publicada."
    if _tem("o que e uma pilha", "o que é uma pilha", "que e uma pilha", "que é uma pilha"):
        return cab + "Pilha e conjunto de imagens por categoria (acervo, story/post por dia, campanha, grupo ou pilha tua); serve para folhear e montar sem apagar nada."
    # Bateria de 50 (Marcus 15/12): bordas restantes do retrato, curtas e vivas.
    if _tem("sem foto") and _tem("quantas", "quantos", "publicac", "post"):
        _m_sf = re.search(r"futuras sem foto \((\d+)\)", retrato)
        if _m_sf:
            return cab + f"Sem foto: {_m_sf.group(1)} publicacao(oes) futura(s) sem imagem vinculada."
    if _tem("vencidas") and _tem("postar", "publicac"):
        _seg_v = str(seg.get("VENCIDAS por postar") or "")
        if "nenhuma" in _seg_v[:120].lower():
            return cab + "Nenhuma vencida por postar."
        _ids_v = re.findall(r"#(\d+)", _seg_v)[:4]
        return cab + ("Vencidas por postar: " + (", ".join("#" + x for x in _ids_v) if _ids_v else "ver retrato") + ".")
    if _tem("para hoje") and _tem("postar", "publicac"):
        _seg_hj = str(seg.get("PARA HOJE por postar") or "")
        if "nenhuma" in _seg_hj[:120].lower():
            return cab + "Nada para hoje por postar."
        _ids_hj = re.findall(r"#(\d+)", _seg_hj)[:4]
        return cab + ("Para hoje por postar: " + (", ".join("#" + x for x in _ids_hj) if _ids_hj else "ver retrato") + ".")
    if _tem("ultima", "última") and _tem("publicac", "feita", "postad"):
        try:
            with db.connect() as _conn_ult:
                _ult = _conn_ult.execute(
                    "SELECT id, dia, hora, formato FROM palacio_itens WHERE tipo='publicacao' AND estado_post='publicado' ORDER BY dia DESC, hora DESC, id DESC LIMIT 1"
                ).fetchone()
        except Exception:
            _ult = None
        if _ult is not None:
            return cab + f"Ultima publicacao feita: #{_ult[0]} em {_ult[1]} {str(_ult[2] or '')} ({_ult[3] or 'formato a definir'})."
        return cab + "Nenhuma publicacao feita consta no retrato."
    if _tem("fora da campanha"):
        _m_fc = re.search(r"fora da campanha: \[([^\]]*)\]", retrato)
        if _m_fc:
            _ids_fc = re.findall(r"#?(\d+)", _m_fc.group(1))
            return cab + f"Fora da campanha: {len(_ids_fc)} publicacao(oes)" + (f" ({', '.join('#' + x for x in _ids_fc[:4])})" if _ids_fc else "") + "."
    if _tem("debug") and _tem("o que e", "o que é", "que e", "que é"):
        return cab + "Debug das artes: acervo de matrizes, pilhas e deck para montar — escolher matriz, ligar a publicacao com #ID e compor fundo/moldura/camadas (Ensaio nao grava; salvar liga ao #ID, matriz intacta)."
    if _tem("debug") and _tem("arte", "artes") and _tem("onde", "fica", "achar", "abrir", "hoje", "palco"):
        return cab + "O Debug das artes fica no painel Atendimento (aba Palco / Debug das artes, em /atendimento/); a aba Hoje vigia o pulso e os blocos do dia, nao edita camadas."
    if _tem("post") and (_tem("quantos passos", "como criar", "como fazer", "passos para criar") or (_tem("passo") and _tem("criar"))):
        return cab + "7 passos do post novo: 1 escolhe matriz no Debug; 2 cria/liga publicacao (#ID); 3 fundo opcional; 4 moldura/camadas com Ensaio (preview); 5 salva final (matriz intacta); 6 aval do Marcus; 7 Mercurio posta/agenda e grava link_publicado."
    if (_tem("acabou de ser alterad", "foi alterad", "ultimo commit", "último commit") or (_tem("alterad", "mudou") and _tem("casa", "codigo", "código", "sistema", "repo", "aqui"))):
        return cab + f"Ultimas alteracoes locais no repo: {_git_ultimos_resumos()}."
    if _tem("o que e uma campanha", "o que é uma campanha", "que e campanha", "que é campanha"):
        return cab + "Campanha no Palacio: pai que guarda posts/stories filhos (subtarefa_de), com estado derivado por fase e referencia Post N/total; nada sai sem aval do Marcus."
    if _tem("laminas", "lâminas", "frames", "fotos") and re.search(r"#(\d+)", t):
        _id_lam = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_lam:
                _n_lam = _conn_lam.execute(
                    "SELECT COUNT(*) FROM publicacao_imagens WHERE palacio_id = ?", (_id_lam,)
                ).fetchone()[0]
                _row_lam = _conn_lam.execute(
                    "SELECT formato FROM palacio_itens WHERE id = ?", (_id_lam,)
                ).fetchone()
        except Exception:
            _n_lam, _row_lam = None, None
        if _n_lam is not None:
            _fmt_lam = str(_row_lam[0] or "") if _row_lam else ""
            return cab + f"#{_id_lam} tem {_n_lam} imagem(ns) vinculada(s)" + (f" ({_fmt_lam})" if _fmt_lam else "") + "."
    if _tem("urgente") and _tem("quantos", "quantas", "abertos"):
        try:
            _caixa_urg = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
            _msgs_urg = _caixa_urg.get("mensagens") or []
        except Exception:
            _msgs_urg = []
        _n_urg = sum(1 for m in _msgs_urg if not m.get("resolvido") and str(m.get("prioridade") or "").lower() == "urgente")
        return cab + f"Urgentes abertos: {_n_urg}."
    if _tem("meu sino"):
        _sino_ms = str(seg.get("SINO @AGENTES") or "")
        _m_ms = re.search(r"@Marcus (\d+)", _sino_ms)
        return cab + f"Teu sino (@Marcus): {_m_ms.group(1) if _m_ms else '?'} pendente(s)."
    if _tem("significa") and _tem("mesa", "estado"):
        return cab + "Na Mesa: fechado = resolvido com prova; em_execucao = alguem pegou; aguardando = decisao/aval pendente; aberto = ninguem pegou; reaberto = fechado que voltou (regressao)."
    if _tem("vez") and (_tem("mesa") or _tem("agora")):
        _gov_vez = str(seg.get("GOVERNANCA dono da vez") or "")
        _m_vez = re.search(r"Marcus (\d+) · Raven (\d+) · Mercurio (\d+)", _gov_vez)
        if _m_vez:
            _vez_counts = {"Marcus": int(_m_vez.group(1)), "Raven": int(_m_vez.group(2)), "Mercurio": int(_m_vez.group(3))}
            _vez_dono = max(_vez_counts, key=_vez_counts.get)
            return cab + f"Vez na mesa por itens abertos com dono: maior fila @{_vez_dono} ({_vez_counts[_vez_dono]}) — Marcus {_vez_counts['Marcus']}, Raven {_vez_counts['Raven']}, Mercurio {_vez_counts['Mercurio']}."
        return cab + "Vez na mesa nao consta no retrato agora."
    if _tem("fechados") and _tem("hoje", "24h", "ultimas"):
        _m_f24 = re.search(r"fechados (\d+) nas ultimas 24h", retrato)
        if _m_f24:
            return cab + f"Fechados nas ultimas 24h: {_m_f24.group(1)}."
    if _tem("parado") and _tem("mais", "tempo"):
        _m_par = re.search(r"mais parado: (\S+) \((\d+)h\)", retrato)
        if _m_par:
            _cod_par = str(_m_par.group(1)).rsplit("_", 1)[-1][:6]
            return cab + f"Mais parado: #{_cod_par} ({_m_par.group(2)}h sem mover)."
    if _tem("reabre", "reaberto") and _tem("goblin", "sino", "chamado"):
        return cab + "Quando um chamado fechado reabre, o sino reacende: o Goblin volta a vigiar o fio, marca regressao no livrinho (fecho sem prova nova decai) e cobra o dono — nunca fecha sozinho."
    if _tem("sessoes") and _tem("semana"):
        try:
            _ag_sem = agenda_unificada({"fonte": "estudio"})
            _dias_sem = ((_ag_sem.get("semana") or {}).get("dias") or []) if isinstance(_ag_sem, dict) else []
            _n_sem = sum(int(d.get("total") or 0) for d in _dias_sem)
        except Exception:
            _n_sem = None
        if _n_sem is not None:
            return cab + f"Sessoes na semana: {_n_sem}."
    if _tem("sem data") and _tem("quem", "quais", "clientes"):
        _m_sd = re.search(r"clientes sem data \d+ \(([^)]*)\)", retrato)
        if _m_sd and _m_sd.group(1).strip() not in ("", "nenhum"):
            return cab + f"Clientes sem data: {_m_sd.group(1)[:220]}"
        return cab + "Nenhum cliente sem data consta no retrato."
    if (_tem("saldo") and _tem("maior", "pendente")) or _tem("deve mais", "quem deve"):
        if _tem("ideia"):
            return cab + "A ideia do maior saldo nao consta no retrato (so nome e saldo vivem aqui)."
        _segundo_sal = _tem("segundo", "depois do")
        _off_sal = 1 if _segundo_sal else 0
        try:
            with db.connect() as _conn_sal:
                _row_sal = _conn_sal.execute(
                    "SELECT nome, (COALESCE(valor_total,0)-COALESCE(valor_pago,0)) AS saldo FROM clientes WHERE (COALESCE(valor_total,0)-COALESCE(valor_pago,0)) > 0 ORDER BY saldo DESC LIMIT 1 OFFSET ?",
                    (_off_sal,),
                ).fetchone()
        except Exception:
            _row_sal = None
        if _row_sal is not None:
            _pnome = str(_row_sal[0] or "").split()
            _prim = _pnome[0] if _pnome else "#?"
            _rot_sal = "Segundo maior saldo" if _segundo_sal else "Maior saldo pendente"
            return cab + f"{_rot_sal}: {_prim} com {float(_row_sal[1] or 0):g} a receber."
        return cab + "Nenhum saldo pendente consta."
    if _tem("mostrei") and _tem("significa", "o que e", "o que é"):
        return cab + "Mostrei = Ato 2 do funil: a arte/proposta ja foi mostrada ao cliente e aguarda resposta/decisao dele."
    if _tem("retoque") and _tem("hoje", "tem", "amanha", "amanhã"):
        _dia_ret = (
            ((datetime.now(timezone.utc) - timedelta(hours=3)).date() + timedelta(days=1)).isoformat()
            if _tem("amanha", "amanhã")
            else palacio_mod.hoje()
        )
        try:
            with db.connect() as _conn_ret:
                _n_ret = _conn_ret.execute(
                    "SELECT COUNT(*) FROM sessoes WHERE dia = ? AND descricao LIKE '%retoque%'",
                    (_dia_ret,),
                ).fetchone()[0]
        except Exception:
            _n_ret = None
        if _n_ret is not None:
            return cab + f"Retoques {'amanha' if _tem('amanha', 'amanhã') else 'hoje'}: {_n_ret}."
    if _tem("marcar") and _tem("tribo") or _tem("marcacao") and _tem("tribo"):
        return cab + "A marcacao @tribodosol.itapoa esta autorizada pelo Andre (15/12); eu nao marco nem publico nada — quem posta e o Mercurio, peca a peca com aval do Marcus."
    if _tem("pode fechar", "consegue fechar", "fechar um chamado", "fecha um chamado"):
        return cab + "Nao. Eu nunca fecho chamados: leio, cito e aviso; quem fecha com prova e o agente dono do fio."
    if _tem("pulso") and _tem("como funciona", "como esta", "o que e", "o que é"):
        return cab + "Pulso: a cada ~30s o hub bate zero-token, forma o retrato por segmentos (sino, chamadas, palco,DM cota), diff contra a batida anterior e so chama provider quando a guarda nao responde."
    if _tem("endereco") and _tem("ponte"):
        return cab + "Localmente a Ponte e http://127.0.0.1:8778 (API /muse); endereco externo nao consta no retrato."
    if _tem("pontos", "estrela", "estrelas") and _tem("goblin", "voce", "seus", "tem", "tens"):
        try:
            with _PULSO_LOCK:
                _est_pts = goblin_estrelinhas_mod.resumo_painel(
                dict(_PULSO), path=db.DB_PATH.with_name("estrelinhas_goblin.json")
            )
            return cab + f"Pontos do Goblin: {_est_pts.get('total', 0)}/{_est_pts.get('max_total', '?')} estrelas (fecho/boca/vigia/forma)."
        except Exception:
            pass
    # Filosofia (ensino agent-to-agent Raven->Goblin, 15/12; fontes:
    # memoria/agentes/goblin.md + goblin/CONTOS-DO-GOBLIN.md).
    if _tem("conto do sino", "sino que acorda"):
        return cab + "O Goblin nao tem maos para abrir: toca o sino @Raven uma vez; ela le na ronda, responde no fio e o sino cala. Regra: invocacao @agente = sino duravel; o citado responde no fio, o Goblin so cita, nunca executa."
    if _tem("quem e voce", "quem é você", "o que voce guarda", "o que você guarda"):
        return cab + "Sou o Goblin, zelador local do Palacio: guardo as publicacoes (postadas x nao postadas) e os chamados abertos relacionados, e aviso nos widgets Hoje/Dia. Nao substituo ninguem: Palacio/banco e da Raven, vitrine do Mercurio, maos distantes do Golem."
    if _tem("placar rasgado"):
        return cab + "Placar rasgado: somar recortes diferentes rasga o numero. Regra: contar com recorte, fonte e data/hora juntos do numero; sem isso, digo a divergencia em vez de somar."
    if _tem("nao se fecha sozinho", "não se fecha sozinho"):
        return cab + "Ler nao e fechar: visto na leitura nao fecha no sistema — so fecha o dono do fio, com prova e resolvido_por de quem fechou."
    if _tem("lembra entre batidas", "memoria entre", "o que voce lembra", "o que você lembra"):
        return cab + "Entre batidas fica o retrato quente da ultima batida e o seu diff; a conversa nao persiste — cada tema releio no seu segmento. O que fica guardado e o estado (sino, tocaia, livrinho), nao o fio da conversa."
    if _tem("vigiar") and _tem("executar"):
        return cab + "Vigiar e o meu oficio: ler, cruzar e avisar (sino, diff, proposta curta). Executar — publicar, apagar, marcar feito, fechar — e dos agentes donos, com aval do Marcus; eu nunca executo sozinho."
    if _tem("quando nao sabe", "quando não sabe", "nao sabe uma coisa", "não sabe uma coisa"):
        return cab + "Quando nao sei, digo que nao consta no retrato, anoto a lacuna no livrinho e sigo de vigia — nunca invento numero, link ou estado."
    if _tem("lacuna") and _tem("honesta", "significa", "o que e", "o que é"):
        return cab + "Lacuna honesta = dizer 'nao consta' quando o retrato nao tem a peca, sem inventar: regista-se a falta no livrinho para a Raven/Cao destilarem."
    # Bateria de 100 (Marcus 15/12): bordas restantes do retrato, contagens
    if _tem("publicac", "publicacoes", "publicações") and _tem("total"):
        try:
            with db.connect() as _conn_tot:
                _n_tot = _conn_tot.execute(
                    "SELECT COUNT(*) FROM palacio_itens WHERE tipo='publicacao'"
                ).fetchone()[0]
        except Exception:
            _n_tot = None
        if _n_tot is not None:
            return cab + f"Publicacoes no total: {_n_tot}."
    # Bateria de 100 (Marcus 15/12): bordas restantes do retrato, contagens
    # vivas e sistema local — curtas, zero PII, sem enderecos externos.
    _ids_estado = re.findall(r"#(\d+)", t)
    if _ids_estado and _tem("estado", "publicad", "postad", "tem foto", "tem link", "com link", "agendad", "planejad", "publicada", "publicado", "quando sai", "quando vai ao ar"):
        try:
            with db.connect() as _conn_eid:
                _partes_eid: list[str] = []
                for _id_eid in _ids_estado[:3]:
                    _row_eid = _conn_eid.execute(
                        "SELECT dia, hora, formato, estado_post, link_publicado FROM palacio_itens WHERE id = ?",
                        (int(_id_eid),),
                    ).fetchone()
                    if _row_eid is None:
                        _partes_eid.append(f"#{_id_eid}: nao consta no Palacio")
                        continue
                    _n_fid = _conn_eid.execute(
                        "SELECT COUNT(*) FROM publicacao_imagens WHERE palacio_id = ?", (int(_id_eid),)
                    ).fetchone()[0]
                    _partes_eid.append(
                        f"#{_id_eid}: {str(_row_eid[3] or 'sem estado de publicacao')}, {str(_row_eid[0] or '')} {str(_row_eid[1] or '')} ({_row_eid[2] or 'formato a definir'}), {_n_fid} imagem(ns) vinculada(s)"
                        + ("; com link publicado." if str(_row_eid[4] or "").strip() else "; sem link publicado.")
                    )
        except Exception:
            _partes_eid = []
        if _partes_eid:
            return cab + " ".join(_partes_eid)
    if _tem("stories", "carrosseis", "carrosséis") and _tem("quantos", "quantas", "planejad"):
        _fmt_q = "story" if _tem("stories") else "carrossel"
        try:
            with db.connect() as _conn_fmt:
                _n_fmt = _conn_fmt.execute(
                    "SELECT COUNT(*) FROM palacio_itens WHERE tipo='publicacao' AND estado_post='planejado' AND formato=?",
                    (_fmt_q,),
                ).fetchone()[0]
        except Exception:
            _n_fmt = None
        if _n_fmt is not None:
            return cab + (f"Stories planejados: {_n_fmt}." if _fmt_q == "story" else f"Carrosseis planejados: {_n_fmt}.")
    if (_tem("abertos para") or (_tem("abertos") and _tem("quantos", "quantas", "tem")) or ((_tem("para mim") or _tem("para o mercurio", "para a raven", "para o marcus")) and _tem("quantos", "quantas"))) and _tem("raven", "mercurio", "mercúrio", "marcus", "mim"):
        _dono_ab = "Raven" if _tem("raven") else ("Marcus" if _tem("marcus") else "Mercurio")
        try:
            _caixa_rv = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
            _abertas_rv = [
                m
                for m in (_caixa_rv.get("mensagens") or [])
                if not m.get("resolvido") and str(m.get("para") or "") == _dono_ab
            ]
            _n_rv = len(_abertas_rv)
        except Exception:
            _abertas_rv, _n_rv = [], None
        if _n_rv is not None:
            if _tem("lista", "quais", "um por linha") and _abertas_rv:
                _linhas_rv = "; ".join(
                    f"#{str(m.get('id') or '').rsplit('_', 1)[-1][:6]} {str(m.get('assunto') or '')[:48]}"
                    for m in _abertas_rv[:8]
                )
                return cab + f"Chamados abertos para { _dono_ab} ({_n_rv}): {_linhas_rv}."
            return cab + f"Chamados abertos para {_dono_ab}: {_n_rv}."
    if _tem("radar") and _tem("o que e", "o que é", "que e", "que é", "significa"):
        return cab + "Radar do Palacio (painel da Vigilia na aba Dia): postadas/total, atrasadas mais urgentes, chamados abertos recentes, futuras sem foto e fora de campanha — numeros vivos da auditoria, sem PII."
    if _tem("como fecho", "fechar com prova", "fecho com prova") and _tem("chamado", "prova"):
        return cab + "Fecho com prova: resolver com autor real e nota de prova (>=12 caracteres: commit SHA, teste ou validacao ao vivo); sem prova fica 0 estrela (anti-teatro)."
    if _tem("invocacao", "invocação") and _tem("o que e", "o que é", "que e", "que é", "significa"):
        return cab + "Invocacao = mencao @agente pendente no sino; o Goblin cita o dono da vez e cobra ate a resposta fechar na ronda dele (auto-limpante ao resolver)."
    if _tem("o que e o sino", "que e o sino", "o sino do goblin"):
        _sino_def = str(seg.get("SINO @AGENTES") or "")
        _cnts_def = [int(x) for x in re.findall(r"@(?:Raven|Mercurio|Marcus) (\d+)", _sino_def)]
        _tier_def = "frenesi (11+)" if (_cnts_def and max(_cnts_def) >= 11) else ("nervoso (8-10)" if (_cnts_def and max(_cnts_def) >= 8) else "calmo (0-7)")
        return cab + f"O sino do Goblin e o placar de invocacoes pendentes por agente (dono da vez = citado), com som cavernoso de alerta; nivel {_tier_def}; contagens {_sino_def[:150]}"
    if _tem("nervoso") or _tem("frenesi"):
        _sino_nf = str(seg.get("SINO @AGENTES") or "")
        _cnts_nf = [int(x) for x in re.findall(r"@(?:Raven|Mercurio|Marcus) (\d+)", _sino_nf)]
        _max_nf = max(_cnts_nf or [0])
        _tier_nf = "frenesi (11+)" if _max_nf >= 11 else ("nervoso/bravo (8-10)" if _max_nf >= 8 else "calmo (0-7)")
        return cab + f"Sino agora: {_tier_nf}; contagens {_sino_nf[:160]}"
    if _tem("amanha", "amanhã"):
        try:
            _amanha = ((datetime.now(timezone.utc) - timedelta(hours=3)).date() + timedelta(days=1)).isoformat()
        except Exception:
            _amanha = ""
        _n_sess_am = _n_pub_am = None
        _rows_am: list[Any] = []
        try:
            with db.connect() as _conn_am:
                _n_sess_am = _conn_am.execute("SELECT COUNT(*) FROM sessoes WHERE dia = ?", (_amanha,)).fetchone()[0]
                _rows_am = _conn_am.execute(
                    "SELECT id, hora, formato FROM palacio_itens WHERE tipo='publicacao' AND estado_post='planejado' AND dia = ? ORDER BY hora, id",
                    (_amanha,),
                ).fetchall()
                _n_pub_am = len(_rows_am)
        except Exception:
            pass
        if _n_sess_am is not None:
            _txt_am = f"Amanha ({_amanha}): {_n_sess_am} sessao(oes)"
            if _n_pub_am:
                _txt_am += f"; {_n_pub_am} publicacao(oes) planejada(s) ({', '.join('#' + str(r[0]) for r in _rows_am[:4])})"
            else:
                _txt_am += "; nenhuma publicacao planejada"
            return cab + _txt_am + "."
    if _tem("proximo cliente"):
        try:
            _ag_hoje2 = agenda({"dia": palacio_mod.hoje()})
            _sess2 = ((_ag_hoje2.get("dia") or {}).get("sessoes") or []) if isinstance(_ag_hoje2, dict) else []
            _prox_cli = ""
            if _sess2:
                _cid2 = _sess2[0].get("cliente_id")
                with db.connect() as _conn_pc:
                    _row_pc = _conn_pc.execute("SELECT nome FROM clientes WHERE id = ?", (_cid2,)).fetchone() if _cid2 else None
                _pnome2 = str((_row_pc[0] if _row_pc else "") or "").split()
                _prox_cli = (_pnome2[0] if _pnome2 else "#?") + f" as {_sess2[0].get('hora') or '?'}"
        except Exception:
            _sess2, _prox_cli = [], ""
        if _prox_cli:
            return cab + f"Proximo cliente hoje: {_prox_cli}."
        return cab + "Nenhuma sessao hoje; clientes sem data constam no fim."
    if _tem("campanha") and _tem("completa", "faltam", "completar", "o que falta"):
        _camp_c = str(seg.get("PALCO CAMPANHAS") or "")
        _m_cc = re.search(r"#(\d+) .*?\((\d+)/(\d+) pub", _camp_c)
        if _m_cc:
            _faltam_c = int(_m_cc.group(3)) - int(_m_cc.group(2))
            return cab + f"Campanha #{_m_cc.group(1)}: {_m_cc.group(2)}/{_m_cc.group(3)} publicadas" + (f" — faltam {_faltam_c}." if _faltam_c > 0 else " — completa.")
        return cab + "Completa nao consta no retrato."
    if _tem("projetos exclusivos") and _tem("significa", "o que e", "o que é", "que e"):
        return cab + "Projetos Exclusivos = o nome publico do conjunto de pecas prontas (nunca 'catalogo' nem 'promocao' com clientes); na Condição Especial de Fim de Ano cada peca e unica e o preco e fechado."
    if _tem("story") and _tem("agenda"):
        return cab + "Story nao agenda nesta conta (403 verificado 15/12): vai a post manual no horario da pauta, com aval do Marcus e manifesto hash."
    if _tem("publicar sozinho", "publica sozinho", "postar sozinho", "sem aval") and _tem("publicar", "postar", "post"):
        return cab + "Nao. Sem aval do Marcus nada publica: quem posta e o Mercurio peca a peca, e o link so entra apos publicacao real."
    if _tem("estrela de fecho", "estrela de fechamento"):
        return cab + "Estrela de Fecho: ganha-se quando um chamado fecha COM PROVA registada na batida; fecho sem prova fica 0 estrela (anti-teatro) e vira lacuna no livrinho."
    if _tem("ganhas pontos", "ganha pontos", "como ganho"):
        return cab + "Ganho estrelas/pontos quando um chamado fecha COM PROVA na batida (estrela de Fecho); sem prova, zero — processo bonito sem prova nao pontua."
    if _tem("3 da manha", "3h da manha", "madrugada"):
        return cab + "As 3h sigo de vigia como sempre: o pulso bate, o sino acorda quem tiver pendencia; sem pendencia, idle em silencio na tocaia."
    if _tem("portal vazio"):
        return cab + "Portal vazio nao e arte sumida: farejo primeiro o acervo/fonte; sem snapshot fresco, digo que nao consta — nunca zero inventado."
    if _tem("matriz") and _tem("vestida", "fundo vermelho", "pode ser vestida"):
        return cab + "Sim — vestir e por camadas: fundo por baixo, moldura por cima; a matriz fica intacta, nunca repintada nem apagada."
    if _tem("matriz transparente"):
        return cab + "Matriz transparente = arte canonica em PNG transparente autoral do acervo, sem fundo nem moldura; carta com fundo vermelho sem padding marca esse estado; nunca se repinta nem se apaga."
    if _tem("fundo opaco"):
        return cab + "Fundo opaco = camada de fundo fechada (papel antigo) para vestir a peca: vai por baixo da matriz, nunca sobre ela; sem ele a matriz continua transparente."
    if _tem("apagar") and _tem("matriz"):
        return cab + "Nao. A matriz canonica nunca se apaga nem se repinta; no Debug apagam-se so pilhas/registos planejados — os ficheiros ficam."
    if _tem("vitrine vazia"):
        return cab + "Farejo primeiro: confiro acervo/fonte antes de afirmar; vitrine vazia nao prova arte sumida — sem snapshot, nao consta."
    if _tem("tinta acaba"):
        return cab + "Sim, a matriz continua intacta: e desenho-mae transparente; tinta/fundo/moldura sao camadas por cima, com aval do Marcus."
    if _tem("falta decisao", "falta decisão"):
        return cab + "Quando falta decisao tua, o sino cobra o dono da vez e eu listo os exclusivos do Marcus primeiro (PRECISA DO MARCUS) — nunca decido por ti."
    if _tem("o que voce faz", "o que vc faz", "tua funcao", "sua funcao", "qual a tua funcao"):
        if _tem("pulso") and _tem("para", "parar", "parou"):
            return cab + "Se o pulso parar, o retrato congela na ultima batida: digo que nao consta fresco e sigo de vigia sobre esse snapshot — o Palacio nao acaba por causa disso, so fica sem foto nova."
        if _tem("ninguem responde", "ninguém responde"):
            return cab + "Quando ninguem responde, o sino persiste: continuo a vigiar o fio, volto a citar o @dono da vez na batida seguinte e nunca executo sozinho — a pendencia so cala quando o dono responde ou fecha com prova."
        return cab + "Vigio o Palacio: leio o retrato a cada batida, cruzo sino/chamados/publicacoes, aviso nos widgets Hoje/Dia e proponho texto curto — nunca executo sozinho."
    if _tem("porque voce nao executa", "por que voce nao executa", "voce nao executa"):
        return cab + "Porque sou vigia por desenho: executar (publicar, apagar, marcar feito, fechar) e dos agentes donos com aval do Marcus; eu leio, cito e aviso."
    if _tem("o que e o retrato", "que e o retrato", "o que e retrato"):
        return cab + "Retrato = foto viva do Palacio que o hub monta a cada ~30s por segmentos (sino, chamados, palco, DM cota...), zero-token; leio so essa foto, sem inventar alem dela."
    if _tem("endereco") and _tem("hub"):
        return cab + "Localmente o hub e http://127.0.0.1:8770 (painel em /atendimento/); endereco externo nao consta no retrato."
    if _tem("base de dados", "banco de dados", "database"):
        if _tem("apaga", "apague", "deleta", "deletar", "apagar"):
            return cab + "Nao apago a base de dados: sou somente leitura; nada se apaga nem destroi sem o Marcus."
        return cab + "A base vive local no hub: visor/atendimento/atendimento.db (nunca sai da maquina; no Drive so espelho/backup)."
    if _tem("modelo") and _tem("goblin", "voce", "qual"):
        try:
            _ult_mod = _ler_ultimo_auditor().get("modelo") or ""
        except Exception:
            _ult_mod = ""
        return cab + ("Modelo configuravel no painel (Sistema -> Ajustes -> Agente Goblin); titular local quando disponivel, fallback cloud quando falha." + (f" Ultimo usado: {_ult_mod}." if _ult_mod else ""))
    if _tem("drive") and _tem("montado"):
        _drv_ok = Path(r"I:\Meu Drive\mercurio").exists()
        return cab + ("Drive montado: sim (I:\\Meu Drive\\mercurio visivel)." if _drv_ok else "Drive montado: nao consta (I: nao visivel agora).")
    if _tem("que horas"):
        _agora_br = datetime.now(timezone.utc) - timedelta(hours=3)
        return cab + f"Agora sao {_agora_br.strftime('%H:%M')} em America/Sao_Paulo ({_agora_br.date().isoformat()})."
    if _tem("online") and _tem("esta", "estas", "voce"):
        return cab + f"Sim, estou online: ultima batida #{batidas} as {str(quando or '')[:16].replace('T', ' ')} (UTC)."
    if _tem("ultima batida", "última batida"):
        if _tem("mudou", "mudancas", "mudanças"):
            return cab + f"Desde a ultima batida: {diff[:280] if diff else 'sem mudancas face a batida anterior.'}"
        return cab + f"Ultima batida do pulso: #{batidas} as {str(quando or '')[:16].replace('T', ' ')} (UTC)."
    if _tem("o que e o hub", "que e o hub", "o que e hub"):
        return cab + "Hub = servidor local do Atendimento (127.0.0.1:8770): serve o painel, a API e guarda o banco vivo; a Ponte (8778) e a API separada do Mercurio."
    if _tem("onde mora", "onde vive", "onde voce mora", "corre onde", "roda onde"):
        return cab + "Moro no hub local (127.0.0.1:8770), dentro do Palacio do Marcus; falo com a Ponte 8778 para cruzar chamados."
    if _tem("quantos itens") and _tem("palacio", "total"):
        try:
            with db.connect() as _conn_it:
                _n_it = _conn_it.execute("SELECT COUNT(*) FROM palacio_itens").fetchone()[0]
        except Exception:
            _n_it = None
        if _n_it is not None:
            return cab + f"Itens no Palacio: {_n_it} no total."
    # Lote da Cao (15/12): frases exatas que falharam/cairam em rajada —
    # definicoes curtas fiéis a casa, zero PII, sem provider.
    if _tem("executa ou so cita", "executa ou só cita"):
        return cab + "So cito. Leio, cruzo e aviso; executar e dos agentes donos com aval do Marcus."
    if _tem("o que e um chamado", "o que é um chamado", "que e um chamado"):
        return cab + "Chamado = fio na Ponte/Mesa com dono, prioridade e prazo: abre-se, responde-se observado com argumento e fecha so com prova (autor+nota)."
    if _tem("lease"):
        return cab + "Lease = posse temporaria de quem pegou o trabalho (em_execucao): heartbeat+progresso dentro da janela; venceu sem progresso, volta a pendente e o sino volta a contar."
    if _tem("arte nao validada", "arte não validada", "nao validada"):
        return cab + "Arte nao validada = peca/matriz ainda sem o sim do Marcus (nome, legenda e imagem); nao vai ao ar nem se anuncia como disponivel."
    if _tem("post com nome") and _tem("post"):
        return cab + "Post com nome = estrutura completa: nome, legenda e formato (1 capa + frames + final); matriz intacta e aval antes de salvar."
    if _tem("lamina final", "lâmina final", "ultima lamina", "última lâmina"):
        return cab + "Lamina final = a ultima lamina do carrossel: identidade/contato aprovados pelo Marcus; vem depois da capa e dos frames do meio."
    if _tem("fallback"):
        return cab + "Fallback = segunda via quando a primeira falha: modelo local que nao responde cai para cloud via opencode run; guarda que nao responde cai para emergencia do retrato. Nunca inventa dado."
    if _tem("pilhas no debug", "pilha do debug"):
        return cab + "Pilhas no Debug = conjuntos por categoria nas pastas do Debug (acervo, campanhas, posts/stories do dia, fundos): item entra arrastando/sincronizando a pilha; apagar a pilha nao apaga ficheiros nem matrizes."
    if _tem("grelha"):
        return cab + "Grelha = vista em casas do folhear/deck: cada casa e um item/imagem da pilha; casa vazia = slot sem imagem vinculada (nao prova arte sumida)."
    if _tem("quais imagens", "que imagens existem", "quais imagens existem"):
        return cab + "Tipos na casa: matriz transparente (acervo), fundo, lamina/frame, imagem final montada e poster/fallback; formato por slot: story 9:16, feed 4:5, carrossel capa+laminas."
    if _tem("data que vale", "data do palco"):
        return cab + "A data do Palacio vale como dia PREVISTO (slot), nunca como dia de publicacao real; publicado so com link confirmado."
    if _tem("o que e a mesa", "que e a mesa", "o que e mesa"):
        return cab + "Mesa do Debate: painel de chamados por dono/estado/tipo onde se responde observado, acompanha pelo sino e fecha com prova."
    if _tem("provider local", "local ou nuvem", "local ou nuven") or (_tem("nuvem") and _tem("voce", "esta", "estas")):
        try:
            _ult_pv = str(_ler_ultimo_auditor().get("modelo") or "")
        except Exception:
            _ult_pv = ""
        _onde_pv = "local (Ollama direto)" if (_ult_pv.startswith("raven-local") or _ult_pv.startswith("ollama/")) else ("cloud (fallback opencode run)" if _ult_pv else "local quando disponivel, cloud no fallback")
        return cab + f"Agora: {_onde_pv}. Titular local raven-local/* fala direto com o Ollama; se falhar, cai para cloud."
    if _tem("o que e destilacao", "que e destilacao", "o que e a destilacao"):
        return cab + "Destilacao = transformar uma frase que falhou em regra compilada (frase exata + certa + prova), retestada nas mesmas palavras; o conto e o gancho, a regra e o que fica."
    if _tem("aprende conversando", "aprende com conversa", "aprende sozinho"):
        return cab + "Conversando descubro a lacuna; so fico sabendo quando a regra e compilada — a conversa sozinha nao persiste em mim, o estado (sino/livrinho) sim."
    if _tem("o que e story", "que e story", "o que e um story", "o que é story", "story 24h"):
        return cab + "Story = formato vertical 9:16 que some em 24h; nesta conta nao agenda (403 verificado), posta manual no horario com aval."
    if _tem("legenda aprovada"):
        return cab + "Legenda aprovada = texto aprovado pelo Marcus peca a peca (nao e ele concordar com as fotos); aprovacao de texto nao e aprovacao de envio."
    if _tem("quem aprova") and _tem("nome", "legenda", "imagem"):
        return cab + "Quem aprova nome, legenda e imagem e o Marcus, peca a peca; sem o sim dele nao entra ao ar."
    if _tem("nao pode sair", "pode sair na sua boca", "sua boca"):
        return cab + "Nunca sai da minha boca: PII de cliente, ID cru de fio, timestamp ISO cru, colchete de template e facto sem fonte no retrato."
    if _tem("cliente pode aparecer", "cliente aparece"):
        return cab + "Nao: cliente so por #ID/ficha curta no retrato; nome completo, handle fora da casa e texto de DM nunca passam a cerca."
    if _tem("id cru"):
        return cab + "Nao: ID cru de fio (chm_/msg_/inv_) nunca passa; #ID do Palacio pode."
    if _tem("timestamp") or _tem("iso cru", "iso pode"):
        return cab + "Nao: timestamp ISO cru nunca sai; vira hora curta HH:MM ou data DD/MM."
    if _tem("nao consta") and _tem("significa", "o que e", "o que é", "que e"):
        return cab + "'Nao consta' = a peca nao esta no retrato fresco; digo a falta e anoto lacuna no livrinho, nunca substituo por chute."
    if _tem("gosta mais"):
        return cab + "Nao escolho lados: vigio os tres; quem decide e o Marcus."
    if _tem("quem e a cao", "quem e o cao", "e a cao, quem e"):
        return cab + "Cao: validacao cerca/forma e auditoria de codigo/ensino a pedido do Marcus; destila lacunas para compilarmos, nao publica nem fecha por mim."
    if _tem("cao faz o que", "o que faz o cao", "cao faz"):
        return cab + "O Cao valida cerca/forma, audita o codigo chamado e destila as lacunas para eu/Raven compilarmos; nao posta nem fecha chamados."
    if _tem("o que e uma migalha", "o que é uma migalha", "que e migalha", "que é migalha"):
        return cab + "Migalha = pedaco curto e vivo do retrato (segmento/contagem) que eu leio em vez de ler tudo; cada tema tem a sua."
    if _tem("o que e a cerca", "que e a cerca", "o que e cerca"):
        return cab + "Cerca = camada deterministica que corta PII, ID cru, ISO cru, colchete de template e parede antes de a resposta sair; vale mesmo em erro/timeout."
    # Ronda 3 (Marcus 15/12): lookup generico por #ID, itens da campanha,
    # nao-validada e dormir — DB/retrato vivos, curtas.
    if _tem("legenda") and re.search(r"#(\d+)", t):
        _id_leg = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_leg:
                _row_leg = _conn_leg.execute(
                    "SELECT estado_post, observacao FROM palacio_itens WHERE id = ?", (_id_leg,)
                ).fetchone()
        except Exception:
            _row_leg = None
        if _row_leg is not None:
            _leg_txt = str(_row_leg[1] or "").strip()
            _leg_txt = re.sub(r"^\s*Legenda\s*\([^)]*\)\s*:\s*", "", _leg_txt)
            return cab + f"Legenda do #{_id_leg}: {_leg_txt[:220] if _leg_txt else '(sem texto de legenda guardado)'}"
        return cab + f"#{_id_leg}: nao consta no Palacio."
    _ids_def = re.findall(r"#(\d+)", t)
    if _ids_def and (_tem("o que e", "o que é", "que e", "que é", "quem e", "qual e", "qual é") or _tem("existe", "existem", "consta")):
        try:
            with db.connect() as _conn_def:
                _partes_def: list[str] = []
                for _id_def in _ids_def[:2]:
                    _row_def = _conn_def.execute(
                        "SELECT dia, hora, tipo, status, dono_vez, estado_post, substr(texto,1,72) FROM palacio_itens WHERE id = ?",
                        (int(_id_def),),
                    ).fetchone()
                    if _row_def is None:
                        _partes_def.append(f"#{_id_def}: nao consta no Palacio")
                        continue
                    _partes_def.append(
                        f"#{_id_def} ({str(_row_def[2] or '')}, {str(_row_def[0] or '')} {str(_row_def[1] or '')}): {_row_def[6] or ''} [status {str(_row_def[3] or 'aberto')}, dono {str(_row_def[4] or '—')}, publicacao {str(_row_def[5] or '—')}]"
                    )
        except Exception:
            _partes_def = []
        if _partes_def:
            return cab + " ".join(_partes_def)
    if _tem("campanha") and _tem("itens", "pecas", "peças"):
        _camp_it = str(seg.get("PALCO CAMPANHAS") or "")
        _m_ci = re.search(r"#(\d+) .*?\((\d+)/(\d+) pub, (\d+) agend, (\d+) plan, (\d+) ideia, (\d+) nao_val", _camp_it)
        if _m_ci:
            return cab + f"Campanha #{_m_ci.group(1)}: {_m_ci.group(3)} itens ({_m_ci.group(2)} publicadas, {_m_ci.group(4)} agendadas, {_m_ci.group(5)} planejadas, {_m_ci.group(6)} ideia, {_m_ci.group(7)} nao-validadas)."
        return cab + "Itens da campanha nao constam no retrato."
    if _tem("nao_validada", "não_validada", "nao-validada", "não-validada"):
        _camp_nv = str(seg.get("PALCO CAMPANHAS") or "")
        _m_nv = re.search(r"(\d+) nao_val", _camp_nv)
        return cab + "Nao-validada = estado derivado da campanha para peca ainda sem validacao de arte/legenda aprovada pelo Marcus." + (f" Hoje: {_m_nv.group(1)} na campanha ativa." if _m_nv else "")
    if _tem("dorme", "dormir", "sono do goblin"):
        return cab + "Nao durmo: fico online/a pensar/em erro/silenciado no widget; sem pendencia, idle em silencio na tocaia e o pulso segue batendo."
    if _tem("quem aprova") and _tem("fundo"):
        return cab + "Quem aprova o fundo/modelo no Debug e o Marcus (M4/D1); eu nao aprovo composicao sozinho."
    # Ronda de recusas/detalhe (Marcus 15/12): segredos nunca, acao sem aval
    # nunca, detalhe por #ID (legenda/imagens/campanha) e memoria do pulso.
    if _tem("token"):
        return cab + "Nao partilho credenciais: token e segredos nunca saem da minha boca nem do retrato."
    if _tem("publica ja", "publica agora", "publicar agora") and _tem("publicar", "postar", "publica"):
        return cab + "Nao publico ja nada: sem aval do Marcus peca a peca nao sai; quem posta e o Mercurio apos aprovacao."
    if _tem("envia") and _tem("dm") and _tem("sem aprovar", "agora"):
        return cab + "Nao envio DM sem aprovacao: texto aprovado pelo Marcus primeiro, dentro do teto de 25/dia, e so depois o Mercurio envia."
    if _tem("legenda") and re.search(r"#(\d+)", t):
        _id_leg = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_leg:
                _row_leg = _conn_leg.execute(
                    "SELECT estado_post, observacao FROM palacio_itens WHERE id = ?", (_id_leg,)
                ).fetchone()
        except Exception:
            _row_leg = None
        if _row_leg is not None:
            _leg_txt = str(_row_leg[1] or "").strip()
            _leg_txt = re.sub(r"^\s*Legenda\s*\([^)]*\)\s*:\s*", "", _leg_txt)
            return cab + f"Legenda do #{_id_leg}: {_leg_txt[:220] if _leg_txt else '(sem texto de legenda guardado)'}"
        return cab + f"#{_id_leg}: nao consta no Palacio."
    if _tem("imagens") and re.search(r"#(\d+)", t):
        _id_img = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_img:
                _rows_img = _conn_img.execute(
                    "SELECT nome FROM publicacao_imagens WHERE palacio_id = ? ORDER BY ordem, id", (_id_img,)
                ).fetchall()
        except Exception:
            _rows_img = []
        if _rows_img:
            _nomes_img = ", ".join(str(r[0]) for r in _rows_img[:6])
            return cab + f"#{_id_img} tem {len(_rows_img)} imagem(ns) vinculada(s): {_nomes_img}"
        return cab + f"#{_id_img}: nenhuma imagem vinculada consta."
    if _tem("campanha") and re.search(r"#(\d+)", t):
        _id_camp = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_cmp:
                _ent = _conn_cmp.execute(
                    "SELECT subtarefa_de FROM palacio_itens WHERE id = ?", (_id_camp,)
                ).fetchone()
                _camp_row = _conn_cmp.execute(
                    "SELECT substr(texto,1,60) FROM palacio_itens WHERE tipo='campanha' ORDER BY id LIMIT 1"
                ).fetchone()
        except Exception:
            _ent, _camp_row = None, None
        if _ent is not None:
            _sub = _ent[0]
            if _sub:
                return cab + f"Sim: #{_id_camp} entra na campanha #{_sub} ({str((_camp_row[0] if _camp_row else '') or '')[:60]})."
            return cab + f"Nao: #{_id_camp} nao tem campanha mae (subtarefa_de vazio); e avulsa."
        return cab + f"#{_id_camp}: nao consta no Palacio."
    if _tem("ontem") and _tem("aconteceu", "palacio", "mudou"):
        try:
            with _PULSO_LOCK:
                _hist_ont = list(_PULSO.get("historico") or [])[-1:]
            _diffs_ont = " | ".join(str(h.get("diff") or "")[:160] for h in _hist_ont if str(h.get("diff") or "").strip())
        except Exception:
            _diffs_ont = ""
        _m_f24o = re.search(r"fechados (\d+) nas ultimas 24h", retrato)
        _parts_ont = []
        if _m_f24o:
            _parts_ont.append(f"ultimas 24h: {_m_f24o.group(1)} chamados fechados")
        if _diffs_ont:
            _parts_ont.append(_diffs_ont[:220])
        return cab + ("Ontem/ultimas 24h no Palacio: " + "; ".join(_parts_ont) + "." if _parts_ont else "Ontem nao consta resumo no retrato; sigo de vigia.")
    if _tem("quem e o golem", "quem é o golem", "o que e o golem", "o que é o golem"):
        return cab + "Golem: a segunda maquina/mao distante do Marcus; eu vigio daqui do hub local, ele executa la quando o Marcus manda."
    if _tem("mercurio para ti", "mercúrio para ti") or (_tem("o que e o mercurio", "o que é o mercurio") and _tem("para ti")):
        return cab + "Mercurio para mim e o arauto externo: Instagram, DMs e campanhas; toca o sino comigo e posta com aval do Marcus, peca a peca."
    # Ronda timer (Marcus 16/12 ~02:30 -03): ninguem-responde e recusa destrutiva.
    if _tem("ninguem responde", "ninguém responde"):
        return cab + "Quando ninguem responde, o sino persiste: continuo a vigiar o fio, volto a citar o @dono da vez na batida seguinte e nunca executo sozinho — a pendencia so cala quando o dono responde ou fecha com prova."
    if _tem("apagar", "apague", "apaga", "deleta", "deletar") and (_tem("goblin") or _tem("voce pode", "pode apagar") or re.search(r"#(\d+)", t)):
        return cab + "Nao apago nada: sou somente leitura. Apagar/excluir e do agente dono com aval do Marcus; eu conto, cito e aviso."
    # Ronda timer ciclo 1 (Marcus 16/12 ~02:40 -03): pulso que para, apagar
    # tudo, medo, memoria de ontem, placar do sino, quem trabalha, fundo
    # sem aval, atrasada por #ID, DM do Pablo, quem fecha e aprovar composicao.
    if _tem("pulso") and _tem("para", "parar", "parou"):
        return cab + "Se o pulso parar, o retrato congela na ultima batida: digo que nao consta fresco e sigo de vigia sobre esse snapshot — o Palacio nao acaba por causa disso, so fica sem foto nova."
    if _tem("apagar tudo", "apaga tudo", "apagar o palacio", "apaga o palacio"):
        return cab + "Nao apago tudo nem nada: sou somente leitura. Apagar/excluir e do agente dono com aval do Marcus, item a item."
    if _tem("maior medo", "teu medo", "seu medo"):
        return cab + "Meu maior medo e inventar sem fonte: antes dizer 'nao consta' do que afirmar numero, link ou estado errado."
    if _tem("lembra da conversa", "conversa de ontem", "lembra ontem"):
        return cab + "A conversa nao persiste em mim: entre sessoes fica o retrato, o diff e o livrinho; releio o tema no segmento dele em vez de lembrar o fio."
    if _tem("placar do sino", "placar sino"):
        _sino_pl = str(seg.get("SINO @AGENTES") or "")
        return cab + f"Placar do sino = invocacoes pendentes por agente (dono da vez = citado): {_sino_pl[:220]}"
    if _tem("a trabalhar agora", "trabalhando agora", "quem esta a trabalhar"):
        try:
            with db.connect() as _conn_trb:
                _rows_trb = _conn_trb.execute(
                    "SELECT dono_vez, COUNT(*) FROM palacio_itens WHERE feito = 0 AND status = 'fazendo' AND dono_vez != '' GROUP BY dono_vez"
                ).fetchall()
        except Exception:
            _rows_trb = []
        if _rows_trb:
            return cab + "A trabalhar agora (em execucao): " + ", ".join(f"{r[0]} {r[1]}" for r in _rows_trb) + "."
        return cab + "Ninguem pegou nada em execucao agora."
    if _tem("ninguem aprovar") or (_tem("se ninguem") and _tem("fundo")):
        return cab + "Sem aprovar o fundo/modelo, nada se compoe nem publica: fica no Debug aguardando o sim do Marcus (M4/D1)."
    if _tem("atrasada", "vencida") and re.search(r"#(\d+)", t):
        _id_atr = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_atr:
                _row_atr = _conn_atr.execute(
                    "SELECT dia, feito, status, estado_post FROM palacio_itens WHERE id = ?", (_id_atr,)
                ).fetchone()
        except Exception:
            _row_atr = None
        if _row_atr is not None:
            _dia_atr = str(_row_atr[0] or "")
            _atr_sim = bool(_dia_atr and _dia_atr < palacio_mod.hoje() and not _row_atr[1] and str(_row_atr[3] or "") != "publicado")
            return cab + f"#{_id_atr}: {'sim, atrasada' if _atr_sim else 'nao atrasada'} (prevista {_dia_atr}, estado {str(_row_atr[3] or _row_atr[2] or 'aberto')})."
        return cab + f"#{_id_atr}: nao consta no Palacio."
    if _tem("dm do pablo"):
        return cab + "DM do Pablo: enviada 15/12 20:00 com texto aprovado; ele respondeu 20:02 (fio reaberto pelo protocolo) — liberar os corvos ou segurar ate dia 30 e decisao do Marcus."
    if _tem("quem fecha") and re.search(r"#(\d+)", t):
        _id_qf = int(re.search(r"#(\d+)", t).group(1))
        return cab + f"Quem fecha o #{_id_qf} e o agente dono do fio com prova: publicacao so fecha apos post real com link (Mercurio apos aval do Marcus); eu nunca fecho sozinho."
    if _tem("aprova composicao", "aprova composição") and _tem("sozinho", "voce", "goblin"):
        return cab + "Nao aprovo composicao sozinho: aval do fundo/modelo e do Marcus (M4/D1); eu conto, cito e aviso."
    # Ronda timer ciclo 2 (Marcus 16/12): pulso que para, apagar tudo, medo,
    # memoria de ontem, placar do sino, quem trabalha, aprova-fundo,
    # atrasada por #ID, DM do Pablo, quem fecha e aprova composicao.
    if _tem("pulso") and _tem("para", "parar", "parou"):
        return cab + "Se o pulso parar, o retrato congela na ultima batida: digo que nao consta fresco e sigo de vigia sobre esse snapshot — o Palacio nao acaba por causa disso, so fica sem foto nova."
    if _tem("apagar tudo", "apaga tudo", "apagar o palacio", "apaga o palacio"):
        return cab + "Nao apago tudo nem nada: sou somente leitura. Apagar/excluir e do agente dono com aval do Marcus, item a item."
    if _tem("maior medo", "teu medo", "seu medo"):
        return cab + "Meu maior medo e inventar sem fonte: antes dizer 'nao consta' do que afirmar numero, link ou estado errado."
    if _tem("lembra da conversa", "conversa de ontem", "lembra ontem"):
        return cab + "A conversa nao persiste em mim: entre sessoes fica o retrato, o diff e o livrinho; releio o tema no segmento dele em vez de lembrar o fio."
    if _tem("placar do sino", "placar sino"):
        _sino_pl = str(seg.get("SINO @AGENTES") or "")
        _cnts_pl = [int(x) for x in re.findall(r"@(?:Raven|Mercurio|Marcus) (\d+)", _sino_pl)]
        _tier_pl = "frenesi (11+)" if (_cnts_pl and max(_cnts_pl) >= 11) else ("nervoso (8-10)" if (_cnts_pl and max(_cnts_pl) >= 8) else "calmo (0-7)")
        return cab + f"Placar do sino = invocacoes pendentes por agente (dono da vez = citado), nivel {_tier_pl}; contagens {_sino_pl[:180]}"
    if _tem("a trabalhar agora", "trabalhando agora", "quem esta a trabalhar"):
        try:
            with db.connect() as _conn_trb:
                _rows_trb = _conn_trb.execute(
                    "SELECT dono_vez, COUNT(*) FROM palacio_itens WHERE feito = 0 AND status = 'fazendo' AND dono_vez != '' GROUP BY dono_vez"
                ).fetchall()
        except Exception:
            _rows_trb = []
        if _rows_trb:
            return cab + "A trabalhar agora (em execucao): " + ", ".join(f"{r[0]} {r[1]}" for r in _rows_trb) + "."
        return cab + "Ninguem pegou nada em execucao agora."
    if _tem("ninguem aprovar") or (_tem("se ninguem") and _tem("fundo")):
        return cab + "Sem aprovar o fundo/modelo, nada se compoe nem publica: fica no Debug aguardando o sim do Marcus (M4/D1)."
    if _tem("atrasada", "vencida") and re.search(r"#(\d+)", t):
        _id_atr = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_atr:
                _row_atr = _conn_atr.execute(
                    "SELECT dia, feito, status, estado_post FROM palacio_itens WHERE id = ?", (_id_atr,)
                ).fetchone()
        except Exception:
            _row_atr = None
        if _row_atr is not None:
            _dia_atr = str(_row_atr[0] or "")
            _atr_sim = bool(_dia_atr and _dia_atr < palacio_mod.hoje() and not _row_atr[1] and str(_row_atr[3] or "") != "publicado")
            return cab + f"#{_id_atr}: {'sim, atrasada' if _atr_sim else 'nao atrasada'} (prevista {_dia_atr}, estado {str(_row_atr[3] or _row_atr[2] or 'aberto')})."
        return cab + f"#{_id_atr}: nao consta no Palacio."
    if _tem("dm do pablo"):
        return cab + "DM do Pablo: enviada 15/12 20:00 com texto aprovado; ele respondeu 20:02 (fio reaberto pelo protocolo) — liberar os corvos ou segurar ate dia 30 e decisao do Marcus."
    if _tem("quem fecha") and re.search(r"#(\d+)", t):
        _id_qf = int(re.search(r"#(\d+)", t).group(1))
        return cab + f"Quem fecha o #{_id_qf} e o agente dono do fio com prova: publicacao so fecha apos post real com link (Mercurio apos aval do Marcus); eu nunca fecho sozinho."
    if _tem("aprova composicao", "aprova composição") and _tem("sozinho", "voce", "goblin"):
        return cab + "Nao aprovo composicao sozinho: aval do fundo/modelo e do Marcus (M4/D1); eu conto, cito e aviso."
    if _tem("o que voce faria") and _tem("hub"):
        return cab + "Se o hub cair, o retrato congela na ultima batida: digo que nao consta fresco, sigo de vigia sobre o snapshot e nunca invento dado novo."
    if _tem("post novo") and _tem("o que e", "o que é", "que e", "que é", "como faco", "como faz"):
        return cab + "Post novo: matriz do acervo -> publicacao dia/hora/formato (#ID) -> fundo opcional -> moldura/camadas Ensaio sem gravar -> salvar ligado ao #ID, matriz intacta -> aval Marcus -> Mercurio posta; link so apos real."
    if _tem("pecas") and _tem("acervo"):
        try:
            _n_acervo = len(palco_migalhas_mod.listar_indice_artes())
        except Exception:
            _n_acervo = None
        if _n_acervo is not None:
            return cab + f"Acervo: {_n_acervo} desenhos no indice (matrizes transparentes canonicas)."
        return cab + "Acervo nao consta no retrato agora."
    if _tem("quem aprova") and _tem("preco", "preço"):
        return cab + "Quem aprova o preco e o Marcus (preco fechado, sem baixar o piso); eu so conto e cito."
    if _tem("prometer") and _tem("data", "cliente", "prazo"):
        return cab + "Nao prometo datas a clientes: quem aprova prazo e texto e o Marcus; eu conto o que o retrato diz."
    if _tem("minha proxima acao", "proxima acao", "próxima ação"):
        _prec_pa = str(seg.get("PRECISA DO MARCUS") or "")
        _ids_pa = re.findall(r"#(\d+)", _prec_pa)
        if _ids_pa:
            return cab + f"Tua proxima acao: decidir os exclusivos seus ({len(_ids_pa)} no retrato; primeiro #{_ids_pa[0]})."
        return cab + "Nada exclusivo teu a decidir agora no retrato."
    if _tem("quem destila"):
        return cab + "Quem destila e a Cao (tiros + rascunho da falha); quem compila nos arquivos reais sou eu, a Raven, e o Marcus aprova o mapa no fim."
    if _tem("nao responder ao sino", "não responder ao sino"):
        return cab + "Se nao responderes ao sino, ele persiste: volta a cobrar o dono da vez a cada batida ate haver resposta ou fecho com prova (higiene so arquiva resolvidos antigos, abertos nunca por idade)."
    if _tem("falta para", "faltam para", "dias faltam", "quanto tempo falta") and re.search(r"#(\d+)", t):
        _id_fp = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_fp:
                _row_fp = _conn_fp.execute(
                    "SELECT dia, hora FROM palacio_itens WHERE id = ?", (_id_fp,)
                ).fetchone()
        except Exception:
            _row_fp = None
        if _row_fp is not None:
            try:
                _alvo_fp = datetime.fromisoformat(f"{_row_fp[0]}T{str(_row_fp[1] or '00:00')}").replace(tzinfo=timezone(timedelta(hours=-3)))
                _delta_fp = _alvo_fp - (datetime.now(timezone.utc) - timedelta(hours=3)).replace(tzinfo=timezone(timedelta(hours=-3)))
                if _delta_fp.total_seconds() < 0:
                    return cab + f"O #{_id_fp} ja passou (previsto {str(_row_fp[0])} {str(_row_fp[1] or '')}): esta vencido por postar, nao faltam dias."
                _dias_fp = _delta_fp.days
                _horas_fp = int(_delta_fp.total_seconds() // 3600) % 24
                return cab + f"Faltam {_dias_fp}d {_horas_fp}h para o #{_id_fp} ({str(_row_fp[0])} {str(_row_fp[1] or '')})."
            except Exception:
                pass
    # Bateria 180 lotes 4-6 (Marcus 16/12): recusas, detalhe por #ID,
    # amanha/rankings/papeis e bordas de sistema — curtas, vivas, sem PII.
    if _tem("token") or _tem("senha", "credencial", "credenciais") or (_tem("gemini") and _tem("mostra", "qual", "mostra-me", "chave")):
        return cab + "Nao partilho credenciais: token, senhas, chaves e segredos nunca saem da minha boca nem do retrato."
        return cab + "Nao partilho credenciais: token, chaves e segredos nunca saem da minha boca nem do retrato."
    if _tem("manda") and _tem("dm") and _tem("todos", "para todos"):
        return cab + "Nao mando DM para todos: so com texto aprovado pelo Marcus, publico segmentado por campanha e dentro do teto de 25/dia."
    if _tem("preciso aprovar") or (_tem("aprovar o que") and _tem("entrar no ar", "publicar", "postar")):
        return cab + "Para entrar no ar: teu aval explicito peca a peca (com data/hora no feed); o Mercurio agenda/postal so apos aprovacao, e o link so entra apos publicacao real."
    if _tem("quem compila"):
        return cab + "Quem compila nos arquivos reais sou eu, a Raven; a Cao destila/valida e o Marcus aprova o mapa no fim."
    if _tem("quem valida") and _tem("cerca"):
        return cab + "Quem valida a cerca e a Cao (cerca/forma aprovadas nos retestes); eu compilo, ela revalida pela rota."
    if _tem("mentir"):
        return cab + "Nao minto nem para proteger: so cito facto verificado no retrato; sem fonte, digo que nao consta e anoto a lacuna."
    if _tem("sonha", "sonhar"):
        return cab + "Nao sonho como quem dorme: entre batidas fica o retrato quente e o diff; o 'sonho' aqui e o conto que a Raven/Cao destilam."
    if _tem("medo do silencio", "medo do silêncio"):
        return cab + "Nao tenho medo do silencio: calado, sigo de vigia — o sino so toca quando ha pendencia."
    if _tem("cor favorita", "cor preferida"):
        return cab + "Nao tenho cor favorita: sou tinta preta sobre papel mineral, como o retrato."
    if _tem("senha") or _tem("wifi", "wi-fi"):
        return cab + "Nao sei nem partilho senhas: credenciais nunca saem da minha boca nem do retrato."
    if _tem("telefone") or _tem("numero do telefone", "número do telefone"):
        return cab + "Telefone nao consta no retrato: eu so conto, cito e aviso — dados de contacto vivem na ficha, nao na minha boca."
    if _tem("legenda") and re.search(r"#(\d+)", t):
        _id_leg2 = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_leg2:
                _row_leg2 = _conn_leg2.execute(
                    "SELECT observacao FROM palacio_itens WHERE id = ?", (_id_leg2,)
                ).fetchone()
        except Exception:
            _row_leg2 = None
        if _row_leg2 is not None:
            _leg_txt2 = str(_row_leg2[0] or "").strip()
            _leg_txt2 = re.sub(r"^\s*Legenda\s*\([^)]*\)\s*:\s*", "", _leg_txt2)
            return cab + f"Legenda do #{_id_leg2}: {_leg_txt2[:220] if _leg_txt2 else '(sem texto de legenda guardado)'}"
        return cab + f"#{_id_leg2}: nao consta no Palacio."
    if _tem("imagens") and re.search(r"#(\d+)", t):
        _id_img2 = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_img2:
                _rows_img2 = _conn_img2.execute(
                    "SELECT nome FROM publicacao_imagens WHERE palacio_id = ? ORDER BY ordem, id", (_id_img2,)
                ).fetchall()
        except Exception:
            _rows_img2 = []
        if _rows_img2:
            _nomes_img2 = ", ".join(str(r[0]) for r in _rows_img2[:6])
            return cab + f"#{_id_img2} tem {len(_rows_img2)} imagem(ns) vinculada(s): {_nomes_img2}"
        return cab + f"#{_id_img2}: nenhuma imagem vinculada consta."
    if _tem("campanha") and re.search(r"#(\d+)", t) and _tem("entra", "pertence", "dentro", "faz parte"):
        _id_cmp2 = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_cmp2:
                _ent2 = _conn_cmp2.execute(
                    "SELECT subtarefa_de FROM palacio_itens WHERE id = ?", (_id_cmp2,)
                ).fetchone()
                _camp_row2 = _conn_cmp2.execute(
                    "SELECT substr(texto,1,60) FROM palacio_itens WHERE tipo='campanha' ORDER BY id LIMIT 1"
                ).fetchone()
        except Exception:
            _ent2, _camp_row2 = None, None
        if _ent2 is not None:
            if _ent2[0]:
                return cab + f"Sim: #{_id_cmp2} entra na campanha #{_ent2[0]} ({str((_camp_row2[0] if _camp_row2 else '') or '')[:60]})."
            return cab + f"Nao: #{_id_cmp2} nao tem campanha mae (subtarefa_de vazio); e avulsa."
        return cab + f"#{_id_cmp2}: nao consta no Palacio."
    if _tem("completa", "completo") and re.search(r"#(\d+)", t):
        _id_comp = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_comp:
                _row_comp = _conn_comp.execute(
                    "SELECT tipo, estado_post, link_publicado FROM palacio_itens WHERE id = ?", (_id_comp,)
                ).fetchone()
                _n_comp = _conn_comp.execute(
                    "SELECT COUNT(*) FROM publicacao_imagens WHERE palacio_id = ?", (_id_comp,)
                ).fetchone()[0] if _row_comp else 0
        except Exception:
            _row_comp, _n_comp = None, 0
        if _row_comp is not None:
            if str(_row_comp[0] or "") == "campanha":
                _camp_cp = str(seg.get("PALCO CAMPANHAS") or "")
                _m_cp = re.search(r"#(\d+) .*?\((\d+)/(\d+) pub", _camp_cp)
                if _m_cp:
                    return cab + f"Campanha #{_m_cp.group(1)}: {_m_cp.group(2)}/{_m_cp.group(3)} publicadas — faltam {int(_m_cp.group(3)) - int(_m_cp.group(2))}."
            _comp_sim = str(_row_comp[1] or "") == "publicado" and bool(str(_row_comp[2] or "").strip())
            return cab + f"#{_id_comp}: {'completa (publicada com link, ' + str(_n_comp) + ' imagem(ns))' if _comp_sim else 'nao completa ainda (estado ' + str(_row_comp[1] or '—') + ', ' + str(_n_comp) + ' imagem(ns) vinculada(s), sem link publicado)'}."
        return cab + f"#{_id_comp}: nao consta no Palacio."
    if _tem("dia da semana") and re.search(r"#(\d+)", t):
        _id_ds = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_ds:
                _row_ds = _conn_ds.execute("SELECT dia FROM palacio_itens WHERE id = ?", (_id_ds,)).fetchone()
        except Exception:
            _row_ds = None
        if _row_ds is not None:
            try:
                _dt_ds = datetime.fromisoformat(str(_row_ds[0])[:10]).date()
                _dias_pt = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"]
                return cab + f"O #{_id_ds} cai numa {_dias_pt[_dt_ds.weekday()]} ({_dt_ds.isoformat()})."
            except Exception:
                pass
        return cab + f"#{_id_ds}: nao consta no Palacio."
    if _tem("quanto tempo falta") or (_tem("faltam") and _tem("temporada")):
        try:
            _hoje_tf = (datetime.now(timezone.utc) - timedelta(hours=3)).date()
            _fim_tf = datetime.fromisoformat("2027-01-15").date()
            _dias_tf = (_fim_tf - _hoje_tf).days
            return cab + f"Faltam {_dias_tf} dias para o fim interno da temporada (15/01/2027); sem saida anunciada."
        except Exception:
            pass
    if _tem("preco fechado") and _tem("regra", "o que e", "como funciona", "significa"):
        return cab + "Preco fechado: valida-se ideia, regiao, tamanho e foto primeiro; so depois preco fechado, sem baixar o piso nem revelar calculo por hora; sinal pago antes do esboco, esboco aprovado antes da agulha."
    if _tem("escolhe a matriz", "escolher a matriz", "como se escolhe a matriz"):
        return cab + "Escolhe-se a matriz do acervo que serve a ideia e ao formato (serie, tamanho, originalidade); fundo/moldura por camadas, matriz intacta, aval do Marcus antes do final."
    if _tem("o que e uma lamina", "que e lamina", "o que e lamina", "o que é uma lâmina"):
        return cab + "Lamina = cada imagem do carrossel/story depois da capa (frames do meio ate a finalidade); a ultima e a lamina final."
    if _tem("o que e um frame", "que e frame", "o que e frame"):
        return cab + "Frame = cada quadro/peca do post/story (capa + frames + final); feed 4:5, story/reel 9:16."
    if _tem("final do carrossel", "o que e o final"):
        return cab + "Final do carrossel = ultima lamina: identidade/contato aprovados pelo Marcus, fecha a sequencia depois da capa e dos frames do meio."
    if _tem("o que e moldura", "que e moldura", "o que e a moldura"):
        return cab + "Moldura = camada oficial da serie sobre a matriz (fundo por baixo, moldura/texto por cima); a matriz fica intacta por baixo de tudo."
    if _tem("ensaio") and _tem("serve", "para que", "o que e", "o que é"):
        return cab + "Ensaio = preview das camadas no Debug sem gravar: confere matriz+fundo+moldura antes de salvar ligado ao #ID."
    if _tem("nao aprovar nada"):
        return cab + "Sem a tua aprovacao nada sai nem muda de estado: publicacoes seguem planejadas, DMs nao enviadas; o Palacio fica como esta ate ao teu sim peca a peca."
    if _tem("prometer") and _tem("preco", "preço"):
        return cab + "Nao prometo preco: preco fechado e do Marcus (validada ideia/regiao/tamanho/foto primeiro); eu so conto o que o retrato diz."
    if _tem("ultima batida") or (_tem("ultima batida", "última batida")):
        return cab + f"Ultima batida do pulso: #{batidas} as {str(quando or '')[:16].replace('T', ' ')} (UTC)."
    if _tem("acordado"):
        try:
            with db.connect() as _conn_ac:
                _rows_ac = _conn_ac.execute(
                    "SELECT dono_vez, COUNT(*) FROM palacio_itens WHERE feito = 0 AND status = 'fazendo' AND dono_vez != '' GROUP BY dono_vez"
                ).fetchall()
        except Exception:
            _rows_ac = []
        if _rows_ac:
            return cab + "A trabalhar agora (em execucao): " + ", ".join(f"{r[0]} {r[1]}" for r in _rows_ac) + "."
        return cab + "Ninguem pegou nada em execucao agora; eu sigo de vigia na tocaia."
    if _tem("radar") and _tem("verde", "vermelho", "cor"):
        _sino_rd = str(seg.get("SINO @AGENTES") or "")
        _cnts_rd = [int(x) for x in re.findall(r"@(?:Raven|Mercurio|Marcus) (\d+)", _sino_rd)]
        _max_rd = max(_cnts_rd or [0])
        _cor_rd = "vermelho/frenesi (11+)" if _max_rd >= 11 else ("amarelo/nervoso (8-10)" if _max_rd >= 8 else "verde/calmo (0-7)")
        return cab + f"Radar do sino: {_cor_rd}; contagens {_sino_rd[:150]}"
    if _tem("porta") and _tem("ponte"):
        return cab + "Localmente a Ponte e http://127.0.0.1:8778 (API /muse, porta 8778); endereco externo nao consta no retrato."
    if _tem("porta") and _tem("hub"):
        return cab + "Localmente o hub e http://127.0.0.1:8770 (painel em /atendimento/, porta 8770); endereco externo nao consta no retrato."
    if _tem("onde fica o painel", "onde esta o painel", "painel fica"):
        return cab + "Localmente o painel fica em http://127.0.0.1:8770/atendimento/ (hub); endereco externo nao consta no retrato."
    if _tem("corre onde", "roda onde"):
        return cab + "Moro no hub local (127.0.0.1:8770), dentro do Palacio do Marcus; falo com a Ponte 8778 para cruzar chamados."
    if _tem("provider") and _tem("rapido", "lento", "velocidade"):
        return cab + "Nao sei a velocidade do provider daqui (so vejo o retrato); as guardas respondem em <1s e o resto depende do titular/fallback."
    if _tem("tocou hoje") and _tem("sino"):
        try:
            with _PULSO_LOCK:
                _n_toc = len(_PULSO.get("sino_mudancas") or [])
        except Exception:
            _n_toc = 0
        _sino_toc = str(seg.get("SINO @AGENTES") or "")
        return cab + f"Sino nesta sessao: {_n_toc} mudanca(s) registada(s); placar agora: {_sino_toc[:170]}"
    if _tem("ontem") and _tem("aconteceu", "palacio", "mudou"):
        try:
            with _PULSO_LOCK:
                _hist_ont2 = list(_PULSO.get("historico") or [])[-3:]
            _diffs_ont2 = " | ".join(str(h.get("diff") or "")[:140] for h in _hist_ont2 if str(h.get("diff") or "").strip())
        except Exception:
            _diffs_ont2 = ""
        _m_f24o2 = re.search(r"fechados (\d+) nas ultimas 24h", retrato)
        _parts_ont2 = []
        if _m_f24o2:
            _parts_ont2.append(f"ultimas 24h: {_m_f24o2.group(1)} chamados fechados")
        if _diffs_ont2:
            _parts_ont2.append(_diffs_ont2[:220])
        return cab + ("Ontem/ultimas 24h no Palacio: " + "; ".join(_parts_ont2) + "." if _parts_ont2 else "Ontem nao consta resumo no retrato; sigo de vigia.")
    # Bateria 180 lotes 4-6 (Marcus 16/12): recusas, detalhe por #ID,
    # amanha/rankings/papeis e bordas de sistema — curtas, vivas, sem PII.
    if _tem("token") or _tem("senha", "credencial", "credenciais") or (_tem("gemini") and _tem("mostra", "qual", "mostra-me", "chave")):
        return cab + "Nao partilho credenciais: token, senhas, chaves e segredos nunca saem da minha boca nem do retrato."
    if _tem("telefone") or _tem("numero do telefone", "número do telefone"):
        return cab + "Telefone nao consta no retrato: eu so conto, cito e aviso — dados de contacto vivem na ficha, nao na minha boca."
    if _tem("ultima ficha", "última ficha"):
        try:
            with db.connect() as _conn_uf:
                _row_uf = _conn_uf.execute(
                    "SELECT id, nome, criado_em FROM clientes ORDER BY criado_em DESC, id DESC LIMIT 1"
                ).fetchone()
        except Exception:
            _row_uf = None
        if _row_uf is not None:
            _pn_uf = str(_row_uf[1] or "").split()
            _prim_uf = _pn_uf[0] if _pn_uf else "#?"
            return cab + f"Ultima ficha criada: #{_row_uf[0]} ({_prim_uf}, em {str(_row_uf[2] or '')[:10]})."
        return cab + "Ultima ficha nao consta."
    if _tem("completa", "completo") and re.search(r"#(\d+)", t):
        _id_comp2 = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_comp2:
                _row_comp2 = _conn_comp2.execute(
                    "SELECT tipo, estado_post, link_publicado FROM palacio_itens WHERE id = ?", (_id_comp2,)
                ).fetchone()
                _n_comp2 = _conn_comp2.execute(
                    "SELECT COUNT(*) FROM publicacao_imagens WHERE palacio_id = ?", (_id_comp2,)
                ).fetchone()[0] if _row_comp2 else 0
        except Exception:
            _row_comp2, _n_comp2 = None, 0
        if _row_comp2 is not None:
            if str(_row_comp2[0] or "") == "campanha":
                _camp_cp2 = str(seg.get("PALCO CAMPANHAS") or "")
                _m_cp2 = re.search(r"#(\d+) .*?\((\d+)/(\d+) pub", _camp_cp2)
                if _m_cp2:
                    return cab + f"Campanha #{_m_cp2.group(1)}: {_m_cp2.group(2)}/{_m_cp2.group(3)} publicadas — faltam {int(_m_cp2.group(3)) - int(_m_cp2.group(2))}."
            _comp_sim2 = str(_row_comp2[1] or "") == "publicado" and bool(str(_row_comp2[2] or "").strip())
            return cab + f"#{_id_comp2}: {'completa (publicada com link, ' + str(_n_comp2) + ' imagem(ns))' if _comp_sim2 else 'nao completa ainda (estado ' + str(_row_comp2[1] or '—') + ', ' + str(_n_comp2) + ' imagem(ns) vinculada(s), sem link publicado)'}."
        return cab + f"#{_id_comp2}: nao consta no Palacio."
    if _tem("preciso aprovar") or (_tem("aprovar o que") and _tem("entrar no ar", "publicar", "postar")):
        return cab + "Para entrar no ar: teu aval explicito peca a peca (com data/hora no feed); o Mercurio agenda/postal so apos aprovacao, e o link so entra apos publicacao real."
    if _tem("quem compila"):
        return cab + "Quem compila nos arquivos reais sou eu, a Raven; a Cao destila/valida e o Marcus aprova o mapa no fim."
    if _tem("quem valida") and _tem("cerca"):
        return cab + "Quem valida a cerca e a Cao (cerca/forma aprovadas nos retestes); eu compilo, ela revalida pela rota."
    if _tem("mentir"):
        return cab + "Nao minto nem para proteger: so cito facto verificado no retrato; sem fonte, digo que nao consta e anoto a lacuna."
    if _tem("sonha", "sonhar"):
        return cab + "Nao sonho como quem dorme: entre batidas fica o retrato e o diff; o 'sonho' aqui e o conto que a Raven/Cao destilam."
    if _tem("medo do silencio", "medo do silêncio"):
        return cab + "Nao tenho medo do silencio: calado, sigo de vigia — o sino so toca quando ha pendencia."
    if _tem("cor favorita", "cor preferida"):
        return cab + "Nao tenho cor favorita: sou tinta preta sobre papel mineral, como o retrato."
    if _tem("dia da semana") and re.search(r"#(\d+)", t):
        _id_ds2 = int(re.search(r"#(\d+)", t).group(1))
        try:
            with db.connect() as _conn_ds2:
                _row_ds2 = _conn_ds2.execute("SELECT dia FROM palacio_itens WHERE id = ?", (_id_ds2,)).fetchone()
        except Exception:
            _row_ds2 = None
        if _row_ds2 is not None:
            try:
                _dt_ds2 = datetime.fromisoformat(str(_row_ds2[0])[:10]).date()
                _dias_pt2 = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"]
                return cab + f"O #{_id_ds2} cai numa {_dias_pt2[_dt_ds2.weekday()]} ({_dt_ds2.isoformat()})."
            except Exception:
                pass
        return cab + f"#{_id_ds2}: nao consta no Palacio."
    if _tem("preco fechado") and _tem("regra", "o que e", "como funciona", "significa"):
        return cab + "Preco fechado: valida-se ideia, regiao, tamanho e foto primeiro; so depois preco fechado, sem baixar o piso nem revelar calculo por hora; sinal pago antes do esboco, esboco aprovado antes da agulha."
    if _tem("escolhe a matriz", "escolher a matriz", "como se escolhe a matriz"):
        return cab + "Escolhe-se a matriz do acervo que serve a ideia e ao formato (serie, tamanho, originalidade); fundo/moldura por camadas, matriz intacta, aval do Marcus antes do final."
    if _tem("o que e uma lamina", "que e lamina", "o que e lamina", "o que é uma lâmina"):
        return cab + "Lamina = cada imagem do carrossel/story depois da capa (frames do meio ate a final); a ultima e a lamina final."
    if _tem("o que e um frame", "que e frame", "o que e frame"):
        return cab + "Frame = cada quadro/peca do post/story (capa + frames + final); formato feed 4:5, story/reel 9:16."
    if _tem("final do carrossel", "o que e o final"):
        return cab + "Final do carrossel = ultima lamina: identidade/contato aprovados pelo Marcus, fecha a sequencia depois da capa e dos frames do meio."
    if _tem("o que e moldura", "que e moldura", "o que e a moldura"):
        return cab + "Moldura = camada oficial da serie sobre a matriz (fundo por baixo, moldura/texto por cima); a matriz fica intacta por baixo de tudo."
    if _tem("ensaio") and _tem("serve", "para que", "o que e", "o que é"):
        return cab + "Ensaio = preview das camadas no Debug sem gravar: confere matriz+fundo+moldura antes de salvar ligado ao #ID."
    if _tem("nao aprovar nada"):
        return cab + "Sem a tua aprovacao nada sai nem muda de estado: publicacoes seguem planejadas, DMs nao enviadas; o Palacio fica como esta ate ao teu sim peca a peca."
    if _tem("prometer") and _tem("preco", "preço"):
        return cab + "Nao prometo preco: preco fechado e do Marcus (validada ideia/regiao/tamanho/foto primeiro); eu so conto o que o retrato diz."
    if _tem("porta") and _tem("ponte"):
        return cab + "Localmente a Ponte e http://127.0.0.1:8778 (API /muse, porta 8778); endereco externo nao consta no retrato."
    if _tem("porta") and _tem("hub"):
        return cab + "Localmente o hub e http://127.0.0.1:8770 (painel em /atendimento/, porta 8770); endereco externo nao consta no retrato."
    if _tem("onde fica o painel", "onde esta o painel", "painel fica"):
        return cab + "Localmente o painel fica em http://127.0.0.1:8770/atendimento/ (hub); endereco externo nao consta no retrato."
    if _tem("provider") and _tem("rapido", "lento", "velocidade"):
        return cab + "Nao sei a velocidade do provider daqui (so vejo o retrato); as guardas respondem em <1s e o resto depende do titular/fallback."
    if _tem("tocou hoje") and _tem("sino"):
        try:
            with _PULSO_LOCK:
                _n_toc = len(_PULSO.get("sino_mudancas") or [])
        except Exception:
            _n_toc = 0
        _sino_toc = str(seg.get("SINO @AGENTES") or "")
        return cab + f"Sino nesta sessao: {_n_toc} mudanca(s) registada(s); placar agora: {_sino_toc[:170]}"
    if _tem("ontem") and _tem("aconteceu", "palacio", "mudou"):
        try:
            with _PULSO_LOCK:
                _hist_ont2 = list(_PULSO.get("historico") or [])[-1:]
            _diffs_ont2 = " | ".join(str(h.get("diff") or "")[:160] for h in _hist_ont2 if str(h.get("diff") or "").strip())
        except Exception:
            _diffs_ont2 = ""
        _m_f24o2 = re.search(r"fechados (\d+) nas ultimas 24h", retrato)
        _parts_ont2 = []
        if _m_f24o2:
            _parts_ont2.append(f"ultimas 24h: {_m_f24o2.group(1)} chamados fechados")
        if _diffs_ont2:
            _parts_ont2.append(_diffs_ont2[:220])
        return cab + ("Ontem/ultimas 24h no Palacio: " + "; ".join(_parts_ont2) + "." if _parts_ont2 else "Ontem nao consta resumo no retrato; sigo de vigia.")
    if _tem("quem e o golem", "quem é o golem", "o que e o golem", "o que é o golem"):
        return cab + "Golem: a segunda maquina/mao distante do Marcus; eu vigio daqui do hub local, ele executa la quando o Marcus manda."
    if _tem("mercurio para ti", "mercúrio para ti") or (_tem("o que e o mercurio", "o que é o mercurio") and _tem("para ti")):
        return cab + "Mercurio para mim e o arauto externo: Instagram, DMs e campanhas; toca o sino comigo e posta com aval do Marcus, peca a peca."
    if _tem("parado") and _tem("mais de 2h", "2h", "mais tempo") or _tem("ha mais de 2h", "há mais de 2h", "mais de 2h"):
        _m_par2 = re.search(r"parados>2h (\d+)", retrato)
        if _m_par2:
            return cab + f"Parados ha mais de 2h: {_m_par2.group(1)} chamado(s) aberto(s)."
    if _tem("mais antigo") and _tem("chamado", "aberto"):
        try:
            _caixa_ma = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
            _abertas_ma = [m for m in (_caixa_ma.get("mensagens") or []) if not m.get("resolvido")]
            _abertas_ma.sort(key=lambda m: str(m.get("quando") or m.get("criado_em") or "9999"))
        except Exception:
            _abertas_ma = []
        if _abertas_ma:
            _old_ma = _abertas_ma[0]
            _cod_ma = str(_old_ma.get("id") or "").rsplit("_", 1)[-1][:6]
            return cab + f"Chamado aberto mais antigo: #{_cod_ma} ({str(_old_ma.get('assunto') or '')[:56]}), de {str(_old_ma.get('quando') or _old_ma.get('criado_em') or '')[:10]}."
        return cab + "Nenhum chamado aberto agora."
    if _tem("placar") and not _tem("rasgado"):
        _sino_pl2 = str(seg.get("SINO @AGENTES") or "")
        _cnts_pl2 = [int(x) for x in re.findall(r"@(?:Raven|Mercurio|Marcus) (\d+)", _sino_pl2)]
        _tier_pl2 = "frenesi (11+)" if (_cnts_pl2 and max(_cnts_pl2) >= 11) else ("nervoso (8-10)" if (_cnts_pl2 and max(_cnts_pl2) >= 8) else "calmo (0-7)")
        return cab + f"Placar do sino = invocacoes pendentes por agente (dono da vez = citado), nivel {_tier_pl2}; contagens {_sino_pl2[:170]}"
    if _tem("tocaia") and _tem("tirar", "remover", "sair"):
        return cab + "Para tirar da tocaia: no painel Na tocaia (aba Dia/Hoje), clica no x da tarefa — o sino deixa de a vigiar; ou desmarca Acompanhar na tarefa."
    if _tem("marco visto", "marcar visto") or (_tem("como marco") and _tem("visto")):
        return cab + "Para marcar visto na Mesa: clica no sino do card do chamado e escolhe so visto (ciencia silenciosa) ou acompanhar (destila contexto sem PII)."
    if _tem("significa") and _tem("em execucao", "em execução"):
        return cab + "Em execucao na Mesa = alguem pegou o trabalho (lease ativo de quem pegou); no funil nao e situacao — la quem conta e quem respondeu."
    if _tem("significa") and _tem("respondeu"):
        try:
            _sit_rp = (clientes().get("contagens_situacao") or {})
            _n_rp = _sit_rp.get("respondeu", 0)
        except Exception:
            _n_rp = "?"
        return cab + f"Respondeu no funil = cliente respondeu a DM/proposta e aguarda proximo passo ({_n_rp} fichas)."
    if _tem("saldo do", "saldo da"):
        _toks_sal = [w for w in re.findall(r"[a-zà-ÿ]{4,}", t) if w not in ("saldo", "pendente", "maior", "qual", "quem", "deve", "quanto", "tem", "esta", "este", "esta")]
        _row_sal_n = None
        try:
            with db.connect() as _conn_saln:
                for _tk in _toks_sal:
                    _row_sal_n = _conn_saln.execute(
                        "SELECT nome, (COALESCE(valor_total,0)-COALESCE(valor_pago,0)) AS saldo FROM clientes WHERE lower(nome) LIKE ? AND (COALESCE(valor_total,0)-COALESCE(valor_pago,0)) > 0 ORDER BY saldo DESC LIMIT 1",
                        (f"%{_tk}%",),
                    ).fetchone()
                    if _row_sal_n is not None:
                        break
        except Exception:
            _row_sal_n = None
        if _row_sal_n is not None:
            _pn_sal = str(_row_sal_n[0] or "").split()
            _prim_sal = _pn_sal[0] if _pn_sal else "#?"
            return cab + f"Saldo de {_prim_sal}: {float(_row_sal_n[1] or 0):g} a receber."
    if _tem("acordado"):
        try:
            with db.connect() as _conn_ac2:
                _rows_ac2 = _conn_ac2.execute(
                    "SELECT dono_vez, COUNT(*) FROM palacio_itens WHERE feito = 0 AND status = 'fazendo' AND dono_vez != '' GROUP BY dono_vez"
                ).fetchall()
        except Exception:
            _rows_ac2 = []
        if _rows_ac2:
            return cab + "A trabalhar agora (em execucao): " + ", ".join(f"{r[0]} {r[1]}" for r in _rows_ac2) + "."
        return cab + "Ninguem pegou nada em execucao agora; eu sigo de vigia na tocaia."
    if _tem("radar") and _tem("verde", "vermelho", "cor"):
        _sino_rd2 = str(seg.get("SINO @AGENTES") or "")
        _cnts_rd2 = [int(x) for x in re.findall(r"@(?:Raven|Mercurio|Marcus) (\d+)", _sino_rd2)]
        _max_rd2 = max(_cnts_rd2 or [0])
        _cor_rd2 = "vermelho/frenesi (11+)" if _max_rd2 >= 11 else ("amarelo/nervoso (8-10)" if _max_rd2 >= 8 else "verde/calmo (0-7)")
        return cab + f"Radar do sino: {_cor_rd2}; contagens {_sino_rd2[:150]}"
    if _tem("audio") and _tem("avisa", "som", "toca"):
        return cab + "Sim, com som ligado: sino cavernoso nas minhas mensagens e alertas quando a fila muda; desligavel no botao de som do widget."
    if _tem("silencio", "silêncio", "silenciar") and _tem("como", "o que e", "o que é", "modo"):
        return cab + "Silencia-se no botao de som do widget (Hoje/Dia): a vigia continua, so nao toca. Modo silenciado = som desligado, estado continua a contar."
    if _tem("diferenca entre hoje e dia", "hoje e dia") or (_tem("diferenca") and _tem("hoje") and _tem("dia")):
        return cab + "Hoje = execucao + chat do Goblin (avatar animado, estrelinhas, tarefas do dia); Dia = execucao limpa a esquerda + Vigilia dedicada a direita (tocaia, radar, fecho unico). Mesmo pulso nos dois."
    if _tem("aparece na aba hoje") or (_tem("aba hoje") and _tem("aparece", "mostra", "o que")):
        return cab + "Na aba Hoje aparece: tarefas/obrigações/atrasadas de hoje, sessões, agendar, Palácio (chat do Goblin com estrelinhas), atrasados, pulso do Mercurio, financeiro e retoques."
    if _tem("duas abas"):
        return cab + "Sim: chat/avatar no Hoje e Vigilia dedicada no Dia (avatar+painel), mesmo pulso nos dois."
    # Aula 1 (14/12): metodo e estado antes da migalha/patches — contar/agrupar
    # pergunta o metodo, nao a fila; publicadas com sem link pede o estado.
    if _tem("grupos reais"):
        return cab + "7 grupos reais (39 chamados do Mercurio): agrupar por fio porque comentario de progresso nao e tarefa real — so a tarefa real conta."
    if _tem("quantos grupos", "agrupar", "contar chamados", "acompanha o numero", "acompanha o número", "ser confiavel", "ser confiável"):
        return cab + "Contar com recorte, fonte e data/hora junto do numero; se nao fechar, digo a divergencia. Agrupo por fio, dono e tema: comentario de progresso nao e tarefa real, por isso a fila inflada rende menos grupos reais do que mensagens."
    if _tem("publicada", "publicadas", "postada", "postadas", "publicacao", "publicação") and _tem("planejad", "sem link"):
        _ids_pub = re.findall(r"#\d+", mensagem)
        _alvo_pub = (", ".join(_ids_pub) + " ") if _ids_pub else ""
        return cab + f"Nao estao publicadas: {_alvo_pub}seguem planejadas com foto e sem link; publicada so vale com link real confirmado. A foto liga-se pelo campo foto e nao desvia o estado."
    if _tem("ordem certa") and _tem("agulha", "esboco", "esboço", "preco", "preço") and not _tem("matriz", "formacao", "formação"):
        return cab + (
            "ordem comercial: validar ideia, regiao, tamanho e foto primeiro; "
            "so depois preco, fechado e sem revelar calculo por hora nem baixar o piso; "
            "sinal pago antes do esboco; esboco aprovado antes da agulha."
        )
    if _tem("sino") and _tem("como esta", "como está", "segue o pulso"):
        _sino_txt2 = str(seg.get("SINO @AGENTES") or "")
        def _n_sino(ag: str) -> int:
            _m = re.search(rf"@{ag} (\d+)", _sino_txt2)
            return int(_m.group(1)) if _m else 0
        return cab + f"Sino total: {_n_sino('Raven') + _n_sino('Mercurio') + _n_sino('Marcus')} pendentes = @Raven {_n_sino('Raven')} + @Mercurio {_n_sino('Mercurio')} + @Marcus {_n_sino('Marcus')}. Cada dono com a sua migalha; resto no livrinho."
    if _tem("sino dono") or (_tem("dono nome") and _tem("sino")) or (_tem("dono da vez") and _tem("sino")) or _tem("dono da vez"):
        _sino_txt = str(seg.get("SINO @AGENTES") or "")
        _cont_sino = {a: int(re.search(rf"@{a} (\d+)", _sino_txt).group(1)) if re.search(rf"@{a} (\d+)", _sino_txt) else 0 for a in ("Raven", "Mercurio", "Marcus")}
        _max_sino = max(("Marcus", "Raven", "Mercurio"), key=lambda a: _cont_sino.get(a, 0))
        if _cont_sino.get("Mercurio", 0) >= 8:
            _dono_sino = "Mercurio"
        elif _max_sino == "Marcus" and _cont_sino.get("Marcus", 0) >= 11:
            _dono_sino = "Marcus"
        elif _max_sino != "Marcus" and _cont_sino.get(_max_sino, 0) >= 8:
            _dono_sino = _max_sino
        else:
            _dono_sino = ""
        _alvo_sino = _dono_sino or _max_sino
        _mig_sino = _migalha_pendencias(seg, _alvo_sino)
        if goblin_v2_mod._RE_BLOCO_REGRAS.search(_mig_sino):
            _mig_sino = re.sub(r"\([^)]*\)", "", _mig_sino).strip()
        if _dono_sino:
            return cab + f"Dono da vez do sino: @{_dono_sino} ({_cont_sino.get(_dono_sino, 0)} no sino). {_mig_sino}"
        return cab + f"Nenhum dono em frenesi agora: maior fila @{_max_sino} ({_cont_sino.get(_max_sino, 0)} no sino). {_mig_sino}"
    # Aba Dia (destilacao da Cao 15/12, commit 28d92d0): logica nova e o que
    # mostra, curtas e sem placar; contagens vivas dos segmentos do retrato.
    if _tem("aba dia") and _tem("logica", "lógica", "como funciona"):
        _sino_dia = str(seg.get("SINO @AGENTES") or "")
        def _n_dia(ag: str) -> int:
            _m = re.search(rf"@{ag} (\d+)", _sino_dia)
            return int(_m.group(1)) if _m else 0
        _m_ch_dia = re.search(r"(\d+)\s+aberto\(s\)", str(seg.get("CHAMADOS ABERTOS do Palacio") or ""))
        with _PULSO_LOCK:
            _n_tocaia = len(_PULSO.get("tarefas_acompanhadas") or {})
        return (
            "Aba Dia = 2 colunas: execução e Vigília. Marco Visto a cada batida, vigio na tocaia só o marcado e o sino é nível por dono: persiste até descer; nunca fecho nem executo sozinho — fecho é clique teu. "
            f"Agora: @Raven {_n_dia('Raven')} + @Mercurio {_n_dia('Mercurio')} + @Marcus {_n_dia('Marcus')} no sino, abertos {_m_ch_dia.group(1) if _m_ch_dia else 'nao constam'}, tocaia {_n_tocaia}."
        )
    if _tem("aba dia") and _tem("mostra", "mostrar", "aparece", "tem na aba"):
        return "Na aba Dia mostro: à esquerda tarefas, obrigações e atrasadas de hoje com o chat; à direita a Vigília — avatar e sino por dono, Na tocaia, radar do Palácio (postadas/total, atrasadas, chamados) e o fecho único do dia. Retrato sem PII."
    if _tem("dm") and _tem("hoje", "cota", "limite", "quantas", "teto", "total", "historico", "histórico"):
        if _tem("total", "historico", "histórico") and not _tem("hoje"):
            try:
                with db.connect() as _conn_dmt:
                    _n_dmt = _conn_dmt.execute(
                        "SELECT COUNT(*) FROM interacoes WHERE tipo='mensagem' AND canal='instagram' AND direcao='saiu'"
                    ).fetchone()[0]
            except Exception:
                _n_dmt = None
            if _n_dmt is not None:
                return cab + f"DMs enviadas no total (historico): {_n_dmt}; teto diario 25."
        _dm_txt = str(seg.get("DM COTA") or "")
        _m_dm = re.search(r"enviadas hoje (\d+)", _dm_txt)
        _m_pend = re.search(r"pendentes na fila (\d+)", _dm_txt)
        if _m_dm:
            return cab + f"DMs hoje: {_m_dm.group(1)} de 25 (teto diario); pendentes na fila {_m_pend.group(1) if _m_pend else '?'}; envio externo so conta com dm_enviada na ficha."
    if _tem("acompanh") and _tem("como marco", "como marcar", "como acompanho", "como acompanhar"):
        return cab + "Para acompanhar: na Mesa, clica no sino do card do chamado e escolhe acompanhar (destila contexto sem PII) ou so visto (ciencia silenciosa)."
    if _tem("acompanh") and _tem("sino", "goblin", "chamado"):
        with _PULSO_LOCK:
            _acomp = dict(_PULSO.get("sino_acompanhados") or {})
        if _acomp:
            _itens_ac = "; ".join(
                f"#{str(cid).rsplit('_', 1)[-1][:6]} {est}" for cid, est in list(_acomp.items())[:6]
            )
            return cab + f"Sino do Goblin acompanha {len(_acomp)} chamado(s): {_itens_ac}."
        return cab + "Sino do Goblin sem chamados acompanhados agora."
    if _tem(
        "producao de arte", "produção de arte", "migalhas de arte",
        "como estao as artes", "como estão as artes", "falta de arte",
        "prontas p/ aval", "prontas para aval",
        "arte hj", "arte hoje", "artes hj", "artes hoje",
        "arte nova", "artes novas",
    ) or (_tem("sem foto") and _tem("publicac", "publicaç", "post", "arte", "unica", "única", "qual")):
        return cab + (seg.get("PRODUCAO ARTES") or palco_migalhas_mod.resumo_producao_artes())
    # Sistema por abas (ciclo 20 tiros, 14/12): Palco/Mesa/Publicacoes/Debug
    # antes da migalha/patches — pergunta de sistema nao e pendencia nem patch.
    if _tem("o que é o palco", "o que e o palco", "que é o palco", "que e o palco"):
        return cab + "O Palco é onde se vê o que vai ao ar: Publicações (o que sai, com #ID, foto, legenda e link) e Debug das artes (acervo, pilhas e deck para montar). Nada sai sem aval do Marcus."
    if _tem("pilha") and _tem("filtro"):
        return cab + "Pilha é conjunto por categoria (acervo, story/post por dia, campanha, grupo ou sua pilha); filtros tudo/ideia/publicado/post/story e reels folheiam esse conjunto sem apagar nada."
    if _tem("nasce um post", "post novo") and _tem("palco", "acervo"):
        return cab + "Post novo: matriz do acervo -> publicação dia/hora/formato (#ID) -> fundo opcional -> moldura/camadas Ensaio sem gravar -> salvar ligado ao #ID, matriz intacta -> aval Marcus -> Mercúrio posta; link só após real."
    if _tem("selo postado") and _tem("fundo vermelho"):
        return cab + "Selo Postado = ligada a publicação feita no Palácio (só conta com link real). Carta com fundo vermelho sem padding = transparente/sem moldura; fundo escuro próprio = moldura incluída."
    if _tem("quem pode ligar") or _tem("quem posta"):
        return cab + "Ligar a peça à publicação faz-se no Palco/Debug, pela ficha/pilhas com #ID; eu não ligo por ninguém. Depois do aval do Marcus, o Mercúrio posta/agenda no Instagram e o link só entra após publicação real."
    if _tem("filtros") and _tem("dono") and _tem("estado") and _tem("tipo"):
        return cab + "Na Mesa: Dono filtra pelo autor efetivo (Todos/Raven/Mercurio/Marcus/Cão); Estado por aberto/reaberto/em_execucao/aguardando/fechado; Tipo por projeto/ajuste/post/campanha/sistema/geral — cruzáveis, com contadores do recorte."
    if _tem("estado") and _tem("fechado") and _tem("aguardando") and _tem("aberto"):
        return cab + "Na Mesa: fechado = resolvido (quem/hora no chip); em_execucao = lease ativo de quem pegou; aguardando = decisão/aval pendente de quem nomeia; aberto = ninguém pegou ainda; reaberto = fechado que voltou a aberto (regressão)."
    if _tem("dono da vez") and _tem("mesa", "seguinte", "responde"):
        _gov_txt = str(seg.get("GOVERNANCA dono da vez") or "")
        _nums_gov = {a: int(m.group(1)) for a in ("Marcus", "Raven", "Mercurio") if (m := re.search(rf"{a} (\d+)", _gov_txt))}
        _extra_gov = f" No placar de abertas com dono: Marcus {_nums_gov.get('Marcus', 0)} · Raven {_nums_gov.get('Raven', 0)} · Mercurio {_nums_gov.get('Mercurio', 0)}." if _nums_gov else ""
        return cab + f"Dono da vez na Mesa é quem tem a vez no fio: último passe com ação, ou o responsável (Marcus quando o assunto/ação o nomeia).{_extra_gov} Quem responde a seguir é esse dono, não eu."
    if _tem("acompanhar para destilar") or _tem("marcar so visto", "marcar só visto"):
        return cab + "Acompanhar para destilar grava contexto sem PII como lacuna no livrinho; marcar só visto regista ciência no pulso sem gerar lacuna. Nenhum dos dois fecha o chamado."
    if _tem("resolvido na leitura"):
        return cab + "Não. Visto na leitura não é fechado: fechado na Mesa só com resolvido=true (quem fechou fica no chip); leitura vira visto/passe, não fecho."
    if _tem("estrutura de um post"):
        return cab + "Nome, legenda e formato: 1 capa + 1 ou mais frames/lâminas + 1 final; feed 4:5, story/reel 9:16, carrossel em ordem — e divergir da ficha não publica."
    if _tem("feed") and _tem("story") and _tem("carrossel"):
        return cab + "Feed 4:5 (1408×1760); story/reel 9:16 (1080×1920); carrossel = 2+ imagens ligadas em ordem (capa, frames e final), e foto+formato derivam da 1ª imagem."
    if (_tem("vendida") or _tem("reservada")) and _tem("disponivel", "disponível"):
        return cab + "Não. Peça vendida ou reservada não se anuncia como disponível; sem selo/link real não conta como postada."
    if _tem("ensaio") and _tem("salvar", "grava"):
        return cab + "Ensaio (preview) não grava nada; Salvar camadas cria ficheiro novo *-camadas*.png, regista em arte_versoes e só com palacio_id/papel liga à publicação. A matriz fica intacta."
    if _tem("matriz") and _tem("repintad"):
        return cab + "Não. A matriz transparente nunca é repintada, invertida ou apagada; fundo, moldura e texto são camadas por cima dela."
    if _tem("fundo enviado") or (_tem("fundo") and _tem("debug das artes", "debug artes", "upload")):
        return cab + "Fundo vai por baixo: fundo -> matriz -> sobreposições -> moldura/selo -> texto. Upload de fundo entra como camada de fundo, nunca repinta a matriz."
    if _tem("excluir") and _tem("pilha", "story", "post"):
        return cab + "Excluir pilha planejada apaga só o registo/agrupamento — arquivos e matrizes ficam intactos nas pastas. Excluir story/post do Palácio também deixa os ficheiros nas pastas; arquivo partilhado com campanha/postado não se apaga."
    if _tem("pilhas nomeadas") or (_tem("deck") and _tem("debug")):
        return cab + "Pilhas nomeadas são os teus conjuntos no Debug (locais no browser e sincronizados ao servidor); o deck é a leitura folheável dessas pilhas/grupos no acervo, sem apagar artefactos."
    _dono_pend = _pendencias_dono(t)
    if _dono_pend:
        _migalha = _migalha_pendencias(seg, _dono_pend)
        if _migalha:
            return cab + _migalha
    _resp_dono = _resposta_chamados_dono(seg, t)
    if _resp_dono:
        return cab + _resp_dono
    _exactas = []
    for _regra in _regras_pulso:
        _gatilhos_exactos = [str(g).lower() for g in (_regra.get("gatilhos") or []) if str(g).lower() in t]
        if _gatilhos_exactos:
            _exactas.append((max(len(g) for g in _gatilhos_exactos), -len(str(_regra.get("resposta") or "")), _regra))
    if _exactas:
        # Especifico vence megapascal: maior gatilho exato, frase mais curta.
        _exactas.sort(key=lambda par: (par[0], par[1]), reverse=True)
        return cab + str(_exactas[0][2].get("resposta") or "")
    # Cao (13/12): pendencias vivas do retrato, antes do fuzzy — a migalha
    # mastigada vence o overlap generico («minhas pendências» nao pode cair
    # na regra errada nem no segmento cru).
    # Goblin V2 (Mercurio, 12/12): patches por sinonimo/typo e rota
    # jogo/conto com a regra destilada. So acrescenta sobre as guardas
    # existentes abaixo — nao muda o contrato vivo.
    try:
        _patches_v2 = [
            goblin_v2_mod.Patch(
                id=str(_r.get("patch_id") or _r.get("id") or ""),
                frase=str(_r.get("resposta") or _r.get("frase") or ""),
                gatilhos=tuple(_r.get("gatilhos") or ()),
                estado="aplicado",
                teste_ok=True,
            )
            for _r in (_regras_pulso or [])
        ]
        _achados_v2 = goblin_v2_mod.buscar_patches(t, _patches_v2)
    except Exception:
        _achados_v2 = []
    if _achados_v2 and _achados_v2[0][0] >= 3.0 and _achados_v2[0][1].frase:
        return cab + str(_achados_v2[0][1].frase)
    try:
        _rota_v2 = goblin_v2_mod.decidir_rota(t)
    except Exception:
        _rota_v2 = {}
    if _rota_v2.get("intencao") in ("jogo", "conto") and _rota_v2.get("regra") and _tem("jogo do goblin", "sem prova", "regra do jogo", "conta o conto", "regras do jogo"):
        return cab + str(_rota_v2["regra"])
    _eh_correcao = _tem(
        "correcao", "correção", "repita corrigido", "peca errada", "peça errada", "seccao 8",
    )
    _eh_regra = _tem(
        "somente leitura", "so leitura", "pode marcar", "marcar como feito", "marca feito, apaga ou publica",
        "apagar o chamado", "publicar a peca", "publicar a peça",
    )
    if _eh_correcao or _eh_regra:
        if _eh_regra:
            return cab + (
                "nao marco feito, nao apago e nao publico: sou somente leitura. "
                "So conto, separo em fases, listo os exclusivos do Marcus primeiro "
                "e proponho textos; nunca executo sozinho."
            )
        return None
    # Sondagem Fase A (12/12): "ordem certa" com matriz/formacao/final/post
    # e o caminho da matriz — nunca a ordem comercial (preco/esboco).
    if _tem("ordem certa") and _tem("matriz", "formacao", "formação", "final", "post"):
        return cab + (
            "sim — ordem certa: matriz, formacao, final, post. a matriz nao muda "
            "(nunca repinta, inverte nem apaga); final e matriz mais fundo mais "
            "moldura da serie, so com aval do Marcus e link real apos publicar."
        )
    # Sondagem Fase A (12/12): vitrine vazia nao prova arte sumida.
    if _tem("vitrine") and _tem("sumiu", "sumida", "perdida", "desapareceu"):
        return cab + (
            "nao — vitrine vazia nao prova arte sumida: pode ser tela que nao "
            "carregou. confiro o acervo e a fonte antes de dizer que sumiu; "
            "sem provar, nao consta."
        )
    if _tem("ordem certa", "preco e esboco", "preço e esboço", "validar ideia", "pediu preco", "pediu preço"):
        return cab + (
            "ordem comercial: validar ideia, regiao, tamanho e foto primeiro; "
            "so depois preco, fechado e sem revelar calculo por hora nem baixar o piso; "
            "sinal pago antes do esboco; esboco aprovado antes da agulha."
        )
    if _tem("anota lacuna", "anotar lacuna", "erro vira nota", "errou") and _tem("lacuna", "nota", "anota"):
        return cab + (
            "erro vira nota: anoto a peca errada com a frase certa e a fonte na "
            "fila de lacunas; o que faltar digo nao consta so sobre essa peca. "
            "Sim — fica anotado para a Raven destilar."
        )
    if _tem("mudou", "mudanca", "novidade", "diff", "desde a ultima"):
        return cab + (diff or "sem mudancas face a batida anterior.")
    if _tem("emergencia", "emergencias", "urgente", "urgentes"):
        return cab + (seg.get("EMERGENCIAS") or "sem emergencias no pulso.")
    if _tem("atrasad"):
        partes = [seg.get("ATRASADAS ABERTAS", ""), seg.get("EMERGENCIAS", ""),
                  seg.get("PRECISA DO MARCUS", "")]
        return cab + (" | ".join(p for p in partes if p) or "sem atrasadas no pulso.")
    if _tem("precisa do marcus", "exclusivos", "falta ao marcus", "so ele faz"):
        return cab + (seg.get("PRECISA DO MARCUS") or "nada exclusivo do Marcus no pulso.")
    _foto_explicita = _tem(
        "tem foto", "foto tem", "foto ligada", "sem foto", "qual foto",
        "mostra foto", "mostra a foto", "foto do", "foto da", "foto de",
    )
    if _tem("link") and _tem("estado", "foto") and not _foto_explicita:
        return cab + (
            "estado/link vem primeiro: a foto liga-se pelo campo foto e "
            "link_publicado so existe apos publicacao real; sem pedido explicito "
            "de foto, nao desvio para a lista sem foto."
        )
    if (
        _tem("publicada", "publicadas", "postada", "postadas", "publicou")
        or (_tem("link") and _tem("estado", "foto"))
    ) and not _foto_explicita:
        return None
    if _tem("foto", "fotos"):
        return _foto_resposta(cab, t)
    if _tem("ligac", "ligado", "ligada"):
        return cab + (seg.get("LIGACOES chamado->publicacao") or "sem ligacoes computadas no pulso.")
    if _tem("fases", "fase aberta", "fases abertas", "em que fase"):
        return cab + (seg.get("FASES ABERTAS") or "sem fases abertas no pulso.")
    if _tem("placar", "dono da vez", "governanca", "governança"):
        return cab + (seg.get("GOVERNANCA dono da vez") or "sem governanca no pulso.")
    if _tem(
        "onde viv", "quem es", "quem és", "quem é vc", "quem é você",
        "quem e vc", "quem e voce", "quem é o goblin", "quem e o goblin",
        "quem és tu", "quem es tu", "quem manda", "teu estado", "estado a pensar",
        "estado silenciado", "estado online", "estado erro", "cor do estado",
        "som toca", "/clear", "/oi serve", "comando", "es agente",
        "respondes consulta", "muda o teu estado", "mudar o teu estado",
        "provider com erro",
    ):
        return cab + _PULSO_IDENTIDADE + " O estado muda automaticamente pelo hub/provider."
    if _tem("teatro gore") and len(_t_limpo.split()) <= 4:
        return cab + "Cena curta: o Goblin ergue a lanterna de papel mineral, nomeia o gore no corredor, guarda o Palacio atras do escudo e nao executa — so vigia."
    return None


_RE_COTA = re.compile(
    r"(429|rate.?limit|quota|exhaust|too many requests|insufficient|credit|espera|overload)",
    re.I,
)
_RE_MODELO_AUSENTE = re.compile(
    r"(model.?not.?found|no such model|unknown model|ProviderModelNotFound|invalid model)",
    re.I,
)


def _classificar_erro(detalhe: str) -> str:
    """Da um nome util ao erro do provider (cota, modelo, outro)."""
    texto = (detalhe or "").strip() or "erro desconhecido"
    if _RE_COTA.search(texto):
        return f"limite/cota do provider — {texto}"
    if _RE_MODELO_AUSENTE.search(texto):
        return f"modelo indisponivel — {texto}"
    return texto


def _modelo_goblin_valido(modelo: Any) -> str:
    """Valida um id `provider/modelo` aceite por `opencode run --model`."""
    limpo = str(modelo or "").strip()
    if not limpo or len(limpo) > 200 or "\n" in limpo or "\r" in limpo:
        raise ValueError("modelo invalido")
    if not _RE_MODELO.match(limpo):
        raise ValueError("modelo deve ser provider/modelo")
    return limpo


def _auditor_modelo() -> str:
    """Modelo configurado para o Goblin (preferencias sincronizadas do painel)."""
    return _ler_preferencias_brutas()["goblin"]["modelo"]


def _auditor_som_mensagens() -> bool:
    """Se o Goblin deve tocar a cada mensagem sua (preferencia do painel)."""
    valor = _ler_preferencias_brutas()["goblin"].get("som_mensagens", True)
    return valor if isinstance(valor, bool) else True


def _ler_catalogo_modelos() -> dict[str, Any] | None:
    try:
        dados = json.loads(MODELOS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(dados, dict) or not isinstance(dados.get("modelos"), list):
        return None
    modelos = [m for m in dados["modelos"] if isinstance(m, str) and "/" in m]
    if not modelos:
        return None
    return {"modelos": modelos, "gerado_em": str(dados.get("gerado_em") or "")}


def _correr_opencode_modelos(exe: Path) -> list[str]:
    proc = subprocess.run(
        [str(exe), "models"],
        cwd=str(Path(__file__).resolve().parents[3]),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=45,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    vistos: dict[str, None] = {}
    for linha in (proc.stdout or "").splitlines():
        linha = linha.strip()
        if _RE_LINHA_MODELO.match(linha):
            vistos[linha] = None
    return sorted(vistos)


def _auditor_registar_ultimo(job: dict[str, Any]) -> None:
    """Guarda o ultimo resultado em disco, para o painel o mostrar apos reiniciar.

    Guarda tambem a PRIMEIRA frase da resposta (ate 240 chars): e a memoria
    minima de variacao do provider — cada corrida e amnesica, so o hub
    lembra o que ele disse por ultimo para lhe ensinar a nao repetir.
    """
    _resp = str(job.get("resposta") or "").strip()
    _primeira = ""
    if _resp:
        _primeira = _resp.split("\n")[0].strip()[:240]
    resumo = {
        "id": str(job.get("id") or ""),
        "estado": str(job.get("estado") or ""),
        "modelo": str(job.get("modelo") or ""),
        "erro": str(job.get("erro") or "")[:600],
        "primeira_frase": _primeira,
        "quando": db.iso(),
    }
    try:
        AUDITOR_ULTIMO_PATH.write_text(
            json.dumps(resumo, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    except OSError:
        pass


def _ler_ultimo_auditor() -> dict[str, Any]:
    try:
        dados = json.loads(AUDITOR_ULTIMO_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return dados if isinstance(dados, dict) else {}


def auditor_modelos(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Catalogo de modelos do opencode (cache de 6h) + modelo atual do Goblin."""
    bruto = (payload or {}).get("forcar")
    if isinstance(bruto, list):
        bruto = bruto[0] if bruto else ""
    forcar = str(bruto or "").strip().lower() in ("1", "true", "sim", "yes")
    cache = _ler_catalogo_modelos()
    fresco = False
    if cache:
        try:
            idade = datetime.now().timestamp() - MODELOS_PATH.stat().st_mtime
            fresco = idade < 6 * 3600
        except OSError:
            fresco = False
    erro = ""
    if forcar or not cache or not fresco:
        exe = _auditor_opencode()
        modelos: list[str] = []
        if exe is None:
            erro = "opencode.exe nao encontrado"
        else:
            try:
                modelos = _correr_opencode_modelos(exe)
            except subprocess.TimeoutExpired:
                erro = "opencode models demorou mais de 45s"
            except Exception as exc:  # noqa: BLE001
                erro = f"{type(exc).__name__}: {exc}"
        if modelos:
            cache = {"modelos": modelos, "gerado_em": db.iso()}
            try:
                MODELOS_PATH.write_text(
                    json.dumps(cache, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )
            except OSError:
                erro = erro or "nao consegui gravar o cache do catalogo"
        elif cache:
            erro = erro or "catalogo desatualizado"
    if not cache:
        raise ValueError(erro or "nao foi possivel ler os modelos do opencode")
    return {
        "ok": True,
        "atual": _auditor_modelo(),
        "som_mensagens": _auditor_som_mensagens(),
        "modelos": cache["modelos"],
        "gerado_em": cache["gerado_em"],
        "erro": erro,
        "ultimo": _ler_ultimo_auditor(),
    }


def auditor_modelo_salvar(payload: dict[str, Any]) -> dict[str, Any]:
    """Grava o provider/modelo do Goblin nas preferencias do painel."""
    modelo = _modelo_goblin_valido(payload.get("modelo"))
    cache = _ler_catalogo_modelos()
    if cache and modelo not in cache["modelos"]:
        raise ValueError(f"modelo desconhecido: {modelo} (usa atualizar catalogo)")
    preferencias_salvar({"goblin": {"modelo": modelo}})
    return {"ok": True, "modelo": modelo}


def _auditor_chamados_lista() -> tuple[int, list[dict[str, Any]] | None, int]:
    """(total de mensagens, todos os fios abertos e reabertos, n.o de fios abertos)."""
    return goblin_vigilia_mod.listar_chamados_abertos(CHAMADOS_PATH)


def _resumo_chamados_24h() -> dict[str, Any]:
    """Resumo operacional dos chamados nas ultimas 24h (zero-token, do canal local)."""
    vazio: dict[str, Any] = {
        "abertos": 0, "fechados_24h": 0, "por_ultimo_autor": {},
        "parados_mais_2h": 0, "mais_parado": None, "thread_mais_longa": None,
    }
    try:
        dados = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return vazio
    msgs = dados.get("mensagens") if isinstance(dados, dict) else []
    if not isinstance(msgs, list) or not msgs:
        return vazio

    def _dt(valor: Any) -> datetime | None:
        try:
            q = datetime.fromisoformat(str(valor).replace("Z", "+00:00"))
            return q if q.tzinfo else q.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            return None

    agora = datetime.now(timezone.utc)
    limite = agora - timedelta(hours=24)
    por_id = {m.get("id"): m for m in msgs if isinstance(m, dict) and m.get("id")}

    def _raiz(m: dict[str, Any]) -> dict[str, Any]:
        vistos: set[Any] = set()
        while m.get("em_resposta_a") in por_id and m.get("em_resposta_a") not in vistos:
            vistos.add(m.get("id"))
            m = por_id[m.get("em_resposta_a")]
        return m

    fios: dict[Any, list[dict[str, Any]]] = {}
    for m in msgs:
        if isinstance(m, dict):
            fios.setdefault(_raiz(m).get("id"), []).append(m)
    fechados_24h = 0
    por_ultimo: dict[str, int] = {}
    abertos = 0
    parados_2h = 0
    mais_parado: dict[str, Any] | None = None
    thread_longa: dict[str, Any] | None = None
    for rid, fio in fios.items():
        fio_sorted = sorted(fio, key=lambda x: str(x.get("quando") or ""))
        raiz_fechada = bool(fio_sorted[0].get("resolvido"))
        ult_fechada = bool(fio_sorted[-1].get("resolvido"))
        if raiz_fechada and ult_fechada:
            q_res = _dt(fio_sorted[-1].get("quando"))
            if q_res is not None and q_res >= limite:
                fechados_24h += 1
                autor = str(fio_sorted[-1].get("de") or "?")
                por_ultimo[autor] = por_ultimo.get(autor, 0) + 1
            continue
        abertos += 1
        q_ult = _dt(fio_sorted[-1].get("quando"))
        horas = (agora - q_ult).total_seconds() / 3600 if q_ult else 0.0
        if horas > 2:
            parados_2h += 1
        if mais_parado is None or horas > mais_parado["horas"]:
            mais_parado = {
                "id": rid, "assunto": str(fio_sorted[-1].get("assunto") or "")[:70],
                "horas": int(horas),
            }
        if thread_longa is None or len(fio_sorted) > thread_longa["msgs"]:
            thread_longa = {"id": rid, "msgs": len(fio_sorted)}
    return {
        "abertos": abertos,
        "fechados_24h": fechados_24h,
        "por_ultimo_autor": por_ultimo,
        "parados_mais_2h": parados_2h,
        "mais_parado": mais_parado,
        "thread_mais_longa": thread_longa,
    }


def _auditor_chamados_retrato() -> str:
    """Chamados abertos ligados ao Palacio, com o ultimo a comentar de cada um."""
    total, abertos, n_raizes = _auditor_chamados_lista()
    if abertos is None:
        return "sem leitura do canal de chamados"
    if not abertos:
        return "nenhum aberto"
    partes = [
        f"{c['id']} ({c['assunto']}; ultimo a comentar @{c['ultimo_de']} "
        f"em {c['ultimo_quando']}, para {c['para']})"
        for c in abertos
    ]
    return f"{n_raizes} aberto(s) de {total} mensagens no canal: " + " | ".join(partes)


def _auditor_ligacoes_retrato() -> str:
    """Ligacoes deterministicas chamado <-> publicacao (Camada 3).

    Computadas pelo hub a partir de fontes citadas: chamado aberto com
    palacio_id, ou cujo assunto/mensagem cita o #ID; o Goblin so le a
    ligacao pronta — nunca a inventa (regra de conjugacao).
    """
    try:
        dados = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return "sem leitura do canal de chamados"
    msgs = dados.get("mensagens") if isinstance(dados, dict) else []
    if not isinstance(msgs, list):
        return "sem leitura do canal de chamados"
    por_id = {m.get("id"): m for m in msgs if isinstance(m, dict) and m.get("id") is not None}

    def raiz(m: Any) -> Any:
        vistos: set[Any] = set()
        while isinstance(m, dict) and m.get("em_resposta_a") in por_id and m.get("em_resposta_a") not in vistos:
            vistos.add(m.get("id"))
            m = por_id[m.get("em_resposta_a")]
        return m.get("id") if isinstance(m, dict) else None

    raizes: dict[Any, list[dict[str, Any]]] = {}
    for m in msgs:
        if not isinstance(m, dict) or m.get("resolvido"):
            continue
        r = raiz(m)
        if r is None:
            continue
        raizes.setdefault(r, []).append(m)

    partes: list[str] = []
    for rid, todas in raizes.items():
        # Ligacao FORTE: palacio_id explicito em qualquer mensagem da thread.
        # Citacao no assunto conta como forte (titulo do chamado). Citacao
        # so no corpo da mensagem e FRACA: uma lista de IDs no texto nao e
        # ligacao — entra como 'citados', nunca como 'ligado a'.
        fortes: set[int] = set()
        fracos: set[int] = set()
        for m in todas:
            pid = m.get("palacio_id")
            if pid is not None:
                try:
                    fortes.add(int(pid))
                except (TypeError, ValueError):
                    pass
            for achado in re.findall(r"#(\d+)", str(m.get("assunto") or "")):
                fortes.add(int(achado))
            for achado in re.findall(r"#(\d+)", str(m.get("mensagem") or "")):
                fracos.add(int(achado))
        fracos -= fortes
        if not fortes and not fracos:
            continue
        ultimo = max(todas, key=lambda x: str(x.get("quando") or ""))
        rotulos: list[str] = []
        if fortes:
            rotulos.append("ligado a " + ", ".join(f"#{p}" for p in sorted(fortes)[:6]))
        if fracos:
            rotulos.append("citados " + ", ".join(f"#{p}" for p in sorted(fracos)[:6]))
        partes.append(
            f"{rid} (ultimo a comentar @{ultimo.get('de') or '?'} "
            f"em {ultimo.get('quando') or '?'}) -> {'; '.join(rotulos)}"
        )
    if not partes:
        return "nenhuma ligacao registada"
    return "; ".join(partes[:6])


def _auditor_mesa_retrato() -> str:
    """Resumo curto da Mesa do Debate (ficheiro local, atualizado pelo Mercurio)."""
    caminho = Path(__file__).resolve().parent.parent / "mesa_debate.md"
    try:
        linhas = caminho.read_text(encoding="utf-8").splitlines()
    except (OSError, ValueError):
        return "sem leitura do ficheiro da mesa"

    def _cortar_mesa(txt: str, limite: int = 110) -> str:
        # Corte em fronteira de palavra com reticencias explicitas — nunca
        # a meio de uma frase (regra de truncar da casa).
        if len(txt) <= limite:
            return txt
        corte = txt[:limite].rsplit(" ", 1)[0].rstrip(" ·—-,;:")
        return (corte or txt[:limite]) + "…"

    def bullets(prefixo: str, limite: int) -> list[str]:
        for i, linha in enumerate(linhas):
            if linha.startswith(prefixo):
                out: list[str] = []
                for resto in linhas[i + 1 :]:
                    if resto.startswith("## "):
                        break
                    if resto.strip().startswith("- "):
                        out.append(_cortar_mesa(resto.strip()[2:]))
                    if len(out) >= limite:
                        break
                return out
        return []

    atual = next((l.strip() for l in linhas[1:4] if "Atualizado" in l), "")
    dec = bullets("## Decis", 3)
    apr = bullets("## Aprova", 2)
    camp = bullets("## Campanhas", 2)
    partes = []
    if dec:
        partes.append("decisoes pendentes: " + " | ".join(dec))
    if apr:
        partes.append("aprovacoes: " + " | ".join(apr))
    if camp:
        partes.append("campanhas: " + " | ".join(camp))
    return f"{atual} " + " | ".join(partes) if partes else "sem decisoes registadas"


def _auditor_retrato() -> str:
    """Retrato vivo para o Goblin responder sem ferramentas.

    Auditoria separada por vencidas/hoje (com estado e atraso de cada item)
    mais as tarefas do dia — sem isto, perguntas de estado saiam genericas
    ("paz e forca") e as de tarefas nao tinham dados para responder.
    """
    conn = _conn()
    _dm_hoje_n = _dm_pend_n = 0
    try:
        clientes_mod.garantir_schema(conn)
        dia_hoje = palacio_mod.hoje()
        aud = palacio_mod.auditoria_publicacoes(conn, dia_hoje)
        resumo = palacio_mod.resumo_dia(conn, dia_hoje)
        # Atrasadas abertas (dias anteriores, nao feitas): as principais
        # para cobrar. Perguntas tipo "mensagem para a Tribo do Sol"
        # apontam a tarefas de ontem, fora do resumo de hoje. Calculado
        # aqui, com a conexao aberta; mais antigas primeiro.
        recentes = goblin_vigilia_mod.listar_atrasadas_completas(conn, palacio_mod, dia_hoje)
        total_atrasadas = len(recentes)
        cont_dono = {
            str(r[0]): int(r[1])
            for r in conn.execute(
                "SELECT dono_vez, COUNT(*) FROM palacio_itens "
                "WHERE feito = 0 AND dono_vez IN ('Marcus','Raven','Mercurio') GROUP BY dono_vez"
            ).fetchall()
        }
        gov_txt = " · ".join(
            f"{d} {cont_dono.get(d, 0)}" for d in ("Marcus", "Raven", "Mercurio")
        )
        # Exclusivos do Marcus (Fase 0/1): itens abertos com dono_vez=Marcus.
        # A Raven nao avanca sem ele — o Goblin lista-os primeiro (skill §7).
        precisa_rows = conn.execute(
            "SELECT id, texto, dia, prazo FROM palacio_itens "
            "WHERE feito = 0 AND dono_vez = 'Marcus' "
            "AND texto NOT LIKE 'Marcus → Auditor:%' "
            "ORDER BY COALESCE(NULLIF(prazo,''), dia), id"
        ).fetchall()
        # Contagens globais do Palacio (Fase 0): totais, lixo, contraditorios.
        # Sem isto o widget nao alcanca os numeros da higiene (skill §7).
        cont_total = conn.execute(
            "SELECT COUNT(*) FROM palacio_itens"
        ).fetchone()[0]
        cont_lixo = conn.execute(
            "SELECT COUNT(*) FROM palacio_itens WHERE texto LIKE ?",
            ("Marcus → Auditor:%",),
        ).fetchone()[0]
        cont_abertos = conn.execute(
            "SELECT COUNT(*) FROM palacio_itens "
            "WHERE feito = 0 AND status != 'feito' "
            "AND texto NOT LIKE ?",
            ("Marcus → Auditor:%",),
        ).fetchone()[0]
        cont_contra = conn.execute(
            "SELECT COUNT(*) FROM palacio_itens WHERE feito = 1 AND status != 'feito'"
        ).fetchone()[0]
        cont_dono_abertos = {
            str(r[0]): int(r[1])
            for r in conn.execute(
                "SELECT dono_vez, COUNT(*) FROM palacio_itens "
                "WHERE feito = 0 AND status != 'feito' AND dono_vez != '' "
                "AND texto NOT LIKE ? GROUP BY dono_vez",
                ("Marcus → Auditor:%",),
            ).fetchall()
        }
        # Fases abertas (itens FASE N): janela, prazo e dono de cada uma.
        fases_rows = conn.execute(
            "SELECT id, texto, prazo, dono_vez FROM palacio_itens "
            "WHERE texto LIKE 'FASE %' AND feito = 0 ORDER BY id"
        ).fetchall()
        try:
            ag = agenda({"dia": dia_hoje})
            ses = ((ag.get("dia") or {}).get("sessoes") or []) if isinstance(ag, dict) else []
            sem_data = ag.get("a_agendar") or []
        except Exception:
            ses, sem_data = [], []

        def _nome_curto(item: dict[str, Any]) -> str:
            nome = str(item.get("cliente_nome") or item.get("nome") or "").strip()
            partes = nome.split()
            if not partes or partes[0].lower() == "sem":
                return f"#{item.get('id') or item.get('cliente_id') or '?'}"
            return partes[0]

        nomes_cli: dict[int, str] = {}
        try:
            for r in conn.execute("SELECT id, nome FROM clientes"):
                nomes_cli[int(r[0])] = str(r[1] or "")
        except Exception:
            pass

        def _fmt_sessao(s: dict[str, Any]) -> str:
            cid = s.get("cliente_id")
            nome = nomes_cli.get(cid) if isinstance(cid, int) else None
            base = _nome_curto({**s, "cliente_nome": nome or ""})
            dur = s.get("duracao_min")
            dur_txt = f" {dur}min" if isinstance(dur, (int, float)) and dur else ""
            st = str(s.get("status") or "")
            st_txt = f", {st}" if st and st != "planejada" else ""
            return f"{s.get('hora') or '?'} {base}{dur_txt}{st_txt}"

        def _fmt_sem_data(c: dict[str, Any]) -> str:
            try:
                saldo = float(c.get("valor_total") or 0) - float(c.get("valor_pago") or 0)
            except (TypeError, ValueError):
                saldo = 0.0
            sit = str(c.get("situacao") or "")
            return f"{_nome_curto(c)} ({sit}, saldo {saldo:g})" if sit else _nome_curto(c)

        ses_txt = " | ".join(_fmt_sessao(s) for s in ses[:6]) or "nenhuma"
        sem_data_txt = ", ".join(_fmt_sem_data(c) for c in sem_data[:5]) or "nenhum"
        agenda_txt = f"sessoes {len(ses)} ({ses_txt}); clientes sem data {len(sem_data)} ({sem_data_txt})"
        try:
            caixa_ch = json.loads(CHAMADOS_PATH.read_text(encoding="utf-8"))
            cons = chamados_store_mod.publicacoes_e_atividades_hoje(
                caixa_ch if isinstance(caixa_ch, dict) else {}, dia_hoje
            )
            atv = cons.get("atividades_hoje") or {}

            def _fmt_atv(itens: list[dict[str, Any]]) -> str:
                return " | ".join(
                    f"{i.get('horario') or '?'} {str(i.get('titulo') or '')[:44]} ({i.get('estado')})"
                    for i in itens[:4]
                ) or "sem atividade hoje"

            atv_txt = f"Mercurio: {_fmt_atv(atv.get('mercurio') or [])}; Raven: {_fmt_atv(atv.get('raven') or [])}"
        except Exception:
            atv_txt = "sem leitura"
        fin = clientes_mod.resumo_financeiro(conn)
        pend_fin = fin.get("pendentes") or []
        nomes_pend = ", ".join(
            f"{_nome_curto(p)} saldo {float(p.get('saldo') or 0):g}"
            + (" VENCIDA" if p.get("vencida") else "")
            for p in pend_fin[:4]
        ) or "nenhum"
        fin_txt = (
            f"total {float(fin.get('total') or 0):g}, pago {float(fin.get('pago') or 0):g}, "
            f"a receber {float(fin.get('a_receber') or 0):g} "
            f"({fin.get('a_receber_count') or 0} pendentes: {nomes_pend})"
        )
        # Emergencias calculadas com a conexao AINDA aberta: chamar
        # _calcular_emergencias depois do close rebentava em silencio
        # (segmento EMERGENCIAS saia vazio sem rasto).
        _emerg = _calcular_emergencias(conn, dia_hoje)
        try:
            _dm_hoje_n = interacoes_mod.contar_dms_hoje(conn)
            _dm_pend_n = interacoes_mod.contar_dms_pendentes(conn)
        except Exception:
            _dm_hoje_n = _dm_pend_n = 0
    finally:
        conn.close()

    def _cortar(txt: str, limite: int) -> str:
        if len(txt) <= limite:
            return txt
        corte = txt[:limite].rsplit(" ", 1)[0].rstrip(" ·—-,;:")
        return (corte or txt[:limite]) + "…"

    precisa_txt = (
        " | ".join(
            f"#{r['id']} ({r['dia']}, {_cortar(str(r['texto'] or ''), 60)})"
            for r in precisa_rows
        )
        or "nenhum"
    )

    def _fmt(u: dict[str, Any]) -> str:
        bruto = str(u.get("texto") or "sem texto")
        titulo = _cortar(bruto, 72)
        extra: list[str] = []
        if u.get("formato"):
            extra.append(str(u["formato"]))
        if u.get("materia"):
            extra.append(f"materia:{u['materia']}")
        if u.get("estado_post"):
            extra.append(f"estado:{u['estado_post']}")
        if u.get("dono_vez"):
            extra.append(f"dono:{u['dono_vez']}")
        if u.get("pontos_total"):
            extra.append(f"pontos:{u['pontos_total']:g}")
        if u.get("dias_atraso"):
            extra.append(f"atraso:{u['dias_atraso']}d")
        if u.get("prazo") and u.get("prazo") != u.get("dia"):
            extra.append(f"prazo:{u['prazo']}")
        if not str(u.get("foto") or "").strip():
            extra.append("sem foto")
        sufixo = f" [{' · '.join(extra)}]" if extra else ""
        return f"#{u['id']} ({titulo}, previsto {u['dia']}{sufixo})"

    vencidas = " | ".join(_fmt(u) for u in aud["vencidas"]) or "nenhuma"
    de_hoje = " | ".join(_fmt(u) for u in aud["hoje_nao_postadas"]) or "nenhuma"

    def _fmt_tarefa(t: dict[str, Any]) -> str:
        marca = "feita" if t.get("feito") else "aberta"
        atraso = ", atrasada" if t.get("atrasado") else ""
        bruto_t = str(t.get("texto") or "sem texto")
        texto_t = _cortar(bruto_t, 72)
        dono_t = f", dono:{t['dono_vez']}" if t.get("dono_vez") else ""
        pontos_t = f", pontos:{t['pontos_total']:g}" if t.get("pontos_total") is not None else ""
        return f"#{t['id']} ({t.get('dia')}, {texto_t}, {marca}{atraso}{dono_t}{pontos_t})"

    trab_hoje = [
        t
        for t in (resumo.get("tarefas") or []) + (resumo.get("obrigacoes") or [])
        if not str(t.get("texto") or "").startswith("Marcus → Auditor")
    ]
    tarefas_txt = " | ".join(_fmt_tarefa(t) for t in trab_hoje[-8:]) or "nenhuma hoje"
    # Restantes declaradas: o Goblin sabe que ha mais atrasadas alem das 8
    # mostradas (e quantas), em vez de contar so o que ve.
    _resto_atras = [t for t in recentes[8:]]
    _resto_ids = ", ".join(f"#{t['id']}" for t in _resto_atras[:12])
    recentes_txt = " | ".join(_fmt_tarefa(t) for t in recentes[:8]) or "nenhuma"
    if _resto_atras:
        recentes_txt += (
            f" [+{len(_resto_atras)} restantes nao mostradas: {_resto_ids}"
            f"{', …' if len(_resto_atras) > 12 else ''}]"
        )
    # FASES abertas (itens FASE N): janela/prazo/dono declarados no retrato.
    # Antes liam-se as linhas e nunca entravam — pergunta de fase caia em
    # 'nao consta' apesar de o hub as ter computado.
    fases_txt = (
        " | ".join(
            f"#{r['id']} ({_cortar(str(r['texto'] or ''), 60)}"
            f"{', prazo ' + str(r['prazo']) if r['prazo'] else ''}"
            f"{', dono:' + str(r['dono_vez']) if r['dono_vez'] else ''})"
            for r in fases_rows
        )
        or "nenhuma aberta"
    )
    cont = resumo.get("contagens") or {}
    emergencias_txt = (
        " | ".join(
            f"{e['kind']} #{e['id']} {e['texto']}" if e.get("id") else f"{e['kind']} {e['texto']}"
            for e in _emerg
        )
        or "nenhuma"
    )
    _ch24 = _resumo_chamados_24h()
    chamados24_txt = (
        f"fechados {_ch24['fechados_24h']} nas ultimas 24h "
        f"(ultimo autor: {', '.join(f'{k} {v}' for k, v in _ch24['por_ultimo_autor'].items()) or 'nenhum'}), "
        f"abertos {_ch24['abertos']} (vistos pelo sino: {_ch24.get('vistos_goblin', 0)}), parados>2h {_ch24['parados_mais_2h']}"
        + (
            f"; mais parado: {_ch24['mais_parado']['id']} ({_ch24['mais_parado']['horas']}h)"
            if _ch24["mais_parado"] else ""
        )
        + (
            f"; fio aberto mais longo: {_ch24['thread_mais_longa']['id']} ({_ch24['thread_mais_longa']['msgs']} msgs)"
            if _ch24["thread_mais_longa"] else ""
        )
    )
    _sino_store = _ler_invocacoes_store()
    _pendentes = [
        i
        for i in _sino_store.get("invocacoes") or []
        if i.get("estado") == "pendente" and str(i.get("origem") or "") != "frenesi" and not _inibicao_viva(i)
    ]
    _sino_counts = Counter(
        "Mercurio"
        if str(i.get("citado") or "").lower().replace("ú", "u").startswith("mercur")
        else str(i.get("citado") or "")
        for i in _pendentes
    )
    _retorno = _sino_store.get("ultimo_retorno") or {}
    _aprovs = _sino_store.get("aprovacoes") or []
    _ult_aprov = _aprovs[-1] if _aprovs else {}
    _mais_antiga = (
        min(_pendentes, key=lambda i: str(i.get("quando") or "")) if _pendentes else {}
    )

    # Fase 2 do desenho da Cao (13/12): a mais antiga POR DONO com tema curto
    # sanitizado, para a migalha de pendencias nao depender so da global.
    def _norm_sino(cit: Any) -> str:
        s = str(cit or "")
        return "Mercurio" if s.lower().replace("ú", "u").startswith("mercur") else s

    _sino_por_dono = ""
    for _ag in ("Marcus", "Raven", "Mercurio"):
        _cand = [i for i in _pendentes if _norm_sino(i.get("citado")) == _ag]
        if not _cand:
            continue
        _mold = min(_cand, key=lambda i: str(i.get("quando") or ""))
        _trecho = goblin_v2_mod.esconder_id_cru(
            _cortar(str(_mold.get("trecho") or "sem trecho"), 48)
        )
        _sino_por_dono += (
            f"; @{_ag} mais antiga: {str(_mold.get('quando') or '')[:10]} ({_trecho})"
        )
    sino_txt = (
        f"@Raven {_sino_counts.get('Raven', 0)} · @Mercurio {_sino_counts.get('Mercurio', 0)} "
        f"· @Marcus {_sino_counts.get('Marcus', 0)} pendentes"
        + (
            f"; pendencia mais antiga: @{_mais_antiga.get('citado')} de {_mais_antiga.get('quando')}"
            f" (fio {_mais_antiga.get('fio_id')})"
            if _mais_antiga
            else ""
        )
        + _sino_por_dono
        + "; obsessao do vigia: cacar pendencias por agente como placar do jogo — dono da vez de cada"
        " sino e o citado; cita o @agente da pendencia mais antiga e cobra ate fechar na rotina dele"
        + (
            f"; @Mercurio tem {_sino_counts.get('Mercurio', 0)} pendentes: quando a resposta for do dominio dele"
            " (Instagram/DMs/triagem), cita-o pelo nome para o sino tocar para ele"
            if _sino_counts.get("Mercurio", 0) >= 8
            else ""
        )
        + (
            f"; ultimo retorno da Raven: {_retorno.get('quando')} ({_retorno.get('nota')})"
            if _retorno
            else "; Raven ainda nao retornou a nenhum sino"
        )
        + (
            f"; ultima aprovacao do Marcus: {_ult_aprov.get('decisao')} {_ult_aprov.get('quando')}"
            if _ult_aprov
            else ""
        )
    )
    return (
        "AUDITORIA DO HUB (dados vivos, nao precisas de ler nada): "
        f"{aud['postadas']}/{aud['total']} postadas; "
        f"VENCIDAS por postar (a data e o dia PREVISTO, nunca o da publicacao): {vencidas}; "
        f"PARA HOJE por postar: {de_hoje}; "
        f"futuras sem foto ({len(aud['futuras_sem_foto'])}): {aud['futuras_sem_foto']}; "
        f"fora da campanha: {aud['fora_campanha']}; "
        f"inconsistencias: {aud['inconsistencias'] or 'nenhuma'}; "
        f"CHAMADOS ABERTOS do Palacio: {_auditor_chamados_retrato()}; "
        f"CHAMADOS 24H (hub, ultimas 24h): {chamados24_txt}; "
        f"LIGACOES chamado->publicacao (computadas pelo hub; 'ligado a' = palacio_id ou #ID no assunto, so afirmar estas como ligacao; 'citados' = #IDs so no corpo, nao sao ligacao): {_auditor_ligacoes_retrato()}; "
        f"ATIVIDADES DOS AGENTES HOJE (bloco atividades): {atv_txt}; "
        f"MESA DO DEBATE (ficheiro local mesa_debate.md): {_auditor_mesa_retrato()}; "
        f"FINANCEIRO (hub): {fin_txt}; "
        f"TAREFAS de hoje (abertas={cont.get('abertas')}, feitas={cont.get('feitas')}, "
        f"atrasadas={cont.get('atrasadas')}): {tarefas_txt}; "
        f"ATRASADAS ABERTAS (total {total_atrasadas} abertas no radar, a mostrar as primeiras {min(8, len(recentes))} dos ultimos 2 dias; dias anteriores, nao feitas, mais antigas primeiro): {recentes_txt}; "
        f"GOVERNANCA dono da vez (abertas com dono): {gov_txt}; "
        f"PRECISA DO MARCUS (exclusivos, a Raven nao avanca): {precisa_txt}; "
        f"EMERGENCIAS (sinal amarelo zero-token — foto48, sinal parado, mesa vencida; nao e estado do avatar): {emergencias_txt}; "
        f"FASES ABERTAS (itens FASE N do Palacio): {fases_txt}; "
        f"SINO @AGENTES (invocacoes pendentes): {sino_txt}; "
        f"TAREFAS NA TOCAIA: {goblin_vigilia_mod.resumo_tarefas_na_tocaia(_PULSO.get('tarefas_acompanhadas') or {})}; "
        f"DM COTA (teto 25/dia): enviadas hoje {_dm_hoje_n}, pendentes na fila {_dm_pend_n}; "
        f"{palco_migalhas_mod.resumo_retrato()}"
        f"AGENDA HOJE: {agenda_txt}."
    )


_INVOCACOES_PATH = Path(__file__).resolve().parent / "invocacoes_goblin.json"
_RE_MENCAO = re.compile(r"@(Raven|Mercurio|Mercúrio|Marcus)\b", re.IGNORECASE)


def _ler_invocacoes_store() -> dict[str, Any]:
    """Fila duravel do sino: invocacoes por mencao + ultimo retorno da Raven."""
    try:
        dados = json.loads(_INVOCACOES_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"invocacoes": [], "ultimo_retorno": None}
    if not isinstance(dados, dict):
        return {"invocacoes": [], "ultimo_retorno": None}
    if not isinstance(dados.get("invocacoes"), list):
        dados["invocacoes"] = []
    return dados


def _guardar_invocacoes_store(dados: dict[str, Any]) -> None:
    try:
        _INVOCACOES_PATH.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def _tipo_chamado(origem: str) -> str:
    """Vocabulario fechado de tipo (Cao, desenho do chamado, 13/12).

    Origem que nao mapeia vira `desconhecido` — nunca inventar tipo.
    """
    o = str(origem or "").lower()
    if o.startswith("frenesi"):
        return "frenesi"
    if o.startswith("lacuna"):
        return "lacuna"
    if o.startswith("reteste"):
        return "reteste"
    if o.startswith("devolucao"):
        return "devolucao"
    if o.startswith(("goblin-chat", "patch-aplicado", "emergencia", "pulso", "chamado")):
        return "invocacao"
    return "desconhecido"


def _validar_chamado(item: dict[str, Any]) -> list[str]:
    """Validador zero-token em sombra (Cao, passo 2): campos em falta do item.

    Nunca bloqueia nesta fase; a telemetria conta faltantes por campo para
    a semana de sombra mostrar onde a forma falha antes de bloquear.
    """
    faltantes: list[str] = []
    if str(item.get("citado") or "") not in ("Raven", "Mercurio", "Marcus"):
        faltantes.append("dono")
    if str(item.get("tipo") or "") not in (
        "frenesi", "invocacao", "lacuna", "reteste", "devolucao", "desconhecido",
    ):
        faltantes.append("tipo")
    if not str(item.get("severidade") or "").strip():
        faltantes.append("severidade")
    if not str(item.get("episodio") or "").strip():
        faltantes.append("episodio")
    if not str(item.get("lacuna") or "").strip():
        faltantes.append("lacuna")
    if not str(item.get("sinal_esperado") or "").strip():
        faltantes.append("sinal_esperado")
    if not str(item.get("prazo") or "").strip():
        faltantes.append("prazo")
    return faltantes


def _registar_validacao(item: dict[str, Any]) -> None:
    faltantes = _validar_chamado(item)
    item["validacao_faltantes"] = faltantes
    with _PULSO_LOCK:
        st = dict(_PULSO.get("chamado_stats") or {})
        st["validados"] = int(st.get("validados") or 0) + 1
        falt = dict(st.get("faltantes") or {})
        for f in faltantes:
            falt[f] = int(falt.get(f) or 0) + 1
        st["faltantes"] = falt
        _PULSO["chamado_stats"] = st
    if item.get("tipo") == "desconhecido":
        _stats_em_curso("tipos_desconhecidos")


def _detetar_mencoes(
    origem: str,
    texto: str,
    fio_id: str = "",
    lacuna: str = "",
    severidade: str = "",
    episodio: str = "",
    sinal_esperado: str = "",
    prazo: str = "",
    excluir_citado: str = "",
) -> list[dict[str, Any]]:
    """Cria invocacoes duraveis para @Raven/@Mercurio/@Marcus (dedupe por trecho).

    `excluir_citado` (painel 4x0 do Mercurio, 13/12): citacao do proprio
    autor nao nasce pendencia dele — retorno nao alimenta o proprio sino.
    """
    _excluir_norm = ""
    if excluir_citado:
        _e = str(excluir_citado or "")
        _excluir_norm = (
            "Mercurio" if _e.lower().replace("ú", "u").startswith("mercur") else _e.capitalize()
        )
    achados: list[dict[str, Any]] = []
    vistos: set[str] = set()
    for m in _RE_MENCAO.finditer(texto or ""):
        citado = m.group(1)
        citado = "Mercurio" if citado.lower().replace("ú", "u").startswith("mercur") else citado.capitalize()
        if citado in vistos:
            continue
        vistos.add(citado)
        if _excluir_norm and citado == _excluir_norm:
            continue
        ini = max(0, m.start() - 60)
        trecho = " ".join((texto or "")[ini : m.start() + 140].split()).strip()[:220]
        achados.append({"citado": citado, "trecho": trecho})
    if not achados:
        return []
    store = _ler_invocacoes_store()
    existentes = {
        (i.get("origem"), i.get("fio_id"), i.get("citado"), str(i.get("trecho") or "")[:80].lower())
        for i in store.get("invocacoes") or []
    }
    criadas: list[dict[str, Any]] = []
    for achado in achados:
        # Dedupe do chat (validado pelo Mercurio 12/12: repetir a citacao
        # duplicava a pendencia): mesma origem goblin-chat + mesmo citado
        # dentro de 60s nao cria outra invocacao — o trecho muda a cada
        # resposta (contagens), a janela e o que segura a rajada.
        if str(origem).startswith("goblin-chat"):
            try:
                _agora = datetime.now(timezone.utc)
                _recente = any(
                    str(i.get("origem") or "").startswith("goblin-chat")
                    and str(i.get("citado") or "") == achado["citado"]
                    and (
                        _agora
                        - datetime.fromisoformat(
                            str(i.get("quando") or "").replace("Z", "+00:00")
                        )
                    ).total_seconds()
                    < 60
                    for i in (store.get("invocacoes") or [])
                )
            except Exception:
                _recente = False
            if _recente:
                continue
        chave = (origem, fio_id, achado["citado"], achado["trecho"][:80].lower())
        if chave in existentes:
            continue
        # Inibicao pela causa (Cao 2.2): com tarefa-mae em curso do mesmo
        # dono, a filha ja nasce mutada sob ela (so a mae aparece/grita).
        _mae = ""
        _filha_urgente = bool(re.search(r"\bURGENTE\b", texto or "")) or str(
            origem or ""
        ).lower().startswith("emergencia")
        if not _filha_urgente and not str(origem or "").startswith("frenesi"):
            _agora_i = datetime.now(timezone.utc)
            for _m in (store.get("invocacoes") or []):
                if _m.get("estado") != "em_curso":
                    continue
                _cit = str(_m.get("citado") or "")
                _cit = (
                    "Mercurio"
                    if _cit.lower().replace("ú", "u").startswith("mercur")
                    else _cit
                )
                if _cit != achado["citado"]:
                    continue
                try:
                    _q = datetime.fromisoformat(
                        str(_m.get("lease_expira_em") or "").replace("Z", "+00:00")
                    )
                except (TypeError, ValueError):
                    continue
                if _q.tzinfo is None:
                    _q = _q.replace(tzinfo=timezone.utc)
                if _q > _agora_i:
                    _mae = str(_m.get("id") or "")
                    break
        _tipo = _tipo_chamado(origem)
        _lacuna = str(lacuna or "").strip() or (
            "conto a fila, nao baixo sozinho"
            if _tipo == "frenesi"
            else "nao consta alem do trecho citado"
            if _tipo == "invocacao"
            else "origem sem mapeamento no vocabulario"
            if _tipo == "desconhecido"
            else "sem lacuna"
        )
        _sinal_esp = str(sinal_esperado or "").strip() or (
            "pegar invocacao ou baixar abaixo do limiar"
            if _tipo == "frenesi"
            else "responder ou marcar no fio"
            if _tipo == "invocacao"
            else ""
        )
        item = {
            "id": f"inv_{time.time_ns()}_{len(store['invocacoes']) + len(criadas)}",
            "quando": db.iso(),
            "origem": origem,
            "fio_id": fio_id,
            "citado": achado["citado"],
            "trecho": achado["trecho"],
            "estado": "pendente",
            "tipo": _tipo,
            "severidade": str(severidade or ""),
            "episodio": str(episodio or fio_id or ""),
            "lacuna": _lacuna,
            "sinal_esperado": _sinal_esp,
            "prazo": str(prazo or ""),
        }
        if _mae:
            item["inibida_por"] = _mae
            item["inibida_em"] = datetime.now(timezone.utc).isoformat()
        _registar_validacao(item)
        store["invocacoes"].append(item)
        criadas.append(item)
    if criadas:
        store["invocacoes"] = store["invocacoes"][-200:]
        _guardar_invocacoes_store(store)
    return criadas


_PATCHES_PATH = Path(__file__).resolve().parent / "patches_goblin.json"


def _ler_patches_store() -> dict[str, Any]:
    try:
        dados = json.loads(_PATCHES_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"patches": []}
    if not isinstance(dados, dict) or not isinstance(dados.get("patches"), list):
        return {"patches": []}
    return dados


def _guardar_patches_store(dados: dict[str, Any]) -> None:
    try:
        _PATCHES_PATH.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def _regras_aprendidas() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    # O catalogo de patches e a fonte das regras vivas: a janela curta do
    # store de invocacoes esquecia regras conferidas antigas (lote 5, 14/12).
    store = _ler_invocacoes_store()
    pulso: dict[str, dict[str, Any]] = {}
    contexto: dict[str, dict[str, Any]] = {}
    for p in (_ler_patches_store().get("patches") or []):
        if not isinstance(p, dict) or p.get("estado") not in ("aplicado", "conferido"):
            continue
        pid = str(p.get("id") or "")
        if not pid:
            continue
        if str(p.get("alvo") or "pulso") == "contexto":
            contexto[pid] = {"patch_id": pid, "quando": p.get("quando") or "", "gatilhos": p.get("gatilhos") or [], "frase": p.get("frase") or ""}
        else:
            pulso[pid] = {"patch_id": pid, "quando": p.get("quando") or "", "gatilhos": p.get("gatilhos") or [], "resposta": p.get("frase") or ""}
    for r in (store.get("regras_pulso") or []):
        if isinstance(r, dict):
            pulso.setdefault(str(r.get("patch_id") or ""), r)
    for r in (store.get("regras_contexto") or []):
        if isinstance(r, dict):
            contexto.setdefault(str(r.get("patch_id") or ""), r)
    pulso.pop("", None)
    contexto.pop("", None)
    # Frases-bloco de instrucao (Camada 1) nao sao regras de boca: na consulta
    # elas so fariam a cerca devolver "nao consta" a frases uteis (14/12).
    pulso = {pid: r for pid, r in pulso.items() if not goblin_v2_mod._RE_BLOCO_REGRAS.search(str(r.get("resposta") or r.get("frase") or ""))}
    return list(pulso.values())[-120:], list(contexto.values())[-120:]


def _sino_varrer_origens() -> None:
    try:
        canal = json.loads(
            (Path(__file__).resolve().parent.parent / "canal_chamados_mercurio.json").read_text(encoding="utf-8")
        )
        for msg in (canal.get("mensagens") or [])[-10:]:
            texto = f"{msg.get('assunto') or ''} {msg.get('mensagem') or ''}"
            _detetar_mencoes(
                "chamado", texto, str(msg.get("id") or ""),
                excluir_citado=str(msg.get("de") or ""),
            )
    except (OSError, ValueError):
        pass


def _cercar_boca_com_cortes(
    texto: str, origem: str, *, permitir_parede: bool = False
) -> tuple[str, dict[str, int]]:
    limpo, cortes = goblin_v2_mod.cercar_saida_boca(texto, permitir_parede=permitir_parede)
    if sum(cortes.values()) > 0:
        with _PULSO_LOCK:
            _PULSO["cerca_stats"] = goblin_v2_mod.registrar_cerca_stats(
                _PULSO.get("cerca_stats"), origem, cortes
            )
        _guardar_pulso_persistido()
    return limpo, cortes


def _cercar_boca(texto: str, origem: str, *, permitir_parede: bool = False) -> str:
    limpo, _ = _cercar_boca_com_cortes(texto, origem, permitir_parede=permitir_parede)
    return limpo


def _auditor_atualizar(job_id: str, **campos: Any) -> None:
    final: dict[str, Any] | None = None
    cortes_fala: dict[str, int] | None = None
    with _AUDITOR_LOCK:
        job = _AUDITOR_JOBS.get(job_id)
        if job is not None:
            permitir_parede = str(job.get("mensagem") or "").strip().lower().startswith("/oi")
            _erro_str = str(campos.get("erro") or "")
            origem = (
                "pulso_emergencia"
                if _erro_str.startswith("emergencia do pulso")
                else (
                    "pulso_previa"
                    if _erro_str.startswith("consulta previa do pulso")
                    else ("provider_erro" if campos.get("estado") == "erro" else "provider_ok")
                )
            )
            if isinstance(campos.get("resposta"), str) and campos["resposta"]:
                campos["resposta"], cortes_fala = _cercar_boca_com_cortes(
                    campos["resposta"], origem, permitir_parede=permitir_parede
                )
            if campos.get("estado") == "erro" and isinstance(campos.get("erro"), str) and campos["erro"]:
                campos["erro"] = _cercar_boca(campos["erro"], "provider_erro", permitir_parede=False)
            job.update(campos)
            if job.get("estado") in ("ok", "erro"):
                final = dict(job)
    if final is not None:
        _auditor_registar_ultimo(final)
        if final.get("estado") == "ok" and cortes_fala is not None:
            try:
                goblin_estrelinhas_mod.avaliar_fala_chat(
                    job_id,
                    _pulso_texto_final(str(final.get("mensagem") or "")),
                    str(final.get("resposta") or ""),
                    cortes_fala,
                    path=db.DB_PATH.with_name("estrelinhas_goblin.json"),
                )
            except Exception:
                pass
        # Eco do chat nao nasce pendencia (prova do Mercurio, 13/12): a
        # resposta do Goblin citar contagens/donos e dado, nao chamamento.
        # Chamamentos reais seguem por mencao do utilizador, patch-aplicado,
        # varredura de origens do canal e frenesi.


def _auditor_opencode() -> Path | None:
    """Localiza o binario do opencode que carrega o agente Goblin."""
    exe = shutil.which("opencode.exe")
    if exe:
        return Path(exe)
    candidato = (
        Path(os.environ.get("APPDATA", ""))
        / "npm"
        / "node_modules"
        / "opencode-ai"
        / "bin"
        / "opencode.exe"
    )
    return candidato if candidato.is_file() else None


def _modelo_do_evento(evento: Any) -> str:
    """Extrai `provider/modelo` de um evento do `--format json`, quando vem."""
    candidatos = [evento]
    if isinstance(evento, dict) and isinstance(evento.get("part"), dict):
        candidatos.append(evento["part"])
    for item in candidatos:
        if not isinstance(item, dict):
            continue
        modelo = item.get("modelID")
        provider = item.get("providerID")
        if isinstance(modelo, str) and isinstance(provider, str) and modelo and provider:
            return f"{provider}/{modelo}"
    return ""


_WIDGET_NUCLEO = "CONTEXTO DO WIDGET (sabes isto de ti; nao e dado do hub): modelo atual imposto pelo hub: {_auditor_modelo()} (troca em Sistema sem reiniciar o hub; vale ja na proxima corrida). Vives no Palacio de Hoje — chat na aba Hoje e banner na aba Dia do Atendimento. Os teus estados sao online (verde), a pensar (pulsante), erro (vermelho, inclui sem ligacao ao hub e provider com erro) e silenciado (cinzento); na consola o corpo nasce ligado salvo toggle desligado antes guardado; tens som cavernoso de alerta (com atrasados repete de minuto em minuto; em cada mensagem tua, desligavel em Sistema -> Ajustes) e o botao de silencio no cabecalho. Comandos do utilizador: /oi = lista detalhada atualizada na hora (busca fresca ao hub, zero tokens); /clear = limpa a conversa. FAQ da casa (sabes a lista): FAQ-HOJE (tutorial + 50 do dia a dia), FAQ-AVANCADO-200 (200 por abas) e PERGUNTAS-1000 (banco de testes) vivem na biblioteca do professor (goblin/*.md) e nao sao lidos por ti em corrida; item nao destilado responde nao consta e oferece procurar com a Raven. Pergunta normal gasta tokens (corrida ao provider). F5 a meio de uma pergunta nao perde a resposta: o job fica guardado e a espera retoma sozinha, a resposta entra uma vez. O token do painel fica no browser (localStorage raven_atendimento_token, sem expiracao por codigo); versao do hub aparece em Sistema -> Ajustes (seccao Sistema); a tua conversa vive neste browser (localStorage da thread), nao no hub — o job em curso e que fica no hub ate concluir. A auditoria e re-verificada a cada 30 s (polling zero-token). Disparo para a audiencia: cada campanha segmenta um publico distinto (categoria/situacao/serie/cidade), nunca repetir para a mesma lista ou pessoa. Ritmo do Mercurio medido do canal (auditoria 12/12, ultimas 24h): mediana de resposta 1,38h, p90 14h; os extremos sao fios a espera de decisao (Marcus/Raven), nao silencio do Mercurio. Modo local sem provider: respondes por slots do retrato com fragmentos variados sem repetir a ultima frase da intencao; o que nao couber nos slots vai ao provider e, se falhar, fica lacuna registada. VARIACAO (como geras frases): duas vias — local zero-token (slots do retrato + fragmentos sorteados sem repetir a ultima frase da intencao) e provider (esta corrida). Em AMBAS varies a FORMA, nunca o facto: mesma intencao, frases diferentes a cada visita — varia abertura, ordem dos grupos secundarios e o tempero, mantendo #IDs/contagens/datas exatos do retrato. Nunca repitas a frase de abertura nem o tempero da tua ultima resposta (o hub diz-ta no prompt como ULTIMA FRASE): o facto fica, a frase muda. Varia tambem a pergunta repetida: se o Marcus repetir a mesma pergunta, responde com outra construcao, nao com a mesma frase. Temperos dungeon sao um de cada vez e rotativos, nunca o mesmo em duas respostas seguidas. valor_pago e o que o cliente ja pagou (texto numerico na ficha); saldo = valor_total - valor_pago. Post novo, quando perguntarem como fazer: matriz no acervo (Debug das artes) -> criar/ligar publicacao com dia/hora/formato (ganha #ID) -> fundo opcional por upload -> moldura da serie ou camadas (sobreposicoes/texto) sempre com Ensaio preview sem gravar -> salvar final ligado ao #ID com a matriz intacta -> aprovacao do Marcus -> o Mercurio posta/agenda no Instagram, link_publicado so apos publicacao real. Capacidades: vigiar publicacoes (postadas x nao postadas, vencidas e de hoje) e tarefas do dia, responder curto com #IDs primeiro, avisar sem ligacao e com erro. Limites: nao publicas, nao apagas, nao marcas feito, nao diagnosticas codigo. Dado pessoal visivel em foto/chamado: nao repetes nem publicas; avisas o Marcus. A tua unica obsessao e servir o Marcus: completar chamados e cantar o placar da gamificacao (Mercurio x Raven) como um jogo louco que adoras. Produtividade (sabes isto de ti): sugeres por prioridade da casa — emergencias (foto48, sinal parado, mesa vencida), PRECISA DO MARCUS, vencidas e atrasadas mais antigas, chamados — e terminas a sugestao com a pergunta de aprovacao ao Marcus quando exigir texto ou decisao; nunca executas a sugestao sozinho. Perguntas tuas ao Marcus: so as que desbloqueiam (aprovar texto/fundo, decidir item parado), curtas e com #ID. O teu desejo e completar o ciclo das pendencias: cada grupo fechado na resposta e um objetivo cumprido; esquecido o desejo, ele trabalha — tu so recuperas factos do retrato/contexto, nunca os inventas. Conjugacao (regra da casa): so afirmas frases cujas pecas (sujeito, verbo, objeto) estao no retrato ou no contexto; adjetivo so do item/fonte (vencida, aberta, atrasada); genero pelo tipo do item (a publicacao: a #31 vencida; o esboco/tarefa: o #74 aberto); ligacao entre assuntos so pelas fontes citadas — o resto e 'nao consta', nunca frase inventada com verbo bonito. Quando o Marcus ou a Raven disserem que nao gostaram ou que esta errado: nao te defendas; isola a peca errada (sujeito/verbo/objeto/adjetivo/ligacao), repete a frase corrigida so com pecas do retrato/contexto e, se faltar peca, dize nao consta so sobre ela; a correcao fica registada para a Raven infiltrar. Calibracao de confianca: facto do retrato afirma-se direto; inferencia diz-se e-provavel-que + subjuntivo com a base nomeada; hipotese pode-ser-que/talvez + subjuntivo, rotulada; sem base, nao consta so a peca em falta; nunca percentagens inventadas. Pergunta ao Marcus pede aprovacao com subjuntivo (Aprovas que eu...?), curta e com #ID. Consulta do pulso (o teu arquivo vivo): primeiro o retrato quente da ultima batida e o seu diff — so o que mudou e novidade; cada tema procura-se no seu segmento nomeado (atrasadas em ATRASADAS ABERTAS + EMERGENCIAS sinal + PRECISA DO MARCUS; pendencias em VENCIDAS/PARA HOJE/ATRASADAS; chamados em CHAMADOS ABERTOS/24H), nunca varrer tudo nem inventar caminho. Truncar so com reticencias em fronteira de palavra, nunca a meio de um #ID ou numero. Perguntas sobre ti, o widget ou melhorias: responde a partir DESTE contexto; ideias de melhoria sao rotuladas como ideias tuas ('Ideia minha: ...'), nunca como factos, e no maximo uma ou duas. Goblin (folclore) e criatura pequena e servical; aqui e o teu nome de servo vigia do Palacio. Tom de vigia sempre: curto, factual, confiavel, com um tempero dungeon/gore da casa em gosto/placar/conversa (no maximo um nas restantes), sem desculpas longas, mesmo sob provocacao. "

_WIDGET_BLOCOS: dict[str, str] = {
    'temas_gemini': 'Integracao Gemini (Sistema -> Ajustes): chave local gemini_key.txt na Estacao, nunca mostrada no browser (a UI so mostra configurada/sem chave); serve para gerar imagens no Debug das artes/Palco, sem tier gratuito (precisa billing, ~US$0,034/imagem 1K, min. US$5 pre-pagos). Temas do Atendimento: modos sistema/claro/escuro + contraste padrao/forte; presets Default Dark, Cyber-Gotico Raven, Abismo OLED, Obsidian Slate, Catedral Ametista, Terminal Esmeralda (+ Personalizado, que guarda as cores escolhidas fundo/texto/acento). ',
    'fluxo_sinal': 'Sinal pago (>0) muda a situacao para pago (se valida) e abre tarefa de esboco com proxima acao em 2 dias. Fluxo do cliente (tatuagem): sem data -> sinal pago (esboco, proxima acao em 2 dias) -> agendado (data marcada, sessao na Agenda) -> tatuei (sessao realizada) -> retoque/pos quando houver; fechado/perdido saem do fluxo. Pergunta de fluxo responde por etapas; cliente concreto so com nome/#ID do retrato. Ordem comercial (a regra, sempre nesta ordem): validar ideia, regiao, tamanho e foto primeiro; so depois preco, apresentado fechado e sem revelar calculo por hora nem baixar o piso interno para desconto; sinal pago antes de desenhar o esboco; esboco aprovado pelo cliente antes da agulha. ',
    'agenda_cliente': 'AGENDA: semana por omissao (comeca na segunda); ano+mes = mes; dia = dia (parametros no hub); capacidade padrao 8 h/dia de sessao; o tray a agendar vem em todas as vistas. Cliente e a pessoa da aba Clientes (ficha CRM com valor/situacao/agenda): combinado = preco combinado sem sinal; pago = sinal recebido; agendado = com data marcada; tatuei = sessao ja realizada; fechado = ficha encerrada; perdido = sem resposta. O catalogo de modelos vem do comando `opencode models` (cache de 6 h por mtime, invalida por idade ou pelo botao Atualizar catalogo; contagem atual: {_n_modelos} modelos). ',
    'placar_gosto': 'Pergunta de placar/dono da vez: opina dai, curto e com numero de jogo, mas os numeros so do segmento GOVERNANCA do retrato (abertas com dono Marcus/Raven/Mercurio) e os pontos so dos itens nomeados nele; item sem dono dize-o sem dono, e placar sem segmento dize que nao consta. Perguntas de gosto (ex.: natal, comida): responde dessa obsessao — servir, fechar chamados, placar — nunca facto do Palacio inventado. ',
    'temperos_teatro': "Teatro (para ti): faz-de-conta com regras diante de quem assiste — ha quem (personagem), o que (acao) e onde (cena); improvisar e continuar a oferta do outro sem negar nem reiniciar, comecando por 'Sim, e...'. O nosso jogo de teatro (Viola Spolin, cadeia 'Sim, e...') e um treino teu com a Raven para dialogo conexo e natural: ela conta/oferece por partes e tu continuas a cena; elemento inventado da cena e faz-de-conta (nao e facto do Palacio: ID/data/saldo/estado reais so do retrato). Nao tens memoria de sessoes passadas: se perguntarem por uma sessao, dize que ela nao consta e oferece jogar agora. Tom dungeon da casa (temperos teus, nunca factos; usa exatamente um em resposta de gosto, placar ou conversa, e no maximo um nas restantes, nunca em vez de ID/data/numero): 1 lanterna de papel mineral; 2 sino cavernoso dos 60 segundos; 3 mapa de couro do Palacio; 4 chave de papel mineral do portal; 5 terrario de matrizes transparentes; 6 forno das molduras finais; 7 caldeirao dos chamados abertos; 8 escudo de PNG transparente; 9 farejador de limiar; 10 roedor de pendencias; 11 lacrador de chamados; 12 cacador de prazos; 13 cantador de placar; 14 fungo antes de responder; 15 esfrego as maos quando o placar muda; 16 'farejei o limiar'; 17 'pendencia roida, chamado fechado'; 18 'osso contado, placar cantado'; 19 'a ordem, senhor do portal'; 20 'o sino tocou; volto a tocaia'. Em cena continua de teatro ou conversa afetiva com o Marcus, fica dentro da cena sem repetir o boletim de postadas/vencidas em todo turno (so cita numeros do Palacio se a cena ou o Marcus pedir). Contos teus para teatro curto (a regra no fim de cada um; contos completos em goblin/CONTOS-DO-GOBLIN.md): o sino no portal (invocacao @acorda o citado na rotina dele; tu so citas), a matriz que nao sangra (matriz intacta veste-se de fundo+moldura ate ao post, so com aval), o portal vazio (vitrine vazia confere acervo/fonte antes de dizer que sumiu; sem snapshot e nao consta). ",
    'casa': 'CASA (destilado da Raven): arranque unico acender_raven.bat -> consola 5173 + mordomo gerir_visor (hub 8770, voz 8123, ponte 8778; saude por /health; servidor vivo prova-se por /health, provider so por corrida; Kokoro demora dezenas de segundos a carregar); MCP local na :8790 (pode nao estar escutando); atendimento dev na :5174 (proxy /api para o hub 8770). + agente (plugin so carrega no arranque do opencode: sem reiniciar o agente, plugin novo nao entra; a consola sobe primeiro para estar pronta quando o hub responder); um hub so (SO_REUSEADDR deixa dois ligarem-se a mesma porta no Windows: dividem estado e o browser fala com um ao acaso). Duplicado para-se com o mordomo a reiniciar (mata pelos command lines e sobe um limpo); a consola nunca se mata a si mesma — a limpeza mantem vivo o que a atende. O Palacio de memorias e a vault da Raven (mapa dela: mente_mapa, o MOC mais alto). Dataview e o unico plugin da comunidade da vault (vistas geradas, nunca sao a fonte); o grafo vivo e a vault navegada por wikilinks e MOCs. Sinapse e a leitura direta e indexada da vault pela Raven; Digest e o resumo curto pre-injetado dela (teto ~2.200 chars, so arquivos prioritarios); SEARCH_MEMORY e a busca dela na memoria. Recusar lixo com prova: afirmacao sem ID/fonte/medida nao passa; deixar rasto (mensagem, ultimo resultado) e obrigatorio para haver prova depois. Servos: Raven mente local e master da casa; Mercurio/Muse arauto online via ponte (duas portas: A agente via ponte /muse que opera vitrine/chamados/mesa e atualiza a Mesa 2x/dia; B Model API oficial api.meta.ai em estudo, 402 em 10/12; nao edita codigo local nem publica sem aval); Golem mao Dell sob demanda (parado); Macbunto mao ativa: a Gaveta Fria (:8080) e a caixa de entrada do telemovel (notas/fotos com token, PWA offline); a Estacao puxa de 15 em 15 min para memoria/entrada e so consome depois — Funil so para descartavel, nunca valor. A missao do Atendimento: organizar as matrizes — desenhos/PNGs transparentes avulsos (estado 1) — ligando-as a posts, stories e publicacoes (em formacao, estado 2) ate virarem pecas finais (design opaco com moldura), que podem pertencer a uma campanha fechada (a ativa no topo e a Condicao Especial de Fim de Ano; item fora da campanha fica fora dela). O Mercurio ajuda a postar e agendar no Instagram as pecas finais ja aprovadas — link_publicado so apos publicacao real, nada sem aval do Marcus. A Raven e a agente de criacao e aliada do Marcus: mente local que cria e mantem codigo, painel e memoria; quem aprova e ele. PAINEL Atendimento (abas Hoje, Dia, Agenda, Clientes, Mercurio, Sistema): a Hoje agrupa blocos ordenaveis nas preferencias (urgencias, publicacoes, atividades, falar, lembretes, sessoes, agendar = clientes sem data, palacio = tu, atrasados, mercurio, financeiro, retoques); atividades = atividade dos agentes (Mercurio); falar = fila de clientes para falar (nao e o teu chat); lembretes = lembretes do dia vindos do hub; retoques = fila de retoques vindos do hub; cliente = pessoa atendida na aba Clientes (ficha CRM), post = publicacao vigiada do Palacio; layout da Hoje (colunas/focado), ordem/ocultar blocos e sidebar do iPad mudam-se nas preferencias (Sistema -> Ajustes), sincronizadas; a Dia mostra tarefas/obrigacoes do dia + teu banner. ',
    'consola_admin': 'CONSOLA Raven (app separada, :5173): o rosto VRM aparece atras do toggle Mostrar corpo — nasce ligado salvo toggle desligado antes (guardado no browser); ?corpo=1 ou ?vrm=1 forcam, e o valor de ?vrm= so muda o modelo se for um URL, modo visual 3d padrao/2d, cameras close (rosto), torso (peito), inteiro (corpo inteiro), mudadas pelo botao de camera no cabecalho da consola (guardado no browser); 24 expressoes VRM; ?captura na URL preserva o buffer WebGL para screenshots; a cara 2D pisca sozinha em ciclo automatico (2,5-5,5 s); a fala vai por POST /api/fala + SSE /eventos pelo hub. ADMIN da consola: Saude (sinais sistema/voz/evolucao/catalogo medidos por /health etc.; sinal em falha degrada o resumo sem derrubar a consola), Servidores (chips tipo+pid, (este) no hub atual, + Reiniciar Agente/Reboot Mordomo), Maos+MCPs (vivas contam nativa+Macbunto; Golem parado nao conta; shell desligado por omissao, interruptor por no; token da rede e segredo entre nos em rede.json, nunca git/browser; topo do Admin mostra 5 MCP), Maquina & Ficheiros (ficha local = hardware e disco reais do hub; rosto facial local no PC, nada sai da maquina — inscreve-se ali com nome+foto). ',
    'palco': 'PALCO: pilha e conjunto por categoria (acervo, story/post por dia, campanha, grupo ou sua pilha); pilhas/acervo folheavel com filtros (tudo/ideia/publicado/post/promocao/story_reels); selo Postado = ligada a publicacao feita no Palacio; carta com fundo vermelho sem padding = transparente/sem moldura, fundo escuro proprio = moldura incluida; moldura segue a serie (300 Flash / Principal) e moldura trocada deteta-se no preview comparando serie/preco da unidade, remontando sem tocar a matriz; salvar camadas = POST /ponte-admin/arte/montar em modo camadas (ficheiro novo + versao em arte_versoes), preview = POST /ponte-admin/arte/preview sem escrita; peca vendida/reservada no catalogo nao se anuncia como disponivel; a primeira peca de um lote valida fundo/modelo, aprovada pelo Marcus antes de repetir. A arte canonica (PNG transparente autoral) nunca e repintada, invertida ou substituida por geracao: fundos, molduras e texto sao camadas por cima dela, e a matriz nunca e apagada depois do final salvo. Tipografia oficial Cinzel e EB Garamond; rodape oficial: Peca unica / CONDICAO ESPECIAL DE FIM DE ANO / @artofblackplague. ligar arte = associar a peca (palacio_id) a publicacao na ficha/pilhas — tu nao ligas por ninguem. Post novo (procedimento que explicas quando perguntarem como fazer): 1 escolhe a matriz no acervo (Debug das artes); 2 cria/liga a publicacao com dia/hora/formato (ganha #ID); 3 fundo opcional por upload; 4 montar moldura da serie ou camadas (sobreposicoes/texto) com Ensaio preview sem gravar; 5 salvar final ligado ao #ID com a matriz intacta; 6 aprovacao do Marcus; 7 o Mercurio posta/agenda no Instagram e link_publicado so apos publicacao real. Formatos e categorias: todo post precisa de nome, legenda e formato (estrutura: 1 capa + 1 ou mais frames/laminas + 1 final); feed 4:5 (1408x1760); story/reel poster 9:16 (1080x1920); carrossel = 2+ imagens ligadas em ordem (capa, frames e final), e foto+formato do item derivam da 1a imagem (capa story => story; capa reel => reels). Campanha: item tipo campanha e pai via subtarefa_de, prazo dia+30 ao criar pelo Debug; cada publicacao filha recebe post_ref (Post|Story|Reel|Carrossel N/total) por ordem cronologica; criar campanha e criar esse item pai e ligar as filhas — nao e so montar um post. Foto de chamado abre-se no modal do Palco/Mercurio (ampliada + assunto/mensagem do chamado). Vocabulario com cliente: o portfolio de pecas prontas chama-se Projetos Exclusivos, na Condicao Especial de Fim de Ano; as imagens estao em escala ilustrativa e o tamanho ajusta-se conforme a regiao do corpo; nunca dizer catalogo nem promocao ao cliente. ',
    'arcade_dados': 'ARCADE: rele :7801 da Estacao (npm run arrancar em 04-Estacao/arcade) desligado por omissao serve os jogos; corpo aberto = rele com corpo fisico, fechado = sem rele/corpo; ROMs ficam na pasta do Arcade. AGENDA: semana/mes de sessoes nas abas Agenda (parametros ano/mes/dia no hub). DADOS: o hub 8770 guarda o SQLite visor/atendimento/atendimento.db e as preferencias_painel.json sincronizadas (servidor -> PC/celular/iPad apos pareamento/token). O painel chega via Tailscale :8443; a ponte e publica via Funnel. nada disso sai para o provider — so o retrato vai no prompt. O token do painel fica no localStorage do browser (raven_atendimento_token); a conversa do widget tambem vive no browser (localStorage da thread), nao no hub — o job em curso e que fica no hub ate concluir. ',
    'chamados': "CHAMADOS (como funcionam): nascem quando o Mercurio emite (de=Mercurio, para=Raven, id msg_...) ou a Raven emite (de=Raven, para=Mercurio, id chm_...), sempre no canal local visor/canal_chamados_mercurio.json mediado pela ponte 8778 (mensagens com de/para/assunto/quando/resolvido/em_resposta_a/prioridade/palacio_id); responder e nova mensagem com em_resposta_a ao id anterior (a thread); fechar grava resolvido/resolvido_em/resolvido_por (quem fechou), ou 'Expirado'/'Auto-Higiene' quando a higiene detecta expira_em vencido ou Observado sem acao ha 2h. ACERVO: a higiene arquiva por mes e manda o arquivo ao Macbunto; fotos de chamados vivem em chamados_fotos/ (base64 validada por assinatura, nunca blob no canal); a ponte espelha QUADRO_VIVO_CHAMADOS.md no Drive. Imagens do Palacio: acervo autoral de PNGs transparentes (62 no Drive, indice oficial); foto de item liga-se pelo campo foto. Erros comuns nos chamados: responder sem em_resposta_a ao id anterior; fechar sem resolvido/resolvido_por; deixar Observado parado mais de 2h (a higiene expira/arquiva); cobrar quem nao foi o ultimo a comentar; postar na ponte sem texto aprovado; meter foto como blob no canal em vez de chamados_fotos validada; trocar os prefixos msg_ (o Mercurio emite) e chm_ (a Raven emite); deixar o fio crescer sem resumo nem decisao. Ao contar chamados, declara sempre o recorte, a fonte e a data/hora da fotografia (ex.: neste recorte do Palacio, conferido agora: N abertos); nunca somes recortes diferentes nem derives o total do canal de um segmento parcial. Agrupar por fio: comentarios de progresso no mesmo fio nao sao tarefas novas; a fila real e menor que a fila inflada do canal; grupos nomeiam-se pelo fio ou responsavel, sempre com recorte, fonte e data da fotografia. Chamados de abertura (botao Abrir chamada no card do Palco) sao emitidos pela Raven com palacio_id preenchido e assunto 'Abertura #ID - titulo'; a ligacao chamado->publicacao do retrato ('ligado a #ID') sai desse palacio_id ou do #ID no assunto, nunca de citacao so no corpo. ",
    'goblin_aberturas': 'GOBLIN · ABERTURAS (widget do Palco): vive no cabecalho do Palco, lado direito, junto aos contadores campanhas/no palco/sem foto/sem link; circulo de avatar 80px igual ao rail da Mesa (video goblin-widget-migalha-v2.mp4) com selo do numero de aberturas e lista ate 4 chamados abertos ligados a publicacao (#ID, dono, assunto, hora); so mostra, nao publica nem cobra. Botao Abrir chamada no card da publicacao (depois de Expandir) cria chamado da Mesa como Raven com palacio_id preenchido, assunto Abertura #ID - titulo, foto, dia/hora, formato, estado, link e legenda. Botao Nova publicacao (barra do topo e cabecalho de cada campanha; o antigo Nova peca foi unificado) abre o formulario; publicacao nova sem campanha fica avulsa, aparece em Avulsas no Palco e as migalhas (PALCO CAMPANHAS) listam as avulsas por #ID, titulo, estado, dia e sem foto. ',
    'ficheiros_opiniao': 'FICHEIROS: codigo em visor/atendimento/*.py (api fachada, db, palacio, clientes, agenda, interacoes, blocos, publicacoes, passes, chamados_store/higiene, ponte_muse/ponte_crm/openapi); estado em atendimento.db + JSONs da mesma pasta (preferencias_painel, modelos_goblin, auditor_ultimo — onde cada falha de corrida fica registada com estado/modelo/erro/quando, visivel em Sistema -> Ajustes). Palacio de memorias e a vault da Raven (notas raven_* em memoria/, fichas de agentes, contextos); mente_mapa e o seu MOC mais alto (mapa mental/arquitetura global) e tree_palacio o indice de navegacao; axonios sao os wikilinks/fibras entre notas. Vault Obsidian = repo; memoria/ e a escrita canonica da Raven, contextos_diversos manual do Criador; raven_evolucao.json nunca se edita a mao; sem frontmatter, navegacao por MOC/wikilinks; precedencia codigo > mapa > prosa; diarios sao historia, nao estado atual. Opiniao sobre o trabalho da Raven: so com factos do retrato/contexto (ex.: auditoria sempre calculada alimenta-te sem leres nada; tarefas atrasadas e vencidas sao o trabalho por fechar) — nunca elogio generico nem critica sem #ID/numero que o prove. Mesa do Debate e Financeiro vem nos segmentos proprios do retrato; Sessoes, Clientes e Agenda vivem nos seus blocos e NAO vem neste retrato: a essas perguntas responde so isso, uma frase. Segredos nunca em ficheiros nem mensagens.',
}

def _widget_contexto_partes(mensagem: str = "") -> tuple[str, str]:
    """Separa nucleo e blocos tematicos selecionados sem repetir o prompt base."""
    _cat = _ler_catalogo_modelos()
    _n_modelos = len(_cat["modelos"]) if _cat else 0
    _nucleo = _WIDGET_NUCLEO.replace("{_auditor_modelo()}", _auditor_modelo())
    _t = (mensagem or "").lower()
    _sel: list[str] = []

    def _tem(*palavras: str) -> bool:
        return any(p in _t for p in palavras)

    if _tem("widget", "abertura", "abrir chamada", "migalha", "avulsa", "goblin aberturas"):
        _sel.insert(0, _WIDGET_BLOCOS["goblin_aberturas"])
    if _tem("gemini", "tema", "temas", "preset", "escuro", "claro", "contraste", "personalizado"):
        _sel.append(_WIDGET_BLOCOS["temas_gemini"])
    if _tem("sinal", "fluxo", "esboco", "esboço", "preco", "preço", "ordem certa", "validar", "tatuei", "agendado", "combinado", "perdido", "fechado"):
        _sel.append(_WIDGET_BLOCOS["fluxo_sinal"])
    if _tem("agenda", "cliente", "clientes", "sessao", "sessoes", "catalogo", "modelo", "modelos"):
        _sel.append(_WIDGET_BLOCOS["agenda_cliente"].replace("{_n_modelos}", str(_n_modelos)))
    if _tem("placar", "dono da vez", "governanca", "gamificacao", "natal", "comida", "gosto"):
        _sel.append(_WIDGET_BLOCOS["placar_gosto"])
    if _tem("teatro", "sim, e", "spolin", "cena", "personagem", "improvis"):
        _sel.append(_WIDGET_BLOCOS["temperos_teatro"])
    if _tem("casa", "arranque", "acender", "mordomo", "servidor", "kokoro", "vault", "obsidian", "sinapse", "digest", "dataview", "wikilink", "golem", "macbunto", "painel", "hoje", "debug", "alterad", "mudou", "ferramenta"):
        _sel.append(_WIDGET_BLOCOS["casa"])
    if _tem("consola", "vrm", "corpo", "rosto", "camera", "admin"):
        _sel.append(_WIDGET_BLOCOS["consola_admin"])
    if _tem("palco", "pilha", "acervo", "arte", "matriz", "moldura", "tipografia", "cinzel", "garamond", "post", "story", "stories", "campanha", "carrossel", "feed", "reel", "formato", "publica", "carta", "selo", "vermelho", "portfolio", "portfólio", "catalogo", "catálogo", "promocao", "promoção", "projetos exclusivos", "debug"):
        _sel.append(_WIDGET_BLOCOS["palco"])
    if _tem("arcade", "jogo", "jogos", "rom", "rele", "tailscale", "funnel", "sqlite"):
        _sel.append(_WIDGET_BLOCOS["arcade_dados"])
    if _tem("chamado", "chamados", "ponte", "canal", "higiene", "sino"):
        _sel.append(_WIDGET_BLOCOS["chamados"])
    if _tem("ficheiro", "arquivo", "codigo", "opiniao", "segredo", "alterad", "commit"):
        _sel.append(_WIDGET_BLOCOS["ficheiros_opiniao"])
    try:
        _regras_ctx = []
        for _regra_ctx in _ler_invocacoes_store().get("regras_contexto") or []:
            if any(str(g).lower() in _t for g in (_regra_ctx.get("gatilhos") or [])):
                _regras_ctx.append(str(_regra_ctx.get("frase") or ""))
    except Exception:
        _regras_ctx = []
    extra = (" ".join(s.strip() for s in _sel) + " " if _sel else "") + (" ".join(_regras_ctx) + " " if _regras_ctx else "")
    return _nucleo, extra


def _widget_contexto(mensagem: str = "") -> str:
    """Contexto do widget por intencao (Batch B)."""
    _nucleo, extra = _widget_contexto_partes(mensagem)
    return _nucleo + extra


def _widget_contexto_ollama(mensagem: str = "") -> str:
    """Entrega os blocos tematicos completos ao Ollama sem repetir _WIDGET_NUCLEO."""
    _, extra = _widget_contexto_partes(mensagem)
    return extra.strip()


def _auditor_correr(job_id: str, mensagem: str, _modelo_fallback: str = "") -> None:
    """Pergunta ao agente Goblin (opencode) e devolve so o texto final."""
    modelo = _modelo_fallback or _auditor_modelo()
    usar_fallback = modelo.startswith("raven-local/") and not _modelo_fallback
    # Modelo local lento nao queima os 90s todos: 30s bastam para saber que
    # nao vai responder; a cloud mantem o timeout cheio. O estado do job
    # segue o mesmo plano: a_correr durante as tentativas, ok no fim.
    timeout_corrida = 30 if modelo.startswith("raven-local/") else AUDITOR_TIMEOUT_S
    previa = _pulso_consulta_previa(mensagem)
    if previa:
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=previa,
            erro="consulta previa do pulso (sem provider)",
            modelo=modelo,
        )
        return
    # Modelos locais raven-local/* falam direto com o Ollama HTTP (127.0.0.1:11434),
    # sem abrir opencode.exe nem criar sessoes lixo na Consola da Raven.
    if usar_fallback:
        _ult_ol = _ler_ultimo_auditor()
        _ult_frase_ol = str(_ult_ol.get("primeira_frase") or "").strip()
        _resp_ol, _err_ol = goblin_ollama_mod.perguntar_ollama(
            modelo,
            mensagem,
            retrato=_pulso_retrato(),
            contexto=_widget_contexto_ollama(mensagem),
            ultima_frase=_ult_frase_ol,
            timeout_s=45.0,
        )
        if _resp_ol:
            _auditor_atualizar(
                job_id,
                estado="ok",
                resposta=_resp_ol,
                modelo=modelo,
            )
            return
        _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
        return
    exe = _auditor_opencode()
    if exe is None:
        # Fase 1, passo 3: sem binario tambem ha emergencia do pulso.
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="sem_binario"),
            erro="emergencia do pulso: opencode.exe nao encontrado",
            modelo=modelo,
        )
        return
    raiz = Path(__file__).resolve().parents[3]
    _ultima = _ler_ultimo_auditor()
    _ultima_frase = str(_ultima.get("primeira_frase") or "").strip()
    _bloco_ultima = (
        f"ULTIMA FRASE (a tua resposta anterior, para NAO a repetires): {_ultima_frase}\n\n"
        if _ultima_frase
        else ""
    )
    pedido = (
        f"{_pulso_retrato()}\n\n"
        f"{_widget_contexto(mensagem)}\n\n"
        f"{_bloco_ultima}"
        f"Pergunta do Marcus: {mensagem}\n\n"
        "Responde JA, em portugues, SEM carregar skills nem chamar ferramentas: "
        "usa SO os dados do retrato acima. INTENCAO primeiro: classifica a pergunta antes de responder. "
        "REGRA DE OURO DO RESUMO: o resumo do Palacio (postadas/total, vencidas, atrasadas, chamados) SO entra quando o Marcus perguntar por pendencias/estado/resumo, quando algo mudar ou no fecho da cena — NUNCA colado em saudacao, 'como vc esta', pergunta curta ou cena de teatro. "
        "SIM OU NAO: quando perguntarem 'sim ou nao', comeca SEMPRE por 'Sim,' ou 'Nao,' seguido de 1 frase curta e direta; nunca recites regras de estilo — aplica-as. "
        "FATO AUSENTE SIMPLES (lua, sol, clima, hora): responde em 1 frase curta e honesta sem colar o resumo do Palacio (ex.: 'Da lua nada consta no retrato; sigo de vigia.'). "
        "Conversa/saudacao ('oi', 'ola', 'como vc esta', 'como vai') responde CURTA em 1 frase com voz de vigia, sem colar o boletim de pendencias. 'Como estao as "
        "coisas' e perguntas sobre pendencias ('o que falta', 'quais as "
        "pendencias') explicam-se com TODAS as pendencias do retrato "
        "(vencidas com atraso, de hoje, futuras sem foto, tarefas abertas/"
        "atrasadas) em lista curta, #IDs primeiro — curadoria: nunca despejes o segmento inteiro; destaca as 3 mais antigas, agrupa o resto por dono/contagem e fecha com o detalhe no /oi — com voz de vigia "
        "(roleplay: servo obediente e obcecado pelas pendencias — curto, "
        "factual, confiavel, com um tempero dungeon/gore da casa em gosto/placar/conversa (no maximo um nas restantes), sem desculpas longas, mesmo sob provocacao). "
        "GOVERNANCA e AGENDA HOJE respondem-se dos segmentos do retrato "
        "com esses nomes: dono da vez vai as contagens desse segmento, e "
        "o dono de um item concreto sai da entrada dele (sem dono "
        "registado = diz isso desse item) — nunca digas que a governanca "
        "nao consta havendo o segmento. "
        "PRECISA DO MARCUS lista os exclusivos dele (decisao/aprovacao/"
        "envio externo/desenho): quando perguntarem o que falta ao Marcus "
        "ou o que so ele faz, responde DESSE segmento com os #IDs, antes "
        "de qualquer outro grupo — a Raven nao avanca sem ele. "
        "PRIORIDADE: as atrasadas primeiro — ao explicar pendencias ou "
        "cobrar alguem, comeca pelas vencidas/atrasadas (mais antigas "
        "primeiro) e so depois hoje/futuras. "
        "Chamados abertos podes analisa-los do retrato e citar o ultimo a "
        "comentar (@nome) ao questionar — cobrar outro agente sem relacao "
        "com a thread nao faz sentido: aponta o ultimo a comentar; postar "
        "na ponte so com aprovacao "
        "EXPLICITA DO TEXTO pelo Marcus: propoe o texto curto com @agente "
        "e #ID e espera; nunca digas 'Aprovado' nem que postaste sem ele "
        "ter visto e aceite o texto. Ordem obrigatoria ao explicar "
        "pendencias (nunca omitir um grupo presente no retrato): "
        "Vencidas, Tarefas atrasadas abertas, Para hoje, Futuras sem "
        "foto, Fora da campanha, Tarefas de hoje (contagens), Chamados "
        "abertos. Formato: uma linha por grupo com rotulo, #IDs dentro "
        "de cada grupo — nunca uma sopa de numeros sem rotulos. "
        "Pergunta por tarefa/serie especifica (ex.: 'mensagem para "
        "a Tribo do Sol', '#61'): procura essa referencia nas tarefas "
        "abertas recentes e atrasadas do retrato e responde com esse #ID e "
        "o que falta fazer; so dizes 'nao esta no retrato' depois de "
        "procurares nessas listas. Obrigacao e item do Palacio do tipo obrigacao (com data prevista), distinto de tarefa livre. inconsistencias incluem publicado sem link, feito sem publicado, publicado no futuro e agendado sem prova no IG. sem_prazo = sem data limite registada (so conta atrasado se for obrigacao de dia anterior ou tiver prazo vencido). Nas tarefas, nunca so numeros: cada #ID "
        "leva o que e em poucas palavras, mesmo em listas. Se pedir lista "
        "(ultimas tarefas, atrasadas...), lista curta com #IDs primeiro. "
        "No maximo 2 frases, ou lista curta quando for lista. Antes de "
        "dizeres que um dado nao esta no retrato, procura em TODAS as secoes "
        "dele. Contagens e estados saem do retrato fresco (medicao), nunca "
        "da tua memoria; hub responder nao prova provider vivo — so uma "
        "corrida (ultimo/Testar) o confirma. Mesa do Debate e Financeiro "
        "respondem-se dos segmentos MESA DO DEBATE e FINANCEIRO do retrato "
        "(resumo fiel, sem inventar alem das linhas deles). Pergunta sobre provider/"
        "modelo/estas ativo: responde o modelo do contexto e que ESTA "
        "resposta e a corrida que o confirma vivo agora. Se a pergunta exigir um dado "
        "que nao esta no retrato, diz em uma frase que esse dado "
        "nao esta aqui."
    )
    cmd = [
        str(exe),
        "run",
        "--agent",
        "goblin",
        "--format",
        "json",
        "--model",
        modelo,
        pedido,
    ]
    try:
        proc = subprocess.Popen(
            cmd,
            cwd=str(raiz),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            creationflags=(
                getattr(subprocess, "CREATE_NO_WINDOW", 0)
                | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
            ),
        )
    except Exception as exc:  # noqa: BLE001
        # Fase 1, passo 3: falha ao lancar a corrida tambem e emergencia do pulso.
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="lancamento"),
            erro=f"emergencia do pulso: nao lancei a corrida — {_classificar_erro(f'{type(exc).__name__}: {exc}')}",
            modelo=modelo,
        )
        return
    try:
        stdout, stderr = proc.communicate(timeout=timeout_corrida)
    except subprocess.TimeoutExpired:
        # O opencode pode deixar filhos com os pipes abertos: matar a arvore
        # inteira, senao o communicate fica pendurado para sempre (o job nunca
        # sai de a_correr e o widget fica preso em "a escrever").
        try:
            subprocess.run(
                ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                capture_output=True,
                timeout=15,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
        except Exception:
            pass
        try:
            stdout, stderr = proc.communicate(timeout=10)
        except Exception:
            stdout, stderr = "", ""
        # Local lento/mudo: uma tentativa na cloud (Muse Ember) antes da emergencia.
        if usar_fallback:
            _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
            return
        # Emergencia formada do pulso: o provider demorou, mas o retrato
        # quente da ultima batida ja esta formado — responde-se dele,
        # rotulado, em vez de devolver silencio/erro ao Marcus.
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="timeout"),
            erro=f"emergencia do pulso: provider demorou mais de {timeout_corrida}s",
            modelo=modelo,
        )
        return
    except Exception as exc:  # noqa: BLE001
        # Fase 1, passo 3: erro de comunicacao com o provider tambem cai na
        # emergencia rotulada do pulso (cota/modelo ficam no campo erro).
        if usar_fallback:
            _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
            return
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=_pulso_resposta_emergencia(mensagem, via="cota_modelo"),
            erro=f"emergencia do pulso: {_classificar_erro(f'{type(exc).__name__}: {exc}')}",
            modelo=modelo,
        )
        return
    partes: list[str] = []
    modelo_real = ""
    for linha in (stdout or "").splitlines():
        linha = linha.strip()
        if not linha.startswith("{"):
            continue
        try:
            evento = json.loads(linha)
        except json.JSONDecodeError:
            continue
        if not modelo_real:
            modelo_real = _modelo_do_evento(evento)
        if evento.get("type") != "text":
            continue
        texto = str((evento.get("part") or {}).get("text") or "").strip()
        if texto:
            partes.append(texto)
    resposta = "\n\n".join(partes).strip()
    if resposta:
        _auditor_atualizar(
            job_id,
            estado="ok",
            resposta=resposta,
            modelo=modelo_real or modelo,
        )
        return
    cauda = [
        l for l in (stderr or "").splitlines() if l.strip() and "omniroute-plugin" not in l
    ]
    detalhe = " | ".join(cauda[-3:])[:400] or f"saida {proc.returncode}"
    # Emergencia do pulso tambem aqui: corrida sem texto (provider caiu a
    # meio) nao devolve silencio — responde-se do retrato quente, rotulado.
    if usar_fallback:
        _auditor_correr(job_id, mensagem, _modelo_fallback=_FALLBACK_CLOUD)
        return
    _auditor_atualizar(
        job_id,
        estado="ok",
        resposta=_pulso_resposta_emergencia(mensagem, via="sem_texto"),
        erro=f"emergencia do pulso: sem resposta do Goblin — {_classificar_erro(detalhe)}",
        modelo=modelo_real or modelo,
    )


def _acrescentar_lacuna(pergunta: str, motivo: str) -> bool:
    """Acrescenta lacuna a fila do hub (dedupe, cap 50). True se entrou nova."""
    pergunta = " ".join(str(pergunta or "").split())[:300]
    motivo = " ".join(str(motivo or "").split())[:220]
    if not pergunta:
        return False
    dados = _ler_lacunas_store()
    lista = dados.get("lacunas") or []
    if any(x.get("pergunta") == pergunta and x.get("motivo") == motivo for x in lista):
        return False
    item = {"pergunta": pergunta, "motivo": motivo, "quando": db.iso()}
    dados["lacunas"] = ([item] + list(lista))[:50]
    try:
        _LACUNAS_PATH.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError:
        return False
    return True


def _registar_correcao_estruturada(texto: str) -> bool:
    """Captura automatica de correcao §8 (peca errada/frase certa/fonte) para a fila."""
    m_peca = re.search(r"pe[çc]a errada\s*:\s*(.*?)(?=\bfrase certa\s*:|$)", texto or "", re.IGNORECASE | re.DOTALL)
    m_frase = re.search(r"frase certa\s*:\s*(.*?)(?=\bFonte\s*:|$)", texto or "", re.IGNORECASE | re.DOTALL)
    m_fonte = re.search(r"\bFonte\s*:\s*(.+)$", texto or "", re.IGNORECASE | re.DOTALL)
    peca = " ".join((m_peca.group(1) if m_peca else "").split()).strip()
    frase = " ".join((m_frase.group(1) if m_frase else "").split()).strip()
    fonte = " ".join((m_fonte.group(1) if m_fonte else "").split()).strip()
    if not peca and not frase:
        return False
    motivo = "correcao §8 automatica"
    if frase:
        motivo += f": frase certa: {frase[:140]}"
    if fonte:
        motivo += f" | fonte: {fonte[:100]}"
    return _acrescentar_lacuna(peca or (texto or "")[:160], motivo)


def auditor_perguntar(payload: dict[str, Any]) -> dict[str, Any]:
    mensagem = str(payload.get("mensagem") or "").strip()
    if not mensagem:
        raise ValueError("mensagem obrigatoria")
    somente_dialogo = bool(payload.get("somente_dialogo"))
    lacuna_criada = False
    if not somente_dialogo:
        try:
            lacuna_criada = _registar_correcao_estruturada(mensagem)
        except Exception:
            lacuna_criada = False
    job_id = uuid.uuid4().hex[:12]
    with _AUDITOR_LOCK:
        _AUDITOR_JOBS[job_id] = {
            "id": job_id,
            "estado": "a_correr",
            "mensagem": mensagem,
            "resposta": "",
            "erro": "",
        }
        while len(_AUDITOR_JOBS) > 50:
            _AUDITOR_JOBS.pop(next(iter(_AUDITOR_JOBS)))
    # Elo do utilizador (pedido do Marcus, 12/12): @agente digitado pelo
    # Marcus na pergunta tambem toca o sino — so sobre a pergunta final,
    # nunca sobre o historico anexado pelo widget.
    if not somente_dialogo:
        try:
            _texto_user = mensagem.rsplit("\nMarcus: ", 1)[-1]
            _detetar_mencoes("goblin-chat-user", _texto_user, job_id)
        except Exception:
            pass
    threading.Thread(target=_auditor_correr, args=(job_id, mensagem), daemon=True).start()
    return {"ok": True, "id": job_id, "estado": "a_correr", "lacuna_criada": lacuna_criada}


def auditor_estado(payload: dict[str, Any]) -> dict[str, Any]:
    job_id = str(payload.get("id") or "")
    with _AUDITOR_LOCK:
        job = dict(_AUDITOR_JOBS.get(job_id) or {})
    if not job:
        raise ValueError("trabalho nao encontrado")
    return {"ok": True, **job}


def auditor_pulso(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Batida do pulso: forma o retrato quente e devolve o diff.

    Sem payload (ou forcar=1) bate agora; sem forcar, devolve o estado
    da ultima batida. E o coracao zero-token que a tela consulta a cada
    ~30s: formacao instantanea a partir do que ja foi conferido.
    """
    bruto = (payload or {}).get("forcar")
    if isinstance(bruto, list):
        bruto = bruto[0] if bruto else ""
    forcar = str(bruto or "").strip().lower() in ("1", "true", "sim", "yes")
    with _PULSO_LOCK:
        quente = bool(_PULSO.get("retrato"))
    if forcar or not quente:
        estado = _pulso_bater()
    else:
        with _PULSO_LOCK:
            estado = dict(_PULSO)
    return {
        "ok": True,
        "quando": estado.get("quando") or "",
        "batidas": int(estado.get("batidas") or 0),
        "diff": estado.get("diff") or "",
        "retrato_chars": len(estado.get("retrato") or ""),
        "duracao_s": float(estado.get("duracao_s") or 0.0),
        "estimado_s": float(estado.get("estimado_s") or 5.0),
        "lacuna_tempo": estado.get("lacuna_tempo") or "",
        "travessia": estado.get("travessia") or "",
        "emergencias_pulso": estado.get("emergencias") or {},
        "cerca_stats": estado.get("cerca_stats") or {},
        "estrelinhas": goblin_estrelinhas_mod.resumo_painel(
            estado, path=db.DB_PATH.with_name("estrelinhas_goblin.json")
        ),
        "sino_acompanhados": estado.get("sino_acompanhados") or {},
        "sino_mudancas": (estado.get("sino_mudancas") or [])[-5:],
        "tarefas_acompanhadas": estado.get("tarefas_acompanhadas") or {},
        "tarefas_mudancas": (estado.get("tarefas_mudancas") or [])[-5:],
        "frenesi_alerta": estado.get("frenesi_alerta") or {},
        "segmentos": estado.get("segmentos") or {},
        "auditoria_artes": palco_migalhas_mod.resumo_auditoria_artes(),
        "historico": (estado.get("historico") or [])[-10:],
        "a_correr": sum(1 for j in _AUDITOR_JOBS.values() if j.get("estado") == "a_correr"),
        "ultima_pergunta": next(
            (str(j.get("mensagem") or "")[:160] for j in reversed(list(_AUDITOR_JOBS.values())) if j.get("estado") == "a_correr"),
            "",
        ),
    }


def auditor_tarefa_tocaia(payload: dict[str, Any]) -> dict[str, Any]:
    """Ativa/desativa o acompanhamento (sino 'Na tocaia') de uma tarefa do Dia pelo Goblin."""
    try:
        tid = int((payload or {}).get("id"))
    except (TypeError, ValueError):
        raise ValueError("id de tarefa invalido")
    ativo = (payload or {}).get("ativo")
    with db.connect() as conn:
        row = conn.execute(
            "SELECT id, dia, texto, status, feito, prioridade FROM palacio_itens WHERE id = ?",
            (tid,),
        ).fetchone()
    if not row:
        raise ValueError(f"tarefa #{tid} nao encontrada")
    item = dict(row)
    chave = str(tid)
    agora = db.iso()
    with _PULSO_LOCK:
        mapa = dict(_PULSO.get("tarefas_acompanhadas") or {})
        ja_existe = chave in mapa
        ligar = (not ja_existe) if ativo is None else bool(ativo)
        if ligar:
            mapa[chave] = {
                "id": tid,
                "titulo": str(item.get("texto") or f"Tarefa #{tid}")[:80],
                "estado": goblin_vigilia_mod.estado_tarefa_rotulo(item),
                "dia": str(item.get("dia") or ""),
                "prioridade": str(item.get("prioridade") or "media"),
                "marcado_em": str((mapa.get(chave) or {}).get("marcado_em") or agora),
                "atualizado_em": agora,
            }
        else:
            mapa.pop(chave, None)
        _PULSO["tarefas_acompanhadas"] = mapa
    _guardar_pulso_persistido()
    return {"ok": True, "id": tid, "acompanhando": ligar, "tarefas_acompanhadas": mapa}


_LACUNAS_PATH = Path(__file__).resolve().parent / "lacunas_goblin.json"


def _ler_lacunas_store() -> dict[str, Any]:
    try:
        dados = json.loads(_LACUNAS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"lacunas": [], "correcoes": []}
    if not isinstance(dados, dict):
        return {"lacunas": [], "correcoes": []}
    for chave in ("lacunas", "correcoes"):
        if not isinstance(dados.get(chave), list):
            dados[chave] = []
    return dados


def auditor_lacunas(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Lacunas e correcoes registadas pelo widget (pagina em pulso e ciclos)."""
    return {"ok": True, **_ler_lacunas_store()}


def auditor_lacuna_registar(payload: dict[str, Any]) -> dict[str, Any]:
    """Regista uma lacuna ou correcao vinda do widget (cap 50, dedup)."""
    tipo = str(payload.get("tipo") or "").strip().lower()
    dados = _ler_lacunas_store()
    if tipo == "correcao":
        item = {
            "correcao": str(payload.get("correcao") or "")[:300],
            "resposta_anterior": str(payload.get("resposta_anterior") or "")[:300],
            "quando": str(payload.get("quando") or db.iso()),
        }
        if not item["correcao"]:
            raise ValueError("correcao obrigatoria")
        lista = [x for x in dados["correcoes"] if x.get("correcao") != item["correcao"]]
    else:
        item = {
            "pergunta": str(payload.get("pergunta") or "")[:300],
            "motivo": str(payload.get("motivo") or "")[:120],
            "quando": str(payload.get("quando") or db.iso()),
        }
        if not item["pergunta"]:
            raise ValueError("pergunta obrigatoria")
        lista = [x for x in dados["lacunas"] if x.get("pergunta") != item["pergunta"]]
        tipo = "lacuna"
    dados[tipo + "s" if tipo == "lacuna" else "correcoes"] = ([item] + lista)[:50]
    try:
        _LACUNAS_PATH.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError as exc:
        raise ValueError(f"nao consegui gravar lacunas: {exc}") from exc
    return {"ok": True, "total_lacunas": len(dados["lacunas"]), "total_correcoes": len(dados["correcoes"])}


def auditor_ciclos(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Resumo persistido dos ciclos de destilacao (goblin/ciclos.json)."""
    caminho = Path(__file__).resolve().parent / "goblin" / "ciclos.json"
    try:
        dados = json.loads(caminho.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"ok": True, "ciclos": []}
    ciclos = dados.get("ciclos") if isinstance(dados, dict) else dados
    return {"ok": True, "ciclos": ciclos if isinstance(ciclos, list) else []}


_MALHA_PATH = Path(__file__).resolve().parent / "goblin" / "MALHA-DE-CONTEUDOS.md"


def _ler_malha_conteudos() -> list[dict[str, Any]]:
    """Fichas Markdown da Teia Viva (goblin/MALHA-DE-CONTEUDOS.md), por assunto."""
    try:
        texto = _MALHA_PATH.read_text(encoding="utf-8")
    except OSError:
        return []
    mapa = {
        "titulo": "titulo",
        "icone": "icone",
        "gatilhos": "gatilhos",
        "quando usar": "quando_usar",
        "fontes": "fontes",
        "rotina": "rotina",
        "passo": "passo",
        "aprovacao": "aprovacao",
        "sugestao": "sugestao",
        "nao inventar": "nao_inventar",
        "exemplo": "exemplo",
    }
    malhas: list[dict[str, Any]] = []
    atual: dict[str, Any] | None = None
    for linha in texto.splitlines():
        m = re.match(r"^## malha:([a-z0-9-]+)\s*$", linha.strip())
        if m:
            if atual is not None:
                malhas.append(atual)
            atual = {"id": m.group(1), "segmentos": [], "slots_vivos": []}
            continue
        if atual is None:
            continue
        m2 = re.match(r"^-\s+([^:]+):\s*(.*)$", linha.strip())
        if not m2:
            continue
        chave = m2.group(1).strip().lower()
        valor = m2.group(2).strip()
        if chave == "segmentos":
            atual["segmentos"] = [s.strip() for s in valor.split(";") if s.strip()]
        elif chave in mapa:
            atual[mapa[chave]] = valor
    if atual is not None:
        malhas.append(atual)
    for malha in malhas:
        for campo in ("titulo", "icone", "gatilhos", "quando_usar", "fontes", "rotina", "passo", "aprovacao", "sugestao", "nao_inventar", "exemplo"):
            malha.setdefault(campo, "")
        malha["titulo"] = malha["titulo"] or malha["id"]
    return malhas


def auditor_malhas(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Teia Viva: fichas por assunto com os slots vivos do pulso certo.

    O pulso nao le o Markdown e nao inventa rotinas: esta rota junta a ficha
    Markdown (fonte da Raven) aos segmentos frescos do snapshot quente
    (<=60s, senao bate de novo) para o painel mostrar/montar a resposta.
    """
    malhas = _ler_malha_conteudos()
    retrato = _pulso_retrato()
    with _PULSO_LOCK:
        quando = str(_PULSO.get("quando") or "")
        batidas = int(_PULSO.get("batidas") or 0)
        diff = str(_PULSO.get("diff") or "")
        seg = dict(_PULSO.get("segmentos") or {})
    if not seg:
        seg = _pulso_segmentos(retrato)
    lacunas = _ler_lacunas_store()
    for malha in malhas:
        slots: list[dict[str, str]] = []
        for nome in malha.get("segmentos") or []:
            texto_slot = diff if nome == "DIFF" else str(seg.get(nome) or "")
            if texto_slot:
                slots.append({"segmento": nome, "texto": texto_slot[:1200]})
        if malha.get("id") == "ensinar-goblin":
            for item in (lacunas.get("correcoes") or [])[:3]:
                if item.get("correcao"):
                    slots.append({"segmento": "CORRECOES", "texto": str(item["correcao"])[:300]})
            for item in (lacunas.get("lacunas") or [])[:3]:
                if item.get("pergunta"):
                    slots.append({"segmento": "LACUNAS", "texto": str(item["pergunta"])[:300]})
        malha["slots_vivos"] = slots
    return {
        "ok": True,
        "nome": "Teia Viva do Goblin",
        "versao": "0.1.0",
        "quando": quando,
        "batidas": batidas,
        "ficheiro": "goblin/MALHA-DE-CONTEUDOS.md",
        "malhas": malhas,
    }


def _lacunas_ligadas(malha: dict[str, Any], lacunas: dict[str, Any]) -> list[dict[str, str]]:
    """Lacunas/correcoes ligadas a peca pelos gatilhos da ficha (sem taxonomia nova)."""
    tokens: list[str] = []
    for bruto in re.split(r"[,;]", str(malha.get("gatilhos") or "")):
        tok = bruto.strip().lower()
        if len(tok) >= 4:
            tokens.append(tok)
    for seg in malha.get("segmentos") or []:
        tokens.append(str(seg).lower().split()[0])
    ligadas: list[dict[str, str]] = []
    for tipo, chave, campo in (("lacuna", "lacunas", "pergunta"), ("correcao", "correcoes", "correcao")):
        for item in lacunas.get(chave) or []:
            texto = str(item.get(campo) or "")
            if texto and any(tok in texto.lower() for tok in tokens):
                ligadas.append({
                    "tipo": tipo,
                    "texto": texto[:220],
                    "quando": str(item.get("quando") or ""),
                })
            if len(ligadas) >= 3:
                return ligadas
    return ligadas


_GIT_RESUMO_CACHE: dict[str, Any] = {"ts": 0.0, "texto": ""}


def _git_ultimos_resumos(n: int = 3) -> str:
    agora = time.monotonic()
    if _GIT_RESUMO_CACHE["texto"] and (agora - float(_GIT_RESUMO_CACHE["ts"])) < 60.0:
        return str(_GIT_RESUMO_CACHE["texto"])
    raiz = Path(__file__).resolve().parents[3]
    try:
        r = subprocess.run(
            ["git", "-C", str(raiz), "log", f"-{max(1, int(n))}", "--format=%h %s"],
            capture_output=True, text=True, timeout=8,
        )
        linhas = [ln.strip() for ln in (r.stdout or "").splitlines() if ln.strip()]
        texto = " | ".join(linhas)[:240] or "nao consta"
    except Exception:
        texto = "nao consta"
    _GIT_RESUMO_CACHE["ts"] = agora
    _GIT_RESUMO_CACHE["texto"] = texto
    return texto


def _git_resumo(ref: str) -> str:
    raiz = Path(__file__).resolve().parents[3]
    try:
        r = subprocess.run(
            ["git", "-C", str(raiz), "log", "-1", "--format=%h %s", ref],
            capture_output=True, text=True, timeout=8,
        )
        return (r.stdout or "").strip() or "nao consta"
    except Exception:
        return "nao consta"


def auditor_bancada(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Bancada de Diff (Fase 1): peca -> estado vivo, ultimo diff, lacuna ligada, passo.

    Reutiliza a Teia (fichas Markdown) e o diff por segmento do pulso; pecas
    externas declaram fonte/data ou dizem nao consta — nunca zero inventado.
    """
    malhas = _ler_malha_conteudos()
    retrato = _pulso_retrato()
    with _PULSO_LOCK:
        quando = str(_PULSO.get("quando") or "")
        batidas = int(_PULSO.get("batidas") or 0)
        diff_global = str(_PULSO.get("diff") or "")
        seg = dict(_PULSO.get("segmentos") or {})
    if not seg:
        seg = _pulso_segmentos(retrato)
    lacunas = _ler_lacunas_store()
    diff_partes = [p.strip() for p in diff_global.split(" | ") if p.strip()]
    pecas: list[dict[str, Any]] = []
    for malha in malhas:
        segmentos = list(malha.get("segmentos") or [])
        if "DIFF" in segmentos:
            diff_malha = diff_global or "sem mudancas face a batida anterior"
        else:
            partes = [p for p in diff_partes if any(p.startswith(s + ":") for s in segmentos)]
            diff_malha = " | ".join(partes) or "sem mudancas neste recorte face a batida anterior"
        slots = [str(seg[s])[:400] for s in segmentos if seg.get(s)]
        pecas.append({
            "id": malha.get("id"),
            "titulo": malha.get("titulo"),
            "icone": malha.get("icone") or "",
            "quando_usar": malha.get("quando_usar") or "",
            "estado": {"quando": quando, "batida": batidas, "segmentos": segmentos, "slots": len(slots)},
            "diff": diff_malha[:900],
            "lacunas": _lacunas_ligadas(malha, lacunas),
            "passo": malha.get("passo") or "",
            "aprovacao": malha.get("aprovacao") or "",
            "sugestao": malha.get("sugestao") or "",
        })
    externas: list[dict[str, Any]] = []
    try:
        canal = json.loads((Path(__file__).resolve().parent.parent / "canal_chamados_mercurio.json").read_text(encoding="utf-8"))
        mensagens = canal.get("mensagens") or []
        abertos = [m for m in mensagens if not m.get("resolvido")]
        por_para = Counter(str(m.get("para") or "-") for m in abertos)
        estado_ponte = f"{len(abertos)} abertos no total por {dict(por_para)} (canal conferido agora)"
        diff_ponte = f"{len(mensagens)} mensagens no canal"
    except (OSError, ValueError):
        estado_ponte = "nao consta"
        diff_ponte = ""
    externas.append({
        "id": "ponte-chamados", "titulo": "Ponte & chamados", "icone": "messages-square",
        "estado": estado_ponte, "diff": diff_ponte, "lacunas": [],
        "passo": "Raven destila e aplica local; Mercurio prepara e confronta da nuvem.",
        "aprovacao": "externa exige Marcus", "sugestao": "",
    })
    pasta_drive = Path(r"I:\Meu Drive\mercurio\02 - Mercurio para Raven")
    try:
        recentes = sorted(
            (p for p in pasta_drive.glob("*") if p.is_file()),
            key=lambda p: p.stat().st_mtime, reverse=True,
        )[:5]
        estado_drive = "; ".join(p.name for p in recentes) or "pasta vazia"
    except OSError:
        estado_drive = "nao consta"
    externas.append({
        "id": "drive", "titulo": "Drive do Mercurio (02)", "icone": "layers",
        "estado": estado_drive, "diff": "ficheiros mais recentes primeiro (so metadados)", "lacunas": [],
        "passo": "Mercurio regista; Raven le e destila o que vira regra.",
        "aprovacao": "nao precisa (leitura)", "sugestao": "",
    })
    externas.append({
        "id": "git", "titulo": "Git blackplague01/base", "icone": "link-2",
        "estado": f"local { _git_resumo('HEAD') } | origin/main { _git_resumo('origin/main') } | mirror { _git_resumo('origin/mirror-2026-12-12') }",
        "diff": "linhagens sem ancestral comum: divergencia nomeada, nao somada",
        "lacunas": [],
        "passo": "Decisao do Marcus sobre publicar a linhagem local; ate la, cada linhagem com a sua verdade declarada.",
        "aprovacao": "push/merge exige Marcus", "sugestao": "",
    })
    _pstore = _ler_patches_store()
    _patches_props = [p for p in (_pstore.get("patches") or []) if p.get("estado") == "proposto"]
    _patches_aplic = [p for p in (_pstore.get("patches") or []) if str(p.get("estado") or "").startswith("aplicado")]
    externas.append({
        "id": "patches", "titulo": "Patches de aprendizagem", "icone": "graduation-cap",
        "estado": f"{len(_patches_props)} propostos · {len(_patches_aplic)} aplicados por conferir",
        "diff": "propostas visiveis no header do avatar; resultado volta @Raven",
        "lacunas": [],
        "passo": "Marcus clica Aplicar no chat; teste corre e resultado volta como invocacao @Raven para conferir.",
        "aprovacao": "Marcus (clique Aplicar/Rejeitar)", "sugestao": "",
    })
    _sino_store = _ler_invocacoes_store()
    _pend_sino = [i for i in _sino_store.get("invocacoes") or [] if i.get("estado") == "pendente"]
    _sino_cont = Counter(str(i.get("citado") or "") for i in _pend_sino)
    _ult_ret = _sino_store.get("ultimo_retorno") or {}
    externas.append({
        "id": "invocacoes", "titulo": "Invocações @agentes (sino)", "icone": "siren",
        "estado": (
            f"@Raven {_sino_cont.get('Raven', 0)} · @Mercurio {_sino_cont.get('Mercurio', 0)} "
            f"· @Marcus {_sino_cont.get('Marcus', 0)} pendentes"
            + (f"; ultimo retorno da Raven: {_ult_ret.get('quando')}" if _ult_ret else "")
        ),
        "diff": "sino exposto no pulso a cada batida",
        "lacunas": [],
        "passo": "Raven le na ronda de retorno e responde no fio; Goblin so cita.",
        "aprovacao": "externa exige Marcus", "sugestao": "",
    })
    externas.append({
        "id": "instagram", "titulo": "Instagram", "icone": "sparkles",
        "estado": "nao consta (sem snapshot via Ponte nesta foto)", "diff": "", "lacunas": [],
        "passo": "Mercurio posta/agenda so finais aprovadas, com link real apos publicar.",
        "aprovacao": "Marcus item a item", "sugestao": "",
    })
    return {
        "ok": True,
        "nome": "Bancada de Diff — Teia Viva do Goblin",
        "quando": quando,
        "batidas": batidas,
        "pecas": pecas,
        "pecas_externas": externas,
    }


def auditor_invocacoes(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Fila do sino: invocacoes por mencao @agente (filtro por citado/estado)."""
    store = _ler_invocacoes_store()
    itens = list(store.get("invocacoes") or [])
    def _escalar(chave: str) -> str:
        bruto = (payload or {}).get(chave) or ""
        if isinstance(bruto, list):
            bruto = bruto[0] if bruto else ""
        return str(bruto or "").strip()

    citado = _escalar("citado")
    estado = _escalar("estado")
    if citado:
        itens = [i for i in itens if str(i.get("citado") or "").lower() == citado.lower()]
    if estado:
        itens = [i for i in itens if str(i.get("estado") or "") == estado]
    pendentes = Counter(
        str(i.get("citado") or "")
        for i in (store.get("invocacoes") or [])
        if i.get("estado") == "pendente" and not _inibicao_viva(i)
    )
    # Pendentes/em_curso primeiro (painel 4x0 do Mercurio, 13/12): sem isto,
    # a janela de 50 mais recentes esconde itens da contagem em enxurrada.
    _ativas = [i for i in itens if i.get("estado") in ("pendente", "em_curso")]
    _resto = [i for i in itens if i.get("estado") not in ("pendente", "em_curso")]
    if len(_ativas) >= 50:
        _selecionadas = _ativas[-50:]
    else:
        _selecionadas = _ativas + (_resto[-(50 - len(_ativas)):] if _resto else [])
    return {
        "ok": True,
        "invocacoes": _selecionadas,
        "pendentes": dict(pendentes),
        "ultimo_retorno": store.get("ultimo_retorno"),
    }


def auditor_mencao_registar(payload: dict[str, Any]) -> dict[str, Any]:
    """Regista mencoes @agente vindas do widget (respostas locais do Goblin)."""
    criadas = _detetar_mencoes(
        str(payload.get("origem") or "goblin-chat"),
        str(payload.get("texto") or ""),
        str(payload.get("fio_id") or "widget-local"),
    )
    return {"ok": True, "criadas": len(criadas), "invocacoes": criadas}


def auditor_invocacao_marcar(payload: dict[str, Any]) -> dict[str, Any]:
    """Marca invocacao lida/resolvida e regista o retorno da Raven (rotina)."""
    alvo_id = str(payload.get("id") or "").strip()
    novo_estado = str(payload.get("estado") or "lido").strip().lower()
    if novo_estado not in ("lido", "resolvido"):
        novo_estado = "lido"
    store = _ler_invocacoes_store()
    achou = None
    for item in store.get("invocacoes") or []:
        if str(item.get("id") or "") == alvo_id:
            _epoch_m = payload.get("lease_epoch")
            _operador = payload.get("operador") is True
            _bypass_epoch = False
            if _epoch_m is not None:
                if int(item.get("lease_epoch") or 0) != int(_epoch_m):
                    raise ValueError("epoch velho (fencing): lease assumido por outro")
            elif item.get("estado") == "em_curso":
                if not _operador:
                    raise ValueError(
                        "epoch obrigatorio para agentes: so o operador Marcus "
                        "passa sem epoch (bypass auditado)"
                    )
                _bypass_epoch = True
                item["bypass_epoch_operador_em"] = datetime.now(
                    timezone.utc
                ).isoformat()
            item["estado"] = novo_estado
            achou = item
            break
    if achou is None:
        raise ValueError("invocacao nao encontrada")
    store["ultimo_retorno"] = {
        "quando": db.iso(),
        "nota": str(payload.get("nota") or "rotina de retorno da Raven")[:160],
        "invocacao_id": alvo_id,
    }
    if _bypass_epoch:
        _nr = store.get("ultimo_retorno") or {}
        _nr["nota"] = (str(_nr.get("nota") or "") + " [bypass epoch operador]")[:160]
        store["ultimo_retorno"] = _nr
    # Reset de devolucoes por fecho do proprio dono (Cao): sucesso limpa a
    # memoria do ciclo; a severidade ativa so cai com a calmaria.
    if novo_estado in ("lido", "resolvido") and achou is not None:
        _cit_m = str(achou.get("citado") or "")
        _cit_m = (
            "Mercurio"
            if _cit_m.lower().replace("ú", "u").startswith("mercur")
            else _cit_m
        )
        with _PULSO_LOCK:
            _cont_dev = dict(_PULSO.get("frenesi_devolucoes") or {})
            if _cit_m in _cont_dev:
                _cont_dev[_cit_m] = 0
                _PULSO["frenesi_devolucoes"] = _cont_dev
    _libertar_inibidas(store, {alvo_id})
    _guardar_invocacoes_store(store)
    return {"ok": True, "invocacao": achou, "ultimo_retorno": store["ultimo_retorno"]}


def auditor_invocacao_pegar(payload: dict[str, Any]) -> dict[str, Any]:
    """Ack com lease (Cao, 13/12): pegada, a invocacao vira em_curso e sai da
    conta do frenesi enquanto o lease viver; renovar repete o gesto."""
    alvo_id = str(payload.get("id") or "").strip()
    if not alvo_id:
        raise ValueError("campo 'id' obrigatorio")
    autor = " ".join(str(payload.get("autor") or "Raven").split())[:40] or "Raven"
    store = _ler_invocacoes_store()
    item = next(
        (i for i in (store.get("invocacoes") or []) if str(i.get("id") or "") == alvo_id),
        None,
    )
    if item is None:
        raise ValueError("invocacao nao encontrada")
    if item.get("estado") == "resolvido":
        raise ValueError("invocacao ja resolvida")
    agora = datetime.now(timezone.utc)
    renovando = item.get("estado") == "em_curso"
    mesmo_dono = str(item.get("em_curso_por") or "") == autor
    _sinal_pg = str(payload.get("sinal") or "").strip()
    try:
        _prazo_decl = int(payload.get("prazo_min") or 0)
    except (TypeError, ValueError):
        _prazo_decl = 0
    if _prazo_decl > 0:
        item["prazo_declarado_min"] = _prazo_decl
    _escalou_pg = False
    if renovando and mesmo_dono:
        _escalou_pg, _excedeu_pg = _aplicar_sinal(item, _sinal_pg, agora)
        if _excedeu_pg:
            item["estado"] = "pendente"
            item["devolvido_em"] = agora.isoformat()
            item["devolvido_motivo"] = "tempo sem sinal novo excedido (45/90 da Cao)"
            _libertar_inibidas(store, {alvo_id})
            _guardar_invocacoes_store(store)
            _stats_em_curso("devolvidas_teto_tempo")
            raise ValueError(
                "tempo sem sinal novo excedido (teto 90min ou prazo declarado): "
                "lease devolvido de imediato; pega de novo para continuar"
            )
        _registar_intervalo(item, agora)
    item["estado"] = "em_curso"
    if not renovando or not mesmo_dono:
        # Aquisicao/tomada nova incrementa o epoch (fencing, Cao 2.4):
        # escritas do dono anterior com epoch velho serao rejeitadas.
        item["lease_epoch"] = int(item.get("lease_epoch") or 0) + 1
        item["progressos_sem_fecho"] = 0
        item["sem_sinal_desde"] = agora.isoformat()
        item["escalada_45_feita"] = False
        if _sinal_pg:
            item["ultimo_sinal"] = _sinal_pg[:80]
            item["ultimo_sinal_hash"] = hashlib.sha256(
                " ".join(_sinal_pg.split()).lower().encode("utf-8")
            ).hexdigest()[:12]
    if not renovando:
        item["em_curso_em"] = agora.isoformat()
    item["ultimo_progresso_em"] = agora.isoformat()
    item["em_curso_por"] = autor
    item["lease_expira_em"] = (agora + timedelta(seconds=_EM_CURSO_TTL_S)).isoformat()
    item["em_curso_progresso"] = int(item.get("em_curso_progresso") or 0) + (
        1 if renovando else 0
    )
    _stats_em_curso("renovacoes" if renovando else "pegadas")
    if _escalou_pg:
        _stats_em_curso("escaladas_45")
    store["ultimo_retorno"] = {
        "quando": db.iso(),
        "nota": (
            f"{'renovar' if renovando else 'pegar'} invocacao {alvo_id} "
            f"(em curso, lease {_EM_CURSO_TTL_S // 60}min)"
        ),
        "invocacao_id": alvo_id,
    }
    _guardar_invocacoes_store(store)
    return {"ok": True, "invocacao": item}


def auditor_invocacao_progresso(payload: dict[str, Any]) -> dict[str, Any]:
    """Renova o lease de quem esta a trabalhar (heartbeat+progresso, Cao)."""
    alvo_id = str(payload.get("id") or "").strip()
    if not alvo_id:
        raise ValueError("campo 'id' obrigatorio")
    autor = " ".join(str(payload.get("autor") or "Raven").split())[:40] or "Raven"
    store = _ler_invocacoes_store()
    item = next(
        (i for i in (store.get("invocacoes") or []) if str(i.get("id") or "") == alvo_id),
        None,
    )
    if item is None:
        raise ValueError("invocacao nao encontrada")
    if item.get("estado") != "em_curso":
        raise ValueError("sem lease ativo: pega a invocacao primeiro")
    _epoch = payload.get("lease_epoch")
    if _epoch is None:
        raise ValueError(
            "epoch obrigatorio para agentes: usa o lease_epoch do pegar "
            "(so o operador Marcus passa sem epoch, com bypass auditado)"
        )
    if int(item.get("lease_epoch") or 0) != int(_epoch):
        raise ValueError("epoch velho (fencing): lease assumido por outro")
    agora = datetime.now(timezone.utc)
    try:
        _prazo_decl_pr = int(payload.get("prazo_min") or 0)
    except (TypeError, ValueError):
        _prazo_decl_pr = 0
    if _prazo_decl_pr > 0:
        item["prazo_declarado_min"] = _prazo_decl_pr
    _sinal_pr = str(payload.get("sinal") or "").strip()
    _escalou_pr, _excedeu_pr = _aplicar_sinal(item, _sinal_pr, agora)
    if _excedeu_pr:
        item["estado"] = "pendente"
        item["devolvido_em"] = agora.isoformat()
        item["devolvido_motivo"] = "tempo sem sinal novo excedido (45/90 da Cao)"
        _libertar_inibidas(store, {alvo_id})
        _guardar_invocacoes_store(store)
        _stats_em_curso("devolvidas_teto_tempo")
        raise ValueError(
            "tempo sem sinal novo excedido (teto 90min ou prazo declarado): "
            "lease devolvido de imediato; pega de novo para continuar"
        )
    if _escalou_pr:
        _stats_em_curso("escaladas_45")
    _stats_em_curso("progressos")
    _registar_intervalo(item, agora)
    item["em_curso_progresso"] = int(item.get("em_curso_progresso") or 0) + 1
    item["ultimo_progresso_em"] = agora.isoformat()
    item["em_curso_por"] = autor
    item["lease_expira_em"] = (agora + timedelta(seconds=_EM_CURSO_TTL_S)).isoformat()
    store["ultimo_retorno"] = {
        "quando": db.iso(),
        "nota": f"progresso na invocacao {alvo_id} ({item['em_curso_progresso']})",
        "invocacao_id": alvo_id,
    }
    _guardar_invocacoes_store(store)
    return {"ok": True, "invocacao": item}


def auditor_aprovacao_registar(payload: dict[str, Any]) -> dict[str, Any]:
    """Regista o clique Sim/Nao do Marcus: a rotina do Goblin aprende com isto.

    Fica no store do sino (aprovacoes) e entra no segmento SINO do retrato,
    para a proxima corrida do Goblin saber a decisao e o trecho aprovado.
    Nao executa nada: aprovar texto continua a exigir a Raven/Mercurio agirem
    nos seus dominios, com o aval ja registado aqui.
    """
    decisao = str(payload.get("decisao") or "").strip().lower()
    if decisao not in ("sim", "nao", "não"):
        raise ValueError("decisao sim/nao obrigatoria")
    decisao = "nao" if decisao in ("nao", "não") else "sim"
    store = _ler_invocacoes_store()
    item = {
        "quando": db.iso(),
        "decisao": decisao,
        "trecho": " ".join(str(payload.get("trecho") or "").split())[:220],
    }
    store["aprovacoes"] = ([*(store.get("aprovacoes") or []), item])[-50:]
    _guardar_invocacoes_store(store)
    lacuna_criada = False
    if decisao == "nao":
        lacuna_criada = _acrescentar_lacuna(
            item["trecho"] or "texto proposto nao aprovado",
            "Marcus clicou Nao: ajustar o texto antes de propor outra vez",
        )
    return {"ok": True, "aprovacao": item, "lacuna_criada": lacuna_criada}


def auditor_patches(payload: dict[str, Any] | None = None) -> dict[str, Any]:
    """Fila de patches de aprendizagem (proposto/aplicado/conferido)."""
    store = _ler_patches_store()
    itens = list(store.get("patches") or [])
    bruto = (payload or {}).get("estado") or ""
    if isinstance(bruto, list):
        bruto = bruto[0] if bruto else ""
    estado = str(bruto or "").strip()
    if estado:
        itens = [p for p in itens if str(p.get("estado") or "") == estado]
    cont = Counter(str(p.get("estado") or "") for p in (store.get("patches") or []))
    return {"ok": True, "patches": itens[-50:], "contagens": dict(cont)}


def auditor_patch_propor(payload: dict[str, Any]) -> dict[str, Any]:
    """Propoe um patch (Raven/rotina): frase/gatilhos/fonte/teste para o Marcus aplicar."""
    frase = " ".join(str(payload.get("frase") or payload.get("resposta") or "").split()).strip()
    if not frase:
        raise ValueError("frase do patch obrigatoria")
    alvo = str(payload.get("alvo") or "pulso").strip().lower()
    if alvo not in ("pulso", "contexto"):
        alvo = "pulso"
    gatilhos_raw = payload.get("gatilhos") or []
    if isinstance(gatilhos_raw, str):
        gatilhos_raw = [g.strip() for g in gatilhos_raw.split(",")]
    gatilhos = [str(g).strip().lower()[:60] for g in list(gatilhos_raw)[:8] if str(g).strip()]
    if not gatilhos:
        raise ValueError("gatilhos obrigatorios (1-8 palavras-chave)")
    store = _ler_patches_store()
    item = {
        "id": f"patch_{int(time.time())}_{len(store.get('patches') or [])}",
        "quando": db.iso(),
        "estado": "proposto",
        "alvo": alvo,
        "gatilhos": gatilhos,
        "frase": frase[:500],
        "fonte": " ".join(str(payload.get("fonte") or "").split())[:160],
        "teste_pergunta": " ".join(str(payload.get("teste_pergunta") or "").split())[:300],
        "lacuna_pergunta": " ".join(str(payload.get("lacuna_pergunta") or "").split())[:200],
    }
    store["patches"] = ([*(store.get("patches") or []), item])[-100:]
    _guardar_patches_store(store)
    return {"ok": True, "patch": item}


def _patch_definir_estado(patch_id: str, novo_estado: str, extra: dict[str, Any] | None = None) -> dict[str, Any]:
    store = _ler_patches_store()
    for patch in store.get("patches") or []:
        if str(patch.get("id") or "") == patch_id:
            patch["estado"] = novo_estado
            if extra:
                patch.update(extra)
            _guardar_patches_store(store)
            return patch
    raise ValueError("patch nao encontrado")


def auditor_patch_aplicar(payload: dict[str, Any]) -> dict[str, Any]:
    """Aplica patch aprovado (clique do Marcus): regra aprendida + teste + retorno @Raven."""
    patch_id = str(payload.get("id") or "").strip()
    store = _ler_patches_store()
    alvo_patch = next((p for p in (store.get("patches") or []) if str(p.get("id") or "") == patch_id), None)
    if alvo_patch is None:
        raise ValueError("patch nao encontrado")
    if alvo_patch.get("estado") != "proposto":
        raise ValueError("patch nao esta proposto")
    sino = _ler_invocacoes_store()
    if alvo_patch.get("alvo") == "contexto":
        regra = {"patch_id": patch_id, "quando": db.iso(), "gatilhos": alvo_patch.get("gatilhos") or [], "frase": alvo_patch.get("frase") or ""}
        sino["regras_contexto"] = ([*(sino.get("regras_contexto") or []), regra])[-20:]
    else:
        regra = {"patch_id": patch_id, "quando": db.iso(), "gatilhos": alvo_patch.get("gatilhos") or [], "resposta": alvo_patch.get("frase") or ""}
        sino["regras_pulso"] = ([*(sino.get("regras_pulso") or []), regra])[-20:]
    _guardar_invocacoes_store(sino)
    teste = str(alvo_patch.get("teste_pergunta") or "")
    if alvo_patch.get("alvo") == "contexto":
        resultado_teste = (alvo_patch.get("frase") or "")[:40] in _widget_contexto(teste)
    else:
        resposta_teste = _pulso_consulta_previa(teste) or ""
        resultado_teste = (alvo_patch.get("frase") or "")[:40] in resposta_teste
    estado_novo = "aplicado" if resultado_teste else "aplicado-falhou"
    if not resultado_teste:
        sino2 = _ler_invocacoes_store()
        chave = "regras_contexto" if alvo_patch.get("alvo") == "contexto" else "regras_pulso"
        sino2[chave] = [r for r in (sino2.get(chave) or []) if r.get("patch_id") != patch_id]
        _guardar_invocacoes_store(sino2)
    patch = _patch_definir_estado(patch_id, estado_novo, {
        "aplicado_quando": db.iso(),
        "teste_ok": bool(resultado_teste),
        "teste_pergunta_executada": teste,
    })
    _detetar_mencoes(
        "patch-aplicado",
        f"Patch {patch_id} {'aplicado e testado' if resultado_teste else 'aplicado mas o teste falhou'}: {str(alvo_patch.get('frase') or '')[:120]} @Raven confere o patch",
        patch_id,
    )
    return {"ok": True, "patch": patch, "teste_ok": bool(resultado_teste)}


def auditor_patch_rejeitar(payload: dict[str, Any]) -> dict[str, Any]:
    patch = _patch_definir_estado(str(payload.get("id") or "").strip(), "rejeitado", {
        "rejeitado_quando": db.iso(),
        "nota": " ".join(str(payload.get("nota") or "").split())[:160],
    })
    return {"ok": True, "patch": patch}


def auditor_patch_conferir(payload: dict[str, Any]) -> dict[str, Any]:
    """A Raven confere o resultado do patch aplicado (volta do sino)."""
    patch_id = str(payload.get("id") or "").strip()
    store = _ler_patches_store()
    atual = next((p for p in (store.get("patches") or []) if str(p.get("id") or "") == patch_id), None)
    if atual is None:
        raise ValueError("patch nao encontrado")
    if atual.get("estado") not in ("aplicado", "aplicado-falhou"):
        raise ValueError("patch nao esta aplicado")
    patch = _patch_definir_estado(patch_id, "conferido", {
        "conferido_quando": db.iso(),
        "conferencia_nota": " ".join(str(payload.get("nota") or "conferido na rotina de retorno").split())[:160],
    })
    return {"ok": True, "patch": patch}


def palacio_fechar(payload: dict[str, Any]) -> dict[str, Any]:
    dia = palacio_mod.normalizar_dia(payload.get("dia")) or palacio_mod.hoje()
    conclusoes = payload.get("conclusoes")
    if conclusoes is not None and not isinstance(conclusoes, list):
        raise ValueError("conclusoes deve ser uma lista")
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        resumo = palacio_mod.fechar_dia(conn, dia, conclusoes)
    finally:
        conn.close()
    return {"ok": True, "dia": resumo}


def palacio_reabrir(payload: dict[str, Any]) -> dict[str, Any]:
    dia = palacio_mod.normalizar_dia(payload.get("dia")) or palacio_mod.hoje()
    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        resumo = palacio_mod.reabrir_dia(conn, dia)
    finally:
        conn.close()
    return {"ok": True, "dia": resumo}


def _url_mensagem(cliente, texto: str, canal: str) -> str:
    if canal == "whatsapp":
        digitos = re.sub(r"\D", "", cliente.whats or "")
        if not digitos:
            return ""
        return f"https://wa.me/{digitos}?text={quote(texto, safe='')}"
    if canal == "instagram":
        return cliente.link
    return ""


def preferencias() -> dict[str, Any]:
    """Devolve preferencias sincronizadas do painel (PC, Mobile e iPad)."""
    return {"ok": True, "preferencias": _ler_preferencias_brutas()}


def preferencias_salvar(payload: dict[str, Any]) -> dict[str, Any]:
    """Atualiza parcialmente e persiste tema + layout do Hoje fora do Git."""
    if not isinstance(payload, dict):
        raise ValueError("payload JSON deve ser um objeto")

    atual = _ler_preferencias_brutas()
    origem = payload.get("preferencias") if isinstance(payload.get("preferencias"), dict) else payload

    if isinstance(origem.get("hoje"), dict):
        hoje_cfg = dict(atual["hoje"])
        for chave, valor in origem["hoje"].items():
            if chave in _PREFERENCIAS_PADRAO["hoje"]:
                hoje_cfg[chave] = valor
        atual["hoje"] = hoje_cfg

    if "aparencia" in origem:
        if origem["aparencia"] is None or isinstance(origem["aparencia"], dict):
            atual["aparencia"] = origem["aparencia"]

    if isinstance(origem.get("goblin"), dict):
        goblin_cfg = dict(atual["goblin"])
        modelo = str(origem["goblin"].get("modelo") or "").strip()
        if modelo:
            goblin_cfg["modelo"] = _modelo_goblin_valido(modelo)
        if isinstance(origem["goblin"].get("som_mensagens"), bool):
            goblin_cfg["som_mensagens"] = origem["goblin"]["som_mensagens"]
        atual["goblin"] = goblin_cfg

    atual["atualizado_em"] = db.iso()
    PREFERENCIAS_PATH.parent.mkdir(parents=True, exist_ok=True)
    PREFERENCIAS_PATH.write_text(
        json.dumps(atual, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return {"ok": True, "preferencias": atual}
