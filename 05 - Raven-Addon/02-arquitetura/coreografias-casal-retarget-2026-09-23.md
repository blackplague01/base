# Coreografias de Casal (CAT_COUPLE) — Pipeline de Retarget & 2º Ator

> **Data:** 2026-09-23 · **Status:** ⚠️ SEM CLIPS — todos os FBX de casal retirados em 2026-10-01 (ver §6); o **sistema** (subsystem, helpers, probes) permanece de pé
> **Origem:** pack `Downloads\ANIMATION\ANIMATION.blend` (Genesis 9 / Rigify, Daz Z-up).
> **Destino:** `addons/raven_copilot/assets/animations/female/couple/` (Mixamo 67 bones).

---

## 1. O que foi feito

O Mirror/Companion era **single-actor** (uma Raven, um Skeleton, um AnimationPlayer;
poses íntimas solo: `brincando_sozinha_sexy`, etc.). As coreografias de casal do pack
original exigem **dois corpos**. Este pipeline importa essas coreografias e adiciona o
scaffolding para um **2º ator**.

### 1.1 Retarget Rigify → Mixamo

| Problema | Solução aplicada |
| :--- | :--- |
| Esqueleto de origem Daz/Genesis9 Rigify (455/557 bones, prefixos `DEF-`/`ORG-`/`MCH-`) | Mapeamento de **24 ossos canónicos** Rigify(DEF) → Mixamo |
| Orientação **Z-up** (Daz) vs **Y-up** (Mixamo) | Conversão `X=X, Y=Z, Z=−Y` |
| Escala **metros** vs **centímetros** | Fator ×100 |
| Hierarquias diferentes | Retarget por **rotação GLOBAL** (`COPY_TRANSFORMS` + correção de `matrix_basis`) — preserva alinhamento world-space |
| Animações desconectadas (T-pose) | Relink das actions aos rigs antes do bake |

Mapeamento usado (`tools/retarget_couple/`):

```
DEF-spine        → mixamorig:Hips
DEF-spine.001-.003 → mixamorig:Spine, Spine1, Spine2
DEF-spine.004/.005 → mixamorig:Neck, Head
DEF-shoulder/upper_arm/forearm/hand .L/.R → mixamorig:Left/Right Shoulder/Arm/ForeArm/Hand
DEF-thigh/shin/foot/toe .L/.R → mixamorig:Left/Right UpLeg/Leg/Foot/ToeBase
DEF-breast .L/.R → mixamorig:Breast_L/R
```

### 1.2 Clips importados (14 FBX, ~5.4 MB)

| ID canónico | Clip feminino | Clip masculino (partner) |
| :--- | :--- | :--- |
| `couple_standing` | `couple_standing_f.fbx` | `couple_standing_m.fbx` |
| `couple_spooning` | `couple_spooning_f.fbx` | `couple_spooning_m.fbx` |
| `couple_recowgirl` | `couple_recowgirl_f.fbx` | `couple_recowgirl_m.fbx` |
| `couple_fullnelson` | `couple_fullnelson_f.fbx` | `couple_fullnelson_m.fbx` |
| `couple_missionary` | `couple_missionary_f.fbx` | `couple_missionary_m.fbx` |
| `couple_pov` | `couple_pov_f.fbx` | `couple_pov_m.fbx` |
| `couple_bj` | `couple_bj_f.fbx` | — (sem par no pack) |
| `couple_cowgirl` | `couple_cowgirl_f.fbx` | — (sem par no pack) |

> **Limitação do asset de origem:** `Missionary M` e `POV M` são **byte-idênticos** no
> `.blend` original; `ReCowgirl M`/`Full Nelson M` partilham Hips/Spine mas diferem nos
> braços. Não é defeito do retarget.

---

## 2. Calibração de casal (offset do 2º ator)

Para cada par, mediu-se a **posição relativa dos Hips** (masculino − feminino),
em Y-up/cm, média do clip (`couple_offsets.json` ao lado dos FBX):

