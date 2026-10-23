# 👁️ Visor da Raven V3 Titanium — Arquitetura, Forja e Engenharia Facial

> **Documento Técnico Mestre do Visor:** Como uma intenção cognitiva vira expressão facial, como o busto cinematográfico da Raven foi forjado a partir do modelo mestre (*Serena - The First Descendant*), como os defeitos de memória, olhos pretos e colapso mandibular foram erradicados, e o catálogo de ferramentas e testes automatizados.
>
> **Status:** 🟢 V3 TITANIUM PURIFIED — Totalmente Operacional (WebGL / Three.js r186 + Vanilla JS).
> **Localização:** `04 - Estacao/visor/`

---

## 1. O que é o Visor

O **Visor da Raven** é uma interface de presença facial hiper-realista e expressiva que roda diretamente no navegador, desacoplada do motor Godot, para permitir iteração rápida, observação de micro-expressões e testes de fala fonética em tempo real.

### Princípios Arquiteturais Invioláveis:
1. **Regra de Ouro: UM Estado, N Observadores.** O visor é um observador visual **passivo**: consome eventos de fala e intenções emocionais via SSE (*Server-Sent Events*) e nunca impõe decisões lógicas ao motor de jogo.
2. **A Pureza da Stack (Zero Frameworks):** O visor foi construído em **Vanilla JS (ES6 Modules)** puro e **Three.js (r186)**, dispensando React, Vue ou qualquer camada reativa intermediária. O estado é manipulado diretamente na memória e no grafo de cena WebGL.
3. **O Véu entre Mundos (DOM vs WebGL Canvas):** O Canvas WebGL é o mundo físico da Raven; o DOM (HTML/CSS com estética dark fantasy `#0c0d13`, `#c9a227` e tipografia monospace/Cinzel) é a interface etérea de controle e diagnóstico. Toda comunicação é orientada a eventos e telemetria limpa em `window.__VISOR__`.
4. **Prevenção da Podridão (Memory Leaks):** Listeners e instâncias descartadas são purgadas, e o consumo de VRAM no navegador é mantido estritamente abaixo de **80 MB** (em contraste com o estouro de > 1 GB das versões preliminares).

---

## 2. A Cadeia de Reações (Do TUI ao Rosto)

```
①  opencode (plugin .opencode/plugin/visor_raven.ts)
      │  grava a fala CRUA com tags de intenção [INTENCAO:alegria]
      ▼
②  canal_tui.json                        ← Contrato de canal em disco
      │
③  servidor.py :: watcher_canal()       → Detecta mutação do ID em tempo real
      │  parsear_fala(): TAG_RE + Mapas de Intenção/Áudio → ESTADO
      ▼
④  HUB.publicar() → /eventos (SSE)
      │  evento JSON: {id, ts, texto, estado, tags, sons, anim, duracao_ms}
      ▼
⑤  rosto3d.js (Three.js v8 modular)     ← Consome o estado normalizado
      │  Aplica pesos emocionais + articulação mandibular + gaze tracking
      ▼
⑥  ESTADOS[estado] → 26 Morphs FACS + Rotação Óssea Mandibular (lowerjaw)
```

### 2.1 Módulos e Componentes

| Peça | Arquivo | Responsabilidade |
|---|---|---|
| **Canal (Escrita)** | `.opencode/plugin/visor_raven.ts` | Grava `{id, ts, texto}` no canal local |
| **Canal (Arquivo)** | `canal_tui.json` | Contrato desacoplado entre TUI/Agente e Visor |
| **Servidor / Hub** | `servidor.py` | Servidor HTTP/SSE nativo (porta 8770), watcher de canal e rotas `/falar` e `/expressao` |
| **Rosto 3D** | `rosto3d.js` | Motor Three.js, acumulador contínuo `valorJawAtual`, FACS, rastreamento ocular e shaders PBR |
| **Rosto 2D (Legado)** | `rosto.js` | Canvas 2D procedural para fallback e comparação estética |
| **Cena & HUD** | `index.html` + `rosto.css` | Palco visual, botões táteis de FACS, gaveta de sliders em tempo real e formulário de fala |
| **Asset Mestre** | `assets/raven_v3.glb` | Busto purificado (< 10 MB, PBR leve, 26 FACS, olhos límpidos, rig facial) |
| **Forja de Scripts** | `forja/` | Pipeline automatizado em Python/Blender headless e scripts de validação CDP |

