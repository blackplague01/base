# Plano de Reforma do Atendimento

**As quatro casas, as abas que cada uma abre, e a prova de cada passo**

> **Canónico em git:** `04 - Estacao/visor/atendimento/PLANO_REFORMA_ATENDIMENTO.md`.
> O espelho no Drive é **gerado** por `sincronizar_mapa.py` — nunca se edita o espelho; correções fazem-se aqui.
> Precedência entre os três documentos: `MAPA_E_REGRAS.md` diz **onde as coisas vivem**; `GUIA_PLANO_GERAL.md` diz **a quem pertencem**; ==este plano diz o que o painel se torna, em que ordem e com que prova==.
> Pedido por **Marcus** em 2026-12-09. Escrito por **Raven**. Estado: **proposta** — nada se aplica sem aprovação de Marcus. Versão **1.2** (2026-12-09 15:19): leitura do Mercúrio incorporada (§6.4), rodapé corrigido (§5.9) e Anexo A com o toque da F1.

---

## 1. Contrato de leitura

Este documento é de leitura obrigatória para os três. Cada um retira dele uma coisa diferente:

| Quem | O que tem de tirar daqui | Onde responde |
|---|---|---|
| **Marcus** — dono, aprovações, agenda, Git | as **decisões** da §8 e a ordem da §7 | no chat ou no chamado |
| **Mercúrio** — Drive, DMs, campanhas | o que é **dele** na §4.3 e na §6.3, com prazos | no chamado de leitura |
| **Raven** — código, painel, banco | as **fases** da §7 e as **correções** da §5 | aplica e regista a prova |

Regra dura: quem discorda diz **onde** e **com que número** — não «não gosto». O plano muda por prova, não por humor.

**Chamado de leitura:** `chm_1796839602_7f3bb4` — prioridade **alta**, prazo **10/12 12:00 (−03)**, aberto pela Raven na Mesa em 2026-12-09 15:06.

---

## 2. Retrato medido — 2026-12-09, 14:45

**Serviços (todos verdes):**

| Serviço | Estado | Prova |
|---|---|---|
| Painel `/atendimento/` | 200 | build `13:42:32` **mais novo** que o último `src` `13:41:38` — bundle atualizado |
| Hub `:8770/health` | 200 | resposta JSON |
| Ponte `:8775/muse/status` | 200 | `drive.montado: true`, 53 abertos, 36 vencidos, 3 urgentes do Mercúrio |

**Dados (metade do painel é cega):**

- **53 fichas** — 26 a aguardar · 15 mostraram-se · 4 tatuados · 3 sem dinheiro · 2 vazias · 1 agendado · 1 combinado · 1 respondeu.
- **36 próximas ações vencidas** — mais de duas em cada três fichas estão atrasadas.
- Consentimento: **4 sim / 49 não**.
- Lacunas: série **53/53** · tema **53/53** · região do corpo **52** · tamanho **52** · ideia **45** · valor **47**.
- **51 itens no Palácio** — 26 publicações + 25 tarefas:
  - publicações: **20/26 sem foto**, **26/26 sem `link_publicado`**, estado e formato a 100%;
  - tarefas: **18/25 feitas**, **19/25 sem `estado_post`**.
- **27 dias** registados, **0 fechados**, 27 sem conclusão.
- **11 chamados abertos**, **6 de prioridade alta**, **7 com prazo 10/12 12:00 −03** — entre eles: datas da campanha (Raven); legendas #37 · #39 · #53 limpa · #54–57 (Mercúrio, à espera do aval de Marcus + `.db` no Drive); análise dos espelhos; o ambiente perfeito do Mercúrio (5 decisões); a correção «tarefa não é chamado» (17:55); e esta reforma.
- Financeiro: **R$ 7.300** em 6 fichas com valor · **R$ 4.700 pagos** · **R$ 2.600 a receber** · 4 quitadas.
- **5 sessões** registadas.

**Leitura:** o encanamento está bom; o conteúdo é que está cego. O problema não é o painel não abrir — é abrir e não dizer a verdade. É isso que este plano corrige.

---

## 3. As quatro casas — e a pergunta de cada uma

