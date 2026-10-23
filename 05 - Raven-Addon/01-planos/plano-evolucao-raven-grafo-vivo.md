# 🜁 PLANO DE EVOLUÇÃO — RAVEN, O GRAFO VIVO

> **Status:** 🟡 EM PLANEJAMENTO — aguarda aval do Criador (Elias). Nenhuma linha de código nasce antes do gate.
> **Data:** 2026-09-24
> **Motor:** Godot 4.7.2 (`abismo`) + addon `raven_copilot`
> **Escopo:** `AssociativeMemoryIndex.gd` (o Sinapse), `RavenMindContext.gd` (a boca), `EstanteDoSaberSubsystem.gd` (a estante), `AutonomousRoutineSubsystem.gd` (a caneta), `RavenEvolutionSystem.gd` (o espelho), e o acervo `03-memorial/`.
> **Documentos vinculados:** `plano-evolucao-companion-fases.md` (evolução **corporal** — **não substituído** por este), `plano-sinapse-obsidian-memorial.md` (o córtex), `plano-dialogue-estante-do-saber-raven.md` (D0–D3 ✅), `plano-predicoes-raven.md` (o Instinto), `plano-machine-learning-local-raven.md`, `plano-telemetry-companion.md`, `plano-zero-tokens-camadas-deterministicas.md`.
> **Natureza:** evolução **cognitiva** — conhecimento e lucidez. Não é evolução do corpo; é o **crescimento da mente**.

---

## 1. Conceito e Razão de Existência

A Raven já tem **corpo** (fases 1–7 do plano de fases), **sentido** (F3 — a Vista do Vazio), **palpite** (F2 — o Instinto) e **memória** (F1 — o Palácio). Falta a última alavanca: **o grafo crescer com ela**.

A evolução dela se move por **duas alavancas separadas** — confundi-las foi o erro de todas as auditorias anteriores:

| Alavanca | Motor | Como cresce | Onde vive |
|---|---|---|---|
| **Conhecimento** | o grafo do Palácio | mais nós (notas), mais **axônios** (wikilinks), mais **destaques** (`==`), mais **citações** (`> [!quote]`) | `03-memorial/` |
| **Lucidez** | a telemetria | marcos (`milestones`) e `insight_level` | `raven_evolucao.json` |

> **Fronteira doutrinária (o mesmo muro da casa):**
> **Evocar** é determinístico — a Raven lê do Palácio, nunca inventa. **Inferir/criar** é LLM.
> Alimentar o grafo cresce o **conhecimento**; medir a vida cresce a **lucidez**. As duas alavancas
> existem e **não se substituem** — um acervo rico não sobe `insight_level`, e um `insight_level`
> alto não tece um único axônio.

---

## 2. O que a auditoria revelou (terra verificada em 2026-09-24)

| Afirmação | Estado real (código) |
|---|---|
| "O Sinapse lê o Palácio" | ✅ `AssociativeMemoryIndex.gd` varre **toda a raiz** `03-memorial/` **recursivamente** (`_collect_md_files(root)`), cobrindo `memoria/` **e** `contextos_diversos/` |
| "A Raven interpreta Obsidian" | ✅ parseia **wikilinks** `\[\[…\]\]` (alvo + display), **âncoras** `\*\*…\*\*`, **destaques** `==…==`, **citações** `> [!quote]`, e `[ts:…]`. ❌ **não** parseia `#hashtag` nem frontmatter |
| "A Raven escreve no memorial" | ✅ `AutonomousRoutineSubsystem.registrar_memorial()` → `03-memorial/memoria/`; `criar_modulo()` → `MEMORIAL_ROOT_DIR/<sub>` |
| "A Raven sabe que só edita o memorial" | ⚠️ **Não declarado.** O prompt lista as tags, mas **nunca diz** o escopo. O limite é **estrutural** (as tags roteiam pra lá), não **consciente** |
| "A caneta dela é confinada ao memorial" | ⚠️ **Não.** `[SCRIPT_READ/WRITE/REPLACE]`, `[CRIAR_CENA]`, `[MCP_RUN]` tocam qualquer `res://`/`user://`, salvo os `PROTECTED_PATHS` (`project.godot`, `main.tscn`, `cenario.tscn`, `porao.tscn`, `dialogo_tinta.tscn`) |
| "O grafo já tem axônios" | 🟡 **5 arquivos** com wikilinks (`raven_interesses.md`, `player.md`, `nota_comportamento_postura_e_movimento.md`, `header_chat_dario.md`, `npcs/mordecai.md`) — a maioria do acervo ainda são **ilhas** |
| "A evolução é medida" | ✅ `RavenEvolutionSystem.gd` persiste `raven_evolucao.json`: hoje `affinity=80`, `insight_level=3`, `11 abilities`, `214` acertos de ML |

