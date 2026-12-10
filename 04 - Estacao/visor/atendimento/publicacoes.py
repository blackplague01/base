"""Ligacao cliente <-> publicacao do Palacio (desenho aprovado, tema b).

Tabela `cliente_publicacoes`: cada linha diz que um cliente esta' ligado a
uma publicacao do Palacio (um #ID), com um papel e um estado. O estado muda
de `agendada` para `publicada` quando a publicacao e' marcada como publicada
(estado_post='publicado') -- a transicao e' feita em `palacio.atualizar`,
na mesma operacao.

Sem FOREIGN KEY declarada: o padrao do codigo e' integridade no Python com
cascata explicita (ver `clientes.remover` e `palacio.remover`). Os valores
dos enums sao validados aqui; `papel` e `estado` invalidos levantam
ValueError (o que vira 400 na Ponte).
"""

from __future__ import annotations

from typing import Any

from . import db

PAPEIS = ("projeto", "mencionado", "inspiracao")
ESTADOS = ("agendada", "publicada")

_TABELA = """CREATE TABLE IF NOT EXISTS cliente_publicacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    palacio_id INTEGER NOT NULL,
    papel TEXT NOT NULL DEFAULT 'projeto',
    estado TEXT NOT NULL DEFAULT 'agendada',
    criado_em TEXT NOT NULL DEFAULT ''
)"""

_INDICES = (
    "CREATE INDEX IF NOT EXISTS idx_cliente_publicacoes_cliente "
    "ON cliente_publicacoes (cliente_id)",
    "CREATE INDEX IF NOT EXISTS idx_cliente_publicacoes_publicacao "
    "ON cliente_publicacoes (palacio_id)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_cliente_publicacoes_unico "
    "ON cliente_publicacoes (cliente_id, palacio_id, papel)",
)

_COLUNAS = ("id", "cliente_id", "palacio_id", "papel", "estado", "criado_em")


def garantir_schema(conn) -> None:
    conn.execute(_TABELA)
    for indice in _INDICES:
        conn.execute(indice)
    conn.commit()


def _ligacao_json(row: Any) -> dict[str, Any]:
    return {
        "id": int(row["id"]),
        "cliente_id": int(row["cliente_id"]),
        "palacio_id": int(row["palacio_id"]),
        "papel": str(row["papel"] or "projeto"),
        "estado": str(row["estado"] or "agendada"),
        "criado_em": str(row["criado_em"] or ""),
    }


def _existe_cliente(conn, cliente_id: int) -> bool:
    return conn.execute(
        "SELECT 1 FROM clientes WHERE id = ?", (int(cliente_id),)
    ).fetchone() is not None


def _existe_publicacao(conn, palacio_id: int) -> bool:
    return conn.execute(
        "SELECT 1 FROM palacio_itens WHERE id = ?", (int(palacio_id),)
    ).fetchone() is not None


def ligar(
    conn,
    cliente_id: int,
    palacio_id: int,
    papel: str = "projeto",
    estado: str = "agendada",
) -> dict[str, Any] | None:
    """Liga um cliente a uma publicacao; idempotente (mesma tripla nao duplica).

    Devolve None quando o cliente ou a publicacao nao existem, ou quando a
    ligacao ja' existia (INSERT OR IGNORE pelo indice unico).
    """
    papel_norm = (str(papel or "projeto").strip().lower() or "projeto")
    if papel_norm not in PAPEIS:
        raise ValueError(f"papel invalido: {papel}")
    estado_norm = (str(estado or "agendada").strip().lower() or "agendada")
    if estado_norm not in ESTADOS:
        raise ValueError(f"estado invalido: {estado}")
    garantir_schema(conn)
    if not _existe_cliente(conn, cliente_id) or not _existe_publicacao(conn, palacio_id):
        return None
    cur = conn.execute(
        "INSERT OR IGNORE INTO cliente_publicacoes"
        " (cliente_id, palacio_id, papel, estado, criado_em) VALUES(?,?,?,?,?)",
        (int(cliente_id), int(palacio_id), papel_norm, estado_norm, db.iso()),
    )
    conn.commit()
    if cur.rowcount == 0:
        return None
    row = conn.execute(
        "SELECT * FROM cliente_publicacoes WHERE id = ?", (cur.lastrowid,)
    ).fetchone()
    return _ligacao_json(row)