---

## 3. A Saga da Forja: Da Genesis 8 à Raven Titanium V3

### 3.1 Histórico de Evolução do Asset

| Versão | Base | Vértices | Tamanho GLB | VRAM no Browser | Morphs | Status |
|---|---|---|---|---|---|---|
| **V1 (Legada)** | Genesis 8 Female | 14.200 | 10.78 MB | ~110 MB | 26 básicos | 🛑 Depreciada (pele plana, sem queixo/olhos dinâmicos) |
| **V2 (Tentativa)** | Daz Rigify Híbrido | 118.000 | 163.00 MB | > 1.2 GB | 578 mistos | 💥 Falha (Crash no navegador por estouro de memória) |
| **V3 Titanium** | Serena (The First Descendant) | 8.088 (busto) | **9.61 MB** | **~72 MB** | 26 FACS puros | 🟢 **Mestre Definitivo (Fotorealista, 60 FPS)** |

---

## 4. Cirurgias Críticas e Resolução de Defeitos

### 4.1 Cirurgia de Vértices e Purga de Memória (< 10 MB / < 80 MB VRAM)
* **Diagnóstico da Falha:** O modelo original continha malhas completas de corpo inteiro (pernas, mãos, genitália detalhada com centenas de morphs) e mais de 10 materiais com texturas não compactadas de 4K, causando um arquivo de 163 MB que excedia 1 GB de VRAM no navegador, travando o carregamento do Chrome.
* **Solução:**
  1. No script `63_forjar_raven_v3_titanium.py`, aplicamos uma incisão cirúrgica com `bmesh` eliminando todos os vértices da malha com $Z < 1.22\,\text{m}$. A malha facial `Serena Mesh` foi reduzida de **34.654 para 8.088 vértices**.
  2. Eliminamos 553 shape keys corporais inúteis, preservando estritamente as **26 chaves FACS essenciais** (ARKit/Daz FACS).
  3. Com `62_otimizar_todas_texturas.py` (Pillow), normalizamos e comprimimos todos os mapas para JPEG com subsampling 4:2:0 e PNGs de canal alfa otimizados.
  4. O GLB final caiu para **9.61 MB** (redução de 94%), com tempo de carregamento < 1.2s.

### 4.2 Purificação dos Olhos Límpidos (Fim dos Olhos Pretos)
* **Diagnóstico da Falha:** O globo ocular estava sendo coberto pela concha externa `EyeMoisture Left-1` (912 faces) exportada como material opaco devido à falta de shader LIE no glTF, e a textura `G9_Eyes_SLW.jpg` era uma máscara preta opaca.
* **Solução:**
  1. Deletamos as faces opacas de `EyeMoisture` no Blender via `bmesh.ops.delete`.
  2. Geramos uma textura composta perfeita `eye_diffuse_perfect.jpg` unindo a esclera fotorealista com a íris dourada/âmbar.
  3. No shader Three.js, definimos `roughness = 0.04` e `metalness = 0.0` com reflexos aquosos cristalinos via `RoomEnvironment`.

