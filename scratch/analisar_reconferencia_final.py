#!/usr/bin/env python3
"""Resume a reconferencia dos 55 por #n unico (ultimo registo vence)."""
import collections
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

p = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora_reconferencia55.jsonl")
rows = [json.loads(x) for x in p.read_text(encoding="utf-8").splitlines() if x.strip()]
latest = {}
for r in rows:
    latest[r["n"]] = r
vals = list(latest.values())
print(f"linhas={len(rows)} unicos={len(vals)}")

def classe(r):
    resp = (r.get("resposta") or "").lower()
    if "resposta de emergencia do pulso" in resp:
        return "emergencia_pulso"
    if "do meu pulso" in resp and "sem provider" in resp:
        return "consulta_previa_pulso"
    if r.get("estado") == "ok":
        return "provider_ou_texto"
    return f"outro_{r.get('estado')}"

c = collections.Counter(classe(r) for r in vals)
print("classes:", dict(c))
print("estados:", dict(collections.Counter(r.get("estado") for r in vals)))
for r in sorted(vals, key=lambda x: x["n"]):
    if classe(r) != "emergencia_pulso":
        print(f"#{r['n']} [{classe(r)}] {r.get('estado')} {r.get('duracao')}s erro={(r.get('erro') or '')[:120]} resp={(r.get('resposta') or '')[:180].replace(chr(10),' ')}")
print("emergencia_total:", c.get("emergencia_pulso", 0))
