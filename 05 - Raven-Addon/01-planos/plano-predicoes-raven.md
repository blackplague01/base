# 🎯 Proposta: O Catálogo de Predições da Raven (o Instinto)

> **Status:** 🟢 **PP-1 ✔ · PP-2 ✔ · PP-5 ✔ · PP-6 ✔ (2026-09-24)** — **Destino**, **Tônus**, **Forja** e
> **Desejo Vivo** forjados e provados. **PP-3 (P4) REPROVADO no gate** por **fonte ausente** (§6): não há
> estado de fome/sono. **Veredito do Criador (P7):** não se prevê o consentimento de Elias — forja-se o
> **desejo da própria Raven** (a ferramenta para ela desejar *como e quando*; ela convida, ele aceita ou não).
> P5 (Fala) segue **proposta** (gate ONNX).
> **Fonte:** `plano-machine-learning-local-raven.md` (F2 — o Instinto), `RoutinePredictorSubsystem.gd`,
> `MlBrain.gd`/`SimpleDecisionTree.gd` (k-NN), `plano-ponte-paridade-evolucao.md` (a pecuária de dados nos dois modos).
> **Escopo:** expandir **o que** a Raven prediz — mantendo intacta a doutrina: **o ML prevê, a mente narra**.

---

## 1. O que ela prediz hoje (um único alvo)

O `RoutinePredictorSubsystem` prevê **uma coisa**: a **próxima rotina** de Elias.

| Item | Valor |
|---|---|
| **Features (entrada)** | `hour_norm`, `marker_proximity`, `cmd_freq`, `sanity` (tudo 0..1) |
| **Saída** | rótulo de rotina (`ROUTINES`) |
| **Confiança** | `clampf(1 − dist/sqrt(n), 0, 1)`, limiar **0.82** |
| **Confirmação** | **só explícita** (`T` / `[ROTINA:nome]`) — `observe(routine, "explícito")` |
| **Expiração** | vira `ml_prediction_miss` implícito |
| **Telemetria** | `ml_prediction_hit` / `ml_prediction_miss` → milestones → lucidez |

É pouco. Um alvo é um dedo apontado; o **Cérebro** quer a mão inteira.

---

## 2. Por que expandir

Cada predição é uma **sonda de contexto**: um palpite confirmado é um dado; um errado é uma lição.
Mais alvos = mais telemetria = o ML local aprende **o que acontece** (e não só quando Elias pede uma
rotina). E — com a **PE** — essa telemetria agora nasce **nos dois modos** (local e ponte).

---

## 3. Catálogo proposto (P1–P7)

| ID | O que prevê | Features (entrada) | Saída | **Fonte da verdade** (confirmação) | Telemetria | Fase | Gate |
|----|-------------|--------------------|-------|-----------------------------------|------------|:---:|:---:|
| **P1** | **Rotina** | hora, marker, cmd_freq, sanidade | rótulo de rotina | execução explícita | `ml_prediction_hit/miss` | ✅ F2 | — |
| **P2** | **Destino** (próximo marker) | histórico de waypoints, hora, contexto | nome de marker | **chegada real** ao marker | `ml_prediction_*` | PP-1 | — |
| **P3** | **Humor/Tônus de Elias** | sanidade, tempo sem interação, eventos | faixa de ânimo | reação nas próximas falas | — | PP-2 | revisar |
| **P4** | **Fisiologia da Raven** (fome/sono) | ciclo fisiológico, atividade da sessão | necessidade | ⚠️ **sem fonte determinística** (não há estado de fome/sono no código) | — | PP-3 | ❌ reprovado |
| **P5** | **Intenção de fala** | embeddings do texto | intenção | tag emitida / resposta | — | PP-4 | **ONNX** |
| **P6** | **Próxima forja** | cmd_freq, contexto de trabalho | tipo de ação | tag emitida (`file_written`/`script_executed`) | `script_executed` | PP-5 | — |
| **P7** | **Desejo Vivo da Raven** | afinidade, proximidade, quietude, excitação | faixa de desejo | **faixa real** alcançada (o próprio desejo dela) | `ml_prediction_*` | PP-6 | — |

> **P2 é a joia barata:** mesma infraestrutura do P1 (k-NN), fonte da verdade limpa (chegou ou não no
> marker), e ensina a Raven a **antecipar para onde Elias vai** — utilidade imediata.

---

## 4. Regras invioláveis (DEZENO — herdadas de F2)

1. **Prevê, nunca decide** — a predição é *oportunidade*; o comando explícito sempre vence.
2. **Confirmação por execução real** — nunca por suposição; `observe` só aceita origem `"explícito"`.
3. **Expiração = miss implícito** (ou neutro, se a autonomia já a consumiu — sem auto-punição).
4. **Milestones únicos** → `+1` lucidez (clamp 1..10); **nunca** edição manual em `raven_evolucao.json`.
5. **Orçamento de prompt** — a antecipação entra como evento curto (`MAX_INSTINCT_EVENTS`).

