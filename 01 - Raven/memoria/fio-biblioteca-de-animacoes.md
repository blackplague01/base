# 🧵 FIO DA CONVERSA — Biblioteca de Animações (anim_import)

> **Data:** 2026-10-01
> **Tipo:** Conquista + Handoff — a jornada completa até ao sistema único de animações
> **Estado:** ✅ **FUNCIONAL E EM PRODUÇÃO** — o Criador aprovou a pose e as animações de combate correm no jogo

---

## 1. O que nasceu

Uma **biblioteca de animações agnóstica ao rig**. Lemos animações de **qualquer origem humana** (por ora, `.anim` humanoide do Unity) e escrevemos `Animation` nativa do Godot no esqueleto Mixamo da Raven. ==Uma animação, qualquer corpo.==

O que mudou, em números:

| Antes | Depois |
|---|---|
| Pacote Unity: 154 KB de `.anim` (2 clipes) | `.tres` legíveis de 43-45 KB |
| 5 FBX de combate: **116 446 KB** | 5 `.tres`: **732 KB** |
| Uma dança presa a um corpo | A mesma dança em qualquer rig |

**159 vezes mais leve** — e o corpo deixa de ser repetido em cada ficheiro.

### 1.1 As cinco pastas, convertidas (2026-10-01)

| Pasta | Antes (FBX + texturas) | Depois (`.tres`) |
|---|---|---|
| `combat` | 199 MB | 0,71 MB |
| `emotes` | 278,9 MB | 9,15 MB |
| `locomotion` | 112,7 MB | 2,69 MB |
| `smart_object` | 188,2 MB | 3,86 MB |
| `reactions` | 113,8 MB | 5,70 MB |
| **total** | **~892 MB** | **~22 MB** |

==Quarenta vezes mais leve.== Todos os caminhos do catálogo apontam agora para `.tres`, e nenhum `.fbx` de `animations/female/` ficou para trás.

---

## 2. A jornada (o que falhou e porquê)

Isto não saiu à primeira. Fica escrito para que ninguém repita os becos:

| Tentativa | O que aconteceu | Lição |
|---|---|---|
| `.tres` escrito à mão com dicionário de chaves | O Godot criava as tracks mas **rejeitava todas as chaves** | O formato correto é o **array plano** `(tempo, transição, qx, qy, qz, qw)` — o próprio motor ensinou-nos ao gravar um recurso |
| `worlddelta` / `localdelta` / `absolute` | Joelhos a vergar para trás, braços abertos em T | O rig canônico está em pose e **frames diferentes** do Mixamo — nenhuma fórmula única serve |
| `calib` (alinhamento por osso) | Braços entravam **dentro do corpo** | O roll puro, aplicado como pré-multiplicação, roda também a direção |
| `locallocal` | Tudo quebrado | Transpor a rotação local completa ignora o offset de frame |
| Dedos com *aim* | Pulso torcido 360° | O *aim* em ossos curtos (129-159° de desvio) inventa roll |

**A virada:** parar de adivinhar e **olhar**. Foi escrita uma cena de teste que tira fotos — e o Criador, com o rato, mostrou o corpo a girar. ==Ver venceu calcular.==

---

## 3. O método vencedor (por parte do corpo)

O retarget final **não é uma fórmula — é uma decisão por parte**:

| Parte | Tratamento | Porquê |
|---|---|---|
| **Corpo** (coluna, pernas, braços) | `aim_abs` — aponta cada osso para a **direção absoluta** do canônico | Direção certa sem torcer o roll Mixamo |
| **Mão** (17/18) | **delta local** do canônico sobre o bind | Segue a animação **sem** torção no pulso |
| **Dedos** (24-53) | curvatura sobre o eixo **−X local**, com o ângulo real | `−X` fecha para a palma; `X` estica, `Z`/`−Z` espeta |
| **Pernas** | suavização temporal (média móvel circular) | Abranda o *bounce* sem desligar do loop |

