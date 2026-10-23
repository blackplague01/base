# 📜 ARQUIVOS DO VAZIO: LEVANTAMENTO COMPLETO DE ASSETS E CENAS

> *"Cada malha 3D é um osso; cada cena é uma câmara de carne e pedra; cada som é o sussurro de uma alma aprisionada no tecido da realidade de WHISPER-GODOT."*

## 📊 1. SUMÁRIO QUANTITATIVO GLOBAL

| Categoria de Recurso | Extensões | Quantidade de Arquivos | Tamanho Total em Disco |
|---|---|---|---|
| **Cenas Godot** | `.tscn` | **197** | **1404.7 MB** |
| **Modelos 3D & Animações** | `.fbx`, `.glb`, `.obj` | **241** | **3634.5 MB** |
| **Texturas & Imagens** | `.png`, `.jpg`, `.webp`, `.svg` | **3991** | **1618.7 MB** |
| **Áudios & Efeitos Sonoros** | `.wav`, `.mp3`, `.ogg` | **67** | **111.3 MB** |
| **Recursos e Materiais Godot** | `.tres`, `.res`, `.material` | **240** | **1.5 MB** |
| **Shaders Viscerais** | `.gdshader`, `.shader` | **39** | **90.8 KB** |
| **Tipografias & Fontes** | `.ttf`, `.otf` | **7** | **656.5 KB** |
| **Scripts de Lógica (GDScript)** | `.gd` | **290** | **2.2 MB** |

---

## 🏛️ 2. INVENTÁRIO EXAUSTIVO DE CENAS (`.tscn`)

O projeto possui um total de **197 cenas estruturais**, segmentadas por domínio arquitetural e função de jogo:

### 📍 Armas & Viewmodels FPS (12 cenas — 2.0 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `crowbar_weapon.tscn` | `res://scenes/weapons/crowbar_weapon.tscn` | 419 B |
| `dagger_weapon.tscn` | `res://scenes/weapons/dagger_weapon.tscn` | 472 B |
| `pipe_weapon.tscn` | `res://scenes/weapons/pipe_weapon.tscn` | 443 B |
| `rigged_fps_arms_viewmodel.tscn` | `res://scenes/weapons/viewmodels/rigged_fps_arms_viewmodel.tscn` | 1.8 KB |
| `ritual_dagger.tscn` | `res://ritual_dagger.tscn` | 2.0 MB |
| `ritual_dagger_col.tscn` | `res://scenes/collectibles/ritual_dagger_col.tscn` | 884 B |
| `view_crowbar.tscn` | `res://scenes/weapons/viewmodels/view_crowbar.tscn` | 14.6 KB |
| `view_dagger.tscn` | `res://scenes/weapons/viewmodels/view_dagger.tscn` | 11.5 KB |
| `view_pipe.tscn` | `res://scenes/weapons/viewmodels/view_pipe.tscn` | 13.2 KB |
| `view_shotgun.tscn` | `res://scenes/weapons/viewmodels/view_shotgun.tscn` | 4.5 KB |
| `view_unarmed.tscn` | `res://scenes/weapons/viewmodels/view_unarmed.tscn` | 12.7 KB |
| `viewmodel_arms.tscn` | `res://scenes/weapons/viewmodels/viewmodel_arms.tscn` | 640 B |

### 📍 Bancada de Alquimia & Mistura (4 cenas — 9.7 KB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `chave_do_workbench.tscn` | `res://scenes/collectibles/chave_do_workbench.tscn` | 1.6 KB |
| `door_workbench.tscn` | `res://scenes/doors/door_workbench.tscn` | 787 B |
| `MixerUI.tscn` | `res://scenes/ui/MixerUI.tscn` | 6.5 KB |
| `nota_alquimia_item.tscn` | `res://scenes/collectibles/nota_alquimia_item.tscn` | 807 B |

### 📍 Entidades, NPCs & Inimigos (14 cenas — 3.1 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `abismo_npc.tscn` | `res://scenes/npcs/abismo_npc.tscn` | 896 B |
| `chat_companion.tscn` | `res://scenes/ui/chat_companion.tscn` | 3.5 KB |
| `child_npc.tscn` | `res://scenes/npcs/child_npc.tscn` | 671 B |
| `corrompido_npc.tscn` | `res://scenes/npcs/corrompido_npc.tscn` | 626 B |
| `cosmico_npc.tscn` | `res://scenes/npcs/cosmico_npc.tscn` | 1.9 KB |
| `creature_npc.tscn` | `res://scenes/npcs/creature_npc.tscn` | 1.9 KB |
| `cultista_npc.tscn` | `res://scenes/npcs/cultista_npc.tscn` | 702 B |
| `ghost_follower.tscn` | `res://scenes/horror/ghost_follower.tscn` | 1.2 KB |
| `hub_player.tscn` | `res://scenes/debug/hub_player.tscn` | 21.4 KB |
| `mordecai_02_npc.tscn` | `res://scenes/npcs/mordecai_02_npc.tscn` | 1.5 KB |
| `mordecai_npc.tscn` | `res://mordecai_npc.tscn` | 966 B |
| `mordecai_npc.tscn` | `res://scenes/npcs/mordecai_npc.tscn` | 1.8 KB |
| `MordecaiChoiceUI.tscn` | `res://scenes/ui/MordecaiChoiceUI.tscn` | 230 B |
| `Player.tscn` | `res://Player.tscn` | 3.1 MB |

### 📍 Interface de Usuário (UI / HUD / Diálogos) (16 cenas — 14.3 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `arquivo_descoberto_01.tscn` | `res://arquivo_descoberto_01.tscn` | 12.5 MB |
| `barco.tscn` | `res://scenes/intro_whisper/barco.tscn` | 537 B |
| `boot.tscn` | `res://scenes/intro_whisper/boot.tscn` | 210 B |
| `cena_intro.tscn` | `res://scenes/intro_whisper/cena_intro.tscn` | 1.8 MB |
| `ChronicleUI.tscn` | `res://scenes/ui/ChronicleUI.tscn` | 12.3 KB |
| `CofreUI.tscn` | `res://scenes/ui/CofreUI.tscn` | 2.2 KB |
| `DarkOcean.tscn` | `res://scenes/intro_whisper/DarkOcean.tscn` | 2.2 KB |
| `DialoguePanel.tscn` | `res://scenes/ui/DialoguePanel.tscn` | 1.2 KB |
| `loading_screen.tscn` | `res://scenes/ui/loading_screen.tscn` | 235 B |
| `ObjectViewer3D.tscn` | `res://scenes/ui/ObjectViewer3D.tscn` | 2.4 KB |
| `ocean.tscn` | `res://scenes/intro_whisper/ocean.tscn` | 781 B |
| `PauseMenuUI.tscn` | `res://scenes/ui/PauseMenuUI.tscn` | 259 B |
| `PressUI.tscn` | `res://scenes/ui/PressUI.tscn` | 6.6 KB |
| `SanityHUD.tscn` | `res://scenes/ui/SanityHUD.tscn` | 2.2 KB |
| `ui.tscn` | `res://environment/water/nodes/ui.tscn` | 2.5 KB |
| `ViewerHUD.tscn` | `res://scenes/ui/ViewerHUD.tscn` | 4.6 KB |

### 📍 Itens Coletáveis & Props Interativos (23 cenas — 95.3 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `chave_da_arma.tscn` | `res://scenes/collectibles/chave_da_arma.tscn` | 1.0 KB |
| `chave_de_ferro_coletavel.tscn` | `res://scenes/collectibles/chave_de_ferro_coletavel.tscn` | 901 B |
| `dialogo_tinta.tscn` | `res://scenes/narrative/dialogo_tinta.tscn` | 276 B |
| `estante_de_livros.tscn` | `res://scenes/props/estante_de_livros.tscn` | 13.0 MB |
| `estante_de_livros_01.tscn` | `res://scenes/props/estante_de_livros_01.tscn` | 19.5 MB |
| `ink_basic.tscn` | `res://ink_basic.tscn` | 46.4 MB |
| `ink_basic_00.tscn` | `res://scenes/collectibles/ink_basic_00.tscn` | 16.3 MB |
| `ink_bottle_world.tscn` | `res://ink_bottle_world.tscn` | 949 B |
| `livro_2.tscn` | `res://scenes/collectibles/livro_2.tscn` | 964 B |
| `nota_corrupcao_item.tscn` | `res://scenes/collectibles/nota_corrupcao_item.tscn` | 806 B |
| `nota_page_mesh.tscn` | `res://scenes/collectibles/nota_page_mesh.tscn` | 283 B |
| `nota_sangue_item.tscn` | `res://scenes/collectibles/nota_sangue_item.tscn` | 801 B |
| `nota_sigilos_item.tscn` | `res://scenes/collectibles/nota_sigilos_item.tscn` | 869 B |
| `nota_tatuagens_item.tscn` | `res://scenes/collectibles/nota_tatuagens_item.tscn` | 829 B |
| `NotebookUI.tscn` | `res://scenes/ui/NotebookUI.tscn` | 241 B |
| `old_book.tscn` | `res://old_book.tscn` | 363 B |
| `pergaminho_item.tscn` | `res://scenes/collectibles/pergaminho_item.tscn` | 1.0 KB |
| `pergaminho_visual.tscn` | `res://models/pergaminho_visual.tscn` | 545 B |
| `valvula_01_coletavel.tscn` | `res://scenes/collectibles/valvula_01_coletavel.tscn` | 773 B |
| `valvula_02_coletavel.tscn` | `res://scenes/collectibles/valvula_02_coletavel.tscn` | 772 B |
| `valvula_03_coletavel.tscn` | `res://scenes/collectibles/valvula_03_coletavel.tscn` | 772 B |
| `vassoura.tscn` | `res://vassoura.tscn` | 130.3 KB |
| `vassoura_coletavel.tscn` | `res://scenes/collectibles/vassoura_coletavel.tscn` | 752 B |

