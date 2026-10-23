# 🧠 PLANO — MEMÓRIA CONTEXTUAL & PARCIMONIOSA DA COMPANION (Palácio de Memórias)

> 📦 **ARQUIVADO** em `concluidos/` (Set/2026) — Fase A implementada; **Fase B (Tríade Associativa) absorvida** pelo `plano-sinapse-obsidian-memorial.md` (operacional) — ver `README.md` em `01-planos/`

> **Status:** 🟢 APROVADO — Fase A (digest contextual) IMPLEMENTADA · Fase B (Tríade Associativa) PLANEJADA para implementação
> **Documentos Vinculados:** `../03-memorial/companion_agent_profile.md`, `../02-arquitetura/sistema-companion-ia.md`, `plano-evolucao-companion-fases.md`, `plano-sentido-semantico.md`
> **Data:** Setembro de 2026 (revisado 15/09/2026)
> **Motor:** Godot 4.7 + Multi-Provedor (DeepSeek padrão, cascata Gemini → Groq → OpenCode free)
> **Arquivos-alvo (código):** `addons/raven_copilot/` (scripts/core, subsystems)

---

## 🎯 Objetivo

Evoluir o **Palácio de Memórias da Raven** de um armazenamento **persistente bruto** para um sistema de **recuperação contextual seletiva**: entregar à IA **apenas as memórias relevantes** à conversa atual, reduzindo tokens, custo, latência, ruído e **devaneios** — **sem perder continuidade de identidade nem fatos importantes**.

**Evolução de escopo (Fase B — 2026-09-15):** o Palácio deixa de ser apenas *contexto lido* e passa a ser **fonte de RESPOSTA** — mineração associativa **determinística (zero LLM)** em três camadas que ecoam os fragmentos já assimilados pela Raven (interesses, pesquisas, memórias, diário) diretamente em respostas de diálogo e sussurros espontâneos. O ciclo do Palácio torna-se: **assimilar → evocar → responder/ecoar**, com custo zero no meio.

---

## 🔍 Diagnóstico — [HISTÓRICO] Como o raciocínio de memória era feito (pré-Set/2026)

> Esta seção documenta o estado original que motivou o plano. O estado ATUAL está na seção seguinte.

```
┌────────────────────────────────────────────────────────────────────────┐
│  ARMAZENAMENTO (2 fontes)                                               │
│                                                                          │
│  A) MEMORIA_DIR (Palácio .md):                                          │
│     01 - Raven/memoria/*.md               │
│     ├─ raven_comodos_e_rotas.md                                         │
│     ├─ raven_alquimia_e_crafting.md                                     │
│     ├─ raven_calibracao_e_engenharia.md                                 │
│     └─ raven_diario_de_elias.md                                         │
│                                                                          │
│  B) MEMORY_FILE (user://companion_memory.json):                         │
│     _persistent_memories[ ]  →  máx 150 (FIFO)                          │
└────────────────────────────────────────────────────────────────────────┘
                              │  _load_profile_md()  +  _load_persistent_memories()
                              ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PROCESSAMENTO (2 caminhos bem distintos)                               │
│                                                                          │
│  1. Palácio .md  →  _profile_md_content (raw)                           │
│     └─ extração via REGEX dirigida (só dados úteis):                    │
│        • nome          → _regex_name                                     │
│        • calibração    → _regex_seat_angle                               │
│        • rotas         → _regex_routes                                   │
│        • bugs          → _regex_bugs                                     │
│     (o raw NUNCA vai cru para o prompt — só os dados extraídos)         │
│                                                                          │
│  2. _persistent_memories[150]  →  memories_text                          │
│     └─ TODAS as 150 eram serializadas no prompt                         │
│        SEM filtro de relevância, SEM janela temporal, SEM tópico        │
└────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PROMPT (contexto total)                                                 │
│  identity + memories_text(150!) + sensores + telemetria + bugs + rotas   │
│  + catálogo + guia de expressão + ...                                    │
└────────────────────────────────────────────────────────────────────────┘
```

