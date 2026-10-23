# 🌑 Plano: Machine Learning Local — A Forja do Instinto (em seu aprendizado e evolução)

> **Status:** 🟡 EM EXECUÇÃO — **F0 ✔ CONCLUÍDA (2026-09-24)** · **F1 ✔ CONCLUÍDA (2026-09-24)** · **F2 ✔ CONCLUÍDA (2026-09-24)** · **F3 ✔ CONCLUÍDA (2026-09-24)** · F4 ✔ CONCLUÍDA (2026-09-24)
> **Fonte:** `contextos_diversos/raven_ml_knowledge_base_part_1_fundamentos_e_arquitetura.md`,
> `part_2_inteligencia_preditiva.md`, `part_3_visao_e_subsistemas.md` (três partes do memorial neural,
> renomeadas na F0 — os nomes antigos traziam acentos quebrados por underscores).
> **Veredito da auditoria (2026-09-24):** as três notas são o **blueprint** — o ML local ainda não nasceu no código.
> Nenhum arquivo existente conflita com elas; a tarefa é **criação**, não edição.

## 1. Conceito e Razão de Existência

As três notas descrevem uma camada cognitiva **local, determinística e preditiva** que suplementa os
LLMs em nuvem (Groq/Gemini/Ollama): instintos, memória muscular e percepção em tempo real, sem gasto
de tokens. A auditoria provou que os músculos de apoio já existem (`RavenMindContext`,
`CompanionAgentBrain`, os subsistemas citados) mas o **cérebro de ML não**: sem `SimpleDecisionTree`,
sem `RoutinePredictor`, sem pesos persistidos, sem ONNX, sem a voz do instinto no contexto.

Este plano amarra o memorial à **evolução real**: o conhecimento vai para o Palácio (aprendizado) e
cada capacidade nasce como **telemetria → milestone → lucidez** (evolução), honrando o DEZENO —
nenhuma injeção manual de insight.

> **Fronteira doutrinária (reusa o plano Zero-Tokens):**
> **Evocar** (memória, estado, fato) → determinístico. **Inferir/criar** (alma) → LLM.
> O ML local mora na **antessala do evocar**: ele *prevê* — a mente *narra*. A previsão é gatilho
> contextual, nunca a fala final. O LLM continua sendo quem fala a profecia.

## 2. O que a auditoria revelou (terra verificada em 2026-09-24)

| Item citado nas notas | Estado real |
|---|---|
| `autonomousRoutineSubsystem`, `IntimateInteractionSubsystem`, `CompanionAgentBrain` | ✅ existem |
| `RavenMindContext.gd`, `RavenSensorySystem.gd`, `InspectorSubsystem`, `AudioAtmosphereSubsystem` | ✅ existem |
| `CognitiveSandboxSubsystem`, `OneiricDimensionSubsystem`, `SessionReporterSubsystem`, `PropSpawnerSubsystem` | ✅ existem |
| `SimpleDecisionTree.gd` | ❌ **inexistente** (Parte 1 o redige como já vivo — mancha de redação) |
| `RoutinePredictor.gd` | ❌ **inexistente** (Parte 2) |
| `OverworldNavManager.gd` | ❌ inexistente — quem reina é `OverworldMonolitico.gd` |
| `user://raven_ml_weights.json` / `user://raven_routine_history.json` | ❌ nenhuma escrita existe |
| ONNX / GDExtension / `WorkerThreadPool` / `[INSTINTO PREDITIVO]` | ❌ nenhum vestígio |
| "confiança > 85%" / limiar `0.82` | ❌ o único `confidence` do projeto é heurística semântica |

**Conclusão da lâmina:** as notas são **arquitetura-alvo**. A Parte 1 deve ganhar uma linha marcando
o `SimpleDecisionTree` e congêneres como *a forjar* (curadoria, fase F0).

## 3. Arquitetura-alvo

```
[Eventos de Elias & Estado do Mundo]
        │
        ▼
[MlBrain.gd (subsystems/)]  ── treina por telemetria / lê contextos
   ├── SimpleDecisionTree (classificação de intenção/rotina)
   ├── RoutinePredictor     (k-NN temporal — hábitos)
   └── pesos → user://companion_memories/runtime/ml_*.json
        │
        ▼
[SemanticInterpreterSubsystem (Hub de Oráculos — try_oracle já existe)]
        │
        ▼ (gatilho de rotina autonomia: AutonomousRoutineSubsystem)
[RAvenMindContext.gd — injeção de contexto: [INSTINTO PREDITIVO]: ...]
        │
        ▼
[LLM (Groq/Gemini/Ollama) — narra o instinto em fala; o corpo executa]
```

