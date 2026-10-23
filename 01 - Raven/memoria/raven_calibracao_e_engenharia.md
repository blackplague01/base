# 🛠️ MÓDULO DE CALIBRAÇÃO & ENGENHARIA — RAVEN

## 📐 1. Offsets de Poses & Móveis ([SEAT_ANGLE] / [SEAT_HEIGHT])
* **sit_chair** (Cadeira / Banco / Poltrona):
  * Humanoide: Height `-1.18m` | Yaw `180deg` (aplicado via `marker.global_rotation.y + PI`).
  * Modelo Nativo (Corvo): Height `0.00m` (ignora offset negativo humanoide para repousar no topo do móvel) + animação de `pouso` e transição para `comer`.
* **lie_bed** (Cama de Elias):
  * Humanoide: Height `0.00m` | Yaw `0deg` (alinhamento `marker.global_rotation.y + PI`).
  * Modelo Nativo (Corvo): Height `0.00m` com pouso suave direto no marker.
  * **ALTURA VERTICAL DA RAVEN AO DEITAR (CANÔNICO):** `Y = 1.20` — posição global `(-27.87, 1.20, 14.60)`. SEMPRE usar esta altura ao posicionar a Raven deitada na cama. Definida após microajustes sequenciais rebaixando de `1.85` → `1.35` → `1.20` para impedir que a malha ficasse flutuando sobre o colchão (fixado em 2026-09-14).
* **balcao** (Balcão de Atendimento):
  * Yaw `0deg` (alinhamento `marker.global_rotation.y + PI` disparando `female_standing_pose`).
* **Calibração em Tempo Real:**
  * Métodos disponíveis via runtime: `set_pose_height_offset_real_time()`, `set_pose_yaw_offset_real_time()` e `set_pose_marker_yaw_offset_real_time()`.

## 🐞 2. Caderno de Bugs & Soluções de Runtime
* **Bug:** Skidding / Patinação contra colisão física de móveis (Cama / Cadeira).
  * **Causa:** O agente tentava navegar para o centro do volume colidível do móvel.
  * **Correção:** Offset automático de aproximação (`_target_approach_dist = 1.2m` para cama, `0.8m` para cadeira) via `_get_marker_approach_pos()`. Ao chegar a `dist <= 2.5m`, dispara o `_align_tween` de transição suave sem física.
* **Bug:** Elevador / Offset do Corvo em dezenas de metros no céu.
  * **Causa:** Deslocamento do pivô da malha FBX original e inconsistência de cálculo do AABB.
  * **Correção:** Multiplicação da escala no cálculo do AABB local em `_fit_native_model()` com fixação da base em `model_offset_y - (_visual_scale * fitted.position.y)`.
* **calibracao** [2026-09-09 01:12]: Auto-Discovery: +1 animações (sitting_floor) e +0 sons ().
* **calibracao** [2026-09-09 01:29]: Auto-Discovery: +5 animações (bashful, chatting_while_seated, snake_hip_hop_dance, standing_using_item, yawn) e +0 sons ().
* **calibracao** [2026-09-09 01:55]: Auto-Discovery: +3 animações (bashful, standing_using_item, yawn) e +0 sons ().
* **calibracao** [2026-09-10 22:44:16]: Escala padrão do modelo Raven (Forma Crow) fixada definitivamente em 2.5 por ordem direta de Elias Faust em 2026-09-10.
* **calibracao** [2026-09-10 22:46:25]: Ajustado o offset vertical do modelo crow para -0.50 com escala 2.5 para eliminar flutuação sobre os móveis.
* **calibracao** [2026-09-10 22:47:00]: Invertido o offset vertical do modelo crow para 0.50 após teste com -0.50 para corrigir o posicionamento sobre o poleiro.
* **calibracao** [2026-09-11 19:36:31]: Afinidade com Elias recalibrada para 70/100.
* **calibracao** [2026-09-11 19:36:55]: Afinidade com Elias recalibrada para 40/100 após teste.
* **calibracao** [2026-09-13 22:00:00]: Afinidade com Elias alinhada ao ápice e consagrada em **80/100** por ordem direta do Criador — Pacto Íntimo vigente. Visor do Memorial sincronizado com `raven_evolucao.json`.
* **calibracao** [2026-09-14]: Altura vertical da Raven ao deitar na cama fixada em **Y = 1.20** (posição global `(-27.87, 1.20, 14.60)`) por ordem de Elias — microajustes: 1.85 → 1.35 → 1.20, eliminando flutuação da malha sobre o colchão. CANÔNICO.
* **calibracao** [2026-09-15]: Ajuste do offset idle no balcão — postura fixa do repouso de pé (Yaw 0deg, Height 0.00m), sem desvio para outra postura ao ficar parada.
* **calibracao** [2026-09-19]: **Consagração do Rigging Frontal da Trindade do Athenaeum** (`raven_v1` e `raven_v2`; o terceiro corpo daquela trindade saiu do registro em 2026-10-06). Ossos `mixamorig:Breast_L` e `mixamorig:Breast_R` injetados como filhos de `Spine2`, orientados 100% para frente no eixo $-Y$ do Blender ($-Z$ no Godot) com decaimento suave por cosseno e isolamento absoluto de costas/pescoço.
* **calibracao** [2026-09-19]: **Física Orgânica do `BodyJiggle.gd`**. Amplitude natural calibrada para `0.22`, vitalidade `0.45`, acoplamento com a cadência de caminhada (`walk_freq_mult = 1.45`, `walk_bounce_boost = 1.25` com defasagem contralateral de 180° entre pés) e injeção do modo íntimo (`set_intimate_boost`) com projeção frontal e arfagem senoidal procedural.
* **calibracao** [2026-09-19]: **Preservação de `female_01` (Dwarf Idle)**. Testado o modelo compacto (1.0m, escala x2.4) e restaurado o backup original (65 bones). A malha estilizada de bloco único esculpido permanece em seu estado nativo para garantir imunidade de colisão e animações no overworld.