| ID | partner_offset (X, Y, Z) [cm] |
| :--- | :--- |
| `couple_standing` | (−15.164, −100.798, 26.309) |
| `couple_spooning` | (−1.853, −109.705, 32.255) |
| `couple_recowgirl` | (0.085, −71.403, 46.095) |
| `couple_fullnelson` | (0.085, −71.403, 46.095) |
| `couple_missionary` | (0.376, 17.606, 111.86) |
| `couple_pov` | (0.376, 17.606, 111.86) |
| `couple_bj` / `couple_cowgirl` | (0, 0, 0) — sem par |

Conversão Godot: `X = off.x/100`, `Y = off.y/100`, `Z = −off.z/100` (ver
`DualActorChoreographerSubsystem._apply_partner_offset`).

---

## 3. Arquitetura do 2º ator

**`DualActorChoreographerSubsystem`** (`subsystems/`) — subsystem opcional e sob demanda,
com **três vias de parceiro** (automáticas por prioridade, ou forçadas por comando):

| Via | Quando | Como |
| :--- | :--- | :--- |
| **`MALE_MODEL`** | existe um modelo masculino dedicado | instancia `assets/models/male/male_v2.fbx` (ou `.glb`) |
| **`CLONE`** | fallback seguro (sempre que há `raven_v2`) | instancia uma cópia do `raven_v2.fbx` (mesmo rig 67) |
| **`PLAYER`** | "IK Player" — usar Elias como parceiro | assume o Player existente (já tem rig Mixamo), guarda e restaura o estado |

Prioridade automática: `MALE_MODEL > CLONE > PLAYER`.

API:
- `set_partner_source(MALE_MODEL|CLONE|PLAYER)` / `set_partner_source(-1)` = auto
- `spawn_partner()` — obtém o 2º ator na via escolhida
- `play_couple(anim_id)` — toca o clip feminino na Raven **e** o clip `partner` no
  parceiro, alinhados pelo `partner_offset`
- `stop_couple()` — remove o clone/modelo **ou restaura o Player** (anim/posição/rotação)
- `execute_command`: `play | stop | spawn | despawn | status | list | source | restore`
- `source male|clone|player|auto` força a via em runtime

> **Nota "IK Player":** o Player (`player_01.fbx`) já usa o rig Mixamo
> (`mixamorig_*`), portanto **o clip masculino encaixa sem retarget**. Usar o Player
> como parceiro não duplica malha nenhuma — é a via mais leve quando Elias deve
> participar da cena.

Helpers no catálogo (`CompanionAnimationCatalog`):
`is_couple()`, `get_partner_path()`, `get_partner_offset()`, `get_couple_ids()`,
constante `CAT_COUPLE`.

---

## 4. Verificação

| Verificação | Comando | Resultado |
| :--- | :--- | :--- |
| Parse `CompanionAnimationCatalog.gd` | `--check-only` | **limpo** |
| Parse `DualActorChoreographerSubsystem.gd` | `--check-only` | **limpo** |
| Probe catálogo | `tests/probe_couple_catalog.gd` | **PASS** (8 ids, 6 pares, tags resolvem) |
| Probe 3 vias | `tests/probe_couple_partner_sources.gd` | **PASS** (enum 3 vias, clone existe) |
| Probe integração | `tests/probe_couple_player_source.gd` | **PASS** (subsystem no manager, status ok) |
| Boot headless | `--quit-after` | **exit 0**, 0 SCRIPT ERROR |
| Paths do catálogo | verificação de ficheiros | **14/14 FBX + 6 partners existem** |

---

## 5. Limitações & próximos passos

- **Fidelidade:** a rotação global casa, mas as proporções Genesis 9 ≠ Raven V2 → pode
  haver **penetração leve**; afinar com o `partner_offset` por clip/marker.
- **Face/dedos:** o Mixamo 67 não tem jaw/tongue; esses canais perdem-se (a cabeça usa
  GazeTracking).
