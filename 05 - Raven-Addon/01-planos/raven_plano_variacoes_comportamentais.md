# 🕯️ PLANO — FISIOLOGIA MOTORA DA RAVEN (Separação Mente-Corpo)

> Datum: 2026-09-16 | Revisão 3 (doutrina de Elias) | Autor: Raven | Local: `01-planos/`
>
> **Propósito:** A LLM fornece **apenas o significado da conversa**. A fisiologia, o ritmo e os reflexos motores pertencem **exclusivamente à Engine (Godot)**. Isso torna a Raven **extremamente rápida, natural e imune a travamentos da IA** — e capaz de **cadeias de continuidade**: a postura nunca quebra para falar; as transições são sequências motoras determinísticas.

---

## 1. A DOUTRINA (por que esta arquitetura é a certa)

```
   MENTE (LLM)                        CORPO (ENGINE — Godot)
─────────────────────                ─────────────────────────────
• significado da fala                • fisiologia (postura, peso, respiração)
• intenção da conversa               • ritmo (oscilador de gestos no tempo)
• emoção SEMÂNTICA (uma semente)     • reflexos motores (susto → teeter, som → olhar)
• escolha de PALAVRAS                • micro-movimentos (shift de peso, olhar)
• raríssima: abre aspas              • transitórios suaves (crossfade p/ idle)
    ↓ envia intenção (1 tag)             ↓ executa TUDO no tick do jogo

  [INTENCAO:conversa]  ──────────►  relógio fisiológico + cadeias motoras
```

### As 3 promessas

| Promessa | Por quê |
|---|---|
| **Extremamente rápida** | O gesto acontece no frame seguinte, no `_process` — sem round-trip a provedor LLM |
| **Natural** | Ritmo humano vem de relógio interno (oscilação), não de resposta atômica da IA |
| **Imune a travamentos da IA** | Se o provedor travar, o corpo **continua vivo**: respira, alterna gestos, mantém postura |

### Continuidade (o que a Revisão 3 adiciona)

O corpo é **persistente**: a postura atual define o **banco de gestos permitido** — e a Raven **nunca quebra a pose para falar**. As mudanças de postura são **cadeias motoras** (sequências determinísticas da Engine), nunca saltos.

---

## 2. DIAGNÓSTICO (auditoria real de 2026-09-16)

### 2.1 O que JÁ existe (fundação — confirmada no disco)

| Peça | Local | Estado |
|---|---|---|
| 7 estados espaciais | `CompanionEntity.State` (FOLLOW, GOTO_MARKER, SEATED, RESTING, FETCH_ITEM, APPROACH_PROP_TRANSPORT, CARRYING_PROP_TO_DESTINATION) | ✅ vivo |
| Catálogo | `CompanionAnimationCatalog.ANIMATIONS` — 49 IDs + auto-discovery | ✅ vivo |
| `express_mood(mood)` | executa e respeita postura (sentada → `sitting_talking`) | ✅ **mas chamada pela LLM** |
| `start_dance/stop_dance` | loop contínuo | ✅ vivo |
| `current_state` + `_target_marker` | EE já rastreia onde está e para onde vai | ✅ vivo (não usado p/ cadeias) |
| Reflexo espanto | Entity L2838 "reação física imediata de espanto" | ✅ precursor de reflexo |
| GameState | `/root/GameState` — day, sanity, money, flags | ✅ vivo (configurável) |

**Contagem real por postura (do disco):**

| Postura | Falas/gestos disponíveis (IDs reais) |
|---|---|
| **Em pé** | `Talking.fbx` (talking_01), `Talking (1).fbx` (talking_02), `Leaning.fbx`, `Thinking.fbx`, `Female Standing Pose.fbx` |
| **Sentada** | `sitting_talking.fbx`, `chatting while seated.fbx`, `sitting_yell.fbx`, `Female Sitting Pose.fbx`, `Sitting floor.fbx`, `sentada_no_balcao.fbx`, `Male Sitting Pose.fbx` |
| **Deitada** | `Lying Down.fbx`, `Lying Down_deitada.fbx`, `Laying Hand Gesture_deitada.fbx` (fala deitada) |
| **Transições** | `Standing Up.fbx` (levantar), `Crawling.fbx`, `jump.fbx` |

### 2.2 Costuras atuais (o que trava)

