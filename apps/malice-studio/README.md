# 🩸 Malice Studio v2.0 — Guia Prático do Operador

Ferramenta sidecar externa de desenvolvimento para o projeto **Malice** (Godot 4.7 · `C:\Users\marcu\Documents\malice`), isolada do repositório do jogo para manter o projeto Godot enxuto, seguro e sem assets duplicados.

---

## 1. Como Iniciar e Comandos Principais

```powershell
cd c:\Users\marcu\Raven\apps\malice-studio
npm install
npm run dev
```

- **Interface Web:** `http://localhost:5177/`
- **Raiz do projeto Malice:** por padrão, a Bridge local aponta para `C:\Users\marcu\Documents\malice`. Para apontar para outra cópia do projeto, defina a variável de ambiente `MALICE_PROJECT_DIR` antes de iniciar:

```powershell
$env:MALICE_PROJECT_DIR="D:\projetos\malice"
npm run dev
```

### Scripts úteis

| Comando | O que faz |
| :--- | :--- |
| `npm run dev` | Inicia o Vite + Bridge local na porta `5177` (`0.0.0.0:5177`) |
| `npm test` | Executa a suíte de QA (`node tests/qa_verify.mjs`) — validação somente-leitura no projeto real + escrita em sandbox temporário |
| `npm run build` | Gera o bundle de produção em `dist/` para checar integridade de compilação |
| `npm run preview` | Pré-visualiza o build de produção na porta `5177` |

### Layout Inteligente & Palco 3D (v2.0)

- **Cabeçalho:** possui 3 abas (`[1] Atores & .tres`, `[2] Grafos Narrativos`, `[3] Campanha & Campo`), o botão **`◧ Palco 3D`**, o indicador **`Bridge Online`** (passe o mouse para ver o caminho completo do projeto) e os contadores (`E:` inimigos, `N:` NPCs, `G:` grafos, `I:` itens).
- **Aba `[1] Atores & .tres`:** abre com o **Palco 3D (~44%)** à esquerda e o **Calibrador de Atores (~56%)** à direita.
- **Abas `[2]` e `[3]`:** recolhem o Palco 3D automaticamente para liberar **100% da largura** aos editores de 3 colunas. Sempre que quiser acompanhar o **Palco 3D** reagindo ao vivo (por exemplo, ver a névoa e iluminação responderem aos sliders do Campo Paramétrico), clique em **`◧ Palco 3D`** no topo (ou na alça lateral esquerda `PALCO 3D`).

---

## 2. Como Modificar um Grafo Narrativo Existente

Os grafos de diálogo ficam em `data/narrative/*.json` e são consumidos pelo `MaliceNarrativeEngine` no Godot.

1. Abra a aba **`[2] Grafos Narrativos`**.
2. No seletor superior (ao lado do título), escolha o arquivo `.json` desejado (ex.: `homem_que_nao_dorme.json` ou `pessoa_torre_agua.json`).
3. Ajuste, se necessário, a barra de metadados no topo: `id`, `speakerName` (nome padrão de quem fala) e `startNode` (nó de fallback caso nenhum `entryPoint` seja satisfeito).
4. **Editar `ENTRY POINTS` (Coluna 1 — Esquerda):**
   - Os `entryPoints` são avaliados **de cima para baixo** (`#1 Prioridade`, `#2`, etc.). Use `↑` e `↓` para reordenar ou **`+ Regra`** para criar uma nova entrada condicional.
   - Escolha o nó de destino no menu suspenso.
   - Preencha `requiresFlags` (flags separadas por vírgula que **precisam** estar ativas) e `forbidsFlags` (flags que **bloqueiam** esta entrada).
5. **Selecionar ou criar Nós (Coluna 2 — Centro · `MAPA DE NÓS`):**
   - Use a busca para filtrar por ID, texto ou tipo.
   - Clique em um cartão de nó para abri-lo no inspetor à direita. Tags `[START]`, `[EP]` e `[ÓRFÃO]` mostram o papel do nó no grafo.
   - Para criar um novo nó, escolha o tipo (`dialogue`, `choice`, `outcome` ou `action`) e clique em **`+ Nó`**. Também é possível **`Duplicar`** ou **`Excluir`** qualquer nó.