def desligar(
    conn, cliente_id: int, palacio_id: int, papel: str | None = None
) -> int:
    """Remove a ligacao (ou todas as do par, quando `papel` e' omitido)."""
    garantir_schema(conn)
    if papel:
        papel_norm = str(papel).strip().lower()
        if papel_norm not in PAPEIS:
            raise ValueError(f"papel invalido: {papel}")
        cur = conn.execute(
            "DELETE FROM cliente_publicacoes"
            " WHERE cliente_id = ? AND palacio_id = ? AND papel = ?",
            (int(cliente_id), int(palacio_id), papel_norm),
        )
    else:
        cur = conn.execute(
            "DELETE FROM cliente_publicacoes"
            " WHERE cliente_id = ? AND palacio_id = ?",
            (int(cliente_id), int(palacio_id)),
        )
    conn.commit()
    return cur.rowcount


def listar_do_cliente(conn, cliente_id: int) -> list[dict[str, Any]]:
    """Publicacoes ligadas a um cliente, com dia/hora/texto do #ID."""
    garantir_schema(conn)
    rows = conn.execute(
        "SELECT cp.*, p.dia AS dia, p.hora AS hora, p.texto AS texto,"
        " p.tipo AS tipo, p.estado_post AS estado_post"
        " FROM cliente_publicacoes cp"
        " JOIN palacio_itens p ON p.id = cp.palacio_id"
        " WHERE cp.cliente_id = ?"
        " ORDER BY p.dia ASC, cp.id ASC",
        (int(cliente_id),),
    ).fetchall()
    return [
        {
            **_ligacao_json(r),
            "dia": str(r["dia"] or ""),
            "hora": str(r["hora"] or ""),
            "texto": str(r["texto"] or ""),
            "tipo": str(r["tipo"] or ""),
            "estado_post": str(r["estado_post"] or ""),
        }
        for r in rows
    ]


def listar_da_publicacao(conn, palacio_id: int) -> list[dict[str, Any]]:
    """Clientes ligados a uma publicacao, com nome e @ da ficha."""
    garantir_schema(conn)
    rows = conn.execute(
        "SELECT cp.*, c.nome AS nome, c.instagram AS instagram"
        " FROM cliente_publicacoes cp"
        " JOIN clientes c ON c.id = cp.cliente_id"
        " WHERE cp.palacio_id = ?"
        " ORDER BY c.nome ASC, cp.id ASC",
        (int(palacio_id),),
    ).fetchall()
    return [
        {
            **_ligacao_json(r),
            "nome": str(r["nome"] or ""),
            "instagram": str(r["instagram"] or ""),
        }
        for r in rows
    ]


def marcar_publicada(conn, palacio_id: int) -> int:
    """Transicao agendada -> publicada para as ligacoes de uma publicacao.

    Chamada quando o item do Palacio e' marcado como publicado
    (estado_post='publicado'); so' muda quem ainda estava agendada.
    """
    garantir_schema(conn)
    cur = conn.execute(
        "UPDATE cliente_publicacoes SET estado = 'publicada'"
        " WHERE palacio_id = ? AND estado = 'agendada'",
        (int(palacio_id),),
    )
    conn.commit()
    return cur.rowcount


def remover_do_cliente(conn, cliente_id: int) -> int:
    """Cascata: apagar a ficha apaga as suas ligacoes."""
    garantir_schema(conn)
    cur = conn.execute(
        "DELETE FROM cliente_publicacoes WHERE cliente_id = ?", (int(cliente_id),)
    )
    conn.commit()
    return cur.rowcount


def remover_da_publicacao(conn, palacio_id: int) -> int:
    """Cascata: apagar o item do Palacio apaga as suas ligacoes."""
    garantir_schema(conn)
    cur = conn.execute(
        "DELETE FROM cliente_publicacoes WHERE palacio_id = ?", (int(palacio_id),)
    )
    conn.commit()
    return cur.rowcount
