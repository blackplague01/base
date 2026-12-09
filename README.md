# Raven · Atendimento & Ponte Mercúrio (`blackplague01/base`)

Código-fonte e build publicado do sistema **Atendimento** (`@artofblackplague`), incluindo UI React/Vite, API SQLite/Palácio e Micro-Gateway **Ponte Mercúrio** (`:8775`).

## Índices & Documentação
- [`AGENTS.md`](AGENTS.md) — Guia operacional para agentes, arquitetura, regras e testes
- [`04 - Estacao/visor/atendimento/PONTE_MUSE_RAVEN.md`](04%20-%20Estacao/visor/atendimento/PONTE_MUSE_RAVEN.md) — Contrato da Ponte Meta Muse / Mercúrio ↔ Raven

## Estrutura
- `04 - Estacao/consola/atendimento/` — Frontend React + TypeScript + Vite (`#/hoje`, `#/agenda`, `#/clientes`, `#/mercurio`, `#/ajustes`)
- `04 - Estacao/visor/atendimento/` — Backend Python (`api.py`, `clientes.py`, `agenda.py`, `palacio.py`, `chamados_store.py`, `ponte_muse.py`, `ponte_crm.py`, `ponte_openapi.py`)
- `04 - Estacao/visor/atendimento_web/` — Build estático publicado

*(Dados locais como `atendimento.db`, `rede.json` e `muse_token.txt` são mantidos estritamente fora do Git.)*
