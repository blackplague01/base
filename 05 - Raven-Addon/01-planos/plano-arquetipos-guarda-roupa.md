# 🎭 Plano: Arquétipos de Animação no Guarda-Roupa (Archetype Packs)

> **Status:** ✅ IMPLEMENTADO & VALIDADO (smoke test headless) — Fase 5 (calibragem em runtime in-game) pendente  
> **Data:** 2026-09-22  
> **Implementação:** `ARCHETYPE_PACKS` (eco/impeto), aba "ARQUÉTIPO", slots + debug por pack, persistência em `CompanionConfig` (archetype_pack/archetype_anim_slots). Fixes de runtime aplicados: `vertical_alignment` removido de Button; `corner_radius_all`/`border_width_all` via métodos `set_*`.  
> **Escopo:** `GuardaRoupaController.gd` + `GuardaRoupaSubsystem.gd` + `CompanionConfig.gd`  
> **Catálogo fonte:** `04 - Estacao/02-arquitetura/catalogo-animacoes-companion.md` (69 animações; pastas reorganizadas por categoria em 2026-09-22)  
> **Documento Mestre do Sistema:** `04 - Estacao/02-arquitetura/sistema-guarda-roupa-provador-universal.md`  
> **Não tocar:** `MirrorStudioSubsystem.gd` (conforme instrução — o catálogo facilitará compreender o final da lógica dele depois)

---

## 1. Conceito

Hoje as poses do guarda-roupa são **estáticas** (modelos FBX com pose fixa) e não influenciam o comportamento em jogo. Este plano cria **2 packs de arquétipo** — conjuntos configuráveis de animações básicas organizadas por **sentidos emocionais da Raven** — que podem ser escolhidos no painel do guarda-roupa e persistidos.

O objetivo é:
- **Catalogar** as animações básicas da Raven por sentindo (medo, alegria, colisão, idle).
- **Criar 2 arquétipos** (picks) que agrupam esses sentidos em pacotes coesos.
- **Configurar** qual animação básica vai em cada slot (idle, andar, sentar, reagir, etc.).
- **Debugar** animações que existem no catálogo mas podem ter problemas de calibragem/loop.

---

## 2. Análise dos Sentidos da Raven

A Raven possui 4 sentidos ativos (`plano-sentido-semantico.md`): Visão, Audição, Sexto Sentido do Vazio e Semântica. Para este plano, mapeamos os **4 sentidos emocionais/motores** pedidos às categorias do catálogo de animações:

| Sentido | Natureza | Categorias do catálogo | Exemplos de IDs canônicos |
|---------|----------|------------------------|---------------------------|
| **Medo** | Reação de preservação / horror ao Vazio | Reações de horror, desequilíbrio, choro | `terrified`, `teeter`, `crying`, `witness`, `falling_reaction`, `Stroke Shaking Head`, `shrugging` |
| **Alegria** | Expressão de vínculo, celebração, ritual | Emotes, danças, gestos afetivos | `joyful_jump`, `Kiss`, `hand_raising`, `taking_item`, `Belly Dance`, `bellydancing`, `snake_hip_hop_dance` |
| **Colisão** | Interação física / confronto / esforço | Combate, locomoção ativa, provocação | `great_sword_slash`, `great_sword_power_up`, `firing_rifle`, `idle_aiming`, `rifle_aiming_idle`, `angry`, `taunt`, `running`, `jump`, `crouch` |
| **Idle** | Repouso, contemplação, espera | Locomoção suave, assentos, pensamento, oração | `idle`, `walking`, `female_walk_alt`, `sitting_floor`, `lying_down_deitada`, `leaning`, `Thinking`, `praying`, `sit_chair`, `lie_bed`, `sitting_talking`, `sit_meeting` |

### Sentidos combinados em 2 eixos

Os 4 sentidos combinam-se em **2 eixos de arquétipo**:

1. **Eixo Interior (Medo + Idle):** contemplação, repouso, receio, defesa — a Raven recolhida, reflexiva, diante do Vazio.
2. **Eixo Exterior (Alegria + Colisão):** manifestação, movimento, ritual, confronto — a Raven ativa, expressiva, em interação.

---

## 3. Os Dois Packs (Arquétipos)

### 3.1 Pack `eco` — ECO (Contemplativo) 🌿

> **Sentidos:** Medo + Idle  
> **Personalidade:** A Raven recolhida, que contempla o espelho, descansa na cama, encosta na parede e reage com receio às anomalias.  
> **Cor do painel:** Verde-musgo / cinza-esverdeado `Color(0.45, 0.62, 0.50)`  
> **Ícone:** 🌿

**Animações básicas (slots configuráveis):**

| Slot | Função | Padrão do pack | IDs candidatos (catálogo) |
|------|--------|----------------|---------------------------|
| `idle` | Repouso em pé | `padrao` (locomotion idle) | `padrao`, `standing_01`, `standing_02`, `thinking`, `leaning`, `bashful` |
| `walk` | Andar suave | `female_walk` (Catwalk Walking) | `female_walk`, `padrao` |
| `sit` | Sentar | `sit_chair` (via smart object) | `sit_chair`, `sit_meeting`, `sitting_floor`, `sitting_talking` |
| `rest` | Deitar / descansar | `lie_bed` | `lie_bed`, `lying_down_deitada` |
| `think` | Contemplação | `thinking` (Pensativa) | `thinking`, `leaning`, `praying` |
| `fear` | Reação de medo | `terrified` (Pânico) | `terrified`, `teeter`, `crying`, `witness`, `Stroke Shaking Head`, `shrugging`, `falling_reaction` |

**Animações do pack (lista completa para REPOUSO LIVRE):**
`padrao`, `standing_01`, `standing_02`, `thinking`, `bashful`, `leaning`, `female_walk`, `sit_chair`, `lie_bed`, `sitting_floor`, `sitting_talking`, `sit_meeting`, `lying_down_deitada`, `praying`, `terrified`, `teeter`, `crying`, `witness`, `Stroke Shaking Head`, `shrugging`, `falling_reaction`

**Debug deste pack:**
- `sit_chair` requer calibragem `height_offset = -1.18m` e `yaw_offset` (ver `companion_seat_calibration.cfg`).
- `lie_bed` requer `height_offset` para a cama (marker `cama`, Y=1.20).
- `terrified`/`teeter`/`witness` são `LOOP_NONE` — devem ser disparadas como one-shot, não em loop.
- `crying` é `LOOP_LINEAR` — ok em loop.

---

### 3.2 Pack `impeto` — ÍMPETO (Expressivo) 🔥

> **Sentidos:** Alegria + Colisão  
> **Personalidade:** A Raven ativa, que dança, corre, saúda, provoca e empunha armas.  
> **Cor do painel:** Carmim / laranja-escuro `Color(0.78, 0.35, 0.28)`  
> **Ícone:** 🔥

**Animações básicas (slots configuráveis):**

| Slot | Função | Padrão do pack | IDs candidatos (catálogo) |
|------|--------|----------------|---------------------------|
| `idle` | Repouso em pé (ativo) | `standing_01` (Elegante) | `standing_01`, `standing_02`, `padrao`, `combat` (Idle Aiming), `bashful` |
| `walk` | Andar ágil | `female_walk` (Female Walk) | `female_walk`, `padrao` |
| `run` | Correr | *(novo — requer preview)* | `running` (locomotion/running.fbx) |
| `dance` | Dança ritual | *(novo — requer preview)* | `Belly Dance`, `bellydancing`, `snake_hip_hop_dance` |
| `greet` | Saudação / afeto | `hand_raising` (Aceno) | `hand_raising`, `Kiss`, `taking_item`, `joyful_jump` |
| `clash` | Confronto / colisão | `taunt` (Provocação) | `taunt`, `angry`, `great_sword_slash`, `great_sword_power_up`, `firing_rifle`, `idle_aiming`, `rifle_aiming_idle` |

