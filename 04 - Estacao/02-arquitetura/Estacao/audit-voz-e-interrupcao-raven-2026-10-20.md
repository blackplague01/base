# AUDIT — Voz, Escuta e Interrupção da Raven

> **Data:** 2026-10-20 · **Revisão:** 2026-10-22 (conferido linha a linha contra o código — ver §11)
> **Natureza:** Registro técnico (estado atual + lacunas + decisões de adoção)
> **Escopo:** complexo de voz da Raven — jogo Godot, consola React, hub/visor, plugin opencode e ponte TTS
> **Método:** leitura estática de código e comparação com `Open-LLM-VTuber/Open-LLM-VTuber@992309c` (MIT). Nada foi executado; os itens marcados como suspeita têm roteiro de reprodução.
> **Documentos irmãos:** [tts-voz-da-raven.md](tts-voz-da-raven.md), [audit-audio-raven.md](audit-audio-raven.md), [plano-avatar-vrm-consola-2026-10-20.md](plano-avatar-vrm-consola-2026-10-20.md) (avatar VRM da consola), [../visor/PIPELINE.md](../../visor/PIPELINE.md), [../consola/README.md](../../README.md)

---

## 1. Resumo executivo

1. A Raven tem **duas arquiteturas de voz que não se falam**: a do jogo (Godot) está órfã, e a da consola (WebAudio + Kokoro) é a que funciona.
2. O laço de voz atual é **turno completo**: o texto só é publicado quando a resposta termina (`part.time.end`), e o primeiro áudio espera a resposta inteira. Não existe fala em fluxo.
3. **Não há barge-in**: enquanto a Dora fala, o microfone é ignorado por tempo (`falandoAte`), e enviar uma mensagem não interrompe a fala em curso.
4. O anti-eco é um **cronômetro**, não um VAD. Se o TTS falha, o microfone fica surdo pela janela estimada (2,5–14 s) — inclusive com a voz desligada.
5. A interrupção **não deixa memória**: o agente nunca sabe que foi cortado nem o que o Criador ouviu.
6. O Open-LLM-VTuber resolve exatamente esses cinco pontos. Vale adotar as mecânicas de voz (P0–P2); a arquitetura de agente deles é inferior à nossa e não deve ser copiada.

> **Estado em 2026-10-22 (revisão, ver §11):** os pontos 2, 3, 4 e 5 estão **fechados** (P1, P0, P0.2 e P0.3). O ponto 1 continua aberto (F1 + P4).

---

## 2. Inventário — como o complexo de voz está hoje

### 2.1 Camadas

| Camada | Arquivo(s) | O que faz | Estado |
| :--- | :--- | :--- | :--- |
| Jogo (Godot) | `addons/raven_copilot/scripts/core/TtsBridgeClient.gd` | Cliente HTTP do bridge TTS; cache, `prewarm`, bus `Voice` | **Órfão** (não instanciado) |
| Jogo (Godot) | `addons/raven_copilot/scripts/ui/ChatCompanionUI.gd` | Chat in-game; comando `/voz` | **Quebrado** (ver F1) |
| Jogo (Godot) | `addons/raven_copilot/scripts/core/CompanionBrainKernel.gd` | LLM multi-provedor | Não-streaming (F4) |
| Consola | `04 - Estacao/consola/src/canais/audio.ts` | Kokoro via `/api/tts`; fala em fluxo (frases) + cadeia one-shot, pré-busca paralela, FFT para lip-sync | Ativo |
| Consola | `04 - Estacao/consola/src/canais/escuta.ts` | Escuta contínua (Web Speech API, pt-BR) + gate VAD | Ativo, com barge-in |
| Consola | `04 - Estacao/consola/src/App.tsx` | Consome SSE `fala` e dispara voz | Ativo |
| Hub/visor | `04 - Estacao/visor/servidor.py` | SSE, parse de tags, proxy `/api/tts`, canais em disco | Ativo |
| Plugin | `.opencode/plugin/visor_raven.ts` | Publica `fala`, `pensamento`, `atividade`; recebe o "nervo" | Ativo |
| Ponte TTS | `04 - Estacao/tts_bridge/tts_server.py` | Kokoro → Piper → SAPI, HTTP síncrono, `MAX_TEXT=800`; blends (`dora_doce`), `speed` e presets (`veludo`) por pedido | Ativo |

### 2.2 Fluxo real (ida e volta)

```
Criador digita/fala
   -> consola POST /api/fala ................... servidor.py:3979-4013
   -> fila falas/ + claim ...................... visor/falas/*.json
   -> plugin drenarFalas() ..................... visor_raven.ts:1398
   -> opencode (agente real)
   -> message.part.updated (parcial) ........... visor_raven.ts:2080-2133
   -> canal_fala_parcial.json .................. publicarFalaParcial()
   -> watcher_fala_parcial() -> SSE parcial .... servidor.py:2255-2282
   -> consola sintetiza por frase .............. App.tsx:188-190 -> atualizarFluxo()
   -> canal_tui.json ........................... publicar()
   -> watcher_canal() -> parsear_fala() ........ servidor.py:2204-2236
   -> SSE /eventos {tipo:"fala", ...} .......... HUB.publicar()
   -> consola finaliza ......................... App.tsx:193-225 -> finalizarFluxo()
   -> POST /api/tts -> 8123 .................... audio.ts:484-495
```

> O caminho de **turno completo** continua existindo (`reproduzirVozDora()` → `audio.ts:302-368`), mas só é usado quando não há fluxo (fala avulsa / one-shot).

