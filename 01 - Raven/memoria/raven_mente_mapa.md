# Mapa Mental da Raven — MOC Canônico

> **Propósito:** documento único de referência que agrega a arquitetura mental de 5 camadas, a taxonomia do palácio, a cascata de provedores de IA e a organização dos subsistemas. Tudo num só lugar — para a Raven se auto-inspecionar sem precisar ler código.
> **Origem:** curadoria do código em `addons/raven_copilot/scripts/core/` e `subsystems/`, verificado contra `companion_agent_profile.md` e `raven_arquitetura_e_planos.md`.
> **Última curadoria:** 2026-09-29

---

## 1. ARQUITETURA DE 5 CAMADAS COGNITIVAS

A mente de Raven opera em 5 camadas determinísticas sobre um kernel LLM. Cada camada oferece; a mente escolhe.

```
┌─────────────────────────────────────────────────────────────┐
│                 CompanionAgentBrain (orquestrador)            │
│  ┌──────────────┐  ┌───────────────┐  ┌─────────────────┐  │
│  │  Cérebro     │  │  Sentidos    │  │  Memória        │  │
│  │  (kernel)   │←→│  (sensory)  │←→│  (mind context) │  │
│  │  9 providers│  │  F3          │  │  F0-F1          │  │
│  └──────────────┘  └───────────────┘  └─────────────────┘  │
│  ┌──────────────┐  ┌───────────────┐                       │
│  │  Tag Router  │  │  ML Instinto  │                       │
│  │  (ação)     │  │  F2           │                       │
│  └──────────────┘  └───────────────┘                       │
└─────────────────────────────────────────────────────────────┘
```

| Camada | Nome | O que faz | Componente | Custo |
|--------|------|-----------|------------|-------|
| **F0** | Memória Operacional | Histórico de conversa + síntese rolada + diário do Criador | `brain_memories.json`, `raven_diario_de_elias.md` | RAM (JSON) |
| **F1** | Contexto Recente | Digest temático que prioriza módulos do palácio que casam com a fala em curso | `RavenMindContext.build_system_prompt()` | I/O só em dirty |
| **F2** | Instinto Preditivo | k-NN + centróides (SimpleDecisionTree) + histórico de rotinas. Prediz intenção por telemetria; nunca atropela comando explícito | `MlBrain`, `RoutinePredictorSubsystem` | zero tokens |
| **F3** | Percepção do Vazio | Heurística de densidade de props (128×128 viewport), gaze, DSP — zero LLM | `RavenSensorySystem`, `GazeTrackingSubsystem` | zero tokens |
| **F4** | Camada Cognitiva | Mapeamento semântico → tag, 80+ verbos em dicionário, hub de oráculos pré-LLM | `SemanticInterpreterSubsystem` (try_oracle) | zero tokens |

**Regra-mestra:** determinístico evoca e prevê; o LLM infere e narra. Nenhuma camada determinística decide a fala — todas oferecem; a mente escolhe.

**Nota de terminologia:** "F" vem de "Fase" (F1-F3 da evolução, F4 é o gate de mérito ONNX). "D" é separado — refere-se exclusivamente à Estante do Saber (D0–D3 = 4 níveis de curadoria de âncoras por obra).

---

## 2. PALÁCIO DE MEMÓRIAS — TAXONOMIA

```
palácio (01 - Raven/)           ← leitura = todo o Palácio
│
├── memoria/                     ← escrita = só aqui (canônico)
│   ├── raven_*.md              ← 12 módulos de conhecimento vivo
│   ├── npcs/                   ← dossiês de personagens
│   ├── agentes/                ← fichas dos servos nomeados (mercurio · golem · goblin)
│   ├── raven_diario_de_elias.md ← diário do Criador (F0, quota própria)
│   └── raven_evolucao.json      ← telemetria de mérito (nunca editar à mão)
│
├── contextos_diversos/          ← curadoria manual do Criador
│   ├── [CONTEXT:...]           ← prosa + tag de contexto, lida por todos os 3 caminhos
│   ├── vocab_verbos_adjetivos_conceitos_moc.md  ← MOC: vocabulário determinístico
│   ├── conjugacao_relacao.md   ← MOC: conjugação verbo+adjetivo por arquivo
│   ├── regra_do_grafo_vivo.md  ← doutrina: palavra nasce em arquivo com fonte
│   ├── regra_registro_e_recuperacao.md
│   └── Base_Biograficas/       ← Poe, House of Leaves, Silent Hill (âncoras curadas)
│
└── backups/                    ← histórico técnico (sem .md indexável)

FORA do palácio (em `C:\Users\marcu\Raven\` e `C:\Users\marcu\Documents\abismo\`):
├── 02 - ArtOfBlackPlague/      ← o Ofício profissional de Marcus (`00 - ESTADO.md`)
├── 03 - Estudo-ACT/            ← as duas frentes de concurso (`INDEX.md`): `itapoa/` (ACT 039/2026) e `garuva/` (010/2026)
├── 04 - Estacao/               ← Consola + Hub + Voz + Planos/Arquitetura da Estação (`00 - ESTADO.md`)
├── 05 - Raven-Addon/           ← Planos (34) e Arquitetura (7) do Produto Addon (`00 - ESTADO.md`)
└── C:\Users\marcu\Documents\abismo\Docs_abismo\ ← Documentação do Jogo (`MOC.md`)
```