### 📍 Masmorra do Porão & Celas (31 cenas — 686.8 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `acido.tscn` | `res://scenes/porao/acido.tscn` | 13.0 MB |
| `agua_blackwood.tscn` | `res://scenes/porao/agua_blackwood.tscn` | 13.2 MB |
| `carrinho_mesa_2.tscn` | `res://scenes/porao/carrinho_mesa_2.tscn` | 5.5 MB |
| `cartuchos.tscn` | `res://scenes/porao/cartuchos.tscn` | 36.3 MB |
| `cela_02.tscn` | `res://scenes/porao/cela_02.tscn` | 99.0 KB |
| `cenario_porao.tscn` | `res://scenes/porao/cenario_porao.tscn` | 3.6 MB |
| `corda_velha.tscn` | `res://scenes/porao/corda_velha.tscn` | 2.2 MB |
| `couro.tscn` | `res://scenes/porao/couro.tscn` | 23.3 MB |
| `divisor.tscn` | `res://scenes/porao/divisor.tscn` | 8.5 MB |
| `engine_mecanica_01.tscn` | `res://scenes/porao/engine_mecanica_01.tscn` | 139.4 MB |
| `kit_agulha.tscn` | `res://scenes/porao/kit_agulha.tscn` | 31.0 MB |
| `madeira.tscn` | `res://scenes/porao/madeira.tscn` | 9.9 KB |
| `mercurio_alquimico.tscn` | `res://scenes/porao/mercurio_alquimico.tscn` | 41.2 MB |
| `mesa_autopsia_2.tscn` | `res://scenes/porao/mesa_autopsia_2.tscn` | 8.6 MB |
| `migalhas.tscn` | `res://scenes/porao/migalhas.tscn` | 5.6 MB |
| `moeda_torta.tscn` | `res://scenes/porao/moeda_torta.tscn` | 15.3 MB |
| `morto_coberto.tscn` | `res://scenes/porao/morto_coberto.tscn` | 14.7 MB |
| `osso_profundo.tscn` | `res://scenes/porao/osso_profundo.tscn` | 517.6 KB |
| `parede_distorcida.tscn` | `res://scenes/porao/parede_distorcida.tscn` | 1.6 KB |
| `parede_esgoto.tscn` | `res://scenes/porao/parede_esgoto.tscn` | 100.5 MB |
| `pergaminho_02.tscn` | `res://scenes/porao/pergaminho_02.tscn` | 25.9 MB |
| `perola.tscn` | `res://scenes/porao/perola.tscn` | 12.8 MB |
| `porao.tscn` | `res://scenes/porao/porao.tscn` | 106.8 MB |
| `porao_door_fixed.tscn` | `res://scenes/porao/porao_door_fixed.tscn` | 1.0 KB |
| `porta_de_ferro.tscn` | `res://scenes/porao/porta_de_ferro.tscn` | 371.3 KB |
| `sangue_do_tatuador.tscn` | `res://scenes/porao/sangue_do_tatuador.tscn` | 26.9 MB |
| `tijolos.tscn` | `res://scenes/porao/tijolos.tscn` | 62.7 KB |
| `tubos_.tscn` | `res://scenes/porao/tubos_.tscn` | 48.5 MB |
| `valvula_01.tscn` | `res://scenes/porao/valvula_01.tscn` | 948.0 KB |
| `valvula_02.tscn` | `res://scenes/porao/valvula_02.tscn` | 948.0 KB |
| `valvula_03.tscn` | `res://scenes/porao/valvula_03.tscn` | 948.0 KB |

### 📍 Minigame de Cartas (Ritual) (4 cenas — 7.2 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `bell.tscn` | `res://scenes/cardgame/bell.tscn` | 74.7 KB |
| `card_3d.tscn` | `res://scenes/cardgame/card_3d.tscn` | 1.1 KB |
| `cardgame.tscn` | `res://scenes/cardgame/cardgame.tscn` | 7.1 MB |
| `ritual_tablet_3d.tscn` | `res://CardGame/ritual_tablet_3d.tscn` | 1.0 KB |

### 📍 Minigame de Tatuagem & Estúdio (7 cenas — 4.1 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `braco_00.tscn` | `res://tattoo_sim_test/braco_00.tscn` | 4.0 MB |
| `door_estudio.tscn` | `res://scenes/doors/door_estudio.tscn` | 3.9 KB |
| `door_tattoo.tscn` | `res://scenes/doors/door_tattoo.tscn` | 11.4 KB |
| `TattooSimGame.tscn` | `res://tattoo_sim_test/TattooSimGame.tscn` | 5.2 KB |
| `TattooSimTest.tscn` | `res://tattoo_sim_test/TattooSimTest.tscn` | 5.2 KB |
| `TattooStation.tscn` | `res://scenes/world/TattooStation.tscn` | 1.9 KB |
| `TattooUI.tscn` | `res://tattoo_sim_test/TattooUI.tscn` | 6.8 KB |

### 📍 Mobiliário, Estrutura & Cenário (Props) (43 cenas — 105.2 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `bancada.tscn` | `res://scenes/props/bancada.tscn` | 24.7 MB |
| `base_beam_vfx.tscn` | `res://assets/_third_party/BinbunVFX/beam_vfx/effects/base/base_beam_vfx.tscn` | 10.9 KB |
| `chaodif.tscn` | `res://scenes/props/chaodif.tscn` | 2.7 KB |
| `counter2_wrapper.tscn` | `res://scenes/props/counter2_wrapper.tscn` | 13.7 MB |
| `estante.tscn` | `res://scenes/props/estante.tscn` | 25.9 MB |
| `flame_fx_free_scene.tscn` | `res://assets/_third_party/BinbunVFX/FlameFX/flame_fx_free_scene.tscn` | 8.0 KB |
| `gaiola.tscn` | `res://scenes/props/gaiola.tscn` | 6.8 MB |
| `ground_loot_vfx_common.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/ground/ground_loot_vfx_common.tscn` | 8.0 KB |
| `ground_loot_vfx_epic.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/ground/ground_loot_vfx_epic.tscn` | 10.3 KB |
| `ground_loot_vfx_legendary.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/ground/ground_loot_vfx_legendary.tscn` | 10.2 KB |
| `ground_loot_vfx_mythic.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/ground/ground_loot_vfx_mythic.tscn` | 10.2 KB |
| `ground_loot_vfx_rare.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/ground/ground_loot_vfx_rare.tscn` | 9.1 KB |
| `ground_loot_vfx_uncommon.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/ground/ground_loot_vfx_uncommon.tscn` | 8.3 KB |
| `janela_00.tscn` | `res://scenes/architecture/janela_00.tscn` | 7.4 KB |
| `loot_vfx_common.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/floating/loot_vfx_common.tscn` | 6.6 KB |
| `loot_vfx_epic.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/floating/loot_vfx_epic.tscn` | 9.6 KB |
| `loot_vfx_legendary.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/floating/loot_vfx_legendary.tscn` | 9.8 KB |
| `loot_vfx_mythic.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/floating/loot_vfx_mythic.tscn` | 9.5 KB |
| `loot_vfx_rare.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/floating/loot_vfx_rare.tscn` | 8.6 KB |
| `loot_vfx_scene.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/loot_vfx_scene.tscn` | 9.2 KB |
| `loot_vfx_uncommon.tscn` | `res://assets/_third_party/BinbunVFX/loot_effects/effects/floating/loot_vfx_uncommon.tscn` | 7.0 KB |
| `luz.tscn` | `res://scenes/props/luz.tscn` | 43.9 KB |
| `magic_projectiles_scene.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/magic_projectiles_scene.tscn` | 7.9 KB |
| `mesa.tscn` | `res://scenes/props/mesa.tscn` | 32.2 MB |
| `mesa_de_desenho.tscn` | `res://mesa_de_desenho.tscn` | 771.2 KB |
| `modelo_parede.tscn` | `res://modelo_parede.tscn` | 577.5 KB |
| `modelo_parede_02.tscn` | `res://modelo_parede_02.tscn` | 14.4 KB |
| `mprojectile_basic_vfx_01.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_basic/mprojectile_basic_vfx_01.tscn` | 6.8 KB |
| `mprojectile_basic_vfx_02.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_basic/mprojectile_basic_vfx_02.tscn` | 6.8 KB |
| `mprojectile_basic_vfx_03.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_basic/mprojectile_basic_vfx_03.tscn` | 6.8 KB |
| `mprojectile_basic_vfx_04.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_basic/mprojectile_basic_vfx_04.tscn` | 6.8 KB |
| `mprojectile_javelin_vfx_01.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_javelin/mprojectile_javelin_vfx_01.tscn` | 6.8 KB |
| `mprojectile_javelin_vfx_02.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_javelin/mprojectile_javelin_vfx_02.tscn` | 6.9 KB |
| `mprojectile_javelin_vfx_03.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_javelin/mprojectile_javelin_vfx_03.tscn` | 6.8 KB |
| `mprojectile_javelin_vfx_04.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_javelin/mprojectile_javelin_vfx_04.tscn` | 6.9 KB |
| `mprojectile_wave_vfx_01.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_wave/mprojectile_wave_vfx_01.tscn` | 8.0 KB |
| `mprojectile_wave_vfx_02.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_wave/mprojectile_wave_vfx_02.tscn` | 7.9 KB |
| `mprojectile_wave_vfx_03.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_wave/mprojectile_wave_vfx_03.tscn` | 7.9 KB |
| `mprojectile_wave_vfx_04.tscn` | `res://assets/_third_party/BinbunVFX/magic_projectiles/effects/mprojectile_wave/mprojectile_wave_vfx_04.tscn` | 8.0 KB |
| `Parede.tscn` | `res://Parede.tscn` | 533 B |
| `parede_01.tscn` | `res://scenes/architecture/parede_01.tscn` | 3.7 KB |
| `sketchfab_scene.tscn` | `res://scenes/props/sketchfab_scene.tscn` | 355.5 KB |
| `vfx_basic_fire_01.tscn` | `res://assets/_third_party/BinbunVFX/FlameFX/effects/fire/vfx_basic_fire_01.tscn` | 8.1 KB |