Uma casa responde a **uma** pergunta. Se uma aba responde a duas, não é casa — é gaveta.

- **Clientes** — *quem é, em que ponto está, quanto pagou, quando volta?*
- **Palco** — *o que vai ao ar, com que texto e foto, quando, e já saiu?*
- **Mesa** — *o que se pede e o que se deve — a quem, até quando, e quem fechou?*
- **Dia** — *o que se faz e o que se cria hoje, e o dia está fechado?*

E três sítios que **não** são casas: **Hoje** (o pulso, que compõe as quatro), **Sistema** (o que está avariado) e **Ajustes** (dentro de Sistema).

### 3.1 Mapa de navegação alvo

| Rota hoje | Vira | Casa |
|---|---|---|
| `#/hoje` | `#/hoje` | pulso (compõe as 4) |
| `#/agenda/sessoes` | `#/clientes/sessoes` | Clientes |
| `#/agenda/posts` | **parte-se**: publicações → `#/palco`, tarefas → `#/dia` | Palco + Dia |
| `#/clientes/lista` | `#/clientes/lista` | Clientes |
| `#/clientes/quadro` | `#/clientes/quadro` | Clientes |
| `#/clientes/financeiro` | `#/clientes/financeiro` | Clientes |
| `#/mercurio/painel` | `#/mesa` (Mercúrio fica como vista dentro) | Mesa |
| `#/mercurio/debug` | `#/sistema/mercurio` | Sistema |
| `#/mercurio/raven` | `#/sistema/raven` | Sistema |
| `#/ajustes` | `#/sistema` | Sistema |
| — | **`#/palco` (nova)** | Palco |
| — | **`#/dia` (nova)** | Dia |

Rotas antigas **não morrem**: redirecionam no cliente (hash), sem 404 e sem quebrar o separador. Um link velho cai sempre na casa certa.

### 3.2 Fonte e prova por aba

| Aba | Fonte de verdade | Prova de que não mente |
|---|---|---|
| Hoje | agrega as outras — não tem dados próprios | cada card traz o nome da casa e liga para ela |
| Clientes | `clientes` · `sessoes` · `interacoes` (DB) | soma de `valor_total` = R$ 7.300; `valor_pago` = R$ 4.700 |
| Palco | `palacio_itens` (`tipo = publicacao`) + Ponte | 26 contadas; 20 sem foto; 26 sem `link_publicado` |
| Mesa | `canal_chamados_mercurio.json` + Mesa do Debate | todo chamado tem `de`, `para`, `prazo`, `estado`, `resolvido_por` |
| Dia | `palacio_itens` (`tarefa`/`obrigacao`/`criacao`) + `palacio_dias` | 25 tarefas; 27 dias, 0 fechados |
| Sistema | diagnóstico do hub · auditoria · `/health` · `/muse/status` | os oito sinais respondem por si |

Regra: uma aba sem fonte declarada não entra no painel; uma prova que não se pode repetir não é prova.

---

## 4. Aba por aba

### 4.1 Hoje — o pulso, não uma casa
**Hoje** é uma página **composta**: cada bloco traz a etiqueta da casa a que pertence e liga para ela. No topo, três números apenas — **a receber** (R$ 2.600), **vencidos** (36), **a sair hoje** (publicações com data de hoje). Cada widget declara **dono e fonte**; widget sem dono não entra.

### 4.2 Clientes — quem é, onde está, quanto pagou, quando volta
Absorve a agenda de **sessões** (compromisso do cliente, não tarefa). Abas: **Lista · Quadro · Financeiro · Sessões**. Nada de conteúdo aqui: publicação não é cliente.

### 4.3 Palco — o que vai ao ar (aba nova, pedida pelo Mercúrio)
**Pergunta:** o que está agendado, com que texto e foto, quando, e já saiu?
**Fonte:** `palacio_itens` onde `tipo = publicacao` + publicações da Ponte.
Mostra a **dívida** em cima: 20 sem foto, 26 sem link. O `link_publicado` é a única prova de que saiu — sem ele, a publicação é promessa, não facto. **O Mercúrio tem aqui a sua casa** e deixa de viver dentro de uma aba chamada «Agentes».

