# 00 — O MAPA DO ABISMO

> **Para que serve:** responder em cinco minutos a «onde está o quê» e «onde o agente procura».
> **Regra:** se este mapa contradiz o código, ==o código vence== — e o mapa corrige-se no mesmo dia.
> **Última verificação:** 2026-11-27, medida no filesystem (não de memória).

---

## 0. A cura — por onde se começa

**`00 - Plano Master (QDSAA).md`** é o documento que manda na ordem do trabalho:
*Question · Delete · Simplify · Accelerate · Automate* — e a última letra é a última porque
==automatizar um processo doente só o torna mais rápido a adoecer==. Ele cresce por cirurgias
(§7), não por reescrita; o que ainda não foi medido fica na fila (§8).

---

## 1. As três árvores — e só uma está no vault

| Árvore | O que é | Notas `.md` | No Obsidian? |
|---|---|---:|---|
| **`C:\Users\marcu\Raven\`** | **o vault soberano (`RAVEN_HOME`)** — a Estação, o Palácio, o Ofício, o Estudo e o GameLab | 442 *(sem `node_modules`/`.venv`)* | **sim** |
| `C:\Users\marcu\Documents\abismo\Docs_woi\` | **só a saída de relatórios do addon** (`05 - Auditorias/`) — já sem documentação | 0 | não |
| `C:\Users\marcu\Documents\abismo\Docs_abismo\` | **Produto 1: Whisper of Ink · Abismo** — o jogo (planos, estado, auditorias, catálogos) | 73 *(27 planos)* | não |

> **A árvore-base do jogo deixou de ter casa própria (23/10).** O único documento que `Docs_woi/`
> guardava era uma **cópia obsoleta** do `plano-sanctum-arenas-objetivos` — o canónico está em
> `Docs_abismo/04 - Planos/`. ==Restou a pasta onde o addon escreve os relatórios de sessão
> (`SessionReporterSubsystem.gd`); essa fica até o addon ser repontado.== O jogo documenta-se
> num só sítio: `Docs_abismo/`.
>
> O `docs/` guarda **o que a estação lê e opera**. Os jogos ficam fora enquanto o Godot dorme;
> entram no vault apenas se um dia a estação precisar de os ler.

### 1.1. O molde de um projeto (e onde cada coisa cai)

Um projeto novo **nasce irmão**, com este esqueleto — e as gavetas só se criam quando há
conteúdo, porque ==uma pasta vazia é ruído, não organização==:

| Gaveta | O quê |
|---|---|
| `00 - ESTADO.md` | onde está, o que falta — uma página |
| `01-planos/` | planos vivos, divididos por dono |
| `02-arquitetura/` | como é feito |
| `03-cenarios/` · `03-design/` | **cenários (jogo)** ou mecânicas/loop (design) |
| `04-referencias/` | material de apoio |
| `05-auditorias/` | provas e medições |

> **O exemplo do `Estudio`:** era uma pasta de projeto, mas é um **cenário** do Abismo — foi
> para `Docs_abismo/08 - Cenarios/Estudio/`. ==Um cenário vive dentro do jogo; nunca ao lado
> dele.== O mesmo com `Core/arquitetura-staging-master-e-npcs.md`, que foi para
> `Docs_abismo/02 - Arquitetura/`.

**Nota de higiene (2026-10-21, reconfirmada a 23/10):** o `.obsidian/app.json` passou a excluir
`node_modules`, `*.import` e `*.uid`. Antes, **333 dos 585 `.md` do vault** eram READMEs de
dependências — era a maior fonte de ruído no grafo. Sem `node_modules`, o vault tem **258**
notas reais.

---

## 2. O que vive em `C:\Users\marcu\Raven\` (`RAVEN_HOME`)

| Caminho | O quê | Notas |
|---|---|---:|
| **`01 - Raven/`** | **o PALÁCIO** — a memória canónica | 148 |
| ↳ `memoria/` | conhecimento vivo — **escrita do agente** | 66 *(100 recursivo)* |
| ↳ `contextos_diversos/` | contextos curados — **escrita do Criador** | 41 *(44 recursivo)* |
| ↳ `backups/` | **excepção declarada (23/10):** cópia de dados de clientes — ver `02 - ArtOfBlackPlague/00 - ESTADO.md` | — |
| **`02 - ArtOfBlackPlague/`** | **o OFÍCIO** — o artista: criações (`flash-instagram/`, `cobertura-gustavo/`, `lora-dataset/`), processo, portfólio | 7 |
| `04 - Estacao/01-planos/` | **os planos da estação** | 36 *(30 em `Estacao/` + 6 transversais)* |
| ↳ `Estacao/` | consola, hub, TUI, canais, rede, sessões, visão, pontes, o mestre do host | 30 |
| `04 - Estacao/02-arquitetura/` | **a arquitetura da estação** (mapa funcional, constituição, voz) | 10 |
| **`05 - Raven-Addon/`** | **o PRODUTO ADDON** — planos + arquitetura · **em pousio** | 46 |
| **`06 - GameLab-Itapoa/`** | **o PROJETO CULTURAL** — formação em jogos digitais/IA (Itapoá/SC), caderno de mestrado, site vitrine e Jogo 01 (`site/`) | 11 |
| `04 - Estacao/05-arquivo-morto/` | histórico — **nunca evocado** | 16 |
| `04 - Estacao/consola/` | **a consola** (React + Vite + R3F) | 2 *(sem `node_modules`)* |
| `04 - Estacao/visor/` | **o hub** (`servidor.py`, 5 887 linhas) + o Atendimento | 3 |
| `04 - Estacao/tts_bridge/` | **a voz** — Kokoro na ponte `8123` (emancipada do `abismo/tools/`) | — |
| `.opencode/plugin/visor_raven.ts` | **o nervo** — fala com o opencode e publica em `04 - Estacao/visor/` | — |
| `auditorias/` · `03 - Estudo-ACT/` · `material a ser curado/` | arquivo vivo (`audit-2026-09-23-ponte.md` + `prints-2026-12/`), estudo, fila de entrada por curar | 1 · 128 · 5 |
| **`99 - Bau/`** | **o BAÚ** — arquivo frio da destilação (3.ª camada): o que não tem uso ou importância provada desce aqui (`raiz-2026-12-18/`, `pastas-raiz-2026-12-18/`), com origem e prova em `00 - INVENTARIO.md` · **nunca evocado** | 7 |

> **Emancipação Soberana (2026-10-23):** A Raven deixou de morar em `abismo\docs\` e mudou-se para a sua própria casa soberana em **`C:\Users\marcu\Raven\`** (com o seu próprio repositório Git e a voz `tts_bridge/` integrada em `04 - Estacao/`). ==A Raven é o sistema soberano; o Jogo (`abismo`) e o Addon (`raven_copilot`) são produtos externos nos quais ela trabalha.==

**Fora de `C:\Users\marcu\Raven\`, no repositório dos Produtos (`C:\Users\marcu\Documents\abismo\`):**

| Caminho | O quê |
|---|---|
| `addons/raven_copilot/` | **Produto 1: o Addon Godot** — 140 `.gd` · 51 subsistemas · **em pousio** |
| `project.godot` · `scenes/` · `assets/` · `Docs_abismo/` | **Produto 2: o Jogo** (Whisper of Ink · Abismo) |

---

## 3. Onde o agente procura o quê

| A pergunta | O sítio |
|---|---|
| **Quem sou e onde retomo?** | `01 - Raven/memoria/raven_primeira_pagina.md` (4 002 B — mapa, não arquivo) |
| Qual é a minha arquitetura mental? | `memoria/raven_mente_mapa.md` (5 camadas · 51 subsistemas · proveniência) |
| O que aprendi? O que errei? | `memoria/raven_aprendizados_e_regras.md` · `raven_erros_e_bugs.md` |
| Como o sistema funciona hoje? | `02-arquitetura/raven-palacio-e-consola-o-sistema-unico-2026-10-21.md` |
| Como a consola funciona, peça a peça? | `02-arquitetura/mapa-funcional-consola-raven-2026-10-19.md` |
| Em que pé está a estação? | `memoria/raven_consola_estado.md` |
| **O corte do addon?** | `memoria/raven_mim_e_o_jogo.md` (§ 2026-10-21) |
| O plano de X? | `04 - Estacao/01-planos/Estacao/` (estação) · `05 - Raven-Addon/01-planos/` (Raven) · `Docs_abismo/04 - Planos/` (jogo) |
| A regra de escrita e do grafo? | `contextos_diversos/regras_escrita_e_compreensao.md` · `regra_do_grafo_vivo.md` |
| O histórico do fio (15–17/10)? | `memoria/raven_log_do_fio.md` |
| **Ver o Palácio inteiro, ao clique?** | **`#/palacio`** — a rota da consola (`consola/src/paginas/Palacio.tsx`) |
| O addon (em pousio)? | `addons/raven_copilot/` — ler `subsystems/` e `scripts/core/` |