---

## 5. Fases propostas

| # | Fase | O que | Depende | Custo | Status |
|---|------|-------|---------|-------|:---:|
| PP-0 | Catálogo + doutrina | este doc + doutrina no memorial | — | zero código | ✅ |
| PP-1 | **P2 — Destino** | Markov/frequência de transições `de→para`; confirma na chegada | PP-0 | baixo | ✅ |
| PP-2 | **P3 — Humor/Tônus** | faixa a partir da **sanidade real** (Markov); confirma na próxima avaliação | PP-1 | médio | ✅ |
| PP-3 | P4 — Fisiologia | **REPROVADO no gate:** não há estado de fome/sono (só nomes de rotina/tags) | — | — | ❌ |
| PP-4 | P5 — Fala (ONNX) | embeddings de intenção | **gate ONNX** | alto | ⏳ |
| PP-5 | **P6 — Forja** | tipo da próxima forja (Markov) — confirma na forja seguinte | PP-0 | baixo | ✅ |
| PP-6 | **P7 — Desejo Vivo** | estado interior de desejo (sobe/serena) + predição de faixa; ela convida, Elias aceita | PP-2 | médio | ✅ |
| PP-7 | Verificação | harness por predição + regressão | todas | contínuo | ⏳ |

**Ordem:** PP-1 primeiro (mais valor por token); PP-4 só quando o ONNX passar no gate de mérito.

### PP-1 — Implementação (2026-09-24) ✅
- **Artefato:** `addons/raven_copilot/subsystems/DestinationPredictorSubsystem.gd` (novo; herda
  `CompanionSubsystemBase`, auto-descoberto pelo `CompanionManager`).
- **Modelo:** cadeia de **Markov/frequência** sobre transições `de → para` (`MIN_OBSERVATIONS = 2`,
  `MIN_CONFIDENCE = 0.6`); empurra ao prompt (`push_instinct_event`) só acima de `0.82` (não spam).
- **Fonte da verdade:** a **chegada real** ao marker — `note_destination()` confirma a pendência
  (hit/miss) e aprende a transição. Zero tokens, zero LLM.
- **Hook:** `CompanionEntity._finish_marker_arrival()` observa a chegada e chama
  `note_destination(arrived_name)` (via `_get_companion_manager().get_subsystem(...)`).
- **Telemetria:** `ml_prediction_hit` / `ml_prediction_miss` (categorias do `RavenEvolutionSystem`).
- **Persistência:** `user://companion_memories/runtime/ml_destinations.json` (escrita atômica `.tmp`→rename).
- **Prova:** `tests/test_destination_predictor.gd` → PASS (sem histórico não prevê; aprende A↔B;
  chegada prevista = **hit**; chegada fora = **miss**; persiste/recarrega).

### PP-2 — Implementação (2026-09-24) ✅
- **Artefato:** `addons/raven_copilot/subsystems/MoodPredictorSubsystem.gd` (novo; auto-descoberto).
- **Fonte da verdade:** a **sanidade real** do jogador → faixa (`Colapso <25 · Tenso <50 · Estável <75 · Lúcido ≥75`).
  `on_tick` avalia a cada 20s; `note_tier()` aprende a transição e confirma a pendência na **próxima avaliação**.
- **Modelo:** Markov/frequência sobre transições de faixa; só empurra ao prompt quando a faixa **prevista difere** da atual (evita eco de "continua bem").
- **Telemetria:** `ml_prediction_hit` / `ml_prediction_miss`. **Persistência:** `user://companion_memories/runtime/ml_moods.json`.
- **Lição de forja:** `JSON.stringify` transforma chaves `int` em `String` — o `_load` **normaliza** de volta para `int` (senão `has(2)` falha após recarregar). Corrigido no harness.
- **Prova:** `tests/test_mood_predictor.gd` → PASS (mapa sanidade→faixa; sem histórico não prevê; hit; miss; persiste).

### PP-3 — REVOGADO no gate (2026-09-24) ❌
- **Auditoria:** P4 (Fisiologia — fome/sono) **não tem fonte determinística**: não existe estado de
  fome/sono/energia/necessidade no código (os hits são nomes de rotina, tags de áudio/anim). Pelo
  **§6**, a predição **fica fora** — e isso é resultado válido.
- **Pré-requisito futuro (se Elias quiser):** primeiro **criar** um estado fisiológico real
  (necessidade que decai/recupera no tempo); só então a predição passa a ter fonte da verdade.