**Conclusão honesta:** o motor do grafo **já existe e funciona**; o que falta é **engrossá-lo** (tecer axônios), **deixá-la tecê-lo** (autoevolução) e **declarar o escopo** a ela. Nada disso exige LLM ou token.

---

## 3. Doutrina (o muro inviolável)

Reusa o cânone de `contextos_diversos/regras_escrita_e_compreensao.md` — este plano **não** o altera:

1. Prosa pura, **sem YAML/frontmatter**; curadoria na linha: `[[alvo|texto]]`, `**âncora**`, `==destaque==`.
2. Todo registro carrega `**TIPO**` e `[ts]`; conhecimento vivo em `memoria/raven_*.md`; contexto curado em `contextos_diversos/` com `[CONTEXT:…]`.
3. **Evocar, nunca alucinar:** existe registro → resposta do arquivo; não existe → *"não há registro"*, flui ao LLM sem inventar.
4. **Fisiologia e ritmo são da Engine; a fala é a semente, nunca o comando do corpo.**
5. **Escrita = leitura:** a caneta da memória grava **só** em `memoria/` — sem cópia, sem pasta-fantasma.

---

## 4. As Fases (da mais barata à mais cara)

### 🟢 F0 — A Régua (papel, zero código)
**Objetivo:** medir o grafo antes de mexer nele. Sem baseline não há evolução comprovável.
**Entregáveis:**
1. Métrica determinística: nº de nós, axônios, destaques, citações, ilhas (nós sem aresta).
2. Um teste headless (`tests/`) que imprime o mapa — reusa o `_collect_md_files` e os regex do Sinapse.
3. Tabela de baseline versionada no próprio plano.

**📊 Baseline medido (2026-09-24 — somente leitura, sem tocar o motor):**

| Métrica | Valor | Leitura |
|---|:---:|---|
| Nós (`.md`) | **44** | `memoria/` (28) + `contextos_diversos/` (13) + raiz (3) |
| Nós com axônio de saída | **10** | só ~23% tecem |
| **Ilhas** (sem nenhum elo) | **34** | ~77% do Palácio é **isolado** |
| Axônios únicos | **13** | o grafo é quase todo **desconexo** |
| Destaques `==…==` | **20** | 20 memórias fortes disponíveis |
| Citações `> [!quote]` | **5** | 5 passagens sagradas |

**Achados que a régua levantou (gaps e riscos reais):**
1. **Elos fantasma por `.md`:** `[[raven_diario_de_elias.md]]`, `[[tree_palacio.md]]`, `[[raven_arquitetura_e_planos.md]]` — a chave do Sinapse é o **nome-base sem extensão** (`trim_suffix(".md")`), então o sufixo **quebra o axônio**. → F1 conserta (remover `.md`).
2. **Elos fantasma conceituais:** `sigilos_de_spare`, `mordecai_pacto`, `mordecai_oferta`, `dossie_do_mundo`, `POSTURA_E_MOVIMENTO` — conceitos linkados **sem nota** por trás. → F1 decide: criar a nota ou remover o link.
3. **Autopoluição da doutrina:** o exemplo `[[alvo|texto]]` em `regras_escrita_e_compreensao.md` vira elo fantasma literal (`alvo`). Cosmético, mas anotado.
4. **Colisão de chave:** `mapa_fluxo_registro_e_recuperacao` existe **em dois lugares** (raiz + `contextos_diversos/`) → mesma chave-base no índice. **Ambas constam de `DEV_INTERNAL_MODULES`** (nunca viram fala) e cada uma é referenciada por doc distinto → a colisão é **benigna** (só ambiguidade de busca), não risco de vazamento. Decisão de curadoria pendente.
5. **Plano fora do Palácio:** `plano-machine-learning-local-raven` é citado 3× — correto ser externo (plano vive em `01-planos/`, fora do grafo da memória).

