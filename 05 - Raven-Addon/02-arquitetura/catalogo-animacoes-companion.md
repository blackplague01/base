# 📚 Catálogo Mestre de Animações & Poses da Companion (sue — forma canônica)

> **Status:** ✅ ATIVO, REORGANIZADO & OPERACIONAL (Godot 4.7.2)  
> **Script de Referência:** `addons/raven_copilot/scripts/core/CompanionAnimationCatalog.gd`  
> **Entidade Consumidora:** `addons/raven_copilot/scripts/core/CompanionEntity.gd`  
> **Total de Animações Canônicas:** **69** (66 existentes + 3 órfãs formalizadas)  
> **Última Atualização:** 2026-09-22 — Reorganização de pastas por categoria; pasta `smart_object/` criada; duplicata `Falling.fbx` eliminada; backups movidos para `assets/backups/`

---

## 1. Visão Geral

Este catálogo centraliza e documenta todas as animações e poses suportadas pelo esqueleto da Companion (Trindade do Athenaeum: `sue` — forma canônica, `raven_v01` e `raven_v2`, rig Mixamo 65-bones; o legado `female_01` vive em `_legacy/` fora do hot path). O catálogo abrange desde locomoção fluida e posturas de assento/repouso até emotes, danças expressivas, gestos rituais de oração, combate armado e reações viscerais de horror abissal.

O script `CompanionAnimationCatalog.gd` atua como a única fonte da verdade em código, provendo:
* Mapeamento direto de arquivos `.fbx`.
* Definição de modo de repetição (`loop_mode = LOOP_LINEAR` vs `LOOP_NONE`).
* Mapeamento de sinônimos em linguagem natural para que os modelos neurais (Groq, Gemini, Ollama) acionem poses automaticamente via tags `[ANIM:<nome>]`.
* Calibração vertical e angular para encaixe milimétrico em móveis e assentos do estúdio.
* **Auto-Discovery Dinâmico:** Varredura em tempo de execução capaz de assimilar novos arquivos `.fbx` e `.glb` adicionados ao disco sem reiniciar o projeto.

---

## 2. Tabela de Animações Canônicas Catalogadas

### 🪑 2.1. Smart Objects & Móveis (Cadeiras, Cama, Assentos, Chão & Repouso)

> **Pasta:** `smart_object/` (criada na reorganização de 2026-09-22) — 14 arquivos.

