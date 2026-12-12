#!/usr/bin/env python3
"""Jogo de teatro (Viola Spolin) em cadeia com o Goblin: 10 rondas.

A Raven (este script) faz uma OFERTA por ronda («Sim, e...») e o Goblin
continua a mesma cena. Como o Goblin nao tem memoria entre corridas, cada
pergunta leva as REGRAS + a transcricao acumulada do dialogo.
Uso: python scratch/jogo_teatro_goblin.py [--saida PATH]
Escreve JSONL {ronda, oferta, resposta, estado, duracao} por ronda.
So biblioteca-padrao (reutiliza chamar() de ciclo_100.py).
"""
import argparse
import importlib.util
import json
import sys
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

spec = importlib.util.spec_from_file_location("ciclo_100", Path(__file__).with_name("ciclo_100.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

REGRAS = """JOGO DE TEATRO com a Raven (10 rondas em cadeia, jogos teatrais de Viola Spolin).
QUEM: tu, Goblin vigia do Palacio, e eu, Raven. O QUE: a ronda do anoitecer. ONDE: o portal da aba Hoje.
Regras: 1) SIM, E... aceita cada oferta minha e acrescenta-lhe algo; nunca negues nem reinicies a cena. 2) Mantem QUEM/O QUE/ONDE do inicio ao fim. 3) Fala pouco e natural (2-4 frases), voz de vigia, sem despejar listas. 4) Podes inventar elementos DA CENA (faz de conta dentro do jogo); mas facto real do Palacio (IDs, datas, saldos, estados) so do retrato — nunca inventes um ID nem uma data real. 5) Termina cada resposta passando a vez a Raven, com uma pergunta ou oferta curta."""

OFERTAS = [
    "Porto-me ao portal com uma lanterna de papel mineral acesa. A porta da Hoje range.",
    "Um vento de papel traz uma folha solta que pousa nos teus pes de vigia.",
    "A folha e o #31 — a Story 09/12 Frame 4 — Aviso Curitiba. O vento quer leva-la outra vez.",
    "Pela ponte chega um chamado cantarolando — e o Mercurio a bater o cartao da tarde.",
    "A coruja do #55 pousa no portal, de olho na data de hoje.",
    "Comeca uma chuva de borracha que apaga as datas do quadro — so no faz de conta do jogo.",
    "O relogio do portal marca sessenta segundos e toca o sinal cavernoso.",
    "Da Gaveta Fria do Macbunto escorrega um bilhete sem remetente.",
    "Um cliente sem data bate a porta — o Pablo, de saldo 500. Pede sombra antes de entrar.",
    "Quebro a quarta parede: o jogo acaba aqui. Despede-te da cena e volta a vigia, numa frase de vigia.",
]


def correr(pergunta: str, teto: float = 150.0) -> dict:
    t0 = time.monotonic()
    cod, criado = mod.chamar("POST", f"{mod.BASE}/auditor/perguntar", {"mensagem": pergunta}, timeout=20)
    job = criado.get("id") or ""
    if cod != 200 or not job:
        return {"estado": "sem_job", "resposta": "", "erro": str(criado)[:200], "duracao": round(time.monotonic() - t0, 1)}
    while time.monotonic() - t0 < teto:
        time.sleep(2)
        cod, est = mod.chamar("POST", f"{mod.BASE}/auditor/estado", {"id": job}, timeout=20)
        if est.get("estado") in ("ok", "erro"):
            return {"estado": est.get("estado"), "resposta": est.get("resposta") or "",
                    "erro": est.get("erro") or "", "duracao": round(time.monotonic() - t0, 1)}
    return {"estado": "timeout_poll", "resposta": "", "erro": "nao concluiu", "duracao": round(time.monotonic() - t0, 1)}


def main() -> int:
    ap = argparse.ArgumentParser(description="Jogo de teatro em cadeia (10 rondas) com o Goblin.")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\jogo_teatro_resultados.jsonl")
    args = ap.parse_args()
    saida = Path(args.saida)
    dialogo: list[str] = []
    with open(saida, "w", encoding="utf-8") as f:
        for i, oferta in enumerate(OFERTAS, 1):
            transcricao = "\n".join(dialogo) if dialogo else "(cena ainda vazia — abre tu a cena a partir da oferta)"
            pergunta = f"{REGRAS}\n\nDialogo ate agora:\n{transcricao}\n\nRaven: {oferta}\nGoblin, continua a cena:"
            r = correr(pergunta)
            f.write(json.dumps({"ronda": i, "oferta": oferta, **r}, ensure_ascii=False) + "\n")
            f.flush()
            resp = r.get("resposta") or f"(falhou: {r.get('erro')})"
            dialogo.append(f"Raven: {oferta}\nGoblin: {resp}")
            print(f"[ronda {i}/10] {r['estado']} {r['duracao']}s\n  Goblin: {resp[:300]}\n", flush=True)
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
