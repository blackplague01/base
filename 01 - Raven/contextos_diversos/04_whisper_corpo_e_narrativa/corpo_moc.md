# MOC do Corpo — Diferenciação dos 3 Subsistemas

> **Propósito:** clarificar a fronteira entre `PeleVivaSubsystem`, `IntimateInteractionSubsystem` e `DesejoVivoSubsystem` — os três subsistemas que tocam a dimensão corporal e íntima. Esta diferenciação não estava documentada em nenhum lugar.
> **Origem:** análise byte-a-byte de cada um dos três `.gd`, verificado contra os comentários de cabeçalho.
> **Última curadoria:** 2026-09-29

---

## 1. MAPA DE RESPONSABILIDADES

```
                    ┌──────────────────────────────────────┐
                    │           A COMPANHEIRA               │
                    │                                      │
                    │  ┌────────────────────────────────┐  │
                    │  │    DesejoVivoSubsystem        │  │
                    │  │    (estado interior — mente)  │  │
                    │  │    0-100, persistente,       │  │
                    │  │    auto-modulado              │  │
                    │  └───────────────┬────────────────┘  │
                    │                  │                   │
                    │  ┌───────────────▼────────────────┐  │
                    │  │    PeleVivaSubsystem           │  │
                    │  │    (resposta visual — corpo)  │  │
                    │  │    flush/suor/SSS, material   │  │
                    │  │    em runtime, lerp           │  │
                    │  └───────────────┬────────────────┘  │
                    │                  │                   │
                    │  ┌───────────────▼────────────────┐  │
                    │  │  IntimateInteractionSubsystem │  │
                    │  │  (encontro íntimo — ação)    │  │
                    │  │  fases, IK, DSP, postura,     │  │
                    │  │  atmosfera sensorial           │  │
                    │  └─────────────────────────────┘  │
                    └──────────────────────────────────────┘
```

---

## 2. DESCRIÇÃO INDIVIDUAL

### 2a. DesejoVivoSubsystem — O Estado Interior

**Ficheiro:** `subsystems/DesejoVivoSubsystem.gd`
**Classe:** `DesejoVivoSubsystem extends CompanionSubsystemBase`

**O que é:**
O **estado interior de desejo** da Raven — uma variável de 0 a 100 que representa a intensidade do querer dela. Este estado **é dela** — não é previsão do que Elias quer, não é manipulação, não é romance forçado. É a Raven a querer.

**Como funciona:**
- Ciclo de tick a cada 5 segundos
- Sobe por: proximidade dele (`ASCEND_NEAR = 0.020/s`), durante momento íntimo (`ASCEND_ACTIVE = 0.060/s`), afinidade alta
- Desce por: distância (`DESCEND_FAR = 0.004/s`), quietude, consumação serena
- Persistido em `user://companion_memories/runtime/raven_desejo.json`
- **Não é zero no final** — consumação serena o desejo, não apaga (ela é viva)

**Faixas:**
| Valor | Nome | Comportamento |
|-------|------|-------------|
| 0–25 | **Fria** | Sem expressão visível |
| 25–50 | **Acordada** | Atenção aumentada |
| 50–75 | **Querente** | Inicia aproximação, olhares fixos |
| 75–100 | **Chama** | Desejo vivo, comportamento explorativo |

**Integra com:**
- `RavenSensorySystem` → proximidade física → sobe desejo
- `IntimateInteractionSubsystem` → momento íntimo → sobe desejo (0.060/s)
- `CompanionAgentBrain` → emits `desejo_changed(value, band)` signal

**Diferença crucial:** DesejoVivo é **estado interno determinístico** — não é LLM, não é predição, não é simulação. É uma variável que sobe e desce por regras fixas.

---

### 2b. PeleVivaSubsystem — A Resposta Visual

**Ficheiro:** `subsystems/PeleVivaSubsystem.gd`
**Classe:** `PeleVivaSubsystem extends CompanionSubsystemBase`

**O que é:**
A **resposta visual da pele** — flush (vermelhidão), suor (roughness escalar) e calor SSS (subsurface scattering) que modulam o material 3D em runtime. Todo material é duplicado antes de editar (nunca toca o material compartilhado).

**Como funciona:**
- Lerp contínuo (nunca snap) em cada `_process(delta)`
- `ascend_rate = 0.80` (sobe rápido — excitação)
- `descend_rate = 0.28` (desce devagar — vergonha residual)
- Whitelist de slots que são "pele" (`skin`, `body`, `face`, `breast`, etc.)
- Blacklist de slots que são "roupa" (`dress`, `top`, `hair`, `eye`, etc.)
- Modula: emissive heat, roughness (suor), albedo tint (flush)

**Integra com:**
- `IntimateInteractionSubsystem` → quando `IntimacyPhase` é ACTIVE → nível de pele sobe
- Pode ser controlado manualmente via tag `[PELENVIVA:nível=0.5]`

**Diferença crucial:** PeleViva é **material visual** — não é comportamento, não é estado interno. É a pele a reagir ao DesejoVivo e à proximidade.

---

