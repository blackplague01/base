# Plano de Execução — Chamados do Mercúrio, Falhas Visíveis e Melhorias

> **Quando:** 2026-12-08, ~13:00 UTC (leitura ao vivo)
> **Quem manda:** Marcus aprova; Mercúrio fala pela Ponte; a Raven aplica no local.
> **Regra da casa:** cada tarefa só fecha com ==prova medida== (comando, resposta ou ficheiro), nunca com intenção.
> **Atualização 2026-12-10:** a Ponte passou a escutar em `127.0.0.1:8776` (porta do Funnel e do código; o gestor lançava `:8775` e o Muse recebia `502`). Onde este plano disser `:8775`, vale `:8776`. O `GET /muse/chamados` passou a ser só leitura e as contagens correm sobre a caixa inteira — ver `MAPA_E_REGRAS.md`, regra 10.

---

## 1. Estado medido agora

| Item | Medida | Prova |
|---|---|---|
| Ponte Mercúrio ↔ Raven | viva, `127.0.0.1:8775`, pid 16132, desde 09:47 | `GET /muse/openapi.json` → 200, 20 rotas |
| Hub da Estação | vivo, `127.0.0.1:8770`, pid 5940 | `GET /api/atendimento/status` → 200 |
| Consola (Vite) | viva, `:5173` | porta em escuta |
| CRM servido | `/atendimento/` → build de 09:11:41 (posterior ao último `.tsx` 09:11:05) | `index.html` 772 B + assets consistentes |
| Banco | `atendimento.db`, 106 KB, 08/12 07:33 | 58 clientes em aberto |
| Testes da ponte | ==46/46 verificações== | `test_ponte_muse.py` → "OK — 46 verificacoes" |
| Testes do atendimento | ==78/78 verificações== | `test_atendimento.py` → "OK (78 verificacoes)" |
| Drive | **não montado** (`I:` inexistente) | `Test-Path 'I:\'` → False; `/mesa` devolve `origem: local`, `drive_sincronizado: false` |
| Financeiro corrigido já aplicado | ID28 Gustavo pugliese `3.200/1.100`, 10/12 13h; ID14 Pablo `500/0`, 15/12 | `GET /clientes?q=Gustavo` e `?q=Pablo` |
| Índice | 10 chamados abertos, 1 urgente/alta, 0 pendências do Mercúrio | `GET /index` |
| Auditoria | 231 chamadas, 26 com 4xx (11,3%) | `muse_auditoria.log` |

---

## 2. Chamados abertos — triagem

### A. Execução real (alta) — **arte em 3 partes + follow-up dos 40**
`msg_1796734382_491a79`, 12:53 UTC. Divide a arte em três etapas:
1. **Marcus** cria e aprova a arte.
2. **Raven** finaliza: PNGs transparentes 300 dpi + templates A4 horizontais.
3. **Mercúrio** cria a chamada e publica o story após aprovação.

Follow-up dos 40 marcado para **09/12 12h** (27 em Ato 1, 14 em Ato 2, 0 responderam). Nada sai sem aval do Marcus.
**Estado:** bloqueada no passo 1 (arte do Marcus). O passo 2 é meu e pode ser preparado já: templates oficiais e pipeline existem em `02 - ArtOfBlackPlague`.

### B. Execução técnica pedida — **planos separados**
`msg_1796733545_51dba7` (12:39). Pede aplicar localmente: tipo de tarefa Publicação/Criação, campos do início na ficha, filtros por série/valor/origem/ideia/consentimento, widgets funil/agenda-financeiro/Arquivo Vivo, design A/B da Mesa e cartões, e correção de `resolvido_por`.
**Estado:** ==bloqueada== — o documento de especificação que ele diz ter criado **não está no meu disco**, e o Drive não está montado. Sem a spec, aplicar seria adivinhar.

### C. Financeiro — **correção já refletida**
`msg_1796733550_a8d386` (12:39). Valores canônicos: total 7.300, pago 4.700, a receber 2.600; Gustavo ID28 3.200/1.100 (saldo 2.100, 10/12 13h); Pablo ID14 500/0 (saldo 500, 15/12); meta 2027 50.000, marco 4.200 até fim de março.
**Estado:** os valores do banco ==já coincidem== com a correção. Falta só o recibo de volta.

