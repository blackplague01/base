# Sala do Mercúrio — Biblioteca como Palácio

Documento criado por Mercúrio em 2026-12-08, a pedido do Marcus.
Destino: `blackplague01/base`, pasta `docs/`.

Regra do Marcus (2026-12-08 23:23 -03): as criações não devem ficar só na
biblioteca. A biblioteca deve ter os eixos e encaixes, os corredores e as
salas. Esta é a organização da sala do Mercúrio.

## 1. A ideia

A biblioteca não é uma pilha de arquivos. É um palácio: tem eixos
(caminhos principais), salas (cada criação com seu propósito), corredores
(fluxos entre as salas) e encaixes (como cada sala se liga às outras, à
Ponte, ao Drive, ao git e ao Atendimento).

## 2. Os eixos

| Eixo | O que atravessa | Salas nele |
|---|---|---|
| Atendimento | Clientes, fichas, agenda, financeiro | Painel de Auditoria, Atendimento |
| Publicação | Campanhas, stories, carrossel, follow-up | Publicações de hoje, Projetos Disponíveis, Gamificação |
| Memória | Palácio, Mesa, Drive, git | Painel de Auditoria, Gamificação, Mapa Completo |

## 3. As salas

### Projetos Disponíveis — a entrada (vitrine)
- Página rápida de negócios: as 4 séries dos Projetos Exclusivos, O Pacto
  e o atalho do Instagram.
- Artefato `projetos-disponiveis-artofblackplague`, link público para o
  adesivo do story 3 (frame do lobo, #30).
- Encaixe: recebe quem vem das publicações; leva para o Instagram.

### Publicações de hoje — a sala do dia
- Painel das publicações de hoje: stories 9:16, carrossel 4:5, chamada e
  calendário até 31/12.
- Artefato `publicacoes-de-hoje`, protótipo para aprovação.
- Regra do Marcus: manter como está. Pode virar MOC fechado ou landing de
  contato depois da página dos Projetos de Natal, quando o tempo se esgotar.
- Encaixe: mostra o que é planejado e agendado; ideia e publicadas ficam
  na aba Mercúrio (Mesa de Ideias).

### Painel de Auditoria — a sala de controle
- Auditoria da integração: estado ao vivo, linha do tempo, erros,
  redundâncias e o plano em fases.
- Artefato `painel-de-auditoria-mercurio`, atualizado com o audit de
  08/12/2026 22:20 -03.
- Encaixe: lê o `/index`, os chamados e a Mesa; aponta o que precisa do
  aval do Marcus.

### Gamificação — a sala de missões
- Cartão ponto evoluído (ficha do personagem: nível, barra de XP,
  insígnias, buffs) e painel de missões (infográfico por campanha, cards
  ligados às conquistas).
- Artefato `gamificacao-mercurio-e-raven`, em construção.
- Plano em `docs/plano-gamificacao-cartao-ponto.md`.
- Encaixe: lê o placar do `/index`, os `#ID`s do Palácio, os chamados e
  a Mesa; a campanha de Natal é a primeira quest.

## 4. Os corredores

- Publicações de hoje → Projetos Disponíveis: o link público da página
  no adesivo do story 3 (#30).
- Painel de Auditoria → Mesa do Debate: o que o audit aponta vira item
  da Mesa, com estado, dono, prazo e progresso.
- Mesa do Debate → Atendimento: cada decisão vira ficha, sessão ou
  publicação, com `#ID`.
- Gamificação → todas as salas: cada missão concluída numa sala vira XP,
  insígnia e buff na sala de missões.
- Drive → salas: `00 - Ponte` (índice e Mesa), `01 - Raven para
  Mercurio` (mapa completo, 62 PNGs, índice de `#ID`s),
  `02 - Mercurio para Raven` (documentos e composições),
  `03 - Atendimento` (caixa efêmera de leads).

## 5. Os encaixes (conexões)

| Conexão | Para onde | O que passa |
|---|---|---|
| Ponte `/muse` (Tailscale Funnel, Bearer) | Hub `:8770` via `:8775` | Índice, chamados, clientes, agenda, Mesa, entregas |
| Tailscale Serve `:8443` (Tailnet) | Painel Atendimento | Visual do painel, com `atendimento_token` |
| Google Drive | Pastas 00, 01, 02, 03 | Documentos, artes, Mesa, índices |
| GitHub `blackplague01/base` (main) | Código do Atendimento | `04 - Estacao`, `AGENTS.md`, `docs/` |
| GitHub `blackplague01/01` (main) | Site | Página do Instagram |
| MCP Raven `:8790/mcp` (read-only, 7 ferramentas) | Palácio, status, macbunto, 62 PNGs | Leitura ao vivo |
| Macbunto (Tailnet) | Espelhos, Gaveta | Arquivos e caixa de entrada |

## 6. Regras da sala

- Nada fica só na biblioteca: cada criação tem eixo, sala, corredor e
  encaixe declarados aqui.
- Um fato, um lugar: a Mesa é índice, o documento é referência, o painel
  é vista, o Palácio é memória, o Atendimento é operação.
- Nada é publicado, enviado, agendado, cobrado ou gasto sem o aval
  explícito do Marcus.
- Sem PII de cliente em `.md` permanente no Drive ou no git. Sem token em
  arquivo ou log.
