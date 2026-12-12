#!/usr/bin/env python3
"""Ciclo Professora Raven — 1000 tiros ao Goblin (foco Atendimento).

Uso:
    python scratch/ciclo_professora_1000.py [--workers 2] [--timeout 95]
        [--limite N] [--saida PATH] [--retomar]

- Le o banco PERGUNTAS-1000.md (10 categorias, 1000 perguntas B1/B2).
- Corre contra o hub (POST /auditor/perguntar + sondagem /auditor/estado)
  com concorrencia limitada (2 workers por omissao: o provider e lento).
- Demora = ERRO: sondagem com teto (--timeout, omissao 95s); o que nao
  concluir nesse teto fica registado como estado=erro_timeout (conta erro).
- Grava JSONL retomavel (append): cada linha pergunta/resposta/estado/
  duracao/modelo/categoria. Com --retomar, salta os numeros ja no ficheiro.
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


def banco():
    cats: dict[str, list[str]] = {}
    atual = "?"
    for linha in BANCO.read_text(encoding="utf-8").splitlines():
        if linha.startswith("## "):
            atual = linha[3:].strip()
            cats.setdefault(atual, [])
        elif re.match(r"^\d+\. \[B[12]\] ", linha):
            q = re.sub(r"^\d+\. \[B[12]\] ", "", linha).strip()
            cats[atual].append(q)
    itens = []
    n = 0
    for cat, perguntas in cats.items():
        for q in perguntas:
            n += 1
            itens.append((n, cat, q))
    return itens


def correr(item, teto):
    n, cat, q = item
    t0 = time.monotonic()
    cod, criado = chamar("POST", f"{BASE}/auditor/perguntar", {"mensagem": q}, timeout=20)
    job = criado.get("id") or ""
    if cod != 200 or not job:
        return {"n": n, "categoria": cat, "pergunta": q, "estado": "erro_sem_job",
                "duracao": round(time.monotonic() - t0, 1), "resposta": "",
                "erro": str(criado)[:300], "modelo": ""}
    ultimo = ""
    while time.monotonic() - t0 < teto:
        time.sleep(2)
        cod, est = chamar("POST", f"{BASE}/auditor/estado", {"id": job}, timeout=20)
        ultimo = est.get("estado") or ultimo
        if ultimo in ("ok", "erro"):
            return {"n": n, "categoria": cat, "pergunta": q, "estado": ultimo,
                    "duracao": round(time.monotonic() - t0, 1),
                    "resposta": est.get("resposta") or "", "erro": est.get("erro") or "",
                    "modelo": est.get("modelo") or ""}
    return {"n": n, "categoria": cat, "pergunta": q, "estado": "erro_timeout",
            "duracao": round(time.monotonic() - t0, 1), "resposta": "",
            "erro": f"demorou >{teto}s (job {job} abandonado)", "modelo": ""}


def main() -> int:
    ap = argparse.ArgumentParser(description="Ciclo Professora Raven — 1000 tiros ao Goblin.")
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--timeout", type=int, default=95, help="teto por tiro em s (demora = erro)")
    ap.add_argument("--limite", type=int, default=0, help="so os primeiros N (0 = todos)")
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\professora1000_resultados.jsonl")
    ap.add_argument("--retomar", action="store_true", help="salta numeros ja no JSONL")
    args = ap.parse_args()

    itens = banco()
    if args.limite:
        itens = itens[: args.limite]
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos_nums = set()
    if args.retomar and saida.is_file():
        for linha in saida.read_text(encoding="utf-8").splitlines():
            try:
                feitos_nums.add(json.loads(linha).get("n"))
            except ValueError:
                pass
        itens = [it for it in itens if it[0] not in feitos_nums]
        print(f"retomando: {len(feitos_nums)} ja feitos, faltam {len(itens)}")
    print(f"a correr {len(itens)} tiros (workers={args.workers}, teto={args.timeout}s)")
    feitos = 0
    ok = 0
    modo = "a" if args.retomar else "w"
    with ThreadPoolExecutor(max_workers=args.workers) as ex, open(saida, modo, encoding="utf-8") as f:
        futuros = {ex.submit(correr, it, args.timeout): it[0] for it in itens}
        for fut in as_completed(futuros):
            r = fut.result()
            with lock:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
                f.flush()
            feitos += 1
            if r["estado"] == "ok":
                ok += 1
            print(f"[{feitos}/{len(itens)}] #{r['n']} {r['estado']} {r['duracao']}s ({r['categoria'][:28]}) ok={ok}", flush=True)
    print(f"fim: {feitos} tiros, {ok} ok. resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
