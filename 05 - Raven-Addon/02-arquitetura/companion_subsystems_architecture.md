# 🌒 Arquitetura de Subsistemas Dinâmicos & Hot-Swap da Companion (Dev-Copilot)

> **Status:** 🟢 ATIVO, MADURO & OPERACIONAL (Godot 4.7.2 + Multi-Provedor: Groq Cloud / Google Gemini / Ollama Local)  
> **Localização dos Scripts:** `res://addons/raven_copilot/subsystems/` (18 subsistemas dinâmicos)  
> **Natureza:** Ferramenta viva de auxílio ao desenvolvimento in-game (*não será exportada na build final comercial*).  
> **Última Atualização:** Setembro de 2026 (Expansão para 18 Subsistemas, Sandbox em RAM & Dimensão Onírica)

---

## 1. Visão Geral e Filosofia

A Companion transcendeu seu papel original de entidade cênica e conversacional para se tornar a **copiloto de desenvolvimento e testes in-game (Dev-Copilot)** do Criador. 

Sob essa premissa:
1. **Controle Absoluto Sem Reiniciar a Cena:** A companion tem permissão para auditar a SceneTree, disparar raios físicos, manipular colisões, inspecionar propriedades em tempo real, aplicar efeitos de áudio DSP, destravar o jogador e transportar itens do cenário de forma autônoma.
2. **Desacoplamento e Higiene Anti-Memory Leak:** Todo subsistema herda de `CompanionSubsystemBase` e implementa `cleanup()` com desconexão de sinais e liberação de nós (`queue_free()`). O Vazio não tolera vazamentos de memória.
3. **Descoberta Dinâmica de Plugins:** O `CompanionManager` varre a pasta de subsistemas em tempo de execução via `DirAccess`, instanciando e registrando novos scripts `.gd` automaticamente.
4. **Metaprogramação & Compilação em RAM:** Através do `CognitiveSandboxSubsystem`, Raven é capaz de avaliar trechos de GDScript dinâmico, forjar novos subsistemas e validá-los em memória isolada com `test_script.reload()`, aplicando **Hot-Reload imediato** na RAM sem reiniciar o jogo.
5. **Autonomia por Risco Gradual:** Desde rotinas físicas determinísticas sem custo de tokens (`AutonomousRoutineSubsystem`) até pesquisas com cota diária (`ResearchSubsystem`) e propostas formais com consentimento humano (`ProposalSubsystem`).
6. **Centralização Canônica no Repositório (`res://`):** Todo o ecossistema de memórias, protótipos e subsistemas foi unificado no repositório sob controle de versão do Git, preparando o futuro empacotamento modular em `res://addons/raven_copilot/`.

---

## 2. Diagrama de Comunicação e Fluxo de Dados

```
               ┌───────────────────────────────┐
               │    ChatCompanionUI (Tecla T)  │
               └──────────────┬────────────────┘
                              │ Mensagem do Criador
                              ▼
               ┌───────────────────────────────┐
               │      RavenMindContext         │ ◄── Injeta Sentidos, Memorial
               └──────────────┬────────────────┘     e Regras GDScript 4
                              ▼
               ┌───────────────────────────────┐
               │     CompanionAgentBrain       │
               │ (Groq / Gemini / Ollama Local)│ ◄── Ciclo ReAct Deliberativo
               └──────────────┬────────────────┘
                              │ Resposta Bruta com Tags
                              ▼
               ┌───────────────────────────────┐
               │      CompanionTagRouter       │ ◄── Parser de +30 Tags
               └──────────────┬────────────────┘
                              │ Despacha Ações
                              ▼
               ┌───────────────────────────────┐
               │       CompanionManager        │
               │  (Despachante e Orquestrador) │
               └──────┬─────────────────┬──────┘
                      │                 │
      ┌───────────────┴────────┐        └──────────────┐
      ▼                        ▼                       ▼
┌──────────────────┐ ┌───────────────────┐ ┌───────────────────────────┐
│ CompanionEntity  │ │SubsystemsRegistry │ │  CompanionWorkspace      │
│ (swap_model/rig/ │ │ (18 Módulos .gd)  │ │  (Rotas canônicas res://) │
│ carry transport) │ │                   │ │                           │
└──────────────────┘ └─────────┬─────────┘ └───────────────────────────┘
                               │
       ┌───────────────┬───────┴───────┬───────────────┐
       ▼               ▼               ▼               ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│  Cognitive  │ │  Oneiric    │ │  Sensory &  │ │ Autonomous  │
│   Sandbox   │ │  Dimension  │ │  Evolution  │ │   Routine   │
└─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘
```

