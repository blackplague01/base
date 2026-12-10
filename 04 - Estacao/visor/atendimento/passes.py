"""Jogo do passe: historico de passes na tarefa do Palacio.

Um passe e' quando uma tarefa muda de mao porque depende do outro: um
chamado em resposta que pede uma acao ao outro, ou uma mudanca direta do
dono da vez. Um simples "observado" e uma resposta que so informa nunca
contam como passe, e comentar como observador nunca transfere a obrigacao.

O valor do passe vive em `meta.passe_valor` e e' lido na hora de registar
cada passe, para o passado nao mudar se o valor mudar. O valor `0.25` e' a
proposta, NAO a decisao final do Marcus (se a regra vale, se `+0,25` e' o
valor certo e se ha retroativo continuam pendentes dele) -- mudar o valor
depois e' so mudar a chave `meta`, sem tocar codigo nem schema.

O `pontos_total` da tarefa e' derivado (`pontos_base` + soma dos passes),
nunca guardado. O placar so credita os pontos da tarefa a quem fecha
quando a conclui; antes disso os pontos sao so o valor da tarefa.
"""

from __future__ import annotations

import sqlite3
from typing import Any

from . import db

# Valor da proposta, por omissao, quando `meta.passe_valor` nao existe.
# NAO e' a decisao final: o Marcus ainda decide se a regra vale e se
# `+0,25` e' o valor certo. Ver desenho §2.3 e §8.
PASSE_VALOR_PADRAO = "0.25"

# De quem pode ser a vez numa tarefa. '' = sem dono definido.
DONOS_VEZ = ("Marcus", "Raven", "Mercurio")

_TABELA = """
CREATE TABLE IF NOT EXISTS tarefa_passes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    tarefa_id   INTEGER NOT NULL,
    chamado_id  TEXT NOT NULL DEFAULT '',
    de          TEXT NOT NULL,
    para        TEXT NOT NULL,
    quando      TEXT NOT NULL,
    pontos      REAL NOT NULL
);
"""

_INDICES = (
    "CREATE INDEX IF NOT EXISTS idx_tarefa_passes_tarefa"
    " ON tarefa_passes(tarefa_id, quando DESC)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_tarefa_passes_chamado_unico"
    " ON tarefa_passes(tarefa_id, chamado_id) WHERE chamado_id != ''",
)


def garantir_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(_TABELA)
    for indice in _INDICES:
        conn.execute(indice)
    conn.commit()


def valor_passe(conn: sqlite3.Connection) -> float:
    """O valor de um passe agora, lido de `meta.passe_valor` (proposta 0.25)."""
    bruto = db.get_meta(conn, "passe_valor", PASSE_VALOR_PADRAO)
    try:
        valor = float(str(bruto).strip().replace(",", "."))
    except (TypeError, ValueError):
        return float(PASSE_VALOR_PADRAO)
    return valor if valor > 0 else float(PASSE_VALOR_PADRAO)


def _dono_valido(valor: Any) -> str:
    texto = str(valor or "").strip()
    return texto if texto in DONOS_VEZ else ""


def eh_passe(chamado: dict[str, Any]) -> bool:
    """Sinal (i): chamado em resposta com acao pedida ao outro, ligado a tarefa.

    Todas as condicoes tem de ser verdadeiras: `em_resposta_a` preenchido,
    `acao_requerida` preenchido, `de != para` e `palacio_id` definido.
    Observado/informativo nunca conta (sem `acao_requerida`, nao e' passe).
    """
    if not isinstance(chamado, dict):
        return False
    if not str(chamado.get("em_resposta_a") or "").strip():
        return False
    if not str(chamado.get("acao_requerida") or "").strip():
        return False
    de = str(chamado.get("de") or "").strip()
    para = str(chamado.get("para") or "").strip()
    if not de or not para or de == para:
        return False
    palacio_id = chamado.get("palacio_id")
    if palacio_id is None:
        return False
    try:
        return int(palacio_id) > 0
    except (TypeError, ValueError):
        return False


def _tarefa_existe(conn: sqlite3.Connection, tarefa_id: int) -> bool:
    row = conn.execute(
        "SELECT id FROM palacio_itens WHERE id = ?", (int(tarefa_id),)
    ).fetchone()
    return row is not None


def _linha_para_json(row) -> dict[str, Any]:
    return {
        "id": int(row["id"]),
        "tarefa_id": int(row["tarefa_id"]),
        "chamado_id": row["chamado_id"] or "",
        "de": row["de"],
        "para": row["para"],
        "quando": row["quando"],
        "pontos": float(row["pontos"]),
    }


def registrar_passe(
    conn: sqlite3.Connection,
    tarefa_id: int,
    chamado_id: str = "",
    *,
    de: str,
    para: str,
    quando: str | None = None,
    pontos: float | None = None,
) -> dict[str, Any] | None:
    """Regista um passe e passa a vez para `para`. Idempotente por chamado.

    Devolve a linha registada, ou None quando nao ha passe a registar
    (tarefa inexistente, `de`/`para` invalidos ou iguais, ou passe ja
    registado para este chamado). A vez (`palacio_itens.dono_vez`) fica
    com o `para` do passe.
    """
    de = _dono_valido(de)
    para = _dono_valido(para)
    if not de or not para or de == para:
        return None
    try:
        tid = int(tarefa_id)
    except (TypeError, ValueError):
        return None
    if tid <= 0 or not _tarefa_existe(conn, tid):
        return None
    valor = float(pontos) if pontos is not None else valor_passe(conn)
    cur = conn.execute(
        "INSERT OR IGNORE INTO tarefa_passes"
        "(tarefa_id, chamado_id, de, para, quando, pontos)"
        " VALUES(?,?,?,?,?,?)",
        (
            tid,
            str(chamado_id or "").strip()[:60],
            de,
            para,
            quando or db.iso(),
            valor,
        ),
    )
    conn.commit()
    if cur.rowcount == 0:
        # Passe ja registado para este chamado (indice unico parcial).
        return None
    conn.execute(
        "UPDATE palacio_itens SET dono_vez = ? WHERE id = ?", (para, tid)
    )
    conn.commit()
    row = conn.execute(
        "SELECT * FROM tarefa_passes WHERE id = ?", (cur.lastrowid,)
    ).fetchone()
    return _linha_para_json(row) if row else None


