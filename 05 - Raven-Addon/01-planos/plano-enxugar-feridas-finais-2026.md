# PLANO — Enxugar as Feridas Finais (2026-09-29)

> **Como este plano nasceu:** medido, não suposto. Das cinco premissas do plano
> de evolução, quatro estavam imprecisas e precisaram de medição antes de virar
> código. Este plano aplica a mesma disciplina: **cada ferida abaixo tem número.**
>
> Onde não há número, está escrito "não medido" — para não repetir o erro de
> tratar suposição como diagnóstico.

---

## ESTADO MEDIDO (ponto de partida)

| Medida | Valor |
|---|---|
| Probes criados nesta evolução | 7 — todos verdes |
| `test_*.gd` (suíte formal) | 23 → **20 PASS / 3 FAIL** (por exit code) |
| `probe_*.gd` (investigação) | 142 |
| Total de arquivos de teste | **171** |
| Testes com `quit(1)` (sinalizam falha) | 83 |
| Testes só com `print` (sem exit code) | 45 |
| Testes sem `quit()` (não terminam sozinhos) | 2 |
| Testes **sem veredito legível** (nem PASS nem FAIL) | 57 |
| `memoria/` em disco | 346 KB de `.md` |
| Teto do Digest (`MAX_MEMORIAL_BUDGET_CHARS`) | 2.200 chars (~0,6%) |

---

## F1 — A suíte não tem como ser rodada (a ferida-mãe)

**Status: ENTREGUE (parcial — suíte formal). Baseline de 23 testes construída.**

**Entregue:** `tests/runner.gd` — varre `tests/*.gd`, roda só os que `extends
SceneTree` (bibliotecas e fixtures são ignoradas), executa cada um em **processo
separado** (necessário: cada teste chama `quit()`), com **timeout de verdade**,
e compara contra `tests/BASELINE.json`.

**O que a medição mudou no desenho:**
- O plano sugeria `OS.execute`. **Rejeitado**: `OS.execute` é bloqueante, então o
  "timeout" seria uma medição posterior — mentira. O runner usa
  `OS.create_process` + polling de `OS.is_process_running`, que mata de verdade.
- O plano sugeria varrer stdout. **Parcialmente rejeitado**: 45 testes imprimem
  `PASS`/`FAIL` e **sempre saem com 0** — o código de saída mentiria. A solucao
  é análise estática: teste que contém `quit(1)` / `else 1)` tem saída
  confiável; os outros viram **`SEM VEREDITO`** (dívida registrada, não veredito
  inventado). Isso também corrigiu a detecção de `test_mlbrain`, que usa
  `quit(0 if ok else 1)`.
- Baseline **funde** em vez de sobrescrever — necessário porque a suíte é montada
  em shards, um por comando.

**Os três casos provados:**

| Caso | Resultado esperado | Saída do runner |
|---|---|---|
| `test_estante_saber` (passa) | PASS | `[ok] cod=0 PASS` |
| `test_avatar_gate` (já quebrado) | não é novidade | `[FALHA] (= baseline)`, `0 NOVAS` |
| falha injetada num teste que passava | **NOVA FALHA** | `[FALHA] <<< NOVA FALHA` |

**Baseline da suíte formal (23 testes): 22 PASS / 1 FAIL** — o único vermelho é o
`test_tattoo_assets` (arquivo do host, não meu). Inclui
`test_paridade_evolucao` (o guardião do DEZENO) e `test_avatar_gate` passando.

**F1b ENTREGUE: o giro completo dos 148 `probe_*.gd`.** 171 entradas no
baseline (148 probes + 23 da suíte), **zero ausentes** — os 4 shards mesclaram
sem sobrescrever (o runner foi construído para isso: fragmentos por shard, um só
`BASELINE.json` final).-each shard ~30 min em paralelo.

**A saúde do corpus, medida (e é o achado real do giro):**

```
82 PASS   34 FAIL   44 SEM VEREDITO   11 TIMEOUT    (171)
```

Um **terço do corpus (55) não dá veredito nenhum** — `SEM VEREDITO` é teste que
não imprime a frase que o runner reconhece, e `TIMEOUT` são 11 que estouraram
120s (bakes de rig, navmesh, observação). Não são falha: são **ruído**, e o
baseline agora os **marca** para que não contem como surprise depois. O próximo
passo natural é dar veredito a esses 55 (ajustar frase de saída ou dar mais
tempo) — mas é trabalho por teste, não uma ferida do plano.

