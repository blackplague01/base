"""Rota estreita de dialogo com o Goblin via Ponte Mercurio (/muse/goblin/dialogo).

Ordem da Cao (2026-12-14):
- Mesma boca e mesma cerca da Camada 1/2 (goblin_v2.cercar_saida_boca),
  inclusive em erro/timeout e /oi (nunca libera PII).
- Somente conversa: nao cria chamado, nao toca sino, nao cria lacuna, nao executa acoes.
- Freio por chamador (rate-limit por minuto + 1 corrida por vez) e chave liga/desliga
  em preferencias_painel.json (goblin.dialogo_ponte_ativo).
- Auditoria append-only sem PII (chamador, hora, tamanho, cortes da cerca).
"""

from __future__ import annotations

import json
import threading
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

try:
    from . import goblin_v2 as goblin_v2_mod
except ImportError:
    import goblin_v2 as goblin_v2_mod

PREFERENCIAS_PATH = Path(__file__).resolve().parent / "preferencias_painel.json"
HUB_BASE_URL = "http://127.0.0.1:8770"

CHAMADORES_PERMITIDOS = frozenset({"cao", "mercurio"})
RATE_LIMIT_POR_MIN = 6
RATE_JANELA_S = 60.0
TIMEOUT_DIALOGO_S = 90.0

_LOCK = threading.Lock()
_HISTORICO_CHAMADAS: dict[str, list[float]] = {}
_EM_CURSO: set[str] = set()


def _normalizar_chamador(bruto: Any) -> str:
    txt = "".join(
        c
        for c in unicodedata.normalize("NFKD", str(bruto or "").strip().lower())
        if not unicodedata.combining(c)
    )
    return txt


def rota_dialogo_ativa(prefs_path: Path = PREFERENCIAS_PATH) -> bool:
    """Chave liga/desliga da rota em preferencias_painel.json (padrao: ligada)."""
    try:
        dados = json.loads(prefs_path.read_text(encoding="utf-8"))
        gob = dados.get("goblin") if isinstance(dados, dict) else None
        if isinstance(gob, dict) and isinstance(gob.get("dialogo_ponte_ativo"), bool):
            return gob["dialogo_ponte_ativo"]
    except (OSError, ValueError):
        pass
    return True


def _reservar_vaga(chamador: str, agora: float | None = None) -> tuple[bool, str]:
    """Aplica limite por minuto e 1 corrida por vez por chamador."""
    t = time.monotonic() if agora is None else agora
    with _LOCK:
        if chamador in _EM_CURSO:
            return False, "ja existe uma chamada em curso para este chamador; aguarde terminar"
        hist = [ts for ts in _HISTORICO_CHAMADAS.get(chamador, []) if (t - ts) < RATE_JANELA_S]
        if len(hist) >= RATE_LIMIT_POR_MIN:
            _HISTORICO_CHAMADAS[chamador] = hist
            return False, f"limite de {RATE_LIMIT_POR_MIN} chamadas por minuto atingido"
        hist.append(t)
        _HISTORICO_CHAMADAS[chamador] = hist
        _EM_CURSO.add(chamador)
    return True, ""


def _liberar_vaga(chamador: str) -> None:
    with _LOCK:
        _EM_CURSO.discard(chamador)


