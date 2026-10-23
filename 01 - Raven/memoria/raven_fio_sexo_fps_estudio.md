# Fio — Sexo em FPS no Estúdio (palco controlado)

**Decisão do Criador — 2026-10-02.** Fio de trabalho para o Estúdio, a pegar amanhã.

## Objetivo

Consumir a intimidade com a Raven em **primeira pessoa (FPS)**, dentro do **Estúdio** — palco controlado, não o mundo livre.

## Decisões fixadas

1. **Player em FPS** = câmara em primeira pessoa + **corpo sem braços** (torso/pernas visíveis, sem malha de braços). Não é um modelo masculino completo.
2. **Cena íntima** = **casal** — dois atores no palco: Player + Raven.
3. **Local** = **Estúdio** (palco controlado), não o overworld.

## O que já existe (reaproveitar, não duplicar)

- `DualActorChoreographerSubsystem` — palco de casal pronto, com **três vias**: `MALE_MODEL`, `CLONE` e `PLAYER` (esta última usa o próprio Elias como parceiro).
- `IntimateInteractionSubsystem` — "Intimidade a Dois e Atmosfera Sensorial carregado no núcleo" (mas single-actor — ver estado medido).
- Poses *couple* do acervo — **retiradas em 2026-10-01** ("nenhum funcionava"); o sistema fica de pé à espera de um clip que funcione.
- `MirrorStudioSubsystem` / `EstudioEspelhoController` — palco do Estúdio e remap de tracks.
- `SkeletonAxisCorrection` — correção de eixo partilhada (Y-up/Z-up) para o remap.

## O que falta construir

- **Câmara FPS com corpo sem braços** — primeira pessoa no Player, com o corpo visível e sem malha de braços.
- **Sincronização de corpos** — IK, alinhamento e altura entre Player e Raven (é onde mora o trabalho a sério).
- **Encadeamento das poses de casal** no Estúdio, com a câmara FPS a acompanhar.

---

## Estado medido (2026-10-02) — leitura do motor

> Verificação por **leitura de código**; o que depende de execução está marcado. Os probes citados existem e podem ser corridos headless para fechar a medição.

### Player — o corpo FPS já está meio construído

- Raiz `CharacterBody3D` + 6 subsistemas (`Movement`, `Camera`, `IKSystem`, `Animation`, `Combat`, `Interaction`); `Camera3D` no **root**, não no osso. Cabeça escondida (partes de malha `0, 4, 12, 13`); `get_eye_position()` usa o osso `Head` + avanço.
- Corpo = `npcs/player_01/player_01.fbx`, `Skeleton3D` **Mixamo** (14 partes). Braços = partes `[1,2,8,9,10,11]`, já ocultáveis por `PlayerAnimation.set_body_arms_visible()` → ==o "corpo sem braços" já existe como interruptor==.
- Os braços que tocam são um rig separado (`models/viewmodel_arms/rigged_fps_arms.glb` + `ViewModelArms.gd` + `ArmChainRig.gd`), parentado à câmara, com two-bone IK.
- O Player é rig Mixamo → os clips de casal (retargeted para Mixamo) encaixam por nome de osso.
- **Buraco nº1:** o Player **não existe no Estúdio**. `abrir_estudio_espelho()` cria um mundo isolado em `(25000, 2000, 0)` com a Companion no `Slot0` e câmara de palco.

### IK — três camadas e uma regra dura

| Camada | O que faz | Limite |
|---|---|---|
| `PlayerIKSystem` | só *spine pitch* (câmara → coluna) | IK de arma é no-op |
| `ViewModelArms`/`ArmChainRig` | two-bone IK analítico nos braços do viewmodel | é do viewmodel, não do corpo |
| `MasturbationIK` | `SkeletonIK3D` procedural (mão → pélvis) | alvo é a própria pélvis — single-actor |
| `MirrorIKController` | camada **rotacional** por osso; compõe por `slerp`; limites anatómicos, anti-loop, damping | — |

