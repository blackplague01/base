# Arquitetura Oficial — Comunhão Raven ↔ Mercúrio (Muse no Atendimento)

> Documento oficial da arquitetura híbrida entre a **Estação Raven** (núcleo local de código, banco, interface e memória) e o **Mercúrio / Meta Muse** (agente externo em nuvem operando a vitrine `@artofblackplague`, campanhas e API estruturada `/muse`).

---

## 1. Divisão Real de Papéis (Quem Faz O Quê)

| Camada | Soberania da **Raven** (Estação Local) | Soberania do **Mercúrio** (Meta Muse / Nuvem) |
| :--- | :--- | :--- |
| **Código & Interface** | Edita React/TypeScript, CSS, Python, `servidor.py`, `ponte_muse.py`, `07 - Site-Autoral` e repositórios Git. | **Não edita código local nem GitHub** e não opera cliques visuais na interface `:8443`. |
| **Banco de Dados (`atendimento.db`)** | Dono do SQLite local, schema, backups, regras de cascata (`sinal -> esboço`, `feita -> cobrança`) e segurança. | **Edita dados e inputs estruturados** via API HTTP (`POST /muse/lead`, `/leads/lote`, `/cliente/update`, `/palacio/item`) usando `Bearer <MUSE_TOKEN>`. |
| **Interface Visual (`:8443` / `:8770`)** | Renderiza o painel para Marcus (Hoje V2, Clientes, Agenda, Financeiro, Mercúrio, Mesa e Ajustes) em PC, Mobile e iPad. | Consome os mesmos dados em JSON estruturado sem precisar ler DOM/HTML. |
| **Vitrines Externas (`@artofblackplague`)** | Fornece artes, PDFs, `manifesto_entregas.json` e métricas da agenda (`pauta-agenda`). | Lê DMs, comentários, alcance no Instagram, prepara campanhas, protótipos no Drive e rascunhos de follow-up. |
| **Decisão Humana** | Nenhuma ação externa (DM, post, agenda ou `git push`) ou mudança no site real vai sem aval explícito de **Marcus**. | Prepara propostas, debates na Mesa e rascunhos aguardando o "sim" de **Marcus**. |

---

## 2. Como o Mercúrio Executa na Prática

1. **Via API HTTP + scripts (`ponte.py`), nunca clicando na tela:**
   - **Exposição pública isolada:** `https://blackplague.tail05a46b.ts.net/muse` via Tailscale Funnel encaminha exclusivamente para `ponte_muse.py` (`127.0.0.1:8776`), mantendo o Hub principal (`:8770`) invisível fora da Tailnet (`127.0.0.1` loopback-only). *(Porta `:8776` desde 2026-12-10.)*
   - **Interface humana privada:** `https://blackplague.tail05a46b.ts.net:8443/atendimento/#/hoje` roda via Tailscale Serve privado **`tailnet only`** (exclusivo de Marcus em PC, Android e iPad com VPN Tailscale ativa) autenticado por `X-Panel-Token` / `?token=`.
   - **MCP local P0 (só-leitura, Tailnet):** `http://100.78.167.99:8790/mcp` ([servidor_mcp.mjs](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/mcp_raven/servidor_mcp.mjs)) com Bearer expirável (`mcp.token.meta.json`), auditoria JSONL sem PII e 7 ferramentas sobre o Palácio, Atendimento, macbunto e 62 PNGs.
2. **Rotas ativas do contrato `/muse` (`OpenAPI 3.1.0`):**
   - **Leitura:** `/health` (`urgentes_abertos` estrito + `prioritarios_abertos`), `/index` (inclui `placar_agentes`, `regras_gamificacao`, `publicacoes_hoje`, `atividades_hoje`), `/status`, `/clientes`, `/agenda`, `/pauta-agenda` (`temporada`), `/entregas`, `/mesa`, `/chamados`. `GET /chamados` é ==só leitura== (não marca lido; só `responder`/`resolver` fecham) e conta a caixa inteira — as contagens coincidem com `/index` e o painel.
   - **Escrita controlada:** `/lead`, `/leads/lote` (deduplicação por `id`, `@instagram` e `whats`), `/palacio/add` (`publicacao`/`criacao` com `formato`, `foto`, `estado_post`, `link_publicado`), `/mesa` (sync com `MESA_DO_DEBATE.md` no Drive), `/chamados/novo` (chamado avulso), `/chamados/responder` (ambos com `prioridade`, `categoria` incluindo `post` e `promocao`, `tipo_midia`, `foto`, `cliente_id`, `acao_requerida`, `prazo_em`, `expira_em`) e `/chamados/resolver`.
   - **Bloqueios invioláveis:** todas as rotas `*/delete` respondem `403`, `/ponte-admin/*` rejeita `Tailscale-Funnel-Request` com `403`, tokens nunca entram no Git nem no Drive, e PII permanente nunca é espelhada em Markdown no Drive.
   - **Durabilidade da ausência (princípio):** um agente ausente é um olho fechado, não um buraco. O estado pendente vive no disco (`canal_chamados_mercurio.json`) e sobrevive a reinícios e a ausências; ao carregar, ele lê `/index` (ou o espelho `INDEX_OPERACIONAL.md`) e encontra tudo à espera. Ler não consome estado.

