"""Banco SQLite do atendimento: conexao, schema e relogio.

Este modulo guarda so o que e comum as tres tabelas vivas (clientes,
interacoes, sessoes) e a tabela `meta`. As regras de negocio ficam nos
modulos vizinhos, que recebem a conexao ja pronta.

O banco nasceu do CRM legado (`igbot.db`): os nomes e as colunas sao os
mesmos de proposito, para a migracao ser uma copia e nao uma traducao.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "atendimento.db"


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso(value: datetime | None = None) -> str:
    return (value or utcnow()).astimezone(timezone.utc).isoformat(timespec="seconds")


_SCHEMA = """
CREATE TABLE IF NOT EXISTS clientes (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT NOT NULL,
    categoria       TEXT NOT NULL,
    instagram       TEXT NOT NULL DEFAULT '',
    whats           TEXT NOT NULL DEFAULT '',
    ultima_tatuagem TEXT NOT NULL DEFAULT '',
    ideia           TEXT NOT NULL DEFAULT '',
    observacao      TEXT NOT NULL DEFAULT '',
    criado_em       TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS interacoes (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id      INTEGER NOT NULL,
    quando          TEXT NOT NULL,
    canal           TEXT NOT NULL DEFAULT '',
    direcao         TEXT NOT NULL DEFAULT '',
    tipo            TEXT NOT NULL DEFAULT '',
    texto           TEXT NOT NULL DEFAULT '',
    situacao_antes  TEXT NOT NULL DEFAULT '',
    situacao_depois TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sessoes (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id   INTEGER NOT NULL,
    dia          TEXT NOT NULL,
    ordem        INTEGER NOT NULL DEFAULT 1,
    hora         TEXT NOT NULL DEFAULT '',
    duracao_min  INTEGER NOT NULL DEFAULT 0,
    valor_total  TEXT NOT NULL DEFAULT '',
    valor_sinal  TEXT NOT NULL DEFAULT '',
    status       TEXT NOT NULL DEFAULT 'planejada',
    descricao    TEXT NOT NULL DEFAULT '',
    criado_em    TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS palacio_itens (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    dia         TEXT NOT NULL,
    tipo        TEXT NOT NULL DEFAULT 'tarefa',
    texto       TEXT NOT NULL,
    materia     TEXT NOT NULL DEFAULT '',
    alvo        TEXT NOT NULL DEFAULT '',
    prioridade  TEXT NOT NULL DEFAULT 'media',
    hora        TEXT NOT NULL DEFAULT '',
    aviso       TEXT NOT NULL DEFAULT '',
    observacao  TEXT NOT NULL DEFAULT '',
    prazo       TEXT NOT NULL DEFAULT '',
    link_publicado TEXT NOT NULL DEFAULT '',
    formato     TEXT NOT NULL DEFAULT '',
    foto        TEXT NOT NULL DEFAULT '',
    estado_post TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'aberto',
    feito       INTEGER NOT NULL DEFAULT 0,
    ordem       INTEGER NOT NULL DEFAULT 1,
    criado_em   TEXT NOT NULL DEFAULT '',
    feito_em    TEXT NOT NULL DEFAULT '',
    origem      TEXT NOT NULL DEFAULT 'manual'
);

CREATE TABLE IF NOT EXISTS palacio_dias (
    dia          TEXT PRIMARY KEY,
    fechado      INTEGER NOT NULL DEFAULT 0,
    fechado_em   TEXT NOT NULL DEFAULT '',
    conclusoes   TEXT NOT NULL DEFAULT '[]',
    criado_em    TEXT NOT NULL DEFAULT '',
    importado_de TEXT NOT NULL DEFAULT '',
    importado_em TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tarefa_passes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    tarefa_id   INTEGER NOT NULL,
    chamado_id  TEXT NOT NULL DEFAULT '',
    de          TEXT NOT NULL,
    para        TEXT NOT NULL,
    quando      TEXT NOT NULL,
    pontos      REAL NOT NULL
);

-- Ligacao cliente <-> publicacao do Palacio (desenho aprovado, tema b).
-- Sem FOREIGN KEY declarada (padrao do codigo): integridade no Python
-- com cascata explicita em `clientes.remover` e `palacio.remover`.
CREATE TABLE IF NOT EXISTS cliente_publicacoes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id  INTEGER NOT NULL,
    palacio_id  INTEGER NOT NULL,
    papel       TEXT NOT NULL DEFAULT 'projeto',
    estado      TEXT NOT NULL DEFAULT 'agendada',
    criado_em   TEXT NOT NULL DEFAULT ''
);
"""

# Colunas que nasceram depois da primeira versao do banco. SQLite nao tem
# "ADD COLUMN IF NOT EXISTS", entao a migracao le `PRAGMA table_info` e so
# cria o que falta -- rodar quantas vezes quiser e seguro.
_COLUNAS_CLIENTES = {
    "situacao": "TEXT NOT NULL DEFAULT ''",
    "valor_total": "TEXT NOT NULL DEFAULT ''",
    "valor_pago": "TEXT NOT NULL DEFAULT ''",
    "proxima_acao": "TEXT NOT NULL DEFAULT ''",
    "proxima_acao_em": "TEXT NOT NULL DEFAULT ''",
    "consentimento": "INTEGER NOT NULL DEFAULT 0",
    "consentimento_em": "TEXT NOT NULL DEFAULT ''",
    "atualizado_em": "TEXT NOT NULL DEFAULT ''",
    # Plano 0 (inicio): campos de captura do Ato 1 / ficha
    "tema": "TEXT NOT NULL DEFAULT ''",
    "regiao_corpo": "TEXT NOT NULL DEFAULT ''",
    "tamanho_aproximado": "TEXT NOT NULL DEFAULT ''",
    "foto_regiao": "TEXT NOT NULL DEFAULT ''",
    "referencias": "TEXT NOT NULL DEFAULT ''",
    "serie": "TEXT NOT NULL DEFAULT ''",
    "origem": "TEXT NOT NULL DEFAULT ''",
    "data_origem": "TEXT NOT NULL DEFAULT ''",
    "email": "TEXT NOT NULL DEFAULT ''",
    "telefone": "TEXT NOT NULL DEFAULT ''",
    "endereco": "TEXT NOT NULL DEFAULT ''",
    "grupo_campanha": "TEXT NOT NULL DEFAULT ''",
}

_COLUNAS_PALACIO = {
    "observacao": "TEXT NOT NULL DEFAULT ''",
    "prazo": "TEXT NOT NULL DEFAULT ''",
    "link_publicado": "TEXT NOT NULL DEFAULT ''",
    "formato": "TEXT NOT NULL DEFAULT ''",
    "foto": "TEXT NOT NULL DEFAULT ''",
    "estado_post": "TEXT NOT NULL DEFAULT ''",
    # Jogo do passe (desenho aprovado): pontos base da tarefa e de quem
    # e' a vez agora. O `pontos_total` e' derivado, nunca guardado.
    "pontos_base": "REAL NOT NULL DEFAULT 0",
    "dono_vez": "TEXT NOT NULL DEFAULT ''",
    "subtarefa_de": "INTEGER",
}

# Classificacao de respostas (desenho aprovado §4): taxonomia fechada para
# as respostas que chegam (tipo='mensagem', direcao='chegou').
_COLUNAS_INTERACOES = {
    "classificacao": "TEXT NOT NULL DEFAULT ''",
}

# Os indices ficam fora do script das tabelas: num banco antigo a coluna
# `situacao` pode ainda nao existir, e o CREATE INDEX falharia antes da
# migracao ter chance de cria-la.
_INDICES = (
    "CREATE INDEX IF NOT EXISTS idx_clientes_categoria ON clientes(categoria, nome)",
    "CREATE INDEX IF NOT EXISTS idx_clientes_situacao ON clientes(situacao)",
    "CREATE INDEX IF NOT EXISTS idx_interacoes_cliente"
    " ON interacoes(cliente_id, quando DESC)",
    "CREATE INDEX IF NOT EXISTS idx_interacoes_quando ON interacoes(quando DESC)",
    "CREATE INDEX IF NOT EXISTS idx_interacoes_classificacao"
    " ON interacoes(classificacao, quando DESC)",
    "CREATE INDEX IF NOT EXISTS idx_sessoes_dia ON sessoes(dia, ordem)",
    "CREATE INDEX IF NOT EXISTS idx_sessoes_cliente ON sessoes(cliente_id, dia)",
    "CREATE INDEX IF NOT EXISTS idx_palacio_dia ON palacio_itens(dia, tipo, ordem)",
    "CREATE INDEX IF NOT EXISTS idx_palacio_feito ON palacio_itens(dia, feito)",
    "CREATE INDEX IF NOT EXISTS idx_tarefa_passes_tarefa"
    " ON tarefa_passes(tarefa_id, quando DESC)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_tarefa_passes_chamado_unico"
    " ON tarefa_passes(tarefa_id, chamado_id) WHERE chamado_id != ''",
    "CREATE INDEX IF NOT EXISTS idx_cliente_publicacoes_cliente"
    " ON cliente_publicacoes(cliente_id)",
    "CREATE INDEX IF NOT EXISTS idx_cliente_publicacoes_publicacao"
    " ON cliente_publicacoes(palacio_id)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_cliente_publicacoes_unico"
    " ON cliente_publicacoes(cliente_id, palacio_id, papel)",
    "CREATE TABLE IF NOT EXISTS arte_unidades ("
    "numero INTEGER PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
    " palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
    " valor REAL, finalidade TEXT NOT NULL DEFAULT '',"
    " agente TEXT NOT NULL DEFAULT '', correcao TEXT NOT NULL DEFAULT '',"
    " correcao_chamado_id TEXT NOT NULL DEFAULT '',"
    " atualizado_em TEXT NOT NULL DEFAULT '')",
    "CREATE TABLE IF NOT EXISTS arte_unidades_nome ("
    "nome TEXT PRIMARY KEY, titulo TEXT NOT NULL DEFAULT '',"
    " serie TEXT NOT NULL DEFAULT '', preco TEXT NOT NULL DEFAULT '',"
    " arte_numero INTEGER, palacio_id INTEGER, papel TEXT NOT NULL DEFAULT '',"
    " valor REAL, finalidade TEXT NOT NULL DEFAULT '',"
    " agente TEXT NOT NULL DEFAULT '', correcao TEXT NOT NULL DEFAULT '',"
    " correcao_chamado_id TEXT NOT NULL DEFAULT '',"
    " atualizado_em TEXT NOT NULL DEFAULT '')",
    "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
    "id INTEGER PRIMARY KEY, palacio_id INTEGER NOT NULL, ordem INTEGER NOT NULL,"
    " arte_numero INTEGER, nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT '',"
    " papel TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')",
)


def _migrar(conn: sqlite3.Connection) -> list[str]:
    existentes = {linha["name"] for linha in conn.execute("PRAGMA table_info(clientes)")}
    criadas: list[str] = []
    for coluna, tipo in _COLUNAS_CLIENTES.items():
        if coluna in existentes:
            continue
        conn.execute(f"ALTER TABLE clientes ADD COLUMN {coluna} {tipo}")
        criadas.append(coluna)

    existentes_palacio = {
        linha["name"] for linha in conn.execute("PRAGMA table_info(palacio_itens)")
    }
    for coluna, tipo in _COLUNAS_PALACIO.items():
        if coluna in existentes_palacio:
            continue
        conn.execute(f"ALTER TABLE palacio_itens ADD COLUMN {coluna} {tipo}")
        criadas.append(f"palacio.{coluna}")

    existentes_interacoes = {
        linha["name"] for linha in conn.execute("PRAGMA table_info(interacoes)")
    }
    for coluna, tipo in _COLUNAS_INTERACOES.items():
        if coluna in existentes_interacoes:
            continue
        conn.execute(f"ALTER TABLE interacoes ADD COLUMN {coluna} {tipo}")
        criadas.append(f"interacoes.{coluna}")
    conn.commit()
    for indice in _INDICES:
        conn.execute(indice)
    conn.commit()
    return criadas


class _Connection(sqlite3.Connection):
    """Conexao do atendimento: sai do `with` com commit/rollback E fecha.

    O `with conn:` do sqlite3 so faz commit/rollback e deixa a conexao
    aberta; em Windows isso segurava o ficheiro (o banco temporario do
    teste nao apagava na limpeza). Fechar depois do __exit__ preserva a
    semantica transacional e solta o ficheiro.
    """

    def __exit__(self, exc_type, exc_val, exc_tb):  # type: ignore[override]
        try:
            return super().__exit__(exc_type, exc_val, exc_tb)
        finally:
            self.close()


def connect(path: Path | str | None = None) -> sqlite3.Connection:
    """Abre (e cria, se preciso) o banco do atendimento.

    `path` vazio usa o `DB_PATH` corrente. Quem precisa de um banco
    temporario passa o caminho explicito (como faz o teste).
    """
    caminho = Path(path) if path else DB_PATH
    caminho.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(caminho, timeout=30, factory=_Connection)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.executescript(_SCHEMA)
    _migrar(conn)
    return conn


def get_meta(conn: sqlite3.Connection, key: str, default: str = "") -> str:
    row = conn.execute("SELECT value FROM meta WHERE key = ?", (key,)).fetchone()
    return row["value"] if row else default


def set_meta(conn: sqlite3.Connection, key: str, value: str) -> None:
    conn.execute(
        "INSERT INTO meta(key, value) VALUES(?, ?) "
        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, value),
    )
    conn.commit()


DRIVE_BACKUPS_PADRAO = Path(r"I:\Meu Drive\mercurio\03 - Atendimento\backups")


def backup_para_drive(
    db_path: Path | str | None = None,
    destino_dir: Path | None = None,
    *,
    manter: int = 10,
) -> Path | None:
    """Gera snapshot consistente via sqlite3.backup() no Google Drive e aplica retenção."""
    origem = Path(db_path) if db_path else DB_PATH
    alvo_dir = destino_dir or DRIVE_BACKUPS_PADRAO
    if not origem.is_file() or not alvo_dir.parent.is_dir():
        return None
    alvo_dir.mkdir(parents=True, exist_ok=True)
    carimbo = datetime.now().strftime("%Y-%m-%d-%H%M")
    destino = alvo_dir / f"atendimento-{carimbo}.db"
    src_conn = sqlite3.connect(origem, timeout=30)
    dst_conn = sqlite3.connect(destino, timeout=30)
    try:
        src_conn.backup(dst_conn)
    finally:
        dst_conn.close()
        src_conn.close()

    arquivos = sorted(alvo_dir.glob("atendimento-*.db"), key=lambda p: p.stat().st_mtime, reverse=True)
    for antigo in arquivos[max(1, manter):]:
        try:
            antigo.unlink()
        except OSError:
            pass
    return destino


DRIVE_CLIENTES_ESPELHO = Path(r"I:\Meu Drive\mercurio\03 - Atendimento\fichas_clientes_espelho.json")


def exportar_clientes_drive(
    db_path: Path | str | None = None,
    destino: Path | None = None,
) -> Path | None:
    """Espelha as fichas de clientes (incluindo whats/instagram/email/telefone/endereco) só no Drive privado."""
    import json

    alvo = destino or DRIVE_CLIENTES_ESPELHO
    if not alvo.parent.is_dir():
        return None
    conn = connect(db_path)
    try:
        rows = conn.execute(
            """
            SELECT id, nome, categoria, situacao, instagram, whats, email, telefone, endereco,
                   valor_total, valor_pago, proxima_acao, proxima_acao_em, consentimento, observacao, atualizado_em
            FROM clientes
            ORDER BY id ASC
            """
        ).fetchall()
        itens = [dict(r) for r in rows]
    finally:
        conn.close()

    alvo.write_text(
        json.dumps(
            {
                "atualizado_em": iso(),
                "total": len(itens),
                "nota": "Espelho privado no Google Drive. Nunca enviar para Git ou .md público.",
                "clientes": itens,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    return alvo


DRIVE_ESPELHOS_DB_DIR = Path(r"I:\Meu Drive\mercurio\03 - Atendimento\espelhos_db")


def exportar_espelhos_db_drive(
    db_path: Path | str | None = None,
    destino_dir: Path | None = None,
) -> dict[str, int]:
    """Exporta espelhos JSON de todas as tabelas do atendimento.db só para o Drive privado."""
    import json

    alvo_dir = destino_dir or DRIVE_ESPELHOS_DB_DIR
    if not alvo_dir.parent.is_dir():
        return {}
    alvo_dir.mkdir(parents=True, exist_ok=True)
    tabelas = ("clientes", "interacoes", "sessoes", "palacio_itens", "palacio_dias", "meta")
    contagens: dict[str, int] = {}
    conn = connect(db_path)
    try:
        agora = iso()
        for tab in tabelas:
            rows = conn.execute(f"SELECT * FROM {tab}").fetchall()
            itens = [dict(r) for r in rows]
            contagens[tab] = len(itens)
            (alvo_dir / f"{tab}.json").write_text(
                json.dumps(
                    {
                        "tabela": tab,
                        "atualizado_em": agora,
                        "total": len(itens),
                        "registros": itens,
                    },
                    ensure_ascii=False,
                    indent=2,
                ),
                encoding="utf-8",
            )
    finally:
        conn.close()
    return contagens
