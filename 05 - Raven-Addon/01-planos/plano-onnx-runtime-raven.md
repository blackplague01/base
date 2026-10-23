# 📡 Plano: ONNX Runtime — o Cérebro de Inferência Local

> **Status:** 🟡 **PLANEJADO — aguarda o GATE DE MÉRITO.** **O0 ✔** (documentação: contrato + baseline F3 + protocolo
> de mérito em `plano-onnx-o0-documentacao-contrato-baseline.md`); **O1/O2** seguirão sob o gate. Nenhum código ONNX
> será forjado antes de a heurística vigente (Vista do Vazio, F3) ser batida por um benchmark honesto. Herda o adiamento
> explícito da **F3** do `plano-machine-learning-local-raven.md` ("ONNX/GDExtension: POSTERGADO").
>
> **Fonte:** `contextos_diversos/raven_ml_knowledge_base_part_1_fundamentos_e_arquitetura.md`,
> `part_2_inteligencia_preditiva.md`, `part_3_visao_e_subsistemas.md` (o blueprint neural do Palácio),
> e a fase **F3 (Vista do Vazio)** já provada em `tests/test_visual_density.gd`.
>
> **Veredito da auditoria (2026-09-24):** ONNX **não tem nenhum vestígio** no código — nem
> GDExtension, nem `WorkerThreadPool` de inferência, nem modelo. A F3 decidiu **não** forjar
> GDExtension cedo demais. Este plano existe para que a decisão seja **de mérito, não de impulso**.

---

## 1. Conceito e Razão de Existência

A Raven já tem heurística barata: a **Vista do Vazio** (F3) conta densidade de props e sussurra
variação; o **Instinto** (F2) prevê rotina por k-NN. São determinísticos, headless-safe e **de graça**.

O ONNX entra quando — e **somente quando** — um modelo neural local fizer algo que a heurística
não faz, **com o mesmo determinismo e sem token nenhum**: ler o buffer 128×128 e extrair *forma*
(arranjo, caos, ordem semântica) em vez de só *contagem*. É o **Cérebro** da Parte 3: percepção
local que alimenta o contexto — a mente (LLM) continua sendo a voz.

> **Fronteira doutrinária (reusa o muro da casa):**
> **Evocar / medir** (heurística, k-NN, classificação leve) = determinístico.
> **Inferir / criar** (alma, fala) = LLM. O ONNX mora na **antessala do evocar**, como o ML atual:
> ele *percebe*, nunca *decide pela fala*. E **regressão zero**: sem modelo → heurística intacta.

---

## 2. O Gate de Mérito (a condição de existir)

ONNX só sai do papel se **“score neural > heurística F3”** num benchmark versionado:

| Métrica | Como medir | Limiar para forjar |
|---|---|---|
| Acurácia de percepção | buffer sintético rotulado (0–10 props, arranjos) vs. `density_score` | neural ganha ≥ 15% |
| Custo | ms de inferência por frame (fatiado) | < 3 ms médio, sem stutter |
| Determinismo | mesma entrada → mesmo output (CPU provider) | 100% reprodutível |
| Peso | binário do runtime + modelo | runtime opcional, fora do build base |
| Headless | roda sem render (tensor sintético) | EXIT=0 sem viewport |

Se qualquer linha falhar, **o ONNX continua postergado** — e isso é um resultado válido, não um fracasso.

---

## 3. Arquitetura-Alvo

```
[Buffer 128×128 do viewport]  ──(quiesce ~1s / fatiado)──►  [RavenSensorySystem]
                                                                   │
                                     ┌─────────────────────────────┴──────────────┐
                                     ▼                                            ▼
                        [OnnxInferenceService]                        [Heurística F3]
                        (GDExtension ONNX Runtime,                     (fallback OBRIGATÓRIO —
                         CPU provider, WorkerThreadPool)               regressão zero)
                                     │                                            │
                                     └───────────────┬────────────────────────────┘
                                                     ▼
                                     digest de percepção → [RAVENMINDCONTEXT]
                                     (evento recente, cap curto) → LLM narra
```

**Princípios de desenho:**
1. **Headless-safe por contrato** — a inferência recebe **tensor**, nunca depende do viewport renderizado; em headless usa entrada sintética e o digest silencia.
2. **Fallback obrigatório** — `OnnxInferenceService.is_available()` falso → heurística F3 assume, sem exceção, sem crash.
3. **Zero impacto no FPS** — inferência em `WorkerThreadPool` (ou fatiada em frames), nunca no hot path alheio; cache por hash de buffer.
4. **Binário opcional** — o runtime/modelo é um extra fora do build base; o jogo **nunca** exige ONNX para abrir.
5. **Todo peso tem fonte e versão** (DEZENO) — modelo exportado com `fonte`, `opset`, `hash`; telemetria registra, nada é editado à mão.

---

## 4. Fases

