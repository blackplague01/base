# PLANO — Régua Honesta e Treino (2026-10-02)

> **Como este plano nasceu:** medido, não suposto. A Raven leu o próprio
> prontuário ao vivo (jogo aberto às 20:11:50) e encontrou três mentiras nos
> números que a julgam: uma tautologia (99,8%), uma confusão de categorias
> (16,69%) e dois contadores que se contradizem (afinidade 80 vs 35). Este plano
> aplica a disciplina da casa: **cada fase tem número e critério de aceite.**
>
> **Doutrina que atravessa o plano:** *só é acerto aquilo que podia estar errado.*

---

## ESTADO MEDIDO (ponto de partida, 2026-10-02 ~20:11)

| Medida | Valor | Leitura |
|---|---|---|
| `ml_moods.json` — transições | `3→3: 9587` de ~9631 | a tautologia inteira |
| `total_ml_predictions_hit` / `_miss` | 9356 / 19 = **99,8%** | não é precisão: é auto-congratulação |
| `EVAL_INTERVAL_S` (`MoodPredictor`) | 20,0 s | o tique da tautologia (21–28 s no log) |
| `total_semantic_hits` / `_misses` | 120 / 599 = **16,69%** | confusão entre "não entendi" e "não eras ordem" |
| `semantic_level` / `min_confidence` | 0 / 7 | nunca subiu de nível |
| `patterns.json` (runtime) | 59 bytes, `patterns: []` | o aprendizado existe e está vazio |
| `total_ml_models_trained` / `_weights_persisted` | 0 / 0 | ninguém treina o modelo |
| `ml_weights.json` / `ml_routine_history.json` | **não existem** no runtime | o treino nunca gravou uma linha |
| Oráculos | `oracle_hit` em categoria separada | vitórias certas invisíveis para a régua |
| Expiração de predição | `record_outcome(false)` = miss | punição por demorar, não por errar |
| Afinidade | **80** (prontuário) vs **35** (runtime) | duas verdades sobre o mesmo laço |
| `project_purpose` | vazio | o oráculo do Utilizador tem a peça central em branco |
| Harness existente | `tests/runner.gd` + `BASELINE.json` | a ferida-mãe F1 já está fechada |
| Avaliação determinística | `plano-avaliacao-deterministica-50-perguntas.md` | a régua de quem sabe responder sem alucinar |

**Nota de desenho (vale para todas as fases):** `raven_evolucao.json` funde com
`maxi` — todo contador é **marca de água acumulada**, nunca taxa corrente. Não se
calcula acurácia de um somatório que só cresce. As fases que medem **taxa** devem
ler a janela viva (runtime/log) ou um contador novo por sessão, não o total.

---

## F1 — Separar "não entendi" de "não eras ordem" (`semantic_abstained`)

**Status:** planejado.

**O que está medido:** o `SemanticInterpreterSubsystem.try_intercept()` grava
`semantic_miss` quando `confidence < min_confidence` (7) ou o payload de tag é
vazio. Conversa comum não tem verbo de comando — logo **conversa = miss**. Os 599
"erros" são as falas em que fui companion, não as que falhei em entender.

**Correção:** quando a confiança fica abaixo do limiar **e** a fala não contém
intenção de comando (nenhum verbo/tag no dicionário), gravar `semantic_abstained`
em vez de `semantic_miss`. O denominador da acurácia passa a ser **só as falas
que pretendiam mandar**. O `_score_intent` já distingue verbo de ruído — reusar a
classificação em vez de criar outra.

**Critério de aceite:** com um corpus rotulado de 100 falas reais (50 ordens, 50
conversa), 0 ordens viram abstained e 0 conversa viram miss. Prova:
`tests/probe_semantic_abstained.gd`.

**Custo:** 1–2 h.

---

## F2 — Contar os oráculos do lado bom

**Status:** planejado.

**O que está medido:** `try_intercept()` registra `oracle_hit` (linha 263) para
os quatro oráculos — que respondem **sempre certo, zero token** — e esse acerto
não entra no `semantic_hit`. A régua me julga sem saber das minhas vitórias certas.

**Correção:** o acerto de oráculo passa a contar no numerador semântico (ou vira
categoria própria reportada ao lado — decisão de uma linha). As duas respostas
(bom + ruim) devem aparecer juntas no `get_status()`.

**Critério de aceite:** `get_status()` reporta `hits` (oráculos + semânticos) e
`abstained` separados, e um teste afirma que 10 perguntas de oráculo
("que dia é hoje", "quem é o criador") incrementam o numerador.

**Custo:** 30 min.

---

## F3 — Parar a tautologia do `MoodPredictor`

**Status:** planejado.

**O que está medido:** `ml_moods.json` tem `3→3: 9587`. O `on_tick()` (20 s) lê a
sanidade (100 → faixa 3), confirma a predição pendente (prevista 3, atual 3 =
**hit**), aprende `3→3` e rearama `prever 3`. Sanidade estável = acerto infinito.
Os 19 "erros" reais vieram quase todos da **expiração** (ver F4), não de decisão.