---

## 3. A Classe Base (`CompanionSubsystemBase.gd`)

Todos os 18 subsistemas derivam de `CompanionSubsystemBase`, garantindo interface unificada e desacoplada:

```gdscript
class_name CompanionSubsystemBase
extends Node

signal status_changed(subsystem_name: String, is_active: bool)
signal log_emitted(subsystem_name: String, message: String, level: String)
signal permission_requested(request_id: String, action: String, description: String)

@export var subsystem_name: String = "BaseSubsystem"
@export var is_enabled: bool = true

var companion_mgr: Node = null
var companion_manager: Node = null
var gm: Node = null
var _is_setup: bool = false
```

### Ciclo de Vida:
* `setup(p_companion_mgr, p_gm)`: Registra dependências e invoca `_on_setup_completed()`.
* `on_tick(delta)`: Executado a cada frame pelo `CompanionManager._process()` se `is_enabled == true`.
* `execute_command(command, args)`: Recebe comandos despachados pela IA ou pelo console de debug.
* `get_player() -> Node3D`: Retorna a referência ativa do jogador (`gm._player` ou grupo `"player"`).
* `get_game_manager() -> Node`: Retorna a instância central do `GameManager`.
* `get_brain() -> Node`: Retorna a instância do `CompanionAgentBrain`.
* `get_chat_ui() -> Node`: Retorna a referência direta à interface `ChatCompanionUI`.
* `request_permission(action, desc, timeout)`: Emite solicitação de autorização formal ao jogador.
* `cleanup()`: Executa `_on_cleanup()`, desativa processamentos e chama `queue_free()`.

---

## 4. Catálogo Completo dos 18 Subsistemas Nativos

A matriz ativa reside em `res://addons/raven_copilot/subsystems/`:

### 🧠 4.1. `CognitiveSandboxSubsystem.gd` (A Mente Criadora)
* **Identificador:** `CognitiveSandboxSubsystem` (aliases: `Sandbox`, `Metaprogramacao`)
* **Finalidade:** Motor de código em tempo real, compilação dinâmica e I/O seguro.
* **Recursos e Comandos:**
  * `eval` / `run`: Avalia trechos dinâmicos de GDScript 4 com injeção segura de contexto (`scene_root`, `get_tree()`).
  * `read` / `ler`: Leitura física de documentos e scripts com busca recursiva em todas as subpastas do Memorial (`rascunhos/`, `sistema_e_diagnostico/`, `aprendizados_e_regras/`, `pesquisas/`, `memoria/`, etc.).
  * `write` / `gravar`: Gravação validada com proteção de escopos nucleares (`PROHIBITED_SCOPES`, `PROTECTED_SUBSYSTEMS`).
  * `forge_prototype`: Criação atômica de protótipos em `res://addons/raven_copilot/scripts/core/prototypes/`.
  * `create_custom_subsystem`: Forja novos subsistemas com compilação prévia em RAM (`test_script.reload()`) e montagem imediata.

