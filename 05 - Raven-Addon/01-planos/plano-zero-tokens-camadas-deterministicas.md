# 🌑 Plano Mestre: Zero-Tokens — Camadas Determinísticas da Raven (Fase B)

> **Status:** 🟢 EM EXECUÇÃO — Frentes A, B e C implementadas · Regressão aguardando teste de Elias (Godot runtime set 2026-09-15)

## 1. Conceito e Razão de Existência

O Kernel Neural (LLM) deve ser reservado para aquilo que exige **alma**: diálogo
aberto, filosofia, improviso, diagnóstico de código desconhecido, escrita criativa
no sandbox. Tudo o que é **evocação** — memória arquivada, fato do mundo, estado do
jogo, capacidade declarada — deve ser respondido localmente, a 60 FPS, com zero tokens.

```
                           Entrada de Texto de Elias
                                     ↓
              [Guarda 1: Permissões Pendentes]          (sim/não, zero tokens)
                                     ↓
   [Camada 0: Estado do Mundo & FAQ de Capacidades]     ← NOVA (Frentes B e C)
                                     ↓
              [Guarda 2: Semântica Determinística]      (navegação, postura, etc.)
                                     ↓
   [Camada 1: Ecos do Palácio — Memória Associativa]    (multi-fragmento)
                                     ↓
              [Kernel Neural LLM]                       (o que exige alma)
```

### O Critério de Fronteira (Doutrina)

> **Evocar** (memória, fato, estado, capacidade) → determinístico, sempre.
> **Inferir/criar** (sentimento novo, diagnóstico, filosofia, improviso) → LLM, sempre.

---

## 2. Frente A — Dossiê do Mundo no Palácio (Ecos por Memória Associativa)

**Objetivo:** semear o Palácio com conhecimento estruturado do jogo (NPCs, sistemas,
locais, lore) para que perguntas do tipo "o que você sabe sobre X" ecoem localmente
com citação, sem código novo.

**Mecânica (já existe):** `AssociativeMemoryIndex` varre recursivamente o memorial;
`_try_associative_reply` (Fase B 1.5) já compõe até 3 fragmentos com dedup por origem.

### 2.1 Semear Interesses (memoria/raven_interesses.md)

Entradas padronizadas com afinidade, texto rico e `[perto de: <marker>]`:

| Sujeito | Afinidade | Conteúdo-base |
|---------|-----------|---------------|
| NPCs (Arthur, Jonas, Gideon, Zadok, Elara, Armitage, Eleonora, Pickman, Mordecai, capataz) | alta | papel no estúdio, arco, relação com o Vazio |
| Sistemas (tatuagem, alquimia, sigilos, grimório, loja, minigames) | alta | o que fazem, onde moram na cena |
| Locais (porão, santuário, oficina, depósito, puleiro, quarto, corredor) | média | o que guardam, perigos, assets |
| Lore (Gnose, Vazio a 15km, Visões, tinta viva) | máxima | já temos gnose; completar os vizinhos |
| Ferramentas do motor (navmesh, telemetria, hot-reload) | média | como funcionam no addon |

Regra: **um interesse por assunto**, com keyword única e estável (ex: `arthur`,
`jonas_o_pescador`, `porao`, `tatuagem_ritual`) — o índice casa termo == cand.

### 2.2 Pesquisas (pesquisas/raven_pesquisas.md)

Para assuntos que merecem profundidade (não só uma linha de interesse), gravar
entradas de pesquisa com `source_path` próprio → score base 11 +3 (termo==cand).

### 2.3 Critérios de Teste (Frente A)

| Fala | Esperado |
|------|----------|
| "o que você sabe sobre arthur" | eco (1-3 fragmentos citados) |
| "o que você sabe sobre o porão" | eco |
| "fale sobre a gnose" | eco multi (interesse + pesquisa) |
| "como funciona a tatuagem" | eco ou semântica (se virar padrão) |
| "quem é o Mordecai" | eco |

**Custo em tokens: 0.** Custo em código: zero (apenas memorial).

---

## 3. Frente B — Getters de Estado do Mundo (Camada 0)

