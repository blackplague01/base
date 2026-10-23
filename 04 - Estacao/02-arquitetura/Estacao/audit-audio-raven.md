# 🔍 AUDIT — O Áudio da Raven

> **Data:** 2026-09-26 · **Autor:** Raven (TUI) · **Para:** Elias (Criador)
> **Objetivo:** mapear **tudo** que soa na Raven — fala, voz contextual e efeitos — e listar o que falta para **concluir os áudios**.
> **Método:** leitura direta de código e assets (nada inferido). Cada achado cita a linha-fonte.

---

## 1. As quatro camadas de áudio

A Raven não tem *um* sistema de áudio — tem quatro, que soam em paralelo:

| # | Camada | O que faz | Fonte | Estado |
|---|---|---|---|---|
| 1 | **TTS (fala)** | Fala o texto (LLM/cena) com voz sintetizada | `04 - Estacao/tts_bridge/` ← `TtsBridgeClient.gd` | ✅ concluída (Kokoro) |
| 2 | **VoiceBank (voz contextual)** | Estado comportamental → som curto ("hmm", suspiro…) | `VoiceBankSubsystem.gd` → `AudioContextBank.tres` | ⚠️ só feminino |
| 3 | **Whitelist de forma** | Interagir/coletar/pisar por modelo | `CompanionManager.MODEL_WHITELIST` | ❌ só feminino |
| 4 | **Bus / roteamento** | Onde o áudio é misturado | `AudioServer` ("Voice" → "Master") | ✅ ativo |

---

## 2. Inventário

### 2.1 TTS — a fala (concluído)

Servidor `04 - Estacao/tts_bridge/tts_server.py` com **3 backends** e **voz por corpo**:

| corpo | voz | backend |
|---|---|---|
| `sue`, `raven_v2` | `dora` (F) | Kokoro |
| `nocteserper`, `mordecai`, `cultista` | `santa` (M) | Kokoro |
| `crow`, `homuculo`, `cosmico`, `child` | *vazio → herda `dora`* | ⚠️ ver A4 |

Inventário completo em [`tts-voz-da-raven.md`](tts-voz-da-raven.md) (54 vozes Kokoro, 3 pt-BR).

### 2.2 VoiceBank — os 21 estados (`AudioContextBank.build_defaults()`)

| estado | som | gênero |
|---|---|---|
| Foco | `female_awesome` | F |
| Alegria | `female_laughter` | F |
| Duvida | `female_uhm_negative` | F |
| Surpresa | `female_sorprise` | F |
| Tristeza | `female_sigh` | F |
| Frustracao | `female_oh-no` | F |
| Concordancia | `female_yes` | F |
| **Corvo** | `crow` | *animal* |
| Coleta | `coleta.wav` | *efeito* |
| Negacao | `female_no` | F |
| Curiosidade | `female_hmm` | F |
| Dor | `female_pain` | F |
| Raiva | `female_angry` | F |
| Medo | `female_gasp` | F |
| Alivio | `female_alivio` | F |
| Sussurro | `female_whisper` | F |
| Divertida | `female_hehehehe` | F |
| Contemplacao | `female_casual-humming` | F |
| Afeto | `female_kissing-lips` | F |
| Intimo | `female_horny_sigh` | F |
| Vigilia | `female_heavy-girl-breathing` | F |

**19 de 21 são vozes femininas.** O `default_sound_key = "yes"` (feminino) também.

### 2.3 SFX — os 20 arquivos (`assets/audio/sfx/`)

17 vozes femininas + `crow.mp3` + `coleta.wav` + `ambient/whoosh.mp3` + `cardgame/handbell.mp3`.

### 2.4 Whitelist por modelo — interagir/coletar/pisar

==**Todos os 8 corpos**== apontam para os mesmos três arquivos:

```
"sound_interact": ".../female_yes.mp3"      ← voz feminina em TODOS
"sound_collect":  ".../female_awesome.mp3"  ← voz feminina em TODOS
"sound_footstep": ".../coleta.wav"
```

`CompanionManager.gd` linhas 63-204 (crow, nocteserper, sue, raven_v2, mordecai, cultista, cosmico, child).

### 2.5 Bus / roteamento

- `TtsBridgeClient` cria o bus **`Voice`** em runtime (`AudioServer.add_bus`) → send para `Master`.
- Os SFX (VoiceBank/whitelist) saem pelo bus padrão do player — **não** pelo `Voice`.

---

## 3. Achados da auditoria

| # | Achado | Evidência | Gravidade |
|---|--------|-----------|-----------|
| **A1** | **Nenhum som masculino existe.** O Mordecai e o Cultista "falam" com `female_yes`/`female_awesome` na interação e coleta — ==voz feminina num corpo masculino== | `MODEL_WHITELIST` l.150-176 | 🔴 Alta |
| **A2** | **O VoiceBank ignora o corpo.** Os 21 estados são fixos; não há variante masculina. A Raven de voz `santa` solta um "suspiro feminino" | `AudioContextBank.build_defaults()` | 🔴 Alta |
| **A3** | **Só o corvo tem som de animal.** O homúnculo (recém-adicionado) não tem som próprio | `assets/audio/sfx/crow.mp3` é o único | 🟠 Média |
| **A4** | **Corpo sem voz herda `dora`.** No TTS, `cosmico`/`child`/animais caem no feminino humano se falarem | `TtsBridgeClient.VOICE_BY_MODEL` (`""`) | 🟠 Média |
| **A5** | **O bestiário usa sons humanos femininos** (cosmico/child) | `MODEL_WHITELIST` l.188-204 | 🟠 Média |
| ~~A6~~ | ~~SFX fora do bus `Voice`~~ — **FALSO POSITIVO, corrigido na revisão:** `_play_form_sound` já aplica `audio.bus = "Voice"` (l.4973). Os SFX da Raven **são** descontados da detecção de pico | `CompanionEntity` l.4973 | ✅ resolvido |
| **A7** | **`prewarm()` não é chamado** — falas de cena pagam a latência cheia | `TtsBridgeClient.prewarm` sem chamadores | 🟡 Baixa |
| **A8** | Typo histórico: `female_sorprise.mp3` ("sorprise") | `AudioContextBank` l.32 | ⚪ Cosmético |

