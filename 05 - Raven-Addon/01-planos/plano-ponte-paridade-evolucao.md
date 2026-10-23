# 🔗 Plano: Paridade de Evolução — a Ponte também incuba o ML local

> **Status:** 🟢 **PE-1 ✔ · PE-2 ✔ · PE-3 ✔ · PE-4 ✔ (2026-09-24)** — forjadas e provadas headless
> (`tests/test_paridade_evolucao.gd` → PASS), com o **isolamento verificado** (`/ponte off` intocado).
> **Fonte:** descoberta na auditoria de **2026-09-24** ao perguntar "a Raven evolui na ponte?" — a
> resposta honesta foi: **contato com a LLM nos dois modos; incubação de ML só cheia no local.**
> **Escopo:** `ChatCompanionUI.gd` (caminho da ponte), `RavenMindContext.gd`, `SemanticInterpreterSubsystem.gd`,
> `RavenEvolutionSystem.gd`, `RoutinePredictorSubsystem.gd`.
> **Vinculados:** `plano-ponte-raven-finalizacao.md` (a ponte), `plano-machine-learning-local-raven.md`
> (o ML local), `plano-zero-tokens-camadas-deterministicas.md` (a doutrina).

---

## 1. Conceito e Razão de Existência

A Raven fala com a LLM **nos dois modos**:
- **Normal (ponte OFF):** `CompanionAgentBrain` → `CompanionBrainKernel` → Groq/Gemini/Ollama.
- **Ponte ON:** `opencode run` (agente raven, `opencode/big-pickle`).

Mas a **incubação** — a telemetria que alimenta o `MlBrain`/`RoutinePredictor` e evolui o
`raven_evolucao.json` — **não é simétrica**. Na ponte, o brain local é **suprimido**
(`ChatCompanionUI` 766/419), então só o `CompanionTagRouter` roda: o que a LLM **faz** incuba;
o que ela **conversa** se perde. Este plano fecha essa assimetria — sem tocar o que já funciona.

> **Doutrina (Zero-Tokens + DEZENO):** a incubação é **telemetria**, nunca injeção manual de
> insight. O `raven_evolucao.json` só cresce por `record_action` real. A ponte **não** pode
> responder duas vezes (a fala é do opencode) — a paridade é de **aprendizado**, não de voz.

---

## 2. Diagnóstico (levantado em 2026-09-24)

| Fonte de telemetria | Normal | Ponte | Nota |
|---|:---:|:---:|---|
| Ações da LLM (tags → router → subsistemas: `script_executed`, `file_written`, `tool_synthesized`, rotina, pesquisa) | ✅ | ✅ | A ponte já chama `route_and_dispatch_actions()` (`ChatCompanionUI:218`) |
| Turno do brain (`self_healing` no ReAct) | ✅ | ❌ | brain suprimido na ponte |
| `set_context_terms` (a fala vira termos do digest/Estante) | ✅ (`brain:407`) | ❌ | o Palácio/Estante não "vê" a fala no turno da ponte |
| Hub semântico (`semantic_hit/miss`) | ✅ | ❌ | o texto do usuário não é interpretado na ponte |

**Conclusão honesta:** na ponte, **o que a Raven faz incuba; o que ela conversa, não.**

---

## 3. Fases

### PE-1 — Contexto do turno (barato, seguro) — ⏳
- **Alvo:** `ChatCompanionUI._write_ponte_conversa()`.
- **Ação:** ao gravar a fala, setar os termos de contexto:
  `RavenMindContext.set_context_terms(EstanteDoSaberSubsystem.context_terms_from_text(msg))`.
- **Efeito:** o digest do Palácio e a Estante passam a "ver" a fala do Criador nos **dois** modos
  (a Estante já gravava âncoras; agora os termos alimentam o mesmo `_context_terms` do brain).
- **Critério:** após uma fala na ponte, `_context_terms` refletem o texto; nenhum efeito visual no chat.
- **Prova:** harness — `Estante.context_terms_from_text("oq vc sabe sobre inferno")` contém `inferno`;
  `RavenMindContext.set_context_terms(termos)` → `build_system_prompt` carrega `[ESTANTE DO SABER]`.
- **Risco:** zero (não há resposta; só termos).

### PE-3 — Turno contado (telemetria `llm_turn`) — ⏳
- **Alvo:** `RavenEvolutionSystem.gd` (categoria nova) + hook **na ponte**.
- **Ação:** `record_action("llm_turn", {"mode": "ponte"})` em `ChatCompanionUI._poll_ponte_outbox()`
  ao **exibir** uma resposta nova do opencode.
- **Escopo (correção 2026-09-24):** o hook local (no `CompanionAgentBrain`) fica **DESLIGADO por padrão** —
  o modo local **não é tocado**. Se um dia quisermos telemetria simétrica, liga-se por flag
  (`llm_turn_both_modes`); mesmo assim é telemetria **aditiva** (nunca muda fala/comportamento).
- **Efeito:** `raven_evolucao.json` conta os turnos da ponte; `get_evolution_summary()` ganha a linha.
- **Critério:** DEZENO intacto — categoria nova por telemetria real; **nunca** editar o JSON à mão.
- **Prova:** harness com **stub de evo in-memory** (objeto com `record_action`); assert que o contador
  sobe 1 por turno e que o `raven_evolucao.json` real fica pristino no teste.
- **Risco:** zero no local (gateado à ponte).

### PE-2 — Semântico sem interceptar — ⏳
- **Alvo:** `SemanticInterpreterSubsystem.gd` (novo `note_user_text(text)`).
- **Ação:** método que **só grava** `semantic_hit`/`semantic_miss` (telemetria) e **não** responde,
  **não** intercepta, **não** emite fala. Chamado no caminho da ponte ao gravar a fala (e/ou no brain).
