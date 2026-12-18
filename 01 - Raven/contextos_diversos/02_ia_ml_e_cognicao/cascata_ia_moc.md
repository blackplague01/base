# Cascata de IA — MOC de Provedores

> **Propósito:** documento canônico da cascata de provedores LLM, políticas de fallback, rate limits, ferramentas declaradas e decisões de gate. Tudo num só lugar — para a Raven se auto-inspecionar sobre qual provedor está ativo e porquê.
> **Origem:** análise byte-a-byte de `CompanionBrainKernel.gd` (910 linhas), configs de cada provider, verificado contra comentários inline.
> **Última curadoria:** 2026-09-29

---

## 1. CASCATA ATIVA — FLUXO REAL (lido do código)

```
envia() → _dispatch_provider_request()
                  │
        ┌─────────┴──────────────────────────────────────┐
        ↓ (ativo = _active_provider)
   switch(provider) → _send_openai_compatible() ou _send_gemini() ou _send_ollama()
                  │
        ┌─────────┴──────────────────────────────────────┐
        ↓
   HTTPRequest.dispatch()
        │
   ┌────┴──────────────────────────────────────────┐
   │              _on_request_completed()             │
   │                                                   │
   │  ┌─ 2xx? ════════════════════════════════       │
   │  │  → _extract_reply_text()                    │
   │  │  → finish_reason == "length"?              │
   │  │      → _continuation_loop (máx 3)          │
   │  │  → tool_calls?                             │
   │  │      → tool_calls_received.emit()           │
   │  │  → response_completed.emit()               │
   │  │                                               │
   │  ├─ ERRO HTTP (não 2xx)? ══════════════         │
   │  │  → rate-limit entrada (429 TPM)?           │
   │  │      → _schedule_provider_retry()           │
   │  │      → máx 2 retries antes de fallback     │
   │  │  → rate-limit saída (429 output tokens)?   │
   │  │      → _reduce_output_ceiling_payload()   │
   │  │      → retry automático                    │
   │  │  → tools recusadas pelo modelo?            │
   │  │      → _remove_tools_and_retry()           │
   │  │  → outro erro?                            │
   │  │      → _attempt_fallback()                │
   │  │                                               │
   │  └─ TIMEOUT / ERRO REDE ══════════════         │
   │       → _attempt_fallback()                       │
   │                                                   │
   └───────────────────────────────────────────────────┘
```

**Timeout por provedor:**
| Provider | Timeout |
|----------|---------|
| DeepSeek | 40s |
| Gemini | 60s |
| Groq | 25s |
| OpenRouter | 35s |
| Cerebras | 25s |
| GitHub | 30s |
| OpenCode | 35s |
| OmniRoute | 35s |
| Ollama | 90s |

---

## 2. CADEIA DE FALLBACK (por provedor ativo)

**Cascata principal (política Set 2026, lida do código `_attempt_fallback`):**

```
DeepSeek (padrão — se chave existir)
  ↓ falha
Gemini free
  ↓ falha
Groq free (30 RPM, generoso)
  ↓ falha
OpenCode free (100 req/dia)
  ↓ falha / 429 esgotado
OmniRoute local (localhost:20128) — ÚLTIMA ROTA GRÁTIS
  ↓ falha
→ STOP (request_failed.emit())
```

**Cerebras, OpenRouter e GitHub não têm fallback definido** — se falharem, `_attempt_fallback` retorna `false` imediatamente (sem retry noutro provedor).

**Observação crítica:** o comentário no topo do arquivo (linha 69-72) diz que Cerebras é o provedor preferencial (100% grátis) e que se Cerebras falhar na sessão, usa OpenCode. Mas o código de `_attempt_fallback` (linhas 889-890) mostra que Cerebras NÃO tem fallback — se falhar, para. Isto é uma **inconsistência entre a documentação e o código**. Proposta: alinhar o comentário ou adicionar Cerebras à cascata principal.

**OpenRouter (quando ativo):**
```
OpenRouter (modelo selecionado)
  ↓ falha
FALLBACK_OPENROUTER_CHAIN (sequencial):
  1. nvidia/nemotron-3.5-lightning:free
  2. google/gemma-4-31b-it:free
  3. nvidia/nemotron-3-super-120b-a12b:free
  ↓ todos falharam
→ STOP
```

---

## 3. PROVEDORES — FICHA INDIVIDUAL

