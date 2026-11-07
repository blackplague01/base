# necro - void · Domínios do Vazio (Edição Canônica Tycoon 2:1)

> **Aplicação Soberana:** Construção, expansão e simulação de domínio em grade isométrica 2:1, executada em Vanilla JS puro (ES6 Modules) com Three.js PBR. O jogo opera no paradigma **Tycoon / Colônia Isométrica Descentralizada**: **não existe a figura física de um Lord caminhante** no mapa. A consciência do soberano comanda a colônia do alto através da Legião de Criaturas Soberanas, das construções especializadas e da progressão sagrada de **Atos como Biomas Diferenciados**.
>
> 📜 **Manifesto Canônico Homologado:** [`js/data/manifesto_necro_void.json`](./js/data/manifesto_necro_void.json)

---

## 🌒 1. A Nova Lei de necro - void: Atos são Biomas

A expansão do domínio não é linear e genérica, mas dividida em **Biomas com atmosferas, ambientes e economias distintas**:

1. **🌲 Ato I · A Floresta Negra (Bioma Exterior · FECHADO & HOMOLOGADO):**
   - **Ambiente:** Clareiras abertas sob céu noturno, terra revolvida, carvalhos retorcidos e pinheiros sombrios.
   - **Economia Primária:** Madeira Rústica (`🪵`) e Alimento Silvestre (`🎃`).
   - **Infraestrutura:** Cabanas Pioneiras, Celeiro Feudal, Torres de Vigia, Paliçadas de Estacas (`fence`), Postes com Lampião de Óleo e Trilhas de Chão Batido (`path_A` a `path_D`).
   - **Regência:** **Tier 1 · Cria Cadavérica** (`🌱`). Trabalham incansavelmente na derrubada de árvores e desbravamento do perímetro.
   - **Objetivo de Transição:** Estocar 30 Madeiras e consagrar o *Talho dos Exumados* para abrir o acesso às câmaras subterrâneas.

2. **🩸 Ato II · O Distrito do Talho (Bioma de Ambientes Internos · EM ESTRUTURAÇÃO):**
   - **Ambiente:** Câmaras frias de pedra, lajes fúnebres, arcos góticos, criptas seladas e salas de evisceração.
   - **Economia Primária:** Carne & Ossadas (`🦴`), Sebo/Gordura Cadavérica (`🕯️`) e Sangue (`🩸`).
   - **Infraestrutura:** Arcos de pedra, pilares fúnebres, mesas de dissecação, ataúdes, santuários iluminados por velas e covas rituais.
   - **Regência:** **Tier 2 · Ceifador Carniçal** (`🩸`). Mestres do corte e evisceração de carcaças transportadas do exterior.

3. **✨ Ato III · As Terras Mortas & Fendas Astrais (Planejamento):**
   - **Ambiente:** Abismo puro, monólitos e portais dimensionais.
   - **Economia Primária:** Essência Pura do Vazio (`✨`).
   - **Regência:** **Tier 3 · Guardião Ascenso** (`🔮`). Transmutação alquímica e domínio das fendas cósmicas.

---

## 🏛️ 1.1 Arquitetura de Slots Funcionais Data-Driven & Gatekeeper de Pré-Voo

A partir da versão **v5.1.0-data-driven**, o motor abandona qualquer dependência de strings literais de modelos 3D (`stockpile`, `shack`, `arvore_floresta_01`). O jogo opera sob a **Arquitetura de Slots Funcionais**:

* **O Contrato Ontológico:** O motor não pergunta como o asset se chama no disco; pergunta qual papel ele exerce (`deposito_despojos`, `moradia_basica`, `recurso_madeira`, `talho`, `santuario_almas`).
* **A Matriz Canônica dos 23 Slots do Ato I:**
  - `ATO1_NAT_01` a `06` (NATUREZA · `recurso_madeira` · 6 árvores colhíveis).
  - `ATO1_INF_01` a `06` (INFRA · moradias, celeiro de despojos, serraria, vigia, paliçada).
  - `ATO1_ADR_01` a `06` (ADERECOS · lampião, banco, ritual, rochas, toco, flores de alívio).
  - `ATO1_MAG_01` (CONQUISTA · santuário de consagração).
  - `ATO1_VIA_01` a `02` (TERRENOS · passadiço de tábuas e trilha batida).
  - `ATO1_LEG_01` a `02` (LEGIAO · serviçal cadavérico e arrastador de corpos).
