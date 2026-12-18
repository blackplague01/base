# Auditoria — 2026-09-07 — Sistema Companion: Nota de Correções

**Data:** 2026-09-07
**Escopo:** Sistema Companion (`WHISPER-GODOT/scripts/game/companion/`, `scripts/game/subsystems/CompanionManager.gd` e `scripts/game/companion/subsystems/`). Iniciada como auditoria somente-leitura; **round 1 de correções aplicado em 2026-09-07** (itens 2, 3.1 e 3.4); **round 2 aplicado em 2026-09-07** (itens 3.2, 3.3, 5.1-base, 5.3, 5.4, 5.6 + validação do item 4). Dois erros de runtime reais foram incluídos durante a sessão (logs do usuário), confirmando e ampliando os achados.
**Objetivo:** Registrar erros, falhas e redundâncias encontrados para correção posterior, com caminhos/linhas exatos e correções sugeridas.

---

## 1. Resumo Executivo

| Prioridade | Quantidade | Itens |
|------------|------------|-------|
| 🔴 Crítico | 1 | Método inexistente `_pulse_collect()` (crash em runtime) — ✅ corrigido |
| 🟠 Alto | 4 | `Constants.LAYER_INTERACTION` inexistente (confirmado em runtime) — ✅ corrigido; `OneiricDimensionSubsystem` `global_position` antes do `add_child` (confirmado em runtime) — ✅ corrigido; dupla execução do fallback; registro de subsistemas com 4 aliases |
| 🟡 Médio | 1 | Nomes de modelos `gemini-3.x` provavelmente inválidos |
| 🔵 Baixo / Redundância | 7 | Aliases duplicados, estado duplicado, lógica repetida, hardcodes menores |

---

## 2. 🔴 Crítico — Método inexistente `_pulse_collect()` (crash em runtime)

**Arquivo:** `WHISPER-GODOT/scripts/game/companion/CompanionAgentBrain.gd`

**Problema:** duas chamadas a `comp._pulse_collect()`, método que **não existe** em `CompanionEntity.gd`:

- **Linha 1093** — branch da tag `[COLLECT]` em `_parse_and_dispatch_actions()`
- **Linha 1217** — branch "colete tudo" do fallback `_detect_user_intent_fallback()`

O método real é `_execute_vacuum_pulse()` (definido em `CompanionEntity.gd:1674`, sem parâmetros). Ao disparar coleta em massa (via tag da IA ou comando por texto), o Godot emite *"Invalid call. Nonexistent function '_pulse_collect'"* e a ação falha.

**Correção sugerida** (nas duas linhas):

```gdscript
# ANTES:
comp._pulse_collect()
# DEPOIS:
comp._execute_vacuum_pulse()
```

**Status: ✅ CORRIGIDO (2026-09-07)** — `_execute_vacuum_pulse()` aplicado em `CompanionAgentBrain.gd:1093` e `:1217`. Verificado via grep: nenhuma referência a `_pulse_collect` restante no projeto.

---

## 3. 🟠 Alto

### 3.1 `Constants.LAYER_INTERACTION` não existe

**Arquivo:** `WHISPER-GODOT/scripts/game/companion/subsystems/PropSpawnerSubsystem.gd` — linhas 41-42

**Problema:** `prop_node.collision_layer = Constants.LAYER_INTERACTION` e `prop_node.collision_mask = Constants.MASK_INTERACTION`. Na segunda linha (`MASK_INTERACTION`) existe; na primeira (`LAYER_INTERACTION`) **não** — `core/Constants.gd` só define `LAYER_WORLD` e `LAYER_DOOR`. Como `Constants` é autoload (nó), o acesso gera *"Invalid get index 'LAYER_INTERACTION' (on base: 'Constants')"* no primeiro comando `spawn`.

**Correção sugerida:** definir a constante em `core/Constants.gd` (fonte única de verdade de layers):

```gdscript
const LAYER_INTERACTION: int = 1  # Reutiliza WORLD — itens interativos colidem/raycast no mundo
```

ou, se o item não deve colidir com o mundo, usar `LAYER_WORLD`. Ajustar `PropSpawnerSubsystem.gd` de acordo.

