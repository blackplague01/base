# Review — Create-a-Superstar & Edit Moveset (WWE)

> [!quote] "O Create-a-Superstar dava corpo; o Edit Moveset dava alma. Um fazia o lutador parecer; o outro fazia o lutador *lutar*."

> [!warning] **Fonte e precisão**
> Este review é **conhecimento externo ao código** — reconstruído de memória dos jogos, não medido em `.gd`. Nomes de abas, contagens de slots e estreias por versão **podem variar** entre SVR 2010/2011 e WWE '12/'13. Trate como mapa conceitual, não como catálogo exato. Antes de citar em plano, revisar.
> Irmão de: `story_designer_wwe.md` (o modo de roteiro).

---

## 1. Onde o CAS senta no fluxo

O Create-a-Superstar **não** vive dentro do Story Designer. São dois modos separados que se encontram num ponto único:

| Modo | O que produz | Onde é usado |
|---|---|---|
| **Create-a-Superstar (CAS)** | Um *ator* — corpo, rosto, roupa, atributos, entrada, moveset | No roster, no WWE Universe, **e no Story Designer** |
| **Story Designer** | Um *roteiro* — cutscenes, lutas, calendário | Consome atores prontos (do roster ou CAS) |

O Story Designer **não** tinha editor de moveset. Quando você posicionava um lutador numa cena, ele trazia o moveset que já tinha. Reconfigurar golpe era ir ao CAS (ou ao Edit Moveset do próprio lutador do roster).

---

## 2. Create-a-Superstar — as abas

O CAS é um editor de **camadas com sliders**. A ordem canônica:

| #   | Aba                             | O que se faz                                                                                                             | Natureza          |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| 1   | **Template / Base**             | Escolher modelo inicial e gênero                                                                                         | Ponto de partida  |
| 2   | **Rosto (Face)**                | Partes + sliders: testa, olhos, nariz, boca, queixo, mandíbula, bochechas, orelhas; tom de pele, rugas, maquiagem, barba | Escultura         |
| 3   | **Cabelo**                      | Estilo, cor (com sliders de comprimento)                                                                                 | Camada            |
| 4   | **Corpo (Body)**                | Altura, peso, físico; sliders de peito, cintura, braços, pernas                                                          | Escultura         |
| 5   | **Vestuário (Attire / Layers)** | Peça-base + até N camadas (top, bottom, botas, luvas, máscara, chapéu, acessórios)                                       | Camadas           |
| 6   | **Editar Camadas**              | Cor, padrão e material por peça                                                                                          | Recolorir         |
| 7   | **Paint Tool**                  | Editor de pixel-art para desenhar logos próprios; aplicáveis em roupa e arena                                            | Autoria de imagem |
| 8   | **Atributos**                   | Distribuição de **orçamento fixo** de pontos: Força, Velocidade, Resistência, Carisma, Submissão                         | Point-buy         |
| 9   | **Habilidades (Abilities)**     | Desbloqueadas por faixas de atributo (ex.: arremesso, mergulhos externos, springboard, reverse de pin)                   | Perks             |
| 10  | **Moveset**                     | A lista de golpes — detalhada na §3                                                                                      | Lógica            |
| 11  | **Entrada (Entrance)**          | Segmentos (palco → rampa → ringue → dentro) com animação, pirotecnia e câmera                                            | Coreografia       |
| 12  | **Info pessoal**                | Nome, apelido, cidade, tema musical, vídeo, marca                                                                        | Registro          |

A ideia-mestra: **quase tudo é "peça + slider + cor"**, e o orçamento de atributos é o único lugar onde há escassez real (você não pode ser bom em tudo).

---

## 3. Edit Moveset — a arquitetura por *contexto*

O ponto que mais importa para nós: **a lista de golpes não é alfabética, é indexada por *estado da luta*.** Cada golpe é registrado onde ele *dispara*, não pelo nome. O editor é, na prática, o mapa da máquina de estados do combate.

| Bloco | Sub-contextos | Por que existe |
|---|---|---|
| **Ações Padrão** | Combos de strike em pé | O básico do básico |
| **Em pé — Strikes** | Leves, fortes, encadeamento de combo | Ritmo |
| **Grapple Frontal** | *Front facelock* · *Side headlock* · *Wrist lock* — cada um com rápidos + fortes | A posição de clinch define a árvore |
| **Grapple Traseiro** | *Rear waist lock* | Pelas costas |
| **Corrida (Running)** | Strikes correndo, grapples correndo, strike/grapple no rebote | Momento |
| **Quinas (Corner)** | Ataque/grapple com oponente na quina, springboard | Posição |
| **Cordas (Ropes)** | Rebotes | Posição |
| **Chão (Ground)** | Strikes e grapples no solo (frente/costas, parte superior/inferior) | Estado caído |
| **Submissões** | Moves de finalização por submissão | Estado de agarrão prolongado |
| **Ambiente** | Gaiola, célula, escada, mesa, arma | Objeto |
| **Tag Team** | Golpes em dupla, tag quente, tag de quina | Parceiro |
| **Provocações (Taunts)** | Até ~4 taunts + *wake-up taunt* | Expressão armada |
| **Signatures & Finishers** | 2 assinaturas + 2 finalizações (frontal + no solo), de lista curada | O clímax |