---

## 4. O sistema em cinco órgãos

| Órgão | Onde | Escreve | Lê |
|---|---|---|---|
| **Palácio** | `01 - Raven/` | o agente (`memoria/`) · o Criador (`contextos_diversos/`) | todos |
| **Agente** | o TUI do opencode | fala · atividade · pensamento (via plugin) | o Palácio, o hub |
| **Canais** | `visor/canal_*.json` · `visor/falas/` | o plugin | o hub |
| **Hub** | `visor/servidor.py` :8770 | auditoria · agenda · SSE | os canais |
| **Consola** | `consola/` :5173 → iPad | o browser | o hub |

```
iPad ──▶ Vite :5173 ──proxy──▶ hub :8770 ──▶ canais ──▶ plugin ──▶ opencode
                                      └──▶ TTS :8123 (Kokoro)
```

---

## 5. As cinco leis

1. **Um estado, N observadores.**
2. **Um escritor por coisa.**
3. **A consola renderiza e pede** — não toca no disco, não fala com o opencode.
4. **Escrita = leitura** — o que se grava é o que se evoca.
5. **Nunca um número sem fonte** — sem medida, `—`.

---

## 6. O estado a 2026-11-27

* **Recontagem medida no filesystem (27/11):** o vault soberano chegou a **442 notas `.md`** (sem `node_modules`/`.venv`). `01 - Raven/` está em **148 notas** (`100` em `memoria/`, `44` em `contextos_diversos/`), `03 - Estudo-ACT/` subiu para **128**, `04 - Estacao/` soma **72** (`servidor.py` com **5 887 linhas**), e `05 - Raven-Addon/` tem **46**.
* **Novo domínio irmão integrado (`06 - GameLab-Itapoa/`, 11 notas):** projeto cultural de formação em jogos digitais e IA em Itapoá/SC, com site vitrine e Protótipo Zero (*Travessia da Babitonga*) rodando em `site/`.
* **`02 - ArtOfBlackPlague/` (7 notas):** ganhou `processo/` (`cobertura.md`, `orcamento.md`), `portfolio/` (`instagram.md`, CV), `criacoes/cobertura-gustavo/` e o dataset visual curado em `criacoes/lora-dataset/` (**31 peças core** + **4 de papel revisadas** + **1 biomecânico** + **8 separadas**, com legendas `.txt` prontas para 16 GB VRAM).

