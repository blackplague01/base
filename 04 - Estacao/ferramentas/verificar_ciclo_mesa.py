"""Ciclo de verificacao da Mesa: gamificacao + dialogo de chamados (so leitura).

Uso:
    python "04 - Estacao/ferramentas/verificar_ciclo_mesa.py"

Imprime JSON com placar dos agentes, passes derivados hoje
(em_resposta_a com acao pedida), threads abertas sem resposta e
contagens por prioridade/destinatario. Nao escreve nada.
"""
import sys, json
from collections import Counter
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "visor"))
import atendimento.ponte_muse as pm
import atendimento.chamados_higiene as hig

caixa = pm._ler_caixa_chamados(aplicar_higiene=False)
msgs = caixa.get("mensagens", [])
por_id = {m.get("id"): m for m in msgs}
hoje = datetime.now().date().isoformat()

placar = pm._montar_placar_agentes(caixa, st=pm.api.status())
meta = hig.calcular_meta_do_turno(caixa, placar=placar)

def eh_passe(m):
    pai = por_id.get(m.get("em_resposta_a") or "")
    if not pai:
        return False
    if not str(m.get("acao_requerida") or "").strip():
        return False
    texto = f"{m.get('assunto') or ''} {m.get('mensagem') or ''}".lower()
    if "observado" in texto.split(":", 1)[0]:
        return False
    return m.get("de") != pai.get("de")

passes_hoje = [
    m for m in msgs
    if str(m.get("quando") or "").startswith(hoje) and eh_passe(m)
]

raizes = [m for m in msgs if not m.get("em_resposta_a") or m.get("em_resposta_a") not in por_id]
com_resposta = {m.get("em_resposta_a") for m in msgs if m.get("em_resposta_a")}
abertos = [m for m in msgs if not m.get("resolvido")]

relatorio = {
    "gerado_em": datetime.now().isoformat(timespec="seconds"),
    "placar": placar,
    "meta_do_turno": meta,
    "chamados_total": len(msgs),
    "abertos": len(abertos),
    "abertos_por_para": dict(Counter(str(m.get("para") or "?") for m in abertos)),
    "abertos_por_prioridade": dict(Counter(str(m.get("prioridade") or "?") for m in abertos)),
    "passes_hoje_derivados": len(passes_hoje),
    "passes_hoje_por_agente": dict(Counter(str(m.get("de") or "?") for m in passes_hoje)),
    "raizes_abertas_sem_resposta": sum(
        1 for m in raizes if not m.get("resolvido") and m.get("id") not in com_resposta
    ),
    "raizes_abertas_com_resposta": sum(
        1 for m in raizes if not m.get("resolvido") and m.get("id") in com_resposta
    ),
}
print(json.dumps(relatorio, ensure_ascii=False, indent=1, default=str))
