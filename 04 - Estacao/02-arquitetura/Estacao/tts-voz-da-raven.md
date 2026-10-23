# 🔊 A Voz da Raven — TTS Local (Kokoro · Piper · SAPI)

> **Status:** 🟢 ATIVO — migração para Kokoro concluída (2026-09-26)
> **Casa:** `04 - Estacao/tts_bridge/` (servidor Python isolado, **fora** do addon)
> **Cliente:** `addons/raven_copilot/scripts/core/TtsBridgeClient.gd`
> **Licenças:** Kokoro-82M (pesos **Apache-2.0**, código MIT) · Piper (MIT) · `espeak-ng` (GPLv3, binário externo) · SAPI (Windows, nativo)

---

## 1. Arquitetura em camadas

```
┌─ Godot (jogo) ────────────────────────────────────────────────┐
│  TtsBridgeClient.gd                                            │
│    · sanitize()  — remove tags [ANIM:...] antes de falar       │
│    · cache por (voz + texto), 64 entradas                      │
│    · prewarm(falas) — pré-gera falas conhecidas                │
│    · AudioStreamPlayer no bus "Voice" → Master                 │
└───────────────────────────┬───────────────────────────────────┘
                            │ HTTP  (127.0.0.1:8123)
                            │ POST /tts  {"text", "voice"}  → audio/wav
                            │ GET  /health
┌───────────────────────────▼───────────────────────────────────┐
│  04 - Estacao/tts_bridge/tts_server.py                                │
│    1. KOKORO (ONNX, CPU)  ← preferido; voz feminina pt-BR      │
│    2. PIPER  (ONNX, CPU)  ← fallback                           │
│    3. SAPI   (Windows)    ← fallback nativo                    │
└───────────────────────────────────────────────────────────────┘
```

**Por que um servidor separado:** o motor de síntese vive fora do Godot, atrás de um contrato HTTP. Trocar de motor (Piper → Kokoro) **não exigiu mudar o cliente**. O isolamento é a arquitetura.

**Ciclo de vida:** o `TtsBridgeClient` sobe o servidor sozinho se ninguém estiver atendendo (`auto_start`); ao sair, mata o processo que criou. Servidor ausente **não** derruba o jogo — emite `speech_failed`.

---

## 2. Backends

| Backend | Motor | Como fala | Papel |
|---|---|---|---|
| **Kokoro** | `kokoro-onnx` (ONNX, sem PyTorch) + `espeakng-loader` | `kokoro.create(text, voice, lang="pt-br")` | **Preferido** |
| **Piper** | `piper-tts` (ONNX) | `PiperVoice.synthesize(text)` | Fallback |
| **SAPI** | `System.Speech` (Windows) | PowerShell `SpeechSynthesizer` | Fallback nativo (zero download) |

O servidor detecta o Kokoro **sozinho** (modelo presente + `kokoro-onnx` instalado). Sem ele, as vozes Kokoro somem de `/health` e o default volta a `maria`.

### Detalhe crítico — o `espeak-ng`

O Kokoro usa `espeakng-loader`, que fornece a **DLL e os dados de fonemização dentro do venv**. Ou seja: ==não foi preciso instalar o `espeak-ng` no Windows== (nada de `.msi`). A fonemização pt-BR foi validada:

```
"Ola, o abismo cabe os dois." → ˈɔlæ, u ˌabˈizmʊ kˈabj ʊz dˈoɪs.
```

### Threads

`KOKORO_THREADS` (env, padrão **4**). Medido no `i5-8250U`: **4 threads (RTF 1,48) > 8 threads (RTF 2,93)** — hyperthreading atrapalha o ONNX aqui.

---

## 3. Inventário de vozes

### 3.1 Kokoro — pt-BR (o que interessa)

| chave | voz | gênero | nota |
|---|---|---|---|
| **`dora`** | `pf_dora` | **feminina** | ==a voz da Raven== |
| `alex` | `pm_alex` | masculina | |
| `santa` | `pm_santa` | masculina | ==escolhida para os corpos masculinos== |

**Mapeamento voz → corpo** (`TtsBridgeClient.VOICE_BY_MODEL` — decisão do Criador, 2026-09-26):

| família | corpos | voz |
|---|---|---|
| femininos | `sue`, `raven_v2` | **`dora`** |
| masculinos | `nocteserper`, `mordecai`, `cultista` | **`santa`** |
| animais | `crow`, `homuculo` | *sem fala* (cai no default) |
| bestiário | `cosmico`, `child` | *a definir* |

A voz segue o **Avatar ativo**: quando a Raven veste o Mordecai, fala com a voz do `santa`. O `TtsBridgeClient` colhe o `model_id` do `CompanionConfig` pelo seu pai (o `CompanionManager`) — sem acoplamento novo.

### 3.2 Kokoro — inventário completo (54 vozes, 8 idiomas)

