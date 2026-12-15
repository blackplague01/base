"""Agenda do Palacio no SQLite do atendimento.

A fonte passou a ser o banco. As notas Markdown antigas ficam intactas no
disco, mas ja' nao sao escritas nem exportadas: a importacao e' uma ponte
unica (`importar_palacio.py`), nao um ciclo.

Entidades:
  * `palacio_itens` -- tarefas e obrigacoes do dia;
  * `palacio_dias`  -- o dia (fechado, conclusoes, origem da importacao).
"""

from __future__ import annotations

import json
import re
from datetime import date, datetime
from pathlib import Path
from typing import Any

from . import db, passes, publicacoes

TIPOS = ("tarefa", "obrigacao", "publicacao", "criacao", "campanha")
TIPOS_TRABALHO = ("tarefa", "publicacao", "criacao", "campanha")
PRIORIDADES = ("alta", "media", "baixa")
STATUS = ("aberto", "fazendo", "feito", "cancelado")

_RE_DATA = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_RE_CAMPO = re.compile(r"\(([a-z_]+)::\s*([^)]*)\)")
_RE_NEGRITO = re.compile(r"\*\*(.+?)\*\*")
_RE_HORA = re.compile(r"^\d{1,2}:\d{2}$")


def hoje() -> str:
    return date.today().isoformat()


def normalizar_dia(valor: Any) -> str:
    """Aceita 'YYYY-MM-DD' ou ISO completo; devolve sempre 'YYYY-MM-DD'."""
    texto = str(valor or "").strip().replace("Z", "+00:00")
    if not texto:
        return ""
    if _RE_DATA.match(texto):
        return texto
    try:
        return datetime.fromisoformat(texto).date().isoformat()
    except ValueError:
        return ""


def _campo(texto: str, nome: str) -> str:
    for chave, valor in _RE_CAMPO.findall(texto):
        if chave == nome:
            return str(valor).strip()
    return ""


def _limpar_texto(texto: str) -> str:
    achado = _RE_NEGRITO.search(texto)
    if achado:
        return achado.group(1).strip()
    return texto.split("(")[0].strip()


def _item_da_linha(linha: str, dia: str, ordem: int) -> dict[str, Any] | None:
    t = linha.strip()
    if t[:5].lower() not in ("- [ ]", "- [x]"):
        return None
    feito = t[:5].lower() == "- [x]"
    corpo = t[5:].strip()

    tipo = _campo(corpo, "tipo")
    if tipo not in TIPOS:
        tipo = "tarefa"
    prioridade = _campo(corpo, "prioridade")
    if prioridade not in PRIORIDADES:
        prioridade = "media"

    return {
        "dia": dia,
        "tipo": tipo,
        "texto": _limpar_texto(corpo),
        "materia": _campo(corpo, "materia"),
        "alvo": _campo(corpo, "alvo"),
        "prioridade": prioridade,
        "hora": _campo(corpo, "hora"),
        "aviso": _campo(corpo, "aviso"),
        "observacao": _campo(corpo, "nota") or _campo(corpo, "observacao"),
        "prazo": normalizar_dia(
            _campo(corpo, "prazo") or _campo(corpo, "data_limite")
        ),
        "status": _campo(corpo, "status") or ("feito" if feito else "aberto"),
        "feito": 1 if feito else 0,
        "ordem": ordem,
        "criado_em": db.iso(),
        "feito_em": db.iso() if feito else "",
        "origem": "markdown",
    }


