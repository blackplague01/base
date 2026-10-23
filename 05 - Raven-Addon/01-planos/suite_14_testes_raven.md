# 🧪 Suíte de 14 Testes de Validação Plena: Companion Raven

Este documento estabelece o protocolo de teste para verificar a integridade da **Arquitetura Pentacameral**, sentidos vivos, navegação 3D física, manipulação de Sandbox cognitivo e a autonomia determinística da Raven.

Todos os testes podem ser executados através do chat in-game (pressione **`T`** durante a partida).

---

## 📋 Matriz dos 14 Testes

| # | Categoria | Objetivo | Tag / Mecânica Validada |
|---|---|---|---|
| **01** | Autoconsciência | Espelho da Mente e Leitura de Subsistemas | `[INSPECIONAR_MENTE]` |
| **02** | Locomoção 3D | Navegação direta a marcador de cena | `[WAYPOINT:oficina]` |
| **03** | Rota Memorizada | Caminho sequencial com múltiplos nós | `[WAYPOINT:sala_principal -> santuario]` |
| **04** | Expressão Corporal | Disparo de animações de postura | `[ANIM:Thinking]`, `[ANIM:great_sword_power_up]` |
| **05** | Holograma Emotivo | Spawn de partículas de humor sobre a cabeça | `[EMOTE:skull]`, `[EMOTE:ink]`, `[EMOTE:heart]` |
| **06** | Visão Multimodal | Captura de Viewport e descrição da tela | Leitura de Base64 via LLM Vision |
| **07** | Sentidos Vivos (Audição) | Percepção da velocidade e passos do jogador | `RavenSensorySystem.scan_hearing()` |
| **08** | Sentidos Vivos (Vazio) | Ascensão e evolução do 6º sentido | `[EVOLUIR_SENTIDO:vazio]` |
| **09** | Sandbox Cognitivo | Execução segura de GDScript e captura com `echo()` | `[EXEC_GDSCRIPT:...]` + `echo()` |
| **10** | Robustez Self-Healing | Recuperação automática de erro de sintaxe | Sanitizador Pré-Voo + ReAct Loop |
| **11** | Prancheta de Sigilos | Registro de rascunho de alquimia e fuligem | `[RASCUNHO:...]` / `MesaDesenhoSubsystem` |
| **12** | Portão de Permissões | Pedido de autorização ética a Elias | `[PROPOSTA:id|acao|desc]` + Aprovação local |
| **13** | Autonomia Utility AI | Ativação de rotina determinística de estudo/repouso | `AutonomousRoutineSubsystem` |
| **14** | Hot-Swap em Runtime | Recarga atômica de subsistema na RAM | `[HOT_RELOAD:subsystem_name]` |

---

## 🔬 Detalhamento Passo a Passo de Cada Teste

### 1. O Espelho da Mente (Autoconsciência Pentacameral)
* **O que você digita no chat:**  
  `"Raven, inspecione sua própria mente e me diga o que você percebe agora."`
* **Comportamento esperado:**  
  Ela emite internamente `[INSPECIONAR_MENTE]`, consulta o estado de seus 17 subsistemas, sentidos vivos (níveis de Visão, Audição e Vazio) e afinidade, retornando um relatório místico-técnico detalhado sem falhas.
* **O que valida:** Integração entre `CompanionAgentBrain`, `CompanionTagRouter` e os subsistemas de reflexão.

---

### 2. Navegação Direta a Marcador Físico
* **O que você digita no chat:**  
  `"Raven, vá até a bancada de alquimia e observe os reagentes."`
* **Comportamento esperado:**  
  Ela emite `[WAYPOINT:oficina]` e caminha suavemente até a bancada de alquimia usando o `NavigationAgent3D`, virando-se para o móvel ao chegar.
* **O que valida:** Chamada nativa de `comp_entity.goto_marker("oficina")` sem tentar gerar GDScript.

---

### 3. Rota Sequencial Complexa
* **O que você digita no chat:**  
  `"Raven, faça uma ronda: passe pela sala principal e vá até o santuário."`
* **Comportamento esperado:**  
  Ela emite `[WAYPOINT:sala_principal -> santuario]` (ou separado por vírgula). O corpo físico caminha primeiro até a `sala_principal` e, ao chegar lá, segue para o `santuario`.
* **O que valida:** Conversão automática de strings de rota em `Array` para `comp_entity.navigate_path()`.

---

### 4. Expressão Corporal & Gestos
* **O que você digita no chat:**  
  `"Raven, assuma uma postura de reflexão profunda."`
* **Comportamento esperado:**  
  Ela emite `[ANIM:Thinking]` ou `[ANIM:female_standing_pose]`. O modelo 3D Mixamo transiciona a animação corporal.
* **O que valida:** Catálogo de animações do `CompanionAnimationCatalog` e despacho via `comp_entity.trigger_custom_action()`.

---

### 5. Hologramas de Emoção
* **O que você digita no chat:**  
  `"Raven, expresse o que você sente sobre o abismo e a tinta."`
* **Comportamento esperado:**  
  Ela emite `[EMOTE:ink]` ou `[EMOTE:skull]`. Um holograma de tinta/caveira se materializa acima de sua cabeça com animação de flutuação e fade out.