6. **Editar o Nó Ativo (Coluna 3 — Direita):**
   - **Renomear ID em cascata:** altere o campo `ID do Nó` e clique em **`Renomear ID`**. O estúdio atualiza automaticamente `startNode`, todos os `entryPoints`, `nextNode` e `options[].nextNode` que apontavam para o ID antigo.
   - **Tipo do Nó:**
     - `dialogue` / `outcome` / `action`: possuem campo `nextNode` (outro nó ou `END_EVENT` para encerrar).
     - `choice`: exibe o bloco **`OPÇÕES DE ESCOLHA`** com botões **`+ Opção`**, reordenação `↑/↓`, destino `nextNode` e ação opcional por escolha (`open_trade` ou `set_flag`).
   - **Texto & BBCode:** escreva a fala no campo de texto. Use os atalhos **`+ Carmesim`** (`[color=#e04850]...[/color]`) e **`+ Negrito`** (`[b]...[/b]`) e confira o resultado instantâneo na caixa de pré-visualização BBCode logo abaixo.
   - **Ações do Nó (`AÇÕES DO NÓ`):** clique em **`+ Ação`** para executar efeitos ao entrar no nó:
     - `set_flag`: define o nome da flag (ex.: `encontrou_pessoa_torre`) e o valor booleano (`true` / `false`).
     - `open_trade`: aciona a interface de troca do NPC no Godot.
7. **Validar Integridade:** clique em **`Validar (XE / YA)`** no topo da aba. O painel aponta links quebrados, nós `choice` sem opções e nós órfãos, com botão **`Ir`** para saltar direto ao nó problemático.
8. **Testar no Simulador de Diálogo:** clique em **`Simular Diálogo`**, informe flags iniciais de teste se desejar, percorra as opções clicando nas escolhas e verifique o registro de ações disparadas.
9. **Salvar:** clique em **`Salvar .json`** (o selo muda de `● Alterações pendentes` para `✓ Sincronizado`).

---

## 3. Como Criar um Novo Grafo Narrativo e Vincular a um NPC

1. Na aba **`[2] Grafos Narrativos`**, clique em **`+ Novo Grafo (.json)`**.
2. No formulário aberto:
   - **`ID / Arquivo (.json)`:** informe um identificador limpo em `snake_case` (ex.: `vigia_subsolo`). O arquivo será criado em `data/narrative/vigia_subsolo.json`.
   - **`speakerName Padrão`:** nome exibido nos diálogos (ex.: `Vigia do Subsolo`).
3. Clique em **`Criar & Abrir`**. O estúdio gera um grafo inicial com o nó `inicio` já selecionado e `startNode = "inicio"`.
4. Monte seus nós (`dialogue`, `choice`, `outcome`, `action`), opções, `entryPoints` e ações `set_flag` / `open_trade`.
5. Clique em **`Validar`** para confirmar `0E / 0A` e depois clique em **`Salvar .json`** para gravar o arquivo em `data/narrative/<id>.json`.
6. **Vincular ao NPC:**
   - Vá para a aba **`[1] Atores & .tres`**.
   - Selecione o NPC desejado na lista à esquerda (ou crie um novo NPC).
   - Na seção de identidade/diálogo do NPC, marque `is_talkable`, ajuste `speaker_name` se quiser sobrescrever, e selecione o novo arquivo `.json` no campo **`narrative_flow_path`** (o seletor atualiza automaticamente assim que um grafo é salvo).
   - Clique em **`Salvar .tres`**.

> Dica: na Aba 1, o botão de abrir narrativa ao lado de `narrative_flow_path` salta direto para o grafo vinculado na Aba 2.

---

## 4. Como Modificar uma Quest / Evento de Campanha

O **Campaign Director** gerencia eventos emergentes, setores, `storyFlagsCatalog` e o **Campo Paramétrico** em `data/campaign/campaign_director.json`.

1. Abra a aba **`[3] Campanha & Campo`**.
2. *(Opcional)* Clique em **`◧ Palco 3D`** no cabeçalho se quiser assistir em tempo real à névoa, iluminação de sódio, rim carmesim e partículas de cinza reagirem às mudanças do Campo Paramétrico.
3. **Selecionar Evento (Coluna 2 — Centro · `Eventos da Campanha`):**
   - Clique no cartão do evento que deseja editar. Os selos mostram se o evento está `ATIVO NA SIMULAÇÃO ★` (sorteado), `ATIVO NA SIMULAÇÃO` (elegível) ou `BLOQUEADO` para o estado atual dos sliders/flags.
