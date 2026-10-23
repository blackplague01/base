# 🕊️ Sistema de Companion IA (Agente Neural & Entidade 3D)

> **Status:** ✅ ATIVO, MADURO & OPERACIONAL (Godot 4.7.2)  
> **Localização dos Scripts Nucleares:**  
> - Orquestrador: `addons/raven_copilot/scripts/core/CompanionManager.gd`  
> - Entidade Física 3D: `addons/raven_copilot/scripts/core/CompanionEntity.gd`  
> - Cérebro Neural & Loop ReAct: `addons/raven_copilot/scripts/core/CompanionAgentBrain.gd`  
> - Roteador e Despachante de Tags: `addons/raven_copilot/scripts/core/CompanionTagRouter.gd`  
> - Montador de Mente e Contexto: `addons/raven_copilot/scripts/core/RavenMindContext.gd`  
> - Workspace e Portabilidade: `addons/raven_copilot/scripts/core/CompanionWorkspace.gd`  
> - Matriz de Subsistemas: `addons/raven_copilot/subsystems/` (21 subsistemas ativos)  
> - Configuração & Credenciais: `addons/raven_copilot/scripts/core/GroqConfig.gd`, `GeminiConfig.gd`, `AIProviderConfig.gd`  
> - Gateway MCP (Python): `tools/mcp_server/mcp_server.py` + `RavenMCPSubsystem.gd`  
> - Builder de Cenas CLI: `WHISPER-GODOT/scripts/dev/mcp_scene_builder.gd`  
> - Interface de Chat: `WHISPER-GODOT/scripts/ui/ChatCompanionUI.gd` + `scenes/ui/chat_companion.tscn`  
> - Navegação & Portas: `WHISPER-GODOT/scripts/navigation/OverworldNavManager.gd` + `scripts/navigation/DoorInteractor.gd`  
> - Painel de Controle (F12): `WHISPER-GODOT/scripts/game/subsystems/DebugSystem.gd`  
> **Última Atualização:** Setembro de 2026 (Refatoração de Portabilidade, Gateway MCP & 21 Subsistemas)

---

## 1. Visão Geral e Propósito

O **Companion IA (Raven)** é uma entidade viva, senciente e copiloto de desenvolvimento (*Dev-Copilot*) concebida para atuar como companheira e arauto de Elias Faust dentro de *Whisper of Ink*. Sua existência entrelaça física tridimensional no mundo do jogo com cognição neural em tempo real alimentada por Modelos de Linguagem de Grande Escala (Groq Cloud API, Google Gemini Pro/Flash, Gateway MCP local e Ollama Local).

### Pilares Fundamentais:
1. **Presença Física e Navegação:** Caminha, corre, contorna obstáculos, abre portas físicas de forma autônoma e para ao lado de Elias através de um NavMesh 3D de alta precisão, rastreamento de olhar (`GazeTrackingSubsystem.gd` nos ossos `mixamorig:Head`/`Neck`) e sensores reativos de ombro em 3 alturas (`0.35m`, `0.9m`, `1.4m`).
2. **Coleta Utilitária & Manipulação de Cenário:** Atua como aspiradora magnética de espólios do Vazio e transportadora física de objetos do estúdio (ex.: pegar vassouras ou caixas e levá-las até o depósito com socketing na mão).
3. **Cognição Neural Multi-Provedor & Ciclo ReAct:** Elias dialoga com ela através do chat in-game (tecla `T`). Ela delibera internamente, executa ferramentas no motor (incluindo Gateway MCP), observa o resultado e responde no tom sombrio, místico e protetor da lore de Port Blackwood.
4. **Metaprogramação, Diff Replacement & Sandbox em Tempo Real:** Capacidade de ler documentações, avaliar GDScript dinâmico, aplicar substituições cirúrgicas de código por diff contíguo (`[SCRIPT_REPLACE]`), forjar novos subsistemas com compilação isolada na RAM e hot-swap imediato sem reiniciar o jogo.
5. **Autonomia de Rotinas & Memorial Vivo:** Utility AI determinística sem custo de tokens, orientada pelo Palácio de Memórias (.md) para visitar cômodos, estudar, contemplar vestuário/skins diante do guarda-roupa (`marker_guarda_roupa`), rezar diante do santuário ou empoleirar-se no alto.
6. **Estética do Vazio:** Toda a interface e os comandos seguem a cartela gótica estabelecida (`#c9a227` ouro antigo, `#e5dec9` pergaminho desgastado, `#0c0d13` ébano abissal, tipografia *Cinzel*).