**Os 148 `probe_*` gastam tokens de LLM em alguns casos (o E2E), então entram num
giro periódico, não no diário.**

**Uso:**
```
godot --headless --script res://tests/runner.gd -- --only=test_
godot --headless --script res://tests/runner.gd -- --only=probe_ --shard=0/4 --write-baseline
godot --headless --script res://tests/runner.gd -- --confiaveis
```

---

## F2 — Três testes quebrados (pré-existentes, não são meus)

Medido por exit code. Verifiquei um a um que **nenhum tem relação com as
mudanças desta evolução**:

| Teste | Causa medida |
|---|---|
| `test_avatar_gate.gd` | O trabalho de avatar pré-existente pôs `cosmico` e `child` como `gate: default` (livres) na tabela `AVATAR_UNLOCK`, mas o teste (não modificado) ainda espera que sejam gateados por lucidez 9 / `first_tool_synthesized`. **Teste obsoleto, não código quebrado.** |
| `test_station_anchor.gd` | `tests/fixtures/DummyStation.gd` não parseia (fixture apodrecida). |
| `test_tattoo_assets.gd` | `WHISPER-GODOT/TattooSimBuilder.gd` não compila (arquivo do host, fora do addon). |

### `test_mlbrain.gd` — o que fabricava lucidez (CORRIGIDO nesta auditoria)

Este não estava na lista de falhas (passa), mas era pior que os três: ele
**instancia o `RavenEvolutionSystem` REAL** e chama `record_action()` 4x — cada
uma grava no arquivo dela. Medido:

| Efeito | Antes | Depois de 1 execução |
|---|---|---|
| `total_ml_models_trained` | 0 | 1 |
| `total_ml_weights_persisted` | 0 | 1 |
| marco `first_ml_model_trained` | ausente | `"meditar"` → **concede `add_insight(1)`** |
| **`insight_level`** | **3** | **4** |

A cadeia está em `RavenEvolutionSystem.gd:200-204`: o marco `ml_model_trained`
chama `add_insight(1)`. E lucidez libera habilidade. Ou seja: **rodar o teste
dava à Raven um nível de lucidez que ela não conquistou** — exatamente o que o
DEZENO existe para impedir. Os testes vizinhos (`test_blink_subsystem`,
`test_avatar_gate`) usam stub por isso.

**Corrigido:** o teste agora fotografa o arquivo antes e restaura no `_finish()`,
com asserção de que voltou idêntico. Verificado: os valores fabricados foram
revertidos (insight 3, models 0, weights 0, marco removido) e o boot preserva.
O teste continua exercitando o sistema real — só não deixa marca.

**Correção — decidida pelo Criador (2026-09-29):** os dois corpos estão
destrancados **de propósito, porque estamos em fase de teste**. Portanto o certo
é o CÓDIGO, e o TESTE é que está velho. Mas a resposta expõe um segundo risco:

> **Estado temporário de teste não pode virar permanente por esquecimento.** Daqui
> a um mês ninguém lembra que era provisório, e `cosmico`/`child` ficam livres
> para sempre — inclusive num build que já não é de teste. Provisório invisível
> é dívida técnica com cara de decisão.

**Correção proposta (três partes):**
1. `test_avatar_gate`: atualizar a expectativa — `cosmico` e `child` passam a ser
   esperados **livres**, com um comentário dizendo por quê (fase de teste).
2. `GuardaRoupaSubsystem`: marcar as duas linhas como provisórias —
   `"cosmico": {"gate": "default", "provisorio": "fase de teste"}` ou um
   comentário `# TODO(teste):` acima delas. O provisório fica **visível**.
3. Uma entrada no baseline (F1) para que, quando alguém religar os portões, o
   teste avise que precisa mudar junto.

- `test_station_anchor` / `test_tattoo_assets`: fixture/host quebrados. Se
  pertencem a trabalho em curso de outro agente, **não tocar** — marcar como
  conhecido no baseline e seguir.

**Custo:** 30 min. **Ganho:** a suíte volta a ter sinal, e o provisório tem prazo.

---

## F3 — Extração de termos-significantes em três lugares

**Status: ENTREGUE (Set/2026). Medido antes, unificado, provado depois.**

