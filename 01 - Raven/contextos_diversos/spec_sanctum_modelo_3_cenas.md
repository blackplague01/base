**TIPO** [ts:2026-09-25] [CONTEXT:spec_sanctum_modelo_3_cenas]
Especificação do criador (Elias) para evolução do pufe/cena-modelo em 3 cenas isoladas, retroaproveitáveis, com painel expandido.

==ESPECIFICAÇÃO==
- **Limite**: 3 cenas por ambiente (Quarto / Estúdio).
- **Modelo**: cada ambiente carrega suas 3 cenas (não genérico; isolado por ambiente).
- **Painel evoluído**: além das histórias (`historia.json`), mostra:
  - **Grafo**: fios do pufe / fluxo do roteiro
  - **Cenas**: coreografias (`user://cenas/`), animações reais do catálogo
  - **Câmera**: posição/dedicação por perfil (`perfil.get("camera")`)
  - **Local**: ambiente (`quarto_master` / `estudio_master`)
- **Tamanho**: cada cena define duração (fade-in 0.35s, permanência = passo da cena, fade-out 0.35s; 5s diálogo simples).
- **Posições**: `StageSlots` do Sanctum (`ActorSlot_A`, `ActorSlot_B`, `DirectorCamera`) e markers de cena.
- **Animação**: validação via `CompanionAnimationCatalog.gd` (resolve_ai_tag); nada inventado.
- **Tween**: câmera pode ter tween de entrada; personagens podem usar tween de posição/rotação/escala conforme a animação selecionada.
- **Referência**: `modulo_narrativa_pufe.md` (grafo); `SanctumChestController.gd` (sanctum); `MarkerDirector.gd` (direção); `AbismoHubPanel.gd` (painel); `the_black_gate` (modelo de cena isolada).

==REGRAS==
- Nenhum nome de animação inventado; usar apenas os do catálogo.
- Nenhum texto inventado sem arquivo-fonte; se novo, graver primeiro.
- Cada cena tem trigger próprio (como Black Gate).
- Fallback se cena não existir: fala + pose atual (`marcid` no `MarkerDirector`).

> **Relacionado:** [[modulo_narrativa_pufe|o módulo de narrativa do pufe]] · [[evolucao_painel_abismo|o painel evoluído]] · [[raven_sanctum_modelo_2026|o modelo do sanctum]] · [[agendamentos_sanctum_quarta|a obrigação da quarta]]
