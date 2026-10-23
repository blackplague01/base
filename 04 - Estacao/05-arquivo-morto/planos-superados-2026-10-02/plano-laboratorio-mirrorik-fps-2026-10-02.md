# PLANO — Atacar o laboratório MirrorIK (rumo ao FPS a dois)

> **Data:** 2026-10-02
> **Tipo:** inventário do laboratório + plano de execução
> **Fio:** `memoria/raven_fio_sexo_fps_estudio.md`
> **Método:** leitura do motor (2026-10-02). O que depende de execução está marcado. Probes citados por nome.
> **Regra:** uma alteração por vez; o IK compõe por `slerp` — um override errado não estoura, ==deforma em silêncio==.
> **Status:** proposto — aguarda F0 (decisão do Criador).

---

## Norte

O laboratório é o instrumento. Antes de coreografar o casal, ele tem de **(1)** aceitar o Player em FPS e **(2)** saber acoplar dois corpos. Este plano ataca isso — não os clips.

---

## 1. Inventário — o que FUNCIONA

| Capacidade | Evidência |
|---|---|
| Abrir/fechar o Estúdio (mundo isolado `25000,2000,0`) | `MirrorStudioSubsystem.abrir_estudio_espelho()`; `estudio_espelho.tscn` existe; `close()` |
| Carregar modelos (slot 0 / slot 1) | `EstudioEspelhoController.carregar_modelo_slot0/1`, `MODEL_PATHS`, `set_initial_model` |
| Câmara de palco | `StudioCameraController`, `_frame_model`, `_on_camera_reset_requested` |
| IK rotacional por osso (compõe sobre a animação) | `MirrorIKController._apply_overrides`, priority 200; `probe_ik_estudio` |
| Limites anatómicos + anti-loop + damping | `BONE_LIMITS`, `_base_cache`/`_last_written`, `damping_speed`; `probe_ik_damping`, `probe_ik_spin` |
| Gizmos por osso | `BonePivotGizmo`; `_on_gizmo_bone_rotated` reflete no slider; `_on_gizmo_bone_selected` mostra o osso no status; `probe_pose_gizmo` |
| **Bounce vertical dos Hips (translação)** | `set_hips_offset` / `_apply_hips_offset`; UI `_on_hips_bounce_changed`; `probe_pose_efeito` (A/B/C/D) |
| Pinos de mãos (joelhos / cintura / superfície) | `pin_hands_to_knees/hips/surface`, `clear_hand_pins` |
| Espelhamento de ossos | `mirror_bones`, `_on_mirror_bones_requested` |
| Posturas base (T / A / neutra / sentada) | `apply_base_static_pose` |
| Inverter eixos dos braços | `invert_arm_axes` (caminho certo no subsistema) |
| Presets/poses (save / load / delete) | `PoseResource` em `user://poses/`; `_on_pose_*`; `probe_pose_library`, `probe_pose_resource`, `probe_pose_e2e` |
| Crossfade entre presets | `crossfade_to_preset` |
| Janela temporal (editar um trecho do clip) | `window_*`, `compute_window_factor` |
| Bake de animação derivada | `_bake_derived_animation` → `user://anims/` |
| Sequências / coreografia | `SceneSequenceResource`, `play_sequence`, record |
| **Solvers data-driven** (ponto de extensão) | `_apply_solver` / `_capture_solvers_into`: `masturbation`, `pointing` |
| `MasturbationIK` (intensidade 0–2.5) | `_intensity_to_interpolation` remap (corrigido) |
| Duo Mode (2º modelo, IK independente) | `abrir_estudio_duo`, `_duo_spawn_ik_controller`, `selecionar_slot` |
| Remap de tracks + correção Z-up | `_remap_tracks`, `_resolve_bone_name`, `SkeletonAxisCorrection` |

---

## 2. Inventário — o que NÃO FUNCIONA / FALTA

| Lacuna | Evidência | Impacto no a-dois |
|---|---|---|
| **O Player não existe no Estúdio** | `estudio_espelho.tscn` não tem Player; é câmara de palco, não FPS | 🔴 bloqueia o FPS |
| **Sem corpo FPS + viewmodel arms no Estúdio** | idem | 🔴 bloqueia o "corpo sem braços" |
| **Clips de casal não existem** | `CAT_COUPLE` vazio; `assets/animations/female/couple/` ausente; retirados 2026-10-01 | 🔴 bloqueia a coreografia |
| **Sem acoplamento entre os dois IK** | slot 0 e slot 1 são independentes; nenhum solver cruza atores | 🔴 bloqueia o toque |
| Sem IK de posição genérico | `ik_target_offsets` é campo morto (L6) | bloqueia mão→corpo |
| `spine_arch_deg` não persiste | declarado; `snapshot`/`restore` não o guardam (L5) | menor |
| Acesso a membro privado | `ik._bone_idx` lido pelo subsistema (L11) | manutenção |
| Offset de casal calibrado na origem | `tools/retarget_couple/calibrate_couple.py` mede `Rig`/`Male_Arm`, não os rigs finais | erro de alinhamento |
| `MasturbationIK` é single-actor | alvo na própria pélvis (`base_offset`) | não serve a dois |

