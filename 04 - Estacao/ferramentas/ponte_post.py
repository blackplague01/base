#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ponte_post.py — publica um JSON na ponte local sem perder acentos.

O problema que isto resolve: o PowerShell 5.1 le o texto do comando na codepage
do sistema (CP850/CP1252) e os acentos morrem antes de chegarem ao servidor.
Aqui o corpo e lido de um ficheiro UTF-8 e enviado como bytes UTF-8, com
Content-Type a dizer o charset. O servidor ja descodifica UTF-8 (provado).

Uso:
    python ponte_post.py corpo.json /ponte-admin/chamado
    python ponte_post.py corpo.json /ponte-admin/chamado/resolver

So aceita rotas /ponte-admin/* em 127.0.0.1:8776 — nao serve para mais nada.
"""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE = "http://127.0.0.1:8776"
ROTAS_PERMITIDAS = ("/ponte-admin/",)


def publicar(corpo: Path, rota: str) -> int:
    if not rota.startswith(ROTAS_PERMITIDAS):
        print(f"rota recusada: {rota} (so /ponte-admin/*)")
        return 2
    if not corpo.exists():
        print(f"corpo ausente: {corpo}")
        return 2

    bruto = corpo.read_bytes()
    try:
        json.loads(bruto.decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        print(f"corpo nao e JSON UTF-8 valido: {exc}")
        return 2

    pedido = urllib.request.Request(
        BASE + rota,
        data=bruto,
        method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Content-Length": str(len(bruto)),
        },
    )
    try:
        with urllib.request.urlopen(pedido, timeout=20) as resposta:
            texto = resposta.read().decode("utf-8")
            print(texto)
            dados = json.loads(texto)
            if isinstance(dados, dict) and dados.get("ok"):
                return 0
            return 1
    except urllib.error.HTTPError as exc:
        print(f"HTTP {exc.code}: {exc.read().decode('utf-8', 'replace')}")
        return 1
    except urllib.error.URLError as exc:
        print(f"ponte inacessivel: {exc}")
        return 1


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print(__doc__)
        return 2
    return publicar(Path(argv[1]), argv[2])


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
