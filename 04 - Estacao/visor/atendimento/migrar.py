"""Migra o CRM legado (`igbot.db`) para o banco do atendimento.

Uso:
    python migrar.py
    python migrar.py --src C:\\caminho\\igbot.db --dst C:\\caminho\\atendimento.db

A copia e idempotente: `INSERT OR REPLACE` preserva os IDs originais e pode
ser repetida sem duplicar. O banco legado e aberto em modo leitura de fato --
o script so faz SELECT nele. Antes de escrever, confere se as quatro tabelas
e as colunas do contrato existem; se nao bater, para com mensagem clara.
"""

from __future__ import annotations

import argparse
import shutil
import sqlite3
import sys
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import db
else:
    from . import db

SRC_PADRAO = Path(r"C:\Users\marcu\instagram-autopost\data\igbot.db")

# Contrato de dados do plano: estas sao as colunas copiadas, na ordem em que
# foram criadas no legado. Colunas extras no destino nao atrapalham.
TABELAS: dict[str, tuple[str, ...]] = {
    "clientes": (
        "id", "nome", "categoria", "situacao", "instagram", "whats",
        "ultima_tatuagem", "ideia", "observacao", "valor_total", "valor_pago",
        "criado_em", "proxima_acao", "proxima_acao_em", "consentimento",
        "consentimento_em", "atualizado_em",
    ),
    "interacoes": (
        "id", "cliente_id", "quando", "canal", "direcao", "tipo", "texto",
        "situacao_antes", "situacao_depois",
    ),
    "sessoes": (
        "id", "cliente_id", "dia", "ordem", "hora", "duracao_min",
        "valor_total", "valor_sinal", "status", "descricao", "criado_em",
    ),
    "meta": ("key", "value"),
}


def _colunas(conn: sqlite3.Connection, tabela: str) -> set[str]:
    return {linha["name"] for linha in conn.execute(f"PRAGMA table_info({tabela})")}


def _validar_esquema(conn: sqlite3.Connection, rotulo: str) -> None:
    existentes = {
        linha["name"]
        for linha in conn.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'"
        )
    }
    for tabela, colunas in TABELAS.items():
        if tabela not in existentes:
            raise SystemExit(
                f"esquema incompativel em {rotulo}: tabela '{tabela}' ausente"
            )
        faltam = [c for c in colunas if c not in _colunas(conn, tabela)]
        if faltam:
            raise SystemExit(
                f"esquema incompativel em {rotulo}: '{tabela}' sem "
                f"{', '.join(faltam)}"
            )


def _contagens(conn: sqlite3.Connection) -> dict[str, int]:
    return {
        tabela: int(conn.execute(f"SELECT COUNT(*) AS n FROM {tabela}").fetchone()["n"])
        for tabela in TABELAS
    }


def _copiar(
    origem: sqlite3.Connection, destino: sqlite3.Connection, tabela: str
) -> int:
    colunas = TABELAS[tabela]
    lista = ", ".join(colunas)
    marcadores = ", ".join("?" for _ in colunas)
    sql = f"INSERT OR REPLACE INTO {tabela} ({lista}) VALUES ({marcadores})"
    linhas = origem.execute(f"SELECT {lista} FROM {tabela}").fetchall()
    destino.executemany(sql, [tuple(linha) for linha in linhas])
    return len(linhas)


def _imprimir_contagens(rotulo: str, contagens: dict[str, int]) -> None:
    detalhe = " | ".join(f"{tabela}={contagens[tabela]}" for tabela in TABELAS)
    print(f"{rotulo}: {detalhe}")


def migrar(src: Path, dst: Path) -> dict[str, dict[str, int]]:
    if not src.exists():
        raise SystemExit(f"banco de origem nao encontrado: {src}")

    origem = sqlite3.connect(src)
    origem.row_factory = sqlite3.Row
    try:
        _validar_esquema(origem, f"origem ({src})")
        antes = _contagens(origem)
        _imprimir_contagens("Origem", antes)

        destino = db.connect(dst)
        try:
            _validar_esquema(destino, f"destino ({dst})")
            try:
                destino.execute("BEGIN")
                for tabela in TABELAS:
                    _copiar(origem, destino, tabela)
                destino.commit()
            except Exception:
                destino.rollback()
                raise
            depois = _contagens(destino)
        finally:
            destino.close()
    finally:
        origem.close()

    _imprimir_contagens("Destino", depois)
    for tabela, quantidade in antes.items():
        if depois[tabela] < quantidade:
            raise SystemExit(
                f"migracao incompleta em '{tabela}': origem={quantidade} "
                f"destino={depois[tabela]}"
            )

    return {"antes": antes, "depois": depois}


def copiar_csv(src: Path) -> Path | None:
    """Copia o `clientes.csv` que vive ao lado do banco legado."""
    origem = src.parent / "clientes.csv"
    if not origem.exists():
        print(f"CSV: nenhum clientes.csv em {src.parent}")
        return None
    destino = Path(__file__).resolve().parent / "clientes.csv"
    shutil.copy2(origem, destino)
    print(f"CSV: {origem} -> {destino}")
    return destino


def _ja_migrado(dst: Path) -> str:
    """Data da migracao ja feita neste destino (vazio se nunca migrou)."""
    try:
        conn = db.connect(dst)
        try:
            return db.get_meta(conn, "migracao_em", "")
        finally:
            conn.close()
    except Exception:
        return ""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Migra clientes, interacoes, sessoes e meta do igbot.db."
    )
    parser.add_argument("--src", default=str(SRC_PADRAO), help="banco legado")
    parser.add_argument("--dst", default=str(db.DB_PATH), help="banco de destino")
    parser.add_argument(
        "--force",
        action="store_true",
        help="repete a migracao mesmo que o destino ja tenha sido migrado",
    )
    args = parser.parse_args(argv)

    src = Path(args.src).expanduser()
    dst = Path(args.dst).expanduser()
    print(f"Origem: {src}")
    print(f"Destino: {dst}")

    anterior = _ja_migrado(dst)
    if anterior and not args.force:
        # Re-migrar por cima reverteria edicoes feitas depois na ficha; sem
        # `--force`, o destino manda. A copia e' uma ponte, nao um ciclo.
        print(f"ja migrado em {anterior}; nada a fazer (use --force para repetir)")
        return 0

    contagens = migrar(src, dst)
    copiar_csv(src)
    conn = db.connect(dst)
    try:
        db.set_meta(conn, "migracao_em", db.iso())
        db.set_meta(conn, "migracao_origem", str(src))
    finally:
        conn.close()

    print(
        "Migracao concluida: "
        + " | ".join(
            f"{tabela} {contagens['antes'][tabela]} -> {contagens['depois'][tabela]}"
            for tabela in TABELAS
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