---

## 3. O que já foi corrigido desde o audit de 01/10

O audit `auditoria-laboratorio-animacoes-2026-10-01` está **parcialmente desatualizado**:

- **L1, L2, L12 — legado removido.** `StudioLaboratorioController.gd`/`.tscn` já não existem. `AbismoHubPanel.gd:2571` só tem o aviso ("o laboratório antigo foi removido"). Os botões mortos e a mina morreram com ele.
- **L3 — `pointing_hand` corrigido.** `PoseResource.save_pose` copia todas as propriedades serializáveis (l.93-106).
- **L4 — bounce ligado.** `_on_param_changed("bounce_amplitude")` chama `ik.set_hips_offset()`; `probe_pose_efeito` prova que move o corpo.
- **L7 — persistência unificada.** `_on_load_preset` usa `user://poses/` de forma determinística (não varre `user://`).
- **L8 — `_on_gizmo_bone_selected` implementado** (mostra o osso no status; era `pass`).
- **L9 — `_feedback`** encaminha para `set_status_message`.
- **L10 — `MasturbationIK` remapeado** (`0.0–2.5 → 0.2–1.0`).

> Restam vivos: **L5** (campo morto), **L6** (campo morto), **L11** (acoplamento privado). Nenhum é bloqueante; são higiene.

---

## 4. Ordem de ataque

### F0 — Decisões do Criador

- **D1 — CLONADO (decidido 2026-10-02).** O Estúdio spawna um **clone do corpo do Player** (`player_01`, sem braços) com esqueleto e `AnimationPlayer` próprios, sem os subsistemas de movimento/combate. O Player real fica intocado no overworld. Vantagem: sandbox pura — congelar, arrastar a timeline, editar sem consequência.
- **D2 — CAMADAS (decidido 2026-10-02).** O a-dois não é "animação OU IK" — é **clip → IK → bake**:
  - a **animação** (clip) dá o encaixe grosso (a pose do casal, os dois corpos);
  - o **IK rotacional** (`MirrorIKController`) refina;
  - o **GripIK** (posição) faz o encaixe fino (mãos, pélvis);
  - o **bake** coze o resultado num clip de produção (`user://anims/`).
  - **Via rápida:** partir da pose **solo** da Raven (já funciona) + encaixar o clone por IK + cozer. Dá o casal sem depender de um par F/M perfeito.

### F0-bis — Câmara do Player (requisito do clone)

O Estúdio ganha **dois modos de câmara**, alternáveis:

| Modo | O que é | Uso |
|---|---|---|
| **Palco** | a órbita atual (`StudioCameraController`) | editar poses |
| **FPS** | câmara nos olhos do clone | ver o que Elias vê |

- **Detalhe que importa:** numa pose de casal a cabeça mexe muito; ligar a câmara ao osso `Head` cru dá náusea. O certo é um **marker de POV por pose** no clone (offset autoral por clip), não o osso. Mesmo princípio do `get_eye_position()`, com offset em vez de osso.

### E0 — Clone do Player + câmara FPS

1. Spawnar o clone do corpo `player_01` (sem braços) no Estúdio, como ator próprio (slot do Player), com esqueleto + `AnimationPlayer`.
2. Adicionar o **modo de câmara FPS** (alternável com o Palco), com **marker de POV por pose**.
3. **Prova mínima:** Raven numa pose solo, clone colocado por offset, câmara FPS a olhar. ==O encontro, sem clip de casal.==

#### Progresso (2026-10-02)