Regras que definem o *feel*:
- **Só alguns golpes qualificam** como assinatura ou finalização — a lista é curada, não livre.
- **Slots vazios** caem para um golpe padrão; não travar o lutador é mais importante que preencher tudo.
- **Move Thief** (habilidade) permitia roubar um golpe do oponente em partida.

---

## 4. Os primos: Create-a-Finisher e Superstar Threads

| Ferramenta | O que é | Relação |
|---|---|---|
| **Create-a-Finisher (CAF)** | Editor **separado** onde se **encadeia fases de animação genéricas** (levantar → segurar → torcer/derrubar) para montar um golpe novo | O golpe criado depois aparece no Moveset, em *Finishers → Created* |
| **Superstar Threads** | Recolorir a roupa de lutadores **do roster**, sem recriá-los | CAS "leve" |
| **Paint Tool** | Desenho em pixel para logos próprios | Alimenta o CAS (e arenas) |

O CAF é o achado mais próximo do nosso Estúdio Espelho: **encadear animação para nascer um movimento novo** é exatamente o Sequenciador.

---

## 5. Evolução por versão *(aproximado)*

| Jogo | Create-a-Superstar | Edit Moveset / Finisher |
|---|---|---|
| **SVR 2010** | **Paint Tool** estreia; camadas de vestuário maduras | **Create-a-Finisher** estreia — encadear fases de animação |
| **SVR 2011** | Mais partes, cores; CAS integrado ao WWE Universe | Separação **Signature + Finisher**; acervo de animações cresce |
| **WWE '12** | *Superstar Threads*; mais slots de CAW | **Comeback ability**; habilidades por faixa de atributo |
| **WWE '13** | Maior acervo Attitude Era | Auge do acervo de golpes; slots contextuais bem povoados |

> Estreias e contagens acima são de memória — confirmar antes de virar afirmação num plano.

---

## 6. Paralelo com o Abismo — Estúdio Espelho

O que da WWE já vive connosco (ver `arquitetura_mirror_studio_tres.md`):

| Conceito WWE | Equivalente no Abismo | Estado |
|---|---|---|
| Catálogo de golpes por contexto | `CompanionAnimationCatalog` (rótulos curados + resto) | **PRONTO** (Etapa 2) |
| Slots canônicos por ator (Signature/Finisher) | `CompanionConfig.model_idle_animations` / `model_locomotion_animations` | **PRONTO** (Etapa 2) |
| Scrubber de timeline + play/pause + velocidade | Timeline da Etapa 2 | **PRONTO** |
| **Create-a-Finisher** (encadear fases) | **Sequenciador** (Ação + Duração + blend → *Bake* para `.tres`) | **PRONTO** (Etapa 3) |
| Editar rosto/corpo por sliders | Marcadores 3D (Etapa 1) + IK de 15 grupos (Etapa 3) | **PRONTO** |
| Paint Tool (logos) | — | **VAZIO** |
| Attribute point-buy | — | **VAZIO** |
| Create-a-Superstar *livre* (novo ator) | `NPC_REGISTRY` fixo (mordecai, cultista, cosmico, child) | **PARCIAL** |

---

## 7. Lições para o nosso design

1. **Indexar movimento por contexto, não por nome.** É o que permite ao jogador achar "o que este corpo faz *daqui*" — e é o vocabulário que a cena de luta precisa.
2. **Slots canônicos são âncoras, não prisões.** A WWE deixa slot vazio cair para o padrão. Nós já fazemos isso com a idle nativa (fallback que nunca deixa o modelo parado).
3. **O ouro é encadear.** O CAF e o nosso Sequenciador provam: autoria de movimento = fila + blend + bake.
4. **Scarcity dá peso.** O orçamento de atributos da WWE é o análogo do nosso Vazio/Veil — limite que força escolha. Vale considerar se um dia houver ficha de stats.

==O Create-a-Superstar é **conformação** (peça, slider, cor); o Edit Moveset é **lógica contextual** (cada golpe mora no estado que o dispara). O Abismo já tem os dois — o que ele não tem é o pintor de logos nem a ficha de atributos. O resto é reconhecer que o `Docs_abismo/02 - Arquitetura/arquitetura_mirror_studio_tres.md` é uma resposta direta a este problema, e o [[story_designer_wwe|Story Designer]] é o irmão que monta a cena.==
