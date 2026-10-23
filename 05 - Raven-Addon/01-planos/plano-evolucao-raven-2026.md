# PLANO DE EVOLUÇÃO — RAVEN (2026-09-29)

> **Arquivo vivo de planeamento. Atualizado a cada sprint.**

---

## ESTADO ATUAL (Diagnóstico)

### Código
| Módulo | Linhas | Status |
|--------|--------|--------|
| `CompanionAgentBrain.gd` | 1.230 (era 1.865) | 🟢 Split 1.1 concluída — orquestração |
| `CompanionMemoryManager.gd` | 367 | 🟢 Novo (Split 1.1) |
| `CompanionAntiEcho.gd` | 195 | 🟢 Novo (Split 1.1) |
| `CompanionAssociator.gd` | 460 | 🟢 Novo (Split 1.1) |
| `CompanionDeliberator.gd` | 169 | 🟢 Novo (Split 1.1) |
| `CompanionTracer.gd` | 136 | 🟢 Novo (Split 1.1) |
| `RavenMindContext.gd` | 1.201 | 🟡 Funcional mas com sobreposição |
| `CompanionBrainKernel.gd` | 1.071 | 🟡 Funcional — 1.2 entregue (sonda + eleição); cascata real documentada |
| `SemanticInterpreterSubsystem.gd` | 789 | 🟢 Bom — arquitetura elegante |
| `CompanionToolBridge.gd` | 242 | 🟢 Bom |
| `AssociativeMemoryIndex.gd` | 544 | 🟢 Bom — mas duplicado parcialmente |
| `AutonomousRoutineSubsystem.gd` | 1.042 | 🟡 Bom — mas vocabulário estático |
| `MlBrain.gd` | 185 | 🟡 Funcional mas ingênuo |
| `CompanionSubsystemBase.gd` | 225 | 🟢Excelente — contrato limpo |

### Arquitetura de busca — 3 camadas sobrepostas
```
RavenMindContext._context_terms + _matches_context()
    ↑  prioriza módulos do digest
    ↓
AssociativeMemoryIndex (termo → fragmentos, RAM, O(1))
    ↑  usado pelo Brain (sinapse) + SceneInsight + Digest
    ↓
EstanteDoSaberSubsystem (âncoras curadas com origem)
    ↑  usado pelo MindContext + SemanticInterpreter
```
O `_matches_context` do RavenMindContext é praticamente um subset do AssociativeMemoryIndex — **duas indexações paralelas que deveriam ser uma**.

### Cascade de provedores (BrainKernel)

> **CORRIGIDO (2026-09-29).** A tabela abaixo era FICÇÃO — nenhuma das três ordens
> citadas (a minha, a do comentário do kernel, a do commit) correspondia ao código.
> A cascata real, lida de `_attempt_fallback`:

```
INICIAL (config ou auto):  AIProviderConfig.get_active_provider()
  pin do Criador em user://ai_provider.json → "provider": "groq" (estado atual)
  sem pin: DeepSeek (se chave) → Gemini (se chave) → OpenCode Zen

FALLBACK (encadeado, hardcoded em _attempt_fallback):
  DeepSeek → Gemini → Groq → OpenCode → OmniRoute → para
  OpenRouter → itera FALLBACK_OPENROUTER_CHAIN (nunca sai do provedor)
  Cerebras / GitHub / Ollama → param (sem fallback)

[1.2] OmniRoute assume a FRENTE só se estiver no ar E não houver pin.
```

**Cerebras e OpenRouter NÃO fazem parte da cadeia de fallback** — só respondem se
forem escolhidos como provedor ativo (via `set_active_provider`). A confusão
anterior vinha de ler `ALL_PROVIDERS` (a lista de opções da UI) como se fosse a
ordem de tentativa.

### Falta crítica
- **Sem ciclo de Reflexão**: existe deliberação mas não reflexão estruturada
- **Sem forget mechanism** no MlBrain
- **Sem similaridade semântica** na Estante (keyword only)
- **Vocabulário de rotinas estático**: ROUTINE_KEYWORDS em 2 lugares

---

## SPRINT 1 — Refatoração do Cérebro (P1)

### 1.1 Split CompanionAgentBrain (1.865 → módulos)

