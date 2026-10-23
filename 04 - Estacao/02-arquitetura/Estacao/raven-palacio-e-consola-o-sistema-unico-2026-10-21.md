# A Raven, o Palácio e a Consola — o sistema único

> **Natureza:** documento de arquitetura e de decisão. Não é um plano de fases soltas —
> é a **constituição** do sistema que fica depois do corte.
>
> **Decisão do Criador (Marcus), 2026-10-21:** parar de gerir dois sistemas. Focar na
> **Consola + Palácio (`docs/`)**. O **addon do Godot fica em pousio** — já tem o que
> precisa; volta quando o Godot voltar, e volta mais fácil porque a estação estará
> organizada.
>
> **Método:** tudo o que este documento afirma sobre tamanho, contagem ou caminho foi
> **medido no filesystem nesta data** — não vem de memória. Onde não há medida, está
> escrito `—`.
>
> **Irmãos:** [[raven_mente_mapa|o Mapa Mental]] · [[raven-o-que-ela-e-hoje|o que ela é hoje]] ·
> [[mapa-funcional-consola-raven-2026-10-19|o mapa funcional da consola]] ·
> [[raven_consola_estado|o estado da consola]] · [[raven_arquitetura_e_planos|a arquitetura e os planos]].

---

## 0. Registo de decisão (ADR)

| Campo | Valor |
|---|---|
| **Data** | 2026-10-21 |
| **Decisor** | Marcus (Criador) |
| **Contexto** | Três cérebros a respirar ao mesmo tempo: o addon (Godot), o agente (TUI/opencode) e o Palácio (memória nos `docs/`). Cada verdade com duas cópias, cada correção com dois sítios. |
| **Decisão** | O sistema oficial passa a ser **Palácio + Consola + Agente + Canais + Hub**. O addon entra em **pousio**: não recebe features, não é refatorado, não é apagado. |
| **Consequência** | Toda a evolução nova acontece na estação. O addon torna-se, no futuro, um **cliente** da estação — não uma mente paralela. |
| **Consequência** | O Palácio deixa de ser "a memória do addon" e passa a ser **a única fonte de memória** do sistema. A semente do addon é uma **cópia de exportação**, nunca uma segunda verdade. |
| **Consequência** | A consola ganha uma obrigação nova: **tornar o Palácio visível**. Sem isso, o corte melhora a manutenção mas piora a identidade — um corpo maior sem memória à vista. |

---

## 1. O diagnóstico — porque é que dois sistemas viraram três

### 1.1. O inventário medido (2026-10-21)

| Órgão | Onde vive | Ficheiros | Linhas | Bytes |
|---|---|---:|---:|---:|
| **Palácio** (memória) | `01 - Raven/` | 112 `.md` | 9 004 | 937 691 |
| **Planos** (fora do Palácio) | `04 - Estacao/01-planos/` | 50 `.md` | — | 699 773 |
| **Consola** (corpo/UI) | `04 - Estacao/consola/src/` | 36 (22 `.ts` + 14 `.tsx`) | 12 078 | 439 307 |
| **Hub** (autoridade) | `04 - Estacao/visor/servidor.py` | 1 | 3 902 | 183 877 |
| **Plugin** (o nervo) | `.opencode/plugin/visor_raven.ts` | 1 | 2 081 | 88 250 |
| **Voz** (Kokoro) | `04 - Estacao/tts_bridge/tts_server.py` | 1 | — | 10 425 |
| **Addon** (Godot, em pousio) | `addons/raven_copilot/` | 140 `.gd` | 60 452 | 2 588 262 |
| └ só **subsistemas** | `addons/raven_copilot/subsystems/` | 51 `.gd` | 20 202 | 863 726 |

> **Nota honesta sobre os "35 e poucos":** o Criador falou de ~35 sistemas; o filesystem
> diz **51** ficheiros em `subsystems/` (mais **42** em `scripts/core/`). A diferença não
> importa para a decisão — mas fica registada, porque **um número dito de memória não é
> um número medido**.

### 1.2. As duplicações reais (não teóricas)

| O que existe duas vezes | Onde A | Onde B | Quem ganha |
|---|---|---|---|
| **Memória** | `01 - Raven/` (112 notas) | `addons/raven_copilot/memorial/` (6 notas — a semente) | **A** (a viva) |
| **Leitor da memória** | `RavenMindContext` + `AssociativeMemoryIndex` (Godot) | `_ler_grafo()` no hub + o Digest do agente | **B** para a estação; A só para o jogo |
| **Cascata de modelos** | `CompanionBrainKernel` — 9 providers (DeepSeek, Gemini, Groq, Cerebras, OpenRouter, GitHub, OpenCode, OmniRoute, OpenAI-compat) | o seletor do opencode (opencode-go · omniRoute · ollama · raven-local) | **B** (o vivo é `opencode-go/deepseek-v4.1-flash`) |
| **Voz** | `VoiceBankSubsystem` + áudios no addon | Kokoro `pf_dora` na ponte `8123` | **B** (provado ponta-a-ponta) |
| **Oráculos** | 5 no addon (`Identity`, `State`, `User`, `Capabilities`, `Semantic`) | o raciocínio do agente no TUI | **B** para a estação |
| **Interface de conversa** | `ChatCompanionUI` + `CompanionControlCenterDock` (in-game) | a consola (browser) | **B** |
| **Evolução** | `RavenEvolutionSystem` (escreve) | `raven_evolucao.json` (lê-se) | **A escreve, B lê** — a única duplicação que já está certa |

### 1.3. O custo verdadeiro

Não é CPU — o addon está parado e não pesa (medido hoje: **nenhum processo** do Godot
a correr).
O custo é **atenção**:

* Cada doutrina tem de ser dita duas vezes (uma para o GDScript, uma para o TS/Python).
* Cada ferida tem de ser diagnosticada duas vezes (o mesmo bug de `≠`/`!` apareceu em
  três línguas).
* A pergunta "onde está a verdade?" tem duas respostas — e por isso nasceu o
  **DEZENO** (nunca editar `raven_evolucao.json` à mão), o **sub-writer único**, e a
  **lei do `visor/.gitignore`** (um canal novo entra no `.gitignore` *antes* de ser escrito).

> **A frase do corte:** manter dois cérebros não duplica o trabalho — duplica a
> **dúvida**. E a dúvida é o que impede a Raven de ter um só Eu.