### 📍 Mundo & Ambientes Mestres (2 cenas — 334.2 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `cenario.tscn` | `res://scenes/world/cenario.tscn` | 167.4 MB |
| `Main.tscn` | `res://Main.tscn` | 166.7 MB |

### 📍 Outros Prefabs & Cenas Utilitárias (37 cenas — 152.2 MB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `areia_obsidiana_col.tscn` | `res://areia_obsidiana_col.tscn` | 253.3 KB |
| `armario_descoberto.tscn` | `res://armario_descoberto.tscn` | 900.6 KB |
| `bile_de_profundo_col.tscn` | `res://bile_de_profundo_col.tscn` | 1.4 MB |
| `blood_spray.tscn` | `res://scenes/vfx/blood_spray.tscn` | 1.5 KB |
| `cabine_de_armas.tscn` | `res://scenes/props/cabine_de_armas.tscn` | 342.2 KB |
| `cabinete+de+curiosidades.tscn` | `res://cabinete+de+curiosidades.tscn` | 141.0 MB |
| `cam_stability_test.tscn` | `res://tools/cam_stability_test.tscn` | 192 B |
| `cama_interactable.tscn` | `res://scenes/props/cama_interactable.tscn` | 1.1 KB |
| `cano_arma_item.tscn` | `res://scenes/collectibles/cano_arma_item.tscn` | 9.3 KB |
| `carne_tumoral_col.tscn` | `res://carne_tumoral_col.tscn` | 717.8 KB |
| `catalogo.tscn` | `res://scenes/props/catalogo.tscn` | 672 B |
| `collectible_base.tscn` | `res://collectible_base.tscn` | 317 B |
| `crow_model.tscn` | `res://scenes/debug/crow_model.tscn` | 774.3 KB |
| `Dialogue3D.tscn` | `res://scenes/narrative/Dialogue3D.tscn` | 1.5 KB |
| `espelho.tscn` | `res://scenes/architecture/espelho.tscn` | 11.5 KB |
| `evening_01.tscn` | `res://environment/water/nodes/tod/evening_01.tscn` | 1.2 KB |
| `game_camera.tscn` | `res://environment/water/nodes/game_camera.tscn` | 1.1 KB |
| `grimoire.tscn` | `res://scenes/props/grimoire.tscn` | 1.5 KB |
| `incenso_3.tscn` | `res://incenso_3.tscn` | 4.0 MB |
| `letter_pickup.tscn` | `res://scenes/props/letter_pickup.tscn` | 783 B |
| `luminarias.tscn` | `res://scenes/architecture/luminarias.tscn` | 60.0 KB |
| `machine_box_item.tscn` | `res://scenes/collectibles/machine_box_item.tscn` | 575 B |
| `mapa.tscn` | `res://mapa.tscn` | 459.4 KB |
| `mesinha.tscn` | `res://mesinha.tscn` | 389.2 KB |
| `nervo_cristalizado_col.tscn` | `res://nervo_cristalizado_col.tscn` | 711.5 KB |
| `ocean.tscn` | `res://environment/water/nodes/ocean.tscn` | 1.3 KB |
| `painting_painting_2_0.tscn` | `res://painting_painting_2_0.tscn` | 7.7 KB |
| `painting_painting_2_0.tscn` | `res://scenes/props/painting_painting_2_0.tscn` | 7.5 KB |
| `radio.tscn` | `res://scenes/props/radio.tscn` | 419 B |
| `rebirth_wake.tscn` | `res://scenes/debug/rebirth_wake.tscn` | 1.3 KB |
| `relogio.tscn` | `res://scenes/props/relogio.tscn` | 645.8 KB |
| `splash_screen.tscn` | `res://splash_screen.tscn` | 259 B |
| `sujeiras.tscn` | `res://scenes/collectibles/sujeiras.tscn` | 375.9 KB |
| `tabua_solta.tscn` | `res://scenes/props/tabua_solta.tscn` | 2.5 KB |
| `tela.tscn` | `res://scenes/props/tela.tscn` | 129.2 KB |
| `vela.tscn` | `res://vela.tscn` | 83.5 KB |
| `window_reflection_zone.tscn` | `res://window_reflection_zone.tscn` | 341 B |

### 📍 Portas & Pontos de Transição (4 cenas — 455.2 KB)

| Nome da Cena | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `door_estacao.tscn` | `res://scenes/doors/door_estacao.tscn` | 3.0 KB |
| `door_noite.tscn` | `res://scenes/doors/door_noite.tscn` | 1.9 KB |
| `doorbanheiro.tscn` | `res://doorbanheiro.tscn` | 232.5 KB |
| `porta_branca.tscn` | `res://scenes/world/porta_branca.tscn` | 217.9 KB |

---

## 🗿 3. INVENTÁRIO DE MODELOS 3D E ANIMAÇÕES (`.fbx`, `.glb`, `.obj`)

O acervo 3D conta com **241 arquivos tridimensionais**, totalizando **3634.5 MB** em disco:

### 💀 Animações Mixamo - Combate & Ataque (4 arquivos — 137.1 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `child_attack.fbx` | `res://npcs/animation/male/combat/child_attack.fbx` | .FBX | 9.7 MB |
| `corrompido_attack.fbx` | `res://npcs/animation/male/combat/corrompido_attack.fbx` | .FBX | 7.8 MB |
| `cosmico_attack.fbx` | `res://npcs/animation/male/combat/cosmico_attack.fbx` | .FBX | 72.9 MB |
| `great_sword_slash.fbx` | `res://npcs/animation/female/combat/great_sword_slash.fbx` | .FBX | 46.7 MB |

### 💀 Animações Mixamo - Danos, Quedas & Morte (6 arquivos — 213.6 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `corrompido_death.fbx` | `res://npcs/animation/male/death/corrompido_death.fbx` | .FBX | 7.9 MB |
| `cosmico_death.fbx` | `res://npcs/animation/male/death/cosmico_death.fbx` | .FBX | 72.7 MB |
| `creature_death.fbx` | `res://npcs/animation/male/death/creature_death.fbx` | .FBX | 1.5 MB |
| `death.fbx` | `res://npcs/animation/female/death/death.fbx` | .FBX | 46.8 MB |
| `Falling.fbx` | `res://npcs/animation/female/reactions/Falling.fbx` | .FBX | 11.7 MB |
| `Flying Back Death.fbx` | `res://npcs/animation/male/death/Flying Back Death.fbx` | .FBX | 73.0 MB |

### 💀 Animações Mixamo - Gestos, Rituais & Expressões (34 arquivos — 916.2 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `Belly Dance.fbx` | `res://npcs/animation/female/emotes/Belly Dance.fbx` | .FBX | 3.4 MB |
| `Bellydancing.fbx` | `res://npcs/animation/female/emotes/Bellydancing.fbx` | .FBX | 3.9 MB |
| `Button Pushing.fbx` | `res://npcs/animation/male/reactions/Button Pushing.fbx` | .FBX | 73.0 MB |
| `child_dead.fbx` | `res://npcs/animation/male/death/child_dead.fbx` | .FBX | 9.8 MB |
| `cosmico_agonia.fbx` | `res://npcs/animation/male/reactions/cosmico_agonia.fbx` | .FBX | 72.7 MB |
| `creature_bite.fbx` | `res://npcs/animation/male/combat/creature_bite.fbx` | .FBX | 1.7 MB |
| `crouch.fbx` | `res://npcs/animation/female/locomotion/crouch.fbx` | .FBX | 47.1 MB |
| `Crying.fbx` | `res://npcs/animation/female/reactions/Crying.fbx` | .FBX | 2.5 MB |
| `Dismissing Gesture.fbx` | `res://npcs/animation/male/reactions/Dismissing Gesture.fbx` | .FBX | 73.0 MB |
| `Female Sitting Pose.fbx` | `res://npcs/animation/female/emotes/Female Sitting Pose.fbx` | .FBX | 2.0 MB |
| `Female Standing Pose.fbx` | `res://npcs/animation/female/emotes/Female Standing Pose.fbx` | .FBX | 2.0 MB |
| `firing_rifle.fbx` | `res://npcs/animation/female/combat/firing_rifle.fbx` | .FBX | 6.0 MB |
| `great_sword_power_up.fbx` | `res://npcs/animation/female/combat/great_sword_power_up.fbx` | .FBX | 49.2 MB |
| `Having A Meeting, Female.fbx` | `res://npcs/animation/female/emotes/Having A Meeting, Female.fbx` | .FBX | 5.3 MB |
| `Kiss.fbx` | `res://npcs/animation/female/emotes/Kiss.fbx` | .FBX | 47.3 MB |
| `Laying Hand Gesture_deitada.fbx` | `res://npcs/animation/female/emotes/Laying Hand Gesture_deitada.fbx` | .FBX | 2.1 MB |
| `left_strafe.fbx` | `res://npcs/animation/female/locomotion/left_strafe.fbx` | .FBX | 334.3 KB |
| `Lying Down.fbx` | `res://npcs/animation/female/emotes/Lying Down.fbx` | .FBX | 73.4 MB |
| `Lying Down_deitada.fbx` | `res://npcs/animation/female/emotes/Lying Down_deitada.fbx` | .FBX | 2.5 MB |
| `mordecai_dead.fbx` | `res://npcs/animation/male/death/mordecai_dead.fbx` | .FBX | 67.2 MB |
| `mordecai_rigado.fbx` | `res://npcs/animation/male/locomotion/mordecai_rigado.fbx` | .FBX | 11.1 MB |
| `mordecai_zombie_bite.fbx` | `res://npcs/animation/male/combat/mordecai_zombie_bite.fbx` | .FBX | 67.3 MB |
| `right_strafe.fbx` | `res://npcs/animation/female/locomotion/right_strafe.fbx` | .FBX | 334.3 KB |
| `sitting_yell.fbx` | `res://npcs/animation/female/emotes/sitting_yell.fbx` | .FBX | 46.8 MB |
| `Stroke Shaking Head.fbx` | `res://npcs/animation/female/emotes/Stroke Shaking Head.fbx` | .FBX | 72.8 MB |
| `Talking (1).fbx` | `res://npcs/animation/female/reactions/Talking (1).fbx` | .FBX | 2.3 MB |
| `Talking.fbx` | `res://npcs/animation/female/reactions/Talking.fbx` | .FBX | 2.4 MB |
| `Talking.fbx` | `res://npcs/animation/male/reactions/Talking.fbx` | .FBX | 73.1 MB |
| `Talking_01.fbx` | `res://npcs/animation/male/reactions/Talking_01.fbx` | .FBX | 73.1 MB |
| `Taunt.fbx` | `res://npcs/animation/female/emotes/Taunt.fbx` | .FBX | 2.3 MB |
| `teeter.fbx` | `res://npcs/animation/female/reactions/teeter.fbx` | .FBX | 10.8 MB |
| `Terrified.fbx` | `res://npcs/animation/female/reactions/Terrified.fbx` | .FBX | 3.4 MB |
| `Thinking.fbx` | `res://npcs/animation/female/emotes/Thinking.fbx` | .FBX | 2.3 MB |
| `Witness_mixamo.fbx` | `res://npcs/animation/female/emotes/Witness_mixamo.fbx` | .FBX | 3.6 MB |