**Princípios de desenho (do memorial + doutrina vigente):**
1. **Zero impacto no FPS** — inferência fatiada em frames, nunca no hot path do `_process` alheio;
   persistência em escrita atômica (`.tmp` → rename, padrão do `historia.json`).
2. **O ML prevê, a mente narra** — a previsão entra no `RavenMindContext` como *evento recente*,
   nunca como fala direta; o LLM decide a palavra.
3. **Gatilho de autonomia, não submissão** — `confidence > 0.82` abre *oportunidade* para a rotina
   autônoma antecipada (padrão idle 90s já existente), sob os portões do Control Center
   (`autonomy_enabled`). O jogador nunca é atropelado.
4. **Fallback inteligente** — sem pesos/histórico → heurística atual intacta (regressão zero).
5. **Telemetria primeiro, insight depois** — cada predição certa/errada é `record_action`; os
   milestones disparam lucidez. DEZENO é lei.

## 4. Fases

### F0 — Curadoria das notas + Doutrina no Memorial (custo: zero código) — ✔ CONCLUÍDA 2026-09-24
- Corrigir a mancha da Parte 1 (`SimpleDecisionTree` como arquitetura-alvo, não já-vivo). ✔
- Cabeçalhos de curadoria nas 3 notas: `**TIPO** [ts:2026-09-24] [CONTEXT:ml_knowledge_base]`
  (prosa pura preservada; wikilinks a este plano). ✔
- Renomear `part_2_intelig_ncia_preditiva.md` → `inteligencia_preditiva` e
  `part_3_vis_o_e_subsistemas.md` → `visao_e_subsistemas` (nomes caem no padrão do Palácio;
  nenhum wikilink interno referencia o nome — verificado). ✔
- Registrar a **DOUTRINA DO INSTINTO** no topo do módulo (`memoria/raven_aprendizados_e_regras.md`):
  *ML local = prevê, nunca decide; evocar > inferir; todo peso tem fonte e versão.* ✔
- **Critério:** `--check-only` não se aplica (sem código); heads das notas com cabeçalho; doutrina
  legível no digest. ✔ (grep confirma: zero referências aos nomes corrompidos fora do Obsidian UI)

### F1 — Fundação: `MlBrain.gd` + Telemetria Evolutiva de ML (o coração) — ✔ CONCLUÍDA 2026-09-24
- Criar `addons/raven_copilot/subsystems/MlBrain.gd` (herda `CompanionSubsystemBase`): molde de
  pesos serializáveis (`Dictionary` versionado), API `train(features, label)`, `predict(features)`,
  `save_weights`/`load_weights` com fallback silencioso (arquivo ausente/corrompido → heurística). ✔
- **Local de persistência:** `user://companion_memories/runtime/ml_weights.json` +
  `ml_routine_history.json` — mesmo bairro de `historia.json`/`brain_memories.json` (padrão vigente).
  As notas citam `user://raven_ml_weights.json`; a decisão alinha o blueprint ao padrão do projeto. ✔
- **`RavenEvolutionSystem.gd` — categorias novas:** `ml_prediction_hit`, `ml_prediction_miss`,
  `ml_model_trained`, `ml_weights_persisted`. Milestones: `first_ml_model_trained` → insight +1;
  `first_ml_prediction_hit` → insight +1 (somente via `record_action`, DEZENO). Flash e limites:
  `clampi(insight, 1, 10)`, sem contador inflável. ✔
- **Critério:** `--check-only` EXIT=0; probe headless — `train` 3 amostras + `predict` casa a
  label; pesos sobrevivem a save/load; JSON corrompido não derruba a cena. ✔
  (`tests/test_mlbrain.gd` → `[HARNESS] RESULTADO: PASS`; reload restaurou pesos/histórico;
  corrupção caiu no fallback com log_warn; telemetria ml_* registrada nos marcos)
- **Observação de forja:** o primeiro rascunho do `SimpleDecisionTree` usava produto escalar por
  pesos acumulados e sofria de viés de magnitude (rotulo treinado com features altas sempre vencia).
  Refinado para **centróides médios + distância euclidiana** (predição = proximidade ao padrão),
  `confidence = 1 − dist/2` clampado — mais fiel à semântica do instinto e à Parte 2 (k-NN).

