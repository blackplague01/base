"""O INJETOR DE EXPRESSÕES — as emoções da Raven dentro do VRM (2026-10-27).

O VRoid Studio só exporta os seis presets; o VRM 1.0 aceita expressões
`custom`, mas o VRoid não as escreve. Este injetor fecha essa porta: pega nos
pesos do ensaio (`ESTADOS_VRM`, no `estadosVrm.ts`) e grava-os como
`expressions.custom` no próprio ficheiro — ==o ensaio vira oficial sem perder o
que o Criador desenha no Expression Editor.==

Regras:
- Não toca nos presets do VRoid: só acrescenta `custom`.
- Os nomes levam o prefixo `Raven_` (ex.: `Raven_Foco`) para não colidirem.
- O chunk BIN e os restantes chunks ficam intactos; só o JSON é reescrito.
- Um morph inexistente no modelo é reportado, nunca inventado.

Funções puras e testáveis (`test_injetor_expressoes.py`).
"""

from __future__ import annotations

import json
import re
import struct
from pathlib import Path

MAGIC_GLTF = 0x46546C67
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942
PREFIXO = "Raven_"


# ── O VRM como contentor de chunks ──────────────────────────────────────────


def ler_vrm(caminho: Path) -> tuple[int, list[tuple[int, bytes]]]:
    """Lê o contentor: (versão, [(tipo, payload), ...])."""
    dados = Path(caminho).read_bytes()
    magic, versao, comprimento = struct.unpack_from("<III", dados, 0)
    if magic != MAGIC_GLTF:
        raise ValueError("não é um glTF/VRM (magic inválido)")
    if comprimento != len(dados):
        raise ValueError("comprimento do ficheiro não bate com o cabeçalho")
    chunks: list[tuple[int, bytes]] = []
    offset = 12
    while offset < comprimento:
        tamanho, tipo = struct.unpack_from("<II", dados, offset)
        inicio = offset + 8
        fim = inicio + tamanho
        if fim > comprimento:
            raise ValueError("chunk truncado")
        chunks.append((tipo, dados[inicio:fim]))
        offset = fim
    return versao, chunks


def escrever_vrm(caminho: Path, versao: int, chunks: list[tuple[int, bytes]]) -> None:
    """Reescreve o contentor, com o padding exigido por cada tipo de chunk."""
    corpo = bytearray()
    for tipo, payload in chunks:
        resto = len(payload) % 4
        if resto:
            recheio = b" " if tipo == CHUNK_JSON else b"\x00"
            payload = payload + recheio * (4 - resto)
        corpo += struct.pack("<II", len(payload), tipo)
        corpo += payload
    cabecalho = struct.pack("<III", MAGIC_GLTF, versao, 12 + len(corpo))
    Path(caminho).parent.mkdir(parents=True, exist_ok=True)
    Path(caminho).write_bytes(cabecalho + bytes(corpo))


def gltf_json(chunks: list[tuple[int, bytes]]) -> dict:
    for tipo, payload in chunks:
        if tipo == CHUNK_JSON:
            return json.loads(payload.decode("utf-8"))
    raise ValueError("VRM sem chunk JSON")


