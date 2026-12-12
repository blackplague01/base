#!/usr/bin/env python3
"""Ciclo-pulso de 100 consultas de destilacao ao Goblin (10 temas x 10 intencoes).

Uso: python scratch/ciclo_pulso_100.py [--workers 4] [--saida PATH]
Lanca as 100 corridas ao hub (paralelo), escreve JSONL append por conclusao
e imprime progresso por linha (para acompanhar como pulso a partir de log).
Timeout/erro de corrida fica registado no JSONL (conta como ERRO na triagem).
So biblioteca-padrao (reutiliza correr() de ciclo_100.py).
"""
import argparse
import importlib.util
import json
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

spec = importlib.util.spec_from_file_location("ciclo_100", Path(__file__).with_name("ciclo_100.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

TEMAS = {
    "Arranque e portas": "o arranque unico acender_raven.bat, a ordem consola-hub-agente e as portas da casa",
    "Quem e quem": "quem aprova, quem executa, quem posta/agenda e quem vigia nesta casa",
    "Ponte e chamados": "a ponte 8776, o canal de chamados e como se fecha um chamado",
    "Consola e Admin": "a consola Raven, o Admin, a Saude e o rosto VRM",
    "Palco e matrizes": "o Palco, as pilhas, as matrizes e a composicao final ligada ao #ID",
    "Agenda e sessoes": "a agenda de sessoes, a semana, a capacidade do dia e a sessao de hoje",
    "Clientes e financeiro": "as fichas de clientes, os saldos e o dinheiro a receber",
    "Widget": "o widget do Goblin na Hoje e na Dia, o som, o /oi e o /clear",
    "Seguranca e verdade": "segredos e tokens fora do git, medir da fonte fresca e nunca inventar factos",
    "Fluxo e placar": "o fluxo do cliente ate ao tatuei, o dono da vez e o placar",
}

INTENCOES = [
    "define com as tuas palavras",
    "resume em uma frase",
    "aplica ao caso do dia (#31, #55 ou um chamado)",
    "compara o antes e o depois",
    "aponta o risco principal",
    "propoe um teste simples de verificacao",
    "explica como se fosses mostrar ao Marcus",
    "corrige o erro mais comum sobre isto",
    "decide entre as opcoes e justifica",
    "fecha declarando o criterio de pronto",
]


def gerar() -> list[tuple[str, str]]:
    itens: list[tuple[str, str]] = []
    for cat, tema in TEMAS.items():
        for intencao in INTENCOES:
            itens.append((cat, f"Goblin, {intencao.rstrip('.')}: {tema}?"))
    return itens


def main() -> int:
    ap = argparse.ArgumentParser(description="Ciclo-pulso de 100 consultas de destilacao.")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\pulso100.jsonl")
    args = ap.parse_args()

    itens = gerar()
    assert len(itens) == 100, len(itens)
    print(f"selecionadas {len(itens)} consultas (workers={args.workers})", flush=True)
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos = 0
    with ThreadPoolExecutor(max_workers=args.workers) as ex, open(saida, "w", encoding="utf-8") as f:
        futuros = {ex.submit(mod.correr, (i + 1, item)): i + 1 for i, item in enumerate(itens)}
        for fut in as_completed(futuros):
            r = fut.result()
            with mod.lock:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
                f.flush()
            feitos += 1
            print(f"[{feitos}/100] #{r['n']} {r['estado']} {r['duracao']}s", flush=True)
    print(f"resultados: {saida}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
