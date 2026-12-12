[parte 1/3 da spec melhorias, texto integral]
# Planos Separados de Melhoria — Marcus, Raven & Mercúrio

Atualizado: 2026-12-08, por Mercúrio, a pedido do Marcus
Verificado ao vivo via Ponte: `/index` 200, 7 abertos, 0 urgentes, 0 pendências Mercúrio; `/status` 200, 58 em aberto, 0 vencidos, 0 sessões hoje, 1 a agendar, 2 retoques; `/pauta-agenda` agenda_vazia, 27 aguardando Ato 1, 14 mostrei Ato 2, 0 respondeu; `/mesa` sincronizada com o Drive, atualizada 12:25 UTC.

Regra de decisão: Marcus decide, Mercúrio verifica ao vivo via Ponte, Raven apresenta e aplica localmente. Nada externo sem aprovação do Marcus.

---

## 0. O que falta no início

Problema hoje: o início do contato não coleta o que o resto precisa.
Só 7 de 58 fichas têm ideia e só 14 de 58 têm Instagram (2026-12-08). Sem isso o banco não responde o que vende mais, o funil não filtra e o financeiro não projeta.

O que falta no início, em todo contato novo:
- ideia, tema, região do corpo, tamanho aproximado, foto da região
- série (Principal / Especial / Flash / Duplas & Pequenos), valor fechado
- data de origem, origem (DM, WhatsApp, indicação, post)
- consentimento para usar a foto/arte no Arquivo Vivo
- próxima ação com data, nunca vencida para contato frio antigo

Dono: Mercúrio captura e organiza, Raven grava no `atendimento.db`, Marcus aprova o texto do Ato 1.
Próximo passo: incluir esses campos no Ato 1 e no formulário de lead, sem jogar preço antes do interesse.

---

## 1. Categoria / Criação como Task — Publicação e Criação

Como funciona hoje: criação de post não é tarefa, é ideia solta. A Mesa de hoje, 08/12, diz: "TEMOS QUE VER ESTA QUESTAO DE COMO ESTA DIAGRAMOADO A CRIACAO DOS POST, ELA ENTRAM COMO TAREFA TBM".

Proposta — nova categoria de task no Atendimento / Palácio:
- Tipo: `Publicação` e `Criação`
- Etapas: ideia → desenho → arte-final Raven → legenda Mercúrio → aprovação Marcus → publicação → métrica
- Campos: série, arte, legenda, CTA "Ver Projetos Disponíveis", data, responsável, status (rascunho / aguardando aprovação / publicado)
- Cada post vira uma tarefa visível, com prazo, como sessão e retoque

Dono: Marcus aprova a legenda e a arte; Mercúrio prepara pauta e legenda; Raven arte-finaliza e publica localmente após aprovação.
Próximo passo: Raven criar o tipo de tarefa no painel local, Mercúrio testar criando a primeira tarefa de post para 09/12.

---

## 2. Design / UI / UX

Problema hoje: Mesa do Debate mostra Markdown cru numa caixa baixa, com umas 3 linhas visíveis, cortando no meio da frase, precisa rolar. Os 4 cartões do topo são legíveis, mas o cartão do Mercúrio expõe o IP longo.

Propostas, já levantadas em 08/12, aguardando decisão do Marcus:
- A) Mesa em modo "Ler" com Markdown renderizado + modo "Editar" com caixa de texto, ou caixa mais alta com prévia formatada, botão Salvar sempre visível enquanto edita.
- B) Cartões: mostrar só a hora do último acesso no cartão do Mercúrio, esconder o IP completo ou mostrar só no detalhe / hover.

Dono: Raven aplica localmente no painel :8443, Marcus escolhe A, B ou outra seção.
Próximo passo: Marcus dizer "Ajustar a Mesa primeiro", "Ajustar os cartões primeiro" ou "É outra seção lá embaixo".

---

## 3. Criar Documento

Problema hoje: documentos existem, mas estão espalhados — Campanha de Fim de Ano 2026 (7 páginas), Proposta de Evolução Raven Mercúrio (12 páginas), Estudo Banco de Contatos (8 páginas), Ideias Profissionais, Registro Principal da Raven — e houve 3 cópias antigas da Proposta no Drive.

Proposta:
- Um documento por plano, com nome, data, versão e fonte ao vivo.
- Template fixo: objetivo, estado atual verificado, proposta, dono, próximo passo, aprovação.
- Um índice único no Drive Mercúrio, `INDEX_OPERACIONAL.md`, apontando para cada documento, sem duplicar.
- Atualizar Campanha e Proposta sempre que os números mudarem, e