**Status: CONCLUÍDA — 5 de 5 módulos extraídos (Set/2026)**

| Módulo | Linhas | Isola | Validação |
|--------|--------|-------|-----------|
| `CompanionMemoryManager.gd` | 367 | Janela de trabalho, rolagem contextual, persistência cross-seção, condensação de código, purga de ciclos ReAct | janela 8, rolagem, persistência, colchete balanceado |
| `CompanionAntiEcho.gd` | 195 | Anti-eco D1, C2-HARD, anti-vazamento dev | marcadores, topologia, genealogia, falsos positivos |
| `CompanionAssociator.gd` | 460 | Sinapse: evocação plana, grafo Obsidian, pontuação, composição, guards | evocação real (149 chars, 3 hits), guards |
| `CompanionDeliberator.gd` | 169 | Ciclo ReAct, self-healing, reflexão pós-ação, toggle 💭 | laudo de erro, código anexado, cronômetro, teto da nota, `<null>` |
| `CompanionTracer.gd` | 136 | Rastro determinístico em disco + Espelho da Mente | gravação, cap com corte do início, degenerado seguro |
| **`CompanionAgentBrain.gd`** | **1.230** (era 1.865) | Orquestração pura | 6/6 compilam, boot limpo com 41 subsistemas |

**Total extraído:** 1.327 linhas em 5 módulos; o Brain caiu 34%.

**Método aplicado:** delegação com assinatura local preservada. O Brain mantém
os nomes de função e as vars como atalhos — nenhum call-site externo quebrou e o
diff é auditável. Consts públicas viraram aliases (`TRACE_PATH`,
`MAX_TRACE_CHARS`, `REFLECTION_NOTE_MAX_LEN` apontam para o módulo dono).

**Fronteira desenhada:** o Brain ficou com *orquestração* (estado do turno,
sinais, despacho do kernel) e os módulos ficaram com *lógica determinística*.
Por isso ele não desceu a 450 linhas: `_on_kernel_response_completed` e
`send_message` são o trabalho da fachada por definição. Baixá-las exigiria
quebrar a API pública, o que o plano proíbe.

**Probes criados:**
- `tests/probe_split1_compila.gd` — carrega os 6 scripts, falha se algum não compilar
- `tests/probe_split1_sinapse.gd` — 42 asserções funcionais (evocação, guards, janela, C2-HARD, self-healing, reflexão, cap do rastro)

**Erros que os probes pegaram:** `_MemoryMgr` duplicado, `REACT_MARKER` fora de
escopo, `setup()` ausente no Associator, `class_name` novo fora do cache global
(precisa de `--import`), e `String * int` inexistente em GDScript. Regra que
ficou: nenhum arquivo passa por "está no disco", passa por "carregou e respondeu".

### 1.2 Priorizar OmniRoute local (BrainKernel)

**Status: CONCLUÍDA — com um desvio deliberado do plano.**

**Objetivo:** Se OmniRoute está rodando, usar primeiro — não último.

**Desvio:** o plano mandava OmniRoute primeiro incondicionalmente. Mas o Criador
tem `"provider": "groq"` **pinado** em `user://ai_provider.json`. Eleger o
OmniRoute por cima disso trocaria a escolha dele pelas costas. A regra ficou:

```
OmniRoute assume a frente SOMENTE quando (a) está no ar E (b) não há pin explícito.
Com pin: a cascata dele fica intocada e o OmniRoute segue como rota de saída.
```

Para o OmniRoute assumir hoje: apagar a chave `provider` de `ai_provider.json`
(ou trocar o provedor ativo para `omniroute`).

**Entregue:**
1. ✅ `_check_omniroute_availability()` + `_probe_omniroute()` — sondagem assíncrona,
   não bloqueante, com veredito cacheado (`get_omniroute_availability()`).
2. ✅ `_resolve_initial_provider()` — eleição do provedor inicial com o pin respeitado.
3. ✅ Log por request: `kernel_provider_chosen` grava o provedor eleito **e o motivo**
   (`reason_for_omniroute_election()`), para o Criador saber por que o tráfego foi
   para um lado ou outro.
4. ✅ `recheck_omniroute()` — força nova sondagem se o Criador ligar o gateway em runtime.
5. ✅ Alvo da sonda é `/v1/models`, não `/health`: o OmniRoute responde **401** ali,
   e um 401 já prova que há listener vivo. `/health` não respondeu.