**Animações do pack (lista completa):**
`standing_01`, `standing_02`, `padrao`, `combat`, `bashful`, `female_walk`, `running`, `jump`, `crouch`, `standing_up`, `joyful_jump`, `Belly Dance`, `bellydancing`, `snake_hip_hop_dance`, `taunt`, `Kiss`, `hand_raising`, `taking_item`, `picking_up`, `angry`, `falling_reaction`, `great_sword_slash`, `great_sword_power_up`, `firing_rifle`, `idle_aiming`, `rifle_aiming_idle`

**Debug deste pack:**
- `Belly Dance` / `bellydancing` / `snake_hip_hop_dance` são `LOOP_LINEAR` — ok em loop.
- `joyful_jump`, `Kiss`, `hand_raising`, `taking_item`, `picking_up`, `taunt`, `angry` são `LOOP_NONE` — one-shot.
- `great_sword_*` e `firing_rifle` são `LOOP_NONE` — one-shot de combate.
- `idle_aiming` / `rifle_aiming_idle` são `LOOP_LINEAR` — idle de vigilância ok.
- `running` é `LOOP_LINEAR` — ok mas requer velocidade de locomoção compatível.
- **Pendência conhecida:** `running`, `Belly Dance`, etc. não estão em `IDLE_ANIMATIONS` do wardrobe — precisam ser adicionadas para preview no provador ou marcadas como "somente in-game".

---

## 4. Organização do Catálogo

### 4.1 Estrutura de dados (nova constante no Controller)

```gdscript
const ARCHETYPE_PACKS: Dictionary = {
    "eco": {
        "label": "🌿 ECO — Contemplativo",
        "description": "Medo + Idle. Repouso, contemplação e receio.",
        "senses": ["medo", "idle"],
        "color_hex": "#739E80",
        "default_idle": "padrao",
        "slots": {
            "idle":  {"label": "Repouso",    "default": "padrao",     "options": ["padrao","standing_01","standing_02","thinking","leaning","bashful"]},
            "walk":  {"label": "Andar",      "default": "female_walk","options": ["female_walk","padrao"]},
            "sit":   {"label": "Sentar",     "default": "sit_chair",  "options": ["sit_chair","sit_meeting","sitting_floor","sitting_talking"]},
            "rest":  {"label": "Descansar",  "default": "lie_bed",    "options": ["lie_bed","lying_down_deitada"]},
            "think": {"label": "Contemplar", "default": "thinking",   "options": ["thinking","leaning","praying"]},
            "fear":  {"label": "Reagir Medo","default": "terrified",  "options": ["terrified","teeter","crying","witness","Stroke Shaking Head","shrugging","falling_reaction"]}
        },
        "anim_ids": [ ... ]  # lista completa para REPOUSO LIVRE
    },
    "impeto": { ... }
}
```

### 4.2 Compatibilidade com `IDLE_ANIMATIONS`

- A seção **REPOUSO LIVRE** (dentro da aba ARQUÉTIPO) continua mostrando `IDLE_ANIMATIONS` completo — inclui os idles exclusivos por modelo (`sue`, `raven_v01`, `raven_v2`) e `combat`, que nenhum slot do pack expõe. (2026-09-22: `female_01` / "Humana (Dwarf Idle)" removido — pasta `_legacy/` vazia; REPOUSO LIVRE ficou com 11 posturas.)
- A aba **ARQUÉTIPO** mostra os **slots do pack ativo** com `OptionButton` para escolher a animação de cada slot.
- Animações que não existem em `IDLE_ANIMATIONS` mas existem no catálogo (ex: `Belly Dance`) são listadas com aviso "somente in-game" no debug ou adicionadas a `IDLE_ANIMATIONS` para preview.

