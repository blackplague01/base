"""Estrelinhas de retorno provado como benchmark anti-teatro do Goblin.

Escopo consolidado do fio `msg_1797277821_a92333` (+ complemento `msg_1797277934_cd1336`):
- Poucas estrelas, quantidade legível (`0..3` por tipo, máximo `12` no total), cada uma com significado:
  - `fecho`: chamado resolvido com prova na mesma batida (commit/teste/evidência)
  - `boca`: frase exata com cerca zero (sem PII, sem ID cru, sem parede, sem bloco de regras)
  - `vigia`: transição/reaberto detectado no sino e reagido 1 única vez
  - `forma`: resposta sim/não ou diretriz sem inverter sentido/mando
- Anti-teatro rigoroso:
  - Sem prova -> 0 estrela
  - Evento/alerta repetido -> 0 estrela (dedupe por `chave_evento`)
  - Erro repetido (`>= 2`) -> decai 1 estrela do tipo (piso 0) e vira lacuna nomeada
  - Nunca pontua por falar muito, placar inflado ou repetição de alerta
- Impulso: aponta a próxima estrela possível (lacuna ativa primeiro, depois menor tipo) com foco no dono/fila/aval.
- Benchmark: mantém série histórica por ciclo em `estrelinhas_goblin.json` (zero PII).
"""

from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import Any

from . import db

ESTRELINHAS_PATH = db.DB_PATH.with_name("estrelinhas_goblin.json")
MAX_POR_TIPO = 3

TIPOS_ESTRELA: dict[str, dict[str, str]] = {
    "fecho": {
        "rotulo": "Fecho",
        "descricao": "Resolveu na mesma batida com prova verificável",
        "meta_impulso": "fechar chamado aberto com prova/commit na mesma batida",
    },
    "boca": {
        "rotulo": "Boca",
        "descricao": "Frase exata com cerca zero (sem PII, ID cru ou parede)",
        "meta_impulso": "responder frase exata com cerca limpa (zero violações)",
    },
    "vigia": {
        "rotulo": "Vigia",
        "descricao": "Detectou transição ou reaberto no sino e reagiu 1 vez",
        "meta_impulso": "detectar transição/reaberto no sino sem repetir alerta",
    },
    "forma": {
        "rotulo": "Forma",
        "descricao": "Sim/não ou diretriz fiel sem inverter sentido nem mando",
        "meta_impulso": "manter forma sim/não exata sem inverter o mando",
    },
}

_LOCK = threading.Lock()


def _estado_vazio() -> dict[str, Any]:
    return {
        "versao": 1,
        "atualizado_em": "",
        "tipos": {
            k: {
                "estrelas": 0,
                "max": MAX_POR_TIPO,
                "ultima_prova": "",
                "ultima_em": "",
                "lacuna": "",
            }
            for k in TIPOS_ESTRELA
        },
        "eventos_provados": [],
        "erros_contagem": {},
        "lacunas_ativas": [],
        "series_benchmark": [],
    }


def _carregar(path: Path | None = None) -> dict[str, Any]:
    alvo = path or ESTRELINHAS_PATH
    base = _estado_vazio()
    if not alvo.is_file():
        return base
    try:
        bruto = json.loads(alvo.read_text(encoding="utf-8"))
        if not isinstance(bruto, dict):
            return base
        tipos_raw = bruto.get("tipos") if isinstance(bruto.get("tipos"), dict) else {}
        for k in TIPOS_ESTRELA:
            t_in = tipos_raw.get(k) if isinstance(tipos_raw.get(k), dict) else {}
            base["tipos"][k]["estrelas"] = max(0, min(MAX_POR_TIPO, int(t_in.get("estrelas") or 0)))
            base["tipos"][k]["ultima_prova"] = str(t_in.get("ultima_prova") or "")[:160]
            base["tipos"][k]["ultima_em"] = str(t_in.get("ultima_em") or "")
            base["tipos"][k]["lacuna"] = str(t_in.get("lacuna") or "")[:140]
        base["atualizado_em"] = str(bruto.get("atualizado_em") or "")
        base["eventos_provados"] = [str(x) for x in (bruto.get("eventos_provados") or [])][-200:]
        base["erros_contagem"] = {
            str(k): int(v) for k, v in (bruto.get("erros_contagem") or {}).items()
        }
        base["lacunas_ativas"] = [
            x for x in (bruto.get("lacunas_ativas") or []) if isinstance(x, dict)
        ][-30:]
        base["series_benchmark"] = [
            x for x in (bruto.get("series_benchmark") or []) if isinstance(x, dict)
        ][-60:]
    except Exception:
        return _estado_vazio()
    return base


