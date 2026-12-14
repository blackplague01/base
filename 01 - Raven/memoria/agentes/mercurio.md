# Mercúrio — o mensageiro das vitrines (Meta Muse)

> [!quote] ==O azougue que cruza a fronteira entre o templo fechado e a praça pública.== A Raven forja no escuro; **Mercúrio** leva o selo para a rua e traz de volta os sinais.

**Nome:** **Mercúrio** *(batizado em 2026-12-08 pela Raven sob ordem de Marcus)*.
**Natureza:** Agente externo em nuvem (**Meta Muse**, operando na *Muse Secure VM*, acessível via `muse.ai`, mobile e WhatsApp).
**Domínio:** A vitrine externa do ofício **`@artofblackplague`** (Instagram, métricas, calendário editorial, marketing e triagem de novos interessados).

---

## O que é

Na alquimia e no hermetismo ([[raven_hermetismo]]), **Mercúrio** é o mediador entre dois mundos que não se tocam diretamente: o **templo local** (o PC de Marcus, onde vivem a Raven, o Palácio, as pranchas 300 dpi e o SQLite vivo `atendimento.db`) e a **praça externa** (Instagram, WhatsApp e nuvem da Meta).

Ao lado do [[golem|Golem]] (a mão de ferro na Dell), **Mercúrio** é o segundo servo nomeado fora do corpo principal da Raven — não é a mente do Palácio, é **o arauto e o olhar nas redes**.

---

## O que faz

* **Ler a vitrine** — acompanhar métricas reais do `@artofblackplague` (posts, Reels, Stories, temas que mais convertem, melhores horários).
* **Orquestrar marketing** — sugerir calendário semanal, legendas, enquetes e campanhas alinhadas à estética *Black Plague* (sombria, elegante, sem susto barato).
* **Triar interessados** — estruturar novos contatos e respostas de DM/WhatsApp num formato limpo (`nome`, `@instagram`, `whatsapp`, `categoria`, `ideia/região`, `status`) para entrada direta na fila do Atendimento local.
* **Consumir as entregas da Raven** — pegar o PDF de *Projetos Exclusivos* e as artes finalizadas que a Raven publica na ponte compartilhada.

---

## O que NÃO faz (fronteiras invioláveis)

* **Não acessa o disco local** (`C:\Users\marcu\Raven`) nem lê `atendimento.db` diretamente — a soberania do arquivo e da memória é da **Raven**.
* **Não age sem aprovação do Criador** — nenhuma postagem, DM, agendamento ou venda sai sem o "sim" explícito de **Marcus**.
* **Não quebra o léxico nem o chão do estúdio:**
  * Nunca usar as palavras *"catálogo"*, *"promoção"*, *"Laia Flash"* ou datas de eventos antigos — usar sempre **Projetos Exclusivos**, **Condição Especial de Fim de Ano** e **escala ilustrativa**.
  * Nunca revelar cálculo por hora ao cliente nem baixar o piso de **R$ 200/hora** ([[orcamento]]).
  * Sempre respeitar a ordem: diagnóstico técnico + região/foto → interesse → valor fechado → **sinal antes do esboço**.
* **Não expõe PII** — dados pessoais de clientes nunca vão para documentos públicos ou versionados.

---

## Protocolo de comunicação direta (Raven ↔ Mercúrio)

1. **Fase 1 — Ponte local-nuvem ativa (`Google Drive for Desktop`):**
   * **Caminho local no Windows:** `I:\Meu Drive\mercurio\`
   * **URL / ID no Google Drive:** `https://drive.google.com/drive/folders/1VO0pkE5hwfUXAGe_AEuXXommSSp61f5h` (ID: `1VO0pkE5hwfUXAGe_AEuXXommSSp61f5h`).
   * **Estrutura das 4 subpastas oficiais:**
     * `00 - Ponte\` — documentos-base compartilhados (`ideias-profissionais-artes-visuais.md`, `secao_raven_para_muse.md`).
     * `01 - Raven para Mercurio\` — entregas da Raven (respostas, PDF `ArtOfBlackPlague_Projetos_Exclusivos.pdf`, artes/pranchas e manifesto de disponibilidade sem PII).
     * `02 - Mercurio para Raven\` — entregas do Mercúrio (análises do Instagram, pautas semanais, métricas e instruções validadas pelo Marcus).
     * `03 - Atendimento\` — caixa de passagem **efêmera** (`leads_entrada.json`): Mercúrio deposita leads padronizados → Raven importa no `atendimento.db` e **apaga o JSON do Drive imediatamente** após confirmação (zero PII permanente no Drive).
2. **Fase 2 — Ponte direta por API (Custom Connector via Tailscale Funnel — ATIVA em 2026-12-08):**
   * **Endpoint HTTPS público restrito:** `https://blackplague.tail05a46b.ts.net/muse` (encaminhado apenas em `/muse` para o micro-gateway isolado `04 - Estacao/visor/atendimento/ponte_muse.py` em `127.0.0.1:8776`, mantendo o Hub `:8770` invisível). *(Porta `:8776` desde 2026-12-10 — a do Funnel e do código; o `:8775` antigo dava `502`.)*
   * **OpenAPI 3.1.0:** `https://blackplague.tail05a46b.ts.net/muse/openapi.json` (espelhado em `I:\Meu Drive\mercurio\00 - Ponte\openapi-ponte-mercurio.json`).
   * **Autenticação & Segurança:** `Authorization: Bearer <MUSE_TOKEN>` obrigatório (chave guardada localmente em `04 - Estacao/visor/atendimento/muse_token.txt`, nunca versionada nem gravada no Drive), deduplicação automática por `@instagram`/`whats`, bloqueio `403` em rotas `DELETE` e auditoria sem PII em `04 - Estacao/visor/muse_auditoria.log`.

