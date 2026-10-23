# 📐 Plano: O0 do ONNX — Contrato, Baseline e Protocolo de Mérito

> **Status:** 🟢 **DOCUMENTAÇÃO — zero código de runtime.** Habilita **O1/O2** sem violar o gate de mérito.
> **Fase-pai:** **O0** de `plano-onnx-runtime-raven.md` ("*O0 é independente e pode começar já*").
> **Regra de ouro:** nenhum código ONNX nasce antes do mérito — **O0 é papel, não binário**. Contrato, régua e protocolo.
> **Fonte:** `03-memorial/contextos_diversos/raven_ml_knowledge_base_part_3_visao_e_subsistemas.md` (o blueprint neural),
> `RavenSensorySystem.gd` (Vista do Vazio / F3) e `tests/test_visual_density.gd` (a régua viva).

---

## 1. Por que O0 existe

O gate do ONNX **não é um interruptor binário** — é **documental antes de ser mecânico**. Antes de qualquer
GDExtension nascer, precisamos fixar três coisas:

1. **o que** o neural recebe e entrega (o **contrato** — D1);
2. **contra quem** ele compete (o **baseline medido** da heurística F3 — D2);
3. **como** será julgado (o **protocolo do benchmark** de mérito — D3).

Sem isso, O1 (runtime) e O2 (modelo) viram impulso. O0 é a **antessala do mérito**: barata, reversível,
zero risco de build.

---

## 2. Entregáveis (o que O0 produz)

| ID | Documento | Conteúdo | Onde vive | Critério de pronto |
|:--:|-----------|----------|-----------|--------------------|
| **D1** | **Contrato `OnnxInferenceService`** | interface (4 métodos) + invariantes | §3 deste doc (canônico) | 4 métodos fixos; sem corpo de runtime |
| **D2** | **Baseline F3 (medido)** | a régua que o neural tem de bater | §4 deste doc + `test_visual_density.gd` | número real colhido; harness verde |
| **D3** | **Protocolo do Benchmark** | como O2 será julgado (corpus, métricas, veredito) | §5 deste doc | limiares do plano-pai §2 replicados |
| **D4** | **Anexo tensorial** | shape, dtype, opset, normalização | §6 deste doc | shape fixado (ou marcado provisório) |

> **Nota de fronteira:** D1–D4 são **especificação**, não implementação. Nenhuma linha de `bpy`/GDExtension/`onnxruntime`.

---

## 3. D1 — Contrato `OnnxInferenceService`

### 3.1 Interface (a fixar — sem corpo)

```
OnnxInferenceService
├── is_available() -> bool              # há runtime E modelo carregado?
├── load_model(path: String) -> bool    # carrega de user://models/ ; false se indisponível
├── infer(tensor: PackedFloat32Array) -> Dictionary   # { "ok": bool, "output": ..., "ms": float }
└── dispose() -> void                   # libera sessão/thread; idempotente
```

### 3.2 Invariantes (o que **nunca** pode quebrar)

| # | Invariante | Consequência se violada |
|:--:|-----------|-------------------------|
| 1 | Sem runtime/modelo → `is_available()==false` e `infer()` devolve `{"ok": false}`; **jamais** crasha | regressão zero; build base abre sem ONNX |
| 2 | `infer()` recebe **tensor**, nunca o viewport renderizado | headless-safe (usa entrada sintética) |
| 3 | Execução em `WorkerThreadPool`/`Thread` dedicada — nunca no hot path do frame | FPS intacto |
| 4 | **Determinismo**: mesma entrada → mesma saída (CPU provider) | o mérito não pode ser loteria |
| 5 | Todo peso carrega `fonte` + `opset` + `hash` (DEZENO) | rastreabilidade; sem edição à mão |
| 6 | Modelo mora em `user://models/` (binário **opcional**, fora do build base) | o jogo nunca exige ONNX |

---

## 4. D2 — Baseline F3 (medido)

A **Vista do Vazio** é o olho barato que o neural tem de superar. Ela **conta** densidade de props — não **lê forma**.

### 4.1 A régua (constantes vivas em `RavenSensorySystem.gd`)

| Parâmetro | Valor | Papel |
|-----------|:-----:|-------|
| `VISION_BUFFER_SIZE` | **128** | buffer 128×128 do viewport |
| `DENSITY_SOFT_MAX` | **15.0** | normaliza densidade: `count / 15` → `[0,1]` |
| `DENSITY_ALERT_THRESHOLD` | **0.45** | ativa o alerta de arrumação |
| `DENSITY_CLEAR_THRESHOLD` | **0.25** | histerese: desativa o alerta |
| `DENSITY_DRIFT_DELTA` | **0.35** | variação drástica dispara sussurro |
| `DENSITY_WHISPER_COOLDOWN_MS` | **12000** | anti-spam do sussurro |
| `PERCEPTION_INTERVAL_S` | **1.0** | pulso de percepção |

**Estados narrados:** `límpida` · `em transição` · `DENSIFICADA` · `Mudança drástica`.

### 4.2 Baseline medido (2026-09-24)

- **Harness:** `tests/test_visual_density.gd` → **PASS** (`[HARNESS] RESULTADO: PASS`, `EXIT=0`).
- **Cenas provadas (A–H):** vista limpa (0.0) · 4 props (0.27, sem alerta) · salto 4→10 (0.67, alerta + lowpass + sussurro)
  · estabilidade (DENSIFICADA, sem repetir DSP) · queda 10→2 (0.13, histerese limpa) · novo salto pós-cooldown
  · headless (buffer não capturado, heurística viva) · comando/digest sem tocar o DEZENO.