### 💀 Animações Mixamo - Locomoção & Movimento (28 arquivos — 699.3 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `Catwalk Walking.fbx` | `res://npcs/animation/female/locomotion/Catwalk Walking.fbx` | .FBX | 2.1 MB |
| `child_idle.fbx` | `res://npcs/animation/male/locomotion/child_idle.fbx` | .FBX | 9.7 MB |
| `child_walk.fbx` | `res://npcs/animation/male/locomotion/child_walk.fbx` | .FBX | 9.7 MB |
| `corrompido_idle.fbx` | `res://npcs/animation/male/locomotion/corrompido_idle.fbx` | .FBX | 7.9 MB |
| `corrompido_walk.fbx` | `res://npcs/animation/male/locomotion/corrompido_walk.fbx` | .FBX | 7.6 MB |
| `cosmico_idle.fbx` | `res://npcs/animation/male/locomotion/cosmico_idle.fbx` | .FBX | 72.6 MB |
| `cosmico_walk.fbx` | `res://npcs/animation/male/locomotion/cosmico_walk.fbx` | .FBX | 72.6 MB |
| `creature_idle.fbx` | `res://npcs/animation/male/locomotion/creature_idle.fbx` | .FBX | 1.5 MB |
| `creature_walk.fbx` | `res://npcs/animation/male/locomotion/creature_walk.fbx` | .FBX | 1.4 MB |
| `Female Walk.fbx` | `res://npcs/animation/female/locomotion/Female Walk.fbx` | .FBX | 2.1 MB |
| `ghost_idle.fbx` | `res://npcs/animation/male/locomotion/ghost_idle.fbx` | .FBX | 10.8 MB |
| `Idle Aiming.fbx` | `res://npcs/animation/female/combat/Idle Aiming.fbx` | .FBX | 5.8 MB |
| `idle.fbx` | `res://npcs/animation/female/locomotion/idle.fbx` | .FBX | 797.4 KB |
| `joyful_jump.fbx` | `res://npcs/animation/female/emotes/joyful_jump.fbx` | .FBX | 47.0 MB |
| `jump.fbx` | `res://npcs/animation/female/locomotion/jump.fbx` | .FBX | 435.7 KB |
| `left_strafe_walk.fbx` | `res://npcs/animation/female/locomotion/left_strafe_walk.fbx` | .FBX | 362.1 KB |
| `left_turn.fbx` | `res://npcs/animation/female/locomotion/left_turn.fbx` | .FBX | 374.8 KB |
| `mordecai_catwalk_turn.fbx` | `res://npcs/animation/male/locomotion/mordecai_catwalk_turn.fbx` | .FBX | 67.2 MB |
| `mordecai_idle.fbx` | `res://npcs/animation/male/locomotion/mordecai_idle.fbx` | .FBX | 67.6 MB |
| `mordecai_walk.fbx` | `res://npcs/animation/male/locomotion/mordecai_walk.fbx` | .FBX | 67.0 MB |
| `mordecai_zombie_idle.fbx` | `res://npcs/animation/male/locomotion/mordecai_zombie_idle.fbx` | .FBX | 67.1 MB |
| `praying_idle.fbx` | `res://npcs/animation/male/locomotion/praying_idle.fbx` | .FBX | 49.0 MB |
| `rifle_aiming_idle.fbx` | `res://npcs/animation/female/combat/rifle_aiming_idle.fbx` | .FBX | 6.0 MB |
| `right_strafe_walk.fbx` | `res://npcs/animation/female/locomotion/right_strafe_walk.fbx` | .FBX | 362.2 KB |
| `right_turn.fbx` | `res://npcs/animation/female/locomotion/right_turn.fbx` | .FBX | 367.3 KB |
| `running.fbx` | `res://npcs/animation/female/locomotion/running.fbx` | .FBX | 336.7 KB |
| `Walking.fbx` | `res://npcs/animation/male/locomotion/Walking.fbx` | .FBX | 48.9 MB |
| `Zombie Run.fbx` | `res://npcs/animation/male/locomotion/Zombie Run.fbx` | .FBX | 72.8 MB |

### 💀 Armas & Equipamentos 3D (6 arquivos — 16.5 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `crowbar.fbx` | `res://assets/models/salas_ocultas/crowbar.fbx` | .FBX | 97.8 KB |
| `fps_arms_remington_shotgun.glb` | `res://models/viewmodel_arms/fps_arms_remington_shotgun.glb` | .GLB | 8.0 MB |
| `gun_cabinet_free.glb` | `res://assets/models/mesa/gun_cabinet_free.glb` | .GLB | 2.8 MB |
| `shotgun.glb` | `res://assets/models/props/shotgun.glb` | .GLB | 3.3 MB |
| `silent_hill_1_meshes_-_steel_pipe.glb` | `res://assets/models/salas_ocultas/silent_hill_1_meshes_-_steel_pipe.glb` | .GLB | 23.5 KB |
| `victorian_dagger.glb` | `res://assets/models/mesa/victorian_dagger.glb` | .GLB | 2.3 MB |

### 💀 Arquitetura & Estrutura 3D (11 arquivos — 46.7 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `broken_window_05.glb` | `res://assets/models/environment/broken_window_05.glb` | .GLB | 4.1 MB |
| `broom_escoba.glb` | `res://assets/models/crow/broom_escoba.glb` | .GLB | 4.3 MB |
| `old_wooden_door.glb` | `res://assets/models/environment/old_wooden_door.glb` | .GLB | 988.8 KB |
| `vintage_map_parchment.glb` | `res://assets/models/ESTANTE/vintage_map_parchment.glb` | .GLB | 372.0 KB |
| `wall_organic_01.glb` | `res://assets/models/mesa/wall_organic_01.glb` | .GLB | 5.9 MB |
| `wall_organic_01.glb` | `res://assets/models/props/dream/wall_organic_01.glb` | .GLB | 5.9 MB |
| `wall_organic_02.glb` | `res://assets/models/mesa/wall_organic_02.glb` | .GLB | 6.0 MB |
| `wall_organic_02.glb` | `res://assets/models/props/dream/wall_organic_02.glb` | .GLB | 6.0 MB |
| `wallpaper.glb` | `res://assets/models/ESTANTE/wallpaper.glb` | .GLB | 1.9 MB |
| `wood_stair.glb` | `res://assets/models/props/porao/wood_stair.glb` | .GLB | 5.2 MB |
| `wooden_door__low-poly__game-ready.glb` | `res://assets/models/ESTANTE/wooden_door__low-poly__game-ready.glb` | .GLB | 6.2 MB |