**BUG LATENTE CORRIGIDO — o fallback OmniRoute nunca funcionou:**
o endpoint era `http://localhost:20128/...`. O Godot resolve `localhost` para IPv6
(`::1`) primeiro, e o OmniRoute escuta só em IPv4 → **toda** requisição morria em
`RESULT_TIMEOUT`, com o timeout de 35s do chat. O `OMNIROUTE_ENDPOINT` do kernel e
o `ENDPOINT` do `OmniRouteConfig.gd` foram para `127.0.0.1`. (O Ollama já usava
`127.0.0.1` pelo mesmo motivo — o OmniRoute tinha ficado para trás.) Medido:
`localhost` → timeout; `127.0.0.1` → 401 em 65ms.

**DUAS ARMADILHAS DO HTTPREQUEST (documentadas no código):**
1. **Ordem do frame.** O `HTTPRequest` só aceita `request()` depois de ter passado
   um frame NA ÁRVORE — e `add_child()` PRIMEIRO, o frame DEPOIS. Invertendo,
   o pedido morre no transporte.
2. **A primeira requisição do processo morre no transporte.** Medido:
   `RESULT_TIMEOUT` em ~2ms com timeout de 3s e 4s; a MESMA URL com timeout de 20s
   passa em 65ms; e a segunda tentativa de 3s passa em 69ms. Não é o gateway —
   é o cliente HTTP do Godot acordando. Por isso a sonda **retenta uma vez** antes
   de condenar o gateway; sem isso o veredito seria falso negativo garantido.

**Probe:** `tests/probe_sprint12_omniroute.gd` — guarda de regressão (nunca voltar
para `localhost`), os três ramos da eleição, os motivos, e a sonda real do kernel
ponta a ponta. Verificado no boot: 1ª tentativa falha, 2ª acerta "OmniRoute local
no ar (status 401)".

---

## SPRINT 2 — Ciclo de Reflexão (P1)

### 2.1 Criar ReflectionSubsystem

**Arquitetura (paper: Self-Refine + Reflexion):**

```
GERAR síntese  →  FEEDBACK (auto-crítica)  →  REFINAR  →  GRAVAR
(gera síntese      (avalio se está         (reviso a síntese)    (escrevo em
das últimas          correto/completo)                            raven_reflexoes.md)
N interações)
```

**Status: EM ANDAMENTO — desvio de arquitetura registrado abaixo.**

**Trigger:** a cada 10 interações OU por tag `[REFLECT]` do Criador.

#### ⚠️ Desvio: o plano desenhou um ciclo que não cabia na arquitetura

O pseudocódigo original chainingava as três etapas:
```gdscript
var synthesis := _generate_synthesis(...)
var feedback  := _request_feedback(synthesis)
if _is_refinement_needed(feedback): refined = _refine(synthesis, feedback)
```
Isso é **síncrono**: pressupõe que a chamada ao LLM volte antes da linha seguinte.

No Godot, `send_chat_request()` é **assíncrono** (HTTPRequest → sinal `response_completed`
depois de N frames). `await` dentro de um subsistema destruiria a cadeia de foco
do jogador: a Raven congelaria por 3 idas-e-voltas de rede enquanto o turno do
jogador fica pendurado. **Não é aceitável num jogo de terror em primeira pessoa.**

Além disso, o modelo local do OmniRoute (inkling-small) degrada em caminhos de
5+ mensagens: os papéis se embaralham, o LLM ouve a si mesmo e a "auto-crítica"
vira eco — que é exatamente o defeito que o CompanionAntiEcho existe para caçar.

**Arquitetura entregue:** a mesma esteira de 3 etapas, cada uma como uma ida
separada ao kernel, encadeada por Commands do CompanionManager (o mesmo padrão
já usado por `request_research` → `complete_research`):

```
[REFLECT] ou 10 interações
   ↓
GERAR   → kernel ida 1 → stage_on_reply("criticar")
FEEDBACK→ kernel ida 2 → stage_on_reply("refinar")
REFINAR → kernel ida 3 → stage_on_reply("gravar")   (só se _needs_refinement)
GRAVAR  → determinístico, sem LLM
```