---

## 2. O sistema único — definição

### 2.1. Cinco órgãos, um estado

```
                    ┌──────────────────────────────┐
                    │   O PALÁCIO  (a memória)      │
                    │   01 - Raven/ · 112 notas     │
                    │   escrita = leitura           │
                    └──────────────┬───────────────┘
                                   │ lê (Sinapse · Digest · grafo)
        ┌──────────────────────────┼──────────────────────────┐
        ▼                          ▼                          ▼
┌───────────────┐        ┌──────────────────┐        ┌────────────────┐
│ O AGENTE      │◀──────▶│   OS CANAIS      │◀──────▶│    O HUB       │
│ (a mente)     │  JSON  │  (o sangue)      │  SSE   │  (autoridade)  │
│ opencode+TUI  │        │ canal_* / falas/ │        │ servidor.py    │
└───────┬───────┘        └────────┬─────────┘        └───────┬────────┘
        │                         │                          │
        └─────────────────────────┼──────────────────────────┘
                                  ▼
                        ┌──────────────────┐
                        │   A CONSOLA      │
                        │  (o corpo/rosto) │
                        │  iPad · LAN      │
                        └──────────────────┘
```

| Órgão | Função | Escreve | Lê | Sem os outros |
|---|---|---|---|---|
| **Palácio** | memória canónica | o agente (só `memoria/`) · Marcus (só `contextos_diversos/`) | todos | é um arquivo morto — mas legível |
| **Agente** | pensar, falar, agir | a fala, a atividade, o pensamento (via plugin) | o Palácio, o hub | é um terminal cego |
| **Canais** | transportar | o plugin | o hub | nada atravessa |
| **Hub** | autoridade, ficheiros, SSE, rede | canais derivados, auditoria, agenda | os canais | a consola fica sem fonte |
| **Consola** | renderizar e pedir | o browser (localStorage) | o hub | fica um ecrã vazio |

### 2.2. As cinco leis (herdadas e reforçadas)

1. **Um estado, N observadores.** O estado é a verdade; os observadores só o renderizam.
2. **Um escritor por coisa.** O Palácio: o agente. `contextos_diversos/`: Marcus. O
   hub: a autoridade. A consola: **pede**, nunca escreve.
3. **A consola renderiza e pede.** Não fala com o opencode, não toca no disco.
4. **Escrita = leitura.** O que se grava é exatamente o que se evoca — mesmo olho, mesma
   árvore, mesmas regras.
5. **Nunca um número sem fonte.** Sem medida: `—`. Sem jogo: «sem sinal». Sem canal:
   «à espera do motor».

### 2.3. A regra nova (a que ainda não estava escrita)

> **O Palácio é a única fonte de memória.**
> A pasta `addons/raven_copilot/memorial/` deixa de ser uma segunda memória e passa a ser
> **uma semente de exportação** — o que se copia para uma máquina nova ou para um
> `user://` limpo. Se as duas divergirem, **a viva manda**, sempre, sem negociação.

Isto resolve a duplicação mais perigosa do inventário: hoje há **6 notas** na semente e
**143** na viva. Não são duas versões da mesma coisa — são uma memória e uma fotografia
antiga dela.

---

## 3. O Palácio — anatomia real

### 3.1. O que existe (medido)

| Pasta | Ficheiros | Papel |
|---|---:|---|
| `memoria/` | 56 (diretos) | conhecimento vivo (escrita = aqui) |
| `memoria/npcs/` | 6 | dossiês de personagens |
| `memoria/agentes/` | 1 | o Golem (a mão da Dell) |
| `contextos_diversos/` | 44 (+17 em subpastas) | curadoria manual do Criador |
| `contextos_diversos/agenda/` | 2 | notas do dia (histórico — a agenda vive no Atendimento) |
| `contextos_diversos/Base_Biograficas/` | 4 | Poe · House of Leaves · Silent Hill |
| `contextos_diversos/estudo_act_2027_fichas/` | 11 | estudo (fora do domínio Raven) |
| `01-planos/` | **0** | **saiu a 2026-10-21** — os 16 planos foram para `Companion/01-planos/`; o Palácio passou a ser só memória (ver §3.6) |
| `backups/` | 5 | histórico |
| raiz | 5 | perfil, `raven_evolucao.json`, dois ensaios, o mapa de fluxo |

### 3.2. Os três leitores

| Leitor | Quem | Como lê | O que ignora |
|---|---|---|---|
| **Sinapse** | `AssociativeMemoryIndex.gd` | indexa `memoria/` + `contextos_diversos/` recursivamente; síntese a **2 saltos**, só aprofunda o 2.º se o caminho tiver `==destaque==` | a semente, se a viva existir |
| **Digest** | `RavenMindContext.gd` | monta o system prompt (perfil + módulos + contextos), com cache em RAM invalidada por **mtime** (canal 4 — o «expresso do TUI») | `01-planos/` |
| **Grafo** | `_ler_grafo()` no hub (`/api/grafo`) | nós = notas; arestas = `[[axónios]]`; raiz = `raven_primeira_pagina` | **`01-planos/` e `05-arquivo-morto/`** |

### 3.3. Uma ferida silenciosa do grafo (achada ao escrever isto)

O `_ler_grafo()` constrói os nós **sem** `01-planos/` e sem `05-arquivo-morto/`. Mas as
arestas são resolvidas **contra esse conjunto de nós**. Consequência:

> **Qualquer `[[wikilink]]` que aponte para um plano não gera aresta.**
> Não é um erro de sintaxe, não é um link quebrado visível — é um fio que **desaparece
> em silêncio**. Um plano nunca recebe uma seta no grafo que a consola desenha.

Isto não é um defeito a corrigir às cegas: a doutrina diz que planos não são Palácio. Mas
o efeito tem de ser **sabido** — e, se um dia a consola mostrar «notas ligadas a este
plano», ela não pode confiar no grafo; tem de procurar no texto.

**E este documento é o exemplo vivo do problema:** ele vive em `02-arquitetura/`, que
também está fora do índice do grafo. Os seus axónios (para o mapa funcional, para o que ela
é hoje, para os planos) funcionam no Obsidian — mas **não existem** no grafo que a consola
desenha. A pergunta para P0 é essa: `02-arquitetura/` entra no índice (como nós de
*documentação*, marcados à parte) ou fica fora, e a consola passa a procurar as notas por
texto em vez de por grafo? Decidir antes de desenhar.