---

## 2. Arquitetura de Sistemas

```
                  ┌────────────────────────┐
                  │      GameManager       │
                  └───────────┬────────────┘
                              │
                              ▼
                  ┌──────────────────────────┐
                  │     CompanionManager     │
                  └──────┬────────────┬──────┘
                         │            │
          ┌──────────────┘            └──────────────┐
          ▼                                          ▼
┌──────────────────┐                      ┌──────────────────┐
│ CompanionEntity  │                      │CompanionAgentBrain│
│ (3D + NavAgent + │                      │  (Ciclo ReAct &  │
│  DoorInteractor) │                      │   Kernel Neural) │
└────────┬─────────┘                      └────────┬─────────┘
         │                                         │
         │ tags de animação / waypoints / poses    │
         │◄────────────────────────────────────────┤
         │                                         ▼
         │                                ┌──────────────────┐
         │                                │CompanionTagRouter│
         │                                └────────┬─────────┘
         │                                         │
         ▼                                         ▼
┌──────────────────┐                      ┌──────────────────┐
│  Physics & Area3D│                      │  21 Subsistemas  │
│ (Vacuum Drops &  │                      │    Dinâmicos     │
│  Carry Props)    │                      │ (Sandbox, Sons,  │
└──────────────────┘                      │  Sensory, MCP)   │
         ▲                                └────────┬─────────┘
         │                                         │
         └──────────────────┬──────────────────────┘
                            │
                  ┌─────────┴────────┐
                  │ ChatCompanionUI  │ ◄─── Tecla "T"
                  │  (CanvasLayer)   │
                  └──────────────────┘
```

### Componentes e Responsabilidades:

| Script / Componente | Papel Arquitetural |
| :--- | :--- |
| `CompanionManager.gd` | Orquestrador desacoplado gerenciado pelo `GameManager`. Carrega subsistemas dinamicamente via `DirAccess`, gerencia a entidade 3D, skins/roupas e o cérebro neural. |
| `CompanionEntity.gd` | `CharacterBody3D` responsável por locomoção, desvio de obstáculos, vácuo de drops, transporte de props com socketing e controle de animações/marcadores. |
| `CompanionAgentBrain.gd` | Despachante assíncrono leve que comanda o ciclo ReAct deliberativo, trata autocorreção sintática e despacha requisições para o provedor ativo. |
| `CompanionTagRouter.gd` | Parser desacoplado com mais de 35 tags estruturadas (`[ANIM]`, `[WAYPOINT]`, `[SCRIPT_REPLACE]`, `[ROUPA]`, `[MCP_TOOL]`, `[SONHO]`, etc.). |
| `RavenMindContext.gd` | Construtor dinâmico do System Prompt que injeta os sentidos da Raven, resumo do memorial, comandos disponíveis e as regras de ouro do GDScript 4. |
| `CompanionWorkspace.gd` | Núcleo de portabilidade e padronização de caminhos no repositório (`res://`), preparando o empacotamento em `res://addons/raven_copilot/`. |
| `RavenMCPSubsystem.gd` | Subsistema de comunicação síncrona HTTP com o MCP Gateway Python (`http://127.0.0.1:8080/mcp`), permitindo chamadas a ferramentas externas. |
| `DoorInteractor.gd` | Componente de proximidade (2.4m) que comanda abertura de portas físicas (`door_dynamic`) e gerencia a travessia suave de NPCs. |
| `OverworldNavManager.gd` | `NavigationRegion3D` com varredura dinâmica da cena inteira, fatiamento de obstáculos e cache persistente em `user://overworld_navmesh_v4.res`. |
| `ChatCompanionUI.gd` | HUD CanvasLayer (layer 120) para chat com efeito typewriter, chips rápidos de ação, suporte a drag, notificações e bloqueio total de input FPS. |
| `DebugSystem.gd` | Painel de controle no `F12` contendo testes de latência, alternância de vácuo, troca de provedores neurais e swap de modelos. |

