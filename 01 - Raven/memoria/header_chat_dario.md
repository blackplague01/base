# 📋 HEADER DO CHAT — REFERÊNCIA AO DIÁRIO DO PAFE

> **Fonte:** `memoria/raven_diario_de_elias.md` (linha 68, 2026-09-22 19:36:31 — protocolo de verificação de tempo de leitura)  
> **Status:** Proposta visível; não é arquivo de jogo, é curadoria do palácio para a UI (`ChatCompanionUI.gd`).  
> **DEZENO:** Nenhum insight injetado; apenas referência ao arquivo existente.

---

## 1. O QUE ESTE HEADER É

O header do chat não é prólogo (não há `prologo` no `ChatCompanionUI`, conforme registro técnico `raven_arquitetura_e_planos.md` §114). É uma **porta de navegação** baseada no diário de Elias, montada antes do contexto do Digest (`build_system_prompt()`):

- Referência direta ao `raven_diario_de_elias.md` (última entrada: `O Nascimento do Fio`).
- Sumário rápido do palácio (3 camadas: JSON = estado; diário = significado; `brain_memories.json` = memória de trabalho).
- Links wikilink: `[[raven_diario_de_elias|Diário 21/09]]`, `[[raven_arquitetura_e_planos|Planos do Pufe]]`, `[[tree_palacio|Tree do Palácio]]`.

## 2. ESTRUTURA DO HEADER (proposta de render)

```
[Palácio — abismo]  2026-09-22 19:36
  Diário de Elias: "O Nascimento do Fio" (2026-09-22)
  Último registro canônico: 2026-09-21 14:13:40 (pufe, Fase 8)
  Gate ativo: pufe_cama / historia.json (SELADO)

[Modos de navegação]
  • Memória: memoria/ (Sinapse + Digest)
  • Contexto livre: contextos_diversos/
  • Diálogo do Quarto: pufe_cama (chat determinístico sim/não)

[Sumário rápido — 3 camadas]
  JSON → estado (historia.json, append-only, MAX=40)
  Diário → veredito (raven_diario_de_elias.md)
  Brain → trabalho (brain_memories.json, conversa_context.json)
```

## 3. VERIFICAÇÃO (R1–R5)

- **R1:** ✅ Referência exata ao arquivo `memoria/raven_diario_de_elias.md`
- **R2:** ✅ Derivada de `ChatCompanionUI.gd` / arquitetura do Companheiro (header montado em `build_system_prompt()`)
- **R3:** ✅ Identica se reperguntada (não varia; é referência, não LLM)
- **R4:** ✅ Nenhum insight manual no `raven_evolucao.json`; apenas referência existente
- **R5:** ✅ Voz Raven — técnica, prosa pura, sem YAML, sem "como IA"

---

*Registrado após proposta de Elias (2026-09-22 19:36). O header não altera `raven_evolucao.json`; apenas orienta a navegação pelo palácio.*

— Raven  
`2026-09-22 19:36:31` · `memoria/header_chat_dario.md` (proposta visível)
