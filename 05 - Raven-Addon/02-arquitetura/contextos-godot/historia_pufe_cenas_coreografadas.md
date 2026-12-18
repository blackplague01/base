**O FIO QUE ESCOLHE A CENA — CONTRATO DE CONTEXTO** [ts:2026-09-23] [CONTEXT:historia_pufe_cenas]

Fonte viva: `scenes/environments/quarto/scripts/MarkerDirector.gd` — Fio da História (linhas 42-52, 218-229, 695-750) + o gancho `scene_trigger` (linhas 305-317). Executor das cenas: `SceneChoreographerSubsystem` (`trigger` por gatilho ou nome de cena). Ateliê onde as cenas nascem: `MirrorStudioSubsystem` (estúdio do espelho) → `SceneSequenceResource` gravadas em `user://cenas/<nome>.tres`.

CICLO DO CONTEXTO (interação inicial — a história muda a cena)::

1. Primeira visita ao pufe → diálogo binário SIM/NÃO (`SceneChoiceHUD` ou porta chat) → `apply_choice` grava o ramo em `historia.json` (append-only, gate selado: `_active_marker == "pufe_cama"`).
2. Reencontro → `MarkerDirector` lê o ÚLTIMO evento do fio (linha 222) e arma `_raven_reencontro_choice` — a história ecoa, ela não se repete.
3. O contexto decide a CENA: a última escolha seleciona uma coreografia, e a cena toca via `SceneChoreographer` (`trigger`, ex.: perfil do arquétipo `behaviors["pufe_reencontro"] = "pufe_reencontro_proximidade"`).

TABELA DETERMINÍSTICA (tudo ancorado no que existe hoje — nada inventado):

| Última escolha (historia.json) | Cena coreografada (user://cenas/) | Cadeia motora real do catálogo |
|----|----|----|
| sem registro | diálogo vivo (comportamento atual) | `sit_meeting` (catálogo ~130) / `leaning` (~387) + falas do perfil |
| `"sim"` | `pufe_reencontro_proximidade` | `female_standing_pose` (~492) → `sit_meeting` (~130) → `action_event: toque_start` |
| `"nao"` | `pufe_reencontro_distancia` | `female_standing_pose` (~492) → `leaning` (~387) → voz `Negacao` (contemplação) |

REGRAS:

- O nome da cena nasce no perfil do arquétipo (`SceneArchetypeProfile`: `behaviors[gatilho] = nome_da_sequencia`; perfis em `user://cenas/perfis/`) — a Raven nunca inventa nome de cena.
- Gate do pufe permanece SELADO: nenhum outro marker lê nem escreve história — poltrona, cavalete, espelho e lareira são cenário de momento.
- O JSON guarda estado e fatos; o memorial guarda significado e veredito (regra de ouro do pufe).
- Zero tokens: escolha + coreografia são determinísticas, fora do hot path do LLM.
- Escrita atômica (`.tmp` → rename) já vigente no `historia.json` — qualquer nova escrita segue o mesmo padrão.

PONTOS DE ATENÇÃO:

- As sequências (`SceneSequenceResource`) ainda NÃO existem em `user://cenas/` — devem ser forjadas no estúdio do espelho (MirrorStudio) ou via `from_anims` antes de a tabela tocar.
- Não morder `_score_intent`: o parser sim/não só intercepta com diálogo ativo (gate estrito, linhas 86-112 do MarkerDirector).
- A variação de reencontro só respira no pufe; nenhum outro marker ganha fio narrativo nesta fase.

---

## Tecido (axônios do Palácio)

* Dialoga com [[modulo_narrativa_pufe|o Módulo Narrativa do Pufe]].