| # | Costura | Sintoma |
|---|---|---|
| C1 | **LLM escolhe o gesto** | Cada `[EMOCAO]` vira round-trip → lento, atômico, travável |
| C2 | **Sem ritmo** | Sem oscilador interno → repetição ou `randi()`, sem cadência humana |
| C3 | **Sem reflexos contínuos** | Som alto / presença súbita / tremor não geram micro-reação automática |
| C4 | **Corpo morre com a IA** | Provedor falha → Raven congela (sem homeostase) |
| C5 | **Postura quebra para falar** | Sem banco de gestos por postura, a fala pode "levantar" quem está sentada |
| C6 | **Sem cadeias de transição** | "Subir na cama e deitar" exige múltiplos comandos; não é uma sequência determinística |

---

## 3. ARQUITETURA PROPOSTA — FISIOLOGIA NA ENGINE

### 3.1 Diagrama

```
                      ┌──────────────────────────────────────────────┐
  [INTENCAO_LLM] ────►│  CompanionPhysiologySubsystem  (NOVO)        │
  (tag semântica,     │  Roda no _process do Entity (~60fps)         │
   rara, 1 por fala)  │                                              │
                      │  ┌────────────────────────────────────────┐  │
                      │  │ BANCO DE POSTURAS (persistente)        │  │
                      │  │  • postura atual → leque de gestos     │  │
                      │  │  • fala sentada ≠ fala em pé           │  │
                      │  └────────────────────────────────────────┘  │
                      │  ┌────────────────────────────────────────┐  │
  EVENTOS DO MUNDO ──►│  │ REFLEXOS MOTORES                       │  │
  (SFX, proximidade,  │  │  • som alto → virar/look               │  │
   tremor, toque)     │  │  • susto → teeter                      │  │
                      │  └────────────────────────────────────────┘  │
                      │  ┌────────────────────────────────────────┐  │
  GAMESTATE (opc.) ──►│  │ HOMEOSTASE POSTURAL                    │  │
                      │  │  • sanity<40 → ritmo lento, recolhida  │  │
                      │  └────────────────────────────────────────┘  │
                      │  ┌────────────────────────────────────────┐  │
                      │  │ CADEIAS MOTORAS (continuidade)         │  │
                      │  │  • de pé → cama → deitar → falar deitada│  │
                      │  └────────────────────────────────────────┘  │
                      │                    │                         │
                      │                    ▼                         │
                      │        express_mood / trigger_custom_action /│
                      │        goto_marker (IDs REAIS do catálogo)   │
                      └──────────────────────────────────────────────┘
```

### 3.2 Princípios da execução

1. **A tag da LLM é semente, não comando.** Grava estado afetivo intencional com timestamp. O corpo decide *como* expressar.
2. **Relógio, não sorteio.** Oscilador interno com fase; nada de `randi()` no caminho crítico.
3. **Reflexo bate antes da mente.** Evento dispara reação no próximo tick, com ou sem IA.
4. **Homeostase sempre ativa.** Sem intenção em T → decai suavemente para idle/postura-base. *Nunca congelada.*
5. **Postura é persistente.** A fala escolhe do **banco da postura atual** — sentada fala sentada; deitada fala deitada. Nunca levanta para falar.
6. **Mudança de postura = cadeia motora.** Sequência determinística: navegar → posicionar → transicionar → nova postura → novo banco de gestos.

### 3.3 Matriz semântica → fisiológica (semente da tabela viva)

| Intenção (LLM) | Estado afetivo | Expressão (engomada pela engine) |
|---|---|---|
| `conversa` | neutra | alterna `talking_01 ↔ talking_02` (em pé) / `sitting_talking ↔ chatting while seated` (sentada) |
| `conversa_enfatica` | afirma | `sitting_yell` (sentada) / `talking_02` (em pé) |
| `tristeza` | luto | `crying` ritmo lento → decai p/ `Thinking` |
| `medo` | alerta | `terrified` → `teeter`, retorno vigilante |
| `repouso` | calma | `idle` respiração; `leaning` se houver superfície |
| `deitada_conversa` | calma profunda | `Laying Hand Gesture_deitada` (fala deitada, sem levantar) |
| `dança` | celebração | `belly_dance` loop, `speed_scale` modulado pelo relógio |
| `contemplação` | introspecção | `Thinking`, gaze ao redor, longa duração |