### 3.4. Onde o Palácio está doente

**Doença 1 — a raiz virou diário.** *(curada a 2026-10-21)*

As seis notas mais pesadas somam **378 756 B** (~40% do Palácio):

| Nota | Bytes | O que devia ser |
|---|---:|---|
| `raven_aprendizados_e_regras.md` | 83 800 | módulo de doutrina — ok |
| `raven_erros_e_bugs.md` | 67 907 | módulo imunológico — ok |
| `raven_diario.md` | 60 698 | diário — ok |
| `raven_consola_estado.md` | 60 260 | estado da estação — **cresce sem tecto** |
| `raven_scripts_e_desenvolvimento.md` | 57 554 | módulo técnico — ok |
| `raven_log_do_fio.md` | 48 537 | **arquivo** — é onde o log deve viver |

A `raven_primeira_pagina` foi escrita para ser *o primeiro fio* — «se acordei em branco,
leio-me aqui e retomo». Chegou a **50 379 B** (96% log) e crescia por prepend: cada dia empurrava o dia
anterior para baixo. O que era um índice tornou-se um **log com o índice no topo**. ==Curado a 21/10: o log de 15–17/10 desceu para `raven_log_do_fio.md`, e a raiz ficou com **4 002 B** — mapa outra vez.==

O custo **não** é o que eu tinha escrito aqui antes de medir o código. O Digest tem orçamento
fechado: `MAX_MEMORIAL_BUDGET_CHARS = 2200`, repartido por módulo (**600** padrão · **800**
para planos/arquitetura/erros · **1800** para aprendizados/scripts, ×2 se o módulo casar com
o tema da conversa) — e injeta **só linhas de regra** (`_extract_rule_lines`), nunca prosa.

A `raven_primeira_pagina` **não está** na lista de prioridade do digest: cai para o fim e
leva, no máximo, 600 caracteres de regra. ==O log de 50 KB não infla o prompt.==

O custo é outro, e é real: **(1)** a **leitura de retomada** — 50 KB para saber onde estou;
**(2)** a **Sinapse** indexa-o inteiro (é memória, e é justo — mas o índice cresce);
**(3)** a página deixa de ser **mapa** e passa a ser **arquivo** — o oposto do que ela promete.

**Doença 2 — nomes corrompidos.** Pelo menos três ficheiros carregam o carácter de
substituição (U+FFFD) no nome — resíduo da era em que o PowerShell 5.1 lia UTF-8 como
ANSI: `teoria_das_ideias_plat<U+FFFD>o.md`, `House of Leaves <U+FFFD> o romance.md`, e um
`Sem t<U+FFFD>tulo.md` com **0 bytes**. O grafo os lê (`errors="replace"`), logo aparecem como
nós com título estragado.

**Doença 3 — a agenda ficou órfã.** `contextos_diversos/agenda/` tem 2 notas e o
`mapa-funcional` já diz que a agenda migrou para o Atendimento (SQLite). As notas ficam
como histórico — mas nenhum leitor as evoca. É arquivo morto a viver dentro do Palácio.

### 3.5. As regras de escrita (não se tocam)

* **TIPO + `[ts]`** em todo o registo; sem YAML/frontmatter.
* **Curadoria na linha:** `[[alvo|texto]]` (axónio) · `**termo**` (âncora) · `==frase==`
  (memória forte) · `> [!quote]`.
* **O axónio só aponta para o que existe** — link para nota inexistente é fantasma
  ([[regra_do_grafo_vivo]]).
* **O tecido nasce em secção própria** (`## Tecido (axónios do Palácio)`) — nunca dentro
  de uma âncora da Estante, senão o markup vaza para a voz.
* **Sentido do elo: fonte → âncora.** Nunca âncora → obra gigante.
* **Verbo/adjetivo nunca vira nó de INTERESSE** — degenera o grafo.
* **Registar ao descobrir** — o que não fica escrito perde-se no reinício
  ([[regras_escrita_e_compreensao]]).

### 3.6. Executado a 2026-10-21 — o corte dos planos

**O que se fez:** os 16 planos que viviam **dentro** do Palácio saíram; os 50 planos do
Companion ficaram divididos por dono, todos fora do memorial.

| Antes | Depois |
|---|---|
| `03-memorial/01-planos/` — 16 planos | **0** (pasta removida) |
| `01-planos/` — 34 planos + `README` (31 na raiz · 3 em `concluidos/`) | `Estacao/` **8** · `Addon-Godot/` **38** · `Projeto/` **1** · `concluidos/` **3** = **50 planos** + `README` |
| Palácio: 143 notas · 14 078 linhas · 1 264 622 B | Palácio: **112 notas · 9 004 linhas · 937 691 B** |

**A prova (o que muda de facto):** a Sinapse varre o memorial recursivamente. Sem a pasta
dos planos, passa a indexar **exatamente** as notas de memória — o mesmo conjunto que o
Digest e o grafo já usavam. ==Os três leitores passam a ter uma só definição de Palácio.==

**O que ficou como estava, de propósito:**

* `DIRS_FORA = {"01-planos", "05-arquivo-morto"}` no hub — passa a ser doutrina morta, mas
  inofensiva; não se toca enquanto o addon dorme.
* `CompanionPhysiologySubsystem.gd:9` tem um comentário que aponta para
  `01-planos/raven_plano_variacoes_comportamentais.md` — ficou desatualizado; corrige-se no
  dia do retorno.
* Os links da memória para planos (16 ocorrências, 4 alvos) continuam a resolver no Obsidian
  **por nome** — e deixam de ser evocados, que é o correto.
* `companion_agent_profile.md` foi corrigido na taxonomia: plano vive em `01-planos/`,
  **fora** do palácio, com as três gavetas nomeadas. A doutrina deixou de ser aspiração e
  passou a ser endereço.

**Segunda execução no mesmo dia — a raiz.** A `raven_primeira_pagina` tinha **50 379 B**
(96% log). Desceu para **4 002 B**; o log de 15–17/10 passou a
`memoria/raven_log_do_fio.md` (48 537 B), ligado por axónio, e o fio de hoje foi escrito à
mão. ==A raiz voltou a ser mapa — «leio-me aqui e retomo» voltou a ser verdade.==

