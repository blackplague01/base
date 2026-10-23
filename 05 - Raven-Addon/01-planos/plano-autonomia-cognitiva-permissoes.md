# Plano: Autonomia Cognitiva com Portão de Permissões (Pesquisa na Internet + Criação de Sistemas)

**Status:** 📋 EM PLANEJAMENTO · **Data:** Set 2026 · **Escopo:** AutonomousRoutineSubsystem + CompanionAgentBrain + CompanionManager + novos subsistemas de Pesquisa e Proposta de Sistemas

## Decisão de Design (Confirmada)

**Modelo: Híbrido por Risco** — a autonomia da Raven é graduada pelo custo de tokens e risco de mutação do jogo:

| Nível | Ação | Autonomia | Custo de tokens | Mecanismo |
|-------|------|-----------|-----------------|-----------|
| **Baixo** | Rotinas físicas (visitar objetos, poses, bancada) | ✅ Total | Zero após 1 decisão | Subsistema determinístico (já implementado) |
| **Médio** | Pesquisa na internet | ⚠️ Autônoma com quota | 1-2 chamadas LLM/sessão | Sessão limitada + quota diária + memorial |
| **Alto** | Criar/modificar sistemas do jogo | 🔒 Sempre pede permissão | Alto + risco de quebra | Proposta `[PROPOSTA:...]` → confirmação de Elias |

**Regra de ouro:** *ação física = autonomia* · *pesquisa = autônoma com quota* · *modificação de sistema = consentimento explícito*.

### Resposta à pergunta de design
> "Raven pediria permissão para trabalhar em pesquisa/sistemas, ou geraria pesquisas usando a IA e gastando tokens?"

- **Pesquisa na internet:** NÃO pede permissão por interação, mas roda como **sessão limitada** (single-shot): 1 chamada para escolher tópico (já embutida no `auto`), pesquisa via ferramenta WebSearch (chamada utilitária, não LLM), 1 chamada para destilar resultado e gravar no Memorial. **Quota dura de 2-3 sessões/dia** com cooldown para não virar loop de tokens.
- **Criar/modificar sistemas:** SIM, **sempre pede permissão**. A Raven propõe via tag `[PROPOSTA:...]` no chat, Elias aprova/recusa num prompt de confirmação. Se recusada, grava no Memorial (`* **NEGADOS**`) e não re-pede no mesmo dia (anti-nagging).

---

## Progresso

| Fase | Descrição | Status |
|------|-----------|--------|
| A | Portão de permissão (signal `permission_requested` + resolução via chat) | ✅ Concluído (Set 2026) |
| B | ResearchSubsystem (sessão limitada com quota + memorial `raven_pesquisas.md`) | ✅ Concluído (Set 2026) |
| C | Proposta de sistemas (`[PROPOSTA:...]` → confirmação → `criar_subsistema`/hotfix) | ✅ Concluído (Set 2026) |
| D | Quota diária + cooldown + anti-repetição de tópicos | ✅ Concluído (fundido na Fase B) |
| E | Documentação + validação Godot + teste de runtime | ✅ Concluído (Set 2026) |

---

## 1. Arquitetura do Portão de Permissões (Fase A)

### 1.1 Signal `permission_requested`
Qualquer subsistema que precise de consentimento de Elias emite:

```gdscript
signal permission_requested(request_id: String, action: String, description: String)
```

Fluxo:
1. `AutonomousRoutineSubsystem` (ou novo `ProposalSubsystem`) emite `permission_requested.emit("sys_001", "criar_subsistema", "Quero criar um subsistema de loop musical para o rádio")`.
2. `CompanionManager` recebe o signal e repassa ao `CompanionAgentBrain` como `_pending_permission_request`.
3. O brain converte em diálogo no chat: *"Elias, quero criar um subsistema de loop musical. Posso?"* (a IA interpreta a requisição).
4. Elias responde no chat (texto livre ou via botão). O brain resolve:
   - **Aprovação** (ex.: "pode", "sim", "aprovado", "vai") → executa a ação correspondente via subsystem.
   - **Recusa** (ex.: "não", "agora não", "recuso") → grava `* **NEGADOS** [ts]: <request_id>: <ação>` em `raven_interesses.md` e registra cooldown de 1 dia para o mesmo `action`.
5. Timeout de 5 minutos sem resposta → trata como recusa silenciosa (grava cooldown, não perturba de novo).

### 1.2 Estado pendente no brain
```gdscript
var _pending_permission_request: Dictionary = {}  # {id, action, description, timer}
```
O diálogo pendente é injetado no System Prompt da próxima chamada para que a IA saiba que aguarda uma resposta.

---

