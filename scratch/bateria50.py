#!/usr/bin/env python3
"""Bateria de 50 perguntas do tutorial da aba Hoje (FAQ-HOJE.md) ao Goblin.

Uso: python scratch/bateria50.py [--workers 4] [--saida PATH]
Le as perguntas numeradas da secção 'Bateria de 50 perguntas' do FAQ-HOJE.md,
corre-as contra o hub (perguntar/estado, 4 em paralelo) e grava JSONL.
A avaliacao acerto/erro e serie e feita a posteriori sobre o JSONL.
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

FAQ = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\goblin\FAQ-HOJE.md")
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


def perguntas():
    dentro = False
    out = []
    for linha in FAQ.read_text(encoding="utf-8").splitlines():
        if linha.startswith("## Bateria de 50 perguntas"):
            dentro = True
            continue
        if dentro:
            m = re.match(r"^(\d+)\.\s+(.*)$", linha)
            if m:
                out.append((int(m.group(1)), m.group(2).strip()))
    return out


def correr(item):
    n, q = item
    t0 = time.monotonic()
    cod, criado = chamar("POST", f"{BASE}/auditor/perguntar", {"mensagem": q}, timeout=20)
    job = criado.get("id") or ""
    if cod != 200 or not job:
        return {"n": n, "pergunta": q, "estado": "sem_job", "duracao": round(time.monotonic() - t0, 1),
                "resposta": "", "erro": str(criado)[:200]}
    ultimo = ""
    while time.monotonic() - t0 < 110:
        time.sleep(2)
        cod, est = chamar("POST", f"{BASE}/auditor/estado", {"id": job}, timeout=20)
        ultimo = est.get("estado") or ultimo
        if ultimo in ("ok", "erro"):
            return {"n": n, "pergunta": q, "estado": ultimo, "duracao": round(time.monotonic() - t0, 1),
                    "resposta": est.get("resposta") or "", "erro": est.get("erro") or "",
                    "modelo": est.get("modelo") or ""}
    return {"n": n, "pergunta": q, "estado": "timeout_poll", "duracao": round(time.monotonic() - t0, 1),
            "resposta": "", "erro": "nao concluiu em 110s"}


def main() -> int:
    ap = argparse.ArgumentParser(description="Bateria de 50 perguntas (FAQ Hoje) ao Goblin.")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\bateria50_resultados.jsonl")
    args = ap.parse_args()

    itens = perguntas()
    print(f"selecionadas {len(itens)} perguntas (workers={args.workers})")
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos = 0
    with ThreadPoolExecutor(max_workers=args.workers) as ex, open(saida, "w", encoding="utf-8") as f:
        futuros = {ex.submit(correr, item): item[0] for item in itens}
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