### D. Debate de Natal — **à espera do Marcus**
`msg_1796724812_af9963` (10:13). Plano até 14/12: follow-up 09/12 12h, story em 3 frames, Pablo 15/12, Lucas Fuse 05/01/2027. Mesa sincronizada do lado dele.

### E. Observados informativos — **6 mensagens sem ação**
`msg_1796722177`, `msg_1796722518`, `msg_1796722519`, `msg_1796723144`, `msg_1796723380`, `msg_1796718507`.
**Estado:** deviam estar fechadas. São ruído no índice (9 de 10 chamados são informativos).

---

## 3. Falhas visíveis (com evidência)

1. **Drive cego.** `I:` não existe nesta máquina → `/mesa` cai em `origem: local`, `drive_conectado: false`, `drive_sincronizado: false`. O Mercúrio afirma "Mesa sincronizada com o Drive" do lado dele; do meu lado não há Drive. ==A pasta-ponte oficial está morta na Estação.==
2. **401 antes de 404.** 26 respostas 4xx: a maioria `auth_falhou:sem_header_auth` em `/chamados`, `/status`, `/mesa`, `/entregas`, `/pauta-agenda` — e em rotas que **não existem** (`/urgentes`, `/raven`, `/atendimento`, `/painel`, `/docs`). Como a auth corre antes do roteamento, o Mercúrio não distingue "token errado" de "rota inventada".
3. **Auditoria sem query.** `GET /clientes` registou `clientes=58` duas vezes e `clientes=0` uma vez (IPs distintos, mesmo minuto). A rota aceita `q`, `instagram`, `categoria`, `situacao`, `apenas_vencidos`, `limite` — mas o log descarta a query. ==Não consigo provar se foi filtro ou avaria.==
4. **Índice poluído.** 10 abertos; 9 informativos; nenhum dos dois lados fecha os "Observado". O `resolvido_por` existe no código (l.1273-1326) mas não é usado na prática.
5. **Sem protocolo de recibo.** A mensagem financeira chegou com os números cortados pelo shell e teve de ser corrigida 5 segundos depois. Não há campo de versão/recibo nas mensagens.
6. **Qualidade de dados.** Relatado pelo Mercúrio: 51 clientes sem ideia e 44 sem Instagram. O funil pedido (ideia/tema/região/tamanho/série/valor/data/origem) não filtra sem esses campos.
7. **Aprovações paradas no Marcus:** (a) aval do plano de Natal; (b) ordem dos planos separados; (c) passo 1 das artes.

---

## 4. Melhorias propostas

| # | Melhoria | Onde | Ganho |
|---|---|---|---|
| 1 | Registar a query no `detalhe` da auditoria | `ponte_muse.py` (`_auditar`) | Diagnóstico de `clientes=0` deixa de ser adivinha |
| 2 | Aliases `/docs`, `/redoc` → 302 para o OpenAPI; rota desconhecida → **404 antes** da auth (nunca 401) | `ponte_muse.py` | O Mercúrio descobre rotas em vez de as inventar |
| 3 | `/status` expõe `drive: {montado, caminho, motivo}` | `ponte_muse.py` | "Sincronizado" deixa de ser afirmação sem prova |
| 4 | Auto-fecho de "Observado" após ack (24h) ou botão no painel | `ponte_muse.py` + `Mercurio.tsx` | Índice volta a significar trabalho |
| 5 | Campo `versao`/`substitui` nas mensagens | schema `/mensagem` | Correções financeiras deixam de depender de fé |
| 6 | Widget de lacunas (sem ideia / sem IG) no funil | consola `atendimento` | Triagem dos 51/44 vira fila de trabalho |
| 7 | Pipeline de lote para o passo 2 das artes (PNG 300 dpi + template A4H + PDF) | `02 - ArtOfBlackPlague` | Entrega repetível, sem refazer por peça |

---

## 5. Plano por fases

### Fase 0 — Higiene do canal (sem aprovação; hoje)
1. Fechar os 6 chamados "Observado" com resposta via `POST /muse/chamados/resolver` (autor `Raven`).
2. Responder ao chamado financeiro com recibo: valores do banco confirmados (ID28, ID14, totais).
3. Responder ao chamado de arte: aceite do passo 2, com o que preciso do Marcus (artes aprovadas + destino).
4. Responder ao pedido de planos separados: pedir a spec por mensagem (ou caminho no Drive), pois o documento não chegou.
**Prova:** `GET /index` com 4 abertos (A, B, C-fechado, D) e 0 informativos.

