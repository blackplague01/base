# MODO HISTÓRIA — O QUE FOI IMPLEMENTADO (Malice, 2026-11-15)

> **Estado:** implementado no produto em `C:\Users\marcu\Documents\malice\`.
> **Decisão do Criador:** ==não são quatro opções no menu. É **uma**== — *Modo História ON/OFF*,
> perguntado **antes de iniciar um Novo Jogo**, com uma frase de Nietzsche. O resto do desenho
> (sensibilidade, peso entre runs, finais) ficou como **ideia registada**, não como UI.

## 1. O que o jogador vê

| Ecrã | O que acontece |
| :--- | :--- |
| **Menu principal** | `Continuar` · `Novo Jogo` · `Coop` · `Sair` — inalterado. |
| **Clique em `Continuar`** | Carrega o save tal como está. **Nunca** pergunta o modo. |
| **Clique em `Novo Jogo`** | Abre o prompt: a frase de Nietzsche + *Modo História: ON* (já ligado) + `Entrar com este modo` / `Voltar ao Menu`. |

**A frase:** «Aquele que tem um porquê viver pode suportar quase qualquer como.» — Nietzsche.

O prompt é construído em código (`main_menu.gd::_mostrar_prompt_modo_historia()`), com
`ColorRect` + `CenterContainer` + `PanelContainer` + `CheckButton`. Não exige edição da cena.

## 2. O que ficou gravado (e onde)

**`scenes/ui/save_manager.gd`**
- `current_data["modo_historia"]: bool` — nasce `true` em `current_data` e em `reset_to_new_game()` (padrão canônico).
- `set_historia_mode(ativo: bool)` — grava a chave e chama `save_game()`.
- `get_historia_mode() -> bool` — leitura única para o resto do jogo.
- `load_game()` — se o save for antigo (sem a chave), repõe `true`. ==Save antigo não parte e entra no modo canônico.==

**`scenes/ui/main_menu.gd`**
- `_on_new_game_pressed()` — já **não** inicia o jogo; só abre o prompt (e faz o `leave_lobby`).
- `_mostrar_prompt_modo_historia()` — o overlay descrito acima.
- `_fechar_prompt_modo_historia()` — liberta o overlay (guarda contra duplo clique).
- `_iniciar_novo_jogo_confirmado()` — `reset_to_new_game()` → repõe `modo_historia` com a escolha
  do jogador → `change_scene_to_file(LAZY_LOADING_SCENE)`.

> ==Detalhe que morde:== `reset_to_new_game()` grava `modo_historia=false`. Por isso a escolha do
> jogador é **reposta depois** do reset — se fosse antes, o reset apagava-a e o ON nunca pegava.

## 3. O que o Modo História **não** faz

- **Não** toca no ruído, no `NoiseRing`, nas 7 células do player, no arsenal nem na biometria.
- **Não** bloqueia a extração: com ON ou OFF, o Ciclo de Incursão e Extração é o mesmo.
- **Não** dá itens. É uma **chave** que o resto do jogo consulta para ligar a camada de perfil
  (nevoa psicológica, contador de profundidade, memórias entre runs) — quando essa camada existir.

==Enquanto nada no jogo chamar `get_historia_mode()`, o Modo História é uma bandeira honesta mas
inerte.== Foi a escolha do Criador: primeiro o básico a rodar, depois a camada.

## 4. As ideias que ficaram de fora (não implementadas)

Registadas no roteiro `malice_roteiro_evolucao_lore.md`, sem UI e sem código:
sensibilidade do `NoiseRing` (0–10), peso entre runs (`total_runs`, `runs_com_historia`,
`profundidade_total_descida`, `memorias_salvas`), e os três finales (Puro / Completo / Caos).
**Nada disto está no menu** — e não deve ser apresentado como se estivesse.

## 5. O mote chega por papel (nota no refúgio — 2026-11-15)

O primeiro elo **diegético** entre o menu e o mundo: uma nota física no quarto refúgio, em cima da
escrivaninha, lê-se com `[E]`. ==Não se recolhe, não dá itens, não emite ruído de saque.==

| Peça | Caminho | O que faz |
| :--- | :--- | :--- |
| Script | `scenes/interactables/note_item.gd` | `Area3D` (layer 16 / mask 2), prompt `Label3D` por distância, abre overlay pausado (`get_tree().paused = true`), devolve o rato ao terminar. |
| Cena | `scenes/interactables/note_item.tscn` | Papel (`BoxMesh` 21×0.6×29.7 cm), `OmniLight3D` fraco, sem modelo externo. |
| Instância | `scenes/interiores/casa_refugio_interior.tscn` → `Mobiliario/NotaMote` | `(-0.85, 0.955, 2.86)`, rotação de 12° para parecer pousada. |
| Grupo | `NoteItems` | Para futuras notas serem encontradas por código sem tocar nesta. |

**O texto (o mote):** um bilhete sem remetente, assinado «— J.», que manda o sobrevivente ao
**Setor 01, torre de água**, bater três vezes para encontrar «o homem que não dorme»; e avisa:
*se algo te agarrar pelo peito, não resistas — pode ser o que te prende a ser arrancado.*
É [[raven_malice_perfil_protagonista|Jacob's Ladder]] vestido de noir, não uma seta de HUD.

**O que fica gravado no save** (chaves novas, todas em `current_data`):
`notas_lidas: { "nota_mote": true }` · `mote_ativo: true` · `mote_alvo: "setor_01_torre_agua"` ·
`mote_contato: "homem_que_nao_dorme"`. ==Ninguém lê estas chaves ainda.== São o contrato para o
próximo passo: o NPC do Setor 01 só fala se `mote_ativo` for verdadeiro.

**Prova:** `--check-only --script res://scenes/interactables/note_item.gd` → exit 0; sonda de cena
(headless) instanciou o refúgio e leu `titulo=BILHETE — SEM REMETENTE | corpo=343 chars |
alvo=setor_01_torre_agua`; arranque `--quit-after 90` → exit 0, sem `SCRIPT ERROR`.

