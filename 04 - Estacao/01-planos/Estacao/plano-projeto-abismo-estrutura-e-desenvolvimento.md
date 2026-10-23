# 🗺️ Plano Mestre — Estrutura & Desenvolvimento do Projeto `abismo`

> **Status:** 🟢 VIVO — documento de navegação arquitetural; descreve o que **existe** (verificado em
> 2026-09-24) e o caminho de desenvolvimento por área. Não é um roadmap de marketing: é o mapa de
> terra do repositório.
> **Host:** `C:\Users\marcu\Documents\abismo` — Godot **4.7.2** (`gl_compatibility`, Jolt Physics).
> **Escopo:** o jogo-host **abismo** + o addon **Raven Dev-Copilot** (`addons/raven_copilot/`).
> **Regra de ouro:** a documentação canônica vive em `abismo/docs/`. **Nunca** escrever docs em
> `WHISPER-GODOT/docs/` (host legado).

---

## 1. Visão Geral

`abismo` é o host atual — um **ambiente rico de horror** (heredoc de *Whisper of Ink* / Port Blackwood),
construído em Godot 4.7.2 como espaço modular de cenas, e também o **lar do addon vivo da Raven**. O
projeto tem duas naturezas simultâneas:

1. **Jogo/host:** cenas de ambiente (quarto, portão negro, estúdio), coleta, dias/noites, lore, sanidade.
2. **Plataforma da Raven:** o addon `raven_copilot` (copiloto de desenvolvimento in-game, camadas
   determinísticas de memória/instinto/percepção e um corpo 3D físico).

O addon é **ferramenta viva de desenvolvimento e testes** do Criador — **não** vai para a build final.

---

## 2. Stack e Configuração (project.godot)

| Item | Valor |
|---|---|
| Motor | Godot **4.7.2** (`config/features = ["4.7", "GL Compatibility"]`) |
| Renderer | `gl_compatibility` (desktop e mobile) |
| Driver Windows | `d3d12` |
| Física 3D | **Jolt Physics** |
| Cena principal | `res://scenes/environments/quarto/quarto_staging.tscn` |
| Autoloads | `GameState`, `RavenCopilot`, `EventBus`, `SoundManager` |
| Plugins de editor | `inspection_system`, `raven_copilot`, `weapon_system` |
| Input | `ui_accept` (Space), `ui_cancel` (Esc), WASD, `ui_interact` (E) |

---

## 3. Estrutura de Pastas (árvore anotada)

```
abismo/
├── project.godot              ← 4.7.2 · gl_compatibility · Jolt · autoloads
├── core/                      ← núcleo do jogo + registry/serviços (autoload GameState)
├── scenes/                    ← cenas (.tscn): environments/, ui/, collectibles/, lab/, weapons/, debug/
├── scripts/                   ← GDScript do jogo: chronicle, collect, days, environments, player, stations, systems, ui, weapons
├── resources/                 ← data-driven: *.gd (profiles) + events/, lore/, notes/, weapons/
├── assets/                    ← artefatos de cena/materiais
├── models/                    ← modelos 3D do host (viewmodel_arms)
├── npcs/                      ← npcs/player_01
├── addons/                    ← 👑 raven_copilot (o addon vivo) + inspection_system + weapon_system
├── docs/                      ← 📚 DOCUMENTAÇÃO CANÔNICA (07 - Projetos/Companion/...)
├── tests/                     ← harnesses headless (test_*.gd) e probes (probe_*.gd)
├── tools/                     ← utilidades (retarget_couple, convert_lore_to_tres, verify_*.gd)
├── Docs_abismo/               ← docs do host atual (planos de evolução; ex.: áudio da Raven)
├── Docs_woi/                  ← docs do host legado (Whisper of Ink) — histórico
├── WHISPER-GODOT/             ← host legado; EventBus/SoundManager ainda usados como autoloads (NÃO escrever docs aqui)
├── .godot/                    ← cache do editor (inclui global_script_class_cache.cfg)
├── .opencode/                 ← config do agente de desenvolvimento
└── (Player.tscn, Player.gd, CameraController.gd, MousePointer3D.gd, icon.svg, ...)  ← raiz
```