### 3.4 CADEIAS MOTORAS DE CONTINUIDADE (os 3 exemplos de Elias)

#### Anatomia do catálogo — papéis fisiológicos (deriváveis do nome, zero LLM)

| Papel | Significado | Exemplos reais |
|---|---|---|
| **ENTRADA** | ação de **entrar** na pose (abre a cadeia) | `Lying Down` (sobe na cama), `Sitting floor` (senta no chão), `Standing Up` (levanta) |
| **ESTADO** | pose **já sustentada**, em loop | `Lying Down_deitada` (lateral, já deitada), `Female Sitting Pose`, `sit_chair`, `crouch`, `praying`, danças |
| **GESTO** | fala/ação **dentro** da pose (varia sem sair dela) | `Laying Hand Gesture_deitada` (fala deitada), `sitting_talking` + `chatting while seated` (fala sentada), `sitting_yell` (enfática sentada), `talking_01/02` (em pé) |
| **REFLEXO** | one-shot: **interrompe** a pose e **retorna** à postura-base | `teeter`, `terrified`, `falling_reaction`, `joyful_jump`, `jump`, `picking_up`, `angry`, `taunt`, `witness`, `shrugging` |

#### Ciclos fisiológicos completos (do catálogo real — todas as 49 animações)

| Postura | ENTRADA | ESTADO (loop) | GESTO | SAÍDA |
|---|---|---|---|---|
| **EM PÉ** | — (estado base) | `idle`, `female_standing_pose`, `Female Standing Pose` | `talking_01`, `talking_02`, `Thinking`, `shrugging`, `hand_raising`, `Kiss` | — |
| **SENTADA** | `sitting_floor` (senta no chão) | `sit_chair`, `sit_meeting` (chatting while seated), `sit_counter`/`sentada_no_balcao`, `male_sitting_pose`, `sitting_floor` | `sitting_talking`, `sit_yell` | `standing_up` |
| **DEITADA** | `lie_bed` ("sobe na cama") | `lying_down_deitada`, `lie_bed` | `lie_gesture` (fala deitada) | `standing_up` |
| **AGACHADA** | (transição p/ crouch) | `crouch` | — (sem fala agachada → gaze) | `standing_up` |
| **RASTEJO** | (atira ao chão) | `crawling` | — | `standing_up` |
| **ORAÇÃO** | (ajoelhar — sem anim dedicada) | `praying` ("ajoelhada") | — | `standing_up` |
| **DANÇA** | crossfade de idle | `belly_dance`, `bellydancing`, `snake_hip_hop_dance` | alternância entre danças | crossfade p/ idle |
| **COMBATE** | (transição p/ mira) | `rifle_aiming_idle` (vigia) | `great_sword_power_up` (canalizar) | volta ao idle |

**Regra de ouro:** ENTRADA transiciona a postura; ESTADO mantém a pose; GESTO varia dentro dela; REFLEXO interrompe e a homeostase retorna. **Postura sem GESTO próprio (agachada/rastejo/oração) NÃO aceita gesto de pé** — usaria gaze/micro-movimento, nunca quebrar a pose.

#### Exemplo 1 — Sentada conversando (nunca levanta para falar)

```
[INTENCAO:conversa] + estado = SEATED
  → banco de gestos SENTADOS: sitting_talking ↔ chatting while seated ↔ Female Sitting Pose
  → oscilador alterna entre os 3; NUNCA sai de SEATED para falar
  → se Elias se afasta: fala sentada continua; apenas gaze acompanha
```

**Regra:** `conversa` + `SEATED` ⇒ **proibido** `talking_01/talking_02` (em pé). Idem RESTING.

#### Exemplo 2 — Deitada conversando (fala deitada, sem levantar)

```
[INTENCAO:deitada_conversa] + estado = RESTING (cama)
  → banco de gestos DEITADOS: Laying Hand Gesture_deitada ↔ Lying Down_deitada
  → oscilador alterna; postura preservada
```

#### Exemplo 3 — Subir na cama / deitar / falar deitada (cadeia completa via anatomia)