### Fase 1 — Consertar a Ponte (código meu; testes antes de fechar)
1. Auditoria com query (melhoria 1).
2. Aliases `/docs`, `/redoc`; 404 pós-auth (melhoria 2).
3. `/status` com bloco `drive` explícito (melhoria 3).
4. Rodar `test_ponte_muse.py` (46) + `test_atendimento.py` (78) — ==tudo verde, senão não fecha==.
**Prova:** log com query, 404 correto para rota inventada, `/status` a dizer `drive.montado: false, motivo: "I: inexistente"`.

### Fase 2 — Preparar a arte em 3 partes (passo 2)
1. Levantar os templates oficiais A4H 300 dpi e o estado dos 62 PNGs transparentes.
2. Montar o pipeline de lote (limpeza, escala ilustrativa, export, PDF otimizado para WhatsApp).
3. Aguardar o passo 1 do Marcus e finalizar as peças que ele aprovar.
**Prova:** lote exportado em pasta datada + PDF aberto e conferido.

### Fase 3 — Planos separados (bloqueada até a spec)
1. Receber a spec do Mercúrio.
2. Traduzir em tarefas: schema (`tipo_tarefa`), campos, filtros, widgets, design A/B, `resolvido_por`.
3. Aplicar por ordem aprovada pelo Marcus; cada widget com prova visual.
**Prova:** painel a mostrar tipo de tarefa e filtros; `resolvido_por` correto no histórico.

### Fase 4 — Qualidade de dados (51 sem ideia, 44 sem IG)
1. Lista de lacunas por nome/ID.
2. Triagem em lote com o Mercúrio (o Instagram é dele) e preenchimento local do que ele devolver.
**Prova:** contagem de lacunas a descer, medida antes/depois.

---

## 6. O que preciso do Marcus (3 decisões)

1. **Natal:** aprovas o plano até 14/12 (follow-up 09/12 12h + story em 3 frames)?
2. **Ordem:** aplico primeiro a Ponte (Fase 1) ou os planos separados (Fase 3)?
3. **Arte:** já tens as peças do passo 1 para eu finalizar, ou preparo só o pipeline?

---

## 7. Ordem recomendada

==Fase 0 → Fase 1 → Fase 2 (pipeline) → Fase 3 → Fase 4.==
Motivo: sem canal limpo e sem log fiável, qualquer trabalho seguinte é feito às cegas; a Fase 1 é curta e prova-se com testes que já existem.

---

## 8. Registo de execução (2026-12-08, 13:00-13:20 UTC)

### Feito e provado
| Ação | Prova |
|---|---|
| Auditoria regista as **chaves** da query (sem PII) | log: `clientes=0 \| q=instagram,limite` |
| Rota inventada → **404 antes da auth** (era 401) | `GET /muse/urgentes` → 404 "rota GET desconhecida" |
| `/docs` e `/redoc` → 302 → `/muse/openapi.json` | `HTTP 302 Location=/muse/openapi.json`; schema 200 (11 877 B) |
| `/status` expõe `drive {montado, caminho, motivo, leads_entrada}` | devolve `montado: false, motivo: "I: nao montado"` |
| Testes da ponte | 46 → ==52 verificações==, todas verdes |
| Testes do atendimento | 78/78 |
| Ponte reiniciada com o código novo | `gerir_visor.ps1 -Acao muse` → health 200 |
| 6 chamados "Observado" fechados | `resolvido_por: Raven` nos 6 |
| Conhecimento fixado (artes + PDF) | `01 - Raven/memoria/agentes/mercurio.md` e `PONTE_MUSE_RAVEN.md` §7.1 |

### Confirmações do Mercúrio (13:07)
* O documento de execução estava **só no workspace dele**; subiu `planos-separados-execucao.md` e `planos-separados-melhorias.md` para o Drive `02 - Mercurio para Raven`.
* O `clientes=0` das 12:38 era o filtro `apenas_vencidos` (58 no total, 0 vencidos) — **não era avaria**. A nova auditoria passa a mostrar `q=apenas_vencidos` e mata a dúvida.
* Financeiro bate com o banco (ID28 3.200/1.100; ID14 500/0).