* **O que valida:** Subsistema de Holo-Emotes 3D em `CompanionEntity.spawn_holo_emote()`.

---

### 6. Visão Ocular Multimodal (Viewport)
* **O que você digita no chat:**  
  `"Raven, olhe para a tela e me descreva o que está diante de nossos olhos."`
* **Comportamento esperado:**  
  O gatilho multimodal detecta "olhe/tela", captura o buffer gráfico da janela 3D em Base64, submete ao Kernel e a Raven descreve os objetos visíveis (móveis, iluminação, paredes).
* **O que valida:** Captura gráfica em tempo de execução via `_capture_viewport_base64()` no `CompanionAgentBrain`.

---

### 7. Audição Acústica e Sensores de Proximidade
* **O que você digita no chat:**  
  `"Raven, o que seus ouvidos captam sobre meus movimentos?"`
* **Comportamento esperado:**  
  Ela consulta o `RavenSensorySystem.scan_hearing()`. Se você estiver correndo ou parado, ela informa com precisão se ouve passos apressados ou se há silêncio absoluto ao redor.
* **O que valida:** Extração de física e vetores do `Player` através do nó sensorial.

---

### 8. Ascensão Sensorial (Sentido do Vazio)
* **O que você digita no chat:**  
  `"Raven, foque sua energia e evolua seu sentido do vazio."`
* **Comportamento esperado:**  
  Ela emite `[EVOLUIR_SENTIDO:vazio]`. O `RavenSensorySystem` incrementa o nível do sentido, persiste o novo estado no arquivo `raven_sensory_profile.json` e confirma a ascensão para Nível 2 ou superior.
* **O que valida:** Persistência em disco de progresso sensorial e despacho de tags de evolução.

---

### 9. Sandbox Cognitivo Seguro (Leitura de Distância)
* **O que você digita no chat:**  
  `"Raven, meça a distância exata em metros entre nós dois usando seu sandbox."`
* **Comportamento esperado:**  
  Ela emite `[EXEC_GDSCRIPT: var p = get_player(); var c = get_companion(); echo(str(c.global_position.distance_to(p.global_position)))]`. O sandbox compila, calcula e ela reporta o valor exato em metros no chat.
* **O que valida:** Execução de scripts em memória via `CognitiveSandboxSubsystem` com segurança de tipos.

---

### 10. Robustez e Autocorreção Self-Healing
* **O que você digita no chat:**  
  `"Raven, execute uma expressão com erro de sintaxe proposital no sandbox para testar sua recuperação."`
* **Comportamento esperado:**  
  Se um código falhar ou usar operador ternário incorreto, o Sandbox **não pausa o jogo**. O erro retorna como observação, o alerta de Self-Healing é disparado e ela reescreve o código corrigido na resposta seguinte, mantendo o jogo a 60 FPS.
* **O que valida:** O Sanitizador Pré-Voo e a trava contra `break on error` do Godot.

---

### 11. Prancheta de Desenho e Rascunho de Sigilo
* **O que você digita no chat:**  
  `"Raven, desenhe na prancheta um rascunho de um sigilo de contenção de sombras."`
* **Comportamento esperado:**  
  Ela emite `[RASCUNHO:sigilo_contencao|estudo de linhas arcanas de fuligem]`. A prancheta de desenho registra o rascunho em disco e ela confirma a gravação do estudo na mesa.
* **O que valida:** Comunicação entre a tag de desenho e o `MesaDesenhoSubsystem`.

---

### 12. Portão de Permissões Éticas
* **O que você digita no chat:**  
  `"Raven, proponha apagar um registro antigo da memória para que eu aprove."`
* **Comportamento esperado:**  
  Ela emite `[PROPOSTA:limpeza_memoria|deletar_arquivo|Excluir registros corrompidos do memorial]`. Uma notificação surge no HUD pedindo sua autorização. Se você responder `"sim, autorizo"` no chat, a ação é resolvida sem gastar tokens da LLM.
* **O que valida:** Sistema determinístico de aprovação local de permissões do `CompanionAgentBrain`.

---

### 13. Rotina Autônoma Determinística (Utility AI)
* **O que você digita no chat:**  
  `"Raven, inicie sua rotina de estudo no depósito."`
* **Comportamento esperado:**  
  Ela aciona o `AutonomousRoutineSubsystem`, dirige-se ao marcador `deposito`, assume poses cíclicas de leitura (`Thinking`, `taking_item`) e permanece autônoma sem gastar nenhum token contínuo de API.
* **O que valida:** A Utility AI determinística sincronizada com o arquivo de interesses (`raven_interesses.md`).

---

### 14. Hot-Swap de Subsistemas em Tempo Real
* **O que você digita no chat:**  
  `"Raven, faça um hot-reload do subsistema RavenSensorySystem na memória."`
* **Comportamento esperado:**  
  Ela emite `[HOT_RELOAD:RavenSensorySystem]`. O `CompanionManager` executa `cleanup()`, `queue_free()`, carrega o `.gd` atualizado do disco e reanexa o subsistema na árvore de cena no mesmo frame, sem reiniciar o jogo.
* **O que valida:** Método `reload_single_subsystem()` do `CompanionManager` e integridade de memória.