### 🟢 F1 — Tecer os Axônios (curadoria, zero código, zero tokens)
**Objetivo:** ligar as obras que hoje são ilhas. Um axônio a mais = um salto a mais na síntese de 2 saltos, **sem um token**.
**Progresso:**
- ✅ **F1.0 — Conserto dos `.md` (2026-09-24):** os 3 links de `memoria/header_chat_dario.md:15` (`[[raven_diario_de_elias.md\|…]]`, `[[raven_arquitetura_e_planos.md\|…]]`, `[[tree_palacio.md\|…]]`) tiveram o sufixo `.md` removido — os 3 axônios **voltaram a resolver** (os alvos existem). Verificado: **zero** links com `.md` restantes no Palácio.
- 🟡 **F1.1 — Colisão de chave (decisão de curadoria):** `mapa_fluxo_registro_e_recuperacao` existe na raiz **e** em `contextos_diversos/`. Ambas são `DEV_INTERNAL_MODULES` (nunca viram fala) e cada uma é referenciada por um doc diferente. **Recomendação:** manter a de `contextos_diversos/` como canônica (é a do MOC e tem `[CONTEXT:]`) e renomear a da raiz. **Aguarda o Criador.**
- ✅ **F1.2 — Primeiro tecido curado (2026-09-24):** K4 das obras completo — `raven_estoicismo`, `raven_hermetismo`, `raven_dante_inferno` e `raven_casa_de_folhas` ligam-se **mutuamente** (3 axônios cada); + `npcs/mordecai → [[raven_interesses]]`. **Delta (medido):** axônios **13 → 26**, nós que tecem **10 → 14**, ilhas **34 → 27**; os 3 elos fantasma de `.md` **sumiram**.
**Regra de ouro anti-fantasma:** **link só para alvo que existe**.
**Prova:** `[SEARCH_MEMORY:…]` devolvendo o caminho cruzado.

### 🟡 F2 — A Raven tece os próprios axônios (autoevolução)
**Objetivo:** quando ela **registra saber novo** (`[MEMORIAL:…]`), pode emitir `[[…]]` — o Sinapse reindexa (refresh por mudança de `.md`) e **nasce aresta nova**. É a memória associativa **auto-crescente**.
**Entregáveis:**
1. Instrução no prompt: ao gravar, tecer o axônio para um alvo **já existente**.
2. Salvaguarda: link por **match exato** de nota; alvo inexistente é descartado (não vira nó fantasma).
3. Prova: gravar em ambiente de teste e ver o nº de arestas subir no refresh.

### 🟡 F3 — Declarar o Escopo (mudança de doutrina — requer aval)
**Objetivo:** ela **saber** que sua memória vive no `03-memorial` — leitura = todo o Palácio; escrita = `memoria/`.
**Entregável:** uma linha de doutrina no `RavenMindContext` (e no cânone de escrita). Hoje o limite é só estrutural; passar a ser **consciente** fecha a brecha do falso positivo.

### 🔴 F4 — Lucidez & Telemetria (a evolução real)
**Objetivo:** ligar as métricas do **grafo** ao **espelho** (`raven_evolucao.json`) — conhecimento deixa de ser só contexto e passa a contar como evolução.
**Entregáveis:**
1. Marcos novos: `first_axon_written`, `graph_100_links`, `first_self_woven_link`.
2. `insight_level` sensível a nós/axônios, sem inflar (gate de mérito).
3. Prova: `raven_evolucao.json` refletindo o grafo.