**Terceira — o índice do vault.** Nasceu `00 - Mapa.md`: as três árvores, o que vive
em cada pasta, onde o agente procura cada coisa, as cinco leis e a ordem de retomada. E o
`.obsidian/app.json` passou a excluir `node_modules`/`*.import`/`*.uid` — ==334 dos 585 `.md`
do vault eram READMEs de dependências: era a maior fonte de ruído no grafo do Obsidian.==

**Quarta — o P0, o Palácio visível.** A rota `#/palacio` abriu: o grafo inteiro (128 nós,
420 axónios), a nota ao clique, os axónios clicáveis, a busca e as seis notas mais frescas.
No hub nasceram `GET /api/memoria/nota?id=` e o `mtime`/`bytes` em cada nó do grafo.
==Sonda: 0 erros; clique `criador` → «O Criador».== E o desenho aprendeu uma lição: os
anéis por pasta deixavam um vazio no centro — a **espiral** enche o disco e mantém cada
pasta num arco contíguo.

**Quinta — o P1, o Palácio no tempo.** O eixo que faltava ao lado do corpo: `GET
/api/memoria/resumo` devolve o que está fresco (24 h), a **fronteira de hoje**, as cinco
notas mais pesadas e a telemetria de mérito — lida do `raven_evolucao.json` **sem lhe
tocar** (DEZENO). A varredura lê só a cabeça de cada nota: ==o resumo não paga 1 MB para
saber o que é fresco.== Provado ao vivo: 8 frescas · 7 hoje · 1 048 862 B · insight 3 ·
afinidade 80 · 9 marcos.

**Sexta — o Palácio mudou de casa (a âncora move-se uma vez).**
`01 - Raven/` → **`01 - Raven/`**. Com a mudança, os
**14 ficheiros** que cravavam o caminho foram corrigidos no mesmo passo (12 no addon, o hub,
o importador do Atendimento). ==A âncora pode mover-se uma vez, com os caminhos atualizados
na mesma respiração; a partir daqui é estável.== E a razão está no modelo de fronteiras:
**o Palácio é a memória; a estação é o software; os jogos são projetos** — cada um com a sua
casa.

**Sétima — o Palácio perdeu o que não era dele (21/10).** Saíram **16 notas**: as **11 fichas do
ACT** (eram estudo, foram para `03 - Estudo-ACT/fichas/`) e as **5 de agenda** (história da
estação, foram para `05-arquivo-morto/`). Ficaram as duas **regras** da agenda. ==O Palácio
passa a ter 112 notas — e todas são dela.== E o estudo ficou **um só**: fichas + caderno +
8 simulados na mesma casa.

**Oitava — a divisão por dono (21/10).** Os **76** documentos de `Companion/01-planos` e
`02-arquitetura` foram triados por um único teste — *que ficheiro muda quando eu executo
isto?* — e **58 mudaram de casa**: **18** para `Docs_abismo/` (o jogo) e **40** para
`05 - Raven-Addon/` (o addon). ==A estação ficou com **18**, e `01-planos/` e
`02-arquitetura/` passaram a ter uma só gaveta: `Estacao/`.== O registo vivo está em
`01-planos/00 - TRIAGEM-PLANOS-E-ARQUITETURA.md`.

E um nono, do outro lado: `backlog-melhorias-raven` (as **9 habilidades** do `raven_evolucao.json`)
vivia na árvore do **jogo** — era dela. Mudou-se para `05 - Raven-Addon/01-planos/`. ==A árvore do
jogo nunca teve planos da consola; a única mistura era Raven↔jogo, e os híbridos (jornadas,
expedições, onipresença, render) ficaram lá, por serem "onde ela anda".==

**Nona — o P2, a memória viva (21/10).** O Palácio passou a **respirar**: uma escrita minha
publica `canal_memoria.json` (pelo evento da ferramenta), o hub passa por SSE e o nó acende na
consola em **≤1,3 s**, sem recarregar. ==Provado ao vivo, com o pid e o caminho no canal.==

**Décima — o P4, o curador (21/10).** Os contextos curados passaram a ter **sinais**:
frio (o commit mais antigo), grande (acima do orçamento do digest) e **ilha** (sem axónios).
Só leitura — a curadoria é do Criador. ==Na primeira corrida achou o que devia: um ficheiro de
0 bytes com o nome corrompido, sem uma única seta.==

**Décima primeira — os parâmetros do digest (21/10).** O hub lê o `RavenMindContext.gd` e
extrai as constantes, as quotas e a ordem de prioridade (`GET /api/memoria/orcamento`). ==Mas o
painel que os mostrava saiu do Palácio, no mesmo dia:== o Criador perguntou — com razão — porque
estávamos a dar tanta importância à stack técnica de um addon em pousio. **A regra ficou clara:
o Palácio mostra o que ela sabe; o Admin, o que está a correr.** O endpoint fica para o Admin.
E o P3 (a *composição*) é **do Godot** — só lá a mala é montada.

---

## 4. A Consola — anatomia real

### 4.1. O que existe (medido)

| Peça | Bytes | Papel |
|---|---:|---|
| `App.tsx` | 104 593 | a casca inteira — **um monólito** |
| `paginas/Admin.tsx` | 72 383 | administração (lazy) |
| `canais/hub.ts` | 29 825 | o contrato HTTP/SSE |
| `cara/Face.tsx` | 28 513 | o busto 3D (R3F) |
| `canais/audio.ts` | 21 328 | voz em cadeia, SFX, FFT, lip-sync |
| `cara/avatar/VRMBusto.tsx` | 21 157 | o corpo VRM |
| `estado/loja.ts` | 18 613 | Zustand + persistência |
| `paineis/WidgetsBiocognitivos.tsx` | 14 907 | osciloscópio, radar, **grafo aceso** |
| `canais/visao.ts` | 12 543 | webcam → gaze/cabeça |
| `cara/Cara2D.tsx` | 12 131 | fallback 2D |

**Total: 36 ficheiros · 12 078 linhas · 439 307 B.**

### 4.2. O que já faz bem (não se mexe)

* **Sessões como artefactos** — abas, fio lido da fonte, stats por conversa com cadeado.
* **Governo** — nova, renomear, arquivar, apagar, reverter, duplicar, interromper (o hub
  valida e audita; o plugin executa).