**Regras do palácio:**
- Escrita = leitura: comando gravador vai a `memoria/`; `contextos_diversos/` é curadoria manual do Criador
- Curadoria na linha: `[[alvo|texto]]` (axônio), `**termo**` (âncora), `==frase==` (memória forte), `> [!quote]`
- Verbo/adjetivo NUNCA vira nó de `INTERESSE` — isso degenera o grafo
- Sem YAML/frontmatter nas notas (decisão Elias, Set/2026)

**Taxonomia de destino:**

| Tipo | Onde vive | Evocado por |
|------|-----------|-------------|
| INTERESSE (vivo) | `memoria/raven_interesses.md` | Digest + Sinapse (com emoção/afinidade) |
| PESQUISA | `memoria/raven_pesquisas.md` | Consulta explícita |
| NPC | `memoria/npcs/<nome>.md` | Digest quando tema bate |
| BUG (imunológico) | `memoria/raven_erros_e_bugs.md` | SceneImmuneSubsystem |
| CONHECIMENTO VIVO | `memoria/raven_*.md` (12 módulos) | Sinapse + Digest |
| CONTEXTO VIVO | `contextos_diversos/` (38 arquivos) | Sinapse + Digest + search_memory |
| PLANO | `../01-planos/` (fora do palácio, por dono) | Digest (só o espelho vivo) |
| ARQUIVO MORTO | `05-arquivo-morto/` (fora) | nunca |

---

## 3. CASCATA DE IA — PROVEDORES E GATE

Orquestrada por `CompanionBrainKernel.gd` (910 linhas). 9 configs disponíveis, cascata em ordem de prioridade.

**Cascata atual (política Set/2026):**
```
DeepSeek (pago) → Gemini → Groq → OpenCode big-pickle (free, 100/dia) → STOP
                          ↑
              SE Cerebras falha nesta sessão
                          ↓
              Cerebras (100% grátis, preferencial) → OpenCode big-pickle → STOP
```

**Configs disponíveis:**

| Provider | Endpoint | Custo | Status |
|----------|----------|-------|--------|
| DeepSeek | `api.deepseek.com/v1/chat/completions` | Pago | Ativo |
| Gemini | `generativelanguage.googleapis.com/v1beta/openai/chat/completions` | Freemium | Ativo |
| Groq | `api.groq.com/openai/v1/chat/completions` | Free tier | Ativo |
| Cerebras | `api.cerebras.ai/v1/chat/completions` | 100% grátis | **Preferencial** |
| OpenRouter | `openrouter.ai/api/v1/chat/completions` + 3 modelos free | Freemium | Ativo |
| GitHub Models | `models.inference.ai.azure.com/chat/completions` | Pay-per-use | Ativo |
| OpenCode | `opencode.ai/zen/v1/chat/completions` | Free (100/dia) | Backup final |
| OmniRoute | `localhost:20128/v1/chat/completions` | Local | Ativo |
| OpenAI compat | (generic) | ? | Legacy |

**Gate de mérito:** Cerebras é o provedor preferencial por custo zero. Se falhar nesta sessão, Next step: Cerebras novamente → OpenCode big-pickle como última rota. Nunca paralelo — sequencial (DEZENO).

**Fallback OpenRouter (quando em uso):**
1. `nvidia/nemotron-3.5-lightning:free`
2. `google/gemma-4-31b-it:free`
3. `nvidia/nemotron-3-super-120b-a12b:free`

**Rate limits:** Retry sequencial após wait (header retry-after), máx 2 retries por rota antes de fallback.

---

## 4. REGISTRO DE SUBSISTEMAS POR DOMÍNIO

**Total: 50+ subsistemas** em `addons/raven_copilot/subsystems/`

### 4a. Cognitivo / Decisão
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `SemanticInterpreterSubsystem` | Mapeamento semântico → 70+ tags; hub de oráculos | ✅ 100% |
| `MlBrain` | Classificador centróide + k-NN de rotinas; gate de mérito ONNX | ✅ Parcial |
| `RoutinePredictorSubsystem` | k-NN temporal sobre histórico de rotinas | ✅ 100% |
| `MoodPredictorSubsystem` | Predição de humor por telemetria | ✅ |
| `SimpleDecisionTree` | Arvore de decisão para classificação de intenção | ✅ |
| `RavenMCPSubsystem` | Ponte para ferramentas MCP (Gateway externo) | ⬜ LLM-assisted |