4. **Editar Propriedades no `Inspetor do Evento` (Coluna 3 — Direita):**
   - **Identidade:** `ID do Evento`, `Título`, `Setor` (`sector`), `Peso` (`weight`) e a caixa **`Evento Efêmero`** (`ephemeral`, para incursões únicas / `.zos`).
   - **Condições (`conditions`):**
     - `Requer Flags` (`requiresFlags`): marque todas as flags que precisam estar ativas.
     - `Proíbe Flags` (`forbidsFlags`): marque flags que impedem o evento de ocorrer.
     - **Faixas do Campo Paramétrico:** ajuste `Min Paranoia`, `Max Paranoia`, `Min Estranheza` e `Min Profundidade`.
   - **Atores Envolvidos (`actors`):** marque os checkboxes dos inimigos/NPCs carregados da pasta `data/` ou edite os IDs separados por vírgula.
   - **Efeitos (`effects`):**
     - `Comportamento da Manada` (`herdBehavior`): deixe em `(usar emergente do campo)` ou force um comportamento específico (`WATCH_DOOR`, `SCAVENGE`, `SHELTER_HIDE`, `TRANCE_JACOBS_LADDER`, etc.).
     - `Preset Atmosférico` (`atmospherePreset`): `(usar emergente do campo)` ou preset fixo (`sodio_denso`, `cinza_exaustao`, `febre_carmesim`, `nevoa_abissal`, etc.).
     - `Conceder Flag ao Concluir` (`grantFlagOnComplete`): escolha ou digite a flag concedida ao terminar o evento.
5. **Testar ao Vivo (Coluna 1 — Esquerda):**
   - Arraste os sliders do **Campo Paramétrico** (`Paranoia`, `Escassez`, `Estranheza`, `Pressão Acústica`, `Profundidade do Poço`), selecione o `Setor da Incursão` e marque/desmarque as `Story Flags Ativas`.
   - Observe o bloco **`Simulador ao Vivo`**: comportamento da manada, atmosfera resultante, digest `.zos`, eventos disparados e o motivo exato de cada evento bloqueado.
6. **Salvar:** clique em **`Salvar campaign_director.json`** no topo da aba (ou **`Exportar JSON`** para baixar uma cópia local).

---

## 5. Como Criar Novas Quests / Eventos e Novas Story Flags

Para criar uma nova linha de quest conectando **Campanha** + **Diálogo de NPC**:

1. Na aba **`[3] Campanha & Campo`**, localize a seção **`Story Flags Ativas`** na coluna da esquerda.
2. Digite o identificador da nova flag no campo `nova_story_flag` (ex.: `sinal_torre_decifrado`) e clique em **`+ Adicionar Flag`** (ou pressione `Enter`). Ela entra imediatamente no `storyFlagsCatalog` e fica disponível nos checkboxes de todos os eventos.
3. Na coluna central **`Eventos da Campanha`**, clique em **`+ Novo Evento`** (ou use **`Duplicar`** para partir de um evento semelhante).
4. No **`Inspetor do Evento`** (coluna direita):
   - Defina um `ID do Evento` único (ex.: `evt_sinal_subsolo`) e um `Título`.
   - Escolha o `Setor`, o `Peso` e marque se é `Evento Efêmero`.
   - Em **`Condições`**, marque as flags necessárias em `Requer Flags` (ex.: `mote_ativo`) e proíba a própria flag de conclusão em `Proíbe Flags` (ex.: `sinal_torre_decifrado`) para que a quest não se repita após concluída.
   - Em **`Efeitos`**, preencha `Conceder Flag ao Concluir` com `sinal_torre_decifrado`.
5. **Amarrar a flag ao Grafo Narrativo:**
   - Na aba **`[2] Grafos Narrativos`**, abra o `.json` do NPC envolvido na quest.
   - Crie uma regra em `ENTRY POINTS` exigindo `sinal_torre_decifrado` (ou adicione uma ação `set_flag` com `sinal_torre_decifrado = true` no nó de diálogo em que o jogador conclui o objetivo).
   - Salve o grafo com **`Salvar .json`**.
6. Volte à aba **`[3] Campanha & Campo`**, alterne as flags e sliders, clique em **`Simular Nova Incursão`** para confirmar o disparo determinístico do evento e clique em **`Salvar campaign_director.json`**.

---

