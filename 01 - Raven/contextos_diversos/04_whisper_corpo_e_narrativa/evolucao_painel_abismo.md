**TIPO** [ts:2026-09-25] [CONTEXT:evolucao_painel_abismo]
Evolução do AbismoHubPanel conforme proposta do Criador (Elias) — agora mostra além das histórias (`historia.json`):
- **Grafo**: fios (sim/nao) do pufe; eco append-only; últimos 40 eventos.
- **Cenas**: `user://cenas/` (pufe_proximidade_01 etc.), animações do `CompanionAnimationCatalog`, vozes do `VoiceBankSubsystem`.
- **Câmara**: posição dedicada por perfil (`perfil.get("camera")`), não nome fixo.
- **Local**: `quarto_master` ou `estudio_master`; `SanctumChest` como âncora.
- **Tamanho**: fade-in 0.35s, permanência = passo (ou 5s diálogo), fade-out 0.35s.
- **Posições**: `StageSlots` (`ActorSlot_A`, `ActorSlot_B`, `DirectorCamera`).
- **Animação**: validada por `resolve_ai_tag` — nunca inventada.
- **Trigger**: próprio por cena (como `Black Gate`).

==REGRAS DO MODELO==
- 3 cenas por ambiente; isoladas; não invadem o pufe diretamente (usam `historia.json` só para eco).
- Cada cena é arquivo `.tscn` com `NARRATIVE_OVERLAY`, câmera dedicada, texto, background.
- Nenhum texto inventado sem arquivo-fonte (`modulo_narrativa_pufe.md` ou novo registro em `contextos_diversos/`).

> **Relacionado:** [[modulo_narrativa_pufe|o módulo de narrativa do pufe]] · [[spec_sanctum_modelo_3_cenas|a especificação das 3 cenas]] · [[raven_sanctum_modelo_2026|o modelo do sanctum]] · [[agendamentos_sanctum_quarta|a obrigação da quarta]]