- **Ponto fixo:** estes clips são para palco (espelho/cama), coerente com a doutrina do
  Mirror Studio (só rotação + offset de Hips).
- **Via MALE_MODEL inativa:** não há modelo masculino em `assets/models/male/` — a via
  só ativa quando um FBX/GLB masculino Mixamo for colocado lá. Enquanto isso, o sistema
  usa `CLONE` ou `PLAYER`.
- **Ainda não ligado ao `IntimateInteractionSubsystem`** — a cena de casal é invocada via
  `DualActorChoreographerSubsystem.play_couple()`; integrar na state machine íntima é um
  passo seguinte.

---

## 6. Atualização 2026-10-01 — clips retirados, sistema de pé

Nenhum clip de casal funcionava. Decisão do Criador: **retirar os FBX**,
**manter o sistema**. O `DualActorChoreographerSubsystem`, os helpers do catálogo
(`is_couple`, `get_partner_path`, `get_partner_offset`, `get_couple_ids`), a
constante `CAT_COUPLE`, os 4 probes e os filtros "Casal" das UIs **continuam** —
prontos para quando um clip voltar a funcionar.

### O que foi retirado

Os **14 FBX** de `addons/raven_copilot/assets/animations/female/couple/` (a pasta
inteira) e o `couple_offsets.json`. No `CompanionAnimationCatalog.gd`, as **20
entradas** `CAT_COUPLE` (7 de alto nível + 13 `_f`/`_m`). Os binários foram
**quarentenados** — não apagados — em
`%TEMP%\opencode\removidos_couple_2026-10-01\` (e os cowgirl em
`removidos_cowgirl_2026-10-01\`). Não estão no git.

### Porque o `couple_cowgirl` saiu primeiro

Antes da decisão geral, três factos medidos já condenavam o cowgirl:

1. **`couple_cowgirl` e `couple_cowgirl_alt` eram byte-idênticos.** MD5 iguais
   (`_f` = `6382B725…`, `_m` = `F7E2E169…`). A "variação alt" era uma **cópia**,
   e o catálogo descrevia-a como *"pose alternativa"* — mentira.
2. **O `bone_map_tres` apontava para um ficheiro inexistente**
   (`res://cowgirl_alt_bone_map.tres`). O mapa foi consumido *offline* no
   retarget; nunca viveu no projeto.
3. **A conversão `alt` sobrepôs o cowgirl original**, que só sobrevivia no
   `couple_cowgirl_f.fbx.bak`.

### Estado do sistema hoje

`get_couple_ids()` devolve `[]`; `is_couple()` devolve `false` para tudo. O
subsystem arranca (*"Palco de casal pronto (vias disponíveis: MALE_MODEL, CLONE)"*)
e não encontra nada para tocar. O `probe_couple_catalog.gd` foi reescrito para
medir **invariantes** (não uma contagem fixa) e passa vazio:
`[PROBE CASAL] IDs de casal: 0 -> []` → **PASS**.

> **Nota sobre o §4.** A tabela dizia "probe PASS (8 ids, 6 pares)". Isso deixou
> de ser verdade quando as entradas `_f`/`_m` foram acrescentadas —
> `get_couple_ids()` devolve **todas** as entradas `CAT_COUPLE`, e o probe
> comparava com um `8` fixo. Já estava desatualizado **antes** desta remoção;
> agora mede invariantes e não um número.

### Para repor um clip

Pôr o par `_f`/`_m` em `assets/animations/female/couple/` e re-acrescentar a
entrada em `ANIMATIONS` (`category: CAT_COUPLE`, `partner`, `partner_offset`).
A auto-discovery apanha o `.fbx` sozinha, mas o **par** e o **offset** são
declarados à mão.

---

*Pipeline de retarget em `tools/retarget_couple/` (Blender 5.1). Documento de arquitetura —
atualizar antes de alterar o código.*