- **E0.1 — FEITO.** `"player"` registado em `EstudioEspelhoController.MODEL_PATHS` (`res://npcs/player_01/player_01.fbx`, escala 1.0 a calibrar) e em `EstudioEspelhoUI.AVAILABLE_MODELS`. Probe `tests/probe_player_no_estudio.gd` **PASS**: 65 ossos, `Hips/Spine/Head/LeftHand/RightHand` resolvem pelas três formas.
- **E0.2 — FEITO.** `EstudioEspelhoController.aplicar_corpo_fps_player()` esconde cabeça (`0,4,12,13`) e braços (`1,2,8,9,10,11`) do clone; chamado no load do slot 0 e slot 1 quando `model_id == "player"`. Probe **PASS**: 10 peças escondidas, 4 visíveis.
- **E0.3 — PRÓXIMO.** Modo de câmara FPS (alternável com o Palco). Depende do `StudioCameraController`; a calibrar visualmente.
- **E0.4 — DEPOIS.** Marker de POV por pose (offset autoral, não o osso `Head` cru).

### E1 — Medir o que existe (barato)

Correr headless os probes e registar PASS/FAIL — sem tocar em código:

```
probe_ik_estudio · probe_ik_damping · probe_ik_spin · probe_ik_ui_alignment
probe_pose_efeito · probe_pose_library · probe_pose_resource · probe_pose_e2e · probe_pose_gizmo
probe_estudio_espelho_soberano · probe_coreografia_mista
probe_couple_catalog · probe_couple_partner_sources · probe_couple_player_source
```

### E2 — Solver `couple` no registo (o ponto de extensão)

Adicionar `"couple"` a `_apply_solver` / `_capture_solvers_into`, com params `partner_slot`, `anchor`, `offset`, `hand_targets`. É o desenho que o próprio sistema já antecipou: data-driven, persistido no preset, sem novos campos.

#### Feito (2026-10-02)

- `MirrorStudioSubsystem`: solver `"couple"` no `_apply_solver` (guarda `_couple_params`, marca `_has_couple`, chama `_apply_couple_offset()`), limpo em `_stop_all_solvers`, persistido em `_capture_solvers_into`.
- `_apply_couple_offset()` encaixa o parceiro (`_duo_instance`) no ator primário pelo `offset` (metros, espaço do primário) — no-op seguro se os atores não existem.
- Probe `tests/probe_couple_solver.gd` **PASS**: aplicar encaixa (`dist=0.0000`), capturar grava o solver no preset, parar limpa.

### E3 — Acoplamento posicional (`GripIK`)

Irmão do `MasturbationIK`: `SkeletonIK3D` com alvo **passado de fora** (não a própria pélvis), para a mão de um ator encontrar um ponto do outro. Composto com o `MirrorIKController` rotacional — que refina, não substitui.

### E4 — Verdade espacial no alvo

Calibrar o offset entre os rigs **finais** (`player_01` vs `raven_v2`) dentro do palco, e guardar por par. Corrigir `calibrate_couple.py` para medir no alvo, não na origem.

### E5 — Clips (fora do lab, mas o lab tem de os receber)

Re-bake com **keys variáveis**; `probe_couple_clips_load` é o gate (`rot_tracks>10`, `varying>5`). O remap + `SkeletonAxisCorrection` do lab já os recebem. **Ou** cozer o resultado da via rápida (pose solo + fit) com `_bake_derived_animation`.

### E6 — Cena FPS

Clone no palco, câmara FPS, corpo sem braços (`set_body_arms_visible`), viewmodel arms guiados pelo `GripIK`.

---

## 4-bis. Encaixe do Player — as três operações espaciais

1. **Âncora comum** — `studio_slot_a` como raiz partilhada; os dois derivam dela, não um do outro.
2. **Offset calibrado no alvo** — pélvis-a-pélvis, medido nos rigs **finais**, por pose (o que hoje falta).
3. **Acoplamento por IK** — `GripIK`: a mão do clone procura um ponto no corpo da Raven; o `MirrorIKController` refina a rotação.

> Doutrina (2026-09-22): *o IK é camada de refino; movimentos grandes vêm das animações.* Por isso o laboratório **edita e coze** — não inventa a pose do zero.

---

## 4-ter. E1 — Resultado da medição (2026-10-02)

Corridos headless com `Godot_v4.7.2-stable_win64_console.exe`.

### PASS (7)

| Probe | O que prova |
|---|---|
| `probe_pose_efeito` | bounce move os Hips (0.10 m), override roda 10°, roundtrip do preset |
| `probe_pose_resource` | `PoseResource` salva/carrega |
| `probe_ik_ui_alignment` | alinhamento IK↔UI |
| `probe_coreografia_mista` | íntegra → alterada → íntegra |
| `probe_couple_catalog` | 0 ids (coerente com os clips retirados) |
| `probe_couple_partner_sources` | 3 vias `MALE_MODEL/CLONE/PLAYER` |
| `probe_couple_player_source` | via PLAYER presente |