| ID Canônico | Nome de Exibição | Arquivo FBX | Loop? | Tags de IA / Sinônimos | Aplicação / Comportamento |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `sit_chair` | Sentar na Cadeira | `smart_object/Female Sitting Pose.fbx` | ✅ Sim | `sit`, `sentar`, `cadeira`, `banco`, `poltrona`, `descansar_sentada` | Sentar relaxada em cadeiras do estúdio ou balcão (Height: -1.18m). |
| `sit_meeting` | Conversa à Mesa | `smart_object/chatting while seated.fbx` | ✅ Sim | `sit_formal`, `reuniao`, `conversa_sentada` | Sentar atenta à mesa em reuniões e diálogos formais. |
| `sit_yell` | Protesto Sentada | `smart_object/sitting_yell.fbx` | ❌ Não | `sit_protest`, `sentada_gritando` | Gesticulação enfática e dramática enquanto sentada. |
| `sitting_talking` | Diálogo Sentada | `smart_object/sitting_talking.fbx` | ✅ Sim | `sit_talk`, `sentada_falando`, `conversar_sentada` | Gesticulação natural das mãos ao conversar sentada à mesa. |
| `sitting_floor` | Sentada no Chão | `smart_object/Sitting floor.fbx` | ✅ Sim | `sit_floor`, `sentar_chao`, `chao`, `esperar_sentada` | Postura de espera, descanso ou contemplação rente ao solo. |
| `male_sitting_pose` | Assento Firme | `smart_object/Male Sitting Pose.fbx` | ✅ Sim | `male_sitting`, `sentar_firme`, `assento_masculino` | Assento com postura corporal firme, ereta e aberta. |
| `lie_bed` | Repouso no Leito | `smart_object/Lying Down.fbx` | ✅ Sim | `rest`, `dormir`, `deitar`, `cama`, `repousar`, `lie_down` | Deitar de costas na cama do quarto de Elias. |
| `lie_gesture` | Gesto Deitada | `smart_object/Laying Hand Gesture_deitada.fbx` | ✅ Sim | `lie_talk`, `deitada_falando` | Falar gesticulando suavemente com a mão enquanto deitada. |
| `lying_down_deitada` | Repouso Lateral | `smart_object/Lying Down_deitada.fbx` | ✅ Sim | `lying_deitada`, `deitar_lado`, `repousar_leito` | Pose deitada de lado para cama ou repouso confortável. |
| `sit_counter` | Sentada no Balcão | `smart_object/sentada_no_balcao.fbx` | ✅ Sim | `sit_counter`, `sentar_balcao`, `sentada_no_balcao`, `balcao_pose`, `atendimento_sentada` | Pose sentada relaxada e charmosa no balcão da recepção/sala principal (Height: -0.45m). |
| `sentada_no_balcao` | Alias Balcão | `smart_object/sentada_no_balcao.fbx` | ✅ Sim | `sentada_no_balcao`, `balcao_sentada` | Alias de `sit_counter` para o mesmo arquivo (Height: -0.45m). |
| `brincando_sozinha_sexy` | Íntima Clássica | `smart_object/brincando_sozinha_sexy.fbx` | ✅ Sim | `brincando_sozinha_sexy`, `intimate_solo`, `siririca`, `toque_intimo`, `momento_intimo` | Animação e pose íntima com pernas abertas. |
| `intimate_solo` | Íntima IK | `smart_object/brincando_sozinha_sexy.fbx` | ✅ Sim | `intimate_solo`, `brincando_sozinha_sexy`, `siririca`, `toque_intimo`, `momento_intimo` | Mesma pose, sincronizada ao MasturbationIK. |
| `brincando_sozinha_de_costas` | Íntima de Costas | `smart_object/brincando_sozinha_de_costas.fbx` | ✅ Sim | `intimate_back`, `de_costas`, `rebolar_costas` | Pose íntima de costas com mãos nos joelhos e balanço sensual de quadris. |
| `brincando_no_balcao` | Íntima no Balcão | `smart_object/brincando_no_balcao.fbx` | ✅ Sim | `brincando_no_balcao`, `balcao_intimo`, `parede_sexy`, `apoiada_balcao`, `intimate_counter` | Pose íntima apoiada no balcão/parede (Height: -0.45m). |
| `pose_puf1_sexy_01` | Íntima no Pufe | `smart_object/pose_puf1_sexy_01.fbx` | ✅ Sim | `pose_puf1_sexy_01`, `pufe_sexy`, `pufe_intimo`, `puf`, `intimate_puf`, `apoiada_pufe` | Pose/ciclo íntimo no pufe com coluna arqueada e bounce de quadris. |

---

### 🚶 2.2. Locomoção, Movimentação & Furtividade

| ID Canônico | Arquivo FBX | Loop? | Tags de IA / Sinônimos | Aplicação / Comportamento |
| :--- | :--- | :---: | :--- | :--- |
| `idle` | `locomotion/idle.fbx` | ✅ Sim | `idle`, `parar`, `ficar_parada`, `esperar` | Postura padrão de repouso em pé. |
| `walking` | `locomotion/Catwalk Walking.fbx` | ✅ Sim | `walk`, `andar`, `caminhar`, `seguir` | Caminhada ritmada para acompanhar Elias no estúdio. |
| `female_walk_alt` | `locomotion/Female Walk.fbx` | ✅ Sim | `female_walk`, `caminhada_suave` | Caminhada feminina clássica e suave. |
| `running` | `locomotion/running.fbx` | ✅ Sim | `run`, `correr`, `apressar` | Corrida ágil para alcançar o jogador em médias/longas distâncias. |
| `jump` | `locomotion/jump.fbx` | ❌ Não | `jump`, `pular`, `saltar` | Salto vertical para transpor desníveis ou coletar itens altos. |
| `crouch` | `locomotion/crouch.fbx` | ✅ Sim | `crouch`, `agachar`, `furtivo` | Agachamento furtivo para coleta rente ao solo ou discrição. |
| `crawling` | `locomotion/Crawling.fbx` | ✅ Sim | `crawl`, `rastejar`, `engatinhar` | Rastejamento no solo para passagens estreitas e cenas de horror. |
| `falling` | `locomotion/Falling.fbx` | ✅ Sim | `fall`, `caindo`, `queda` | Queda contínua pelo ar após perda de chão. |
| `standing_up` | `locomotion/Standing Up.fbx` | ❌ Não | `stand_up`, `levantar`, `erguer` | Transição corporal levantando-se do solo. |
| `left_strafe` | `locomotion/left_strafe.fbx` | ✅ Sim | `strafe_left` | Passo lateral esquerdo rápido. |
| `left_strafe_walk`| `locomotion/left_strafe_walk.fbx` | ✅ Sim | `strafe_walk_left` | Caminhada lateral contínua para a esquerda. |
| `right_strafe` | `locomotion/right_strafe.fbx` | ✅ Sim | `strafe_right` | Passo lateral direito rápido. |
| `right_strafe_walk`| `locomotion/right_strafe_walk.fbx` | ✅ Sim | `strafe_walk_right` | Caminhada lateral contínua para a direita. |
| `left_turn` | `locomotion/left_turn.fbx` | ❌ Não | `turn_left` | Giro direcional de corpo para a esquerda. |
| `right_turn` | `locomotion/right_turn.fbx` | ❌ Não | `turn_right` | Giro direcional de corpo para a direita. |