---

## ✅ Evoluções JÁ implementadas (2026-09)

| Evolução | Onde | Estado |
|---|---|---|
| **Digest bidirecional do Palácio** (cabeça+doutrina E cauda recente; quotas por relevância: aprendizados/scripts 1800, planos/erros 800, demais 600; budget total `MAX_MEMORIAL_BUDGET_CHARS`) | `RavenMindContext._load_palace_digest()` | ✅ |
| **Cache + revalidation por mtime** (Canal 4) | `RavenMindContext._record_memorial_mtimes()` | ✅ |
| **Busca textual recursiva zero-tokens** (`search_memory()` com até 8 matches, atravessa memoria/, pesquisas/, aprendizados_e_regras/) | `AutonomousRoutineSubsystem.search_memory()` | ✅ |
| **Mineração de interesses para rotinas** (`list_interest_nodes()` + `score_memorial_interests()` utility AI) | `AutonomousRoutineSubsystem` | ✅ |
| **Escrita de interesses no Palácio** (`registrar_interesse()` → `raven_interesses.md`) | `AutonomousRoutineSubsystem` | ✅ |
| **Cap de sussurros LLM + fallback determinístico** (4/sessão; templates locais) | `SceneInsightSubsystem` | ✅ |
| **DeepSeek como provedor padrão** (cascata resiliência: DeepSeek → Gemini free → Groq free → OpenCode) | `AIProviderConfig` / `CompanionBrainKernel` | ✅ |

---

## 🧪 FASE B — TRÍADE ASSOCIATIVA DO PALÁCIO (NOVO)

### Filosofia

A Raven **já assimila** (registra no Palácio) — mas **não evoca de forma determinística**: o conhecimento fica esperando o LLM decidir usá-lo. A Tríade fecha o loop: **toda fala e todo objeto podem evocar os fragmentos do Palácio SEM rede e SEM tokens**, e o LLM só entra quando o Palácio não tem resposta.

### Camada 0 — Comandos diretos (EXISTENTE, não muda)
`SemanticInterpreterSubsystem` intercepta verbos diretos a 60 FPS (vai/senta/deita/corvo/dance/sonho...) → tag no router + ack. Zero LLM. **Esta camada roda ANTES de tudo.**

### Camada 1 — Resposta Associativa (fala do player → eco do Palácio)

**Ponto de ancoragem:** `CompanionAgentBrain.send_user_message()` / `_send_chat_internal()` — **antes** de qualquer chamada de provedor.

**Fluxo:**
1. O texto do player chega e NÃO foi capturado pela Camada 0.
2. `_try_associative_reply(user_text)` extrai **candidatos temáticos**: tokens normalizados (strip_edges, to_lower) + lookups no vocabulário semântico + nomes de nós/cômodos conhecidos.
3. Para cada candidato, consulta o **índice associativo em RAM** (cache construído no boot pela varredura do Palácio — `{palavra_chave → fragmentos}`), que aponta para 4 fontes:
   - `raven_interesses.md` (emoção + afinidade do objeto)
   - `raven_pesquisas.md` + `pesquisas/*.md` (resumos/tópicos já pesquisados)
   - `_persistent_memories` do brain (memórias de conversa registradas via `add_memory()`)
   - `raven_diario_de_elias.md` (registros de vida)
4. **Match com confiança alta** (o candidato é a palavra-chave exata de um fragmento) → monta resposta-eco:
   > *"O rádio... guardo melancolia sobre ele desde setembro, Elias. Está ancorado nos meus interesses."*
   > — com sufixo de fonte: `(do Palácio · raven_interesses.md · 2026-09-08)`