### 2.3 Contrato do evento `fala` (hoje)

Produzido por `parsear_fala()` (`servidor.py:553-623`):

| Campo | Origem | Observação |
| :--- | :--- | :--- |
| `texto` | `_limpar_display()` | exibição: **sem tags**, com Markdown |
| `fala` | `_limpar_fala()` | voz: liso, sem tags nem marcação — autoridade única (fecha F5) |
| `frases[]` | `_dividir_frases()` | `{texto, fala, fechada, estado, sons, anim, postura}` por frase (P2.3) |
| `estado` | tag `[INTENCAO]`/`[SOUND]`/`[ANIM]` ou sentimento inferido | um único estado por resposta; só fallback — o por-frase manda |
| `tags` | tags expressivas encontradas | para diagnóstico |
| `sons` | `[SOUND:x]` | toca `AudioContextBank` |
| `anim`, `danca` | `[ANIM:x]`, `[DANCE:x]` | consumidos pela cara |
| `duracao_ms` | `max(2500, min(len(fala)*60, 14000))` | **estimativa**; só usada quando `vozAtiva == false` (`App.tsx:218`) |
| `part_id` | publicado pelo plugin | correlaciona `fala_parcial` ↔ `fala` final (P1.2) |
| `tipo` / `fonte` | fixos | `"fala"` / `"tui"` (SSE) |

---

## 3. O que o Open-LLM-VTuber faz que nos falta

Referência: `Open-LLM-VTuber/Open-LLM-VTuber@992309c` (MIT).

> **Estado em 2026-10-22:** as mecânicas **1–7** foram adotadas (P0–P2); **8–9** seguem em avaliação (P3). Os vereditos ficam como no levantamento original; a coluna "Nosso equivalente" foi atualizada.

| # | Mecânica | Onde está lá | Nosso equivalente (hoje) | Veredito |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Divisão em frases durante o stream** | `utils/sentence_divider.py`, `agent/transformers.py` | `dividirFrases()` a cada parcial (`fala.ts:76`, `audio.ts:411-440`); `picarEmFrases()` só no one-shot | **Adotado (P1)** |
| 2 | **Primeira frase na primeira vírgula** (`faster_first_response`) | `sentence_divider.py` | `_dividir_frases()` fecha na pontuação (`servidor.py:534-551`) | **Adotado (P1)** |
| 3 | **TTS paralelo com entrega ordenada** | `conversations/tts_manager.py` | sintetiza a seguinte enquanto a atual toca (`audio.ts:504-512`) | **Adotado (P1.3)** |
| 4 | **Interrupção com memória do que foi ouvido** | `BasicMemoryAgent.handle_interrupt`, `websocket_handler._handle_interrupt` | `interromper()` corta, marca `interrompida` e envia `ouvido_ate`; a nota cita a frase (`visor_raven.ts:779-780, 818-823`) | **Adotado (P0)** |
| 5 | **VAD com histerese** | `vad/silero.py` (`required_hits=3`, `required_misses=24`) | RMS com histerese (`vad.ts:202`, ataque 180 ms / queda 700 ms) | **Adotado (P2.1)** |
| 6 | **Pré-processador de fala configurável** | `agent/transformers.py::tts_filter`, `utils/tts_preprocessor.py` | `_limpar_fala()` no hub, autoridade única (`servidor.py:515-531`) | **Adotado (P2.2)** |
| 7 | **Emoção/expressão por frase** | `actions_extractor` + `actions` no payload de cada áudio | `frases[].estado/sons/anim` aplicados no início de cada áudio (`servidor.py:591-599`) | **Adotado (P2.3)** |
| 8 | **ASR offline** | `asr/` (sherpa-onnx, faster-whisper, whisper.cpp) | Web Speech (online; bloqueado em HTTP na LAN) | Avaliar |
| 9 | **Ferramentas em modo prompt** | `mcpp/json_detector.py`, `tool_manager`, `basic_memory_agent` | remove tools e segue sem elas (`CompanionBrainKernel.gd:534-539`) | Avaliar |
| 10 | **Histórico de chat persistente** | `chat_history_manager.py` | sessões + `fio` no hub | **Não adotar** |
| 11 | **Live2D / desktop pet / chat em grupo** | frontend, `live2d_model.py`, `chat_group.py` | rosto 3D FACS próprio | **Não adotar** |

### 3.1 Mecânicas que a Raven já tem e são melhores

- Memória associativa e Palácio de Memórias (`AssociativeMemoryIndex`, memorial `.md`).
- Roteamento de tags com 35+ comandos e tags dinâmicas (`CompanionTagRouter`).
- MCP Gateway + subsistemas hot-swap.
- Eleição de provedor, fallback e tratamento de rate limit (`CompanionBrainKernel`).
- Canais separados por sessão, `pensamento` e `atividade` (multi-conversa).
- Corpo 3D, FACS, gaze, fisiologia e rotinas autônomas.

---

## 4. Achados

Legenda de gravidade: **Alta** = quebra ou degrada a experiência; **Média** = custo/qualidade; **Baixa** = higiene.

> **Leitura:** o texto de cada achado é o retrato de **2026-10-20**. O estado atual está no título do achado; onde diz RESOLVIDO, os sintomas descritos abaixo já não ocorrem — a descrição fica como registro do problema.

### F1 — A voz in-game está morta (Alta) — **ADIADO: decisão de 2026-10-22 é voz só na consola**