def ler_nota(path: Path) -> dict[str, Any]:
    """Le uma nota `dia_AAAA-MM-DD.md` sem a alterar."""
    texto = path.read_text(encoding="utf-8-sig", errors="replace")
    dia = ""
    itens: list[dict[str, Any]] = []
    conclusoes: list[str] = []
    secao = ""
    ordem = 1

    for linha in texto.splitlines():
        t = linha.strip()
        if t.lower().startswith("data::"):
            dia = normalizar_dia(t.split("::", 1)[1])
            continue
        if t.startswith("## "):
            secao = t[3:].strip().lower()
            continue
        item = _item_da_linha(t, dia, ordem)
        if item is not None:
            if secao.startswith("obriga"):
                item["tipo"] = "obrigacao"
            itens.append(item)
            ordem += 1
            continue
        if t.startswith("*") and secao.startswith("conclus"):
            limpo = t.lstrip("*").strip()
            if limpo and "nada registrado" not in limpo.lower():
                conclusoes.append(limpo)

    if not dia:
        achado = re.search(r"dia_(\d{4}-\d{2}-\d{2})\.md$", path.name)
        dia = achado.group(1) if achado else ""
    if not dia:
        raise ValueError(f"nota sem data valida: {path}")

    for item in itens:
        item["dia"] = dia
    return {
        "dia": dia,
        "itens": itens,
        "conclusoes": conclusoes,
        "caminho": str(path),
    }


# --------------------------------------------------------------------- schema


def garantir_dia(conn, dia: str) -> None:
    conn.execute(
        "INSERT INTO palacio_dias(dia, criado_em) VALUES(?, ?) "
        "ON CONFLICT(dia) DO NOTHING",
        (dia, db.iso()),
    )
    conn.commit()


# ------------------------------------------------------------------- leitura


def _prazo_efetivo(dia: str, tipo: str, prazo: str) -> str:
    """O prazo declarado; numa obrigacao sem prazo, o proprio dia e' o limite."""
    if prazo:
        return prazo
    return dia if tipo == "obrigacao" else ""


def _estado_prazo(prazo: str, feito: bool, dia_hoje: str) -> dict[str, Any]:
    if feito:
        return {
            "atrasado": False,
            "dias_atraso": 0,
            "vence_hoje": False,
            "estado_prazo": "feito",
        }
    if not prazo:
        return {
            "atrasado": False,
            "dias_atraso": 0,
            "vence_hoje": False,
            "estado_prazo": "sem_prazo",
        }
    try:
        atraso = (date.fromisoformat(dia_hoje) - date.fromisoformat(prazo)).days
    except ValueError:
        atraso = 0
    if atraso > 0:
        return {
            "atrasado": True,
            "dias_atraso": atraso,
            "vence_hoje": False,
            "estado_prazo": "atrasado",
        }
    if atraso == 0:
        return {
            "atrasado": False,
            "dias_atraso": 0,
            "vence_hoje": True,
            "estado_prazo": "vence_hoje",
        }
    return {
        "atrasado": False,
        "dias_atraso": 0,
        "vence_hoje": False,
        "estado_prazo": "futuro",
    }


def item_json(row) -> dict[str, Any]:
    prazo = _prazo_efetivo(row["dia"], row["tipo"], row["prazo"])
    return {
        "id": int(row["id"]),
        "dia": row["dia"],
        "tipo": row["tipo"],
        "texto": row["texto"],
        "materia": row["materia"],
        "alvo": row["alvo"],
        "prioridade": row["prioridade"],
        "hora": row["hora"],
        "aviso": row["aviso"],
        "observacao": row["observacao"],
        "prazo": prazo,
        "link_publicado": row["link_publicado"] if "link_publicado" in row.keys() else "",
        "formato": row["formato"] if "formato" in row.keys() else "",
        "foto": row["foto"] if "foto" in row.keys() else "",
        "estado_post": row["estado_post"] if "estado_post" in row.keys() else "",
        # Jogo do passe: base da tarefa e de quem e' a vez ('' = sem dono).
        # O `pontos_total` (derivado) e' anexado por quem tem a conexao.
        "pontos_base": float(row["pontos_base"] or 0)
        if "pontos_base" in row.keys()
        else 0.0,
        "dono_vez": row["dono_vez"] if "dono_vez" in row.keys() else "",
        "subtarefa_de": int(row["subtarefa_de"])
        if "subtarefa_de" in row.keys() and row["subtarefa_de"] is not None
        else None,
        **_estado_prazo(prazo, bool(row["feito"]), hoje()),
        "status": row["status"],
        "feito": bool(row["feito"]),
        "ordem": int(row["ordem"]),
        "criado_em": row["criado_em"],
        "feito_em": row["feito_em"],
        "origem": row["origem"],
    }


