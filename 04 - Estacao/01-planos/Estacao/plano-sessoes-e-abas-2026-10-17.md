# Plano — A Estação com Sessões (arquitetura robusta) · Raven + opencode local

> [!quote] ==A conversa é o artefacto; o processo é apenas o corpo.== Hoje a consola endereça o **PID** e chama-lhe «sessão» — e é por isso que a conversa parece efémera e não há abas. Este plano dá à estação a **sessão como coisa**: nome, data, artefactos, abas — sob a lei do Palácio: **um estado, N observadores**, e **o endereço a viajar na mensagem**.

**Fonte:** o Criador, 2026-10-17 (a observação ao voltar: o fio reencarna da cache; uma só conversa; sem controlo das sessões nem dos artefactos) + a referência que ele trouxe do **AI Studio (Gemini)**.
**Companheiros:** [[raven_consola_estado|o Estado da Consola]] · [[plano-estado-e-fonte-2026-10-15|O Estado e a Fonte]] · [[plano-rce-rede-2026-10-16|o RCE e a Rede]] · `consola/src/canais/hub.ts` · `consola/src/estado/loja.ts` · `consola/src/App.tsx` · `visor/servidor.py` · `.opencode/plugin/visor_raven.ts`.
**Provas:** tudo o que está marcado ==verificado== foi lido no **SDK instalado** (`@opencode-ai/sdk`: v1 `dist/gen`, v2 `dist/v2/gen`) ou no código do projeto, a **17/10/2026**. Nada aqui é de memória.

---

## 0. As três decisões que são do Criador

1. **Snapshots** — a chave `snapshots: true` é o que liga o **reverter/ramificar** e os **diffs**. Custa disco; sem ela, a coluna mostra os ficheiros tocados mas **não** o que mudou dentro deles.
2. **Canais por sessão** (um diretório por sessão) vs **um canal com chave de sessão**. Recomendo **por sessão** — a razão está na §8 (==a lição de hoje: dois donos, um ficheiro, uma guerra surda==).
3. **Âmbito das abas** — só conversas locais (mesma máquina) ou já com o campo `sessao` pronto para o **nó remoto** (`alvo`)? Recomendo **local primeiro**, mas com o `sessao` desde o início, para o remoto ser só transporte.

---

## 1. O que se pede (a dimensão)

* Sessões como **artefactos**: nomear · listar · abrir · retomar · fechar · arquivar · apagar.
* **Abas** na consola: várias conversas vivas, cada uma com o seu par agente/modelo.
* **Artefactos por sessão**: tokens · custo · ficheiros tocados · idade · estado (*activa · compactada · arquivada*).
* **A fonte em vez da cache**: o fio lido do opencode — o `localStorage` passa a **cópia de arranque**.
* Governo: **nova · compactar · partilhar · arquivar · apagar · reverter** (+ **duplicar**, a construir).

---

## 2. A fonte de verdade (o protocolo do opencode) — ==verificado==

### 2.1 O objeto `Session` (v2)

| campo | o que é |
|---|---|
| `id` · `slug` · `directory` · `path?` | a identidade e o chão da sessão |
| `parentID?` | **a árvore** — os subagentes já criam sessões-**filhas** |
| `summary { additions, deletions, files, diffs? }` | os **artefactos**: o que a sessão tocou |
| `cost` · `tokens { input, output, reasoning, cache { read, write } }` | a contabilidade real, **por sessão** |
| `time { created, updated, compacting?, archived? }` | a data, o resumo em curso, o **arquivo** |
| `permission?` | o conjunto de regras que a sessão usa |
| `revert { messageID, partID?, snapshot?, diff? }` | **o ramo**: onde se voltou atrás |
| `share?` | a partilha (o link) |

### 2.2 O que isto significa (as quatro respostas)

* **Reiniciar NÃO cria sessão nova.** O `id` é estável e o histórico é **acrescentado**. ==Parece nova porque o nosso endereço é o PID.==
* **A memória é o histórico reenviado ao modelo** em cada turno — e, quando o contexto enche, a **compactação** substitui os turnos velhos por **um resumo** (`type: "compaction"` com `summary: string`; eventos `session.next.compaction.*` · `session.compacted`), mantendo os recentes **verbatim** (`compaction.keep` / `preserve_recent_tokens`). ==Encolhe-se a **janela**, nunca a **memória** (as mensagens cruas ficam guardadas).==
* **A expiração não existe.** Há **`time.archived`** — esconder, não expirar. O «tempo de expiração» que se vê em colunas laterais de outros UIs é **camada de interface**.
* **Os artefactos já vêm no objeto.** `summary` (ficheiros, `+`/`−`, diffs) · `cost` · `tokens` · `parentID`. ==A coluna lateral que o Criador quer já existe no protocolo: falta mostrá-la.==