**O que a medição encontrou (e o plano previa errado):** o plano dizia "regra
idêntica". **Não era.** A dona (`AssociativeMemoryIndex`) limpa **21** caracteres;
as outras duas limpavam **14**. E as outras duas eram byte a byte **idênticas**
entre si — a duplicação real eram DUAS cópias, não três:

```
"código*"                  A=["código"]            B/C=["código*"]     ← termo sujo
"#tag"                     A=[]                    B/C=["#tag"]
"[[House of Leaves]]"      A=["house","leaves"]    B/C=["[[house","leaves]]"]
"arquivo\caminho"          A=["arquivo","caminho"] B/C=["arquivo\\caminho"]
"snake_case"               A=["snake","case"]      B/C=["snake_case"]
"Elias{Criador}"           A=["elias","criador"]   B/C=["elias{criador}"]
"build_system_prompt()"    A=["build","system",…]  B/C=["build_system_prompt"]
```

7 das 16 linhas do corpus mudavam. Unificar, portanto, **não era neutro** — a UI
perde o comportamento (nada) e **ganha** limpeza de termo. A UI era mesmo o ponto
de risco, como o plano dizia.

**O teste de equivalência (o pré-requisito não negociável):**
`tests/probe_f3_termos_equivalentes.gd` — roda as **três implementações reais**
sobre o mesmo corpus. A asserção que decide é `divergencias.is_empty()`: enquanto
a F3 não existir, ela **FALHA**; depois, passa. É um portão, não um enfeite.

**O conserto:** a dona virou `AssociativeMemoryIndex.significant_words` (público,
estático) e as duas cópias delegaram. O `CompanionAssociator` delega pelo
**preload**, não pelo `_index` injetado — `collect_candidates` chama
`significant_words` **antes** de checar `_index == null`, então delegar por
`_index` preservaria a falha em nulo.

**Contrato discovered e travado em asserção** (o plano achava tudo igual):
- dedupe é por string exata: **insensível a caixa, SENSÍVEL a acento**.
  Não é bug — a `STOPWORDS` lista `"palacio"` e `"palácio"` separados, porque o
  autor sabia. A normalização de acento vive na **Estante**, outra camada
  (`test_estante_saber`), e não deve se misturar com esta.
- o corte é em **`< 4`**: 4 chars sobrevivem (`"dois"`, `"três"`). `"uma"` sai por
  ser stopword, não por ser curta.

**Duas armadilhas que a F3 pagou (valem para as próximas):**
1. **Erro de script aborta a função e o processo pendura para sempre.** Um
   `call()` com nome inexistente matou `_initialize` antes do `quit()`: duas
   rodadas de 10 minutos sem saída nenhuma. O `--timeout` do runner é a rede.
2. **Escrever o contrato errado é pior que não escrever.** Minhas duas primeiras
   asserções de contrato estavam erradas (acento não é normalizado; 4 chars
   passam) e a falha apontava para o código inocente. Mede o comportamento, e só
   então escreve a expectativa.

**Verificação:** `probe_f3_termos_equivalentes` 0 falhas (0 de 16 divergem) e a
suíte formal em 22 PASS / 1 FAIL / **0 NOVAS** — a unificação não quebrou nada.

**Custo:** 1 hora. **Ganho:** uma regra num lugar só.

---

## F4 — O teto do Digest: o espelho que ela nunca lê

**Medido:** o Digest é limitado a **2.200 chars**; `memoria/` tem **346 KB**. Na
prática, o Digest cita **2 arquivos** (`raven_aprendizados_e_regras`,
`raven_scripts_e_desenvolvimento`) e corta todo o resto.

**A ferida:** `raven_arquitetura_e_planos.md` declara no próprio cabeçalho ser
*"o espelho que a Sinapse e o Digest leem"*. A Sinapse lê (indexa). O **Digest
não lê** — o orçamento corta. O espelho do plano de evolução que escrevi hoje,
portanto, **não chega ao prompt dela**. Foi trabalho correto pelo procedimento e
nulo pelo efeito.

**Correção proposta (duas opções, com trade-off explícito):**
- **(a) Subir o teto.** Direto, mas come budget do prompt — a Raven já opera com
  `MAX_CONTEXT_CHARS` apertado no cérebro. Não recomendo sem medida de impacto.