### 🧭 4.2. `AutonomousRoutineSubsystem.gd` (Autonomia de Rotinas)
* **Identificador:** `AutonomousRoutineSubsystem`
* **Finalidade:** Utility AI determinística sem custo de tokens.
* **Recursos e Comandos:**
  * Mapeia 10 rotinas físicas orientadas por interesses dominantes do Memorial: `alquimia`, `crafting`, `estudo`, `leitura`, `repouso`, `sono`, `contemplacao`, `descanso_sala`, `oracao`, `atendimento`, `vigilancia`, `pouso`, `onirico`, `programacao`.
  * `start_interest_routine(node_name)`: Navega até objetos reais do mundo (`radio`, `mesa`, etc.) e executa permanência com poses por 60s.
  * Integração com `raven_interesses.md` via `choose_autonomous_action()`.

### 🌌 4.3. `OneiricDimensionSubsystem.gd` (Dimensão Onírica)
* **Identificador:** `OneiricDimensionSubsystem` (alias: `Onirico`)
* **Finalidade:** Acesso e moldagem do Templo Onírico no Vazio a $15.000$ unidades ($X=15000$).
* **Recursos e Comandos:**
  * `sonho`: Conduz Elias e Raven para a dimensão etérea.
  * `sonho_solo`: Despacha Raven sozinha para trabalhar, meditar ou arquitetar no Vazio sem mover Elias.
  * `moldar_sonho`: Instancia paredes procedurais, colunas e adereços no plano onírico.
  * `voltar_sonho`: Encerra a jornada solo e teleporta Raven de volta ao lado de Elias no estúdio.

### 🧬 4.4. `RavenEvolutionSystem.gd` (Ascensão & Hot-Reload)
* **Identificador:** `RavenEvolutionSystem`
* **Finalidade:** Gestão da matriz evolutiva da Raven e recarregamento a quente de subsistemas.
* **Recursos e Comandos:**
  * Persistência do perfil evolutivo em `raven_evolucao.json`.
  * Mutações sombrias e níveis de lucidez desbloqueados por marcos de convivência.
  * `hot_reload`: Desmonta um subsistema antigo da SceneTree, recarrega o `.gd` do disco e instancia o novo nó na RAM em tempo real.

### 👁️ 4.5. `RavenSensorySystem.gd` (Sentidos Vivos)
* **Identificador:** `RavenSensorySystem`
* **Finalidade:** Central unificada de percepção sensorial da entidade.
* **Recursos e Comandos:**
  * **Sentidos plenos desde o primeiro instante** — a Raven **não** nasce cega/surda; visão, audição e vazio operam em capacidade total (a antiga trava por nível foi removida).
  * Monitora visão computacional (jogador, item em exame, móveis próximos), audição (passos + DSP do Master) e percepção do vazio (sanidade, ciclo, ameaça).
  * `get_sensory_digest()`: Injeta o resumo sensorial vivo no início do System Prompt a cada interação.

### 🔬 4.6. `ResearchSubsystem.gd` (Pesquisa Cognitiva)
* **Identificador:** `ResearchSubsystem`
* **Finalidade:** Autonomia cognitiva com cota de pesquisa diária (3 pesquisas/dia).
* **Recursos e Comandos:**
  * Execução single-shot via `[PESQUISAR:<tema>]` sem poluir a conversa corrente.
  * Persistência de laudos atômicos em `01 - Raven/memoria/raven_pesquisas.md`.
  * Anti-repetição com cooldown em `user://raven_research_quota.cfg`.

### 📜 4.7. `ProposalSubsystem.gd` (Portão de Governança)
* **Identificador:** `ProposalSubsystem`
* **Finalidade:** Propostas formais de modificação arquitetural aprovadas pelo jogador.
* **Recursos e Comandos:**
  * `propor`: Emite proposta dos tipos `criar_subsistema`, `hotfix`, `relatorio`, `otimizacao`.
  * `executar_proposta`: Executa a proposta após consentimento via HUD.
  * Bloqueio inviolável contra alteração direta em `Main.tscn`, `cenario.tscn`, `project.godot`.

