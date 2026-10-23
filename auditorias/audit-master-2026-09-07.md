# Audit Master — 07 Set 2026

> **Escopo**: Varredura completa do projeto WHISPER-GODOT (292 scripts .gd)
> **Foco**: Gargalos, memory leaks, dead code, redundâncias, race conditions, violações de encapsulamento
> **Total de issues**: ~120 individuais em 27 categorias

---

## Índice

1. [Resumo Executivo](#resumo-executivo)
2. [P1 — Crítico](#p1--crítico)
3. [P2 — Alto](#p2--alto)
4. [P3 — Médio](#p3--médio)
5. [P4 — Baixo / Tech Debt](#p4--baixo--tech-debt)
6. [Ações Recomendadas (por prioridade)](#ações-recomendadas)
7. [Checklist de Correção](#checklist-de-correção)

---

## Resumo Executivo

| Severidade | Categorias | Issues | Impacto |
|------------|-----------|--------|---------|
| 🔴 P1 Crítico | 4 | ~15 | Perda de dados do jogador, memory leaks ativos, corrupção de save |
| 🟠 P2 Alto | 7 | ~30 | Dead code massivo (~1800 linhas), overhead por frame, acoplamento grave |
| 🟡 P3 Médio | 10 | ~45 | Race conditions, redundâncias arquiteturais, VRAM leaks |
| 🔵 P4 Baixo | 6 | ~30 | Tech debt, dead code menor, polling redundante |
| **Total** | **27** | **~120** | — |

### Top 10 Ações de Maior Impacto

| # | Ação | Esforço | Impacto |
|---|------|---------|---------|
| 1 | Fix SaveData.gd — adicionar 7 campos faltantes | 1h | Salva progresso do jogador |
| 2 | Fix PlayerCombat blood tweens — store e kill | 30min | Elimina acumulação de orfãos |
| 3 | Fix InteractionHub early-returns — add _remove_last_inspected_item | 30min | Elimina leaks de itens no porão |
| 4 | Delete GameStateManager.gd (74 linhas mortas) | 5min | Remove duplicata |
| 5 | Delete WorkbenchManager.gd + WorkbenchUI.tscn (1100 linhas mortas) | 10min | Remove 3ª implementação do workbench |
| 6 | Cache node lookups em Player._ready | 1h | Elimina O(depth) por frame |
| 7 | Cache SigilData em DoorSystem.setup() | 15min | Elimina load().new() per call |
| 8 | Implement save backup (.res.tmp → rename) | 2h | Previne perda permanente |
| 9 | Refatorar Player subsystem writes → signals | 4h | Elimina bidirectional coupling |
| 10 | Matar call_deferred("transition_to") | 2h | Elimina transições unpredictáveis |

---

## P1 — Crítico

### 1. SaveData.gd — 7 campos do GameState NÃO serializados

**Arquivo**: `data/SaveData.gd:4-78`

Campos presentes em `GameStateSingleton.gd` mas **ausentes** em `SaveData.gd`:

| Campo | GameStateSingleton | Usado por | Efeito ao perder |
|-------|-------------------|-----------|------------------|
| `veilPoints` | :39 | EventManager.gd:306, TattooSimBuilder.gd, HorrorManager | Pontos de véu resetados |
| `completedArcs` | :40 | EventManager (`requiresArcCompleted`) | Arcos narrativos perdidos — events re-triggeram |
| `pending_deliveries` | :61 | Catalog/Shop | Compras da loja perdidas |
| `discovered_beasts` | :37 | Bestiary UI | Bestiário resetado |
| `unlockedRecipes` | :38 | WorkbenchSystem | **Receitas de alquimia completamente perdidas** |
| `god_mode` | :41 | Debug | Toggle anti-cheat reseta |
| `current_save_slot` | — | SaveManager | Slot de save perdido |

**Impacto**: Qualquer reload de save perde progresso significativo do jogador. Receitas de alquimia são o mais crítico — horas de gameplay perdidas.

**Fix**: Adicionar os 7 campos em `SaveData.gd` (both `to_game_state()` e `from_game_state()`).

---

### 2. Save sem proteção contra corrupção

**Arquivo**: `scripts/managers/SaveManager.gd`

| Issue | Linha | Descrição |
|-------|-------|-----------|
| Sem rollback no load | 25-35 | `apply_to()` é chamado direto no GameState **antes** de `sanitize_loaded_state`. Se sanitize falhar, estado fica parcialmente restaurado sem rollback |
| Sem backup no save | 8-19 | Escrita síncrona `ResourceSaver.save()` sem transaction guard. Se crash durante write, `.res` fica truncado — sem recovery |
| Sem proteção contra double-save | — | `DayManager.gd:50` + `PlaytestEndScreen.gd:280` podem chamar `save_game` quase simultâneos — race condition no GameState |

**Impacto**: Save corrompido = perda permanente de progresso.

**Fix**: Write para `.res.tmp` primeiro → `DirAccess.rename_absolute()` → rename para `.res` no sucesso. Adicionar mutex ou flag `_is_saving`.

---

### 3. PlayerCombat — Tweens de sangue nunca limpos

**Arquivo**: `scripts/player/PlayerCombat.gd:588-591`

`_spawn_melee_blood()` cria **12 tweens por hit** via `_player.create_tween()`. Tweens:
- Nunca são stored em variável
- Nunca são killed
- Cada tween segura referências a `MeshInstance3D` + `StandardMaterial3D` de `current_scene`
- Acumula orfãos a cada ataque melee

Também em `PlayerCombat.gd:630`: tween de morte na câmera, criado com `set_parallel(true)`, nunca stored.

**Impacto**: Memory leak progressivo durante combate. Tweens orfãos mantêm meshes vivas na GPU.

**Fix**: Armazenar tweens em `_active_blood_tweens: Array[Tween]` e kill no `_exit_tree()` ou no início de cada hit.

---

### 4. InteractionHub — Leak de itens no porão

**Arquivo**: `scripts/managers/InteractionHub.gd`

| Método | Linha | Bug |
|--------|-------|-----|
| `_collect_ink_from_hub()` | 164-168 | Early return quando `_game_state == null` **sem chamar** `_remove_last_inspected_item()` |
| `_collect_key_from_hub()` | 297-300 | Mesmo problema — early return sem cleanup |

`_collect_weapon_from_hub()` (105-106) é o único que **chama** `_remove_last_inspected_item()` mesmo no early return.

**Impacto**: Item fica preso no mundo, nunca é freed, nunca pode ser re-inspecionado. Leak cumulativo.

**Fix**: Mover `_remove_last_inspected_item()` para antes de todos os early returns, ou usar um `finally` pattern.

---

## P2 — Alto

### 5. GameManager — 15+ wrappers pass-through mortos

**Arquivo**: `scripts/managers/GameManager.gd`

Métodos que são 1-liner delegando para UISystem/DoorSystem sem lógica adicional:

| Método | Linha | Destino | Chamado externamente? |
|--------|-------|---------|----------------------|
| `close_everything()` | 553 | `UISystem.close_everything()` | ❌ Never |
| `_get_character_texture()` | 819 | `DoorSystem.get_character_texture()` | ❌ Never |
| `_spawn_physical_letter_for_day()` | 759 | `_mail_system` | ❌ Never |
| `_spawn_physical_letter_by_id()` | 763 | `_mail_system` | ❌ Never |
| `_fade_in_from_card_game()` | 742 | `_card_game_system` | ❌ Never |
| `_show_mordecai_return_narrative()` | 746 | `_card_game_system` | ❌ Never |
| `_finish_day2_transition()` | 1014 | `_client_flow_system` | ❌ Never |
| `open_shop()` | 497 | `pass` (corpo vazio) | ❌ Never (era CityMapUI) |
| `is_shop_available()` | 465 | — | ❌ Never (só em get_debug) |
| `get_debug_expediente_status()` | 468 | — | ❌ Never |
| `_teleport_player_to_bed()` | 877 | `_teleport_player_to_door_noite()` | ❌ Never |
| `is_notebook_open()` | 1130 | `_ui_system.is_inventory_open()` | ❌ Rare |

Também: `_close_all_ui()`, `_start_esc_sequence()`, `_complete_esc_sequence()`, `_toggle_inventory()`, `_is_any_ui_open()`, `is_shop_open()`, `is_crow_open()`, `_fechar_city_map()`, `_fechar_map_panel()`, `get_loading_overlay()` — todos são 1-liner wrappers sem valor.

**Impacto**: ~15 métodos mortos criam confusão sobre qual é a API canônica. Duplicam Interface.

**Fix**: Remover wrappers não-chamados. Manter apenas os usados como pontos de entrada pública (e.g. `_start_esc_sequence` é chamado por `_input`).

---

### 6. WorkbenchManager.gd — 1100 linhas mortas

**Arquivo**: `WorkbenchManager.gd` (root do WHISPER-GODOT)

Terceira implementação do workbench. Estendido como CanvasLayer, contém:
- Sistema de alquimia completo (slots, assembly, discoveries)
- Mixer tab completa (reimplementada)
- Inventory integrada

**Nunca instanciado**: `WorkbenchUI.tscn` não é referenciado por nenhum script ativo. O fluxo atual usa `WorkbenchWorldManager.gd` + `WorkbenchSystem.gd`.

Também instancia um **segundo MixerSystem** que roda paralelamente ao do path ativo.

**Impacto**: 1100 linhas de dead code. 1 MixerSystem extra em memória.

**Fix**: Deletar `WorkbenchManager.gd` e `WorkbenchUI.tscn`. Limpar referência em `core/Constants.gd:33`.

---

### 7. GameStateManager.gd — 74 linhas completamente mortas

**Arquivo**: `scripts/managers/GameStateManager.gd`

Duplicata exata de `core/GameStateSingleton.gd` (autoload). Nenhum `preload`, nenhuma instância, nenhuma referência encontrada em nenhum script.

**Impacto**: Confusão — dois "GameState" no projeto, um é o singleton real, outro é dead.

**Fix**: Deletar `GameStateManager.gd`.

---

### 8. Player Subsystems — Violações de encapsulamento

**Arquivos**: `scripts/player/Player*.gd`

#### PlayerCombat — 14+ writes diretos em props privadas do Player

| Propriedade | Escrita por | Linha |
|-------------|-------------|-------|
| `_player._hit_stun_timer` | PlayerCombat | :98, :289-290 |
| `_player._weapon` | PlayerCombat | :174, :219, :238 |
| `_player._is_dying` | PlayerCombat | :229-230, :620, :622 |
| `_player.is_point_click` | PlayerCombat | :243-244, :625-628 |
| `_player.combat_movement_allowed` | PlayerCombat | :296-297 |
| `_player.animation_system` | PlayerCombat | :304 |
| `_player.ik_system` | PlayerCombat | :176, :244 |
| `_player._camera` | PlayerCombat | :620 |

#### PlayerInteraction — Writes em camera_system

| Propriedade | Linha |
|-------------|-------|
| `_player.camera_system._camera_tween` | :32-34 |
| `_player.camera_system._is_focusing` | :39-40 |
| `_player._camera` | :44, :56-72, :100, :107, :117-129 |
| `_player._saved_camera_x_rot` | :147-151 |
| `_player._base_fov` | :159-163 |
| `_player.dolly_active` | :163 |

#### PlayerCamera — Writes no Player

| Propriedade | Linha |
|-------------|-------|
| `_player._saved_camera_x_rot` | :184-209 |
| `_player._saved_rotation` | :184-209 |
| `_player.is_point_click` | :184-209 |
| `_player._point_click_rotation` | :184-209 |

**Impacto**: Bidirectional state writes — PlayerCombat escreve em Player → Player lê → PlayerCombat lê de volta. Source of truth é ambíguo. Race conditions em timing de hit-stun.

**Fix**: Introduzir signals para comunicação cross-subsystem (ex: `combat_hit_stun_changed`, `camera_focus_started`, `point_click_toggled`).

---

### 9. Player — Process overhead todo frame

**Arquivo**: `Player.gd`

| Chamada | Linha | Frequência | Custo |
|---------|-------|------------|-------|
| `get_node_or_null("ModelPivot")` | 627 | **todo `_process`** | O(depth) tree traversal |
| `get_node_or_null("Camera3D/ViewModelLayer")` | 683 | **todo `_input`** | 2 lookups redundantes |
| `get_child(0)` no ViewModelLayer | 698 | **todo `_input`** | Chamada adicional |
| `get_parent().get_tree().find_child("GameManager")` | 725 | **todo `_physics_process`** | 3 traversals para debug flag |
| `is_any_ui_open()` (tree traversal) | 716 | **todo `_physics_process`** | Repetido em 3 subsistemas |
| `is_in_wake_sequence()` (tree traversal) | 608 | **todo `_physics_process`** | Repetido em 3 lugares |

**Impacto**: Dezenas de tree traversals por frame. Godot process é chamado a 60fps = ~3600 traversals/segundo desnecessários.

**Fix**: Cache todos os node refs em `_ready()` usando `_node_cache: Dictionary`. Substituir `get_node_or_null` por cache reads.

---

### 10. GameManager — _input() gargalo e duplicação de estado

**Arquivo**: `scripts/managers/GameManager.gd:565-652`

| Issue | Linha | Descrição |
|-------|-------|-----------|
| 87 linhas de _input() | 565-652 | 5 nested if-chains, múltiplos `event.keycode == KEY_*` |
| ESC redundante | 588 | `ui_cancel` + raw KEY_ESCAPE check (redundante, SceneSetup já mapeia) |
| KEY_I duplicado | 632, 639 | Dois branches que verificam `event.keycode == KEY_I` |
| State checks manuais | 590-636 | Verifica SLEEP_PROMPT, CARD_GAME, NARRATIVE_OVERLAY manualmente — duplica StateMachine routing |
| `_is_any_ui_open()` × 3 | 716 | Chamado em Player._physics_process, PlayerMovement, PlayerCamera — cada um re-computa independentemente |

**Impacto**: Todo input event no jogo passa por 87 linhas de if-chains. Se novo estado é adicionado, `_input()` precisa de update manual.

**Fix**: Extrair ESC/Inventory handling para UISystem. Usar StateMachine como router de input. Cache `is_any_ui_open()` em var.

---

### 11. StateMachine — Dead states e call_deferred overload

**Arquivo**: `scripts/systems/StateMachine.gd`

| Issue | Linha | Severidade |
|-------|-------|-----------|
| `PLAYTEST_END` nunca reachable | 179 | High — DayCycleSystem pula para IDLE |
| `WAKE_SEQUENCE` sem behavioral gating | 61 | Medium — label transitório sem uso |
| `call_deferred("transition_to", ...)` 22+ vezes | — | High — transições podem ser unpredictáveis |
| `_previous_state` só salva NARRATIVE_OVERLAY | 204 | Medium — restore pode cair no estado errado |

**Impacto**: `call_deferred` como fallback cria transições non-determinísticas se condições mudarem entre o call e a execução.

**Fix**: Remover `PLAYTEST_END`. Substituir `call_deferred` por guard + assert. Usar `restore_previous_state()` em mais transições.

---

### 12. UISystem — Acoplamento profundo com GameManager internals

**Arquivo**: `scripts/game/subsystems/UISystem.gd`

| Issue | Linha | Descrição |
|-------|-------|-----------|
| `_complete_current_event()` | 81 | UISystem chama diretamente no gm |
| `get_pending_actions()` | 87 | UISystem lê e executa actions do NarrativeSystem |
| `_deferred_post_day_actions` | 93-97 | UISystem lê/escreve Array no gm |
| `_pending_client_id/sigil_id` | 202-204 | UISystem escreve campos de client flow |
| `_event_transition_locked` | 257,261 | EventOrchestrator escreve flag que UISystem lê |
| `get_loading_overlay()` | 309-311 | 3 camadas: GM → UISystem → UIManager |

**Impacto**: UISystem é deeply coupled a 4+ sistemas internos. Mudanças em GameManager quebram UISystem silenciosamente.

**Fix**: Extrair acoplamento para signals. UISystem não deve escrever em `_pending_*` fields.

---

## P3 — Médio

### 13. NightPhaseSystem — Variables write-only

**Arquivo**: `scripts/game/subsystems/NightPhaseSystem.gd`

| Variável | Linha | Escrita | Lida? |
|----------|-------|---------|-------|
| `_resolved_returns` | :7, :31 | Inicializada e cleared | ❌ **Nunca lida** |
| `_resolved_monsters` | :8, :32, :386, :599, :604, :657, :789 | Escrita em 7 lugares | ❌ **Nunca lida para decisões** |
| `EventOrchestrator._pending_tattoo_deferred` | :12, :184, :188 | true/false | ❌ **Nunca lida** |

**Fix**: Remover variáveis write-only.

---

### 14. Narrative — Split 4-vias com timers duplicados

**Arquivos**: DialogueManager, NarrativeController, NarrativeSystem, NarrativeEngine

| Sistema | Timer | Intervalo | Sound tick |
|---------|-------|-----------|------------|
| DialogueManager | `_typewriter_timer` | 0.03s | %12 |
| NarrativeController | `_typewriter_timer` | 0.03s | %12 |
| NarrativeEngine | (flow state machine) | — | — |
| GameManager | overlay Panel | — | — |

Dois timers typewriter **idênticos** rodando em sistemas diferentes. NarrativeSystem decide qual usar.

**Fix**: Consolidar em um único timer. Usar DialogueManager como owner canônico do typewriter.

---

### 15. NightPhaseSystem ↔ DayCycleSystem — Coupling circular

| NightPhaseSystem faz | DayCycleSystem faz |
|---------------------|-------------------|
| Chama `gm._day_cycle_system._execute_get_up_animation()` (:161-162) | Lê `gm._night_phase_system._returns_exhausted` (:338) |
| — | Lê `gm._night_phase_system._is_night_active` (:342) |
| — | Chama `gm._night_phase_system._finish_night_phase()` (:355) |
| — | Lê `_pending_monster_ambush_exists()` (:358) |

**Impacto**: Bidirectional coupling via `gm.*` references. Qualquer mudança em um quebra o outro.

**Fix**: Extrair para signals: `night_phase_completed`, `wake_animation_requested`.

---

### 16. NightPhaseSystem — Race conditions em async

**Arquivo**: `scripts/game/subsystems/NightPhaseSystem.gd`

| Issue | Linha | Descrição |
|-------|-------|-----------|
| 6 sequential awaits em `on_night_phase_entered()` | 26-121 | Cada yield permite outro código rodar |
| Sem guard contra re-entrance | — | Se chamado 2x, reseta todo state in-progress |
| `_is_night_active` setado antes dos awaits | 41 | Outros sistemas podem ler estado parcial |
| `DayCycleSystem._confirm_sleep()` ~1.1s window | 328-358 | Player pode interagir durante await |

**Fix**: Adicionar guard `_is_entering_night` com semáforo. Usar `_previous_state` pattern ou mutex.

---

### 17. ThumbnailBaker — Cache de VRAM nunca liberado

**Arquivo**: `scripts/ui/inventory/ThumbnailBaker.gd`

| Issue | Linha | Descrição |
|-------|-------|-----------|
| `clear_all_cache()` nunca chamado | 31-42 | Cache cresce durante toda a sessão |
| `invalidate()` nunca chamado em consumo de item | — | Texturas one-shot persistem na VRAM |
| `_inflight` callbacks retêm refs | 60-64 | Se grid é rebuildado antes do bake completar, callbacks mantêm nodes vivos |

**Fix**: Chamar `invalidate()` quando item é consumido. Chamar `clear_all_cache()` na transição de cena.

---

### 18. Input.set_mouse_mode(CAPTURED) — 12+ locations

`Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)` aparece em:
- UISystem.gd:142
- DayCycleSystem.gd:467, :490
- NightPhaseSystem.gd:174
- CityMapUI.gd
- E mais ~8 locations

**Fix**: Centralizar em um helper `InputSystem.capture_mouse()`. Chamar no `transition_to(IDLE)`.

---

### 19. EventManager — Eventos re-firing após completion

**Arquivo**: `scripts/managers/EventManager.gd`

| Issue | Linha | Descrição |
|-------|-------|-----------|
| `push_triggered_event()` ignora `completedEvents` | 532 | Eventos completados podem re-firear |
| Double limit: `slice(0,3)` + `_events_consumed_today >= 3` | 104, 162 | Dois gates competindo |
| `trigger_event_by_id()` não respeita `_day_queue` | 519-530 | Pode renderizar 2 eventos simultâneos |

**Fix**: Adicionar check `completedEvents.has(eid)` em `push_triggered_event()`. Unificar limites.

---

### 20. MixerSystem — 3 construtores diferentes

| Local | Arquivo | Freed? |
|-------|---------|--------|
| `MixerUI.gd:setup()` | scripts/ui/MixerUI.gd:30-32 | ❌ Never |
| `WorkbenchManager.gd:_ready()` | WorkbenchManager.gd:46-47 | ❌ (dead file) |
| `WorkbenchSystem.gd` path | WorkbenchSystem.gd | ✅ Yes |

**Fix**: Unificar em um único MixerSystem. MixerUI deve receber referência, não instanciar.

---

### 21. GameManager — Flag-state anti-pattern

**Arquivo**: `scripts/managers/GameManager.gd:112-119`

| Flag | Escrita por | Lida por |
|------|-------------|----------|
| `_mordecai_ambush_active` | MordecaiAmbush.gd | GameManager._input |
| `_mordecai_choice_open` | MordecaiChoiceUI.gd | GameManager._input |
| `_event_transition_locked` | EventOrchestrator.gd | ClientFlowSystem.gd |
| `_deferred_post_day_actions` | UISystem.gd:93-97 | UISystem.gd (self) |
| `_deferred_narrative_text` | DayCycleSystem.gd:160,417 | DayCycleSystem.gd:408-410 |

**Impacto**: Booleans mutáveis toggled por scripts externos bypassam StateMachine. Sem transition guards.

**Fix**: Converter flags mais usadas em states do SM, ou usar signals para notificação.

---

### 22. DoorSystem.get_sigil_name() — Memory leak por load()

**Arquivo**: `scripts/game/subsystems/DoorSystem.gd:164-166`

```gdscript
# Chamado a cada invocação — load + new() sem cache
var sigil_data = load("res://WHISPER-GODOT/data/SigilData.gd").new()
return sigil_data.sigils.get(sigil_id, {}).get("nome", sigil_id)
```

Mesmo padrão em `NightPhaseSystem.gd:292,339` para `AmbushCinematic`.

**Fix**: Cache em `_ready()`: `var _sigil_data = preload("res://...SigilData.gd").new()`

---

### 23. PoraoManager — One-frame overlap

**Arquivo**: `Porao/PoraoManager.gd:109-112`

```gdscript
var instance = LAB_SCENE.instantiate()
root.add_child(instance)        # ← Frame aqui: porão em (0,0,0)
instance.global_position = Vector3(10000, 0, 0)  # ← Offset aplicado depois
```

**Impacto**: 1 frame com porão e overworld sobrepostos no mesmo espaço.

**Fix**: Setar position antes de `add_child()`, ou usar `call_deferred`.

---

## P4 — Baixo / Tech Debt

### 24. Player — Dead code acumulado

| Item | Arquivo:Linhas | Descrição |
|------|----------------|-----------|
| `_calibrate_camera_eye_height()` | Player.gd:594-595 | `pass` vazio, chamado via `call_deferred` |
| `stow_notebook()` | Player.gd:367-368 | Duplicata de `unequip_notebook()` :371 |
| `_resolve_bone_name()` | Player.gd:582-585 | Wrapper sem callers (animation_system expõe direto) |
| `_apply_player_textures()` | Player.gd:571-573 | Wrapper sem callers |
| `dolly_target`/`dolly_active` | Player.gd:165-166 | Vars sem backing store no PlayerCamera |
| `update_weapon_ik_targets()` | PlayerIKSystem.gd:41-43 | No-op `pass`, chamado de 3 lugares |
| `grip_params_from()` | PlayerIKSystem.gd:45-47 | Retorna hardcoded dict, sem callers |
| `total_damage_calc()` | PlayerCombat.gd:548-549 | `return base_dmg` (identity function) |
| `_on_weapon_fired()` | PlayerCombat.gd:552-554 | `pass` vazio |
| `cleanup()` | PlayerIKSystem.gd:70-71 | `pass` vazio, chamado mas não faz nada |

**Fix**: Remover todos.

---

### 25. PlayerMovement — Polling redundante

**Arquivo**: `scripts/player/PlayerMovement.gd:118-124`

8 chamadas `Input.is_key_pressed()` por physics frame como fallback a InputActions. InputActions já funcionam. `get_viewport().gui_get_focus_owner()` duplicado entre Player.gd e PlayerMovement.gd.

**Fix**: Remover fallback de teclado. Usar apenas InputActions.

---

### 26. EventManager — Dead data source abstraction

**Arquivo**: `scripts/managers/EventManager.gd`

| Item | Linha | Descrição |
|------|-------|-----------|
| `_load_all_events()` | 73-77 | No-op — body vazio |
| `EventData_Main.gd` | — | Retorna `[]` |
| `EventData_Tutorial.gd` | — | Retorna `[]` |
| `add_data_source()` | — | Abstração existente para zero eventos |

**Fix**: Remover `_data_sources`, `add_data_source`, `_load_all_events`. Eventos vêm apenas de `.tres` via `load_resources_from_directory`.

---

### 27. CityMapUI — Stubs mortos

**Arquivo**: `scripts/ui/CityMapUI.gd`

| Item | Linha | Descrição |
|------|-------|-----------|
| `_notificar()` | 190-193 | Definida mas nunca chamada |
| `_on_studio_clicked()` | 179-181 | Apenas fecha mapa, sem routing |

**Fix**: Remover ou completar.

---

## Checklist de Correção

### Fase A — Críticos (1-2 dias)

- [ ] **A1**: Adicionar 7 campos faltantes em SaveData.gd
- [ ] **A2**: Implementar save backup (.res.tmp → rename)
- [ ] **A3**: Fix PlayerCombat blood tweens — store + kill
- [ ] **A4**: Fix InteractionHub early-returns — add `_remove_last_inspected_item()` antes de todos os returns
- [ ] **A5**: Cache DoorSystem._sigil_data em _ready()

### Fase B — Dead Code (1 dia)

- [ ] **B1**: Deletar GameStateManager.gd
- [ ] **B2**: Deletar WorkbenchManager.gd + WorkbenchUI.tscn
- [ ] **B3**: Limpar Constants.gd:33 (stale workbench_ui reference)
- [ ] **B4**: Remover 15+ dead wrappers do GameManager
- [ ] **B5**: Remover PLAYTEST_END state do StateMachine
- [ ] **B6**: Remover dead code do Player (10 itens, seção P4.24)
- [ ] **B7**: Remover _resolved_returns e _resolved_monsters do NightPhaseSystem
- [ ] **B8**: Remover _pending_tattoo_deferred do EventOrchestrator
- [ ] **B9**: Remover _load_all_events, _data_sources, add_data_source do EventManager
- [ ] **B10**: Remover stubs mortos do CityMapUI

### Fase C — Performance (2-3 dias)

- [ ] **C1**: Cache node lookups em Player._ready() (ModelPivot, ViewModelLayer, GameManager)
- [ ] **C2**: Centralizar is_any_ui_open() — cache em Player._physics_process
- [ ] **C3**: Centralizar Input.set_mouse_mode(CAPTURED) — helper único
- [ ] **C4**: Remover fallback de teclado no PlayerMovement
- [ ] **C5**: ThumbnailBaker — chamar invalidate() em consumo de item
- [ ] **C6**: Fix PoraoManager one-frame overlap (position antes de add_child)

### Fase D — Arquitetura (1 semana)

- [ ] **D1**: Refatorar Player subsystem writes → signals (PlayerCombat, PlayerInteraction, PlayerCamera)
- [ ] **D2**: Eliminar call_deferred("transition_to") — substituir por guards
- [ ] **D3**: Consolidar narrative timers (DialogueManager como owner)
- [ ] **D4**: Extrair coupling NightPhaseSystem ↔ DayCycleSystem para signals
- [ ] **D5**: Eliminar MixerSystem duplicados (unificar em 1)
- [ ] **D6**: Extrair ESC/Inventory handling de GameManager._input() para UISystem
- [ ] **D7**: Unificar UIManager/UISystem — definir ownership claro
- [ ] **D8**: Eliminar GameStateManager.gd vs GameStateSingleton duplicity
- [ ] **D9**: Fix EventManager push_triggered_event — adicionar check completedEvents
- [ ] **D10**: Adicionar re-entrance guard em NightPhaseSystem.on_night_phase_entered()

---

## Notas Técnicas

### Arquivos analisados (principais)

| Arquivo | Linhas | Issues encontradas |
|---------|--------|-------------------|
| GameManager.gd | ~1529 | 20+ |
| Player.gd | ~930 | 15+ |
| PlayerCombat.gd | ~640 | 10+ |
| PlayerInteraction.gd | ~170 | 8+ |
| PlayerCamera.gd | ~300 | 5+ |
| StateMachine.gd | ~220 | 6+ |
| UISystem.gd | ~310 | 8+ |
| NightPhaseSystem.gd | ~790 | 7+ |
| DayCycleSystem.gd | ~530 | 6+ |
| EventManager.gd | ~620 | 5+ |
| SaveData.gd | ~78 | 2 (but critical) |
| InteractionHub.gd | ~310 | 3 |
| PoraoManager.gd | ~470 | 4+ |
| DoorSystem.gd | ~180 | 2 |
| WorkbenchManager.gd | ~1100 | entire file dead |
| GameStateManager.gd | ~74 | entire file dead |

### Metodologia

- Leitura completa de todos os arquivos listados
- Grep por referências cruzadas (chamadas, sinais, herança)
- Análise de padrões: `create_tween()` sem store, `load().new()` sem cache, `get_node_or_null()` em process loops
- Verificação de `queue_free()` vs `free()`, `disconnect()` vs auto-clean
- Cross-reference entre AGENTS.md (documentação de arquitetura) e código real

---

*Gerado em 07/Set/2026 pelo opencode build agent*