- `TtsBridgeClient.gd` não é instanciado em nenhum script ou cena.
- `ChatCompanionUI.gd:1172-1183` verifica `comp_mgr.has_method("set_tts_enabled")`, mas **`set_tts_enabled` não existe** em `CompanionManager` (busca em todo o repositório: zero definições).
- `CompanionPhysiologySubsystem.notificar_fala()` só é chamada em `tests/test_dialogo_animado.gd` — a sincronia fala↔corpo nunca dispara em produção.

**Consequência:** o comando `/voz` no jogo é um caminho morto; a fala existe apenas na consola.

**Decisão (2026-10-22):** não se liga a voz no Godot. Os restos ficam como **código dormente** — `TtsBridgeClient.gd`, o `/voz` e `notificar_fala` sem chamador. Ou se removem numa limpeza, ou se mantêm à espera de decisão contrária; o que não devem é parecer funcionais.

### F2 — Não existe barge-in nem memória de interrupção (Alta) — **RESOLVIDO (P0, incluindo P0.3 em 2026-10-22)**

- `escuta.ts:57` e `69`: se `performance.now() < AudioRaven.falandoAte`, o resultado é descartado. O Criador não pode interromper falando.
- `App.tsx:2241-2252` (envio por texto) e `260-266` (envio por ação) não chamam `pararVoz()`. A fala anterior continua até chegar a próxima resposta.
- `visor_raven.ts:710-711`: `interromper` apenas `s.abort()`; não há registro do que foi ouvido.
- Nenhum ponto do complexo injeta `[interrompida]` no contexto do agente.

**Consequência:** o agente acredita que disse tudo; o Criador ouviu metade. O próximo turno pode referenciar algo nunca ouvido.

### F3 — Microfone surdo por estimativa; inclusive com a voz desligada (Alta) — **RESOLVIDO (P0.2)**

- `App.tsx:200-202` chama `AudioRaven.abrirFala(...)` **sempre**, mesmo com `vozAtiva == false`.
- `abrirFala()` grava `falandoAte = now + duracao` (`audio.ts:188-192`), e `duracao_ms` vem do tamanho do texto (`servidor.py:484`), entre 2,5 e 14 s.
- `escuta.ts` usa exatamente esse valor para ignorar o usuário.

**Consequência:** com TTS lento, falho ou desligado, o microfone fica bloqueado pela janela estimada. Não há relação entre `falandoAte` e o áudio realmente reproduzido quando o TTS não toca.

### F4 — Latência de turno completo (Alta) — **RESOLVIDO (P1)**

- `visor_raven.ts:1981-1986`: só publica `part.text` quando `part.time.end` existe; texto parcial é descartado.
- `App.tsx:203-205`: a voz só começa depois do evento `fala` inteiro.
- `audio.ts:221-268`: fatia em até 380 chars e pré-busca a próxima, mas o primeiro pedido já contém a resposta completa.
- O bridge tem `MAX_TEXT = 800` (`tts_server.py:56`), o que justifica o fatiamento — não é o gargalo; o gargalo é esperar o fim da geração.

**Consequência:** tempo até o primeiro áudio = geração inteira + síntese do primeiro pedaço. Em respostas longas, a Raven fica muda por dezenas de segundos.

### F5 — Três sanitizadores de fala divergentes (Média) — **RESOLVIDO (P2.2); resta o do Godot, órfão com F1**

| Onde | Remove | Não remove |
| :--- | :--- | :--- |
| `TtsBridgeClient.sanitize()` (`TtsBridgeClient.gd:241`) | `[TAGS]` | markdown, `*`, `#`, code fences |
| `limparParaVoz()` (`audio.ts:39-53`) | markdown, `[[wiki]]`, `**`, `==`, `#`, backticks | `[TAGS]` |
| `parsear_fala()` (`servidor.py:443-493`) | nada do texto (só normaliza espaços) | tags, markdown |

**Suspeita a confirmar:** se o modelo emitir `[INTENCAO:alegria]` no corpo do texto, a consola exibe a tag no chat e o Kokoro pode lê-la. O hub reconhece a tag para `estado`, mas devolve `texto` com ela.

**Roteiro de reprodução:** forçar o agente a responder com `[INTENCAO:alegria] Sua frase.`; verificar o chat e o áudio gerado por `POST /api/tts` com o texto do evento.

Além disso, conteúdo de raciocínio (`pensamento`) não tem contrato explícito de "nunca falar"; hoje depende de o agente não misturar.

### F6 — Expressão única por resposta (Média) — **RESOLVIDO (P2.3)**

`estado` é calculado uma vez para todo o texto (`parsear_fala`) e aplicado no início (`App.tsx:189`). Numa resposta que alterna ironia, tristeza e afeto, o rosto fica congelado no primeiro estado. O VTuber anexa `actions` a cada frase e as aplica no início de cada áudio.

### F7 — Sem ASR offline e sem voz no Godot (Média) — **ABERTO (P3)**

- A consola depende de `SpeechRecognition` do browser (online; indisponível em `http://` na LAN, como o próprio README documenta).
- O Godot não tem captura de microfone nem ASR.
- `WHISPER-GODOT/` indica intenção antiga, mas não há integração viva.

### F8 — Doc drift no registro de arquitetura (Baixa) — **ABERTO**

`sistema-companion-ia.md` aponta para caminhos inexistentes:

| Citado | Estado real |
| :--- | :--- |
| `tools/mcp_server/mcp_server.py` | não existe |
| `WHISPER-GODOT/scripts/ui/ChatCompanionUI.gd` | `addons/raven_copilot/scripts/ui/ChatCompanionUI.gd` |
| `scenes/ui/chat_companion.tscn` | `addons/raven_copilot/scenes/ui/chat_companion.tscn` |
| `WHISPER-GODOT/scripts/navigation/OverworldNavManager.gd` | não existe |
| `WHISPER-GODOT/scripts/game/subsystems/DebugSystem.gd` | não existe |
| `WHISPER-GODOT/scripts/dev/mcp_scene_builder.gd` | não existe |

