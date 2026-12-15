# LOTE — 11/12/2026 a 15/01/2027

Chamada de origem: **"criar todos os posts até 15/01"** (fio `chm_1796933589_05e618`).
Este ficheiro é o lote de trabalho: as opções para preencher o fluxo da Mesa e do acervo, e a divisão de atividades entre Marcus, Raven e Mercurio.

## A regra (o que é chamada e o que é observado)

- **Chamada** = um objetivo com dono e subtarefas. Nasce aberta e **só fecha quando todas as subtarefas fecham**. Ex.: esta.
- **Atividade** = uma subtarefa concreta, com um dono e um critério de pronto. Ex.: "compor o post #X com moldura 300 + selo".
- **Observado** = confirmação de leitura, sem ação. Não substitui o fecho de nada: regista e morre. Na higiene, um Observado sem ação fecha sozinho ao fim de 48 h. Se há trabalho a fazer, não é observado — é atividade.

## Estado real (DB validado localmente, 15/12)

- 16 publicações no lote (09/12–15/01): **5 publicadas** (#28/#29/#30/#66 stories 09/12, #53 carrossel 10/12, todas com link) e **11 planejadas com foto** (#664/#665/#667 em 18/12, #36/#740 em 19/12, #44 24/12, #46 26/12, #50 30/12, #52 31/12, #69+#743 em 01/01). **0 agendadas** (story não agenda nesta conta — 403 verificado; post manual nos horários).
- Campanha #96: 13 ativas, 4 publicadas, 9 planejadas, 0 divergentes. Imagens vinculadas: 22 válidas, 0 órfãs.
- #60 (tarefa): fotos das publicações tratadas no bloco dez (11 planejadas com foto); restam as 3 planejadas antigas sem formato (#59/#60/#61) para a limpeza do Marcus no Debug.
- **Lacunas reais**: 02–15/01 sem publicação (exceto 01/01 ocupado) — é aqui que o lote tem de preencher, com o ritmo aprovado pelo Marcus (D1).
- **Lista viva de códigos do lote** (feitos marcados, valores por atividade): `lista-codigos-lote.md`, neste mesmo diretório.
- As tabelas de calendário abaixo foram alinhadas a este estado validado em 15/12 (substituem o snapshot de 11/12).

## Calendário e opções

### Bloco 1 — 09 a 31/12 (validado 15/12, Curitiba → SC)

| Dia | Hora | Publicação validada | Estado |
|---|---|---|---|
| 09/12 | 12:00 | #28 Story Frame 1 — Bode Crânios (Principal) | publicado (link) |
| 09/12 | 15:00 | #29 Story Frame 2 — Michael Myers (2 projetos = Flash) | publicado (link) |
| 09/12 | 15:21 | #66 Story Homenagem Frank Miller | publicado (link) |
| 09/12 | 18:00 | #30 Story Frame 3 — Cara de cordeiro (Principal) | publicado (link) |
| 10/12 | 12:00 | #53 Carrossel Aniversário do Marcus (4 lâminas) | publicado (link) |
| 18/12 | 10:00 | #664 Story Frame 1 — Capa Série Flash R$ 300 | planejado (post manual) |
| 18/12 | 13:00 | #665 Story Frame 2 — Série Flash #16 | planejado (post manual) |
| 18/12 | 19:00 | #667 Story Frame 4 — Série Flash #23 | planejado (post manual) |
| 19/12 | 18:30 | #36 Chegada em Itapoá — Tribo do Sol SC | planejado |
| 19/12 | 20:00 | #740 Story Frame 2 — Estúdio Tribo do Sol | planejado |
| 24/12 | 18:30 | #44 Véspera de Natal no Tribo do Sol (sem oferta) | planejado |
| 26/12 | 12:00 | #46 Carrossel — Projetos Exclusivos (Principal R$ 500) | planejado |
| 30/12 | 18:30 | #50 Carrossel — Véspera do último dia em SC | planejado |
| 31/12 | 18:00 | #52 Story Agradecimento e fechamento do ano | planejado |

Stories não agendam nesta conta (403 verificado 15/12): os de 18/12 vão a post manual nos horários, com o manifesto hash (arquivo canónico 02 + atestado visual + md5). Marcação do estúdio Tribo do Sol **autorizada pelo André em 15/12 15:38** (registo da Cao a pedido do Marcus, fio `msg_1797360266_e28d54`) — publicação segue dependendo do aval do Marcus peça a peça; nada publicar só pela autorização.

### Bloco 2 — 01 a 15/01 ("Temporada SC", a preencher — validado 15/12)

Ritmo proposto: 3 posts/semana (ter/qui/sáb) + stories alternados. Artes reutilizáveis: Principal restantes (~15), sem desenhar nada novo. **Aprovado pelo Marcus: não** (D1 pendente) — opções abaixo são proposta até ele decidir o ritmo.

| Dia | Slot | Estado validado (15/12) | Opção A | Opção B | Opção C |
|---|---|---|---|---|---|
| 01/01 | 12:00 | #69 story Ano Novo + #743 post Ano Novo (**planejados, com foto**) | manter | + carrossel "Temporada até 15/01" | — |
| 02/01 | 12:00 | vazio | carrossel Principal (Krampus) | Flash (maçã medieval) | — |
| 03/01 | 18:30 | vazio | story presença Tribo do Sol | — | — |
| 06/01 | 12:00 | vazio | carrossel Principal 2×500→Flash | Duplas gatinhos | — |
| 08/01 | 12:00 | vazio | Flash bode crânios | Especial (âncora 2×350) | — |
| 10/01 | 12:00 | vazio | carrossel Principal (cavaleiro+lobo) | story making-of | — |
| 13/01 | 12:00 | vazio | Duplas & Pequenos (2×300) | Flash | — |
| 15/01 | 18:00 | #73 encerramento (tarefa) | balanço + CTA próxima temporada | story retrospectiva | — |

## Acervo de imagens

- Catálogo: 73 artes (70 disponíveis, 2 vendidas #18 crânio com morcego e #29 velociraptor, 1 reservada). O `catalogo-imagens.json` é a referência do acervo; conferir o estado antes de escolher.
- Molduras oficiais 300 (Flash) e 500 (Principal), templates transparentes e scripts de story (20 / 21-40) já existem.
- Composição: arte transparente + moldura da série + selo de preço, via PIL (provado no goblin 11/12 v3). A Raven cria os ficheiros no acervo; nada de desenho novo neste lote.
- Lacuna: o catálogo e os frames não estão no repositório local — reunir no acervo antes de compor. O Mercurio não mexe no acervo: só Instagram.

## Onde conferir (Palco → Debug das artes)

- Abrir **Palco → Debug das artes → Grupo: Todos os grupos**. A vista "Pilhas por categoria" lista as categorias em blocos (estilo Procreate), uma pilha por conjunto.
- **Estado confirmado (11/12):** hierarquia campanha → posts/stories → cartas, com **UMA só campanha ativa no topo: Campanha Final de Ano** (`11 cartas · 2 post(s) · 1 story(s)` · 6/11 postados). A pilha duplicada #96 saiu do topo. Dentro dela, 3 subpilhas: **Story 09/12** (4 cartas, 3 postados, frame 4 = cota), **Carrossel 10/12 #53** (3 artes `Mais_um_ciclo...` recuperadas por upload — 1 e 3 com md5 igual, conferir duplicado; TUDO POSTADO) e **POST DEZ01 #57** (4 cartas, NADA POSTADO, planeado 14/12). Ao clicar na campanha somem as imagens/avulsas e aparecem as subpilhas; só ao clicar numa subpila abre o folhear (voltar = “Voltar à campanha”). As **cartas avulsas (acervo, 65 com os 3 uploads)** ficam no nível de cima para combinar em novas pilhas (arrastar grava no DB via `POST /ponte-admin/arte/pilhas-sync` ou "+ Nova pilha"). Estilos: CAMPANHA (âmbar), STORY (roxo), POST (azul), SUA PILHA (tracejado); avulsas com selos STORY/POST conforme o formato. Postado visível: selo Postado/TUDO POSTADO vs NADA POSTADO e contagem X/Y. A listagem nasce das pastas, sem allowlist a esconder ficheiros (correção de 11/12 a pedido do Marcus: o que está na pasta é o que o Palco lista). Abaixo das pilhas, as avulsas aparecem separadas por linhas desde 11/12: matrizes transparentes, em formação e finais com moldura, cada linha com o seu cabeçalho e contagem. O post de teste #108 foi removido (substituído pelo carrossel real #53).
- **Carrossel #53 (10/12):** as 3 artes enviadas por upload estão ligadas ao #53 (`publicacao_imagens` capa+lâminas, `subtarefa_de=96`, capa em `chamados_fotos/carrossel-53-frame1.png`). A tarefa #59 (“escolher/enviar as 3 artes reais do #53”) continua aberta para aprovação do Marcus; trocar uma imagem: **Enviar PNG** na carta → Unidade com `#53`.
- **Arquitetura de estados (11/12):** cada imagem tem estado pelo conteúdo — **1 Matriz** (PNG transparente, avulsas) → **2 Em formação** (matrizes já ligadas a uma publicação, ainda sem fundo; ex.: frames do #57) → **3 Final** (design opaco com moldura/fundo, ex.: frames do Story 09/12 e os 3 uploads do #53). O estado aparece como selo na carta e no painel **Estado** ao lado da imagem aberta (pipeline + % transparente), junto da Unidade (registo+arquivo). **Regra visual de fundo:** vermelho (`bg-[#7a1414]` com padding) = transparente/sem moldura; fundo escuro próprio sem padding (`#0c0d13`) = moldura já incluída (thumb/grande/modal). Uploads finais continuam fisicamente no acervo por ora, mas já classificados FINAL — mover para `chamados_fotos` fica como próximo passo se o Marcus confirmar.
- **Auditoria de publicações (sempre ativa, 11/12):** `palacio.auditoria_publicacoes` corre a cada carregamento da aba Dia/Hoje e o widget **Palácio de Hoje** mostra as urgências (vencidas não postadas + hoje não postadas), futuras sem foto, fora da campanha e inconsistências. Registado como tarefa **#111** (sub de #98). Agente fixo **Goblin** (Auditor do Palácio; `.opencode/agent/goblin.md` + skill `auditor-palacio`, modelo **`opencode-go/minimax-m4`** — pago, o mesmo provider/motor do agente Build testado no Desktop a 11/12; o hub executa `opencode run --agent goblin --format json` com o retrato da auditoria já embutido na mensagem (o Goblin responde sem ferramentas, ~26 s); o texto devolvido é só a resposta final): lê auditoria + chamados abertos, avisa no widget com sinal sonoro de urgência nova (botão silenciar) e título `(!)` enquanto houver urgências. O widget do Hoje fala com o **agente real** (`/api/atendimento/auditor/perguntar` + polling de `/auditor/estado`) — não há resposta-modelo local. Nota: o gateway OmniRoute **não expõe** `opencode-go/minimax-m4` (muse-spark-1.1 deu 402, muse-spark-1.2-free deu 400), por isso o caminho deixou de ser a REST do gateway. No Hoje, o bloco do Goblin fica **acima de Atividades de hoje** por defeito (ordem migrada v2; ↑↓ no Personalizar respeitado depois).
- **Motores (11/12):** consola local em **5173** (`npm run dev` em `04 - Estacao/consola`); Raven da consola em **`opencode/big-pickle`** (pago, à escolha do Marcus — `raven.md`); o agente desta secção/TUI em **`opencode/deepseek-v4.1-flash-free`**; Goblin em **`opencode-go/minimax-m4`**. O `vite.config.ts` do Atendimento já não limpa `outDir` e o hub devolve 404 em assets em falta (rebuild deixa de matar abas abertas).
- **Enviar PNG:** botão **Enviar PNG** na barra do Debug das artes — grava no acervo local (`todos_desenhos_transparentes`) via `POST /ponte-admin/arte/upload` (base64, máx. 12 MB) e confirma a carta automaticamente; aparece logo em Avulsas.
- **Frame 4 do Story 09/12** (`story_20261209_frame4_aviso.webp`): **NÃO publicado — cota do Instagram atingida**; anotado no item do Palácio #31, em `arte_unidades_nome.correcao` e na allowlist.
- Story 09/12 (#28–#31) ligado à campanha #96 (`subtarefa_de=96`): por isso a campanha mostra o story correto como `Story 4/24`.

## Atividades (distribuição)

### Marcus
- [ ] **D1** Aprovar o ritmo (3 posts/semana + stories) e os blocos Jan/Fev.
- [x] **D2** Coruja/Espantalho 12/12: Principal R$ 500 (decidido 11/12; #55 corrigido).
- [ ] **D3** Fotos das 12 publicações sem foto (tarefa #60, 15/12).
- [ ] **D4** Aval peça a peça antes de publicar (regra da casa).
- [ ] **D5** Dizer as peças de 12/12 e 13/12 que faltam no #55/#56 das legendas.

### Raven
- [ ] **R1** Curar este lote com o Marcus e fechar as opções escolhidas (A/B/C por slot).
- [ ] **R2** Selecionar as artes do Bloco 2 (Principal restantes) e marcar as vendidas/reservadas.
- [x] **R3** Criar fisicamente no acervo as artes e os frames necessários (PIL: arte + moldura + selo). — Bloco dez criado/ligado no acervo e espelhado no Drive 01+02 (15/12); frames de janeiro por slot, no Palácio.
- [x] **R4** Montar os stories a partir dos frames e ligar à pilha do dia. — Pilha 18/12 montada e ligada (#664/#665/#667); demais stories por slot no Palácio.
- [x] **R5** Escrever as legendas do lote (respeitando a regra do agendado: só `agendado` com prova). — Legendas dez no Palácio (prefixos limpos #69/#743 em 15/12); janeiro por slot.
- [ ] **R6** Checkpoint semanal: medir DM/alcance e ajustar os slots seguintes.
- [x] **R7** UI no folhear do post: botão **Enviar fundo** + “Combinar com o fundo” (preview matriz→final). Ver chamado `chm_1796996146_f05785` / Palácio #109. — Upload de fundo e composição/preview de camadas já existem no Debug.

### Mercurio (online, só Instagram)
- [x] **M1** Lógica data/hora ↔ Instagram (plano vigente, 15/12): **story não agenda nesta conta** (403 verificado) — vai a **post manual nos horários da pauta**, com aval do Marcus peça a peça; feed/carrossel só agenda/publica com aval e prova (link/`media_fbid`). A prova de cada peça amarra: arquivo canónico no Drive (02 entrega / 01 arquivo) + atestado visual do Mercúrio + md5 no manifesto — mudou o arquivo, novo atestado antes de publicar. Conciliação Palco × Instagram a cada ciclo (função principal dele); divergência vira chamado com prova, nunca nota solta.
- [x] **M2** Biblioteca de conectores do Instagram (plano vigente, 15/12): código de conexão depositado em `02 - Mercurio para Raven/conexao-mercurio-api.py` (08/12); tokens/credenciais ficam **só na máquina dele** (nunca em Drive/git/chat); endpoints e filas documentados na Agendinha dele (§2 crons reais, §3 superfícies) e no manifesto de entregas da Ponte. Rotinas dele por relógio; urgente quebra a rotina e vai primeiro.
- [x] **M3** Confirmar, peça a peça aprovada, o agendamento/publicação no Instagram e devolver a prova (link/`media_fbid`). — Peças publicadas até 15/12 com link devolvido (#28/#29/#30/#66 stories 09/12, #53 carrossel 10/12); futuras peça a peça com aval, prova no Palácio.
- [ ] **M4** Upload de fundo + composição IA (matriz+fundo → final opaco ligado ao #ID), sem apagar as matrizes. Chamado `chm_1796996146_f05785` / Palácio #109 (prazo 15/12). D1 deste item: Marcus aprova o fundo/modelo e o primeiro resultado. — Upload/composição existem no Debug; aprovação do fundo/modelo e decisões de vínculos/#109 seguem com o Marcus.

## Estado em 15/12 (Raven) — fecho do fio-guarda-chuva

- **Publicações:** 5 publicadas com link (#28/#29/#30/#66 em 09/12, #53 carrossel 10/12 com 4 lâminas); 11 planejadas com foto (pilha 18/12 #664/#665/#667, chegada #36/#740 em 19/12, #44/#46/#50/#52/#69/#743) + 3 planejadas antigas sem formato (#59/#60/#61) para a limpeza do Marcus no Debug. Campanha #96: 13 ativas, 4 publicadas, 9 planejadas, 0 divergentes, 0 agendadas (story não agenda nesta conta, 403 verificado).
- **Acervo/Debug:** imagens vinculadas 22 válidas e 0 órfãs (`publicacao_imagens`); pilhas 3 (15 itens); `arte_unidades` 10; espelho duplo das imagens do Palco em Drive `01` (arquivo) + `02` (entrega), manifesto MD5, atestado visual + manifesto hash das 11 arquivados.
- **Temporada:** Curitiba fecha 15/12; chegada Tribo do Sol (Itapoá/SC) 19/12, temporada inteira, sem saída anunciada. Marcação do estúdio **autorizada pelo André** (15/12 15:38, registo da Cao `msg_1797360266_e28d54`); publicação continua peça a peça com aval do Marcus.
- **Segue operacional (não é este fio):** slots de janeiro como tarefas no Palácio; exclusões/vínculos/#109 (M4/D1) com o Marcus no Debug — recontagem final da Raven depois; D1 ritmo Jan/Fev e D3 fotos (#60) com o Marcus.
- **Fio `chm_1796989034_26e317`:** fechado pela Raven com esta matriz em 15/12; o trabalho vivo continua nas tarefas do Palácio e nos chamados por peça.

## Critério de pronto da chamada

1. Todos os slots de 11/12 a 15/01 com opção escolhida e arte definida.
2. Frames de story e composições de feed no acervo (R3, R4, M1).
3. Cada peça aprovada pelo Marcus (D4) e registada no Palácio com estado correto.
4. Lógica data/hora ↔ Instagram documentada e provada (M3).
5. Checkpoints semanais feitos (R6) e o fio da chamada fechado com o balanço de 15/01.
