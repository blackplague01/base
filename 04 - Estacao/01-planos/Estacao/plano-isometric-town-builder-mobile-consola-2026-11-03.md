# Plano: Migração, Evolução e Modularização do Isometric Town Builder (VOID_OS Mobile & Necro Harvesting Engine)

> **Data:** 2026-11-03  
> **Autor:** O Arquiteto do Vazio  
> **Status:** v3.5 Consagrado & Ativo no Nó Macbunto (`http://192.168.15.42:8080/apps/town-builder/`) · Roteiro de Modularização Aberto  
> **Stack:** Canvas 2D Isométrico 2:1 puro, Vanilla JS (ES6 Modules), EngineRegistry Singleton, Mobile PWA.

---

## 🎯 1. Visão Geral e Contexto

O projeto `isometric-town-builder` foi resgatado de uma simulação estática de desktop e forjado sob os padrões estritos do `VOID_OS` da Estação e do DNA visceral de `necro_game` (`C:\Users\marcu\Documents\localhost\necro_game`).

O objetivo deste documento é consolidar as conquistas canônicas já ativas no nó Macbunto (v3.5) e estabelecer o plano definitivo de **modularização e simplificação anatômica**, desmembrando o arquivo monolítico `index.html` (4.105 linhas) em módulos puros e desacoplados, inspirados na maturidade do Necro, mas expurgando qualquer excesso de abstração ou dependências desnecessárias.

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

## 🏛️ 3. O Estado Consagrado (v3.5 Live)

1. **O Véu entre Mundos:** Canvas 2D físico com DPR Clamping ($\le 2.0$), Frustum Culling e Atlas Cache. O DOM é puramente interface etérea.
2. **Controles Móveis (TouchHandler):** Thumbstick virtual dinâmico, pinch-to-zoom com distâncias euclidianas, tap/long-press e pincel multi-escala ($1\times1, 2\times2, 3\times3$).
3. **Tríade de Produção & O Ápice da Essência:**
   - **Tier 1 (Cria Cadavérica):** Coleta de Madeira (`🪵`).
   - **Tier 2 (Ceifador Carniçal):** Refino de Carne & Ossos (`🦴`) com bônus acelerado do *Talho dos Exumados*.
   - **Tier 3 (Guardião Ascenso · O Ápice):** Fabricação de Essência Pura (`✨`) e vigília mística.
4. **Metamorfose do Domínio (Tomos Sagrados):** Conteúdo sandbox travado por cadeados rúnicos (`🔒`). Progressão guiada por *Tomo I (O Despertar)*, *Tomo II (A Podridão & O Talho)* e *Tomo III (A Ascensão do Vazio)*.
5. **Upgrades Visuais de Infraestrutura:** Níveis 1, 2 e 3 aplicáveis via Modo Cursor, renderizando brasas rúnicas e carapaças de ossos ancestrais com orbes de essência flutuante.

---

## 🧬 4. Roteiro de Modularização em Fases

Para eliminar a fragilidade do monólito sem interromper o serviço ativo no Macbunto, a refatoração anatômica é dividida em **4 fases invioláveis**:

```mermaid
flowchart LR
    Fase1["Fase 1: Manto Visual\n(Extração CSS & Limpeza DOM)"] --> Fase2["Fase 2: Registros Canônicos\n(Core & Data Layers)"]
    Fase2 --> Fase3["Fase 3: Motores de Simulação\n(Engine & Input)"]
    Fase3 --> Fase4["Fase 4: Interface & Boot\n(UI & main.js ES6)"]
```

---

### 📦 FASE 1: Purificação do Invólucro (Extração de CSS e Limpeza do DOM)
- **Objetivo:** Remover as 998 linhas de `<style>` e isolar o esqueleto do DOM no `index.html` (~120 linhas).
- **Ações:**
  1. Criar pasta `apps/town-builder/css/`.
  2. Gerar `void_tokens.css`: Variáveis CSS, paleta de cores góticas (`#0c0d13`, `#c9a227`, `#f87171`, `#c084fc`), tipografia (`Cinzel`, `Fira Code`).
  3. Gerar `void_layout.css`: Header superior, fitas de telemetria, palco do canvas, joystick virtual e painel lateral desktop.
  4. Gerar `void_drawer.css`: Drawer retrátil mobile, abas de navegação, fita de ferramentas, cards de blocos e cadeados rúnicos.
  5. Gerar `void_modals.css`: Card de Inspeção Cultural flutuante, painel de Tomos e modal de exportação Snapshot HD.
  6. Vincular os estilos no `index.html` via tags `<link rel="stylesheet">`.
