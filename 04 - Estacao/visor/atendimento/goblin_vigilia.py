"""Vigília determinística do Goblin — chamados abertos reais, sino auto-limpante e tarefas do Dia.

Módulo isolado (anti-monólito) consumido por api.py no pulso do Goblin:
- listar_chamados_abertos: lista TODOS os fios abertos e reabertos na Ponte (sem filtro de palavra nem corte >24h).
- reconciliar_invocacoes_sino: baixa automaticamente invocações pendentes cujos fios já foram fechados ou respondidos.
- rastrear_tarefas_acompanhadas: acompanha tarefas marcadas com sino na aba Dia ('Na tocaia') e gera diffs limpos.
- listar_atrasadas_completas: retorna todas as tarefas/obrigações atrasadas reais (sem esconder #74 por janela de 2 dias).
"""

from __future__ import annotations

import json
import shutil
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any


def _dt_iso(valor: Any) -> datetime | None:
    if not valor:
        return None
    try:
        q = datetime.fromisoformat(str(valor).replace("Z", "+00:00"))
        return q if q.tzinfo else q.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return None


def _raiz_id(m: dict[str, Any], por_id: dict[str, dict[str, Any]]) -> str:
    cur = m
    vistos: set[str] = set()
    while isinstance(cur, dict):
        cid = str(cur.get("id") or "")
        pai = str(cur.get("em_resposta_a") or "")
        if not pai or pai not in por_id or pai in vistos:
            return cid
        vistos.add(cid)
        cur = por_id[pai]
    return str(m.get("id") or "")