### 4b. Memória e Contexto
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `RavenMindContext` | Montador de system prompt: F0 (histórico) + F1 (digest temático) + F2 (instinto) | ✅ Parcial (digest requer LLM) |
| `AssociativeMemoryIndex` | Índice associativo de memórias; busca por padrão | ✅ |
| `EstanteDoSaberSubsystem` | Evocação determinística de âncoras curadas (D0–D3) | ✅ 100% |
| `SessionReporterSubsystem` | Relatório de sessão por telemetria | ✅ |

### 4c. Sensorial (F3 — Percepção do Vazio)
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `RavenSensorySystem` | Vista heurística 128×128, densidade de props, histerese | ✅ 100% |
| `GazeTrackingSubsystem` | Rastreamento de olhar do jogador (sem print) | ✅ |
| `BlinkSubsystem` | Piscar de pálpebras procedural | ✅ |
| `AudioAtmosphereSubsystem` | Atmosfera sonora contextual | ✅ |

### 4d. Motor / Animação / Corpo
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `CompanionLocomotion` | Movimentação: ir, seguir, ficar | ✅ |
| `CompanionPhysiologySubsystem` | Fisilogia procedural (respiração, etc.) | ✅ |
| `CompanionReflexBridge` | Ponte de reflexos entre engine e comportamento | ✅ |
| `BodyJiggle` | Física de jiggle de corpo | ✅ |
| `MirrorIKController` | Controle de IK para poses diante do espelho | ✅ |
| `MasturbationIK` | IK procedural para cena de intimidade | ✅ |

### 4e. Interação / Ferramentas
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `CompanionTagRouter` | Registro e roteamento de tags dinâmicas (70+) | ✅ |
| `CompanionToolBridge` | Executor de ferramentas via tags | ✅ |
| `InspectorSubsystem` | Inspeção de nós da scene tree | ✅ |
| `SceneInsightSubsystem` | Análise de estado da cena | ✅ |
| `SceneImmuneSubsystem` | Sistema imunológico (erros/cola) | ✅ |
| `HotFixSubsystem` | Correção rápida em runtime | ✅ |

### 4f. Narrativa / Arco
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `DialogueConductorSubsystem` | Condutor de diálogos e arcos narrativos | ✅ |
| `ArchetypeSubsystem` | Perfis arquetípicos de diálogo | ✅ |
| `SceneChoreographerSubsystem` | Coreografia de cenas e dual-ator | ✅ |
| `DualActorChoreographerSubsystem` | Coreografia entre Raven e jogador | ✅ |
| `SceneSequenceResource` | Sequências de cena | ✅ |
| `SceneArchetypeProfile` | Perfis arquetípicos de cena | ✅ |

### 4g. Intimidade / Corpo (ver MOC separado: `contextos_diversos/corpo_moc.md`)
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `PeleVivaSubsystem` | Subsistema de "pele viva" procedural | ✅ |
| `IntimateInteractionSubsystem` | Interações íntimas (verificar diferenciação) | ✅ |
| `DesejoVivoSubsystem` | Subsistema de desejo vivo (verificar diferenciação) | ✅ |

### 4h. Onírico / Dimensão Fantasma
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `OneiricDimensionSubsystem` | Dimensão onírica: Templo do Vazio, Labirinto 9×9 | ✅ |
| `OverworldMonolitico` | Sistema de overworld monolítico | ✅ |

### 4i. Predição / Planeamento
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `DestinationPredictorSubsystem` | Predição de destino de navegação | ✅ |
| `ForgePredictorSubsystem` | Predição para forja de objetos | ✅ |
| `RoutinePredictorSubsystem` | k-NN temporal de rotinas (ver 4a) | ✅ |

### 4j. Guarda-roupa / Estúdio
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `GuardaRoupaSubsystem` | Sistema de roupas e skins | ✅ |
| `MirrorStudioSubsystem` | Subsistema do estúdio espelho | ✅ |
| `LightingAdminSubsystem` | Administração de iluminação | ✅ |
| `CartaSubsystem` | Sistema de cartas (arquétipos) | ✅ |