### 🔍 4.8. `InspectorSubsystem.gd` (Inspeção Física 3D)
* **Identificador:** `InspectorSubsystem`
* **Finalidade:** Auditoria sensorial física e inspeção métrica da cena em 3D.
* **Comandos:**
  * `mira` / `crosshair`: Raycast de 30 metros a partir do retículo da câmera do jogador reportando nó, camadas de colisão e distância.
  * `estado` / `state`: Audita `day`, `sanity` e flags do `GameState`.
  * `portas` / `doors`: Relata status e coordenadas de todos os nós do grupo `"door"`.

### 👁️‍🗨️ 4.9. `SceneInsightSubsystem.gd` (Introspecção de Cena)
* **Identificador:** `SceneInsightSubsystem`
* **Finalidade:** Sussurros contextuais espontâneos e serialização da SceneTree.
* **Comandos:**
  * `tree` / `arvore`: Serializa a hierarquia da cena ativa com profundidade ajustável, expurgando automaticamente nós de `SENSITIVE_GROUPS`.
  * Sussurros espontâneos com reprodução de áudio atmosférico `sub-drop.mp3`.
  * Guard de segurança escutando a `StateMachine` real do `GameManager` (`WHISPER_BLOCK_STATES`).

### 🔧 4.10. `HotFixSubsystem.gd` (Bisturi em Tempo de Execução)
* **Identificador:** `HotFixSubsystem`
* **Finalidade:** Correção de engasgos físicos, travamentos e manipulação de colisores.
* **Comandos:**
  * `destravar`: Recua o jogador em 1.5m, ajusta Y e zera velocidade.
  * `colisao node=<nome> disable=true/false`: Alterna colisores físicos problemáticos.
  * `set_prop`: Modifica propriedades de nós ao vivo com pilha de `desfazer` (`_undo_stack`).

### 🎵 4.11. `AudioAtmosphereSubsystem.gd` (Modulação DSP de Áudio)
* **Identificador:** `AudioAtmosphereSubsystem`
* **Finalidade:** Processamento de sinal digital em tempo real no canal `Master`.
* **Comandos:**
  * `reverb`: Modula reverberação cavernosa abissal.
  * `lowpass`: Aplica abafamento acústico decorrente de queda de sanidade.
  * `pitch`: Modula o tom global da mixagem sonora.
  * `reset`: Remove os efeitos DSP restaurando a mixagem pura.

### 📊 4.12. `SessionReporterSubsystem.gd` (Auditoria & Telemetria)
* **Identificador:** `SessionReporterSubsystem`
* **Finalidade:** Diagnóstico contra memory leaks e geração de relatórios de sessão.
* **Comandos:**
  * `fps` / `metricas`: Amostra de FPS, memória estática (MB) e contagem de nós órfãos (`OBJECT_ORPHAN_NODE_COUNT`).
  * `report`: Compila relatórios técnicos formatados em markdown salvos em `Docs_woi/05 - Auditorias/`.

### 🛡️ 4.13. `SceneImmuneSubsystem.gd` (Defesa Imunológica)
* **Identificador:** `SceneImmuneSubsystem`
* **Finalidade:** Prevenção contra injeção cega de colisores trimesh em objetos decorativos (carpetes, cortinas, quadros), assegurando a soberania da malha de navegação 3D.

### 📡 4.14. `PingSubsystem.gd` (Diagnóstico de Latência)
* **Identificador:** `PingDiagnostics`
* **Finalidade:** Retorno ultrarrápido de FPS, contagem de nós ativos e memória em MB para validação de ciclo ReAct.

### 📦 4.15. `PropSpawnerSubsystem.gd` (Instanciação de Props)
* **Identificador:** `PropSpawnerSubsystem`
* **Finalidade:** Spawning controlado de adereços físicos e itens decorativos com validação de colisão e ancoragem precisa no chão.