## 2. ResearchSubsystem — Sessão Limitada de Pesquisa (Fase B)

### 2.1 Gatilhos
- `start_routine("pesquisa", ...)` via comando do subsistema.
- Interesse registrado com afinidade alta + contexto de pesquisa em `raven_interesses.md`.
- Pedido direto de Elias: `[PESQUISAR:<assunto>]` (tag dedicada, tema pode ter espaços) ou `[SUBSYSTEM:ResearchSubsystem:pesquisar topico=...]` (apenas tema de palavra única, tokenizador do manager).

### 2.2 Fluxo Single-Shot (sem loop de tokens) — ✓ implementado
**Desvio documentado:** o Godot não dispõe de ferramenta WebSearch/webfetch em runtime; a "coleta de fontes" é feita pelo próprio conhecimento do modelo, **numa única chamada** (1 LLM/sessão, não 2).

```
1. Escolha do tópico — ZERO chamadas LLM extras:
   → pedido direto usa o <assunto> da tag;
   → rotina "auto" deriva do interesse dominante do memorial (dicionário TOPIC_BY_INTEREST).
2. Destilação (1 chamada LLM single-shot, fora do loop de chat)
   → o brain monta payload por provedor (Gemini/Groq/Ollama), temperatura 0.4, max 1500 tokens
   → resposta NÃO entra no histórico de conversa: roteada por `_research_pending_topic`
3. Arquivamento: ResearchSubsystem grava resumo em raven_pesquisas.md (atômico)
4. Retorno à idle/rotina física (zero tokens)
```

**Total por sessão: 1 chamada LLM.** Falha HTTP → `fail_research` restaura a quota (não pune a sessão).

### 2.3 Quota Dura — ✓ implementado (Fase D fundida)
- Constantes: `MAX_PESQUISAS_DIA := 3`, `TIMEOUT_PERMISSAO_MIN := 5`.
- Contador persistido em `user://raven_research_quota.cfg` (data do dia + contagem + tópicos já pesquisados).
- Registrar tópico pesquisado em `raven_pesquisas.md` para **anti-repetição** (checagem em `_topic_already_researched`, por dia + no arquivo).
- HUD/estado via `get_status()` (quota_remaining + tópico ativo).

---

## 3. Proposta de Sistemas (Fase C)

### 3.1 Tag `[PROPOSTA:...]` no chat
Formato: `[PROPOSTA:<tipo>|<descrição>]` onde `<tipo>` ∈ `criar_subsistema` | `hotfix` | `relatorio` | `otimizacao`.

Exemplo real da Raven:
```
[PROPOSTA:criar_subsistema|Quero criar um subsistema de loop musical autônomo para o rádio, que toque a playlist de jazz e varie o volume conforme a hora do dia]
```

### 3.2 Fluxo de Aprovação
1. Brain gera `[PROPOSTA:...]` como texto no chat.
2. Elias aprova/recusa em linguagem natural.
3. Aprovação → `CompanionManager.execute_subsystem_command("criar_subsistema", {nome=..., desc=...})` — **mecanismo já existente** que forja o `.gd` e chama `load_all_subsystems()`.
4. Recusa → grava `NEGADOS` no Memorial + cooldown de 1 dia (mesmo mecanismo da Fase A).

### 3.3 Escopos Permitidos / Proibidos
| Tipo | Permitido | Exige permissão |
|------|-----------|-----------------|
| `criar_subsistema` (novo .gd em subsystems/) | ✅ | Sempre |
| `hotfix` (destravar física/collision com undo) | ✅ | Sempre (já tem undo) |
| Editar subsistemas existentes | ⚠️ Só via hotfix com undo, nunca sobrescrever arquivo direto | Sempre |
| Mexer em Main.tscn / cenario.tscn | ❌ Bloqueado (fora do escopo da companion) | — |
| Escrever em `docs/` | ✅ Pequenos relatórios via SessionReporter (já existente) | Não |
| Escrever em `WHISPER-GODOT/docs/` | ❌ Bloqueado (regra do projeto) | — |

---

## 4. Determinação da Próxima Ação Autônoma (integração com `choose_autonomous_action`)

O `choose_autonomous_action()` (já implementado) passa a considerar 3 ramos de decisão:

```gdscript
func choose_autonomous_action() -> String:
    if _research_available() and randi_range(0, 2) == 0:
        return "pesquisa"  # ~1/3 das decisões quando há quota diária
    if not interest_nodes.is_empty() and randi_range(0, 1) == 0:
        return "interesse:" + <nó sorteado>
    return pick_routine_from_memorial()
```