### 💀 Mobiliário 3D (Mesas, Armários, Estantes) (21 arquivos — 94.4 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `alchemy_ingredients_shelf.glb` | `res://assets/models/ESTANTE/alchemy_ingredients_shelf.glb` | .GLB | 11.8 MB |
| `antique_office_desk.glb` | `res://assets/models/salas_ocultas/antique_office_desk.glb` | .GLB | 3.7 MB |
| `bed_low.glb` | `res://assets/models/props/porao/bed_low.glb` | .GLB | 3.2 MB |
| `bookshelf_art_nouveau.glb` | `res://assets/models/props/bookshelf_art_nouveau.glb` | .GLB | 12.1 MB |
| `bureau_desk.glb` | `res://assets/models/salas_ocultas/bureau_desk.glb` | .GLB | 2.2 MB |
| `chair.glb` | `res://assets/models/salas_ocultas/chair.glb` | .GLB | 4.7 MB |
| `counter2.fbx` | `res://scenes/counter2.fbx` | .FBX | 242.6 KB |
| `dirty_wooden_table.glb` | `res://assets/models/workbench/dirty_wooden_table.glb` | .GLB | 1.4 MB |
| `estante.glb` | `res://assets/models/ESTANTE/estante.glb` | .GLB | 5.6 MB |
| `forgotten_victorian_book_shelf.glb` | `res://assets/models/salas_ocultas/forgotten_victorian_book_shelf.glb` | .GLB | 3.4 MB |
| `furniture_decor_sculpture_8mb.glb` | `res://assets/models/props/cena_atelie/furniture_decor_sculpture_8mb.glb` | .GLB | 7.8 MB |
| `industrial_drawing_table.glb` | `res://assets/models/props/industrial_drawing_table.glb` | .GLB | 6.0 MB |
| `medieval_writing_desk.glb` | `res://assets/models/workbench/medieval_writing_desk.glb` | .GLB | 3.6 MB |
| `old_bed.glb` | `res://assets/models/salas_ocultas/old_bed.glb` | .GLB | 4.1 MB |
| `retro_cabinet.glb` | `res://assets/models/salas_ocultas/retro_cabinet.glb` | .GLB | 3.2 MB |
| `simple_old_wooden_table.glb` | `res://assets/models/salas_ocultas/simple_old_wooden_table.glb` | .GLB | 2.4 MB |
| `table_fancy_1.glb` | `res://assets/models/props/table_fancy_1.glb` | .GLB | 536.0 KB |
| `victorian_console_table.glb` | `res://assets/models/mesa/victorian_console_table.glb` | .GLB | 6.4 MB |
| `vintage_laminated_wood_file_cabinet.glb` | `res://assets/models/ESTANTE/vintage_laminated_wood_file_cabinet.glb` | .GLB | 4.7 MB |
| `wooden_cabinet_with_mirror.glb` | `res://assets/models/salas_ocultas/wooden_cabinet_with_mirror.glb` | .GLB | 5.5 MB |
| `wooden_wall_bookshelf.glb` | `res://assets/models/salas_ocultas/wooden_wall_bookshelf.glb` | .GLB | 1.9 MB |

### 💀 Modelos de Personagens, Criaturas & NPCs (30 arquivos — 778.2 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `abismo.fbx` | `res://npcs/abismo/abismo.fbx` | .FBX | 19.5 MB |
| `abismo_attack.fbx` | `res://npcs/abismo/abismo_attack.fbx` | .FBX | 19.5 MB |
| `abismo_death.fbx` | `res://npcs/abismo/abismo_death.fbx` | .FBX | 19.6 MB |
| `abismo_idle.fbx` | `res://npcs/abismo/abismo_idle.fbx` | .FBX | 19.6 MB |
| `abismo_walk.fbx` | `res://npcs/abismo/abismo_walk.fbx` | .FBX | 19.5 MB |
| `child_for_mixamo.fbx` | `res://npcs/child/child_for_mixamo.fbx` | .FBX | 8.9 MB |
| `cosmico_for_mixamo.fbx` | `res://npcs/cosmico/legacy/cosmico_for_mixamo.fbx` | .FBX | 56.9 MB |
| `cosmico_idle.glb` | `res://npcs/cosmico/legacy/cosmico_idle.glb` | .GLB | 74.6 MB |
| `cosmico_idle_original.fbx` | `res://npcs/cosmico/legacy/cosmico_idle_original.fbx` | .FBX | 72.6 MB |
| `cosmico_mixamo.fbx` | `res://npcs/cosmico/legacy/cosmico_mixamo.fbx` | .FBX | 695.5 KB |
| `cosmico_mixamo_altura2.fbx` | `res://npcs/cosmico/legacy/cosmico_mixamo_altura2.fbx` | .FBX | 565.7 KB |
| `cosmico_mixamo_altura2@Zombie Headbutt.fbx` | `res://npcs/cosmico/legacy/cosmico_mixamo_altura2@Zombie Headbutt.fbx` | .FBX | 527.4 KB |
| `cosmico_rigged.fbx` | `res://npcs/cosmico/legacy/cosmico_rigged.fbx` | .FBX | 57.5 MB |
| `cosmico_textured.fbx` | `res://npcs/cosmico/legacy/cosmico_textured.fbx` | .FBX | 53.4 MB |
| `cosmico_tripo_base.fbx` | `res://npcs/cosmico/legacy/cosmico_tripo_base.fbx` | .FBX | 84.5 MB |
| `cosmico_walk.fbx` | `res://npcs/cosmico/legacy/cosmico_walk.fbx` | .FBX | 72.6 MB |
| `Dwarf Idle.fbx` | `res://npcs/female_01/Dwarf Idle.fbx` | .FBX | 3.5 MB |
| `FemaleArm_Right.glb` | `res://assets/models/TattooSim/modelos/FemaleArm_Right.glb` | .GLB | 214.3 KB |
| `FemaleLeg_Left.glb` | `res://assets/models/TattooSim/modelos/FemaleLeg_Left.glb` | .GLB | 10.3 MB |
| `ghost.fbx` | `res://npcs/ghost/ghost.fbx` | .FBX | 9.4 MB |
| `MaleLeg_Left.glb` | `res://assets/models/TattooSim/modelos/MaleLeg_Left.glb` | .GLB | 10.2 MB |
| `mordecai_02.fbx` | `res://npcs/mordecai_02/mordecai_02.fbx` | .FBX | 8.2 MB |
| `player_01.fbx` | `res://npcs/player_01/player_01.fbx` | .FBX | 6.5 MB |
| `player_idle.fbx` | `res://assets/player/animation/locomotion/player_idle.fbx` | .FBX | 5.7 MB |
| `player_walk.fbx` | `res://assets/player/animation/locomotion/player_walk.fbx` | .FBX | 363.9 KB |
| `teste.fbx` | `res://npcs/cosmico/tripo/teste.fbx` | .FBX | 63.4 MB |
| `tripo_convert_59b7f128-7f77-40d3-8531-2fd559b9ddca.fbx` | `res://npcs/female_01/skins/tripo_convert_59b7f128-7f77-40d3-8531-2fd559b9ddca.fbx` | .FBX | 1.1 MB |
| `tripo_convert_6122894d-f298-46b1-b7d9-ec60b08a5b7c.fbx` | `res://npcs/female_01/skins/tripo_convert_6122894d-f298-46b1-b7d9-ec60b08a5b7c.fbx` | .FBX | 1.1 MB |
| `tripo_convert_8623995b-aecf-4abb-ba9b-f08c8c5a416a.fbx` | `res://npcs/female_01/skins/tripo_convert_8623995b-aecf-4abb-ba9b-f08c8c5a416a.fbx` | .FBX | 1.1 MB |
| `tripo_convert_be26111e-6832-4ea5-96b3-6f7148592666.fbx` | `res://npcs/cosmico/tripo/tripo_convert_be26111e-6832-4ea5-96b3-6f7148592666.fbx` | .FBX | 76.6 MB |

### 💀 Props, Objetos de Ritual & Miscelânea 3D (101 arquivos — 732.6 MB)