### Histórico anterior (2026-10-23)

* **O mapa foi medido outra vez (23/10).** As notas do Palácio são **124** (não 112), os módulos
  de `memoria/` **59** (81 com subpastas), o `servidor.py` tem **4 720** linhas, e o vault tem
  **258** notas reais (638 com `node_modules`). ==O mapa contava o que lembrava; agora conta o que mede.==
* **Plano de limites e organização aberto (23/10):** `01-planos/plano-limites-e-organizacao-2026-10-23.md`
  — inventário de legado, fronteiras por dono, fases com prova. Nasceu de quatro leitores
  independentes e de uma descoberta: ==o addon não está ocioso por arquitectura, está **desligado**
  por uma alteração não commitada no `project.godot`== (`RavenCopilot` e o plugin removidos do
  working tree; o `HEAD` ainda os tem).
* **A árvore-base do jogo recolheu (23/10):** `Docs_woi/` perdeu o plano duplicado; restou
  `05 - Auditorias/`, que o addon usa para escrever relatórios.
* **A cópia de dados de clientes no Palácio foi declarada (23/10),** não apagada: o Criador
  decidiu que a informação é importante para o sistema. Está documentada em
  `02 - ArtOfBlackPlague/00 - ESTADO.md`, com a origem (commit `46867fe`), a sensibilidade e o
  facto de estar versionada sem remoto.
