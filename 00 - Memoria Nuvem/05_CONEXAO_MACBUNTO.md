# 05 — Conexão Isolada & Backup no Macbunto (para a Raven da nuvem)

Data: 2026-12-16
Fonte: `01 - Raven/memoria/raven_mao_macbunto.md`, `04 - Estacao/ferramentas/espelho_palacio.ps1` e sondagem ao vivo em 2026-12-16 (`192.168.15.42:8080/status` e `100.81.143.32:8080/status`).
Estado: ativo e verificado em 2026-12-16 (Marcus definiu o Macbunto como ponto isolado de acesso/backup da nuvem, mantendo `blackplague` protegido).
Versão: v2026.12.16.1

## 1. Por que o Macbunto (e não o `blackplague`)
- **Isolamento de segurança:** `blackplague` (PC principal) guarda o `atendimento.db` (dados de clientes/PII), `memoria/entrada/` (material privado), Git, shell e os processos vivos da Estação.
- **O Macbunto não tem Drive montado, não tem `atendimento.db` e não roda `opencode`/Ollama** (CPU Core 2 Duo x86-64-v1 sem AVX). Ele funciona como nó de guarda 24/7, espelho de backup e caixa de areia.
- **Escopo da Raven da nuvem:** participa apenas de **organização, ideias para a boca e destilação**. No Macbunto, ela lê somente a cópia sanitizada (`docs`) e escreve propostas somente na raiz isolada (`estudio`).

## 2. Identidade e saúde medida do nó (2026-12-16)
- **Host / Hardware:** `desktop-Macmini4-1` (Mac mini 2010, Xubuntu 26.10, 8 GB RAM — `6,94 GB` livres, disco `234 GB` — `201,1 GB` livres).
- **Endereços:**
  - LAN doméstica: `192.168.15.42:8080`
  - Tailnet: `100.81.143.32:8080`
  - Tailscale Funnel (HTTPS externo): `https://macbunto.tail05a46b.ts.net` (encaminha para `127.0.0.1:8080`; `/status` retorna `404` pelo Funnel por segurança).
- **Serviço:** `raven-mao` (`:8080`).

## 3. Onde encontrar tudo no Macbunto (FTP / API HTTP da Raven)

O servidor `:8080` separa **leitura sanitizada** de **escrita isolada**, cada raiz com sua própria chave (`0600`, 43 B no disco):

| Raiz | Caminho no Macbunto | Token no servidor | Permissão | O que contém |
| :--- | :--- | :--- | :--- | :--- |
| **`docs`** | `~/raven/docs` | `~/raven/docs.token` | **Somente leitura** | Cópia publicada do Palácio (`01 - Raven` sanitizado) + `00_memoria_nuvem/` (espelho desta mesa) |
| **`estudio`** | `~/raven/estudio` | `~/raven/estudio.token` | **Leitura e escrita** (cota 500 MB) | Área de trabalho/propostas da nuvem e do Estúdio |
| **`espelhos`** | `~/raven/espelhos` | *(não exposto via HTTP)* | **SSH/SCP apenas** | Backups `palacio_AAAA-MM-DD_HHmm.tar.gz` com SHA-256 (`23` guardados; mais recente `palacio_2026-12-16_0900.tar.gz`) |

### O que é removido automaticamente de `docs` (privacidade garantida)
O script `04 - Estacao/ferramentas/espelho_palacio.ps1` roda 3× ao dia (`03:00 · 09:00 · 15:00`), gera o backup `.tar.gz` de `00 - Memoria Nuvem`, `01 - Raven`, `02 - ArtOfBlackPlague` e `05 - Raven-Addon`, verifica SHA-256, poda espelhos > 30 dias e publica `~/raven/docs` removendo antes:
- `backups/`, `memoria/entrada/`
- `memoria/criador.md`, `memoria/raven_diario.md`, `memoria/raven_primeira_pagina.md`, `memoria/raven_sabedoria_intimidade.md`, `memoria/raven_fio_sexo_fps_estudio.md`, `memoria/raven_diario_de_elias.md`, `memoria/sigilos_de_spare.md`, `memoria/marcus_trajetoria_academica_fap_salgado.md`

### Rotas HTTP disponíveis (autenticação via header `x-raven-token: <token>` ou `?chave=<token>`)
- `GET /fs/list?raiz=docs&path=...` — lista diretório
- `GET /fs/file?raiz=docs&path=...[&download=1]` — lê/baixa arquivo (bloqueia path traversal `..` com `403`)
- `PUT /fs/file?raiz=estudio&path=...` — grava arquivo em `estudio` (retorna `sha256`; `PUT` em `docs` retorna `403`)
- `POST /fs/mkdir?raiz=estudio&path=...` — cria pasta em `estudio`
- `DELETE /fs/file?raiz=estudio&path=...` — apaga arquivo em `estudio` (nunca pastas nem `docs`)
- **Login por senha (alternativa via cookie HttpOnly de 30 dias):** `POST /entrar` com `{raiz, senha}` (hashes `scrypt + sal` em `~/raven/docs.senha.json` e `~/raven/estudio.senha.json`).

## 4. Regras de credenciais
- **Nenhum token ou senha é gravado em arquivos `.md`, Drive ou chamados.**
- Quem entrega ou rotaciona o token/senha para a nuvem é **Marcus** diretamente.
- Rotação de senha no Macbunto (por Marcus/local): apagar `~/raven/<raiz>.senha.json` e rodar `node ~/raven/criar_senha.mjs ~/raven/<raiz>.senha.json`.
