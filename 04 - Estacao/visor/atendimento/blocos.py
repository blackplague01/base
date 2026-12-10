"""Os 8 blocos de cliente (desenho aprovado §5) — VISTAS, nao tabelas.

Os blocos entram na casa Clientes como vistas/filtros salvos sobre
`situacao` + `cliente_publicacoes` (+ `interacoes.classificacao`). Nao sao
novos valores de `situacao` e nao e' uma tabela nova. Um cliente pode estar
em mais de um bloco ao mesmo tempo (ex.: "Em andamento" E "Publicacao
agendada") — sao vistas, nao particoes. `bloqueado` fica escondido das
listas (fora de campanhas), como ja' decidido — o bloco "Fora" e' a unica
vista que o inclui.
"""

from __future__ import annotations

from typing import Any

from . import clientes as clientes_mod

# Nome do bloco -> filtro SQL sobre a tabela `clientes` (com subconsultas
# para as ligacoes a publicacoes). A ordem e' a do desenho §5.
BLOCOS: dict[str, str] = {
    "aguardando_resposta": "situacao IN ('aguardando', 'mostrei')",
    "responderam": "situacao = 'respondeu'",
    "em_andamento": "situacao IN ('combinado', 'agendado', 'pago')",
    "tatuaram": "situacao = 'tatuei'",
    "publicacao_agendada": (
        "EXISTS (SELECT 1 FROM cliente_publicacoes"
        " WHERE cliente_id = clientes.id AND estado = 'agendada')"
    ),
    "projeto_publicado": (
        "EXISTS (SELECT 1 FROM cliente_publicacoes"
        " WHERE cliente_id = clientes.id AND estado = 'publicada')"
    ),
    "sem_grana": "situacao = 'sem_grana'",
    "fora": "situacao IN ('perdido', 'sem_interesse', 'bloqueado')",
}

# Rotulos para o visual (a consola mostra os blocos com estes nomes).
ROTULOS: dict[str, str] = {
    "aguardando_resposta": "Aguardando resposta",
    "responderam": "Responderam",
    "em_andamento": "Em andamento",
    "tatuaram": "Tatuaram",
    "publicacao_agendada": "Publicação agendada",
    "projeto_publicado": "Projeto publicado",
    "sem_grana": "Sem grana / janeiro",
    "fora": "Fora",
}


def bloco_valido(bloco: str) -> bool:
    return str(bloco or "").strip() in BLOCOS


def _ultima_classificacao(conn, cliente_id: int) -> str:
    """A classificacao da ultima resposta que chegou (mensagem + chegou)."""
    row = conn.execute(
        "SELECT classificacao FROM interacoes"
        " WHERE cliente_id = ? AND tipo = 'mensagem' AND direcao = 'chegou'"
        " ORDER BY quando DESC, id DESC LIMIT 1",
        (int(cliente_id),),
    ).fetchone()
    if row is None:
        return ""
    return str(row["classificacao"] or "")


def listar_bloco(conn, bloco: str) -> list[dict[str, Any]]:
    """Os clientes de um bloco, com o JSON da ficha.

    No bloco "Responderam", cada cliente traz tambem `ultima_classificacao`
    (a classificacao da ultima resposta que chegou, §5).
    """
    nome = str(bloco or "").strip()
    if nome not in BLOCOS:
        raise ValueError(f"bloco invalido: {bloco}")
    rows = conn.execute(
        f"SELECT * FROM clientes WHERE {BLOCOS[nome]} ORDER BY nome ASC"
    ).fetchall()
    saida: list[dict[str, Any]] = []
    for row in rows:
        cliente = clientes_mod.Cliente.from_row(row)
        item = cliente.to_json()
        if nome == "responderam":
            item["ultima_classificacao"] = _ultima_classificacao(conn, cliente.id)
        saida.append(item)
    return saida


def resumo_blocos(conn) -> dict[str, Any]:
    """Contagem de clientes em cada um dos 8 blocos."""
    resumo: dict[str, int] = {}
    for nome, filtro in BLOCOS.items():
        row = conn.execute(
            f"SELECT COUNT(*) AS n FROM clientes WHERE {filtro}"
        ).fetchone()
        resumo[nome] = int(row["n"])
    return {
        "blocos": [
            {"bloco": nome, "rotulo": ROTULOS[nome], "total": resumo[nome]}
            for nome in BLOCOS
        ],
        "totais": resumo,
    }