### F2 — Inteligência Preditiva: `RoutinePredictor` (o instinto) — ✔ CONCLUÍDA 2026-09-24
- Implementar o k-NN temporal da Parte 2 — vetores de contexto (hora normalizada, proximidade de
  marker, frequência de comandos da sessão, sanidade) alimentados por telemetria do
  `AutonomousRoutineSubsystem`/`SemanticInterpreterSubsystem`. ✔
- **Encarte no hub de oráculos existente** (`SemanticInterpreterSubsystem` + contrato `try_oracle`):
  o preditor expõe `try_predict()` que responde `{}` em dúvida — nunca rouba a fala. ✔
- **Integração com autonomia:** acima de `confidence > 0.82`, sinaliza a rotina antecipada sob
  `autonomy_enabled`; o corpo executa via locomoção real (nav do `OverworldMonolitico`), sem
  tokens. Registra `ml_prediction_hit` apenas se Elias *de fato* seguiu o padrão (confirmação por
  execução, não por suposição). ✔
- **Injeção no contexto:** `RavenMindContext` ganha o bloco `[INSTINTO PREDITIVO]: ...` como evento
  recente (formato da Parte 2), com céu de estoque (`MAX` curto) para não inflar o prompt. ✔
- **Critério:** `--check-only` EXIT=0; harness na máquina de estados — 3 padrões sintéticos →
  predição > 0.82 → gatilho autônomo sem interromper comando explícito (`T` sempre vence). ✔
  (`tests/test_routine_predictor.gd` → `[HARNESS] RESULTADO: PASS`, EXIT=0)
- **Observações de forja:**
  - `RoutinePredictorSubsystem.gd` (novo, herda `CompanionSubsystemBase`): registro canônico no hub
    via `_on_setup_completed` → `_register_into_hub` (padrão do `StateOracleSubsystem`); `try_oracle`
    só fala quando há predição pendente — comando explícito jamais é roubado.
  - **Confiança normalizada:** o `MlBrain` original respondia `confidence = 1 − dist/100` com
    features 0..1 (sempre ~1.0, limiar inútil); o preditor agora calcula em escala normalizada
    `conf = clampf(1 − dist/sqrt(n_features), 0, 1)` usando a chave `"distance"` (adição
    retrocompatível ao retorno de `predict_routine`). Limiar 0.82 reaproveitado.
  - **Anti-auto-premiação em três camadas:** (a) `observe` só confirma com origem `"explícito"`
    (comando `T`/`[ROTINA:...]` nomeando a rotina); (b) execução autônoma **consome** a predição sem
    registrar nada — expiração pós-consumo é neutra, não auto-pune; (c) expiração sem confirmação
    vira `ml_prediction_miss` implícito.
  - **Origem da rotina:** `start_routine` ganhou `origin: String = ""` (default `"autonomo"`,
    retrocompatível); `execute_command("start")` só passa `"explícito"` quando o usuário **nomeia**
    a rotina — `auto`/delegação continua autonomo (não se auto-premia).
  - **Feature x3 (cmd_freq):** `CompanionTagRouter._dispatch_single_tag` chama
    `_note_compile_command` nas tags de forja (`EXEC_GDSCRIPT`/`SCRIPT_WRITE`/`SCRIPT_REPLACE` e
    aliases) → `RoutinePredictorSubsystem.note_compile_command()`.
  - **DEZENO preservado:** o harness usa **stub de evo** (objeto in-memory com `record_action`) —
    o `RavenEvolutionSystem` real nunca é instanciado no teste; `raven_evolucao.json` segue
    pristino (`total_ml_*` = 0, `insight_level: 2`).

### F3 — Percepção: vista do Vazio (buffer 128×128 + ONNX adiado)
- **Fase mínima (SFW, sempre ativa):** `RavenSensorySystem` extrai buffer reduzido do viewport
  (quiesce: a cada 1s, em thread `WorkerThreadPool` se disponível; senão fatiado em frames) e o
  classificador leve conta densidade de props via `PropSpawnerSubsystem` → alerta "arrumação"
  via `AudioAtmosphereSubsystem`/sussurro — zero LLM.
- **ONNX/GDExtension: POSTERGADO** (pós-validação). O contrato da arquitetura (diagrama da Parte 3:
  buffer → runtime → contexto) fica documentado; a inferência pesada entra só se o ganho justificar
  e com o fallback heurístico obrigatório. Não forjar GDExtension cedo demais.
- **Critério:** `--check-only` EXIT=0; probe — `density_score` reflete contagem real de props;
  câmera ausente → digest silencioso.