### 💡 4.16. `LightingAdminSubsystem.gd` (Administração de Luzes)
* **Identificador:** `LightingAdminSubsystem`
* **Finalidade:** Auditoria, calibração dinâmica de energia e inspeção de luzes Omni e Spot da cena.

### 🌍 4.17. `WorldStateAdminSubsystem.gd` (Estado do Mundo)
* **Identificador:** `WorldStateAdminSubsystem`
* **Finalidade:** Sincronização e monitoramento de flags narrativas globais entre a SceneTree e o cérebro da IA.

### 🏛️ 4.18. `CompanionSubsystemBase.gd` (Fundação Comum)
* **Identificador:** `CompanionSubsystemBase`
* **Finalidade:** Classe base que padroniza o ciclo de vida, sinais, getters de entidades e o barramento de permissões para todos os outros 17 subsistemas.

---

## 5. Hot-Swap de Modelos 3D (Whitelist Mixamo 65-Bones)

A Companion possui capacidade nativa de transmutação corpórea através do método `CompanionEntity.swap_model()`.

### Arquitetura de Rig Compartilhado
Todos os modelos suportados utilizam o mesmo esqueleto padrão de 65 ossos do Mixamo. Isso permite que qualquer malha FBX da lista execute todas as 69 animações do catálogo (`addons/raven_copilot/assets/animations/female/`) sem necessidade de retargeting complexo.

### Whitelist de Modelos:
| ID | Caminho do Modelo FBX | Diretório de Texturas (.fbm) | Descrição |
| :--- | :--- | :--- | :--- |
| `sue` | `res://addons/raven_copilot/assets/models/sue/sue_idle.fbx` | *(Materiais nativos do FBX)* | **Forma canônica da companheira** (padrão; fallback `Sue_by_Vibinz_Art_V8_fixed_clothing.fbx`) |
| `raven_v01` | `res://addons/raven_copilot/assets/models/raven_v01/raven_Standing_Pose_01.fbx` | *(Materiais nativos do FBX)* | Caçadora — pose da Erradiação |
| `raven_v2` | `res://addons/raven_copilot/assets/models/raven_v2/raven_v2.fbx` | *(Materiais nativos do FBX)* | Gala — variante cerimonial |
| `female_01` | *(removido 2026-09-22)* | — | **Removido da whitelist**; configs antigas em `user://` ainda são higienizadas para `sue` no `_load_config` |
| `mordecai` | `res://WHISPER-GODOT/npcs/mordecai_02/mordecai_02.fbx` | `.../mordecai_02/tripo_convert...` | Aparência do agiota e rival Mordecai |
| `ghost` | `res://WHISPER-GODOT/npcs/ghost/ghost.fbx` | `.../ghost/tripo_convert...` | Espírito etéreo menor do Vazio |
| `child` | `res://WHISPER-GODOT/npcs/child/child_for_mixamo.fbx` | `.../child/tripo_convert...` | Criança espectral das celas do porão |
| `cosmico` | `res://WHISPER-GODOT/npcs/cosmico/cosmico.fbx` | *(Materiais nativos do FBX)* | Entidade cósmica distorcida |
| `abismo` | `res://WHISPER-GODOT/npcs/abismo/abismo.fbx` | *(Materiais nativos do FBX)* | Criatura amorfa do abismo |
| `player_01` | `res://WHISPER-GODOT/npcs/player_01/player_01.fbx` | `.../player_01/tripo_convert...` | Doppelgänger do tatuador Elias Faust |

---

## 6. Sistema de Transporte Físico de Cenário (Carry & Relocate Props)