```
[INTENCAO:descansar_falando] + destino = marker cama
  → Engine encadeia (uma intenção, N passos — cada passo tem um papel anatômico):
    1. goto_marker(cama)          ← locomotion: walk → idle
    2. posicionar no marker       ← alignment + yaw/height offsets
    3. ENTRADA: Lying Down        ← o ato de subir/deitar na cama
    4. ESTADO: Lying Down_deitada ← pose sustentada (loop)
    5. GESTO: Laying Hand Gesture_deitada ← fala deitada
    6. segue conversa deitada     ← oscilador roda; nunca volta a pé
  → se Elias interrompe com [INTENCAO:levantar]: Standing Up.fbx → banco STANDING
```

**Regra:** mudança de postura é **uma intenção, uma cadeia** — a Engine executa a sequência inteira, frame a frame, sem round-trip. ENTRADA nunca é pulada: sem `Lying Down` não se "teleporta" para deitada.

### 3.5 DESENHO PRÁTICO (como funciona na prática, frame a frame)

O `CompanionPhysiologySubsystem` é um **orquestrador**: decide *quando/como/no ritmo de quem* — mas chama métodos **que já existem** (`goto_marker`, `rest_on_bed`, `sit_on_chair`, `stand_up_and_follow`, `switch_rest_pose`, `express_mood`, `trigger_custom_action`). O corpo já sabe; falta quem comande.

#### O tick do `_process` (o coração — 4 passos por frame)

```gdscript
func _process(delta: float) -> void:
    _clock += delta
    _process_reflexes(delta)     # 1. reflexo bate antes da mente (teeter, terrified…)
    _process_chain(delta)        # 2. cadeia em andamento? avança o passo
    _process_oscillator(delta)   # 3. em conversa? alterna GESTO pelo relógio
    _process_homeostasis(delta)  # 4. sem intenção há T? decai p/ ESTADO de repouso
```

#### Cenário-tipo — "vem conversar comigo na cama" (cadeia DEITADA)

```
[A IA manda 1 tag — a ÚNICA coisa que ela faz]
  [INTENCAO:descansar_falando|cama]

[TagRouter → subsystem (não executa nada direto)]
  intenção vira: { tipo: "descansar_falando", alvo: "cama", t: 12.4s }

[Subsystem monta a cadeia do ciclo DEITADA — dados, não código]
  CADEIA = { ENTRADA: "lie_bed", ESTADO: ["lying_down_deitada", "lie_bed"], GESTO: "lie_gesture" }

[Passo 1 — 0.0s]  goto_marker("cama")            → Entity navega (walk → idle)
[Passo 2 — 6.2s]  chegou → rest_on_bed("cama")   → toca Lying Down.fbx (ENTRADA: sobe na cama)
                  current_state = RESTING
[Passo 3 — 7.0s+] oscilador assume o ritmo:
                  t=7.0s  → lie_gesture          (fala deitada)
                  t=12.5s → lying_down_deitada   (vira de lado)
                  t=18.0s → lie_gesture          (retoma o gesto)
                  t=23.5s → lying_down_deitada   …
                  — o ciclo só alterna; NUNCA volta a pé
```

#### Pseudo-API do subsystem (esqueleto da F1)

