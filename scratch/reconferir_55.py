#!/usr/bin/env python3
"""Reconferencia dos 55 inconclusivos: 1 worker, um a um, teto generoso.

Le os nao-ok do JSONL principal e relanca cada pergunta sozinha contra o
hub (POST /auditor/perguntar + sondagem /auditor/estado), sem concorrencia.
Grava JSONL proprio (retomavel). So biblioteca-padrao.
"""
import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = "http://127.0.0.1:8770/api/atendimento"
FONTE = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora1000_resultados.jsonl")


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


def correr(n, cat, q, teto):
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
    ap = argparse.ArgumentParser(description="Reconferencia dos 55 inconclusivos (1 a 1).")
    ap.add_argument("--timeout", type=int, default=150)
    ap.add_argument("--saida", default=r"C:\Users\marcu\AppData\Local\Temp\opencode\professora_reconferencia55.jsonl")
    args = ap.parse_args()

    linhas = [json.loads(l) for l in FONTE.read_text(encoding="utf-8").splitlines() if l.strip()]
    nao_ok = sorted([r for r in linhas if r["estado"] != "ok"], key=lambda x: x["n"])
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos = set()
    if saida.is_file():
        for l in saida.read_text(encoding="utf-8").splitlines():
            try:
                feitos.add(json.loads(l).get("n"))
            except ValueError:
                pass
    pendentes = [r for r in nao_ok if r["n"] not in feitos]
    print(f"reconferencia: {len(pendentes)} pendentes de {len(nao_ok)} (teto {args.timeout}s, 1 worker)")
    ok = 0
    with open(saida, "a", encoding="utf-8") as f:
        for i, r in enumerate(pendentes, 1):
            res = correr(r["n"], r["categoria"], r["pergunta"], args.timeout)
            f.write(json.dumps(res, ensure_ascii=False) + "\n")
            f.flush()
            if res["estado"] == "ok":
                ok += 1
            print(f"[{i}/{len(pendentes)}] #{res['n']} {res['estado']} {res['duracao']}s ok={ok}", flush=True)
    print(f"fim: {ok}/{len(pendentes)} ok. resultados: {saida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