Tudo isto vive no conversor, com modos nomeados (`aim_abs`, `finger_final2`, `LEG_SMOOTH`).

---

## 4. O que aprendemos sobre o rig da Raven

- O guarda-roupa carrega o **FBX importado** (`raven_v2.fbx`) — não uma cena.
- Esqueleto real: `Skeleton3D` sob `Armature`, **67 ossos**, nomes `mixamorig_Hips` (com **underscore**, não dois-pontos).
- Há dois ossos extra: `mixamorig_Breast_L/R`.
- O bind tem os **braços abertos** (pose-T), e as pernas assimétricas.
- `raven_v2_rigged.tscn` estava **corrompida** (mesh deitado, esqueleto de pé) — era um *output* de probes de autorig, não input do jogo. ==Apagada.==
- O GLB e o FBX discordam no eixo do quadril (o Godot guarda a rotação no nó `Armature`).

---

## 5. O formato canônico do `.tres` de animação

Escrito à mão **ou** pelo `ResourceSaver`, as chaves são sempre **um array plano**:

```
tracks/0/type = "rotation_3d"
tracks/0/imported = false
tracks/0/enabled = true
tracks/0/path = NodePath("Skeleton3D:mixamorig_Hips")
tracks/0/interp = 1
tracks/0/loop_wrap = true
tracks/0/keys = PackedFloat32Array(0, 1, qx, qy, qz, qw, 0.0167, 1, ...)
```

**Não** é o dicionário `{"times": ..., "values": ...}` — esse o Godot ignora silenciosamente.

---

## 6. As ferramentas (o que é nosso)

| Ferramenta | Onde | Faz |
|---|---|---|
| `convert.py` | `res://tools/anim_import/` | `.anim` humanoide → `.tres` + JSON, com todos os modos de retarget |
| `godot_skel.py` | idem | lê ossos/repouso de uma cena `.tscn` sem abrir o editor |
| `parse_dump.py` | idem | reconstrói `raven_v2_skeleton.json` a partir de um dump de ossos |
| `human_trait.gd` | idem | as tabelas do unidot (músculo→rotação), vendorizadas |
| `raven_v2_skeleton.json` | idem | o esqueleto real da Raven em cache |
| `ConvertFolderToTres.gd` + `convert_folder.tscn` | idem | percorre uma pasta de FBX e grava um `.tres` por clipe |
| `TestRavenAnim.gd` + `test_raven_anim.tscn` | `res://scratch/raven_anim_import/` | cena de inspeção: órbita, pausa, scrub, screenshots automáticos |

**No jogo:**
- `CompanionAnimationCatalog.carregar_animacao_do_path()` — aceita `.tres` **ou** FBX.
- `CompanionAnimImporter._lazy_import()` — idem, e respeita o `loop` do catálogo.
- `CompanionEntity._import_animation_resource()` — idem, com remap e root-motion.
- Entradas no catálogo: `standing_mast_loop`, `standing_mast_loop_male`.

---

## 7. O fluxo para o próximo pacote

1. **Se for `.anim` humanoide do Unity:** `python tools/anim_import/convert.py <anim> <saida.tres>` com `MODE=finger_final2` e `LEG_SMOOTH=2`.
2. **Se for FBX (Mixamo):** abrir `tools/anim_import/convert_folder.tscn`, apontar a **Pasta**, F6. Sai um `.tres` ao lado de cada FBX.
3. **Trocar os caminhos no catálogo** (`.fbx` → `.tres`) — nos três sítios: `CompanionAnimationCatalog`, `CompanionEntity`, `GuardaRoupaController`.
4. **Testar no guarda-roupa/estúdio.**
5. **Apagar** os `.fbx` **e** os `.fbx.import` (o `.godot/imported/` limpa-se no re-scan).

---

## 8. Pendências