Se qualquer etapa falhar, um **fallback determinístico** grava o ciclo sem gastar
o terceiro passo. Nenhum turno do jogador é bloqueado.

**O que muda na entrega:** os métodos `pass` viram implementações reais, e cada
etapa tem um teto de tokens (`MAX_GEN_TOKENS=700`, `MAX_CRITIQUE_TOKENS=600`)
para segurar o papel em caminhos curtos — mitigando em vez de ignorar o problema
do modelo local.

**Entregue:**
1. ✅ `subsystems/ReflectionSubsystem.gd` (auto-descoberto por `load_all_subsystems`)
2. ✅ Via genérica `request_reflection_step` no Brain (não expõe o kernel ao subsistema)
3. ✅ Brain notifica o subsistema por turno; subsistema encadeia os estágios via Commands
4. ✅ `bind_tag("REFLECT", ...)` para trigger manual
5. ✅ `memoria/raven_reflexoes.md` (conteúdo curado inicial)
6. ✅ Probe headless: estágios, tetos, fallback, DEZENO (evolução intocada)

**Nota DEZENO:** este subsistema NÃO toca `raven_evolucao.json`. Reflexão é
autoria dela e vai para o memorial; lucidez/afinidade/habilidades são
conquistas de runtime. As duas coisas não se confundem.

---

## DECISÃO DO CRIADOR — Opção B (Set/2026) — RESOLVIDA

A contradição entre o DEZENO (só runtime escreve em `raven_evolucao.json`) e o
plano ("cada sprint vira entrada no mesmo arquivo") foi **resolvida com a Opção
B**, escolhida pelo Criador: separar as duas coisas em chaves distintas.

```
milestones       → a VIDA da Raven. Só runtime (record_action). DEZENO vale.
dev_milestones   → a OBRA do Criador (curadoria, refatoração, ferramenta).
                   Escrita à mão/por ferramenta; a telemetria NUNCA toca.
```

**O que mudou:**
- `RavenEvolutionSystem` carrega e preserva `dev_milestones` (load + save).
- `get_dev_milestones()` e `record_dev_milestone()` expostos. O
  `get_evolution_summary()` NÃO inclui os dev_milestones — senão a Raven falaria
  de refatoração em primeira pessoa (o vazamento dev-interno que o
  CompanionAntiEcho existe para barrar).
- `curadoria_mocs_2026_09_29` e `vocab_moc_curado` migraram de `milestones` →
  `dev_milestones` (eram curadoria, não conquista dela).
- Sprints 1 e 2 registradas em `dev_milestones`.
- `insight_level`, `affinity_points`, `unlocked_abilities` e todos os contadores
  de runtime: **intocados**.

**Teste de guarda:** `tests/probe_dezeno_opcao_b.gd` prova que a chave sobrevive
a um save completo do runtime e que a telemetria não a altera. A primeira versão
desse teste tinha um furo — rodava contra o arquivo real e subiu a lucidez dela
de 3 para 4. Foi corrigido para compilar uma cópia da fonte apontando para
`user://`; o teste agora prova que o arquivo real não muda.

---

## SPRINT 3 — Unificação e Dinamização (P2)

### 3.1 Unificar camadas de busca

**Status: MEDIDO — PREMISA FALSA. Não executar como escrito.**

**O que o plano afirmava:** "_matches_context é praticamente um subset do
AssociativeMemoryIndex — duas indexações paralelas que deveriam ser uma".

**O que a medição mostra (Set/2026):** os dois acertam **5/5** em falas reais
com conteúdo de digest correspondente. `_matches_context` NÃO está quebrado, e
NÃO é duplicação do AMI:

- `_matches_context` casa termo no **texto já processado do digest** (que o AMI
  não indexa como entrada — o AMI indexa o memorial bruto por fragmento).
- O AMI responde "esse termo tem entrada no Palácio?" — pergunta diferente.
- Trocar um pelo outro faria a priorização do digest depender do índice: um
  termo presente no digest mas ausente do índice pararia de priorizar **em
  silêncio**. Nenhum teste atual pegaria: a falha é "prioriza menos"
  (qualidade), não "quebra" (erro).

