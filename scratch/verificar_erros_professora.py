#!/usr/bin/env python3
"""Confere individualmente cada nao-ok do ciclo Professora: latencia ou conteudo?"""
import collections
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

JSONL = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora1000_resultados.jsonl")

linhas = [json.loads(l) for l in JSONL.read_text(encoding="utf-8").splitlines() if l.strip()]
nao_ok = [r for r in linhas if r["estado"] != "ok"]

def tipo(r):
    e = (r.get("erro") or "").lower()
    if "demorou" in e:
        return "LATENCIA (timeout do hub/poll)"
    if r["estado"] == "erro_timeout":
        return "LATENCIA (poll > teto)"
    return "OUTRO/CONTEUDO"

c = collections.Counter(tipo(r) for r in nao_ok)
print("classificacao dos nao-ok:")
for k, v in c.items():
    print(f"  {k}: {v}")

print()
print("nao-ok que NAO sao latencia (exigem ensino):")
outros = [r for r in nao_ok if tipo(r) == "OUTRO/CONTEUDO"]
if not outros:
    print("  (nenhum)")
for r in outros:
    print(f"  #{r['n']} [{r['estado']}] {r['pergunta'][:100]} | E: {(r.get('erro') or '')[:160]}")

print()
print("todos os nao-ok (latencia), por estado:")
for r in sorted(nao_ok, key=lambda x: x["n"]):
    print(f"  #{r['n']} [{r['estado']}] {r['duracao']}s | {r['pergunta'][:90]}")

# Vocabulario: varredura rapida das respostas ok por termos proibidos/placeholder.
proibidos = ["placeholder", "lorem", "como uma ia", "não tenho acesso", "nao tenho acesso",
             "como modelo de linguagem", "sou apenas", "não posso ajudar", "nao posso ajudar"]
ok = [r for r in linhas if r["estado"] == "ok"]
hits = []
for r in ok:
    txt = (r.get("resposta") or "").lower()
    for p in proibidos:
        if p in txt:
            hits.append((r["n"], p))
print()
print(f"varredura de vocabulario nas {len(ok)} respostas ok: {len(hits)} ocorrencias de termos proibidos")
for n, p in hits[:20]:
    print(f"  #{n}: termo '{p}'")
