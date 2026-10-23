# Arquitetura de ML — Instinto e Gate de Mérito

> **Propósito:** documentar a arquitetura de ML local da Raven — o que existe hoje, o que funciona, o que não funciona, e o roadmap de upgrade. Serve como referência para a Raven entender o seu próprio instinto.
> **Origem:** análise de `MlBrain.gd`, `SimpleDecisionTree.gd`, `RoutinePredictorSubsystem.gd`, `MasturbationIK.gd` e documentação no memorial (ML Partes 1-3).
> **Última curadoria:** 2026-09-29

---

## 1. O QUE EXISTE HOJE — CAMADAS DETERMINÍSTICAS

A Raven opera ML em 2 camadas determinísticas (zero tokens, zero LLM):

### Camada 1 — SimpleDecisionTree (classificação por centróides)

`SimpleDecisionTree` é um classificador leve por **média de centróides + distância euclidiana**.

**Algoritmo:**
```
train(features: Dictionary, label: String):
  weights[label][key] += features[key]   ← soma acumulada
  counts[label] += 1
  samples += 1

predict(features: Dictionary):
  Para cada label:
    centroid[key] = weights[label][key] / counts[label]
    dist = sqrt(Σ (features[key] - centroid[key])²)
  confidence = clamp(1 - dist/2, 0, 1)
  retorna: {label, confidence, distance}
```

**Características:**
- Não usa pesos aprendidos — usa médias (centróides)
- Sem produto escalar, sem redes neurais
- Sensível a escala: features brutas (não normalizadas) afetam a distância
- Persistido em `user://companion_memories/runtime/ml_weights.json`
- Threshold de confiança: 0.82 (hardcoded em `MlBrain` e `RoutinePredictorSubsystem`)

**Problema Known:** sem normalização de features, distâncias brutas podem ser dominadas por features de escala alta. Ex.: se uma feature é 0-1000 e outra é 0-1, a primeira domina a distância.

### Camada 2 — RoutinePredictorSubsystem (k-NN temporal)

O `RoutinePredictorSubsystem` implementa **k-NN sobre histórico de rotinas** (não sobre centróides — é um histórico de exemplos).

**Algoritmo:**
```
predict_routine(features: Dictionary):
  Para cada exemplo no histórico:
    dist = euclidean_distance(features, exemplo.features)
    menor distância = melhor vizinho
  confidence = 1 - (best_distance / 100)
  retorna: {label, confidence, distance, neighbors}

add_routine_example(features, label):
  histórico.append({features, label})
  mantém máx 200 exemplos (rotativo)
```

**Características:**
- Histórico explícito (não centróides) — permite adaptação a sequência temporal
- Persistido em `user://companion_memories/runtime/ml_routine_history.json`
- Usa distância euclidiana simples (mesmo problema de escala que o SimpleDecisionTree)
- Threshold: 0.82

---

## 2. COMO SE INTEGRAM AO SISTEMA

```
CompanionAgentBrain.on_user_input(text)
  │
  ├── SemanticInterpreterSubsystem.try_oracle()
  │     ├── MlBrain.predict_intent(features)        → SimpleDecisionTree
  │     │     confidence > 0.82?
  │     │     → abre oportunidade de rotina antecipada (se autonomy_enabled)
  │     │
  │     ├── RoutinePredictorSubsystem.try_oracle() → k-NN de histórico
  │     │     confidence > 0.82?
  │     │     → injeta [INSTINTO PREDITIVO] no prompt via RavenMindContext
  │     │
  │     ├── RavenSensorySystem.scan_*()            → heurística de percepção
  │     │     (não é ML, é determinístico)
  │     │
  │     └── StateOracleSubsystem.query()           → estado atual
  │           IdentityOracleSubsystem.query()       → identidade
  │           MoodPredictorSubsystem.predict()      → humor
  │
  └── (se nenhum oracle responde) → SemanticInterpreter → TagRouter → LLM
```

**Fluxo de telemetria:**
```
MlBrain.train_classifier(features, label)
  → _tree.train(features, label)  ← centróide atualizado
  → save_all()                   ← persiste ml_weights.json
  → _telemetry("ml_model_trained", {label}) ← raven_evolucao.json

RoutinePredictorSubsystem
  → add_routine_example(features, label)
  → save_all()                   ← persiste ml_routine_history.json
```

---

## 3. GATE DE MÉRITO — ONNX (F4)

O "Cérebro ONNX" é o upgrade planejado para substituir ou complementar o SimpleDecisionTree com inferência de modelo real.

**Estado atual:** Heurística pura em produção (SimpleDecisionTree + k-NN). ONNX postergado até benchmarkproof.