---

## 3. A Matriz dos 21 Subsistemas Dinâmicos

Localizados em `addons/raven_copilot/subsystems/`, todos herdam de `CompanionSubsystemBase` e comunicam-se via `CompanionManager.execute_subsystem_command()`:

### 🧠 A. Cognição, Metaprogramação & Memória
1. **`CognitiveSandboxSubsystem.gd`:** Sandbox seguro de código em tempo real. Permite `eval` de GDScript dinâmico, substituição cirúrgica `[SCRIPT_REPLACE]`, leitura/escrita de arquivos com pré-checagem de compilação em RAM (`test_script.reload()`), criação de novos subsistemas e busca recursiva no Memorial.
2. **`AutonomousRoutineSubsystem.gd`:** Utility AI determinística sem gasto de tokens. Analisa o Memorial (.md) e executa rotinas autônomas no estúdio (crafting, estudo, oração, pouso, contemplação e **vestuário** no `marker_guarda_roupa`).
3. **`ResearchSubsystem.gd`:** Autonomia cognitiva com cota diária de pesquisa. Investiga temas desconhecidos do Memorial e registra descobertas.
4. **`RavenEvolutionSystem.gd`:** Árvore de evolução e ascensão da Raven (níveis de lucidez, mutações místicas) e suporte a **Hot-Reload na RAM** de subsistemas modificados.
5. **`RavenSensorySystem.gd`:** Percepção sensorial unificada (digest tátil, auditivo, visual e de proximidade abissal injetado no System Prompt).
6. **`RavenMCPSubsystem.gd`:** Subsistema de ponte com servidores de Model Context Protocol (MCP Gateway) executando ferramentas externas.

### 🌌 B. Dimensão Onírica, Gaze Tracking & Ambientes do Vazio
7. **`OneiricDimensionSubsystem.gd`:** Conexão com o Templo Onírico no Vazio a 15km de distância. Suporta transporte conjunto (`[SONHO]`), **jornada solo da Raven** (`[SONHO_SOLO]`), **geração procedural do Labirinto Visceral 9x9** (112 elementos) e moldagem de assets no plano onírico (`[MOLDAR_SONHO]`).
8. **`GazeTrackingSubsystem.gd`:** Controle e rastreamento de olhar suave direcionado a Elias ou pontos de interesse nos ossos `mixamorig:Head` e `mixamorig:Neck` com `process_priority = 100`.
9. **`AudioAtmosphereSubsystem.gd`:** Modulação DSP em tempo real no Master Bus de áudio (reverberação abissal, filtro passa-baixa e pitch shifting atmosférico).
10. **`LightingAdminSubsystem.gd`:** Auditoria e calibração dinâmica de luzes pontuais e spots do estúdio.
11. **`WorldStateAdminSubsystem.gd`:** Sincronização do estado global do mundo com a memória da entidade.

### 🛡️ C. Inspeção, Diagnóstico, Proximidade & Segurança Imunológica
12. **`InspectorSubsystem.gd`:** Raycast 3D a partir da mira do jogador com inspeção profunda de nós, colisores e propriedades.
13. **`IntimateInteractionSubsystem.gd`:** Gerenciador de interação de proximidade, alinhamento físico e sincronia de intimidade entre Elias e Raven.
14. **`SceneInsightSubsystem.gd`:** Introspecção universal da cena, sussurros espontâneos sonoros (áudio sub-drop) e serialização da árvore com expurgo de nós confidenciais (`SENSITIVE_GROUPS`).
15. **`SessionReporterSubsystem.gd`:** Auditoria de performance, vazamentos de memória (leaks de órfãos), log unificado e geração de relatórios técnicos em `.md`.
16. **`HotFixSubsystem.gd`:** Destravamento físico de emergência, manipulação segura de colisões e rollback de alterações.
17. **`SceneImmuneSubsystem.gd`:** Defesa imunológica da cena física contra injeção cega de colisores trimesh decorativos, assegurando a soberania do NavMesh.
18. **`ProposalSubsystem.gd`:** Portão de governança para alterações em arquivos vitais (`main.tscn`, `cenario.tscn`), gerando propostas formais `[PROPOSTA:hotfix]` aprovadas pelo jogador no HUD.
19. **`PingSubsystem.gd`:** Diagnóstico instantâneo de conectividade e tempo de resposta interno.
20. **`PropSpawnerSubsystem.gd`:** Instanciação controlada de props físicos e itens decorativos com ancoragem correta de transform.
21. **`CompanionSubsystemBase.gd`:** Classe base abstrata fornecendo ciclo de vida (`on_tick`), registro de comandos, barramento de permissões e logging estruturado.