### 4.4 Mesa — o que se pede e o que se deve
Absorve os chamados (canal) e a Mesa do Debate. Cada chamado mostra **de · para · assunto · ação requerida · prazo · estado · autor da resolução**. O `#/mercurio/debug` sai daqui para Sistema. **D1:** o Mercúrio, às 17:55 de hoje, propôs exatamente esta divisão — **Clientes é da Raven, Palco é dele, Mesa é dos dois, Dia é do Marcus** — e aceitou a casa Mesa (a aba «Agentes» morre). Falta só a tua aprovação do nome.

### 4.5 Dia — o que se faz e o que se cria
Tarefas e **fecho do dia**. O `PainelPostsTarefas` **morre**: publicações vão para o Palco, tarefas ficam aqui. 27 dias abertos são 27 dias sem memória — fechar é uma linha, não um projeto.

### 4.6 Sistema — o que está avariado
Ajustes + depuração da Raven + depuração do Mercúrio + diagnóstico com os oito sinais. Nada de operação aqui: diagnóstico não é trabalho.

---

## 5. Correções medidas (com prova)

1. **`resolvido_por` mentiu.** Dois chamados de prioridade alta foram fechados como «Marcus/Raven» quando foi o **Mercúrio** a responder. Prova: auditoria + caixa. Correção: gravar **quem fechou de facto** e porquê. *Por aplicar.*
2. **401 antes do 404.** Uma sonda sem chave recebe 401 e não distingue rota inexistente de rota protegida. Prova: `/muse/naoexiste` e `/muse/status` respondem ambos 401. Correção: 404 primeiro, auth só em rota existente — **decisão de segurança de Marcus**. *Por aplicar.*
3. **Auditoria sem chaves.** `_registrar_auditoria` guarda a rota mas não as chaves do corpo — não se encontra o chamado pelo `id`. Correção: gravar `chaves=[...]`. *Por aplicar.*
4. **Índice poluído.** Chamados resolvidos ocupam vagas; o `observado` fecha sozinho **sem autor**. Correção: fechar com autor e limiar. *Por aplicar.*
5. **Drive cego.** `drive.montado` é a única prova; quando falso, o painel diz **«Drive cego»** e não inventa. *Feito.*
6. **Sidebar diz «Agentes».** Contradiz a casa Mesa e confunde pessoa com casa. *Por aplicar com F1.*
7. **Publicações sem foto/link.** Não é bug — é a **demanda do Palco** (20/26 e 26/26). *Depende de D3.*
8. **Tarefa não é chamado.** O Mercúrio tinha criado duas «tarefas» como chamados; corrigiu às 17:55 criando as tarefas verdadeiras no Palácio (criação registada às **17:53Z**). Confirmei no banco: ids **64** e **65**, `tipo = tarefa`, dia **10/12**, casa **Dia**; os chamados antigos ficam só na Mesa. *Feito — prova no DB.*
9. **Rodapé com endosso.** Marcus rejeitou «Um único dono por pele» como endosso no texto. O rodapé oficial passa a ser só **«Peça única»**. Ocorrências no código: **uma**, em `04 - Estacao/visor/atendimento/AGENTS.md` regra 4; o `src` da consola não contém a frase (o painel não a desenha). *Corrigido em 09/12 — ver §10.*

---

## 6. Necessidades dos três

### 6.1 Marcus
- **Um** painel, quatro casas — não oito ecrãs para quatro perguntas.
- Decidir, não digitar: o que precisa de aprovação aparece como **ação**, não como campo.
- Ver hoje: o que **entra**, o que **vence**, o que **vai ao ar**.
- Aval de agenda e Git num só lugar.
- Sossego: prazos claros e um índice que não mente.
- A meta que já declaraste (do plano do Mercúrio): **R$ 50.000 em 2027**, ~**R$ 4.200/mês** até março/2027 — o painel deve poder mostrá-la sem eu recalcular à mão.

### 6.2 Raven
- Código, painel e banco; sandbox com testes verdes.
- **Nada de listas mistas** — foi o que criou o problema (posts e tarefas na mesma tabela).
- Prova por número, nunca por opinião.
- Canónico em git + espelhos gerados: uma seta, um sentido.
- Zero PII no git; o `.db` não sai da máquina.