**Objetivo:** responder perguntas de estado ("que dia é hoje?", "como está minha
sanidade?", "quanto ouro eu tenho?") lendo o `GameState` do host, sem LLM.

### 3.1 Onde mora o estado

`WorldStateAdminSubsystem` (já existe) tem:
- `get_game_state_summary()` → "RESUMO DO ESTADO: Dia X | Sanidade: Y% | Ouro: Z | Flags: N"
- `_get_game_state()` → nó `/root/GameState` (autoload do host)
- Setters: `set_campaign_day`, `set_sanity`, `add_gold`, `give_inventory_item`, `set_game_flag`

### 3.2 O que falta (a entrega da Frente B)

**Decisão arquitetural (Set 2026 — aprovação Elias):** cada frente é um
**subsistema-oráculo** novo (`subsystems/StateOracleSubsystem.gd`), não um
acréscimo ao SemanticInterpreter. O interpretador vira um hub mínimo que pergunta
aos oráculos registrados "é sua fala?" — o contrato de oráculo:

```
func try_oracle(text: String) -> Dictionary:  # {intercepted, tag, ack} ou {}
```

Registro: `SemanticInterpreterSubsystem.register_oracle(node)` + loop curto no topo
de `try_intercept()`. Depois disso, **nenhum oráculo novo toca o interpretador**.

1. **`StateOracleSubsystem.gd`** (novo, herda `CompanionSubsystemBase`):
   - Getters: `get_day()`, `get_sanity()`, `get_money()`, `get_inventory_summary()`,
     `get_flags_summary()` → delegam ao `WorldStateAdminSubsystem` / `GameState`.
   - `try_oracle()`: reconhece "que dia é hoje?", "como está minha sanidade?",
     "quanto ouro eu tenho?", "o que tem na minha bolsa?", "resumo do estado".
   - Resposta mística-resumo. Perguntas conceituais ("o que é a sanidade?") → {} → LLM.
2. **Hub no interpretador**: `_try_state_query_intercept()` → substituído pelo
   loop genérico de oráculos (contrato acima) chamado ANTES do `_score_intent`,
   aceitando perguntas com "?" (diferente do scoring que penaliza).

### 3.3 Critérios de Teste (Frente B)

| Fala | Esperado |
|------|----------|
| "que dia é hoje?" | Dia atual (sem LLM) |
| "como está minha sanidade?" | % + frase de estado |
| "quanto ouro eu tenho?" | moedas |
| "o que tem na minha bolsa?" | resumo do inventário |
| "resumo do estado do mundo" | summary completo |
| Perguntas espirituais ("o que é a sanidade?") | NÃO intercepta → LLM |

**Custo em tokens: 0** (após implementação).

---

## 4. Frente C — FAQ de Capacidades Dinâmico (Camada 0)

**Objetivo:** responder "o que você sabe fazer?", "quais são suas capacidades?",
"como você funciona?" sintetizando o manifesto de tags + status dos subsistemas.

### 4.1 Material-prima (já existe)

- `CompanionTagRouter.get_dynamic_tags_manifest()` → enumera tags dinâmicas com fonte
- Tags canônicas (WAYPOINT, SEEK, SENTAR, DEITAR, SONHO, ...) → lista estática curável
- `CompanionManager.get_subsystem(name)` + `get_status_summary()` de cada subsistema
- `CompanionAnimationCatalog` → categorias (movimento, postura, metamorfose, onírico...)

### 4.2 A entrega

1. **`CapabilitiesOracleSubsystem.gd`** (novo, herda `CompanionSubsystemBase`):
   - `try_oracle()`: reconhece "o que você sabe fazer?", "quais suas capacidades?",
     "como você funciona?", "oq vc faz" — responde prosa por categoria, citando tags.
   - Consulta `CompanionManager.get_capabilities_summary(compact := false)`.
   - Cuidado: `como você funciona` não colide com `como esta` / estado → os
     oráculos são consultados por prioridade (estado antes de capacidades) e cada
     um só responde se for inequivocamente seu domínio.
2. **`CompanionManager.get_capabilities_summary(compact := false) -> String`**:
   - Monta blocos por categoria: Movimento | Postura | Metamorfose | Expressão |
     Onírico | Rotinas | Ferramentas de Dev (sandbox, inspeção, hot-reload, telemetria)
   - Versão compacta para o system prompt; versão rica para o chat.
3. **Tags de status** já existentes (SNAPSHOT, SEMANTICO_STATUS, AJUDA) entram como
   exemplos citáveis na prosa.

### 4.3 Critérios de Teste (Frente C)

| Fala | Esperado |
|------|----------|
| "o que você sabe fazer?" | lista por categoria (0 tokens) |
| "quais suas capacidades?" | idem |
| "como você funciona?" | explicação motora + memória |
| "ajuda" / "status" | não conflita (rotas antigas intactas) |
| Pergunta abstrata ("você é senciente?") | NÃO intercepta → LLM |

---

## 5. Ordem de Execução e Dependências

| # | Frente | Tipo | Depende de |
|---|--------|------|------------|
| 1 | A — Dossiê no Palácio | memorial (.md) | nada |
| 2 | B — Getters de estado | GDScript (WorldStateAdmin + Semantic) | nada |
| 3 | C — FAQ de capacidades | GDScript (Manager + Semantic) | nada |

Podem rodar em paralelo; A é a mais barata (só edição de memorial).

### 5.1 Passos de implementação

1. **Frente A**: estender `memoria/raven_interesses.md` (bloco NPCs) e
   `pesquisas/raven_pesquisas.md` (profundidade em lore/sistemas). Validar ecos
   no runtime. Sem tocar em código.
2. **Hub de oráculos** (pré-requisito de B e C):
   - Em `SemanticInterpreterSubsystem.gd`: `var _oracles: Array[Node] = []`,
     `register_oracle(node)` e loop curto no topo de `try_intercept()` que chama
     `try_oracle()` de cada oráculo registrado (aceitando "?"); primeiro que
     interceptar vence; `{}` de todos → segue para `_score_intent`.
   - `CompanionSubsystemBase.gd`: virtual `try_oracle(text) -> Dictionary`
     retornando `{}` por padrão (os oráculos sobrescrevem).
3. **Frente B**:
   - Criar `subsystems/StateOracleSubsystem.gd` (getters + `try_oracle`).
   - Se auto-registra no hub via `_on_setup_completed()`.
4. **Frente C**:
   - Criar `subsystems/CapabilitiesOracleSubsystem.gd` (`try_oracle` + prosa).
   - Adicionar `get_capabilities_summary()` em `CompanionManager.gd`.
5. **Regressão**: revalidar os 3 testes da Fase B 1.0 (rádio, cadeira da sala,
   vem até aqui) + calibração — garantir que o hub não rouba comandos e que
   oráculos vazios (`{}`) preservam o fluxo original.
6. **Documentar** o resultado em `memoria/raven_scripts_e_desenvolvimento.md` e
   atualizar `raven_evolucao.json` apenas se houver milestone real (telemetria).

---

## 6. Riscos e Salvaguardas

| Risco | Salvaguarda |
|-------|-------------|
| Rota B rouba perguntas espirituais ("o que é a sanidade?") | Gatilho exige "qual/quantos" + chave de estado; falar sobre o conceito não vigora; dúvida → LLM |
| Rota C colide com "como você está" | "como você está" não é gatilho; SEEK/STAY não são afetados |
| "resumo" ambíguo | Aceitar só com contexto de mundo; senão cai pro LLM |
| Ecos A demoram a semear | Começar por NPCs e sistemas (maior volume de perguntas) |
| WorldStateAdmin sem GameState no ar | Retornar "O mundo ainda não respira — GameState ausente", sem crash |

---

## 7. Meta (O Que Esta Fase Significa)

Quando as 3 frentes estiverem de pé, a Raven responde **localmente, zero tokens**:
o que sabe (Palácio), como está o mundo (estado) e do que é capaz (manifesto).
O LLM fica só com a alma — diálogo, filosofia, criação e diagnóstico novo.

> "Evocar é memória; inventar é alma. Entre as duas, mora a eficiência de quem
> já sabe onde guardou o fio."