## 6. Como Criar e Calibrar Novos Inimigos e NPCs (`.tres`)

O **Calibrador de Atores** lê e grava os recursos `EnemyData` e `DesgarradoData` usando **patch cirúrgico**: preserva intactos `[gd_resource]`, `uid="uid://..."`, `[ext_resource]`, cores e quaisquer propriedades extras do Godot 4.7.

1. Abra a aba **`[1] Atores & .tres`**.
2. **Para calibrar um ator existente:** clique no inimigo ou NPC na lista à esquerda. O modelo `.glb` correspondente é carregado automaticamente no **Palco 3D** em postura padrão (`idle` -> `idle_nervous` -> `walk` -> primeiro clipe não-`death`).
3. **Para criar um novo ator:**
   - Clique em **`+ Novo Ator (.tres)`** no topo do painel.
   - Escolha o tipo (**Inimigo · `EnemyData`** ou **NPC · `DesgarradoData`**), informe o ID em `snake_case` (ex.: `enemy_espreitador` ou `npc_vigia_norte`), o nome de exibição e o arquétipo visual.
   - Confirme a criação — o novo `.tres` é gravado imediatamente em `data/enemies/` ou `data/npcs/` e selecionado no inspetor.
4. **Calibrar atributos:** ajuste os campos de identidade (`enemy_name` / `display_name`, `archetype`, `variant`, trocas de itens `trade_offered_item`/`trade_requested_item` para comerciantes, `narrative_flow_path` para NPCs conversáveis) e os sliders/campos numéricos de combate, velocidade, percepção e pânico.
5. **Matriz de Animações (`allowed_animations`):**
   - Marque ou desmarque as animações permitidas para o ator. Clipes com selo **`●3D`** existem de fato no `.glb` carregado no palco.
   - Use **`Habilitar Todas`** ou **`Somente Básicas`** para ajustes rápidos.
6. **Inspecionar no Palco 3D:**
   - Use os botões do topo do palco (`⌖ Câmera`, `⟳ Giro`, `◫ Malha`, `⊞ Grade`) e a barra de transporte em duas linhas na base: **Linha 1** (`▶/❚❚`, seletor de clipe, loop `∞`, velocidade `0.25x`–`2.0x`) e **Linha 2** (scrubber da linha do tempo + timecode `0.00s / 0.00s`).
7. Clique em **`Salvar .tres`** para aplicar o patch atômico no arquivo dentro do projeto Malice.

---

## 7. Resumo dos Arquivos Salvos em `C:\Users\marcu\Documents\malice\data\`

| Caminho relativo no Malice | Tipo | Aba do Studio | O que armazena |
| :--- | :--- | :--- | :--- |
| `data/enemies/*.tres` | Godot Resource (`EnemyData`) | `[1] Atores & .tres` | Stats, percepção, variante e `allowed_animations` de cada inimigo |
| `data/npcs/*.tres` | Godot Resource (`DesgarradoData`) | `[1] Atores & .tres` | Arquétipo, pânico, vínculo narrativo (`narrative_flow_path`), troca e animações de cada NPC |
| `data/items/*.tres` | Godot Resource (`ItemData`, leitura) | `[1] Atores & .tres` | Catálogo de itens usado nos seletores de troca dos NPCs mercadores |
| `data/narrative/*.json` | Grafo JSON (`MaliceNarrativeEngine`) | `[2] Grafos Narrativos` | `id`, `speakerName`, `startNode`, `entryPoints`, `nodes`, `options` e `actions` (`set_flag` / `open_trade`) |
| `data/campaign/campaign_director.json` | JSON de Campanha | `[3] Campanha & Campo` | `parametricField`, `sectors`, `storyFlagsCatalog` e lista de `events` com condições, atores e efeitos |
| `assets/characters/*.glb` | Modelo 3D (somente leitura) | Palco 3D | Malhas, materiais e clipes de animação servidos via `/malice-assets/` sem duplicar arquivos |

> **Segurança da Bridge:** a API local permite gravação estritamente em `data/enemies/*.tres`, `data/npcs/*.tres`, `data/narrative/*.json` e `data/campaign/campaign_director.json`. Scripts `.gd`, cenas `.tscn` e caminhos fora da raiz do projeto são bloqueados com HTTP `403`.

## Documentação de Arquitetura
Consulte também [PLANO_MALICE_STUDIO.md](docs/PLANO_MALICE_STUDIO.md).