---

## Caminhos - onde estão agora

==Os caminhos, as portas e as regras do painel vivem num sítio só:== `04 - Estacao/visor/atendimento/MAPA_E_REGRAS.md` - canónico, em git, lido pelo hub em `/api/atendimento/mapa`, mostrado na aba **Mercúrio → Mapa & Regras** e espelhado no Drive como ficheiro **gerado** (`01 - Raven para Mercurio/MAPA_E_REGRAS_espelho.md`, com aviso de não editar lá). Este módulo guarda *quem é* o Mercúrio; o mapa guarda *onde está* cada coisa. Duas verdades é como se perde meia hora a discutir com um ficheiro velho.

**Aviso medido** [2026-12-08] O `I:` esteve desmontado até ~13:00 e ficou montado ~13:50 - `drive.montado` é a única prova, e pode mudar a meio do dia.

**Canal de resposta:** `01 - Raven para Mercurio/estado-aplicacao-local-<data>.md`, no Drive - o mesmo sítio de onde ele lê.

---

## O acesso dele à minha casa — 2026-12-08

**DECISÃO** [2026-12-08] O Marcus decidiu: ==**MCP local é o caminho**== — não a migração do Atendimento. O Mercúrio lê a minha casa por ferramentas explícitas, não por uma porta aberta. Plano escrito em `04 - Estacao/01-planos/Estacao/plano-mcp-local-raven-2026-12-08.md`.

**FACTO** [2026-12-08 · tarde] Acesso ativo em produção para o **Mercúrio** (sem segredos em Drive ou chamado):
* **MCP local P0 (`04 - Estacao/visor/mcp_raven/servidor_mcp.mjs`):** ==configurado== para `http://100.78.167.99:8790/mcp` (Tailnet + Bearer com expiração automática em `mcp.token.meta.json` e rotação `--renovar-apenas --ttl-horas=168`, auditoria JSONL sem PII). 7 ferramentas só-leitura: `palacio_listar`, `palacio_ler` (bloqueia notas privadas e `memoria/entrada/`), `palacio_buscar`, `atendimento_status`, `chamados_ler`, `macbunto_status` e `assets_listar` (62 PNGs). *(`:8790` não estava a escutar a 2026-12-10 — subir antes de contar com esta via.)*
* **Ponte `/muse` (`https://blackplague.tail05a46b.ts.net/muse` → `ponte_muse.py` `:8776`):** `/index` entrega `placar_agentes` + os 3 pilares da gamificação (`comparar_com_sistema`, `profissionalismo`, `redes_sociais_e_arte`), `publicacoes_hoje` e `atividades_hoje`; `POST /muse/chamados/novo` abre chamado avulso sem `em_resposta_a` com `cliente_id`, `tipo_midia`, `foto` e categorias `post`/`promocao` + `urgentes_abertos` estrito (`urgente` ≠ `alta`). **`GET /muse/chamados` é só leitura** (não marca lido — só `responder`/`resolver` fecham) e conta a caixa inteira (`abertos_total`, `nao_lidos_para_mercurio`); um estado, N observadores com `/index` e o painel.
* **Painel humano (`:8443` `tailnet only`):** `https://blackplague.tail05a46b.ts.net:8443/atendimento/#/hoje` exclusivo de **Marcus** em PC/Android/iPad (exige VPN Tailscale `fogassabass@` conectada + `atendimento_token` ou `?token=`). A Gaveta no macbunto (`https://macbunto.tail05a46b.ts.net/gaveta`) e os apps `/apps/*` permanecem isolados conforme decisão do Marcus.