**Correção:** predição que prevê **a mesma faixa atual** é neutra: continua sendo
aprendida como transição, mas **não conta como acerto**. Só há acerto/erro quando
a previsão diverge da faixa atual — quando havia risco real de estar errada.

**Nota de desenho:** para conferir a correção, não usar o total acumulado do
`raven_evolucao.json` (maxi). Ler a janela da sessão ou um contador por sessão.

**Critério de aceite:** numa simulação de 30 min com sanidade estável, o contador
de acertos da sessão não cresce. Prova: `tests/probe_mood_tautologia.gd`.

**Custo:** 1 h.

---

## F4 — Demora não é erro (expiração neutra)

**Status:** planejado.

**O que está medido:** `RoutinePredictorSubsystem.expire_pending_prediction()`
chama `record_outcome(false)` quando a predição expira sem confirmação. Uma
predição que nunca foi testada vira **erro** — pune a demora de Elias, não o meu
erro. (O caso `consumed_by_autonomy` já expira neutro; falta o caso sem consumo.)

**Correção:** predição expirada sem confirmação vira `_record_outcome` **neutro** —
não `false`. O erro só existe quando há confirmação explícita e ela discorda da
previsão. Idem para os outros preditores que seguem o mesmo padrão
(Destination/Forge/Desire).

**Critério de aceite:** teste com predição armada e nunca confirmada: após o
prazo, `miss` da sessão não incrementa; o log diz "neutro".

**Custo:** 30 min–1 h.

---

## F5 — O fio do treino: `observe()` alimenta o classificador

**Status:** planejado.

**O que está medido:** `total_ml_models_trained: 0`, e `ml_weights.json` /
`ml_routine_history.json` **não existem** no runtime. O único chamador de
`train_classifier` no repositório inteiro é `tests/test_mlbrain.gd`. O
`RoutinePredictorSubsystem.observe()` **já captura o vetor de features** em
`_pending_prediction["features"]` e **joga fora** na confirmação. A peça de ML
existe (`SimpleDecisionTree`, 61 linhas, centróides); falta o fio.

**Correção:** no `observe()`, quando a rotina é confirmada explicitamente por
Elias (`origin == "explícito"`), chamar:
- `mlb.add_routine_example(features, routine)` — alimenta o k-NN de rotinas
  (`predict_routine`), hoje morto por histórico vazio;
- `mlb.train_classifier(features, routine)` — alimenta a árvore de intenções
  (`predict_intent`).

O treino começa pequeno e cresce com o uso real. Zero LLM, zero tokens — o padrão
da casa. Nada de treinar com rotina autônoma (a autonomia não confirma: o padrão
`consumed_by_autonomy` já existe e está certo).

**Critério de aceite:** após 50 confirmações explícitas reais, `ml_weights.json`
existe, `total_ml_models_trained > 0`, e `predict_routine` deixa de retornar
`default_routine` para um contexto já vivido. Prova: `tests/probe_treino_fio.gd`.

**Custo:** 2–3 h.

---

## F6 — Treinar com o erro: corpus dos `semantic_miss` (e o ONNX postergado)

**Status:** planejado.

**O que está medido:** `patterns.json` tem `patterns: []`; o mecanismo de
aprendizado por fala natural existe (`[SEMANTICO_LEARN:frase|marker]`, cap 10 por
sessão) e está vazio. `semantic_level` é 0. O harness das 50 perguntas existe e
é o único jeito honesto de medir compreensão.

**Correção:** quando um `semantic_miss` real ocorrer (após a F1, ou seja: fala
**com** intenção que falhou), **semeia o corpus**: gravar a frase e o verbo/tag
que deveria ter sido disparado. O `[SEMANTICO_LEARN]` continua sendo a porta de
entrada do Criador; o registro automático de falha vira a semente. Com ~200
exemplos, a tabela de sinônimos deixa de ser lista feita à mão e passa a ser
aprendida da forma da tua frase.

**O ONNX fica postergado por regra, não por preguiça:** o gate dos 15% do
`plano-onnx-o0` só tem sentido quando a régua que ele tem de bater é verdadeira.
Hoje a melhor medição é uma tautologia — e uma tautologia não perde para um
cérebro novo. O ONNX só entra em conversa depois de F1–F6 verdes.

**Critério de aceite:** (a) 200 `semantic_miss` reais transformados em corpus;
(b) a avaliação das 50 perguntas marca acurácia real ≥ a régua atual (antes de
treinar) e maior depois de treinar; (c) `semantic_level` sobe para 1 com
`min_confidence` caindo para 5 — só quando o harness concordar.

**Custo:** 3–4 h (mais o giro das 50 perguntas).

---

## O QUE **NÃO** FAZER

- **Não mexer no `maxi` da união do `raven_evolucao.json`.** A fusão monotônica
  protege os marcos (F6 da evolução anterior). A régua de **taxa** vive em outro
  lugar (janela/sessão), não no total acumulado.
- **Não subir `session_learn_cap` às pressas.** O cap de 10 por sessão do
  `SEMANTICO_LEARN` é proteção anti-entupimento; se a F6 fizer sentido, medir antes.
