#!/usr/bin/env python3
"""Ciclo de 100 perguntas ao Goblin (amostra estratificada do PERGUNTAS-1000).

Uso: python scratch/ciclo_100.py [--workers 4] [--por-categoria 10] [--saida PATH]

- Le o banco em visor/atendimento/goblin/PERGUNTAS-1000.md e seleciona as
  primeiras N perguntas de cada categoria (padrao 10 x 10 = 100).
- Corre-as contra o hub (POST /auditor/perguntar + sondagem /auditor/estado)
  com concorrencia limitada; cada corrida tem teto de 110 s de sondagem.
- Escreve um JSONL com pergunta/resposta/estado/duracao por linha e imprime
  so o progresso. A avaliacao (acerto/erro e serie) e humana, a posteriori.
So biblioteca-padrao.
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

BANCO = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\goblin\PERGUNTAS-1000.md")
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


def selecionar(por_categoria: int, pular: int = 0):
    cats: dict[str, list[str]] = {}
    atual = "?"
    for linha in BANCO.read_text(encoding="utf-8").splitlines():
        if linha.startswith("## "):
            atual = linha[3:].strip()
            cats.setdefault(atual, [])
        elif re.match(r"^\d+\. \[B[12]\] ", linha):
            q = re.sub(r"^\d+\. \[B[12]\] ", "", linha).strip()
            cats[atual].append(q)
    escolhidas = []
    for cat, perguntas in cats.items():
        for q in perguntas[pular:pular + por_categoria]:
            escolhidas.append((cat, q))
    return escolhidas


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
    ap = argparse.ArgumentParser(description="Ciclo de 100 perguntas ao Goblin (estratificado).")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--por-categoria", type=int, default=10)
    ap.add_argument("--pular", type=int, default=0, help="quantas por categoria saltar (ex.: 10 = ciclo 2)")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\ciclo100_resultados.jsonl")
    args = ap.parse_args()

    itens = selecionar(args.por_categoria, args.pular)
    print(f"selecionadas {len(itens)} perguntas (workers={args.workers})")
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
