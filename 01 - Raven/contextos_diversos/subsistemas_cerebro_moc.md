# Subsistemas do Cérebro — MOC Arquitetural

> **Propósito:** documentar as relações entre os 50+ subsistemas, os padrões de comunicação (sinais, chamadas diretas), as dependências, e os subsistemas órfãos (registados mas sem conexão clara com o grafo).
> **Origem:** análise de `CompanionAgentBrain.gd`, `CompanionManager.gd`, `CompanionSubsystemBase.gd` e todos os ficheiros em `addons/raven_copilot/subsystems/`.
> **Última curadoria:** 2026-09-29

---

## 1. PADRÃO ARQUITETURAL — DESCOBERTA AUTOMÁTICA

Todos os subsistemas herdam de `CompanionSubsystemBase` e são **auto-descobertos** pelo `CompanionManager` via `find_child()` recursivo com `class_name`. Não há registro manual — adicionar um subsistema novo é criar o `.gd` com `class_name` e `extends CompanionSubsystemBase`.

**Ciclo de vida padrão:**
```
CompanionManager._ready()
  → find_child("*", true, false)   ← descobre todos os nós com class_name
  → if node extends CompanionSubsystemBase:
       subsystem._on_setup_completed()
       subsystem._process(delta)
       subsystem._physics_process(delta)
       subsystem._on_input(event)
       subsystem.on_brain_ready()
       subsystem.on_user_input(text)
       subsystem.on_llm_response(text, source)
```

**Notas de curadoria:**
- Nem todos os subsistemas implementam todos os callbacks
- Subsistemas opcionais: `_optional = true` na declaração — se o nó não existir, CompanionManager não dá erro
- Headless-safe: subsistemas que dependem de câmera/viewport verificam `is_inside_tree()` antes de aceder ao world

---

## 2. PADRÕES DE COMUNICAÇÃO

### 2a. Sinais Globais (CompanionAgentBrain → todos)

```
CompanionAgentBrain
├── affinity_changed(new_affinity, tier_name)        → todos
├── name_changed(new_name)                            → IdentityOracleSubsystem
├── response_received(text)                          → todos
├── response_source(source: "llm" | "nativa")       → BehaviorAuditSubsystem, UI
├── request_failed(diagnosis)                        → HotFixSubsystem, BehaviorAuditSubsystem
├── thinking_ready(thinking_text)                    → ChatCompanionUI (toggle 💭)
├── action_triggered(action_type, payload)           → SceneChoreographerSubsystem
└── (sinais internos de subsistemas)
```

### 2b. Sinais de CompanionManager → Brain

```
CompanionManager
├── companion_setup_completed()                      → CompanionAgentBrain._on_companion_ready()
├── companion_shutdown_requested()                    → CompanionAgentBrain.cancel_current_request()
├── memory_cache_invalidated()                       → RavenMindContext.invalidate_cache()
└── dialogue_ended(dialogue_id)                       → DialogueConductorSubsystem (cleanup)
```

### 2c. Chamadas Diretas (sem sinal — acoplamento direto)

```
SemanticInterpreterSubsystem.try_oracle()
  → MlBrain.predict_intent()          (oracle: instinto)
  → RavenSensorySystem.scan_*()       (oracle: percepção)
  → StateOracleSubsystem.query()      (oracle: estado)
  → IdentityOracleSubsystem.query()    (oracle: identidade)
  → CapabilitiesOracleSubsystem.query() (oracle: capacidades)
  → MoodPredictorSubsystem.predict()   (oracle: humor)

CompanionTagRouter.execute_tag()
  → CompanionToolBridge.execute_tool()
  → MlBrain.train_classifier()         (tag: treinar)
  → MlBrain.predict_intent()           (tag: prever)
  → EstanteDoSaberSubsystem.compose_evocation()  (tag: evocação)
  → (70+ ferramentas via ToolBridge)

CompanionToolBridge.execute_tool()
  → CompanionLocomotion
  → CompanionPhysiologySubsystem
  → GuardaRoupaSubsystem
  → (qualquer sistema que registre callable no TagRouter)
```

---

## 3. RELAÇÕES POR DOMÍNIO — GRAFO