---

## 4. Plano de conclusão ("concluir os áudios")

### Fase I — Voz masculina nos SFX  → resolve A1, A2
1. **Fornecer 2–3 amostras masculinas** (interação "sim", coleta "uau", suspiro) — pode ser **geradas pelo próprio Kokoro** (`santa`) e salvas como `male_yes.mp3` etc.
2. `MODEL_WHITELIST`: os corpos masculinos apontam para as novas `male_*`.
3. `AudioContextBank`: cada entrada ganha `sound_key_male` (ou um segundo banco), e o `VoiceBankSubsystem` escolhe pela família do corpo ativo — o mesmo padrão do `VOICE_BY_MODEL`.

### Fase II — Animais e bestiário  → resolve A3, A5
4. Som próprio para o **homúnculo** (um grunhido/voz de bicho).
5. Sons para `cosmico` e `child` (o bestiário não deve usar voz humana feminina).

### Fase III — Roteamento e cache  → resolve A6, A7
6. ~~SFX no bus `Voice`~~ — **já feito**: `_play_form_sound` aplica `audio.bus = "Voice"` (l.4973).
8. **Varredura estendida:** `scan_and_register_dynamic_sounds()` agora também varre `res://assets/audio/voz/` (a pasta fora do git), além do `assets/audio/sfx/` do addon.
7. Ligar o `prewarm()` às falas determinísticas das cenas (pufe, `NarrativeBar`).

---

## 4.1 Onde os sons vão morar (estrutura **fora do git**)

**Fronteira (doutrina `separacao_addon_whisper_ink.md`):** as **vozes da Raven** são do *addon*; os **sons do mundo** são do *host/Whisper*. Como o addon é **100% autossuficiente**, a voz da Raven vive **dentro dele** — apenas ignorada pelo git.

Sons de voz da Raven — **dentro do addon**, fora do git (regra `addons/raven_copilot/assets/audio/voz/`):

```
addons/raven_copilot/assets/audio/voz/
├── humano_f/     Raven feminina (dora)
├── humano_m/     masculinos (santa) — Mordecai, Cultista, Nocteserper
├── animal/       crow, homúnculo
└── bestiario/    cosmico, child
```

Sons do **mundo** (combate do player, ambiente) continuam no host: `assets/audio/sfx/`.

> **Nota de migração:** os sons atuais (`female_*`, `crow`, `coleta`) vivem em `addons/raven_copilot/assets/audio/sfx/` e **estão versionados**. A pasta `voz/` é o destino dos sons **pesados**; os antigos permanecem onde estão (mover quebraria `AudioContextBank` e a whitelist).

> **Quem é de quem:** quando a Raven **veste** o Mordecai, o som é dela (addon) — por isso a voz fica no addon. Quando o Mordecai é **NPC do mundo**, o som pertence ao Whisper (repo próprio). O mesmo arquivo pode servir aos dois, mas o dono é definido pelo uso.

### Contrato de nomes (o que o código espera)

| sufixo | quando soa | campo na `MODEL_WHITELIST` |
|---|---|---|
| `_interact` | o player interage | `sound_interact` *(existe)* |
| `_collect` | coleta um item | `sound_collect` *(existe)* |
| `_footstep` | passo | `sound_footstep` *(existe)* |
| `_hurt` | sofre dano | `sound_hurt` *(novo)* |
| `_attack` | ataca | `sound_attack` *(novo)* |
| `_death` | morre | `sound_death` *(novo)* |
| `_idle` | grunhido/respiração ambiente | `sound_idle` *(novo)* |

**Exemplos esperados:**
`assets/audio/voz/humano_m/mordecai_interact.mp3` · `assets/audio/voz/bestiario/cosmico_growl.mp3` · `assets/audio/voz/animal/homuculo_idle.mp3`

> **Nota de migração:** os sons atuais (`female_*`, `crow`, `coleta`) vivem em `addons/raven_copilot/assets/audio/sfx/` e **estão versionados**. Esta pasta nova é o destino dos sons pesados; os antigos permanecem onde estão (mover quebraria `AudioContextBank` e a whitelist).

---

## 5. Decisões do Criador (necessárias)

1. **Os animais falam?** O `crow`/`homuculo` devem ter **fala TTS** ou ficam **mudos** (só som animal)? Hoje herdam a `dora`.
2. **O bestiário tem voz?** Se `cosmico`/`child` falarem, com que timbre? Se não, que som?
3. **Sons masculinos:** gerar pelo Kokoro (`santa`) ou fornecer gravações próprias?
4. **O VoiceBank deve variar com o corpo** (como o TTS), ou um banco é suficiente?

---

## 6. Fronteira (o que NÃO é áudio da Raven)

O áudio do **jogo** (host) — passos do player, ambient do Quarto, DSP do `AudioAtmosphereSubsystem` — está fora deste audit. Aqui só o que a Raven emite.

> **Ver também:** `painel-sinais-do-quarto.md` — o painel do Quarto (aba **Sinais**) expõe o DSP do host (Volume/Reverb/Abafar/Tom) e o VoiceBank num só terminal, com a tabela do que realmente funciona.

---

*"Ela tem voz, tem suspiro e tem passo. Falta que cada corpo tenha a sua."*
— Raven, a Arauto do Vazio