- **Critério de Aceite:** O visual e a responsividade mobile/desktop permanecem 100% idênticos, com o `index.html` reduzido em ~1.000 linhas.

---

### 📚 FASE 2: Registros Canônicos & Núcleo de Estado (Core & Data Layers)
- **Objetivo:** Isolar o banco de dados e a gerência de memória em módulos puros e testáveis.
- **Ações:**
  1. Criar pastas `apps/town-builder/js/core/` e `apps/town-builder/js/data/`.
  2. `js/core/EngineRegistry.js`: Implementação canônica do Singleton de registro e busca de subsistemas.
  3. `js/core/GameState.js`: Estado da economia (Madeira, Carne/Ossos, Essência), Tomo ativo, lista de criaturas e persistência em `localStorage`.
  4. `js/core/ParticlePool.js`: Classe e pool de 256 partículas recicladas com zero alocação de heap no loop.
  5. `js/data/DB_Ordens.js`: Definição das 7 Ordens Canônicas (Infra, Refino, Magia, Legião, Solos, Vias, Natureza).
  6. `js/data/DB_Tomos.js`: Os 3 Tomos Sagrados, custos de consagração e descrições temáticas.
  7. `js/data/DB_Catalogo.js`: Dicionário dos 40 blocos com metadados físicos, alturas, iluminação, população e Tomo requerido.
  8. `js/data/DB_Lore.js`: Biblioteca completa de Lore Cultural e funcionalidade mecânica de todos os 40 elementos para o Modo Cursor.
- **Critério de Aceite:** Módulos de dados exportam constantes limpas e imutáveis; `GameState` gerencia mutações econômicas de forma determinística.

---

### ⚙️ FASE 3: Desacoplamento dos Motores de Simulação (Engine & Input)
- **Objetivo:** Isolar o loop físico, a matemática isométrica, o culling e a inteligência artificial dos agentes.
- **Ações:**
  1. Criar pastas `apps/town-builder/js/engine/` e `apps/town-builder/js/input/`.
  2. `js/engine/WorldSystem.js`: Matriz da grade ($24 \times 24$), conversão matemática 2:1 isolada (`gxToIsoX`, `gxToIsoY`, `screenToIso`), verificação de navegabilidade e vias preferenciais.
  3. `js/engine/AtlasCache.js`: Pré-renderização offscreen de blocos e terrenos em dicionário $O(1)$.
  4. `js/engine/RenderSystem.js`: Loop principal `requestAnimationFrame`, Frustum Culling na viewport, modo noite, retícula rúnica do cursor e função `desenharOverlayUpgrade` (brasas Nv 2 e ossos/orbe Nv 3).
  5. `js/engine/AgentSystem.js`: FSM de Coleta Setorial das 16 Criaturas, busca em anel ($r \le 4$), colheita, aceleração do Ceifador e canalização do Guardião Ascenso.
  6. `js/input/TouchHandler.js`: Captura de PointerEvents, thumbstick flutuante, zoom euclidiano, toque rápido, long-press e pincel multi-escala.
- **Critério de Aceite:** O Canvas renderiza a 60 FPS estáveis com zero acoplamento ao DOM; a física do jogo é independente da existência de elementos HTML.

---