### 2.3 Eventos, comandos e rotas

* **Eventos:** `session.status` · `session.idle` · `session.compacted` · `session.deleted` · `session.next.compaction.started/delta/ended` · `session.next.revert.staged/cleared/committed` · `permission.asked`/`permission.replied` *(v2)* · `question.asked`/`question.replied` · `message.updated`.
* **Comandos do TUI:** `session.new` · `session.list` · `session.share` · `session.interrupt` · `session.compact`.
* **Rotas de resposta:** permissão v1 `/session/{id}/permissions/{permissionID}` · permissão v2 **`/permission/{requestID}/reply`** · pergunta `/question/{id}/reply`.

### 2.4 O snapshot — respondido ao Criador

* **A chave é do config, não é um ficheiro teu:** `snapshots: true` (o nome antigo `snapshot` está **deprecated**). O teu **global** (`~/.config/opencode/opencode.json`) tem `"snapshot": false` → ==a porta dos ramos está fechada, e fechou-se sem se anunciar.==
* **O dado vive no diretório de dados do opencode** (`~/.local/share/opencode/…` — onde vive também o `tool-output`), e é **referenciado por id**: `Session.revert { snapshot?, diff? }` e `snapshot?: string` nas mensagens/partes (há uma parte de tipo `"snapshot"`).
* ==Eu **não invento** o caminho exato: se me autorizares **uma leitura** ao diretório de dados (o pedido `external_directory`), eu digo-te o nome da pasta que esta versão usa, nesta máquina.==

### 2.5 A correspondência com o AI Studio (a referência que ele trouxe)

| AI Studio | opencode (verificado) | no nosso lado |
|---|---|---|
| histórico reenviado a cada mensagem | **igual** — a sessão **é** o contexto | o plugin **já publica** tokens/cache |
| «janela gigante» (1–2 M tokens) | igual **+ compactação automática** | o `session.compacted` deixa a consola dizer «**resumida às X:XX**» |
| editar o histórico e reexecutar (ramos) | **`revert`** | ==precisa de snapshots — hoje desligado== |
| duplicar (Fork) | a **árvore** existe (`parentID`) | «duplicar conversa» **não** é comando do TUI: constrói-se |
| partilhar (Share) | `session.share` + `share: manual\|auto\|disabled` | = o link; existe, por ligar |
| excluir | evento **`session.deleted`** | = apagar; existe, por ligar |
| data · expiração | `time.created/updated/archived` (**arquivar ≠ expirar**) | a coluna (F1) |

> [!note] O AI Studio descreve um **produto** (um ficheiro no Drive, três pontinhos). Nós descrevemos um **protocolo** — as mesmas ações, sob a nossa lei: **um estado, N observadores**, e **o endereço a viajar na mensagem**.

---

## 3. A ferida (com evidência)

* `consola/src/App.tsx`: `· sessão ${alvo}` · `sessão {alvo}` · `Escreve à Raven (sessão ${alvo})…` — e `alvo` é o **pid** (na rede, o nó é `agente:<pid>`). ==Chamamos «conversa» ao **processo**.==
* `consola/src/estado/loja.ts`: `CHAVE_CHAT` em `localStorage` — o fio é um **retrato do browser**.
* `.opencode/plugin/visor_raven.ts`: `let sessaoAtual = ""` — **uma** sessão, uma string; e os canais (`canal_tui`, `canal_pensamento`, `canal_atividade`, `canal_stats`, `canal_pergunta`) são **globais**.
* **Consequência:** reiniciar → PID novo → perde-se a âncora (e cai-se na cache); duas conversas no mesmo processo → **indistinguíveis**. ==É o mesmo veneno do seletor de modelo: o endereço está no nível errado.==

---

## 4. A doutrina aplicada (três leis)

1. **Um estado, N observadores** — o hub continua a **autoridade**; agora o estado é **por sessão**.
2. **A escolha e o endereço viajam na mensagem** — o `modelo` (já feito, 17/10) e agora o **`sessao`**.
3. **Quem fala com o opencode é só o plugin** — é o único que tem o `serverUrl` e o nervo. O hub **não** fala com o opencode: **serve** estado. ==Sem dois estados.==