**Confirmado em runtime (log do usuário, 2026-09-07):**
```
0:15:59:870   PropSpawnerSubsystem.spawn_item_at_player: Invalid access to property or key 'LAYER_INTERACTION' on a base object of type 'Node (Constants.gd)'.
  <Fonte em GDScript>PropSpawnerSubsystem.gd:41 @ PropSpawnerSubsystem.spawn_item_at_player()
                PropSpawnerSubsystem.gd:17 @ execute_command()
                CompanionManager.gd:395 @ execute_subsystem_command()
                CompanionAgentBrain.gd:1117 @ _parse_and_dispatch_actions()
                CompanionAgentBrain.gd:963 @ _on_http_request_completed()
```

**Status: ✅ CORRIGIDO (2026-09-07)** — constante `LAYER_INTERACTION: int = 1` adicionada a `core/Constants.gd` (fonte única de verdade de layers). `PropSpawnerSubsystem.gd` não precisou de mudança.

### 3.2 Fallback heurístico executado 2x por mensagem (dupla execução de ações físicas)

**Arquivo:** `WHISPER-GODOT/scripts/game/companion/CompanionAgentBrain.gd`

**Problema:** `_detect_user_intent_fallback()` é chamado em dois pontos do mesmo fluxo:

- **Linha 440** — em `send_message()`, **antes** da requisição à API (para ação imediata);
- **Linha 1146** — em `_parse_and_dispatch_actions()`, **de novo** sempre que a resposta da IA não contém tag física (`physical_action_executed == false`).

Como o fallback da linha 440 já executou a ação (ex.: `fetch_nearest_or_hovered_item()`, `start_transport()`), e a IA responde sem tag, a segunda chamada **re-executa a mesma ação** (fetch reinicia, transporte re-alvo, etc.).

**Correção sugerida:** guardar o resultado da execução imediata e pular a segunda chamada, ex.:

```gdscript
# Em send_message():
var immediate_action_handled: bool = _detect_user_intent_fallback(user_text, comp_imm, comp_mgr_imm)

# Em _parse_and_dispatch_actions():
if not physical_action_executed and not immediate_action_handled:
    _detect_user_intent_fallback(_last_user_message, comp, comp_mgr)
```

(`_detect_user_intent_fallback` passaria a retornar `true` quando detectar/executar uma intenção — ou expor uma variável de sessão `_fallback_handled_this_message`.)

**Status: ✅ CORRIGIDO (2026-09-07)** — implementado via flag de sessão, como sugerido:
- `var _fallback_handled_this_message: bool = false` (linha 30);
- `send_message()` captura o retorno — `_fallback_handled_this_message = _detect_user_intent_fallback(...)` (linha 440);
- guard em `_parse_and_dispatch_actions()` — `if not physical_action_executed and not _fallback_handled_this_message:` (linha 1146);
- `_detect_user_intent_fallback()` agora retorna `bool` (`-> bool`): early guard devolve `false`; cada branch executado devolve `true`; fim da função devolve `false`. Todas as 5 branches de transporte/fetch/vacuum/sentar/deitar/seguir e as etapas 8-10 (sonho/acordar/luz) convertidas.
- Wake-up duplicado das etapas 8/9 extraído para `_try_wake_up(p_comp_mgr) -> bool` (item 5.4, resolvido junto).

### 3.3 Registro de subsistemas com 4 aliases → efeitos colaterais 4x

**Arquivo:** `WHISPER-GODOT/scripts/game/subsystems/CompanionManager.gd`

**Problema:** `_load_single_subsystem()` (linhas 337-340) indexa a **mesma instância** sob **4 chaves** em `_subsystems`: `sys_name`, `default_name`, `sys_name.to_lower()`, `default_name.to_lower()`.

Consequências:

1. **`unload_all_subsystems()` (343-351):** itera `_subsystems.keys()` → `cleanup()` roda **4x por subsistema** (`_on_cleanup()` com efeitos colaterais 4x — ex.: `OneiricDimensionSubsystem` chama `wake_up()` 4x, `LightingAdminSubsystem.reset_atmosphere()` 4x).
2. **`execute_subsystem_command(..., "all")` (383-389):** cada comando executa **4x por subsistema**, retornando 4 entradas duplicadas no `results` (uma por alias) e efeitos 4x.
3. **`_process` (398-401):** `on_tick(delta)` rodaria **4x/frame por subsistema** (hoje é no-op em todos, mas é bug latente).

**Correção sugerida:** registrar **uma única chave canônica** por instância e usar um dicionário separado só para busca por alias (ou fazer lookup normalizado em `get_subsystem()`):

```gdscript
# _load_single_subsystem():
var canonical := (sys_name.to_lower() if str(sys_name).is_empty() else default_name.to_lower())
_subsystems[canonical] = inst
_subsystems_aliases[sys_name] = canonical
_subsystems_aliases[default_name] = canonical

# get_subsystem(): resolve via _subsystems_aliases antes de iterar.
# unload_all_subsystems() / _process / "all": iteram apenas _subsystems.values() (1x por instância).
```

**Status: ✅ CORRIGIDO (2026-09-07)** — `CompanionManager.gd`:
- `_load_single_subsystem()` registra **uma única chave canônica** por instância (`_subsystems[sys_name] = inst`);
- aliases (`default_name`, `sys_name.to_lower()`, `default_name.to_lower()`) movidos para `_subsystems_aliases` (mapa nome → chave canônica);
- `unload_all_subsystems()` também limpa `_subsystems_aliases`;
- `get_subsystem()` resolve via aliases antes do scan.
- Verificado: único ponto de escrita em `_subsystems[` (linha 339) → `cleanup()`/comando `all`/`on_tick` rodam 1x por instância.

### 3.4 `OneiricDimensionSubsystem` — `global_position` antes do `add_child` (confirmado em runtime)

**Arquivo:** `WHISPER-GODOT/scripts/game/companion/subsystems/OneiricDimensionSubsystem.gd`

**Problema:** `_build_procedural_dream_temple()` cria `_dream_root = Node3D.new()` (linha 108) e seta `_dream_root.global_position = DREAM_OFFSET` (linha 110) **antes** de adicionar o nó à árvore (`add_child` só acontece nas linhas 114/116). Em Godot 4, acessar `global_position` de nó fora da árvore dispara *"Condition !is_inside_tree() is true. Returning: Transform3D()"*.

**Confirmado em runtime (log do usuário, 2026-09-07):**
```
0:12:27:693   OneiricDimensionSubsystem.gd:110 @ _build_procedural_dream_temple(): Condition "!is_inside_tree()" is true. Returning: Transform3D()
  <Fonte em C++>scene/3d/node_3d.cpp:649 @ get_global_transform()
  <Rastreamento de Pilha>OneiricDimensionSubsystem.gd:110 @ _build_procedural_dream_temple()
                OneiricDimensionSubsystem.gd:55 @ enter_dream()
                OneiricDimensionSubsystem.gd:22 @ execute_command()
                CompanionManager.gd:395 @ execute_subsystem_command()
                CompanionAgentBrain.gd:1257 @ _detect_user_intent_fallback()
                CompanionAgentBrain.gd:440 @ send_message()
                ChatCompanionUI.gd:155 @ _submit_message()
                ChatCompanionUI.gd:144 @ _on_text_submitted()
```

**Correção sugerida:** usar `position` (local) em vez de `global_position` enquanto o nó ainda está sem parent — para nó raiz, local == global:

```gdscript
_dream_root.position = DREAM_OFFSET
```

**Status: ✅ CORRIGIDO (2026-09-07)** — `global_position` → `position` na linha 110.

---

## 4. 🟡 Médio — Nomes de modelos Gemini **validados (falso positivo)**

**Arquivo:** `WHISPER-GODOT/scripts/game/companion/GeminiConfig.gd` — linhas 8 e 10-15

**Problema original:** `DEFAULT_MODEL = "gemini-3.5-flash-lite"` e `AVAILABLE_MODELS` com `gemini-3.8-flash`, `gemini-3.7-flash`, `gemini-3.5-flash`. Suspeita de IDs inválidos na API real.