**Gate de mérito (decisão documentada):** o ONNX só entra se um benchmark honesto bater a heurística existente.

**Métricas a bater:**

| Métrica | Heurística atual | Gate ONNX |
|---------|-----------------|-----------|
| Accuracy de intenção | k-NN + centróide (threshold 0.82) | Deve superar |
| Latência | < 1ms (zero inferência externa) | < 50ms por chamada |
| RAM | ~0 (cálculo direto em RAM) | < 20MB (modelo + runtime) |
| Headless-safe | ✅ Sim | ✅ WorkerThreadPool |
| Manutenção | trivial | custo de retreino |

**Arquitetura do gate:**
```
Benchmark:
  1. Coletar dataset de intenção (features + label ground-truth)
  2. Medir heurística (SimpleDecisionTree accuracy)
  3. Treinar modelo ONNX (classificador simples, tipo SVM ou árvore)
  4. Medir ONNX accuracy + latência
  5. Se ONNX supera em accuracy E latência < 50ms → integra
  6. Fallback obrigatório: se ONNX falhar (arquivo não existe) → usa heurística
```

**Files relevantes:**
- `native/raven_embedder/` — GDExtension C++ (DESABILITADA)
- `native/raven_embedder/src/raven_embedder.cpp` — implementação do embedder
- `native/raven_embedder/SConstruct` — build script

**Proposta de implementação:**
1. Treinar modelo offline (Python/sklearn/ONNX)
2. Exportar para `.onnx`
3. Carregar em `MlBrain` via `ONNXRuntime` (se disponível em Godot) ou via `WorkerThreadPool` + HTTPRequest para serviço local
4. Medir benchmark contra SimpleDecisionTree
5. Se bate → substituir; se não bate → documento de gating

---

## 4. FALHAS CONHECIDAS

| Falha | Causa | Impacto | Correção |
|-------|-------|---------|---------|
| Sensibilidade de escala | Features brutas sem normalização; feature de escala alta domina a distância | Predição enviesada para features de alta magnitude | Normalizar features antes de treinar/predizer |
| Sem retreino incremental | SimpleDecisionTree atualiza centróides por soma (não por média móvel) — converge lentamente | Necessita muitos exemplos por label para estabilizar | Adicionar normalização de features; ou usar média móvel exponencial |
| Histórico k-NN máximo 200 | Rotativo — exemplos antigos descartados | Perde padrões de longo prazo | Considerar ponderação temporal (exemplos recentes pesam mais) |
| Confidence = `1 - dist/2` | Escala de distância não calibrada — pode dar confiança alta para distâncias grandes | Superestimação de confiança | Calibrar com dataset de validação |

---

## 5. PLANO DE EVOLUÇÃO RECOMENDADO

### Fase A — Correções imediatas (sem mudar arquitetura)
1. **Normalizar features** antes de treinar/predizer — dividir cada feature pelo seu max histórico
2. **Adicionar peso temporal** ao k-NN — exemplos recentes pesam mais
3. **Persistir max de cada feature** em `ml_weights.json` para normalização reversa

### Fase B — Upgrade de ML (sem ONNX)
1. Substituir SimpleDecisionTree por **Naive Bayes** (mais robusto a escala, online learning trivial)
2. Manter k-NN como fallback
3. Threshold adaptativo baseado em entropia

### Fase C — Gate de mérito ONNX
1. Treinar classificador sklearn (SVM linear)
2. Exportar para ONNX
3. Benchmark contra Naive Bayes
4. Se bate → integrar via WorkerThreadPool

---

## 6. REFERÊNCIAS CRUZADAS

| Componente | Relação |
|-----------|---------|
| `SemanticInterpreterSubsystem` | Oráculo que consome MlBrain.predict_intent() |
| `RoutinePredictorSubsystem` | Oráculo que consome k-NN histórico |
| `CompanionAgentBrain` | Orquestra o fluxo oracle → LLM |
| `RavenEvolutionSystem` | Regista métricas de ML em telemetria |
| `native/raven_embedder/` | GDExtension desabilitada para embeddings ONNX |

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_mente_mapa|o Mapa Mental]] (visão global das 5 camadas).
* Relaciona com [[subsistemas_cerebro_moc|o MOC dos Subsistemas]] (como MlBrain e RoutinePredictor se conectam ao SemanticInterpreter).
* Relaciona com [[cascata_ia_moc|a Cascata de IA]] (o ONNX é a F4 da cognição — o gate de mérito determina quando o LLM local substitui o externo).
* Ver also: `memoria/raven_evolucao.json` (telemetria de mérito — medir se o ML está a melhorar).
