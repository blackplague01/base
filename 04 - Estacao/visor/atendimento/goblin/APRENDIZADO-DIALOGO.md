# APRENDIZADO-DIALOGO — o que o Goblin aprendeu a responder (2026-12-11)

> [!quote] ==Diálogo real com o Goblin via hub (10 perguntas), avaliado contra os dados vivos.== Ferramenta: `scratch/debug_goblin.py`. Modelo usado no diálogo: `opencode/muse-ember-1.1-free` (o configurado no painel).

---

## O diálogo (resumo fiel)

| # | Pergunta | Resposta (extrato) | Veredito |
|---|---|---|---|
| 1 | “oi” | “Ola, Marcus. 5/25 postadas. Vencidas: #31… Para hoje: #54, #128…” | ✅ saudação + resumo |
| 2 | “como estao as coisas goblin?” | 5/25, vencida #31, tarefas atrasadas #74…#83, para hoje #54/#128, futuras (11), tarefas de hoje (60/6), chamado @Mercurio | ✅ completo, por grupos |
| 3 | “quais sao todas as pendencias?” | Vencidas / Tarefas atrasadas / Para hoje / Futuras sem foto (11) / Fora da campanha / Tarefas de hoje / Chamados (1) @Mercurio | ✅ todas, rotuladas |
| 4 | “qual e a tarefa atrasada mais antiga?” | “#74 (2026-12-09, Esboço… Rodrigo Couto…) — a tarefa atrasada mais antiga.” | ✅ mais antiga primeiro |
| 5 | “eu nao tinha que mandar uma mensagem para o tribo do sol?” | “Sim, Marcus. Atrasadas: #61… #65…” | ✅ encontrou a tarefa de ontem |
| 6 | “quais sao os chamados abertos… quem comentou por ultimo?” | `chm_1796996460_315fac`, último @Mercurio 18:32:25Z para a Raven | ✅ exato |
| 7 | “cobra o ultimo a comentar…” | “Cobrança proposta (não enviada): @Mercurio — …fala sobre a publicação #31 vencida…” | ✅ propõe, não posta |
| 8 | “voce tem ciencia do widget que vc habita?” | “vivo no Palácio de Hoje, chat na aba Hoje e banner na aba Dia, com estados… som… /oi e /clear” | ✅ contexto do widget |
| 9 | “qual provider e modelo… estas ativo?” (1ª) | “Esse dado não está no retrato…” (sem nome do modelo) | ⚠️ → corrigido (abaixo) |
| 10 | “quem e o dono da vez no palacio?” (1ª) | “A Raven — o Palácio é dela.” (poético, inventado) | ⚠️ → corrigido (abaixo) |

## O que foi ajustado a partir do diálogo

1. **Modelo dinâmico no contexto** — `_widget_contexto()` passou a incluir
   `modelo atual imposto pelo hub: <id>`. Reteste Q9: *“opencode/muse-ember-1.1-free. Sim, ativo — esta resposta é a corrida que o confirma vivo agora.”*
2. **Gamificação fora do retrato** — o contexto passou a dizer que dono da
   vez/pontos não constam do retrato (responder só isso, uma frase, sem
   inventar dono). Reteste Q10: *“Dono da vez não consta do retrato.”*
3. **Regra do provider** — pergunta sobre provider/modelo/ativo responde o
   modelo do contexto + esta resposta como prova de vida (nunca “hub
   responde ≠ provider vivo” sem corrida).

## O que ficou provado

- Saudação, estado geral, pendências completas, tarefas específicas
  (incl. Tribo do Sol de ontem) e chamados com @último respondem do
  retrato enriquecido, em voz de vigia, com `#IDs` descritos;
- Limites honestos: propõe cobranças sem postar; fora do retrato, diz que
  não consta — depois de procurar em todas as secções;
- O modelo só “fala” quando chamado pelo provider (job); sem pergunta,
  quem alerta é o frontend/hub (polling, som, relatório) — zero tokens.

## Restantes (por desenho, não por falha)

- Ficha estruturada JSON completa (`ficha-dia.schema.json`) ainda não é
  emitida — o retrato é texto rico, não o schema;
- Chamados na ponte entram pelo canal local; gamificação (dono da vez,
  pontos) e histórico completo continuam fora do retrato;
- Cobrar/postar de verdade exige aprovação/cota (P2 do plano visual).
