# PAINÉIS — o que o Goblin vê e o que pode tocar

Mapa de todos os painéis do Atendimento com as **rotas reais** (verificadas em
`servidor.py` e `ponte_muse.py` em 2026-12-11). O que não tem rota não existe
para o Goblin, por mais que a função exista no `api.py`.

---

## 1. Navegação (o que o Marcus vê)

`src/shell/Sidebar.tsx` · rotas por hash em `src/shell/useRota.ts` (`#/area/vista`).

| Grupo | Item | Rota | Badge |
|---|---|---|---|
| — | **Hoje** (padrão) | `#/hoje` | vencidos |
| Clientes | Lista | `#/clientes/lista` | abertos |
| Clientes | Quadro | `#/clientes/quadro` | — |
| Clientes | Financeiro | `#/clientes/financeiro` | — |
| Clientes | Sessões | `#/clientes/sessoes` | — |
| Casas | **Palco** | `#/palco` | — |
| Casas | **Mesa** | `#/mesa` | urgentes Mercúrio |
| Casas | **Dia** | `#/dia` | Palácio atrasado |
| Sistema | Sistema | `#/sistema` (vista `ajustes` por omissão; também `mercurio`, `raven`) | — |

### Os 12 blocos do Hoje (`src/features/hoje/Hoje.tsx`)

| Coluna | Blocos (pela ordem padrão de `preferenciasHoje.ts:47`) |
|---|---|
| esquerda (1.35 fr) | `urgencias` · `publicacoes` · `falar` · `lembretes` · `sessoes` · `agendar` |
| direita (1 fr) | `financeiro` · **`palacio`** · `atividades` · `atrasados` · `mercurio` · `retoques` |

Preferências que mudam o visual (`preferenciasHoje.ts`): `layout` (`colunas` | `focado`),
`densidade` (`confortavel` | `compacta`), `ordem_blocos`, `ocultos`,
`ocultar_vazios`, `recolher_atrasados_apos`, `sidebar_ipad`. Sincronizam entre
PC, mobile e iPad via `GET/POST /api/atendimento/preferencias`.

---

## 2. Rotas de leitura do hub (`127.0.0.1:8770`)

`servidor.py:3613-3669`. Todas exigem `X-Panel-Token` quando o acesso não é local.

| Rota | Devolve | Painel que a usa |
|---|---|---|
| `GET /api/atendimento/status` | `abertos`, `vencidos`, `sessoes_hoje`, `a_agendar`, `retoques`, `lembretes`, `palacio_hoje` (contagens), `palacio_fechado`, `palacio_atrasados`, `palacio_vencem_hoje`, `dms_hoje`, `dms_pendentes`, `teto_dms`, `mercurio_urgentes`, `horas_por_dia`, `acesso_celular` | Topbar, badges, Admin |
| `GET /api/atendimento/clientes` | `categorias`, `situacoes`, `etapas`, `contagens`, `contagens_situacao`, `abertos`, `clientes[]` (fichas com `interacoes`), `vencidos[]`, `vencidos_total`, `financeiro` | Clientes (Lista, Quadro, Financeiro) |
| `GET /api/atendimento/blocos` | resumo dos 8 blocos de cliente | Clientes |
| `GET /api/atendimento/blocos?bloco=<id>` | clientes desse bloco | Clientes |
| `GET /api/atendimento/cliente/interacoes?id=` | timeline completa do cliente | Clientes |
| `GET /api/atendimento/cliente/publicacoes?id=` | publicações ligadas ao cliente | Clientes |
| `GET /api/atendimento/agenda?fonte=palacio&dia=` | **a ficha do dia** (ver `FICHA-DIA.md`) | Dia, Hoje (bloco `palacio`) |
| `GET /api/atendimento/agenda?fonte=estudio` | dia/semana/mês do estúdio + `a_agendar`, `retoques`, `lembretes` | Hoje, Clientes/Sessões |
| `GET /api/atendimento/agenda?fonte=tudo` | as duas fontes no mesmo dia | — |
| `GET /api/atendimento/preferencias` | `preferencias.hoje` + `aparencia` + `atualizado_em` | Hoje, Sistema |
| `GET /api/atendimento/mapa` | o markdown de `MAPA_E_REGRAS.md` + `caminho` + `atualizado_em` | Mercúrio → Mapa & Regras |

