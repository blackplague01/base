#!/usr/bin/env python3
"""Cria (uma vez) o chamado de auditoria da Fase 1 do pulso do Goblin."""
import json
import sys
from pathlib import Path

VISOR = Path(r"C:\Users\marcu\Raven\04 - Estacao\visor")
sys.path.insert(0, str(VISOR))
from atendimento import ponte_muse  # noqa: E402

ASSUNTO = "AUDIT Fase 1 — Bancada do Pulso do Goblin"
MENSAGEM = (
    "Auditoria aberta pela Raven (pedido do Marcus) para fechar a Fase 1 "
    "Bancada do Pulso antes de qualquer Fase 2. Execucao e da Raven; o "
    "Mercurio apenas acompanha/informativo. Partes: 0 baseline na fonte "
    "viva (pulso/diff/hub); 1 rerun um a um dos 47 nao-provedores dos 55 "
    "inconclusivos com o modelo atual; 2 ensinar so lacunas reais de "
    "conteudo via pulso/diff (identidade, comandos, segmentos e rotulos "
    "de via); 3 bateria final + ENSINO/ciclos/portao. Documento: "
    "04 - Estacao/visor/atendimento/goblin/AUDIT-FASE1-PULSO.md. "
    "Latencia/emergencia nao conta como conhecimento; so resposta real "
    "do provider ou consulta previa rotulada conta, cada uma na sua classe."
)


def main() -> int:
    caixa = ponte_muse._ler_caixa_chamados()
    for m in caixa.get("mensagens", []):
        if m.get("assunto") == ASSUNTO and m.get("de") == "Raven":
            print(json.dumps({"ok": True, "duplicado": True, "chamado": m}, ensure_ascii=False))
            return 0
    item = ponte_muse.emitir_chamado_raven(
        ASSUNTO,
        MENSAGEM,
        prioridade="normal",
        categoria="sistema",
        acao_requerida="Acompanhar apenas; execucao e da Raven",
    )
    print(json.dumps({"ok": True, "duplicado": False, "chamado": item}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
