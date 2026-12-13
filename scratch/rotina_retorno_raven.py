#!/usr/bin/env python3
"""Rotina de retorno da Raven quando o sino toca (@Raven pendente no pulso).

Ordem (definida pelo Marcus):
1. Consultar o Git: pushes novos? (fetch + pontas HEAD/origin/main/mirror)
2. Verificar os chamados abertos (para a Raven primeiro).
3. Ler as invocacoes pendentes do sino e responder no fio quando aplicavel.
4. Marcar as @Raven como lidas (--marcar-lidas) — o Goblin fica a saber
   pelo segmento SINO @AGENTES do retrato/pulso que ela retornou (quando/nota).
5. Comecar o trabalho possivel dos chamados dentro das fronteiras
   (sem aprovacao do Marcus nao ha escrita externa automatica).

Uso:
  python scratch/rotina_retorno_raven.py            # so leitura (dry-run)
  python scratch/rotina_retorno_raven.py --marcar-lidas
So biblioteca-padrao; token do painel lido de visor/rede.json sem o mostrar.
"""
import json
import subprocess
import sys
import urllib.request
from collections import Counter
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

RAIZ = Path(r"C:\Users\marcu\Raven")
VISOR = RAIZ / "04 - Estacao" / "visor"
BASE = "http://127.0.0.1:8770/api/atendimento"
HEADERS: dict[str, str] = {}
try:
    tok = str(json.loads((VISOR / "rede.json").read_text(encoding="utf-8")).get("atendimento_token") or "").strip()
    if tok:
        HEADERS["X-Panel-Token"] = tok
except (OSError, ValueError):
    pass


def git(*args: str, timeout: int = 60) -> str:
    try:
        r = subprocess.run(["git", "-C", str(RAIZ), *args], capture_output=True, text=True, timeout=timeout)
        return (r.stdout or "").strip()
    except Exception as exc:
        return f"(git indisponivel: {exc})"


def chamar(caminho: str, payload: dict | None = None):
    if payload is None:
        req = urllib.request.Request(BASE + caminho, headers=HEADERS)
    else:
        req = urllib.request.Request(
            BASE + caminho,
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers={**HEADERS, "Content-Type": "application/json"},
            method="POST",
        )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def passo_titulo(texto: str) -> None:
    print(f"\n=== {texto} ===")


def main() -> int:
    marcar = "--marcar-lidas" in sys.argv
    passo_titulo("1. GIT — pushes novos?")
    git("fetch", "origin", "main", "mirror-2026-12-12")
    for ref in ("HEAD", "origin/main", "origin/mirror-2026-12-12"):
        print(f"- {ref}: {git('log', '-1', '--format=%h %ad %s', '--date=format:%d/%m %H:%M', ref) or 'nao consta'}")
    base = git("merge-base", "HEAD", "origin/main")
    if base:
        print(f"- HEAD vs origin/main (ahead/behind): {git('rev-list', '--left-right', '--count', 'HEAD...origin/main')}")
    else:
        print("- HEAD vs origin/main: sem ancestral comum (linhagens separadas; nao somar)")

    passo_titulo("2. CHAMADOS abertos (Raven primeiro)")
    try:
        canal = json.loads((VISOR / "canal_chamados_mercurio.json").read_text(encoding="utf-8"))
        msgs = canal.get("mensagens") or []
        abertos = [m for m in msgs if not m.get("resolvido")]
        por_para = Counter(str(m.get("para") or "-") for m in abertos)
        print(f"- total {len(msgs)} mensagens; abertos {len(abertos)} por {dict(por_para)}")
        for m in [x for x in abertos if str(x.get("para")) == "Raven"][:10]:
            print(f"  - {m.get('quando')} | {m.get('id')} | {str(m.get('assunto') or '')[:90]}")
    except (OSError, ValueError) as exc:
        print(f"- canal indisponivel: {exc}")

    passo_titulo("3. SINO — invocacoes pendentes")
    inv = chamar("/auditor/invocacoes?estado=pendente")
    pendentes = inv.get("invocacoes") or []
    print(f"- pendentes por agente: {inv.get('pendentes')}")
    print(f"- ultimo retorno registado: {inv.get('ultimo_retorno')}")
    da_raven = [i for i in pendentes if str(i.get("citado")) == "Raven"]
    for item in da_raven:
        print(f"  - @Raven {item.get('quando')} | {item.get('id')} | {str(item.get('trecho') or '')[:120]}")

    passo_titulo("3b. PATCHES (propostos / aplicados por conferir)")
    try:
        patches = chamar("/auditor/patches")
        cont = patches.get("contagens") or {}
        print(f"- contagens: {cont}")
        for p in (patches.get("patches") or [])[-6:]:
            print(f"  - {p.get('id')} [{p.get('estado')}] alvo={p.get('alvo')} | {str(p.get('frase') or '')[:100]}")
        print("- Aplicado nao conferido volta como invocacao @Raven (origem patch-aplicado); confirmar com POST /auditor/patch/conferir apos conferir.")
    except Exception as exc:
        print(f"- patches indisponiveis: {exc}")

    passo_titulo("4. PULSO + LACUNAS")
    try:
        pulso = chamar("/auditor/pulso")
        sino = (pulso.get("segmentos") or {}).get("SINO @AGENTES") or pulso.get("diff") or ""
        print(f"- pulso #{pulso.get('batidas')} a_correr={pulso.get('a_correr')}")
        print(f"- SINO no retrato: {str(sino)[:300]}")
        lac = chamar("/auditor/lacunas")
        print(f"- lacunas {len(lac.get('lacunas') or [])} | correcoes {len(lac.get('correcoes') or [])} no hub")
    except Exception as exc:
        print(f"- hub indisponivel neste passo: {exc}")

    if marcar and da_raven:
        passo_titulo("5. MARCAR LIDAS (@Raven) + retorno visivel ao Goblin")
        for item in da_raven:
            r = chamar("/auditor/invocacoes/marcar", {"id": item.get("id"), "estado": "lido", "nota": "rotina de retorno da Raven executada"})
            print(f"- marcada {item.get('id')}: {r.get('invocacao', {}).get('estado')}")
        inv2 = chamar("/auditor/invocacoes?estado=pendente")
        print(f"- pendentes apos rotina: {inv2.get('pendentes')}")
        print(f"- ultimo retorno: {inv2.get('ultimo_retorno')}")
        print("- O Goblin ve isto no segmento SINO @AGENTES do retrato na proxima batida.")
        print("6. TRABALHO: comecar pelos chamados @Raven lidos acima, dentro das fronteiras (sem aval do Marcus nao ha escrita externa).")
    elif marcar:
        print("\n- Nenhuma invocacao @Raven pendente para marcar.")
    else:
        print("\n(dry-run: corre com --marcar-lidas para registar o retorno)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