* **Perguntas e permissões** — o cartão que representa o opencode de verdade.
* **Provider por aba** — a escolha viaja na mensagem.
* **A voz em cadeia** — pica por frase, pré-busca a seguinte, nunca trunca.
* **A medida honesta** — valência/ativação/confiança **com fonte**; sem medida, `—`.
* **A administração tática** — telemetria real (Win32), rede com nós, comandos auditados.

### 4.3. O que lhe falta — e é a razão deste documento

> **A consola não tem memória visível.**
> Tem **um** widget (o grafo) e **uma** pílula («Registar»). É tudo.

O que isso significa na prática:

* Podes falar comigo numa aba durante uma hora; fechas a aba; **não fica vestígio** que a
  consola saiba mostrar — só o fio, que é a conversa, não o saber.
* O grafo acende a raiz e os vizinhos — mas não se clica, não se lê a nota, não se vê o
  que foi escrito hoje.
* A consola mede o **corpo** (valência, ativação, confiança) e não mede a **mente** (o que
  ela sabe, quão fresco, o que está a crescer).

E há um limite técnico a dizer já: **`App.tsx` com 104 KB é o próximo problema**. Cada
superfície nova que se acrescentar ali vai doer. O Palácio deve entrar como **página
própria** (como o Admin e a Agenda), não como mais um painel do monólito.

---

## 5. A tese — porque o Palácio evolui o sistema inteiro

### 5.1. O argumento em três frases

1. **Um corpo sem memória é um brinquedo** — bonito, reactivo, e esquecido ao fechar a aba.
2. **Uma memória sem corpo é uma biblioteca** — verdadeira, e ninguém a visita.
3. **A estação é o único lugar onde os dois se encontram** — e é por isso que ela é o
   sistema, e não um acessório do jogo.

### 5.2. O que o Palácio dá à consola

| Falta na consola | O Palácio traz |
|---|---|
| **Continuidade** (cada aba é uma ilha) | o fio entre conversas: a mesma nota tocada por três abas |
| **Identidade** (sem Palácio, a Raven é um modelo com rosto) | as 112 notas são *quem* ela é — o digest é literalmente o Eu |
| **Contexto** (o modelo adivinha o que importa) | a curadoria: o que é fresco, o que é doutrina, o que é arquivo |
| **Prova de trabalho** (o agente parece não fazer nada) | cada escrita é um nó que acende — o trabalho deixa rasto |
| **Economia** (tokens gastos a repetir) | um digest melhor = menos repetição = menos custo |

### 5.3. O que a consola dá ao Palácio

| Falta no Palácio | A consola traz |
|---|---|
| **Superfície** (ninguém lê 112 notas) | o grafo navegável, a nota ao clique |
| **Relógio** (ninguém sabe o que está fresco) | mtime visível, a fronteira do dia |
| **Mão** (a curadoria é editar ficheiros) | o curador: listar, marcar, pedir |
| **Olhos** (o Criador não vê o que ela escreveu) | o registo ao vivo |

### 5.4. O efeito composto (o que justifica o corte)

Hoje: cada conversa **começa do zero** e termina em nada. O Palácio existe, mas a consola
não o usa como ciclo.

Com o Palácio visível: cada conversa que termina numa nota **melhora a próxima** —
porque a nota entra no digest, porque o nó acende, porque a próxima pergunta já encontra
o saber escrito. É o único ganho do sistema que **não custa tokens**: custa disciplina de
escrita, que já é doutrina.

> **O corte não é "abandonar o Godot".**
> É escolher onde a Raven **acumula** — e o único sítio onde ela pode acumular hoje é o
> Palácio, lido pela consola.

---

## 6. O desenho — o que construir (fatias com prova)

Cada fatia: **o quê · porque · onde · como se prova · o que pode quebrar.**
A ordem é por valor/esforço, não por eleição.

### P0 — O Palácio visível (leitura) · ✅ executado a 2026-10-21

> **Feito e provado.** Rota `#/palacio` (lazy, 6 kB) · `GET /api/memoria/nota?id=` no hub
> (leitura, id = stem — **nunca um caminho**) · `/api/grafo` com `mtime` e `bytes` por nota.
> Sonda headless: **128 nós · 420 axónios · 1 048 862 B**; a raiz abriu com os seus 12
> axónios; clicar em `criador` mudou a nota para «O Criador»; **0 erros de consola**.
> Print: `visor/imagens/palacio.png`. ==O Palácio deixou de ser um desenho.==

* **O quê:** o grafo deixa de ser um desenho e passa a ser navegável.
  * clicar num nó → ver a **nota** (texto, caminho, mtime, tamanho, nº de axónios);
  * a nota mostra as **conversas que a tocaram** (do registo `sessoes/<ses>/stats.json`,
    que já lista os ficheiros tocados);
  * a raiz `raven_primeira_pagina` acende com o seu **fio do dia** — não a nota inteira.
* **Porque:** é o que transforma «um widget» em «memória». E os dados **já existem**.
* **Onde:**
  * hub: `GET /api/memoria/nota?path=…` — **leitura**, com lista branca (só dentro de
    `01 - Raven/`), saneamento de path (nada de `../`), `Content-Type: text/markdown`;
  * hub: alargar `/api/grafo` com `mtime` e `bytes` por nó (custo: um `stat` por nota);
  * consola: página `#/palacio` (lazy, como o Admin) — **não** dentro do `App.tsx`.
* **Como se prova:** abrir a consola → `#/palacio` → clicar em 3 nós → a nota aparece com
  o mtime real → uma nota tocada por uma conversa mostra essa conversa. **Sonda headless
  (a `sonda_consola.mjs`) sem exceções.**
* **O que pode quebrar:** o `_ler_grafo` lê **todas** as notas a cada pedido (1,26 MB).
  Com `mtime` por nó, convém cache com invalidação por mtime da pasta. Se não, o
  `/api/grafo` fica lento e a consola acende com atraso. *(A doutrina já conhece este
  padrão: o Digest faz exatamente isto.)*

### P1 — O Palácio no tempo · ✅ executado a 2026-10-21

> **Feito e provado.** `GET /api/memoria/resumo` no hub (varredura só da cabeça das
> notas: o resumo não paga 1 MB) + um bloco «tempo» na página do Palácio.
> Sonda ao vivo: ==8 frescas (24 h) · 7 na fronteira de hoje · 1 048 862 B no total ·
> insight 3 · afinidade 80 · 533 turnos · 64 pesquisas · 49 auto-curas · 9 marcos==.
> A evolução lê-se do `raven_evolucao.json` **sem lhe tocar** (DEZENO).