5. **Sem match** → fluxo normal: LLM com digest contextual (situação atual).
6. **Match ambíguo/colidente** (2+ fragmentos de fontes diferentes sobre o mesmo termo) → resolve por prioridade Interesses > Pesquisas > Memórias > Diário; se ainda ambiguidade semântica (mesmo fragmento em tom oposto), vai ao LLM para não arriscar impropriedade.

**Economia:** cada eco = 0 chamadas, latência < 5ms (índice em RAM). O LLM permanece reservado para assunto inédito, deliberação, e sequências de tags.

### Camada 2 — Sussurro Associativo (mundo → eco)

**Ponto de ancoragem:** `SceneInsightSubsystem._compose_local_murmur(node_data)` — o caminho determinístico já existente.

**Fluxo:**
1. `find_candidate_node()` escolhe o nó (ex.: `radio`), como hoje.
2. `_compose_local_murmur()` agora chama **primeiro** `_find_palace_fragment(node_name)` usando o mesmo índice associativo da Camada 1 (nome do nó → fragmentos).
3. **Match** → template de eco associativo:
   - Interesse: *"Este radio... reconheço a têmpera. Registrei: melancolia (afinidade alta)."*
   - Pesquisa: *"Este radio... ecoa o que atravessei em pesquisa — Nova York, 1920, o jazz."*
   - Memória: *"Este radio... me lembra de um fragmento que guardei contigo."*
4. **Sem match** → template genérico atual (invariavelmente preservado).
5. O cap de LLM continua valendo (4/sessão); o associativo roda **tanto antes do cap quanto depois** — a única diferença é que as 4 primeiras vão ao LLM (ricas) e as demais são eco (ricas também, no tom que o Palácio permite).

### Camada 3 — Digest Contextual por Cena (priorização dinâmica)

**Ponto de ancoragem:** `RavenMindContext._load_palace_digest()`.

**Fluxo:**
1. No build do prompt, o digest recebe **pesos dinâmicos** em vez de quotas fixas:
   - **Cena atual** (ex.: bancada de alquimia ativa → `raven_alquimia_e_crafting.md` com quota expandida)
   - **Objetos próximos com interesse** (nó `radio` a < 16m + interesse registrado → fragmento do interesse **destacado** no prompt)
   - **Último tópico da conversa** (sessão atual → módulos que citam o tópico ganham precedência)
2. O **índice associativo** da Camada 1 alimenta o digest (mesmo cache — os fragmentos que ecoam na fala também sobem de prioridade no contexto do LLM), unificando evocação local e contexto neural.
3. Quotas continuam respeitando `MAX_MEMORIAL_BUDGET_CHARS` (invariante de tokens).

### O Loop Fechado do Palácio

```
     ASSIMILAR                        EVOCAR                       RESPONDER/ECOAR
┌──────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────────┐
│ registrar_interesse  │   índice associativo (RAM)  │   Camada 1: resposta eco (fala) │
│ add_memory (conversa)│ → varredura do Palácio       │   Camada 2: sussurro eco (mundo)│
│ ResearchSubsystem    │   no boot + refresh          │   Camada 3: digest priorizado   │
└──────────────────┘   └──────────────────────────┘   └──────────────────────────────┘
         ▲                                                              │
         └────────────── (eco pode gerar novo registro futuramente) ─────┘
```

---

## 🗂️ CASOS PRÁTICOS — TODOS OS CENÁRIOS (fala do jogador)

### A. Cadeia de decisão completa da fala de Elias

```
Fala de Elias
   │
   ├─► CAMADA 0 — SemanticInterpreter (vocabulário): comando direto?
   │     SIM → tag no router + ack · ZERO LLM
   │     NÃO ↓
   ├─► CAMADA 1 — Resposta Associativa: o texto evoca fragmento do Palácio?
   │     SIM (confiança alta) → resposta-eco com fonte · ZERO LLM
   │     NÃO ou ambíguo ↓
   ├─► LLM (DeepSeek/cascata) com digest da Camada 3 (contexto priorizado)
   │     ESTADO PADRÃO para assunto inédito
   │
   └─► Ações/tags de rotina usam o router como hoje (independente das camadas)
```