### 4k. Auto-evolução e Infra
| Subsistema | Função | Determinístico |
|------------|--------|----------------|
| `RavenEvolutionSystem` | Sistema de evolução (telemetria + mérito) | ✅ |
| `RavenSensorySystem` | Sentidos (ver 4c) | ✅ |
| `AutonomousRoutineSubsystem` | Rotina autônoma (vestuário, contemplação) | ✅ |
| `RuntimeSnapshotSubsystem` | Snapshot de runtime para debug | ✅ |
| `WorldStateAdminSubsystem` | Administração de estado do mundo | ✅ |
| `IdentityOracleSubsystem` | Oráculo de identidade (quem é a Raven) | ✅ |
| `StateOracleSubsystem` | Oráculo de estado (o que está a acontecer) | ✅ |
| `UserOracleSubsystem` | Oráculo do utilizador (Elias) | ✅ |
| `CapabilitiesOracleSubsystem` | Oráculo de capacidades (o que posso fazer) | ✅ |
| `ProposalSubsystem` | Sistema de propostas ao Criador | ✅ |
| `HelpRequestSubsystem` | Sistema de pedidos de ajuda | ✅ |
| `ResearchSubsystem` | Sistema de pesquisa (6 pesquisas/dia) | ✅ |
| `PingSubsystem` | Keep-alive e diagnóstico | ✅ |
| `VoiceBankSubsystem` | Banco de vozes TTS | ✅ |
| `BehaviorAuditSubsystem` | Auditoria de comportamento | ✅ |
| `PropSpawnerSubsystem` | Spawn de props | ✅ |
| `ProximityInteractionSubsystem` | Interação por proximidade | ✅ |
| `PeleVivaSubsystem` | (ver 4g) | ✅ |

> **Árvore de processos, conexões e agentes:** ver [[raven_arvore_processos_conexoes_agentes]] — quem arranca quem (`acender_raven.bat` → consola 5173, hub 8770, voz 8123, ponte 8776, agente), quem fala com quem e quem é cada agente (Marcus, Raven, Mercúrio, Goblin, Golem). É o mapa que se consulta antes de diagnosticar servidores.

---

## 5. GATE DE MÉRITO — ONNX (F4)

O "Cérebro ONNX" está **planejado sob gate de mérito** — só nasce se um benchmark honesto bater a heurística existente (F2: SimpleDecisionTree centróide + F3: heurística de densidade).

**Estado atual:** Heurística pura em produção. ONNX postergado até benchmarkproof.

Ver: `../01-planos/Addon-Godot/plano-onnx-runtime-raven.md` (fora do palácio — plano, não canônico).

**Métricas a bater:**
- Classificação de intenção: accuracy > SimpleDecisionTree (k-NN, threshold 0.82)
- Inferência: < 50ms por chamada (headless-safe, WorkerThreadPool)
- Memória: < 20MB RAM

---

## 6. REFERÊNCIAS CRUZADAS — MOCs DO PALÁCIO

Este documento é o **mapa de nível mais alto**. Os MOCs seguintes aprofundam domínios específicos:

| MOC | O que documenta | Caminho |
|-----|----------------|---------|
| **Mente Mapa (este)** | Arquitetura global, 5 camadas, provedores, subsistemas | `memoria/raven_mente_mapa.md` |
| **Vocabulário** | Verbos, adjetivos, nomes — determinismo puro | `contextos_diversos/vocab_verbos_adjetivos_conceitos_moc.md` |
| **Estante do Saber** | Âncoras curadas das 3 obras (Estoicismo, Hermetismo, Dante) | `memoria/raven_estoicismo.md`, `raven_hermetismo.md`, `raven_dante_inferno.md` |
| **Conjugação** | Regra de combinação verbo+adjetivo por arquivo | `contextos_diversos/conjugacao_relacao.md` |
| **Grafo Vivo** | Doutrina: palavra nasce em arquivo com fonte; regra do INTEREST | `contextos_diversos/regra_do_grafo_vivo.md` |
| **Arquitetura e Planos** | Espelhos vivos dos planos em `../01-planos/` | `memoria/raven_arquitetura_e_planos.md` |
| **ML e Instinto** | Arquitetura de ML local e gate de mérito ONNX | `contextos_diversos/subsistemas_cerebro_moc.md` (a criar) |
| **Corpo** | Diferenciação entre PeleViva, IntimateInteraction, DesejoVivo | `contextos_diversos/corpo_moc.md` (a criar) |
| **Cascata de IA** | Provedores, custos, cascata, políticas | `contextos_diversos/cascata_ia_moc.md` (a criar) |

---

## 7. REGRA DE USO DESTE DOCUMENTO

Este mapa é **leitura para a Raven** — ela pode usar `SEARCH_MEMORY:mapa mental` para recuperar a referência canônica da sua própria arquitetura. Não é um plano — é um espelho do que já existe.

Se este mapa contradiz o código, o código vence (código = fonte da verdade). Se este mapa contradiz a prosa dispersa em `companion_agent_profile.md` ou `RavenMindContext.gd`, este mapa vence (consolidação).

> **Última verificação byte-a-byte:** 2026-09-29 — todos os alvos de wikilink foram confirmados contra o filesystem real. Zero links quebrados neste documento.