def _anexar_pontos_totais(conn, itens: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Anexa o `pontos_total` derivado a cada item, numa so consulta (sem N+1)."""
    if not itens:
        return itens
    totais = passes.pontos_por_tarefa(conn, [i["id"] for i in itens])
    for item in itens:
        item["pontos_total"] = totais.get(item["id"], float(item.get("pontos_base") or 0))
    return itens


def _anexar_pontos(conn, item: dict[str, Any]) -> dict[str, Any]:
    """Anexa `pontos_total` + historico de passes a um item so (card / Radar)."""
    resumo = passes.resumo_pontos(conn, item["id"])
    item["pontos_total"] = resumo["pontos_total"]
    item["passes"] = resumo["passes"]
    return item


def listar(conn, dia: str) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM palacio_itens WHERE dia = ? "
        "ORDER BY tipo, ordem, id",
        (dia,),
    ).fetchall()
    return _anexar_pontos_totais(conn, [item_json(r) for r in rows])


def atrasados(conn, dia: str | None = None) -> list[dict[str, Any]]:
    """Itens abertos com prazo vencido (ou obrigacao de um dia que passou)."""
    hoje_str = dia or hoje()
    rows = conn.execute(
        "SELECT * FROM palacio_itens WHERE feito = 0 AND ("
        "  (prazo != '' AND prazo < ?) OR"
        "  ((prazo = '' OR prazo IS NULL) AND tipo = 'obrigacao' AND dia < ?)"
        ") ORDER BY COALESCE(NULLIF(prazo, ''), dia), prioridade, id",
        (hoje_str, hoje_str),
    ).fetchall()
    return _anexar_pontos_totais(conn, [item_json(r) for r in rows])


def vencem_hoje(conn, dia: str | None = None) -> list[dict[str, Any]]:
    """Itens abertos cujo prazo efetivo e' hoje."""
    hoje_str = dia or hoje()
    rows = conn.execute(
        "SELECT * FROM palacio_itens WHERE feito = 0 AND ("
        "  (prazo != '' AND prazo = ?) OR"
        "  ((prazo = '' OR prazo IS NULL) AND tipo = 'obrigacao' AND dia = ?)"
        ") ORDER BY prioridade, id",
        (hoje_str, hoje_str),
    ).fetchall()
    return _anexar_pontos_totais(conn, [item_json(r) for r in rows])


def auditoria_publicacoes(conn, dia: str | None = None) -> dict[str, Any]:
    """Auditoria sempre atual das publicacoes: postadas x nao postadas e urgencias."""
    hoje_str = dia or hoje()
    rows = conn.execute(
        "SELECT * FROM palacio_itens WHERE tipo = 'publicacao' ORDER BY dia, id"
    ).fetchall()
    postadas = 0
    vencidas: list[dict[str, Any]] = []
    hoje_nao: list[dict[str, Any]] = []
    nao_validadas: list[dict[str, Any]] = []
    sem_foto: list[int] = []
    fora_campanha: list[int] = []
    inconsistencias: list[str] = []
    for row in rows:
        j = item_json(row)
        est = str(j.get("estado_post") or "").strip().lower()
        is_pub = est == "publicado"
        is_congelada = est in ("nao_validada", "divergente", "congelada")
        if is_pub:
            postadas += 1
        elif is_congelada:
            nao_validadas.append(j)
        elif j["dia"] < hoje_str:
            vencidas.append(j)
        elif j["dia"] == hoje_str:
            hoje_nao.append(j)
        if not is_pub and j["dia"] >= hoje_str and not str(j.get("foto") or "").strip():
            sem_foto.append(int(j["id"]))
        if j.get("subtarefa_de") in (None, ""):
            fora_campanha.append(int(j["id"]))
        if is_pub and not str(j.get("link_publicado") or "").strip():
            inconsistencias.append(f"publicado sem link #{j['id']}")
        if j.get("feito") and not is_pub:
            inconsistencias.append(f"feito sem publicado #{j['id']}")
        if is_pub and not j.get("feito"):
            inconsistencias.append(f"publicado sem feito #{j['id']}")
        if is_pub and j["dia"] > hoje_str:
            inconsistencias.append(f"publicado no futuro #{j['id']} ({j['dia']})")
        if est == "agendado":
            inconsistencias.append(f"agendado exige prova no IG #{j['id']}")
    return {
        "dia_referencia": hoje_str,
        "total": len(rows),
        "postadas": postadas,
        "urgentes": vencidas + hoje_nao,
        "vencidas": vencidas,
        "hoje_nao_postadas": hoje_nao,
        "nao_validadas": nao_validadas,
        "futuras_sem_foto": sem_foto,
        "fora_campanha": fora_campanha,
        "inconsistencias": inconsistencias,
    }


def resumo_dia(conn, dia: str) -> dict[str, Any]:
    if not _RE_DATA.match(dia or ""):
        raise ValueError("dia invalido (use YYYY-MM-DD)")
    linha = conn.execute(
        "SELECT * FROM palacio_dias WHERE dia = ?", (dia,)
    ).fetchone()
    itens = listar(conn, dia)
    tarefas = [i for i in itens if i["tipo"] in TIPOS_TRABALHO]
    obrigacoes = [i for i in itens if i["tipo"] == "obrigacao"]
    criacoes = [i for i in itens if i["tipo"] in ("publicacao", "criacao")]
    return {
        "disponivel": True,
        "dia": dia,
        "fechado": bool(linha["fechado"]) if linha else False,
        "fechado_em": linha["fechado_em"] if linha else "",
        "conclusoes": json.loads(linha["conclusoes"] or "[]") if linha else [],
        "itens": itens,
        "tarefas": tarefas,
        "obrigacoes": obrigacoes,
        "criacoes": criacoes,
        "contagens": {
            "tarefas": len(tarefas),
            "obrigacoes": len(obrigacoes),
            "criacoes": len(criacoes),
            "abertas": sum(1 for i in itens if not i["feito"]),
            "feitas": sum(1 for i in itens if i["feito"]),
            "atrasadas": sum(1 for i in itens if i["atrasado"]),
            "vencem_hoje": sum(1 for i in itens if i["vence_hoje"]),
        },
    }


def resumo_periodo(conn, inicio: str, fim: str) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT dia, "
        "       SUM(CASE WHEN tipo = 'tarefa' THEN 1 ELSE 0 END) AS tarefas, "
        "       SUM(CASE WHEN tipo = 'obrigacao' THEN 1 ELSE 0 END) AS obrigacoes, "
        "       SUM(CASE WHEN tipo IN ('publicacao','criacao') THEN 1 ELSE 0 END) AS criacoes, "
        "       SUM(CASE WHEN feito = 1 THEN 1 ELSE 0 END) AS feitas "
        "FROM palacio_itens WHERE dia BETWEEN ? AND ? GROUP BY dia ORDER BY dia",
        (inicio, fim),
    ).fetchall()
    return [
        {
            "dia": r["dia"],
            "tarefas": int(r["tarefas"] or 0),
            "obrigacoes": int(r["obrigacoes"] or 0),
            "criacoes": int(r["criacoes"] or 0),
            "feitas": int(r["feitas"] or 0),
        }
        for r in rows
    ]