### 4.3 Extensibilidade

- Novo pack = nova entrada em `ARCHETYPE_PACKS`.
- Novo slot = nova chave em `slots`.
- O catálogo mestre (`catalogo-animacoes-companion.md`) continua sendo a fonte única de verdade para IDs, loop e calibragem.

---

## 5. Painel Visual (UI do Guarda-Roupa)

### 5.1 Nova Aba "ARQUÉTIPO" (substitui a lógica da antiga POSTURA)

A aba **POSTURA foi REMOVIDA** (decidido em 2026-09-22): seu papel de "lista completa de repouso" virou a seção **REPOUSO LIVRE** dentro da aba ARQUÉTIPO, eliminando a duplicação. O `TabContainer` fica com 5 abas:

```
[VESTUÁRIO] [ACESSÓRIOS] [PELE] [PROPORÇÃO] [ARQUÉTIPO]
```

**Layout da aba ARQUÉTIPO (VBoxContainer):**

```
┌─────────────────────────────────────────────┐
│        --- ARQUÉTIPO DE ANIMAÇÃO ---        │
│─────────────────────────────────────────────│
│  ┌──────────────────┐  ┌──────────────────┐ │
│  │ 🌿 ECO           │  │ 🔥 ÍMPETO        │ │
│  │ Contemplativo    │  │ Expressivo       │ │
│  │ Medo + Idle      │  │ Alegria + Colisão│ │
│  └──────────────────┘  └──────────────────┘ │
│  (botão selecionado ganha borda dourada    │
│   + fundo da cor do pack)                  │
│─────────────────────────────────────────────│
│  DESCRIÇÃO DO PACK ATIVO                   │
│  (Label autowrap, cor do pack)             │
│─────────────────────────────────────────────│
│  --- SLOTS CONFIGURÁVEIS ---               │
│                                             │
│  Repouso:      [ OptionButton ▾ ]          │
│  Andar:        [ OptionButton ▾ ]          │
│  Sentar:       [ OptionButton ▾ ]          │
│  Descansar:    [ OptionButton ▾ ]          │
│  Contemplar:   [ OptionButton ▾ ]          │
│  Reagir Medo:  [ OptionButton ▾ ]          │
│                                             │
│─────────────────────────────────────────────│
│  --- DEBUG DE ANIMAÇÕES ---                │
│  ✅ padrao: idle.fbx (loop=LINEAR)         │
│  ✅ thinking: Thinking.fbx (loop=LINEAR)   │
│  ⚠️ sit_chair: requer height=-1.18m        │
│  ❌ running: FBX não em IDLE_ANIMATIONS     │
│  (lista scrollável com status por slot)    │
│─────────────────────────────────────────────│
│  [🔄 APLICAR PADRÕES DO PACK]              │
│  (restaura defaults de todos os slots)     │
│─────────────────────────────────────────────│
│  --- REPOUSO LIVRE (todas as posturas) --- │
│  ► Neutra (Locomotion Idle)                │
│  Sue (Modular / Neutra)                    │
│  Raven V1 (Caçadora Pose 01)               │
│  Raven V2 (Gala Idle)                      │
│  Combate (Idle Aiming)                     │
│  ... (11 botões: IDLE_ANIMATIONS completo) │
└─────────────────────────────────────────────┘
```

**Detalhes visuais:**

1. **Botões de pack (HBoxContainer, 2 colunas):**
   - `custom_minimum_size = Vector2(210, 72)`
   - Fundo: `StyleBoxFlat` com `bg_color` do pack (alpha 0.25) e `border_color` dourada `Color(0.85, 0.72, 0.22)` quando selecionado; fundo neutro `Color(0.08, 0.085, 0.12)` quando não.
   - Texto: label do pack (font_size 13) + subtítulo dos sentidos (font_size 10, cor clara).
   - Hover: borda dourada intensifica.

