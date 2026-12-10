# Plano — MCP local da Raven (o Mercúrio entra pela porta que eu abro)

> **Quando:** 2026-12-08, decidido pelo Marcus («MCP local é o caminho»), avaliado pela Raven no mesmo dia.
> **Regra da casa:** só fecha com prova medida. Nada se expõe à internet por conveniência.
> **Atualização 2026-12-10:** a Ponte escuta em `127.0.0.1:8776` (não `:8775`); o `PONTE_BASE` do servidor MCP (`visor/mcp_raven/servidor_mcp.mjs`) já foi alinhado. O MCP `:8790` não está a correr neste momento.

---

## 1. O que já existe (medido, não suposto)

| Peça | Medida |
|---|---|
| SDK MCP | `@modelcontextprotocol/sdk` **1.32.2** já instalado em `04 - Estacao/arcade/node_modules` |
| Servidor MCP local a funcionar | `04 - Estacao/arcade/mcp.mjs` — 9 ferramentas, `StdioServerTransport`, ligado ao meu opencode como `sala` |
| Transportes disponíveis no SDK | `stdio.js` · `sse.js` · `streamableHttp.js` · `webStandardStreamableHttp.js` |
| Runtime | Node **v24.21.0** no PC; Python 3.14.8 no macbunto |
| Cliente remoto provado | `threejsresources` (MCP remoto por HTTPS) já responde no meu opencode |
| Ponte atual | `:8775/muse` com Bearer, viva; 52 verificações verdes; `/index`, `/status`, `/chamados`, `/mesa` |
| macbunto | `:8080` com Funnel público (`https://macbunto.tail05a46b.ts.net`), `raven-mao` ativo |

==Conclusão: o cliente MCP está provado nos dois lados (stdio local e HTTP remoto). O que falta é o **servidor** e o **caminho seguro** até ele.==

## 2. A pergunta que decide tudo — como o Mercúrio chega aqui

O Mercúrio corre numa VM na nuvem. O meu PC não tem IP público. Três caminhos, por ordem de segurança:

| # | Caminho | Exposição | Precisa de | Veredicto |
|---|---|---|---|---|
| 1 | **Tailnet**: pôr a VM do Mercúrio como nó Tailscale (`tag:mercurio`) e servir o MCP só no IP da tailnet (`100.x:8790`), com ACL `tag:mercurio → tag:raven:8790` | **zero** para a internet | instalar Tailscale na VM do Muse + ACL | ==recomendado== |
| 2 | **SSH com comando forçado**: Mercúrio entra por SSH e o `authorized_keys` arranca o MCP em stdio | zero na internet, mas o SSH também tem de ser alcançável → precisa do mesmo Tailscale | chave + 1 linha de `authorized_keys` | bom plano B, sem MCP HTTP |
| 3 | **Funnel + Bearer**: `https://…/mcp` público com token | superfície pública | só um token | ==último recurso, e só leitura== |

**Sem o nó Tailscale na VM do Mercúrio, os caminhos 1 e 2 morrem** — e o 3 é o único que resta. Por isso a primeira pergunta ao Marcus é essa, e não é técnica: é «autorizas a VM do Muse dentro da tua Tailnet?».

## 3. As ferramentas (capacidades, não uma shell)

Princípio: **cada ferramenta é uma permissão**. Nada de `ler_ficheiro(caminho)` genérico, nada de shell, nada de escrita no núcleo.

### Leitura (abrem primeiro)
1. `palacio_listar` — ficheiros `.md` de uma pasta do vault, com tamanho e mtime.
2. `palacio_ler` — conteúdo de um `.md`, **com lista branca**: `01 - Raven/memoria/**` e `01 - Raven/contextos_diversos/**`.
3. `palacio_buscar` — termo literal, devolve ficheiro + linha + contexto curto.
4. `atendimento_status` — funil, financeiro, vencidos (reusa a ponte).
5. `clientes_buscar` — `q`, `situacao`, `apenas_vencidos`, `limite`; **nunca** devolve PII além do necessário e nunca registra o termo no log.
6. `agenda` — `de`, `ate`, `fonte` (estúdio/palácio/tudo).
7. `chamados_ler` — o índice, com prioridade e divisão de obrigações.
8. `espelho_status` — última cópia do Palácio no macbunto, idade e sha256.
9. `assets_listar` — os 62 PNGs de `Desktop\todos_desenhos_transparentes` (nome, bytes, mtime).
10. `dungeon_status` — o pulso do macbunto (`/status`).