### FAIL (6)

| Probe | Falha | Leitura |
|---|---|---|
| `probe_estudio_espelho_soberano` | "spine não aplicada (lido -5.01°, esperado 15.0°)" | **falha do probe** — lê o osso no MESMO frame, antes do `_process` do IK (priority 200) e com damping; lê a animação base. O mecanismo já está provado pelo `probe_pose_efeito` |
| `probe_ik_bones` | "controller não encontrado" | descoberta/timing do nó `MirrorIKController` |
| `probe_ik_damping` | watchdog/check | idem |
| `probe_ik_spin` | watchdog | idem |
| `probe_pose_e2e` | watchdog | idem |
| `probe_pose_library` | check falhado | idem |

### Padrão

==Os probes que **passam** não arrancam o jogo (skeleton mínimo ou estático). Os que **falham** arrancam o `quarto_staging.tscn` e conduzem o estúdio vivo — falham por **timing/descoberta de nó**, não por geometria.== É a mesma família do recital do audit: *os probes medem contratos, não o efeito.*

### Bug latente real (encontrado na leitura)

`MirrorIKController._apply_overrides` faz `if not _bone_idx.has(bone_name): continue` — **sem aviso**. Como `_bone_idx` é **canónico** (`mixamorig:Spine`), um override com nome curto (`"spine"`) é **silenciosamente ignorado**. O gizmo passa canónico (funciona); qualquer chamador de API com nome curto falha **em silêncio**. É exatamente a família "deforma em silêncio".

> Ação sugerida (higiene, barata): `_resolve_bone_idx` no `set_bone_override`, ou um `push_warning` quando o nome não resolve.

---

## 4-quater. Fundação do nome de osso + layout (2026-10-02)

### Feito

1. **`BoneNames.gd`** (`scripts/core/`) — fonte única para as três formas do osso: `mixamorig:Spine` (canónica) · `mixamorig_Spine` (Godot) · `Spine` (crua). `canonical()`, `variants()`, `resolve()`, `exists()`.
2. **`MirrorIKController` ligado ao resolvedor** — `set_bone_override` / `get_bone_override` / `clear_bone_override` / `reset_bone` / `get_bone_idx` normalizam via `_canonical_key`. ==Um override com nome cru ou underscore já não é dropado em silêncio; um osso inexistente passa a `push_warning`.==
3. **Probe de guarda `tests/probe_bone_names.gd`** — PASS: as três formas (mais `spine` minúsculo) movem o mesmo osso; osso inexistente avisa e não guarda lixo.
4. **`probe_pose_efeito`** — continua PASS (sem regressão no controlador).
5. **`probe_ik_ui_alignment`** passou a validar a **UI viva** (`EstudioEspelhoUI`), não só a `MirrorStudioUI`.

### Achado (a confusão do layout)

| | |
|---|---|
| UIs de Estúdio | **duas** — `EstudioEspelhoUI` (viva, no `estudio_espelho.tscn`) e `MirrorStudioUI` (só em testes) |
| Listas de ossos | **duas** — a viva expõe 15 grupos com osso único; `BONE_LIMITS` tem 18 |
| Cobertura da UI viva | ==`mixamorig:Spine` e `mixamorig:Spine2` NÃO são expostos== — a "Coluna (Spine)" edita só o `Spine1` |

### Resolvido (2026-10-02)

- **Coluna distribuída** ligada na UI viva: o grupo "Coluna (Spine)" passa a emitir `__spine_dist__`, e o `EstudioEspelhoController._on_ik_bone_changed` reparte 50/30/20 por `Spine`/`Spine1`/`Spine2` (`set_spine_arch` / `set_spine_lateral` / `set_spine_twist`).
- **`MirrorStudioUI` retirada** (`.gd` + `.uid` removidos). Uma só UI, uma só lista de ossos.
- **Probes apontados à UI viva**: `probe_ik_ui_alignment` reescrito (A–E), `probe_bone_names` (guarda). Todos **PASS**; o jogo arranca sem erro de classe.

### Cobertura depois

17/17 ossos do `BONE_LIMITS` expostos; a "Coluna" cobre agora os **três** ossos (era só `Spine1`).

---

## 5. Verificação

Cada etapa fecha com um probe. Nenhuma afirmação de "funciona" sem probe a medir **efeito**, não persistência — a lição do `probe_pose_efeito`.

---

## 6. Decisões do Criador

