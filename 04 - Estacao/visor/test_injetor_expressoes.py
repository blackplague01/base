"""Provas do injetor de expressões — contentor, mapa e injeção (2026-10-27)."""

from __future__ import annotations

import json
import struct
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import injetor_expressoes as inj  # noqa: E402

TS = Path(__file__).resolve().parent.parent / "consola" / "src" / "cara" / "avatar" / "estadosVrm.ts"


def vrm_sintetico(
    morphs: list[str] | None = None,
) -> dict:
    """Um VRM mínimo; por omissão, só três morphs (para provar os ausentes)."""
    return {
        "asset": {"version": "2.0"},
        "meshes": [
            {
                "name": "Face",
                "extras": {
                    "targetNames": morphs or ["Fcl_MTH_A", "Fcl_MTH_Fun", "Fcl_EYE_Joy"]
                },
            }
        ],
        "nodes": [{"mesh": 0, "name": "FaceNode"}],
        "extensions": {
            "VRMC_vrm": {
                "specVersion": "1.0",
                "expressions": {"preset": {"happy": {"morphTargetBinds": []}}},
            }
        },
    }


def escrever_bruto(caminho: Path, dados: dict, binario: bytes) -> None:
    js = json.dumps(dados, ensure_ascii=False).encode("utf-8")
    resto = len(js) % 4
    if resto:
        js += b" " * (4 - resto)
    rb = len(binario) % 4
    if rb:
        binario = binario + b"\x00" * (4 - rb)
    corpo = struct.pack("<II", len(js), inj.CHUNK_JSON) + js
    corpo += struct.pack("<II", len(binario), inj.CHUNK_BIN) + binario
    cabecalho = struct.pack("<III", inj.MAGIC_GLTF, 2, 12 + len(corpo))
    caminho.write_bytes(cabecalho + corpo)


def main() -> None:
    # ── a fonte: o ensaio tem 24 estados ──────────────────────────────────
    estados = inj.carregar_estados_do_ts(TS)
    assert len(estados) == 24, len(estados)
    assert estados["Foco"] == {"Fcl_EYE_Natural": 0.25}, estados["Foco"]
    assert estados["Tristeza"]["Fcl_BRW_Sorrow"] == 0.40, estados["Tristeza"]

    # ── sobreposição: o estúdio manda num estado, o resto fica ────────────
    fundido = inj.fundir_estados(estados, {"Foco": {"Fcl_MTH_Fun": 0.7}})
    assert len(fundido) == 24, len(fundido)
    assert fundido["Foco"] == {"Fcl_MTH_Fun": 0.7}, fundido["Foco"]
    assert fundido["Tristeza"] == estados["Tristeza"], "a sobreposição apagou outro estado"
    try:
        inj.fundir_estados(estados, ["nao", "e", "objeto"])
        raise AssertionError("devia recusar uma lista")
    except ValueError:
        pass

    # ── mapa de morphs: atravessa malhas e nós ────────────────────────────
    mapa = inj.mapa_morphs(vrm_sintetico())
    assert mapa["Fcl_MTH_A"] == [(0, 0)], mapa["Fcl_MTH_A"]
    assert mapa["Fcl_EYE_Joy"] == [(0, 2)], mapa["Fcl_EYE_Joy"]

    # ── custom: prefixo, binds e ausentes reportados ──────────────────────
    custom, ausentes = inj.construir_custom(
        {"Foco": {"Fcl_MTH_A": 0.5, "Fcl_NAO_EXISTE": 1.0}},
        mapa,
    )
    assert list(custom) == ["Raven_Foco"], custom
    assert custom["Raven_Foco"]["morphTargetBinds"] == [
        {"node": 0, "index": 0, "weight": 0.5}
    ], custom["Raven_Foco"]
    assert ausentes == ["Fcl_NAO_EXISTE"], ausentes

    with tempfile.TemporaryDirectory() as tmp:
        entrada = Path(tmp) / "entrada.vrm"
        saida = Path(tmp) / "saida.vrm"
        binario = b"\x01\x02\x03\x04\x05\x06\x07\x08"
        usados = sorted({m for pesos in estados.values() for m in pesos})
        escrever_bruto(entrada, vrm_sintetico(usados), binario)

        # ── contentor: lê e escreve sem perder o BIN ──────────────────────
        versao, chunks = inj.ler_vrm(entrada)
        assert versao == 2, versao
        assert [t for t, _ in chunks] == [inj.CHUNK_JSON, inj.CHUNK_BIN], chunks
        assert chunks[1][1] == binario, chunks[1][1]

        # ── injetar: acrescenta custom e preserva o resto ─────────────────
        rel = inj.injetar(entrada, saida, estados)
        assert rel["expressoes"] == 24, rel["expressoes"]
        assert rel["morphs_ausentes"] == [], rel["morphs_ausentes"]
        assert "Raven_Foco" in rel["nomes"], rel["nomes"][:3]
        assert "Raven_Corvo" in rel["nomes"], rel["nomes"][-3:]

        versao2, chunks2 = inj.ler_vrm(saida)
        assert versao2 == 2, versao2
        assert chunks2[1][1] == binario, "o BIN mudou"
        dados = inj.gltf_json(chunks2)
        exp = dados["extensions"]["VRMC_vrm"]["expressions"]
        assert "happy" in exp["preset"], "os presets do VRoid não podem desaparecer"
        assert len(exp["custom"]) == 24, len(exp["custom"])
        assert exp["custom"]["Raven_Foco"]["morphTargetBinds"], exp["custom"]["Raven_Foco"]

        # ── idempotência: injetar duas vezes dá o mesmo mapa ──────────────
        saida2 = Path(tmp) / "saida2.vrm"
        inj.injetar(saida, saida2, estados)
        _, chunks3 = inj.ler_vrm(saida2)
        exp3 = inj.gltf_json(chunks3)["extensions"]["VRMC_vrm"]["expressions"]
        assert exp3["custom"] == exp["custom"], "a segunda injeção alterou as expressões"

    print("OK — injetor de expressoes (25 verificacoes)")


if __name__ == "__main__":
    main()