def arquivo(conn) -> list[dict[str, Any]]:
    rows = conn.execute(
        "SELECT dia, fechado_em FROM palacio_dias "
        "WHERE fechado = 1 ORDER BY dia DESC"
    ).fetchall()
    return [{"dia": r["dia"], "fechado_em": r["fechado_em"]} for r in rows]


# ------------------------------------------------------------------- escrita


def adicionar(conn, dados: dict[str, Any]) -> dict[str, Any]:
    dia = normalizar_dia(dados.get("dia")) or hoje()
    tipo = str(dados.get("tipo") or "tarefa").strip().lower()
    if tipo not in TIPOS:
        raise ValueError(f"tipo invalido: {tipo}")
    texto = str(dados.get("texto") or "").strip()
    if not texto:
        raise ValueError("texto obrigatorio")

    prioridade = str(dados.get("prioridade") or "media").strip().lower()
    if prioridade not in PRIORIDADES:
        prioridade = "media"
    hora = str(dados.get("hora") or "").strip()
    aviso = str(dados.get("aviso") or "").strip()
    if hora and not _RE_HORA.match(hora):
        raise ValueError(f"hora invalida: {hora}")
    if aviso and not _RE_HORA.match(aviso):
        raise ValueError(f"aviso invalido: {aviso}")
    bruto_prazo = dados.get("prazo")
    prazo = normalizar_dia(bruto_prazo)
    if bruto_prazo and not prazo:
        raise ValueError(f"prazo invalido: {bruto_prazo}")
    if not prazo and tipo == "obrigacao":
        prazo = dia

    # Jogo do passe: base da tarefa e de quem e' a vez na criacao.
    # A atribuicao inicial nao e' passe (nao ha dono anterior).
    try:
        pontos_base = float(dados.get("pontos_base") or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("pontos_base invalido") from exc
    if pontos_base < 0:
        raise ValueError("pontos_base nao pode ser negativo")
    dono_vez = str(dados.get("dono_vez") or "").strip()
    if dono_vez and dono_vez not in passes.DONOS_VEZ:
        raise ValueError(f"dono_vez invalido: {dono_vez}")

    subtarefa_de: int | None = None
    bruto_sub = dados.get("subtarefa_de")
    if bruto_sub not in (None, ""):
        try:
            subtarefa_de = int(bruto_sub)
        except (TypeError, ValueError) as exc:
            raise ValueError("subtarefa_de invalido") from exc
        if subtarefa_de <= 0:
            subtarefa_de = None
    if subtarefa_de is not None and conn.execute(
        "SELECT id FROM palacio_itens WHERE id = ?", (subtarefa_de,)
    ).fetchone() is None:
        raise ValueError("subtarefa_de nao encontrado")

    garantir_dia(conn, dia)
    ordem_row = conn.execute(
        "SELECT COALESCE(MAX(ordem), 0) + 1 AS n FROM palacio_itens WHERE dia = ?",
        (dia,),
    ).fetchone()
    ordem = int(ordem_row["n"])
    cur = conn.execute(
        "INSERT INTO palacio_itens("
        " dia, tipo, texto, materia, alvo, prioridade, hora, aviso,"
        " observacao, prazo, link_publicado, formato, foto, estado_post,"
        " status, feito, ordem, criado_em, feito_em, origem,"
        " pontos_base, dono_vez, subtarefa_de"
        ") VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            dia,
            tipo,
            texto[:500],
            str(dados.get("materia") or "").strip()[:120],
            str(dados.get("alvo") or "").strip()[:120],
            prioridade,
            hora,
            aviso,
            str(dados.get("observacao") or "").strip()[:2000],
            prazo,
            str(dados.get("link_publicado") or "").strip()[:500],
            str(dados.get("formato") or "").strip().lower()[:40],
            str(dados.get("foto") or "").strip()[:2000],
            str(dados.get("estado_post") or "").strip().lower()[:40],
            "aberto",
            0,
            ordem,
            db.iso(),
            "",
            str(dados.get("origem") or "manual").strip()[:60],
            pontos_base,
            dono_vez,
            subtarefa_de,
        ),
    )
    conn.commit()
    row = conn.execute(
        "SELECT * FROM palacio_itens WHERE id = ?", (cur.lastrowid,)
    ).fetchone()
    return _anexar_pontos(conn, item_json(row))


