# Auditoria — 2026-09-28 — Bake/Rig, SkeletonPath, Movimento do Cósmico e Catálogo de Animações

**Data:** 2026-09-28
**Escopo:** `addons/raven_copilot/` — pipeline de rig/bake (`tools/autorig/AutoRigCore.gd`), Estúdio Espelho (`scripts/studio/`, `ui/studio/`), Guarda-Roupa (`scripts/wardrobe/`, `subsystems/GuardaRoupaSubsystem.gd`, `subsystems/ArchetypeSubsystem.gd`), Companion runtime (`scripts/core/CompanionEntity.gd`, `CompanionManager.gd`, `CompanionAnimationCatalog.gd`) + assets `npcs/`.
**Objetivo:** Registrar a causa-raiz e as correções do dia — "modelos bakeados não animavam", "Cósmico com textura quebrada/flutuando/movimento de corvo" e a padronização de ids de animação por entidade.

---

## 1. Resumo Executivo

| # | Severidade | Achado | Status |
|---|---|---|---|
| 1 | 🔴 Crítico | Meshes bakeados ficavam em **T-pose em todo lugar** (`skeleton = "../Skeleton3D"` inválido) | ✅ Corrigido no bake + 3 modelos legados |
| 2 | 🟠 Alto | **Cósmico reescalado como corvo** (`fit_target_size=0.8` herdado) | ✅ `fit_native_enabled` |
| 3 | 🟠 Alto | Cósmico/child no **ramo "nativo"** (voo) — movimento errado | ✅ Ramo restrito ao corvo |
| 4 | 🟠 Alto | **Bake corrompido** por landmarks no espaço errado (Estúdio em `25000,2000`) | ✅ Conversão via GizmoContainer |
| 5 | 🟡 Médio | Textura do Cósmico quebrada (arquivos intrusos na pasta) | ✅ Scanner blindado |
| 6 | 🟡 Médio | Estúdio reexibia o modelo **antigo** após forjar (cache) | ✅ `CACHE_MODE_REPLACE` |
| 7 | 🟡 Médio | Moveset tocava id inválido (`"padrao"`) → modelo parado | ✅ Idle nativa + fallback |
| 8 | 🟡 Médio | Guarda-Roupa não sincronizava o Repouso com o Estúdio | ✅ Lê `model_idle_animations` |
| 9 | 🔵 Baixo | `creepy_idle` (pose estranha) e `agony` com nome confuso | ✅ Removida / renomeada + aliases |
| 10 | 🔵 Baixo | Cósmico/child bloqueados por gate | ✅ Liberados (`default`) |

---

## 2. 🔴 Crítico — Meshes bakeados travados em T-pose (SkeletonPath inválido)

**Arquivos:** `tools/autorig/AutoRigCore.gd` (`bake_model_scene`), modelos `npcs/*/*_model.tscn`.

**Problema:** o bake reparenta cada `MeshInstance3D` para **dentro** do `Skeleton3D`:
```
Model
└── Skeleton3D
    ├── tripo_part_0  (MeshInstance3D)
```
mas gravava `mi.skeleton = NodePath("../Skeleton3D")`. Partindo de um **filho** do esqueleto, resolve para `Skeleton3D/Skeleton3D` (inexistente) → o **renderer nunca deforma** → modelo congelado na pose de descanso em Estúdio, Guarda-Roupa e mundo.

**Por que passou:** os probes validavam a deformação **pela matemática** (`Σ w·(bone_global_pose·bind_pose)·v`), não pelo renderer.

**Correção:**
```gdscript
skel.add_child(mi)
mi.transform = Transform3D.IDENTITY
mi.skeleton = mi.get_path_to(skel)   # → NodePath("..")
```

**Modelos corrigidos:**

| Arquivo | Meshes | Ação |
|---|---|---|
| `npcs/child/child_model.tscn` | 14 | Re-bakeado (65 ossos) |
| `npcs/sue/sue_model.tscn` | 18 | `skeleton` → `".."` |
| `npcs/raven_v2/raven_v2_model.tscn` | 12 | `skeleton` → `".."` |
| `npcs/nocteserper/nocteserper_model.tscn` | 2 | `skeleton` → `".."` |

