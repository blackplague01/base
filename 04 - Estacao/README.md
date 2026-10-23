# 04 — Estação · Índice Geral (`C:\Users\marcu\Raven\04 - Estacao`)

> **O que é:** A **Estação de Trabalho Soberana da Raven** — o seu corpo fora de qualquer motor de jogo:
> **Consola** (React 19 + Vite + R3F + Avatar VRM), **Hub** (`visor/servidor.py` + SSE + Atendimento CRM),
> **Voz** (`tts_bridge/` — Kokoro `pf_dora`) e **Plugin** (`.opencode/plugin/visor_raven.ts`).
>
> **Estado vivo:** ver [`00 - ESTADO.md`](00%20-%20ESTADO.md).

---

## 📂 Estrutura de `04 - Estacao/`

```text
C:\Users\marcu\Raven\04 - Estacao\
├── 00 - ESTADO.md                   ← Estado atual, portas, arranque e fragilidades medidas
├── README.md                        ← Este índice
├── GUIA_DE_INSTALACAO_NOVO_PROJETO.md
├── consola/                         ← Interface Web (React 19 + Vite 8 + R3F + Avatar VRM) — :5173
│   ├── src/                         ← Chat, Cara VRM, Palácio (#/palacio), Admin (#/admin)
│   └── atendimento/                 ← Sub-app CRM do ArtOfBlackPlague (#/agenda)
├── visor/                           ← Hub Python (servidor.py) + Canais JSON + SQLite CRM — :8770
│   ├── servidor.py                  ← Autoridade HTTP/SSE
│   ├── acender_raven.bat            ← Launcher completo (Consola + Hub + Voz + Agente)
│   ├── gerir_visor.ps1              ← Mordomo de processos (Hub + Voz + Agente)
│   └── atendimento/                 ← API e banco SQLite do CRM
├── tts_bridge/                      ← Servidor de Voz Neural (Kokoro ONNX / Piper) — :8123
├── 01-planos/                       ← Planos da Estação (subpasta `Estacao/` + planos transversais)
│   ├── README.md
│   ├── 00 - TRIAGEM-PLANOS-E-ARQUITETURA.md
│   ├── plano-limites-e-organizacao-2026-10-23.md
│   ├── plano-emancipacao-raven-home-2026-10-23.md
│   └── Estacao/
├── 02-arquitetura/                  ← Arquitetura da Estação (subpasta `Estacao/`)
│   └── Estacao/
└── 05-arquivo-morto/                ← Histórico arquivado (nunca evocado)
```

---

## 🧭 Onde está o resto do Ecossistema?

| Domínio | Localização Canónica | Porta de Entrada |
| :--- | :--- | :--- |
| **Palácio (Memória da Raven)** | `C:\Users\marcu\Raven\01 - Raven\` | [`01 - Raven/memoria/raven_primeira_pagina.md`](../01%20-%20Raven/memoria/raven_primeira_pagina.md) · [`tree_palacio.md`](../01%20-%20Raven/memoria/tree_palacio.md) |
| **Ofício (ArtOfBlackPlague)** | `C:\Users\marcu\Raven\02 - ArtOfBlackPlague\` | [`02 - ArtOfBlackPlague/00 - ESTADO.md`](../02%20-%20ArtOfBlackPlague/00%20-%20ESTADO.md) |
| **Estudo ACT** | `C:\Users\marcu\Raven\03 - Estudo-ACT\` | [`03 - Estudo-ACT/INDEX.md`](../03%20-%20Estudo-ACT/INDEX.md) |
| **Produto 1: Addon Godot (`raven_copilot`)** | Docs: `C:\Users\marcu\Raven\05 - Raven-Addon\`<br>Código: `C:\Users\marcu\Documents\abismo\addons\raven_copilot\` | [`05 - Raven-Addon/00 - ESTADO.md`](../05%20-%20Raven-Addon/00%20-%20ESTADO.md) |
| **Produto 2: Jogo (`Whisper of Ink · Abismo`)** | Docs: `C:\Users\marcu\Documents\abismo\Docs_abismo\`<br>Código: `C:\Users\marcu\Documents\abismo\` | `C:\Users\marcu\Documents\abismo\Docs_abismo\MOC.md` |

---

## 📚 Documentos de Arquitetura da Estação (`02-arquitetura/Estacao/`)

* [`raven-palacio-e-consola-o-sistema-unico-2026-10-21.md`](02-arquitetura/Estacao/raven-palacio-e-consola-o-sistema-unico-2026-10-21.md) — **A Constituição do Sistema Único** (5 órgãos, leis, ADR).
* [`mapa-funcional-consola-raven-2026-10-19.md`](02-arquitetura/Estacao/mapa-funcional-consola-raven-2026-10-19.md) — **Mapa Funcional da Consola** peça a peça.
* [`a-casa-da-raven-palco-luz-e-fundo-2026-10-22.md`](02-arquitetura/Estacao/a-casa-da-raven-palco-luz-e-fundo-2026-10-22.md) — Palco 3D, iluminação horária e atmosfera VRM.
* [`plano-avatar-vrm-consola-2026-10-20.md`](02-arquitetura/Estacao/plano-avatar-vrm-consola-2026-10-20.md) — Especificação do corpo VRM 1.0 e `.vrma`.
* [`tts-voz-da-raven.md`](02-arquitetura/Estacao/tts-voz-da-raven.md) e [`audit-voz-e-interrupcao-raven-2026-10-20.md`](02-arquitetura/Estacao/audit-voz-e-interrupcao-raven-2026-10-20.md) — Arquitetura da voz Kokoro e escuta VAD/barge-in.
* [`ponte-raven-como-arrancar.md`](02-arquitetura/Estacao/ponte-raven-como-arrancar.md) — Runbook de operação e diagnóstico.