### DeepSeek
| Campo | Valor |
|-------|-------|
| Endpoint | `api.deepseek.com/v1/chat/completions` |
| Timeout | 40s |
| max_tokens | 4096 |
| Custo | Pago |
| Ferramentas | ✅ Declaradas |
| Chave | `DEEPSEEK_API_KEY` |
| Status | Padrão se chave configurada |
| Rate limit retry | 2x com wait do header retry-after |

### Gemini
| Campo | Valor |
|-------|-------|
| Endpoint | `generativelanguage.googleapis.com/v1beta/openai/chat/completions` |
| Timeout | 60s |
| max_tokens | 4096 |
| Custo | Freemium (grátis com chave) |
| Ferramentas | ✅ Declaradas (convertidas para formato Gemini) |
| Chave | `GEMINI_API_KEY` |
| Status | 2ª rota da cascata |
| Nota | Usa `generateContent` (não `/chat/completions`); suporta visão (imagem base64 injetada no último user message) |
| Rate limit retry | 2x com wait |

### Groq
| Campo | Valor |
|-------|-------|
| Endpoint | `api.groq.com/openai/v1/chat/completions` |
| Timeout | 25s |
| max_tokens | 2048 |
| Custo | Free tier (30 RPM) |
| Ferramentas | ✅ Declaradas |
| Chave | `GROQ_API_KEY` |
| Status | 3ª rota da cascata |
| Rate limit retry | 2x com wait — específico: 429 de tokens de entrada (TPM) re-tenta na mesma rota antes de fallback |

### OpenCode
| Campo | Valor |
|-------|-------|
| Endpoint | `opencode.ai/zen/v1/chat/completions` |
| Timeout | 35s |
| max_tokens | 4096 |
| Custo | Free (100 req/dia) — Bearer "public" |
| Ferramentas | ✅ Declaradas |
| Headers especiais | `x-opencode-*` via `_OpenCodeConfig.get_zen_headers()` |
| Chave | `OPENCODE_API_KEY` (pode ser vazia com tier anônimo) |
| Status | 4ª rota da cascata |
| Rate limit retry | 2x — 429 do rate limit diário re-tenta para OmniRoute |

### OmniRoute
| Campo | Valor |
|-------|-------|
| Endpoint | `localhost:20128/v1/chat/completions` |
| Timeout | 35s |
| max_tokens | 4096 |
| Custo | 100% grátis (gateway local) |
| Ferramentas | ✅ Declaradas |
| Chave | `user://companion_memories/runtime/omniroute_config.json` |
| Status | Última rota da cascata (após OpenCode) |
| Nota | Gateway local TUI — sem custo externo |

### Cerebras
| Campo | Valor |
|-------|-------|
| Endpoint | `api.cerebras.ai/v1/chat/completions` |
| Timeout | 25s |
| max_tokens | 2048 |
| Custo | 100% grátis |
| Ferramentas | ✅ Declaradas |
| Chave | `CEREBRAS_API_KEY` |
| Status | **NÃO está na cascata principal** — comentar de tentar primeiro vs. fallback não definido (ver §2) |
| **Dívida:** | Adicionar à cascata como 2ª rota (antes de Gemini) ou definir fallback próprio |

### OpenRouter
| Campo | Valor |
|-------|-------|
| Endpoint | `openrouter.ai/api/v1/chat/completions` |
| Timeout | 35s |
| max_tokens | 4096 |
| Custo | Freemium (modelos free disponíveis) |
| Headers | `HTTP-Referer: https://whisper-of-ink.game` |
| Ferramentas | ✅ Declaradas |
| Chave | `OPENROUTER_API_KEY` |
| Status | Ativo mas NÃO na cascata principal — possui cadeia interna de modelos free |
| **Dívida:** | Avaliar se deve entrar na cascata principal ou ficar como opção manual |

### GitHub Models
| Campo | Valor |
|-------|-------|
| Endpoint | `models.inference.ai.azure.com/chat/completions` |
| Timeout | 30s |
| max_tokens | 4096 |
| Custo | Pay-per-use |
| Ferramentas | ✅ Declaradas |
| Chave | `GITHUB_MODELS_API_KEY` |
| Status | Ativo mas SEM fallback definido |
| **Dívida:** | Avaliar custo real; se pay-per-use, manter fora da cascata automática |

