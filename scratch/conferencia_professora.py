#!/usr/bin/env python3
"""Conferencia final do ciclo Professora Raven (1000 tiros).

Le o JSONL de resultados e imprime:
- totais por estado (ok / erro / erro_timeout / outros)
- por categoria: ok, erro, timeout, total
- duracao media/min/max global e por categoria
- lista completa dos nao-ok com numero, categoria, duracao, pergunta e erro
So biblioteca-padrao.
"""
import collections
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

JSONL = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora1000_resultados.jsonl")


def main() -> int:
    linhas = [json.loads(l) for l in JSONL.read_text(encoding="utf-8").splitlines() if l.strip()]
    print(f"total registos: {len(linhas)}")
    c = collections.Counter(r["estado"] for r in linhas)
    print("estados:", dict(c))
    ok = c.get("ok", 0)
    print(f"ok: {ok}/{len(linhas)} ({ok / len(linhas) * 100:.1f}%)")
    durs = [r["duracao"] for r in linhas]
    print(f"duracao: media={sum(durs)/len(durs):.1f}s min={min(durs):.1f}s max={max(durs):.1f}s")

    cats = collections.OrderedDict()
    for r in linhas:
        cat = r["categoria"]
        cats.setdefault(cat, {"ok": 0, "erro": 0, "erro_timeout": 0, "outros": 0, "total": 0, "durs": []})
        e = cats[cat]
        e["total"] += 1
        e["durs"].append(r["duracao"])
        if r["estado"] == "ok":
            e["ok"] += 1
        elif r["estado"] == "erro":
            e["erro"] += 1
        elif r["estado"] == "erro_timeout":
            e["erro_timeout"] += 1
        else:
            e["outros"] += 1

    print()
    print("POR CATEGORIA (ok / erro / timeout / total / media s):")
    for cat, e in cats.items():
        media = sum(e["durs"]) / len(e["durs"])
        pct = e["ok"] / e["total"] * 100 if e["total"] else 0
        print(f"  {cat}: {e['ok']} ok ({pct:.1f}%) | {e['erro']} erro | {e['erro_timeout']} timeout | {e['total']} total | {media:.1f}s")
        if e["outros"]:
            print(f"    outros estados: {e['outros']}")

    print()
    print("NAO-OK INDIVIDUAIS (para conferencia nos dados do Goblin):")
    nao_ok = [r for r in linhas if r["estado"] != "ok"]
    nao_ok.sort(key=lambda r: r["n"])
    for r in nao_ok:
        erro = (r.get("erro") or "")[:160].replace("\n", " ")
        print(f"  #{r['n']} [{r['estado']}] {r['duracao']}s | {r['categoria'][:40]} | P: {r['pergunta'][:110]} | E: {erro}")
    print(f"\ntotal nao-ok: {len(nao_ok)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
