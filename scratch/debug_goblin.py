#!/usr/bin/env python3
"""Debug das respostas do Goblin — confronto hub vs esperado.

Uso:
    python scratch/debug_goblin.py [pergunta ...] [--hub 8770] [--timeout 150]

O que faz, por ordem:
  1. Le o estado (GET /auditor/modelos): modelo configurado, catalogo e o
     ultimo resultado guardado no hub.
  2. Le a verdade do dia (GET /agenda?fonte=palacio): postadas/total e os IDs
     urgentes esperados.
  3. Pergunta ao Goblin (POST /auditor/perguntar) e sonda o job
     (POST /auditor/estado) com carimbo de tempo ate concluir.
  4. Confere: modelo devolvido vs configurado, resposta vs IDs esperados,
     classificacao do erro (cota / modelo / timeout / outro).

Codigos de saida: 0 = respondeu ok | 2 = job em erro | 3 = nao concluiu no
tempo de sondagem | 4 = ligacao ao hub falhou.

So biblioteca-padrao (urllib). Nao cria tarefas no Palacio: a pergunta vai
direta ao endpoint do auditor, sem passar pelo widget.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def chamar(metodo: str, url: str, corpo: dict | None = None, timeout: int = 30):
    dados = json.dumps(corpo).encode("utf-8") if corpo is not None else None
    cabecalhos = {"Content-Type": "application/json"} if dados else {}
    pedido = urllib.request.Request(url, data=dados, method=metodo, headers=cabecalhos)
    try:
        with urllib.request.urlopen(pedido, timeout=timeout) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as exc:
        texto = exc.read().decode("utf-8", "replace")
        try:
            return exc.code, json.loads(texto)
        except ValueError:
            return exc.code, {"erro_http": texto[:400]}
    except Exception as exc:  # noqa: BLE001 - o debug tem de dizer o que falhou
        return 0, {"falha_ligacao": f"{type(exc).__name__}: {exc}"}


def main() -> int:
    parser = argparse.ArgumentParser(description="Confirma as respostas do Goblin contra o hub.")
    parser.add_argument("pergunta", nargs="*", help="texto da pergunta (omissao: 'oi')")
    parser.add_argument("--hub", type=int, default=8770, help="porta do hub (omissao: 8770)")
    parser.add_argument("--timeout", type=int, default=150, help="segundos max. de sondagem do job")
    parser.add_argument("--poll", type=int, default=2, help="intervalo entre sondagens (s)")
    args = parser.parse_args()

    pergunta = " ".join(args.pergunta).strip() or "oi"
    base = f"http://127.0.0.1:{args.hub}/api/atendimento"
    inicio = time.monotonic()

    def t() -> str:
        return f"+{time.monotonic() - inicio:6.1f}s"

    print(f"== Debug do Goblin (hub :{args.hub}) ==")
    print(f"pergunta: {pergunta!r}")
    print()

    # 1) Estado guardado no hub (sem gastar chamadas ao modelo).
    cod, modelos = chamar("GET", f"{base}/auditor/modelos", timeout=60)
    if cod != 200 or not modelos.get("ok"):
        print(f"[{t()}] FALHA DE LIGACAO em /auditor/modelos (HTTP {cod}): {modelos}")
        return 4
    configurado = modelos.get("atual") or ""
    ultimo = modelos.get("ultimo") or {}
    print(f"[{t()}] catalogo: {len(modelos.get('modelos') or [])} modelos; configurado: {configurado}")
    if ultimo:
        print(
            f"[{t()}] ultimo guardado: estado={ultimo.get('estado')} "
            f"modelo={ultimo.get('modelo')} quando={ultimo.get('quando')}"
            + (f" erro={ultimo.get('erro')}" if ultimo.get("erro") else "")
        )
    else:
        print(f"[{t()}] ultimo guardado: (nenhum)")

    # 2) Verdade do dia, para confrontar a resposta.
    cod, agenda = chamar("GET", f"{base}/agenda?fonte=palacio", timeout=30)
    auditoria = agenda.get("auditoria") or {}
    ids_esperados = [str(u.get("id")) for u in auditoria.get("urgentes") or []]
    print(
        f"[{t()}] auditoria: {auditoria.get('postadas')}/{auditoria.get('total')} postadas; "
        f"urgentes={[f'#{i}' for i in ids_esperados]}; "
        f"futuras sem foto={len(auditoria.get('futuras_sem_foto') or [])}"
    )
    print()

    # 3) Pergunta e sondagem do job.
    cod, criado = chamar("POST", f"{base}/auditor/perguntar", {"mensagem": pergunta}, timeout=20)
    job_id = criado.get("id") or ""
    if cod != 200 or not job_id:
        print(f"[{t()}] FALHA ao criar o job (HTTP {cod}): {criado}")
        return 4
    print(f"[{t()}] job {job_id} criado; a sondar de {args.poll} em {args.poll}s (ate {args.timeout}s)…")

    ultimo_estado = ""
    final: dict = {}
    while time.monotonic() - inicio < args.timeout:
        time.sleep(args.poll)
        cod, est = chamar("POST", f"{base}/auditor/estado", {"id": job_id}, timeout=20)
        estado = est.get("estado") or ""
        if estado != ultimo_estado:
            print(f"[{t()}] estado={estado}" + (f" erro={est.get('erro')}" if est.get("erro") else ""))
            ultimo_estado = estado
        if estado in ("ok", "erro"):
            final = est
            break
    print()

    if not final:
        print(f"[{t()}] VEREDICTO: nao concluiu em {args.timeout}s (ultimo estado: {ultimo_estado or '?'})")
        return 3

    # 4) Confronto final.
    devolvido = final.get("modelo") or ""
    print("== Confronto ==")
    print(f"estado:      {final.get('estado')}")
    print(f"duracao:     {time.monotonic() - inicio:.1f}s")
    print(f"configurado: {configurado}")
    print(f"devolvido:   {devolvido}  ({'bate certo' if devolvido == configurado else 'DIFERE do configurado'})")
    if final.get("estado") == "ok":
        resposta = final.get("resposta") or ""
        print(f"resposta:    {resposta!r}")
        for pid in ids_esperados:
            presente = f"#{pid}" in resposta
            print(f"  urgente #{pid} mencionado na resposta: {'sim' if presente else 'NAO'}")
        return 0

    erro = final.get("erro") or "erro desconhecido"
    print(f"erro:        {erro}")
    if "limite/cota" in erro:
        tipo = "COTA/LIMITE do provider"
    elif "modelo indisponivel" in erro:
        tipo = "MODELO indisponivel"
    elif "demorou" in erro:
        tipo = "TIMEOUT (nao concluiu a tempo)"
    else:
        tipo = "OUTRO"
    print(f"classificacao: {tipo}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
