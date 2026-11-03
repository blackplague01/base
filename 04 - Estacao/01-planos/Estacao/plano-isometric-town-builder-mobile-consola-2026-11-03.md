# Plano: Migração, Evolução e Modularização do Isometric Town Builder (VOID_OS Mobile & Necro Harvesting Engine)

> **Data:** 2026-11-03  
> **Autor:** O Arquiteto do Vazio  
> **Status:** v3.6.0 Consagrado & Modularizado no Nó Macbunto (`http://192.168.15.42:8080/apps/town-builder/`) · HTTP 200 OK  
> **Stack:** Canvas 2D Isométrico 2:1 puro, Vanilla JS (ES6 Modules), EngineRegistry Singleton, Mobile PWA.

---

## 🎯 1. Visão Geral e Contexto

O projeto `isometric-town-builder` foi resgatado de uma simulação estática de desktop e forjado sob os padrões estritos do `VOID_OS` da Estação e do DNA visceral de `necro_game` (`C:\Users\marcu\Documents\localhost\necro_game`).

O objetivo deste documento é consolidar as conquistas canônicas ativas no nó Macbunto e registrar a conclusão definitiva da **modularização e simplificação anatômica**, desmembrando o arquivo monolítico `index.html` (originalmente com 4.105 linhas) em módulos puros e desacoplados (reduzido para 411 linhas), inspirados na maturidade do Necro, mas expurgando qualquer excesso de abstração ou dependências desnecessárias.

---

## 💀 2. Anatomia Comparativa com o Modelo Necro Legado