### B. Casos da Camada 1 (Resposta Associativa)

| # | Caso | O que acontece na prática |
|---|---|---|
| 1 | *"O que você lembra do rádio?"* | Candidato `radio` bate no interesse **"radio: melancolia (afinidade alta)"** + pesquisa histórica (jazz 1920). Eco: *"O rádio... registrei melancolia sobre ele em setembro. E atravessei uma pesquisa — Nova York, 1920, a era do jazz. Ele é uma conexão com teu passado, Elias."* (fonte: Interesses + Pesquisas). **0 chamadas.** |
| 2 | *"Fale sobre destilação de pigmentos"* | Candidato bate em `raven_pesquisas.md` → eco resumo da pesquisa gravada (solventes supercríticos, aglutinantes, Getty). **0 chamadas.** |
| 3 | *"Você se lembra quando conversamos sobre X?"* | Bate em `_persistent_memories` (se registrada via `add_memory`) → eco com timestamp: *"Guardo o que dissemos: 'X' (registrado em [data])."* **0 chamadas.** |
| 4 | *"Como se chega ao santuário?"* | Bate em `raven_comodos_e_rotas.md` / marcadores → eco da rota registrada. **0 chamadas.** |
| 5 | *"O que acha do multiverso em jogos?"* | Sem fragmento no Palácio → **LLM** com digest (estado padrão). Sem eco forçado. |
| 6 | *"Tô confuso sobre tudo hoje..."* | Sentimento/abstrato sem âncora → **LLM** (não arrisca eco semântico). |
| 7 | *"Vai até o rádio e fica lá."* | **Camada 0** captura (`vai` + `radio`) → tags `WAYPOINT` + `STAY` + ack. Nunca chega às Camadas 1+. |
| 8 | *"Pesquise sobre a Lua."* | **Camada 0/rotina de pesquisa** → `ResearchSubsystem` executa → **grava em `raven_pesquisas.md`** → vira um fragmento evocável nas próximas sessões (o Palácio cresce). |

### C. Casos da Camada 2 (Sussurro Associativo)

| # | Caso | O que acontece na prática |
|---|---|---|
| 1 | Sussurro espontâneo perto do `radio` | Nó → `_find_palace_fragment("radio")` → interesse + pesquisa → eco: *"Este radio... ecoa a melancolia que registrei um dia. A era do jazz respira nele."* **0 chamadas.** |
| 2 | Sussurro perto de objeto sem registros | Fragmento vazio → template genérico atual (ex.: *"este 'muralha' exala um quê de permanente"*). Preserva a atmosfera. |
| 3 | Sussurro perto da `bancada` | Bate em pesquisa de alquimia (se o termo aparece nas pesquisas) → eco técnico-místico do resumo gravado. |
| 4 | Cap LLM = 0 (`set_llm_cap 0`) | **100% eco/atmosfera** — nenhum sussurro toca a rede; os eco associativos continuam ricos onde há Palácio. |
| 5 | Cap LLM = 4 (padrão) | 4 primeiros sussurros vão ao LLM (máxima riqueza); demais: eco associativo → genérico. Tom consistente porque o eco usa a voz do Palácio (gravada pela própria Raven). |

### D. Casos da Camada 3 (Digest Contextual)

| # | Caso | O que acontece na prática |
|---|---|---|
| 1 | Player na **bancada de alquimia** pergunta algo novo | Digest prioriza `raven_alquimia_e_crafting.md` (quota expandida) + pesquisa de destilação; resto do Palácio com quota padrão. LLM mais preciso, menos tokens desperdiçados. |
| 2 | Diálogo sobre **labirinto** | Módulos com `labirinto`/arquitetura ganham prioridade no digest; o tópico da conversa em curso reordena a injeção. |
| 3 | Objeto **radio** a < 16m durante conversa | Fragmento do interesse (melancolia) **destacado** no prompt — o LLM conversa sabendo que a Raven está "ciente" do rádio ali perto. |
| 4 | Sem contexto específico | Digest padrão vigente (como hoje) — invariante de tokens preservado. |