### 4.3 Inversão e Calibração do Rastreamento Ocular (Gaze Tracking)
* **Diagnóstico da Falha:** O vetor de projeção vertical do mouse no canvas estava com o sinal invertido: ao mover o cursor para a base da tela, os olhos inclinavam para cima, e vice-versa. Além disso, rotacionar o osso no eixo Y causava roll (torção da íris).
* **Solução:**
  1. No `rosto3d.js`, travamos o eixo Y no valor de repouso para eliminar qualquer roll.
  2. Direcionamos o yaw lateral para o eixo Z anatômico do Rigify (`olho.rotation.z = olhoRest.z - clampYaw`).
  3. Invertemos o sinal do pitch vertical (`clampPitch = Math.max(-0.08, Math.min(0.08, -gazeY * 0.12))`), garantindo que cursor para cima eleve os olhos e cursor para baixo abaixe o olhar perfeitamente.

### 4.4 A Descoberta Mandibular: Boca Aberta Real Sem Afundamento
* **Diagnóstico da Falha:**
  1. O osso `lowerteeth` (arcada inferior) é filho hierárquico direto de `lowerjaw`.
  2. No código anterior, `lowerjaw` estava travado em repouso e apenas `lowerteeth` era transladado para baixo. Isso fazia com que os dentes rasgassem a gengiva e perfurassem os lábios fechados.
  3. A rotação negativa de `lowerjaw` empurrava o queixo para trás contra a traqueia/crânio.
  4. As shape keys de lábios sozinhas (`facs_bs_JawOpen`) deformam apenas $6.8\,\text{mm}$ e não abrem a arcada sem a rotação de base.
* **Solução Anatômica Unificada:**
  1. Criamos um acumulador contínuo desacoplado `valorJawAtual` que interpola suavemente no laço principal.
  2. A mandíbula articula no eixo positivo X: `mandibula.rotation.x = mandibulaRestX + (valorJawAtual * 0.12)`. Como `lowerteeth`, língua e queixo (`chin`) são filhos de `lowerjaw`, toda a arcada inferior desce de forma coesa e anatomicamente perfeita.
  3. Sincronizamos a rotação do osso com os morph targets labiais: `jawOpen` ($1.0$) e `jawOpenWide` ($0.70$).
  4. O estado `BocaAberta` mantém o maxilar aberto continuamente sem deformações espasmódicas.
  5. Durante a fala, a mandíbula oscila na cadência fonética de $3.2\,\text{Hz}$.

---

## 5. Dicionário de Expressões FACS & Emoções Mapeadas

As 26 shape keys preservadas no asset `raven_v3.glb` compõem a matriz de estados emocionais:

| Estado | Expressão / Função Biomecânica | Morphs FACS Acionados |
|---|---|---|
| `Foco` | Repouso sereno, olhar compenetrado e alerta | Micro-pulsação orgânica, repouso anatômico |
| `BocaAberta` | Abertura contínua e límpida da boca | `jawOpen: 0.85`, `browInnerUp: 0.15`, rotação mandibular +0.10 rad |
| `Conversa` | Expressão comunicativa e acolhedora | `mouthSmileLeft/Right: 0.35`, `browInnerUp: 0.20`, `cheekSquint: 0.22` |
| `Alegria` | Sorriso aberto e radiante | `mouthSmileLeft/Right: 0.92`, `cheekSquint: 0.70`, `mouthDimple: 0.55` |
| `Divertida` | Sorriso maroto e assimétrico | `mouthSmileLeft: 0.95`, `mouthSmileRight: 0.60`, `browOuterUpLeft: 0.50` |
| `Tristeza` | Melancolia profunda | `mouthFrownLeft/Right: 0.95`, `browInnerUp: 0.88`, `browDown: 0.40` |
| `Dor` | Sofrimento visceral contido | `browInnerUp: 0.95`, `browDown: 0.75`, `mouthFrown: 0.90`, `eyeSquint: 0.85` |
| `Desejo` | Olhar envolvente com lábios entreabertos | `eyeSquint: 0.50`, `mouthPucker: 0.42`, `mouthClose: 0.25`, `browInnerUp: 0.30` |
| `Intimo` | Proximidade suave e cúmplice | `eyeSquint: 0.45`, `mouthPucker: 0.38`, `mouthSmile: 0.35`, `browInnerUp: 0.25` |
| `Afeto` | Carinho caloroso e terno | `mouthSmileLeft/Right: 0.80`, `cheekSquint: 0.55`, `browInnerUp: 0.28` |
| `Surpresa` | Espanto / revelação súbita | `browInnerUp: 0.95`, `browOuterUp: 0.85`, `eyeWide: 0.60`, `jawOpen: 0.65` |
| `Raiva` | Tensão hostil e ameaçadora | `browDownLeft/Right: 0.98`, `noseSneerLeft: 0.90`, `mouthFrown: 0.55` |
| `Medo` | Pavor visceral diante do Vazio | `browInnerUp: 0.98`, `browOuterUp: 0.75`, `mouthFrown: 0.70`, `eyeWide: 0.50` |
| `Duvida` | Ceticismo inquisitivo | `browOuterUpLeft: 0.75`, `browDownRight: 0.50`, `mouthSmileLeft: 0.22` |
| `Curiosidade` | Atenção investigativa | `browOuterUpLeft: 0.60`, `mouthSmileLeft: 0.35`, `eyeWide: 0.30` |
| `Sussurro` | Fonação íntima e reservada | `mouthClose: 0.45`, `mouthPucker: 0.35`, `eyeSquint: 0.30` |
| `Vigilia` | Olhar vigilante na penumbra | `browDown: 0.45`, `eyeSquint: 0.35` |
| `Concordancia` | Assentimento sutil | `mouthSmile: 0.50`, `browInnerUp: 0.25` |
| `Alivio` | Relaxamento pós-tensão | `mouthSmile: 0.60`, `browInnerUp: 0.45`, `eyeSquint: 0.30` |

---

## 6. Inventário de Scripts da Forja e Testes

Localizados em `04 - Estacao/visor/forja/`:

### 6.1 Scripts de Construção e Forja (Blender Headless & Python)
* `62_otimizar_todas_texturas.py`: Redimensionamento e compressão PBR das texturas com Pillow.
* `63_forjar_raven_v3_titanium.py`: Forja mestre — incisão do busto ($Z < 1.22\,\text{m}$), purga de morphs corporais, conexão de shaders PBR Titanium e exportação de `raven_v3.glb`.
* `69_inspecionar_boca_serena.py`: Auditoria de vertex groups, bones e shape keys da boca no modelo Serena.
* `70_testar_abertura_boca.py`: Medição milimétrica de deslocamento de vértices em `facs_bs_JawOpen`.
* `71_inspecionar_drivers_detalhe.py`: Dissecação das curvas e drivers da Rig.
* `72_drivers_rig_jaw.py`: Inventário de relações entre bones de mandíbula e lábios.
* `73_render_testes_boca.py`: Bateria de renders comparativos via Blender Workbench para validação de ângulos.