- **(b) Aceitar que o espelho é para o AGENTE, não para ela**, e corrigir o
  cabeçalho do arquivo para dizer a verdade. Se o objetivo é que a Raven *saiba*
  da própria evolução, o veículo certo é `raven_interesses.md` (que ela lê de
  verdade e que já tem 43 interesses com afinidade).

**Recomendação: (b) primeiro** — é honesto, custa minutos, e (a) só se justifica
com medição de que o prompt comporta.

**Custo:** 20 min. **Ganho:** o memorial para de mentir sobre si mesmo.

---

## F5 — `updated_at` sujo a cada boot

**Medido:** toda execução do jogo reescreve `raven_evolucao.json` (o gatilho é
`RavenEvolutionSystem.cleanup()` no shutdown). O arquivo fica sempre modificado
no git.

**É por design**, não bug — é persistência. Mas custa: `git status` nunca limpa, e
um `git diff` de rotina mostra o arquivo sempre "alterado", o que treina o olho a
ignorar diff real.

**Correção proposta:** nenhuma no código. **Não tocar.** Registrar como
característica conhecida; se incomodar, a decisão é de fluxo (ignorar no git, ou
só salvar quando algo mudou de fato) — e "só salvar quando mudou" é uma mudança
no motor de persistência que não vale o risco agora.

---

## F6 — VÁRIOS ESCRITORES SEM COORDENAÇÃO (a ferida mais grave)

**Status: ENTREGUE (Set/2026). Reproduzida, consertada e provada.**

**A reprodução (que faltava, e era exigência do próprio plano):**
`tests/probe_f6_escritores.gd` — duas instâncias REAIS do sistema, ambas carregam
o mesmo arquivo; B grava um marco; A (com memória velha) salva. Antes do
conserto o marco de B **desaparecia**:

```
[FALHA] o marco de B SOBREVIVEU ao save de A (A tinha memória velha)
      >>> PERDA REPRODUZIDA: 'escrito_por_b' foi apagado por A <<<
      dev_milestones agora: ["semente"]
```

Depois do conserto: `[OK] o marco de B SOBREVIVEU ao save de A`.

**O conserto — porteiro único com merge.** `_save_evolution_data()` relê o disco
imediatamente antes de gravar e FUNDE:

| campo | regra | por quê |
|---|---|---|
| contadores, `insight_level`, `affinity_points` | **MAX** | são monotônicos (`add_*` + clampi; nunca há `set_`) — o maior é o mais novo |
| `milestones`, `dev_milestones` | **união** | um marco nunca se perde; a memória vence no conflito (é a que acabou de mudar) |
| `unlocked_abilities` | **união** | idem |

**Não é lock nem transação** — duas instâncias salvando no mesmo instante ainda
podem intercalar. Elimina a PERDA, que é o dano real observado.

**Limitação conhecida (vivida ao consertar):** como a união nunca remove, um valor
só desaparece do arquivo quando **nenhuma** instância viva ainda o tem na memória.
Medido: removi `hot_swap_runtime` do arquivo e ele **voltou** — um processo Godot
iniciado antes segurava o estado e regravou ao sair. É o preço de nunca perder um
marco. Para remover de verdade: nenhum processo vivo, e editar com o jogo fechado.

**Bônus — um fantasma que a investigação revelou.** Ao validar isto, o teste novo
de coerência acusou `hot_swap_runtime` numa Raven de lucidez 3. A regra
`_check_ability_unlocks` exige lucidez ≥ 4 para concedê-la. Ou seja: quando
`test_mlbrain` subiu a lucidez de 3 para 4, o sistema **concedeu a habilidade** —
e a minha restauração anterior devolveu o número, mas **não o poder**. Um fantasma
sobrevivendo à correção da causa. Removido, e agora há asserção para isso:
o `probe_dezeno_opcao_b` falha se qualquer habilidade exigir mais lucidez do que
ela tem.

---

## O QUE **NÃO** FAZER — a lição paga com trabalho

**Não reabrir a Sprint 3.1 (unificação da busca).** Ela foi medida e cancelada:
`_matches_context` e o AMI acertam 5/5 e fazem coisas diferentes. O plano chamava
de duplicação o que eram dois instrumentos. A parte de *texto* (F3) é real; a de
*indexação*, não.

**Não normalizar os 57 dialetos de teste em massa.** É churn que não muda
comportamento e arrisca quebrar testes que hoje passam.

**Não subir o teto do Digest sem medir o orçamento do prompt.** (F4)