2. **Descrição:** `Label` com `autowrap_mode = AUTOWRAP_WORD_SMART`, `font_size 12`, cor do pack em alpha 0.9.

3. **Slots:** Cada slot é um `HBoxContainer` com:
   - `Label` fixo (largura 110, texto da função, font_size 12, cor dourada 0.85/0.72/0.22).
   - `OptionButton` com `size_flags_horizontal = SIZE_EXPAND_FILL`, lista de `options` do slot.
   - Seleção atual marcada com prefixo "► ".
   - Ao mudar: grava em `archetype_anim_slots[pack_id][slot_id]` + toast "Slot X: Y".

4. **Debug:** `VBoxContainer` dentro de `ScrollContainer` (altura máx ~140px):
   - Cada linha: `✅`/`⚠️`/`❌` + `Label` monoespaçado (font_size 11).
   - `✅` = FBX existe e loop compatível.
   - `⚠️` = FBX existe mas requer calibração (sit/lie) ou é one-shot em slot de loop.
   - `❌` = FBX ausente ou fora de `IDLE_ANIMATIONS` (preview indisponível).

5. **Botão aplicar:** `Button` full-width, `font_size 12`, fundo `Color(0.15, 0.18, 0.12)`, borda dourada, texto "🔄 APLICAR PADRÕES DO PACK". Ao clicar: restaura todos os slots para `default` do pack + aplica `default_idle` + reconstrói UI.

### 5.2 Seção REPOUSO LIVRE (ex-aba POSTURA)

- Fica **ao final da aba ARQUÉTIPO** (após "APLICAR PADRÕES"), dentro do `VBoxContainer` de aba (as abas já têm `ScrollContainer`, então a lista cresce sem estourar o painel).
- Lista o `IDLE_ANIMATIONS` completo (11 botões), com `►` marcando o idle ativo do modelo atual.
- Clique aplica via `_aplicar_animacao_idle()` e atualiza **apenas a seção** (`_refresh_reposo_livre()`), sem reconstruir os OptionButtons dos slots.
- Troca do slot "Repouso" no OptionButton também chama `_refresh_reposo_livre()` — os dois caminhos convergem para o mesmo `model_custom_idles`.

### 5.3 Toast e feedback

- Troca de pack: toast "🌿 Pack ECO ativado — 6 slots restaurados."
- Mudança de slot: toast "Slot Repouso → Thinking".
- Aplicar padrões: toast "🔄 Padrões do ECO aplicados."

---

## 6. Persistência

### 6.1 `CompanionConfig.gd` (novos campos)

```gdscript
@export_group("Arquétipo de Animação")
## Pack de arquétipo ativo: "eco" (Contemplativo) ou "impeto" (Expressivo)
@export var archetype_pack: String = "eco"
## Escolhas de slot por pack: { pack_id: { slot_id: anim_id } }
@export var archetype_anim_slots: Dictionary = {}
```

- `to_dict()` inclui `archetype_pack` e `archetype_anim_slots`.
- `from_dict()` lê ambos com fallback seguro.

### 6.2 Fluxo de gravação

1. **Abrir guarda-roupa:** `_carregar_calibracoes_persistidas()` lê `cfg.archetype_pack` e `cfg.archetype_anim_slots`.
2. **Mudar pack/slot:** grava em memória (`current_archetype_id`, `archetype_slot_choices`).
3. **Salvar (botão ou fechar com save):** `salvar_configuracoes()` escreve em `cfg.archetype_pack` e `cfg.archetype_anim_slots` + `mgr._save_config()`.
4. **Fechar sem salvar:** descarta mudanças (reload nos próximos `_carregar_calibracoes_persistidas`).

### 6.3 `GuardaRoupaSubsystem.gd`

- `_close_wardrobe(save=true)` já chama o fluxo de save via `fechar_guarda_roupa(true)` do controller.
- **Sem mudança necessária** no subsystem para o fluxo básico (o controller persiste direto no `CompanionConfig`).
- Opcional: `get_selected_archetype()` exposto para leitura externa.

