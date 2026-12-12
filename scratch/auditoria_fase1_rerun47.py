#!/usr/bin/env python3
"""AUDIT Fase 1, Parte 1: rerun um a um dos 47 nao-provedores dos 55.

Le a reconferencia anterior, mantem os 55 por #n unico e exclui os que ja
responderam pelo provider real. Relanca os restantes, sequencialmente,
contra o hub atual. Classifica cada saida como provider_text,
previa_pulso, emergencia_pulso ou sem_resposta. Retomavel por JSONL.
So biblioteca-padrao.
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
FONTE = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora_reconferencia55.jsonl")
SAIDA_PADRAO = r"C:\Users\marcu\AppData\Local\Temp\opencode\auditoria_fase1_rerun47.jsonl"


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


def classificar(estado, resposta):
    resp = (resposta or "").lower()
    if estado != "ok":
        return "sem_resposta"
    if "resposta de emergencia do pulso" in resp:
        return "emergencia_pulso"
    if "do meu pulso" in resp and "sem provider" in resp:
        return "previa_pulso"
    return "provider_text"


PROVADOS_BASELINE = {944, 945, 950, 960, 995, 996, 999, 1000}


def pendentes(modelo_atual):
    rows = [json.loads(x) for x in FONTE.read_text(encoding="utf-8").splitlines() if x.strip()]
    latest = {}
    for r in rows:
        latest[r["n"]] = r
    # Baseline auditada: os 8 acima responderam pelo provider (modelo Muse).
    # Nao voltar a inclui-los so porque o modelo configurado mudou entretanto.
    provados = set(PROVADOS_BASELINE)
    itens = [r for n, r in sorted(latest.items()) if n not in provados]
    return itens, provados


def correr(item, teto, modelo_conf):
    n, cat, q = item["n"], item["categoria"], item["pergunta"]
    t0 = time.monotonic()
    cod, criado = chamar("POST", f"{BASE}/auditor/perguntar", {"mensagem": q}, timeout=20)
    job = criado.get("id") or ""
    if cod != 200 or not job:
        return {
            "n": n, "categoria": cat, "pergunta": q, "estado": "sem_job",
            "classe": "sem_resposta", "duracao": round(time.monotonic() - t0, 1),
            "resposta": "", "erro": str(criado)[:300], "modelo": "",
            "modelo_configurado": modelo_conf,
        }
    ultimo = ""
    falhas_seguidas = 0
    while time.monotonic() - t0 < teto:
        time.sleep(2)
        cod, est = chamar("POST", f"{BASE}/auditor/estado", {"id": job}, timeout=20)
        texto_erro = str(est.get("erro_http") or est.get("falha") or "")
        if "trabalho nao encontrado" in texto_erro:
            return {
                "n": n, "categoria": cat, "pergunta": q, "estado": "job_perdido",
                "classe": "sem_resposta", "duracao": round(time.monotonic() - t0, 1),
                "resposta": "", "erro": f"job {job} perdido (hub reiniciou?)",
                "modelo": "", "modelo_configurado": modelo_conf,
            }
        if cod != 200 or not est.get("estado"):
            falhas_seguidas += 1
            if falhas_seguidas >= 5:
                break
            continue
        falhas_seguidas = 0
        ultimo = est.get("estado") or ultimo
        if ultimo in ("ok", "erro"):
            resp = est.get("resposta") or ""
            return {
                "n": n, "categoria": cat, "pergunta": q, "estado": ultimo,
                "classe": classificar(ultimo, resp),
                "duracao": round(time.monotonic() - t0, 1),
                "resposta": resp, "erro": est.get("erro") or "",
                "modelo": est.get("modelo") or "", "modelo_configurado": modelo_conf,
            }
    return {
        "n": n, "categoria": cat, "pergunta": q, "estado": "erro_timeout",
        "classe": "sem_resposta", "duracao": round(time.monotonic() - t0, 1),
        "resposta": "", "erro": f"demorou >{teto}s (job {job} abandonado)",
        "modelo": "", "modelo_configurado": modelo_conf,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="AUDIT Fase 1: rerun um a um dos 47 nao-provedores.")
    ap.add_argument("--timeout", type=int, default=150)
    ap.add_argument("--limite", type=int, default=0)
    ap.add_argument("--saida", default=SAIDA_PADRAO)
    args = ap.parse_args()

    cod, modelos = chamar("GET", f"{BASE}/auditor/modelos", timeout=60)
    modelo_conf = modelos.get("atual") or ""
    itens, provados = pendentes(modelo_conf)
    saida = Path(args.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    feitos = set()
    if saida.is_file():
        for linha in saida.read_text(encoding="utf-8").splitlines():
            try:
                feitos.add(json.loads(linha).get("n"))
            except ValueError:
                pass
    pend = [r for r in itens if r["n"] not in feitos]
    if args.limite:
        pend = pend[: args.limite]
    print(
        f"modelo={modelo_conf} provados_provider={sorted(provados)} "
        f"nao_provedores={len(itens)} pendentes={len(pend)} teto={args.timeout}s",
        flush=True,
    )
    cont = {}
    with open(saida, "a", encoding="utf-8") as f:
        for i, item in enumerate(pend, 1):
            r = correr(item, args.timeout, modelo_conf)
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
            f.flush()
            cont[r["classe"]] = cont.get(r["classe"], 0) + 1
            print(
                f"[{i}/{len(pend)}] #{r['n']} {r['classe']} {r['estado']} {r['duracao']}s "
                f"modelo={r.get('modelo') or '-'} cont={cont}",
                flush=True,
            )
    print(f"fim: {cont} resultados: {saida}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