**Resolução (2026-09-07):** validado contra a documentação oficial do Google (`ai.google.dev/gemini-api/docs/models`, atualizada em 2026-09-04) — **todos os IDs são REAIS e estáveis**:
- `gemini-3.5-flash-lite` — estável, Jul/2026 (linha recomendada para baixa latência);
- `gemini-3.5-flash` — estável, Mai/2026;
- `gemini-3.7-flash` e `gemini-3.8-flash` — presentes na tabela oficial "All Gemini 3 models".

**Status: ✅ VALIDADO (2026-09-07)** — **nenhuma mudança de código necessária**. Falso positivo originado de conhecimento desatualizado. `AVAILABLE_MODELS` e `DEFAULT_MODEL` permanecem como escritos.

---

## 5. 🔵 Redundâncias e itens menores

### 5.1 Aliases `companion_mgr` / `companion_manager` duplicados

- `scripts/game/companion/subsystems/CompanionSubsystemBase.gd:14-15` e `:20-21` — ambos recebem o mesmo valor em `setup()`.
- `CompanionAgentBrain.gd:128-131` — `_get_companion_manager()` testa `gm.get("companion_manager")` e depois `gm.get("_companion_manager")`.

**Sugestão:** manter UMA variável (ex.: `companion_mgr`) e UM lookup; padronizar o nome exposto no `GameManager` (`companion_manager`).

**Status: ✅ PARCIALMENTE CORRIGIDO (2026-09-07)** — alias duplicado removido da base: `CompanionSubsystemBase.gd` agora mantém só `companion_mgr` (grep confirma zero referências a `companion_manager` na base). O lookup duplo no brain (`_get_companion_manager()` testa `companion_manager` e `_companion_manager`) foi **mantido por decisão**: o `GameManager` expõe ambos (linhas 142-146) e o mesmo padrão dual é usado pervasivamente (DebugSystem, UISystem, PoraoManager, TelemetrySystem) — trata a property `companion_manager` como defensiva.

### 5.2 Estado duplicado `CompanionManager` ↔ `CompanionEntity`

- `CompanionManager.gd:8-15`: `is_vacuum_enabled`, `vacuum_radius`, `anim_on_collect`, `anim_on_interact`, `is_dance_loop`, `dance_loop_anim`, `model_scale`, `current_skin`.
- `CompanionEntity.gd:23-31`: `@export vacuum_enabled`, `collect_radius`, `anim_on_collect`, `anim_on_interact`, `is_dance_loop`, `dance_loop_anim`, `model_scale` (mesmos valores espelhados).

**Sugestão:** eleger **fonte única de verdade** (a entidade — ela já é `@export` na cena) e fazer o `CompanionManager` apenas espelhar ao aplicar aparência, ou centralizar em `CompanionConfig`. Evitar divergência silenciosa.

### 5.3 `setup()` e `_load_profile_md()` carregam as mesmas flags

`CompanionAgentBrain.gd:153-166` — ambos leem `companion_name` e `companion_affinity` de `GameState.flags` (código duplicado).

**Sugestão:** extrair `_apply_name_and_affinity_from_flags()` e chamar dos dois pontos.

**Status: ✅ CORRIGIDO (2026-09-07)** — helper `_apply_name_and_affinity_from_flags() -> void` extraído (linha 158) e chamado de `setup()` (156) e `_load_profile_md()` (166).

### 5.4 Fallback: etapa "acordar" duplicada

`CompanionAgentBrain.gd` — a etapa 8 (linha ~1245-1250, dentro da intenção de sonho) e a etapa 9 (linhas 1261-1267) tratam o mesmo wake-up (`WAKE_UP`/`wake_up`). A etapa 9 é redundante para inputs que também contêm "sonho/vazio".

**Sugestão:** unificar em um único handler de wake-up chamado pelas duas condições.

**Status: ✅ CORRIGIDO (2026-09-07)** — wake-up das etapas 8 e 9 unificado no helper `_try_wake_up(p_comp_mgr) -> bool` (linha 1284); retornos convertidos para `bool` (ver item 3.2).

### 5.5 Lógica de dar itens duplicada em 3 lugares

