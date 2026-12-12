#!/usr/bin/env python3
"""Prepara o dataset SFT do GoblinXX a partir do corpus colhido.

Le goblin/corpus-goblinxx.jsonl (+ validacao) e o compilado (via api.py),
e escreve exemplos chat enxutos:
  {"blocos": [...], "pergunta": ..., "resposta": ..., "categoria": ..., "fonte": ...}
Os blocos sao as chaves de _WIDGET_BLOCOS que _widget_contexto(pergunta)
selecionaria em corrida real; o treino expande system = nucleo + esses
blocos a partir do compilado, sem repetir o texto em cada linha.
So biblioteca-padrao.
"""
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

sys.path.insert(0, r"C:\Users\marcu\Raven\04 - Estacao\visor")
from atendimento import api  # noqa: E402

RAIZ = Path(r"C:\Users\marcu\Raven")
PASTA = RAIZ / "04 - Estacao" / "visor" / "atendimento" / "goblin"
ENTRADAS = {
    "treino": PASTA / "corpus-goblinxx.jsonl",
    "validacao": PASTA / "corpus-goblinxx-validacao.jsonl",
}
SAIDAS = {
    "treino": PASTA / "treino-goblinxx.jsonl",
    "validacao": PASTA / "treino-goblinxx-validacao.jsonl",
}


def blocos_de(pergunta: str) -> list[str]:
    ctx = api._widget_contexto(pergunta)
    return [k for k, v in api._WIDGET_BLOCOS.items() if v.strip() and v.strip() in ctx]


def main() -> int:
    for nome, caminho in ENTRADAS.items():
        itens = [json.loads(l) for l in caminho.read_text(encoding="utf-8").splitlines() if l.strip()]
        saida = SAIDAS[nome]
        com_bloco = 0
        with open(saida, "w", encoding="utf-8") as f:
            for item in itens:
                blocos = blocos_de(item["pergunta"])
                if blocos:
                    com_bloco += 1
                f.write(json.dumps({
                    "blocos": blocos,
                    "pergunta": item["pergunta"],
                    "resposta": item["resposta"],
                    "categoria": item.get("categoria", ""),
                    "fonte": item.get("fonte", ""),
                }, ensure_ascii=False) + "\n")
        print(f"{nome}: {len(itens)} exemplos -> {saida.name} ({com_bloco} com bloco selecionado)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