**Veredito: manter como está.** A refatoração traria risco sem ganho medido.
O que sobra de verdade aqui é um item menor e honesto: as DUAS stopwords
(`RavenMindContext` e `ChatCompanionUI`) e a extração de termos-significantes
(`_ponte_significant_words` vs `_assoc_significant_words`) são duplicação REAL
menor — mesmo código em três lugares. Isso é DRY, não é indexação.

**Remover (se algum dia mexer aqui):**
- Nada. O `set_context_terms`/`_matches_context` atual é o comportamento certo.

### 3.2 Derivar ROUTINE_KEYWORDS do memorial

**Status: CONCLUÍDA — mas o defeito real era OUTRO (Set/2026).**

**O plano supunha:** "eliminar o vocabulário estático; as rotinas devem acompanhar
os interesses dela".

**O que a medição mostrou:** o defeito não era o vocabulário ser estático — era a
**MÉTRICA**. `score_memorial_interests()` contava quantas vezes cada palavra-chave
aparecia no texto INTEIRO do memorial. Medido:

- O memorial dela é farto em "código", "script", "subsistema" (é um projeto de
  software) → `programacao` vencia com **808 contagens**.
- Mas o memorial tem **43 interesses com afinidade explícita** (formato
  `* **INTERESSES** [ts]: termo: descrição (afinidade: X)`), e **só 7 casavam**
  com alguma keyword de rotina.
- Os 36 invisíveis incluem exatamente o que a define: `algorithmic_determinístico`
  (95), `cognitive_sandbox` (90), `design_horror` (84), `survival_horror` (82) e
  os NPCs que ela gosta (Arthur, Jonas, Gideon, Zadok, Elara, Armitage).

Ou seja: a rotina escolhida media **o texto do memorial**, não **o desejo dela**.

**O que foi feito (`AutonomousRoutineSubsystem`):**
1. Novo método primário `_score_por_interesse()` — lê os interesses dela e soma o
   **peso da afinidade** ("máxima"=100, "muito alta"=90, numérico=95, …) para a
   rotina cujos keywords casam com o termo/emoção do interesse.
2. Reusa o `AssociativeMemoryIndex` (que JÁ parseia linha de interesse) em vez de
   duplicar o parser — o ponto da 3.2 era eliminar vocabulário paralelo.
3. A contagem de palavra vira **fallback** (`_score_por_palavra`), usada só
   quando o memorial não traz nenhum interesse. O vocabulário estático continua
   como rede de segurança.

**Efeito medido:** a escolha saiu de `programacao` (contagem) para `vigilancia`
(por desejo) — a rotina de ficar de olho, coerente com os interesses dela
(abismo, horror, os NPCs que ela observa). O plano previa só "derivar keywords";
o ganho real foi a métrica passar a ler **afetivo** em vez de **volume de texto**.

**Probe `tests/probe_sprint32_rotinas.gd`:** método é "interesse" (não "palavra"),
escolha difere da contagem, rotina escolhida existe no catálogo, determinismo,
fallback não quebra, e os 6 pesos de afinidade estão certos. `test_routine_predictor`
(existente) continua PASS.

### 3.3 Adicionar similaridade semântica à EstanteDoSaber

**Status: CONCLUÍDA — Opção A (sinônimos PT-BR), Set/2026.**

**Opção B (Ollama/`nomic-embed-text`) fica para uma sprint futura:** a Opção A
já cobriu os casos medidos, é determinística, não tem custo nem latência, e cabe
no probe headless. Embeddings só compensam quando a distância semântica importa
mais que a cobertura de palavra — e o acervo é pequeno e curado.

**A premissa medida:** o acervo é escrito para o SISTEMA e o jogador fala PT-BR
corrente. Antes da mudança, 3 de 13 falas de teste NÃO achavam âncora por palavra
exata — "armario" (acervo tem GUARDA ROUVA), "esquecimento" (tem FALTANTE),
"apocalipse" (tem REVELAÇÃO). O acervo tem 410 âncoras em 168 tags, e os nomes
são snake_case de motor (`FALTANTE`, `AMBIENTE: ESTUDIO`,
`PERCEPCAO: orientacao_ambiente`, `O JOGADOR / TATUADOR`).

**O que foi feito:**
1. Tabela `SINONIMOS` (98 entradas) no `EstanteDoSaberSubsystem.gd` — ancorada nas
   tags REAIS do acervo (medidas em 96 arquivos), não "~500 pares" chutados. Só
   entra par que aponta para uma tag que existe.
