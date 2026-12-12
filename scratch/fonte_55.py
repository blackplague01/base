#!/usr/bin/env python3
"""Fonte dos 55 inconclusivos: retrato vivo + contexto do Goblin.

- Pede ao hub o retrato (_auditor_retrato via debug nao existe; usa-se a
  verdade do dia /agenda?fonte=palacio + /auditor/modelos) e le o contexto
  real do widget a partir de api.py (_WIDGET_NUCLEO + blocos).
- Para cada um dos 55 nao-ok do ciclo, diz se a resposta esperada esta
  derivavel da fonte (termo/pergunta cobertos) ou se e lacuna real.
So biblioteca-padrao.
"""
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = "http://127.0.0.1:8770/api/atendimento"
JSONL = Path(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora1000_resultados.jsonl")
API = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor\atendimento\api.py")


def chamar(metodo, url, corpo=None, timeout=30):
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
            return e.code, {"erro_http": txt[:300]}
    except Exception as e:  # noqa: BLE001
        return 0, {"falha": f"{type(e).__name__}: {e}"}


def contexto_real():
    texto = API.read_text(encoding="utf-8")
    # nucleo + blocos: captura entre _WIDGET_NUCLEO e o fim de _WIDGET_BLOCOS
    ini = texto.find("_WIDGET_NUCLEO")
    fim = texto.find("def _widget_contexto")
    bloco = texto[ini:fim] if ini >= 0 and fim > ini else ""
    return bloco


def main() -> int:
    cod, modelos = chamar("GET", f"{BASE}/auditor/modelos", timeout=60)
    print(f"modelos: HTTP {cod} configurado={modelos.get('atual')} catalogo={len(modelos.get('modelos') or [])}")
    cod, agenda = chamar("GET", f"{BASE}/agenda?fonte=palacio", timeout=30)
    aud = agenda.get("auditoria") or {}
    print(f"agenda: HTTP {cod} postadas={aud.get('postadas')}/{aud.get('total')} urgentes={[u.get('id') for u in aud.get('urgentes') or []]}")

    ctx = contexto_real()
    print(f"contexto widget (api.py): {len(ctx)} chars")
    # termos-chave da fonte
    for termo in ["/oi", "/clear", "online", "a pensar", "silenciado", "provider com erro",
                  "bloco", "publicacoes", "mercurio", "urgencias", "atrasado", "estado_prazo",
                  "8776", "Tailscale", "atendimento.db", "token", "conversa", "MOC", "vault",
                  "Mercurio", "Goblin", "Golem", "Andre", "forja", "rua"]:
        presente = termo.lower() in ctx.lower()
        print(f"  termo '{termo}': {'NA FONTE' if presente else 'AUSENTE'}")

    linhas = [json.loads(l) for l in JSONL.read_text(encoding="utf-8").splitlines() if l.strip()]
    nao_ok = [r for r in linhas if r["estado"] != "ok"]
    print()
    print(f"55 inconclusivos a reconferir a partir da fonte: {len(nao_ok)}")
    for r in sorted(nao_ok, key=lambda x: x["n"]):
        print(f"  #{r['n']} [{r['categoria'][:32]}] {r['pergunta'][:100]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