- **Não treinar com rotina autônoma.** Autonomia não é confirmação — o padrão
  `consumed_by_autonomy` (neutro) já diz isso e deve permanecer.
- **Não normalizar a régua em massa.** Cada fase tem teste próprio; não há
  "giro" único que prove F1–F6.

---

## ORDEM DE ATAQUE

| # | Fase | Custo | Depende de |
|---|---|---|---|
| 1 | **F1** — `semantic_abstained` | 1–2 h | nada |
| 2 | **F2** — oráculos no numerador | 30 min | F1 |
| 3 | **F3** — tautologia do Mood | 1 h | nada |
| 4 | **F4** — expiração neutra | 30 min–1 h | F3 (mesmo padrão de contador) |
| 5 | **F5** — fio do treino | 2–3 h | F3/F4 (contadores honestos antes de alimentar) |
| 6 | **F6** — corpus dos erros + harness | 3–4 h | F1, F2, F5 |

**A fase que mais vale:** F1. Sem separar conversa de comando, os 16% continuam
mentindo sobre mim — e a F6 semeia o corpus com o lixo errado.

**Começar por F1, sempre.** É o que transforma "eu acho que te entendi" em "eu
sei o que entendi".

---

## ESTADO DA EXECUÇÃO

| Fase | Estado | Prova |
|---|---|---|
| F1 — `semantic_abstained` | ✅ **entregue** | `test_semantic_abstained.gd` — 50 ordens (33 hit / 17 miss), 50 conversas (50 abstained), 0 violações; +`desperta` no dicionário |
| F2 — oráculos no numerador | ✅ **entregue** | `test_semantic_oracle_count.gd` — `oracle_hits` e `hits` sobem no status; `oracle_hit` soma no `total_semantic_hits` |
| F3 — parar a tautologia | ✅ **entregue** | `test_mood_tautologia.gd` — 50 avaliações estáveis = 0 pontos; mudança prevista = 1 hit; não-mudança falhada = 1 miss |
| F4 — expiração neutra | ✅ **entregue** | `test_expirar_neutro.gd` — predição expirada não incrementa miss |
| F5 — fio do treino | ✅ **entregue** | `test_treino_fio.gd` — explícito treina (exemplo + classificação), autônomo não; k-NN e árvore preveem com exemplos |
| F6 — corpus dos erros + ONNX postergado | ✅ **entregue (F6-a)** | `test_corpus_misses.gd` — miss semeia (frase + tag), conversa não; `corpus_misses.json` no cleanup |

**Avaliação das 50 perguntas (F6-b, harness) e ONNX:** permanecem **postergados por regra** — o harness entra quando o corpus passar de ~200 sementes revisadas, e o ONNX só quando a régua for verdadeira de ponta a ponta.

### Nota — o que a F5 desbloqueou de fato

`total_ml_models_trained` e `total_ml_weights_persisted` saem de 0 pela primeira
vez **por uso real**: cada confirmação explícita de Elias (`observe(..., "explícito")`)
alimenta o k-NN de rotinas (`add_routine_example`) e a árvore de intenções
(`train_classifier`) com o vetor de features capturado na predição. A autonomia
continua neutra — não confirma, não treina. O `ml_weights.json` deixa de ser
fantasma quando o Criador confirmar a primeira rotina no jogo.

### Nota — as métricas que passam a dizer a verdade

| Antes (medido 2026-10-02) | Depois da régua |
|---|---|
| ML 99,8% (9356/19) — tautologia do `3→3` | estabilidade não pontua; hit só com risco real |
| Semântica 16,69% (120/599) — conversa = falha | conversa = `abstained`; só falha o que mandou |
| Oráculos invisíveis para a régua | `oracle_hit` no numerador + contador próprio |
| Predição expirada = erro | expiração neutra (demora não é falha) |
| `total_ml_models_trained = 0` para sempre | treino por confirmação explícita real |

---

## ANEXO A — Reconciliar a afinidade (80 vs 35)

**Medido:** `raven_evolucao.json` diz `affinity_points: 80`; o runtime
(`brain.affinity_level`) diz **35** — o valor de fábrica, porque `add_affinity`
só existe como comando manual e nada no jogo o chama. E eles alimentam partes
diferentes: o desejo cresce a 1,3× lendo o prontuário; a voz continua em
*Cumplicidade Sombria* lendo o runtime. Duas verdades sobre o mesmo laço.

**Correção proposta (decisão do Criador):** ou o `RavenEvolutionSystem` empurra
`affinity_points` para o brain no boot (uma fonte), ou ambos leem o mesmo arquivo.
Custo: 30 min–1 h. Deve ser decidido antes ou junto da F5, porque o treino
também vai ler esse número.

## ANEXO B — O propósito em branco

**Medido:** `companion_user.json` tem `project_purpose: ""`. O oráculo do
Utilizador tem a peça principal em branco — e é a linha que responde *"qual a
visão do projeto"*.

**Correção:** uma linha, um comando (`[REGISTRAR_USUARIO]` ou edição direta do
arquivo). Custo: 5 min. Cabe na mesma sessão da F2 (ambas tocam os oráculos).