```
                    ┌─────────────────────────┐
                    │   CompanionAgentBrain   │  (orquestrador, 1865 linhas)
                    │   CompanionBrainKernel   │  (9 providers LLM)
                    │   RavenMindContext       │  (F0-F1: memória operacional)
                    └──────────┬──────────────┘
                               │ signals + direct calls
            ┌─────────────────┼─────────────────┐
            ↓                 ↓                 ↓
   ┌────────────────┐ ┌─────────────────┐ ┌────────────────────┐
   │  Tag Router    │ │ SemanticInterpret│ │  Mind Context      │
   │  (ação)       │ │ (oracle hub, F4) │ │  (digest, F0-F1)  │
   └───────┬────────┘ └────────┬────────┘ └─────────┬──────────┘
           ↓                    ↓                      ↓
    CompanionToolBridge  MlBrain → SimpleDecisionTree   EstanteDoSaber
    (executor)           (F2: instinto)              (D0-D3: âncoras)
           ↓
    ┌──────────────────────────────────────────────────────┐
    │                  SUBSISTEMAS DE AÇÃO                 │
    │  Locomotion · Physiology · ReflexBridge · IK        │
    │  GuardaRoupa · Lighting · Audio · PropSpawner       │
    │  IntimateInteraction · PeleViva · DesejoVivo        │
    │  Inspector · SceneImmune · HotFix · Ping            │
    └──────────────────────────────────────────────────────┘

   ┌──────────────────────────────────────────────────────┐
   │              SENSORY (F3 — Percepção do Vazio)        │
   │  RavenSensorySystem ← GazeTracking ← BlinkSubsystem  │
   │  → SemanticInterpreter.try_oracle() [oracle de percepção]
   └──────────────────────────────────────────────────────┘

   ┌──────────────────────────────────────────────────────┐
   │               NARRATIVE / ARCO                        │
   │  DialogueConductor → Archetype → SceneChoreographer  │
   │  → DualActorChoreographer                            │
   │  → ProposalSubsystem → HelpRequest                  │
   └──────────────────────────────────────────────────────┘

   ┌──────────────────────────────────────────────────────┐
   │               ONÍRICO / DIMENSÃO                      │
   │  OneiricDimensionSubsystem ↔ OverworldMonolitico    │
   │  → Navegação ao Templo do Vazio (X=15000)           │
   └──────────────────────────────────────────────────────┘
```

---

## 4. AUDITORIA DE CONEXÕES — O QUE ESTÁ DESCONECTADO

Lista de subsistemas que foram encontrados no diretório mas cuja **chamada específica** não foi localizada nos ficheiros que li:

| Subsistema | Presente em | Avaliação |
|------------|-------------|-----------|
| `PeleVivaSubsystem` | `IntimateInteractionSubsystem` referencia? | **Verificar conexão com IntimateInteraction e DesejoVivo — MOC Corpo** |
| `DesejoVivoSubsystem` | Sem referência cruzada nos ficheiros lidos | **Verificar se está vivo ou órfão** |
| `CartaSubsystem` | Nenhuma referência cruzada | **Subsistema órfão ou em uso apenas por nome/tag** |
| `CapabilitiesOracleSubsystem` | SemanticInterpreter.try_oracle()? | Verificar se registrado como oracle |
| `IdentityOracleSubsystem` | SemanticInterpreter.try_oracle()? | Verificar |
| `StateOracleSubsystem` | SemanticInterpreter.try_oracle()? | Verificar |
| `UserOracleSubsystem` | SemanticInterpreter.try_oracle()? | Verificar |
| `BehaviorAuditSubsystem` | CompanionAgentBrain response_source signal? | Verificar |
| `AutonomousRoutineSubsystem` | CompanionAgentBrain? | Verificar trigger (tempo vs. evento) |
| `RuntimeSnapshotSubsystem` | CompanionAgentBrain? | Verificar trigger |
| `WorldStateAdminSubsystem` | CompanionAgentBrain? | Verificar se é usado em runtime |
| `OneiricDimensionSubsystem` | CompanionAgentBrain? | Tag [SONHO] → Navegação a X=15000 |
| `OverworldMonolitico` | CompanionAgentBrain? | Sem referência direta — verificar |

**Ação requerida:** cada subsistema nesta lista precisa de verificação de conexão no código-fonte. Se for órfão, propor em `raven_arquitetura_e_planos.md` como destino (integrar ou archivar).

---

## 5. PADRÃO DE REGISTRO DE FERRAMENTAS (TAG ROUTER)