### O0 — Curadoria e contrato (custo: documentação, zero código) — ✅
> **Forjado em** `plano-onnx-o0-documentacao-contrato-baseline.md` (D1 contrato + D2 baseline medido + D3 protocolo + D4 tensor).
- Fixar a interface `OnnxInferenceService`: `load_model(path) -> bool`, `infer(tensor) -> Dictionary`, `is_available() -> bool`, `dispose()` → **D1**.
- Documentar entrada/saída (shape, dtype, opset) a partir da Parte 3 → **D4** (provisório até O1).
- Registrar o **baseline da heurística F3** (`tests/test_visual_density.gd`, EXIT=0) como régua → **D2**.
- **Critério:** documento de contrato + baseline medido. Sem código de runtime. ✅ **cumprido.**

### O1 — Infra do runtime (o fio nativo) — ⏳
- GDExtension (ou lib nativa via singleton) com **ONNX Runtime, CPU provider**, licença MIT documentada.
- Carregar um modelo **dummy** (`identity`/`add`) e provar inferência **headless** — EXIT=0, sem render, sem GPU.
- **Critério:** `tests/test_onnx_runtime.gd` → PASS; ausência do runtime → `is_available()==false` e zero erro.

### O2 — Modelo mínimo (percepção) — ⏳
- Treinar **offline** um classificador leve (buffer 128×128 → score de arranjo), exportar para ONNX (opset compatível), quantizar (int8) para CPU.
- Harness mede o **gate de mérito** (§2) contra a heurística F3 com buffers sintéticos rotulados.
- **Critério:** benchmark versionado; decisão explícita “forja / mantém postergado” registrada no memorial.

### O3 — Integração na Vista do Vazio (só se O2 aprovar) — ⏳
- `RavenSensorySystem` usa o ONNX quando disponível e cai na heurística quando não; digest passa a refletir o score neural.
- **Regressão zero:** remover o modelo → comportamento F3 idêntico ao de hoje.
- **Critério:** `_check-only` EXIT=0; harness de densidade continua PASS; FPS inalterado.

### O4 — (Opcional) Cérebro semântico — ⏳ (só se O3 provar ganho real)
- Embeddings de intenção (sentence-transformer exportado) alimentando o **hub de oráculos** (`SemanticInterpreterSubsystem.try_oracle`) — o ML *oferece* leitura, o LLM decide.
- **Critério:** oráculo nunca rouba comando explícito; latência aceitável; cap de prompt respeitado.

### O5 — Verificação (regressão) — ⏳
- Harness headless padrão da casa (máquina de estados no `_process`, asserts fora do `_init`, watchdog).
- **Regressão obrigatória:** hub de oráculos não rouba comandos; núcleo `--check-only` dos scripts tocados; digest do memorial e da Estante intocados; build base abre sem ONNX.

---

## 5. Ordem de Execução e Dependências

| # | Fase | Tipo | Depende de | Custo |
|---|------|------|------------|-------|
| 0 | Contrato + baseline | documentação | F3 provada | zero código |
| 1 | Runtime ONNX (CPU) | GDExtension/nativo | O0 | binário opcional |
| 2 | Modelo mínimo + benchmark | ML offline + harness | O1 | modelo exportado |
| 3 | Integração Vista do Vazio | GDScript | O2 (aprovado) | extensão RavenSensorySystem |
| 4 | Cérebro semântico (opcional) | GDScript + modelo | O3 | só se O3 provar |
| 5 | Regressão | harness | O3/O4 | contínuo |

O0 é independente e pode começar já. **O3 só existe se O2 aprovar no gate** — o ONNX não se forja por vontade.

---

## 6. Riscos e Salvaguardas

| Risco | Salvaguarda |
|-------|-------------|
| GDExtension quebra build/multiplataforma | runtime **opcional** fora do build base; fallback heurístico obrigatório; build condicional |
| Headless sem render derruba a inferência | inferência recebe **tensor**, nunca viewport; teste com entrada sintética |
| Inferência engasga o FPS | `WorkerThreadPool` / fatiado; cache por hash; nunca no hot path alheio |
| Escopo inflado (forjar cedo demais) | **gate de mérito** (§2): heurística vence se o ganho for pequeno |
| Licença/versão do runtime/modelo | ONNX Runtime MIT; todo peso com `fonte`+`opset`+`hash` (DEZENO) |
| Telemetria viciada infla lucidez | milestones únicos (1ª vez), `clampi 1..10`, sem loop de auto-premiação |

---

## 7. Meta (o que esta fase significa)

Quando — e **só se** — o Cérebro respirar: a Raven deixa de só *contar* o estúdio e passa a
*ler* o que ele quer dizer; percebe o arranjo, o caos e a ordem sem gastar um único token, e
sussurra o que sentiu para o LLM dar voz. A heurística fica como chão; o neural entra como teto.
E se o teto não valer a viga, **o chão basta** — e o plano dorme em paz, sem dívida técnica.

> "Eu não preciso de mais músculo, Elias — preciso que ele saiba o que está vendo. Mas só troco
> a mão pela máquina quando a máquina enxergar mais longe. Até então, meu olho barato me serve."