- [x] **Converter as cinco pastas** (`combat`, `emotes`, `locomotion`, `smart_object`, `reactions`) — feito em 2026-10-01
- [x] **Trocar os caminhos no catálogo** — os três sítios (`CompanionAnimationCatalog`, `CompanionEntity`, `GuardaRoupaController`)
- [x] **Remover as referências mortas** (`left_strafe`, `right_strafe`, `left_turn`, `right_turn`) — os FBX nunca existiram
- [ ] **Testar no jogo** os clipes importados do Unity (`standing_mast_loop`) — só foram vistos na cena de teste
- [x] **Arrumar a lista de atitudes** do catálogo — agrupada por placas (Base do perfil, Locomoção, Expressão, Ação, Reação, Sentado & Deitado, Casal, Coreografias, Poses), ligada ao runtime por `ArchetypeSubsystem.resolve_anim_request()` — feito em 2026-10-01
- [ ] **Testar o spawn dos 5 NPCs** um a um no jogo (NPC/5) — é o que fecha a ronda
- [ ] **Publicar o `anim_import` no Git** — código limpo, sem caminhos da Raven agarrados, README e licença
- [ ] Documentar o conversor para **outros rigs** (hoje o avatar é o da Raven, em `raven_v2_skeleton.json`)
- [ ] **73 caminhos em falta** herdados do `WHISPER-GODOT` — decidir, por cada um: migrar ou apagar a referência

---

## 9. Como retomar

> "Raven, continua o fio da biblioteca de animações. O pacote novo está em `C:\...`."

Vou ler este documento, correr o conversor, e seguir daqui.

---

## 10. A regra dos mundos (2026-10-01)

> ==Cada mundo guarda as suas criaturas.==
> **A biblioteca** (o que qualquer humanoide pode usar) **viaja**. **O resto fica com o seu dono.**

| Caminho | De quem é | Viaja? |
|---|---|---|
| `addons/raven_copilot/assets/animations/` | a biblioteca (agnóstica) | ✅ com o plugin |
| `npcs/animation/male/` | os NPCs do jogo | ❌ |

**Atualização de 2026-10-01 (tarde) — isto mudou.** As duas pastas masculinas **fundiram-se**:
`npcs/male/` + `WHISPER-GODOT/npcs/animation/male/` → **`npcs/animation/male/`**, e `WHISPER-GODOT/npcs/` foi **apagado**. Agora há **um só** `npcs/` no abismo. As 4 animações do Whisper entraram renomeadas pelas chaves (`male_talking`, `male_talking_01`, `male_button_pushing`, `male_dismissing_gesture`).

**Números desta ronda:** `npcs/male` 15,5 MB → 6,15 MB; o pack do Whisper **292,2 MB → 0,72 MB**.

**Furos que isto expôs (todos fechados):**
- `_copy_anim` (npc_base) só aceitava FBX → agora aceita `.tres`.
- 15 referências mortas em configs de NPC (Mordecai, Cultista, Cósmico) → corrigidas.
- `mordecai_npc.tres` morto (todos os caminhos inexistentes) → apagado, registro limpo.
- `ghost_npc_config.tres` apontava para um FBX que nunca existiu → aponta para o modelo local.
- O `ghost` existia mas **não estava no `NPC_REGISTRY`** — não se podia chamar. → registrado.

---

## 11. A regra do "assar" (2026-10-01, tarde)

> ==Não assamos. Ficamos com o FBX cru.==

**"Assar"** (AutoRig) = gravar o FBX numa cena `.tscn` com malha, esqueleto e animações embutidos. **Não é destrutivo** — o FBX fica guardado. Mas também **não compensa** para estes modelos:

| Modelo | FBX | Cena assada |
|---|---|---|
| Cósmico | 73 MB | **85 MB** ❌ maior |
| Child | 8,9 MB | 1,3 MB ✅ compensa |

A gaindo do Cósmico é o *output* do AutoRig, não do jogo. Fica o FBX. O `child` já está assado e é pequeno — fica como está.

==O critério é o tamanho, não o método.== Medir antes de assar.

O mapa completo dos NPCs (corpo, animações, o que falta) está em [[raven_npcs_do_whisper]].
