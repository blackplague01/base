#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NO-AGENTE da Raven — a mao de OUTRA maquina.

O hub e' a autoridade do estado; ESTE processo e' um NO'. Anuncia-se ao hub,
BUSCA a sua caixa de comandos (poll) e executa LOCALMENTE o que declara
suportar — depois reporta o desfecho. O protocolo e' o mesmo que o hub ja' fala;
o agente e' so' o outro lado.

O que suporta:
    tarefa  -> corre uma RECEITA de `tarefas.json` (==so' o nome vem da rede;
               o comando vive aqui, na maquina==).
    shell   -> comando livre, mas so' se `permitir_shell` estiver ligado no
               `rede.json` deste no' (==off por omissao==).

Uso (na outra maquina):
    python no_agente.py --hub http://192.168.18.105:8770 --token <TOKEN>
    python no_agente.py --hub http://192.168.18.105:8770        # le' rede.json ao lado

Peso leve: so' a biblioteca padrao. Nada mais a instalar.
"""

import argparse
import json
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def _ler_json(caminho: Path, padrao):
    try:
        if caminho.is_file():
            return json.loads(caminho.read_text(encoding="utf-8-sig", errors="replace"))
    except (OSError, ValueError):
        pass
    return padrao


def _post(url: str, dados: dict):
    corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=corpo,
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return True, json.loads(r.read().decode("utf-8"))
    except Exception as e:
        return False, {"erro": str(e)}


def _get_json(url: str):
    try:
        with urllib.request.urlopen(url, timeout=10) as r:
            return json.loads(r.read().decode("utf-8-sig"))
    except Exception:
        return None


def _sincronizar_receitas(hub: str) -> bool:
    """Puxa as RECEITAS do hub — ==o centro manda; o no' obedece.==

    Assim as tarefas evoluem num so' lugar (`/kit/tarefas.json`) e todos os nos
    as apanham, sem ninguem mexer na maquina. So' um mapa VALIDO substitui o
    local — nunca se apaga o livro de receitas por um fetch falhado."""
    d = _get_json(f"{hub}/kit/tarefas.json")
    if isinstance(d, dict) and d:
        try:
            (AQUI / "tarefas.json").write_text(
                json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
            return True
        except OSError:
            pass
    return False


def _executar(comando: str, cwd: str = "") -> dict:
    """Corre um comando AQUI (na maquina do no'). Captura a saida, com timeout."""
    try:
        r = subprocess.run(comando, shell=True, capture_output=True, text=True,
                           timeout=300, cwd=(cwd or str(AQUI)))
        saida = (r.stdout or "")
        if r.stderr:
            saida += ("\n[stderr]\n" + r.stderr)
        return {"rc": int(r.returncode), "saida": saida.strip()[:6000]}
    except subprocess.TimeoutExpired:
        return {"rc": -1, "saida": "(timeout: o comando passou de 300 s)"}
    except Exception as e:
        return {"rc": -1, "saida": f"(falha ao arrancar: {e})"}


def _atualizar_agente(hub: str, meu_ficheiro: Path) -> bool:
    """Puxa o AGENTE novo do hub e, se mudou mesmo, substitui-se.

    ==O código do agente também é do CENTRO, como as receitas — o kit passa a
    ser só para o PRIMEIRO dia da máquina.== Trava de segurança: o novo só se
    aplica se COMPILAR — um update partido nunca deixa o nó sem agente."""
    try:
        with urllib.request.urlopen(f"{hub}/kit/no_agente.py", timeout=10) as r:
            novo = r.read()
    except Exception:
        return False
    if not novo:
        return False
    try:
        atual = meu_ficheiro.read_bytes()
    except OSError:
        return False
    if novo == atual:
        return False
    # A TRAVA: um agente que não compila não entra.
    try:
        compile(novo, str(meu_ficheiro), "exec")
    except SyntaxError:
        print("[no-agente] agente novo NAO compila — ignorado (o actual fica).")
        return False
    try:
        meu_ficheiro.write_bytes(novo)
    except OSError:
        return False
    return True


def _tratar(cmd: dict, token: str, hub: str, meu_id: str, permitir_shell: bool) -> None:
    """Executa UM comando e reporta o desfecho.

    ==Corre numa linha propria== (o laco principal chama-o num thread): assim o
    agente continua a BATER O CORACAO enquanto o trabalho decorre — um comando
    longo (um install, um jogo a abrir) já nao parece morte para o hub.
    """
    acao = str(cmd.get("acao") or "")
    a = cmd.get("args") or {}
    rc, saida = -1, ""
    if acao == "tarefa":
        tarefas = _ler_json(AQUI / "tarefas.json", {})
        alvo = str(a.get("nome") or "")
        if alvo in tarefas:
            r = _executar(str(tarefas[alvo]))
            rc, saida = r["rc"], r["saida"]
        else:
            saida = f"tarefa '{alvo}' nao existe neste no'"
    elif acao == "shell":
        if permitir_shell:
            r = _executar(str(a.get("cmd") or ""), str(a.get("cwd") or ""))
            rc, saida = r["rc"], r["saida"]
        else:
            saida = "shell desligada neste no' (permitir_shell=false)"
    else:
        saida = f"acao '{acao}' nao suportada neste no'"
    print(f"[no-agente] {acao} -> rc={rc}")
    _post(f"{hub}/api/no/resultado", {
        "token": token, "id": meu_id, "comando_id": cmd.get("id", ""),
        "ok": rc == 0, "erro": "" if rc == 0 else saida[:300], "saida": saida,
    })


def main() -> None:
    ap = argparse.ArgumentParser(description="No-agente da Raven")
    ap.add_argument("--hub", default="http://127.0.0.1:8770",
                    help="endereco do hub (ex.: http://192.168.18.105:8770)")
    ap.add_argument("--id", default="", help="id do no' (default: no:<hostname>)")
    ap.add_argument("--nome", default="", help="nome legivel (default: hostname)")
    ap.add_argument("--token", default="", help="token da rede (ou le' rede.json ao lado)")
    ap.add_argument("--intervalo", type=float, default=3.0, help="segundos entre polls")
    args = ap.parse_args()

    host = socket.gethostname()
    meu_id = args.id or f"no:{host}"
    nome = args.nome or host
    hub = args.hub.rstrip("/")

    local = _ler_json(AQUI / "rede.json", {})
    token = args.token or str(local.get("token", ""))
    permitir_shell = bool(local.get("permitir_shell", False))
    if not token:
        print("[no-agente] sem token — passa --token, ou poe um rede.json ao lado.")
        sys.exit(1)

    capacidades = ["tarefa", "shell"]
    print(f"[no-agente] eu={meu_id}  hub={hub}  "
          f"shell={'on' if permitir_shell else 'off'}  pasta={AQUI}")
    if _sincronizar_receitas(hub):
        print("[no-agente] receitas sincronizadas do hub.")

    ultimo_anuncio = 0.0
    ultima_sinc = time.time()
    ultima_verif_agente = time.time()
    while True:
        agora = time.time()
        # O `permitir_shell` pode mudar no `rede.json` (a receita `ligar_shell`) —
        # ==relemo-lo VIVO==, para o interruptor valer SEM reiniciar o agente.
        permitir_shell = bool(
            _ler_json(AQUI / "rede.json", {}).get("permitir_shell", False))
        # As RECEITAS sao do centro: re-sincroniza de vez em quando (o hub manda).
        if agora - ultima_sinc > 30:
            _sincronizar_receitas(hub)
            ultima_sinc = agora
        # E o PROPRIO AGENTE tambem e' do centro: se mudou, substitui-se e re-arranca.
        if agora - ultima_verif_agente > 60:
            ultima_verif_agente = agora
            if _atualizar_agente(hub, Path(__file__).resolve()):
                print("[no-agente] agente atualizado — a re-arrancar…")
                try:
                    os.execl(sys.executable, sys.executable, *sys.argv)
                except Exception as e:
                    print(f"[no-agente] (sem re-arranque: {e} — vale no proximo arranque)")
        # O heartbeat: renova o anuncio para o TTL do hub (30 s) nunca o levar.
        if agora - ultimo_anuncio > 10:
            ok, _ = _post(f"{hub}/api/rede/entrar", {
                "token": token, "id": meu_id, "nome": nome,
                "papel": "no", "capacidades": capacidades,
                # O estado do `shell` deste nó vai no anúncio — ==o hub mostra o
                # que cada máquina permite, não o que o hub acha.==
                "permitir_shell": permitir_shell})
            ultimo_anuncio = agora
            if not ok:
                print("[no-agente] (o hub nao respondeu ao anuncio — a tentar de novo)")

        ok, d = _post(f"{hub}/api/no/inbox", {"token": token, "id": meu_id})
        if ok:
            for cmd in d.get("comandos", []):
                # Cada comando numa LINHA PARALELA — o laco segue vivo a bater.
                threading.Thread(
                    target=_tratar,
                    args=(cmd, token, hub, meu_id, permitir_shell),
                    daemon=True,
                ).start()
        time.sleep(args.intervalo)


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    except (AttributeError, ValueError):
        pass
    main()
