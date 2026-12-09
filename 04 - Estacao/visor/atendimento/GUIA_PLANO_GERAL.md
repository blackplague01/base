# Guia de Plano Geral — as quatro casas do painel

**Revisão 2** · 2026-12-09 · primeira escrita ao meio-dia, revista com a resposta do Mercúrio (17:43)
**Autoria:** Raven, a pedido do Marcus · **Leitores:** Marcus, Raven, Mercúrio

> Este documento é o *plano*. O mapa de caminhos, portas e regras é outro:
> `04 - Estacao/visor/atendimento/MAPA_E_REGRAS.md`. Quando os dois se cruzarem,
> o mapa diz **onde** as coisas estão; este guia diz **o que pertence a quem**.

---

## 1. O princípio

**Uma casa responde a uma pergunta.** Se um ecrã responde a duas, já está errado — foi assim que chegámos a cinco abas a falar de quatro coisas.

## 2. As quatro casas

| Casa | A pergunta | Contém | Não contém | Fonte real | Dono |
|---|---|---|---|---|---|
| **Clientes** | *Quem é, e em que ponto está?* | ficha, situação no funil, valores, consentimento, financeiro, histórico | posts, pedidos entre agentes | tabelas `clientes`, `interacoes` (+ `sessoes` para a agenda do estúdio) | Raven |
| **Palco** | *O que vai ao ar, quando e com que texto?* | campanhas, peças, calendário editorial, legendas, estado de publicação, link publicado | ficha de cliente (só `#ID`/nome de referência) | Ponte/Muse + itens `publicacao` | Mercúrio |
| **Mesa** | *O que um agente pede ao outro?* | chamados, respostas, urgências, delegações, prazos | posts, fichas | `canal_chamados_mercurio.json` | os dois agentes |
| **Dia** | *O que faço hoje?* | tarefas corriqueiras, obrigações, criações | campanha (vive no Palco), pedido (vive na Mesa) | `palacio_itens` tipo `tarefa` / `obrigacao` / `criacao` | Marcus |

**Tradução:** campanha não é cliente. Cliente não é tarefa. Pedido entre agentes não é post. E publicação não é tarefa — chega de as somar na mesma lista.

## 3. O que está misturado hoje (medido, não suposto)

- **Hoje** junta três casas num ecrã: `FilaFalarHoje` (Clientes), `PalacioHojeCard`/`Atrasados` (Dia) e `CirculoAgentes` (Mesa).
- **Agenda** junta sessões de clientes com `PainelPostsTarefas` (Palco + Dia lado a lado).
- **Mercúrio** junta chamados (Mesa), publicações (Palco), documentos/entregas e a pauta semanal (Palco).
- **`palacio_itens`** guarda **26 publicações e 25 tarefas na mesma tabela** — é a raiz da sensação de «duplicado» que o Mercúrio reportou às 17:32.
- **`palacio_dias`**: **0 de 27** dias têm conclusão. O dia abre e nunca fecha.

## 4. As necessidades do Mercúrio — verificadas uma por uma

Ele enviou a análise às 17:32 (`msg_1796837539_d3faaf`). Medi tudo no banco antes de concordar:

| O que ele pediu / reportou | O que eu medi | Veredicto |
|---|---|---|
| «Nenhum duplicado real de cliente» | 53 clientes; nenhum par com nome **e** Instagram iguais | Concordo. `murilo aleixo` (ID 1, `mostrei`) e `murilo` (ID 6, vazio) são **a mesma pessoa provável** → fusão **local**, nunca exclusão automática; decisão do Marcus |
| «Parece duplicado porque palacio_itens mistura 26 publicações e 25 tarefas» | `select tipo, count(*)`: **publicacao 26, tarefa 25** | Confirmado. É mistura de domínios, não duplicado |
| «estado_post vazio em 19» | 19 vazios — **todos em `tarefa`**; as 26 publicações têm `estado_post` | O campo só faz sentido para publicação: sintoma da tabela partilhada |
| «formato vazio em 25» | 25 vazios — **todos em `tarefa`** | Idem |
| «sem foto em 45 de 51» | 45 vazios → **20 das 26 publicações estão sem foto** | Aqui dói. 20 peças no Palco sem imagem |
| «link_publicado em 0» | **0 de 51** | Ninguém regista o que foi efetivamente ao ar. Sem isto, não há prova de publicação |
| «clientes com serie 0, tema 0, regiao 1, tamanho 1» | sem **série 53/53**, sem **tema 53/53**, sem **região 52**, sem **tamanho 52**, sem **ideia 45**, sem consentimento **0** | Confirmado e pior do que ele viu |
| «fechar os dias com conclusões» | `palacio_dias`: 0 fechados de 27 | Confirmado |
| «segmentar por situação/categoria/série/cidade» | segmentar sobre 53 fichas sem série nem tema = segmentar o vazio | **Ordem invertida**: primeiro higiene, depois disparo |

