# Plano de Execução — Limpeza de Redundâncias, Pontos & Banco (Raven)

Gerado em: `2026-12-09` (auditoria direta em código + `atendimento.db`).

---

## 1. Redundâncias e Falhas Corrigidas
1. **`Administração Completa · Posts & Peças (#ID)` duplicada em `Mercurio.tsx`:**
   - **Falha:** aparecia tanto em `Agenda → Posts & Tarefas` (`#/agenda/posts`) quanto na página principal do `Mercúrio`.
   - **Correção:** removida de `Mercurio.tsx`; permanece exclusivamente em `#/agenda/posts` com filtros de categoria/estado e paginação.
2. **`Tráfego Tailscale Funnel (muse_auditoria.log)` repetida:**
   - **Correção:** removida da tela principal de `Mercúrio` e isolada em `Agentes → Mercúrio · Debug & Tráfego` (`#/mercurio/debug`).
3. **Menu em cascata (`Sidebar.tsx` / `BottomNav.tsx`):**
   - **Falha:** vão morto entre botão e popover impedia clicar no hover e reabria ao retornar o mouse.
   - **Correção:** ponte contínua (`pb-1.5`), delay de saída (`240ms`) e trava pós-clique (`350ms`) em `Agenda` e `Agentes`.
4. **Informativos `Observado:` acumulados na caixa da Ponte:**
   - **Correção:** higienização automática fechando informativos `Observado:` já lidos para manter `abertos` e `SLA` fiéis.

---

## 2. Plano de Execução da Raven (Banco + Pontuação)

| Etapa | Ação no Banco / Sistema | Dono | Pontos (Bits/XP) |
|---|---|---|---|
| **E1** | Remover `MesaIdeiasPublicacoesCard` de `Mercurio.tsx` e consolidar `#/agenda/posts` | Raven | `+15 XP` (correção verificada) |
| **E2** | Higienizar `Observado:` antigos e sincronizar `palacio_itens` com tarefas técnicas | Raven | `+10 XP` por tarefa concluída |
| **E3** | Anexar artes reais aprovadas pelo Marcus no `#53` (10/12, carrossel 3 lâminas) e `#52` (31/12) | Marcus → Raven | `+25 XP` ao publicar (`link_publicado`) |
| **E4** | Curadoria visual das peças `#36..50` (Tribo do Sol SC) e `#54..57` (Espaço Laia) sem foto | Raven + Mercúrio | `+10 XP` por peça finalizada |

---

## 3. Regras de Pontuação Vigentes
- **Missão / Tarefa concluída:** `+10 XP`
- **Correção de divergência / redundância verificada:** `+15 XP`
- **Missão de campanha publicada (`link_publicado` real):** `+25 XP`
- **Conquista com insígnia:** `+50 XP` (`Ponte Viva`, `Mapa Completo`, `Portão Aberto`)
- **Combo de responsabilidade:** `1.0x` (padrão ou se SLA estourado), `1.25x` (`>= 5` concluídas sem atraso), `1.5x` (`>= 20` concluídas sem atraso).
- **Nível:** a cada `500 XP`.
