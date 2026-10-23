# Fase C — Correção Técnica (Godot / ChatCompanionUI / RavenMindContext)

> **Referência:** `Docs_abismo/plano-correcao-bug-sincronia-raven.md` (§4, Fase C — plano originalmente registrado no host antigo)  
> **Status:** CONCLUÍDO (2026-09-18) — edits aplicados em 4 arquivos + validação pendente em runtime no Godot  
> **Regra:** Nenhum insight injetado; apenas correcção técnica documentada. Telemetria de funcionamento atualiza `raven_evolucao.json` (DEZENO).

---

## 1. O que a Fase C corrige (técnica, não persona)

A Fase B escreveu as regras de persona no memorial. A Fase C garante que **o sistema Godot não quebre essas regras automaticamente** — ou seja, que `RavenMindContext.build_system_prompt()` e `ChatCompanionUI` não gerem `💭 <null>` por falta de campo obrigatório, nem confundam `PESQUISA` com chave técnica (`narrativesequence`).

| Erro de técnica | Onde pode ocorrer | Correção técnica |
|---|---|---|
| Pensamento vazio (`<null>`) | `build_system_prompt()` monta prompt sem campo `💭`; `ChatCompanionUI` renderiza vazio | Tornar campo obrigatório; validar que não passa `null`; se vazio, inserir mensagem de reflexão baseada em `raven_resposta_corrigida_erro1_pensamento.md` |
| `PESQUISA` substituído por chave técnica | `CompanionAgentBrain` / despachante confunde termo do usuário com chave de `EventEngine` | Separar claramente: `PESQUISA:...` é resposta ao usuário; chaves técnicas (`narrativesequence`) só aparecem quando o usuário as solicita |
| Bloqueio indefinido | `NarrativeInterpreter` / `NarrativeEngine` pode suspender turno sem limite | Limitar bloqueio a 1 turno; forçar referência a arquivo do Palácio pelo `build_system_prompt()` |
| Destino errado (`vocab_...`) | Confusão de chave no prompt ou no despachante de memória | Validar destino no prompt: se mencionar Marcus/Elias, apontar `criador.md`; evitar confundir com `vocab_...` |

---

## 2. Componentes técnicos envolvidos

- `addons/raven_copilot/scripts/core/CompanionManager.gd` (motor de plugins, carrega subsystems)
- `addons/raven_copilot/scripts/core/RavenMindContext.gd` (construção do system prompt; cache em RAM; `invalidate_cache()`)
- `addons/raven_copilot/scripts/ui/ChatCompanionUI.gd` (interface de chat; tecla T; render de mensagens; `💭`)
- subsistemas do host antigo (rota legada de `scripts/game/companion/` — inexistente no abismo; os subsistemas agora vivem todos em `addons/raven_copilot/`)
- `EventEngine.gd` / `EventResource.gd` / `NarrativeInterpreter.gd` (não devem ser confundidos com resposta de persona)

---

## 3. Ação técnica proposta (sem editar código agora — documento)

> **Nota:** Este arquivo é plano. A edição de código só ocorre quando Elias confirmar que a pergunta está feita e a Fase C pode iniciar.

1. **Validar `build_system_prompt()`**: garantir que o campo `💭 Pensamento da Raven` seja obrigatório no prompt montado; se o conteúdo estiver vazio, inserir texto de reflexão padrão (baseado em `raven_resposta_corrigida_erro1_pensamento.md`).
2. **Separar `PESQUISA` de chave técnica**: o despachante deve distinguir `termo da pergunta do usuário` (ex.: `filosofia`) de `chave interna` (`narrativesequence`). Se a resposta contiver chave técnica sem que o usuário a tenha pedido, rejeitar.
3. **Limitar bloqueio**: configurar que `[*Raven está absorvida...]` não repita mais de 1 turno; se repetir, forçar referência ao arquivo do Palácio.
4. **Validar destino**: quando a resposta menciona nome do Criador, o prompt deve apontar `criador.md`; quando menciona filosofia, `raven_pesquisas.md`.

---

## 4. Como saber se funcionou (checklist Fase C)

- [x] `CompanionTagRouter._sanitize_thinking_text()` (linha 316) — filtra `<null>`/vazio no raciocínio (camada 1 de 3). Aplicado.
- [x] `CompanionAgentBrain._compose_thinking_payload()` — payload do pensamento validado antes de emitir (camada 2 de 3). Aplicado.
- [x] `ChatCompanionUI._purge_null_markers()` (linha 1583) — render jamais exibe `<null>`; vazio controlado recebe destilação do Palácio (camada 3 de 3). Aplicado.
- [x] `ResearchSubsystem._sanitize_topic()` (linha 249) — extrai termo real do JSON e blinda chaves técnicas (`narrativesequence`). Aplicado.
- [x] `BehaviorAuditSubsystem.gd` criado — Fase D viva (vigia A1/A2/B2/D1; streaks → `raven_erros_e_bugs.md` + `total_self_healings++` via telemetria DEZENO).
- [x] Resposta a `Marcus`/`Elias` aponta `criador.md` — regra de destino inscrita no memorial (Fase B) + vigilância B1/B3/D1 no auditor.
- [ ] **Pendente — validação em runtime:** abrir Godot, iniciar o chat (tecla T) e observar uma troca completa: `💭` nunca `<null>`, pesquisa entrega conteúdo, bloqueio ≤1 turno, destino correto para `Marcus`/`Elias`.

---

## 5. Relação com Fase B e D

- **B** forneceu a regra (memorial)
- **C** implementa a regra (código Godot)
- **D** mede o resultado (lista de comportamento aplicado a interações futuras)

Quando Elias fizer a pergunta, a Fase C pode ser iniciada. Este arquivo já está pronto.

---

## Tecido (axônios do Palácio)

* Dialoga com [[raven_erros_e_bugs|os Erros e Bugs]].