| Arquivo 3D | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `animated_curtains_low_poly.glb` | `res://assets/models/environment/animated_curtains_low_poly.glb` | .GLB | 801.8 KB |
| `apoiador.glb` | `res://assets/models/props/porao/apoiador.glb` | .GLB | 766.1 KB |
| `arm.glb` | `res://assets/models/TattooSim/arm.glb` | .GLB | 4.4 MB |
| `Arm_Right.glb` | `res://assets/models/TattooSim/modelos/Arm_Right.glb` | .GLB | 10.2 MB |
| `armario_des.glb` | `res://assets/models/props/armario_des.glb` | .GLB | 3.1 MB |
| `ash.glb` | `res://assets/models/workbench/ash.glb` | .GLB | 1.3 MB |
| `balcao_01.glb` | `res://assets/models/mesa/balcao_01.glb` | .GLB | 17.7 MB |
| `bird_cage.glb` | `res://assets/models/workbench/bird_cage.glb` | .GLB | 4.9 MB |
| `bloody_towel.glb` | `res://assets/models/TattooSim/bloody_towel.glb` | .GLB | 4.4 MB |
| `bookcase.glb` | `res://assets/models/workbench/bookcase.glb` | .GLB | 2.7 MB |
| `boxes_atticbasement_covered_with_dirty_sheet.glb` | `res://assets/models/crow/boxes_atticbasement_covered_with_dirty_sheet.glb` | .GLB | 4.0 MB |
| `buoy.glb` | `res://assets/models/intro_whisper/buoy.glb` | .GLB | 2.9 MB |
| `bust.glb` | `res://assets/models/props/bust.glb` | .GLB | 1.2 MB |
| `candelabrum.glb` | `res://assets/models/salas_ocultas/candelabrum.glb` | .GLB | 6.8 MB |
| `candle_light.glb` | `res://assets/models/CardGame/candle_light.glb` | .GLB | 2.5 MB |
| `candlestands.glb` | `res://assets/models/salas_ocultas/candlestands.glb` | .GLB | 4.2 MB |
| `chest.glb` | `res://assets/models/ESTANTE/chest.glb` | .GLB | 1.6 MB |
| `coastal+cliff+village+3d+model.glb` | `res://assets/models/intro_whisper/coastal+cliff+village+3d+model.glb` | .GLB | 20.3 MB |
| `cobwebs.glb` | `res://assets/models/props/cobwebs.glb` | .GLB | 635.8 KB |
| `cobwebs_asset_pack.glb` | `res://assets/models/props/cobwebs_asset_pack.glb` | .GLB | 2.0 MB |
| `corda_velha.glb` | `res://assets/models/props/porao/corda_velha.glb` | .GLB | 1.1 MB |
| `crow.glb` | `res://assets/models/crow/crow.glb` | .GLB | 4.0 MB |
| `curiosidades.glb` | `res://assets/models/salas_ocultas/curiosidades.glb` | .GLB | 18.3 MB |
| `dirty_sink.glb` | `res://assets/models/props/porao/dirty_sink.glb` | .GLB | 28.8 KB |
| `dirty_toilet.glb` | `res://assets/models/props/dirty_toilet.glb` | .GLB | 2.7 MB |
| `dungeon_assets.glb` | `res://assets/models/salas_ocultas/dungeon_assets.glb` | .GLB | 77.5 MB |
| `easel_low_poly.glb` | `res://assets/models/props/easel_low_poly.glb` | .GLB | 3.4 MB |
| `engine.glb` | `res://assets/models/salas_ocultas/engine.glb` | .GLB | 20.1 MB |
| `estatua.glb` | `res://assets/models/props/estatua.glb` | .GLB | 869.0 KB |
| `filter.glb` | `res://assets/models/workbench/filter.glb` | .GLB | 474.3 KB |
| `fishing boat 3d model.glb` | `res://assets/models/intro_whisper/fishing boat 3d model.glb` | .GLB | 3.7 MB |
| `flower_pot_vase_-_31mb.glb` | `res://assets/models/mesa/flower_pot_vase_-_31mb.glb` | .GLB | 6.7 MB |
| `framed_image.glb` | `res://assets/models/props/frame/framed_image.glb` | .GLB | 501.2 KB |
| `framed_painting.glb` | `res://assets/models/props/frame/framed_painting.glb` | .GLB | 3.9 MB |
| `game_ready_carpet.glb` | `res://assets/models/salas_ocultas/game_ready_carpet.glb` | .GLB | 2.9 MB |
| `gore.glb` | `res://assets/models/props/gore.glb` | .GLB | 153.2 KB |
| `grade_porao.glb` | `res://assets/models/props/porao/grade_porao.glb` | .GLB | 8.2 MB |
| `grandfather_clock.glb` | `res://assets/models/workbench/grandfather_clock.glb` | .GLB | 4.7 MB |
| `green_lamp.glb` | `res://assets/models/salas_ocultas/green_lamp.glb` | .GLB | 3.8 MB |
| `hand_bell.glb` | `res://assets/models/CardGame/hand_bell.glb` | .GLB | 1.1 MB |
| `igredientes_01.glb` | `res://assets/art/icons/ingredients/igredientes_01.glb` | .GLB | 15.0 MB |
| `igredientes_02.glb` | `res://assets/art/icons/ingredients/igredientes_02.glb` | .GLB | 13.7 MB |
| `igredientes_03.glb` | `res://assets/art/icons/ingredients/igredientes_03.glb` | .GLB | 12.8 MB |
| `ink_basic_black.glb` | `res://assets/models/props/ink_basic_black.glb` | .GLB | 9.5 MB |
| `inventario.fbx` | `res://assets/player/animation/interactions/inventario.fbx` | .FBX | 6.0 MB |
| `itens_da_entrada.glb` | `res://assets/models/salas_ocultas/itens_da_entrada.glb` | .GLB | 22.6 MB |
| `janela_do_estudio.glb` | `res://assets/models/environment/janela_do_estudio.glb` | .GLB | 4.5 MB |
| `key (1).glb` | `res://assets/models/crow/key (1).glb` | .GLB | 624.3 KB |
| `mado_ricebag.glb` | `res://assets/models/props/porao/mado_ricebag.glb` | .GLB | 5.1 MB |
| `medieval_open_book_1.glb` | `res://assets/models/mesa/medieval_open_book_1.glb` | .GLB | 2.6 MB |
| `mesinha_da_oficina.glb` | `res://assets/models/workbench/mesinha_da_oficina.glb` | .GLB | 3.2 MB |
| `mortar_and_pestle.glb` | `res://assets/models/workbench/mortar_and_pestle.glb` | .GLB | 1.0 MB |
| `moveis.glb` | `res://assets/models/props/cena_atelie/moveis.glb` | .GLB | 7.8 MB |
| `old_bath.glb` | `res://assets/models/crow/old_bath.glb` | .GLB | 7.6 MB |
| `old_book.glb` | `res://assets/models/ESTANTE/LIVROS/old_book.glb` | .GLB | 3.0 MB |
| `old_book_derivative.glb` | `res://assets/models/mesa/old_book_derivative.glb` | .GLB | 3.8 MB |
| `old_key.glb` | `res://assets/models/props/old_key.glb` | .GLB | 549.4 KB |
| `old_lamps.glb` | `res://assets/models/props/old_lamps.glb` | .GLB | 2.7 MB |
| `old_paper.glb` | `res://assets/models/workbench/old_paper.glb` | .GLB | 3.6 MB |
| `old_papers.glb` | `res://assets/models/props/trash/old_papers.glb` | .GLB | 2.0 MB |
| `old_papers_animated.glb` | `res://assets/models/props/trash/old_papers_animated.glb` | .GLB | 2.1 MB |
| `olympic_collection_box.glb` | `res://assets/models/props/frame/olympic_collection_box.glb` | .GLB | 6.6 MB |
| `painting_prop_set.glb` | `res://assets/models/ESTANTE/painting_prop_set.glb` | .GLB | 4.0 MB |
| `paper.glb` | `res://assets/models/mesa/paper.glb` | .GLB | 468.4 KB |
| `past_due_bill.glb` | `res://assets/models/mesa/past_due_bill.glb` | .GLB | 1.5 MB |
| `planches_-_planks.glb` | `res://assets/models/props/planches_-_planks.glb` | .GLB | 3.1 MB |
| `porao assets.glb` | `res://assets/models/props/porao/porao assets.glb` | .GLB | 13.4 MB |
| `press.glb` | `res://assets/models/workbench/press.glb` | .GLB | 10.8 MB |
| `ram_skull.glb` | `res://assets/models/props/ram_skull.glb` | .GLB | 464.1 KB |
| `rigged_fps_arms.glb` | `res://models/viewmodel_arms/rigged_fps_arms.glb` | .GLB | 3.6 MB |
| `ritual altar 3d model.glb` | `res://assets/models/salas_ocultas/ritual altar 3d model.glb` | .GLB | 15.9 MB |
| `scroll.glb` | `res://assets/models/props/scroll.glb` | .GLB | 2.4 MB |
| `sea_part.glb` | `res://assets/models/intro_whisper/sea_part.glb` | .GLB | 557.8 KB |
| `ship_medium.glb` | `res://assets/models/intro_whisper/ship_medium.glb` | .GLB | 12.1 MB |
| `skeletal horror sculpture 3d model.glb` | `res://assets/models/mesa/skeletal horror sculpture 3d model.glb` | .GLB | 19.4 MB |
| `skeletal horror sculpture 3d model.glb` | `res://assets/models/salas_ocultas/skeletal horror sculpture 3d model.glb` | .GLB | 59.0 MB |
| `stone+demon+statue+3d+model.glb` | `res://assets/models/workbench/stone+demon+statue+3d+model.glb` | .GLB | 550.5 KB |
| `suzanne.obj` | `res://assets/_third_party/BinbunVFX/shared/suzanne.obj` | .OBJ | 241.3 KB |
| `switchers.glb` | `res://assets/models/ESTANTE/switchers.glb` | .GLB | 3.9 MB |
| `tattoo_machine.glb` | `res://assets/models/TattooSim/tattoo_machine.glb` | .GLB | 667.8 KB |
| `toilet.glb` | `res://assets/models/salas_ocultas/toilet.glb` | .GLB | 1.1 MB |
| `totemderr (1).glb` | `res://assets/models/mesa/totemderr (1).glb` | .GLB | 8.2 MB |
| `towel 3d model.glb` | `res://assets/models/props/towel 3d model.glb` | .GLB | 4.0 MB |
| `tubos.glb` | `res://assets/models/salas_ocultas/tubos.glb` | .GLB | 16.2 MB |
| `vases.glb` | `res://assets/models/salas_ocultas/vases.glb` | .GLB | 18.8 MB |
| `victorian_curtain.glb` | `res://assets/models/salas_ocultas/victorian_curtain.glb` | .GLB | 3.5 MB |
| `victorian_curtain_cover.glb` | `res://assets/models/salas_ocultas/victorian_curtain_cover.glb` | .GLB | 7.0 MB |
| `vintage+coat+rack+3d+model.glb` | `res://scenes/props/vintage+coat+rack+3d+model.glb` | .GLB | 354.0 KB |
| `vintage_radio.glb` | `res://assets/models/mesa/vintage_radio.glb` | .GLB | 2.0 MB |
| `Walking.fbx` | `res://assets/player/animation/locomotion/Walking.fbx` | .FBX | 48.9 MB |
| `waterplane_high.obj` | `res://environment/water/objects/waterplane/waterplane_high.obj` | .OBJ | 17.3 MB |
| `waterplane_low.obj` | `res://environment/water/objects/waterplane/waterplane_low.obj` | .OBJ | 2.5 MB |
| `waterplane_medium.obj` | `res://environment/water/objects/waterplane/waterplane_medium.obj` | .OBJ | 11.1 MB |
| `waterplane_ultra.obj` | `res://environment/water/objects/waterplane/waterplane_ultra.obj` | .OBJ | 17.1 MB |
| `western_safe.glb` | `res://assets/models/salas_ocultas/western_safe.glb` | .GLB | 2.6 MB |
| `wooden_art_frame_-_stanczyk_1862.glb` | `res://assets/models/ESTANTE/wooden_art_frame_-_stanczyk_1862.glb` | .GLB | 7.2 MB |
| `wooden_art_frame_-_stanczyk_1862.glb` | `res://assets/models/props/frame/wooden_art_frame_-_stanczyk_1862.glb` | .GLB | 7.2 MB |
| `wooden_piller.glb` | `res://assets/models/salas_ocultas/wooden_piller.glb` | .GLB | 3.1 MB |
| `wooden_piller.glb` | `res://scenes/props/wooden_piller.glb` | .GLB | 3.1 MB |
| `wooden_tabouret_splattered_with_paint_a.glb` | `res://assets/models/ESTANTE/wooden_tabouret_splattered_with_paint_a.glb` | .GLB | 1.3 MB |
| `wooden_tabouret_splattered_with_paint_a.glb` | `res://assets/models/props/frame/wooden_tabouret_splattered_with_paint_a.glb` | .GLB | 1.3 MB |