---

### 🎭 2.3. Emotes, Gestos, Danças & Espiritualidade

| ID Canônico | Arquivo FBX | Loop? | Tags de IA / Sinônimos | Aplicação / Comportamento |
| :--- | :--- | :---: | :--- | :--- |
| `praying` | `emotes/Praying.fbx` | ✅ Sim | `pray`, `rezar`, `oracao`, `orando`, `ajoelhada` | Postura de oração e devoção mística diante do santuário. |
| `leaning` | `emotes/Leaning.fbx` | ✅ Sim | `lean`, `encostar`, `encostada`, `parede` | Postura encostada relaxada em paredes, bancadas ou móveis. |
| `joyful_jump` | `emotes/joyful_jump.fbx` | ❌ Não | `joyful_jump`, `alegria`, `comemorar`, `obrigado` | Salto alegre após coletar itens ou receber ordens queridas. |
| `Kiss` | `emotes/Kiss.fbx` | ❌ Não | `kiss`, `beijo`, `carinho`, `amor`, `pacto_selado` | Beijo soprado com as mãos em demonstração de afeto ou pacto. |
| `Thinking` | `emotes/Thinking.fbx` | ✅ Sim | `think`, `pensar`, `ponderar`, `examinar` | Mão no queixo em atitude pensativa ou ao inspecionar objetos. |
| `Stroke Shaking Head`| `emotes/Stroke Shaking Head.fbx`| ❌ Não | `shake_head`, `negar`, `duvida`, `receio` | Balançar suave da cabeça em reflexão, receio ou negação. |
| `hand_raising` | `emotes/Hand Raising.fbx` | ❌ Não | `hand_raising`, `levantar_mao`, `aceno`, `saudar` | Erguer a mão em saudação amigável ou para pedir a palavra. |
| `taking_item` | `emotes/Taking Item.fbx` | ❌ Não | `taking_item`, `receber_item`, `pegar_da_mao` | Estender a mão para receber um objeto oferecido pelo jogador. |
| `picking_up` | `emotes/Picking Up.fbx` | ❌ Não | `pick_up`, `pegar_chao`, `apanhar` | Curvar o tronco para apanhar um item no solo. |
| `taunt` | `emotes/Taunt.fbx` | ❌ Não | `taunt`, `provocar`, `provocacao`, `desafiar` | Gesto de desafio corporal e deboche místico. |
| `Belly Dance` | `emotes/Belly Dance.fbx` | ✅ Sim | `dance`, `dancar`, `danca`, `dança`, `danca_ventre` | Dança oriental suave, artística e expressiva. |
| `bellydancing` | `emotes/Bellydancing.fbx` | ✅ Sim | `bellydancing`, `danca_ritmada`, `dancar_ritmo` | Variação ritmada e hipnótica da dança do ventre. |
| `snake_hip_hop_dance`| `emotes/Snake Hip Hop Dance.fbx`| ✅ Sim | `snake_hip_hop`, `hiphop`, `ritmo_urbano` | Dança expressiva com movimento de serpente no quadril. |
| `Female Standing Pose`| `emotes/Female Standing Pose.fbx`| ✅ Sim | `stand_pose`, `pose_em_pe`, `postura_elegante`| Postura elegante e serena em pé. |
| `talking_01` | `emotes/Talking.fbx` | ✅ Sim | `talk`, `talking`, `falar`, `conversar`, `dialogo` | Gesticulação natural dos braços ao falar em pé (Variação 1). |
| `talking_02` | `emotes/Talking (1).fbx` | ✅ Sim | `talk_alt`, `talking_alt`, `falar_enfatico` | Gesticulação expressiva com as mãos em diálogos longos (Variação 2). |
| `bashful` | `emotes/Bashful.fbx` | ✅ Sim | `bashful`, `timida`, `timidez`, `vergonha`, `envergonhada` | Postura tímida de pudor, gesto discreto. |
| `yawn` | `emotes/Yawn.fbx` | ❌ Não | `yawn`, `bocejo`, `bocejar`, `cansada`, `sono` | Bocejo expressivo de cansaço. |
| `standing_using_item`| `emotes/Standing Using item.fbx`| ✅ Sim | `usar_item`, `item_em_maos`, `segurando` | Em pé usando ou segurando um item nas mãos. |