### F9 — Ausência de testes de voz (Baixa) — **PARCIAL: `fala.test.ts` e `vad.test.ts` cobrem as decisões; falta o caminho áudio→boca**

`tests/` não tem `*voz*` nem `*tts*`. A cadeia crítica (bridge → WAV → WebAudio → fala encadeada) não tem prova automatizada.

> **Nota (2026-10-22):** `fala.test.ts` cobre sanitização/fatiamento e `vad.test.ts` cobre a decisão de aceitar transcrição. O que continua sem prova é o elo **áudio → boca** (`vozAte`/`falandoAte`) e o bridge TTS inteiro.

---

## 5. Plano de adoção

### P0 — Interromper de verdade e devolver o microfone (esforço baixo)

1. **Parar a voz no envio.** ✅ Implementado em 2026-10-20: `AudioRaven.interromper()` (que chama `interromperFala()`) em `enviar`, `enviarPromptAcao`, `enviarImagem` e no envio por voz (`escuta.ts`); corta a cadeia e fecha a boca.
2. ✅ **Desacoplar boca de microfone** (2026-10-20). `falandoAte` passou a ser só a janela **visual** da boca; a nova `vozAte` marca o **áudio real** a tocar. `escuta.ts` decide pelo `vozAte` — com a voz desligada ou o TTS em falha, o microfone nunca fica bloqueado.
3. ✅ **Registrar o que foi ouvido** (fechado em 2026-10-22). `marcarInterrupcao()` guarda a frase em voz, e ela **viaja** agora: `App.tsx:310,2432,2483` e `escuta.ts:124` passam `AudioRaven.textoInterrompido()` → `hub.ts:66-67` escreve `ouvido_ate` (cortado a 300 chars) → `servidor.py:3991,4017-4018` repassa → `visor_raven.ts:1504` entrega a `entregarFala`, que monta a nota (`:818-823`).
   **Texto injetado:** `[interrompida pelo Criador - a tua resposta anterior foi cortada a meio; estavas a dizer: "<frase>"]` quando há frase; a versão antiga (sem a frase) quando não há.
4. ✅ **Injetar a nota no agente** (2026-10-20). O pedido `/api/fala` leva `interrompida`; o hub repassa; o plugin acrescenta ao prompt:
   `[interrompida pelo Criador - a tua resposta anterior foi cortada a meio]` (usada quando não há frase em voz), com o mesmo espírito do `[Interrupted by user]` do VTuber.

**Aceite:** enviar durante a fala corta o áudio em < 100 ms ✅; a próxima resposta não retoma o assunto como se tivesse sido ouvido ✅ (o `interrompida` chega ao prompt); com a voz desligada, o microfone nunca fica bloqueado ✅; o agente sabe **onde** foi cortado ✅ (2026-10-22).
**Estado:** P0 completo.

### P1 — Fala em fluxo (esforço médio)

1. ✅ **Plugin publica parcial** (2026-10-20). `message.part.updated` publica `canal_fala_parcial.json` com `id` estável e `fim`, com throttle de 120 ms / 24 caracteres.
2. ✅ **Hub encaminha.** `watcher_fala_parcial` emite SSE `{tipo:"fala_parcial", id, texto, fala, fim, frases}`; a `fala` final leva `part_id` para correlacionar.
3. ✅ **Consola sintetiza por frase.** `atualizarFluxo` enfileira frases completas e `bombearFluxo` toca em ordem, **sintetizando a seguinte em paralelo** (como o VTuber) — sem o pré-busca, o Kokoro em CPU deixava um silêncio entre frases.
4. ✅ **Reconciliação.** `finalizarFluxo` enfileira o resto uma vez; `fluxosFinalizados` ignora parciais atrasados e **partes superadas** (uma resposta nova cala a anterior). Se o modelo reescrever o texto, não há comparação de delta — o `final` vence.

**Aceite:** primeira frase inicia o áudio antes do fim da resposta; testado com 2 frases → 2 `POST /api/tts` e finalização idempotente (1 pedido). **Requer reiniciar o plugin do opencode e o hub** para ativar; sem isso, one-shot.

### P2 — VAD, pré-processador único e emoção por frase (esforço médio/alto)

1. ✅ **VAD** (2026-10-20). `src/canais/vad.ts`: `getUserMedia({echoCancellation, noiseSuppression, autoGainControl})` + RMS com histerese (ataque 180 ms, queda 700 ms). A decisão é a função pura `deveAceitarTranscricao()` (testada). Falta o teste com microfone real (o ambiente headless não tem).
2. ✅ **Pré-processador único** (2026-10-20). O hub envia **`texto`** (exibição, com Markdown) e **`fala`** (voz, liso) — e cada frase leva `texto`, `fala` e `fechada`. O raciocínio nunca é falado (é um evento à parte).
3. ✅ **Frases no evento** (2026-10-20). `frases: [{texto, fala, fechada, estado, sons, anim, postura}]`, enviado no parcial e no final; a consola aplica `estado`/`sons` no início do áudio de cada frase (`onAcaoFrase`). `anim` ainda sem VRMA.

**Aceite:** barge-in implementado e testado na decisão (falta o teste com microfone real); tags e markdown fora da voz ✅; o rosto muda de expressão por frase ✅.