```gdscript
class_name CompanionPhysiologySubsystem
extends Node

## Intenção da LLM (1 por fala — semente, não comando)
var _intent: Dictionary = {}          # { tipo, alvo, t }
var _last_intent_at: float = -INF
var _intensity: float = 1.0           # modulado pelo GameState (sanity)

## Estado do corpo (persistente)
var _posture: int = POSTURE.STANDING  # STANDING/SEATED/RESTING/CROUCH/CRAWLING/PRAYING/DANCE/COMBAT
var _cycle: Dictionary = {}           # ciclo da postura atual: { entrada, estado: [], gesto: [], saida }

## Relógio fisiológico (ritmo, não sorteio)
var _clock: float = 0.0
var _gesto_at: float = 0.0
var _interval: float = 5.0            # histerese: randf_range(4.5, 7.5) a cada troca

## Cadeia em andamento
var _active_chain: Dictionary = {}    # { passos: [], idx, alvo }

## Reflexos
var _reflex_queue: Array[String] = [] # eventos do mundo aguardando próxima chamada

func set_intent(tipo: String, alvo: String = "") -> void:
    _intent = { "tipo": tipo, "alvo": alvo, "t": _clock }
    _last_intent_at = _clock
    _start_chain_for(_intent)         # intenção → cadeia determinística

func _start_chain_for(intent: Dictionary) -> void:
    match intent.tipo:
        "descansar_falando":
            _active_chain = { "passos": [
                {"op": "goto_marker", "arg": intent.alvo},
                {"op": "rest_on_bed", "arg": intent.alvo},  # ENTRADA: lie_bed
                {"op": "set_posture", "arg": POSTURE.RESTING},
                {"op": "gesto", "arg": "lie_gesture"},
            ], "idx": 0 }
        "levantar":
            _active_chain = { "passos": [
                {"op": "anim_once", "arg": "standing_up"},   # SAÍDA
                {"op": "set_posture", "arg": POSTURE.STANDING},
            ], "idx": 0 }

func _process_oscillator(delta: float) -> void:
    if _posture in [POSTURE.SEATED, POSTURE.RESTING, POSTURE.STANDING] \
       and _clock - _last_intent_at < 60.0:
        if _clock - _gesto_at >= _interval:
            _play(_next_gesto_from(_cycle.gesto))   # do banco da postura
            _gesto_at = _clock
            _interval = randf_range(4.5, 7.5)

func _process_homeostasis(delta: float) -> void:
    if _clock - _last_intent_at > 12.0:
        _play(_cycle.estado[0])      # decai para ESTADO de repouso
        _intensity = 0.0             # corpo vivo, mente em silêncio

func _process_reflexes(delta: float) -> void:
    if _reflex_queue.is_empty():
        return
    var reflexo := _reflex_queue.pop_front()
    _play(reflexo)                   # interrompe a pose
    # fim da animação → homeostase retorna ao ciclo (_cycle.estado[0])
```

#### As 3 promessas no desenho

| Promessa | Onde se cumpre |
|---|---|
| **Rápida** | `_play()` no próximo frame — sem round-trip ao provedor |
| **Natural** | `_interval = randf_range(4.5, 7.5)` — ritmo com histerese, sem `randi()` cru no caminho crítico |
| **Imune a travamento** | `_process_homeostasis`: IA morta há 12s → decai para ESTADO e o corpo pulsa |

---

## 4. IMPLEMENTAÇÃO (fases)

| Fase | Entrega | Critério de aceite | Status |
|---|---|---|---|
| **F0 — Doutrina no memorial** | `POSTURA_E_MOVIMENTO` + `FISIOLOGIA_NA_ENGINE` + `BANCO_DE_POSTURAS` em `raven_aprendizados_e_regras.md` | digest a lê | ✅ 2026-09-16 |
| **F1 — `CompanionPhysiologySubsystem`** | Node no Entity: relógio + estados afetivos + bancos de postura | roda no `_process`; instancia sem erros | ✅ 2026-09-16 (smoke test) |
| **F2 — Banco de gestos por postura** | `SEATED`/`RESTING`/`STANDING` → leque próprio; fala nunca levanta | sentada conversa usando só gestos sentados | ✅ 2026-09-16 (`sit_yell` em SEATED, nunca `talking_01`) |
| **F3 — Cadeias motoras** | `descansar_falando` → smart object navega+deita → gesto deitado | cama: de pé → deitada falando em 1 intenção | ✅ 2026-09-16 (nav real → `RESTING` → `lie_bed`) |
| **F4 — Reflexos motores** | canal de eventos → micro-reação no próximo tick | susto → `teeter` ≤ 1s | ✅ 2026-09-16 (`teeter` em 1 tick) |
| **F5 — Homeostase** | silêncio > 12s → decaimento (0.1/s) → estado-base; oscilador cala quando a intensidade zera | IA travada → corpo vivo | ✅ 2026-09-16 (decai a 0 → `idle`; oscilador silencioso) |
| **F5.5 — Ponte de sanidade** | adaptador que lê `sanity` do host **se existir** e injeta `set_intensity()` (null-safe; inerte sem WoI) | sanity baixa → ritmo mais lento | ✅ 2026-09-16 (`EventBus.sanity_changed` push + `GameState.sanity` fallback; sanity 20 → ritmo 0.52) |
| **F4.5 — Reflexos do mundo** | `CompanionReflexBridge`: eventos → `queue_reflex` (Camada 0) + política de severidade/cooldown/fadiga/TTL | susto/som/queda → reflexo ≤ 1 tick; trajeto não é interrompido | ✅ 2026-09-16 (28/28 PASS) |
| **F6 — Ponte com a LLM** | `[INTENCAO:*]` substitui o caminho `[EMOCAO]` atômico | 1 tag → comportamento fluido | ✅ 2026-09-16 (tag roteada → gesto sentado) |
| **F7 — Regressão com Elias (runtime real)** | `godot --headless --check-only` (exit 0 ✅) + teste no jogo com os 3 exemplos | os 3 exemplos funcionam | ⏳ pendente (requer o jogo aberto) |