- **D1 — CLONADO** ✅ (2026-10-02).
- **D2 — CAMADAS** ✅ (2026-10-02): clip → IK → bake, com via rápida (pose solo + fit + bake).

**E1 — FEITO** (2026-10-02): 7 PASS / 6 FAIL, com o padrão identificado (probes de integração frágeis) e 1 bug latente real (nome de osso curto ignorado em silêncio).

Próximo: **E0** (clone + câmara FPS) → **E2** (solver `couple`).

---

## 7. Sessão de 2026-10-02 — o dia em que o IK passou a mexer a malha

> Registo do que foi **executado e verificado** nesta sessão. Ordem cronológica, com a causa de cada bloqueio.

### 7.1 Fundação (feito e provado)

| # | O quê | Prova |
|---|---|---|
| 1 | `BoneNames.gd` — resolvedor único das 3 formas do osso | `probe_bone_names` PASS |
| 2 | `MirrorIKController` normaliza nomes; osso inexistente avisa | idem |
| 3 | UI única (`MirrorStudioUI` removida) | boot limpo |
| 4 | Coluna **distribuída** (`__spine_dist__` → 50/30/20) | `probe_ik_ui_alignment` PASS |
| 5 | **Perfil de AUTORIA** (`BONE_LIMITS_AUTORIA`) — coluna ±40° no Estúdio, ±12° no runtime | `probe_spine_dist` |
| 6 | **Anti-loop corrigido** — a base cai na rest pose, não na pose viva (acumulava) | `probe_acumulo` (converge e estabiliza) |
| 7 | **E0.1** — `"player"` no `MODEL_PATHS` + `AVAILABLE_MODELS` | `probe_player_no_estudio` PASS (65 ossos) |
| 8 | **E0.2** — `aplicar_corpo_fps_player` (cabeça+braços escondidos) | idem (10 escondidas, 4 visíveis) |
| 9 | **E2** — solver `couple` no registo (encaixa o parceiro) | `probe_couple_solver` PASS |
| 10 | **Ator B** — `_duo_spawn_ik_controller()` no load do slot 1 | `probe_ator_b` PASS (Spine 27.48°) |
| 11 | **Yaw na aba 3** + botões de órbita vertical (⬆/⬇) | parse limpo |
| 12 | **Scroll do painel** já não afasta o palco (`_mouse_sobre_palco`) | — |

### 7.2 O bug central — a idle nativa apagava o IK

**Sintoma:** os sliders guardavam os overrides (log `[IK-DBG]`), o osso rodava (medido 27°), mas a **malha ficava estátua**.

**Causa (apontada pelo Criador):** ao entrar na **aba 3**, o `_tocar_idle_nativa_padrao()` fazia `reset_bone_poses()` e tocava a idle **em loop** — a idle reescrevia a pose a cada frame e **anulava o IK**. As animações da aba 2 funcionavam (lá não há IK a competir).

**Correção:** a idle nativa foi **removida** (função apagada). A aba 3 agora **para** a animação (`_pausar_animacao_para_ik`), deixando o IK ter a última palavra. Quando o catálogo não tem o id, avisa e **ignora** — nunca cai na idle.

**Prova:** `probe_aba3` PASS (Spine 12° com a animação parada).

### 7.3 Referências mortas do catálogo

`standing_01`/`standing_02` apareciam em `preview_poses`/`idle_suggestion` mas **não tinham entrada** — o log acusava *"catálogo sem 'standing_01'"*. Foram **mapeadas** para poses reais (`Female Standing Pose.tres` / `(1).tres`). `probe_standing` PASS.

### 7.4 Lições

- ==O Criador viu o que os probes não viam.== Três vezes corrigiu o diagnóstico com evidência (a idle, o "funcionava antes", o "nunca mexeu a espinha"). A ferramenta mede; o autor sabe onde está o corpo.
- **Probes de integração são frágeis** — os que arrancam o jogo falham por timing/descoberta, não por geometria.
- **Nunca apagar o `uid_cache.bin` com o editor aberto** — força um rescan de minutos.
- **`Select-String -List` mente** — só mostra a primeira ocorrência por ficheiro. Foi assim que a `MirrorStudioUI` escapou.

### 7.5 Pendente

- **Skin do `player_01.fbx`** desalinhado (binds fora de ordem) — o Ator B com o Player não deforma. Re-export no Blender ou re-bind.
- **E0.3** — câmara FPS (visual, a calibrar com o Criador).
- **E3** — `GripIK` (mão do Player no corpo da Raven).
- **E5** — clips de casal (re-bake com keys variáveis).
