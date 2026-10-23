# Plano: Navegação do Companion — Desvio de Obstáculos + Pathfinding no Overworld

> 📦 **ARQUIVADO** em `concluidos/` (Set/2026) — **CONCLUÍDO & OPERACIONAL** — ver `README.md` em `01-planos/`

**Status:** ✅ CONCLUÍDO & OPERACIONAL · **Data:** Set 2026 · **Escopo:** CompanionEntity (desvio 3D + A* fallback) + NavMesh no overworld (OverworldNavManager) + DoorInteractor (portas dinâmicas)

## Progresso

| Fase | Descrição | Status |
|---|---|---|
| 1A | Helpers de raycast no CompanionEntity (`_has_obstacle_ahead`, `_get_avoidance_dir`, `_has_ground_ahead`, `_snap_to_floor`) | ✅ Concluído |
| 1B | Desvio aplicado em follow/GOTO/FETCH + STUCK detector (teleporte > 0.5s) | ✅ Concluído |
| 1C | Vácuo de drops e sensor de ombros em 3 alturas (0.35m, 0.9m, 1.4m humanoide / 0.1m, 0.35m corvo) | ✅ Concluído |
| 2A | `NavigationRegion3D` gerenciada por `OverworldNavManager.gd` na raiz do `cenario.tscn` | ✅ Concluído |
| 2B | Varredura e bake assíncrono em runtime (`root_node = current_scene`) incluindo móveis da `Main.tscn` + cache em `user://overworld_navmesh_v7.res` | ✅ Concluído |
| 2C | Componente `DoorInteractor.gd` para detecção por proximidade (2.4m) e abertura automática de portas dinâmicas (`request_npc_open`) | ✅ Concluído |
| 3 | Companion no `NavigationAgent3D` (pathfinding real com duplo fallback: A* direto via RID + desvio físico e stuck escape) | ✅ Concluído |

---

## 1. Visão Geral da Arquitetura de Navegação

A navegação da Companion no overworld de *Whisper of Ink* combina quatro camadas complementares de controle e locomoção física:

1. **Camada Global (Pathfinding 3D - NavigationServer3D & NavigationRegion3D):**
   - Gerenciada pelo `OverworldNavManager.gd`, anexado ao nó `cenario/NavigationRegion3D`.
   - Gera um `NavigationMesh` que varre toda a árvore da cena ativa (`get_tree().current_scene`), fatiando tanto as paredes de `cenario.tscn` quanto os móveis interativos (`moveis_interacao`, `mesinha`, `radio`, `altar`, etc.) de `Main.tscn`.
   - Utiliza cache persistente em `user://overworld_navmesh_v7.res` para carregamento instantâneo (0ms) a partir da segunda execução.

2. **Camada Intermediária (Interação com Portas - DoorInteractor):**
   - Implementada como nó componente modular `DoorInteractor.gd` (`CharacterBody3D/DoorInteractor`).
   - Monitora portas dinâmicas (grupo `"door_dynamic"`) em um raio omnidirecional de 2.4 metros.
   - Solicita abertura automática via `door.request_npc_open(_owner_body)` e desativa instantaneamente o colisor físico da porta no primeiro frame de movimento, evitando que NPCs fiquem travados no batente.

3. **Camada de Resiliência de Malha (Fallback A* Direto via Server RID):**
   - Se o `NavigationAgent3D` reportar que concluiu o caminho (`is_navigation_finished() == true`), mas a entidade ainda estiver a mais de 1 metro do alvo seguro, o código consulta diretamente o mapa A* do servidor via `NavigationServer3D.map_get_path(map_rid, global_position, safe_target, true)`.

4. **Camada Local (Desvio Reativo e Sensores Físicos):**
   - Raycasts com máscara `Constants.MASK_MONSTER` (WORLD|DOOR) em `CompanionEntity.gd`.
   - Varredura de ombros adaptativa:
     - **Forma Humanoide:** 3 alturas (`y = 0.35m`, `y = 0.9m`, `y = 1.4m`) com raio de `±0.48m`.
     - **Forma Nativa / Corvo:** 2 alturas (`y = 0.1m`, `y = 0.35m`) com raio de `±0.24m`.
   - Fallback gracioso em cascata: `NavigationAgent3D` → A* Direto de Servidor → Desvio Físico de Obstáculos (`_steer_towards`) → Teleporte de Segurança (`_try_stuck_teleport` após 0.5s preso).

---

## 2. Detalhamento dos Componentes

### 2.1 `OverworldNavManager.gd` (`scripts/navigation/OverworldNavManager.gd`)
* **Herança:** `NavigationRegion3D`
* **Localização na Cena:** `res://WHISPER-GODOT/scenes/world/cenario.tscn` (nó `NavigationRegion3D`)
* **Propriedades Principais:**
  - `auto_bake_on_ready = true`
  - `use_cache = true` (`CACHE_PATH = "user://overworld_navmesh_v7.res"`)
  - `geometry_collision_mask = 1` (LAYER_WORLD)
  - `geometry_parsed_geometry_type = PARSED_GEOMETRY_STATIC_COLLIDERS` (captura precisa das caixas e malhas colidentes de todos os móveis)
  - `cell_size = 0.25m`, `cell_height = 0.25m` (sincronizados explicitamente com `NavigationServer3D.map_set_cell_size` do mapa 3D)
  - `agent_radius = 0.55m` (colchão métrico de segurança dimensionado para a escala 2.4 da Companion)
  - `agent_height = 2.2m`, `agent_max_climb = 0.4m`, `agent_max_slope = 45.0°`