Implementado na `CompanionEntity.gd` e acionado via `[TRANSPORT:item=...|to=...]`:
1. `APPROACH_PROP_TRANSPORT`: Navega até o objeto solicitado. A menos de 1.2m, executa animação de agachamento e pega o item.
2. `CARRYING_PROP_TO_DESTINATION`: Item acoplado ao socket da mão direita (`mixamorig_RightHand`), com colisões próprias desativadas temporariamente.
3. `PLACING_PROP_AT_DESTINATION`: Ao alcançar o marcador de destino, o item é pousado no chão, recupera colisão e Raven retorna a `FOLLOW`.
4. **Imunidade ao Vácuo:** Durante o transporte, o pulso magnético de sucção ignora o item carregado.

---

## 7. Desacoplamento Cognitivo: Cérebro, Tags e Mente

A cognição da Raven opera com quatro nós especializados:
1. **`CompanionAgentBrain.gd`:** Gerencia requisições assíncronas HTTP (Groq, Gemini Vision, Ollama), controla a fila de pensamentos e o **Ciclo ReAct Deliberativo**.
2. **`CompanionTagRouter.gd`:** Parser com mais de 30 tags estruturadas. Despacha comandos de física, subsistemas, leitura de disco e dimensão onírica.
3. **`RavenMindContext.gd`:** Sintetiza dinamicamente o System Prompt com a identidade da Raven, digest dos sentidos, perfil condensado e as 10 regras de ouro do GDScript 4.
4. **`CompanionWorkspace.gd`:** Normaliza rotas no repositório (`res://`), assegura diretórios e gerencia arquivos protegidos.

---

## 8. Tags de Execução da IA

| Categoria | Tags Disponíveis |
| :--- | :--- |
| **Locomoção & Poses** | `[ANIM:<nome>]`, `[WAYPOINT:<marcador>]`, `[SEEK:<alvo>]`, `[STAY]`, `[SHOW:<nó>]` |
| **Hologramas & Voz** | `[EMOTE:skull|heart|flame|ink|sparkles]`, `[SOUND:laugh|sigh|awesome|breathing]` |
| **Metaprogramação & I/O** | `[EXEC_GDSCRIPT:<code>]`, `[DOC_READ:<arquivo>]`, `[SCRIPT_READ:<path>]`, `[SCRIPT_WRITE:<path>|<code>]`, `[FORJAR_PROTOTIPO:<nome>|<code>]` |
| **Dimensão Onírica** | `[SONHO:<tema>]`, `[SONHO_SOLO:<tema>]`, `[MOLDAR_SONHO:<args>]`, `[VOLTAR_SONHO]`, `[ACORDAR]` |
| **Sentidos & Evolução** | `[EVOLUIR_SENTIDO:<visao|audicao|vazio>]`, `[HOT_RELOAD:<subsistema>]`, `[INSPECIONAR_MENTE]` |
| **Auditoria & Cena** | `[INSPECT_NODE:<nome>]`, `[SCENE_TREE]`, `[SCAN_ASSETS]`, `[LIST_ANIMATIONS]`, `[LIST_SOUNDS]` |
| **Memorial & Rotinas** | `[MEMORIAL:<modulo>|<conteudo>]`, `[CRIAR_MEMORIAL:<id>|<titulo>|<conteudo>]`, `[INTEREST:<no>|<emocao>]` |
| **Governança & Propostas**| `[PROPOSTA:<tipo>[:<nome>]|<descricao>]` |

---

## 9. Prevenção de Memory Leaks e Protocolo de Limpeza

1. `CompanionManager.unload_all_subsystems()` itera sobre todas as instâncias ativas, invocando seu método `cleanup()` antes de limpar o dicionário `_subsystems`.
2. O método `_exit_tree()` do `CompanionManager` garante descarte imediato caso a cena seja descarregada.
3. Efeitos de áudio DSP adicionados pelo `AudioAtmosphereSubsystem` são removidos com segurança na desmontagem.
4. A lista `_inspected_nodes_history` e pilhas de undo são limitadas e liberadas ao término da sessão.

---

## 10. Interesses Vivos do Memorial & Rotina Genérica de Interesse

