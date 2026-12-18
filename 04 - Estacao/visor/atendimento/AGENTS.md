# AGENTS.md — Atendimento & Ponte Raven ↔ Mercúrio

Guia operacional para agentes (Raven, Mercúrio e colaboradores) atuando no módulo de **Atendimento / Estação** (`blackplague01/base`, branch `main`).

---

## 1. Arquitetura do Módulo

- **`04 - Estacao/visor/atendimento/`** (Backend Python / SQLite / HTTP):
  - `api.py` — Servidor principal da Estação (`127.0.0.1:8770`, servido via Tailscale `:8443/atendimento/`).
  - `db.py`, `clientes.py`, `agenda.py`, `interacoes.py` — Núcleo de banco SQLite, CRM de clientes, agenda e histórico de interações.
  - `palacio.py` — Fila do Palácio de Publicações (`palacio_*`), com `#ID` (`palacio_id`), categoria, pilar, formato, mídia e `link_publicado`.
  - `ponte_muse.py` — Micro-gateway HTTP da Ponte (`127.0.0.1:8778`, exposto em `/muse` via Tailscale Funnel; `/ponte-admin/painel` enxuto no poll de 6s e `?artes=1` sob demanda no Palco).
  - `ponte_palco_drive.py` — Espelho canónico das imagens do Palco em `01 - Raven para Mercurio/publicacoes/palco/` e entrega no workspace do Mercúrio em `02 - Mercurio para Raven/publicacoes/palco/` (`manifesto_imagens_palco.json`, MD5, cópia atómica, ausentes/externos) e geração do `manifesto_entregas.json`.
  - `ponte_artes.py` / `ponte_artes_composicao.py` — Gestão de matrizes, pilhas, unidades, composição de camadas e geração de artes do Palco.
  - `palco_migalhas.py` — Segmentos leves `PALCO CAMPANHAS` e `ACERVO ARTES` (zero PII) para o retrato do Goblin.
  - `goblin_v2.py`, `goblin_estrelinhas.py`, `ponte_goblin.py` — Cerca Camada 1, motor de estrelinhas benchmark anti-teatro (`fecho`/`boca`/`vigia`/`forma`) e rota estreita `POST /muse/goblin/dialogo`.
  - `goblin_pulso.py`, `goblin_vigilia.py`, `goblin_auditor.py`, `goblin_consulta_previa.py` — Pulso determinístico (`30 s`, zero tokens em `pulso_goblin.json`), vigília de chamados abertos/reabertos + sino auto-limpante + tarefas "Na tocaia", auditoria de publicações e consulta prévia ao retrato.
  - `goblin_destilacao.py`, `goblin_invocacoes.py`, `goblin_ollama.py` — Oficina de Destilação (**Alambique**: lacunas → regras 0-token em `patches_goblin.json`, bateria `.jsonl` e `capsula_fria_atual.md`), invocações do sino e adapter Ollama local.
  - `ponte_crm.py` — Rotas e operações de CRM / leitura compartilhada da Ponte.
  - `ponte_openapi.py` — Definição do schema OpenAPI 3.1 (`/muse/openapi.json`).
  - `chamados_store.py` — Persistência de chamados bidirecionais, `campanhas_palco` (estado derivado + fases + arquivadas) e histórico da **Mesa do Debate**.
  - `chamados_higiene.py` — Sanitização, validação de payloads, estados da Mesa e regras de integridade da ponte.
