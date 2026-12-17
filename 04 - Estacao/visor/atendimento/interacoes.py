"""Historico de interacoes com o cliente -- a Timeline da ficha.

Onde os dados moram: tabela `interacoes` do banco do atendimento.

Por que existe: a ficha guarda so o estado ATUAL e apaga o caminho percorrido.
Sem historico, "aguardando resposta" e uma caixa cega -- nao se sabe quando a
mensagem saiu, nem se ja saiu duas vezes. O medo real da reabordagem nao e
mandar a mensagem ruim: e mandar a mesma de novo para quem ja respondeu.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any

from . import db

LOG = logging.getLogger("atendimento")

# O que a conversa atravessa. `mudanca` e gravada automaticamente quando a
# situacao do cliente muda, para o historico nunca ter buraco.
CANAIS = ("whatsapp", "instagram", "presencial", "telefone")
# `pendente` e uma DM aprovada que nao saiu: o Instagram barrou o envio no
# limite diario (~29-30/dia). `quando` guarda a data da nova tentativa.
# `cancelada` NAO entra em DIRECOES: e o estado terminal de uma pendente
# descartada (descartar_dm) -- so se chega la descartando, nunca criando.
DIRECOES = ("saiu", "chegou", "pendente")

# Teto de planejamento de DMs do Instagram por dia. O teto pratico observado
# e ~29-30; planejar 25 deixa margem para as respostas que chegam no dia.
TETO_DMS_DIA = 25
TIPOS = (
    "mensagem",
    "orcamento",
    "esboco",
    "sessao",
    "retoque",
    "pagamento",
    "nota",
    "mudanca",
)

# Taxonomia fechada da classificacao de respostas (desenho aprovado §4).
# So' vale para tipo='mensagem' E direcao='chegou' (uma resposta que chegou
# do cliente). `sem_resposta` NAO e' um valor: e' '' + situacao 'aguardando'
# (resposta da Raven, pergunta 1). '' = ainda sem classificacao.
CLASSIFICACOES = (
    "interessado",
    "respondeu",
    "sem_interesse",
    "sem_grana",
    "duvida",
    "reacao",
)

_TABELA = """
CREATE TABLE IF NOT EXISTS interacoes (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id      INTEGER NOT NULL,
    quando          TEXT NOT NULL,
    canal           TEXT NOT NULL DEFAULT '',
    direcao         TEXT NOT NULL DEFAULT '',
    tipo            TEXT NOT NULL DEFAULT '',
    texto           TEXT NOT NULL DEFAULT '',
    situacao_antes  TEXT NOT NULL DEFAULT '',
    situacao_depois TEXT NOT NULL DEFAULT '',
    classificacao   TEXT NOT NULL DEFAULT ''
);
"""

# O vazio do indice fica fora do script da tabela pelo mesmo motivo dos
# clientes: um banco antigo pode nao ter a coluna ainda.
_INDICES = (
    "CREATE INDEX IF NOT EXISTS idx_interacoes_cliente"
    " ON interacoes(cliente_id, quando DESC)",
    "CREATE INDEX IF NOT EXISTS idx_interacoes_quando ON interacoes(quando DESC)",
    "CREATE INDEX IF NOT EXISTS idx_interacoes_classificacao"
    " ON interacoes(classificacao, quando DESC)",
)


def _campo(valor: Any, limite: int) -> str:
    return str(valor or "").strip()[:limite]


@dataclass
class Interacao:
    id: int
    cliente_id: int
    quando: str
    canal: str = ""
    direcao: str = ""
    tipo: str = ""
    texto: str = ""
    situacao_antes: str = ""
    situacao_depois: str = ""
    classificacao: str = ""

    @classmethod
    def from_row(cls, row) -> "Interacao":
        # Guarda para bancos antigos sem a coluna `classificacao` (a migracao
        # em db.py cria-a, mas uma linha lida antes dela nao a tem).
        chaves = row.keys()
        return cls(
            **{
                campo: (row[campo] if campo in chaves else "")
                for campo in cls.__dataclass_fields__
            }
        )

    def to_json(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "cliente_id": self.cliente_id,
            "quando": self.quando,
            "canal": self.canal,
            "direcao": self.direcao,
            "tipo": self.tipo,
            "texto": self.texto,
            "situacao_antes": self.situacao_antes,
            "situacao_depois": self.situacao_depois,
            "classificacao": self.classificacao,
        }


def garantir_schema(conn) -> None:
    conn.executescript(_TABELA)
    for indice in _INDICES:
        conn.execute(indice)
    conn.commit()


def validar_classificacao(classificacao: str, tipo: str, direcao: str) -> str:
    """Valida a classificacao de uma resposta.

    So' vale para tipo='mensagem' E direcao='chegou'. '' = sem classificacao
    (o caso de `sem_resposta`: fica '' + situacao 'aguardando').
    """
    valor = str(classificacao or "").strip().lower()
    if not valor:
        return ""
    if valor not in CLASSIFICACOES:
        raise ValueError(f"classificacao invalida: {classificacao}")
    if tipo != "mensagem" or direcao != "chegou":
        raise ValueError(
            "classificacao so vale para tipo='mensagem' e direcao='chegou'"
        )
    return valor


def registrar(
    conn,
    cliente_id: int,
    tipo: str,
    *,
    canal: str = "",
    direcao: str = "",
    texto: str = "",
    quando=None,
    situacao_antes: str = "",
    situacao_depois: str = "",
    classificacao: str = "",
) -> Interacao:
    """Grava uma interacao. `quando` vazio = agora."""
    if not cliente_id:
        raise ValueError("cliente_id obrigatorio")
    tipo_norm = _campo(tipo, 20) or "nota"
    direcao_norm = _campo(direcao, 10)
    classificacao_norm = validar_classificacao(classificacao, tipo_norm, direcao_norm)
    cur = conn.execute(
        "INSERT INTO interacoes"
        "(cliente_id, quando, canal, direcao, tipo, texto, situacao_antes, situacao_depois, classificacao)"
        " VALUES(?,?,?,?,?,?,?,?,?)",
        (
            int(cliente_id),
            db.iso(quando) if quando else db.iso(),
            _campo(canal, 20),
            direcao_norm,
            tipo_norm,
            _campo(texto, 2000),
            _campo(situacao_antes, 40),
            _campo(situacao_depois, 40),
            classificacao_norm,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM interacoes WHERE id = ?", (cur.lastrowid,)).fetchone()
    return Interacao.from_row(row)


def classificar(conn, interacao_id: int, classificacao: str) -> Interacao | None:
    """Classifica uma interacao que ja' existe (resposta que chegou).

    So' vale para tipo='mensagem' E direcao='chegou'. Devolve None quando a
    interacao nao existe.
    """
    valor = str(classificacao or "").strip().lower()
    if valor not in CLASSIFICACOES:
        raise ValueError(f"classificacao invalida: {classificacao}")
    row = conn.execute(
        "SELECT * FROM interacoes WHERE id = ?", (int(interacao_id),)
    ).fetchone()
    if row is None:
        return None
    if row["tipo"] != "mensagem" or row["direcao"] != "chegou":
        raise ValueError(
            "classificacao so vale para tipo='mensagem' e direcao='chegou'"
        )
    conn.execute(
        "UPDATE interacoes SET classificacao = ? WHERE id = ?",
        (valor, int(interacao_id)),
    )
    conn.commit()
    novo = conn.execute(
        "SELECT * FROM interacoes WHERE id = ?", (int(interacao_id),)
    ).fetchone()
    return Interacao.from_row(novo)


def descartar_dm(conn, interacao_id: int, motivo: str = "") -> Interacao | None:
    """Descarta uma DM pendente: ela nunca sera enviada.

    So vale para tipo='mensagem', canal='instagram', direcao='pendente'.
    A direcao vira 'cancelada' (fora de DIRECOES, so atingivel aqui) e o
    texto original e preservado, com o motivo anexado quando ha um -- a
    timeline continua a contar o que ia sair e que nao saiu. Devolve None
    quando a interacao nao existe.
    """
    row = conn.execute(
        "SELECT * FROM interacoes WHERE id = ?", (int(interacao_id),)
    ).fetchone()
    if row is None:
        return None
    item = Interacao.from_row(row)
    if (
        item.tipo != "mensagem"
        or item.canal != "instagram"
        or item.direcao != "pendente"
    ):
        raise ValueError(
            "so uma DM pendente do Instagram pode ser descartada"
        )
    texto = item.texto
    motivo_limpo = _campo(motivo, 200)
    if motivo_limpo:
        marca = f"[cancelada - nao reenviar: {motivo_limpo}]"
        texto = f"{texto}\n{marca}" if texto else marca
        texto = texto[:2000]
    conn.execute(
        "UPDATE interacoes SET direcao = 'cancelada', texto = ? WHERE id = ?",
        (texto, int(interacao_id)),
    )
    conn.commit()
    novo = conn.execute(
        "SELECT * FROM interacoes WHERE id = ?", (int(interacao_id),)
    ).fetchone()
    return Interacao.from_row(novo)


def listar(conn, cliente_id: int, limite: int = 100) -> list[Interacao]:
    rows = conn.execute(
        "SELECT * FROM interacoes WHERE cliente_id = ?"
        " ORDER BY quando DESC, id DESC LIMIT ?",
        (int(cliente_id), limite),
    ).fetchall()
    return [Interacao.from_row(r) for r in rows]


def contar(conn, cliente_id: int) -> int:
    row = conn.execute(
        "SELECT COUNT(*) AS n FROM interacoes WHERE cliente_id = ?", (int(cliente_id),)
    ).fetchone()
    return int(row["n"])


def contar_dms_hoje(conn) -> int:
    """DMs do Instagram enviadas hoje (dia local do estudio, UTC-03).

    Conta interacoes tipo="mensagem", canal="instagram", direcao="saiu" com
    `quando` dentro da janela do dia local: [00:00-03, 00:00-03 do dia
    seguinte). A comparacao final e por INSTANTE (`datetime(quando)`), nao por
    texto: um registo gravado com `Z` ou `-03:00` deixaria de desviar a janela
    em silencio. A folga de 1 dia em volta mantem o indice a ser usado.
    """
    agora_local = db.utcnow() - timedelta(hours=3)
    inicio = datetime(
        agora_local.year,
        agora_local.month,
        agora_local.day,
        tzinfo=timezone(timedelta(hours=-3)),
    ).astimezone(timezone.utc)
    fim = inicio + timedelta(days=1)
    row = conn.execute(
        "SELECT COUNT(*) AS n FROM interacoes"
        " WHERE tipo = 'mensagem' AND canal = 'instagram' AND direcao = 'saiu'"
        " AND quando >= ? AND quando < ?"
        " AND datetime(quando) >= datetime(?) AND datetime(quando) < datetime(?)",
        (
            (inicio - timedelta(days=1)).isoformat(),
            (fim + timedelta(days=1)).isoformat(),
            inicio.isoformat(),
            fim.isoformat(),
        ),
    ).fetchone()
    return int(row["n"])


def contar_dms_pendentes(conn) -> int:
    """DMs do Instagram aprovadas e aguardando o limite (direcao="pendente").

    Conta todas as pendentes, sem filtro de data: uma pendente so deixa de
    ser pendente quando e enviada (vira "saiu") ou descartada.
    """
    row = conn.execute(
        "SELECT COUNT(*) AS n FROM interacoes"
        " WHERE tipo = 'mensagem' AND canal = 'instagram' AND direcao = 'pendente'",
    ).fetchone()
    return int(row["n"])


def ultima(conn, cliente_id: int) -> Interacao | None:
    row = conn.execute(
        "SELECT * FROM interacoes WHERE cliente_id = ?"
        " ORDER BY quando DESC, id DESC LIMIT 1",
        (int(cliente_id),),
    ).fetchone()
    return Interacao.from_row(row) if row else None


def resumo(conn, cliente_id: int) -> dict[str, Any]:
    """Ultimo toque + total de um cliente so. Usado nas respostas de ficha."""
    item = ultima(conn, cliente_id)
    return {
        "total": contar(conn, cliente_id),
        "ultima": item.quando if item else "",
        "ultimo_tipo": item.tipo if item else "",
        "ultimo_canal": item.canal if item else "",
    }


def resumo_por_cliente(conn) -> dict[int, dict[str, Any]]:
    """Ultima interacao + total por cliente, em duas consultas -- nao N+1.

    A lista precisa da data do ultimo toque, nao da timeline inteira: carregar
    o historico completo de 23 clientes so para desenhar uma coluna seria
    desperdicio.
    """
    resumo: dict[int, dict[str, Any]] = {}
    for row in conn.execute(
        "SELECT cliente_id, COUNT(*) AS total, MAX(quando) AS ultima"
        " FROM interacoes GROUP BY cliente_id"
    ):
        resumo[int(row["cliente_id"])] = {
            "total": int(row["total"]),
            "ultima": row["ultima"] or "",
            "ultimo_tipo": "",
            "ultimo_canal": "",
        }
    if not resumo:
        return resumo

    for row in conn.execute(
        "SELECT i.cliente_id, i.tipo, i.canal FROM interacoes i"
        " JOIN (SELECT cliente_id, MAX(id) AS mid FROM interacoes GROUP BY cliente_id) m"
        "   ON m.mid = i.id"
    ):
        chave = int(row["cliente_id"])
        if chave in resumo:
            resumo[chave]["ultimo_tipo"] = row["tipo"] or ""
            resumo[chave]["ultimo_canal"] = row["canal"] or ""
    return resumo


def registrar_idempotente(
    conn,
    cliente_id: int,
    tipo: str,
    *,
    canal: str = "",
    direcao: str = "",
    texto: str = "",
    quando=None,
    situacao_antes: str = "",
    situacao_depois: str = "",
    classificacao: str = "",
) -> tuple[Interacao, bool]:
    """Grava a interacao apenas se nao houver duplicata identica no cliente."""
    texto_limpo = _campo(texto, 2000)
    canal_limpo = _campo(canal, 20)
    direcao_limpa = _campo(direcao, 10)
    quando_iso = db.iso(quando) if quando else ""
    if texto_limpo:
        # A duplicata vale por direcao: uma "pendente" com o mesmo texto de
        # uma "saiu" nao e duplicata -- e a mesma DM esperando o limite.
        # Duas "saiu" com o mesmo texto continuam sendo uma so.
        row = conn.execute(
            "SELECT * FROM interacoes WHERE cliente_id = ? AND canal = ? AND direcao = ? AND texto = ? LIMIT 1",
            (int(cliente_id), canal_limpo, direcao_limpa, texto_limpo),
        ).fetchone()
        if row is not None:
            return Interacao.from_row(row), False
    if quando_iso:
        row_dt = conn.execute(
            "SELECT * FROM interacoes WHERE cliente_id = ? AND canal = ? AND direcao = ? AND substr(quando, 1, 16) = ? LIMIT 1",
            (int(cliente_id), canal_limpo, direcao_limpa, quando_iso[:16]),
        ).fetchone()
        if row_dt is not None:
            return Interacao.from_row(row_dt), False
    criada = registrar(
        conn,
        cliente_id,
        tipo,
        canal=canal_limpo,
        direcao=direcao_limpa,
        texto=texto_limpo,
        quando=quando,
        situacao_antes=situacao_antes,
        situacao_depois=situacao_depois,
        classificacao=classificacao,
    )
    return criada, True


def mover_do_cliente(conn, origem_id: int, destino_id: int) -> int:
    """Transfere todas as interacoes de uma ficha duplicada para a ficha principal."""
    cur = conn.execute(
        "UPDATE interacoes SET cliente_id = ? WHERE cliente_id = ?",
        (int(destino_id), int(origem_id)),
    )
    conn.commit()
    return cur.rowcount


def remover_do_cliente(conn, cliente_id: int) -> int:
    """Cascata manual: o SQLite so aplica FK se a constraint existir, e ela
    nao pode ser adicionada por ALTER TABLE. Entao a cascata e explicita."""
    cur = conn.execute("DELETE FROM interacoes WHERE cliente_id = ?", (int(cliente_id),))
    conn.commit()
    return cur.rowcount
