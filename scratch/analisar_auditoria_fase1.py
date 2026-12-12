#!/usr/bin/env python3
"""Analisa a auditoria Fase 1: baseline (8 provider) + rerun47."""
import collections
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora_reconferencia55.jsonl")
RERUN = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\auditoria_fase1_rerun47.jsonl")
PROVADOS = {944, 945, 950, 960, 995, 996, 999, 1000}


def ultimos(caminho):
    if not caminho.is_file():
        return {}
    out = {}
    for linha in caminho.read_text(encoding="utf-8").splitlines():
        if linha.strip():
            r = json.loads(linha)
            out[r["n"]] = r
    return out


def classe_base(r):
    if r["n"] in PROVADOS:
        return "provider_baseline"
    return "nao_provedor"


def main() -> int:
    base = ultimos(BASE)
    rerun = ultimos(RERUN)
    cont = collections.Counter()
    por_modelo = collections.Counter()
    detalhes = []
    for n in sorted(base):
        if n in PROVADOS:
            cont["provider_baseline"] += 1
            por_modelo[base[n].get("modelo") or "?"] += 1
            detalhes.append((n, "provider_baseline", base[n]))
        elif n in rerun:
            r = rerun[n]
            c = r.get("classe") or "sem_resposta"
            cont[c] += 1
            if c == "provider_text":
                por_modelo[r.get("modelo") or "?"] += 1
            detalhes.append((n, c, r))
        else:
            cont["nao_executado"] += 1
            detalhes.append((n, "nao_executado", base[n]))
    print("contagem_final:", dict(cont))
    print("modelos_provider:", dict(por_modelo))
    print(f"total={len(base)} rerun_registos={len(rerun)}")
    print("\n--- provider_text (conhecimento real) ---")
    for n, c, r in detalhes:
        if c in ("provider_text", "provider_baseline"):
            print(f"#{n} [{c}] {r.get('modelo')} {r.get('duracao')}s | {r.get('pergunta')}")
            print(f"  {(r.get('resposta') or '')[:500].replace(chr(10), ' ')}")
    print("\n--- nao_provider ---")
    for n, c, r in detalhes:
        if c not in ("provider_text", "provider_baseline"):
            print(f"#{n} [{c}] {r.get('estado')} {r.get('duracao')}s | {r.get('pergunta')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