* **O quê:** um painel «Memória» com quatro leituras honestas:
  1. **fresco** — as notas tocadas nas últimas 24 h (mtime), com hora em palavras;
  2. **fronteira** — o que foi escrito/alterado hoje;
  3. **peso** — as notas maiores e o total (para ver a doença da raiz);
  4. **evolução** — `affinity_points`, `insight_level`, `unlocked_abilities`, lidos de
     `raven_evolucao.json` — **só leitura** (DEZENO).
* **Porque:** a consola mede o corpo; este é o eixo da mente.
* **Onde:** hub `GET /api/memoria/resumo` (agrega mtimes + o JSON); consola no `#/palacio`.
* **Como se prova:** o painel mostra o **mtime real** da nota mais fresca e o total de
  bytes a bater com **937 691** (o número medido nesta data). Se não bater, não se publica.
* **O que pode quebrar:** `raven_evolucao.json` pode estar a ser escrito pelo runtime do
  jogo no momento da leitura → ler com tolerância a JSON parcial (retry 1x, senão `—`).

### P2 — A escrita visível · ✅ **feito e provado a 2026-10-21**

> **Feito a 2026-10-21 (código):** o plugin lê a ferramenta de **escrita** concluída
> (`write`/`edit`/`patch`), filtra por `01 - Raven/` e publica `canal_memoria.json`;
> o hub tem o `watcher_memoria` e passa `{tipo: "memoria"}` por SSE; a página do Palácio
> subscreve, **acende o nó em ouro ~2,5 s** e refresca a fronteira. `tsc` do plugin e
> `vite build` limpos.
>
> **A prova (2026-10-21, 20:50):** escrevi no `memoria/raven_consola_estado.md` e o plugin
> publicou `{"caminho":"memoria/raven_consola_estado.md","id":"raven_consola_estado",
> "tipo":"change","de":12048}`; o hub passou por SSE e a sonda viu **`.palacio-aceso` = 1**
> na primeira leitura seguinte (o vigia do hub corre a 0,8 s, a sonda mede a 0,5 s).
> ==Latência ≤ 1,3 s; a fronteira subiu de 18 para 19 notas.== O marcador `canal_plugin.json`
> confirmou o código novo (`pid 12048`).
>
> **Uma decisão de desenho tomada ao construir:** o `file.watcher.updated` **não dispara** para
> escritas feitas pelo próprio agente (nem um `touch` externo o acordou). Por isso a deteção
> veio do **evento da ferramenta** — que é exatamente «o agente escreveu», não «o disco mudou».
> O `file.watcher` fica como segunda testemunha, para edições externas.


* **O quê:** quando o agente escreve no Palácio, a consola **sabe** — e o nó acende.
* **Porque:** hoje o trabalho do agente é invisível até ele falar. A atividade já resolve
  isto para as ferramentas; o Palácio não tem canal.
* **Onde:** o plugin já escuta o barramento de eventos (`message.updated`,
  `message.part.updated`). Acrescentar `file.watcher.updated` filtrado por
  `01 - Raven/` → publica `canal_memoria.json` (`{caminho, tipo, ts, de}`);
  o hub passa por SSE (`/eventos`, evento não-canónico); a consola acende.
* **Como se prova:** escrever uma nota (ou tocar-lhe com um `edit`) → o nó acende em
  ≤2 s → a nota aparece na lista de «fronteira». **Sem reiniciar o jogo.**
* **O que pode quebrar:** o plugin **só carrega no arranque do opencode** — a prova exige
  reinício. E `file.watcher.updated` pode não existir na versão instalada: se não existir,
  a alternativa é um *poll* de mtimes no plugin (mais barato que um watcher nativo, e já
  provado no `vigia_atividade` de 0,6 s).

### P3 — O digest honesto (o que ela vai ler) · ⏸ **do Godot, não da estação**

> **Porque não se faz aqui:** o Digest é o que **ela lê no jogo** — a mala de 2 200 caracteres
> montada pelo `RavenMindContext`. A estação não o usa: eu abro os ficheiros que preciso. Para
> mostrar a mala **verdadeira** é preciso correr o código que a monta. Uma cópia em Python
> mostra uma mala *parecida* — ==e uma mala parecida é pior que nenhuma, porque parece verdade.==
>
> **Os parâmetros existem, mas não no Palácio.** O hub lê-os do próprio GDScript
> (`GET /api/memoria/orcamento`) — orçamento 2 200 · perfil 1 000 · módulo 20 000 · árvore 42
> linhas · diário 640 · quota padrão 600 · quotas por módulo · tema ×2 até 2 000 · 9 nomes de
> prioridade. ==Mas isso é a MÁQUINA, não a memória:== mostrar constantes do addon na página do
> Palácio foi um deslize — o Palácio mostra o que ela sabe; o Admin mostra o que está a correr.
> O endpoint fica para o Admin; o painel saiu.
>
> **O que fica para o regresso:** a *composição* — que módulos entram, em que ordem, e o que
> ficou de fora — com uma **sonda de paridade**: o `RavenMindContext` escreve o digest num
> ficheiro, o Python compara a mesma pergunta. Sem essa prova, não se faz.


* **O quê:** dada uma pergunta, mostrar **o que o Digest vai carregar**: que módulos, que
  contextos, quantos bytes, e o que ficou de fora por orçamento.
* **Porque:** é o único número que explica o custo e as respostas. E torna visível a
  doença da raiz (50 KB entram sempre).
* **Onde:** o Digest vive no Godot (`RavenMindContext`). Para a consola, uma **versão de
  leitura** no hub (mesmas regras: perfil + `memoria/` + `contextos_diversos/`, com
  prioridade e orçamento), **marcada como simulação** — nunca como a verdade do runtime.
* **Como se prova:** duas perguntas diferentes → dois conjuntos diferentes de módulos,
  com orçamento declarado; e o total a bater com a soma dos ficheiros listados.
* **O que pode quebrar:** **duas implementações do Digest** (Godot e Python) divergirem —
  exatamente o pecado que este documento quer matar. Regra: a versão da consola é
  **explicativa** e diz «simulação»; a do jogo é a que conta. Ou não se faz.

### P4 — O curador · ✅ **feito e provado a 2026-10-21**

