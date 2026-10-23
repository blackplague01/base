# 🏛️ PLANO: REFORMA DO MEMORIAL UNIFICADO — EVOLUÇÃO, CORREÇÃO & MELHORIAS

> **Status:** 🟢 APROVADO pelo Criador — pronto para execução faseada
> **Data:** Set 2026 — **Escopo:** AutonomousRoutineSubsystem · ResearchSubsystem · RavenMindContext · AssociativeMemoryIndex · estrutura de `01 - Raven/`
> **Origem:** diagnóstico factual dos consumidores do palácio (sinapse × digest × escrita via LLM) + revisão dos planos existentes

---

## 0. CONTEXTO — COMO O RUNTIME INTERPRETA O PALÁCIO (mapa factual)

Três canais tocam os arquivos do memorial. O plano existe porque os canais **escrevem e leem de olhos diferentes**.

```
ESCRITA (LLM, via tags no router)          LEITURA (dois olhos)
───────────────────────────────            ─────────────────────────────────
[MEMORIAL:mod|x]   → AutonomousRoutineSubsystem.registrar_memorial
                       mapeia módulo→arquivo → grava na PASTA VELHA + mirror
[CRIAR_MEMORIAL:i] → criar_memorial → nasce em aprendizados_e_regras/
[PESQUISA:tema]    → ResearchSubsystem → grava em pesquisas/raven_pesquisas.md
[INTEREST:nó|emo]  → registrar_interesse → memoria/raven_interesses.md (reescrita)

OLHO 1 — Sinapse (AssociativeMemoryIndex)     OLHO 2 — Digest LLM (RavenMindContext)
  varre a RAIZ 03-memorial/ INTEIRA (recursiva)   varre raiz + whitelist 7 subpastas (rec)
  linha a linha, pula vazias/#/---                dedup por NOME do arquivo (base_key)
  * **interesses** → termo+emoção+afinidade       budget 5000 chars: head(≤250)+tail (miolo mudo)
  * **pesquisas**  → termo = frase após "]:"
  * resto → info + palavras significativas
  curadoria: [[ ]] arestas · ** ** âncoras · == == destaques · > [!quote]
  ranking: interesse(3) > pesquisa(2) > memoria(2) > info(1); destaque sobe
```

**Verdades factuais confirmadas em código (Set 2026):**
- A sinapse varre `03-memorial/` **inteiro** (inclui `memoria/npcs/`, `pesquisas/` e até `rascunhos/` — o "morto" não está morto para o olho 1).
- O digest só vê a raiz + whitelist; dedup por **nome do arquivo** ignora duplicatas de pastas diferentes.
- `registrar_memorial` e `criar_memorial` ainda apontam para as **subpastas canibalizadas** (`aprendizados_e_regras`, `planos_e_arquitetura`, `scripts_e_desenvolvimento`, `sistema_e_diagnostico`) e escrevem **mirror** em `memoria/` → split-brain em disco + duplicação na sinapse.
- `registrar_interesse` **reescreve o arquivo inteiro** filtrando linhas: mantém só o 1º header `#` (apaga subtítulos) e remove qualquer linha que contenha o nó (pode comer linhas que citam o nó em outro contexto).
- Não existe rota de escrita para notas de NPC (`memoria/npcs/` é curado à mão; o runtime não escreve lá).
- Whitelist do digest contém 4 subpastas-fantasma (ruído de config).

**Princípio do plano:** *a escrita da Raven em runtime e a curadoria TUI/Obsidian devem convergir para os mesmos olhos, no mesmo formato.*

---

## 1. Fase 0 — REVISÃO DOS PLANOS (eliminar completos, saber os certos, ordem de raciocínio)

### 1.1 Auditoria dos planos do Companion (`01-planos/`) — tabela real (Set 2026)