* **Estratégia de Varredura:**
  - Em vez de ler apenas `get_parent()` (o que ignoraria nós fora de `cenario.tscn`), ele busca `get_tree().current_scene`. Assim, todos os grupos de `Main.tscn` (`moveis_interacao`, `decoracao`, `colisao`) são contabilizados e recortados da malha navegável.

### 2.2 `DoorInteractor.gd` (`scripts/navigation/DoorInteractor.gd`)
* **Herança:** `Node` (Componente plugável para qualquer `CharacterBody3D`, como Companion e Mordecai)
* **Parâmetros:**
  - `detection_radius: float = 2.4` (metros)
  - `check_interval: float = 0.15` (segundos)
  - `door_wait_time: float = 0.35` (pausa suave para permitir a rotação inicial do batente)
* **Lógica de Detecção Robusta:**
  - Supera a particularidade de rotação dos modelos FBX importados (onde `rotation.y` contém offset `+ PI` e `-basis.z` aponta para trás).
  - Mede a distância vetorial 2D no plano XZ em relação ao pivô da porta (`DoorMesh/DoorPivot`).
  - Se a distância for `<= 2.4m`, calcula o produto escalar entre o vetor de velocidade (`velocity`) e a direção para a porta (`dir_to_door`). Se `dot > -0.2` (não está andando de costas) ou se `dist < 1.4m` (proximidade imediata), invoca `door.request_npc_open(_owner_body)`.
  - Reseta `_stuck_frames` na entidade para evitar que o agente tente se teletransportar enquanto a porta está se abrindo.

### 2.3 `Door.gd` — Suporte a NPCs
* **Método Adicionado:** `request_npc_open(requester: Node) -> bool`
* **Comportamento:**
  - Permite abertura instantânea caso `can_open == true` e a porta não esteja em transição.
  - Chama imediatamente `_update_door_collision_state()` ao iniciar a interpolação com `Tween`, desligando os colisores das camadas físicas 1 e 2 no milissegundo zero, eliminando o atrito físico que travava a cápsula de colisão da Companion.
  - Correção de compatibilidade: conversão de `requester.name` (`StringName`) para `str(requester.name)` (`String`), eliminando avisos `INCOMPATIBLE_TERNARY`.

### 2.4 Sensores e Desvio Físico em `CompanionEntity.gd`
* **Varredura de Ombros Adaptativa:**
  - Ao verificar obstáculos (`_has_obstacle_ahead`), o sistema dispara raios para o centro (`y = 0.9m`), para os pés/bancadas baixas (`y = 0.35m`) e para prateleiras/tórax (`y = 1.4m`), além de deslocamentos laterais em `±0.48m` (largura de ombros humana). Em modelos nativos como o Corvo (`_is_native_anim_model`), ajusta para `[0.1m, 0.35m]` e largura `0.24m`.
* **Navegação com `NavigationAgent3D` e Duplo Fallback:**
  - Criado e configurado no `_ready()` (`path_desired_distance = 0.5m`, `target_desired_distance = 0.4m`, `radius = 0.55m`).
  - Atualização de destino periódica (0.3s) com amortecimento para poupar ciclos do `NavigationServer3D`.
  - Cascata de fallback:
    1. Se `is_navigation_finished()` for true mas distância > 1.0m, consulta `NavigationServer3D.map_get_path()`.
    2. Se a malha estiver inacessível, recorre imediatamente aos raios físicos (`_steer_towards`).
    3. Se permanecer bloqueado por mais de 0.5s (`_stuck_frames > 30`), ativa `_try_stuck_teleport()`.

---

## 3. Roteiro de Verificação & Resultados dos Testes

| Cenário de Teste | Comportamento Esperado | Resultado |
| :--- | :--- | :--- |
| **Seguir Elias contornando a mesa da sala** | Não atravessar a mesa; calcular curva suave ao redor da colisão estática. | ✅ Validado |
| **Navegar até o Depósito (`GOTO` / `deposito`)** | Sair da sala principal, desviar da mesinha central e seguir até o marcador. | ✅ Validado |
| **Passagem pela Porta do Quarto/Despensa** | Detectar porta a 2.4m, abrir automaticamente, esperar 0.35s e passar sem colidir. | ✅ Validado |
| **Transporte de Props (`vassoura_coletavel`)** | Pegar objeto, associar à mão, navegar desviando de móveis e depositar no chão do depósito. | ✅ Validado |
| **Inicialização e Recarga de Cena** | Carregar NavMesh do arquivo `user://overworld_navmesh_v7.res` em 0ms sem engasgo de FPS. | ✅ Validado |

---

## 4. Manutenção e Boas Práticas

1. **Alteração de Móveis na `Main.tscn`:** Se novos móveis forem adicionados ou movidos em `Main.tscn`, basta excluir o arquivo de cache `user://overworld_navmesh_v7.res` ou chamar `OverworldNavManager.start_async_bake(true)` para que a malha seja recalculada e salva automaticamente.
2. **Novos NPCs com Navegação:** Qualquer NPC que utilize `CharacterBody3D` pode ser equipado com o componente `DoorInteractor` adicionando uma instância como filha do nó raiz do NPC.