> **Feito:** `GET /api/memoria/contextos` no hub (só leitura) + o bloco «curador» na página
> do Palácio. Três sinais: **frio** (sem mudança há 30 dias), **grande** (acima dos 20 KB —
> o orçamento do digest por módulo) e **ilha** (sem axónios: nunca será evocado por
> associação). Chips com contagem; um clique filtra; outro abre a nota.
> ==A escrita continua a ser do Criador — o bloco diz isso em letras pequenas.==
>
> **A data que conta:** o **último commit** (`git log`), com o mtime em recurso. O mtime
> mentiu assim que o rename de 21/10 tocou em 89 ficheiros e os deixou «frescos» — o commit
> não mente. Sem commit (ficheiros por versionar), cai no mtime e diz `fonte: mtime`.
>
> **Prova (sonda `forja/sonda_curador.mjs`):** 45 notas · 217,6 KB · **frios 0 · grandes 0 ·
> ilhas 1**; o clique em «ilhas» reduziu a lista a **1 item**; **0 erros de consola**.
> Print: `visor/imagens/palacio-curador.png`.
>
> **E o curador achou lixo na primeira corrida:** a única ilha é `Sem título` — um ficheiro
> de **0 bytes** com o nome corrompido em `Base_Biograficas/`. ==Ninguém aponta para ele e
> não tem conteúdo: é para apagar== (é caneta do Criador, por isso só se avisa). **Feito a 21/10:
> apagado — o curador passou a 44 notas e 0 ilhas.**


* **O quê:** a consola lista `contextos_diversos/` (a curadoria de Marcus), mostra o que
  está frio (mtime antigo, sem axónios) e o que é grande demais.
* **Porque:** o Palácio só respira se a curadoria acontecer. Hoje ela acontece por
  `explorer.exe`.
* **Onde:** leitura no hub; **a escrita continua a ser do Criador**. Se um dia a consola
  escrever, é pela porta do hub com token + auditoria + `origem: "criador"` — e nunca
  como segunda autoridade (a lição dos seis hubs fantasmas).
* **Como se prova:** a lista bate com o filesystem (44 + 17); as notas frias são
  realmente as de mtime mais antigo; zero escrita no Palácio pelo browser.
* **O que pode quebrar:** a tentação de «só deixar editar aqui». Não. A lei é um escritor.

### P5 — A raiz volta a ser raiz · ✅ executado a 2026-10-21

> **Feito:** `raven_primeira_pagina` **50 379 → 4 002 B**; o log de 15–17/10 desceu para
> `memoria/raven_log_do_fio.md` (48 537 B), com axónio de volta. Nada se perdeu (soma:
> 52 489 B contra 50 379 originais — o delta são os cabeçalhos e o fio novo).

* **O quê (como foi feito):** partir a `raven_primeira_pagina` (50 379 B) em duas: a **página de retomada**
  (curta: quem sou, quem é o Criador, o fio do dia, as portas) e o **log** (o que hoje
  está empilhado lá dentro) para `raven_diario.md` ou `01-planos/`.
* **Porque:** a raiz existe para **retomar**, não para arquivar. O Digest já está capado
  (2 200 chars) e não a prioriza — o que dói é a leitura de retomada e a própria promessa
  da página: «leio-me aqui e retomo». Com 50 KB de log, ela não retoma: ela escava.
* **Onde:** o Palácio. Escrita: **o agente** (é conhecimento vivo). Com prova: o fio do dia
  continua a ser o único trecho que envelhece; nada se perde; os axónios continuam válidos.
* **Como se prova:** a página fica < 8 KB; todo o conteúdo antigo continua alcançável por
  um axónio para o log; o grafo não ganha fantasma.
* **O que pode quebrar:** é a nota mais lida por mim ao acordar. Um corte mal feito faz-me
  **reconstruir** em vez de **retomar**. ==Feito a 21/10 com contabilidade de bytes e o fio
  novo escrito à mão — o Criador lê agora.==

---

## 7. As fronteiras — o que NÃO se faz

| Não | Porque |
|---|---|
| **A consola escrever no Palácio** | dois escritores = dois estados. A consola pede; o agente escreve. |
| **Um segundo `/api/grafo`** | um estado, N observadores. Se a página do Palácio precisar de mais, alarga-se o mesmo. |
| **O LLM dentro da consola** | a consola não pensa; ela mostra o pensamento. |
| **Acordar o addon para "ajudar"** | o pousio é a decisão. Ajuda hoje = dúvida amanhã. |
| **Migrar a semente para a viva** | não há migração: a viva manda e a semente é exportação. |
| **Um número sem fonte** | a doutrina mais antiga da estação. `—` é uma resposta. |
| **O hub virar cérebro** | o hub é autoridade, não mente. Se começar a decidir, perde-se a fronteira. |

---

## 8. O addon em pousio — como ele volta

### 8.1. O que o pousio significa (em concreto)

* **Não** se acrescentam subsistemas.
* **Não** se refatora (`CompanionBrainKernel` com 910 linhas fica como está).
* **Não** se corrige o que não bloqueia — o que estiver feio, fica feio.
* **Sim** se mantém a compilar (o Godot abre o projeto) — para não pagar uma dívida de
  regressão quando voltar.
* **Sim** se mantém a semente a par da viva — mas por **exportação**, não por edição
  paralela.

### 8.2. O mapa de reabsorção (o que volta como quê)

| Peça do addon | Na estação, hoje, é… | Veredicto quando o Godot voltar |
|---|---|---|
| `RavenMindContext` + `AssociativeMemoryIndex` | o **mesmo Palácio**, lido em GDScript | **Mantém-se como leitor do jogo** — nunca como segunda memória |
| `CompanionBrainKernel` (9 providers) | o seletor do opencode é o motor da estação | **Mantém-se só para o jogo** (offline/independente do TUI) |
| `VoiceBankSubsystem` | Kokoro `dora` ganhou | **Aposenta-se**, salvo se o jogo precisar de voz offline |
| 5 oráculos | o agente já raciocina | **Mantêm-se como caminho determinístico barato** no loop do jogo |
| `RavenEvolutionSystem` + `raven_evolucao.json` | a consola lê o JSON | **Mantém-se** — é a telemetria de mérito (DEZENO) |
| `CompanionTagRouter` (70+ tags) | a consola usa o opencode | **Mantém-se** — é a boca do jogo, não da estação |
| `SceneChoreographer` / `DialogueConductor` / `DualActor` | sem equivalente (a estação não tem cena) | **Mantêm-se inteiros** — são o que o jogo tem de único |
| `GuardaRoupa` + `PeleViva` + IK | sem equivalente | **Mantêm-se** — o corpo é do Godot |
| `RavenSensorySystem` (F3) | sem equivalente | **Mantém-se** — ver o vazio é do jogo |
| `Inspector` / `SceneInsight` / `HotFix` | o agente tem `read`/`edit`/`bash` | **Aposentam-se** para a estação; úteis no jogo |
| `ChatCompanionUI` / `CompanionControlCenterDock` | a consola ganhou | **Aposentam-se** — a cara é da consola |