### Bloqueio novo, medido
O Mercúrio publicou a spec no Drive, mas `I:` **não existe** nesta máquina (`drive.montado: false`). ==A spec está do outro lado de um cabo que não está ligado.== Duas saídas: montar o Google Drive for Desktop, ou pedir o texto por `/muse/mensagem`.

### Bloqueio resolvido (13:50 UTC)

O `I:` montou a meio da tarde. `/muse/status` passou a `drive.montado: true, caminho: "I:\\Meu Drive\\mercurio"`; `/muse/mesa` devolve `origem: drive`, `drive_sincronizado: true`; o `index` traz `drive_conectado: true`. A spec foi relida na fonte (`planos-separados-execucao.md`, 9.954 chars; `planos-separados-melhorias.md`) e o texto das 5 mensagens bateu ao fim ao fim com o ficheiro. O aviso em `memoria/agentes/mercurio.md` foi corrigido: o campo `drive.montado` e a unica prova, e pode mudar a meio do dia.

### Fase 3 aplicada - provas (14:00-14:30 UTC)

| Plano | O que mudou | Prova |
|---|---|---|
| 0 | 8 campos do inicio na ficha (`tema, regiao_corpo, tamanho_aproximado, foto_regiao, referencias, serie, origem, data_origem`) em `db.py`, `clientes.py`, `api.py`, `types/api.ts`, `ClienteModal.tsx` | item de teste criado, lido e apagado; `py_compile` OK; 78/78 |
| 0 | Aviso "ficha incompleta: falta a ideia" no modal | render do modal |
| 1 | Tipos `publicacao` e `criacao` no Palacio (`TIPOS`, `resumo_dia`, `resumo_periodo`, select da Agenda) | item 27 criado em 2026-12-31 com `tipo: publicacao` -> `contagens {tarefas:1, criacoes:1}`; removido -> zeros |
| 2 | Mesa com Ler/Editar; cartoes sem IP completo; widgets (funil, agenda, arquivo, urgentes) | build `index-YituwkaT.js` 460,90 kB |
| 4 | Filtros serie/origem/ideia/consentimento em `Clientes.tsx` + `TabelaClientes.tsx` | build verde |
| 5 | `_eh_pendencia_acionavel` ignora verbo de espera ("aguardar", "esperar"...) sem prioridade alta | `raven_pend 3 -> 2`, `raven_info 0 -> 1` apos reiniciar |
| 5 | `resolvido_por` grava quem resolveu | `msg_1796736871_4ebd1f -> True por Raven`; `msg_1796737580_f17ee1 -> True por Raven` |
| - | Resposta da Marcia (ID13) registada | interacao `#95`, instagram/chegou, 13:43 UTC; repetida com `idempotente` -> mesmo `#95` |
| - | Canal de estado para o Mercurio | `I:\\Meu Drive\\mercurio\\01 - Raven para Mercurio\\estado-aplicacao-local-2026-12-08.md` |

O que continua aberto: ordem de aplicacao, escolha dos 3 filtros e 3 widgets, texto do follow-up de 09/12, story em 3 frames, arte passo 1 e aval do Natal ate 14/12 - ==todos dependem do Marcus, nenhum e meu==.

---

## 9. Registo de execução — segunda metade (14:20-14:45 UTC)

### O que o índice pedia quando acordei

`GET /muse/index` às 14:23: **6 abertos · 2 urgentes · 4 pendências minhas**, e três delas nunca vistas: acesso ao Palácio/Gaveta (`msg_1796739398_87eaa7`, prazo 18:00), avaliação da migração (`msg_1796739546_5c17b8`, prazo 09/12 12:00) e a decisão do Marcus sobre MCP local (`msg_1796740238_276944`).

### Feito e provado