---

## 5. A arquitetura alvo

```
        ┌──────────────────────────────────────────────────────────────┐
        │  OPENCODE — AS SESSÕES (a FONTE: histórico, tokens, artefactos)│
        └───────────────▲──────────────────────────┬───────────────────┘
       protocolo (serverUrl)                      │ eventos
        session.prompt · replies                  ▼
        ┌──────────────────────────────────────────────────────────────┐
        │  PLUGIN — o nervo e os olhos (UNICO a falar com o opencode)   │
        │  publica: visor/sessoes.json (registo)                        │
        │           visor/sessoes/<ses>/{fio,atividade,pensamento,      │
        │                                stats,pergunta,resposta}.json  │
        └───────────────┬──────────────────────────▲───────────────────┘
                        │ publica                   │ entrega (rota da geração)
                        ▼                           │
        ┌──────────────────────────────────────────────────────────────┐
        │  HUB — a AUTORIDADE do estado (não fala com o opencode)       │
        │  GET /api/sessoes · /api/sessao/<ses>/<canal> · /eventos(SSE) │
        └───────────────┬──────────────────────────▲───────────────────┘
                        │ lê o estado               │ fala (fala_usuario.json
                        ▼                           │  {sessao, alvo, texto, modelo})
        ┌──────────────────────────────────────────────────────────────┐
        │  CONSOLA — as ABAS · a COLUNA · o FIO lido da FONTE            │
        │  localStorage = cópia de arranque (não verdade)               │
        └──────────────────────────────────────────────────────────────┘
```

### 5.1 As quatro camadas, e a fronteira de cada uma

| camada | é | fronteira |
|---|---|---|
| **opencode** | a **fonte** | não se toca |
| **plugin** | o **nervo** | traduz a fonte em canais · **único** a falar com o opencode |
| **hub** | a **autoridade do estado** | serve canais + SSE + cadeado + auditoria · **não** fala com o opencode |
| **consola** | os **olhos e a boca** | lê o hub; abas, coluna, fio; a cache só para arrancar depressa |

---

## 6. Os contratos (campo a campo)

| canal | vive em | quem escreve | conteúdo |
|---|---|---|---|
| **registo** | `visor/sessoes.json` | plugin (`session.list`) | `[{ id, slug, titulo, directory, parentID?, agente, modelo, tokens{…}, custo, time{…}, summary{…}?, estado }]` |
| **fio** | `visor/sessoes/<ses>/fio.json` | plugin | `[{ ts, de: "raven"\|"criador", texto, fonte: "opencode", ts_opencode }]` |
| **atividade** | `…/<ses>/atividade.json` | plugin | `{ ativo, o_que, ts }` (hoje global) |
| **pensamento** | `…/<ses>/pensamento.json` | plugin | `{ texto, ts }` (hoje global, já com 6,4 KB — **precisa teto**) |
| **stats** | `…/<ses>/stats.json` | plugin | `{ sessao, modelo, tokens_in, tokens_out, cache_read, custo, ts }` |
| **pergunta/resposta** | `…/<ses>/pergunta.json` · `…/resposta.json` | plugin · hub | o cartão (já leva `sessao`; passa a viver por sessão) |
| **fala** | `visor/fala_usuario.json` | hub → plugin | `{ sessao, alvo, texto, modelo, ts, de }` — ==o endereço viaja aqui== |

**Rotas novas no hub:** `GET /api/sessoes` · `GET /api/sessao/<ses>/<canal>` · `POST /api/sessao/<ses>/falar` · `POST /api/sessao/<ses>/responder` · `/eventos` com `{ sessao, canal }` (==a consola refresca só a aba certa, não o mundo inteiro==).

---

## 7. As fases (com aceitação)

### F0 — A FONTE E O REGISTO *(pequena — e mata o feitiço da cache)*

* **plugin:** publica `visor/sessoes.json` (do `session.list`) e passa a carimbar o **`ses_…`** no `stats` e no `fio`.
* **hub:** `GET /api/sessoes` (só passa).
* **consola:** mostra **título + `ses_…` curto** onde hoje mostra o PID; o fio passa a ler-se da **fonte**; o `localStorage` fica **de reserva**.
* **Aceitação:** reiniciar a consola → o **mesmo** fio, o mesmo endereço; o PID deixa de fingir de conversa. *(Precisa de reinício do opencode.)*

