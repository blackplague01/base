#!/usr/bin/env python3
"""Colhe o corpus do GoblinXX a partir dos JSONL dos ciclos aprovados.

So entram respostas estado=ok que NAO sao fallback (resposta de emergencia
do pulso nao e fala do modelo). Dedup por pergunta+resposta. Split
deterministico por hash da pergunta: ~10% validacao (so perguntas, para
avaliar sem treinar nelas). Saidas em goblin/corpus-goblinxx.jsonl e
goblin/corpus-goblinxx-validacao.jsonl. So biblioteca-padrao.
"""
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

TEMP = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode")
RAIZ = Path(r"C:\Users\marcu\Raven")
SAIDAS = {
    "treino": RAIZ / "04 - Estacao" / "visor" / "atendimento" / "goblin" / "corpus-goblinxx.jsonl",
    "validacao": RAIZ / "04 - Estacao" / "visor" / "atendimento" / "goblin" / "corpus-goblinxx-validacao.jsonl",
}
FONTES = [
    "professora1000_resultados.jsonl",
    "evolucao500.jsonl",
    "boas_praticas_100.jsonl",
    "pulso100.jsonl",
    "probabilidade_50.jsonl",
    "aula_vocabulario_30.jsonl",
    "sabor20.jsonl",
    "jornada_soberana.jsonl",
    "conversa_formal_palco.jsonl",
    "jogo_teatro_resultados.jsonl",
    "ciclo100_c_resultados.jsonl",
]
NAO_FALA_DO_MODELO = (
    "Resposta de emergencia do pulso",
    "Do meu pulso (batida",
)


def util(r: dict) -> bool:
    resp = (r.get("resposta") or "").strip()
    if r.get("estado") != "ok" or not resp:
        return False
    return not any(resp.startswith(p) for p in NAO_FALA_DO_MODELO)


def main() -> int:
    vistos: set[tuple[str, str]] = set()
    por_fonte = Counter()
    treino: list[dict] = []
    validacao: list[dict] = []
    for nome in FONTES:
        caminho = TEMP / nome
        if not caminho.is_file():
            print(f"ausente: {nome}")
            continue
        fonte = nome.replace("_resultados.jsonl", "").replace(".jsonl", "")
        n_fonte = 0
        for linha in caminho.read_text(encoding="utf-8").splitlines():
            if not linha.strip():
                continue
            try:
                r = json.loads(linha)
            except ValueError:
                continue
            if not util(r):
                continue
            pergunta = " ".join(str(r.get("pergunta") or r.get("tarefa") or r.get("oferta") or "").split())
            resposta = " ".join(str(r.get("resposta") or "").split())
            # Para ciclos formais em cadeia, a pergunta util e a tarefa final
            # apos o ultimo marcador de turno.
            for marcador in ("\nRaven:", "\nProfessora Raven:"):
                if marcador in pergunta:
                    pergunta = pergunta.rsplit(marcador, 1)[-1].strip()
            chave = (pergunta.lower(), resposta.lower())
            if not pergunta or chave in vistos:
                continue
            vistos.add(chave)
            item = {
                "pergunta": pergunta,
                "resposta": resposta,
                "categoria": str(r.get("categoria") or r.get("tema") or fonte),
                "fonte": fonte,
            }
            h = int(hashlib.sha256(pergunta.lower().encode("utf-8")).hexdigest()[:8], 16)
            (validacao if h % 10 == 0 else treino).append(item)
            n_fonte += 1
        por_fonte[fonte] = n_fonte
        print(f"{fonte}: {n_fonte} pares uteis")

    treino.sort(key=lambda x: (x["categoria"], x["pergunta"]))
    validacao.sort(key=lambda x: (x["categoria"], x["pergunta"]))
    for destino, itens in ((SAIDAS["treino"], treino), (SAIDAS["validacao"], validacao)):
        with open(destino, "w", encoding="utf-8") as f:
            for item in itens:
                f.write(json.dumps(item, ensure_ascii=False) + "\n")
        print(f"{destino.name}: {len(itens)} pares")
    print("por fonte:", dict(por_fonte))
    return 0


if __name__ == "__main__":
    sys.exit(main())
