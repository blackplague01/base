"""Gera o espelho do Mapa & Regras no Drive do Mercurio.

O canonico vive em git (`MAPA_E_REGRAS.md`, esta pasta). O Drive recebe uma
copia com cabecalho de aviso: uma seta, um sentido. Se o Drive discordar do
git, o git vence - nunca se edita o espelho.

Uso:
    python "04 - Estacao/visor/atendimento/sincronizar_mapa.py"
"""

from __future__ import annotations

import sys
from datetime import datetime
from pathlib import Path

PASTA = Path(r"I:\Meu Drive\mercurio")

# (canonico em git, espelho no Drive)
PARES = (
    (
        Path(__file__).resolve().parent / "MAPA_E_REGRAS.md",
        PASTA / "01 - Raven para Mercurio" / "MAPA_E_REGRAS_espelho.md",
    ),
    (
        Path(__file__).resolve().parent / "GUIA_PLANO_GERAL.md",
        PASTA / "00 - Ponte" / "GUIA_PLANO_GERAL_PAINEL.md",
    ),
    (
        Path(__file__).resolve().parent / "PLANO_REFORMA_ATENDIMENTO.md",
        PASTA / "00 - Ponte" / "PLANO_REFORMA_ATENDIMENTO.md",
    ),
    (
        Path(__file__).resolve().parent / "MAPA_GRID_ATENDIMENTO.md",
        PASTA / "00 - Ponte" / "MAPA_GRID_ATENDIMENTO.md",
    ),
)

AVISO = (
    "# AVISO - ESPELHO GERADO, NAO EDITAR AQUI\n\n"
    "Este ficheiro e gerado por `sincronizar_mapa.py` a partir de\n"
    "`{origem}`. Onde este espelho discordar do original, ==o original\n"
    "vence==. Correcoes fazem-se no original, em git, e o espelho e\n"
    "gerado de novo.\n\n"
    "Gerado em: {quando} | corpo original: {bytes} bytes\n\n---\n\n"
)


def main() -> int:
    quando = datetime.now().strftime("%Y-%m-%d %H:%M")
    quebrou = False
    for origem, espelho in PARES:
        if not origem.exists():
            print(f"ERRO: canonico ausente: {origem}")
            quebrou = True
            continue
        texto = origem.read_text(encoding="utf-8")
        try:
            espelho.parent.mkdir(parents=True, exist_ok=True)
            cabecalho = AVISO.format(origem=origem, quando=quando, bytes=len(texto.encode("utf-8")))
            espelho.write_text(cabecalho + texto, encoding="utf-8")
        except OSError as exc:
            print(f"ERRO: Drive indisponivel para {espelho.name} ({exc}). O canonico continua em git.")
            quebrou = True
            continue
        print(f"espelho: {espelho} ({len(texto)} chars, {quando})")
    return 3 if quebrou else 0


if __name__ == "__main__":
    sys.exit(main())