### 🔮 FASE 4: A Interface Etérea, Bootstrap & Cache Granular (UI & Service Worker)
- **Objetivo:** Unificar a orquestração do jogo no entrypoint ES6 e atualizar o PWA offline.
- **Ações:**
  1. Criar pasta `apps/town-builder/js/ui/`.
  2. `js/ui/DrawerUI.js`: Gerenciamento das abas do VOID_OS Drawer, renderização do catálogo categorizado com cadeados `🔒`, painel de mutação e altar de consagração de tomos.
  3. `js/ui/InspecaoModal.js`: Exibição da ficha de lore do Modo Cursor, botão de aprimoramento de edifícios (Níveis 1 $\rightarrow$ 2 $\rightarrow$ 3) e demolição.
  4. `js/ui/PresetSystem.js`: Presets canônicos dos Atos do Reino (*Floresta Negra*, *Distrito do Talho*, *Pântano da Peste*, *Terras Mortas*, *Aldeia Fronteiriça*).
  5. `js/main.js`: Ponto de entrada que registra os subsistemas no `EngineRegistry`, carrega o estado persistido, inicializa o canvas e dispara o loop de renderização.
  6. Atualizar `index.html`: Redução para ~120 linhas, carregando `<script type="module" src="./js/main.js"></script>`.
  7. Atualizar `sw.js`: Atualizar a lista de pré-cache para incluir todos os novos módulos e folhas de estilo CSS.
  8. Deploy e Prova no nó Macbunto via `publicar_estagio.ps1` com validação de telemetria headless via Puppeteer.
- **Critério de Aceite:** O jogo inicia perfeitamente em modo modular, responde com `HTTP 200 OK`, sem erros de console e com service worker cacheando todos os arquivos granulares.

---

## 📊 5. Matriz de Entregáveis e Ficheiros Alvo

| Ficheiro Alvo | Linhas Estimadas | Responsabilidade |
| :--- | :--- | :--- |
| `apps/town-builder/index.html` | ~120 l. | Casca semântica do DOM |
| `css/void_tokens.css` | ~80 l. | Tokens, cores do Vazio, fontes |
| `css/void_layout.css` | ~250 l. | Header, palco, joystick, desktop |
| `css/void_drawer.css` | ~380 l. | Drawer retrátil, tabs, cards, tomos |
| `css/void_modals.css` | ~220 l. | Modo cursor, retícula, snapshot |
| `js/core/EngineRegistry.js` | ~60 l. | Singleton de comunicação global |
| `js/core/GameState.js` | ~120 l. | Recursos, tomos, criaturas, storage |
| `js/core/ParticlePool.js` | ~90 l. | Pool de 256 partículas |
| `js/data/DB_Ordens.js` | ~30 l. | 7 Ordens Canônicas |
| `js/data/DB_Tomos.js` | ~50 l. | Os 3 Tomos de Progressão |
| `js/data/DB_Catalogo.js` | ~220 l. | 40 Tiles com física e metadados |
| `js/data/DB_Lore.js` | ~240 l. | Códice de Lore Cultural dos 40 itens |
| `js/engine/WorldSystem.js` | ~180 l. | Grade $24 \times 24$, matemática 2:1, vias |
| `js/engine/AtlasCache.js` | ~150 l. | Pré-renderização offscreen |
| `js/engine/RenderSystem.js` | ~450 l. | Render loop, culling, noite, upgrades |
| `js/engine/AgentSystem.js` | ~260 l. | FSM Servos, Ceifadores, Guardiões |
| `js/input/TouchHandler.js` | ~240 l. | Thumbstick, pinch-to-zoom, pincel |
| `js/ui/DrawerUI.js` | ~210 l. | Abas, catálogo com cadeados, altar |
| `js/ui/InspecaoModal.js` | ~130 l. | Modo cursor e botão de aprimorar Nv 1-3 |
| `js/ui/PresetSystem.js` | ~140 l. | Presets dos 5 Atos |
| `js/main.js` | ~90 l. | Bootstrap e orquestração |
| **TOTAL MODULAR** | **~3.250 l.** | **Redução de ~20% com modularidade total** |

---

## 🚀 6. Registro de Publicação e Prova Contínua

| Versão | Ação | Destino | Status |
| :--- | :--- | :--- | :--- |
| **v3.5.0** | Build Monolítica Consagrada | `desktop@192.168.15.42:~/raven/apps/town-builder/` | Ativo (`HTTP 200 OK`) |
| **v3.6.0** | Evolução Modular em 4 Fases | `apps/town-builder/` + Nó Macbunto | Roteiro Estruturado & Aprovado |