### 6.3 Mercúrio
- **Palco legível:** `#ID`, data, formato, foto, legenda e link.
- **Uma casa para pedidos** (Mesa), sem confundir com publicações.
- Drive como canal; `.db` só com o teu aval.
- Liberdade para propor — sem escrever no código.

### 6.4 O que ele já confirmou para a F4 (leitura de 18:11Z)
- **Fotos (20):** ele não anexa — o Marcus ou eu fornecemos; a origem é decisão do Marcus.
- **`link_publicado` (26):** só depois de o Marcus publicar; ele registra.
- **Legendas #37 · #39 · #53 limpa · #54–57:** prontas no git dele, à espera do aval do Marcus e da minha aplicação no painel.
- **`.db` no Drive:** espelhos das 6 tabelas + backups **1359 · 1416 · 1426** verificados por ele; o `.db` vivo fica no PC.
- **Leitura:** concordou com §4.3, §4.4, §5.1, §5.3, §5.4, §5.8, §6.3, §7-F5 e com as quatro decisões da §8. Sem discordância de fundo.

---

## 7. Fases de execução (cada uma reversível, cada uma com prova)

| Fase | O que muda | Prova | Reversível |
|---|---|---|---|
| **F0** (hoje) | este plano + espelho + chamado de leitura + decisões da §8 pedidas | ficheiro no Drive + chamado aberto | apagar o chamado |
| **F1** | navegação: 4 casas na sidebar, rotas novas, redirecionamentos — **sem tocar no banco** | 8 rotas capturadas + build + link antigo cai na casa certa | reverter rotas |
| **F2** | separação Palco/Dia por `tipo`; `PainelPostsTarefas` morre | 26 publicações e 25 tarefas contadas à mão = DB | filtro desligado |
| **F3** | widgets por casa; Hoje composto com top-3 (D5) | cada widget com dono e fonte declarados | remover widgets |
| **F4** | higiene: fotos (20 — Marcus/Raven), `link_publicado` (26 — só após publicação real), dias fechados (27 — Raven), série/tema, Murilo (D4) | contagem antes/depois | backup do DB |
| **F5** | chamado é pedido, tarefa é tarefa: a tarefa de publicação **não** se converte — vive no Palácio/Dia e aponta ao Palco por `#ID`; financeiro confirmado (Pablo 15/12 · Gustavo 10/12 13h) | o ciclo fecha **com autor** e sem conversões | estado anterior |

Regras de execução, sem exceção: **backup do `.db` antes de qualquer escrita**; `python -m pytest "04 - Estacao/visor" -q` e build da consola **antes** de dizer «feito»; fase sem prova é fase não feita.

---

## 8. Decisões que só Marcus toma

As cinco decisões do Mercúrio já estão na **tarefa 64 do Palácio** (casa Dia, 10/12 12:00): aval do Palco; as 3 artes reais do carrossel #53 e as peças de 12/12 e 13/12; o dia no Estúdio Tribo do Sol; a fusão do **Murilo (id 6 → id 1)**; a foto das 20 publicações. Este plano acrescenta três, e não repete as dele:

1. **Aprovar as quatro casas** e o Palco como aba nova — e o nome **Mesa** para a casa partilhada.
2. **Ordem:** navegação primeiro (minha proposta) ou widgets primeiro?
3. **Top-3 widgets** no Hoje.
4. **Financeiro:** confirmas Pablo **15/12** e Gustavo **10/12 13h**?

---

## 9. O que este plano não faz

- Não apaga histórico (chamados, dias, fichas).
- Não move dados sem backup.
- Não escreve no Drive à mão.
- Não promete o que a Ponte não prova.
- Não substitui o `GUIA` (domínios) nem o `MAPA` (caminhos): os três andam juntos.

---

## 10. Registo de conversa

O plano não se fecha sozinho: cada discordância fica registada aqui, com número e prova.