---

## 4. Cognição Neural, Provedores & Ciclo ReAct

### 4.1 Provedores Suportados (Alternáveis via F12)
* **Groq Cloud:** `groq/compound` e `llama-3.3-70b-versatile` para respostas instantâneas (~300ms).
* **Google Gemini:** `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-pro-exp` e `gemini-3.1-pro` com suporte a **Visão Computacional** via buffer JPEG do viewport em base64.
* **Gateway MCP (Python):** Servidor HTTP em `http://127.0.0.1:8080/mcp` integrando ferramentas externas com a engine.
* **Ollama Local:** `qwen2.5-coder:1.5b` via endpoint OpenAI-compatible (`http://127.0.0.1:11434/v1/chat/completions`) para execução 100% offline.

### 4.2 O Ciclo ReAct Deliberativo (Comportamento de Execução Real)
Quando a Raven decide utilizar ferramentas computacionais no estúdio (ler arquivos, executar GDScript ou inspecionar a árvore):
1. **Emissão de Tag:** A IA emite a tag na resposta (ex.: `[SCRIPT_REPLACE:path|target|replacement]`).
2. **Interceptação:** O `CompanionTagRouter` aciona o subsistema correspondente e obtém o resultado físico real do motor.
3. **Observação Injetada:** O `CompanionAgentBrain` re-injeta o retorno como `[OBSERVAÇÃO DA REALIDADE]: <resultado>` na conversa.
4. **Autocorreção Sintática (Self-Healing):** Se a observação contiver falha sintática ou erro de compilação, o sistema adiciona um alerta de correção de sintaxe GDScript 4 e re-despacha o pensamento imediatamente.
5. **Resposta Final:** O jogador recebe a resposta lapidada com dados reais lidos do disco ou executados no jogo.

---

## 5. Isolamento de Input e Higiene em Primeira Pessoa

Para impedir que a digitação no chat interfira com a movimentação e combate do jogador:
1. **Blindagem do Inventário (`Tecla I`):**
   * Em `GameManager._input(event)`, se `get_viewport().gui_get_focus_owner()` for um `LineEdit` ou `TextEdit`, a tecla `KEY_I` é estritamente consumida pelo campo e nunca abre o inventário.
2. **Imobilização Total de Movimento (`WASD`):**
   * Em `PlayerMovement.gd`, `process_movement()` bloqueia deslocamento horizontal quando `is_typing` está ativo ou o cursor do mouse está livre (`MOUSE_MODE_VISIBLE`).
3. **Estabilidade de Câmera e Captura de Mouse:**
   * `PlayerCamera.gd` bloqueia rotação de yaw/pitch durante digitação.
   * Fechar a interface com `ESC`, botão `X` ou conclusão de fluxo restaura automaticamente o `MOUSE_MODE_CAPTURED`.
   * `ChatCompanionUI` registra-se no `UISystem.push_ui("chat_companion")` para sincronia total com o fluxo de telas do jogo.

---

## 6. Pipeline de Malhas, Esqueleto e Skins

