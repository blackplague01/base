"""Watchdog da Estacao — observador (Cao R7, passos 1-2, 13/12/2026).

Processo separado e pequeno que sonda hub e Ponte por HTTP com fases
(conectar -> enviar -> receber), classifica a falha (refused,
timeout_connect, timeout_read, reset, http_5xx, corpo_invalido),
regista em log rodado e estado atomico, e alerta UMA vez por episodio
(3 falhas seguidas) via canal quando possivel.

MODO OBSERVADOR: nao mata nem reinicia nada. Autoridade de restart
(e escalada a porta queimada) e passo posterior do desenho da Cao,
com PID validado e teto — nunca antes de uma semana medindo.
"""

from __future__ import annotations

import argparse
import ctypes
import json
import os
import re
import socket
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path

BASE = Path(__file__).resolve().parent
ESTADO_PATH = BASE / "watchdog_estado.json"
LOG_DIR = BASE / "logs_watchdog"
LOG_PATH = LOG_DIR / "watchdog.log"
REDE_PATH = BASE / "rede.json"
PONTE_URL = "http://127.0.0.1:8778/ponte-admin/chamado"

INTERVALO_S = 10.0
# 3s de orcamento total: o RST de porta morta em loopback nesta maquina
# chega aos ~2s (medido 13/12) — com 2s o refused virava timeout_connect.
TOTAL_S = 3.0
CONNECT_S = 0.5
FALHAS_EPISODIO = 3
GRACA_S = 30.0
LOG_MAX = 1_000_000
LOG_BACKUPS = 3

SERVICOS = [
    {"nome": "hub", "porta": 8770, "caminho": "/api/atendimento/health",
     "servico": "hub-atendimento"},
    {"nome": "ponte", "porta": 8778, "caminho": "/muse/health",
     "servico": "ponte-muse-raven"},
    {"nome": "ponte-queimada", "porta": 8776, "caminho": "/muse/health",
     "servico": "ponte-muse-raven", "queimada": True},
]

_MUTEX_HANDLE = None


def _iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _rodar_log() -> None:
    try:
        if LOG_PATH.exists() and LOG_PATH.stat().st_size > LOG_MAX:
            base = str(LOG_PATH)
            for i in range(LOG_BACKUPS - 1, 0, -1):
                src = Path(f"{base}.{i}")
                if src.exists():
                    src.replace(Path(f"{base}.{i + 1}"))
            LOG_PATH.replace(Path(f"{base}.1"))
    except OSError:
        pass


def _log(linha: str) -> None:
    _rodar_log()
    texto = f"{_iso()} {linha}"
    print(texto, flush=True)
    try:
        with LOG_PATH.open("a", encoding="utf-8") as f:
            f.write(texto + "\n")
    except OSError:
        pass


def _deschunk(dados: bytes) -> bytes:
    out = b""
    i = 0
    while True:
        j = dados.find(b"\r\n", i)
        if j < 0:
            break
        try:
            n = int(dados[i:j].split(b";")[0], 16)
        except (TypeError, ValueError):
            break
        if n == 0:
            break
        out += dados[j + 2 : j + 2 + n]
        i = j + 2 + n + 2
    return out or dados