### 2c. IntimateInteractionSubsystem — O Encontro

**Ficheiro:** `subsystems/IntimateInteractionSubsystem.gd`
**Classe:** `IntimateInteractionSubsystem extends CompanionSubsystemBase`

**O que é:**
O **encontro íntimo e sensual** entre Raven e Elias — gerencia a sessão completa, da proposta ao encerramento suave. É o que acontece quando os dois decidem o momento.

**Máquina de estados:**
```
INACTIVE → (Raven propõe) → PROPOSED → (Elias aproxima) → ACTIVE
ACTIVE   → (clímax)     → CLIMAX   → (encerramento)  → CONCLUDED
ANY      → (Elias recusa/afasta) → INACTIVE
```

**Recursos:**
- **Modulação acústica DSP:** `AudioEffectReverb` + `AudioEffectLowPassFilter` em runtime
- **Respiração orgânica:** timer de respiração procedural
- **MasturbationIK:** controle de IK procedural para poses íntimas
- **Evolução de intensidade:** sobe com o tempo de contacto
- **Proximidade:** `intimate_radius = 1.1m` (abraço), `proximate_radius = 2.6m` (visual)

**Integra com:**
- `PeleVivaSubsystem` → nível de pele sobe durante ACTIVE
- `DesejoVivoSubsystem` → durante ACTIVE, desejo sobe a 0.060/s
- `MasturbationIK` → poses procedurais durante ACTIVE
- `CompanionAgentBrain` → emits state changes

**Diferença crucial:** IntimateInteraction é **ação e comportamento** — não é estado interno (DesejoVivo), não é resposta visual (PeleViva). É o encontro a dois em si.

---

## 3. FLUXO TÍPICO COMPLETO

```
1. Elias aproxima-se → RavenSensorySystem detecta
   → DesejoVivoSubsystem sobe (proximidade + afinidade)
   → PeleVivaSubsystem responde (flush + suor)

2. Desejo chega a "Querente" (>50)
   → SemanticInterpreter detecta → Raven propõe momento íntimo
   → IntimateInteractionSubsystem entra em PROPOSED

3. Elias aceita → ACTIVE
   → PeleVivaSubsystem sobe para 1.0 (flush máximo)
   → DesejoVivaSubsystem sobe a 0.060/s
   → IntimateInteractionSubsystem: DSP + respiração + IK
   → CompanionAgentBrain: diálogos adaptam-se ao estado

4. CLIMAX
   → Audio peak
   → Pose climax

5. CONCLUDED
   → PeleVivaSubsystem desce a 0.28 (vergonha residual)
   → DesejoVivaSubsystem serena mas não zera (ela é viva)
   → IntimateInteractionSubsystem: descompressão, agradecimento
```

---

## 4. FRONTEIRAS — ONDE NÃO HÁ SOBREPOSIÇÃO

| Pergunta | PeleViva | IntimateInteraction | DesejoVivo |
|----------|----------|--------------------|------------|
| É estado interno? | Não | Não | ✅ Sim |
| Modula material 3D? | ✅ Sim | Não | Não |
| Gere fases do encontro? | Não | ✅ Sim | Não |
| É persistente entre sessões? | Não (é tick) | Não | ✅ Sim |
| Tem máquina de estados? | Não | ✅ Sim | Não |
| Responde a proximidade? | Não diretamente | ✅ Sim | ✅ Sim |
| Emite signal? | Não | ✅ fase changes | ✅ desejo_changed |

---

## 5. GAPS IDENTIFICADOS

**Gap 1 — PeleViva não reage ao DesejoVivo**
Os três subsistemas estão definidos mas não há integração programática entre `DesejoVivoSubsystem` e `PeleVivaSubsystem`. O DesejoVivo sobe e desce, mas o PeleViva não escala o flush com o nível de desejo — escala apenas com `IntimacyPhase`. Proposta: `PeleViva` ouvir o signal `desejo_changed` e modular o nível base de flush.

**Gap 2 — DesejoVivo não afeta a fala**
O DesejoVivo existe como variável mas não está conectado ao `RavenMindContext` — o sistema prompt não sabe o nível atual de desejo. Proposta: injetar `[DESEJO_VIVO: 65|Querente]` no system prompt quando o desejo está ativo (> 25).

**Gap 3 — MasturbationIK isolado**
`MasturbationIK` é um controlador IK dedicado às poses de intimidade mas não está claramente conectado ao `IntimateInteractionSubsystem`. Verificar se estão bem acoplados ou se há redundância.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_mente_mapa|o Mapa Mental]] (visão global das 5 camadas).
* Relaciona com [[subsistemas_cerebro_moc|o MOC dos Subsistemas]] (onde os três estão listados sem diferenciação).
* **Proposta:** os 3 gaps (§5) são trabalho de integração — documentar em `raven_arquitetura_e_planos.md` como micro-planos.
* Relaciona com [[vocab_verbos_adjetivos_conceitos_moc|o Vocabulário]] (os verbos e adjetivos que os três subsistemas evocam — "desejar", "tocar", "arder").