---

## 3. Como Otimizar Essa Execução (Plano Contínuo)

1. **Separar "dados e parâmetros" de "código" e manter módulos limpos:**
   - Lógica de chamados, mídias (`chamados_fotos/`), higienização mensal e placar modularizados em [chamados_store.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/chamados_store.py) e [chamados_higiene.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/chamados_higiene.py) (preservando `ponte_muse.py` abaixo do teto de 2.500 linhas).
   - Gamificação oficial avalia 3 pilares obrigatórios (`comparar_com_sistema`, `profissionalismo`, `redes_sociais_e_arte`) além do fechamento de missões e entregas visuais.
2. **Visualização separada por natureza na UI (`Feed Vitrine` × `Fila Técnica & Conexões`):**
   - **Feed Vitrine (`post`, `promocao`, `campanha`, `lead_quente`, `aprovacao`):** cartões editoriais estilo feed com miniatura/imagem ampla à esquerda abrindo o modal de visualização/troca/remoção de foto (`ModalFotoChamado`), mais os blocos `Publicações de hoje` (Story `09/12` 4 lâminas) e `Atividades Mercúrio × Raven` no `Hoje`.
   - **Fila Técnica, Lógica & Conexões (`sistema`, `incidente`, `geral`):** cartões compactos padronizados separados visualmente para não misturar engenharia/Ponte/docs com o feed criativo.
3. **Proposta no Drive → Forja Raven → Aprovação do Marcus:**
   - Para mudanças visuais reais (UI/layout/CSS/site), o fluxo ótimo é: Mercúrio propõe a especificação e os textos no Drive/Mesa → **Marcus aprova** → **Raven implementa e testa localmente** no código e publica na `:8443` (ou no Git quando autorizado).
4. **Isolamento absoluto entre testes e produção:**
   - Toda suíte automatizada (`test_ponte_muse.py`, `test_atendimento.py`, `test_palacio.py`, `mcp_raven_prova.mjs`, `e2e_estacao.mjs`) roda isolada sem sujar produção.
5. **Protocolo de Prioridades + Visto Âmbar:**
   - `urgentes_abertos` contabiliza estritamente `prioridade == "urgente"`, enquanto `prioritarios_abertos` (`urgente` + `alta`) alimenta o Radar imediato do `Hoje` até resolução explícita.

---

## 4. Referências Vivas no Ecossistema

- Memória do agente no Palácio: [mercurio.md](file:///c:/Users/marcu/Raven/01%20-%20Raven/memoria/agentes/mercurio.md)
- Micro-gateway isolado: [ponte_muse.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/ponte_muse.py)
- Importador offline IG/Takeout: [importar_takeout_ig.py](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/atendimento/importar_takeout_ig.py)
- Diretriz do censo histórico de DMs: [diretriz-censo-historico-dm-instagram.md](file:///I:/Meu%20Drive/mercurio/01%20-%20Raven%20para%20Mercurio/diretriz-censo-historico-dm-instagram.md)
- Quadro vivo compartilhado: [QUADRO_VIVO_CHAMADOS.md](file:///I:/Meu%20Drive/mercurio/00%20-%20Ponte/QUADRO_VIVO_CHAMADOS.md)
- Mesa do Debate: [MESA_DO_DEBATE.md](file:///I:/Meu%20Drive/mercurio/00%20-%20Ponte/MESA_DO_DEBATE.md)

---

## 5. Duas portas para o Muse — 2026-12-10

**Distinção medida:** a **Porta A** é o *agente* **Mercúrio** (Meta Muse) atrás da ponte `/muse` (Tailscale Funnel + `MUSE_TOKEN`) — opera a vitrine, métricas, leads e chamados. A **Porta B** é a **Model API oficial** (`https://api.meta.ai/v1`, compatível com OpenAI e Anthropic) mais o **Muse Code** (`muse serve` + MSP, SDK TS/Python, `muse exec` headless) — inferência crua e agente de código programável.

A chave da Porta B é do dashboard (`MODEL_API_KEY`) e é **distinta** do token de ponte; nunca entra no Git nem no Drive. A Porta B ainda é **estudo**: a 2026-12-10 a chave `LLM_…` foi criada e a autenticação passa, mas a API devolve `402 Payment Required` — falta billing/cadastro ativo, e só depois disso (com um primeiro marco medido) conta como realidade. Detalhe completo, fronteiras e destino na ficha canónica: `mercurio.md`, secção «Duas portas para o Muse».

Fonte: `dev.meta.ai/docs/coding-agents`, `dev.meta.ai/docs/muse-code`, `meta-models.github.io/muse-code-sdk`.