---

### ⚔️ 2.4. Combate, Magia & Posturas de Tiro

| ID Canônico | Arquivo FBX | Loop? | Tags de IA / Sinônimos | Aplicação / Comportamento |
| :--- | :--- | :---: | :--- | :--- |
| `great_sword_power_up`| `combat/great_sword_power_up.fbx`| ❌ Não| `power_up`, `canalizar`, `magia`, `ativar_ritual`| Canalização de energia mágica / postura preparatória de ritual. |
| `great_sword_slash` | `combat/great_sword_slash.fbx` | ❌ Não | `attack`, `golpe`, `slash`, `atacar` | Golpe ofensivo com espada ou foice etérea. |
| `rifle_aiming_idle` | `combat/rifle_aiming_idle.fbx` | ✅ Sim | `aim`, `mirar`, `vigiar`, `sentinela` | Postura armada de vigilância empunhando fuzil/arma de longa distância. |
| `idle_aiming` | `combat/Idle Aiming.fbx` | ✅ Sim | `idle_aiming`, `mirar_parada`, `postura_de_tiro` | Postura estática de mira travada aguardando disparo. |
| `firing_rifle` | `combat/firing_rifle.fbx` | ❌ Não | `shoot`, `disparo`, `atirar` | Disparo frontal ágil de projétil balístico ou mágico. |

---

### 👁️‍🗨️ 2.5. Diálogo, Reações de Horror & Derrota

| ID Canônico | Arquivo FBX | Loop? | Tags de IA / Sinônimos | Aplicação / Comportamento |
| :--- | :--- | :---: | :--- | :--- |
| `shrugging` | `reactions/Shrugging.fbx` | ❌ Não | `shrug`, `duvida`, `dar_de_ombros`, `nao_sei` | Gesto de dar de ombros indicando dúvida, hesitação ou indiferença. |
| `angry` | `reactions/Angry.fbx` | ❌ Não | `angry`, `irritada`, `brava`, `furia` | Postura corporal brava e irritada. |
| `crying` | `reactions/Crying.fbx` | ✅ Sim | `cry`, `chorar`, `tristeza`, `luto`, `angustia` | Choro com mãos no rosto diante de dores e tragédias do Vazio. |
| `terrified` | `reactions/Terrified.fbx` | ❌ Não | `terrified`, `terror`, `panico`, `horror` | Reação súbita de pânico diante de aparições monstruosas. |
| `witness` | `reactions/Witness_mixamo.fbx` | ❌ Não | `witness`, `testemunhar`, `choque_visual` | Choque paralisante ao testemunhar uma abominação cósmica. |
| `teeter` | `reactions/teeter.fbx` | ❌ Não | `stumble`, `desequilibrio`, `assustada`, `vertigem`| Desequilíbrio cambaleante após tremores ou perda súbita de sanidade. |
| `falling_reaction` | `locomotion/Falling.fbx`¹ | ❌ Não | `fall_reaction`, `queda_assustada`, `tropeço` | Reação de sobressalto e perda brusca de apoio. |
| `death` | `reactions/death.fbx` | ❌ Não | `death`, `cair`, `desmaiar`, `inconsciente` | Colapso completo ao solo por exaustão ou dano letal. |
| `dying_alt` | `reactions/Dying.fbx` | ❌ Não | `dying`, `agonizar`, `sucumbir`, `morte_lenta` | Agonia lenta e prostração antes do colapso final. |