---

## 7. Fases de Implementação

### Fase 1 — Fundação (constantes + config)
1. Adicionar `ARCHETYPE_PACKS` em `GuardaRoupaController.gd`.
2. Adicionar `archetype_pack` + `archetype_anim_slots` em `CompanionConfig.gd`.
3. Adicionar vars de estado no controller: `current_archetype_id`, `archetype_slot_choices`.
4. Estender `_carregar_calibracoes_persistidas()` e `salvar_configuracoes()`.

### Fase 2 — UI da aba ARQUÉTIPO
5. Criar `_vbox_arquetipo` + aba "ARQUÉTIPO" no `_construir_ui()`.
6. Implementar `_montar_aba_arquetipo()` com botões de pack, descrição, slots e debug.
7. Implementar `_selecionar_archetype(pack_id)` e `_atualizar_slot(slot_id, anim_id)`.
8. Implementar `_debug_animacoes()` que verifica existência de FBX + loop.
9. Implementar `_aplicar_padroes_pack()`.

### Fase 3 — REPOUSO LIVRE (substitui a aba POSTURA)
10. Seção REPOUSO LIVRE montada no fim da aba ARQUÉTIPO com `IDLE_ANIMATIONS` completo.
11. `_refresh_reposo_livre()` (refresh só da seção) chamado ao aplicar postura livre e ao trocar o slot "Repouso".
12. Ao trocar de modelo, reaplicar `default_idle` do pack se o idle do modelo não estiver no pack.

### Fase 4 — Persistência + subsystem
13. Gravação/leitura completa no `CompanionConfig`.
14. Teste de roundtrip: abrir → mudar pack → salvar → fechar → abrir → pack mantido.
15. `get_selected_archetype()` no controller (futuro uso pelo subsystem/routines).

### Fase 5 — Debug e validação
16. Rodar o loop de debug para os 2 packs, validar status de cada slot.
17. Verificar calibragem de `sit_chair` (-1.18m) e `lie_bed` (marker cama).
18. Confirmar que one-shots não entram em slots de loop sem aviso.
19. Testar transição de pack em runtime (mudar ECO→ÍMPETO→ECO).

### Fase 6 — Expansão futura (fora do escopo imediato)
20. Preview de animações não-idle (walk/dance) no provador via remapeamento estendido.
21. Integração com `AutonomousRoutineSubsystem` para usar o pack como default de rotina.
22. `MirrorStudioSubsystem` consumir o pack para harmonizar o estúdio do espelho.

---

## 8. Debug de Animações (checklist)

### 8.1 Função `_debug_animacoes()` (pseudocódigo)

```gdscript
func _debug_animacoes(pack_id: String) -> Array[Dictionary]:
    var results := []
    for slot_id in ARCHETYPE_PACKS[pack_id]["slots"]:
        var chosen: String = get_slot_choice(pack_id, slot_id)
        var status := "ok"   # ok / warn / error
        var note := ""
        # 1. Existe em IDLE_ANIMATIONS? (preview disponível)
        if not IDLE_ANIMATIONS.has(chosen):
            if _catalog_has(chosen):
                status = "warn"
                note = "FBX no catálogo mas fora de IDLE_ANIMATIONS (somente in-game)"
            else:
                status = "error"
                note = "ID não encontrado no catálogo"
        # 2. Verifica arquivo FBX
        elif not ResourceLoader.exists(IDLE_ANIMATIONS[chosen].path):
            status = "error"
            note = "Arquivo FBX ausente: %s" % IDLE_ANIMATIONS[chosen].path
        # 3. Slots de assento requerem calibragem
        elif slot_id in ["sit", "rest"]:
            status = "warn"
            note = "Requer height_offset (sit=-1.18m, lie=marker cama)"
        # 4. One-shot em slot que espera loop
        elif slot_id in ["fear", "clash", "greet"] and not _is_loop(chosen):
            status = "warn"
            note = "One-shot (LOOP_NONE) — dispara uma vez, não repete"
        results.append({"slot": slot_id, "anim": chosen, "status": status, "note": note})
    return results
```