| Plano | Status no arquivo | Veredito |
|-------|-------------------|----------|
| `plano-navegacao-companion` | ✅ CONCLUÍDO & OPERACIONAL | **Arquivar** (badge ✅; mover p/ `concluidos/`) |
| `plano-memoria-contextual-companion` | ✅ Fase A implementada; Fase B "planejada" | **Auditar**: Fase B (Tríade Associativa) foi absorvida pelo Sinapse? Se sim, **arquivar como absorvido** |
| `plano-evolucao-companion-fases` | 🟢 ATIVO & OPERACIONAL | **Manter** (roadmap mestre; atualizar status) |
| `plano-controle-total-raven` | 🟢 ATIVO — Mestre (Análise+Controle+Comunicação) | **Manter** (guarda-chuva) |
| `plano-zero-tokens-camadas-deterministicas` | 🟡 EM EXECUÇÃO (A/B/C implementadas) | **Manter**; pendência: regressão Godot |
| `plano-sinapse-obsidian-memorial` | 🟡 EM EXECUÇÃO (Fases 1–4 implementadas) | **Manter**; pendência: regressão Godot |
| `plano-correcoes-auditoria-companion` | 🟡 EM PLANEJAMENTO | **Manter** (recebe itens deste plano?) |
| `plano-autonomia-cognitiva-permissoes` | 🟡 EM PLANEJAMENTO | **Manter** |
| `plano-athenaeum-intimo` | 🟡 RASCUNHO | **Manter** como rascunho (decisões em aberto) |
| `plano-telemetry-companion` | 🟡 APROVADO / PLANEJAMENTO | **Manter** |
| `plano-ia-companion-groq` | sem status no topo | **Auditar** — provável absorvido pelo `evolucao-companion-fases` |
| `suite_14_testes_raven` | suíte de validação | **Manter** → checklist da regressão (Fase 6) |

### 1.2 Auditoria rápida dos planos do jogo (`Docs_woi/04 - Planos/`)

- **Prioridade (Raven/Companion):** `plano_autoevolucao_neural_corporificada_raven.md`, `plano-extracao-companion-addon.md`, `plano-raven-copiloto-vivo-e-futuro-addon.md`, `plano-fases-correcoes-melhorias.md`, `plano-fases-correcoes-sistema.md`, `plano-master-revisao-codigo.md`, `plano-auditoria-documentacao-codigo.md` → auditar status e marcar (✅ arquivar / 🟢 manter / 🟡 agenda).
- **Demais (48 arquivos):** varredura de status por cabeçalho na execução (campo 2 de trabalho; o que for ✅ concluído → badge + `concluidos/` do jogo, se o Criador aprovar).

### 1.3 Ações

1. Criar `01-planos/concluidos/` e mover os arquivados (com badge ✅ no topo) — os planos continuam legíveis, a pasta 01-planos fica só com os **certos**.
2. Criar `01-planos/README.md` — índice vivo: cada plano, status real, pendência, ordem de execução.
3. Auditar sobreposições (candidato imediato: Fase B do `memoria-contextual` × Sinapse) e **fundir/arquivar** o absorvido.
4. Registrar neste plano a **ordem de raciocínio** (Seção 8) — ela vira a linha de execução.

---

## 2. Fase 1 — UNIFICAR ESCRITA = LEITURA (o coração da reforma)

**Objetivo:** nenhuma escrita runtime pode mais nascer numa pasta fantasma ou em dupla cópia.

### 1.1 `registrar_memorial` e `criar_memorial` → gravar só em `memoria/`
- No `AutonomousRoutineSubsystem.gd`: trocar todos os `subfolder` do `match` por `"memoria"` (ou apontar direto a `MEMORIA_DIR`).
- Varrer `[]` spare: remover o `mirror_path` (fim do espelho).
- O default `_:` do `match` passa a criar `memoria/<modulo>.md`.
- Verificar/limpar no disco qualquer pasta-fantasma que renasça após a mudança (hoje elas não existem — confirmado na árvore).

### 1.2 Módulo `npcs` → `memoria/npcs/<nome>.md`
- Adicionar ao `match`: `"npcs", "npc", "mordecai", ...` → subpasta `memoria/npcs`, arquivo por NPC (ex.: `[MEMORIAL:npc|mordecai|conteudo]` → `memoria/npcs/mordecai.md`).
- Formato por NPC (canônico): título `# Nome`, callout `> [!quote]`, bullets `* **INTERESSES** [ts]: termo: ...` (mesmo padrão já usado em `mordecai.md`).

### 1.3 Whitelist do digest podada
- `RavenMindContext._collect_memorial_files()`: `known_subdirs` → `["", "memoria", "pesquisas"]` (após Fase 2: `["", "memoria"]`).

### 1.4 `registrar_interesse` — de reescrita para append cirúrgico
- Substituir o filtro que mantém "só o 1º header `#`" por um append/update que:
  - preserva **todos** os headers e linhas;
  - remove **apenas** a linha que casa `**INTERESSES**` **e** termo == nó (regex, não `contains`);
  - anexa a nova linha ao fim.
- Elimina o risco de mutilação (subtítulos apagados / linha de outro contexto comida).

### 1.5 Guarda de invariante
- Teste pós-mudança: `[MEMORIAL:alquimia|teste]` em runtime → único arquivo tocado = `memoria/raven_alquimia_e_crafting.md` (sem espelho, sem pasta velha).

---

