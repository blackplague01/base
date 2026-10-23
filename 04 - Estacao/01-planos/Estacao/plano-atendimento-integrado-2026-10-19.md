# Plano — Atendimento integrado na estação (2026-10-19)

**Decisão:** o CRM de clientes/agenda/mensagens deixa de ser uma app separada
(`instagram-autopost`) e passa a viver **dentro do mesmo sistema** da estação:
o **hub** (`visor/servidor.py`) é o backend e o **paineis da consola** served at
`/atendimento/` é a interface. O autopost é retirado, não apagado de imediato.

**Estado:** F0–F3 concluídas; F4 parcial (o legado fica intacto, o autopost sai do
sistema ativo); F5 em verificação.

## 0. Registo de execução (2026-10-19)

- **Backup:** `01 - Raven/backups/atendimento-2026-10-19/`
  (`igbot.db`, `clientes.csv`, `config.json`, `MENSAGENS-CLIENTES.txt`, `crm-export.json`).
- **Backend:** `visor/atendimento/` (db, clientes, interacoes, agenda, api, migrar, teste).
  Teste standalone: **OK (52 verificações)**.
- **Migração:** 24 clientes · 3 interações · 2 sessões · 1 meta, IDs preservados;
  banco em `visor/atendimento/atendimento.db`.
- **Rotas no hub:** `/api/atendimento/status|clientes|cliente/interacoes|agenda` (leitura)
  e `/cliente/*`, `/sessao/*`, `/mensagem` (escrita), com token próprio
  (`atendimento_token` no `rede.json`) fora do loopback. `X-Forwarded-For` respeitado,
  logo o Vite não fura a autenticação da LAN.
- **UI:** sub-app em `consola/atendimento/` (base `/atendimento/`), build em
  `visor/atendimento_web/`; servida pelo hub e pelo proxy do Vite.
- **Fluxo de mensagem:** testado de ponta a ponta (WhatsApp com texto pré-preenchido,
  interação registada, situação → `aguardando`, próxima ação +3 dias).
- **Consola:** cartão **Atendimento** substitui o Instagram Autopost no `#/admin`.
- **Autopost:** sem tarefa agendada nem processo; nada apagado no repositório legado.
- **F5 (verificação):** teste do backend OK (52); build da consola OK; build da
  sub-app OK (lint com 1 aviso pré-existente); migração idempotente protegida por
  `--force`; LAN sem token 401 e com token 200; páginas Hoje/Agenda/Clientes
  (lista, quadro, financeiro)/Ajustes e o envio de mensagem verificados no browser.
- **Pendente (F4):** decidir se o repositório legado é renomeado/arquivado
  formalmente. Nada foi apagado.

### Unificação da agenda do Palácio (2026-10-19)

- **Fonte:** SQLite (`palacio_itens`, `palacio_dias`) no mesmo
  `atendimento.db`; o Markdown deixa de ser lido/escrito pela app.
- **Notas antigas:** preservadas no disco (nenhuma exportação foi criada).
- **Importação:** `importar_palacio.py` — 2 notas, 8 itens (5 tarefas +
  3 obrigações), conclusões e estado de feitura preservados.
- **API:** `GET /api/atendimento/agenda?fonte=estudio|palacio|tudo` e
  `POST /api/atendimento/palacio/add|feito|delete|fechar|reabrir`.
- **UI:** seletor **Estúdio / Palácio / Tudo** na Agenda do Atendimento;
  bloco **Palácio** no `Hoje`.
- **Formulário do Palácio:** modal com rótulos explícitos (o que anotar, tipo,
  prioridade, matéria, alvo, hora/aviso, **prazo/data de término** e
  **nota/mensagem**). A nota é `observacao`; o prazo é `prazo`.
- **Edição:** o mesmo modal edita itens existentes (`/palacio/update`), com
  prazo, texto, tipo, prioridade, matéria, alvo, hora/aviso e nota.
- **Atrasos:** itens abertos com `prazo` vencido (ou obrigação de um dia que
  passou) aparecem em vermelho no Palácio e no `Hoje`; o topo e a barra lateral
  mostram a contagem `palacio_atrasados`. “Vence hoje” aparece em âmbar.
- **Consola:** `#/admin/agenda` foi removido e redireciona para
  `/atendimento/#/agenda?fonte=palacio`; o cartão Agenda saiu do Admin.
  As rotas antigas `/api/agenda/*` e as funções de agenda do `hub.ts` foram
  removidas — já não há um segundo caminho para escrever Markdown.
- **Jogo:** `AgendaSubsystem.gd` removido; a secção TAREFAS DO DIA do
  `RavenSignalsPanel` foi retirada. O painel passa `--check-only` (EXIT 0).