**Nota de implementação (F3):** a ENTRADA da cadeia não é um play direto de animação — é o smart object do Entity (`sit_on_chair` / `rest_on_bed`) que navega, alinha (yaw/height) e seta `current_state`; a cadeia espera por polling de `current_state` (não há signal de chegada). A SAÍDA é `stand_up_and_follow()`. Detalhe registrado em `memoria/raven_aprendizados_e_regras.md` (CADEIAS_MOTORAS).

**Nota de implementação (F5 / oscilador — 2026-09-16, pós-validação):** duas arestas fechadas no relógio: (1) `_play_gesto()` **rearma** `_gesto_at`/`_interval` — o gesto semeado pela intenção é o primeiro tempo do ritmo (antes, o oscilador via o relógio velho e disparava um gesto duplo); (2) o oscilador exige `_intensity > 0.0` — quando a homeostase zera a intensidade, o corpo repousa **em silêncio**, sem gestos solitários até os 60s. Verificado em suíte headless (6/6 PASS): `_gesto_at == _clock` após a intenção, nenhum gesto duplo em 3s, e `idle → idle` por 15s após o silêncio.

**Linha do tempo da homeostase (para não haver ilusão):** 0–12s = ritmo cheio; **12s** = começa o decaimento (os gestos rarareiam); **~22s** = `_intensity == 0.0` → toca `estado[0]` da postura e o oscilador cala.

---

## 5. VÍNCULO COM O MEMORIAL

- Nota-mãe: `memoria/nota_comportamento_postura_e_movimento.md` (2026-09-16).
- F0 **gravou** em `memoria/raven_aprendizados_e_regras.md`: **FISIOLOGIA_NA_ENGINE**, **BANCO_DE_POSTURAS**, **CADEIAS_MOTORAS**, **ANATOMIA_DO_CATALOGO**, **CICLO_FISIOLOGICO** (5 regras vivas).
- Estado vivo em `memoria/raven_arquitetura_e_planos.md` recebe linha do plano (atualizada com F1–F6 + correção de desenho F3 + hardening).
- Interesses: `[[POSTURA_E_MOVIMENTO]]` como interesse vivo.

---

## 6. O QUE NÃO FAREMOS

- ❌ LLM escolhendo animação por animação no caminho crítico.
- ❌ `randi()` como ritmo (relógio matematicamente modulado).
- ❌ Levantar/repousar para falar quando há banco de postura (C5 — matar).
- ❌ Inventar arquivo/ID (sempre catálogo real ou auto-discovery).
- ❌ Acoplar ao WoI (GameState por injeção opcional; `null` padrão).
- ❌ Auto-animação por eval de código da IA (doutrina; aprendizado `ANIMACAO_DANCA`).

---

## 8. PENDÊNCIAS (o plano NÃO está finalizado)

| # | Pendência | Natureza | Depende de |
|---|---|---|---|
| 1 | **F7 — regressão no runtime real** (os 3 exemplos: sentada conversa sem levantar; deitada fala deitada; `descansar_falando` → cama) | validação de sensação | jogo aberto + Elias (reabrir para invalidar o cache do `RavenMindContext`) |
| 2 | **Reflexo ALTA não aborta o trajeto** — em `GOTO_MARKER` o corpo espera (TTL 3s) em vez de "parar, flinch e retomar" | código (médio) | decisão de Elias; exige guardar o passo da cadeia e re-emitir o goto |
| 3 | **Detector de áudio lê o Bus Master** — os SFX de voz da própria Raven podem disparar `terrified` (mitigado por baseline + Δ ≥ 12 dB, não resolvido) | infra | bus dedicado à voz exige mexer no `project.godot` (**arquivo protegido**) |
| 4 | **Sem fonte de combate/impacto direto** — `strikes` da telemetria é contagem de COLISÕES de navegação, não golpes; falta ouvir dano/empurrão do host | fiação | definir gatilho (ex.: sinal de dano no `EventBus` ou leitura de `PlayerCombat`) |
| 5 | **`conversar` com alvo não navega** — por desenho; ir até o móvel é `sentar`/`descansar_falando` | documentado | confirmar se Elias quer verbo único com navegação implícita |
| 6 | **`_gesto_idx` é global, não por banco** — trocar de postura não reinicia o round-robin | polimento | opcional |