- `WorldStateAdminSubsystem.give_inventory_item`
- `PropSpawnerSubsystem` (spawn de prop com `item_data`)
- `CompanionEntity._collect_single_item`

**Sugestão:** centralizar a granularidade de item (kind → `craftingIngredients`/`flags`/inks) em um helper único (ex.: método do `GameState` ou `InventoryCatalog`) e chamar dos três.

### 5.6 HUD de interação hardcoda "female_01"

`CompanionEntity.gd:1671` — `_notify_hud("Companion", "female_01 interagiu com você!", 2.0)` usa o id do modelo fixo.

**Sugestão:** usar `companion_name` (config) ou o nome do modelo carregado.

**Status: ✅ CORRIGIDO (2026-09-07)** — `CompanionEntity.gd:1671-1672` agora usa o nome derivado do modelo carregado: `var model_label := model_path.get_base_dir().get_file()` → `_notify_hud("Companion", "%s interagiu com você!" % model_label, 2.0)`.

### 5.7 `SessionReporterSubsystem.create_custom_subsystem` grava em `res://`

Escreve novos `.gd` em `res://WHISPER-GODOT/scripts/game/companion/subsystems/` — funciona no editor, mas `res://` é **read-only em build exportada** (PCK). Além disso, `load_all_subsystems()` dentro dele (`create_custom_subsystem`) recarrega TODO o registry e dá `queue_free()` no próprio subsistema em execução (reentrância frágil).

**Sugestão:** marcar como ferramenta de dev (não exportar) ou mover para `user://`; e, se mantiver, remover a recarga total e instanciar só o novo script.

### 5.8 `OneiricDimensionSubsystem` reutiliza grupo `overworld_hidden` sem guarda

`OneiricDimensionSubsystem.gd:225-230` — `_set_overworld_visible()` alterna o mesmo grupo usado pelo Porão (`open_porao`). Entrar no sonho dentro do porão restauraria/apagaria visuais de forma cruzada.

**Sugestão:** registrar estado de quem está escondendo o overworld (porão vs sonho) antes de alternar, ou usar um contador de "escondedores".

---

## 6. Checklist de Correção (ordem sugerida)

- [x] **1.** `CompanionAgentBrain.gd:1093` e `:1217` — `_pulse_collect()` → `_execute_vacuum_pulse()` (crítico) — **✅ aplicado**
- [x] **2.** `PropSpawnerSubsystem.gd:41` — criar/ajustar `Constants.LAYER_INTERACTION` — **✅ aplicado** (constante adicionada em `core/Constants.gd`)
- [x] **2b.** `OneiricDimensionSubsystem.gd:110` — `global_position` → `position` antes do `add_child` — **✅ aplicado**
- [x] **3.** `CompanionAgentBrain.gd:440/1146` — impedir dupla execução do fallback — **✅ aplicado** (flag `_fallback_handled_this_message` + função → `bool`)
- [x] **4.** `CompanionManager.gd:337-340` — registro único (1 chave canônica por subsistema) — **✅ aplicado**
- [x] **5.** `GeminiConfig.gd:8-15` — validar/atualizar IDs de modelos — **✅ validado** (IDs reais na doc oficial; nenhuma mudança)
- [x] **6.** Redundâncias 5.1–5.4 (rápido, baixo risco) — **✅ aplicado**: 5.1 parcial (alias da base removido; dual do gm mantido por decisão), 5.3 (`_apply_name_and_affinity_from_flags`), 5.4 (`_try_wake_up`), 5.6 (HUD dinâmico)
- [ ] **7.** Itens 5.5–5.8 (médio esforço) — **diferidos**: 5.5 (centralizar item granularity), 5.7 (`SessionReporter` escreve em `res://`), 5.8 (grupo `overworld_hidden` compartilhado). 5.2 (estado duplicado manager↔entity) diferido como decisão de design.

## 7. Verificação Pós-Correção

