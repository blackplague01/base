**TIPO** [ts:2026-09-25] [CONTEXT:proposta_narrativa_4_cinematica]
Proposta do Criador (Elias): evoluir o roteiro fixo de teste (	este_dialogo_mordecai_e_raven) para arquitetura de cena completa (4 cenas cinematográficas), isolada, com retroaproveitamento de câmera, texto e background.

==REGRAS DA ARQUITETURA PROPOSTA==
1. **Padrao**: cada cena herda estrutura base (camera dedicada, texto narrativo NARRATIVE_OVERLAY, background/narrativa).
2. **Trigger individual**: cada cena tem seu gatilho próprio (como Black Gate — 	he_black_gate). Nenhum trigger genérico forcado.
3. **Isolamento**: cena não depende de estado do pufe diretamente; usa historia.json apenas para eco, não para controle de cena.
4. **Retroaproveitamento**: estados de câmera, texto e background são reutilizados pelo padrão; só o conteúdo/trigger muda.
5. **Referência**: modulo_narrativa_pufe.md (grafo N0→N1→N2/N3, eco); SanctumChestController.gd (sanctum/altar); MarkerDirector.gd (direção por marker); 	he_black_gate (referência de cena com trigger próprio).

==FONTE==
- Arquivo-fonte: AbismoHubPanel.gd (linha 973 _on_gerar_exemplo_roteiro) — roteiro fixo atual.
- Arquivo-fonte: modulo_narrativa_pufe.md — contrato de cena com animações reais, vozes reais, textos determinísticos.
- Referência: scenes/environments/the_black_gate/ (black gate como modelo de cena isolada com trigger próprio).
- Regra de escrita: 
egras_escrita_e_compreensao.md (registro imediato, nenhuma invenção sem arquivo-fonte).

> **Relacionado:** [[modulo_narrativa_pufe|o módulo de narrativa do pufe]] · [[spec_sanctum_modelo_3_cenas|a especificação das 3 cenas]] · [[evolucao_painel_abismo|o painel evoluído]] · [[story_designer_wwe|o story designer]]