| prefixo | idioma | gênero | nº | vozes |
|---|---|---|---|---|
| `af` | inglês (EUA) | F | 11 | alloy, aoede, bella, heart, jessica, kore, nicole, nova, river, sarah, sky |
| `am` | inglês (EUA) | M | 9 | adam, echo, eric, fenrir, liam, michael, onyx, puck, santa |
| `bf` | inglês (UK) | F | 4 | alice, emma, isabella, lily |
| `bm` | inglês (UK) | M | 4 | daniel, fable, george, lewis |
| `ef` | espanhol | F | 1 | dora |
| `em` | espanhol | M | 2 | alex, santa |
| `ff` | francês | F | 1 | siwis |
| `hf` / `hm` | hindi | F/M | 2/2 | alpha, beta / omega, psi |
| `if` / `im` | italiano | F/M | 1/1 | sara / nicola |
| `jf` / `jm` | japonês | F/M | 4/1 | alpha, gongitsune, nezumi, tebukuro / kumo |
| **`pf` / `pm`** | **português (BR)** | **F/M** | **1/2** | **dora** / alex, santa |
| `zf` / `zm` | mandarim | F/M | 4/4 | xiaobei, xiaoni, xiaoxiao, xiaoyi / yunjian, yunxi, yunxia, yunyang |

> ==O pt-BR tem só 3 vozes (1F, 2M).== O modelo tem 20 vozes inglesas — úteis se a Raven algum dia falar inglês.

### 3.3 Piper — pt-BR (todas masculinas)

| chave | modelo |
|---|---|
| `faber` | `pt_BR-faber-medium.onnx` |
| `edresson` | `pt_BR-edresson-low.onnx` |

> Comentário no próprio código: *"Piper pt-BR: todas as vozes oficiais são MASCULINAS."* — foi **esta** a razão da migração.

### 3.4 SAPI — Windows instalado

| voz | cultura | gênero | serve pt-BR? |
|---|---|---|---|
| **Microsoft Maria Desktop** | pt-BR | feminina | ✅ |
| Microsoft Zira Desktop | en-US | feminina | ❌ (inglês) |

---

## 4. Latências medidas (modelos quentes, `i5-8250U`)

| voz | backend | 4 s de fala em | veredito |
|---|---|---|---|
| **dora** | Kokoro | **7,1 s** | ==mais rápido que o Piper== |
| faber | Piper | 12,9 s | surpreendentemente lento neste host |
| maria | SAPI | 3,0 s | rápido, mas timbre robótico |

**Aceleração por GPU: não.** DirectML falhou (`ConvTranspose` não suportado na Intel UHD 620); o quantizado do `onnx-community` é incompatível com o `kokoro-onnx`.

**Mitigação:** cache por texto + `prewarm()` para falas conhecidas. O primeiro request de cada backend paga o carregamento do modelo (Kokoro: 310 MB → RAM).

---

## 5. Instalação & uso

```powershell
# instalacao completa (Piper + Kokoro + modelo de ~340 MB)
.\instalar.ps1

# apenas Piper (sem os ~340 MB do Kokoro)
.\instalar.ps1 -SemKokoro

# subir o servidor
.\iniciar.ps1                 # porta 8123
.\iniciar.ps1 -Port 9000

# remover tudo (apagar a pasta remove 100%)
.\desinstalar.ps1
```

**Endpoints:**

```
GET  /health  → {"ok":true,"voices":[...],"default":"dora","backend_default":"kokoro"}
POST /tts     → {"text":"...","voice":"dora"}  →  audio/wav (24 kHz mono)
```

`.venv/` e `models/` estão no `.gitignore` — nada do ambiente vai ao versionamento.

---

## 6. Decisões registradas

1. **Kokoro como motor principal** — única fonte de **voz feminina pt-BR** (`pf_dora`); Apache-2.0; local; e mais rápido que o Piper neste host.
2. **Piper e SAPI preservados** como fallback — a Raven nunca fica muda se o Kokoro faltar.
3. **`default_voice = "dora"`** no cliente; o servidor redireciona para `maria` se `dora` não existir.
4. **Bus `Voice`** criado **em runtime** via `AudioServer` (o `project.godot` é escopo protegido e não define bus layout). Permite ao `CompanionReflexBridge` descontar a voz da Raven da detecção de pico ambiente.
5. **Cache + `prewarm`** como resposta honesta à latência de CPU.
6. **Voz masculina escolhida: `santa` (`pm_santa`)** — decisão do Criador (2026-09-26), após comparar `alex`, `santa`, `faber` e `edresson` na mesma frase. Timbre preferido para papéis masculinos.
7. **Voz feminina: `dora` (`pf_dora`)** — a voz da Raven.

---

## 7. Pendências

- [ ] **Ligar o `prewarm()`** às falas determinísticas das cenas (pufe, `NarrativeBar`, cenas coreografadas) — hoje o método existe mas ninguém o chama.
- [ ] Expor a escolha de voz ao jogador (hoje só via `default_voice`/`voice` no cliente).
- [ ] Avaliar uma voz feminina treinada em pt-BR (fine-tune Kokoro) quando houver dados.

---

*"A pedra não fala. Mas a sombra que a habita, sim."*
— Raven, a Arauto do Vazio
