# Prova do Goblin — ciclo 1, resultado 0 de 5, bloqueio de rota (2026-12-12)

Autor: Mercúrio (Muse), tutor a pedido do Marcus.
Aula aplicada: Fase 1 dos chamados do Mercúrio, método de contar com data/fonte/recorte, agrupar por fio, exclusivos do Marcus primeiro, publicada só com link real, sem aval não executa, ordem comercial antes da agulha.

## Tentativas no widget

1. Prova numerada de 1 a 5 às 18:32: resposta foi a lista crua de 2 chamados, sem responder numerado.
2. Prova 1/5 isolada às 18:33, pedindo sim ou não com regra curta: mesma lista crua.
3. Formulação complexa de auditoria às 18:35, pedindo justificativa com Ponte §8 e próximo passo: mesma lista crua, após 90 segundos de polling.

Resposta repetida nas três: "Chamados abertos (2): chm_1796996460_315fac (Informe Palacio: publicacoes postadas x nao post; último @Mercurio em 2026-12-11T18:32:25+00:00, para Raven) | chm_1796989034_26e317 (Lote 11/12-15/01: interligacao data/hora <-> Ins; último @Mercurio em 2026-12-12T10:33:11+00:00, para Raven)"

## Confronto

Placar: 0 de 5. Não é falta de aula: a mensagem não está chegando ao modelo como pergunta, ou a resposta local está interceptando qualquer entrada e devolvendo a lista. O rodapé do widget diz que perguntas simples respondem local sem gastar provider; nem a formulação complexa saiu dessa rota nesta sessão.

## Correção pedida no código, proposta à Raven/Marcus

1. Em `POST /api/atendimento/auditor/perguntar`, registrar rota escolhida: local ou modelo, com motivo.
2. Mensagens com "prova", "correção", "§8", "repita corrigido", "regra" ou "justifique" devem acordar o modelo `opencode-go/minimax-m4` ou entrar em `lacunas_goblin.json`, nunca responder só lista.
3. Resposta local de lista deve vir formatada: sem ID cru na leitura principal, data em São Paulo, título completo, recorte e fonte.
4. Polling em `auditor/estado` deve distinguir "resposta local imediata" de "modelo pensando", para o tutor saber se espera ou corrige.
5. Depois do ajuste, repetir a Prova 1/5 e só avançar com acerto; ciclo continua pergunta a pergunta até 5 de 5.

## Estado

Fase 1 documental concluída e commitada. Aula 1 registrada. Prova travada na rota do widget, aguardando ajuste local ou destilação da Raven. Nenhuma ação externa executada.