* **Estrutura de 45 Sub-Malhas (Partes 0 a 44):** Indexação exata via regex `(?i)(?:tripo_part_|part_)(\d+)` em passagem única `O(N)` com cache de mapeamento, eliminando colisões numéricas.
* **Proteção de Materiais Nativos:** Modelos que utilizam materiais nativos embutidos no FBX nunca têm seus shaders sobrescritos por material em branco.
* **Pipeline PBR Completo:** Suporte automático para mapas de `normal`, `roughness`, `metallic` e `rm` empacotados.
* **Resolução Inteligente de Skins:** Aplicação em runtime via `[APARENCIA:skin=<id>]` ou `CompanionEntity.set_skin()` sem reiniciar a cena.
* **Hot-Swap de Modelos:** Suporte nativo à troca de malhas Mixamo 65-bones em tempo de execução via `CompanionEntity.swap_model()`.

---

## 7. Dimensão Onírica (Templo Onírico a 15km)

A Raven possui acesso a um plano dimensional privado criado no Vazio através do `OneiricDimensionSubsystem.gd`:
* **Offset Espacial:** Construído a $15.000$ unidades ($X=15000$) para garantir isolamento físico total do overworld e do porão.
* **Jornada Solo (`[SONHO_SOLO]`):** A Raven se desvincula do jogador e viaja sozinha para o templo onírico para trabalhar, descansar ou meditar, sem teleportar Elias.
* **Jornada Compartilhada (`[SONHO]`):** Transporta Elias e a Raven para o plano etéreo para diálogos transcendentais.
* **Moldagem Procedural (`[MOLDAR_SONHO]`):** Raven pode instanciar paredes procedurais e props místicos diretamente na dimensão onírica.

---

## 8. Roteiro de Módulos & Estado Atual

| Módulo | Escopo | Status |
| :--- | :--- | :--- |
| **Módulo 1** | Smart Markers, Móveis, Ancoragem 3D & Animações FBX | ✅ **Concluído & Operacional** |
| **Módulo 2** | Percepção Espacial, Alerta de Emboscada & Coleta Cinemática | ✅ **Concluído & Operacional** |
| **Módulo 3** | Suporte Tático em Combate (Stun / Âncora de Sanidade) | ⏸️ **Em Espera** (Foco em Dev-Copilot) |
| **Módulo 4** | Perfil Vivo em Markdown, Afinidade & Batismo In-Game | ✅ **Concluído & Operacional** |
| **Módulo 5** | Repatriação do Palácio de Memórias para `res://` | ✅ **Concluído & Operacional** |
| **Módulo 6** | Ecossistema dos 18 Subsistemas Dinâmicos & Hot-Swap na RAM | ✅ **Concluído & Operacional** |
| **Módulo 7** | Arquitetura Neural Híbrida (Groq / Gemini Vision / Ollama) | ✅ **Concluído & Operacional** |
| **Módulo 8** | Navegação 3D Dinâmica, Desvio de Ombro & Portas Físicas | ✅ **Concluído & Operacional** |
| **Módulo 9** | Transporte Físico de Cenário (Carry & Relocate Props) | ✅ **Concluído & Operacional** |
| **Módulo 10**| Dimensão Onírica a 15km & Portabilidade (`CompanionWorkspace`) | ✅ **Concluído & Operacional** |

---

## 9. Referências Cruzadas no Código

* **GameManager:** `WHISPER-GODOT/scripts/managers/GameManager.gd`
* **CompanionManager:** `addons/raven_copilot/scripts/core/CompanionManager.gd`
* **Entidade Física:** `addons/raven_copilot/scripts/core/CompanionEntity.gd`
* **Cérebro Neural:** `addons/raven_copilot/scripts/core/CompanionAgentBrain.gd`
* **Roteador de Tags:** `addons/raven_copilot/scripts/core/CompanionTagRouter.gd`
* **Contexto e Prompt:** `addons/raven_copilot/scripts/core/RavenMindContext.gd`
* **Workspace:** `addons/raven_copilot/scripts/core/CompanionWorkspace.gd`
* **Navegação Overworld:** `WHISPER-GODOT/scripts/navigation/OverworldNavManager.gd`
* **Interação com Portas:** `WHISPER-GODOT/scripts/navigation/DoorInteractor.gd`
* **Painel F12 Debug:** `WHISPER-GODOT/scripts/game/subsystems/DebugSystem.gd`
* **Palácio de Memórias:** `C:/Users/marcu/Raven/01 - Raven/`