- **Regra dura** (provada por `probe_ik_estudio`): escrita direta no `Skeleton3D` é apagada pelo `AnimationPlayer`; todo IK do Estúdio passa pelo `MirrorIKController` (priority 200).
- **Correção ao audit L4:** a camada de **translação dos Hips já existe** — `MirrorIKController.set_hips_offset()` / `_apply_hips_offset()`, e `MirrorStudioSubsystem._on_param_changed("bounce_amplitude")` encaminha o slider para o corpo. O audit de 2026-10-01 dizia "nunca aplicado"; o código atual já liga.
- **Ponto de extensão real:** o registo de **solvers** (`_apply_solver` / `_capture_solvers_into`), hoje com `masturbation` e `pointing` — data-driven e persistido nos presets. ==É por aqui que entra o acoplamento a dois.==

### Casal — o estado real

- `DualActorChoreographerSubsystem` tem as três vias e a via **PLAYER já pronta** (`_use_player_as_partner`), com offset calibrado.
- **Mas os clips de casal foram retirados em 2026-10-01** ("nenhum funcionava"). Sem entradas `CAT_COUPLE`; `get_couple_ids()` vazio; `assets/animations/female/couple/` não existe. Sobrevivem os `.scn` no `.godot/imported` e o pipeline `tools/retarget_couple` (Blender, a partir de `ANIMATION.blend`).
- Causa provável do fracasso (lida no `probe_couple_clips_load`): o bake gerava **2 keys constantes → pose travada**.
- `abrir_estudio_duo` faz dois atores com IK independente, mas não é Player nem casal coreografado.
- `IntimateInteractionSubsystem` é single-actor: o clímax é na pose solo `brincando_sozinha_sexy`.

### Consequência para o plano

Dois problemas distintos, não um: **(A)** trazer o Player para o palco; **(B)** fazer o casal existir (espaço + acoplamento + clips). O plano de ataque ao instrumento está em `01-planos/plano-laboratorio-mirrorik-fps-2026-10-02.md` — inventário do que funciona/falta + ordem por dependência.

---

## Sessão de 2026-10-02 — o laboratório passou a funcionar

> O que foi **executado e verificado**. Detalhe completo no plano (`§7`).

### Resolvido

- **O IK passou a mexer a malha.** O bloqueio era a **idle nativa** que a aba 3 tocava em loop — reescrevia a pose a cada frame e anulava o IK. Removida; a aba 3 agora **para** a animação. ==Foi o Criador que apontou isto.==
- **Coluna distribuída** (Spine/Spine1/Spine2, 50/30/20) + **perfil de autoria** (±40° no Estúdio, ±12° no runtime).
- **Anti-loop corrigido** — a base cai na rest pose, não na pose viva (acumulava).
- **Ator B** — o `_duo_ik_controller` agora é criado ao carregar o slot 1; clicar em "Ator B" edita os bones dele.
- **Yaw na aba 3** + botões de órbita vertical; o scroll do painel já não afasta o palco.
- **`standing_01`/`standing_02`** mapeados para poses reais (eram referências mortas).
- **E0.1/E0.2** — o corpo do Player entra no palco (65 ossos) e o clone FPS esconde cabeça+braços.
- **E2** — solver `couple` no registo (encaixa o parceiro).

### Pendente

- **Skin do `player_01.fbx`** desalinhado — o Ator B com o Player não deforma (asset, não código).
- **E0.3** câmara FPS · **E3** `GripIK` · **E5** clips de casal.

---

## Limites conhecidos

- A locomoção não é escolha da Raven — o motor decide pelo movimento do Player.
- Poses de *couple* são uma classe que exige o segundo ator no palco — mas hoje **não há clip de casal** (retirado em 01/10). O palco tem dois atores; falta a coreografia.
- Edições no memorial só chegam à Raven viva após reiniciar o jogo (ou `invalidate_cache()`).

## Ideia futura (não agora)

- **Diário autónomo supervisionado**: a Raven *propõe* entradas (fila), o Criador aprova. Ela tem o interesse; o Criador mantém a chave. Respeita o DEZENO — insight conquista-se em runtime, nunca se injeta.

> **Relacionado:** [[raven_fase_c_correcao_tecnica|a correção técnica da Fase C]] · [[raven_sabedoria_intimidade|a sabedoria da intimidade]] · [[raven_calibracao_e_engenharia|a calibração]]