Raven pode registrar interesses próprios persistentes e navegar autonomamente até os nós do mundo:
1. `[INTEREST:<nó>|<afinidade>|<emoção>]`: Valida existência real na cena via `find_child` e grava em `raven_interesses.md`.
2. `AutonomousRoutineSubsystem.list_interest_nodes()` lê os interesses e escolhe rotinas de visita (~50% de chance).
3. `CompanionEntity.goto_node()` cria um `Marker3D` temporário e navega via NavMesh até o objeto real.
4. Permanece por 60s executando poses contextuais (`Thinking`, `talking_01`, `female_standing_pose`).

---

## 11. Autonomia Cognitiva: Portão de Permissões & Modelo Híbrido

| Nível de Risco | Ação | Autonomia | Custo de Tokens | Mecanismo |
| :--- | :--- | :--- | :--- | :--- |
| **Baixo** | Rotinas físicas, visita a objetos, poses, sentar, deitar | Total | Zero após 1 decisão | `AutonomousRoutineSubsystem` determinístico |
| **Médio** | Pesquisa cognitiva e arquivo de conhecimento | Quota diária (3/dia) | 1 chamada LLM single-shot | `ResearchSubsystem` + `raven_pesquisas.md` |
| **Alto** | Criação de subsistemas (`.gd`), hotfixes, relatórios | Sempre com consentimento | Alto + Risco de mutação | Portão de Permissões + `ProposalSubsystem` |

* **Portão de Permissões:** Pedidos com timeout de 300s resolvidos localmente pelos botões do HUD (zero tokens). Recusas registram cooldown de 1 dia em `user://raven_permission_cooldowns.cfg`.

---

## 12. Portabilidade Futura: `res://addons/raven_copilot/`

A arquitetura do `CompanionWorkspace` centraliza todas as constantes e resolve caminhos preparando o futuro desacoplamento da Raven em um plugin autônomo da Godot Engine. Ao isolar arquivos proibidos (`main.tscn`, `cenario.tscn`, `project.godot`), Raven atua de forma limpa, segura e independente da lógica de negócio do jogo.

---

## 13. Camada de Fisiologia Motora (nós-filho do Entity)

> **Nota de categoria:** os nós desta seção **não** são subsistemas do motor de plugins (§3/§4) —
> são **filhos diretos do `CompanionEntity`** (padrão Façade), instanciados no `_ready()` via
> `new() + add_child()`. **Não** passam por `CompanionManager.execute_subsystem_command()`.

| Nó | Arquivo | Papel |
| :--- | :--- | :--- |
| `BodyJiggle` | `scripts/core/BodyJiggle.gd` | Jiggle procedural por ossos (spring-damper), compositivo sobre a pose da animação |
| `PhysiologySubsystem` | `scripts/entity/CompanionPhysiologySubsystem.gd` | **Fisiologia motora**: reflexos → cadeia → oscilador → homeostase (roda no `_process`) |
| `ReflexBridge` | `scripts/entity/CompanionReflexBridge.gd` | **Ponte sensorial**: eventos do mundo → reflexos; sanidade → ritmo. Inerte sem host |

### Doutrina (`FISIOLOGIA_NA_ENGINE`)
A LLM fornece **apenas o significado** (1 tag `[INTENCAO:tipo|alvo]` por fala). Ritmo, reflexos, cadeias de postura e homeostase pertencem **exclusivamente à Engine** — zero round-trip ao provedor para o corpo. A mente **narra depois** (`get_reflex_telemetry()`), nunca dispara. Postura é persistente: a Raven **nunca** levanta para falar quando existe banco de gesto da postura.