Erros: `ValueError` com «nao encontrado» → **404**; qualquer outro `ValueError` → **400**;
rota desconhecida → **404 antes da auth** (regra 2 do `MAPA_E_REGRAS.md`).

---

## 3. Rotas de escrita do hub

`servidor.py:4226-4245`.

| Rota | Escreve | Notas |
|---|---|---|
| `POST /api/atendimento/palacio/add` | novo item do Palácio | `tipo` validado; `prazo`/`hora` validados; `dono_vez` tem de estar em `DONOS_VEZ` |
| `POST /api/atendimento/palacio/update` | campos do item | `estado_post: agendado` **recusa sem prova**; mudança de `dono_vez` A→B regista passe |
| `POST /api/atendimento/palacio/feito` | `feito` + `status` | caminho próprio; `feito` sem `publicado` vira inconsistência na auditoria |
| `POST /api/atendimento/palacio/delete` | apaga o item | cascata: passa o histórico de passes e as ligações a clientes |
| `POST /api/atendimento/palacio/fechar` | fecha o dia (+ `conclusoes`) | |
| `POST /api/atendimento/palacio/reabrir` | reabre o dia | |
| `POST /api/atendimento/cliente/add` · `update` · `delete` · `mesclar` | CRM | |
| `POST /api/atendimento/cliente/interacao` | registo na timeline | |
| `POST /api/atendimento/sessao/add` · `update` · `delete` | agenda do estúdio | |
| `POST /api/atendimento/mensagem` | compõe e regista reabordagem | **o envio continua humano**: devolve texto + link para WhatsApp/Instagram. DM de Instagram acima de `teto_dms` fica pendente para a manhã seguinte |
| `POST /api/atendimento/preferencias` | preferências do painel | |
| `POST /api/atendimento/auditor/perguntar` | abre um job do Goblin | ver `FICHA-DIA.md` §5 |
| `POST /api/atendimento/auditor/estado` | lê o estado do job | |

### Rotas mortas (função existe, rota não)