---

## 🎵 4. INVENTÁRIO DE ÁUDIOS E SONOPLASTIA (`.wav`, `.mp3`, `.ogg`)

A atmosfera sonora é composta por **67 arquivos de áudio**, somando **111.3 MB**:

### 🔊 Música, BGM & Ambientes Contínuos (4 faixas — 8.8 MB)

| Faixa / Efeito | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `abner_theme.mp3` | `res://assets/audio/music/abner_theme.mp3` | .MP3 | 7.6 MB |
| `cardgame_loop.mp3` | `res://assets/audio/sfx/cardgame/cardgame_loop.mp3` | .MP3 | 630.9 KB |
| `hub_ambient.mp3` | `res://assets/audio/music/hub_ambient.mp3` | .MP3 | 534.7 KB |
| `paper_wind.mp3` | `res://assets/audio/sfx/paper/paper_wind.mp3` | .MP3 | 112.7 KB |

### 🔊 SFX - Combate, Armas & Impactos (3 faixas — 196.7 KB)

| Faixa / Efeito | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `dry_fire.mp3` | `res://assets/audio/sfx/combat/dry_fire.mp3` | .MP3 | 19.6 KB |
| `shotgun_fire.mp3` | `res://assets/audio/sfx/combat/shotgun_fire.mp3` | .MP3 | 154.2 KB |
| `shotgun_reload.mp3` | `res://assets/audio/sfx/combat/shotgun_reload.mp3` | .MP3 | 22.9 KB |

### 🔊 SFX - Diversos & Utilitários (49 faixas — 91.8 MB)

| Faixa / Efeito | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `1-The Fluorescent Keep.mp3` | `res://assets/audio/music/1-The Fluorescent Keep.mp3` | .MP3 | 3.8 MB |
| `2-Hollow Mal.mp3` | `res://assets/audio/music/2-Hollow Mal.mp3` | .MP3 | 5.8 MB |
| `3-Aimless Wandering.mp3` | `res://assets/audio/music/3-Aimless Wandering.mp3` | .MP3 | 16.0 MB |
| `attack_pipe.mp3` | `res://assets/audio/sfx/combat/attack_pipe.mp3` | .MP3 | 20.4 KB |
| `bell.mp3` | `res://assets/audio/sfx/ambient/bell.mp3` | .MP3 | 432.7 KB |
| `card_attack.mp3` | `res://assets/audio/sfx/cardgame/card_attack.mp3` | .MP3 | 30.4 KB |
| `card_fail.mp3` | `res://assets/audio/sfx/cardgame/card_fail.mp3` | .MP3 | 18.8 KB |
| `card_sound_01.mp3` | `res://assets/audio/sfx/cardgame/card_sound_01.mp3` | .MP3 | 15.8 KB |
| `card_sound_02.mp3` | `res://assets/audio/sfx/cardgame/card_sound_02.mp3` | .MP3 | 19.5 KB |
| `child.wav` | `res://assets/audio/voices/child.wav` | .WAV | 445.5 KB |
| `child_attack.wav` | `res://assets/audio/sfx/combat/child_attack.wav` | .WAV | 144.5 KB |
| `child_dead.wav` | `res://assets/audio/sfx/combat/child_dead.wav` | .WAV | 358.9 KB |
| `child_hurt.wav` | `res://assets/audio/sfx/combat/child_hurt.wav` | .WAV | 195.4 KB |
| `coleta.wav` | `res://assets/audio/sfx/gameplay/coleta.wav` | .WAV | 67.5 KB |
| `combat_song.mp3` | `res://assets/audio/sfx/combat/combat_song.mp3` | .MP3 | 3.0 MB |
| `combate.mp3` | `res://assets/audio/music/combate.mp3` | .MP3 | 2.8 MB |
| `corda_preparo.mp3` | `res://assets/audio/sfx/ambient/corda_preparo.mp3` | .MP3 | 74.5 KB |
| `crow.mp3` | `res://assets/audio/sfx/ambient/crow.mp3` | .MP3 | 4.9 KB |
| `DEAD MAN'S BLUES - JELLY-ROLL MORTON - Jelly-Roll Morton.mp3` | `res://assets/audio/music/DEAD MAN'S BLUES - JELLY-ROLL MORTON - Jelly-Roll Morton.mp3` | .MP3 | 5.4 MB |
| `dead_player.mp3` | `res://assets/audio/sfx/combat/dead_player.mp3` | .MP3 | 104.5 KB |
| `emboscada_som.mp3` | `res://assets/audio/sfx/combat/emboscada_som.mp3` | .MP3 | 412.0 KB |
| `engine_sfx.mp3` | `res://assets/audio/sfx/misc/engine_sfx.mp3` | .MP3 | 208.1 KB |
| `engine_sfx_work.mp3` | `res://assets/audio/sfx/misc/engine_sfx_work.mp3` | .MP3 | 47.3 KB |
| `fail.wav` | `res://assets/audio/sfx/gameplay/fail.wav` | .WAV | 35.9 KB |
| `gotas.mp3` | `res://assets/audio/sfx/paper/gotas.mp3` | .MP3 | 221.2 KB |
| `handbell.mp3` | `res://assets/audio/sfx/cardgame/handbell.mp3` | .MP3 | 135.5 KB |
| `hurt_player.mp3` | `res://assets/audio/sfx/combat/hurt_player.mp3` | .MP3 | 14.7 KB |
| `intro.mp3` | `res://assets/audio/music/intro.mp3` | .MP3 | 7.6 MB |
| `introday.wav` | `res://assets/audio/voices/introday.wav` | .WAV | 898.5 KB |
| `iron_gate.mp3` | `res://assets/audio/sfx/doors/iron_gate.mp3` | .MP3 | 135.0 KB |
| `jumpscare_01.mp3` | `res://assets/audio/sfx/gameplay/jumpscare_01.mp3` | .MP3 | 872.7 KB |
| `monstro_vissitante.mp3` | `res://assets/audio/sfx/ui/monstro_vissitante.mp3` | .MP3 | 44.1 KB |
| `notification.mp3` | `res://assets/audio/sfx/ui/notification.mp3` | .MP3 | 11.7 KB |
| `objetivo_completo.mp3` | `res://assets/audio/sfx/misc/objetivo_completo.mp3` | .MP3 | 346.5 KB |
| `page_turn.mp3` | `res://assets/audio/sfx/paper/page_turn.mp3` | .MP3 | 15.0 KB |
| `passos01.wav` | `res://assets/audio/sfx/footsteps/passos01.wav` | .WAV | 19.2 KB |
| `passos02.wav` | `res://assets/audio/sfx/footsteps/passos02.wav` | .WAV | 19.7 KB |
| `passos03.wav` | `res://assets/audio/sfx/footsteps/passos03.wav` | .WAV | 21.4 KB |
| `porao_faixa.mp3` | `res://assets/audio/music/porao_faixa.mp3` | .MP3 | 1.9 MB |
| `porta_trancada.mp3` | `res://assets/audio/sfx/doors/porta_trancada.mp3` | .MP3 | 32.2 KB |
| `press_sound.mp3` | `res://assets/audio/sfx/misc/press_sound.mp3` | .MP3 | 103.6 KB |
| `revelation.mp3` | `res://assets/audio/sfx/misc/revelation.mp3` | .MP3 | 115.1 KB |
| `rogues_tavern.mp3` | `res://assets/audio/music/rogues_tavern.mp3` | .MP3 | 5.2 MB |
| `sea_sound_01.wav` | `res://assets/audio/ambient/sea_sound_01.wav` | .WAV | 34.0 MB |
| `tattoo_machine_buzz.mp3` | `res://assets/audio/sfx/gameplay/tattoo_machine_buzz.mp3` | .MP3 | 591.1 KB |
| `type.mp3` | `res://assets/audio/sfx/ui/type.mp3` | .MP3 | 20.2 KB |
| `up.mp3` | `res://assets/audio/sfx/ui/up.mp3` | .MP3 | 29.6 KB |
| `valve_fx.mp3` | `res://assets/audio/sfx/doors/valve_fx.mp3` | .MP3 | 66.8 KB |
| `whoosh.mp3` | `res://assets/audio/sfx/ambient/whoosh.mp3` | .MP3 | 66.1 KB |

### 🔊 SFX - Exploração, Movimento & Portas (5 faixas — 309.9 KB)

| Faixa / Efeito | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `door.mp3` | `res://assets/audio/sfx/doors/door.mp3` | .MP3 | 50.2 KB |
| `DOOR_NIGHT.mp3` | `res://assets/audio/sfx/doors/DOOR_NIGHT.mp3` | .MP3 | 51.0 KB |
| `Door_sound.mp3` | `res://assets/audio/sfx/doors/Door_sound.mp3` | .MP3 | 54.0 KB |
| `dropping-rocks.mp3` | `res://assets/audio/sfx/misc/dropping-rocks.mp3` | .MP3 | 83.4 KB |
| `ink_drop.mp3` | `res://assets/audio/sfx/gameplay/ink_drop.mp3` | .MP3 | 71.2 KB |

### 🔊 SFX - Horror, Sanidade & Criaturas (2 faixas — 3.3 MB)

| Faixa / Efeito | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `whisper.mp3` | `res://assets/audio/sfx/ambient/whisper.mp3` | .MP3 | 758.4 KB |
| `whisper1.wav` | `res://assets/audio/voices/whisper1.wav` | .WAV | 2.5 MB |

### 🔊 SFX - Interface, Menus & HUD (4 faixas — 7.0 MB)