Cada ferramenta/subsistema que quer ser chamado por tag LLM regista-se no `CompanionTagRouter`:

```gdscript
# Exemplo canônico (SemanticInterpreterSubsystem):
CompanionTagRouter.register_dynamic_tag(
    "TREINAR",
    Callable(MlBrain, "train_classifier"),
    "Treina o classificador com features → label",
    "SemanticInterpreterSubsystem",
    true
)
```

**O hub de oráculos** é um padrão especializado: subsistemas-oráculo registram-se no `SemanticInterpreterSubsystem` via `register_oracle(node)`. Na hora de interpretar uma fala, o `try_oracle()` consulta cada oráculo ANTES do scoring semântico. Se o oráculo responde `{}`, não é a sua vez; se responde com conteúdo, toma prioridade.

**Oráculos registados (confirmados):**
- `MlBrain` → instinto preditivo
- `RavenSensorySystem` → percepção do vazio
- `StateOracleSubsystem` → estado atual
- `IdentityOracleSubsystem` → identidade
- `CapabilitiesOracleSubsystem` → capacidades

---

## 6. DIVISÃO DE RESPONSABILIDADES — ONDE HÁ SOBREPOSIÇÃO

| Par | Sobreposição potencial | Resolução |
|------|-----------------------|-----------|
| `SemanticInterpreterSubsystem` vs `SimpleDecisionTree` | Ambos fazem classificação | SIT é a camada de INTERPRETAÇÃO (linguagem → tag); SDT é a CAMADA DE PREDIÇÃO (features → label) |
| `MlBrain` vs `RoutinePredictorSubsystem` | Ambos usam k-NN | MlBrain = classificação geral de intenção; RPS = rotinas temporais específicas |
| `PeleVivaSubsystem` vs `IntimateInteractionSubsystem` | **NÃO DISTINGUIDO** | Requer curadoria dedicada — ver `corpo_moc.md` |
| `DesejoVivoSubsystem` vs `IntimateInteractionSubsystem` | **NÃO DISTINGUIDO** | Requer curadoria dedicada — ver `corpo_moc.md` |
| `CompanionLocomotion` vs `OverworldMonolitico` | Overworld usa locomoção | Overworld = gestão de área; Locomotion = física de movimento |
| `SceneChoreographerSubsystem` vs `DualActorChoreographerSubsystem` | Coreografia de cena vs dual-ator | Dual é especializado para interação com o jogador; Scene é genérico |
| `MirrorStudioSubsystem` vs `GuardaRoupaSubsystem` | Ambos usam wardrobe | MirrorStudio = estúdio espelho; GuardaRoupa = gestão de roupas |

---

## 7. INFRAESTRUTURA COMPARTILHADA

| Recurso | Onde definido | Usado por |
|---------|--------------|-----------|
| `CompanionSessionLog` | `scripts/core/CompanionSessionLog.gd` | Todos os subsistemas (via `log_info`, `log_warn`, `log_error`) |
| `CompanionAnimationCatalog` | `scripts/core/CompanionAnimationCatalog.gd` | Locomotion, Physiology, SceneChoreographer, GuardRoupa |
| `CompanionAssetCatalog` | `scripts/core/CompanionAssetCatalog.gd` | ModelManager, Wardrobe, ClothingSystem |
| `CompanionConfig` | `scripts/core/companion_config.tres` | Todos os subsistemas via CompanionManager |
| `AudioContextBank` | `scripts/core/AudioContextBank.gd` + `.tres` | AudioAtmosphereSubsystem, VoiceBankSubsystem |
| `CompanionWorkspace` | `scripts/core/CompanionWorkspace.gd` | Ferramentas de escrita/leitura em runtime |
| `AssociativeMemoryIndex` | `scripts/core/AssociativeMemoryIndex.gd` | RavenMindContext, EstanteDoSaberSubsystem |

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_mente_mapa|o Mapa Mental]] (visão global).
* Relaciona com [[vocab_verbos_adjetivos_conceitos_moc|o Vocabulário]] (verbos e ações que os subsistemas executam).
* **Pending:** verificar e integrar cada subsistema órfão listado em §4, cruzar com [[corpo_moc|o MOC do Corpo]] (diferenciação PeleViva / IntimateInteraction / DesejoVivo).
* Relaciona com [[cascata_ia_moc|a Cascata de IA]] (os provedores que alimentam o kernel quando os subsistemas precisam de inferência).