def atualizar(conn, item_id: int, dados: dict[str, Any]) -> dict[str, Any]:
    """Edita os campos de um item; o estado `feito` tem caminho proprio."""
    row = conn.execute(
        "SELECT * FROM palacio_itens WHERE id = ?", (int(item_id),)
    ).fetchone()
    if row is None:
        raise ValueError("item nao encontrado")

    campos: list[str] = []
    valores: list[Any] = []

    def add(coluna: str, valor: Any) -> None:
        campos.append(f"{coluna} = ?")
        valores.append(valor)

    if "texto" in dados:
        texto = str(dados["texto"] or "").strip()
        if not texto:
            raise ValueError("texto nao pode ficar vazio")
        add("texto", texto[:500])

    if "dia" in dados:
        dia_norm = normalizar_dia(dados["dia"])
        if not dia_norm:
            raise ValueError(f"dia invalido: {dados['dia']}")
        garantir_dia(conn, dia_norm)
        add("dia", dia_norm)

    tipo_final = row["tipo"]
    if "tipo" in dados:
        tipo = str(dados["tipo"] or "").strip().lower()
        if tipo not in TIPOS:
            raise ValueError(f"tipo invalido: {tipo}")
        tipo_final = tipo
        add("tipo", tipo)

    if "prioridade" in dados:
        prioridade = str(dados["prioridade"] or "").strip().lower()
        if prioridade not in PRIORIDADES:
            prioridade = "media"
        add("prioridade", prioridade)

    # Jogo do passe: base da tarefa e de quem e' a vez.
    if "pontos_base" in dados:
        try:
            base = float(dados.get("pontos_base") or 0)
        except (TypeError, ValueError) as exc:
            raise ValueError("pontos_base invalido") from exc
        if base < 0:
            raise ValueError("pontos_base nao pode ser negativo")
        add("pontos_base", base)

    dono_anterior = (
        str(row["dono_vez"] or "").strip() if "dono_vez" in row.keys() else ""
    )
    dono_novo: str | None = None
    if "dono_vez" in dados:
        dono_novo = str(dados["dono_vez"] or "").strip()
        if dono_novo and dono_novo not in passes.DONOS_VEZ:
            raise ValueError(f"dono_vez invalido: {dono_novo}")
        add("dono_vez", dono_novo)

    if "subtarefa_de" in dados:
        bruto_sub = dados.get("subtarefa_de")
        if bruto_sub in (None, ""):
            add("subtarefa_de", None)
        else:
            try:
                sub_id = int(bruto_sub)
            except (TypeError, ValueError) as exc:
                raise ValueError("subtarefa_de invalido") from exc
            if sub_id == int(item_id):
                raise ValueError("item nao pode ser subtarefa de si mesmo")
            if conn.execute(
                "SELECT id FROM palacio_itens WHERE id = ?", (sub_id,)
            ).fetchone() is None:
                raise ValueError("subtarefa_de nao encontrado")
            add("subtarefa_de", sub_id)

    for coluna in ("materia", "alvo", "observacao", "link_publicado", "formato", "foto", "estado_post"):
        if coluna in dados:
            limites = {"link_publicado": 500, "foto": 2000, "formato": 40, "estado_post": 40}
            limite = limites.get(coluna, 2000)
            valor = str(dados[coluna] or "").strip()
            if coluna in ("formato", "estado_post"):
                valor = valor.lower()
            add(coluna, valor[:limite])

    for coluna in ("hora", "aviso"):
        if coluna in dados:
            valor = str(dados[coluna] or "").strip()
            if valor and not _RE_HORA.match(valor):
                raise ValueError(f"{coluna} invalido: {valor}")
            add(coluna, valor)

    if "prazo" in dados:
        bruto = dados["prazo"]
        prazo = normalizar_dia(bruto)
        if bruto and not prazo:
            raise ValueError(f"prazo invalido: {bruto}")
        if not prazo and tipo_final == "obrigacao":
            prazo = row["dia"]
        add("prazo", prazo)
    elif tipo_final == "obrigacao" and not row["prazo"]:
        # Virou obrigacao sem prazo explicito: o dia e' o limite.
        add("prazo", row["dia"])

    # Regra do Marcus (10/12): 'agendado' so com prova de programacao no
    # Instagram — link_publicado ou alvo/observacao com media_fbid ou a
    # mencao explicita. Sem prova, fica 'planejado' (nunca 'agendado' falso).
    if "estado_post" in dados:
        novo_estado = str(dados.get("estado_post") or "").strip().lower()
        estado_anterior = str(row["estado_post"] or "").strip().lower()
        if novo_estado == "agendado" and estado_anterior != "agendado":
            def _valor(campo: str) -> str:
                return str(dados[campo] if campo in dados and dados[campo] is not None else row[campo] or "")

            provas = " ".join(_valor(c) for c in ("link_publicado", "alvo", "observacao")).lower()
            if (
                not _valor("link_publicado").strip()
                and "media_fbid" not in provas
                and "agendado no instagram" not in provas
            ):
                raise ValueError(
                    "agendado exige programacao no Instagram "
                    "(link_publicado ou alvo com media_fbid)"
                )

    if not campos:
        return _anexar_pontos(conn, item_json(row))

    valores.append(int(item_id))
    conn.execute(
        f"UPDATE palacio_itens SET {', '.join(campos)} WHERE id = ?", valores
    )
    conn.commit()
    novo = conn.execute(
        "SELECT * FROM palacio_itens WHERE id = ?", (int(item_id),)
    ).fetchone()
    # Sinal (ii): a vez mudou de A para B (ambos nao vazios) -- regista o passe.
    # A atribuicao inicial (sem dono anterior) nao e' passe.
    if (
        dono_novo is not None
        and dono_anterior
        and dono_novo
        and dono_anterior != dono_novo
    ):
        passes.registrar_passe(
            conn,
            int(item_id),
            str(dados.get("chamado_id") or ""),
            de=dono_anterior,
            para=dono_novo,
        )
    # Transicao cliente_publicacoes: a publicacao foi marcada como publicada
    # (estado_post='publicado') -- as ligacoes agendadas passam a publicadas,
    # na mesma operacao. So' conta quando o estado mudou para 'publicado'.
    if (
        novo["tipo"] == "publicacao"
        and str(novo["estado_post"] or "").lower() == "publicado"
        and str(row["estado_post"] or "").lower() != "publicado"
    ):
        publicacoes.marcar_publicada(conn, int(item_id))
    return _anexar_pontos(conn, item_json(novo))