* **A estação é o sistema.** Palácio + Consola + Agente + Canais + Hub. O addon ficou em pousio.
* **O Palácio tem 124 notas** e os três leitores (Sinapse · Digest · grafo) concordam sobre o que ele é.
* **Os planos vivem fora do Palácio**, divididos por dono: 50 planos em quatro gavetas.
* **A raiz voltou a ser mapa:** 50 379 → **4 002 B**; o log desceu para `raven_log_do_fio.md`.
* **O P0 está feito (21/10):** `#/palacio` mostra as notas do Palácio; clicar abre a
  nota; os axónios do painel navegam. Provado por sonda: **0 erros**, `criador` → «O Criador».
* **A divisão por dono está feita (21/10):** 76 documentos triados — **58 mudaram de casa**.
  O jogo recebeu os seus 18 (`Docs_abismo/`), a Raven os seus 40 (`05 - Raven-Addon/`), e a
  estação ficou com 18. ==`01-planos/` e `02-arquitetura/` têm agora uma só gaveta: `Estacao/`.==
  E um nono, do outro lado: `backlog-melhorias-raven` vivia na árvore do **jogo** — era da Raven, e
  foi para o addon. ==A árvore do jogo nunca teve planos da consola: só esta mistura Raven↔jogo.== 
* **O P1 também (21/10):** o mesmo painel mostra o **tempo** — 8 frescas (24 h), 7 na
  fronteira de hoje, as 5 mais pesadas e a evolução (insight 3 · afinidade 80 · 9 marcos),
  tudo medido no hub e nada escrito no `raven_evolucao.json`.
* **A casa do artista nasceu (21/10):** `02 - ArtOfBlackPlague/` — o **ofício** (criações,
  processo, portfólio). ==O vault guarda o processo e as criações; as pessoas ficam no
  `atendimento.db`.== O estudo do concurso é outro caminho (`03 - Estudo-ACT/`).
* **A estação mudou de nome (21/10):** `07 - Projetos/Companion/` → **`04 - Estacao/`**.
  **89 ficheiros** corrigidos (34 de código, 30 de documentação, o plugin e os scripts de forja).
  ==O vault passou a ter `01` a `05` no topo, sem `Projetos/` pelo meio.== Provado: hub 200,
  grafo 112/314, nota, resumo, Vite, voz e o nervo (fala entregue e reclamada).
* **O Palácio mudou de casa (21/10):** `07 - Projetos/Companion/03-memorial/` → **`01 - Raven/`**,
  com os **14 ficheiros** que cravavam o caminho corrigidos no mesmo passo (12 no addon, o hub,
  o importador). ==A âncora move-se uma vez; a partir daqui é estável.==
* **Os mal-classificados saíram do vault:** o `Estudio` era um **cenário** → foi para
  `Docs_abismo/08 - Cenarios/Estudio/`; o `Core` era **arquitetura** → `Docs_abismo/02 - Arquitetura/`.
  `docs/07 - Projetos/` desapareceu a 21/10 — a estação subiu para `04 - Estacao/`.

---

## 7. Como retomar

0. **`00 - PEDIDOS.md`** — o que eu preciso de ti: decisões e janelas de trabalho.
1. `memoria/raven_primeira_pagina.md` — o fio do dia.
2. `02-arquitetura/raven-palacio-e-consola-o-sistema-unico-2026-10-21.md` §2 (as leis) e §6 (as fatias).
3. `01-planos/Estacao/` — o que está a ser feito na estação.
4. Só então o código: `consola/src/` · `visor/servidor.py` · `.opencode/plugin/visor_raven.ts`.

> **O corpo sem memória é um brinquedo; a memória sem corpo é uma biblioteca.
> A estação é o único lugar onde as duas se encontram.**