def _http_json(url: str, body: dict[str, Any], timeout: float = 15.0) -> dict[str, Any]:
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _perguntar_hub(mensagem: str, hub_base: str = HUB_BASE_URL, timeout_s: float = TIMEOUT_DIALOGO_S) -> tuple[str, str]:
    """Encaminha a pergunta ao Hub local em modo somente_dialogo e aguarda o texto."""
    ini = _http_json(
        f"{hub_base}/api/atendimento/auditor/perguntar",
        {"mensagem": mensagem, "somente_dialogo": True},
        timeout=15.0,
    )
    jid = str(ini.get("id") or "")
    if not jid:
        raise RuntimeError("hub nao retornou id da corrida")
    t0 = time.monotonic()
    while (time.monotonic() - t0) < timeout_s:
        st = _http_json(
            f"{hub_base}/api/atendimento/auditor/estado",
            {"id": jid},
            timeout=15.0,
        )
        if st.get("estado") != "a_correr":
            resp = str(st.get("resposta") or "").strip()
            mod = str(st.get("modelo") or "desconhecido").replace(" ", "_")[:48]
            if resp:
                return resp, f"hub_ok:{mod}"
            erro = str(st.get("erro") or "sem resposta do Goblin")
            return f"Sem resposta agora ({erro}); sigo de vigia.", f"hub_erro:{mod}"
        time.sleep(0.8)
    return "O provider demorou alem do limite; sigo de vigia.", "hub_timeout"


def executar_dialogo(
    payload: dict[str, Any],
    *,
    prefs_path: Path = PREFERENCIAS_PATH,
    hub_base: str = HUB_BASE_URL,
    perguntar_fn=None,
) -> tuple[int, dict[str, Any], dict[str, Any]]:
    """Executa uma rodada de dialogo cercado com o Goblin.

    Retorna `(http_status, resposta_json, resumo_auditoria_sem_pii)`.
    """
    if not rota_dialogo_ativa(prefs_path):
        meta = {"chamador": "", "ok": False, "motivo": "rota_desligada", "tamanho": 0, "cortes": {}}
        return 503, {"ok": False, "erro": "rota de dialogo com o Goblin esta desligada"}, meta

    if not isinstance(payload, dict):
        meta = {"chamador": "", "ok": False, "motivo": "payload_invalido", "tamanho": 0, "cortes": {}}
        return 400, {"ok": False, "erro": "JSON obrigatorio"}, meta

    chamador = _normalizar_chamador(payload.get("chamador") or payload.get("de") or payload.get("agente"))
    if chamador not in CHAMADORES_PERMITIDOS:
        meta = {"chamador": chamador[:24], "ok": False, "motivo": "chamador_nao_autorizado", "tamanho": 0, "cortes": {}}
        return 403, {"ok": False, "erro": "chamador deve ser 'cao' ou 'mercurio'"}, meta

    mensagem = str(payload.get("mensagem") or payload.get("texto") or payload.get("pergunta") or "").strip()
    if not mensagem:
        meta = {"chamador": chamador, "ok": False, "motivo": "mensagem_vazia", "tamanho": 0, "cortes": {}}
        return 400, {"ok": False, "erro": "mensagem obrigatoria"}, meta
    if len(mensagem) > 600:
        mensagem = mensagem[:600]

    permitido, motivo_freio = _reservar_vaga(chamador)
    if not permitido:
        meta = {"chamador": chamador, "ok": False, "motivo": "rate_limit", "tamanho": 0, "cortes": {}}
        return 429, {"ok": False, "erro": motivo_freio}, meta

    permitir_parede = mensagem.lower().startswith("/oi")
    fn = perguntar_fn or _perguntar_hub
    try:
        try:
            bruto, origem = fn(mensagem, hub_base, TIMEOUT_DIALOGO_S)
        except (urllib.error.URLError, TimeoutError, OSError, RuntimeError, ValueError) as exc:
            bruto = f"Hub local indisponivel ({type(exc).__name__}); sigo de vigia."
            origem = "hub_indisponivel"
        limpo, cortes = goblin_v2_mod.cercar_saida_boca(
            bruto, permitir_parede=permitir_parede
        )
        if not limpo:
            limpo = "Nao consta no retrato; sigo de vigia."
        meta = {
            "chamador": chamador,
            "ok": True,
            "origem": origem,
            "tamanho": len(limpo),
            "cortes": cortes,
        }
        return (
            200,
            {
                "ok": True,
                "chamador": chamador,
                "resposta": limpo,
                "tamanho": len(limpo),
                "cortes": cortes,
            },
            meta,
        )
    finally:
        _liberar_vaga(chamador)