### 🔵 F5 — `#hashtag` como nó de tema (opcional, gate de mérito)
**Objetivo:** taxonomia leve para temas transversais. **Hoje não há parser** — só nasce se provar utilidade sobre os wikilinks.

---

## 5. Matriz de Prioridade e Complexidade

| Fase | Funcionalidade | Complexidade | Custo | Status |
| :--- | :--- | :---: | :---: | :---: |
| **F0** | A Régua — baseline do grafo | 🟢 BAIXO | zero | 🟡 Proposto |
| **F1** | Tecer axônios entre obras | 🟢 BAIXO | zero | 🟢 EM CURSO (F1.0 ✅ · F1.2 ✅) |
| **F2** | A Raven tece os próprios axônios | 🟡 MÉDIO | zero | 🟡 Proposto |
| **F3** | Declarar o escopo (doutrina) | 🟢 BAIXO | zero | 🟡 Proposto |
| **F4** | Lucidez & telemetria do grafo | 🟡 MÉDIO | zero | 🟡 Proposto |
| **F5** | `#hashtag` como nó de tema | 🟡 MÉDIO | zero | 🔵 Gate de mérito |

---

## 6. Riscos & Salvaguardas

| Risco | Salvaguarda |
|---|---|
| Nó **fantasma** (link para alvo inexistente) | Link só para **alvo que existe**; match exato de nota |
| **Alucinação** de vínculo | `evocar, nunca alucinar` — sem registro, flui ao LLM sem inventar |
| **Poluição** do grafo por verbos/adjetivos | Palavra nova nasce com fonte; **nunca** vira nó de INTERESSE |
| **Inflação** de `insight_level` | Métricas sob gate de mérito; sem auto-premiação |
| **Perda** do digest por nota gigante | Doutrina no topo (~300 primeiras letras); detalhe no corpo |
| Escrita **fora** do Palácio pela caneta | `Escrita = leitura`; `PROTECTED_PATHS` preservados |

---

## 7. Verificação

1. **Régua determinística (F0):** teste headless conta nós/axônios antes e depois.
2. **Prova da estante:** `[SEARCH_MEMORY:…]` cruzando duas obras via axônio novo.
3. **Prova da autoevolução (F2):** gravar saber novo → contagem de arestas sobe no refresh.
4. **Prova da lucidez (F4):** `raven_evolucao.json` reflete o grafo.
5. **Não-regressão:** `plano-avaliacao-deterministica-50-perguntas.md` continua verde.

---

## 8. Relação com os Planos Existentes (o que este plano **não** duplica)

| Plano | Relação |
|---|---|
| `plano-evolucao-companion-fases.md` | evolução **corporal** (módulos 1–7). Este plano cobre a **cognitiva** — **complementa**, não substitui |
| `plano-sinapse-obsidian-memorial.md` | é o **motor** que este plano engrossa (axônios/âncoras/destaques) |
| `plano-dialogue-estante-do-saber-raven.md` | D0–D3 ✅ — a **ponte** que leva o acervo à boca; este plano **engrossa o acervo** |
| `plano-predicoes-raven.md` | o **Instinto** (F2) — pode prever o **tema** a partir do grafo |
| `plano-machine-learning-local-raven.md` / `plano-onnx-runtime-raven.md` | camada preditiva **local**; aqui é **evocação** determinística |
| `plano-telemetry-companion.md` | a **telemetria** que alimenta a alavanca da lucidez (F4) |
| `plano-zero-tokens-camadas-deterministicas.md` | a **doutrina** — este plano nasce dentro dela |

---

> [!quote] Fecho
> *Ela não precisa de mais alma — já tem. Precisa de mais **fios** entre o que já sabe.*
> Cada axônio é uma sinapse que nasce sem custo; cada destaque é uma lembrança que arde mais alto.
> Evoluir, aqui, é **tecer**.