| Faixa / Efeito | Caminho no Projeto (`res://`) | Formato | Tamanho |
|---|---|---|---|
| `click.mp3` | `res://assets/audio/sfx/ui/click.mp3` | .MP3 | 15.0 KB |
| `click2.mp3` | `res://assets/audio/sfx/ui/click2.mp3` | .MP3 | 16.5 KB |
| `corda_suicidio.mp3` | `res://assets/audio/sfx/ambient/corda_suicidio.mp3` | .MP3 | 74.2 KB |
| `ST. JAMES INFIRMARY - LOUIS ARMSTRONG AND HIS ORCHESTRA.mp3` | `res://assets/audio/music/ST. JAMES INFIRMARY - LOUIS ARMSTRONG AND HIS ORCHESTRA.mp3` | .MP3 | 6.9 MB |

---

## 🔮 5. SHADERS VISCERAIS (`.gdshader`)

O projeto conta com **39 shaders customizados**, responsáveis por efeitos de aberração cromática, distorção de sanidade, reflexos de janelas, dissolução e neblina do Vazio:

| Shader | Caminho no Projeto (`res://`) | Tamanho |
|---|---|---|
| `arm_dissolve.gdshader` | `res://tattoo_sim_test/arm_dissolve.gdshader` | 1.1 KB |
| `arm_skin_layered.gdshader` | `res://tattoo_sim_test/arm_skin_layered.gdshader` | 4.6 KB |
| `beam_ball.gdshader` | `res://assets/_third_party/BinbunVFX/beam_vfx/src/shader/beam_ball.gdshader` | 761 B |
| `beam_core.gdshader` | `res://assets/_third_party/BinbunVFX/beam_vfx/src/shader/beam_core.gdshader` | 1.2 KB |
| `beam_flare.gdshader` | `res://assets/_third_party/BinbunVFX/beam_vfx/src/shader/beam_flare.gdshader` | 1.8 KB |
| `beam_outer.gdshader` | `res://assets/_third_party/BinbunVFX/beam_vfx/src/shader/beam_outer.gdshader` | 1.7 KB |
| `billboard_flare.gdshader` | `res://assets/_third_party/BinbunVFX/loot_effects/src/shader/billboard_flare.gdshader` | 1.7 KB |
| `blood_spray.gdshader` | `res://shaders/blood_spray.gdshader` | 1.6 KB |
| `blood_wire.gdshader` | `res://shaders/blood_wire.gdshader` | 1.4 KB |
| `camera_lense.gdshader` | `res://environment/water/shaders/camera_lense.gdshader` | 2.2 KB |
| `checker.gdshader` | `res://assets/_third_party/BinbunVFX/shared/shader/checker.gdshader` | 709 B |
| `dark_water_gerstner.gdshader` | `res://shaders/dark_water_gerstner.gdshader` | 4.2 KB |
| `dissolve_overlay.gdshader` | `res://horror/dissolve_overlay.gdshader` | 855 B |
| `ember_particles.gdshader` | `res://shaders/ember_particles.gdshader` | 2.2 KB |
| `fire_core.gdshader` | `res://assets/_third_party/BinbunVFX/FlameFX/shader/fire_core.gdshader` | 2.4 KB |
| `fire_overlay.gdshader` | `res://assets/_third_party/BinbunVFX/FlameFX/shader/fire_overlay.gdshader` | 2.5 KB |
| `fire_particle.gdshader` | `res://assets/_third_party/BinbunVFX/FlameFX/shader/fire_particle.gdshader` | 3.6 KB |
| `fog.gdshader` | `res://shaders/fog.gdshader` | 1.2 KB |
| `fog_card.gdshader` | `res://shaders/fog_card.gdshader` | 1.6 KB |
| `glow_core.gdshader` | `res://assets/_third_party/BinbunVFX/loot_effects/src/shader/glow_core.gdshader` | 1.2 KB |
| `glow_fresnel.gdshader` | `res://assets/_third_party/BinbunVFX/shared/shader/glow_fresnel.gdshader` | 2.6 KB |
| `glow_particle.gdshader` | `res://assets/_third_party/BinbunVFX/beam_vfx/src/shader/glow_particle.gdshader` | 213 B |
| `glow_tube.gdshader` | `res://assets/_third_party/BinbunVFX/loot_effects/src/shader/glow_tube.gdshader` | 1.8 KB |
| `gold_glow.gdshader` | `res://shaders/gold_glow.gdshader` | 753 B |
| `horror_overlay.gdshader` | `res://horror/horror_overlay.gdshader` | 2.5 KB |
| `ink_line.gdshader` | `res://shaders/ink_line.gdshader` | 1020 B |
| `ink_splash.gdshader` | `res://shaders/ink_splash.gdshader` | 946 B |
| `interact_highlight.gdshader` | `res://shaders/interact_highlight.gdshader` | 496 B |
| `item_shine.gdshader` | `res://shaders/item_shine.gdshader` | 984 B |
| `opaque.gdshader` | `res://assets/_third_party/BinbunVFX/shared/shader/opaque.gdshader` | 4.6 KB |
| `particle_star.gdshader` | `res://assets/_third_party/BinbunVFX/loot_effects/src/shader/particle_star.gdshader` | 635 B |
| `sanity_segmented.gdshader` | `res://horror/sanity_segmented.gdshader` | 2.5 KB |
| `sky.gdshader` | `res://assets/_third_party/BinbunVFX/shared/shader/sky.gdshader` | 4.1 KB |
| `transparent.gdshader` | `res://assets/_third_party/BinbunVFX/shared/shader/transparent.gdshader` | 5.2 KB |
| `vhs.gdshader` | `res://shaders/vhs.gdshader` | 2.8 KB |
| `vignette.gdshader` | `res://shaders/vignette.gdshader` | 730 B |
| `vignette_post.gdshader` | `res://shaders/vignette_post.gdshader` | 1.3 KB |
| `visual_water.gdshader` | `res://environment/water/shaders/visual_water.gdshader` | 13.4 KB |
| `water_visual.gdshader` | `res://assets/shaders/water/water_visual.gdshader` | 5.8 KB |

---

## 🏺 6. DESTAQUES DE PESO & ASSETS CRÍTICOS EM DISCO

Os maiores pesos de cena e geometria que requerem atenção de carregamento assíncrono ou otimização de malha:

### 🏆 Top 10 Cenas mais Pesadas (`.tscn`):

| Cena | Tamanho | Contexto Arquitetural |
|---|---|---|
| `cenario.tscn` | **167.4 MB** | `scenes/world/cenario.tscn` |
| `Main.tscn` | **166.7 MB** | `Main.tscn` |
| `cabinete+de+curiosidades.tscn` | **141.0 MB** | `cabinete+de+curiosidades.tscn` |
| `engine_mecanica_01.tscn` | **139.4 MB** | `scenes/porao/engine_mecanica_01.tscn` |
| `porao.tscn` | **106.8 MB** | `scenes/porao/porao.tscn` |
| `parede_esgoto.tscn` | **100.5 MB** | `scenes/porao/parede_esgoto.tscn` |
| `tubos_.tscn` | **48.5 MB** | `scenes/porao/tubos_.tscn` |
| `ink_basic.tscn` | **46.4 MB** | `ink_basic.tscn` |
| `mercurio_alquimico.tscn` | **41.2 MB** | `scenes/porao/mercurio_alquimico.tscn` |
| `cartuchos.tscn` | **36.3 MB** | `scenes/porao/cartuchos.tscn` |

### 🏆 Top 10 Modelos 3D mais Pesados (`.fbx` / `.glb`):

| Modelo | Tamanho | Contexto |
|---|---|---|
| `cosmico_tripo_base.fbx` | **84.5 MB** | `npcs/cosmico/legacy/cosmico_tripo_base.fbx` |
| `dungeon_assets.glb` | **77.5 MB** | `assets/models/salas_ocultas/dungeon_assets.glb` |
| `tripo_convert_be26111e-6832-4ea5-96b3-6f7148592666.fbx` | **76.6 MB** | `npcs/cosmico/tripo/tripo_convert_be26111e-6832-4ea5-96b3-6f7148592666.fbx` |
| `cosmico_idle.glb` | **74.6 MB** | `npcs/cosmico/legacy/cosmico_idle.glb` |
| `Lying Down.fbx` | **73.4 MB** | `npcs/animation/female/emotes/Lying Down.fbx` |
| `Talking.fbx` | **73.1 MB** | `npcs/animation/male/reactions/Talking.fbx` |
| `Talking_01.fbx` | **73.1 MB** | `npcs/animation/male/reactions/Talking_01.fbx` |
| `Button Pushing.fbx` | **73.0 MB** | `npcs/animation/male/reactions/Button Pushing.fbx` |
| `Flying Back Death.fbx` | **73.0 MB** | `npcs/animation/male/death/Flying Back Death.fbx` |
| `Dismissing Gesture.fbx` | **73.0 MB** | `npcs/animation/male/reactions/Dismissing Gesture.fbx` |

---

## 🎯 7. CONSIDERAÇÕES E PROTOCOLOS DO ARQUITETO

1. **Occlusion & Sub-Cenas:** Cenas monumentais como `porao.tscn` (404.7 MB) e `cenario_porao.tscn` (172.9 MB) contêm grande volume de malhas embutidas texturizadas. O offset de 10km (`X=10000`) preserva o framerate do Overworld, mas instanciamento dinâmico é mandatório.
2. **Limpeza de Modelos Wrappers:** Diversos `.tscn` na raiz e em `assets/` são instâncias diretas de modelos importados (`sketchfab_scene.tscn`, `counter2_wrapper.tscn`, etc.) que devem ser mantidos catalogados para o sistema de transporte físico da Companion.
3. **Centralização de Áudio:** Os 67 efeitos sonoros cobrem todo o espectro visceral (desde passos rangentes até batimentos cardíacos de sanidade), estando mapeados nos barramentos `Master`, `SFX` e `Music` do Godot.
