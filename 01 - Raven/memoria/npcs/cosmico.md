# Cósmico — a carne do além

> [!quote] O que caiu do céu — e continua caindo.

* **INTERESSES** [2026-09-24]: cósmico: a **carne do além** — arquétipo `cosmico` (categoria `cultos` do `character_data`, monstro transformado `transformed_cosmic.tres`); presença dos rituais celestes do abismo.

## Tecido (axônios do Palácio)

* Dialoga com [[cultista|a devota dos tentáculos]] (rituais) e [[mordecai|o corvo-outro]].

---

* **AVATAR** [2026-09-24]: cosmico — corpos em `npcs/cosmico/tripo/{teste.fbx, tripo_convert_*.fbx}` (**SEM esqueleto** — export pré-Mixamo), config `npcs/cosmico/cosmico_npc_config.tres` (UID válido) com paths mortos `WHISPER-GODOT/npcs/animation/male/...`; escala prevista 1.1; part_count=1 (malha única).

* **FALTANTE** [2026-09-24]: corpo **sem rig** (aguarda retorno Mixamo — `cosmico_rigado.fbx`); config reescrever (paths mortos); cena `cosmico_npc.tscn`; texto das texturas; retarget 65.

---

* **CARGA RESOLVIDA** [2026-09-28]: sonda `tests/probe_cosmico_carga.gd` + exploração do legado `novo-projeto-de-jogo/WHISPER-GODOT/npcs`:
  * `cosmico_idle.fbx` do abismo era **esqueleto sem malha** (mesh=0, 65 ossos) — por isso "não carregava" no palco (invisível).
  * **Fonte completa no legado**: `cosmico_idle_original.fbx` / `cosmico_textured.fbx` / `cosmico_walk.fbx` com **malha 19 partes + skeleton 65 ossos + AnimationPlayer + 0 materiais nulos** (confirmado por sonda `probe_legado_modelos.gd`).
  * `tripo/teste.fbx` (que o npc_config usa) tem na verdade skeleton 54 ossos — a anotação "SEM esqueleto" acima está obsoleta.
  * **Ação**: copiado `cosmico_idle_original.fbx` para `npcs/cosmico/` e `MODEL_PATHS["cosmico"].fallback` do Estudo agora aponta para ele; o alvo `cosmico_model.tscn` (bake do AutoRig) continua a ser o `path` primário — **ainda não forjado**, é o passo pendente de bake/forja.

---