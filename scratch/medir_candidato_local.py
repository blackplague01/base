#!/usr/bin/env python3
"""Mede um candidato local (Ollama, OpenAI-compat) com prompts do Goblin.

Uso: python scratch/medir_candidato_local.py [--modelo qwen2.5:3b]
1) pergunta curta de identidade (janela por omissao);
2) prompt estilo Goblin: system=nucleo do compilado, user=retrato (segmentos
   persistidos do pulso) + pergunta de pendencias, num_ctx=32768.
Imprime tempos e contagens de tokens. So biblioteca-padrao.
"""
import argparse
import json
import sys
import time
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

RAIZ = Path(r"C:\Users\marcu\Raven")
COMPILADO = RAIZ / "04 - Estacao" / "visor" / "atendimento" / "goblin" / "compilado.json"
PULSO = RAIZ / "04 - Estacao" / "visor" / "atendimento" / "pulso_goblin.json"
URL = "http://127.0.0.1:11434/v1/chat/completions"


def chats(modelo: str, mensagens: list, num_ctx: int | None) -> dict:
    corpo: dict = {
        "model": modelo,
        "messages": mensagens,
        "stream": False,
        "max_tokens": 220,
    }
    if num_ctx:
        corpo["options"] = {"num_ctx": num_ctx}
    req = urllib.request.Request(
        URL,
        data=json.dumps(corpo, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t0 = time.monotonic()
    with urllib.request.urlopen(req, timeout=600) as r:
        dados = json.loads(r.read().decode("utf-8"))
    dur = round(time.monotonic() - t0, 1)
    escolha = (dados.get("choices") or [{}])[0]
    texto = ((escolha.get("message") or {}).get("content") or "").strip()
    uso = dados.get("usage") or {}
    return {"duracao_s": dur, "prompt_tokens": uso.get("prompt_tokens"), "completion_tokens": uso.get("completion_tokens"), "resposta": texto[:400]}


def main() -> int:
    ap = argparse.ArgumentParser(description="Mede candidato local estilo Goblin.")
    ap.add_argument("--modelo", default="qwen2.5:3b")
    args = ap.parse_args()

    r1 = chats(args.modelo, [
        {"role": "system", "content": "Responde em portugues, curto e factual."},
        {"role": "user", "content": "Quem e o master da casa?"},
    ], None)
    print(f"[curta] {r1['duracao_s']}s prompt={r1['prompt_tokens']} tok saida={r1['completion_tokens']} tok")
    print("  ", r1["resposta"][:200].replace("\n", " "))

    compilado = json.loads(COMPILADO.read_text(encoding="utf-8"))
    nucleo = compilado["nucleo"].replace("{_auditor_modelo()}", args.modelo)
    pulso = json.loads(PULSO.read_text(encoding="utf-8")) if PULSO.is_file() else {}
    segmentos = pulso.get("segmentos") or {}
    retrato = "\n".join(segmentos.values())
    r2 = chats(args.modelo, [
        {"role": "system", "content": nucleo},
        {"role": "user", "content": f"{retrato}\n\nPergunta do Marcus: quais sao as pendencias?"},
    ], 32768)
    print(f"[goblin] {r2['duracao_s']}s prompt={r2['prompt_tokens']} tok saida={r2['completion_tokens']} tok (num_ctx=32768)")
    print("  ", r2["resposta"][:350].replace("\n", " "))
    return 0


if __name__ == "__main__":
    sys.exit(main())
