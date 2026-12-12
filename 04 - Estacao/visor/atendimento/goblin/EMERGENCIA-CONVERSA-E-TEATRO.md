# EMERGÊNCIA — variações de conversa e teatro zero-token (12/12/2026)

> [!quote] ==O Goblin local (sem LLM) a demonstrar as emergências em conversa real no widget, conduzido pela Raven via Playwright.== Todas as respostas abaixo foram locais e imediatas (~0,5s), sem provider.

## Variações testadas (pergunta → caminho → resposta)

| # | Marcus pergunta | Intenção local | Resultado |
|---|---|---|---|
| 1 | “oi goblin” | saudação | ✓ “Vigia presente. Resumo do Palácio agora: 5/25 postadas. Vencidas: 3 · Atrasadas/recentes abertas: 21 · Para hoje: 1 · Chamados abertos: 1. Mais antiga: #74 (2026-12-09) há 3d...” |
| 2 | “tem alguma emergência?” | emergências (7) | ✓ lista completa origem sinal+mesa |
| 3 | “e o sinal parado, como está?” | sinal (antes: resumo genérico ✗ → corrigido) | ✓ “Emergências (3): sinal parado #74 Esboço (sinal pago): Rodrigo Couto — Velociraptor... · sinal parado sem sessão futura: Rodrigo Couto · ... cliente #163” |
| 4 | “a Mesa venceu alguma coisa?” | mesa | ✓ “Emergências (4): Mesa vencida Ficha 44... · Follow-up... #28 ... #30 ...” |
| 5 | “está gritando alguma coisa?” | emergências | ✓ mesma lista das 7 |
| 6 | “e o placar como está?” | placar (antes: resumo genérico ✗ → corrigido) | ✓ “Placar de abertas com dono: Marcus 9 · Raven 8 · Mercúrio 6 — dono da vez: Marcus. Osso contado, placar cantado.” |
| 7 | “como funciona o fluxo do cliente?” | fluxo | ✓ etapas + contagens vivas + “Mais antiga: #74 há 3d” |

## Teatro em zero-token: o que sai dele

Linha de cena testada: *“vamos brincar de teatro: o portal está em emergência, conta-me a cena”* → respondeu com a **lista de emergências** (intenção “emergência”), não com narrativa continuada.

**Veredito honesto:** em zero-token ele é um excelente *vigia de intenções* — saúda sem repetir, conta com acordo, lista por tipo, canta o placar e desce o fluxo — mas **não continua história livre**: falas fora das intenções caem no provider (agora com o histórico da conversa junto, desde a continuidade no widget). O teatro narrativo continua a ser o jogo formal com transcrição embutida; o teatro local é o palco das emergências.

## Correções feitas nesta sessão

- Precedência de intenções: mesa/sinal/emergência/fluxo/placar **antes** do genérico “como está” (que roubava as perguntas específicas).
- Intenções novas: mesa vencida, sinal parado/sem sessão/esboço, gritando/alarme.