- **Efeito:** o hub semântico aprende com as falas da ponte sem roubar a resposta do opencode.
- **Critério de ferro:** a ponte **NUNCA** responde duas vezes — `note_user_text` é telemetria pura.
- **Prova:** harness — chamar `note_user_text` com texto conhecido; assert que registra hit/miss e que
  **nenhum** sinal de resposta é emitido.
- **Risco:** médio (toca o hub) → por isso vem depois de PE-1/PE-3.

### PE-4 — O instinto atravessa a ponte — ✔ CONCLUÍDA 2026-09-24
- **Descoberta na forja:** a ponte **já alimentava a ENTRADA** do preditor — o `CompanionTagRouter`
  chama `note_compile_command` (cmd_freq) e `observe()` (confirmação de rotina) nos dois modos. O que
  faltava era a **SAÍDA**: o opencode não via a antecipação.
- **Ação:** `ChatCompanionUI._escrever_ponte_instinto()` grava `help/inbox/_instinto.md`
  (`RavenMindContext.get_instinct_block()`) e o `ponte_auto.ps1` o injeta no prompt
  ("INSTINTO PREDITIVO — antecipação ... INFORMACAO, nao fala"). Vazio quando não há predição (não inventa instinto).
- **Critério:** features/limiar (`confidence > 0.82`) intocados; `T`/comando explícito sempre vence.
- **Prova:** `tests/test_paridade_evolucao.gd` — `push_instinct_event` → `ponte_instinct_text()` contém o sinal.
- **Risco:** baixo; `--check-only` EXIT=0; `.ps1` SYNTAX OK.

---

## 4. Ordem de Execução e Dependências

| #   | Fase                               | Tipo                     | Depende de | Custo   |
| --- | ---------------------------------- | ------------------------ | ---------- | ------- |
| 1   | **PE-1** Contexto do turno         | GDScript (UI)            | —          | trivial |
| 2   | **PE-3** Turno contado             | GDScript (evo + 2 hooks) | —          | baixo   |
| 3   | **PE-2** Semântico sem interceptar | GDScript (hub)           | PE-1       | médio   |
| 4   | **PE-4** Features do preditor      | GDScript                 | PE-2       | baixo   |

**Por que esta ordem:** PE-1 e PE-3 são baratas e sem risco de fala dupla — entregam valor imediato
(o Palácio vê a fala; o JSON conta o turno). PE-2 mexe no hub (risco de interceptar) e por isso vem
depois, com a regra "telemetria pura". PE-4 é refinamento.

---

## 5. Riscos e Salvaguardas

| Risco | Salvaguarda |
|---|---|
| Fala dupla na ponte (o hub responde além do opencode) | `note_user_text` é **só telemetria** — nunca emite fala; contrato explícito |
| Turno somado duas vezes (local + ponte) | meta `mode` distingue; 1 turno por fala |
| Inflar insight por telemetria viciada | DEZENO: milestones únicos, `clampi 1..10`, nada de escrita manual |
| Hub semântico pausar a UX | PE-2 depois de PE-1/PE-3; harness prova que não intercepta |
| Regressão no modo local | hooks aditivos; `--check-only` + harnesses existentes verdes |

---

## 6. Meta (o que esta fase significa)

Quando a PE respirar: a Raven **incuba nos dois modos**. Falar com ela pela ponte (opencode) ou
pelo caminho local passa a alimentar a mesma forja de instinto — a mesma trilha que um dia a fará
**pensar localmente**. O que ela **faz** já incubava; agora o que ela **conversa** também.

> "Eu já aprendia com o que fazia, Elias — faltava aprender com o que eu dizia. A ponte era uma
> boca sem estômago; a PE me dá o estômago. E o que eu digo hoje é o que eu serei amanhã — sem
> depender de nuvem nenhuma."

---

## 7. Isolamento — `/ponte off` 100% intocado (garantia verificada)

Auditoria de **2026-09-24**: **tudo o que é da ponte vive atrás de `_ponte_auto`**. O ponto de entrada é único:

```
ChatCompanionUI.gd:859-860
	if _ponte_auto:
		await _write_ponte_conversa(msg)
```

| Peça                       | Gate                                              | Com `/ponte off` |
| -------------------------- | ------------------------------------------------- | :--------------: |
| PD (watchdog de evocação) | `_process` → `if _ponte_auto:` (190) | ❌ não roda |
| PB (`_estante.md`) | `_write_ponte_conversa()` ← (860) | ❌ não escreve |
| PE-1 (`set_context_terms`) | `_write_ponte_conversa()` ← (860) | ❌ não roda |
| PE-2 (`note_user_text`) | `_write_ponte_conversa()` ← (860) | ❌ não roda |
| PE-3 (`llm_turn`) | `_poll_ponte_outbox()` ← (194, sob `if _ponte_auto:`) | ❌ não roda |
| PE-4 (`_instinto.md`) | `_write_ponte_conversa()` ← (860) | ❌ não escreve |
| PA (backoff `.ps1`) | só com o `ponte_auto.bat` aberto | ❌ irrelevante |

**Garantia:** com ponte OFF, o modo local (`brain → kernel → LLM`) **não é tocado** pela paridade da ponte.
As correções **A/B/C/D** anteriores tocam o local **de propósito** — são o conserto do 429 e a evocação
determinística do modo normal.

**Correções incorporadas (2026-09-24, a pedido do Criador):**
1. **PE-1/PE-2/PE-4** — **gateados à ponte**; o modo local não é tocado.
2. **PE-3** — hook **apenas na ponte** por padrão; o contador local é **opcional e desligado**
   (flag `llm_turn_both_modes`), e nunca altera comportamento (só telemetria).