def detectar_e_registrar_passe(
    conn: sqlite3.Connection, chamado: dict[str, Any]
) -> dict[str, Any] | None:
    """Sinal (i): se o chamado e' um passe, regista-o. Senao, devolve None."""
    if not eh_passe(chamado):
        return None
    return registrar_passe(
        conn,
        int(chamado["palacio_id"]),
        str(chamado.get("id") or ""),
        de=str(chamado.get("de") or ""),
        para=str(chamado.get("para") or ""),
        quando=str(chamado.get("quando") or "") or None,
    )


def mudar_dono_vez(
    conn: sqlite3.Connection,
    tarefa_id: int,
    novo_dono: str,
    chamado_id: str = "",
) -> dict[str, Any] | None:
    """Sinal (ii): muda o dono da vez e regista o passe, se houver mudanca.

    So regista quando o dono muda de A para B, com A e B nao vazios e
    diferentes. Uma atribuicao inicial (sem dono anterior) nao e' passe.
    """
    novo = _dono_valido(novo_dono)
    if not novo:
        return None
    try:
        tid = int(tarefa_id)
    except (TypeError, ValueError):
        return None
    row = conn.execute(
        "SELECT dono_vez FROM palacio_itens WHERE id = ?", (tid,)
    ).fetchone()
    if row is None:
        return None
    anterior = str(row["dono_vez"] or "").strip()
    if not anterior or anterior == novo:
        # Sem dono anterior (atribuicao inicial) ou sem mudanca: nao e' passe.
        # A vez fica com o novo dono na mesma.
        conn.execute(
            "UPDATE palacio_itens SET dono_vez = ? WHERE id = ?", (novo, tid)
        )
        conn.commit()
        return None
    return registrar_passe(
        conn, tid, chamado_id, de=anterior, para=novo,
    )


def passes_da_tarefa(conn: sqlite3.Connection, tarefa_id: int) -> list[dict[str, Any]]:
    """Historico de passes de uma tarefa, do mais recente ao antigo."""
    rows = conn.execute(
        "SELECT * FROM tarefa_passes WHERE tarefa_id = ?"
        " ORDER BY quando DESC, id DESC",
        (int(tarefa_id),),
    ).fetchall()
    return [_linha_para_json(r) for r in rows]


def pontos_passes(conn: sqlite3.Connection, tarefa_id: int) -> float:
    row = conn.execute(
        "SELECT COALESCE(SUM(pontos), 0) AS total FROM tarefa_passes"
        " WHERE tarefa_id = ?",
        (int(tarefa_id),),
    ).fetchone()
    return float(row["total"] or 0)


def pontos_base(conn: sqlite3.Connection, tarefa_id: int) -> float:
    row = conn.execute(
        "SELECT pontos_base FROM palacio_itens WHERE id = ?", (int(tarefa_id),)
    ).fetchone()
    if row is None:
        return 0.0
    try:
        return float(row["pontos_base"] or 0)
    except (TypeError, ValueError):
        return 0.0


def pontos_total(conn: sqlite3.Connection, tarefa_id: int) -> float:
    """Pontos da tarefa, derivados: base + soma dos passes. Nunca guardado."""
    return pontos_base(conn, tarefa_id) + pontos_passes(conn, tarefa_id)


def pontos_por_tarefa(conn: sqlite3.Connection, ids: list[int]) -> dict[int, float]:
    """Pontos totais de varias tarefas numa so consulta (sem N+1)."""
    ids_limpos = sorted({int(i) for i in ids if int(i) > 0})
    if not ids_limpos:
        return {}
    marcadores = ",".join("?" for _ in ids_limpos)
    totais: dict[int, float] = {i: 0.0 for i in ids_limpos}
    for row in conn.execute(
        f"SELECT id, COALESCE(pontos_base, 0) AS base FROM palacio_itens"
        f" WHERE id IN ({marcadores})",
        ids_limpos,
    ):
        totais[int(row["id"])] = float(row["base"] or 0)
    for row in conn.execute(
        f"SELECT tarefa_id, COALESCE(SUM(pontos), 0) AS soma FROM tarefa_passes"
        f" WHERE tarefa_id IN ({marcadores}) GROUP BY tarefa_id",
        ids_limpos,
    ):
        totais[int(row["tarefa_id"])] += float(row["soma"] or 0)
    return totais


def resumo_pontos(conn: sqlite3.Connection, tarefa_id: int) -> dict[str, Any]:
    """Pontos e historico de uma tarefa, para o payload do card / Radar / Mesa."""
    base = pontos_base(conn, tarefa_id)
    soma = pontos_passes(conn, tarefa_id)
    return {
        "pontos_base": base,
        "pontos_passes": soma,
        "pontos_total": base + soma,
        "passes": passes_da_tarefa(conn, tarefa_id),
    }


def remover_da_tarefa(conn: sqlite3.Connection, tarefa_id: int) -> int:
    """Cascata explicita: apagar a tarefa apaga o seu historico de passes."""
    cur = conn.execute(
        "DELETE FROM tarefa_passes WHERE tarefa_id = ?", (int(tarefa_id),)
    )
    conn.commit()
    return cur.rowcount