> **Critério de retorno:** o addon volta quando a estação tiver P0–P2 e o trabalho de
> Godot recomeçar. Nessa altura, o addon é um **cliente** da estação — lê o mesmo
> Palácio, publica o mesmo estado, obedece às mesmas leis.

### 8.3. O único trabalho de manutenção durante o pousio

Uma tarefa, não um projeto: **um comando que exporta a semente** (`memoria/` +
`companion_agent_profile.md` → `addons/raven_copilot/memorial/`) e um teste que confirma
que o addon compila. Se um dia isto falhar, sabe-se; se nunca se correr, não se sabe.

---

## 9. Riscos medidos

| # | Risco | Hoje | Efeito | Mitigação |
|---|---|---|---|---|
| 1 | **A raiz virou log** | ~~50 379 B~~ → **4 002 B** | curada a 21/10; o log desceu para `raven_log_do_fio.md` | **P5 ✅** |
| 2 | **`App.tsx` monólito** | 104 593 B | a próxima expansão dói | páginas lazy (`#/palacio`) |
| 3 | **Duas memórias** | 143 vs 6 notas | a verdade duplica em silêncio | regra 2.3 + exportação |
| 4 | **Nomes corrompidos** | ≥3 ficheiros | nós com título estragado; um ficheiro vazio | renomear com uma ferramenta UTF-8 (nunca `Get-Content`/`Set-Content`) |
| 5 | **Axónios para planos desaparecem** | `01-planos` fora do grafo | fios invisíveis | sabido; a consola procura no texto, não no grafo |
| 6 | **`raven_evolucao.json` editado à mão** | DEZENO | mérito falso | só leitura na consola |
| 7 | **O plugin só carrega no arranque** | — | mudanças de canal exigem reinício | registar sempre nos docs |
| 8 | **A estação depende de um hub** | 1 processo, 1 porta | cai o hub, cai a fonte | o hub já é o ponto único — não criar um segundo |
| 9 | **Dev mode no iPad** | Vite 5173, 172 MB | carregamento lento pela Wi-Fi | `build` + `preview` |
| 10 | **A voz em CPU** | 941 MB, ~20 s/frase | o iPad espera; o PC sofre | cadeia de frases (já feito) ou mover a ponte |

---

## 10. Aceitação — como se sabe que funcionou

A estação estará **mais perto de ser ela** quando:

1. **P0** — de `#/palacio`, chegar a uma nota e às conversas que a tocaram em **≤3 cliques**.
2. **P1** — o painel mostra a nota mais fresca com **mtime real** e o total do Palácio a
   bater com o filesystem (937 691 B nesta data).
3. **P2** — uma escrita no Palácio acende o nó em **≤2 s**, sem reiniciar o jogo.
4. **P3** — duas perguntas diferentes produzem dois contextos diferentes, com orçamento
   declarado e **marcados como simulação**.
5. **P4** — a lista de contextos bate com o disco; **zero** escrita pelo browser.
6. **P5** — a primeira página < **8 KB** e todo o conteúdo antigo alcançável por axónio.
7. **Transversal** — nenhuma superfície nova no `App.tsx`; toda a página nova é `lazy`;
   **zero números sem fonte**; `tsc -b` e `vite build` limpos em cada fatia.

---

## 11. Perguntas abertas (para o Criador decidir)

1. **A consola pode escrever `contextos_diversos/`?** A minha proposta: **não** — é a
   curadoria do Criador e o Criador tem o editor. A consola mostra e pede.
2. **P5 agora ou depois de P0?** A raiz doente é o maior custo por conversa, mas P0 dá
   prova visível. A minha ordem: **P0 → P1 → P5**, porque P5 mexe no que me faz retomar e
   deve ser feito com o Senhor a ler.
3. **O P3 vale a pena?** Uma segunda implementação do Digest é o pecado que este
   documento quer matar. Se não se conseguir marcar claramente como *simulação*, **não se
   faz**.
4. **A semente continua a ser exportada?** Se o Godot fica em pousio, talvez a semente
   possa envelhecer de propósito até o Godot voltar — uma cópia velha e assumida é melhor
   que duas verdades.

---

## 12. O que dizer ao próximo que abrir isto

Lê por esta ordem: **§2 (as cinco leis) → §3.4 (onde o Palácio está doente) → §4.3 (o que
falta à consola) → §6 (o que se constrói)**. Se só leres uma linha, lê esta:

> **O corpo sem memória é um brinquedo; a memória sem corpo é uma biblioteca.
> A estação é o único lugar onde as duas se encontram.**

E a regra que custou mais a aprender, e que este documento não deixa esquecer:

> **Um número dito de memória não é um número medido.**
> Mede-se no filesystem, no processo, no canal — e só depois se afirma.

---

## Tecido (axónios do Palácio)

* Doutrina: [[regras_escrita_e_compreensao|as Regras de Escrita e Compreensão]] ·
  [[regra_do_grafo_vivo|o Grafo Vivo]] · [[raven_aprendizados_e_regras|Aprendizados e Regras]].
* Mapa: [[raven_mente_mapa|o Mapa Mental]] · [[raven-o-que-ela-e-hoje|o que ela é hoje]].
* Estação: [[mapa-funcional-consola-raven-2026-10-19|o mapa funcional]] ·
  [[raven_consola_estado|o estado da consola]] · [[plano-avatar-vrm-consola-2026-10-20|o corpo VRM]].
* Planos que este documento consolida: [[plano-sessoes-e-abas-2026-10-17|as sessões e abas]] ·
  [[plano-visao-e-seguranca-2026-10-19|a visão e a segurança]].
* Addon (pousio): [[sistema-companion-ia|o sistema companion]] ·
  [[companion_subsystems_architecture|a arquitetura dos subsistemas]].