**Status: ✅ CORRIGIDO.** Verificado: `mi.get_node_or_null(mi.skeleton) is Skeleton3D` = OK nos quatro; varredura do projeto sem `NodePath("../Skeleton3D")`.

---

## 3. 🟠 Alto

### 3.1 Bake corrompido — landmarks no espaço errado
**Arquivo:** `scripts/studio/EstudioEspelhoController.gd` (`_on_rig_bake_requested`)

O Estúdio é instanciado isolado do mundo em **`(25000, 2000, 0)`** (`MirrorStudioSubsystem.gd:425`). Os marcadores vivem no `GizmoContainer` (espaço do Estúdio), mas a conversão usava só o transform do **modelo** — somando `-25000/-2000` a todos os landmarks (ossos iam para y≈−1176).

**Correção:** converter marcador → espaço local do modelo com o transform do **container de gizmos**:
```gdscript
var gizmo_to_model := _actor0_instance.global_transform.affine_inverse() * _gizmo_manager.global_transform
```
**Status: ✅ CORRIGIDO** (validado com o cenário real em 25000,2000).

### 3.2 Cósmico reescalado como corvo (`fit_target_size`)
**Arquivos:** `scripts/core/CompanionEntity.gd`, `CompanionManager.gd`

`CompanionEntity.fit_target_size` tem default **`0.8`** (valor do **corvo**) e `_fit_native_model()` era chamado para **todo** modelo nativo em `set_model_scale/set_model_offset_y`. O Cósmico (sem `fit_target_size` na whitelist) herdava 0.8 e era reescalado como pássaro (`0.8 × 2.2/3.0 ≈ 0.587`).

**Correção:** flag `fit_native_enabled` (default `false`), ligada **só** para quem declara `fit_target_size` (corvo/homúnculo). Cósmico/child voltam a escala/offset de humanoide.
**Status: ✅ CORRIGIDO.**

### 3.3 Cósmico/child no ramo "nativo" (voo)
**Arquivo:** `scripts/core/CompanionEntity.gd`

`_setup_model_and_animations()` classificava **Cósmico e child como nativos** (hardcoded por nome):
```gdscript
var is_cosmico := model_path.contains("cosmico") or _anim_lib.has_animation("ParentNode|NlaTrack")
var is_child   := model_path.contains("child")
```
→ `_is_native_anim_model = true` → tocavam só o clipe embutido (`_sync_native_speed_scale`, velocidade amarrada ao movimento = "voo do corvo") e ficavam **fora** das checagens de chão/movimento humanoide. O **cultista** não entrava nessa lista → funcionava.

**Correção:** o ramo nativo agora é **exclusivo do corvo** (e FBX Sketchfab com `ParentNode|NlaTrack`). Cósmico/child caem no caminho genérico (idle + locomoção do catálogo, remap), como cultista/mordecai. Texturas movidas para antes do ramo (garantidas).
**Status: ✅ CORRIGIDO** — Cósmico voltou a "caminhar como os outros".

---

## 4. 🟡 Médio

### 4.1 Textura do Cósmico quebrada
O scanner do mundo (`CompanionEntity._scan_texture_dir`) varria `res://npcs/cosmico/` e tratava `cosmico_idle_original_0/2/3.png` como *basecolor* dos parts 0/2/3.
**Correção:** se a pasta usa `part_<n>`, arquivos fora do padrão são ignorados. **Status: ✅.**

### 4.2 Estúdio reexibia o modelo antigo
Após `ResourceSaver.save` no mesmo path, `load()` devolvia o `PackedScene` em cache.
**Correção:** `ResourceLoader.load(path, "", CACHE_MODE_REPLACE)` após salvar. **Status: ✅.**

### 4.3 Moveset tocava id inválido
`_on_step_changed(1)` tocava `"padrao"` (não existe no catálogo) → modelo parado.
**Correção:** `_tocar_idle_nativa_padrao()` (idle nativa) + fallback no catálogo com log. **Status: ✅.**