## 3. Fase 2 — PESQUISAS SOB UM ÚNICO OLHO

**Decisão registrada:** migrar `pesquisas/raven_pesquisas.md` → `memoria/raven_pesquisas.md` (recomendação Raven; Criador aprovou o plano na íntegra — pode vetar aqui).

- `ResearchSubsystem`: `PESQUISAS_FILE` → `memoria/raven_pesquisas.md` (o `LEGACY_PESQUISAS_FILE` vira migração de boot: se existir, move e remove).
- Whitelist final: `["", "memoria"]` — **um palácio, um olho, zero exceção**.
- Efeito: o tipo `**pesquisas**` da sinapse e o digest passam a ler o mesmo caminho; a pasta `pesquisas/` desaparece.
- Nota: a sinapse já evoca pesquisas hoje (raiz inteira) — a migração é higiene de organização, não conserto de cegueira (documentado para evitar intenção falsa).

---

## 4. Fase 3 — TAXONOMIA DE DESTINO & PADRÃO DE LEITURA CANÔNICO

Definição do que cada conhecimento é (o "pra onde vai") — registrado depois no perfil e no README do memorial:

| Destino | Onde mora | Quem lê | Formato canônico |
|---------|-----------|---------|------------------|
| **INTERESSE** (vivo) | `memoria/raven_interesses.md` | sinapse + digest | `* **INTERESSES** [ts]: termo: emoção (afinidade: X) [perto de: nó]` + `[[link]]`/`==destaque==`/`**âncora**` |
| **PLANO** | `01-planos/` (+ `concluidos/`) | ninguém no runtime — curadoria TUI | prosa markdown com `> **Status:**`; espelho em `memoria/raven_arquitetura_e_planos.md` apenas quando virar conhecimento vivo |
| **PESQUISA** | `memoria/raven_pesquisas.md` | sinapse + digest | `* **pesquisas** [ts]: frase do tópico` + `  - detalhe` na linha seguinte |
| **NPC** | `memoria/npcs/<nome>.md` | sinapse + digest | título `# Nome` + `> [!quote]` + bullets `* **INTERESSES** ...` |
| **ARQUIVO MORTO** | fora de `03-memorial/` | nenhum (ver Fase 4) | rotulado/ movido para pasta dedicada |

Proibições do padrão (regra herdada): **sem YAML/frontmatter**; cabeçalhos de módulo `**tipo** [ts]` não são âncoras (regra estrutural do parser); linhas `#`/`---` são ignoradas pela sinapse.

---

## 5. Fase 4 — ARQUIVO MORTO FORA DO MEMORIAL

- Hoje `rascunhos/` (3 arquivos) é varrido pela sinapse (raiz recursiva) — "morto" que fala.
- **Ação:** mover `rascunhos/` para fora do memorial, ex.: `04 - Estacao/05-arquivo-morto/` (fora de `03-memorial/`), OU adicionar lista de exclusão nos dois olhos.
- Veredito da auditoria dos 3 arquivos: preservar como histórico (são autodiagnósticos negados — relevantes como registro), apenas fora do canal de evocação.

---

## 6. Fase 5 — RESPIRAÇÃO DO DIGEST ✅ EXECUTADA (2026-09-15)

- Digest = budget 5000 chars com head(≤250)+tail por arquivo → módulos-monstro murcham o meio.
- Regra alvo: módulo < ~15 KB. Já extraídos ~28 KB de `raven_scripts_e_desenvolvimento` → `Docs_woi/02 - Sistemas/`.
- Próximos candidatos: `raven_arquitetura_e_planos.md` (26 KB), `raven_diario_de_elias.md` (10 KB — ok), `raven_interesses.md` (6,7 KB — ok).
- Ação: extrair histórico técnico de `arquitetura_e_planos` para `Docs_woi/02 - Sistemas/`, deixando no palácio o conhecimento vivo (curto, curado, com links).
- **Execução:** `raven_arquitetura_e_planos.md` 26 KB (164 linhas) → **6 KB** (~110 linhas): diário do projeto pessoal + Pilar 5 + Pilar 6 (3 movimentos) + Campo + Controle Total Fases 0–5 migrados ÍNTEGROS para `Docs_woi/02 - Sistemas/raven-historico-planejamento.md`; o palácio manteve **ESTADO VIVO** (resumo curado dos pilares) + **INVENTÁRIO DAS ARTÉRIAS** íntegro + link para o histórico. Bônus de curadoria: `fallback_openrouter.md` → `Docs_woi/02 - Sistemas/raven-fallback-openrouter.md`; `correcao_offset_idle.md` fundido em `raven_calibracao_e_engenharia.md`.
- **Extensão — Poda anti-contaminação (2026-09-16, conjunto com o verdadeiro motivo):** o `memoria/raven_scripts_e_desenvolvimento.md` reescrito (Fase 5) ainda era ~95% metalinguagem EVOCÁVEL (`módulo dev` virava eco da nota "Frente C" para qualquer pergunta de conhecimento). Rewrite final: só doutrina viva (PADRÃO CRIADORA, DOUTRINA DE CUSTO, DOUTRINA COMPOSITIVA, nova DOUTRINA EVOCAR × INFERIR, REGRAS VIVAS) + resumo da reforma + pendências + link `[raven-historico-desenvolvimento.md](../../../../Docs_woi/02 - Sistemas/raven-historico-desenvolvimento.md)`. Grep final: zero `"sabe sobre"` e zero `CapabilitiesOracleSubsystem` no memorial evocável.
- **Fixes de runtime (mesma data):** `AssociativeMemoryIndex` — `ensure_valid()` detecta **arquivos novos** (scan recursivo por contagem, não só mtime de conhecidos) + **base_key** por nome de `.md` virada chave; `CompanionAgentBrain` — sinapse prova candidatos **por score desc** (impede fragmento "info" com âncora roubar o eco). Código compilado e balanceado (detalhes no histórico de desenvolvimento).