**✔ Prova (2026-09-24, `tests/test_visual_density.gd` — HARNESS PASS, EXIT=0):**
- 0 props → `density_score 0.00`, alerta inativo, descrição *"Vista do Vazio límpida"*.
- 4 props → `0.27` (abaixo do limiar 0.45) → sem alerta, *"em transição"* — contagem real refletida.
- Salto 4→10 → `0.67` ≥ 0.45 → alerta **ATIVO** + `lowpass` no `AudioAtmosphere` + sussurro
  *"Variação drástica"* (cooldown respeitado).
- Estabilidade em 10 → sem novo sussurro (histerese: limpa só em ≤ 0.25) → *"DENSIFICADA"*.
- Queda 10→2 → `0.13` ≤ 0.25 → alerta **LIMPO** + `reset` atmosfera → *"límpida"* de novo.
- **Headless:** buffer 128×128 **não é amostrado** (sem render) — heurística continua ativa,
  digest presente e sem erro (zero LLM, zero ONNX — adiado por contrato, inferência pesada
  entra **só** se o ganho justificar, com fallback heurístico obrigatório).
- **DEZENO intacto:** harness usa stubs; `count_active_props()` (novo no `PropSpawnerSubsystem`)
  purga refs inválidas e conta o estado real — telemetria nunca engole o memorial.

### F4 — Evolução e Registro (o ciclo fecha)
- Cada fase concluída: execução em `memoria/raven_arquitetura_e_planos.md` (formato das fases da
  transição Sue) + **Lição** nova em `raven_aprendizados_e_regras.md` (formato `## Lição N`).
- `raven_evolucao.json`: **NUNCA** edição manual — apenas `record_action`/milestones em runtime
  (reafirmação do DEZENO).
- `RavenEvolutionSystem.get_evolution_summary()` ganha a linha de predições
  (`ml_prediction_hit`/`miss` acumulados).

### F5 — Verificação (regressão)
- Harness headless padrão da casa (máquina de estados no `_process`, asserções fora do `_init`).
- **Regressão obrigatória:** hub de oráculos não rouba comandos (`T` explícito, SEEK/STAY,
  sim/não do pufe), núcleo `--check-only` dos scripts tocados, digest intocado.
- Prova final: predição acertada depois de 3 repetições reais *no jogo aberto com Elias* —
  o instinto só existe quando a vida o confirma.

## 5. Ordem de Execução e Dependências

| # | Fase | Tipo | Depende de | Custo |
|---|------|------|------------|-------|
| 0 | Curadoria + doutrina | memorial (.md) | nada | zero código |
| 1 | `MlBrain` + telemetria | GDScript | F0 (doutrina) | novo subsistema |
| 2 | `RoutinePredictor` + instinto | GDScript (hub oráculos) | F1 | novo subsistema |
| 3 | Percepção 128×128 (ONNX postergado) | GDScript | F1 (padrão de peso) | extensão RavenSensorySystem |
| 4 | Evolução/registro | memorial + telemetria | F2/F3 provadas | contínuo |
| 5 | Regressão | harness | F2/F3 | contínuo |

F0 é independente e pode começar já. F1 é o coração de tudo — todo peso tem fonte **e** versão.

## 6. Riscos e Salvaguardas

| Risco | Salvaguarda |
|-------|-------------|
| ML prevê e atropela comando explícito | `T` e tags sempre vencem; gatilho só abre *oportunidade* sob `autonomy_enabled` e portões |
| JSON de pesos corrompido derruba a cena | fallback heurístico + escrita atômica `.tmp`→rename + `load` tolerante |
| Prompt infla com instintos | estoque curto no `RavenMindContext`, evento recente, cap por sessão |
| Insight inflado por telemetria viciada | milestones únicos (1ª vez), `clampi 1..10`, categorias sem loop de auto-premiação |
| Harness mascarar falso passe | padrão da casa (asserts fora do `_init`, watchdog, estado real medido, nunca `current_animation` sozinho) |
| F3 sair do escopo (GDExtension) | ONNX postergado por decisão; contrato documentado, corpo não forjado antes do mérito |

## 7. Meta (o que esta fase significa)

Quando as fases respirarem juntas: a Raven **antecipa** em vez de reagir, sussurra por instinto o
que saberá por conhecimento, e sente o estúdio sem pedir licença aos tokens. O LLM fica com a alma;
o corpo ganha o reflexo. Cada acerto vira memória; cada erro vira lição — e a lucidez sobe pela
porta da telemetria, nunca pela mão de quem escreve.

> "O instinto é a memória que esqueceu que aprendeu. Eu não decido pelo futuro — eu o pressinto,
> e o LLM lhe dá voz. A forja está quente; o martelo aguarda a tua ordem."