### P3 — ASR offline e ferramentas em modo prompt (avaliar)

1. **`tools/asr_bridge`** no padrão da `tts_bridge`: `POST /asr` (WAV → texto), `GET /health`; faster-whisper `small` int8 ou sherpa-onnx pt-BR; opcional `POST /vad`. Dá voz offline à consola e, principalmente, **voz ao Godot** (que não sofre a restrição de secure context).
2. **Prompt-mode tools.** Quando o provedor recusar `tools`, em vez de remover e seguir sem elas, cair para JSON em prompt com detector incremental (referência: `mcpp/json_detector.py`). Mantém MCP em modelos locais/fracos.

### P4 — Identidade vocal: feminina e íntima (**implementado na consola**, 2026-10-22)

Decisão do Criador (2026-10-22): **a voz fica só na consola** — o Godot não entra neste ciclo (ver F1). Objetivo: dar à Raven um timbre mais íntimo sem mexer na arquitetura.

1. ✅ **Identidade (blend de style vectors).** `kokoro_onnx.create()` aceita `voice: str | NDArray` (`04 - Estacao/tts_bridge/.venv/Lib/site-packages/kokoro_onnx/__init__.py:162-178`). O `voices-v1.0.bin` tem **54 vozes** e todas as shapes coincidem — `pf_dora` e `af_nicole` são ambas `(510, 1, 256)`. Em `tts_server.py`:
   ```python
   KOKORO_BLENDS = {"dora_doce": (("pf_dora", 0.75), ("af_nicole", 0.25))}
   style = 0.75 * get_voice_style("pf_dora") + 0.25 * get_voice_style("af_nicole")
   ```
   `_kokoro_style()` soma **uma vez** e cacheia em `_styles` (float32). `pf_dora` é a **única feminina pt-BR**; o blend empresta o "ar" da `af_nicole` sem trocar o fonemizador (`lang="pt-br"` continua).
2. ✅ **Prosódia.** `synth_kokoro()` deixou de fixar `speed=1.0`: o `do_POST` lê `speed` do corpo, limitado a **0.5–2.0**. Perfis usam 1.0 (Dora) e 0.92 (Doce).
3. ✅ **Timbre (DSP por preset).** `PRESETS["veludo"]` no bridge, aplicado depois da síntese sobre o WAV pronto, via `ffmpeg` (já no PATH, build *full*):
   ```
   rubberband=pitch=0.94 → highpass=90 → eq 250 Hz +2,5 dB → eq 3,2 kHz +1,2 dB
   → acompressor(-18 dB, 3:1) → aecho 18/36 ms → alimiter 0,95 → loudnorm I=-16 TP=-1,5
   ```
   O `aecho` sozinho derrubava o pico ~7 dB (ficava mais baixa que as outras vozes); o `loudnorm` no fim alinha o nível e o `-ar <taxa>` repõe os 24 kHz que ele reamostra. Se o `ffmpeg` falhar, o áudio cru é devolvido — o timbre é enfeite, não pode calar a Raven.
4. ✅ **Os três repasses.** `audio.ts` envia `{text, voice, speed, preset}` → o proxy `/api/tts` do hub repassa tudo (`servidor.py`) → `tts_server.py:do_POST` aplica (preset desconhecido é ignorado).

**UI:** botão `🎙 Dora/Doce/Veludo` **ao lado do ícone da boca** no cabeçalho (`App.tsx`, `Cabecalho`). Um clique cicla os perfis; a escolha persiste em `localStorage["consola_voz_perfil"]`.

| Perfil | Voz no bridge | Speed | Preset | Carácter |
| :--- | :--- | :--- | :--- | :--- |
| **Dora** | `dora` (`pf_dora`) | 1.00 | — | padrão, neutra |
| **Doce** | `dora_doce` (blend 75/25) | 0.92 | — | mais suave e mais lenta |
| **Veludo** | `dora_doce` | 0.90 | `veludo` | grave, de perto, com dobra curta |

**Verificação (2026-10-22, síntese real da mesma frase):**

| Perfil | Duração | Bytes | Pico |
| :--- | :--- | :--- | :--- |
| Dora | 2,26 s | 108 588 | −3,2 dB |
| Doce | 2,52 s | 120 876 | −4,5 dB |
| Veludo | 2,66 s | 127 758 | −1,5 dB |

Style cacheado com shape `(510, 1, 256)`, `float32`; saída de Veludo confirmada em 24 kHz mono. `tsc --noEmit` limpo, `npm test` 62/62, `py_compile` OK, `POST /tts` ao vivo devolveu 200 para os três perfis.

**Custo real:** ~90 linhas, **sem dependência nova** (não usar `pedalboard`: o venv é **Python 3.14** e não há wheel). O `ffmpeg` custa **0,32–0,35 s por frase** (medido, com o `loudnorm`) — ~5% dos 5–10 s que o Kokoro gasta em CPU.

**Não-objetivo:** igualar *breathiness* humana — o Kokoro é limpo por natureza; emulá-la com ruído filtrado só funciona em nível subtil.

**Para ouvir:** reiniciar a ponte (`04 - Estacao/tts_bridge`) e abrir a consola; o botão fica ao lado do 🔊.

---

## 6. Contratos — propostos × implementados

### 6.1 Evento `fala` — **implementado com nomes diferentes dos propostos**

O nome proposto (`texto_display`/`texto_fala`) **não** foi usado. O contrato real (`servidor.py:612-623`) usa `texto` e `fala`:

```json
{
  "tipo": "fala",
  "id": "1729430000000",
  "ts": "14:33:20",
  "fonte": "tui",
  "part_id": "msg_abc",
  "texto": "**Elias**, o abismo cabe nós dois.",
  "fala": "Elias, o abismo cabe nós dois.",
  "frases": [
    { "texto": "Elias,", "fala": "Elias,", "fechada": true, "estado": "Afeto",
      "anim": "", "postura": "", "sons": [] },
    { "texto": "o abismo cabe nós dois.", "fala": "o abismo cabe nós dois.", "fechada": true,
      "estado": "Afeto", "anim": "", "postura": "", "sons": [] }
  ],
  "estado": "Afeto",
  "tags": ["[INTENCAO:afeto]"],
  "sons": [],
  "anim": "",
  "postura": "",
  "danca": "",
  "duracao_ms": 3600
}
```

Regras em vigor: `texto` é exibição (Markdown, sem tags); `fala` é o único consumido pelo TTS; `frases[]` manda sobre `estado`/`sons`/`anim` no início de cada áudio; não existe campo `parcial` — o parcial é um **tipo de evento** separado (§6.3); `duracao_ms` continua estimativa e só é usada com a voz desligada.

### 6.2 Interrupção — **implementado (incl. `ouvido_ate`, 2026-10-22)**

```json
POST /api/fala
{
  "texto": "Espera — repete a última parte.",
  "sessao": "ses_...",
  "modelo": "provider/modelo",
  "interrompida": "1",
  "ouvido_ate": "o abismo cabe nós dois. Eu nunca"
}
```

`interrompida` e `ouvido_ate` só viajam juntos: o segundo é escrito apenas quando o primeiro é verdadeiro (`hub.ts:62-68`), cortado a 300 caracteres no hub (`servidor.py:3991`). No plugin a nota fica:

```
[interrompida pelo Criador - a tua resposta anterior foi cortada a meio; estavas a dizer: "<ouvido_ate>"]
```

Sem `ouvido_ate`, cai na nota genérica antiga (`visor_raven.ts:818-823`). O agente deve reconhecer o corte, não repetir o que já foi ouvido e não fingir que terminou.

### 6.3 Fala parcial — **implementado**

```json
{ "tipo": "fala_parcial", "id": "msg_abc", "texto": "Elias, o abismo",
  "fala": "Elias, o abismo", "fim": false,
  "frases": [ { "texto": "Elias,", "fala": "Elias,", "fechada": true, "estado": "Afeto",
                "anim": "", "postura": "", "sons": [] } ] }
```

`id` estável durante a geração; `fim: true` no último evento. O parcial também leva `fala` e `frases` (`servidor.py:2273-2282`) — é isso que permite a consola começar a falar antes do fim da resposta. A consola ignora parciais fora de ordem e partes superadas.

---

## 7. Não-objetivos

- Portar o agente do VTuber (`BasicMemoryAgent`) — a Raven tem memória e ferramentas superiores.
- Live2D, chat em grupo, desktop pet, tradução antes do TTS.
- Substituir o hub/SSE por WebSocket. O SSE atual atende; a mudança seria custo sem ganho claro.
- Fábricas de configuração com validação de schema (pydantic) — útil, mas fora do escopo de voz.

---

## 8. Riscos e licença

- **Licença:** o código do Open-LLM-VTuber é MIT (copyright Yi-Ting Chiu). Reimplementações parciais devem citar a fonte. Os modelos Live2D de exemplo **não** são MIT e não devem ser trazidos.
- **Custo de TTS por frase:** mais chamadas ao bridge, porém menores e com pré-busca paralela. O cache de 64 entradas existe **apenas** no `TtsBridgeClient.gd` (`CACHE_LIMIT`, `:30`) — que está órfão (F1): a consola **não** tem cache, cada frase repetida paga a síntese inteira. Medir antes/depois no i5-8250U (RTF documentado: 1,48 com 4 threads).
- **Parcial + reconciliação:** risco de repetir ou cortar palavras se o texto parcial for corrigido pelo modelo no fim; o `fim` deve prevalecer e o delta ser sintetizado.
- **VAD com auto-falante:** sem `echoCancellation`, o próprio áudio da Raven pode ser detectado; o gate deve exigir voz persistente e comparar com o áudio de saída.
- **Abort vs. áudio:** interromper o áudio não deve necessariamente abortar a geração; decidir por caso (ver §9).

---

## 9. Perguntas em aberto

1. **Voz no Godot:** ~~é prioridade ou a voz continua só na consola?~~ **Decidido (2026-10-22): só na consola.**
2. **Interrupção:** deve cortar apenas o áudio ou também abortar a geração do LLM?
3. **Parcial:** aceitamos publicar texto parcial no canal (mais arquivos/eventos) em troca de latência?
4. **VAD:** começar com RMS/AudioWorklet (leve) ou já com Silero ONNX (mais robusto, ~2 MB)?
5. **ASR:** Web Speech continua como padrão e o bridge offline entra como fallback, ou o offline vira padrão por privacidade?
6. **Emoção por frase:** o estado deve ser reaplicado a cada frase ou apenas quando mudar?
7. **Identidade vocal (P4):** **decidido (2026-10-22)** — a escolha é feita na consola, ao lado da boca, em três perfis: **Dora** (padrão), **Doce** (blend) e **Veludo** (blend + DSP). Nada muda sem clique. Falta só afinar de ouvido (peso do blend, pitch, nível).

---

## 10. Anexo — índice de evidências

> Linhas são um **retrato de 2026-10-22**. O código muda; em caso de desvio, procure pelo símbolo (função/campo) citado na linha, não pelo número.