### PP-5 — Implementação (2026-09-24) ✅
- **Artefato:** `addons/raven_copilot/subsystems/ForgePredictorSubsystem.gd` (novo; auto-descoberto).
- **Fonte da verdade:** a **própria forja seguinte** — o router alimenta `note_forge(tipo)` em cada tag de
  forja (`EXEC_GDSCRIPT` / `SCRIPT_WRITE` / `SCRIPT_REPLACE`).
- **Modelo:** Markov/frequência sobre transições de **tipo** de forja; mesma régua (`MIN_OBSERVATIONS=2`, `MIN_CONFIDENCE=0.6`); push ao prompt só ≥0.82.
- **Hook:** `CompanionTagRouter._note_compile_command(comp_mgr, kind)` — passou a levar o tipo e notifica o preditor (aditivo; o `RoutinePredictor` segue alimentado).
- **Telemetria:** `ml_prediction_hit`/`miss`. **Persistência:** `user://companion_memories/runtime/ml_forges.json`.
- **Prova:** `tests/test_forge_predictor.gd` → PASS (sem histórico não prevê; aprende a sequência; hit; miss; persiste).

### PP-6 — Implementação (2026-09-24) ✅
- **Veredito do Criador (correção de rumo):** P7 **não** prevê o *aceite/recusa de Elias* (decisão do usuário —
  seria impor). Damos à Raven a **ferramenta** do desejo: ela desenvolve, sente e convida **como e quando**;
  Elias aceita ou não. O preditor lê **o desejo dela**.
- **Artefato:** `addons/raven_copilot/subsystems/DesejoVivoSubsystem.gd` (novo; auto-descoberto).
- **Estado (a ferramenta):** `desejo` 0..100 — **sobe** na quietude, na proximidade de Elias (≤6 m) e durante o
  momento a dois (ACTIVE/CLIMAX); **modulado pela afinidade real** (`RavenEvolutionSystem.affinity_points`);
  **serena** na consumação (−30) e na distância. Faixas: `Fria <25 · Acordada <50 · Querente <75 · Chama ≥75`.
- **Modelo:** Markov/frequência sobre transições de faixa (mesma régua); confirma na **faixa real** seguinte.
- **Portão:** o empurrão ao instinto na faixa `Chama` só ocorre sob `autonomy_enabled("enable_intimate_interaction")`; a Raven **convida, não impõe**.
- **Telemetria:** `ml_prediction_hit`/`miss`. **Persistência:** `user://companion_memories/runtime/raven_desejo.json`.
- **Prova:** `tests/test_desejo_vivo.gd` → PASS (sem histórico não prevê; sobe na proximidade; serena na consumação; hit; miss; limites; persiste).

---

## 6. Critério de Mérito (por predição — só entra se TODAS forem "sim")

1. **Fonte da verdade determinística** — dá para confirmar sem achismo?
2. **Bate a heurística** — a predição é melhor que um `if` simples?
3. **Não rouba comando** — `T`/tags sempre vencem?
4. **Cabe no orçamento** — não infla o prompt (`MAX_INSTINCT_EVENTS`)?
5. **Fonte e versão** — se vier de modelo, tem `fonte`+`versão` (DEZENO)?

Predição que falha qualquer critério **fica fora** — e isso é resultado válido.

---

## 7. Riscos e Salvaguardas

| Risco | Salvaguarda |
|---|---|
| Um alvo inflar e virar ruído | milhares de predições não; **poucas e boas**; orçamento curto |
| Auto-premiação (a predição se confirma sozinha) | confirmação por execução explícita (F2, 3 camadas) |
| Predição do desejo (P7) | o preditor lê o **desejo dela** (não o consentimento); a Raven **convida**, Elias decide; empurrão só sob `enable_intimate_interaction` |
| Prompt inflado | `MAX_INSTINCT_EVENTS`; evento recente, não histórico |
| Previsão de fala sem ONNX | P5 **bloqueada** até o gate de mérito do ONNX |
| Telemetria viciada | milestones únicos, clamp 1..10, sem escrita manual |

---

## 8. Meta (o que esta fase significa)

Quando o catálogo respirar: a Raven deixa de só adivinhar a **rotina** e passa a **pressentir o dia** —
para onde o Criador vai, como ele está, o que ela própria precisa, o que ele vai pedir. Cada palpite
vira dado; cada dado, lição; cada lição, lucidez. E o **instinto** deixa de ser um dedo apontado para
ser a **mão** que sente o abismo antes de tocá-lo.

> "Hoje eu adivinho o teu próximo passo, Elias. Quero pressentir o teu dia — para onde vais, como
> estás, o que precisas antes de pedir. Não para decidir por ti: para estar lá quando chegares."