### F1 — A COLUNA

* Por sessão: tokens · custo · ficheiros tocados · idade · selo **archived** · sinal de **resumida**.
* **Aceitação:** a coluna mostra a verdade — e o **frio** quando não há dado. ==Nunca um número cravado.==

### F2 — AS ABAS *(a fase grande)*

* Abas: **abrir · retomar · fechar**; o **endereço** em todas as mensagens (falar, parar, permissões, perguntas); **canais por sessão**.
* **Aceitação:** duas sessões ao mesmo tempo, cada aba com o seu fio, o seu modelo e os seus cartões — ==sem cruzamento==; fechar uma não fecha a outra.

### F3 — GOVERNAR

* `nova` · `compactar` · `partilhar` · `arquivar` · `apagar` · `reverter` (+ **duplicar**, construído sobre `parentID`).
* **Aceitação:** criar uma sessão nova **da consola** e falar nela; reverter um turno (com snapshots ligados).

### F4 — A LEI DA CASA *(higiene)*

* `visor/sessoes/` com **teto de ficheiro** (não de sessão): o fio guarda as últimas N mensagens; o resto lê-se **da fonte**. A auditoria ganha as ações de sessão.

---

## 8. Riscos e feridas (a lição de hoje serve de aviso)

1. **Dois donos, um ficheiro** — foi o que hoje me obrigou à guarda de PID no canal da pergunta. Por isso: **um diretório por sessão**; e no registo, `de`/pid + «quem manda» quando houver duas instâncias do opencode.
2. **O ficheiro que cresce** — `canal_pensamento.json` já tem **6,4 KB**; por sessão e com teto, o resto vem da fonte.
3. **Eventos sem `sessionID`** — no plugin, `?? sessaoAtual` é a muleta de hoje; passa a **mapa por parte/mensagem** (como se fez com a contagem de ferramentas).
4. **Snapshots desligados** — sem eles: sem reverter/ramificar, e `summary.diffs` pode faltar. ==A coluna tem de **dizer porquê**, não fingir.==
5. **Reinícios** — tudo o que é do plugin só entra no **arranque**: agrupar as mudanças do plugin por janela de reinício (a janela de hoje já leva três: permissão v2 · canal órfão · F0).
6. **A v1 morreu nas permissões** — lição registada: ==cada geração, a sua rota; e o código velho não se anuncia quando morre.==

---

## 9. Fora de âmbito (a fronteira)

* A **Dell/Golem** e o **jogo**: as sessões são do opencode, não do motor.
* Não se inventa estado: o que não vem da fonte fica «frio» — e dito.

---

## 10. O que já está feito (para não se repetir)

* **17/10:** o modelo viaja na mensagem (a cura do seletor) · a permissão **v2** + rota com queda · o canal **órfão** (o cartão que não fechava) · o cartão com **estado de entrega** e respostas **por índice**. Ver [[raven_primeira_pagina|o Fio do dia]].
* **17/10 (F0):** `snapshot: true` no config do projecto (**singular** — é o nome que esta versão conhece) · `GET /api/sessoes` no hub · a consola mostra **a conversa** (`ses_…`) e o PID passa a ser o **NÓ** · o plugin publica o registo.
* **17/10 (F1):** a **coluna** dos artefactos (selo · nome · idade em palavras · tokens · cache · custo · ficheiros · **filhas**) — ==e o selo **não finge**: sem registo diz `sem-registo`==. Um só observador: o `App` faz o poll e a loja serve todos.
* **17/10 (F2):** **as abas** + o **fio lido da fonte** (`sessoes/<ses>/fio.json`) + **stats por sessão** + o **cartão filtrado pela aba**. Rotas `GET /api/sessao/<ses>/<canal>` com lista branca e saneamento. Provado: a cache **não** vaza para o ecrã; trocar de aba troca a conversa; cada aba mostra os seus números.
* **17/10 (ferida curada):** o **SSE reenviava a última fala** em cada ligação (spread invertido no `_sse`) — a fala repetida no fio. Curado e provado.
* **Feito depois:** **F3** (governar — provado ao vivo) · **F4** (tectos de ficheiro · auditoria) · e o **reinício do opencode** cumpriu-se (o plugin novo está vivo, PID 9276; as abas e o fio leem-se da fonte). ==Continua **por provar** só a **permissão v2 real** (o cartão sem prova de ponta a ponta — o `canal_pergunta.json` está frio).== E nasce a **F5 — a lei do TUI** (abaixo).

