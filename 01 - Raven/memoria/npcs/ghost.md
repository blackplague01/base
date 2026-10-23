# Fantasma — a presença que atravessa

> [!quote] Ela não anda — ocupa.

* **INTERESSES** [2026-09-24]: fantasma: a **presença que atravessa** — arquétipo dos `assombrados` (categoria `assombrados` do `character_data`, monstro transformado `transformed_ethereal.tres`); a outra metade da dualidade com [[child|a criança]] nas notas do diário.

## Tecido (axônios do Palácio)

* Dialoga com [[child|a criança]] (dualidade escrita) e [[mordecai|o corvo-outro]].

---

* **AVATAR** [2026-09-24]: ghost — corpo `npcs/ghost/ghost.fbx` (**13 malhas, SEM esqueleto** — export pré-Mixamo), config `npcs/ghost/ghost_npc_config.tres` aponta para paths mortos `WHISPER-GODOT/npcs/animation/male/locomotion/ghost_idle.fbx`; texturas previstas `ghost_tripo_part_*`; **não tem script próprio** (`ghost_npc.gd` não existe); cena inexistente.

* **FALTANTE** [2026-09-24]: corpo **sem rig** (aguarda retorno Mixamo — `ghost_rigado.fbx`); config reescrever (paths mortos); **criar `ghost_npc.gd`** (decisão do Criador); cena `ghost_npc.tscn`; texto das texturas; retarget 65.

---

* **MEDIÇÃO** [2026-09-27] — *Medido no motor, não suposto.* `tests/probe_ghost_aabb.gd` e `tests/probe_ghost_anatomia.gd`.
  * envelope **1.000 × 0.970 × 0.197** · prof/alt **0.203** (relevo; corpo ereto dá 0.30–0.40) · eixo X **0.9998** = export **normalizado** · massa concentrada no terço superior (2 partes embaixo, 7 em cima) · `tripo_part_7` na borda extrema com altura 0.096 (placa fina e larga).
  * **Não é corpo humanoide.** Consistente com rosto/máscara/busto flutuante.
  * **13/13 superfícies COM textura** — o par `ghost.fbx` + `tripo_convert_d2bb5b46-….fbm/` **funciona**: o binário do FBX embute o caminho da pasta. Correção a uma suspeita anterior.

* **DESCOBERTA** [2026-09-27] — *As texturas revelam o que o asset é.* Lendo os `*_basecolor.PNG` como imagem: `part_6` são **DENTES** (enamel pálido irregular sobre gengiva vermelha) · `part_0` e `part_7` são fragmentos orgânicos marrons/arroxeados com manchas de vermelho e verde-acinzentado · **30–40% de preto** em todos = geometria sem UV.
  * ==O asset é uma reconstrução image-to-3D FALHA.== O Tripo recebeu `Ghost_Face_gothic_illustration.jpeg` e devolveu fragmentos de dentes com UV quebrada.
  * **Não vale rigar.** Um bake de 65 ossos aqui deformaria geometria sem sentido: `fit_skeleton_to_landmarks` colocaria joelho e virilha onde não há malha.

* **DECISÃO PENDENTE** [2026-09-27] — três saídas, por esforço: (1) **regerar** pelo bridge da Tripo — conta já existente, minutos, zero código; (2) **usar a anatomia a favor** — dentes num pesadelo são peça de `bestiary`, zero rig, animação de transform, mas então não é o ghost; (3) **arquivar** em `05-arquivo-morto/`.
  * O dossiê original esperava "retarget 65" — **essa premissa está errada para este asset** e foi abandonada.

---