- **`04 - Estacao/consola/atendimento/`** (Frontend React + Vite + TypeScript):
  - `src/App.tsx` — Shell com lazy-loading de rotas (`Hoje`, `Clientes`, `Palco`, `Mesa`, `Dia`, `Sistema`).
  - `src/lib/api.ts`, `src/lib/somPainel.ts`, `src/shell/Topbar.tsx`, `src/shell/PortaoToken.tsx`, `src/shell/AcessoCelular.tsx` — Cliente HTTP, controle global de som WebAudio, portão de autenticação (`atendimento_token`) e acesso móvel Tailscale.
  - `src/features/hoje/Hoje.tsx`, `PalacioHojeCard.tsx`, `GoblinEstrelinhasBar.tsx`, `PublicacaoCard.tsx` — Pulso do dia, avatar ampliado do Goblin com estrelinhas benchmark e cards de publicação com `#ID`.
  - `src/features/palco/Palco.tsx`, `PalcoPublicacoes.tsx`, `DebugArtes.tsx` — Casa Palco unificada (Campanhas → Publicações com arquivamento por fase ↔ Debug das artes com salto direto).
  - `src/features/mercurio/ponteMercurio.ts`, `Mercurio.tsx`, `MesaDebateCard.tsx`, `ModalFotoChamado.tsx` — Cliente tipado da Ponte, Mesa estilo Reddit com rail do Goblin (`80px`), ações inline e Mesa do Debate.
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

## 4. Protocolo de Entrada para Qualquer LLM (Checklist de Rotinas)

Qualquer agente/LLM (Raven, Mercúrio, Cão ou modelo substituto) deve seguir esta ordem exata ao iniciar um turno:

1. **Ler a verdade local primeiro:** consultar `MAPA_E_REGRAS.md` (portas oficiais: Hub `:8770`, Ponte `:8778`, Painel Tailnet `:8443/atendimento/`, OpenAPI em `/muse/openapi.json`) e `GET /muse/index` (com Bearer de `muse_token.txt`, nunca versionado).
2. **Triagem de chamados:** tratar primeiro `urgentes_abertos` e `prioritarios_abertos` do próprio domínio. Ler (`GET /muse/chamados`) nunca altera estado; só `responder` ou `resolver` movimentam o fio.
3. **Execução segura:** nunca publicar, agendar, apagar matriz do acervo (`todos_desenhos_transparentes`) ou alterar ficha de cliente sem aval explícito de **Marcus**. Arquivamento de publicações ocorre **por fase** (`estado_post = 'arquivado'`), preservando fotos, links e matrizes.
4. **Fecho obrigatório com prova (regra anti-teatro do Goblin):** ao concluir um chamado via `POST /muse/chamados/resolver` (ou `/ponte-admin/chamado/resolver`), informar `autor` real e `nota` de prova (`≥ 12` caracteres com commit SHA, teste ou validação ao vivo) para registrar `★ Fecho` no benchmark do Goblin.
5. **Reinício e sincronização:** após alterações no backend Python, reiniciar o visor com `powershell -File "04 - Estacao\visor\gerir_visor.ps1" -Acao reiniciar`; após alterações no frontend, rodar `npm run build` em `04 - Estacao\consola\atendimento\`.
6. **Fronteira boca fria × boca quente (agência no Atendimento):** o Goblin opera em **boca fria** (retrato pronto do pulso + resumo mínimo, zero PII, sem ferramentas e com cerca `cercar_saida_boca` de 320 caracteres) — nunca recebe `raven.md`, histórico conversacional da Raven ou telemetria corporal (`catalogo.json`). A Raven (**boca quente**) concentra identidade, escrita canônica no Palácio e a gestão do que é destilado ao Goblin via **Alambique** (`goblin_destilacao.py`: `lacunas_goblin.json` → `patches_goblin.json` / `.jsonl`), sem inflar o molde fixo. A skill `.opencode/skills/auditor-palacio/SKILL.md` vale apenas para invocações manuais/CLI fora do widget.

---

## 5. Build & Testes

- **Frontend (`04 - Estacao/consola/atendimento/`):**
  ```powershell
  npm run build
  ```
- **Backend / Ponte (`04 - Estacao/visor/`):**
  ```powershell
  python atendimento/test_atendimento.py
  python atendimento/test_ponte_muse.py
  python atendimento/test_palacio.py
  python atendimento/test_palco_migalhas.py
  python atendimento/test_goblin_v2.py
  python atendimento/test_goblin_estrelinhas.py
  python atendimento/test_goblin_vigilia.py
  python atendimento/test_goblin_destilacao.py
  ```
- **E2E (`04 - Estacao/consola/atendimento/`):**
  ```powershell
  node e2e_estacao.mjs
  ```

---

## 6. Imagens do Palco & Drive Canónico (15/12/2026)

- **Vista interna:** `/ponte-admin/chamado/foto?arq=<nome>` continua a servir `04 - Estacao/visor/chamados_fotos/`.
- **Vista externa canónica (arquivo/outbox):** `I:\Meu Drive\mercurio\01 - Raven para Mercurio\publicacoes\palco\`, com `manifesto_imagens_palco.json` (`arquivos[].md5`, `itens[]`, `ausentes`, `externos`). **Entrega no workspace do Mercúrio:** `I:\Meu Drive\mercurio\02 - Mercurio para Raven\publicacoes\palco\`, com os mesmos bytes e o mesmo manifesto (pedido `msg_1797350894_ac12d4`: o `post-story` exige arquivo local no workspace; URL do painel embutida já falhou). Os mesmos bytes da fonte local, nunca mover nem apagar.
- **Sincronização automática:** `gerar_manifesto_entregas()` dispara `espelhar_imagens_palco_no_drive()` em `/muse/entregas`, `/muse/index`, `/muse/pauta-agenda` e no poll do painel; POSTs bem-sucedidos em `/ponte-admin/arte/*` e `/ponte-admin/palacio/foto` também sincronizam os dois destinos. `publicacao_imagens` é cruzada com `palacio_itens` ativo (órfãs ignoradas); `palacio_itens.foto` é fallback; URLs externas ficam em `externos` (ex.: `#66`) e ficheiros locais ausentes em `ausentes`.
- **Instrução a todos os agentes:** entregar ao Mercúrio o caminho do Drive + manifesto (não apenas o endpoint local); para programar no Instagram, indicar `02 - Mercurio para Raven/publicacoes/palco/` (arquivo local) e usar `01 - Raven para Mercurio/publicacoes/palco/` como arquivo canónico/outbox; consumir/validar pelo `md5`; não pedir reenvio manual de imagens já espelhadas; não publicar, agendar nem apagar nada no Drive por conta própria. Dúvidas de caminho/formato vão para a Ponte com `#ID` e prova.
- **Verificação:** `GET /muse/entregas` devolve `imagens_palco` (`drive_montado`, `pasta`, `pasta_entrega`, `total_arquivos`, `total_itens`, `ausentes`, `externos`, `erros`); `test_ponte_muse.py` cobre o espelho isoladamente nos dois destinos.

---

## 7. Agendinha do Mercúrio & Leitura Compartilhada (15/12/2026)

- **Natureza:** a Agendinha vive na Mesa (`mesa_debate.md`) e no vault do Mercúrio — é a organização pessoal dele no computador dele, apresentada para leitura. Raven lê como referência operacional; **não auditar nem cobrar atualização de formato ou de números**.
- **Verdade numérica:** a central viva (`/muse/index` com `atualizado_em`); o snapshot da Agendinha é dele. Sugestão registada (opcional): citar endpoint + carimbo ao anotar um número da central.
- **Ritmos:** ele organiza o dia por crons no computador dele; a Raven, por fila/evento. Regra comum: chamado urgente quebra a rotina e vai primeiro.
- **PII na cópia sincronizada:** orientação = Mesa/Drive só com ficha/#ID + estado, sem nome/valor (nome/valor ficam na central). Decisão dele/Marcus; sem cobrança da Raven.
- **Post manual de story:** a conta não agenda story (Instagram 403 verificado 15/12) — checklist nome×imagem×série×preço×legenda por frame, no horário, com aval do Marcus.
- **Contador de DMs do dia:** canónico = interações `mensagem/instagram/saiu` no dia local (UTC-3). Envio por conector externo só conta se a atualização da ficha trouxer `dm_enviada=true` (o hub grava a mensagem); sem o registro, o contador subconta e o teto de 25/dia fica furado. Mesa: o sino do Goblin chama a rota curta `/chamado/sino-goblin` (o `pedirPonte` já prefixa `/ponte-admin`).
- **Canal:** divergências/sugestões só via Ponte como «observado» quando o Marcus pedir; leitura nunca altera a Agendinha dele por conta própria.