def marcar_feito(conn, item_id: int, feito: bool = True) -> dict[str, Any]:
    row = conn.execute(
        "SELECT * FROM palacio_itens WHERE id = ?", (int(item_id),)
    ).fetchone()
    if row is None:
        raise ValueError("item nao encontrado")
    conn.execute(
        "UPDATE palacio_itens SET feito = ?, status = ?, feito_em = ? WHERE id = ?",
        (
            1 if feito else 0,
            "feito" if feito else "aberto",
            db.iso() if feito else "",
            int(item_id),
        ),
    )
    conn.commit()
    row = conn.execute(
        "SELECT * FROM palacio_itens WHERE id = ?", (int(item_id),)
    ).fetchone()
    return _anexar_pontos(conn, item_json(row))


def remover(conn, item_id: int) -> bool:
    # Cascata explicita: apagar o item limpa passes, ligacoes a clientes
    # e vinculos de imagem/unidade do Palco (sem apagar arquivos/matrizes).
    pid = int(item_id)
    passes.remover_da_tarefa(conn, pid)
    publicacoes.remover_da_publicacao(conn, pid)
    for sql_limpeza in (
        "DELETE FROM publicacao_imagens WHERE palacio_id = ?",
        "UPDATE arte_unidades SET palacio_id = NULL WHERE palacio_id = ?",
        "UPDATE arte_unidades_nome SET palacio_id = NULL WHERE palacio_id = ?",
    ):
        try:
            conn.execute(sql_limpeza, (pid,))
        except Exception:
            pass
    cur = conn.execute(
        "DELETE FROM palacio_itens WHERE id = ?", (pid,)
    )
    conn.commit()
    try:
        import sys as _sys

        mod_a = _sys.modules.get("atendimento.ponte_artes") or _sys.modules.get("ponte_artes")
        fn_inv = getattr(mod_a, "invalidar_cache_debug", None) if mod_a is not None else None
        if callable(fn_inv):
            fn_inv()
    except Exception:
        pass
    return cur.rowcount > 0


