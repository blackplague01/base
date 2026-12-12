#!/usr/bin/env python3
"""Ronda leve ao Goblin: fatia pequena, retomavel, append-only.

Uso: python scratch/ciclo_leve.py [--workers 2] [--por-categoria 3] [--pular 30]
     [--saida PATH]

Diferenca para ciclo_100.py: NAO apaga a saida. Linhas ja feitas (por n)
ficam e sao saltadas, por isso uma interrupcao nunca perde trabalho.
Reutiliza selecionar()/correr() de ciclo_100.py (mesmo formato de saida).
So biblioteca-padrao.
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


def main() -> int:
    ap = argparse.ArgumentParser(description="Ronda leve (retomavel) ao Goblin.")
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--por-categoria", type=int, default=3)
    ap.add_argument("--pular", type=int, default=30)
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\ciclo100_d_resultados.jsonl")
    args = ap.parse_args()

    itens = mod.selecionar(args.por_categoria, args.pular)
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos: set[int] = set()
    if saida.exists():
        for linha in saida.read_text(encoding="utf-8").splitlines():
            if linha.strip():
                try:
                    feitos.add(json.loads(linha)["n"])
                except (ValueError, KeyError):
                    pass
    faltam = [(i + 1, item) for i, item in enumerate(itens) if (i + 1) not in feitos]
    print(f"total={len(itens)} feitos={len(feitos)} faltam={len(faltam)} workers={args.workers}", flush=True)
    concluidos = 0
    with ThreadPoolExecutor(max_workers=args.workers) as ex, open(saida, "a", encoding="utf-8") as f:
        futuros = {ex.submit(mod.correr, item): item[0] for item in faltam}
        for fut in as_completed(futuros):
            r = fut.result()
            with mod.lock:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
                f.flush()
            concluidos += 1
            print(f"[{concluidos}/{len(faltam)}] #{r['n']} {r['estado']} {r['duracao']}s", flush=True)
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