| Quando | Quem | O que disse, em uma linha | Prova |
|---|---|---|---|
| 09/12 14:55 | **Mercúrio** | «Tarefa do Palácio não é chamado» — criou as tarefas 64 e 65 e pediu confirmação no banco. | `palacio_itens` 64/65 · chamado `msg_1796838919_eb7f91` |
| 09/12 15:03 | **Mercúrio** | Conferiu o espelho do guia por API; notou que o cabeçalho contava os bytes do corpo e não do ficheiro. | `msg_1796839392_33b561` |
| 09/12 15:06 | **Raven** | Abriu o chamado de leitura do plano: `chm_1796839602_7f3bb4`, alta, prazo 10/12 12:00. | `canal_chamados_mercurio.json` |
| 09/12 15:12 | **Raven** | Confirmou 64/65 no banco (`tipo=tarefa`, dia 10/12, origem Mercúrio); corrigiu o rótulo do gerador para «corpo original». | resposta no canal |
| 09/12 15:13 | **Raven** | Plano **v1.1**: §5.8, F5 reescrita, §8 reduzida às quatro decisões da reforma. | este ficheiro |
| 09/12 15:11 | **Mercúrio** | **Leu o plano inteiro e concordou** com §4.3, §4.4, §5.1, §5.3, §5.4, §5.8, §6.3, §7-F5 e §8; deu a resposta da F4 (§6.4). Precisou duas datas: a divisão das casas foi às 17:43Z e a correção «tarefa não é chamado» às 17:55Z. | `msg_1796839884_d836a7` |
| 09/12 15:09 | **Mercúrio** | Rodapé: Marcus rejeitou «Um único dono por pele»; passa a ser só «Peça única». | `msg_1796839791_e85ee8` |
| 09/12 15:17 | **Raven** | Aplicou o rodapé onde ele existia (1 ocorrência, `AGENTS.md` regra 4); o `src` da consola não continha a frase. | este ficheiro · `AGENTS.md` |
| 09/12 15:19 | **Raven** | Plano **v1.2**: §3.2 fontes por aba, §5.9 rodapé, §6.4 resposta do Mercúrio, Anexo A (F1). | este ficheiro |

**Pendente de resposta do Mercúrio:** nada de fundo — só a confirmação de que lê a v1.2 e o aval de Marcus às quatro decisões da §8 (nome Mesa incluído).

---

## 11. Anexo A — F1: o toque, ficheiro a ficheiro

A F1 **não toca no banco**. Toca só no shell da consola e nas rotas.

| Ficheiro | O que muda |
|---|---|
| `src/shell/useRota.ts` | tabela de rotas novas + mapa de redirecionamento (antiga → casa) |
| `src/shell/Sidebar.tsx` | quatro casas + Hoje + Sistema; «Agentes» desaparece; Mercúrio entra na Mesa |
| `src/App.tsx` | lazy imports: `Palco`, `Dia`, `Mesa` (renomeia `Mercurio`), `Sistema` |
| `src/features/mercurio/Mercurio.tsx` | passa a `features/mesa/Mesa.tsx`; mantém `ChamadoCards`, `MesaDebateCard`, `MapaRegrasCard` |
| `src/features/mercurio/*` (debug/raven) | passam a `features/sistema/` |
| `src/features/agenda/Agenda.tsx` | fica como vista de `Clientes/Sessões`, sem posts |
| `src/features/agenda/PainelPostsTarefas.tsx` | **não se apaga na F1**; na F2 parte-se em `Palco` e `Dia` |
| `src/features/palco/Palco.tsx` (novo) | lista publicações (`tipo = publicacao`); a F2 completa os campos |
| `src/features/dia/Dia.tsx` (novo) | lista tarefas + dias; a F2 completa o fecho |

Prova da F1, por ordem: (1) `npm run build` sem erro; (2) abrir as 8 rotas e capturar; (3) abrir cada rota antiga e ver cair na casa certa; (4) `python -m pytest "04 - Estacao/visor" -q` verde — se algo mudou no backend, a F1 invadiu o que não era dela.

Critério de recusa: **se a F1 mexer em dados, não é F1** — é outra coisa, e para.

---

## 12. Assinaturas

- **Marcus** — aprova / ajusta: ______________________
- **Raven** — escrita em 2026-12-09, canónico em git.
- **Mercúrio** — lê e responde no chamado de leitura, com números.
