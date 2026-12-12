# LISTA DE CÓDIGOS DO LOTE — 11/12 a 15/01

Lista viva dos códigos para concluir o lote (#98). Começou a 11/12/2026, a
pedido do Marcus. O estado no banco (`palacio_itens`) é a verdade do
cumprimento; esta lista é a leitura humana dela, com a prova ao lado.

Regras:

- **Feito** só entra com prova: código em disco + teste verde ou registo no banco.
- **Valor** = `pontos_base` da atividade no Palácio (o placar só credita a
  quem fecha). Escala desta lista: 1 simples · 2 médio · 3 grande · 5 macro.
- A chamada-mãe **#98 só fecha quando todas as subtarefas fecharem** (regra
  do `lote.md`). Foi reaberta a 11/12 porque estava `feito` com subtarefas
  abertas.
- Cada conclusão atualiza o chamado do lote
  (`chm_1796989034_26e317`, Raven → Mercúrio) até ao fecho final.

## Códigos do lote

| ID | Código | Dono | Valor | Estado | Prova / onde vive |
|---|---|---|---|---|---|
| C1 | Descarte de DM pendente (`descartar_dm` + selo na timeline) | Raven | 2 | **FEITO 11/12** | `interacoes.py`, `Timeline.tsx`; `test_atendimento.py` 136 verdes; DM 213 `cancelada` no banco |
| C2 | Auditoria automática postadas × não postadas sempre no widget (#111) | Raven | 3 | **FEITO** (marcado 11/12) | `palacio.auditoria_publicacoes`, `PalacioHojeCard.tsx`, endpoints do auditor; `test_palacio.py` 63 verdes |
| C3 | Prova de agendado: link publicado ou `media_fbid` (base do M3) | Raven | 2 | **FEITO 10/12** | `palacio.atualizar` (regra do agendado); auditoria sinaliza divergências |
| C4 | Upload de fundo + combinação matriz+fundo → final ligado ao #ID (M4, #109) | Mercúrio | 3 de 5 | **FEITO (código) 11/12** — combinação local em PIL (traço intacto, sem custo; IA generativa segue no «Gerar» existente) | `POST /ponte-admin/arte/fundo/upload` + `arte/montar` com `fundo`/`palacio_id`; prova na secção 19 de `test_ponte_muse.py` (113 verdes). D1 pendente: modelo de fundo por aprovar |
| C5 | UI no folhear: «Enviar fundo» + «Combinar com o fundo» com preview (R7, #109) | Raven | 2 de 5 | **FEITO (código) 11/12** | Botões no folhear do Palco (`DebugArtes.tsx`); build limpo. Primeiro resultado gerado em `chamados_fotos/62_krampus_cranios-post-fundo.png` (fundo Vazio escuro: o traço preto some — modelo não recomendado sem placa clara) |

O item #109 vale 5 no total: 3 do backend/composição (C4) + 2 da interface (C5).

## Valores das restantes atividades do lote (#98)

| #ID | Atividade | Dono | Valor | Estado |
|---|---|---|---|---|
| #99 | R1 Curar o lote e fechar A/B/C por slot | Raven | 1 | Feito |
| #100 | R2 Selecionar artes do Bloco 2 | Raven | 1 | Feito |
| #101 | R3 Criar artes e frames no acervo (PIL) | Raven | 2 | Aberto |
| #102 | R4 Montar stories e ligar à pilha do dia | Raven | 2 | Aberto |
| #103 | R5 Escrever legendas do lote | Raven | 1 | Aberto |
| #104 | R6 Checkpoint semanal DM/alcance | Raven | 1 | Aberto |
| #105 | M1 Lógica data/hora ↔ Instagram | Mercúrio | 2 | Aberto (aceite) |
| #106 | M2 Biblioteca de conectores do Instagram | Mercúrio | 2 | Aberto (aceite) |
| #107 | M3 Prova peça a peça (link/`media_fbid`) | Mercúrio | 2 | Aberto (aceite) |
| #110 | Informe postadas × não postadas | Raven | 1 | Feito |

## Fora do #98 (só registo)

| #ID | Código | Dono | Valor | Estado |
|---|---|---|---|---|
| #90 | Fase 2: seleção de arte para #ID/`cliente_publicacoes` no Palco | Raven | 2 | **FEITO 11/12** — rotas ligar/desligar no hub (`servidor.py`) + Ligar/Desligar na ficha do cliente; suites 136+63 verdes, build limpo, smoke ao vivo no hub (desligar `ok/0`) |
| #90b | Separação das avulsas por linhas abaixo das pilhas (matrizes / em formação / finais) | Raven | 1 | **FEITO 11/12** — cabeçalhos por linha com contagem no Debug das artes; arrastar duas cartas mantém-se como criação de pilha; build limpo |
| #90c | Listagem do Palco nasce das pastas (sem allowlist a esconder ficheiros) | Raven | 1 | **FEITO 11/12** — auditoria pós-correção: acervo 65/65, prévias 62/62, flash 9/9, curadoria 7/7, posts 29/29 (faltam=0 em todas); `test_ponte_muse` 113 verdes |
| #90d | Apagar imagem no Palco (o inverso do upload) | Raven | 1 | **FEITO 11/12** — `POST /ponte-admin/arte/apagar` + botão «Apagar imagem» no folhear, com confirmação; bloqueia imagem ligada a publicação; secção 20 de `test_ponte_muse` (117 verdes), build limpo |
| #90e | Folhear em 3 colunas + Ver grande só básico | Raven | 1 | **FEITO 11/12** — lista à esquerda, imagem ao centro, «Informações da carta» à direita; Ver grande esconde o editor (básico + estado); corrigido o folhear vazio de pilha de post (filtro de usadas saltava as cartas do próprio post, ex.: #128) |
| #90f | Limite de upload de imagem sobe para 12 MB | Raven | 1 | **FEITO 11/12** — `MAX_ARTE_UPLOAD_BYTES` 2,5 MB → 12 MB e corpo HTTP 4 MB → 20 MB (base64), no backend e nos alertas do frontend; prova ao vivo na ponte reiniciada (3 MB de ensaio passou o limite, falhou só na validade da imagem); suite 118 verdes |
| #90g | Renomear ficheiro físico + categorizar e salvar | Raven | 1 | **FEITO 11/12** — `POST /ponte-admin/arte/renomear` move o ficheiro na pasta, atualiza referências (imagens ligadas, confirmados, unidades, foto do item) e guarda título/série/preço/finalidade/valor; campo «nome do ficheiro» + botão no editor; secção 21 (126 verdes), build limpo |
| #90h | Avulsa aberta com origem, renomear, vincular/desvincular e tipo | Raven | 1 | **FEITO 11/12** — campo «Pasta de origem» (pasta real do grupo) na ficha e no folhear; painel Unidade sempre visível ao abrir avulsa (mesmo sem número no nome); faixa rápida Renomear…/Vincular…/Desvincular #ID na caixa de Estado; finalidade com textura/fundo/frame; suite 127 verdes, build limpo |
| #90i | Renomear e salvar integra ao post; propriedades com listas de sugestão | Raven | 1 | **FEITO 11/12** — renomear com #ID+papel preenchidos integra a carta ao post no mesmo gesto; série/preço/#ID/campanha com datalist (dropdown editável), papel com Lâmina, série/preço/arte visíveis em todos os grupos e persistidos também no acervo; suite 129 verdes, build limpo |
| #90j | Lista de vincular com tipo (POST/REEL/STORY) e campanha | Raven | 1 | **FEITO 11/12** — sugestões do #ID mostram tipo + posição/título + campanha-mãe quando existe (ex.: `POST 3/11 — … · Campanha Final de Ano`); posts fora de campanha mostram só tipo+título |
| #90k | Distribuição das pilhas: campanhas × posts × coleções de origem | Raven | 1 | **FEITO 11/12** — «Todas as pilhas» separada em 3 secções com cabeçalho (Campanhas / Posts, stories e reels / Coleções de origem); pastas previas/flash/curadoria/recortes classificadas colecao (ORIGEM) e nunca post; post órfão sem nome de publicação ganha nome de distribuição «Post dia 11/12 — …»; suite 131 verdes, build limpo |
| #90l | Interruptor Organizar no header do Palco (secções ↔ espalhadas) | Raven | 1 | **FEITO 11/12** — toggle Por secções/Espalhadas junto a «Pilhas por categoria»: espalhadas mostra todas as pilhas juntas na ordem do servidor, sem cabeçalhos de secção; build limpo |
| #90m | Abrir a pilha da campanha mostra todas as suas subpilhas | Raven | 1 | **FEITO 11/12** — ligação pai←subpila por subset, interseção de #IDs e correspondência campanha↔pilha guardada (nome): clicar Campanha Final de Ano abre as 12 subpilhas (6 stories + 6 posts/carrosséis), não só a Story 09/12; suite 134 verdes |
| #90n | Painel lateral de informações da campanha ao abrir a pilha-mãe | Raven | 1 | **FEITO 11/12** — vista da campanha em 2 colunas (grelha + aside): campanha #, pilhas dentro, posts/reels, stories, cartas, postadas, chave e lista clicável das subpilhas com contagem; pilha guardada passa a trazer o #96; suite 135 verdes, build limpo |
| #90o | Estado visível na carta (magic badge) + drop integra ao post + painel com a publicação | Raven | 1 | **FEITO 11/12** — selo Postado (brilho esmeralda) / Parcial / Planejado no canto das cartas de pilha e campanha e selo Planejado nas avulsas ligadas; vínculos enriquecidos com dia/hora/formato/estado_post/feito/texto e painel do folhear com Pilha atual + Estado do post + Dia + Formato; soltar avulsa sobre subpila de post integra-a ao #ID; imagens de thumb já não roubam o drag (draggable=false); suite 136 verdes, build limpo |
| #90p | Composição no folhear (primitiva + fundos) e Copiar imagem para editar | Raven | 1 | **FEITO 11/12** — grupo fundos/texturas entra na listagem (pasta manda, sem pilha própria); painel do folhear com secção Composição: primitiva reconhecida por nome/número e fundos clicáveis; botão Copiar imagem (modal e folhear) duplica o ficheiro na mesma pasta e abre a cópia para renomear/categorizar/vincular sem tocar no original; suite 138 verdes, build limpo |
| #90q | Clique único no folhear abre a imagem individual | Raven | 1 | **FEITO 11/12** — clicar uma vez na imagem do centro do folhear abre a imagem individual (editor) em vez de avançar a pilha; clicar outra vez na carta já selecionada da lista também abre; Anterior/Próxima ficam nos botões próprios; build limpo |
| #90r | Folhear abre com a publicação primeiro; excluir imagem ≠ excluir story/post | Raven | 1 | **FEITO 11/12** — caixa «Informações do story/post» no topo do painel direito (publicação #, estado, dia, formato, tipo da imagem, processo Matriz→Formação→Final) antes das Informações da carta; botões separados Excluir imagem (ficheiro) e Excluir story/post #ID (registo no Palácio, via hub) no folhear e no editor; itens com `pub` (dia/estado/formato) vindos do backend; suite 139 verdes, build limpo |
| #90s | Arrastar pilha sobre pilha junta as duas numa pilha nova | Raven | 1 | **FEITO 11/12** — cartas de pilha (topo e subpilhas da campanha) são arrastáveis com token `pilha:<chave>`; soltar uma sobre a outra pede o nome e junta todas as cartas das duas na pilha nomeada do Marcus (sem alterar publicações nem ficheiros); soltar carta sobre subpila continua a integrar ao #ID; build limpo |
| #90t | Soltar carta numa pilha junta-se a essa pilha (sem prompt perdido) | Raven | 1 | **FEITO 11/12** — soltar carta sobre pilha de post integra ao #ID e sobre coleção/minha entra nessa pilha pelo nome, sem pedir nome novo; nome repetido ao juntar funde as cartas na pilha existente em vez de as descartar em silêncio; build limpo |
| #90u | Desvincular liberta o apagar; pilha nova abre ao formar-se; painel do story pela pilha | Raven | 1 | **FEITO 11/12** — desvincular limpa palacio_id/papel nas unidades e o apagar só bloqueia com ligação real (membership/foto), nunca por resíduo; juntar/largar abre a pilha nomeada nova; caixa do story/post no folhear resolve a publicação pela pilha (legenda/dia/estado/formato mesmo com 1 carta sem vínculo direto) e vínculos órfãos trazem chaves vazias; suite 147 verdes, build limpo |
| F0 | Fase 0 — análise verificada de pendências + rotina do Goblin | Raven | 2 | **FEITO 11/12** — processo documentado em `01 - Raven/memoria/raven_fase0_pendencias_em_fases.md`; rotina §7 na skill `auditor-palacio`; contagens de base (145 itens, 57 lixo Auditor, 52 reais, 50 chamados); fases #171–#174 criadas no Palácio |
| F1 | Fase 1 — exclusivos do Marcus separados e visíveis ao Goblin | Raven | 1 | **FEITO 11/12** — `dono_vez='Marcus'` em #31, #60, #61, #74, #82; segmento `PRECISA DO MARCUS` no retrato do Goblin (`api.py _auditor_retrato`) + instrução de resposta primeiro; hub reiniciado; testes 136+63 verdes |
| F4a | Fase 4 — higiene do Palácio (lixo + contraditórios) | Raven | 2 | **FEITO 11/12** — 59 lixos do Auditor (#113–#176) apagados (0 referências: passes/imagens/filhos); 3 contraditórios (#34, #62, #63) corrigidos `feito=1 → status=feito`; Palácio de 145 → **93 itens, 0 lixo, 0 contraditórios, 56 abertos reais**; backup `bak-higiene-fase4` |
| F4b | Fase 4 — decisões do Marcus no retrato | Raven | 1 | **FEITO 11/12** — `dono_vez='Marcus'` em #64 (5 decisões), #59 (3 artes #53 + #52), #75 (passe +0,25); retrato `PRECISA DO MARCUS` lista 8 exclusivos; abertos com dono: Marcus 9 · Mercurio 6 · Raven 8 |
| F2a | Fase 2 — ligações exatas arte↔publicação | Raven | 1 | **FEITO 11/12** — 5 correspondências exatas ligadas (título = nome da arte): #37→49 maçã, #39→30 taça, #40→45 coração, #43→62 krampus, #48→18 morcego; backup `bak-fase2-ligar` |

## Onde vive cada informação

- **Lote (plano e opções A/B/C):** `04 - Estacao/visor/atendimento/lote.md`
- **Esta lista:** `04 - Estacao/visor/atendimento/lista-codigos-lote.md` (este ficheiro)
- **Estados e valores (verdade):** banco `atendimento.db`, tabela `palacio_itens` (#98 e subtarefas)
- **Chamados:** `04 - Estacao/visor/canal_chamados_mercurio.json` + índice gerado `I:\Meu Drive\mercurio\00 - Ponte\INDEX_OPERACIONAL.md`
- **DM 213 cancelada:** `atendimento.db` → `interacoes` id 213 (`direcao='cancelada'`) e timeline da ficha 38; código em `interacoes.py` (`descartar_dm`)