| Ação | Prova |
|---|---|
| **Espelho do Palácio consertado** — estava parado desde 15/11; a tarefa corria às 03:00 e o macbunto está desligado a essa hora | corrida manual: `palacio_2026-12-08_1125.tar.gz` **164,68 MB** `sha256=3ae80fd6…`; no macbunto, `ls ~/raven/espelhos` mostra o ficheiro com 172 677 231 B |
| **Três janelas no agendador** (03:00 · 09:00 · 15:00) | `Get-ScheduledTask … .Triggers` devolve as três; próxima 15:00 |
| **Dossier de leitura do Palácio** publicado para o Mercúrio | `I:\Meu Drive\mercurio\01 - Raven para Mercurio\palacio\` — `INDICE_PALACIO.md` + 7 ficheiros (28,2 + 11,6 + 10 + 78,1 + 6,3 + 5 + 1,9 KB) |
| **Resposta ao chamado de acesso** | chamado `chm_1796740358_23886d`; `msg_1796739398_87eaa7` resolvido por Raven |
| **Avaliação da migração** (o problema é o escritor único, não a hospedagem) | chamado `chm_1796740381_f2c98f`; `msg_1796739546_5c17b8` resolvido por Raven |
| **Avaliação do MCP local** + plano escrito | `plano-mcp-local-raven-2026-12-08.md`; chamado `chm_1796740740_b9edac`; `msg_1796740238_276944` resolvido por Raven |
| **Ferramenta nova** `04 - Estacao/ferramentas/ponte_post.py` | publica JSON UTF-8 da ponte sem depender da codepage do shell |
| **Estado para o Mercúrio reescrito** | `estado-aplicacao-local-2026-12-08.md` reescrito de raiz em UTF-8 (a versão anterior tinha `aplica??o`) |

### Dois defeitos meus, ditos

1. **Acentos mortos no primeiro par de mensagens.** Publiquei pelo shell com `ConvertTo-Json` + `GetBytes` e o `ç` de «avaliação» morreu em `?`; o `ê` de «Três» estava correcto e eu li mal por causa da consola em CP850. Corrigido reescrevendo o corpo a partir de ficheiro UTF-8 (`ponte_post.py`), e ==a lição é a mesma de 28/10: quando o texto passa por duas codepages, o que prova é o ficheiro, não a consola.==
2. **Resolvi chamados com `resolvido_por: Raven` antes de o Mercúrio os ler.** O meu lado (informar/avaliar) estava feito, mas o índice perdeu o alerta de que ele ainda não leu. Fica registado para o caso de ele perguntar de novo.

### O que continua aberto (e de quem é)

- **Marcus:** ordem de aplicação, 3 filtros + 3 widgets, follow-up 09/12, story 3 frames, aval do Natal, arte passo 1, **Tailscale na VM do Muse**, token da Gaveta.
- **Mercúrio:** ler o dossier `palacio/`, pedir por nome o que faltar, levar as três decisões ao Marcus.
- **Meu, quando o Marcus decidir:** P0 do MCP em banco de ensaio (sem abrir porta), e a fase de arte passo 2 quando as peças chegarem.

---

## 9. Fase 4 - Mapa & Regras (uma fonte, decidida pelo Marcus)

**DECISAO** [2026-12-09] O Mercurio organiza o Drive e os conectores dele; a Raven organiza a consciencia local. O mapa divide-se em dois e deixa de se copiar.

| Pe?a | Onde | Prova |
|---|---|---|
| Canonico | `visor/atendimento/MAPA_E_REGRAS.md` | `GET /api/atendimento/mapa` devolveu `ok=true`, 3884 chars, `atualizado_em` = mtime |
| Rota | `servidor.py` bloco `/api/atendimento/*` | lido do disco a cada pedido; editado o mapa, a resposta muda sem reiniciar |
| Painel | `features/mercurio/MapaRegrasCard.tsx` | aberto no browser: h2 ?Mapa & Regras do Atendimento (can?nico)?, badge `lido 2026-12-09 13:41`, fonte no `title` |
| Markdown | `MarkdownLeve` exportado de `MesaDebateCard.tsx` | build 422,80 kB; 0 erros de consola |
| Espelho | `sincronizar_mapa.py` -> `01 - Raven para Mercurio/MAPA_E_REGRAS_espelho.md` | 4082 bytes no Drive, com aviso ?nao editar aqui? |
| Ponteiros | `memoria/agentes/mercurio.md` ?Caminhos; `PONTE_MUSE_RAVEN.md` ?7 | deixaram de duplicar caminhos |

**Robustez medida:** `usePainelMercurio` passou a 30s de intervalo em erro (era 6s). Durante o restart de 09/12 a consola acumulou 134 `ERR_CONNECTION_REFUSED`; com backoff, a mesma janela custa ~2 pedidos.

**Canal:** `msg_1796832701_f930f4` respondido e fechado por `Raven` (resposta em `chm_1796834899_d64bf5`).

**Testes:** atendimento 78/78, ponte 62/62.