* **VoidManifestService (A Fonte Única da Verdade):**
  - `manifestService.hasRole(objetoId, papel)`: resolve dinamicamente se uma entidade atua como depósito, talho, santuário ou moradia.
  - `manifestService.isStorageFor(objetoId, tipo)`: checa capacidade de estocar madeira, ossos ou cadáveres.
  - `manifestService.getHousingSlots(objetoId)`: retorna as vagas habitacionais (3 para cabana, 6 para casa enxaimel).
* **Gatekeeper de Pré-Voo (Integrity Gatekeeper):**
  - No `init()` da partida, o motor executa `auditActGatekeeper('ato_1')`.
  - Se todos os 23 slots estiverem íntegros: partida limpa e homologada.
  - Se faltar alguma malha 3D em disco: o motor ancora um placeholder do Vazio sem crashar a simulação.

---

## 🏛️ 2. Arquitetura do Sistema (O Véu entre Mundos)

O projeto segue a separação estrita ditada pelo Arquiteto do Vazio:
- **Camada Física (Canvas 2D Isométrico):** Renderização matemática pura com clamp de DPI ($\le 2.0$), Frustum Culling em grade $24 \times 24$, Atlas Cache offscreen $O(1)$ e `particlePool` com zero alocação de memória no loop principal.
- **Camada Etérea (DOM / VOID_OS Drawer HUD):** Interface retrátil inspirada na Consola da Raven com áreas seguras (`safe-area-inset-*`), abas categorizadas (*Ordens*, *Mutação*, *Pincel*, *Códice & Vitals*, *Atos do Reino*).
- **EngineRegistry (Singleton):** Orquestra a comunicação entre `Canvas`, `Camera`, `TouchHandler`, `WorldSystem`, `GameState` e `AgentSystem`.

---

## 📖 2. A Metamorfose do Domínio (Sistema de Tomos Canônicos v3.5)

A progressão sandbox do jogo é estruturada pelos Três Tomos Sagrados:
- **📜 Tomo I · O Despertar (Ato I: Floresta Negra - Inicial):**
  - Libera as estruturas fundamentais: Celas Santuário (`shack`), Celeiros (`granary`), Cottages (`cottage`), caminhos de pedra, pontes de carvalho, árvores e solos naturais.
- **🩸 Tomo II · A Podridão & O Talho (Ato II: Refino Visceral & Defesa):**
  - **Custo de Consagração:** 30 Madeira (`🪵`) e 20 Carne & Ossos (`🦴`).
  - **Desbloqueia:** Talho dos Exumados (`butcher_table`), Câmara Rúnica (`sawmill`), Forja Vulcânica (`blacksmith`), Moinho (`windmill`), Torre de Obsidiana (`tower`), Muralhas de Ossos (`bone_wall`), Postes de Fogo e Criptas Ancestrais.
  - **Cadeados Rúnicos (`🔒 Tomo 2`):** Blocos selados no catálogo até a consagração do tomo.
- **✨ Tomo III · A Ascensão do Vazio & O Ápice (Ato III: Arcanismo & Fendas):**
  - **Custo de Consagração:** 50 Carne & Ossos (`🦴`) e 20 Essência Pura (`✨`).
  - **Desbloqueia:** Fonte Primordial (`nexus`), Templo da Devoção (`temple`), Monólitos do Vazio (`void_obelisk`), Poços de Almas (`soul_well`), Altares Sacrificiais (`blood_altar`), Portais das Fendas (`void_gate`) e Solo Abissal.

---

## ⛏️ 3. Motor de Coleta Visceral & As Criaturas Soberanas

A economia opera com zero consumo excessivo de CPU (< 0.25ms por frame) em 16 Criaturas Soberanas:

```
[Procurar Recurso (Raio <= 4)] ──(Alvo achado)──> [A Caminho]
       │                                              │
(Sem recursos)                                  (dist < 0.08)
       ▼                                              ▼
[Vagando por Vias]                             [Coletando (Partículas)]
       ▲                                              │
       │                                         (Carga anexada)
       │                                              ▼
[Descarregar na Home] <──(dist < 0.08)────── [Retornando à Base]
```

### A Tríade Canônica de Evolução:
| Tier | Título | Recurso Coletado | Especialidade & Bônus |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **Cria Cadavérica** (`🌱`) | 🪵 Madeira & Matéria Básica | Coleta básica em carvalhos, pinheiros e provisões (2 por ciclo). |
| **Tier 2** | **Ceifador Carniçal** (`🩸`) | 🦴 Carne & Ossos | **Bônus do Talho:** Ao erguer o *Talho dos Exumados*, colhe 50% mais rápido e transporta 4 cargas por viagem. |
| **Tier 3** | **Guardião Ascenso** (`✨`) | ✨ Fabricação de Essência Pura | **Ápice Supremo:** Une sacerdócio e vigília mística, sintetizando Essência Pura (4 a 5 por ciclo ao meditar no Nexus/Templo). |

---

## 🏛️ 4. Evolução Ontológica por Substituição Real (Linhagens FBX v4.0)

Em vez de overlays genéricos, qualquer edifício com evolução definida é **consumido fisicamente e substituído pelo próximo modelo da linhagem**:
- **Cela dos Servos I** (`infra_cela_habitacao_tipo1_era1_nv1.fbx`, 1 servo) $\rightarrow$ **Cela Enxaimel II** (`infra_cela_habitacao_tipo1_era1_nv2.fbx`, 2 colonos) $\rightarrow$ **Mansão Abissal III** (`infra_mansao_abissal_tipo1_era2_nv1.fbx`, 4 aristocratas/guardas).
- **Caserna da Legião I** (`militar_caserna_legiao_era1_nv1.fbx`) $\rightarrow$ **Caserna Blindada II** (`militar_caserna_legiao_era1_nv2.fbx`) $\rightarrow$ **Guarnição Abissal III** (`militar_guarnicao_abissal_era2_nv1.fbx`).
- **Bastilha de Flecheiros I** $\rightarrow$ **Bastilha Reforçada II** $\rightarrow$ **Baluarte Espectral III**.
- **Atalaia de Madeira I** $\rightarrow$ **Torre de Obsidiana II** $\rightarrow$ **Agulha Astral III**.
- **Núcleo Pioneiro I** $\rightarrow$ **Salão Senhorial II** $\rightarrow$ **Trono da Cidadela III**.
- **Depósito de Despojos I** $\rightarrow$ **Armazém Murado II** $\rightarrow$ **Relicário Abissal III**.
- **Capela dos Ecos I** $\rightarrow$ **Santuário Consagrado II** $\rightarrow$ **Templo Primordial III**.
- **Granja de Trigo I** $\rightarrow$ **Granja Expandida II** $\rightarrow$ **Herdade Abissal III**.
- **Acervo Importado:** 128 modelos tridimensionais FBX ancorados em `assets/models/` com manifesto completo `DB_FBX_Lore.js`.

---

## 🔍 5. Modo Cursor & Códice de Lore Cultural

- **Ferramenta `Cursor`:** Projeta uma retícula rúnica dourada pulsante sobre o tile selecionado no Canvas 2D.
- **Ficha Imersiva:** Revela simultaneamente a funcionalidade mecânica no ciclo econômico e o lore cultural sombrio de cada um dos 40 elementos catalogados.
- **Ações Contextuais:** Permite aprimorar o nível do edifício inspecionado ou transmutar a criatura presente no local.

---

## 💾 6. Persistência Soberana & Motor Assíncrono (VoidStorage v5.0)

- **Dexie.js (IndexedDB v3.2.4):** Persistência assíncrona desacoplada da Main Thread sob o banco `void_os_town_builder_db`.
  - `meta`: Registro atômico de economia, Tomos, ledger e criaturas vivas.
  - `grid`: Fragmentos e matriz do mapa.
  - `conquistas`: Altar imortal de meta-conquistas históricas que sobrevive a wipes de partidas.
  - `settings`: Preferências de som e renderização.