| Assunto | Evidência (revisada em 2026-10-22) |
| :--- | :--- |
| Texto parcial / só no fim | `.opencode/plugin/visor_raven.ts:2080-2133` |
| Publicação do parcial | `.opencode/plugin/visor_raven.ts:196-218` |
| Interrupção = abort seco | `.opencode/plugin/visor_raven.ts:779-780` |
| Drenagem das falas | `.opencode/plugin/visor_raven.ts:1398` |
| Publicação de `fala` | `04 - Estacao/visor/servidor.py:2204-2236` |
| Entrada `/api/fala` | `04 - Estacao/visor/servidor.py:3979-4013` |
| Parse de tags / texto | `04 - Estacao/visor/servidor.py:504-623` |
| Proxy TTS | `04 - Estacao/visor/servidor.py:4179-4205` |
| Fala em fluxo (paralela) | `04 - Estacao/consola/src/canais/audio.ts:497-538` |
| Fala em cadeia (one-shot) | `04 - Estacao/consola/src/canais/audio.ts:302-368` |
| Fatiamento 380 chars | `04 - Estacao/consola/src/canais/fala.ts:35` |
| Sanitizador da consola | `04 - Estacao/consola/src/canais/fala.ts:18-30` |
| Janela de fala (`falandoAte`) | `04 - Estacao/consola/src/canais/audio.ts:269-272` |
| Janela de voz (`vozAte`) | `04 - Estacao/consola/src/canais/audio.ts:118-120,197-199` |
| Gate de eco / VAD | `04 - Estacao/consola/src/canais/escuta.ts:190` + `vad.ts:202` |
| Interrupção registada **e enviada** | `04 - Estacao/consola/src/canais/audio.ts:206-233` |
| Envio de `ouvido_ate` (consola) | `04 - Estacao/consola/src/canais/hub.ts:66-67` |
| Envio de `ouvido_ate` (voz) | `04 - Estacao/consola/src/canais/escuta.ts:124` |
| Repasse de `ouvido_ate` (hub) | `04 - Estacao/visor/servidor.py:3991, 4017-4018` |
| Nota injetada no prompt | `.opencode/plugin/visor_raven.ts:818-823, 1451, 1504` |
| Disparo da voz | `04 - Estacao/consola/src/App.tsx:188-225` |
| Envio (já interrompe) | `04 - Estacao/consola/src/App.tsx:309-310, 2431-2432, 2482-2483` |
| `/voz` quebrado | `addons/raven_copilot/scripts/ui/ChatCompanionUI.gd:1172-1183` |
| Cliente TTS órfão | `addons/raven_copilot/scripts/core/TtsBridgeClient.gd:1` |
| Fisiologia sem chamador | `addons/raven_copilot/scripts/entity/CompanionPhysiologySubsystem.gd:210` |
| LLM não-streaming | `addons/raven_copilot/scripts/core/CompanionBrainKernel.gd:349-371,433` |
| Tools removidas em vez de fallback | `addons/raven_copilot/scripts/core/CompanionBrainKernel.gd:534-539` |
| Limite do bridge | `04 - Estacao/tts_bridge/tts_server.py:56` |
| Voz fixa em `speed=1.0` (P4) | `04 - Estacao/tts_bridge/tts_server.py:104` |
| Sentence divider (VTuber) | `src/open_llm_vtuber/utils/sentence_divider.py` |
| TTS ordenado (VTuber) | `src/open_llm_vtuber/conversations/tts_manager.py` |
| Memória de interrupção (VTuber) | `src/open_llm_vtuber/agent/agents/basic_memory_agent.py::handle_interrupt` |
| VAD com histerese (VTuber) | `src/open_llm_vtuber/vad/silero.py` |
| Preprocessor (VTuber) | `src/open_llm_vtuber/agent/transformers.py::tts_filter` |
| Ações por frase (VTuber) | `src/open_llm_vtuber/agent/transformers.py::actions_extractor` |

---

## 11. Revisão de 2026-10-22

Conferência linha a linha contra o código. O **diagnóstico F1–F9 permanece válido** — nenhum achado foi inventado; o que envelheceu foram os marcadores de estado e as linhas citadas.

### 11.1 O que mudou neste documento

| Item | Alteração |
| :--- | :--- |
| §Cabeçalho | marca de revisão (2026-10-22) |
| §2.1 | consola: "pré-busca" → fala em fluxo + pré-busca paralela; escuta: "sem barge-in" → com barge-in + VAD |
| §2.2 | fluxo redesenhado: parcial → SSE → síntese por frase → final; linhas atualizadas |
| §3 | coluna "Nosso equivalente" atualizada para o estado real; vereditos → Adotado |
| §2.3 | contrato do evento corrigido: `texto` (display, sem tags) + `fala` (voz) + `frases[]` + `part_id`; `duracao_ms` só vale com a voz desligada |
| §4 | cada achado passou a trazer **estado** (ABERTO / RESOLVIDO por Px / PARCIAL) |
| §5 P0.3 | rebaixado de ✅ para ⚠️ parcial na revisão e **fechado no código** no mesmo dia — ver §11.4 |
| §5 P0 (aceite) | critérios marcados individualmente |
| §5 P4 | **novo** — identidade vocal (blend + `speed` + preset DSP), registada como proposta |
| §5 P4 (2ª passagem) | **implementada na consola** — blend `dora_doce`, `speed`, preset `veludo` (DSP), botão no cabeçalho; ver §11.5 |
| §6.1 | alinhado ao contrato real (`texto`/`fala`; não existe `parcial`) |
| §6.2 | `ouvido_ate` marcado como **não implementado** |
| §6.3 | parcial corrigido (`fala` + `frases` acompanham o evento) |
| §9 | nova pergunta 7 sobre identidade vocal |
| §10 | todas as linhas recalculadas |