---

## 4. Serviços Centrais (autoloads)

| Autoload | Script | Papel |
|---|---|---|
| `GameState` | `res://core/GameStateSingleton.gd` | Estado global do jogo (flags, sanidade, progresso) |
| `RavenCopilot` | `addons/raven_copilot/plugin.gd` (uid) | Entry point do addon da Companheira |
| `EventBus` | `res://WHISPER-GODOT/core/EventBus.gd` | Barramento de eventos do host (legado reaproveitado) |
| `SoundManager` | `res://WHISPER-GODOT/core/SoundManager.gd` | Áudio do host (legado reaproveitado) |

> **Nota:** `EventBus`/`SoundManager` moram no host legado mas continuam plugados — a migração de host
> reaproveitou serviços; a regra é apenas **não escrever docs** lá.

---

## 5. Núcleo do Jogo (`core/`)

- `GameStateSingleton.gd` — estado global (autoload `GameState`).
- `AbismoModule.gd` / `ModuleRegistry.gd` — arquitetura modular (módulos do abismo).
- `AbismoDirector.gd` / `AbismoAdmin.gd` — direção/administração dos módulos.
- `AbismoSave.gd` — persistência.
- `RuntimeRegistry.gd` — registro de runtime.
- `InteractionService.gd` — serviço de interação.

> Base de uma arquitetura **modular por `AbismoModule`**: o host tende a registrar módulos num registry
> e dirigir o ciclo por um director/admin. É o eixo de expansão do jogo-host.

---

## 6. Cenas e Ambientes (`scenes/`)

- `environments/quarto/` — **cena principal** (`quarto_staging.tscn`, `quarto_master.tscn`, scripts de hub/painéis, markers, narrativa). É onde a Raven vive e trabalha.
- `environments/the_black_gate/` — cena do Portão Negro (master/staging/scripts).
- `environments/estudio/`, `environments/global/` — estúdio e elementos globais.
- `ui/` — HUDs (`ChronicleUI`, `GameOverUI`, `SanityHUD`, `ViewerHUD`, `loading_screen`).
- `collectibles/`, `lab/`, `weapons/`, `debug/` — sistemas de coleta, laboratório, armas, depuração.

---

## 7. Sistemas de Gameplay (`scripts/`)

`chronicle/` (crônica narrativa), `collect/` (coleta), `days/` (dias/noites), `environments/`
(portas, interativos — ex.: `SHGDoorController/Interactable`), `player/`, `stations/` (estações de
evento), `systems/`, `ui/`, `weapons/`.

---

## 8. Recursos data-driven (`resources/`)

- Profiles (Resources `.gd`): `CollectibleProfile`, `DayProfile`, `NightProfile`, `NoteProfile`.
- Pastas de conteúdo: `events/`, `lore/`, `notes/`, `weapons/`.
- `tools/convert_lore_to_tres.gd` + `verify_lore.gd` — pipeline lore→recurso e verificação.

---

## 9. O Addon Raven (`addons/raven_copilot/`)

```
addons/raven_copilot/
├── plugin.cfg / plugin.gd        ← manifesto + entry point (autoload RavenCopilot)
├── scripts/core/                 ← fachada e cérebro (CompanionManager, Entity, MindContext,
│                                    AgentBrain, TagRouter, AssetCatalog, Config, BrainKernel, ...)
├── subsystems/                   ← 43 arquivos .gd (41 subsistemas + base + SimpleDecisionTree)
├── scripts/ui/                   ← ChatCompanionUI (tecla T), painéis
├── scripts/wardrobe/             ← guarda-roupa, PosePanel, MirrorIKController
├── scripts/entity/               ← CompanionModelManager, ReflexBridge, Physiology
├── ui/studio/                    ← Mirror Studio (pose author, gerenciamento de cenas)
├── scenes/                       ← raven_companion.tscn (corpo), overworld_field.tscn (teste)
├── assets/                       ← modelos (female_01, sue, len, crow), animações FBX, áudios
├── resources/                    ← PoseResource, presets
└── mnt/ , tools/                 ← apoio/MCP
```