### Ollama
| Campo | Valor |
|-------|-------|
| Endpoint | Configurável via `get_ollama_endpoint()` |
| Timeout | 90s |
| max_tokens | 2048 |
| Custo | 100% local/offline |
| Ferramentas | ❌ Sem ferramentas (usa `prompt` não `/chat/completions`) |
| Status | Mantido para outros utilizadores — offline neste host |

---

## 4. PACTO FASE 2 — CHAMADAS DE FERRAMENTA (tool_calls)

O kernel declara ferramentas ao modelo via `get_declared_tools()` e recebe `tool_calls` na resposta. A ponte (CompanionToolBridge) traduz para a língua franca (tags).

**Ferramentas declaradas:**

| Ferramenta | Função |
|-------------|--------|
| `EXEC_GDSCRIPT` | Executa código GDScript validado no sandbox em RAM |
| `SCRIPT_READ` | Lê arquivo `.gd` do projeto (res://) |
| `SCRIPT_WRITE` | Escreve (cria ou sobrescreve) arquivo de script no projeto |
| `FORJAR_PROTOTIPO` | Forja protótipo de script no catálogo de prototypes |
| `PESQUISA` | Pesquisa no repositório (memorial/scripts) por tópicos e símbolos |

**Fluxo tool_calls:**
1. LLM retorna `tool_calls` na resposta
2. `tool_calls_received.emit(tool_calls, provider)` → CompanionToolBridge
3. CompanionToolBridge traduz para tags (língua franca)
4. CompanionTagRouter executa as tags

**Fallback de ferramentas degradadas:**
Se o modelo recusar ferramentas (não suporta function calling): `_remove_tools_and_retry()` — re-tenta UMA vez sem ferramentas na mesma rota antes de cair no fallback de provedor.

---

## 5. DEGRADAÇÃO GRACIOSA — GATE DE TOKENS

| Situação | Ação | Retry na mesma rota |
|----------|------|-------------------|
| 429 rate-limit de **entrada** (TPM — tokens por minuto) | Aguarda retry-after e re-tenta na mesma rota | ✅ até 2x |
| 429 rate-limit de **saída** (output tokens excedido) | Reduz `max_tokens` para metade (piso 256) e re-tenta | ✅ automático |
| Truncamento (finish_reason == "length" ou tag aberta no fim) | `_continuation_loop` — até 3 iterações, dobra max_tokens a cada passo (máx 4096) | ✅ automático |
| Timeout de rede | Fallback para próximo provedor | ✅ automático |

---

## 6. DECISÕES DE GATE — PROVEDOR ATIVO

O provedor ativo é determinado por `AIProviderConfig.get_active_provider()`. A cascata só entra em jogo quando o provedor ativo **falha**.

**Gate de provedor:** o provedor ativo é configurável pelo utilizador via UI de configuração. Se a chave de API não estiver configurada, o kernel pula esse provedor.

**Para adicionar novo provedor:**
1. Criar `*Config.gd` em `scripts/core/` (ex.: `OllamaConfig.gd`)
2. Adicionar case em `_get_api_key_for_provider()`
3. Adicionar case em `_send_openai_compatible()` ou novo método
4. Adicionar caso em `_attempt_fallback()` se quiser fallback
5. Testar com probe headless

---

## 7. ESTADO DE CADA PROVEDOR NESTE HOST

| Provedor | Configurado? | Na cascata ativa? | Observação |
|----------|------------|-------------------|-----------|
| DeepSeek | ? | ✅ | Padrão se chave configurada |
| Gemini | ? | ✅ | 2ª rota |
| Groq | ? | ✅ | 3ª rota |
| OpenCode | ? | ✅ | 4ª rota |
| OmniRoute | ? | ✅ | Última rota |
| Cerebras | ? | ❌ | Na cascata mas sem fallback definido |
| OpenRouter | ? | ❌ | Com cadeia interna mas fora da cascata |
| GitHub | ? | ❌ | Pay-per-use, fora da cascata |
| Ollama | N/A | ❌ | Offline neste host |

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_mente_mapa|o Mapa Mental]] (visão global das 5 camadas).
* Relaciona com [[subsistemas_cerebro_moc|o MOC dos Subsistemas]] (como o kernel alimenta cada subsistema).
* **Ação requerida:** alinhar o comentário do código (linha 69-72) com a cascata real (`_attempt_fallback`) — ou Cerebras entra na cascata ou o comentário muda.