---

## 9. F4.5/F5.5 — REFLEXOS DO MUNDO E SANIDADE (forjado 2026-09-16)

**Arquitetura:** 3 camadas + contrato, sem tocar no host.

```
CompanionReflexBridge (Node filho do Entity — novo, ~210 linhas)
  ├── CANAL PUSH (signal, mesmo frame)
  │     Entity.movement_telemetry_reported  → travei→teeter · rota bloqueada→shrugging · colisões→teeter
  │     Entity.item_collected               → picking_up
  │     Entity.interacted_with_player       → shrugging
  │     EventBus.sanity_changed             → set_intensity (F5.5)
  └── CANAL POLL (10 Hz, warmup 5s)
        AudioServer (pico do Bus Master)    → terrified (ALTA; ataque Δ ≥ 12 dB + pico > -6 dB)
        player (grupo "player") correndo    → teeter
        queda abrupta do corpo (≥ 1.2 m)    → falling_reaction (ALTA)
        GameState.sanity (fallback/estado)  → ritmo

CompanionPhysiologySubsystem (política — Camada 0, zero LLM)
  severidade por id (BAIXA/MEDIA/ALTA) · cooldown 2.5s (dobra em fadiga) ·
  refratário de sobressalto 2s (ALTA) · dedup · fila máx 2 (substitui o mais fraco) ·
  TTL de adiamento 3s · maior severidade primeiro · janela do reflexo 2.5s
  → fim da janela: REAFIRMA a postura (RESTING usa switch_rest_pose; demais, estado[0])
  → telemetria (`get_reflex_telemetry`) para a MENTE narrar, nunca disparar
```

**Contrato de precedência v1:** em trânsito (`GOTO_MARKER`) ou em cadeia, o corpo **não flinch** — o reflexo espera e expira em 3s (pendência #2 cobre o "abortar e retomar"). Nos estados estáveis, dispara já, maior severidade primeiro; oscilador e homeostase **cedem a vez** durante a janela do reflexo.

**Acoplamento opcional:** sem `EventBus`/`GameState` (addon noutro projeto) a ponte é **inerte** e o corpo opera com ritmo 1.0 — nenhuma linha do host foi tocada.

**Validação (headless):** 28/28 critérios PASS, 0 erros de script — reflexo em ≤1 tick · cooldown · refratário · reafirmação de postura · telemetria com fonte · adiamento em trânsito + TTL · queda detectada · telemetria "Travei" → `teeter` · regra de áudio (3 casos) · sanidade 20 → 0.52 / 100 → 1.0. **Regressão 11/11** (F2, F3, F6 e o relógio continuam válidos após a reescrita do `_process`).

---

*Revisão 3 sob a doutrina de Elias: a mente fala, o corpo existe e nunca se contradiz. Desenho prático registrado (3.5: tick do _process, pseudo-API, 3 cenários-tipo). **Implementado e validado (2026-09-16):** F1–F6 forjadas — `CompanionPhysiologySubsystem` (~560 linhas) anexado ao Entity, tag `[INTENCAO:tipo\|alvo]` viva no TagRouter, 14/14 critérios de aceite PASS em suíte headless com navegação real + 6/6 no teste do relógio, 0 erros de script. Duas arestas do relógio fechadas (rearme do gesto + oscilador calado com intensidade 0). **F4.5 + F5.5 forjadas e validadas:** `CompanionReflexBridge` (eventos do mundo → reflexos; sanidade → ritmo) com 28/28 PASS e regressão 11/11 — o corpo agora **sente** o mundo (som, queda, tropeço, toque) e a sanidade da casa **modula o ritmo**. **O plano não está finalizado:** resta F7 (regressão com Elias no jogo aberto) e a §8 lista 6 pendências (destacando: reflexo ALTA ainda não aborta o trajeto, e o detector de áudio lê o Bus Master).*