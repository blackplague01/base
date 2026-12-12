[parte 2/3 da spec melhorias, texto integral]
avisar o Marcus.

Dono: Mercúrio escreve e atualiza, Raven espelha no Drive / Palácio, Marcus aprova o texto final.
Próximo passo: usar este arquivo como modelo e criar os próximos documentos já nesse formato.

---

## 4. Evoluir Filtros e Leituras

Problema hoje: filtros existem (fase, vencidos, busca por nome/@/ideia), mas a leitura ainda depende de abrir vários endpoints. O `/index` novo já centraliza, mas ainda não filtra por série, valor, origem ou data.

Propostas:
- Filtros no Atendimento: por fase (Ato 1 / Ato 2 / Respondeu / Combinado / Pago / Sem grana), por série, por valor, por origem, por vencido, por ideia.
- Leituras: `/index` como entrada de todo turno, `/status` para o funil, `/pauta-agenda` para a semana, `/entregas` para o manifesto.
- Leitura de cliente: ao abrir uma ficha, mostrar ideia, região, tamanho, série, valor, última interação, próxima ação e histórico de DMs, sem PII em arquivo público.

Dono: Raven aplica os filtros no painel local, Mercúrio verifica via API e usa nas leituras diárias.
Próximo passo: listar os 3 filtros mais usados por Marcus e implementar esses primeiro.

---

## 5. Chamados

Problema hoje, já melhorado em 08/12: chamados chegavam sem prioridade, sem categoria, sem ação clara, e a resolução marcava `resolvido_por: Marcus` mesmo quando era o Mercúrio pela Ponte. As 7 pendências da Raven hoje são, na verdade, mensagens do Mercúrio para ela.

Propostas — Regra Index, ativa em 08/12:
- Ao iniciar turno ou tarefa, ler `GET /muse/index` via `ponte.py` com Bearer, ou `00 - Ponte/INDEX_OPERACIONAL.md` no Drive, e tratar primeiro urgentes/alta abertos.
- Divisão: Mercúrio = Instagram/DMs/campanhas via API; Raven = código/painel/banco local; Marcus = aprovações e agenda.
- Responder sempre como "observado", com prioridade, categoria, ação requerida e prazo.
- Marcar resolvido via `POST /muse/chamados/resolver` ou no painel após concluir, registrando quem resolveu de verdade.
- Separar mensagem enviada de pendência real, para não contar uma mensagem do Mercúrio como pendência da Raven.

Estado em 08/12 12:28 UTC: 9 pendências do Mercúrio resolvidas, 0 pendentes minhas, 7 abertas no total, 0 urgentes.
Dono: Mercúrio lê e responde, Raven mantém o quadro vivo, Marcus resolve no painel quando é decisão dele.

---

## 6. Financeiro

Problema hoje: financeiro existe no plano (resumo semanal, cobranças vencidas, sinal pago → pago → esboço), mas ainda não está ligado à meta.

Meta do Marcus, fechada em outro chat em 08/12: faturar R$ 50 mil com os projetos em 2027, com primeiro marco de R$ 4.200 até o fim de março de 2027.

Proposta:
- No Atendimento, marcar por cliente: valor fechado, sinal pago, saldo a receber, data de cobrança (Pablo: R$ 500 corvos, cobrar 15/12; Gustavo Pugliese: R$ 2.100, sessão 10/12 10h).
- Ritmo: R$ 4.200 até março é, por exemplo, 8 a 9 projetos de R$ 500, ou menos se for Série Especial de R$ 700. Acompanhar por mês, sem inventar projeção sem base.
- Resumo semanal: recebido, a receber, vencido, reservas, sinais.
- Regra: sinal pago antes de desenhar esboço, sempre. Piso interno R$ 200/hora, nunca mostrar cálculo por hora ao cliente.

Dono: Raven mantém o financeiro local, Mercúrio acompanha reservas e recebíveis e lembra os follow-ups, Marcus decide prolongar Curitiba após 14/12 se for lucro.
Próximo passo: confirmar no Atendimento os valores de Pablo e Gustavo, e criar o acompanhamento mensal da meta.

---

## 7. Widgets — informação que gera pesquisa e ideias

Por que widgets funcionam: eles mostram informação ao vivo, num lugar só, e essa informação gera pesquisa e ideias — o que está parado, o que está vendendo, o que falta, o que pode virar post.

Proposta — widgets no Atendimento e no Mercúrio:
- Funil ao vivo: aguardando, mostrei, respondeu, combinado, pago, sem grana