- **Debounce de I/O (800ms):** Extinção do *Save Storm*. As entregas acumulam em memória e salvam em calmaria, reduzindo serializações síncronas em > 95%.
- **Resiliência Tripla:** IndexedDB $\rightarrow$ Espelho síncrono no `localStorage` $\rightarrow$ `In-Memory Store` (opera normalmente mesmo em modo anônimo restrito ou em testes Node.js).
- **Continuidade de Almas & Anti-Stuck:** Se a criatura é reidratada carregando matéria (`carga > 0`), retoma imediatamente no estado de `"retornando"` para descarregar. Coordenadas nulas `(0, 0)` ou fora do mapa são resgatadas para o perímetro seguro do Santuário.

---

## 🧭 7. Navegação Inteligente A* & Soberania das Estradas (PathfinderSystem)

- **A* Nativo com Road Bias:** Algoritmo heurístico integrado à grade isométrica 2:1.
  - Estradas de Pedra/Terra batida/Pontes: Custo **1.0** (Caminho Sagrado).
  - Terreno Selvagem: Custo **4.0** (Caminhável, mas evitado se houver estrada).
  - Obstáculos Sólidos: Custo **Infinito** (Contorno dinâmico de paliçadas, edifícios e rochas).
- **Aproximação de Perímetro:** Ao almejar árvores ou edifícios sólidos de trabalho, o algoritmo encontra automaticamente o nó vizinho caminhável livre adjacente.
- **Cache de Rotas com Limpeza LRU:** Cache com TTL de 4 segundos e teto máximo de 150 rotas, com purga periódica para prevenção de vazamento de memória.
- **Invalidação Instantânea:** Toda colocação ou demolição de estrutura invalida o cache, forçando o recálculo imediato das rotas da legião.

---

## 📱 8. Controles Móveis & Performance (TouchHandler)

- **Thumbstick Virtual Flutuante:** Surge no quadrante tátil e desloca a câmara isometricamente.
- **Pinch-to-Zoom:** Distâncias euclidianas suaves ($0.6\times$ a $2.5\times$).
- **Tap e Long-Press:** Construção rápida ou amostragem/remoção com toque prolongado.
- **Pincel Multi-Escala:** Aplicação de blocos e terrenos em áreas `1×1`, `2×2` e `3×3`.

---

## 🚀 9. Deploy e Prova no Nó Macbunto

- **URL Direta (Build Live):** `http://192.168.15.42:8080/apps/town-builder/`
- **Catálogo Gaveta Hub:** `http://192.168.15.42:8080/gaveta`
- **Script de Publicação:** `C:\Users\marcu\Raven\04 - Estacao\ferramentas\publicar_estagio.ps1`

---

## 🎨 10. Diretrizes de Modelagem 3D & Pipeline de Assets

- **Guia Completo de Escala, Rig e Exportação:** [`docs/PADRAO_MODELOS_E_PIPELINE.md`](./docs/PADRAO_MODELOS_E_PIPELINE.md)
  - Padrão Métrico da Grade (Tile 20u, NPC Humanoide 2.40u, Casas 12-14u, Árvores 18-22u).
  - Rigging Mixamo Standard com teto rígido de 4 pesos por vértice.
  - Exportação recomendada em `.glb` binário (até 85% mais leve que FBX).
  - Guia passo a passo de registro em `CharacterSystem3D.js` e `AgentSystem.js`.
- **O Sistema do Arquiteto (Evolução, Conquistas & Cápsulas):** [`docs/SISTEMA_ARQUITETO_EVOLUCAO_E_CONQUISTAS.md`](./docs/SISTEMA_ARQUITETO_EVOLUCAO_E_CONQUISTAS.md)
  - A matriz canônica de 4 Verticais: Arquiteto da Matéria, Missa do Talho, Soberania da Legião e Infrações do Vazio.
  - Como as conquistas amarram os marcos dos Atos e delimitam a cota de assets no FBX Forge.