**Verificação de código (rounds 1+2, concluída):**
1. ✅ Grep: zero referências a `_pulse_collect` e a `companion_manager` na base (`CompanionSubsystemBase.gd`).
2. ✅ Fallback: todos os `return` das branches são `bool` (`true`/`false`); helper `_try_wake_up()` unificado; guard de dispatch usa a flag.
3. ✅ Manager: único ponto de escrita `_subsystems[sys_name]`; aliases só no mapa de busca; cleanup limpa ambos.
4. ✅ Entity: HUD sem hardcode de modelo; `_execute_vacuum_pulse()` chamado corretamente.

**Verificação em runtime (pendente — executar no Godot):**
1. Abrir o projeto no Godot e checar a aba Output sem erros de parse/script ao carregar.
2. Disparar `[COLLECT]` via chat e o texto "colete tudo" → confirmar coleta única, sem erro de método.
3. Usar comando `all` no chat (ex.: `ponto status`) → confirmar UMA execução por subsistema.
4. Comando `spawn` do `PropSpawnerSubsystem` → confirmar spawn sem erro de constante.
5. Fechar o jogo (ou recarregar cena) → confirmar `unload_all_subsystems()` sem duplicações/errors no console.
6. Rota Gemini com a chave configurada → confirmar modelo válido e resposta 200.

---

## 8. Caminhada da Companion — patinação + "piscando" (reportado em runtime)

**Arquivo:** `WHISPER-GODOT/scripts/game/companion/CompanionEntity.gd`

**Sintoma (usuário):** ao caminhar, a Companion "anima uma caminhada MAS a animação antecipa a velocidade" — os pés patinam (deslizam) sobre o chão — e, em certos momentos, fica **piscando** (alternando rapidamente entre a pose de parado e de andando).

**Causa raiz (duas combinadas):**

1. **Patinação — a animação NÃO é sincronizada com o deslocamento real.**
   Em `play_locomotion_animation()` (linha 1577), `_anim_player.play(resolved_name, 0.2)` rodava SEM nunca ajustar `_anim_player.speed_scale`. O clipe `Catwalk Walking.fbx` tem cadência fixa gravada (pensada p/ ~1.5 m/s), mas `walk_speed = 2.4` força o corpo a avançar mais rápido que o passo → os pés deslizam, parecendo que a animação "antecipa" a velocidade.

2. **Flickering — limiar único sem histerese.**
   No fim de `_process_follow_player` (~linha 1046) e `_process_goto_marker` (~1122):
   ```gdscript
   if real_hspeed < 0.2:  # limiar único muito baixo
       play_locomotion_animation("idle")
       _try_stuck_teleport()
   else:
       _stuck_frames = 0
       play_locomotion_animation(current_anim)
   ```
   Quando a velocidade real oscila em torno de `0.2` (colisões com quina, `move_toward` de desaceleração), o código alternava **idle ↔ walking a cada frame** → flickering, e ainda disparava `_try_stuck_teleport()` à toa.

**Correções aplicadas (2026-09-07):**

- **`_sync_locomotion_speed_scale()`** (nova): casa o `speed_scale` da animação com `get_real_velocity()` (`hspeed / clip_speed`, clamp `0.4..1.5`) para `walking`/`running`; pose/idle ficam `1.0`. Chamado em `play_locomotion_animation`.
- **Histerese de parada** (novas consts `_SPEED_HYST_ON = 0.35` / `_SPEED_HYST_OFF = 0.10` + var `_was_moving`): só entra em movimento acima de `0.35` e só para abaixo de `0.10` — elimina o flickering; `_try_stuck_teleport()` só dispara quando realmente para (< OFF).
- `_was_moving = false` resetado em todos os pontos de parada forçada (SEATED, RESTING, stop_distance no follow, blocos de bloqueio no follow e no goto_marker).

**Nota de escopo:** os estados de coleta/transporte (`_process_fetch_item`, `_process_approach_prop`, `_process_carry_prop`) mantêm o limiar único `0.2` — não modificados nesta rodada para evitar regressões; o problema reportado (caminhada ao seguir/navegar) está coberto.

**Verificação em runtime (pendente):** no Godot, seguir Elias pelo estúdio/corredor e confirmar que (a) os pés não patinam e (b) não há alternância idle↔walking ao cruzar obstáculos.