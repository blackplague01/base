"""Importa as notas Markdown da agenda do Palacio para o SQLite do atendimento.

A importacao e' uma ponte unica: os ficheiros Markdown ficam intactos no
disco, mas depois disto o banco e' a fonte. Nao ha exportacao de volta.

    python importar_palacio.py
    python importar_palacio.py --force
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import db, palacio
else:
    from . import db, palacio

RAVEN_HOME = Path(
    os.environ.get("RAVEN_HOME", str(Path(__file__).resolve().parents[2]))
)
AGENDA_DIR = RAVEN_HOME / "01 - Raven" / "contextos_diversos" / "agenda"
ARQUIVO_DIR = RAVEN_HOME / "04 - Estacao" / "05-arquivo-morto" / "agenda"

META = "palacio_importado_em"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Importa as notas Markdown do Palacio para atendimento.db."
    )
    parser.add_argument("--force", action="store_true", help="reimporta tudo")
    args = parser.parse_args(argv)

    conn = db.connect(db.DB_PATH)
    try:
        anterior = db.get_meta(conn, META)
        if anterior and not args.force:
            print(f"ja importado em {anterior}; nada a fazer (use --force)")
            return 0

        ativos = palacio.importar_pasta(conn, AGENDA_DIR, force=args.force)
        arquivados = palacio.importar_pasta(
            conn, ARQUIVO_DIR, force=args.force, arquivado=True
        )
        db.set_meta(conn, META, db.iso())
        db.set_meta(conn, "palacio_importado_de", str(AGENDA_DIR))
    finally:
        conn.close()

    print(
        f"ativas: {ativos['notas']} nota(s), {ativos['itens']} item(ns) | "
        f"arquivadas: {arquivados['notas']} nota(s), {arquivados['itens']} item(ns)"
    )
    print("Markdown preservado; nenhuma exportacao foi criada.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