> ¹ Duplicata `reactions/Falling.fbx` (byte-idêntica a `locomotion/Falling.fbx`) eliminada em 2026-09-22; `falling` e `falling_reaction` compartilham o mesmo arquivo físico.

---

## 3. Mecanismos Avançados do Catálogo

### 🔍 3.1. Auto-Discovery Dinâmico de Animações no Disco
O catálogo não depende estritamente do dicionário hardcoded. Ele implementa varredura recursiva de arquivos via `scan_and_register_dynamic_animations()`:

```gdscript
# Escaneia a pasta e registra novos arquivos .fbx ou .glb automaticamente
var novas_anims = CompanionAnimationCatalog.scan_and_register_dynamic_animations()
# Retorna lista de slugs registrados: ["crawling_fast", "spell_cast", ...]
```

* **Detecção Automática de Categoria:** Arquivos colocados em pastas como `/locomotion/`, `/combat/` ou `/reactions/` herdam a categoria e regras de loop adequadas.
* **Geração de Slugs & Tags:** Nomes de arquivos como `Spell Cast (1).fbx` são convertidos automaticamente no slug `spell_cast_1`, gerando tags de linguagem natural para a IA utilizá-los sem intervenção de código.
* **Convenção Pasta = Categoria (2026-09-22):** as subpastas de `assets/animations/female/` espelham as categorias do catálogo — `locomotion/` (16), `emotes/` (20), `smart_object/` (14), `combat/` (5) e `reactions/` (8), totalizando 63 FBX. A antiga `death/` foi mesclada em `reactions/`. Backups vivem fora da árvore escaneada, em `assets/backups/`, para não serem assimilados como animação dinâmica.
* **Regra de duplicatas:** dois IDs podem apontar para o mesmo arquivo quando representam leituras distintas do mesmo clip (`falling`/`falling_reaction`, `sit_counter`/`sentada_no_balcao`, `brincando_sozinha_sexy`/`intimate_solo`); arquivos byte-idênticos duplicados são eliminados mantendo-se a cópia canônica.

---

### 📐 3.2. Calibração Persistente de Assentos (`Seat Calibration`)
Para garantir que a companheira nunca levite sobre cadeiras nem enterre os quadris no estofado da cama:

1. **Altura Vertical (Height Offset):** 
   * `CompanionAnimationCatalog.get_height_offset(anim_id, marker_name)` retorna o deslocamento em metros (ex.: `-1.18m` para cadeiras de madeira).
   * Ajustável em runtime via tag `[SEAT_HEIGHT:cadeira_sala=-1.15]`.
2. **Rotação Horizontal (Yaw Offset):** 
   * `CompanionAnimationCatalog.get_yaw_offset(anim_id, marker_name)` ajusta o ângulo do corpo em graus para alinhar as costas ao encosto.
   * Ajustável em runtime via tag `[SEAT_ANGLE:cadeira_sala=90.0]`.
3. **Persistência em Disco:** As calibrações manuais e de runtime são salvas no arquivo de configuração do usuário: `user://companion_seat_calibration.cfg`.

---

### 🤖 3.3. Exemplos Práticos de Uso no GDScript

```gdscript
# 1. Obter caminho do FBX por ID
var path: String = CompanionAnimationCatalog.get_anim_path("praying")

# 2. Resolver tipo de móvel para animação correspondente
var anim_cadeira: String = CompanionAnimationCatalog.resolve_smart_object_anim("cadeira") # "sit_chair"
var anim_cama: String = CompanionAnimationCatalog.resolve_smart_object_anim("cama")       # "lie_bed"

# 3. Resolver tag de linguagem natural emitida pela LLM
var anim_ia: String = CompanionAnimationCatalog.resolve_ai_tag("rezar")   # "praying"
var anim_ia2: String = CompanionAnimationCatalog.resolve_ai_tag("dormir") # "lie_bed"
var anim_ia3: String = CompanionAnimationCatalog.resolve_ai_tag("dancar") # "belly_dance"

# 4. Verificar se a animação deve rodar em Loop contínuo
if CompanionAnimationCatalog.is_loop(anim_ia):
    anim_node.loop_mode = Animation.LOOP_LINEAR
else:
    anim_node.loop_mode = Animation.LOOP_NONE

# 5. Aplicar o offset vertical milimétrico de assento
var y_offset: float = CompanionAnimationCatalog.get_height_offset("sit_chair", "cadeira_sala")
target_pos.y += y_offset
```
