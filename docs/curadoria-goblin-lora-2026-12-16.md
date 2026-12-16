# Curadoria Goblin LoRA — material inventariado (2026-12-16)

Origem: chamado `chm_1797383860_966566` (correção da arte #27 + nota do Marcus
"tenho mais referencias me pergunte") e portão do mapa em
`05 - Destilacoes e Auditorias/mapa-goblin-pilhas-grelhas-imagens-lora-2026-12-15.md`.
**Nada foi treinado.** LoRA só com decisão explícita do Marcus. Originais intactos:
curar aqui = selecionar/captionar cópias para dataset, nunca repintar a matriz.

## Referencias existentes verificadas

| # | Arquivo | Origem | Formato | Papel no dataset |
|---|---|---|---|---|
| 1 | `27_goblin_saltando.png` (arte #27, 1538×1160 RGBA, 379.971 bytes) | Acervo local `todos_desenhos_transparentes` + cópia Drive `01/matrizes` (md5 idêntico) | PNG transparente autoral | **Matriz-alvo nº1** (estilo canónico) |
| 2 | `bp_29_goblin_saltando.png` (1666×1296 RGB, 811.945 bytes) + `bp_29_goblin_saltando.txt` | `02 - ArtOfBlackPlague/criacoes/lora-dataset/01_gravura_pronto` | Gravura fundo branco + caption existente | **Estilo alternativo** (gravura) — caption modelo reutilizável |
| 3 | `11-12-flash-goblin.png` | Drive `02/publicacoes/composicoes-flash-reais-2026-12-11-31` | Peça composta (moldura/selo) | Secundária (fluxo flash, não desenho puro) |
| 4 | `goblin.png` (256×256 RGBA) + 12 clips `goblin-*.mp4` em `atendimento_web/avatars` | Widgets Hoje/Dia | Poster + poses animadas (observando, inquieto, bravo, frenesi, fechado, visto, sino-frenetico, reaberto, executando, curioso, idle×2) | Secundária (poses/estados; frames extraíveis, estilo render) |

## Lacunas para o Goblin desenhável ser consistente

- Só **uma** matriz de desenho (#27, pose saltando) — LoRA com 1 pose vira carimbo dessa pose.
- Dois estilos misturados sem decisão: transparente autoral (#27) vs gravura fundo branco (bp_29).
- Faltam poses de referência: frente neutra, perfil, costas, gesto do sino, gesto do livrinho/lanterna, expressões (calmo, bravo, frenesi) e leitura de escala/proporção (cabeça/mãos/garras/capuz).

## Perguntas para o Marcus (as referencias que ele disse ter)

1. Quantas poses/versões do Goblin tens guardadas além da #27 e da bp_29? Em que formato (PNG transparente, fundo branco, foto de página)?
2. O alvo do treino é o estilo **matriz transparente** (#27) ou a **gravura** (bp_29) — ou os dois com captions separados?
3. Onde estão os ficheiros (pasta/Drive) para eu inventariar e copiar para o dataset sem tocar nos originais?
4. A correção pedida na #27 é sobre o desenho em si (pose/proporção) — mas matriz canónica não se repinta por terceiros; a correção vem das tuas referencias novas, certo?

## Portao (do mapa, sem atalhos)

- [ ] Mapa pilhas/grelhas/imagens aprovado — **feito 16/12 01:09** (cumprido).
- [ ] Acervo LoRA só com frase exata + certa + prova, zero PII — este inventário é o começo.
- [ ] Retestes repetidos nas frases que falharam (baterias 20/50/100 + lote Cao já fechados).
- [ ] Núcleo determinístico continua falando fato; LoRA, se vier, fica na borda e passa pela cerca igual.
- [ ] **Marcus decide treinar** — explicar/selecionar não é autorização para treinar.

## Poses em T e folhas do Marcus (Downloads, 11–15/12)

Postado por Marcus em `Downloads` (não no Drive até agora, exceto 2 cópias
identificadas). RGB/JPG — são **gerações/esboços**, não desenho autoral novo;
a curadoria separa **autoral** (matriz #27) de **gerado** (abaixo) e a escolha
do alvo é do Marcus.

**Lote de hoje à noite (15/12, 2720×1530):**

| Arquivo | Bytes | Nota |
|---|---|---|
| `Goblin_training_dataset_sheet_poses_ac3b8e02.jpg` | 2.223.142 | Folha de poses para dataset (candidata a fatiar) |
| `Goblin_facial_expression_variati…_c76c8724.jpg` | 2.612.973 | Variações de expressão facial |
| `Goblin_sitting_on_rock_72b1af78.jpg` | 2.854.209 | Sentado na pedra |
| `Goblin_sitting_on_rock_talking_b8ea903b.jpg` | 2.796.341 | Sentado na pedra falando |
| `Goblin_talking_to_himself_6f946781.jpg` | 2.889.746 | Falando sozinho |

**T-poses/esboços (11/12, 928×1152 salvo nota):**

| Arquivo | Bytes | Cópia no Drive |
|---|---|---|
| `Criar_esboços_em_T-pose_8438c103.jpg` | 768.117 | Sim — `02/goblin-folha-tpose-a-pose.jpg` |
| `Criar_esboços_t_pose_goblin_5b201145.jpg` | 695.580 | Sim — `02/goblin-folha-construcao-variante.jpg` |
| `Esboços_de_poses_para_goblin_9ce3601d.jpg` | 562.861 | Não |
| `Goblin_T-pose_sketches_cb6688c2.jpg` | 443.877 | Não |
| `Criar_esboços_de_goblin_ba92ce2a.jpg` (896×1200) | 979.480 | Não |

**Variações de atividade (11/12, mesmo lote):** `Create_activities_for_goblin_286fb441_2K.jpg`, 3× `Criar_variações_atividade_goblin_*` (uma tem cópia em `02/goblin-folha-poses-idle.jpg`) e 2× `Criar_variações_para_goblin_*`.

Decisões que faltam do Marcus: (1) alvo autoral (#27) vs gerado (poses/folhas) ou ambos com captions separados; (2) fatiar a folha de poses do dataset em imagens individuais ou usar inteira; (3) onde guardar a cópia de trabalho do dataset (sugestão: Drive `05` ao lado deste mapa, originais em Downloads intocados).

## Dataset montado (16/12, ordem do Marcus: fazer da melhor forma)

Marcus decidiu: nao se importar com os originais (/Downloads como material de trabalho) e fazer da melhor forma. Dataset montado em **Drive 05/lora-goblin-dataset/** (21 imagens, originais intactos nos Downloads/acervo):

- **autoral/** (track primario): copia da matriz #27 + caption transparente.
- **gravura/**: bp_29 + caption existente (trigger goblin_vigia).
- **poses/** (fatiadas das folhas, etiquetas removidas): 4 vistas da folha de dataset (frente/perfil/tres-quartos/acao), 4 rostos expressivos, 4 T/A-poses, 4 do estudo com anotacoes — cada uma com .txt.
- **cenas/** (secundarias): sentado na pedra, sentado falando, falando sozinho.
- **MANIFESTO-LORA-GOBLIN.md** no mesmo sitio: ficheiro, bytes, md5 e caption por imagem.

Decisoes tomadas pela Raven (revogaveis pelo Marcus): tracks separados por estilo com captions proprias (autoral transparente != gravura fundo branco != poses); folhas fatiadas (nao inteiras) porque o trigger aprende por pose; variacoes de atividade de 11/12 ficam como reserva fora do dataset. **Nada treinado**: o portao continua fechado ate decisao expressa do Marcus.