## 6. A abertura: câmera fixa + Standing_Up (2026-11-15)

Decisão do Criador: ==o Modo História passa a ser **ON por padrão**.== Novo Jogo começa com o
sobrevivente a levantar-se do chão do refúgio, visto por uma câmara fixa da cena; quando o clipe
acaba, a câmara do player assume e o controlo é devolvido.

| Peça | Caminho | O que faz |
| :--- | :--- | :--- |
| Câmara | `CasaRefugioInterior/CameraIntro` (`Camera3D`) em `casa_refugio_interior.tscn` | Em `(0.55, 1.55, -1.9)`, `look_at` para o ponto de spawn `(-1.8, 0.45, 0.05)`. |
| Guião | `scenes/interiores/intro_despertar.gd` | Instala o clipe, trava o corpo, troca a câmara, espera `clip.length`, devolve tudo. |
| Trava | `modules/player/animation.gd` → `intro_hold: bool` | `tick()` volta atrás enquanto for verdadeiro: nada substitui o clipe em curso. |
| Pausa motora | `player.is_interacting = true` | Mesma trava usada pelo saque (velocidade a zero), sem inventar mecanismo novo. |
| Chave | `intro_pendente` no `SaveManager` | Nasce `true` no `current_data` e no `reset_to_new_game()`; `mark_intro_seen()` põe a `false` e grava. |

**Como o clipe entra:** `Standing_Up.fbx` já está importado (`res://assets/animations/player/Standing_Up.fbx`,
clipe `mixamo_com`, 11.4 s, 35 trilhas), mas ==não estava na `player_library.tres`==. A entrada
`"standing_up"` foi acrescentada ao mapa `BODY_FBX` de `modules/shared/anim_retarget.gd`, e o
`retarget_fbx()` canónico trata do resto: reescreve as trilhas para `Armature/Skeleton3D:<osso>` e
converte o Hips com o offset de −90° em X. ==Copiar as trilhas à mão não funciona== — a primeira
tentativa animou o vazio e, depois de corrigido o prefixo, o corpo inclinava-se e derrapava 0.87 m
(mediu-se `world_hips z` a andar de 0.057 para −0.814): o rig do player usa outra convenção de eixos
(rest do Hips em `z = −0.9655`, Y-up no FBX). O pipeline do projeto já resolvia isto; agora é ele que
serve a abertura.

**Duração:** 11.4 s é demasiado para uma câmara parada. O `playback_speed` (exportado na câmara)
está a **2.8×** → a abertura dura ≈ **4.1 s**. É o botão a rodar se quiseres mais curto.

**Fade in:** `fade_in_duration = 1.6` (também exportado). Um `CanvasLayer` (`IntroFade`, layer 200)
com um `ColorRect` preto entra a alpha 1 e desce a 0 com curva SINE; o tween vive no próprio layer,
por isso o preto dissolve-se mesmo que a câmara seja libertada. A inserção é `call_deferred` — durante
o `_ready` a árvore está ocupada e `add_child()` direto falha com «Parent node is busy setting up
children». Medido: `t0 alpha=1.00` → `t0.5 0.85` → `t1.3 0.14` → `t2.3 layer removido`.

**Estado medido (sonda headless, refúgio instanciado):**

| t | `world_hips` (x, y, z) | clipe |
| :--- | :--- | :--- |
| 0.1 s | (−1.846, **0.105**, 0.105) | `standing_up` 2.8× |
| 2.5 s | (−1.846, **0.825**, 0.105) | `standing_up` |
| 3.9 s | (−1.846, **0.903**, 0.105) | `standing_up` |
| 4.7 s | — `camera=Camera3D` · `interacting=false` · `anim=idle` | devolvido ao player |