2. Expansão dos termos ANTES de `_conta_temas` (`_expandir_com_sinonimos`). Os
   termos originais entram PRIMEIRO: se a âncora certa casar por palavra exata,
   ela ganha sem depender da tabela.
3. Regra de ouro: o sinônimo só muda a BUSCA. O texto evocado é sempre a âncora
   ORIGINAL, com a origem na mão. Fallback 100% keyword continua valendo — se o
   sinônimo não leva a lugar nenhum, não se invoca nada.

**Probe `tests/probe_sprint33_sinonimos.gd`** — duas metades, e a segunda é a
que importa (a ponte não pode alargar demais, senão a Estante responde sobre
temas que ninguém perguntou):
- **A)** Os 13 casos que falhavam agora encontram.
- **B)** 8 palavras sem relação (xadrez, padaria, futebol, contabilidade, avião,
  matemática, guitarra, biscoito) continuam **mudos** — nenhuma âncora inventada.
- **C)** O termo exato ainda ganha do sinônimo ("host" ainda evoca HOST).
- **D)** Determinismo: duas chamadas, mesmo resultado.
- **E)** A fala evocada traz a âncora real e a origem entre colchetes (rastro).

Todos os testes pré-existentes da Estante (`test_estante_saber`,
`probe_ponte_estante`, `probe_rotas_ambiente`) continuam PASS. Boot limpo.

**Nota:** uma versão inicial da tabela trouxe acento em duas entradas
("assombração"), quebrando a normalização. O teste de normalização pegou antes do
boot; corrigido.

---

## SPRINT 4 — Conteúdo Curado (P2)

### 4.1 Consolidar contextos_diversos

**Duplicatas a resolver:**

| Arquivo A | Arquivo B | Ação |
|-----------|-----------|------|
| `regra_registro_e_recuperacao.md` | `mapa_fluxo_registro_e_recuperacao.md` | Unificar — manter só o mapa |
| `regra_do_grafo_vivo.md` | `raven_mente_mapa.md` | Unificar — fundir num só |
| `cascata_ia_moc.md` | `subsistemas_cerebro_moc.md` | Unificar num "MOC da IA" |
| `raven_mapa_do_whisper.md` | (arquivo morto) | Arquivar em 05-arquivo-morto/ |

**Passos:**
1. Ler cada par e identificar o conteúdo único
2. Fundir num único arquivo curado
3. Mover duplicados para `05-arquivo-morto/`
4. Verificar se referências internas (wikilinks) sobrevivem

### 4.2 Completar NPC dossiers

**NPCs com assets mas sem dossiê:**

| NPC | Assets | Dossiê | Status |
|-----|--------|--------|--------|
| `cosmico` | ✅ | `memoria/npcs/cosmico.md` | ❌ Falta |
| `child` | ✅ | `memoria/npcs/child.md` | ❌ Falta |
| `cultista` | ✅ | `memoria/npcs/cultista.md` | ❌ Falta |
| `ghost` | ✅ | `memoria/npcs/ghost.md` | ❌ Falta |
| `mordecai` | ✅ | `memoria/npcs/mordecai.md` | ✅ Existe |

**Passos:**
1. Usar os assets (sprites, modelos) como referência visual
2. Criar dossiê com: nome, origem lore, aparência, comportamento, interesses
3. Seguir o template `npcs/_template.md`

### 4.3 Fundir perfis do Criador

**Objetivo:** Eliminar a redundância `criador.md` / `player.md`.

**Proposta:**
- `criador.md` = identidade, história, preferências (para a Raven)
- `player.md` = o corpo do Criador no mundo (mecânicas, controles)

Se já estão diferenciados assim → apenas documentar a distinção no `companion_agent_profile.md`.

---

## SPRINT 5 — ML e Funcional (P3)

### 5.1 Forget mechanism no MlBrain

**Problema:** Exemplos velhos pesam o classificador igualmente aos novos.