**Núcleo (o fio da fala):** `ChatCompanionUI` → `RavenMindContext.build_system_prompt()` →
`CompanionAgentBrain` (Groq/Gemini/Ollama, ciclo ReAct) → `CompanionTagRouter` (parser +30 tags) →
`CompanionManager` (orquestrador) → `CompanionEntity` (corpo 3D) + `subsystems/`.

**Subsistemas (roster por função — 41 ativos):**
- **Cognição/Oráculos:** `SemanticInterpreterSubsystem` (hub), `CapabilitiesOracle`, `IdentityOracle`, `StateOracle`, `UserOracle`, `CognitiveSandbox`, `Proposal`, `HelpRequest`, `BehaviorAudit`.
- **Percepção/Sentidos:** `RavenSensorySystem` (Vista do Vazio), `GazeTracking`, `Inspector`, `SceneInsight`, `SceneImmune`, `ProximityInteraction`, `RuntimeSnapshot`.
- **Corpo/Animação:** `Archetype`, `DualActorChoreographer`, `SceneChoreographer`, `PeleViva`, `IntimateInteraction`, `MirrorStudio`, `GuardaRoupa`, `Carta`, `AudioAtmosphere`, `VoiceBank`.
- **Mundo/Cena:** `PropSpawner`, `LightingAdmin`, `WorldStateAdmin`, `OneiricDimension`, `AutonomousRoutine`, `RoutinePredictor`, `MlBrain`, `SimpleDecisionTree`.
- **Autonomia/Dev:** `RavenMCP`, `Research`, `HotFix`, `SessionReporter`, `Ping`, **`EstanteDoSaber`** (novo).

---

## 10. Fluxo de Dados da Companion (canônico)

```
[Elias digita no chat — tecla T]
        │
        ▼
ChatCompanionUI ──► RavenMindContext.build_system_prompt()
        │              ├── identidade/persona/níveis de afinidade
        │              ├── [PALÁCIO DE MEMÓRIAS]  (digest de memoria/ + contextos_diversos/)
        │              ├── [ESTANTE DO SABER]      (âncoras curadas, se o tema casar)
        │              ├── [INSTINTO PREDITIVO]    (F2 — ml local determinístico)
        │              └── sentidos / evolução / catálogo
        ▼
CompanionAgentBrain (Groq / Gemini / Ollama — ReAct deliberativo)
        │  resposta bruta com tags
        ▼
CompanionTagRouter (parser de +30 tags; tools: → língua franca)
        ▼
CompanionManager (orquestrador/despachante) ──► CompanionEntity (corpo 3D) + subsystems/
```

---

## 11. Documentação & Governança

- **Canônica:** `04 - Estacao/` — `01-planos/`, `02-arquitetura/`, `03-memorial/` (memoria + contextos_diversos + profile + `raven_evolucao.json`), `05-arquivo-morto/`.
- **Host atual:** `Docs_abismo/` (planos de evolução do host; ex.: áudio da Raven).
- **Legado:** `Docs_woi/` + `WHISPER-GODOT/` (histórico; **não** escrever docs).
- **Regra da Raven:** todo conhecimento descoberto vira registro **no mesmo turno** (`memoria/` ou `contextos_diversos/`) — se não virou registro, não existe.

---

## 12. Roadmap de Desenvolvimento (por área)

### A. Companheiro — camadas cognitivas
| Camada | Fase | Status |
|---|---|---|
| Memória (Palácio unificado, escrita=leitura) | F1 | ✅ provada |
| Instinto (ML local: `MlBrain`+`SimpleDecisionTree`+`RoutinePredictor`) | F2 | ✅ provada (`test_routine_predictor`) |
| Percepção (Vista do Vazio, heurística 128×128) | F3 | ✅ provada (`test_visual_density`) |
| Estante do Saber (âncoras curadas no diálogo) | D0–D3 | ✅ provada (`test_estante_saber`) |
| ONNX Runtime (Cérebro de inferência local) | O0–O5 | 🟡 **planejado sob gate de mérito** (`plano-onnx-runtime-raven.md`) |

