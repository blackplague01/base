#!/usr/bin/env python3
"""Ciclo do FAQ avancado (200 por abas) ao Goblin, com concorrencia limitada.

Uso: python scratch/ciclo_faq.py [--workers 4] [--por-categoria 5] [--pular 5]
Le FAQ-AVANCADO-200.md, seleciona uma fatia por categoria e corre cada
pergunta contra o hub. Escreve JSONL; a avaliacao e feita a posteriori.
"""
import argparse
import json
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

FAQ = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\goblin\FAQ-AVANCADO-200.md")
BASE = "http://127.0.0.1:8770/api/atendimento"
lock = threading.Lock()


def chamar(metodo, url, corpo=None, timeout=20):
    dados = json.dumps(corpo).encode("utf-8") if corpo is not None else None
    cab = {"Content-Type": "application/json"} if dados else {}
    req = urllib.request.Request(url, data=dados, method=metodo, headers=cab)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as e:
        txt = e.read().decode("utf-8", "replace")
        try:
            return e.code, json.loads(txt)
        except ValueError:
            return e.code, {"erro_http": txt[:200]}
    except Exception as e:  # noqa: BLE001
        return 0, {"falha": f"{type(e).__name__}: {e}"}


def selecionar(por_categoria: int, pular: int):
    cats: dict[str, list[str]] = {}
    atual = "?"
    for linha in FAQ.read_text(encoding="utf-8").splitlines():
        if linha.startswith("## "):
            atual = linha[3:].strip()
            cats.setdefault(atual, [])
        elif re.match(r"^\d+\. \[A[12]\] ", linha):
            q = re.sub(r"^\d+\. \[A[12]\] ", "", linha).strip()
            cats[atual].append(q)
    out = []
    for cat, perguntas in cats.items():
        out.extend((cat, q) for q in perguntas[pular:pular + por_categoria])
    return out


def correr(item):
    n, (cat, q) = item
    t0 = time.monotonic()
    cod, criado = chamar("POST", f"{BASE}/auditor/perguntar", {"mensagem": q}, timeout=20)
    job = criado.get("id") or ""
    if cod != 200 or not job:
        return {"n": n, "categoria": cat, "pergunta": q, "estado": "sem_job",
                "duracao": round(time.monotonic() - t0, 1), "resposta": "", "erro": str(criado)[:200]}
    while time.monotonic() - t0 < 110:
        time.sleep(2)
        cod, est = chamar("POST", f"{BASE}/auditor/estado", {"id": job}, timeout=20)
        estado = est.get("estado") or ""
        if estado in ("ok", "erro"):
            return {"n": n, "categoria": cat, "pergunta": q, "estado": estado,
                    "duracao": round(time.monotonic() - t0, 1),
                    "resposta": est.get("resposta") or "", "erro": est.get("erro") or "",
                    "modelo": est.get("modelo") or ""}
    return {"n": n, "categoria": cat, "pergunta": q, "estado": "timeout_poll",
            "duracao": round(time.monotonic() - t0, 1), "resposta": "", "erro": "nao concluiu em 110s"}


def main() -> int:
    ap = argparse.ArgumentParser(description="Ciclo FAQ avancado ao Goblin.")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--por-categoria", type=int, default=5)
    ap.add_argument("--pular", type=int, default=5)
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\ciclofaq_resultados.jsonl")
    args = ap.parse_args()

    itens = selecionar(args.por_categoria, args.pular)
    print(f"selecionadas {len(itens)} perguntas (workers={args.workers}, a partir do item {args.pular + 1}/categoria)")
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos = 0
    with ThreadPoolExecutor(max_workers=args.workers) as ex, open(saida, "w", encoding="utf-8") as f:
        futuros = {ex.submit(correr, (i + 1, item)): i + 1 for i, item in enumerate(itens)}
        for fut in as_completed(futuros):
            r = fut.result()
            with lock:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
                f.flush()
            feitos += 1
            print(f"[{feitos}/{len(itens)}] #{r['n']} {r['estado']} {r['duracao']}s")
    print(f"resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