- **Testes:** `test_palacio.py` OK (19 verificações); `test_atendimento.py`
  OK (52); builds da consola e da sub-app OK.

---

## 1. O que fica e o que sai

### Fica (essência do CRM)

- `clientes` — categoria, situação, próxima ação, valores, consentimento.
- `interacoes` — timeline por cliente (mensagem, orçamento, esboço, sessão,
  pagamento, nota, mudança automática de situação).
- `sessoes` — agenda por dia, capacidade, tray "a agendar", retoques.
- Mensagens de reabordagem por categoria (`{nome}`, `{ideia}`).
- Painel **Hoje**, **Agenda**, **Clientes**, **Financeiro**.
- Importação única de `clientes.csv`.
- Autenticação por token e validação de `Host`.

### Sai (publicação/autopost)

- `client.py`, `token.py`, `tunnel.py`, `media.py`, `scheduler.py`.
- Tabela `posts`, fila, histórico de publicação, quota da Meta.
- Rotas `/api/upload`, `/api/update`, `/api/delete`, `/api/retry`,
  `/api/publish`, `/api/token`, `/api/discover`, `/api/settings` de publicação.
- Aba **Conteúdo**, upload, miniaturas, `cloudflared`/`ngrok`.
- Cartão "Instagram Autopost" no Admin da consola.

O campo `consentimento` permanece: deixa de ser trava de publicação e passa a
ser registo de autorização de imagem.

---

## 2. Arquitetura alvo

```
                    ┌──────────────────────────────────────────────┐
                    │ Hub da Raven — 127.0.0.1:8770                │
                    │                                              │
  consola 5173 ───► │  /api/...            (estação, já existe)    │
  (React)           │  /api/atendimento/*  (CRM, novo)             │
                    │  /atendimento/*      (UI do CRM, estático)   │
                    │                                              │
                    │  visor/atendimento/  (pacote Python)         │
                    │    db.py clientes.py interacoes.py agenda.py │
                    │    api.py migrar.py                          │
                    │                                              │
                    │  data/atendimento.db  (SQLite WAL)           │
                    └──────────────────────────────────────────────┘
                                      ▲
                                      │ migração única
                    ┌─────────────────┴─────────────────┐
                    │ instagram-autopost (legado)       │
                    │ data/igbot.db: clientes,          │
                    │ interacoes, sessoes               │
                    └───────────────────────────────────┘
```

- **Um backend:** o CRM é um pacote dentro do hub, não um processo à parte.
- **Uma origem:** em desenvolvimento o Vite faz proxy de `/atendimento` e
  `/api/atendimento` para o hub; em uso direto, o próprio hub serve a UI.
- **Uma UI:** a sub-app React do CRM mantém o desenho atual (Tailwind) e é
  servida em `/atendimento/`. Assim não se reescreve a interface nem se
  misturam os CSS.
- **Um acesso:** o Admin da consola ganha o cartão **Atendimento** com link
  para `/atendimento/`.

---

## 3. Mapa de ficheiros

### Backend (novo)

```
visor/atendimento/
├── __init__.py
├── db.py            conexão SQLite, schema, meta, iso/utcnow
├── clientes.py      categorias, situações, fichas, financeiro, CSV
├── interacoes.py    timeline
├── agenda.py        sessões, dia/semana/mês, tray, retoques
├── api.py           fachada JSON usada pelo servidor.py
├── migrar.py        importa as tabelas do igbot.db legado
└── test_atendimento.py
```

### Hub

- `visor/servidor.py` — importa `atendimento.api`, adiciona rotas e o serviço
  estático de `/atendimento/`.
- `visor/rede.json` — recebe `atendimento_token` (leitura/escrita na LAN).
- `visor/atendimento_web/` — build da UI (gerado; não editado à mão).

### Frontend (novo)

```
consola/atendimento/          (sub-app React copiada do CRM)
├── package.json
├── vite.config.ts            base '/atendimento/', build para ../../visor/atendimento_web
├── src/
│   ├── App.tsx               Hoje / Agenda / Clientes / Ajustes
│   ├── lib/api.ts            base '/api/atendimento'
│   ├── shell/                Sidebar, Topbar, BottomNav, PortaoToken
│   ├── features/hoje/
│   ├── features/clientes/
│   ├── features/agenda/
│   └── features/ajustes/
└── ...
```

### Consola (alterações)

- `consola/src/paginas/Admin.tsx` — remove o cartão Instagram Autopost; adiciona
  **Atendimento** com contagem de abertos/vencidos.
