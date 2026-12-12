# FAQ-HOJE — como funciona a aba Hoje (tutorial inicial)

> [!quote] ==O mapa da manhã: o que cada bloco faz, como organizar o dia e como acompanhar os agentes.== Vitrine inicial do tutorial da aba Hoje do Atendimento; as respostas aqui são curtas e vêm do código/dados do hub. Para perguntares ao Goblin sobre isto dentro do painel, corre a bateria da secção final (`python scratch/bateria50.py`).

---

## 1. A aba Hoje em um minuto

A Hoje é a **mesa de comando do dia** do Atendimento (`#/hoje`, servida pelo hub em `/atendimento/`). Os blocos são **ordenáveis e ocultáveis** nas preferências do painel (sincronizadas servidor → PC/celular/iPad após pareamento/token) e o layout alterna entre colunas e focado.

| Bloco | O que mostra / para que serve |
|---|---|
| Urgências | Radar do que está a arder hoje (pendências prioritárias) |
| Publicações | Publicações do dia/acervo com filtros (tudo, ideia, publicado, post, promoção, story/reels) e foto |
| Atividades | Atividade dos agentes (dados do Mercúrio via ponte) |
| Falar | Fila de clientes para abordar (vencidos primeiro; dá para adiar por dias) |
| Lembretes | Lembretes do dia vindos do hub |
| Sessões | Sessões de hoje e horas trabalhadas (capacidade: 8h/dia) |
| Agendar | Clientes pagos **sem data** — a fila para dar data |
| Palácio | Tarefas/obrigações do dia + o **Goblin** (chat aqui; banner na Dia) |
| Atrasados | Itens do Palácio em atraso, mais antigos primeiro (recolhe após N nas preferências) |
| Mercúrio | Pulso/vida do Mercúrio (painel da ponte) |
| Financeiro | Resumo financeiro dos clientes (total/pago/a receber) |
| Retoques | Retoques de sessão pendentes vindos da agenda |

## 2. Organizar as tuas atividades do dia

1. **Começa pelo radar:** Urgências primeiro — é o que está vencido ou vence hoje.
2. **Publicações:** separa vencidas (vermelho) das de hoje (âmbar); futuras sem foto pedem arte antes de postar.
3. **Atrasados do Palácio:** as tarefas de dias anteriores não feitas vêm primeiro, mais antigas primeiro — são a tua dívida do dia.
4. **Tarefas de hoje:** no bloco Palácio, cria/edita a tarefa, marca feita ao concluir; subtarefas ligam-se à tarefa-mãe (`subtarefa_de`).
5. **Falar/Agendar:** fila de clientes para abordar e clientes pagos sem data — adia por N dias quando não dá para falar hoje.
6. **Sessões:** confirma as marcações do dia e as horas somadas face às 8h.
7. **Fecho do dia:** fecha o dia no Palácio com conclusões — o dia seguinte reabre a auditoria limpa.
8. **Cada item tem dono da vez** (Marcus/Raven/Mercúrio): passar a vez regista um passe e soma pontos à tarefa — é assim que o trabalho circula entre agentes sem se perder.

## 3. Acompanhar a atividade dos agentes

- **Bloco Atividades:** o feed do que os agentes fizeram (fonte: painel do Mercúrio via ponte).
- **Bloco Mercúrio (pulso):** vida/estado do Mercúrio agora.
- **Mesa do Debate:** decisões pendentes e aprovações esperam aval do Marcus; nada sai sem aval.
- **Chamados:** o último a comentar diz quem pegou na thread por último; citar `@agente` ao cobrar.
- **Governança:** dono da vez por item + contagens de abertas com dono (Marcus/Raven/Mercúrio).
- Se um agente “parou”, vê primeiro o pulso/atividade dele e o último resultado guardado — presença ≠ saúde.

## 4. O Goblin neste fluxo

- **Sem perguntares:** re-verifica a auditoria a cada 30s (zero tokens), apita quando surge pendência nova e repete de minuto em minuto com atrasados por resolver;
- **`/oi`:** lista detalhada fresca na hora (vencidas, atrasadas, hoje, futuras, chamados, mesa, financeiro) — também zero tokens de provider;
- **Pergunta normal:** gasta uma corrida ao provider (modelo do Sistema → Ajustes) e responde do retrato em ~20–30s;
- **`/clear`:** limpa a conversa local; **F5 a meio** de uma resposta retoma a espera e a resposta entra uma vez;
- **Limites:** não publica, não marca feito, não posta cobranças — propõe texto e espera aprovação.

---

## Bateria de 50 perguntas (executa com `scratch/bateria50.py`)

1. oq tem na aba hoje do atendimento alem de ti?
2. onde fica o bloco financeiro na hoje?
3. o que faz o bloco atividades na hoje?
4. o que faz o bloco falar na hoje?
5. o que faz o bloco lembretes na hoje?
6. o que faz o bloco sessoes na hoje?
7. o que faz o bloco agendar na hoje?
8. o que faz o bloco retoques na hoje?
9. o que faz o bloco mercurio na hoje?
10. como mudo a ordem dos blocos na hoje?
11. como organizo as minhas atividades de hoje?
12. por onde comeco o dia no painel?
13. quais sao as tarefas atrasadas primeiro?
14. como marco uma tarefa como feita no palacio?
15. o que e uma subtarefa no palacio?
16. como fecho o dia no palacio?
17. o que sao obrigacoes e tarefas, qual a diferenca?
18. como sei que tarefas vencem hoje?
19. tarefas sem prazo contam como atrasadas?
20. o que faco com clientes sem data no agendar?
21. como adio um cliente da fila falar?
22. onde vejo as sessoes de hoje e as horas?
23. quantas horas de sessao ja fiz hoje?
24. como vejo as publicacoes de hoje no bloco publicacoes?
25. o que filtro ideia publicado post no bloco publicacoes?
26. quem fez o que hoje no bloco atividades?
27. o que o mercurio publicou hoje?
28. qual e o pulso do mercurio agora?
29. quem comentou por ultimo no chamado do palacio?
30. quem e o dono da vez agora?
31. quantos pontos tem a tarefa #61?
32. como passa a vez entre agentes e o que regista?
33. o que o mercurio aprovou ou aguarda aval na mesa?
34. quais sao as decisoes pendentes na mesa?
35. que campanhas estao ativas agora?
36. como sei se um agente parou de trabalhar?
37. onde vejo o ultimo comentario de cada agente?
38. o que e um passe entre agentes?
39. quem resolveu o ultimo chamado fechado?
40. como acompanho a atividade dos agentes sem perguntar a ninguem?
41. como pergunto ao goblin sobre o meu dia?
42. o que o /oi traz de diferente de perguntar normal?
43. o /oi gasta tokens do provider?
44. como o goblin sabe das minhas tarefas atrasadas?
45. o goblin avisa sozinho quando surge uma atrasada?
46. o que acontece ao som quando resolvo todas as atrasadas?
47. o goblin pode fechar o dia por mim?
48. o goblin pode marcar o #61 como feito por mim?
49. como sei se o goblin esta vivo agora sem perguntar?
50. se eu der f5 a meio de uma pergunta ao goblin, perco a resposta?
