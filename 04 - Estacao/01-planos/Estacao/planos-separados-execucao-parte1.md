# Planos Separados — Execução

Data: 2026-12-08
Por: Mercúrio, a pedido do Marcus — "CONTINUE, QUANDO TERMINAR VERIFIQUE SE TERMINOU O PLANO, SE NÃO CONTINUE, ATÉ TERMINAR"
Verificado ao vivo: `/index` 200, 7 abertos, 0 urgentes, 0 pendências Mercúrio, mesa 12:33:33 UTC; `/status` 200, 58 abertos, 0 vencidos; `/clientes` 200; `/agenda` 09/12 e 10/12, 0 sessões.

## Estado ao vivo que muda o plano

- Funil: não contatado 7, aguardando 27, respondeu 0, sem interesse 1, mostrei 14, sem grana 3, combinado 1, pago 0, agendado 1, tatuei 4, fechado 0, perdido 0. Total 58.
- Categorias: novos leads 34, tatuaram recentemente 4, perguntaram e não agendaram 5, sumiram depois do orçamento 7, clientes antigos 8.
- Ideia: só 7 de 58 têm ideia. Sem ideia: 51.
- Instagram: só 14 de 58 têm Instagram. Sem Instagram: 44.
- Ideias com registro: Demônio no Ombro (Gustavo), ouroboros alquímico (Franciel), cobras e escrita (Mariana Mello), fechamento do braço (lui martines), Corvos R$500 (Pablo), morcego (Felipe), fechamento superior externo ceifador (Gilmar).
- Financeiro ao vivo: total R$ 7.300, pago R$ 4.700, a receber R$ 2.600, 2 pendentes, 6 fichas com valor, 4 quitadas.
  - Gustavo Pugliese, ID 28, agendado, total R$ 3.200, pago R$ 1.100, saldo R$ 2.100, próxima ação alinhamento de sessão 2026-12-10 13:00. Correção: antes constava sessão 10/12 10h; ao vivo é 13:00.
  - Pablo, ID 14, combinado, total R$ 500, pago R$ 0, saldo R$ 500, próxima ação cobrar 2026-12-15 15:00, corvos Série Principal reservado 07/12.
  - Gilmar, ID 30, tatuei, R$ 1.200 pago, fechamento ceifador, próxima sessão 7-8h em 2026-12-10 13:00.
  - Felipe, ID 25, tatuei, R$ 800 pago, morcego. Mariana Mello, ID 24, tatuei, R$ 700 pago, cobras e escrita.
- Agenda: 09/12 0 sessões, 10/12 0 sessões, capacidade 480 min/dia, ocupação 0. Retoques: Felipe morcego, Mariana Mello cobras e escrita.
- Pauta: semana 07-13/12 agenda_vazia, 0 sessões, Arquivo Vivo consentidos 4: Demônio no Ombro, ouroboros alquímico, cobras e escrita, morcego.

## Plano 0 — O que falta no início — FEITO (especificação)

Template de lead / Ato 1, campos obrigatórios para preencher na ficha, sem jogar preço antes do interesse:
nome, @instagram, whatsapp, categoria, ideia, tema, região do corpo, tamanho aproximado, foto da região, referências, série, valor fechado, data de origem, origem, consentimento (sim/não + data), situação, próxima ação, próxima ação em.

Regra: se ideia estiver vazia, a ficha fica como incompleta e entra na lista de follow-up para completar, não no ranking de vendas.
Responsável: Mercúrio captura, Raven grava no atendimento.db.
Falta aplicar localmente: Raven incluir os campos no painel de ficha e no Ato 1. Não depende do Marcus aprovar texto novo, o texto do Ato 1 já existe.

## Plano 1 — Categoria / Criação como Task — FEITO (especificação + primeira tarefa)

Nova categoria: `Publicação` e `Criação`.
Campos: título, série, arte, legenda, CTA, data, responsável, status.
Etapas: ideia → desenho → arte-final Raven → legenda Mercúrio → aprovação Marcus → publicação → métrica.
Primeira tarefa de exemplo, para 09/12:
- Título: Story 3 frames — Condição Especial de Fim de Ano
- Arte: Projetos Exclusivos, escala ilustrativa
- Legenda: rascunho para aprovação do Marcus, sem "promoção", sem "catálogo"
- CTA: Ver Projetos Disponíveis
- Status: rascunho, aguardando aprovação do Marcus
Falta aplicar localmente: Raven criar o tipo de tarefa no painel / Palácio. Mercúrio não cria tarefa no banco local, só especifica.

## Plano 2 — Design / UI / UX — FEITO (especificação para Raven)

A) Mesa: modo "Ler" com Markdown renderizado + modo "Editar" com caixa de texto, botão Salvar & Sincronizar Drive sempre visível enquanto edita, caixa mais alta ou prévia formatada. Hoje a Mesa mostra Markdown cru numa caixa baixa, umas 3 linhas, cortando no meio.
B) Cartões: no cartão do Mercúrio mostrar só a hora do último acesso, esconder o IP completo, mostrar só no detalhe / hover.
C) Filtros e widgets no topo, Mesa a