- `consola/src/canais/hub.ts` — `lerAtendimentoStatus()`.
- `consola/vite.config.ts` — proxy `/atendimento` → `127.0.0.1:8770`.

### Legado (arquivar, não apagar)

- `C:\Users\marcu\instagram-autopost` — fica intacto como referência.
- Backup de `data/igbot.db`, `data/clientes.csv`, `config.json` antes de migrar.
- Sem tarefa agendada `igbot` e sem processo a correr (verificado em 2026-10-19).

---

## 4. Contrato de dados

Tabelas migradas com os mesmos nomes e colunas:

```sql
clientes(id, nome, categoria, situacao, instagram, whats,
         ultima_tatuagem, ideia, observacao, valor_total, valor_pago,
         criado_em, proxima_acao, proxima_acao_em,
         consentimento, consentimento_em, atualizado_em)

interacoes(id, cliente_id, quando, canal, direcao, tipo, texto,
           situacao_antes, situacao_depois)

sessoes(id, cliente_id, dia, ordem, hora, duracao_min,
        valor_total, valor_sinal, status, descricao, criado_em)

meta(key, value)   -- inclui clientes_importados
```

Regras herdadas:

- mudar `situacao` grava automaticamente uma interação `mudanca`;
- `situacao` vazia conta como `nao_contatado`;
- `proxima_acao_em` vazio não vence — só não foi marcado;
- `vencidos` ordena pela data mais antiga;
- dinheiro é texto livre (`"R$ 1.200"`, `"2x350"`, `"a combinar"`);
- retoque = sessão `feita` com mais de 30 dias;
- exclusão de cliente remove interações e sessões (cascata explícita).

Meta da migração: **24 clientes, 3 interações, 2 sessões** preservados com os
mesmos IDs; `clientes_importados = 1` para o CSV não duplicar.

---

## 5. API

Todas as rotas devolvem JSON, `Cache-Control: no-store`.

### Leitura

| Rota | Devolve |
|---|---|
| `GET /api/atendimento/status` | versão, abertos, vencidos, sessões de hoje, a agendar, retoques |
| `GET /api/atendimento/clientes` | categorias, situações, etapas, contagens, fichas, financeiro |
| `GET /api/atendimento/cliente/interacoes?id=` | timeline |
| `GET /api/atendimento/agenda?de=\|dia=\|ano=&mes=` | semana/dia/mês + tray + retoques |

### Escrita

| Rota | Corpo |
|---|---|
| `POST /api/atendimento/cliente/add` | ficha |
| `POST /api/atendimento/cliente/update` | `{id, ...campos}` |
| `POST /api/atendimento/cliente/delete` | `{id}` |
| `POST /api/atendimento/cliente/interacao` | `{cliente_id, tipo, canal, direcao, texto}` |
| `POST /api/atendimento/sessao/add\|update\|delete` | sessão |
| `POST /api/atendimento/mensagem` | `{cliente_id, canal}` — compõe, regista e agenda seguimento |

### Regras de segurança

- **Loopback** (`127.0.0.1`/`::1`): leitura e escrita sem token.
- **LAN**: exige `X-Panel-Token`/`?token=` com `atendimento_token` do
  `rede.json`. O token nunca vai para o HTML; a UI pede-o (como o `PortaoToken`)
  e guarda-o no `localStorage`.
- O hub **nunca** serve `atendimento.db`, `rede.json` nem o token.

---

## 6. Fluxo de mensagem (a evolução principal)

`POST /api/atendimento/mensagem`:

1. lê a ficha;
2. monta `cliente.mensagem` (categoria + primeiro nome + ideia);
3. regista `interacao(tipo=mensagem, canal=whatsapp|instagram, direcao=saiu)`;
4. se `situacao == nao_contatado`, passa para `aguardando`;
5. se `proxima_acao_em` estiver vazio, define `proxima_acao=mensagem` e
   `proxima_acao_em = hoje + 3 dias`;
6. devolve `{ok, texto, url}` — no WhatsApp o `url` é
   `https://wa.me/<digitos>?text=<texto codificado>`; no Instagram é o perfil.

A UI abre o `url` numa nova aba. O envio continua humano (limite legal da Meta);
o que se automatiza é a composição, o registo e o seguimento.

Ações rápidas adicionais: **Registar resposta** (`respondeu`, `sem_interesse`,
`sem_grana`) e **Concluir seguimento**.

---

## 7. Fases

### F0 — Proteger (hoje)

- [x] Verificar processos/tarefas do autopost: nenhum ativo.
- [ ] Backup de `data/igbot.db`, `data/clientes.csv`, `config.json`.
- [ ] Exportar `clientes`, `interacoes`, `sessoes`, `meta` para JSON.
- [ ] Congelar o legado (sem commits de publicação).