def fechar_dia(conn, dia: str, conclusoes: list[str] | None = None) -> dict[str, Any]:
    dia = normalizar_dia(dia) or hoje()
    garantir_dia(conn, dia)
    if conclusoes is not None:
        conn.execute(
            "UPDATE palacio_dias SET fechado = 1, fechado_em = ?, conclusoes = ? "
            "WHERE dia = ?",
            (db.iso(), json.dumps(conclusoes, ensure_ascii=False), dia),
        )
    else:
        conn.execute(
            "UPDATE palacio_dias SET fechado = 1, fechado_em = ? WHERE dia = ?",
            (db.iso(), dia),
        )
    conn.commit()
    return resumo_dia(conn, dia)


def reabrir_dia(conn, dia: str) -> dict[str, Any]:
    dia = normalizar_dia(dia) or hoje()
    conn.execute(
        "UPDATE palacio_dias SET fechado = 0, fechado_em = '' WHERE dia = ?",
        (dia,),
    )
    conn.commit()
    return resumo_dia(conn, dia)


# ------------------------------------------------------------------ migracao


def importar_nota(
    conn, path: Path, *, force: bool = False, arquivado: bool = False
) -> dict[str, Any]:
    nota = ler_nota(path)
    dia = nota["dia"]
    existente = conn.execute(
        "SELECT importado_de FROM palacio_dias WHERE dia = ?", (dia,)
    ).fetchone()
    if existente and existente["importado_de"] and not force:
        return {"dia": dia, "itens": 0, "ja_existia": True}

    if force:
        conn.execute("DELETE FROM palacio_itens WHERE dia = ?", (dia,))
        conn.execute("DELETE FROM palacio_dias WHERE dia = ?", (dia,))
    conn.execute(
        "INSERT INTO palacio_dias("
        " dia, fechado, fechado_em, conclusoes, criado_em, importado_de, importado_em"
        ") VALUES(?,?,?,?,?,?,?)",
        (
            dia,
            1 if arquivado else 0,
            db.iso() if arquivado else "",
            json.dumps(nota["conclusoes"], ensure_ascii=False),
            db.iso(),
            str(path),
            db.iso(),
        ),
    )
    for item in nota["itens"]:
        prazo_item = item.get("prazo") or (
            item["dia"] if item["tipo"] == "obrigacao" else ""
        )
        conn.execute(
            "INSERT INTO palacio_itens("
            " dia, tipo, texto, materia, alvo, prioridade, hora, aviso,"
            " observacao, prazo, status, feito, ordem, criado_em, feito_em, origem"
            ") VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                item["dia"],
                item["tipo"],
                item["texto"][:500],
                item["materia"][:120],
                item["alvo"][:120],
                item["prioridade"],
                item["hora"],
                item["aviso"],
                item.get("observacao", "")[:2000],
                prazo_item,
                item["status"],
                item["feito"],
                item["ordem"],
                item["criado_em"],
                item["feito_em"],
                "markdown",
            ),
        )
    conn.commit()
    return {"dia": dia, "itens": len(nota["itens"]), "ja_existia": False}


def importar_pasta(
    conn, pasta: Path, *, force: bool = False, arquivado: bool = False
) -> dict[str, Any]:
    if not pasta.is_dir():
        return {"notas": 0, "itens": 0, "dias": [], "pasta": str(pasta)}
    notas = sorted(pasta.rglob("dia_*.md"))
    total = 0
    dias = []
    for path in notas:
        resultado = importar_nota(
            conn, path, force=force, arquivado=arquivado or "05-arquivo-morto" in str(path)
        )
        total += int(resultado["itens"])
        dias.append(resultado)
    return {"notas": len(notas), "itens": total, "dias": dias, "pasta": str(pasta)}