def substituir_json(chunks: list[tuple[int, bytes]], dados: dict) -> list[tuple[int, bytes]]:
    novo = json.dumps(dados, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    saida = []
    for tipo, payload in chunks:
        saida.append((tipo, novo if tipo == CHUNK_JSON else payload))
    return saida


# ── O modelo: onde vive cada morph ──────────────────────────────────────────


def mapa_morphs(dados: dict) -> dict[str, list[tuple[int, int]]]:
    """`nome do morph -> [(nó, índice)]`, atravessando todas as malhas."""
    malhas = dados.get("meshes") or []
    nomes_por_malha = {
        i: ((m.get("extras") or {}).get("targetNames") or []) for i, m in enumerate(malhas)
    }
    mapa: dict[str, list[tuple[int, int]]] = {}
    for indice_no, no in enumerate(dados.get("nodes") or []):
        indice_malha = no.get("mesh")
        if indice_malha is None:
            continue
        for indice, nome in enumerate(nomes_por_malha.get(indice_malha, [])):
            mapa.setdefault(nome, []).append((indice_no, indice))
    return mapa


def construir_custom(
    estados: dict[str, dict[str, float]],
    mapa: dict[str, list[tuple[int, int]]],
    prefixo: str = PREFIXO,
) -> tuple[dict[str, dict], list[str]]:
    """As expressões custom e a lista de morphs que o modelo não tem."""
    custom: dict[str, dict] = {}
    ausentes: set[str] = set()
    for nome, pesos in estados.items():
        binds = []
        for morph, peso in pesos.items():
            alvos = mapa.get(morph)
            if not alvos:
                ausentes.add(morph)
                continue
            for indice_no, indice in alvos:
                binds.append(
                    {
                        "node": indice_no,
                        "index": indice,
                        "weight": float(peso),
                    }
                )
        if binds:
            custom[f"{prefixo}{nome}"] = {"morphTargetBinds": binds}
    return custom, sorted(ausentes)


def injetar(
    entrada: Path,
    saida: Path,
    estados: dict[str, dict[str, float]],
    prefixo: str = PREFIXO,
) -> dict:
    """Lê o VRM, acrescenta as custom expressions e grava um novo ficheiro."""
    versao, chunks = ler_vrm(entrada)
    dados = gltf_json(chunks)
    extensao = (dados.get("extensions") or {}).get("VRMC_vrm")
    if not extensao:
        raise ValueError("VRM sem VRMC_vrm (é VRM 1.0?)")
    expressoes = extensao.setdefault("expressions", {})
    custom, ausentes = construir_custom(estados, mapa_morphs(dados), prefixo)
    expressoes["custom"] = custom
    escrever_vrm(saida, versao, substituir_json(chunks, dados))
    return {
        "entrada": str(entrada),
        "saida": str(saida),
        "expressoes": len(custom),
        "nomes": sorted(custom.keys()),
        "morphs_ausentes": ausentes,
    }


# ── A fonte: o ensaio no TypeScript ────────────────────────────────────────


def carregar_estados_do_ts(caminho: Path) -> dict[str, dict[str, float]]:
    """Lê `ESTADOS_VRM` do `estadosVrm.ts` sem executar TypeScript.

    O bloco é literal (`Nome: { Morph: 0.25, ... }`) e é validado a seguir:
    menos de 20 estados é sinal de que o ficheiro mudou de forma.
    """
    texto = Path(caminho).read_text(encoding="utf-8")
    corpo = re.search(r"ESTADOS_VRM\s*:\s*Record<[^>]+>\s*=\s*\{(.*?)\n\}", texto, re.S)
    if not corpo:
        raise ValueError("não encontrei o bloco ESTADOS_VRM")
    estados: dict[str, dict[str, float]] = {}
    for bloco in re.finditer(r"(\w+)\s*:\s*\{([^}]*)\}", corpo.group(1)):
        nome = bloco.group(1)
        pesos = {
            morph: float(peso)
            for morph, peso in re.findall(r"(\w+)\s*:\s*([0-9.]+)", bloco.group(2))
        }
        if pesos:
            estados[nome] = pesos
    if len(estados) < 20:
        raise ValueError(f"só {len(estados)} estados lidos — o bloco mudou de forma?")
    return estados


# ── O BANCO ÚNICO ──────────────────────────────────────────────────────────


def carregar_banco(caminho: Path) -> dict[str, dict[str, float]]:
    """Lê o banco `{estado: {morph: peso}}` — a única verdade das expressões."""
    bruto = json.loads(Path(caminho).read_text(encoding="utf-8-sig"))
    if not isinstance(bruto, dict):
        raise ValueError("o banco tem de ser um objeto {estado: {morph: peso}}")
    return {
        str(nome): {str(m): float(p) for m, p in pesos.items()}
        for nome, pesos in bruto.items()
        if isinstance(pesos, dict)
    }


def gravar_banco(caminho: Path, banco: dict[str, dict[str, float]]) -> None:
    """Grava o banco de forma legível (é a fonte, não um cache)."""
    Path(caminho).parent.mkdir(parents=True, exist_ok=True)
    Path(caminho).write_text(
        json.dumps(banco, ensure_ascii=False, indent="\t") + "\n",
        encoding="utf-8",
    )


def fundir_estados(
    base: dict[str, dict[str, float]],
    sobreposto: dict,
) -> dict[str, dict[str, float]]:
    """Funde o que o estúdio exporta por cima do ensaio, estado a estado."""
    if not isinstance(sobreposto, dict):
        raise ValueError("a sobreposição tem de ser um objeto {estado: {morph: peso}}")
    limpo: dict[str, dict[str, float]] = {}
    for nome, pesos in sobreposto.items():
        if not isinstance(pesos, dict):
            raise ValueError(f"estado {nome!r} sem objeto de pesos")
        limpo[str(nome)] = {str(m): float(p) for m, p in pesos.items()}
    return {**base, **limpo}


def main(argv: list[str] | None = None) -> int:
    import argparse

    parser = argparse.ArgumentParser(description="Injeta as expressões da Raven num VRM.")
    parser.add_argument("--entrada", required=True, help="VRM exportado do VRoid")
    parser.add_argument("--saida", required=True, help="VRM de destino")
    banco = Path(__file__).resolve().parent / "expressoes_raven.json"
    parser.add_argument(
        "--estados",
        default=str(
            banco
            if banco.exists()
            else Path(__file__).resolve().parent.parent
            / "consola"
            / "src"
            / "cara"
            / "avatar"
            / "estadosVrm.ts"
        ),
        help="o banco expressoes_raven.json (ou estadosVrm.ts / JSON {nome: {morph: peso}})",
    )
    parser.add_argument(
        "--sobrepor",
        default="",
        help="JSON {estado: {morph: peso}} para fundir por cima da fonte (o que o estúdio exporta)",
    )
    parser.add_argument("--prefixo", default=PREFIXO)
    args = parser.parse_args(argv)

    fonte = Path(args.estados)
    if fonte.suffix.lower() == ".json":
        estados = json.loads(fonte.read_text(encoding="utf-8-sig"))
    else:
        estados = carregar_estados_do_ts(fonte)

    if args.sobrepor:
        sobreposto = json.loads(Path(args.sobrepor).read_text(encoding="utf-8-sig"))
        estados = fundir_estados(estados, sobreposto)

    relatorio = injetar(Path(args.entrada), Path(args.saida), estados, args.prefixo)
    print(json.dumps(relatorio, ensure_ascii=False, indent=2))
    return 0 if not relatorio["morphs_ausentes"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
