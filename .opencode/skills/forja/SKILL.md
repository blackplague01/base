---
name: forja
description: >-
  Diretrizes de arquitetura, concepção e staging de micro-aplicações no Macbunto (:8080).
  Use quando a Raven estiver na Central da Forja (#/forja), concebendo novos protótipos,
  criando jogos rápidos em Canvas/Isometria 2:1, ou refinando micro-aplicações em ~/raven/apps/.
---

# A Forja de Builds & Staging Soberano (Macbunto :8080)

A **Forja** é o ambiente de prototipagem rápida, staging autônomo e repositório de micro-aplicações da Raven.
Toda build nasce como uma aplicação independente no SSD do Macbunto (`~/raven/apps/<app_id>/`), fica imediatamente navegável no Repositório da Consola (`#/forja`) e executável no navegador em viewport mobile ou widescreen.

---

## 1. Regras Invioláveis de Arquitetura & Endpoints

1. **Destino Físico Obrigatório:**
   - No nó Macbunto (Linux): `~/raven/apps/<app_id>/`
   - Na Estação Windows / repositório local: `apps/<app_id>/`
2. **Endpoints de Rede & Staging (:8080):**
   - **Catálogo de Aplicações:** `GET /apps/api` (retorna lista de builds com metadados e tags)
   - **Árvore Recursiva de Arquivos:** `GET /apps/:id/_arquivos` (retorna lista hierárquica de arquivos reais, bytes totais e contagem de pastas)
   - **Download de Arquivo:** `GET /apps/:id/<caminho>?download=1`
   - **Expurgo de Cache ServiceWorker:** Parâmetro `?purgeCache=1` injetado na URL da build
   - **Reset de Save / Estado:** Parâmetro `?resetSave=1` injetado na URL da build
3. **Zero Bundlers Bloqueantes no Runtime:**
   - As aplicações rodam como Vanilla JS ES6 modular puro com Three.js PBR / WebGL nativo.
   - Sem frameworks reativos pesados. O estado é manipulado diretamente em memória e DOM estético.
4. **Padrão Estético Raven (Dark Fantasy / Cyber-Gótico):**
   - Fundo abissal: `#050508` ou `#0c0d13`.
   - Superfície e cards: `#080b12` a `#181b27`.
   - Realces: Ouro decadente `#c9a227`, Carmesim `#dc2626`, Púrpura Necro `#9333ea`, Ciano Éter `#38bdf8`, Esmeralda `#2ecc71`.
   - Tipografia: *Cinzel* (títulos, ordens e marcas) e *JetBrains Mono* (telemetria, rotas e código).
5. **Registro Imediato no Catálogo (`manifest.json`):**
   - Cada pasta em `~/raven/apps/<app_id>/` possui seu próprio `manifest.json`:
   ```json
   {
     "id": "<app_id>",
     "nome": "<Nome do Protótipo>",
     "descricao": "<Resumo funcional>",
     "icone": "🏰",
     "versao": "2.4.0",
     "tags": ["isometria", "threejs", "2:1", "builder", "mobile"]
   }
   ```

---

## 2. Anatomia Canônica do Town Builder (`town-builder` v3.5 / v2.4-canonica)

O `town-builder` é o modelo de referência de jogo de colônia descentralizada em isometria 2:1 sem a figura física de um Lord caminhante. A mente do jogador comanda o domínio do alto.

### A. Matemática 2:1 & Viewport Mobile
- **Conversão Isométrica Pura:**
  - $x_{\text{iso}} = (gx - gy) \times (\text{tile\_w} / 2)$
  - $y_{\text{iso}} = (gx + gy) \times (\text{tile\_h} / 2)$
- **TouchHandler:**
  - Thumbstick virtual flutuante que surge sob o toque no quadrante móvel.
  - Pinch-to-Zoom euclidiano contínuo ($0.6\times$ a $2.5\times$).
  - Detecção de tap vs long-press para construção e inspeção rápida.
- **ThreeMapEngine:**
  - Instancing de malhas repetidas para manter 60 FPS contínuos no mobile.
  - Frustum Culling Manhattan com descarte de nós fora da viewport da câmera.
  - Clamp de DPI térmico: `Math.min(window.devicePixelRatio || 1, 2.0)`.

### B. Os Três Atos como Biomas Diferenciados
A expansão do domínio opera através de Biomas com atmosferas, economias e arquiteturas distintas:
1. **Ato I — A Floresta Negra (Bioma Exterior):**
   - **Economia:** Madeira Rústica (🪵) e Alimento Silvestre (🥩).
   - **Infraestrutura:** Cabanas Pioneiras (`shack`), Celeiro Feudal (`granary`), Cottages (`cottage`), Torres de Vigia e Trilhas de Chão Batido.
   - **Regência:** Tier 1 — Cria Cadavérica e Arrastador Mordecai.
2. **Ato II — O Distrito do Talho (Bioma de Ambientes Internos & Criptas):**
   - **Economia:** Carne & Ossadas (🦴), Sebo Cadavérico e Sangue.
   - **Infraestrutura:** Talho dos Exumados (`butcher_table`), Câmara Rúnica (`sawmill`), Forja Vulcânica (`blacksmith`), Moinho (`windmill`), Torre de Obsidiana (`tower`), Muralhas de Ossos (`bone_wall`), Postes de Fogo e Criptas Ancestrais.
   - **Regência:** Tier 2 — Ceifador Carniçal.
3. **Ato III — As Terras Mortas & Fendas Astrais:**
   - **Economia:** Essência Pura do Vazio (✨).
   - **Infraestrutura:** Fonte Primordial (`nexus`), Templo da Devoção (`temple`), Monólitos do Vazio (`void_obelisk`), Poços de Almas (`soul_well`), Altares Sacrificiais (`blood_altar`) e Portais das Fendas (`void_gate`).
   - **Regência:** Tier 3 — Guardião Ascenso.

### C. As 4 Linhagens de Lacaios & Rigs 3D Mixamo
As criaturas operam sob o `AgentSystem.js` com FSM de órbita circular em raio curto ($\le 4$ tiles) sem consumo abusivo de CPU ($< 0.25$ ms/frame):
- **Tier 1:**
  - `tier1_arrastador_mordecai.fbx`: Arrastador de toras e carcaças pesadas.
  - `tier1_cria_cadaverica.fbx`: Servo ligeiro para derrubada de árvores e coleta.
- **Tier 2:**
  - `tier2_ceifador_carnical.fbx`: Especialista em evisceração e transporte de ossadas no Talho.
- **Tier 3:**
  - `tier3_guardiao_ascenso.fbx`: Conjurador astral com halo levitante para síntese de Essência Pura.
- **Animações Mixamo Padronizadas:**
  - `anim_idle.fbx`, `anim_walk.fbx`, `anim_work.fbx`, `anim_attack.fbx`, `anim_death.fbx`.

### D. Multi-Save v3 & Tolerância a Falhas
- **Armazenamento:** `localStorage['town_builder_save_slot_v3']`.
- **Altar de Início:** Caso o save seja resetado (`?resetSave=1`), o jogo abre o Altar de Seleção de Bioma permitindo iniciar direto na Floresta Negra ou no Distrito do Talho.

### E. Arquitetura de Slots Funcionais Data-Driven & Gatekeeper (v5.1.0)
- **Desacoplamento Ontológico:** O motor do jogo não depende de strings literais de malhas 3D. Toda interação física de depósitos, moradias, colheitas e rituais consulta o papel ontológico (`role`) registrado no `manifesto_necro_void.json`.
- **VoidManifestService (Motor Central de Resolução):**
  - `hasRole(objetoId, papel)`: resolve dinamicamente se o objeto atua como `deposito_despojos`, `moradia_basica`, `recurso_madeira`, `talho` ou `santuario_almas`.
  - `isStorageFor(objetoId, tipo)`: checa se a estrutura estoca madeira, ossos ou cadáveres.
  - `getHousingSlots(objetoId)`: retorna o número exato de vagas de colonos (Cabana = 3, Casa Enxaimel = 6).
- **Gatekeeper de Pré-Voo no Boot:** No carregamento inicial do domínio (`init()`), o motor audita `auditActGatekeeper('ato_1')` para certificar que os 23 slots do Ato I estão operacionais, ativando manequins de resiliência caso algum ativo local esteja inacessível.

---

## 3. Anatomia do FBX & GLB Forge (`fbx-forge` v2.2.0-orchestrator)

A `fbx-forge` atua como o **Orquestrador Ontológico de Atos e Sidecar (Gêmeo Digital do Jogo)**, unificando a inspeção 3D, a auditoria de regras de biomas e o Gatekeeper de Pré-Voo.

### A. Bone Studio 3D & Rig Dissector
- **Visualizador WebGL Three.js:** Câmera isométrica 2:1 ($\approx 35.264^\circ$, rotação $45^\circ$) e perspectiva orbital com `OrbitControls`.
- **Inspeção de Esqueleto:** Dissecação de ossos Mixamo (`SkeletonUtils.js`), exibição de Bones Helper (`B`), wireframe (`W`) e modo escultura gesso (`C`).
- **Ponte de URL Dinâmica:**
  - Acesso direto: `http://192.168.15.42:8080/apps/fbx-forge/?model=/apps/<app_id>/<caminho_arquivo>&app=<app_id>`
  - Permite inspecionar qualquer arquivo FBX/GLB do SSD do Macbunto em 1 clique pela Consola ou Gaveta.

### B. O Gatekeeper de Pré-Voo & Consagração de Cápsulas (Os 23 Slots do Ato I)
- **O Ritual de Consagrar Cápsula:** O botão `[✨ Consagrar Cápsula]` executa a auditoria dos **23 Slots Canônicos do Ato I**:
  - `NATUREZA` (6 slots): 6 árvores colhíveis de madeira (`ATO1_NAT_01` a `06`).
  - `INFRA` (6 slots): Habitações, câmara de despojos, serraria, torre de vigia e portão (`ATO1_INF_01` a `06`).
  - `ADEREÇOS` (6 slots): Lampião, banco, ritual, rochas, toco e flora de alívio (`ATO1_ADR_01` a `06`).
  - `CONQUISTA` (1 slot): Santuário do Vazio (`ATO1_MAG_01`).
  - `TERRENOS` (2 slots): Passadiço de tábuas e trilha batida (`ATO1_VIA_01` a `02`).
  - `LEGIÃO` (2 slots): Cria Cadavérica e Arrastador Mordecai (`ATO1_LEG_01` a `02`).
- **Preservação Canônica de Metadados:** Ao consagrar, o compilador `generateCanonicalBiomeManifest()` grava `slot_id`, `papel`, `role`, `tags`, `capacidade` e `conquista_vinculada` diretamente em `manifesto_necro_void.json`, sincronizado automaticamente entre a Forja e o Jogo.
- **Validação de Footprint Isométrico 2:1:**
  - Footprint $1\times 1$: $\max(X, Z) \le 1.8\text{ m}$ (Servos, lápides, caixotes, árvores finas).
  - Footprint $2\times 2$: $1.8\text{ m} < \max(X, Z) \le 3.5\text{ m}$ (Cabanas, celeiros, carvalhos, túmulos).
  - Footprint $3\times 3$: $3.5\text{ m} < \max(X, Z) \le 6.0\text{ m}$ (Casas enxaimel, oficinas, bastilhas).
  - Footprint $4\times 4$+: $\max(X, Z) > 6.0\text{ m}$ (Torres, catedrais, monólitos).
- **Preservação de Texturas:**
  - Modelos GLB/GLTF usam materiais nativos sRGB (`mat.color.setHex(0xffffff)`).
  - Ao dissecar ou pintar nós, clona-se o material (`mat = mat.clone()`) evitando vazamento de memória.

### C. O Dogma Sagrado: GLB = Bone = Nó (Pipeline 2.5D, Billboards e Estratégia de Bake)
- **Equivalência Estrutural Soberana:**
  - No ecossistema Necro, **GLB = Bone = Nó**.
  - O arquivo `.glb` é análogo à cena raiz (`Node3D` no Godot ou `THREE.Group` no Three.js). Ele **não** é apenas uma malha rígida, mas um nó/prefab vivo que encapsula hierarquias, sub-malhas, animações ou múltiplos planos/billboards.
- **Pipeline de Billboards 2.5D (.png / .webp):**
  - Sprites transparentes são importados como quads verticais com `alphaTest: 0.5`, `DoubleSide`, pivot ancorado em $Y=0$ (`geom.translate(0, alturaQuad/2, 0)`) e rastreamento de rotação azimutal da câmera (`ThreeMapEngine`).
  - No motor, a flora (seja malha 3D ou billboard 2.5D) executa o ciclo visceral contínuo: **Balanço do Vento** (sinusóide contínua), **Pulso de Trabalho** (ao ser colhida pela Cria), **Tremor de Golpe** (hit shake em $X/Z$) e **Queda / Tombar** (felling com gravidade quadrática $t^2$ e transição para cepo/semente).
- **A Matriz dos 6 Pontos Cardeais de Sincronia:**
  1. `ID Canônico`: Ontologia desacoplada (ex: `ATO1_NAT_01` a `06`, `BP_SANCTUARY_4X4`).
  2. `Manifesto`: Metadados em `manifesto_necro_void.json` (ID, arquivo, footprint, dimensões, categoria).
  3. `Caminho do Arquivo`: Diretórios estruturados (`assets/packs/ato1_floresta/...`).
  4. `Dogma de Escala & Footprint`: Proporção de medição rígida ($10\times$ entre Forge e Town-Builder). Footprints: `1x1` (2m/20u), `2x2` (4m/40u), `4x4` (8m/80u para composições e bosques).
  5. `Texturas Compactadas`: Embutidas no `.glb` via GLTFExporter com sRGB, evitando requisições soltas.
  6. `Motor do Jogo`: Resolução via `VoidManifestService`, instanciando nós na grade isométrica sem falhas de física.
- **Estratégia de Bake e Arquivos Modulares Abertos (Decisão Canônica do Ato I):**
  - **Fase de Criação & Iteração (Agora):** Os **23 itens canônicos do Ato I** permanecem em **arquivos `.glb` abertos e modulares** no disco. As sub-malhas e peças permanecem dissecáveis e editáveis na Forja, sem gerar duplicidade de arquivos.
  - **Otimização Dinâmica em Runtime:** O motor do jogo (`FBXModelManager._fundirSubmeshesPorMaterial`) realiza o merge automático na GPU em milissegundos, garantindo draw calls mínimos sem engessar a edição.
  - **Fase de Fechamento de Ato (Consagração):** O "Bake & Freeze" (assar escala via `FootprintValidator.bakeFootprintScale`, travar em $Y_{\min}=0$ e fundir malhas) é reservado para o momento solene de empacotamento final do Ato concluído.

### D. Governança Multi-Projeto Soberana (BONE v2.5+)
A ferramenta `fbx-forge` opera como central unificada para os múltiplos jogos e protótipos da Estação.
- **Autoridade Única de Troca:** A Header Superior (`.bone-header-center`) é a autoridade exclusiva de governança. O seletor duplicado da barra esquerda foi eliminado.
- **Projetos Ativos:**
  1. `necro`: Necro Void (Colônia, Floresta Negra, Distrito do Talho, Terras Mortas).
  2. `dungeon`: Gothic Dungeon Builder & Crawler (Interiores, Salas de Tortura, Cripta dos Ossos).
  3. `dark`: Cólera / Malice (Survival Horror Isométrico Urbano, Noir Brutalista, Twin-Stick).
- Cada projeto ancora seu próprio manifesto (`manifesto_necro_void.json`, `project.json`) e rotas de assets sem sobreposição.

### E. Arquitetura de Cenas, Árvore de Nós (Scene Dock estilo Godot 4) & Inspetor
Toda cena aberta ou orquestrada obedece ao padrão de grafos de cena hierárquicos:
- **Abas do Painel Esquerdo:**
  - 🌲 **Scene:** Exibe a hierarquia de nós da cena ativa (`Node3D`, `CharacterBody3D`, `StaticBody3D`, `MeshInstance3D`, `OmniLight3D`, `Camera3D`).
  - 📁 **FileSystem:** Explorador de arquivos físicos do Macbunto para importação e inspeção em tempo real.
  - 🏛️ **Catálogo:** Códice canônico com matriz de filtros por Bioma, Ordem e Formato.
- **Inspetor de Nó (Godot 4 Property Inspector):**
  - Ao selecionar qualquer entidade na árvore da cena, o painel lateral direito abre o acordeão **🔍 INSPETOR DE NÓ**.
  - Permite alterar o **Nome do Nó** (`node.name`), visualizar o **Asset Físico** subjacente, editar posições 3D (X, Y, Z) e configurar nós filhos de luz, colisão e câmera.
- **Atalhos e Ações Rápidas de Viewport:**
  - `[ F ]` ou botão `🎯 Focar (F)`: Enquadra suavemente a câmera 3D no objeto selecionado na árvore.
  - Duplo clique no nó da árvore: Enquadra a câmera e comuta instantaneamente para a aba **Catálogo**, abrindo a ficha técnica PBR do modelo.

### F. O Dogma do Desacoplamento Sagrado: Instância (`node.name`) vs. Recurso (`node.modelId`)
**Regra Inviolável de Engenharia para a Forja:** O nome visual de um nó na cena **nunca** deve ser acoplado rigidamente ao nome do arquivo em disco.
1. `node.name`: Rótulo semântico livre (ex: `Gaiola_Tortura_Entrada`, `Tocha_Patibulo_01`, `PlayerHero`). Pode ser renomeado a qualquer momento pelo desenvolvedor.
2. `node.modelId` / `userData.modelId`: Âncora física imutável do arquivo 3D (`talho_disp_gaiola_suspensa_2x2`).
3. **Serialização e Compilação:**
   - O `MapSerializer.js` preserva `modelId` e `name` independentemente.
   - A compilação Godot 4 (`.tscn`) gera `[node name="${node.name}" instance=ExtResource("${resId}")]`, onde o recurso aponta para o `.glb` correto em `res://`.
   - O runtime Three.js (`dungeon` / `town-builder`) carrega o buffer de `node.modelId` mas batiza a instância com `node.name`. **Renomear nós é 100% seguro e não quebra o motor.**

---

## 4. Anatomia do Aethelgard Obelisk Radio (`radio` v1.0.0-synth)

O `radio` é o santuário e estúdio soberano de síntese procedural de áudio WebAudio, emulação analógica e manipulação de ambiências do Abismo.

### A. A Tríade de Ambientes Sonoros
1. **Estúdio Principal (`src/index.html` · Aethelgard v12.0):**
   - **Motor Modular:** 5 vozes dedicadas (`Drone`, `Lead`, `Kick`, `Pad`, `Bell`) orquestradas em loop síncrono via `AudioContext.currentTime`.
   - **Monitor Visual CRT:** Display WebGL via PixiJS (`visualizer.js`) com renderização em tempo real de osciloscópio estéreo e filtros de scanlines.
   - **Gravador de Sessão & Exportador WAV:** Buffer nativo de captura de áudio PCM 16-bit com geração instantânea de arquivo `.wav` para download.
2. **Dungeon Synth Sampler (`sampler.html`):**
   - Reprodutor e manipulador de grimório de áudio (Free Sample Pack do Erang).
   - Pitch Shift & Time Scale euclidiano contínuo ($0.5\times$ a $2.0\times$) sem distorção abrupta.
   - Filtragem e busca em tempo real de timbres (Key, Chord, Organ, Pad, Strings, SFX, Tape Hiss).
3. **Dungeon Drone Procedural (`drone_js/` V2/V3):**
   - Algoritmo generativo melódico com seleção de escalas modais (Menor Natural, Frígia e Eólia).
   - Controle dinâmico de densidade e tom de escuridão.
4. **Códex Gótico & WebAudioFont (`gothic.html`):**
   - Motor de SoundFonts em Vanilla JS com 7 instrumentos sacros offline (Órgão de Tubos de Catedral, Cravo Fúnebre, Cello, Cordas Tremolo, Coro Sacro, Sinos Tubulares e Tímpanos).
   - Teclado visual de 2 oitavas jogável via mouse ou QWERTY, com controle de polifonia máxima (12 vozes).

### B. Presets Procedurais & Arquitetura de Fita
- **Impulsos de Convolução Escura (`buildDarkImpulse`):** `ConvolverNode` estéreo com decaimento exponencial ($t \approx 6.0\text{ s}$) emulando câmaras de pedra e catacumbas ancestrais.
- **Simulação de Fita Analógica (Tape Hiss):** Gerador de ruído filtrado para textura lo-fi estilo *Resident Evil 2 Save Room* / *Silent Hill*.
- **Ponte Dinâmica de Partituras:** Carregamento de composições em `raw/*.js` através de parâmetros de URL (`?preset=raw/<arquivo>.js`).

---

## 5. O Sistema de Tomos, Bit Milestones & Demografia

1. **A Regra de Ouro da Habitação (3 Cidadãos por Casa):**
   - População máxima = $\text{totalCasas} \times 3$.
   - Recrutamento bloqueado quando o teto for atingido.
2. **Orbe Toggle de Ferramentas:**
   - Proibição absoluta de fileiras horizontais de 10 botões soltos na tela mobile.
   - Único orbe flutuante que reflete a ferramenta ativa e abre o leque de opções ao ser tocado.
3. **Hub Soberano de Notificações:**
   - `#gothicToastContainer` com `z-index: 10000` imune a fechamento de modais.
   - Efeitos sonoros sintetizados proceduralmente via WebAudio (`SoundSystem.js`).
   - Floating World Numbers ancorados no Three.js.

---

## 6. Matriz de Validação & Compreensão da Forja

Para validar se o ecossistema e a skill compreendem perfeitamente o estado das aplicações:
- Toda diretiva de briefing deve respeitar o cabeçalho estruturado:
  `[FORJA DE BUILDS · REFINAMENTO CIRÚRGICO] [SKILL:forja]`
- A rota `/apps/:id/_arquivos` deve refletir a totalidade física de arquivos existentes em disco.
- Modelos 3D devem ser testáveis no Bone Studio via parâmetro `?model=...`.

---

## 7. O Oráculo Three.js MCP (threejsresources.com · Sabedoria Soberana)

A Forja incorpora o servidor MCP remoto oficial do **Three.js Resources** (`threejsresources.com/api/mcp`) como fonte de verdade para a engenharia de cenas WebGL/WebGPU.

### A. Endpoint & Natureza da Conexão
- **Endpoint HTTP Streamable / SSE:** `https://threejsresources.com/api/mcp`
- **Autenticação:** Nenhuma (Read-only público, zero API keys necessárias).
- **Configuração no `opencode.json` da Raven:**
  ```json
  "threejsresources": {
    "type": "remote",
    "url": "https://threejsresources.com/api/mcp",
    "enabled": true
  }
  ```

### B. Ferramentas Integradas à Mente da Forja
1. **`threejs_search_guides` & `threejs_get_guide`:**
   - Guias verificados e carimbados pela versão exata do Three.js.
   - Previne quebras por métodos legados ou APIs deprecadas entre releases (r128 até r160+).
2. **`threejs_get_code_snippet`:**
   - Snippets copiáveis e certificados de sintaxe para instancing, sombras PCF, mixers de animação e materiais PBR.
3. **`threejs_convert_glsl_to_tsl`:**
   - Transpilação determinística oficial de shaders GLSL (inclusive Shadertoy `mainImage`) para **Three.js Shading Language (TSL)**, preparando as builds da Forja para a era WebGPU sem dependência de memória frágil.
4. **`threejs_search_tools` & `threejs_get_tool`:**
   - Curadoria de bibliotecas de física, otimizadores de malhas/GLTF Draco, editores de nós e utilitários de animação.
5. **`threejs_search_showcase`:**
   - Catálogo de projetos e referências visuais em produção na Web para calibração estética.

---

## 8. Códice das Apps em Staging (catálogo vivo · 2026-12-18)

| id | Nome | Versão | Status | Staging Macbunto |
| :--- | :--- | :--- | :--- | :--- |
| `town-builder` | Isometric Town Builder · VOID_OS | 5.1.0-data-driven | consagrado | sim — `/apps/town-builder/` |
| `fbx-forge` | FBX & GLB Forge · Orquestrador de Atos | 2.2.0-orchestrator | consagrado | sim — `/apps/fbx-forge/` |
| `radio` | Aethelgard Obelisk Radio · Abyssal Synth Hub | 1.0.0 | consagrado | sim — `/apps/radio/` |
| `dark` | Cólera / Malice · Survival Horror Isométrico | 0.1.0-alpha | consagrado | sim — `/apps/dark/` |
| `dungeon` | Gothic Dungeon Builder & Crawler · VOID_OS | 1.0.0-builder | consagrado | sim — `/apps/dungeon/` |
| `necro-void-survivors` | Path · Caminho · Ato I: Floresta Negra | 0.2.0-pixi | prototipo | sim — `/apps/necro-void-survivors/?v=20261216-1420` (sem cópia local em `apps/`) |
| `cinza-zero` | Cinza Zero · Protocolo de Ruptura | 1.0.0 | consagrado | não — só local (`apps/`, 404 no :8080) |
| `malice-studio` | Malice Studio · Sidecar 3D, Narrativa & Campaign Director | 2.0.0-sidecar | consagrado | não — só local (`apps/`, 404 no :8080) |

- **Fonte:** `apps/catalogo.json` (espelho local) confere com `GET /apps/api` do Macbunto (6 apps em staging, 8 no catálogo).
- **Lacunas registadas (2026-12-18):** `dark`, `dungeon` e `malice-studio` não têm `manifest.json` na pasta local; `cinza-zero` e `malice-studio` não estão em staging; `necro-void-survivors` não tem cópia local.
