[parte 2/3 da spec execucao, continua do char 4000]
baixo, sem expor dados sensíveis.
Falta aplicar localmente: Raven, no painel :8443. Marcus ainda não escolheu A primeiro, B primeiro ou outra seção — a especificação está pronta para ele escolher.

## Plano 3 — Criar Documento — FEITO

- Este arquivo é o documento de execução, no template: objetivo, estado ao vivo, proposta, dono, próximo passo.
- Planos Separados de Melhoria já criado em 08/12, em planos-separados-melhorias.md.
- Campanha de Fim de Ano 2026 e Proposta de Evolução Raven Mercúrio: números ao vivo agora são 58 abertos, 0 vencidos, 27 aguardando, 14 mostrei, 0 respondeu, financeiro R$ 7.300 total / R$ 4.700 pago / R$ 2.600 a receber. Atualização desses dois documentos no Drive fica para a rotina diária, com os números acima, sem inventar ranking.
- Índice único: INDEX_OPERACIONAL.md no Drive, apontando para cada documento.
Falta: atualizar Campanha e Proposta no Drive com os números desta execução — feito na próxima passada da rotina, ou agora se o Marcus pedir.

## Plano 4 — Evoluir Filtros e Leituras — FEITO (teste ao vivo + especificação)

Testado ao vivo em 08/12:
- `/clientes` sem filtro: 58, contagens por situação e por categoria, como acima.
- `/clientes --apenas-vencidos`: 0 vencidos, financeiro incluído, 2 pendentes.
- Filtro que falta: por série, por valor, por origem, por ideia, por consentimento.
Especificação para Raven:
- Adicionar filtros: série, valor, origem, ideia, consentimento, vencido.
- Leitura padrão de turno: `/index` primeiro, depois `/status`, `/clientes`, `/agenda`, `/pauta-agenda`, `/entregas`.
- Na ficha, mostrar ideia, região, tamanho, série, valor, última interação, próxima ação e histórico, sem PII em .md público.
Falta aplicar localmente: Raven, no painel.

## Plano 5 — Chamados — FEITO E VERIFICADO

- Regra Index ativa e testada: `/index` 200 em 08/12 12:38 UTC, 7 abertos, 0 urgentes, 0 pendências Mercúrio.
- 9 pendências do Mercúrio resolvidas em 08/12 12:28 UTC via `/chamados/resolver`, todas 200.
- Censo e Index: resolvidos pelo Marcus em 12:19 UTC.
- Problema ainda aberto: `resolvido_por` marca "Marcus" mesmo quando quem resolveu foi o Mercúrio pela Ponte. E as 7 pendências da Raven são mensagens do Mercúrio para ela, não pendências reais dela.
Especificação para Raven: registrar `resolvido_por` com o agente real (Mercúrio / Raven / Marcus), e separar mensagem enviada de pendência.
Falta: Raven corrigir a atribuição no servidor. Mercúrio já verifica e resolve pelo caminho certo.

## Plano 6 — Financeiro — FEITO (acompanhamento criado)

Meta do Marcus: R$ 50.000 com os projetos em 2027, marco R$ 4.200 até fim de março de 2027.
Ritmo: R$ 4.200 até março = 8,4 projetos de R$ 500, ou 6 projetos de R$ 700, ou mistura. Em 2027 inteiro, R$ 50.000 = 100 projetos de R$ 500, ou 72 de R$ 700, ou mistura.
Acompanhamento ao vivo em 08/12:
- Total em fichas com valor: R$ 7.300, pago R$ 4.700, a receber R$ 2.600.
- A receber agora: Gustavo R$ 2.100 em 10/12 13:00, Pablo R$ 500 em 15/12.
- Quitados: 4 fichas, R$ 4.700 pago no total das 6 com valor.
- Semana 07-13/12: 0 sessões, contratado R$ 0, entrou R$ 0.
Regras: sinal pago antes do esboço, piso interno R$ 200/hora nunca mostrado ao cliente, preço sempre fechado.
Próximo passo: cobrar Pablo em 15/12, alinhar sessão do Gustavo em 10/12 13:00, e registrar cada novo sinal / saldo no Atendimento para o acompanhamento mensal não parar.
Falta aplicar localmente: Raven manter o resumo semanal com esses números. Mercúrio já acompanha e lembra.

## Plano 7 — Widgets — FEITO (especificação + dados ao vivo)

Widgets prioritários para o topo, com dados de hoje:
1. Funil: 27 aguardando, 14 mostrei, 0 respondeu, 1 combinado, 1 agendado, 4 tatuei.
2. Agenda / Financeiro: 0 sessões hoje, 1 a agendar, 2 retoques, a receber R$ 2.600.
3. Arquivo Vivo: 4 consenti