| Função em `api.py` | Estado |
|---|---|
| `publicacao_ligar` (809) | **ligada 11/12 (#90)** → `POST /api/atendimento/cliente/publicacao/ligar` |
| `publicacao_desligar` (836) | **ligada 11/12 (#90)** → `POST /api/atendimento/cliente/publicacao/desligar` |
| `classificar_interacao` (760) | **sem rota** |

Ligar cliente ↔ publicação pelo hub passou a ser possível a 11/12 (#90):
rotas no `servidor.py` e botões Ligar/Desligar na ficha do cliente.
Histórico em `ERROS-E-DIVERGENCIAS.md` (item 7).

---

## 4. Ponte Mercúrio (`127.0.0.1:8776`)

`ponte_muse.py`. Contrato completo em `PONTE_MUSE_RAVEN.md` e
`ponte_openapi.py` (`/muse/openapi.json`).

**Arranque:** `04 - Estacao\visor\acender_raven.bat` (raiz: `abrir_estacao.bat`)
→ `gerir_visor.ps1 -Acao reiniciar` → `Start-PonteMuse` na 8776, junto do hub.
O Goblin conhece estas coordenadas desde 11/12 (`goblin.md`, secção Ponte;
detalhe de leitura na skill `auditor-palacio` §1).

**Leitura** (`Authorization: Bearer <MUSE_TOKEN>`): `/health`, `/index`
(inclui `placar_agentes`, `regras_gamificacao`, `publicacoes_hoje`,
`atividades_hoje`), `/status`, `/clientes`, `/agenda`, `/pauta-agenda`,
`/entregas`, `/mesa`, `/chamados` (só leitura — não marca lido).

**Escrita controlada**: `/lead`, `/leads/lote`, `/palacio/add`, `/mesa`,
`/chamados/novo`, `/chamados/responder`, `/chamados/resolver`.

**Bloqueios**: todas as rotas `*/delete` → 403; `/ponte-admin/*` rejeita
`Tailscale-Funnel-Request` → 403; auditoria regista chaves da query, nunca valores.

**Painel administrativo** (`/ponte-admin/*`, só local/tailnet):

- **GET**: `/ponte-admin/painel` (snapshot completo — `painel_admin_dados`, `ponte_muse.py:629`),
  `/ponte-admin/chamado/foto`, `/ponte-admin/arte/foto`.
- **POST** (`ponte_muse.py:3747-3764`): `/chamado`, `/chamado/resolver`,
  `/chamado/argumentar`, `/chamado/editar`, `/chamado/remover`, `/chamados/higienizar`,
  `/palacio/foto`, `/ingerir-drive`, `/mesa`, `/arte/unidade`, `/arte/chave-gemini`,
  `/arte/gerar`, `/arte/montar`, `/arte/correcao`, `/arte/upload`, `/arte/pilhas-sync`.

O que o Goblin usa hoje: `GET /ponte-admin/painel` (via skill `auditor-palacio`)
para os chamados abertos.

---

## 5. Painel a painel — ler e escrever

| Painel | O que o Goblin pode ler | O que pode escrever (com cota) | O que **não** pode |
|---|---|---|---|
| **Hoje** | os 12 blocos via `status`, `agenda` (ambas as fontes), `preferencias`, `blocos` | preferências do painel (layout/ordem) — risco alto, muda o visual do Marcus | nada que altere o código |
| **Dia** | a ficha do dia completa (`agenda?fonte=palacio`) | `palacio/add` · `update` · `feito` · `fechar` · `reabrir` | `palacio/delete` sem aprovação |
| **Clientes** | `clientes`, `blocos`, `cliente/interacoes`, `cliente/publicacoes` | `cliente/interacao`, `mensagem` (regista; envio humano) | `cliente/delete` · `mesclar` sem aprovação |
| **Palco** | `publicacoes` ligadas, `debug_artes` do `/ponte-admin/painel` | `/ponte-admin/arte/unidade` · `montar` · `correcao` | gerar arte nova, apagar arte |
| **Mesa** | `chamados` (abertos, urgentes, prioritários), `mesa`, `auditoria` | `chamado/responder` · `resolver` · `editar` · `argumentar` | `chamado/remover` sem aprovação |
| **Sistema** | `status`, `mapa`, `preferencias` | — | chaves, tokens, integrações |

Regras que valem em todos os painéis:

1. **Ler não consome estado** (regra 10 do `MAPA_E_REGRAS.md`): `GET` de chamados
   não marca lido; só `responder`/`resolver` fecham.
2. **Publicação real só com prova**: `link_publicado` só depois de publicado no Instagram.
3. **PII fora do git e do Drive**; tokens nunca em texto.
4. **Nada sai sem o aval do Marcus** — e a cota não substitui o aval.

---

## 6. Onde o Goblin ainda não chega

| Lacuna | Efeito |
|---|---|
| Não está em `passes.py:DONOS_VEZ` (`Marcus`, `Raven`, `Mercurio`) | não pode ser «dono da vez» nem receber passes |
| Não aparece no `CirculoAgentes` (só Raven ↔ Mercúrio) | invisível na gamificação do Hoje |
| Sem rota para ligar cliente ↔ publicação | não consegue amarrar peça e cliente |
| `edit: deny` | não corrige código nem docs sozinho |
| MCP `:8790` não estava a escutar (2026-12-10) | não contar com ele como fonte |

Ver `LIMITES-E-GAMIFICACAO.md` para o que se propõe fazer com cada uma.