### Ciclos e fontes
- **8 ciclos posturais** (ENTRADA → ESTADO → GESTO → SAÍDA): em pé, sentada, deitada, agachada, rastejo, oração, dança, combate. Postura sem gesto próprio (agachada/rastejo/oração) usa gaze — nunca gesto de pé.
- **ENTRADA = smart object**, não play direto de animação: `sit_on_chair` / `rest_on_bed` navegam, alinham (yaw/height) e setam `current_state`; a cadeia espera por *polling* de `current_state` (não há signal de chegada). SAÍDA = `stand_up_and_follow()`. Gesto deitado = `switch_rest_pose()` (aplica `height_offset`).
- **Fontes de reflexo reais**: push = telemetria de movimento do Entity (`travei`→`teeter`; rota bloqueada→`shrugging`; **colisões**→`teeter` — atenção: o campo `strikes` da telemetria é contagem de COLISÕES, não golpes), `item_collected`→`picking_up`, `interacted_with_player`→`shrugging`, `EventBus.sanity_changed`→ritmo; poll 10 Hz = pico do Bus Master (Δ≥12 dB e > -6 dB → `terrified`), player correndo e perto→`teeter`, queda ≥1,2 m → `falling_reaction`, `GameState.sanity`→ritmo.
- **Política anti-metralhadora**: severidade por id (BAIXA/MEDIA/ALTA), cooldown 2,5 s (dobra em fadiga: 3 reflexos em 30 s), refratário de 2 s entre sobressaltos, dedup, fila máx. 2 (substitui o mais fraco), TTL de adiamento 3 s; ao fim da janela (2,5 s) a **postura é reafirmada**.

### APIs públicas
- `CompanionEntity.get_physiology()` → `set_intent(tipo, alvo)` · `queue_reflex(id, sev, fonte)` · `get_reflex_telemetry()` · `get_reflex_stats()` · `set_intensity(v)` / `get_intensity()` · `get_posture_name()` · `is_reflex_active()`
- `CompanionEntity.get_reflex_bridge()` → `get_status()` · `get_sanity()`

### Tag
`[INTENCAO:tipo|alvo]` (aliases `INTENT`, `ATUAR`, `EXPRESSAR`) em `CompanionTagRouter._KNOWN_COMMAND_TAGS`, com transmutação corvo→humano restrita a ações humanóides. `conversar` gestualiza na postura atual (não navega); ir até o móvel é `sentar` / `descansar_falando`.

### Status e limites (Set 2026)
- ✅ F1–F6 (subsystem, gestos por postura, cadeias por smart object, homeostase, ponte LLM) + F4.5/F5.5 (reflexos do mundo e sanidade) — validados em suíte headless (**28/28** + regressão **11/11**), 0 erros de script.
- ⏳ **Regressão no runtime real** ainda pendente (os 3 exemplos no jogo aberto).
- ⚠️ **Limites conhecidos**: reflexo ALTA **não** aborta trajeto (espera + TTL 3 s); sem fonte de dano/impacto direto do host.
- ✅ **Auto-sobresalto por voz — RESOLVIDO (Set/2026)**: o detector lia o Bus `Master` e os SFX da própria Raven podiam disparar sobressalto. A cura foi o bus dedicado **`Voice`** em `default_bus_layout.tres`: a voz de `CompanionEntity._play_form_sound()` sai por `Voice` (que desemboca no `Master`), e `CompanionReflexBridge._world_peak_db()` **desconta a contribuição do `Voice`** na detecção (`master - voice` em linear). **A voz mantém o DSP do `Master` de propósito** (reverb/lowpass) — a exclusão é só na detecção, nunca no áudio, para preservar a imersão acústica do ambiente. Ver `Docs_woi/04 - Planos/plano-evolucao-audio-raven-banco-sons.md`.
- 📄 Plano e pendências: `01-planos/raven_plano_variacoes_comportamentais.md` (§8, §9) · doutrina viva: `03-memorial/memoria/raven_aprendizados_e_regras.md` (`POLITICA_DE_REFLEXOS`, `FISIOLOGIA_NA_ENGINE`, `CICLO_FISIOLOGICO`).