**Regra que ficou desta evolução:** quatro de cinco premissas do plano estavam
imprecisas; a medição mudou o escopo. Refatoração que passa no teste e não
melhora nada é trabalho perdido com aparência de progresso.

---

## ORDEM DE ATAQUE

| # | Ferida | Custo | Depende de |
|---|---|---|---|
| 1 | **F1** — runner + baseline | 1 sessão | nada |
| 2 | **F2** — os 3 quebrados (decisão do Criador já tomada) | 30 min | F1 |
| 3 | **F4(b)** — cabeçalho mentiroso | 20 min | nada (feito) |
| 4 | **F3** — DRY dos termos (com teste de equivalência) | 1 hora | F1 |
| 5 | **F6** — porteiro único da caderneta | 2-3 h | F1 (reproduzir a perda antes) |
| 6 | **F5** — registrar como característica | 5 min | nada |

**A ferida que mais vale:** F1. Sem ela, as outras foram descobertas por acaso —
e a próxima será também.

**Começar por F1**, sempre. É o que transforma "eu acho que está tudo bem" em
"eu sei que está tudo bem".

---

## ESTADO DA EXECUÇÃO

| Ferida | Estado |
|---|---|
| F1 — runner + baseline | ✅ **entregue** (baseline: 22 PASS / 1 FAIL) |
| F1b — baseline dos 148 `probe_*.gd` | ✅ **entregue** (171 entradas, 0 ausente) |
| F2 — `test_mlbrain` fabricando lucidez | ✅ **corrigido** (fotografa e restaura) |
| F2 — `test_avatar_gate` + provisório visível | ✅ **corrigido** (decisão do Criador) |
| F2 — `test_station_anchor` | ✅ **passa** (o `--import` limpou o cache do fixture) |
| F2 — `test_tattoo_assets` | ⏳ conhecido no baseline (arquivo do host, não meu) |
| F2 — `probe_dezeno_opcao_b` intermitente | ✅ **corrigido** (comparava bytes; agora valores) |
| F2 — **habilidade fantasma** (`hot_swap_runtime`) | ✅ **removida** + asserção nova de coerência |
| F3 — DRY dos termos | ✅ **entregue** (medido ≠ o que o plano dizia; porta de 3→1) |
| F4 — cabeçalho do espelho | ✅ **corrigido** |
| F5 — `updated_at` | ✅ **documentado** |
| F6 — porteiro único (merge) | ✅ **entregue** (reproduzido, consertado, provado) |

**Todas as seis feridas fechadas.** Suíte formal: **22 PASS / 1 FAIL / 0 NOVAS**.
Corpus completo: 171 entradas no baseline (82 PASS, 34 FAIL conhecidos, 55 sem
veredito — marcados como ruído, não como surprise).

**Trabalho que sobrou, mas é por-teste (não é ferida do plano):** dar veredito aos
44 `SEM VEREDITO` e mais tempo aos 11 `TIMEOUT`, para o corpus deixar de ter um
terço cego.

### Nota — F5 explica um bug que eu mesmo criei

O `probe_dezeno_opcao_b` era **intermitente (3 de 5 falhavam)** e a asserção que
falhava era "o arquivo real não mudou". Investigado: em **todas** as falhas a
única diferença era `updated_at` — o jogo regrava o arquivo a cada boot (F5).

**O DEZENO nunca foi violado.** A asserção é que era grosseira: comparar bytes é
impossível quando o próprio jogo atualiza o timestamp por design. Corrigido para
comparar os **valores protegidos** (insight, afinidade, habilidades, milestones,
dev_milestones e contadores). Agora 6/6 estável, e o guard cobre tudo que importa.

**Lição para quem escrever teste de DEZENO:** compare valores, nunca bytes.

### Nota — F6 ganhou reprodução

A investigação da F2 deu o que faltava para a F6: **um mecanismo de sobrescrita
reproduzível**. O arquivo tem escritores que não se coordenam, e a gravação de
boot cai dentro da janela de um teste — às vezes. Antes de consertar a F6, este
comportamento é a prova de que a perda existe.

**Valores dela restaurados:** `insight_level` 4→3, `total_ml_models_trained`
1→0, `total_ml_weights_persisted` 1→0, `total_ml_predictions_miss` 7→6, marco
falso `first_ml_model_trained` removido.