### 8.2 Itens a verificar manualmente

| Animação | Pack | Risco | Ação |
|----------|------|-------|------|
| `sit_chair` | eco | Altura errada (levita/afunda) | Confirmar `-1.18m` em `companion_seat_calibration.cfg` |
| `lie_bed` | eco | Altura da cama | Confirmar marker `cama` Y=1.20 |
| `terrified` | eco | One-shot em loop | Garantir disparo one-shot no runtime |
| `teeter` | eco | One-shot | Idem |
| `witness` | eco | One-shot | Idem |
| `Belly Dance` | impeto | Preview indisponível | Adicionar a `IDLE_ANIMATIONS` ou marcar in-game |
| `running` | impeto | Preview indisponível | Idem |
| `great_sword_slash` | impeto | One-shot de combate | Garantir one-shot |
| `joyful_jump` | impeto | One-shot | Garantir one-shot |
| `idle_aiming` | impeto | Loop ok | Verificar retarget de braços |

### 8.3 Padrões de loop (fonte: catálogo)

- **LOOP_LINEAR (ok em loop):** `idle`, `walking`, `female_walk_alt`, `running`, `crouch`, `crawling`, `falling`, `sitting_floor`, `sit_chair`, `sit_meeting`, `sitting_talking`, `lie_bed`, `lie_gesture`, `lying_down_deitada`, `praying`, `leaning`, `Thinking`, `Belly Dance`, `bellydancing`, `snake_hip_hop_dance`, `Female Standing Pose`, `talking_01`, `talking_02`, `crying`, `rifle_aiming_idle`, `idle_aiming`, `left_strafe*`, `right_strafe*`.
- **LOOP_NONE (one-shot):** `jump`, `standing_up`, `left_turn`, `right_turn`, `sit_yell`, `joyful_jump`, `Kiss`, `Stroke Shaking Head`, `hand_raising`, `taking_item`, `picking_up`, `taunt`, `great_sword_power_up`, `great_sword_slash`, `firing_rifle`, `shrugging`, `angry`, `terrified`, `witness`, `teeter`, `falling_reaction`, `death`, `dying_alt`.

---

## 9. Riscos e Mitigações

| Risco | Impacto | Mitigação |
|-------|---------|-----------|
| Animações do pack fora de `IDLE_ANIMATIONS` não previewam no provador | UX confusa | Debug mostra ⚠️ "somente in-game"; opção de estender `IDLE_ANIMATIONS` |
| One-shot em slot de loop causa congelamento | Bug visual | Debug detecta e avisa; runtime usa `LOOP_NONE` correto |
| Calibragem de assento quebra ao trocar pack | Pose errada | Slots `sit`/`rest` sempre herdam calibragem do catálogo, não do pack |
| Persistência corrompida | Perda de config | `from_dict` com fallback para defaults |
| Conflito com `model_idle_animations` existente | Duplicidade | Pack define defaults; `model_custom_idles` continua como override por modelo |

---

## 10. Fora do Escopo (deixar claro)

- ❌ **Não mexer no `MirrorStudioSubsystem.gd`** — conforme instrução.
- ❌ Não criar docs em `WHISPER-GODOT/docs/`.
- ❌ Não duplicar lógica existente (usar getters/métodos do controller).
- ❌ Não implementar preview de walk/dance no provador nesta fase (Fase 6 futura).
- ❌ Não alterar o catálogo mestre `.md` (fonte somente leitura).

---

*Plano registrado. Próximo passo: Fase 1 — constante `ARCHETYPE_PACKS` + campos no `CompanionConfig`.*