Sobe 0.105 → 0.903 m sem deriva horizontal (x e z constantes), e termina na altura exata do idle
(0.9029). Nenhum `SCRIPT ERROR` no arranque; todos os `--check-only` a exit 0.

**Ordem de arranque inalterada:** `main_menu.tscn` → Novo Jogo → prompt (agora com *Modo História: ON*
já ligado) → `lazy_loading_screen.tscn` → `casa_refugio_interior.tscn`. `Continuar` não toca a
abertura: `load_game()` põe `intro_pendente = false` em saves antigos.

## 7. Morrer devolve o corpo ao Refúgio (2026-11-15)

Decisão do Criador: ==morrer nunca devolve o sobrevivente ao meio do setor.== Ele acorda no Refúgio,
com a mesma abertura (câmara fixa + `standing_up` + fade in) a acontecer outra vez.

| Peça | Caminho | O que faz |
| :--- | :--- | :--- |
| Fluxo | `player_hero_modular.gd::_start_respawn_sequence()` | Mantém o `death` e espera 2.6 s; ao fim chama `_wake_up_in_refugio()` em vez de `respawn_at_sector_spawn()`. |
| Despertar | `_wake_up_in_refugio()` | Grava `hp = max_hp`, `bpm = 65`, `stamina = max` em `update_player_state()`, aponta `current_scene` ao Refúgio, limpa a perseguição (`_clear_enemy_pursuit()`) e faz `change_scene_to_file(REFUGIO_SCENE)`. |
| Chave | `SaveManager.request_intro()` | Volta a pôr `intro_pendente = true` — é isto que faz a abertura tocar de novo. |
| Posição | `REFUGIO_SPAWN = (-1.8, 0, 0.05)` + `should_restore_saved_position = false` | A cena do Refúgio não reposiciona o corpo; sem isto, ele voltaria a aparecer nas coordenadas do setor. |

`respawn_at_sector_spawn()` **não foi apagado** — fica como caminho de recurso caso não exista
`SaveManager` (testes headless).

**Prova (sonda headless, caminho completo `_on_died`):**
`💀 O sobrevivente sucumbiu` → +2.6 s `💀 O corpo desperta no Refúgio` →
`intro_pendente=true` · `hp_save=100` · `cena_alvo=.../casa_refugio_interior.tscn` ·
`IntroFade alpha=0.42` (a dissolver) · `camera=CameraIntro` → e, terminada a abertura, `camera=Camera3D`.
`--check-only` e arranque a exit 0, sem `SCRIPT ERROR`.

## 8. A nota e a tecla E (2026-11-15)

O papel estava no mobiliário, mas o `[E]` não abria nada. **Duas avarias, ambas corrigidas:**

1. **O alcance nunca ligava.** Em `note_item.gd::_process()`, `_in_range` só podia ficar `true`
   no frame em que o jogador era descoberto — e nesse frame ele ainda estava no ponto de spawn,
   a mais de 2.6 m. Depois disso o código só sabia *desligar*, nunca ligar. E o `body_entered` da
   `Area3D` também não salvava: o papel está a `y = 0.955` (em cima da mesa) e a cápsula do corpo
   passa-lhe por cima sem tocar na caixa. Resultado: o rótulo ficava sempre em «[ PAPEL DOBRADO ]».
   ==Agora a distância é recalculada em cada frame== e o rótulo passa a `[E] LER NOTA` dentro do raio.
2. **O `E` não chegava à nota.** O `E` do jogador é consumido por `_unhandled_input` do próprio
   player (`_try_interact_loot`, que só conhecia Desgarrados e `LootItems`). Em vez de confiar na
   ordem de propagação, o player passou a ter o degrau **«2. Nota diegética»** antes do saque:
   dentro de 2.6 m, `open_note()` e o `E` para ali. A nota mantém o seu próprio `_unhandled_input`
   como segunda porta (com guarda, não abre duas vezes).

**Fechar:** a árvore fica `paused`, por isso o caminho de saída é o `shortcut` do botão
(*Dobrar o papel [E]*) — `E` **ou** `Esc`, além do rato e do `Enter`/`Espaço`.

**Prova (sonda headless, `Input.parse_input_event` + `Input.flush_buffered_events`):**
`in_range=true` · `prompt=[E] LER NOTA` → `E` → `overlay=true`, `paused=true`, corpo do bilhete
lido · `E` outra vez → `overlay` libertado, `paused=false` ·
`notas_lidas={"nota_mote": true}` · `mote_ativo=true` · `mote_alvo=setor_01_torre_agua`.
Nota: **sem `flush_buffered_events()` o teste mente** — o evento fica na fila e nada dispara.

**Tecido:** [[raven_malice|MÓDULO MALICE]] · [[raven_malice_perfil_protagonista|o perfil do protagonista]] ·
[[malice_roteiro_evolucao_lore|o roteiro]] · [[raven_aprendizados_e_regras|os aprendizados]].