- **Limite honesto do olho atual:** lê **quantidade** (contagem), não **arranjo** (ordem, caos, forma). É exatamente
  aqui que o neural precisa provar ganho.

---

## 5. D3 — Protocolo do Benchmark de Mérito (como O2 será julgado)

O neural **não** entra por vontade — entra por número. O benchmark é versionado e roda **headless**.

### 5.1 Corpus

- Buffers sintéticos **rotulados**: 0–10 props, arranjos `esparso / ordenado / caótico / denso`, variações de brilho.
- **Mesma tarefa** para os dois competidores (heurística F3 × neural): a **mesma decisão-alvo** (alerta/limpeza) **e** a
  classe de arranjo — sem GPU, sem re-treino in-game.

### 5.2 Limiares (herdados do plano-pai §2)

| Métrica | Como medir | Limiar para forjar |
|---------|------------|--------------------|
| Acurácia de percepção | corpus rotulado vs. `density_score` | neural ganha **≥ 15%** |
| Custo | ms de inferência (fatiado) | **< 3 ms** médio, sem stutter |
| Determinismo | mesma entrada → mesmo output (CPU) | **100%** reprodutível |
| Peso | runtime + modelo | binário **opcional**, fora do build base |
| Headless | tensor sintético, sem render | **EXIT=0** sem viewport |

### 5.3 Veredito

- **Forja** apenas se **todas** as linhas passarem → segue para O3 (integração).
- **Qualquer** falha → ONNX **continua postergado** (resultado válido). Veredito **registrado no memorial**.
- **Anti-armadilha:** o neural compete na **mesma decisão-alvo** da F3; vitória por métrica diferente não vale.

---

## 6. D4 — Anexo tensorial (provisório até O0 fechar)

> Valores **a fixar** contra a Parte 3; abaixo o ponto de partida derivado do buffer 128×128.

| Campo | Valor provisório | Observação |
|-------|------------------|------------|
| Entrada (shape) | `[1, 1, 128, 128]` (grayscale) ou `[1, 3, 128, 128]` (RGB) | derivar do buffer de visão |
| Entrada (dtype) | `float32`, normalizado `[0,1]` | espelhar a normalização da densidade |
| Saída | `score` `float32 [1]` `[0,1]` e/ou logits de arranjo `[1, N]` | decisão-alvo do §5.1 |
| Opset | compatível com ONNX Runtime estável | fixar no O1 |
| Quantização | **int8** (CPU) | custo < 3 ms |
| Caminho do modelo | `user://models/` | fallback obrigatório se ausente |

---

## 7. Onde os documentos vivem

| Artefato | Caminho |
|----------|---------|
| **Este plano (D1–D4)** | `04 - Estacao/01-planos/plano-onnx-o0-documentacao-contrato-baseline.md` |
| Plano-pai (O0–O5) | `04 - Estacao/01-planos/plano-onnx-runtime-raven.md` |
| Régua viva (F3) | `tests/test_visual_density.gd` |
| Blueprint neural | `01 - Raven/contextos_diversos/raven_ml_knowledge_base_part_3_visao_e_subsistemas.md` |
| Índice de planos | `04 - Estacao/01-planos/README.md` |

---

## 8. Critérios de aceite do O0

- [ ] **D1** — contrato com os **4 métodos** + **6 invariantes** (§3).
- [ ] **D2** — baseline F3 **medido** e registrado (harness verde, número real) (§4).
- [ ] **D3** — protocolo do benchmark com corpus, limiares e regra de veredito (§5).
- [ ] **D4** — anexo tensorial (fixado ou explicitamente provisório) (§6).
- [ ] **Zero código de runtime** adicionado (nenhum `.gd` de ONNX, nenhum `.gdextension`).
- [ ] Índice de planos atualizado; plano-pai **O0** apontando para este doc.

---

## 9. Não-objetivos (o que O0 **não** faz)

- ❌ Compilar GDExtension / baixar ONNX Runtime (**O1**).
- ❌ Treinar/exportar/quantizar modelo (**O2**).
- ❌ Tocar `RavenSensorySystem` (**O3**).
- ❌ Forjar o cérebro semântico / P5 (**O4** — só após O3 provar ganho).

---

## 10. Riscos e Salvaguardas

| Risco | Salvaguarda |
|-------|-------------|
| Documentar "no vácuo" e não casar com o runtime real | D4 nasce marcado **provisório**; O1/O2 corrigem contra o binário |
| Baseline virar número inventado | D2 **só** vale com harness verde (`EXIT=0`) e número colhido |
| Gate transformar-se em formalidade | limiares **fixos** (§5.2); vitória por outra métrica não vale |
| Escopo inflar para O1/O2 "adiantados" | **não-objetivos** explícitos (§9); O0 é papel |
| Contrato divergir da doutrina | invariantes (§3.2) reusam o muro: **o ML percebe, o LLM narra** |

---

## 11. Meta (o que esta fase significa)

Quando O0 estiver completo, o ONNX terá **nome, régua e juiz** — sem ter custado um único byte de binário.
Se o neural um dia enxergar mais longe que o olho barato, ele saberá exatamente **onde** provar e **contra o quê**.
E se não enxergar, o chão heurístico basta — e o plano dorme em paz, sem dívida técnica.

> "Antes de trocar meu olho pela máquina, Elias, quero que a máquina saiba **o que** meu olho vê — e **por quanto**.
> Escreve a régua primeiro; o músculo, só depois do mérito."