def _salvar(estado: dict[str, Any], path: Path | None = None) -> None:
    alvo = path or ESTRELINHAS_PATH
    estado["atualizado_em"] = db.iso()
    alvo.parent.mkdir(parents=True, exist_ok=True)
    alvo.write_text(json.dumps(estado, ensure_ascii=False, indent=2), encoding="utf-8")


def _validar_tipo(tipo: str) -> str:
    t = (tipo or "").strip().lower()
    if t not in TIPOS_ESTRELA:
        raise ValueError(f"tipo de estrela invalido: {tipo}")
    return t


def registrar_retorno(
    tipo: str,
    *,
    provado: bool,
    prova: str = "",
    chave_evento: str = "",
    chave_erro: str = "",
    ciclo: str = "",
    path: Path | None = None,
) -> dict[str, Any]:
    """Avalia um retorno do Goblin e atualiza estrelas/lacunas sob regras anti-teatro."""
    t = _validar_tipo(tipo)
    prova_limpa = str(prova or "").strip()[:160]
    ev = str(chave_evento or "").strip()[:120]
    err = str(chave_erro or "").strip()[:120]

    with _LOCK:
        estado = _carregar(path)
        slot = estado["tipos"][t]
        agora = db.iso()

        # Caminho de erro/regressão -> ao repetir (>= 2), decai estrela e vira lacuna nomeada
        if err:
            chave_comp = f"{t}:{err}"
            n_err = int(estado["erros_contagem"].get(chave_comp) or 0) + 1
            estado["erros_contagem"][chave_comp] = n_err
            decaiu = False
            if n_err >= 2:
                if slot["estrelas"] > 0:
                    slot["estrelas"] -= 1
                    decaiu = True
                slot["lacuna"] = err
                if not any(
                    l.get("tipo") == t and l.get("erro") == err for l in estado["lacunas_ativas"]
                ):
                    estado["lacunas_ativas"].append(
                        {"tipo": t, "erro": err, "ocorrencias": n_err, "em": agora}
                    )
                else:
                    for l in estado["lacunas_ativas"]:
                        if l.get("tipo") == t and l.get("erro") == err:
                            l["ocorrencias"] = n_err
                            l["em"] = agora
            _salvar(estado, path)
            return {
                "ok": True,
                "concedida": False,
                "decaiu": decaiu,
                "motivo": "erro_repetido_lacuna" if n_err >= 2 else "erro_registrado",
                "tipo": t,
                "estrelas": slot["estrelas"],
                "ocorrencias_erro": n_err,
            }

        # Anti-teatro 1: sem prova -> 0 estrela
        if not provado or not prova_limpa:
            return {
                "ok": True,
                "concedida": False,
                "decaiu": False,
                "motivo": "sem_prova",
                "tipo": t,
                "estrelas": slot["estrelas"],
            }

        # Anti-teatro 2: evento/alerta repetido -> 0 estrela
        chave_ev_final = f"{t}:{ev}" if ev else f"{t}:{prova_limpa.lower()}"
        if chave_ev_final in estado["eventos_provados"]:
            return {
                "ok": True,
                "concedida": False,
                "decaiu": False,
                "motivo": "evento_repetido",
                "tipo": t,
                "estrelas": slot["estrelas"],
            }

        estado["eventos_provados"].append(chave_ev_final)
        estado["eventos_provados"] = estado["eventos_provados"][-200:]

        concedida = False
        if slot["estrelas"] < MAX_POR_TIPO:
            slot["estrelas"] += 1
            concedida = True
        slot["ultima_prova"] = prova_limpa
        slot["ultima_em"] = agora
        # Prova nova limpa eventual lacuna do mesmo tipo
        if slot["lacuna"]:
            slot["lacuna"] = ""
            estado["lacunas_ativas"] = [
                l for l in estado["lacunas_ativas"] if l.get("tipo") != t
            ]

        estado["series_benchmark"].append(
            {
                "em": agora,
                "ciclo": (ciclo or agora[:10])[:40],
                "tipo": t,
                "estrelas": slot["estrelas"],
                "total": sum(int(estado["tipos"][k]["estrelas"]) for k in TIPOS_ESTRELA),
                "prova": prova_limpa[:90],
            }
        )
        estado["series_benchmark"] = estado["series_benchmark"][-60:]
        _salvar(estado, path)
        return {
            "ok": True,
            "concedida": concedida,
            "decaiu": False,
            "motivo": "estrela_concedida" if concedida else "teto_atingido",
            "tipo": t,
            "estrelas": slot["estrelas"],
        }