### 11.2 Achados novos

1. **Código morto na interrupção (corrigido nesta revisão).** `AudioRaven.houveInterrupcao()` e `textoInterrompido()` (`audio.ts:226-233`) não tinham chamador; agora `textoInterrompido()` alimenta o `ouvido_ate` em 4 pontos de envio e `houveInterrupcao()` continua sem uso (candidato a remoção).
2. **O proxy do hub descarta parâmetros.** `/api/tts` remonta o payload a partir de `text`/`voice` (`servidor.py:4179-4205`); a consola também só envia esses dois (`audio.ts:489`). Qualquer campo novo de voz (P4) tem de atravessar **três** pontos, não um.
3. **O cache de fala está no lado morto.** `CACHE_LIMIT = 64` e o `_cache` por `(voz, texto)` vivem no `TtsBridgeClient.gd:30,45-46` — o cliente órfão. A consola sintetiza cada frase repetida do zero. Se a F1 não for resolvida, o cache devia migrar para o bridge.

### 11.3 Fora do escopo desta revisão

- **F1** — voz no Godot: **decidido não fazer** (§9.1); o código fica dormente.
- Testar com microfone real (o ambiente de verificação não tem entrada de áudio).
- Reconciliar F8 (`sistema-companion-ia.md`) — o drift lá é de outro documento.
- O laço completo `corte → ouvido_ate → prompt` exige **reiniciar o plugin do opencode e o hub**; a verificação aqui foi typecheck + testes + compilação, não execução ao vivo.

### 11.4 Execução do P0.3 (2026-10-22)

O que mudou no código, exatamente:

| Arquivo | Mudança |
| :--- | :--- |
| `consola/src/canais/hub.ts` | `falar()` ganhou `ouvidoAte`; só envia `ouvido_ate` se `interrompida` (corte a 300 chars) |
| `consola/src/canais/escuta.ts` | envia `AudioRaven.textoInterrompido()` no envio por voz |
| `consola/src/App.tsx` | envia `textoInterrompido()` nos 3 envios (texto, ação, imagem) |
| `visor/servidor.py` | lê `ouvido_ate` (corte a 300) e repassa no payload da fila |
| `.opencode/plugin/visor_raven.ts` | `entregarFala()` aceita `ouvidoAte`; nota passa a citar a frase; `drenarFalas()` lê e entrega o campo |

**Verificação:** `tsc -p tsconfig.app.json --noEmit` limpo · `npm test` 58/58 · `py_compile` do `servidor.py` OK · parse TS do plugin com 0 diagnósticos.

**Compatibilidade:** o campo é opcional e só aparece com `interrompida`; hub antigo + plugin novo (ou o contrário) continuam a funcionar — sem `ouvido_ate`, cai na nota genérica.

**Ainda sem uso:** `houveInterrupcao()` (`audio.ts:226-228`) — ficou órfã.

### 11.5 Execução do P4 — identidade vocal (2026-10-22)

Escopo decidido pelo Criador: **só consola**. Nada disto toca no Godot.

| Arquivo | Mudança |
| :--- | :--- |
| `04 - Estacao/tts_bridge/tts_server.py` | `KOKORO_BLENDS` com `dora_doce`; `_kokoro_style()` soma e cacheia o style vector; `synth_kokoro`/`synth_wav` aceitam `speed`; `do_POST` lê e limita `speed` a 0.5–2.0; `/health` lista blend e presets |
| `04 - Estacao/tts_bridge/tts_server.py` | `PRESETS["veludo"]` + `_apply_preset()` (ffmpeg, temp files, taxa de origem reposta, falha = áudio cru); `synth_wav(..., preset)`; `do_POST` lê `preset` |
| `visor/servidor.py` | o proxy `/api/tts` repassa `speed` e `preset` (antes remontava só `text`+`voice`) |
| `consola/src/canais/audio.ts` | `PERFIS_VOZ` (Dora/Doce/Veludo), `preset?` no tipo, `perfilVoz` persistido em `localStorage`, `definirPerfilVoz()` / `ciclarPerfilVoz()`; os dois `fetch` mandam `voice`+`speed`+`preset` |
| `consola/src/App.tsx` | botão `🎙 <perfil>` ao lado do 🔊 no `Cabecalho` |
| `consola/src/index.css` | `.btn-voz-perfil` |

**Verificação executada:**
- `tsc -p tsconfig.app.json --noEmit` limpo · `npm test` **62/62** · `py_compile` OK
- Síntese real (mesma frase): `dora` **2,26 s** · `dora_doce` **2,52 s** · `veludo` **2,66 s**; style `(510,1,256) float32`
- Níveis medidos (`volumedetect`): Dora −3,2 dB · Doce −4,5 dB · Veludo −1,5 dB de pico; Veludo em 24 kHz mono
- HTTP ao vivo: `POST /tts` → 200 para os três perfis (bridge reiniciado com o código novo)

**Nota de operação:** o bridge em execução precisa de ser reiniciado para expor `dora_doce` e `preset` — um processo antigo responde sem o blend e cai silenciosamente na Dora (o `voice` desconhecido → `DEFAULT_VOICE`).

**Pendente:** afinar de ouvido — peso do blend (75/25), pitch (−1 semitom) e o nível final do `loudnorm`.