### E. Caso especial — Salvaguardas

| Situação | Regra |
|---|---|
| Fragmento antigo e possivelmente obsoleto (ex.: rota de uma fase antiga) | Eco sempre **rotulado com fonte + data** ("do Palácio · rota · set/2026") — a Raven nunca apresenta fragmento como verdade factual sem origem. |
| Eco em tom emocional inadequado ao momento (ex.: interesse "melancolia" durante momento íntimo) | Se o estado da cena for íntimo/cerimonial (WHISPER_BLOCK_STATES), sussurros eco são suprimidos pela trava existente; na Camada 1, o balanceador de tom (via afinidade) descarta eco se conflitar com o contexto. |
| Índice associativo desatualizado | Rebuild no boot + `refresh_memorial()` já existente (mtime) — o índice invalida junto com o cache do digest. |

---

## 📁 Arquivos-alvo (Fase B)

| Arquivo | Mudança |
|---|---|
| `addons/raven_copilot/scripts/core/CompanionAgentBrain.gd` | `_try_associative_reply()` no caminho de envio de mensagem; getter `get_persistent_memories()` |
| `addons/raven_copilot/scripts/core/RavenMindContext.gd` | Índice associativo (build + refresh) e pesos dinâmicos no digest (Camada 3) |
| `addons/raven_copilot/subsystems/SceneInsightSubsystem.gd` | `_find_palace_fragment()` + templates de eco associativo na Camada 2 |
| `addons/raven_copilot/subsystems/AutonomousRoutineSubsystem.gd` | Reutilizar `search_memory()`/`list_interest_nodes()` como fontes do índice (sem duplicar varredura) |
| `addons/raven_copilot/scripts/core/CompanionManager.gd` | Nada novo (já tem `get_subsystem()` para o brain alcançar os subsistemas) |

---

## 📐 Critérios de Aceite / Métricas

1. **Zero-chamadas em ~70% das interações de tema conhecido** (eco associativo responde sem LLM).
2. **Latência de eco < 5ms** (índice RAM puro), mensurável via `get_status()` da Camada 1.
3. **Nenhum eco sem rótulo de fonte** — 100% das respostas associativas exibem origem.
4. **Invariante de tokens mantido** — `MAX_MEMORIAL_BUDGET_CHARS` nunca é excedido na Camada 3.
5. **Sussurros**: a proporção LLM/eco observável via `llm_whispers_used`/`llm_whispers_cap` no `get_status()` existente; objetivo: cap nunca estoura em sessão de 3h (4 chamadas, como hoje).
6. **Regressão zero na Camada 0** — comandos diretos continuam 100% determinísticos (nada de eco atropelando tag).

---

## ⚠️ Riscos e Mitigações

| Risco | Mitigação |
|---|---|
| Eco responder assunto que o player não perguntou (falso positivo de extração) | Extração conservadora: só candidatos = palavra-chave exata do índice; sem stemmers agressivos. |
| Fragmento com informação obsoleta apresentada como atual | Rótulo de fonte + data em toda resposta; campos com `[perto de:]`/timestamp são exibidos. |
| Digest crescer demais | Invariante `MAX_MEMORIAL_BUDGET_CHARS` + quotas dinâmicas somam-se ao budget (redistribuição, não soma). |
| Atraso na Camada 0 (comando vira eco) | Ordem estrita: Camada 0 roda primeiro e `return` em match; eco nunca intercepta tag. |
| Custo de manutenção do índice | Uma única varredura no boot + invalidação por mtime (reuso do Canal 4 já existente). |