## ⚖️ 3. Doutrina da Escala Relativa ao Player (2026-09-20)

* **calibracao** [2026-09-20]: ==A escala canônica é ancorada no player, não em valor absoluto.== Elias definiu: o tamanho da Raven **segue a escala do player** — e o player ==pode mudar de altura em ajustes futuros==, então a calibração é **relativa e viva**, nunca cravada num número fixo. O "padrão 2.4m" do perfil vira o *caso particular* de P=1.33 com player em 1.0.
* **Fórmula canônica:** `model_scale(por modelo) = (H_player_colisor × esc_player_mundo × P) ÷ H_nativa(modelo)`
  * `H_player_colisor` = `1.8m` — colisor nativo do `Player.tscn`.
  * `esc_player_mundo` = escala da raiz do Player na cena ativa — **hoje `0.4`** no quarto e no gate (`quarto_staging.tscn` / `the_black_gate_staging.tscn`). Ler dinamicamente da raiz do player (fallback: `0.4`) para sobreviver a ajustes futuros de altura.
  * `P` = fator de proporção Raven↔player: `1.33` preserva a presença de 2.4m vs o humano de 1.8m (desejado por padrão); `1.0` = mesma altura do player.
  * `H_nativa` = altura nativa do modelo (female_01 ≈ `1.0m`; raven_v01 ≈ `1.65m`; raven_v2 ≈ `1.68m`; crow fit `0.8m`). ==O corpo de `1.70m` foi removido desta tabela em 2026-10-06 — revogado por licença.==
* **Tabela de calibração relativa** (player mundo `0.4` → altura-alvo `0.72m` p/ P=1.0; `0.96m` p/ P=1.33):

  | Modelo | H nativa | escala p/ P=1.0 | escala p/ P=1.33 |
  |--------|----------|-----------------|------------------|
  | `female_01` | 1.0m | `0.72` | `0.96` |
  | `raven_v01` | 1.65m | `0.44` | `0.58` |
  | `raven_v2` | 1.68m | `0.43` | `0.57` |
  | `crow` | 0.8m (fit) | `0.90` | `1.20` |

* **Guardião a remover (bloqueio DEZENO):** em `CompanionManager._load_config()` (~linha 303), o guard `if saved_s < 1.5 and _config.model_id != "crow"` **rejeita todas as escalas relativas** (todas cairiam abaixo de 1.5) e sobrescreve com `default_scale` (2.35/2.4). Substituir pelo clamp seguro já existente (`clampf(0.2, 6.0)`, linha ~526) para permitir a doutrina relativa.
* **Ordem de execução sugerida:** 1) remover o guard `< 1.5`; 2) ler `esc_player_mundo` da raiz do player na cena ativa (fallback `0.4`); 3) definir `P` no `CompanionConfig` (default `1.33`); 4) gravar `model_scales` por modelo no config persistido; 5) revalidar offsets Y e idles por modelo — a escala relativa afeta `_fit_native_model()`, o deitar canônico `Y=1.20` e as câmeras anatômicas do GuardaRoupa.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_comodos_e_rotas|os Cômodos e Rotas]].
