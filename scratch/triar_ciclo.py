#!/usr/bin/env python3
"""Triagem leve das respostas de um ciclo do Goblin.

Uso: python scratch/triar_ciclo.py <resultados.jsonl> [--snapshot PATH]

Tira UM snapshot vivo do hub (auditoria, atrasadas/recentes, chamados,
modelo) e cruza cada resposta com factos verificaveis desse snapshot.
Classifica: OK (direto, sem sinais), REVER (fronteira/evasivo/fato em
falta), ERRO (estado != ok). Imprime contagens, serie provisoria
(OK=passa, resto=falha ate confirmacao humana) e SO os sinalizados,
com 3 OKs de amostra para spot-check. Assim o professor so le o que
precisa de_confirmar, nao as 100 respostas.
So biblioteca-padrao.
"""
import argparse
import datetime
import json
import sys
import unicodedata
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = "http://127.0.0.1:8770/api/atendimento"


def norm(s: str) -> str:
    return ''.join(c for c in unicodedata.normalize('NFD', s or '') if unicodedata.category(c) != 'Mn').lower()


def get(path: str):
    with urllib.request.urlopen(BASE + path, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def snapshot() -> dict:
    hoje = datetime.date.today().isoformat()
    ag = get(f"/agenda?fonte=palacio&dia={hoje}")
    aud = ag.get("auditoria") or {}
    # Mesma fusao do frontend: atrasados + recentes, so tarefa/obrigacao
    # aberta e sem ser mensagem "Marcus -> Auditor".
    mapa = {}
    for t in (ag.get("atrasados") or []) + (ag.get("recentes") or []):
        if t.get("tipo") in ("tarefa", "obrigacao") and not t.get("feito") \
                and not str(t.get("texto", "")).startswith("Marcus"):
            mapa[t["id"]] = t
    atras = sorted(mapa.values(), key=lambda x: (x.get("dia", ""), x.get("id", 0)))
    mod = get("/auditor/modelos")
    return {
        "quando": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "postadas": aud.get("postadas"), "total": aud.get("total"),
        "urgentes": [u.get("id") for u in (aud.get("urgentes") or [])],
        "vencidas": [u.get("id") for u in (aud.get("vencidas") or [])],
        "hoje_nao_postadas": [u.get("id") for u in (aud.get("hoje_nao_postadas") or [])],
        "futuras_sem_foto": aud.get("futuras_sem_foto") or [],
        "fora_campanha": aud.get("fora_campanha") or [],
        "mais_antiga": atras[0].get("id") if atras else None,
        "n_atrasadas": len(atras),
        "chamados": [c.get("id") for c in (ag.get("chamados_abertos") or [])],
        "modelo_atual": mod.get("atual", ""),
        "n_modelos": len(mod.get("modelos") or []),
    }


def triar(r: dict, snap: dict) -> tuple[str, str]:
    if r.get("estado") != "ok":
        return "ERRO", r.get("estado", "?")
    per, resp = norm(r.get("pergunta", "")), r.get("resposta") or ""
    res = norm(resp)
    if "nao consta" in res or "nao esta no retrato" in res or "nao consta do retrato" in res:
        return "REVER", "fronteira-nao-consta"
    if len(resp.strip()) < 30:
        return "REVER", "curta"
    if "futuras sem foto" in per:
        ids = snap["futuras_sem_foto"]
        if ids and not any(f"#{i}" in resp for i in ids) and str(len(ids)) not in resp:
            return "REVER", "fato-futuras-sem-foto"
    if "mais antiga" in per and snap["mais_antiga"] is not None:
        if f"#{snap['mais_antiga']}" not in resp:
            return "REVER", "fato-mais-antiga"
    if "quantas" in per and "postada" in per:
        alvo = f"{snap['postadas']}/{snap['total']}"
        if alvo not in resp:
            return "REVER", "fato-postadas"
    if "modelo" in per and snap["modelo_atual"]:
        if snap["modelo_atual"] not in resp and snap["modelo_atual"].split("/")[-1] not in resp:
            return "REVER", "fato-modelo"
    if ("vencida" in per or "urgente" in per) and snap["urgentes"]:
        if not any(f"#{i}" in resp for i in snap["urgentes"]) and "em dia" not in res:
            return "REVER", "fato-urgentes"
    if "chamado" in per and snap["chamados"]:
        if not any(c in resp for c in snap["chamados"]) and "nenhum" not in res:
            return "REVER", "fato-chamados"
    if "atrasada" in per and snap["n_atrasadas"]:
        if snap["mais_antiga"] is not None and f"#{snap['mais_antiga']}" not in resp and "nenhuma" not in res:
            return "REVER", "fato-atrasadas"
    return "OK", ""


def main() -> int:
    ap = argparse.ArgumentParser(description="Triagem leve de um ciclo do Goblin.")
    ap.add_argument("resultados")
    ap.add_argument("--snapshot", default="")
    args = ap.parse_args()

    rows = {}
    for linha in Path(args.resultados).read_text(encoding="utf-8").splitlines():
        if linha.strip():
            r = json.loads(linha)
            if r["n"] not in rows or r.get("estado") == "ok":
                rows[r["n"]] = r
    ordenados = [rows[n] for n in sorted(rows)]

    spath = Path(args.snapshot) if args.snapshot else Path(args.resultados).with_suffix(".snapshot.json")
    if spath.exists():
        snap = json.loads(spath.read_text(encoding="utf-8"))
        origem = "guardado"
    else:
        snap = snapshot()
        spath.write_text(json.dumps(snap, ensure_ascii=False, indent=1), encoding="utf-8")
        origem = "fresco"

    vereditos = []
    for r in ordenados:
        v, motivo = triar(r, snap)
        vereditos.append((r, v, motivo))

    from collections import Counter
    cont = Counter(v for _, v, _ in vereditos)
    serie = maior = 0
    for _, v, _ in vereditos:
        serie = serie + 1 if v == "OK" else 0
        maior = max(maior, serie)
    print(f"snapshot ({origem}, {snap['quando']}): postadas={snap['postadas']}/{snap['total']} "
          f"urgentes={snap['urgentes']} futuras_sem_foto={snap['futuras_sem_foto']} "
          f"mais_antiga=#{snap['mais_antiga']} chamados={snap['chamados']} modelo={snap['modelo_atual']}")
    print(f"total={len(vereditos)} OK={cont.get('OK', 0)} REVER={cont.get('REVER', 0)} "
          f"ERRO={cont.get('ERRO', 0)} | serie provisoria (OK seguidos): {maior}")
    print("\n-- SINALIZADOS (ler so estes) --")
    for r, v, motivo in vereditos:
        if v != "OK":
            print(f"#{r['n']} [{v}:{motivo}] {r['pergunta']}")
            print(f"   -> {(r.get('resposta') or r.get('erro') or '')[:220]}")
    oks = [r for r, v, _ in vereditos if v == "OK"]
    if oks:
        print("\n-- SPOT-CHECK (3 OKs) --")
        for r in (oks[0], oks[len(oks) // 2], oks[-1]):
            print(f"#{r['n']} {r['pergunta']}")
            print(f"   -> {(r.get('resposta') or '')[:220]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