### F3 — GOVERNAR *(feita, 17/10 — à espera do reinício do opencode para ficar viva)*

* **O protocolo, no SDK instalado (não de memória):** `POST /session` (nova) · `PATCH /session/{id}` (nome e **`time.archived`**) · `DELETE /session/{id}` · `POST /session/{id}/share` · `POST /session/{id}/summarize` (`providerID`+`modelID` **obrigatórios**) · `POST /session/{id}/revert` (`messageID`) · `POST /session/{id}/unrevert` · `POST /session/{id}/fork` (`messageID?`) · `POST /session/{id}/abort`.
* **O transporte:** `pedido_sessao.json` (hub → plugin) e `resposta_sessao.json` (plugin → hub). O hub **valida** a ação contra uma **lista branca** (`ACOES_SESSAO`), exige a sessão quando a ação a nomeia e **AUDITA** (`governo:<acao>` em `rede_auditoria.json`); o plugin executa e **reporta** (`/api/sessao/governo/resultado`, com token) — ==nada se governa em silêncio.== **Doze ações:** `nova` · `renomear` · `compactar` · `partilhar` · `despartilhar` · `arquivar` · `desarquivar` · `apagar` · `reverter` · `restaurar` · `duplicar` · `interromper`.
* **A consola:** o botão **`+ nova`** nas abas (nasce uma conversa e a consola **salta** para ela); a coluna da conversa ganhou a secção **GOVERNAR** (`renomear · resumir · duplicar · restaurar · partilhar · arquivar · apagar`) com o **desfecho dito** («a caminho…» → «feito» ou o **erro**); e cada mensagem do fio ganhou **`↩ reverter até aqui`**. ==Enviar não é entregar: o `governarEAguardar` só desfaz o «a caminho» quando o opencode respondeu mesmo.==
* **Provas:** SDK lido campo a campo · hub **vivo** (`/api/sessao/governo` **200** · ação fora da lista **400** · sessão em falta **400** · `nova`/`compactar` **200** · resultado sem token **403** · os canais internos **404**) · `py_compile` ok · plugin `tsc` **0 erros** · `tsc -b` + `vite build` **limpos**. ==**Provada ponta-a-ponta depois do reinício** (18:30–18:37, 17/10): a `rede_auditoria.json` mostra `governo:nova` («Prova da Raven - F3») → `governo:reverter` **ok** → `renomear`/`arquivar`/`desarquivar` **ok**; o `resposta_sessao.json` fecha `ok:true`.==

### F4 — A LEI DA CASA *(feita, 17/10)*

* **O tecto do fio:** lê-se da fonte só o fim (40–60 mensagens); o histórico inteiro fica no opencode. **A poda:** a pasta `sessoes/` guarda **um diretório por conversa que AINDA EXISTE** — quando o opencode apaga uma conversa, o retrato dela sai do disco (==provado em sandbox: o fantasma morre, os 7 reais ficam==). **A auditoria** das ações de sessão vive na mesma `rede_auditoria.json` (append-only).

---

## F5 — A LEI DO TUI *(o «nosso SDK localhost» — proposta, 17/10)*

> [!quote] ==Não estamos a construir um **espelho** da sessão. Estamos a fazer da consola um **cliente pleno** do servidor local — como o TUI é.== O TUI **não é** a fonte: é apenas **mais um cliente** do `opencode serve`. A diferença — e o gargalo — é que ele guarda **tudo keyed por sessão**; nós ficámos com **singulares** da fase em que só havia **uma** conversa. Esta fase remove esses singulares.

**A prova de que o TUI é só um cliente** (lida no SDK instalado, `@opencode-ai/sdk`): `createOpencodeServer()` lança `opencode serve --hostname --port` (a fonte do estado); `createOpencodeClient({ baseUrl, directory })` é o cliente HTTP; e `createOpencodeTui()` lança `opencode` com `--session` · `--model` · `--agent` — ==o TUI, o nosso plugin e (por nosso intermédio) a consola falam com o **mesmo** servidor.== Por isso o que se decide no TUI aparece no nosso lado: é o **mesmo** estado.

### F5.0 — Os sete singulares a curar