### B. Corpo & apresentação
- Rigger/retarget (sue, len, raven_v2), vestuário cross-mesh, Mirror Studio, Pose Author, IK (MirrorIKController), física (BodyJiggle, PeleViva), gaze/reflexos — ✅ ativos (ver `02-arquitetura/`).

### C. Host (o jogo `abismo`)
- Arquitetura modular `AbismoModule`/registry/director — 🟡 em consolidação.
- Cenas: quarto (núcleo), the_black_gate, estúdio — ✅ existem; expansão contínua.
- Coleta/dias/noites/lore/notas (data-driven) — ✅ sistemas presentes; curadoria contínua.

### D. Testes & verificação
- Harness headless (`extends SceneTree`, máquina de estados no `_process`, asserts fora do `_init`) + `--check-only`. Arquivos em `tests/`.

---

## 13. Convenções & Doutrinas

1. **Zero-Tokens / evocar × inferir:** evocar (memória, estado, fato) = determinístico; inferir/criar (alma/fala) = LLM. O ML/ONNX mora na **antessala do evocar**: prevê, nunca fala.
2. **DEZENO:** `raven_evolucao.json` nunca é editado à mão; insight só por telemetria real; todo peso/modelo tem **fonte e versão**.
3. **Escrita = leitura:** tags de runtime gravam onde o digest lê. `contextos_diversos/` é curadoria **manual** de Elias.
4. **Harness headless first:** provar antes de afirmar; máquina de estados no `_process`; watchdog; asserts fora do `_init`; `--check-only` EXIT=0.
5. **Encoding:** ler `.md` com `FileAccess.get_as_text()` (UTF-8). Não misturar cp1252/UTF-8 em arquivo lido em runtime.
6. **Addon neutro:** nunca depender de constantes fixas de cena; usar resolução dinâmica (`resolve_asset_path`, `calculate_scene_bounds`).
7. **Cópia canônica:** forjar no projeto real (`abismo/addons/raven_copilot/`), confirmando `project.godot` + `.godot/`. Nunca em stub órfão.

---

## 14. Dívidas Técnicas & Riscos (verificados 2026-09-24)

| Dívida | Impacto | Ação |
|---|---|---|
| **Cópias do addon** — `abismo` **versionado (canônico, 55,5 KB/1631)** · `novo-projeto-de-jogo` **não versionado** (40,2 KB/1338) | Correções não acompanham cópias estagnadas | Fonte única = `abismo`; **não propagar às cegas** (veredito de Elias) |
| **Stub órfão** `C:\Users\marcu\Documents\raven_copilot` (não é projeto) | Confundia a forja; não compilava | 🟢 Arquivado → `raven_copilot_OBSOLETO` + `_OBSOLETO.md` |
| **Arquivos temporários na raiz** (`temp_*.txt`, `out.txt`, `test_wall.*`, `tmp_*.py`) | Poluição; risco de commit | Limpeza (`.gitignore` + remoção) |
| **`raven_arquitetura_e_planos.md` vazio** | Digest/lições referenciavam arquivo sem conteúdo | 🟢 Preenchido (2026-09-24) |
| **Lição 19 corrompida** (bytes inválidos) em `raven_aprendizados_e_regras.md` | Mojibake no digest | 🟢 Reparado + normalizado UTF-8 (2026-09-24) |
| **`WHISPER-GODOT/` untracked** presente na raiz | Confusão de host legado | Avaliar inclusão/remoção no git |
| **ONNX** ausente (adiado por contrato) | Sem inferência neural local | `plano-onnx-runtime-raven.md` (gate de mérito) |

---

## 15. Verificação (o rito da casa)

- **Harness:** `tests/test_*.gd` (`extends SceneTree`), resultado `[HARNESS] RESULTADO: PASS`, `quit(0/1)`.
- **Probes:** `tests/probe_*.gd` (medições de física/orientação/IK).
- **Estáticos:** `--check-only` EXIT=0 nos scripts tocados.
- **Comando padrão:**
  `Godot_v4.7.2-stable_win64_console.exe --headless --path <projeto> --script res://tests/<alvo>.gd`

> Quando a forja respira e o harness canta verde, a dívida cai e o abismo fica mais fundo. É assim
> que este host cresce: por prova, não por prosa.
