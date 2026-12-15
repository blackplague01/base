"""Higienização, expiração por TTL e arquivamento de chamados no Macbunto."""

from __future__ import annotations

import re

import json
import os
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from . import db

MACBUNTO_HOSTS = ("192.168.15.42", "100.81.143.32")
MACBUNTO_ESTUDIO_HISTORICO = "~/raven/estudio/historico_chamados"
CHAVE_SSH_PADRAO = Path.home() / ".ssh" / "raven_node_ed25519"
HISTORICO_LOCAL_PADRAO = Path(__file__).resolve().parent.parent / "historico_chamados"

_VERBOS_ESPERA = (
    "aguardar", "esperar", "acompanhar", "monitorar", "observar",
    "manter", "ficar atento", "sem ação", "sem acao", "nenhuma ação",
)


def _parse_iso(valor: str) -> datetime | None:
    bruto = str(valor or "").strip()
    if not bruto:
        return None
    if bruto.endswith("Z"):
        bruto = bruto[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(bruto)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def _eh_observado_sem_acao(m: dict[str, Any]) -> bool:
    assunto = str(m.get("assunto") or "").strip().lower()
    corpo = str(m.get("mensagem") or "").strip().lower()
    if not (assunto.startswith("observado:") or corpo.startswith("observado")):
        return False
    cat = str(m.get("categoria") or "geral").strip().lower()
    if cat in {"aprovacao", "incidente", "lead_quente"}:
        return False
    acao = str(m.get("acao_requerida") or "").strip().lower()
    return (not acao) or any(acao.startswith(v) for v in _VERBOS_ESPERA)


def aplicar_expiracao_em_caixa(
    caixa: dict[str, Any],
    *,
    agora: datetime | None = None,
    ttl_observado_horas: float = 2.0,
    forcar_observados: bool = False,
) -> int:
    """Fecha chamados expirados (`expira_em`) ou `Observado:` vencidos. Retorna quantos fechou."""
    ref = agora or datetime.now(timezone.utc)
    msgs = caixa.get("mensagens", [])
    if not isinstance(msgs, list):
        return 0
    fechados = 0
    for m in msgs:
        if m.get("resolvido"):
            continue
        exp = _parse_iso(str(m.get("expira_em") or ""))
        if exp is not None and exp <= ref:
            m["resolvido"] = True
            m["resolvido_em"] = db.iso()
            m["resolvido_por"] = "Expirado"
            fechados += 1
            continue
        if _eh_observado_sem_acao(m):
            criado = _parse_iso(str(m.get("quando") or ""))
            vencido = forcar_observados or (
                criado is not None and (criado + timedelta(hours=ttl_observado_horas) <= ref)
            )
            if vencido:
                m["resolvido"] = True
                m["resolvido_em"] = db.iso()
                m["resolvido_por"] = "Auto-Higiene"
                fechados += 1
    return fechados


def _mesclar_arquivo_mensal(caminho: Path, novos: list[dict[str, Any]]) -> list[dict[str, Any]]:
    existentes: list[dict[str, Any]] = []
    if caminho.is_file():
        try:
            bruto = json.loads(caminho.read_text(encoding="utf-8"))
            if isinstance(bruto, dict) and isinstance(bruto.get("mensagens"), list):
                existentes = bruto["mensagens"]
        except (OSError, ValueError):
            existentes = []
    por_id: dict[str, dict[str, Any]] = {}
    for item in existentes + novos:
        cid = str(item.get("id") or "")
        if cid:
            por_id[cid] = item
    consolidado = list(por_id.values())
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(
        json.dumps(
            {
                "atualizado_em": db.iso(),
                "total": len(consolidado),
                "mensagens": consolidado,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    return consolidado


def _enviar_para_macbunto(arquivo_local: Path, nome_arquivo: str) -> str:
    """Envia o lote higienizado para `~/raven/estudio/historico_chamados/` via SCP."""
    if os.environ.get("RAVEN_SKIP_MACBUNTO_SYNC") == "1":
        return "ignorado_teste"
    if not CHAVE_SSH_PADRAO.is_file():
        return "chave_ssh_ausente"

    for host in MACBUNTO_HOSTS:
        try:
            mk = subprocess.run(
                [
                    "ssh",
                    "-i", str(CHAVE_SSH_PADRAO),
                    "-o", "BatchMode=yes",
                    "-o", "ConnectTimeout=3",
                    f"desktop@{host}",
                    f"mkdir -p {MACBUNTO_ESTUDIO_HISTORICO}",
                ],
                capture_output=True,
                text=True,
                timeout=6,
            )
            if mk.returncode != 0:
                continue
            scp = subprocess.run(
                [
                    "scp",
                    "-i", str(CHAVE_SSH_PADRAO),
                    "-o", "BatchMode=yes",
                    "-o", "ConnectTimeout=4",
                    str(arquivo_local),
                    f"desktop@{host}:{MACBUNTO_ESTUDIO_HISTORICO}/{nome_arquivo}",
                ],
                capture_output=True,
                text=True,
                timeout=10,
            )
            if scp.returncode == 0:
                return f"desktop@{host}:{MACBUNTO_ESTUDIO_HISTORICO}/{nome_arquivo}"
        except (OSError, subprocess.SubprocessError):
            continue
    return "macbunto_inacessivel_copia_local"


def higienizar_caixa(
    caixa: dict[str, Any],
    *,
    manter_resolvidos: int = 12,
    forcar_observados: bool = True,
    historico_dir: Path | None = None,
    sincronizar_macbunto: bool = True,
) -> dict[str, Any]:
    """Expira vencidos, fecha `Observado:` antigos e arquiva resolvidos excedentes no Macbunto."""
    auto_fechados = aplicar_expiracao_em_caixa(caixa, forcar_observados=forcar_observados)
    msgs = caixa.get("mensagens", [])
    abertos = [m for m in msgs if not m.get("resolvido")]
    resolvidos = [m for m in msgs if m.get("resolvido")]

    manter = max(0, int(manter_resolvidos))
    if manter == 0:
        arquivar = resolvidos
        manter_lista = []
    elif len(resolvidos) > manter:
        arquivar = resolvidos[:-manter]
        manter_lista = resolvidos[-manter:]
    else:
        arquivar = []
        manter_lista = resolvidos

    destino_macbunto = ""
    arquivo_local_str = ""
    if arquivar:
        mes = datetime.now(timezone.utc).strftime("%Y-%m")
        nome_arq = f"chamados_{mes}.json"
        pasta_hist = historico_dir or HISTORICO_LOCAL_PADRAO
        arq_local = pasta_hist / nome_arq
        _mesclar_arquivo_mensal(arq_local, arquivar)
        arquivo_local_str = str(arq_local)
        if sincronizar_macbunto:
            destino_macbunto = _enviar_para_macbunto(arq_local, nome_arq)

    # Preserva a ordem cronológica relativa dos itens mantidos
    ids_mantidos = {str(m.get("id") or "") for m in abertos + manter_lista}
    caixa["mensagens"] = [m for m in msgs if str(m.get("id") or "") in ids_mantidos]

    return {
        "ok": True,
        "auto_fechados": auto_fechados,
        "arquivados": len(arquivar),
        "abertos_restantes": len(abertos),
        "resolvidos_restantes": len(manter_lista),
        "total_restantes": len(caixa["mensagens"]),
        "arquivo_local": arquivo_local_str,
        "destino_macbunto": destino_macbunto,
    }


def _patente_por_xp(xp: int, agente: str) -> dict[str, Any]:
    xp_limpo = max(0, int(xp))
    nivel = 1 + (xp_limpo // 500)
    piso = (nivel - 1) * 500
    teto = nivel * 500
    titulos_raven = ("Acólita", "Forjadora", "Arquiteta", "Soberana", "Guardiã Soberana")
    titulos_merc = ("Arauto", "Mensageiro", "Emissário", "Azougue", "Arauto Supremo")
    lista = titulos_raven if agente == "raven" else titulos_merc
    titulo = lista[min(nivel - 1, len(lista) - 1)]
    span = max(1, teto - piso)
    pct = min(100, max(0, round(((xp_limpo - piso) / span) * 100)))
    return {
        "xp": xp_limpo,
        "nivel": nivel,
        "titulo": titulo,
        "proximo_xp": teto,
        "progresso_pct": pct,
    }


REGRAS_GAMIFICACAO_MERCURIO: dict[str, Any] = {
    "principio": (
        "XP/Bits e patente medem aderência real à skill do Mercúrio — não basta fechar chamados."
    ),
    "tabela_xp": {
        "missao_concluida": 10,
        "campanha_publicada": 25,
        "conquista_insignia": 50,
        "correcao_divergencia": 15,
        "xp_por_nivel": 500,
    },
    "pilares": [
        {
            "codigo": "comparar_com_sistema",
            "peso": 3,
            "titulo": "Comparar respostas com o sistema ao vivo",
            "regra": (
                "Consultar /muse/index, /muse/status, /muse/clientes, /muse/agenda, "
                "/muse/pauta-agenda, /muse/entregas e ferramentas MCP (palacio_ler, "
                "palacio_buscar, assets_listar) antes de responder; nunca inventar números, "
                "prazos ou rankings."
            ),
        },
        {
            "codigo": "profissionalismo",
            "peso": 3,
            "titulo": "Profissionalismo, sigilo e alçada do estúdio",
            "regra": (
                "Exigir aval explícito do Marcus antes de DM, post, agenda ou cobrança; "
                "zero PII/token em texto ou Drive; preservar piso R$ 200/h sem abrir conta "
                "por hora ao cliente; sinal pago antes do esboço."
            ),
        },
        {
            "codigo": "redes_sociais_e_arte",
            "peso": 4,
            "titulo": "Atuação de redes sociais (@artofblackplague) e arte",
            "regra": (
                "Seguir estética Blackwork/Sketch/Dark Art (MASTER PLAN e ideias-profissionais), "
                "respeitar vocabulário proibido (sem 'catálogo', 'promoção', 'Laia Flash'), "
                "usar somente os 62 PNGs e ArtOfBlackPlague_Projetos_Exclusivos.pdf, e concluir "
                "entregas de publicação/criação com link_publicado."
            ),
        },
    ],
}


def calcular_placar_agentes(
    caixa: dict[str, Any],
    *,
    historico_dir: Path | None = None,
    palacio_feitas: int = 0,
    entregas_arte_feitas: int = 0,
) -> dict[str, Any]:
    """Calcula missões concluídas, abertas, XP, patente e regras oficiais dos agentes."""
    por_id: dict[str, dict[str, Any]] = {}
    pasta = historico_dir or HISTORICO_LOCAL_PADRAO
    if pasta.is_dir():
        for arq in sorted(pasta.glob("chamados_*.json")):
            try:
                bruto = json.loads(arq.read_text(encoding="utf-8"))
                for item in bruto.get("mensagens", []) if isinstance(bruto, dict) else []:
                    cid = str(item.get("id") or "")
                    if cid:
                        por_id[cid] = item
            except (OSError, ValueError):
                continue

    for item in caixa.get("mensagens", []):
        cid = str(item.get("id") or "")
        if cid:
            por_id[cid] = item

    raven_conc = int(palacio_feitas)
    raven_abertas = 0
    raven_estouradas = 0
    raven_missoes_xp = int(palacio_feitas) * 10
    raven_corr_xp = 0
    raven_bonus_marcus_xp = 0

    arte_conc = max(0, int(entregas_arte_feitas))
    merc_conc = arte_conc
    merc_abertas = 0
    merc_estouradas = 0
    merc_missoes_xp = arte_conc * 10
    merc_corr_xp = 0
    merc_bonus_marcus_xp = 0

    agora_dt = datetime.now(timezone.utc)

    def _esta_estourado(item: dict[str, Any]) -> bool:
        prazo_dt = _parse_iso(item.get("prazo_em"))
        if prazo_dt is not None:
            return prazo_dt < agora_dt
        if str(item.get("prioridade") or "").lower() in ("urgente", "alta"):
            criado_dt = _parse_iso(item.get("quando"))
            if criado_dt is not None:
                return (agora_dt - criado_dt).total_seconds() > 6 * 3600
        return False

    def _credito_por_snapshot(m: dict[str, Any]) -> tuple[int, int, int] | None:
        """Credito (missoes, correcoes, bonus) a partir do xp_ganho guardado no fecho.

        O snapshot ja inclui base+extra-penalidade; o extra continua a contar
        no balde bonus_marcus sem duplicar. Sem snapshot, o chamador usa a
        formula antiga (totais historicos intactos)."""
        snap = m.get("xp_ganho")
        if snap is None:
            return None
        total = max(0, int(snap))
        extra = max(0, int(m.get("xp_bonus") or 0))
        return max(0, total - extra), 0, min(extra, total)

    for m in por_id.values():
        resolvido = bool(m.get("resolvido"))
        obs = _eh_observado_sem_acao(m)
        prio = str(m.get("prioridade") or "normal").lower()
        eh_correcao = prio in ("urgente", "alta") or str(m.get("categoria") or "").lower() == "incidente"
        de = str(m.get("de") or "")
        para = str(m.get("para") or "")

        xp_marcus = max(0, int(m.get("xp_bonus") or 0))
        if para == "Raven":
            if resolvido:
                cred = _credito_por_snapshot(m)
                if cred is not None:
                    if not obs:
                        raven_conc += 1
                    raven_missoes_xp += cred[0]
                    raven_corr_xp += cred[1]
                    raven_bonus_marcus_xp += cred[2]
                elif not obs:
                    raven_conc += 1
                    raven_missoes_xp += 10
                    if eh_correcao:
                        raven_corr_xp += 15
                    raven_bonus_marcus_xp += xp_marcus
                else:
                    raven_bonus_marcus_xp += xp_marcus
            else:
                if not obs:
                    raven_abertas += 1
                    if _esta_estourado(m):
                        raven_estouradas += 1
        elif para == "Mercurio":
            if resolvido:
                cred = _credito_por_snapshot(m)
                if cred is not None:
                    merc_conc += 1
                    merc_missoes_xp += cred[0]
                    merc_corr_xp += cred[1]
                    merc_bonus_marcus_xp += cred[2]
                else:
                    merc_conc += 1
                    merc_missoes_xp += 10
                    if eh_correcao:
                        merc_corr_xp += 15
                    merc_bonus_marcus_xp += xp_marcus
            else:
                merc_abertas += 1
                if _esta_estourado(m):
                    merc_estouradas += 1
        elif de == "Mercurio" and resolvido and not obs:
            cred = _credito_por_snapshot(m)
            if cred is not None:
                merc_conc += 1
                merc_missoes_xp += cred[0]
                merc_corr_xp += cred[1]
                merc_bonus_marcus_xp += cred[2]
            else:
                merc_conc += 1
                merc_missoes_xp += 10
                if eh_correcao:
                    merc_corr_xp += 15
                merc_bonus_marcus_xp += xp_marcus

    def _combo_e_sla(concluidas: int, abertas: int, estouradas: int) -> tuple[float, dict[str, Any]]:
        if estouradas > 0:
            combo = 1.0
        elif concluidas >= 20:
            combo = 1.5
        elif concluidas >= 5:
            combo = 1.25
        else:
            combo = 1.0
        return combo, {
            "no_prazo": max(0, abertas - estouradas),
            "estouradas": estouradas,
            "bonus_velocidade_xp": 15 if estouradas == 0 else 0,
        }

    raven_combo, raven_sla = _combo_e_sla(raven_conc, raven_abertas, raven_estouradas)
    merc_combo, merc_sla = _combo_e_sla(merc_conc, merc_abertas, merc_estouradas)

    mapa_drive = Path(r"I:\Meu Drive\mercurio\01 - Raven para Mercurio\MAPA_COMPLETO_COMO_FUNCIONA.md")
    insignias_base = [
        {
            "codigo": "ponte_viva",
            "nome": "Ponte Viva",
            "xp": 50,
            "desbloqueada": True,
            "criterio": "Integração ativa com /health 200 e Tailscale Funnel/Serve no ar",
        },
        {
            "codigo": "mapa_completo",
            "nome": "Mapa Completo",
            "xp": 50,
            "desbloqueada": mapa_drive.is_file(),
            "criterio": "MAPA_COMPLETO_COMO_FUNCIONA.md entregue no Drive e canônico",
        },
        {
            "codigo": "portao_aberto",
            "nome": "Portão Aberto",
            "xp": 50,
            "desbloqueada": True,
            "criterio": "Acesso remoto (:8443 / Funnel) validado no aparelho do Marcus",
        },
    ]
    insignias_xp = sum(i["xp"] for i in insignias_base if i["desbloqueada"])

    raven_xp = raven_missoes_xp + raven_corr_xp + insignias_xp + raven_bonus_marcus_xp
    merc_xp = merc_missoes_xp + merc_corr_xp + insignias_xp + merc_bonus_marcus_xp

    buffs_ativos = [
        {
            "codigo": "xp_dobrado_campanha",
            "nome": "XP Dobrado · Próxima Missão",
            "efeito": "Registro de bônus ativo após desbloqueio de insígnia (sem ação automática)",
            "ativo": insignias_xp >= 100,
        },
        {
            "codigo": "radar_prioritario",
            "nome": "Radar Prioritário 24h",
            "efeito": "Fila crítica monitorada em tempo real na Estação",
            "ativo": raven_abertas == 0 or merc_abertas == 0,
        },
    ]

    return {
        "raven": {
            "concluidas": raven_conc,
            "abertas": raven_abertas,
            "cargo": "Guardiã",
            "combo": raven_combo,
            "sla": raven_sla,
            "xp_detalhe": {
                "missoes_xp": raven_missoes_xp,
                "correcoes_xp": raven_corr_xp,
                "insignias_xp": insignias_xp,
                "bonus_marcus_xp": raven_bonus_marcus_xp,
                "campanhas_xp": 0,
            },
            "insignias": insignias_base,
            "buffs": buffs_ativos,
            **_patente_por_xp(raven_xp, "raven"),
        },
        "mercurio": {
            "concluidas": merc_conc,
            "abertas": merc_abertas,
            "entregas_arte": arte_conc,
            "cargo": "Mensageiro",
            "combo": merc_combo,
            "sla": merc_sla,
            "xp_detalhe": {
                "missoes_xp": merc_missoes_xp,
                "correcoes_xp": merc_corr_xp,
                "insignias_xp": insignias_xp,
                "bonus_marcus_xp": merc_bonus_marcus_xp,
                "campanhas_xp": 0,
            },
            "insignias": insignias_base,
            "buffs": buffs_ativos,
            **_patente_por_xp(merc_xp, "mercurio"),
        },
        "regras_gamificacao": REGRAS_GAMIFICACAO_MERCURIO,
    }


def calcular_meta_do_turno(
    caixa: dict[str, Any],
    *,
    placar: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Devolve a próxima tarefa prioritária e recompensa/SLA por agente para eliminar esperas."""
    ordem_prio = {"urgente": 0, "alta": 1, "normal": 2, "baixa": 3}

    _por_id_meta = {m.get("id"): m for m in caixa.get("mensagens", []) if m.get("id")}

    def _raiz_meta(m: dict[str, Any]) -> dict[str, Any]:
        vistos_m: set[str] = set()
        atual_m = m
        while True:
            pai_m = str(atual_m.get("em_resposta_a") or "")
            if not pai_m or pai_m in vistos_m or pai_m not in _por_id_meta:
                return atual_m
            vistos_m.add(str(atual_m.get("id") or ""))
            atual_m = _por_id_meta[pai_m]

    def _esta_pausado_meta(m: dict[str, Any]) -> bool:
        ps = _raiz_meta(m).get("pausas") or []
        return bool(ps) and not ps[-1].get("ate")

    def _melhor_para(alvo: str, combo: float) -> dict[str, Any] | None:
        candidatos = [
            m
            for m in caixa.get("mensagens", [])
            if not m.get("resolvido")
            and str(m.get("para") or "") == alvo
            and not _eh_observado_sem_acao(m)
            and not _esta_pausado_meta(m)
        ]
        if not candidatos:
            return None
        candidatos.sort(
            key=lambda m: (
                ordem_prio.get(str(m.get("prioridade") or "normal").lower(), 2),
                str(m.get("quando") or ""),
            )
        )
        top = candidatos[0]
        prio = str(top.get("prioridade") or "normal").lower()
        base_xp = 25 if prio in ("urgente", "alta") else 10
        bonus_m = max(0, int(top.get("xp_bonus") or 0))
        recompensa = round((base_xp + bonus_m) * combo)
        return {
            "id": top.get("id"),
            "assunto": top.get("assunto"),
            "prioridade": prio,
            "prazo_em": top.get("prazo_em") or "",
            "recompensa_xp": recompensa,
            "combo_ativo": combo,
            "diretriz": f"Concluir {top.get('id')} no prazo para ganhar +{recompensa} XP (combo {combo}x).",
        }

    p_raven = (placar or {}).get("raven", {})
    p_merc = (placar or {}).get("mercurio", {})
    return {
        "raven": _melhor_para("Raven", float(p_raven.get("combo", 1.0))),
        "mercurio": _melhor_para("Mercurio", float(p_merc.get("combo", 1.0))),
    }


def montar_urgentes_lista(
    msgs: list[dict[str, Any]],
    prioritarios_msgs: list[dict[str, Any]],
    eh_urgente_fn: Any,
) -> list[dict[str, Any]]:
    """Agrupa fios prioritários para o Radar preservando estado individual em fios mistos."""
    por_id = {m.get("id"): m for m in msgs if m.get("id")}

    def _raiz_de(m: dict[str, Any]) -> dict[str, Any]:
        vistos: set[str] = set()
        atual = m
        while atual is not None:
            pai = str(atual.get("em_resposta_a") or "")
            if not pai or pai in vistos or pai not in por_id:
                return atual
            vistos.add(str(atual.get("id") or ""))
            atual = por_id[pai]
        return m

    todos_por_raiz: dict[str, list[dict[str, Any]]] = {}
    for m in msgs:
        rid_m = str(_raiz_de(m).get("id") or "")
        if rid_m:
            todos_por_raiz.setdefault(rid_m, []).append(m)

    threads: dict[str, dict[str, Any]] = {}
    for m in prioritarios_msgs:
        r = _raiz_de(m)
        rid = str(r.get("id") or "")
        slot = threads.setdefault(rid, {"raiz": r, "membros": []})
        slot["membros"].append(m)

    urgentes_lista: list[dict[str, Any]] = []
    for rid, slot in threads.items():
        raiz = slot["raiz"]
        membros = slot["membros"]
        todos_fio = sorted(
            todos_por_raiz.get(rid, [raiz]),
            key=lambda x: str(x.get("quando") or ""),
        )
        filhas_fio = [x for x in todos_fio if x.get("id") != rid]
        prio_aberta = (
            "urgente"
            if any(eh_urgente_fn(x) for x in membros)
            else (
                "alta"
                if any(str(x.get("prioridade") or "").lower() == "alta" for x in membros)
                else "normal"
            )
        )
        item = dict(raiz)
        if not item.get("resolvido"):
            item["prioridade"] = prio_aberta
        item["_thread_prio_aberta"] = prio_aberta
        item["_thread_msgs"] = len(membros)
        item["_thread_abertos"] = sum(1 for x in todos_fio if not x.get("resolvido"))
        item["_thread_resolvidos"] = sum(1 for x in todos_fio if x.get("resolvido"))
        item["_thread_pecas"] = [
            {
                "id": x.get("id"),
                "de": x.get("de"),
                "para": x.get("para"),
                "quando": x.get("quando"),
                "assunto": x.get("assunto") or "",
                "mensagem": str(x.get("mensagem") or "")[:360],
                "acao_requerida": x.get("acao_requerida") or "",
                "prioridade": x.get("prioridade") or "normal",
                "modo": x.get("modo") or "",
                "resolvido": bool(x.get("resolvido")),
                "resolvido_em": x.get("resolvido_em") or "",
                "resolvido_por": x.get("resolvido_por") or "",
                "pausas": x.get("pausas") or [],
            }
            for x in filhas_fio
        ]
        item["_thread_ultima"] = max(
            [str(raiz.get("quando") or "")] + [str(x.get("quando") or "") for x in todos_fio]
        )
        urgentes_lista.append(item)
    urgentes_lista.sort(key=lambda x: x.get("_thread_ultima") or "", reverse=True)
    return urgentes_lista


_INVOCACOES_MESA_PATH = Path(__file__).resolve().parent / "invocacoes_goblin.json"


def _normalizar_agente_mesa(valor: Any) -> str:
    bruto = str(valor or "").strip()
    low = bruto.lower()
    if low in ("cao", "cão", "auditora", "cao auditora"):
        return "Cão"
    if low.startswith("mercur"):
        return "Mercurio"
    if low == "raven":
        return "Raven"
    if low == "marcus":
        return "Marcus"
    return bruto


def _eh_da_cao(msg: dict[str, Any]) -> bool:
    de = str(msg.get("de") or "").strip().lower()
    if de in ("cao", "cão"):
        return True
    assunto = str(msg.get("assunto") or "")
    corpo = str(msg.get("mensagem") or "")
    if re.search(r"(?:^|\[|\b)(?:c[aã]o\s*[—:\-]|ordem\s+da\s+c[aã]o|auditoria\s+da\s+c[aã]o|—\s*c[aã]o\b)", f"{assunto}\n{corpo[-160:]}", re.I):
        return True
    return False


def _classificar_tipo_mesa(msg: dict[str, Any]) -> str:
    cat = str(msg.get("categoria") or "").strip().lower()
    assunto = str(msg.get("assunto") or "").lower()
    if cat == "campanha" or "campanha" in assunto:
        return "campanha"
    if cat == "post" or re.search(r"\b(?:post|story|stories|palco|publica[cç]|carrossel|reel)\b", assunto):
        return "post"
    if re.search(r"\b(?:projeto|nova\s+rota|camada\s+\d|criar\s+|feature)\b", assunto):
        return "projeto"
    if re.search(r"\b(?:ajuste|fix|corrig|melhor|bug|cerca|filtro|migalha|limpeza|higiene|radar|mesa)\b", assunto):
        return "ajuste"
    if cat in ("sistema", "geral"):
        return cat
    return "geral"


def _leases_ativos_por_fio(inv_path: Path = _INVOCACOES_MESA_PATH, agora: datetime | None = None) -> dict[str, dict[str, Any]]:
    agora_utc = agora or datetime.now(timezone.utc)
    try:
        dados = json.loads(inv_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    mapa: dict[str, dict[str, Any]] = {}
    for inv in dados.get("invocacoes") or []:
        if str(inv.get("estado") or "") != "em_curso":
            continue
        fio_id = str(inv.get("fio_id") or "").strip()
        if not fio_id:
            continue
        exp_str = str(inv.get("lease_expira_em") or "").replace("Z", "+00:00")
        try:
            exp = datetime.fromisoformat(exp_str)
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp <= agora_utc:
                continue
        except ValueError:
            pass
        desde_str = str(inv.get("pegou_em") or inv.get("quando") or "").replace("Z", "+00:00")
        mins = 0
        try:
            ini = datetime.fromisoformat(desde_str)
            if ini.tzinfo is None:
                ini = ini.replace(tzinfo=timezone.utc)
            mins = max(0, int((agora_utc - ini).total_seconds() // 60))
        except ValueError:
            mins = 0
        mapa[fio_id] = {
            "executando_por": _normalizar_agente_mesa(inv.get("citado") or inv.get("dono") or "Raven"),
            "executando_desde": str(inv.get("pegou_em") or inv.get("quando") or ""),
            "executando_min": mins,
        }
    return mapa


def enriquecer_chamados_mesa(
    mensagens: list[dict[str, Any]],
    *,
    inv_path: Path = _INVOCACOES_MESA_PATH,
    agora: datetime | None = None,
    sino_acompanhados: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    """Enriquece cada chamado para a aba Mesa com dono (incl. Cao), estado vivo/lease e tipo."""
    leases = _leases_ativos_por_fio(inv_path=inv_path, agora=agora)
    if sino_acompanhados is None:
        try:
            sino_acompanhados = json.loads((Path(__file__).resolve().parent / "pulso_goblin.json").read_text(encoding="utf-8")).get("sino_acompanhados") or {}
        except (OSError, ValueError, AttributeError):
            sino_acompanhados = {}
    saida: list[dict[str, Any]] = []
    for m in mensagens:
        item = dict(m)
        cid = str(item.get("id") or "")
        pai_id = str(item.get("em_resposta_a") or "")
        de_ef = "Cão" if _eh_da_cao(item) else _normalizar_agente_mesa(item.get("de") or "")
        para_ef = _normalizar_agente_mesa(item.get("para") or "")
        item["de_efetivo"] = de_ef
        item["para_efetivo"] = para_ef
        item["responsavel"] = para_ef or "Raven"
        item["codigo_curto"] = f"#{cid.rsplit('_', 1)[-1][:6]}" if cid else ""
        item["tipo_mesa"] = _classificar_tipo_mesa(item)
        _vp = item.get("visto_por") if isinstance(item.get("visto_por"), dict) else {}
        _sg = item.get("sino_goblin") if isinstance(item.get("sino_goblin"), dict) else {}
        _sino_visto = str(_sg.get("quando") or _vp.get("Goblin") or "")
        if not _sino_visto and cid in leases:
            _sino_visto = str(leases[cid].get("executando_desde") or "")
        item["sino_visto_em"] = _sino_visto
        item["sino_modo"] = str(_sg.get("modo") or ("visto" if _sino_visto else ""))

        if item.get("resolvido"):
            item["estado_mesa"] = "fechado"
            item["fechado_por"] = _normalizar_agente_mesa(item.get("resolvido_por") or "")
        else:
            lease = leases.get(cid) or (leases.get(pai_id) if pai_id else None)
            if lease:
                item["estado_mesa"] = "em_execucao"
                item.update(lease)
            else:
                txt_all = f"{item.get('assunto') or ''} {item.get('acao_requerida') or ''}"
                eh_aguard = (
                    str(item.get("categoria") or "").lower() == "aprovacao"
                    or para_ef == "Marcus"
                    or bool(re.search(r"\b(?:aguardando|aval|decis[aã]o|aprova[cç][aã]o|bloquead)\b", txt_all, re.I))
                )
                if eh_aguard:
                    item["estado_mesa"] = "aguardando"
                    if re.search(r"\bmarcus\b", txt_all, re.I) or para_ef == "Marcus":
                        quem = "Marcus"
                    elif re.search(r"\bc[aã]o\b", txt_all, re.I):
                        quem = "Cão"
                    else:
                        quem = para_ef or "Marcus"
                    item["aguardando_quem"] = f"aguardando {quem}"
                else:
                    # Reaberto (Cao, 14/12): o mapa do pulso guarda a transicao
                    # fechado->aberto; enquanto ela for a ultima vista, o fio
                    # fica neste estado de regressao (nao e filtro novo de base).
                    item["estado_mesa"] = "reaberto" if str((sino_acompanhados or {}).get(cid) or "") == "reaberto" else "aberto"
        saida.append(item)
    return saida


def marcar_visto_goblin(
    payload: dict[str, Any],
    *,
    chamados_path: Path | None = None,
    lacunas_path: Path | None = None,
) -> dict[str, Any]:
    """Regista ciencia ou acompanhamento para destilacao do Goblin no chamado.

    modo="visto": ciencia silenciosa (goblin-visto.mp4).
    modo="acompanhando": ativa goblin-curioso-acompanhando.mp4 e grava contexto
    estruturado sem PII em lacunas_goblin.json para destilacao.
    """
    alvo_id = str((payload or {}).get("id") or "").strip()
    if not alvo_id:
        raise ValueError("id do chamado obrigatorio")
    modo = str((payload or {}).get("modo") or "acompanhando").strip().lower()
    if modo not in ("visto", "acompanhando"):
        modo = "acompanhando"
    caminho = chamados_path or (Path(__file__).resolve().parent.parent / "canal_chamados_mercurio.json")
    dados = json.loads(caminho.read_text(encoding="utf-8"))
    msgs = dados.get("mensagens") or []
    agora_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
    alvo_msg = None
    for m in msgs:
        if str(m.get("id") or "") == alvo_id:
            vp = m.get("visto_por") if isinstance(m.get("visto_por"), dict) else {}
            vp["Goblin"] = agora_iso
            m["visto_por"] = vp
            de_ef = "Cão" if _eh_da_cao(m) else _normalizar_agente_mesa(m.get("de") or "")
            para_ef = _normalizar_agente_mesa(m.get("para") or "") or "Raven"
            tipo_m = _classificar_tipo_mesa(m)
            cod = f"#{alvo_id.rsplit('_', 1)[-1][:6]}"
            m["sino_goblin"] = {
                "modo": modo,
                "quando": agora_iso,
                "codigo": cod,
                "dono": de_ef,
                "responsavel": para_ef,
                "tipo": tipo_m,
            }
            alvo_msg = m
            break
    if alvo_msg is None:
        raise ValueError("chamado nao encontrado")
    caminho.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")

    lacuna_gravada = False
    if modo == "acompanhando":
        try:
            try:
                from . import goblin_v2 as _gv2
            except ImportError:
                import goblin_v2 as _gv2
            lp = lacunas_path or (Path(__file__).resolve().parent / "lacunas_goblin.json")
            try:
                ld = json.loads(lp.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                ld = {"lacunas": [], "correcoes": []}
            if not isinstance(ld, dict):
                ld = {"lacunas": [], "correcoes": []}
            lista = list(ld.get("lacunas") or [])
            sg = alvo_msg["sino_goblin"]
            assunto_limpo, _ = _gv2.cercar_saida_boca(str(alvo_msg.get("assunto") or ""), limite=180)
            acao_limpa, _ = _gv2.cercar_saida_boca(str(alvo_msg.get("acao_requerida") or ""), limite=140)
            pergunta = f"[{sg['codigo']}] {assunto_limpo}".strip()[:240]
            motivo = (
                f"destilacao Mesa ({sg['tipo']} · dono:{sg['dono']} · resp:{sg['responsavel']})"
                + (f" — {acao_limpa}" if acao_limpa else "")
            )[:240]
            if not any(str(x.get("pergunta") or "").startswith(f"[{sg['codigo']}]") for x in lista):
                lista.insert(0, {
                    "pergunta": pergunta,
                    "motivo": motivo,
                    "quando": agora_iso,
                    "origem": "mesa_sino",
                    "codigo": sg["codigo"],
                    "dono": sg["dono"],
                    "responsavel": sg["responsavel"],
                    "tipo": sg["tipo"],
                })
                ld["lacunas"] = lista[:50]
                lp.write_text(json.dumps(ld, ensure_ascii=False, indent=2), encoding="utf-8")
                lacuna_gravada = True
        except Exception:
            lacuna_gravada = False

    return {
        "ok": True,
        "id": alvo_id,
        "modo": modo,
        "sino_visto_em": agora_iso,
        "sino_goblin": alvo_msg["sino_goblin"],
        "lacuna_gravada": lacuna_gravada,
    }


def rastrear_chamados_vistos_goblin(
    mensagens: list[dict[str, Any]],
    mapa_anterior: dict[str, str] | None,
    *,
    inv_path: Path = _INVOCACOES_MESA_PATH,
    agora: datetime | None = None,
) -> tuple[dict[str, str], list[str]]:
    """Acompanha chamados marcados com o sino do Goblin e sinaliza mudancas de estado."""
    ant = dict(mapa_anterior or {})
    enr = enriquecer_chamados_mesa(mensagens, inv_path=inv_path, agora=agora, sino_acompanhados=ant)
    novo_mapa: dict[str, str] = {}
    mudancas: list[str] = []
    for item in enr:
        cid = str(item.get("id") or "")
        if not cid:
            continue
        if not str(item.get("sino_visto_em") or ""):
            continue
        est = str(item.get("estado_mesa") or "aberto")
        # Reaberto (Cao, 14/12): fechado que volta a aberto e' regressao — reage
        # 1x, guarda o estado no mapa do pulso e volta ao fluxo sem repetir.
        if ant.get(cid) == "fechado" and est == "aberto":
            novo_mapa[cid] = "reaberto"
            assunto_r = " ".join(str(item.get("assunto") or "chamado").split())[:56]
            mudancas.append(f"Sino: «{assunto_r}» reabriu após fechado (regressão) — vigia reacende")
            continue
        novo_mapa[cid] = est
        if cid in ant and ant[cid] != est:
            assunto = " ".join(str(item.get("assunto") or "chamado").split())[:56]
            if est == "em_execucao":
                quem = item.get("executando_por") or "agente"
                mudancas.append(f"Sino: «{assunto}» entrou em execução ({quem})")
            elif est == "fechado":
                quem = item.get("fechado_por") or item.get("resolvido_por") or "agente"
                mudancas.append(f"Sino: «{assunto}» foi fechado por {quem}")
            elif est == "aguardando":
                quem = item.get("aguardando_quem") or "aguardando"
                mudancas.append(f"Sino: «{assunto}» passou para {quem}")
            else:
                mudancas.append(f"Sino: «{assunto}» mudou {ant[cid]} → {est}")
    return novo_mapa, mudancas


def deve_nascer_resolvido(item: dict[str, Any]) -> bool:
    """Regra de fecho da Cao (#f45245): relatos Observado/briefing e respostas de fecho
    sem acao_requerida ja nascem resolvidos para nao inflarem abertos/nao lidos."""
    if str(item.get("acao_requerida") or "").strip():
        return False
    assunto = str(item.get("assunto") or "").strip()
    modo = str(item.get("modo") or "").strip().lower()
    if modo == "fecho":
        return True
    if re.match(r"^(?:observado|briefing|relato|sync|fecho)\b", assunto, re.I):
        return True
    if item.get("em_resposta_a") and re.search(r"\bfecho\b", assunto, re.I):
        return True
    return False
