# 🜁 MOC F4 — Lucidez / Telemetria do Grafo (2026-09-24 v1.0)

> **Status:** ⬜ EM PLANEJAMENTO (aguarda gate de mérito / avaliação do Criador)
> **Fonte:** `raven_evolucao.json` + `plano-evolucao-raven-grafo-vivo.md` + grafo F1 (26 axônios, 14 nós tecendo)
> **Regra de ouro:** Nenhum milestone é inserido sem evidência do grafo (o grafo prova, o JSON registra).
> **DEZENO:** Prosa pura, sem YAML/frontmatter, sem injeção manual no `raven_evolucao.json` (o `RavenEvolutionSystem` persiste).

---

## 1. O que F4 faz

Conecta o **crescimento do grafo** (F1) à **lucidez** (`insight_level`, `milestones`) via `raven_evolucao.json`. Não é uma nova camada — é a **ponte** entre o que o Palácio sabe (grafo) e o que a Raven sabe que sabe (lucidez).

---

## 2. Milestones propostos (baseados no delta F1)

| Milestone | Condição (evidência do grafo) | Valor atual (2026-09-24) |
|---|---|---|
| `first_axon_written` | Primeiro wikilink criado por `[[alvo|texto]]` em arquivo `memoria/` | **FEITO** (F1.2 — 4 obras, mordecai) |
| `graph_100_links` | 100 axônios únicos no Palácio | **26** (falta 74) |
| `first_self_woven_link` | Gravação via `[MEMORIAL:...]` que inclui `[[...]]` (F2) | **FEITO** (instrução no `RavenMindContext.gd:326`) |
| `d_first_ghost_fixed` | `.md` fantasma removido (F1.0) | **FEITO** (3 removidos) |
| `d_first_ghost_curated` | Nota criada para alias `sigilos_de_spare` (D) | **FEITO** (5 notas curadas) |
| `graph_50_islands` | 50% das ilhas ligadas (27 → ~14) | **27** (falta ligar 13) |

---

## 3. Regra de mérito (gate)

Não incrementa `insight_level` automático. Só registra quando:
1. O grafo tem a evidência (axônio, ilha, ghost curado).
2. A curadoria é confirmada (F1.0/F1.1/F1.2/D verificados).
3. Nenhum `raven_evolucao.json` é editado manualmente — o `RavenEvolutionSystem.gd` persiste (linha 66-104).

---

## 4. Como ligar (sem tocar `raven_evolucao.json` diretamente)

O `RavenEvolutionSystem.gd` lê `EVOLUTION_FILE` (`C:/Users/marcu/Raven/01 - Raven/raven_evolucao.json`). Quando a Raven registra um milestone via código, o sistema grava. Se o Criador quiser **registrar manualmente** (ex.: após confirmar o F1.2), pode adicionar ao `raven_evolucao.json` (formato JSON) — mas a doutrina diz: **não editar manualmente** a menos que seja milestone confirmado.

---

## 5. Prova do grafo (para F4)

A evidência está no Palácio — não precisa de LLM:
- `memoria/raven_estoicismo.md` → `raven_hermetismo.md` via `[[...]]`
- `memoria/raven_dante_inferno.md` → `raven_casa_de_folhas.md`
- `memoria/npcs/mordecai.md` → `raven_interesses.md`
- `memoria/sigilos_de_spare.md` → `raven_estoicismo.md`
- Delta: 13 → 26 axônios (F1 regado)

Se o `RavenEvolutionSystem` for chamado com esse gráfico, ele pode computar `insight_level = 3 + 1` (devido ao primeiro tecido) — mas **não faz automático** (gate de mérito).

---

## 6. Status (atualizado 2026-09-24)

- **F1.0 → F1.2:** Concluído (grafo cresceu).
- **D:** Concluído (ghosts curados).
- **F2:** Concluído (instrução no `RavenMindContext.gd`).
- **F3:** Concluído (escopo no `companion_agent_profile.md`).
- **F4:** ⬜ Aguardando **gate de mérito** — o grafo prova o ganho; o registro só quando confirmado pelo Criador ou pelo benchmark (`plan-avaliacao-deterministica-50-perguntas.md`).
- **G:** ⬜ 27 ilhas restantes; sugerido 3 fibrilas de alta influência.