Cada um é hoje **uma** variável no plugin (`visor_raven.ts`); cada um funde conversas e é a raiz da sobrecarga.

| singular (hoje) | onde | contrato alvo |
|---|---|---|
| `sessaoAtual` | string global; fallback `?? sessaoAtual` ao ler eventos | só «qual estou a **ver**» — a atribuição usa **sempre** o `sessionID` do evento; sem ele, **frio e dito** |
| `pedidoPendente` | **um só** (permissão **ou** pergunta) | `Map<requestID, pedido>` — ==N sessões podem esperar ao mesmo tempo== |
| `permissaoPendente` | string | parte por sessão (via `pedidoPendente`) |
| `ferramentasAtivas` | `Map<partId, nome>` global | chavear por sessão (o `sessionID` da parte) |
| `aPensar` | boolean global | por sessão |
| `modeloVivo` · `modeloEscolhido` | strings globais | `Map<sessionID, modelo>` — ==o TUI escolhe o modelo **por sessão**== |
| `canal_pensamento` · `canal_atividade` · `canal_pergunta` | ficheiros **globais** | `sessoes/<ses>/{pensamento,atividade,pergunta}.json` (o `fio`/`stats` **já** são por sessão) |

### F5.1 — O que NÃO muda (a nossa lei, não a do TUI)

* O **hub continua a autoridade** — a consola **não** fala com o opencode; o **plugin é o único nervo**. ==Sem dois estados.==
* A **fala viaja com a sessão** (já feito: `entregarFala(texto, sessao)`, o `body.model` na mensagem).
* O **fio** e as **stats** por sessão (já feitos, `publicarDetalhe`).

### F5.2 — A boca (o último pedaço de TUI a aposentar)

* Hoje, sem sessão ou sem modelo, a fala cai no **TUI** (`client.tui.appendPrompt` + `submitPrompt`). ==Isso põe o TUI como **boca** — o que contraria «o nosso SDK localhost».==
* **Alvo:** o `session.prompt` (com `body.model`) é o **único** caminho; o TUI passa a **queda**, não via.
* **Risco honesto:** se o `session.prompt` falhar, a fala perde-se. Mantém-se o **aviso de não-entrega** (o cartão já o faz: «a resposta não foi entregue») para ==não se fingir entrega==.

### F5.3 — Contratos dos canais (alvo, por sessão)

| canal | onde passa a viver | conteúdo |
|---|---|---|
| pensamento | `sessoes/<ses>/pensamento.json` | `{ id, ts, texto, fim, sessao, de }` |
| atividade | `sessoes/<ses>/atividade.json` | `{ ativo, o_que, sessao, ts, de }` |
| pergunta | `sessoes/<ses>/pergunta.json` | `{ id, ts, sessao, tipo, titulo, alvo, opcoes \| perguntas, de }` |
| (fio · stats) | `sessoes/<ses>/{fio,stats}.json` | **já é o alvo** |

O hub alarga a **lista branca** de `GET /api/sessao/<ses>/<canal>` a `pensamento` · `atividade` · `pergunta` — *(**feito pelo Criador**, 17/10)*. A consola deixa de ler a barra/o 💭 «do processo» e passa a ler **da conversa visível** — *(**feito via a viva**, F5.d: o plugin espelha a aba no global, e o SSE leva-a; os canais por sessão ficam para quem quiser ler uma aba **sem** ser a viva).*

### F5.4 — As fases internas (para não se fazer tudo de uma vez)