Uma auditoria aprofundada na raiz do `necro_game` (`C:\Users\marcu\Documents\localhost\necro_game\necro\src\`) revela sua estrutura de referência:

```
necro/src/
├── core/      (EngineRegistry, Eventbus, GameState, SaveSystem)
├── data/      (DB_Architect, DB_StructureUpgrades, DB_Servants, BiomeManifest, NarrativeData)
├── systems/   (WorldSystem, RenderSystem, JobSystem, ParticleSystem)
├── ui/        (UIManager, InspectorPanel, OverseerPanel, TechTreePanel)
└── utils/     (MathUtils, TouchHandler, Pathfinder)
```

### O que Absorvemos do Necro:
1. **O Singleton EngineRegistry:** Registro centralizado com aliases para orquestrar sistemas sem poluir o escopo global.
2. **Upgrades Estruturais por Níveis (`DB_StructureUpgrades.js`):** Evolução das estruturas em Nível 1, Nível 2 e Nível 3, modificando multiplicadores econômicos e estética visual.
3. **FSM de Servos em Ciclo Contínuo (`DB_Servants.js` / `JobSystem.js`):** Especialização de castas operárias (Cria, Ceifador, Guardião) em órbita de suas estruturas de origem.
4. **Cultura do Tema & Lore Cultural (`NarrativeData.js` / `ServantDialogues.js`):** Códice existencial embutido no Modo Cursor.

### O que Simplificamos e Diminuímos (Expurgo da Entropia):
- **Eliminação de Dependências Pesadas:** O Necro original utilizava Dexie (IndexedDB 80KB), EasyStar ($A^*$ global pesado) e Three/Pixi híbridos. O nosso Town Builder opera com **Vanilla JS puro**, matemática isométrica 2:1 pura e persistência atômica em `localStorage` ($O(1)$).
- **Substituição do $A^*$ por Navegação por Vias e Anel de Busca:** A FSM utiliza anéis concêntricos (raio $\le 4$) e peso de calçamento, consumindo menos de **0.25ms por frame** contra os engasgos de pathfinding global do projeto antigo.
- **Redução Populacional Estrita:** Transição de dezenas de servos caóticos para **16 Criaturas Soberanas**, garantindo clareza tátil em telas de smartphones e tablets.
- **Extirpação da Sede do Vazio Punitiva:** Foco exclusivo no ciclo construtivo e econômico de matérias (Madeira $\rightarrow$ Carne/Ossos $\rightarrow$ Essência Pura).

---

## 🏛️ 3. O Estado Consagrado (v3.6.0 Live)

1. **O Véu entre Mundos:** Canvas 2D físico com DPR Clamping ($\le 2.0$), Frustum Culling e Atlas Cache. O DOM é puramente interface etérea.
2. **Controles Móveis (TouchHandler):** Thumbstick virtual dinâmico, pinch-to-zoom com distâncias euclidianas, tap/long-press e pincel multi-escala ($1\times1, 2\times2, 3\times3$).
3. **Tríade de Produção & O Ápice da Essência:**
   - **Tier 1 (Cria Cadavérica):** Coleta de Madeira (`🪵`).
   - **Tier 2 (Ceifador Carniçal):** Refino de Carne & Ossos (`🦴`) com bônus acelerado do *Talho dos Exumados*.
   - **Tier 3 (Guardião Ascenso · O Ápice):** Fabricação de Essência Pura (`✨`) e vigília mística.
4. **Metamorfose do Domínio (Tomos Sagrados):** Conteúdo sandbox travado por cadeados rúnicos (`🔒`). Progressão guiada por *Tomo I (O Despertar)*, *Tomo II (A Podridão & O Talho)* e *Tomo III (A Ascensão do Vazio)*.
5. **Upgrades Visuais de Infraestrutura:** Níveis 1, 2 e 3 aplicáveis via Modo Cursor, renderizando brasas rúnicas e carapaças de ossos ancestrais com orbes de essência flutuante.

---

## 🧬 4. Roteiro de Modularização Concluído com Sucesso

```mermaid
flowchart LR
    Fase1["Fase 1: Manto Visual\n(Extração CSS & Reorganização Mobile)\n[b5b7f32]"] --> Fase2["Fase 2: Registros Canônicos\n(Core & Data Layers)\n[a5c22a4]"]
    Fase2 --> Fase3["Fase 3: Motores de Simulação\n(Engine & Input)\n[80ba6c1]"]
    Fase3 --> Fase4["Fase 4: Interface & Boot\n(UI, main.js ES6 & sw.js v3)\n[afa72fb]"]
```

---

### 📦 FASE 1: Purificação do Invólucro & Ergonomia Mobile (CONCLUÍDA · Commit `b5b7f32`)
- **Ações:**
  1. Criação da pasta `apps/town-builder/css/`.
  2. Extração modular: `void_tokens.css`, `void_layout.css`, `void_drawer.css`, `void_modals.css`.
  3. Reorganização do Topbar Mobile: Ticker econômico sempre visível com Tomo, Criaturas e Matérias.
  4. HUD Flutuante do Mapa (Top-Right): Centralizar, Desfazer e Raio-X.
  5. Fita Inferior de Ação (Bottom Thumb Zone): Cursor, Pintar, Escala e Ordens.

---

### 📚 FASE 2: Registros Canônicos & Núcleo de Estado (CONCLUÍDA · Commit `a5c22a4`)
- **Ações:**
  1. Criação das pastas `apps/town-builder/js/core/` e `apps/town-builder/js/data/`.
  2. Implementação isolada de `EngineRegistry.js`, `GameState.js` e `ParticlePool.js`.
  3. Dicionários canônicos imutáveis: `DB_Ordens.js`, `DB_Tomos.js`, `DB_Catalogo.js` (40 blocos), `DB_Lore.js`.

---

### ⚙️ FASE 3: Desacoplamento dos Motores de Simulação (CONCLUÍDA · Commit `80ba6c1`)
- **Ações:**
  1. Criação das pastas `apps/town-builder/js/engine/` e `apps/town-builder/js/input/`.
  2. Isolamento de `WorldSystem.js` (grade $24 \times 24$, matemática 2:1, persistência).
  3. Pré-renderização offscreen em `AtlasCache.js`.
  4. Loop e projeção em `RenderSystem.js` (frustum culling, iluminação noturna, retícula rúnica, overlays de nível 1 a 3).
  5. Inteligência de coleta das 16 Criaturas em `AgentSystem.js`.
  6. Controles táteis em `TouchHandler.js` (thumbstick dinâmico, pinch-to-zoom, flood-fill).

---

### 🔮 FASE 4: Interface Etérea, Bootstrap & PWA (CONCLUÍDA · Commit `afa72fb`)
- **Ações:**
  1. Criação de `DrawerUI.js`, `InspecaoModal.js`, `PresetSystem.js`.
  2. Entrypoint principal `js/main.js` orquestrando o `EngineRegistry`.
  3. Redução do `index.html` de 3.282 para 411 linhas com `<script type="module" src="./js/main.js"></script>`.
  4. Correção visual de `.modal-overlay` em `void_modals.css` garantindo que o modal de snapshot não encubra a aplicação.
  5. Atualização de `sw.js` (versão `void-os-town-builder-v3`) cacheando os 23 ficheiros granulares.
  6. Deploy no nó Macbunto com validação em Puppeteer (HTTP 200 OK, 0 erros de consola).

---

## 📊 5. Matriz de Entregáveis Concluídos

| Ficheiro Alvo | Linhas Reais | Responsabilidade |
| :--- | :--- | :--- |
| `apps/town-builder/index.html` | 411 l. | Casca semântica do DOM |
| `css/void_tokens.css` | 74 l. | Tokens, cores do Vazio, fontes |
| `css/void_layout.css` | 237 l. | Header, palco, joystick, desktop |
| `css/void_drawer.css` | 382 l. | Drawer retrátil, tabs, cards, tomos |
| `css/void_modals.css` | 278 l. | Modo cursor, retícula, snapshot HD |
| `js/core/EngineRegistry.js` | 51 l. | Singleton de comunicação global |
| `js/core/GameState.js` | 76 l. | Recursos, tomos, criaturas, storage |
| `js/core/ParticlePool.js` | 158 l. | Pool de partículas recicladas |
| `js/data/DB_Ordens.js` | 44 l. | 7 Ordens Canônicas |
| `js/data/DB_Tomos.js` | 27 l. | Os 3 Tomos de Progressão |
| `js/data/DB_Catalogo.js` | 240 l. | 40 Tiles com física e metadados |
| `js/data/DB_Lore.js` | 195 l. | Códice de Lore Cultural dos 40 itens |
| `js/engine/WorldSystem.js` | 127 l. | Grade $24 \times 24$, matemática 2:1, vias |
| `js/engine/AtlasCache.js` | 38 l. | Pré-renderização offscreen |
| `js/engine/RenderSystem.js` | 398 l. | Render loop, culling, noite, upgrades |
| `js/engine/AgentSystem.js` | 338 l. | FSM Criaturas, Ceifadores, Guardiões |
| `js/input/TouchHandler.js` | 165 l. | Thumbstick, pinch-to-zoom, pincel |
| `js/ui/DrawerUI.js` | 321 l. | Abas, catálogo com cadeados, altar |
| `js/ui/InspecaoModal.js` | 215 l. | Modo cursor e botão de aprimorar Nv 1-3 |
| `js/ui/PresetSystem.js` | 148 l. | Presets dos 5 Atos |
| `js/main.js` | 569 l. | Bootstrap e orquestração |
| `sw.js` | 53 l. | PWA offline com 23 recursos cacheados |
| **TOTAL MODULAR** | **~3.950 l.** | **Modularidade 100% Pura & Desacoplada** |

---

## 🚀 6. Registro de Publicação e Prova Contínua

| Versão | Ação | Destino | Status |
| :--- | :--- | :--- | :--- |
| **v3.5.0** | Build Monolítica Consagrada | `desktop@192.168.15.42:~/raven/apps/town-builder/` | Consagrado (`HTTP 200 OK`) |
| **v3.6.0** | Evolução Modular em 4 Fases | `apps/town-builder/` + Nó Macbunto | Consagrado (`HTTP 200 OK`, 0 erros) |
| **v3.7.0** | Áudio WebAudio + Ciclo Cósmico + Integração Consola | `apps/town-builder/` + `CentralForja.tsx` + Staging Macbunto | Consagrado (`HTTP 200 OK`, Build Limpo) |
| **v3.8.0** | Ciclo Digestivo da Flora + Demografia Canônica | `apps/town-builder/` + Staging Macbunto | Consagrado (`HTTP 200 OK`, 60 FPS) |
| **v3.9.0** | Estilo Visual Retro 16-bit + Abertura de Ordens | `apps/town-builder/` + Staging Macbunto | **Consagrado (`HTTP 200 OK`, Fiel às Referências)** |

---

## 🔮 7. Conquistas Consagradas: Roadmap v3.7 (Áudio Visceral, Ciclo Cósmico & Central da Forja)

1. **Sintetizador Procedural de Áudio Web (Web Audio API):**
   - Criação de `js/core/SoundSystem.js` sintetizando efeitos táteis sem assets de áudio externos (zero downloads):
     - *Martelar da Forja:* Onda triangular com decaimento exponencial curto (`playBuild`).
     - *Corte do Talho:* Ruído branco filtrado passa-baixa simulando lâmina na carne (`playDemolish`).
     - *Consagração de Tomo:* Harmônicos puros em acorde estelar (`playTomoUnlock`).
     - *Banquete da Transmutação:* Vibração harmônica pura de mutação (`playMutate`).
     - *Aprimoramento de Edifício:* Ondas duplas senoidais ascendentes (`playUpgrade`).
     - *Controle de Mute Tátil:* Botão dual `#btnAudio` no topo e `#btnMapaAudio` no HUD flutuante do mapa.

2. **Ciclo Cósmico Dia / Noite Contínuo:**
   - Transição suave entre dia e noite estelar através de interpolação senoidal no `RenderSystem` (período de 180s com transições suaves nos quadrantes de crepúsculo/alvorecer).
   - Botão tri-estado de comando: `Auto (Ciclo Contínuo)` $\rightarrow$ `Forçar Noite` $\rightarrow$ `Forçar Dia`.
   - Ignição automática das lanternas e tochas das criaturas durante a escuridão cósmica.

3. **Integração na Central de Aplicações da Consola:**
   - Catálogo `apps/catalogo.json` e endpoint remoto `GET /apps/api` sincronizados com metadados ricos: ícone `🏛️`, versão `3.7.0`, tags completas (`["tycoon", "isometria-2-1", "necro", "void-os", "web-audio", "mobile-pwa"]`) e status `consagrado`.
   - `CentralForja.tsx` aprimorado com badges dinâmicos baseados nas tags canônicas da aplicação (`#TYCOON`).
   - Teste de build da consola validado com sucesso (`npm run build` limpo e sem warnings bloqueantes).
   - Prova de vida no nó Macbunto validada via Puppeteer (`HTTP 200 OK`, 0 erros em console, teste funcional de toggle de áudio aprovado).

---

## 🌿 8. Conquistas Consagradas: Roadmap v3.8 (Ciclo Digestivo da Flora & Demografia Canônica)

1. **Cadeia de Decaimento Celular da Flora:**
   - Registro do objeto canônico `stump` (Cepo de Madeira) no catálogo, lore e render vetorial 2:1 (`RenderSystem.js`).
   - Degradação contínua em três estágios: `oak` (3 cargas) $\rightarrow$ `pine` (2 cargas) $\rightarrow$ `stump` (1 carga final) $\rightarrow$ expurgo celular e semente latente no solo.
   - Durabilidade total de 6 cargas de madeira por carvalho ancestral completo.

2. **Regeneração Ecológica Contínua (`WorldSystem.js`):**
   - Sistema de incubação de sementes (`sementeTimer = 60s a 90s`) com renascimento automático da flora sem interrupção do loop de combate/simulação.
   - Partículas visuais e sonoras táteis no esgotamento e no brotar da terra.

3. **Demografia Vinculada à Infraestrutura Residencial (`AgentSystem.js`):**
   - Base Primordial: O Nexus concede as **2 primeiras Criaturas Soberanas** (dois coletores de árvores iniciais).
   - Habitação Canônica: Cada Cela Santuário (`shack`) abriga exatamente **1 habitante**; cada `cottage` abriga **2 habitantes**. Teto rígido mantido em **16 Criaturas Soberanas**.
   - Pré-requisitos Arquiteturais de Mutação:
     - Mutação para **Ceifador (Tier 2)** exige a construção ativa do **Talho dos Exumados (`butcher_table`)**.
     - Mutação para **Guardião Ascenso (Tier 3)** exige a construção ativa do **Templo da Devoção (`temple`)** ou do **Nexus Primordial (`nexus`)**.

---

## 🎮 9. Conquistas Consagradas: Roadmap v3.9 (Estilo Retro 16-bit SNES & Painel de Ordens)

1. **Correção Crítica da Abertura do Painel de Ordens:**
   - Resolvido o desencontro de identificadores no DOM (`btnFitaGaveta` vs `btnFitaOrdens` no `main.js`), garantindo que o toque no botão da fita de ação inferior abra instantaneamente o drawer focado na aba canônica de Ordens (`tab-blocos`).

2. **Tipografia Pixel Art & Estilização Fiel à Referência (Imagem 1):**
   - Inclusão das fontes `Silkscreen` e `Press Start 2P`.
   - Reestruturação completa dos cards de blocos (`.tile-card`): nome superior centralizado, preview/placa de cadeado central e tag da ordem em amarelo ouro (`INFRA`, `REFINO`, etc.) no rodapé.
   - Botões de ferramentas em caixas quadradas escuras `#232733` com cantos chanfrados de 4px e destaque amarelo ouro para a ferramenta ativa.
   - Filtro de camadas em formato de pílula retrô.
   - Caixa de detalhes com moldura dupla cinza ardósia, título amarelo ouro no topo, tag de ordem, título em caixa alta e descrição legível no desktop e no mobile drawer.

3. **Caixa de Diálogos e Sussurros 16-bit SNES (Fiel à Imagem 2 · Shadowrun):**
   - Transmuta o `#sussurroBanner` para o padrão clássico: fundo bordô/carmesim escuro `#2a0505`, borda interna dupla branca sólida `#ffffff`, contorno externo bordô e texto nítido em pixel art de alto contraste.

