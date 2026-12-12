#!/usr/bin/env python3
"""Levanta as respostas da reconferencia dos 55 para avaliacao de conteudo.

Imprime, por numero: pergunta, resposta (completa, ate 1200 chars) e sinais
de avaliacao rapida: e emergencia do pulso? contem nao consta? contem #IDs?
So biblioteca-padrao.
"""
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

JSONL = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora_reconferencia55.jsonl")

linhas = [json.loads(l) for l in JSONL.read_text(encoding="utf-8").splitlines() if l.strip()]
linhas.sort(key=lambda r: r["n"])
print(f"registos: {len(linhas)}")
for r in linhas:
    resp = r.get("resposta") or ""
    sinais = []
    if "emergencia do pulso" in resp.lower():
        sinais.append("EMERGENCIA-PULSO")
    if "nao consta" in resp.lower():
        sinais.append("NAO-CONSTA")
    if r["estado"] != "ok":
        sinais.append(f"ESTADO={r['estado']}")
    print(f"\n#{r['n']} [{r['estado']}] {r['duracao']}s | {' '.join(sinais)}")
    print(f"P: {r['pergunta']}")
    print(f"R: {resp[:1200] if resp else '(sem resposta) erro=' + (r.get('erro') or '')[:200]}")
