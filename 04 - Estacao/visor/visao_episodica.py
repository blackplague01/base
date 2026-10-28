"""A VISÃO EPISÓDICA — o que a Raven escolhe lembrar (2026-10-27).

A câmara vê agora; sem isto, o que ela viu morria no fotograma. Aqui vive o
registo do que foi **escolhido** lembrar: uma entrada por momento, com data, uma
linha escrita e — quando há — um quadro. ==O resto não existe: não é vigilância,
é memória.==

Dois ficheiros, dois donos:
- `visao_episodica.json` (no `visor/`): o **livro** — o hub é o único escritor.
- `raven_visao_episodica.md` (no Palácio): a **memória legível** — o digest e a
  Sinapse leem-na como qualquer outro módulo.

Funções puras de propósito: testáveis sem servidor (`test_visao_episodica.py`).
"""

from __future__ import annotations

import base64
import json
import os
import time
from pathlib import Path

MAX_ENTRADAS = 40
MAX_TEXTO = 500
MAX_IMAGEM_BYTES = 2_000_000  # ~2 MB: um quadro pequeno, não um vídeo


def carregar(caminho: Path) -> list[dict]:
    """Lê o livro; um JSON inválido não rebenta o hub (devolve vazio)."""
    try:
        dados = json.loads(Path(caminho).read_text(encoding="utf-8"))
        return dados if isinstance(dados, list) else []
    except (OSError, ValueError):
        return []


def normalizar(texto: str, imagem: str = "", ts: str | None = None) -> dict:
    """Uma entrada limpa. Texto vazio = nada para lembrar (devolve `{}`)."""
    limpo = " ".join(str(texto or "").split()).strip()
    if not limpo:
        return {}
    return {
        "ts": str(ts or time.strftime("%Y-%m-%d %H:%M")),
        "texto": limpo[:MAX_TEXTO],
        "imagem": str(imagem or "").strip(),
    }


def adicionar(ledger: list[dict], entrada: dict, maximo: int = MAX_ENTRADAS) -> list[dict]:
    """O mais recente primeiro; o livro não cresce sem fim."""
    if not entrada:
        return [e for e in (ledger or []) if isinstance(e, dict)]
    novo = [entrada] + [e for e in (ledger or []) if isinstance(e, dict)]
    return novo[: max(1, int(maximo))]


def render_markdown(ledger: list[dict]) -> str:
    """A memória legível — o que o Palácio (e o digest) vão ler."""
    linhas = [
        "# Visão Episódica — o que eu escolhi lembrar",
        "",
        "> Uma entrada por momento escolhido: data, uma linha e, quando há, o quadro.",
        "> ==O que não foi escolhido não existe: não é vigilância, é memória.==",
        "",
        "---",
        "",
    ]
    for entrada in ledger or []:
        if not isinstance(entrada, dict):
            continue
        linhas.append(f"**VISÃO** [ts:{entrada.get('ts', '—')}]")
        linhas.append(str(entrada.get("texto", "")))
        imagem = str(entrada.get("imagem", "") or "").strip()
        if imagem:
            linhas.append(f"![quadro]({imagem})")
        linhas.extend(["", "---", ""])
    return "\n".join(linhas).rstrip() + "\n"


def gravar(caminho_json: Path, caminho_md: Path, ledger: list[dict]) -> None:
    """Grava o livro (atómico) e regenera o markdown a partir dele."""
    caminho_json = Path(caminho_json)
    caminho_md = Path(caminho_md)
    caminho_json.parent.mkdir(parents=True, exist_ok=True)
    caminho_md.parent.mkdir(parents=True, exist_ok=True)
    temporario = caminho_json.with_suffix(".tmp.json")
    temporario.write_text(
        json.dumps(ledger, ensure_ascii=False, indent="\t") + "\n",
        encoding="utf-8",
    )
    os.replace(temporario, caminho_json)
    caminho_md.write_text(render_markdown(ledger), encoding="utf-8")


def guardar_imagem(pasta: Path, data_url: str, ts: str) -> str:
    """Grava um quadro JPEG (data URL) e devolve o **nome do ficheiro** (ou "").

    Só aceita `data:image/jpeg`; um PNG ou um URL externo não entram — o quadro
    é uma memória, não um link para o mundo.
    """
    bruto = str(data_url or "").strip()
    if not bruto.startswith("data:image/") or "," not in bruto:
        return ""
    cabecalho, b64 = bruto.split(",", 1)
    if "jpeg" not in cabecalho and "jpg" not in cabecalho:
        return ""
    try:
        dados = base64.b64decode(b64, validate=True)
    except (ValueError, TypeError):
        return ""
    if not dados or len(dados) > MAX_IMAGEM_BYTES:
        return ""
    pasta = Path(pasta)
    pasta.mkdir(parents=True, exist_ok=True)
    marca = str(ts or time.strftime("%Y-%m-%d %H:%M")).replace("-", "").replace(":", "").replace(" ", "_")
    nome = f"visao_{marca}.jpg"
    (pasta / nome).write_bytes(dados)
    return nome