def sondar(
    porta: int,
    caminho: str,
    servico_esperado: str,
    total_s: float = TOTAL_S,
    connect_s: float = CONNECT_S,
) -> tuple[str, dict]:
    """Sonda por fases: devolve (classe, detalhe). Classes: ok, refused,
    timeout_connect, timeout_read, reset, http_5xx, corpo_invalido, erro_rede."""
    inicio = time.monotonic()
    limite = inicio + total_s
    det: dict = {"porta": porta}
    sock = None
    tentativa = 0
    while True:
        # Um timeout de conexao pode ser RST atrasado do kernel (loopback
        # sob carga): so classifica timeout_connect apos repetir dentro do
        # orcamento total; refused de qualquer tentativa e refused.
        restante = limite - time.monotonic()
        if restante <= 0.15:
            return "timeout_connect", {
                **det,
                "total_ms": int((time.monotonic() - inicio) * 1000),
            }
        espera = connect_s if tentativa == 0 else max(0.2, restante - 0.1)
        try:
            sock = socket.create_connection(("127.0.0.1", porta), timeout=espera)
            break
        except ConnectionRefusedError:
            return "refused", {
                **det,
                "total_ms": int((time.monotonic() - inicio) * 1000),
            }
        except socket.timeout:
            tentativa += 1
            continue
        except OSError as exc:
            return "erro_rede", {**det, "erro": str(exc)[:80]}
    det["connect_ms"] = int((time.monotonic() - inicio) * 1000)
    dados = b""
    try:
        sock.sendall(
            f"GET {caminho} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n".encode()
        )
        while time.monotonic() < limite:
            sock.settimeout(max(0.05, limite - time.monotonic()))
            try:
                chunk = sock.recv(4096)
            except socket.timeout:
                return "timeout_read", det
            except (ConnectionResetError, BrokenPipeError):
                return "reset", det
            if not chunk:
                break
            dados += chunk
            if len(dados) > 262144:
                break
            cabeca, sep, corpo_parcial = dados.partition(b"\r\n\r\n")
            if sep:
                m_len = re.search(rb"content-length:\s*(\d+)", cabeca.lower())
                if m_len and len(corpo_parcial) >= int(m_len.group(1)):
                    break
        else:
            return "timeout_read", det
    except (ConnectionResetError, BrokenPipeError):
        return "reset", det
    except OSError as exc:
        return "erro_rede", {**det, "erro": str(exc)[:80]}
    finally:
        try:
            sock.close()
        except OSError:
            pass
    det["total_ms"] = int((time.monotonic() - inicio) * 1000)
    if not dados:
        return "reset", det
    cabeca, _, corpo = dados.partition(b"\r\n\r\n")
    linhas = cabeca.decode("iso-8859-1", "replace").splitlines()
    status_txt = (linhas[0] if linhas else "") + " "
    m = re.search(r"\s(\d{3})\s", status_txt)
    status = int(m.group(1)) if m else 0
    det["status"] = status
    if status >= 500:
        return "http_5xx", det
    if status != 200:
        return "corpo_invalido", det
    headers = {}
    for ln in linhas[1:]:
        if ":" in ln:
            k, v = ln.split(":", 1)
            headers[k.strip().lower()] = v.strip().lower()
    if "chunked" in headers.get("transfer-encoding", ""):
        corpo = _deschunk(corpo)
    try:
        corpo_json = json.loads(corpo.decode("utf-8", "replace"))
    except (TypeError, ValueError):
        return "corpo_invalido", det
    if not isinstance(corpo_json, dict) or corpo_json.get("ok") is not True:
        return "corpo_invalido", det
    pid = corpo_json.get("pid")
    cont = corpo_json.get("contador")
    if (
        corpo_json.get("servico") != servico_esperado
        or not isinstance(pid, int)
        or pid <= 0
        or corpo_json.get("porta") != porta
        or not isinstance(cont, int)
    ):
        return "corpo_invalido", {**det, "motivo": "identidade"}
    det.update(
        {
            "pid": pid,
            "versao": str(corpo_json.get("versao") or ""),
            "uptime_s": corpo_json.get("uptime_s"),
            "contador": cont,
        }
    )
    return "ok", det


def _carregar_estado() -> dict:
    try:
        d = json.loads(ESTADO_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        d = {}
    if not isinstance(d, dict):
        d = {}
    d.setdefault("mutex_guid", str(uuid.uuid4()))
    d.setdefault("servicos", {})
    return d


def _guardar_estado(st: dict) -> None:
    try:
        tmp = ESTADO_PATH.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(tmp, ESTADO_PATH)
    except OSError:
        pass


def _adquirir_mutex(nome: str) -> bool:
    """Instancia unica via mutex nomeado (Local\\). False = outro vivo."""
    global _MUTEX_HANDLE
    if os.name != "nt":
        return True
    k32 = ctypes.WinDLL("kernel32", use_last_error=True)
    k32.CreateMutexW.restype = ctypes.c_void_p
    k32.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_bool, ctypes.c_wchar_p]
    k32.WaitForSingleObject.restype = ctypes.c_uint32
    k32.WaitForSingleObject.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    handle = k32.CreateMutexW(None, False, nome)
    if not handle:
        return False
    _MUTEX_HANDLE = handle
    espera = k32.WaitForSingleObject(handle, 0)
    if espera == 0x80:  # WAIT_ABANDONED: o anterior morreu sem libertar
        _log("mutex abandonado pelo watchdog anterior; assumo")
        ctypes.set_last_error(0)
        return True
    if espera == 0:  # WAIT_OBJECT_0: nosso
        return True
    return False  # WAIT_TIMEOUT: outro vivo e dono