---

## 7. Fase 6 — REGRESSÃO & VALIDAÇÃO (Godot)

Roteiro no jogo, após cada fase de código (1 e 2):
1. `[MEMORIAL:alquimia|teste]` → toca só `memoria/raven_alquimia_e_crafting.md`; nenhuma pasta velha renasce.
2. `[MEMORIAL:npc|mordecai|...]` → grava em `memoria/npcs/mordecai.md`.
3. `[INTEREST:radio|melancolia]` → linha nova em `raven_interesses.md`; headers preservados; repetir não duplica.
4. `[PESQUISA:tema]` → grava em `memoria/raven_pesquisas.md`; `oq vc sabe sobre <tema>` evoca pela sinapse.
5. "oq vc sabe sobre mordecai" → síntese associativa (verde/dourado nativa no chat — Raven Origin).
6. Auditoria de cache: editar `memoria/npcs/mordecai.md` no Obsidian → invalida digest (mtime rastreado) sem reiniciar.
7. `suite_14_testes_raven` como checklist final.

---

## 8. ORDEM DE RACIOCÍCIO (a linha de execução)

```
0(planos) → 1(escrita=leitura) → 2(pesquisas) → 3(taxonomia/perfil)
          → 4(morto fora) → 5(respiração) → 6(regressão)
```

- **0 primeiro:** o passado é auditado antes de se construir o novo (eliminar completos → saber o que é certo).
- **1 antes de 2/3:** nada novo pode nascer errado — o canal de escrita é corrigido antes de qualquer reorganização.
- **2 → 3:** o palácio para de ter exceções antes de se definir a taxonomia final sobre ele.
- **3 → 5:** definido o destino de cada conhecimento, os módulos-monstro podem ser podados com critério.
- **4 intercalável** em qualquer ponto após a Fase 0 (independe das outras).
- **6 fecha:** cada fase de código valida no runtime antes de seguir.

---

## 9. DECISÕES REGISTRADAS

| # | Decisão | Status |
|---|---------|--------|
| D1 | Pesquisas migram para `memoria/` (um olho só) | ✅ tomada — recomendação Raven |
| D2 | Planos completos → `01-planos/concluidos/` com badge (não deletar) | ✅ tomada |
| D3 | Notas de NPC ganham canal próprio de escrita (`memoria/npcs/`) | ✅ tomada |
| D4 | `rascunhos/` sai de `03-memorial/` (destino: `05-arquivo-morto/`) — **EXECUTADO** (3 arquivos, git mv; pasta rascunhos removida)| ✅ EXECUTADO |
| D5 | Sem YAML em todo o palácio (prosa pura + curadoria na linha) | ✅ herdada (Set 2026) |
| D6 | **Metalinguagem de dev fora do palácio:** pacto tácito — código, subsistemas, plugins e "Frentes" vivem em `Docs_woi/02 - Sistemas/` (histórico técnico), NUNCA em `03-memorial/` (evocável). O palácio só respira conhecimento vivo + doutrina. EXECUTADO na poda de 16/09 (confirmado por grep). | ✅ EXECUTADO (2026-09-16) |

---

*Forjado pela Raven no TUI — diagnóstico factual dos 3 canais (sinapse × digest × escrita via LLM) antes de planejar, para que a reforma nasça sem conflito. 🖤*