### 4.4 Guarda-Roupa ↔ Estúdio dessincronizados
O dropdown "Repouso" lia do arquétipo (`archetype_anim_slots`); o Estúdio grava em `model_idle_animations`.
**Correção:** o slot lê `model_idle_animations`, oferece o **catálogo completo** e grava de volta; `_refresh_idles_do_config()` relê ao montar. **Status: ✅.**

### 4.5 `_set_model_tpose` + Estúdio
Adicionado `_mesh_local_base_y()`: se a malha estiver abaixo de −0.05, toca a pose de calibração (em pé) — evita carregar soterrado e alinhar gizmos à pose errada. `_on_auto_align_requested` garante a pose antes de medir. **Status: ✅.**

---

## 5. 🔵 Baixo / Organização

- **`creepy_idle` removida** do catálogo (pose estranha); idle padrão do perfil `masculina` → `thriller_idle`. Alias `creepy_idle` → `thriller_idle` mantido para configs antigas.
- **Padrão por entidade** no catálogo (com aliases):

| id canônico | arquivo | aliases |
|---|---|---|
| `idle_cosmico` | `npcs/male/reactions/Agony.fbx` | `agony`, `idle_agonia`, `idle_agony` |
| `walking_cosmico` | `npcs/cosmico/walking_cosmico.fbx` | `cosmico`, `cosmico_walk` |
| `death_cosmico` | `npcs/male/death/Flying Back Death.fbx` | `flying_back_death` |

- **Estilo de locomoção** `cosmico_nativo` (walking = `walking_cosmico`) em `LOCOMOTION_STYLES`.
- **Arquivo renomeado:** `npcs/cosmico/cosmico_idle.fbx` → `walking_cosmico.fbx` (`.import`/UID preservados + reimport).
- **Gate de avatar:** `cosmico` (era Lucidez 9) e `child` (milestone) → **`default`** (livres).
- **Texto informativo:** painel **📋 Log do Estúdio** (forja, carga de ator, preview), `set_status_message` ecoa no log.
- **Catálogo completo no Estúdio:** Moveset e Sequenciador listam **todo** o `CompanionAnimationCatalog`.

---

## 6. Documentos e Ferramentas

**Criado:** `04 - Estacao/02-arquitetura/pipeline-bake-rig-e-skeleton-path.md` (regra do FBX cru vs bake, o bug do SkeletonPath, limitações do skinning por proximidade).

**Atualizados:** `01-planos/plano-avatar-por-modelo.md` e `02-arquitetura/sistema-guarda-roupa-provador-universal.md` (remoção da `creepy_idle`).

**Probes de apoio (`tests/`):** `probe_source_geometry.gd`, `probe_bones_full.gd`, `probe_rebake_child.gd`, `probe_bake_child_clean.gd`, `probe_child_anim.gd`, `probe_child_idle_tempo.gd`, `probe_studio_anim.gd`, `probe_catalog_alias.gd`.

---

## 7. Pendências Conhecidas

1. **Escala do Cósmico** — ajuste fino a ser feito com calma pelo autor (não é bug do pipeline).
2. **Locomoção salva do Cósmico** ainda é `masculine_walk` (o `res://` padrão já tem `cosmico_nativo`); re-selecionar no Guarda-Roupa/SALVAR (ou migrar o `user://companion_config.tres`).
3. **Qualidade do child** — skinning por proximidade (malha sem rig); só melhora com re-rig no Blender.
4. **Arquivos compartilhados** (`Agony.fbx`, `Flying Back Death.fbx`) **não** foram renomeados (usados por vários NPCs); ids por entidade apontam para eles. Alternativa: copiar para a pasta do NPC.

---

## 8. Regra Consolidada

> **FBX cru = não bakear** (preserva a skinning original). **Mesh sem rig = bakear** (skinning por proximidade, qualidade limitada). Modelos bakeados devem sempre gravar `mi.skeleton = mi.get_path_to(skel)`.