def listar_chamados_abertos(
    chamados_path: Path, limite_itens: int = 12
) -> tuple[int, list[dict[str, Any]] | None, int]:
    """Retorna (total_msgs, lista_fios_abertos, total_fios_abertos).

    Um fio está aberto se:
    - a sua raiz não está resolvida, OU
    - a sua última mensagem cronológica não está resolvida (reabertura, ex.: #ed9dcb).
    """
    try:
        dados = json.loads(chamados_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return 0, None, 0
    msgs = dados.get("mensagens") if isinstance(dados, dict) else []
    if not isinstance(msgs, list):
        return 0, None, 0

    por_id = {
        str(m.get("id")): m
        for m in msgs
        if isinstance(m, dict) and m.get("id")
    }
    fios: dict[str, list[dict[str, Any]]] = {}
    for m in msgs:
        if not isinstance(m, dict) or not m.get("id"):
            continue
        rid = _raiz_id(m, por_id)
        fios.setdefault(rid, []).append(m)

    abertos: list[dict[str, Any]] = []
    for rid, lista in fios.items():
        ord_fio = sorted(lista, key=lambda x: str(x.get("quando") or ""))
        abertura = ord_fio[0]
        ultimo = ord_fio[-1]
        raiz_aberta = not bool(abertura.get("resolvido"))
        ult_aberta = not bool(ultimo.get("resolvido"))
        if not (raiz_aberta or ult_aberta):
            continue

        # Dono da vez real: último passe explícito ou raiz.para / ultimo.para
        passes = [
            x
            for x in ord_fio
            if str(x.get("modo") or "").lower() == "passar" and x.get("para")
        ]
        if passes:
            dono_vez = str(passes[-1].get("para") or "?")
        elif not raiz_aberta and ult_aberta:
            dono_vez = str(ultimo.get("para") or abertura.get("para") or "?")
        else:
            dono_vez = str(abertura.get("para") or ultimo.get("para") or "?")

        alvo_msg = ultimo if (not raiz_aberta and ult_aberta) else abertura
        abertos.append(
            {
                "id": str(ultimo.get("id") if (not raiz_aberta and ult_aberta) else rid),
                "raiz_id": str(rid),
                "assunto": str(alvo_msg.get("assunto") or abertura.get("assunto") or "sem assunto")[:64],
                "ultimo_de": str(ultimo.get("de") or "?"),
                "ultimo_quando": str(ultimo.get("quando") or ""),
                "para": dono_vez,
                "prioridade": str(ultimo.get("prioridade") or abertura.get("prioridade") or "normal"),
                "reaberto": bool(not raiz_aberta and ult_aberta),
                "mensagens": len(ord_fio),
            }
        )

    abertos.sort(key=lambda x: str(x.get("ultimo_quando") or ""), reverse=True)
    return len(msgs), abertos[:limite_itens], len(abertos)


def reconciliar_invocacoes_sino(
    invocacoes_path: Path,
    chamados_path: Path,
    *,
    criar_backup: bool = False,
) -> dict[str, int]:
    """Baixa automaticamente invocações pendentes cujos chamados/fios já foram resolvidos ou respondidos."""
    if not invocacoes_path.exists():
        return {"total": 0, "baixadas": 0, "pendentes": 0}
    try:
        inv_data = json.loads(invocacoes_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"total": 0, "baixadas": 0, "pendentes": 0}

    itens = inv_data.get("invocacoes") if isinstance(inv_data, dict) else None
    if not isinstance(itens, list):
        itens = inv_data.get("itens") if isinstance(inv_data, dict) else None
    if not isinstance(itens, list):
        return {"total": 0, "baixadas": 0, "pendentes": 0}

    msgs: list[dict[str, Any]] = []
    if chamados_path.exists():
        try:
            cd = json.loads(chamados_path.read_text(encoding="utf-8"))
            if isinstance(cd, dict) and isinstance(cd.get("mensagens"), list):
                msgs = [m for m in cd["mensagens"] if isinstance(m, dict)]
        except (OSError, ValueError):
            msgs = []

    por_id = {str(m.get("id")): m for m in msgs if m.get("id")}
    fios: dict[str, list[dict[str, Any]]] = {}
    for m in msgs:
        if m.get("id"):
            fios.setdefault(_raiz_id(m, por_id), []).append(m)

    agora_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
    agora_dt = datetime.now(timezone.utc)
    baixadas = 0

    for it in itens:
        if not isinstance(it, dict):
            continue
        if str(it.get("estado") or "pendente") != "pendente":
            continue

        origem_id = str(
            it.get("fio_id") or it.get("origem_id") or it.get("chamado_id") or ""
        ).strip()
        alvo = str(
            it.get("citado") or it.get("para") or it.get("agente") or ""
        ).strip().lower()
        inv_dt = _dt_iso(it.get("quando") or it.get("criado_em"))

        deve_baixar = False
        motivo = ""

        if origem_id and origem_id in por_id:
            rid = _raiz_id(por_id[origem_id], por_id)
            fio = sorted(fios.get(rid, [por_id[origem_id]]), key=lambda x: str(x.get("quando") or ""))
            # Se o fio inteiro está resolvido, baixa a invocação
            if all(bool(x.get("resolvido")) for x in fio):
                deve_baixar = True
                motivo = "fio_resolvido"
            else:
                # Se o agente invocado já respondeu depois da invocação, baixa
                for x in fio:
                    x_de = str(x.get("de") or "").strip().lower()
                    x_dt = _dt_iso(x.get("quando"))
                    if alvo and x_de == alvo and inv_dt and x_dt and x_dt >= inv_dt:
                        deve_baixar = True
                        motivo = "respondido_pelo_alvo"
                        break
        elif origem_id and origem_id.startswith(("msg_", "chm_")):
            # Chamado arquivado/removido do canal ativo -> não é mais pendência viva
            deve_baixar = True
            motivo = "origem_arquivada"
        elif (
            str(it.get("origem") or "") in ("patch-aplicado", "frenesi", "goblin-chat-user", "pulso")
            and inv_dt
            and (agora_dt - inv_dt) > timedelta(hours=6)
        ):
            deve_baixar = True
            motivo = "notificacao_expirada_6h"
        elif inv_dt and (agora_dt - inv_dt) > timedelta(hours=24):
            # Invocação avulsa (sem chamado vivo) com mais de 24h -> caducou
            deve_baixar = True
            motivo = "avulsa_expirada_24h"

        if deve_baixar:
            it["estado"] = "lida"
            it["lida_em"] = agora_iso
            it["motivo_baixa"] = motivo
            baixadas += 1

    if baixadas > 0:
        if criar_backup:
            bak = invocacoes_path.with_name(
                f"{invocacoes_path.name}.bak-{agora_dt.strftime('%Y%m%d-%H%M')}"
            )
            if not bak.exists():
                shutil.copy2(invocacoes_path, bak)
        invocacoes_path.write_text(
            json.dumps(inv_data, ensure_ascii=False, indent=2), encoding="utf-8"
        )

    pendentes = sum(
        1 for x in itens if isinstance(x, dict) and str(x.get("estado") or "pendente") == "pendente"
    )
    return {"total": len(itens), "baixadas": baixadas, "pendentes": pendentes}


def listar_atrasadas_completas(
    conn: Any, palacio_mod: Any, dia_hoje: str
) -> list[dict[str, Any]]:
    """Retorna todas as tarefas/obrigações atrasadas reais (sem cortar #74 por janela de 2 dias)."""
    mapa: dict[int, dict[str, Any]] = {}
    for t in palacio_mod.atrasados(conn):
        if (
            t.get("tipo") in ("tarefa", "obrigacao")
            and not t.get("feito")
            and not str(t.get("texto") or "").startswith("Marcus → Auditor")
        ):
            mapa[int(t["id"])] = t
    base_dia = date.fromisoformat(dia_hoje)
    for delta in (2, 1):
        dia_d = (base_dia - timedelta(days=delta)).isoformat()
        for t in palacio_mod.listar(conn, dia_d):
            if (
                t.get("tipo") in ("tarefa", "obrigacao")
                and not t.get("feito")
                and not str(t.get("texto") or "").startswith("Marcus → Auditor")
            ):
                mapa.setdefault(int(t["id"]), t)
    return sorted(mapa.values(), key=lambda x: (str(x.get("dia") or ""), int(x.get("id") or 0)))


def estado_tarefa_rotulo(item: dict[str, Any]) -> str:
    if item.get("feito") or str(item.get("status") or "") == "feito":
        return "feita"
    st = str(item.get("status") or "aberto").lower()
    if st == "fazendo":
        return "fazendo"
    return "aberta"


def rastrear_tarefas_acompanhadas(
    conn: Any, acompanhadas: dict[str, dict[str, Any]]
) -> tuple[dict[str, dict[str, Any]], list[str]]:
    """Compara o estado vivo das tarefas 'Na tocaia' com o snapshot anterior e gera deltas limpos."""
    if not acompanhadas:
        return {}, []

    ids_int: list[int] = []
    for k in acompanhadas:
        try:
            ids_int.append(int(k))
        except ValueError:
            pass
    if not ids_int:
        return {}, []

    placeholders = ",".join("?" for _ in ids_int)
    rows = conn.execute(
        f"SELECT id, dia, texto, status, feito, prioridade FROM palacio_itens WHERE id IN ({placeholders})",
        ids_int,
    ).fetchall()
    vivos = {int(r["id"]): dict(r) for r in rows}

    novo_mapa: dict[str, dict[str, Any]] = {}
    mudancas: list[str] = []
    agora = datetime.now(timezone.utc).isoformat(timespec="seconds")

    for k, prev in acompanhadas.items():
        try:
            tid = int(k)
        except ValueError:
            continue
        cur = vivos.get(tid)
        if not cur:
            continue
        est_atual = estado_tarefa_rotulo(cur)
        dia_atual = str(cur.get("dia") or "")
        titulo = str(cur.get("texto") or prev.get("titulo") or f"Tarefa #{tid}")[:80]

        est_ant = str(prev.get("estado") or "")
        dia_ant = str(prev.get("dia") or "")

        if est_ant and est_atual != est_ant:
            mudancas.append(f"Tarefa #{tid} ({titulo[:42]}): {est_ant} -> {est_atual}")
        if dia_ant and dia_atual and dia_atual != dia_ant:
            mudancas.append(f"Tarefa #{tid} ({titulo[:42]}): adiada {dia_ant[8:10]}/{dia_ant[5:7]} -> {dia_atual[8:10]}/{dia_atual[5:7]}")

        novo_mapa[str(tid)] = {
            "id": tid,
            "titulo": titulo,
            "estado": est_atual,
            "dia": dia_atual,
            "prioridade": str(cur.get("prioridade") or "media"),
            "marcado_em": str(prev.get("marcado_em") or agora),
            "atualizado_em": agora if (est_atual != est_ant or dia_atual != dia_ant) else str(prev.get("atualizado_em") or agora),
        }

    return novo_mapa, mudancas


def resumo_tarefas_na_tocaia(acompanhadas: dict[str, dict[str, Any]]) -> str:
    if not acompanhadas:
        return "nenhuma tarefa marcada na tocaia"
    itens = sorted(acompanhadas.values(), key=lambda x: (str(x.get("dia") or ""), int(x.get("id") or 0)))
    partes = [
        f"#{it['id']} ({str(it.get('titulo') or '')[:42]}, {it.get('estado')}, dia {str(it.get('dia') or '')[8:10]}/{str(it.get('dia') or '')[5:7]})"
        for it in itens[:8]
    ]
    return f"{len(itens)} tarefa(s) na tocaia: " + " | ".join(partes)
