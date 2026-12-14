# AGENTS.md — Atendimento & Ponte Raven ↔ Mercúrio

Guia operacional para agentes (Raven, Mercúrio e colaboradores) atuando no módulo de **Atendimento / Estação** (`blackplague01/base`, branch `main`).

---

## 1. Arquitetura do Módulo

- **`04 - Estacao/visor/atendimento/`** (Backend Python / SQLite / HTTP):
  - `api.py` — Servidor principal da Estação (`127.0.0.1:8770`, servido via Tailscale `:8443/atendimento/`).
  - `db.py`, `clientes.py`, `agenda.py`, `interacoes.py` — Núcleo de banco SQLite, CRM de clientes, agenda e histórico de interações.
  - `palacio.py` — Fila do Palácio de Publicações (`palacio_*`), com `#ID` (`palacio_id`), categoria, pilar, formato, mídia e `link_publicado`.
  - `ponte_muse.py` — Micro-gateway HTTP da Ponte (`127.0.0.1:8778`, exposto em `/muse` via Tailscale Funnel; `/ponte-admin/painel` enxuto no poll de 6s e `?artes=1` sob demanda no Palco).
  - `ponte_crm.py` — Rotas e operações de CRM / leitura compartilhada da Ponte.
  - `ponte_openapi.py` — Definição do schema OpenAPI 3.1 (`/muse/openapi.json`).
  - `chamados_store.py` — Persistência de chamados bidirecionais e histórico da **Mesa do Debate** (`substituir`, `anexar`, `arquivar_resolvido`).
  - `chamados_higiene.py` — Sanitização, validação de payloads e regras de integridade da ponte.
- **`04 - Estacao/consola/atendimento/`** (Frontend React + Vite + TypeScript):
  - `src/App.tsx` — Shell com lazy-loading de rotas (`Agenda`, `Clientes`, `Ajustes`, `Mercurio`).
  - `src/lib/api.ts`, `src/shell/PortaoToken.tsx`, `src/shell/AcessoCelular.tsx` — Cliente HTTP, portão de autenticação (`atendimento_token`, feedback `Validando...` / `401`) e instruções móveis Tailscale.
  - `src/features/hoje/Hoje.tsx`, `PublicacaoCard.tsx` — Painel diário e cards de publicação com badge `#ID` (`#{p.palacio_id ?? p.id}`).
  - `src/features/mercurio/ponteMercurio.ts`, `Mercurio.tsx`, `MesaDebateCard.tsx`, `ModalFotoChamado.tsx` — Cliente tipado da Ponte, painel do Mercúrio, Mesa do Debate com histórico e preview/anexo de mídia.
- **`04 - Estacao/visor/atendimento_web/`**:
  - Bundle estático compilado do frontend (`npm run build`).

---

## 2. Documentos Canônicos (`.md`)

- **No repositório (`04 - Estacao/visor/atendimento/`):**
  - `AGENTS.md` — Este índice e regras de engenharia para agentes.
  - `PONTE_MUSE_RAVEN.md` — Contrato da Ponte Meta Muse / Mercúrio ↔ Raven, regras do estúdio e endpoints.
- **No Google Drive (`I:\Meu Drive\mercurio\`):**
  - `00 - Ponte/PONTE_MUSE_RAVEN.md` — Espelho sincronizado do contrato da Ponte.
  - `01 - Raven para Mercurio/MAPA_COMPLETO_COMO_FUNCIONA.md` — Mapa completo da arquitetura, fluxos e conexões.
  - `01 - Raven para Mercurio/INDICE_ID_PUBLICACOES.md` — Índice oficial de `#ID`s das publicações do Palácio.
  - `01 - Raven para Mercurio/INDICE_62_PNGS_TRANSPARENTES.md` — Catálogo dos 62 PNGs transparentes autorais (pasta no Drive renomeada para `matrizes/` a 12/12; a fonte local no Desktop mantém `todos_desenhos_transparentes`).
  - `MESA_DO_DEBATE.md` — Registro estruturado dos debates técnicos/criativos entre Raven e Mercúrio.

---

## 3. Regras Operacionais Invioláveis

1. **Segurança / Zero PII no Git:** Nunca comitar ou enviar para `blackplague01/base` os arquivos `atendimento.db`, `muse_token.txt`, `rede.json`, `canal_chamados*.json`, `muse_auditoria*` ou `node_modules/`.
2. **`#ID` Obrigatório em Publicações:** Toda referência a posts, stories ou carrosséis entre Raven, Mercúrio e Marcus deve usar o `#ID` canônico do Palácio (`palacio_id`, ex.: `#45`, `#51`, `#53`).
3. **Artes Autorais & Não-Inversão:** Usar exclusivamente o acervo autoral aprovado por Marcus (62 PNGs originais). Preservar o traço preto original sem inversão de cores.
4. **Identidade Visual (Composições & Painel):** Paleta do Vazio (`#0c0d13`), papel mineral neutro (`#ded8cc`) atrás do desenho quando aplicável, tipografia `Cinzel` e `EB Garamond`, e rodapé oficial: `"Peça única"` / `"CONDIÇÃO ESPECIAL DE FIM DE ANO"` / `@artofblackplague` — sem complemento de dono nem endosso; a frase «Um único dono por pele» foi rejeitada pelo Marcus em 2026-12-09.
5. **Publicação Real & Aprovação:** `link_publicado` só deve ser preenchido após publicação real confirmada no Instagram. Peças e composições dependem da aprovação de Marcus item a item.
6. **Segmentação de Disparos (19k seguidores):** Cada campanha de disparo para clientes deve segmentar um público distinto (por categoria, situação, série ou cidade), evitando disparar repetidamente para a mesma lista/tabela para proteger a conta (`@artofblackplague`, 19 mil seguidores).
7. **Modularidade:** Manter arquivos abaixo do teto arquitetural de 2.500 linhas; extrair submódulos antes de inflar arquivos existentes.

---

## 4. Build & Testes

- **Frontend (`04 - Estacao/consola/atendimento/`):**
  ```powershell
  npm run build
  ```
- **Backend / Ponte (`04 - Estacao/visor/`):**
  ```powershell
  python atendimento/test_atendimento.py
  python atendimento/test_ponte_muse.py
  python atendimento/test_palacio.py
  ```
- **E2E (`04 - Estacao/consola/atendimento/`):**
  ```powershell
  node e2e_estacao.mjs
  ```