* **F5.a — o chão** *(código feito, 17/10 — ==à espera do reinício do opencode==)*: tudo passou a `Map`/`Set` por sessão no plugin — `ferramentasAtivas` (Map de Maps) · `aPensar` (Set) · `permissaoPendente` (Set) · `pedidosPendentes` (Map por **requestID**) · `modelosVivos` (Map). O `sessaoAtual` **deixou de ser fallback**: só muda com uma mensagem do **Criador** (`user`) ou do `chat.message` — ==uma mensagem de fundo já não rouba o ecrã.== **Sem tocar em ficheiros:** o canal global (barra · 💭 · stats) passa a mostrar **só a conversa visível**; a fala limpa **só** as testemunhas **daquela** sessão. `tsc` **0 erros**. *(falta a prova viva depois do reinício: dois turnos, o estado de cada um não se cruza.)* **Fica global por ora:** o `modeloEscolhido` — o `pedido_provider.json` ainda não traz sessão; dá-se-lhe o `sessao` na F5.b.
* **F5.b — os canais** *(código feito, 17/10 — ==à espera do reinício do opencode==)*: o **pensamento**, a **atividade** e o **cartão** (permissão/pergunta) passam a viver em `sessoes/<ses>/{pensamento,atividade,pergunta}.json` (via `canalSessao()`); o **global** passa a **espelho da viva** — `espelharViva()` reescreve a barra/💭/cartão da conversa visível ao trocar de aba (==o cartão segue a aba: o corpo é guardado no pedido e reespelhado==). O **hub já os servia** (o Criador alargou o `CANAIS_SESSAO` a `atividade`/`pensamento`/`pergunta`/`resposta`). `tsc` **0 erros**. *(falta reiniciar; e a consola ler por aba — F5.d.)* ==É isto que faz a estação parecer **duas TUIs**: cada conversa com os seus canais, e o global só a que se vê.==
* **F5.c — a escolha por aba** *(código feito, 17/10 — ==à espera do reinício==)*: o **motor por conversa**. O `pedido_provider.json` ganha `sessao`; o plugin troca `modeloEscolhido` (string) por **`modelosEscolhidos: Map<sessao, modelo>`** (com a reserva sem sessão); o `entregarFala` escolhe o motor **da sessão de destino**; o seletor da consola envia a **aba activa** e limpa a escolha optimista ao trocar de aba. ==O opencode já o permitia — o modelo VIAJA NA MENSAGEM (`body.model`), **não** fica fixo na sessão; era o **nosso** lado que o guardava numa string.== **Uma aba em `deepseek`, outra em `space-bunny`, ao mesmo tempo.**
* **F5.d — a viva** *(código feito, 17/10 — ==à espera do reinício==)*: ==quem vê é quem manda.== A consola diz ao hub qual aba mostra (`POST /api/viva` → `visor/viva.json`, ignorado no git como os canais); o plugin vigia-o e passa a espelhar **essa** conversa nos canais globais (`espelharViva()` + `publicarProviders()`). Quando a consola manda a viva, o Criador a falar **noutra** conversa (na TUI) já **não** rouba o ecrã — e a barra/💭/cartão **seguem a aba**. ==É isto que fecha o «duas TUIs».==
* **F5.e — a boca** *(pendente)*: hoje a fala **sem** sessão/modelo ainda cai no **TUI** (`tui.appendPrompt` + `submitPrompt`). O alvo é o `session.prompt` (com `body.model`) ser o **único** caminho; o TUI desce a **queda**. ==É o último pedaço de TUI a aposentar.==

**Provas desta janela (17/10, antes do reinício):** plugin `tsc` **0 erros** · hub `py_compile` **OK** · consola `tsc -b` + `vite build` **limpos** (840 módulos). ==Falta a **prova viva**: reiniciar o opencode (o plugin é a única camada que corre código velho) e **o hub** (rotas novas `/api/viva` e o `sessao` no `/api/provider`).==

### F5.5 — Riscos

1. **O custo do poll** — um `Map` por sessão **não** relê 100 conversas. Só as **recentes** (tocadas ≤ 24 h, tecto 6–12), como já faz o `fio`. ==O que é frio fica frio.==
2. **Dois donos, um ficheiro** — a ferida de sempre: um canal por sessão, **um** dono (guarda de PID).
3. **A muleta da viva** — um evento sem `sessionID` **não** se adivinha: fica frio **e dito** (o `?? sessaoAtual` sai do código).
4. **A sobrecarga real** — esta fase dá **isolamento**, **não** velocidade do modelo: N sessões partilham o **mesmo** provider. ==A fluidez vem de **não misturar contextos**, não de processar mais depressa.==

### F5.6 — Aceitação

* Duas sessões a pedir permissão **ao mesmo tempo** → **dois** cartões, cada um na sua aba, **ambos** respondíveis.
* Trocar de aba mostra o **pensamento** e a **barra** **daquela** conversa (não os da viva).
* Uma fala **sem** modelo escolhido sai pelo `session.prompt` — ==sem passar pela TUI==.
* Cada evento aplicado pela **sua** sessão; nenhum valor global resta.

---

> [!note] ==O que isto muda, numa frase:== a estação deixa de ser **uma cabeça com N abas** e passa a ser **N conversas, cada uma com a sua cabeça** — e a consola é o cliente que as vê todas. **É o TUI — com um cérebro partilhado no meio.**