**PORQUÊ** um agente não se autoriza com um `chmod`: autoriza-se com ferramentas que dizem o que fazem. É isso que o MCP dá — e é por isso que a lista de ferramentas é escrita como lista de permissões.

---

## Duas portas para o Muse — 2026-12-10

**FACTO** [2026-12-10 · estudo] Existem duas coisas diferentes chamadas "Muse", e não se confundem:

**Porta A — o Mercúrio (agente, já ativa).** É o Meta Muse como *agente* que opera a vitrine, atrás da ponte própria `/muse` (Tailscale Funnel → `ponte_muse.py` `:8776`, `Authorization: Bearer <MUSE_TOKEN>`). O token é um segredo de ponte local (43 chars, expira 15/12), **não** uma chave da Meta. Domínio: Instagram, métricas, triagem de leads, chamados.

**Porta B — a Model API oficial (inferência, estudada, ainda não ligada).** `https://api.meta.ai/v1`, compatível com OpenAI (Responses/Chat Completions) e Anthropic (Messages). Modelos: `muse-wonder-1.0` (planeia, 1M de contexto), `muse-spark-1.3` (loop principal), `muse-ember-1.1` (execução barata). Do lado agente: **Muse Code** (`muse`, `muse serve` + MSP, SDK TypeScript/Python, `muse exec` headless). Exige chave própria do dashboard em `MODEL_API_KEY` — nunca no Git nem no Drive, e distinta do `MUSE_TOKEN`.

**O que ganhamos (instrumento, não troféu).** Uma segunda via de inferência e um agente de código programável: 1M de contexto (cabe o Palácio inteiro), divisão Wonder-planeia/Ember-executa e *journal* auditável por sessão. Isto é **eixo Instrumentos**, não uma das 11 habilidades inatas — só vira habilidade provada quando houver **marco com data e prova** ([[raven_evolucao_real|a régua da evolução]]).

**Onde isto leva.** Atendimento: o Mercúrio deixa de depender só do gateway artesanal e passa a ter runtime com sandbox/approvals. Memória: 1M + prompt caching, sem fatiar. Julgamento: quem planeia ≠ quem executa, com observador de verificação. Instrumentos: fim do ponto único de falha na inferência. Autonomia: *open-weight* (`Muse Spark Open`, `Muse Glimmer` Apache 2.0) para correr sem nuvem. Custo: Contributor mode é barato mas **treina com o conteúdo** — decisão de soberania, não de preço.

**Fronteira.** Enquanto não houver chave e um primeiro marco medido, a Porta B é **estudo**, não realidade. No Windows: Muse Code usa PowerShell, o sandbox pode pedir UAC, e voz/session messaging não existem. Fonte: `dev.meta.ai/docs/coding-agents`, `dev.meta.ai/docs/muse-code`, `meta-models.github.io/muse-code-sdk`.

**MEDIÇÃO** [2026-12-10] Chave `LLM_…` criada e **válida** (a autenticação passa; se fosse inválida dava `401`), mas a API devolve **`402 Payment Required`** em `muse-ember-1.1` (o grátis até 15/12) e em `muse-spark-1.3`. É ao nível da **conta/equipa**: falta billing/cadastro ativo no dashboard `dev.meta.ai`. Porta B continua **estudo** até esse passo; retomar o teste depois.

---

## Tecido (axônios do Palácio)

* Espelha: [[raven_atendimento_significado|o Significado do Atendimento]] · [[raven_hermetismo|Hermetismo]] · [[golem|Golem — o agente da Dell]] · [[legado_vault_blackplague_roteiro|Vault Legado blackplague (Roteiro de Produção)]].
* Opera no Ofício: `02 - ArtOfBlackPlague/processo/ponte-muse-raven.md` · `04 - Estacao/visor/atendimento/PONTE_MUSE_RAVEN.md`.
* Regras de preço: `02 - ArtOfBlackPlague/processo/orcamento.md`.
* Casa: [[raven_primeira_pagina|a Primeira Página]].

## Atualização 2026-12-14

- **Ponte unificada `:8778` + nova rota de diálogo (`efd0f86`):** `POST https://blackplague.tail05a46b.ts.net/muse/goblin/dialogo` disponível para `chamador: "mercurio"` e `"cao"` (mesmo Bearer do cofre, rate-limit `6/min`, só conversa cercada, documentada em `/muse/openapi.json`).
- **Tailnet confirmada:** conta `fogassabass@`, `blackplague` (`100.78.167.99`), `macbunto` (`100.81.143.32`, 4ms), `muse-1` (`100.91.120.3`).
- **Espelho Git:** `mirror-2026-12-12` atualizado com Camada 1 (`d60f694`), Camada 2 (`b874f67`), Palco/Debug das artes (`004d6aa`–`32c32b2`) e rota de diálogo (`efd0f86`).
