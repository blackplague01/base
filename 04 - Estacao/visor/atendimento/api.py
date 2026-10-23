"""Fachada JSON do atendimento, sem dependencia do servidor HTTP.

O `servidor.py` so precisa mapear rota -> funcao e converter `ValueError`
em 400/404/422. Toda funcao abre e fecha a propria conexao e devolve um
dicionario serializavel; nenhuma delas conhece rede ou HTML.
"""

from __future__ import annotations

import calendar
import logging
import re
from datetime import date, timedelta
from typing import Any
from urllib.parse import quote

from . import __version__, agenda as agenda_mod, clientes as clientes_mod, db
from . import interacoes as interacoes_mod, palacio as palacio_mod

LOG = logging.getLogger("atendimento")

# Capacidade padrao de um dia de estudio. O hub pode sobrescrever no futuro;
# a fachada nao le configuracao externa para continuar testavel sozinha.
HORAS_POR_DIA = 8

_RESUMO_VAZIO = {"total": 0, "ultima": "", "ultimo_tipo": "", "ultimo_canal": ""}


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


def status() -> dict[str, Any]:
    """Resumo curto para o cartao do Admin. Nao faz chamada externa."""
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
        palacio_hoje = palacio_mod.resumo_dia(conn, hoje)
        palacio_atrasados = palacio_mod.atrasados(conn, hoje)
        palacio_vencem = palacio_mod.vencem_hoje(conn, hoje)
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
        "palacio_hoje": palacio_hoje["contagens"],
        "palacio_fechado": palacio_hoje["fechado"],
        "palacio_atrasados": len(palacio_atrasados),
        "palacio_vencem_hoje": len(palacio_vencem),
        "horas_por_dia": HORAS_POR_DIA,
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
    finally:
        conn.close()

    return {
        "ok": True,
        **visao,
        "a_agendar": pendentes,
        "retoques": lembretes,
        "horas_por_dia": HORAS_POR_DIA,
    }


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
            }
        dia = (
            palacio_mod.normalizar_dia(_param(params, "dia"))
            or palacio_mod.normalizar_dia(_param(params, "de"))
            or palacio_mod.hoje()
        )
        return {
            "ok": True,
            "fonte": "palacio",
            "dia": palacio_mod.resumo_dia(conn, dia),
            "arquivo": palacio_mod.arquivo(conn),
            "atrasados": palacio_mod.atrasados(conn),
            "vencem_hoje": palacio_mod.vencem_hoje(conn),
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

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        alvo = clientes_mod.atualizar(conn, cliente_id, campos)
        if alvo is None:
            raise ValueError("cliente nao encontrado")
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

    conn = _conn()
    try:
        clientes_mod.garantir_schema(conn)
        if clientes_mod.pegar(conn, cliente_id) is None:
            raise ValueError("cliente nao encontrado")
        item = interacoes_mod.registrar(
            conn,
            cliente_id,
            tipo,
            canal=canal,
            direcao=direcao,
            texto=str(payload.get("texto", "")),
        )
    finally:
        conn.close()
    return {"ok": True, "interacao": item.to_json()}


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
        try:
            sessao = agenda_mod.atualizar(conn, sessao_id, campos)
        except ValueError as exc:
            raise ValueError(str(exc)) from exc
        if sessao is None:
            raise ValueError("sessao nao encontrada")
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

        texto = alvo.to_json()["mensagem"]
        interacoes_mod.registrar(
            conn,
            cliente_id,
            "mensagem",
            canal=canal,
            direcao="saiu",
            texto=texto,
        )

        campos: dict[str, Any] = {}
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