def _alertar_canal(titulo: str, mensagem: str) -> None:
    """Alerta best-effort via canal (so quando a Ponte responde)."""
    try:
        rede = json.loads(REDE_PATH.read_text(encoding="utf-8"))
        tok = rede.get("atendimento_token") or rede.get("painel_token") or ""
    except (OSError, ValueError):
        tok = ""
    if not tok:
        _log(f"alerta canal sem token em rede.json (so log): {titulo}")
        return
    payload = {
        "assunto": titulo,
        "mensagem": mensagem,
        "prioridade": "alta",
        "categoria": "sistema",
        "acao_requerida": "Watchdog: verificar o servico no painel; o watchdog é observador (não reinicia nada).",
    }
    req = urllib.request.Request(
        PONTE_URL,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "X-Panel-Token": tok},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=3) as r:
            _log(f"alerta canal HTTP {r.status}: {titulo}")
    except Exception as exc:  # noqa: BLE001 - alerta nunca derruba a ronda
        _log(f"alerta canal FALHOU ({type(exc).__name__}): {titulo}")


def _ronda(st: dict, graca_ate: float, sem_canal: bool = False) -> None:
    servs = st.setdefault("servicos", {})
    for cfg in SERVICOS:
        nome = cfg["nome"]
        s = servs.setdefault(nome, {"falhas": 0, "episodio": False})
        classe, det = sondar(cfg["porta"], cfg["caminho"], cfg["servico"])
        anterior = s.get("classe")
        mudou = anterior != classe
        s["classe"] = classe
        s["ultima"] = _iso()
        s["detalhe"] = {
            k: det[k]
            for k in ("pid", "porta", "versao", "uptime_s", "contador",
                      "connect_ms", "total_ms", "status")
            if det.get(k) is not None
        }
        if classe in ("ok", "refused") and int(det.get("total_ms") or 0) >= 2000:
            s["sondas_2_3s"] = int(s.get("sondas_2_3s") or 0) + 1
        if cfg.get("queimada"):
            if mudou:
                _log(f"[{nome}] transicao {anterior} -> {classe} (porta queimada, so observo)")
            continue
        recuperou = False
        if classe == "ok":
            if s.get("episodio"):
                recuperou = True
                _log(f"[{nome}] RECUPERADO (pid {det.get('pid')})")
                if not sem_canal:
                    _alertar_canal(
                        f"Watchdog: {nome} recuperado",
                        f"O {nome} (porta {cfg['porta']}) voltou a responder com identidade valida (pid {det.get('pid')}). Episodio fechado; sem intervencao.",
                    )
                s["episodio"] = False
            s["falhas"] = 0
        else:
            if time.monotonic() < graca_ate:
                _log(f"[{nome}] {classe} (graca de arranque, nao conta)")
            else:
                s["falhas"] = int(s.get("falhas") or 0) + 1
                if s["falhas"] >= FALHAS_EPISODIO and not s.get("episodio"):
                    s["episodio"] = True
                    s["episodio_desde"] = _iso()
                    _log(f"[{nome}] EPISODIO ABERTO classe={classe} falhas={s['falhas']} porta={cfg['porta']}")
                    if not sem_canal:
                        _alertar_canal(
                            f"Watchdog: {nome} em episodio ({classe})",
                            f"O watchdog observou {s['falhas']} falhas seguidas ({classe}) na porta {cfg['porta']} do {nome}. Modo observador: nada foi reiniciado. Ver logs_watchdog/watchdog.log.",
                        )
                elif mudou or s["falhas"] == 1:
                    _log(f"[{nome}] {classe} falha {s['falhas']}/{FALHAS_EPISODIO} porta={cfg['porta']}")
        if mudou and classe == "ok" and not recuperou:
            _log(f"[{nome}] -> ok pid={det.get('pid')} contador={det.get('contador')}")
    st["ultima_ronda"] = _iso()


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Watchdog observador da Estacao (R7 Cao)")
    ap.add_argument("--once", action="store_true", help="uma ronda e sai (sem mutex)")
    ap.add_argument("--intervalo", type=float, default=INTERVALO_S)
    ap.add_argument("--sem-canal", action="store_true", help="nao emite alertas para o canal")
    args = ap.parse_args(argv)

    LOG_DIR.mkdir(parents=True, exist_ok=True)
    st = _carregar_estado()
    if not args.once:
        nome_mutex = f"Local\\RavenWatchdog-{st['mutex_guid']}"
        if not _adquirir_mutex(nome_mutex):
            _log("watchdog ja a correr (mutex ocupado); saio")
            return 2
    _log(
        f"watchdog observador arranca pid={os.getpid()} once={args.once} "
        f"sem_canal={args.sem_canal} intervalo={args.intervalo}s (NAO mata nem reinicia nada)"
    )
    graca_ate = time.monotonic() + GRACA_S
    while True:
        _ronda(st, graca_ate, sem_canal=args.sem_canal)
        _guardar_estado(st)
        if args.once:
            break
        time.sleep(max(1.0,args.intervalo))
    _log("watchdog termina (once)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