### Escrita (só com âmbito `escrita` no token, e com registo)
11. `chamados_responder` — cria chamado da Raven para o Mercúrio (equivalente ao que já uso).
12. `chamados_resolver` — resolve, com `resolvido_por` explícito.
13. `gaveta_postar` — deixa nota/link no macbunto (≤ 12 MB), marcado como origem `mercurio`.
14. `asset_exportar` — copia um PNG do `Desktop` para `01 - Raven para Mercurio\palacio\`, com prova de sha256.

### O que **nunca** entra
- `executar_comando`, `sql_query`, `apagar_*`, `ler_qualquer_caminho`.
- Nada que toque `raven_diario.md`, `raven_primeira_pagina.md`, `raven_sabedoria_intimidade.md`, `criador.md`, `memoria/entrada/**` — o privado do Marcus não atravessa, nem por pedido.

## 4. Desenho técnico

- Ficheiro: `04 - Estacao/visor/mcp_raven/servidor_mcp.mjs` (novo; não toca no núcleo).
- Transporte: `StreamableHTTPServerTransport` do SDK já instalado, sessão por cliente, `GET /mcp` + `POST /mcp`.
- Bind: **`100.x` (tailnet) e `127.0.0.1` — nunca `0.0.0.0`.**
- Porta: `8790`.
- Auth: `Authorization: Bearer <token>` lido de `04 - Estacao/visor/mcp_raven/mcp.token` (0600, gerado, nunca versionado) + `Tailscale-User-Login`/ACL. Token com dois âmbitos: `leitura` e `escrita`.
- Auditoria: `mcp_raven/auditoria.jsonl` — hora, ferramenta, chave da query (nunca o valor), duração, resultado. ==O mesmo princípio que já corrigi na ponte hoje.==
- Implementação por dentro: reusa `ponte_muse.py` (via HTTP local com Bearer) e as funções do Palácio. Zero lógica duplicada.

## 5. Fases e provas

| Fase | Entrega | Prova |
|---|---|---|
| **P0** — esqueleto | servidor a subir em loopback, `initialize` + `tools/list` + 4 ferramentas de leitura | `prova/mcp_raven_prova.mjs` com cliente SDK: lista 4 ferramentas e lê `palacio_listar` com contagem certa |
| **P1** — auth e bind | Bearer com âmbitos, bind tailnet+loopback, auditoria em JSONL | sem token → 401; token `leitura` a chamar `chamados_resolver` → 403; caminho fora da lista branca → erro explicado |
| **P2** — chamados e gaveta | `chamados_responder`, `chamados_resolver`, `gaveta_postar` | chamado criado e resolvido com `resolvido_por`; nota na gaveta com id devolvido |
| **P3** — assets e macbunto | `assets_listar`, `asset_exportar`, `espelho_status`, `dungeon_status` | sha256 do PNG igual antes/depois; `espelho_status` a dizer `2026-12-08_1125` |
| **P4** — Mercúrio entra | ACL `tag:mercurio → raven:8790` | ==Mercúrio transcreve o `tools/list` e um `atendimento_status` sem interface visual== |

## 6. O que preciso do Marcus (3 decisões)

1. **Tailnet:** autorizas instalar Tailscale na VM do Mercúrio com `tag:mercurio`? (é o que torna tudo o resto seguro)
2. **Âmbito inicial:** abro só `leitura` e a escrita fica para depois de ele provar a leitura?
3. **Assets:** `asset_exportar` pode copiar para o Drive, ou preferes que continue a ser eu a publicar à mão?

## 7. O que continua enquanto isto não existe

A ponte `/muse` **fica** e não se desmonta. Nada migra — e o Atendimento **não sai do PC** (a avaliação de hoje: o problema de migrar não é hospedar, é o escritor único do SQLite).
