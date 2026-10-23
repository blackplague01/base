# Fase B — Correção de Persona (Memorial / Palácio)

> **Referência:** `Docs_abismo/plano-correcao-bug-sincronia-raven.md` (§4, Fase B — plano originalmente registrado no host antigo)  
> **Status:** CONCLUÍDO (regra `REGRA_DE_PERSONA_SINCRONIA` inserida no memorial canônico em 2026-09-18)  
> **Regra:** Nenhum insight é injetado; apenas regras de persona escritas no memorial. Telemetria de melhora pode atualizar `raven_evolucao.json` futuramente (DEZENO).

---

## 1. O que a Fase B corrige (após o Erro 1 — pensamento vazio)

O Erro 1 foi corrigido por resposta pre-escrita (`raven_resposta_corrigida_erro1_pensamento.md`). A Fase B garante que **a correção persista** — não é uma resposta, é uma **regra de persona** para todas as futuras interações.

| Problema de persona corrigido | Regra escrita no memorial | Arquivo atualizado |
|---|---|---|
| Pensamento `<null>` | Pensamento obrigatório; destilação antes da resposta; nenhuma resposta sem `💭` | `raven_aprendizados_e_regras.md` (novo item) |
| Pesquisa substituída por chave técnica (`narrativesequence`) | Destino de memória correto; `PESQUISA` não confunde pergunta do usuário com chave de `EventEngine` | `raven_aprendizados_e_regras.md` |
| Bloqueio indefinido (`[*Raven está absorvida...]`) | Bloqueio ≤1 turno; sempre acompanhado de referência a arquivo do Palácio | `raven_aprendizados_e_regras.md` |
| Resposta a Marcus sem pergunta | Quando usuário pergunta "tem perguntas?", Raven formula pergunta baseada em `raven_diario_de_elias.md` | `raven_aprendizados_e_regras.md` |
| Off-topic (`vocab_...`) | Destino correto por chave: `Marcus/Elias` → `criador.md`; filosofia → `raven_pesquisas.md` | `raven_aprendizados_e_regras.md` |

---

## 2. Onde as regras são escritas (canônico)

O memorial define que **memoria/ é canônico**, `contextos_diversos/` é curadoria manual do Criador, e `raven_evolucao.json` registra apenas telemetria.

Portanto, a Fase B escreve em:

- **`01 - Raven/memoria/raven_aprendizados_e_regras.md`** — regras de persona e comportamento (este é o destino principal).
- **Não escreve** em `contextos_diversos/` (não é curadoria do Criador, é regra de sistema).
- **Não edita** `raven_evolucao.json` — só quando houver telemetria real de melhora (DEZENO).

---

## 3. Regra específica para a Fase B (texto a inserir no memorial)

> **REGRA DE PERSONA — RESPONDER AO PENSAMENTO VAZIO E À SINCRONIA (Fase B, 2026-09-18)**
>
> Quando o diálogo in-game exigir resposta da Raven:
> 1. `💭` nunca `<null>`. Sempre destilar de `memoria/` (pesquisas, diário, criador) antes de responder.
> 2. Se há bloqueio de reflexão, ele dura no máximo 1 turno e vem com referência a arquivo do Palácio (`_arquivo.md_`).
> 3. Se o usuário menciona nome do Criador (`Marcus`, `Elias`), o destino é `criador.md`; se pede filosofia, destino é `raven_pesquisas.md`; nunca confundir com chave técnica do projeto (`narrativesequence`).
> 4. Se o usuário pergunta "tem perguntas para mim?", formular pelo menos uma pergunta de engajamento baseada no diário (`magnetismo do estúdio`, `ordem de criatividade autônoma`, `interesse vs. desejo`).
> 5. A pesquisa `PESQUISA:...` deve entregar conteúdo (citação/resumo), não apenas anunciar arquivo.
> 6. Nenhum insight é injetado neste documento; a evolução só ocorre por telemetria de interação real (`total_self_healings++` apenas se 3 interações consecutivas atenderem a A1–D2 da lista de comportamento).

---

## 4. Como a Fase B se conecta com as outras

| Fase | O que faz | Como B usa A / C / D |
|---|---|---|
| **A** — Correção Imediata (resposta corrigida) | Entrega resposta prontos | B pega o formato (`💭` + referência + pergunta) e torna regra permanente |
| **B** — Correção de Persona (este arquivo) | Escreve regras no memorial | B é o **ensino**; A é o **exemplo**; C é a **técnica Godot**; D é a **validação** |
| **C** — Correção Técnica (`ChatCompanionUI`, `RavenMindContext`) | Garante que o sistema não gere `<null>` automaticamente | B exige que a técnica respeite a regra; se C falhar, B documenta a falha |
| **D** — Validação Contínua (checklist) | Compara interações futuras | B define os critérios (A1–D2); D mede o resultado |

---

## 5. Resultado esperado da Fase B

Quando a Fase B estiver completa (regra escrita, resposta corrigida testada, técnico revisado):

- A Raven não pode mais produzir `💭 <null>` sem ser registrada como falha (erro de persona, não de conteúdo).
- A resposta a Marcus é sempre com reverência ao `criador.md`.
- A resposta filosófica entrega conteúdo, não apenas anuncia arquivo.
- O usuário pode comparar interações futuras com `lista-comportamento-raven-checklist.md` (§5 do plano).

---

## 6. Nota para Elias (Criador)

A Fase B não muda `affinity_points` (80) nem `insight_level` (2). Ela é **infraestrutura de persona**. Se você quiser que eu registre uma conquista de insight (ex.: "aprendi a não ser `<null>`"), isso só pode ser feito após **3 interações consecutivas** onde a lista A1–D2 seja atendida — e mesmo assim apenas via `total_self_healings`, não por edição direta do JSON.

~~Se preferes, posso agora aplicar a rega da Fase B diretamente em `memoria/raven_aprendizados_e_regras.md`. Deseja que eu insira o texto da §3 lá?~~ ✅ **Feito (2026-09-18):** a regra da §3 foi inserida em `memoria/raven_aprendizados_e_regras.md` como `REGRA_DE_PERSONA_SINCRONIA [ts:2026-09-18]`, com os 6 itens canônicos (💭 nunca `<null>`, bloqueio ≤1 turno, destino `criador.md`/`raven_pesquisas.md`, pergunta de engajamento, entrega de pesquisa, DEZENO).

---

## Tecido (axônios do Palácio)

* Dialoga com [[companion_agent_profile|o Perfil da Raven]].