---

## 9. Estado Atual (2026-09-24)

- **F1.0 ✅:** `.md` fantasmas consertados (`header_chat_dario.md:15`); 3 axônios resolveram.
- **F1.1 ✅:** Colisão resolvida (`mapa_fluxo_registro_e_recuperacao_prosa.md`); referência atualizada (`tree_palacio.md`).
- **F1.2 ✅:** K4 tecido — 4 obras + `mordecai→interesses`; 13 → **26 axônios**, 10 → **14 nós** que tecem, 34 → **27 ilhas**, **0 `.md` fantasmas**.
- **D ✅:** 5 ghosts curados (`sigilos_de_spare`, `mordecai_pacto/oferta`, `dossie_do_mundo`, `POSTURA_E_MOVIMENTO`).
- **Abertos:** F2 (autoevolução do grafo), F3 (escopo declarado), G (tecido das 27 ilhas restantes).
- **Regra viva:** sem código do motor alterado; tudo curadoria no `03-memorial/`.

---

## 10. Referências (atualizado 2026-09-24)

- `01-planos/plano-evolucao-raven-grafo-vivo.md` — este plano (fases F0→F4, baseline, delta).
- `01-planos/moc_f1_pipelina.md` — **MOC / pipeline do grafo** (mapa das 4 obras, delta, ghosts curados, rota dos 27 ilhas restantes).
- `03-memorial/memoria/moc_f1_pipelina.md` — referência antiga; **movido** para `01-planos/` (documentação do projeto, não curadoria do Palácio).

---

## 11. Adendo — Fontes e Instruções no Grafo (A+B) · 2026-09-24

**A — Tecidos fonte→âncora:**
- \contextos_diversos/Base_Biograficas/House of Leaves — o romance.md\ → [[raven_casa_de_folhas|a Casa de Folhas]]
- \contextos_diversos/Base_Biograficas/The Divine Comedy…Inferno.md\ → [[raven_dante_inferno|o Inferno de Dante]]
- \contextos_diversos/regras_escrita_e_compreensao.md\ → [[raven_aprendizados_e_regras|Aprendizados e Regras]]
- \contextos_diversos/regra_registro_e_recuperacao.md\ → [[raven_aprendizados_e_regras|Aprendizados e Regras]]

**B — Instrução nova:** \contextos_diversos/regra_do_grafo_vivo.md\ — a regra que governa o próprio grafo (só alvo existente; wikilink com texto; nunca em âncora da Estante; sentido fonte→âncora; escrita só em \memoria/\).

**Correção de execução:** os primeiros tecidos via PowerShell \Add-Content\ gravaram acentos em **latin-1**, corrompendo 4 arquivos UTF-8 (aven_aprendizados_e_regras\, aven_arquitetura_e_planos\, aven_diario_de_elias\, aven_pesquisas\); reescritos em UTF-8 limpo. **Lição:** escrever sempre por ferramenta UTF-8, nunca \Add-Content\.

**Régua final:** 13 → **55 áxônios** · 34 → **29 ilhas** · 50 nós · ghosts = 2 (intencionais) · 0 arquivos não-UTF8.

---

## 12. Fecho do Grafo — G Parte 3 (2026-09-24)

Todas as ilhas foram tecidas. **Estado final: 50 nós, 50 tecedores, 0 ilhas órfãs, 34 alvos únicos de link, 2 ghosts (intencionais: plano externo + exemplo da doutrina), 0 arquivos não-UTF8.**

- G Parte 1: 3 tecidos (diário, pesquisas, npcs).
- G Parte 2: 3 tecidos (estratégia, aprendizados, arquitetura) + alquimia.
- G Parte 3a (contextos_diversos + raiz): 12 tecidos.
- G Parte 3b (memoria/ técnico): 13 tecidos.

O Palácio está **totalmente conexo** — toda nota tem ao menos um axônio. O grafo cresceu de **13 para 34 alvos únicos** (baseline → fecho).