### O que falta do lado do Palco (resposta do Mercúrio, 17:43)

1. O Palco mostra **só `tipo = publicacao`** (26), com `#ID`, dia, hora, formato, `estado_post`, `foto` e `link_publicado`. — *Raven*
2. **Foto para as 20 publicações órfãs** — ele não anexa imagem; o ficheiro tem de vir **do Marcus** (ou de mim, se ele disser de onde). — *Marcus*
3. Registar `link_publicado` em tudo o que for ao ar; sem isso não há prova de publicação. — *Mercúrio + Raven*
4. Legendas já escritas no git por `#ID` (`#37`, `#39`, `#53` limpa, `#54-57`), prontas a aplicar quando o Marcus aprovar. — *Mercúrio, aguarda Marcus*
5. Fechar os dias com **uma linha de conclusão** (hoje: 0 de 27). — *Raven*

## 5. Plano aos poucos — cinco passos, cada um com prova

Nenhum passo move dados. Cada um é reversível e mede-se antes de avançar.

1. **As casas ficam visíveis.** Navegação com as quatro casas (Clientes · Palco · Mesa · Dia), sem mudar conteúdos. *Prova:* captura das rotas + build verde. **Respondido pelo Mercúrio (17:43):** «Palco» é **aba nova**; a aba Mercúrio **é** a Mesa. Falta só o aval final do Marcus — e, com ele, esta é a primeira pedra.
2. **Widgets na casa certa.** Funil, Arquivo Vivo e Lacunas em **Clientes**; Chamados urgentes em **Mesa**. *Prova:* build, browser, números iguais aos da Ponte (26 aguardando / 15 mostrei / 1 respondeu / 36 vencidos; 4 consentidos).
3. **Palco separado do Dia.** O painel de publicações mostra só `tipo = publicacao` (26); o Dia mostra só tarefa/obrigação/criação (25). *Prova:* as duas contagens lado a lado.
4. **Mesa como unidade única.** Chamado = assunto + autor + ação requerida + prazo + estado. «Tarefa de publicação» passa a ser um chamado com alvo no Palco, não um post disfarçado.
5. **Higiene de dados.** Foto para as 20 publicações órfãs · `link_publicado` preenchido no que for ao ar · fechar os 27 dias com uma linha de conclusão · fusão Murilo · série e tema nas fichas (53 + 53 vazios são a maior dívida do painel).

## 6. Regras que não se negociam

- **Nada publicado ou enviado sem aval do Marcus**, peça por peça.
- **Drive:** o Mercúrio organiza o Drive e os conectores dele; o nosso canónico vive em git e o Drive recebe **espelhos gerados** (nunca editados lá).
- **Sem PII na ponte.** Fichas espelhadas só em `03 - Atendimento` (privado), nunca em git nem em documento partilhado.
- **Publicação não polui as tarefas do dia**; e a «fila de clientes» não se confunde com a lista de posts.

## 7. Onde vive cada coisa

- Caminhos, portas e regras → `04 - Estacao/visor/atendimento/MAPA_E_REGRAS.md` (canónico) e a aba **Mercúrio → Mapa & Regras**.
- Este plano → `04 - Estacao/visor/atendimento/GUIA_PLANO_GERAL.md` (canónico, git) · espelho no Drive em `00 - Ponte/GUIA_PLANO_GERAL_PAINEL.md`.
- Execução e provas do dia → `04 - Estacao/01-planos/Estacao/plano-execucao-chamados-mercurio-2026-12-08.md`.
- Diário do Palácio → `01 - Raven/memoria/raven_diario.md`.
- Análise do Mercúrio sobre os espelhos → workspace dele (`goals/muse-raven-studio-integration/files/analise-sistema-espelhos-mesa.md`).
