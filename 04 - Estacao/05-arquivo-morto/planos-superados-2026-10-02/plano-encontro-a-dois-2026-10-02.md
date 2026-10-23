# PLANO — O Encontro a Dois (palco provado → primeira pose → FPS)

> **Data:** 2026-10-02
> **Tipo:** plano de execução (continuação do laboratório MirrorIK)
> **Base:** `plano-laboratorio-mirrorik-fps-2026-10-02.md` (§7 — o IK passou a mexer a malha)
> **Fio:** `memoria/raven_fio_sexo_fps_estudio.md`
> **Estado:** proposto — aguarda o Criador.

---

## Onde estamos (medido)

- **O laboratório funciona.** IK mexe a malha, coluna distribuída, perfil de autoria, Ator B edita os bones dele, yaw, órbita vertical, scroll isolado.
- **O Player funciona no Ator B (Duo)** — confirmado pelo Criador: as rotações deformam a malha.
- **E2 feita** — solver `couple` encaixa o parceiro por offset (`_apply_couple_offset`).
- **`GripIK` NÃO existe** — só há `scripts/systems/hand_grip_marker.gd` (um marker, não um solver).
- **`MasturbationIK`** é o molde: `SkeletonIK3D` com alvo na **própria pélvis** (`base_offset`). Para o casal, o alvo tem de vir **de fora**.

---

## O objetivo

Provar o **encontro a dois** no palco — Raven + Player (Elias), encaixados — e depois **autorar a primeira pose**, cozê-la, e consumi-la em FPS.

```
PALCO PROVADO  →  PRIMEIRA POSE A DOIS  →  BAKE  →  FPS
```

---

## Fases

### F1 — Provar o encontro (sem tocar, sem clips)

**O que:** Raven numa pose + Player ao lado, offset calibrado, câmara a olhar.

- Carregar Raven no Ator A e **Player** no Ator B (Duo).
- Aplicar o solver `couple` com um `offset` inicial (ex.: `[0, 0, 0.6]`).
- Ajustar o offset **no palco** até os corpos ficarem encaixados (pélvis-a-pélvis).
- **Prova:** `probe_encontro` — os dois atores existem, o offset move o parceiro, a distância entre pélvis é a esperada.

**Gate:** o encontro é visível e estável. Sem isto, nada avança.

### F2 — `GripIK` (o acoplamento fino)

**O que:** um solver irmão do `MasturbationIK`, mas com o alvo **passado de fora** — a mão de um ator encontra um ponto do outro.

- `GripIK.gd` em `scripts/core/`: `SkeletonIK3D` com `root_bone`/`tip_bone` da mão, e um `target` que **não** é a própria pélvis — é um ponto do **outro** ator.
- API: `set_target_world(pos)`, `set_target_bone(outro_esqueleto, osso)`, `set_hand("Left"/"Right")`, `set_intensity(...)`.
- Integrar no registo de solvers: `"grip"` com params `hand`, `target_bone`, `intensity`.
- **Prova:** `probe_grip` — a mão do Player move-se para o ponto-alvo no corpo da Raven.

**Gate:** a mão encontra o corpo. É o *toque*.

#### Feito (2026-10-02)

- **`GripIK.gd`** criado — alvo externo (`set_target_world` / `set_target_bone`), `change_hand`, `set_intensity`. Mesma arquitetura do `MasturbationIK`.
- **Integrado no registo de solvers** (`"grip"`): o ator **ativo** gripa, o alvo é o **oposto**.
- **`probe_grip` PASS** — o `SkeletonIK3D` é criado, o alvo segue o mundo, `change_hand` funciona.

#### Limite conhecido (importante)

==O `SkeletonIK3D` **não compõe no headless**== — nem o `GripIK` nem o `MasturbationIK` movem a mão sem render (`probe_ik_compare`: ambos `moveu=0.000`). Isto **não é bug do `GripIK`** — é o mesmo comportamento do `MasturbationIK`, que **funciona no jogo**. O `GripIK` só pode ser provado **no jogo, com o Criador à frente**.

**Próximo:** ligar o `GripIK` à UI (botão "Agarrar" na aba 3) para teste vivo.

### F3 — Autorar a primeira pose a dois

**O que:** com F1+F2, compor a **primeira pose** (ex.: doggystyle) — Raven na pose, Player encaixado, mãos por `GripIK`.

- Usar a **via rápida**: partir da pose solo da Raven (já funciona), encaixar o Player, refinar com IK, e **cozer** (`_bake_derived_animation` → `user://anims/`).
- Guardar como `PoseResource` (o save/load já funciona).
- **Prova:** `probe_pose_dois` — a pose salva tem os dois atores e o bake produz um `.tres` tocável.

**Gate:** uma pose a dois, gravada e reproduzível.

### F4 — Câmara FPS (E0.3)

**O que:** ver pelos olhos do Player.

- Modo de câmara FPS alternável com o Palco.
- **Marker de POV por pose** (offset autoral, não o osso `Head` cru — enjoa).
- **Prova:** `probe_cam_fps` — a câmara está na cabeça do Player e olha para a Raven.

**Gate:** a cena é vivida em primeira pessoa.

### F5 — Clips de casal (E5, opcional)

**O que:** re-bake dos pares F/M com **keys variáveis** (`probe_couple_clips_load` é o gate: `rot_tracks>10`, `varying>5`). Ou cozer as poses autoradas.

**Gate:** um clip de casal toca nos dois atores, sincronizado.

---

## Ordem e dependências

```
F1 (encontro)  ──►  F2 (GripIK)  ──►  F3 (primeira pose)  ──►  F4 (FPS)
                                              │
                                              └──►  F5 (clips, opcional)
```

**F1 e F2 podem correr em paralelo** — F1 é calibração visual, F2 é código.

---

## Riscos conhecidos

| Risco | Mitigação |
|---|---|
| O offset não encaixa (rigs diferentes) | Calibrar **no palco**, não na origem (o `calibrate_couple.py` media na origem — errado) |
| O `GripIK` deforma a mão | `override_tip_basis=false` (preserva a rotação natural, como o `MasturbationIK`) |
| A câmara FPS enjoa | Marker de POV por pose, não o osso `Head` cru |
| O bake sai com keys constantes | `probe_couple_clips_load` como gate |

---

## Próximo passo imediato

**F1** — provar o encontro. É barato, visual, e destranca tudo. O Criador carrega o Player no Ator B, aplica o solver `couple`, e calibramos o offset juntos.

Depois **F2** — o `GripIK`, que é o trabalho a sério.