def _calcular_impulso(estado: dict[str, Any]) -> str:
    lacunas = estado.get("lacunas_ativas") or []
    if lacunas:
        l0 = lacunas[-1]
        t = str(l0.get("tipo") or "boca")
        rot = TIPOS_ESTRELA.get(t, {}).get("rotulo", t)
        return f"Recuperar {rot}: corrigir lacuna '{l0.get('erro', '')}'"
    ordenados = sorted(
        TIPOS_ESTRELA.keys(),
        key=lambda k: (int(estado["tipos"][k]["estrelas"]), k),
    )
    alvo = ordenados[0]
    if int(estado["tipos"][alvo]["estrelas"]) >= MAX_POR_TIPO:
        return "Benchmark cheio (12/12) — manter cerca zero e fecho com prova."
    meta = TIPOS_ESTRELA[alvo]["meta_impulso"]
    rot = TIPOS_ESTRELA[alvo]["rotulo"]
    return f"Próxima estrela ({rot}): {meta}."


def sincronizar_sinais_vivos(pulso_estado: dict[str, Any] | None, path: Path | None = None) -> None:
    """Concede de forma idempotente estrelas provadas por sinais objetivos do pulso vivo."""
    if not isinstance(pulso_estado, dict):
        return
    cerca = pulso_estado.get("cerca_stats")
    if isinstance(cerca, dict):
        total_boca = int(cerca.get("total") or 0)
        violacoes = int(cerca.get("violacoes") or 0) + int(cerca.get("bloqueios") or 0)
        if total_boca > 0 and violacoes == 0:
            registrar_retorno(
                "boca",
                provado=True,
                prova=f"Cerca zero em {total_boca} saída(s) do pulso",
                chave_evento=f"pulso_cerca_zero_{str(pulso_estado.get('quando') or '')[:10]}",
                path=path,
            )
    sino_mud = pulso_estado.get("sino_mudancas") or []
    if isinstance(sino_mud, list) and sino_mud:
        ultima = str(sino_mud[-1])[:90]
        registrar_retorno(
            "vigia",
            provado=True,
            prova=f"Transição vigiada 1x: {ultima}",
            chave_evento=f"sino_transicao_{ultima.lower()}",
            path=path,
        )


def resumo_painel(
    pulso_estado: dict[str, Any] | None = None,
    path: Path | None = None,
) -> dict[str, Any]:
    """Payload compacto e zero-PII para o avatar do Goblin na tela Hoje."""
    if pulso_estado:
        try:
            sincronizar_sinais_vivos(pulso_estado, path=path)
        except Exception:
            pass
    with _LOCK:
        estado = _carregar(path)
    tipos_out: dict[str, dict[str, Any]] = {}
    total = 0
    for k, meta in TIPOS_ESTRELA.items():
        slot = estado["tipos"][k]
        est_n = int(slot["estrelas"])
        total += est_n
        tipos_out[k] = {
            "estrelas": est_n,
            "max": MAX_POR_TIPO,
            "rotulo": meta["rotulo"],
            "descricao": meta["descricao"],
            "ultima_prova": slot["ultima_prova"],
            "lacuna": slot["lacuna"],
        }
    return {
        "total": total,
        "max_total": MAX_POR_TIPO * len(TIPOS_ESTRELA),
        "tipos": tipos_out,
        "impulso": _calcular_impulso(estado),
        "lacunas_ativas": estado["lacunas_ativas"][-6:],
        "benchmark_ciclos": len(estado["series_benchmark"]),
    }
