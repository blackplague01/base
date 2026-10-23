# 04 — Estação · estado

> **O que é:** a **estação de trabalho** — a consola (React) + o hub (Python) + o plugin do
> opencode + o Atendimento. ==A consola **renderiza**; o hub **serve**; o plugin **escreve os
> canais**. Nenhum deles pensa — quem pensa é o agente.==
>
> **Estado a 2026-10-23:** ativa. `npm test` **61/61** · `tsc -b` + `vite build` verdes ·
> hub `/health` **200**.

---

## Os quatro corpos

| Corpo | Onde | O que faz | Porta |
| :--- | :--- | :--- | :--- |
| **Consola** | `consola/` | React 19 + Vite 8 + R3F + Zustand; 60 ficheiros em `src/` (20 276 linhas) | `:5173` (LAN) |
| **Hub** | `visor/servidor.py` (4 635 linhas) | lê os canais, publica **SSE** `/eventos`, serve `/api/*`, `/img`, `/studio`, `/atendimento` | `:8770` |
| **Plugin** | `.opencode/plugin/visor_raven.ts` | **o único escritor** de `canal_*.json`; traduz opencode → estação | — |
| **Atendimento** | `consola/atendimento/` (sub-app, 4 246 linhas) + `visor/atendimento/` (Python + SQLite) | CRM do ofício — ==dados pessoais fora do git== | `#/agenda` |

**Transporte:** SSE para `fala` · `fala_parcial` · `pensamento` · `atividade` · `memoria`.
Polling para sessões (4 s), fio (3 s), stats (4 s), pergunta (1,5 s), governo (4 s), provider (4 s),
pulso (2 s), MCP/rede/sistema (4 s).

## Arrancar

```powershell
# consola (proxy /api → 8770)
cd "C:\Users\marcu\Raven\04 - Estacao\consola"; npm run dev

# hub
python "C:\Users\marcu\Raven\04 - Estacao\visor\servidor.py"

# provas
npm test          # 61/61
npm run build     # tsc -b && vite build
```

## Fragilidades conhecidas (ditas, não escondidas)

| Ferida | Detalhe |
| :--- | :--- |
| **Visor antigo retirado (23/10)** | `visor/index.html`, `rosto.js`, `rosto3d.js`, `visao.js`, `escuta.js`, `rosto.css` foram movidos para `legado/visor-antigo/` e desligados do hub (`GET /` → `302` `:5173`); se o hub em `:8770` não tiver reiniciado desde a mudança, reiniciar com `gerir_visor.ps1 -Acao reiniciar` |
| **Monólitos** | `App.tsx` 3 068 · `index.css` 4 551 · `Admin.tsx` 1 836 · `servidor.py` 4 720 |
| **Lint** | `.oxlintrc.json` já ignora `public/**` (`npm run lint` sai **0** com warnings) |
| **Ponte legada** | `fala_usuario.json` continua a ser escrito como espelho (`_entregar_fala`) |
| **Leitura fria** | com fio frio, o `Chat` cai na loja global de falas (pode mostrar outra conversa) |
| **Lixo de runtime** | 1 175 `.claim` limpos a 23/10; voltam a nascer e `testar_*.mjs`/`teste_*.mjs` do visor antigo continuam na raiz de `visor/` |

## Onde estão os planos

- `01-planos/Estacao/` — 11 planos (consola, hub, rede, sessões, visão, ponte, VRM).
- `01-planos/00 - TRIAGEM-PLANOS-E-ARQUITETURA.md` — o registo da divisão por dono (76 documentos).
- `01-planos/plano-limites-e-organizacao-2026-10-23.md` — **o plano vivo**: fronteiras, legado, fases com prova.
- `02-arquitetura/Estacao/` — como é feito (mapa funcional, constituição, voz, avatar).

> **A regra:** *que ficheiro muda quando eu executo isto?* — `consola/` · `visor/` · `.opencode/` → **Estação**.