**Aceite:** backups existem e abrem; contagens conferem.

### F1 — Backend no hub

- [ ] Criar `visor/atendimento/` (db, clientes, interacoes, agenda, api).
- [ ] `migrar.py` a partir do `igbot.db`, com validação de contagens.
- [ ] Rotas GET/POST em `servidor.py`.
- [ ] Teste `test_atendimento.py` (CRUD, situação → interação, agenda, mensagem).
- [ ] `GET /api/atendimento/status` sem chamadas externas.

**Aceite:** `curl`/teste devolve 24 clientes, 3 interações, 2 sessões; mudar
situação cria `mudanca`; mensagem cria interação e próxima ação.

### F2 — UI e ligação à consola

- [ ] Copiar `frontend/` para `consola/atendimento/`, base `/atendimento/`.
- [ ] Remover `features/conteudo`, token/Meta, falhas de publicação.
- [ ] `lib/api.ts` → `/api/atendimento`, token `X-Panel-Token`.
- [ ] Servir `/atendimento/*` pelo hub (SPA fallback).
- [ ] Proxy `/atendimento` no Vite da consola.
- [ ] Cartão **Atendimento** no Admin (substitui Instagram Autopost).
- [ ] `npm run build` e `npm run lint` sem erros.

**Aceite:** abrir `/atendimento/` no PC e no iPad (com token) mostra Hoje,
Clientes e Agenda; o Admin abre a mesma página.

### F3 — Evoluir o atendimento

- [ ] Enviar mensagem num clique (deep link com texto + registo + seguimento).
- [ ] Registar resposta num clique.
- [ ] Templates de categoria editáveis (DB ou JSON), sem tocar no código.
- [ ] Busca na lista; exportar CSV/JSON.
- [ ] Ajustes: horas/dia, token, backup.

**Aceite:** um cliente em `nao_contatado` passa a `aguardando` e aparece em
"Hoje" no dia do seguimento; a timeline mostra a mensagem.

### F4 — Retirar o autopost

- [ ] Remover cartão/código de autopost da consola e docs.
- [ ] Arquivar o repo legado (tag/branch `legado/autopost`).
- [ ] Remover referências a `cloudflared`/token Meta do fluxo ativo.
- [ ] Manter backup de `published/` e do banco antigo.

**Aceite:** nenhuma rota/UI de publicação ativa; nenhum processo/tarefa do
autopost; CRM funciona sozinho.

### F5 — Verificação final

- [ ] Teste de migração numa cópia.
- [ ] Teste de LAN (leitura/escrita com e sem token).
- [ ] Teste de recuperação (reiniciar hub, DB WAL, backup).
- [ ] Atualizar `README` e a memória da estação.

---

## 8. Delegação

| Frente | Dono | Ficheiros (fronteira) |
|---|---|---|
| Backend CRM | subagente/implementação | `visor/atendimento/**`, `migrar.py` |
| UI CRM | subagente/implementação | `consola/atendimento/**` |
| Integração hub | agente principal | `visor/servidor.py` |
| Consola | agente principal | `consola/src/paginas/Admin.tsx`, `canais/hub.ts`, `vite.config.ts` |
| Verificação | subagente/explore | testes e relatório, sem editar |

Regra: ninguém toca em `servidor.py` além do agente principal; ninguém toca em
`consola/atendimento/` além do dono da UI.

---

## 9. Riscos e rollback

- **Perda de dados:** backup obrigatório antes da migração; migração idempotente
  com `INSERT OR REPLACE` e IDs preservados.
- **Conflito de UI/CSS:** a sub-app mantém o Tailwind isolado em `/atendimento/`;
  não se mistura com o `index.css` da consola.
- **LAN exposta:** CRM pessoal exige token fora do loopback; o token não é
  servido.
- **Regressão da consola:** o Admin só ganha um cartão/link; o resto fica igual.
- **Rollback:** desligar as rotas `/api/atendimento/*` e voltar a abrir a app
  legada; o banco antigo permanece intacto.

---

## 10. Definição de pronto

- [ ] Um único hub serve o CRM e a consola.
- [ ] 24 clientes / 3 interações / 2 sessões migrados e conferidos.
- [ ] `/atendimento/` abre pelo Admin no PC e no iPad.
- [ ] Enviar mensagem: link WhatsApp com texto, interação registada, situação e
  próxima ação atualizadas.
- [ ] Nenhuma referência ativa a publicação/autopost no sistema.
- [ ] Build e testes verdes.