### 6.2 Scripts de Teste e Validação Automatizada (Chrome CDP / Puppeteer)
* `74_testar_mandibula_three.mjs`: Teste de montagem e conexão no Three.js via CDP.
* `75_testar_rotacoes_mandibula_three.mjs`: Varredura completa de eixos rotacionais ($X, Y, Z$) no Three.js.
* `76_diagnosticar_ossos.mjs`: Extração da árvore genealógica de nós e quaternions de `lowerjaw` e `lowerteeth`.
* `77_testar_combos_boca.mjs`: Teste empírico de combinação entre rotação óssea e pesos FACS.
* `78_testar_olhar_e_boca_final.mjs`: **Validação Mestre de Olhar e Boca** — testa mouse UP, mouse DOWN e abertura contínua da boca.
* `79_validar_fala_dinamica.mjs`: Validação de 3 momentos temporais de articulação silábica durante fala viva.
* `80_validar_painel_toggle_e_visao.mjs`: **Validação do Painel Toggleable e Visão** — valida inicialização com visor limpo, abertura por clique no botão `[⚙ Debug]`, alternância por tecla `D`, acionamento de expressão rápida e retorno seguro ao modo cinematográfico.
* `81_testar_clique_visao.mjs`: Script de diagnóstico detalhado de console, rotas e handshake do `getUserMedia`.
* `82_validar_enquadramento_e_visao.mjs`: **Validação do Enquadramento Completo e Visão Ativa** — comprovação de enquadramento facial/busto ($Y=1.54\,\text{m}, \text{dist}=0.62\,\text{m}$) e engajamento em tempo real do MediaPipe FaceLandmarker (`👁 Visão [IA]`).
* `83_validar_botao_e_sintese_voz.mjs`: **Validação da Voz Dora e Botão de Ativação** — comprovação do botão toggle `[🔇 Voz]` / `[🔊 Voz [ON]]` (com atalho Tecla `V`), proxy `/api/tts` para Kokoro ONNX (`pf_dora`) e modulação oral por Lip-Sync WebAudio FFT.
* `84_validar_escuta_handsfree.mjs`: **Validação da Audição Hands-Free e Ciclo de Diálogo** — comprovação do botão toggle `[🎙️ Escuta]` (atalho Tecla `M`), captura de microfone, VAD, transcrição nativa em pt-BR e disparo reflexo da voz Dora com supressão de eco.

---

## 7. Como Executar e Operar o Visor

### 7.1 Inicialização do Servidor
No PowerShell na raiz do projeto:
```powershell
python "04 - Estacao/visor/servidor.py" --porta 8770 --abrir
```

O servidor iniciará na porta `8770` e abrirá a página `http://localhost:8770/`.

### 7.2 Comandos Via Terminal / API
O servidor expõe endpoints REST para controle externo:

* **Mudar Expressão:**
  ```powershell
  curl -X POST "http://localhost:8770/expressao" -d "estado=Alegria"
  ```
  *(Ou: `BocaAberta`, `Conversa`, `Desejo`, `Tristeza`, `Surpresa`, `Raiva`, etc.)*

* **Fazer a Raven Falar com Articulação Oral:**
  ```powershell
  curl -X POST "http://localhost:8770/falar" -d "texto=O Vazio não consome o que já é feito de sombra.&estado=Conversa"
  ```

### 7.3 Parâmetros de URL do Visor
* `?modo=3d`: Força o carregamento do motor WebGL 3D (padrão).
* `?modo=2d`: Alterna para o canvas procedural 2D.
* `?captura=1`: Habilita `preserveDrawingBuffer: true` para testes automatizados via CDP/Puppeteer.

---

## 8. Arquitetura da HUD e Controles Manuais

A interface no navegador (`index.html`) foi desenhada com estética Dark Gothic (`#0c0d13`, `#c9a227`, bordas cianas luminescentes) e possui:
1. **Botões de Emoção Rápida:** Botões táteis com estado `.ativo` sincronizado (`[Foco]`, `[Boca Aberta]`, `[Conversa]`, `[Alegria]`, `[Divertida]`, `[Desejo]`, `[Íntimo]`, `[Afeto]`, `[Tristeza]`, `[Dor]`, `[Surpresa]`, `[Dúvida]`, `[Raiva]`).
2. **Caixa de Fonação:** Campo de texto com botão `[Falar]` para envio imediato de frases.
3. **Gaveta Retrátil de Sliders FACS:** Painel com sliders manuais em tempo real (`Mandíbula (jawOpen)`, `Sorrisos`, `Tristezas`, `Biquinho`, `Olhar Cerrado`) e botão `[Reset]`. Os sliders refletem dinamicamente as micro-expressões do motor através da função global `window.__ATUALIZAR_SLIDERS_FACS__`.
4. **Telemetria de FPS e Diagnóstico:** Exibição contínua da contagem de malhas, morphs ativos e taxa de quadros (estável em 60 FPS).
