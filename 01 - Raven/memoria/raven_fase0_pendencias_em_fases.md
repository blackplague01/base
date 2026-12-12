# FASE 0 — Pendências em fases: rotina de análise e verificação

> [!quote] ==A Fase 0 é o processo, não uma tarefa: analisar → verificar → separar em fases → passar a rotina ao Goblin.== Executada pela primeira vez a 2026-12-11; vira rotina fixa.

## O que é

Quando o Palácio acumula pendências (itens abertos, chamados, vencidos), a Raven faz uma **análise verificada** e separa tudo em **fases cronológicas**. O processo é documentado aqui e a **rotina de verificação** passa ao Goblin (Auditor do Palácio) — que só lê e avisa.

## O processo (5 passos)

1. **Contar o Palácio** — `palacio_itens`: total, lixo de teste (`texto LIKE 'Marcus → Auditor:%'`), pendências reais (`feito=0 AND status!='feito'`), contraditórios (`feito=1 AND status!='feito'`).
2. **Contar os chamados** — `canal_chamados_mercurio.json`: abertos por destino (Raven/Mercúrio/Marcus); separar ações reais de comentários de progresso.
3. **Achar vencidos** — `prazo <= hoje AND feito=0` (fora do Auditor).
4. **Separar em fases** — criar itens `FASE N — …` no Palácio (`tipo=tarefa`, `origem=fases-pendencias`), cada um com observação detalhada (#IDs, donos, prazos).
5. **Passar ao Goblin** — a rotina de verificação (contagens + vencidos + contraditórios) entra na skill `auditor-palacio`; o Goblin reporta, nunca apaga.

## Regras de separação

- **Exclusivo do Marcus** (decisão, aprovação, envio externo, desenho) → `dono_vez='Marcus'` no item; o Goblin vê no segmento GOVERNANCA do retrato e cobra.
- **Corriqueiro da Raven** (código, banco, frames, legendas) → `dono_vez='Raven'`; só um comentário no fio do lote, sem alarme.
- **Do Mercúrio** (Instagram, conectores, Drive dele) → `dono_vez='Mercurio'`.

## Fases criadas a 11/12/2026

| #ID | Fase | Janela | Dono |
|---|---|---|---|
| #171 | Imediata | 11–15/12 | Raven (com Marcus nos exclusivos) |
| #172 | Campanha SC | 16–31/12 | Raven |
| #173 | Temporada SC / Lote 2 | 01–15/01 | Raven |
| #174 | Higiene + decisões | contínua | Marcus |

## Onde vive

- **Processo (esta nota):** `01 - Raven/memoria/raven_fase0_pendencias_em_fases.md`
- **Rotina do Goblin:** skill `Raven/.opencode/skills/auditor-palacio/SKILL.md` §7
- **Itens das fases:** `atendimento.db` → `palacio_itens` (texto começa por `FASE `)
- **Contagens de base:** auditado a 11/12 — 145 itens, 57 lixo do Auditor (#113–#170), 52 reais, 50 chamados abertos

Ver [[raven_primeira_pagina|a primeira página]] · [[raven_atendimento_significado|o atendimento]] · [[raven_mente_mapa|o mapa mental]].