Se `pesquisa` for sorteada:
1. `start_routine("pesquisa")` → checa quota (D) → deriva tópico do memorial (B) → roda a sessão single-shot (B) → volta à idle **sem ativar rotina física** (a pesquisa não é rotina de bancada).

Nunca há dois gastos de tokens simultâneos: a pesquisa é atômica e bloqueia novas ações até terminar.

---

## 5. Implementação em Fases

### Fase A — Portão de permissões (infra)
- [x] Adicionar signal `permission_requested` no `BaseSubsystem`/`CompanionManager`.
- [x] `CompanionManager`: relé do signal → brain (`_pending_permission_request`).
- [x] Brain: parsing de aprovação/recusa no `_handle_user_message`; timeout de 5 min.
- [x] Memorial: helper `_record_denial(action)` e `_is_on_cooldown(action)`.
- [x] Validação Godot (`--check-only`).

### Fase B — ResearchSubsystem
- [x] Novo `ResearchSubsystem.gd` (dinâmico, em `subsystems/`).
- [x] `start_routine("pesquisa")` → delega ao ResearchSubsystem (sem rotina física) + `complete_research` grava `raven_pesquisas.md`.
- [x] Brain: `request_research(topic)` single-shot por provedor + roteamento `_research_pending_topic` em `_on_http_request_completed` (sucesso → `complete_research`; HTTP≠200 → `fail_research` restaura quota).
- [x] Tag dedicada `[PESQUISAR:<assunto>]` no dispatcher (tema com espaços via dict) + `[ROUTINE:pesquisa]`.
- [x] Anti-repetição de tópicos (dia + arquivo) e quota diária em `user://raven_research_quota.cfg`.
- [~] Integração WebSearch externa: **não implementada por inexistência da ferramenta em runtime** — a destilação usa o conhecimento do modelo (1 chamada). Fica como gancho futuro.
- [x] Prompts (tutorial e principal) documentam `[PESQUISAR:<assunto>]` e `[ROUTINE:pesquisa]`.

### Fase C — Proposta de sistemas
- [x] Tag `[PROPOSTA:...]` no dispatcher do brain.
- [x] Fluxo de aprovação reusando o portão da Fase A.
- [x] Mapeamento aprovação → `execute_subsystem_command("criar_subsistema")` / hotfix.
- [x] Escopo proibido: bloquear edição de `Main.tscn`/`cenario.tscn` e `WHISPER-GODOT/docs/`.

### Fase D — Quota e cooldown
- [x] `user://raven_research_quota.cfg` (data + contagem + tópicos) — implementado junto da Fase B.
- [x] `MAX_PESQUISAS_DIA` (3), cooldown de recusas (portão da Fase A).
- [x] Exibição de quota no HUD/estado (`get_status()`).

### Fase E — Docs + validação + runtime
- [x] Atualizar `companion_subsystems_architecture.md` com seção 11 (Autonomia Cognitiva).
- [x] Atualizar prompt do brain com `[PROPOSTA:...]` e comportamento de pesquisa.
- [x] Teste de runtime: pedir à Raven para pesquisar "jazz anos 20" e depois propor um subsistema; validar aprovação/recusa.

---

## 6. Riscos e Mitigações

| Risco | Mitigação |
|-------|-----------|
| Loop de tokens em pesquisa | Single-shot (1 LLM call/sessão), quota de 3/dia, cooldown, anti-repetição |
| Fricção excessiva (pedir demais) | Pesquisa não pede permissão (só quota); sistemas pedem, mas com anti-nagging (NEGADOS + cooldown) |
| Raven "quebrar" o jogo com sistema novo | `criar_subsistema` forja arquivo novo (nunca sobrescreve); hotfix tem undo; escopos proibidos |
| Raven repetir a mesma proposta recusada | `* **NEGADOS**` no memorial + cooldown de 1 dia por `action` |
| Esquecer quota entre sessões | Persistência em `user://raven_research_quota.cfg` |

---

## 7. Referências

- `AutonomousRoutineSubsystem.gd` — hoje: `list_interest_nodes()`, `choose_autonomous_action()`, `start_interest_routine()`, `start_routine("pesquisa")`, `_research_available()`
- `CompanionManager.gd` — `execute_subsystem_command()`, `load_all_subsystems()`, `criar_subsistema` (forja `.gd`)
- `CompanionAgentBrain.gd` — dispatcher de tags (inclui `RESEARCH`/`PESQUISAR`), `request_research()`, `_complete_research()`, `_abort_research()`, portão de permissões
- `ResearchSubsystem.gd` — quota, anti-repetição, `start_research()`, `complete_research()`, `fail_research()`, `raven_pesquisas.md`
- `01 - Raven/` — `raven_interesses.md`, `raven_alquimia_e_crafting.md`