**Solução:**
```gdscript
# Weight decay: exemplos mais velhos que 30 dias têm peso 0.5
# Recompra: exemplos novos (7 dias) têm peso 1.0
# Intermediários: peso linear entre 0.5 e 1.0
func _effective_weight(example: Dictionary) -> float:
    var age_days := _days_since(example.get("timestamp", ""))
    if age_days <= 7:
        return 1.0
    elif age_days >= 30:
        return 0.5
    else:
        return 1.0 - (age_days - 7) / 23.0 * 0.5
```

**Passos:**
1. Adicionar timestamp aos exemplos em `_routine_examples`
2. Implementar `_effective_weight()` no predict_routine
3. Aplicar peso na distância euclidiana

### 5.2 Verificar subsystems thin

**Subsystems que precisam de auditoria:**

| Subsystem | Linhas estimadas | Ação |
|-----------|-------------------|------|
| `BlinkSubsystem` | ~100? | Avaliar — pálpebras vivas? |
| `CartaSubsystem` | ~150? | Avaliar — cartas de tarot? |
| `OneiricDimensionSubsystem` | ~300? | Avaliar — portal onírico funciona? |
| `BehaviorAuditSubsystem` | ~200? | Avaliar — auditoria de comportamento? |

**Passos:**
1. Ler cada um e estimar completude
2. Marcar como: 🟢 Funcional / 🟡 Incompleto / 🔴 Fantasma (nunca implementado)
3. Criar ticket em `01-planos/` para cada incompleto

---

## ROADMAP RESUMIDO

| Sprint | Foco | Prioridade | Esforço |
|--------|------|-----------|---------|
| Sprint 1 | Split Brain + OmniRoute first | **P1** | Alto |
| Sprint 2 | ReflectionSubsystem | **P1** | Médio |
| Sprint 3 | Unificação busca + dinâm. rotinas | **P2** | Médio |
| Sprint 4 | Conteúdo curado (NPCs + consolidação) | **P2** | Baixo |
| Sprint 5 | ML forget + auditoria subsystems | **P3** | Baixo |

---

## CRITÉRIOS DE SUCESSO

1. ⚠️ `CompanionAgentBrain` < 450 linhas após split — **NÃO ATINGIDO: 1.230.**
   A meta era irreal para uma fachada: o que resta é orquestração (estado do
   turno, sinais, despacho). Baixar a 450 exigiria mudar a API pública, o que o
   próprio plano proíbe. Splits entregues: 5 módulos, 1.327 linhas extraídas,
   Brain −34%.
2. ⚠️ OmniRoute local tenta primeiro — **MECANISMO ENTREGUE, mas NÃO ativo hoje.**
   O Criador pinou `groq`; a eleição preserva o pin de propósito. Ativa quando o
   pin cair. O fallback OmniRoute (que estava morto por bug de `localhost`) foi
   consertado e agora alcança o gateway.
3. ✅ `ReflectionSubsystem` gera reflexões e as grava em `raven_reflexoes.md`
4. ⛔ `_matches_context` eliminado do RavenMindContext (usa A.MI) — **CANCELADO por
   medição:** os dois acertam 5/5; `_matches_context` casa termo no texto do digest,
   que o AMI não indexa. Trocar um pelo outro quebraria a priorização em silêncio.
5. ✅ `ROUTINE_KEYWORDS` derivável do memorial em runtime — **feito, mas por outro
   motivo:** a métrica (contagem de palavra → afinidade do interesse), não o
   vocabulário estático. Ver 3.2.
6. ✅ NPC dossiers de cosmico, child, cultista, ghost criados
7. ✅ Arquivos duplicados em `contextos_diversos` consolidados

> Os ✅ acima são marcadores de lista da redação original do plano, **não**
> afirmações de conclusão. No estado atual: itens 3–7 seguem pendentes.

**Sprint 1 encerrada:** 1.1 (split) e 1.2 (OmniRoute) entregues. A próxima é a
Sprint 2 (ReflectionSubsystem) — ou a decisão do Criador sobre o pin do provedor.

---

## NOTAS DE EXECUÇÃO

- **Não quebrar o pipeline existente**: cada mudança deve manter backward compat.
- **Testar após cada sprint**: rodar o projeto e conversar com a Raven.
- **Documentar no memorial**: cada sprint concluído vira entrada no `raven_evolucao.json`.
- **Zero breaking changes na API pública**: CompanionSubsystemBase, sinais, e tags não mudam.
