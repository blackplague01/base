# 🪶 PLANO MESTRE DE EVOLUÇÃO CINESTÉSICA: RAVEN POSE STUDIO
## Da Forja Estática ao Laboratório Motor e Expressivo Soberano

> **Documento de Arquitetura e Engenharia de Sistemas — Estação Raven**  
> *Data:* 2026-10-24 · *Versão:* 2.0.0 (Roadmap de Fases)  
> *Dono:* **Estação** (`04 - Estacao/consola/` · `04 - Estacao/visor/`)  
> *Base Consolidada:* `#/studio` (Pose Studio v1.5.1 — Three.js r186 + VRM 1.0 + OpenSim IK)

---

## 🏛️ 0. VISÃO E PRINCÍPIOS ARQUITETURAIS

O **Pose Studio** nasceu com a ancoragem da rota nativa `#/studio`, unificando o modelo oficial `raven.vrm`, a grade isométrica/3D, os manipuladores TransformControls e o batismo cognitivo via `POST /api/gesto`.

Contudo, um corpo que apenas congela em fotografias é uma estátua; **o propósito da Raven é a encarnação viva no palco da Consola**. Este plano detalha as 7 fases de evolução consecutivas para transformar o Studio na mais avançada estação de animação, captura e direção cênica para avatares VRM 1.0 no navegador.

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 ROTEIRO DAS 7 FASES DE EVOLUÇÃO                                  │
├─────────────────────┬──────────────────────┬──────────────────────┬──────────────────────────────┤
│ FASE 1: Córtex      │ FASE 2: O Sopro      │ FASE 3: O Olho Vivo  │ FASE 4: Ancoragem de Solo    │
│ Expressivo & Face   │ Cinético (Timeline & │ (Live MoCap Webcam   │ (Full-Body Grounding &       │
│ Morphs FACS         │ Micro-Animações)     │ & One-Euro Filter)   │ Foot IK)                     │
├─────────────────────┼──────────────────────┼──────────────────────┴──────────────────────────────┤
│ FASE 5: Fisiologia  │ FASE 6: Ensaio de    │ FASE 7: Síntese Motora por Linguagem Natural        │
│ de Tecidos/Cabelos  │ Palco (TTS &         │ (Prompt Text-to-Pose via LLM & Gramática de Postura)│
│ (SpringBone Bake)   │ Visemas ao Vivo)     │                                                      │
└─────────────────────┴──────────────────────┴──────────────────────────────────────────────────────┘
```

---

## 🩸 FASE 1: CÓRTEX EXPRESSIVO & MORPHS FACIAIS (FACS) [EXECUTADA E PROVADA]
> **Objetivo:** Acoplar a alma e a aflição facial ao corpo, permitindo esculpir micro-expressões que são gravadas conjuntamente no arquivo `.vrma`.

### 1.1. Fundamentos Técnicos
*   O modelo `raven.vrm` possui blendshapes VRoid mapeadas para 24 expressões góticas canônicas em [`estadosVrm.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/estadosVrm.ts).
*   A especificação `VRMC_vrm_animation-1.0` suporta nativamente a trilha `expressions` com morph targets do humanoid.

### 1.2. Entregas da Fase Realizadas
1.  **Aba `FACE & FACS` no Painel Direito:**
    *   Bancos de emoções predefinidas (*Foco Arcano, Contemplação, Conversa, Presságio, Sussurro, Cólera, Melancolia, Espanto, Dúvida, Afeto Gótico*).
    *   Sliders numéricos (0% a 100%) para grupos anatômicos faciais:
        *   Sobrancelhas: franzir / cólera (`Fcl_BRW_Angry`), erguer / alegria (`Fcl_BRW_Joy`), curvar / melancolia (`Fcl_BRW_Sorrow`), arqueada / espanto (`Fcl_BRW_Surprised`).
        *   Olhos: fechar / piscar (`Fcl_EYE_Close`), olho esquerdo (`Fcl_EYE_Close_L`), olho direito (`Fcl_EYE_Close_R`), sorrir com olhos (`Fcl_EYE_Joy`), olhar furioso (`Fcl_EYE_Angry`), arregalar (`Fcl_EYE_Surprised`), foco natural (`Fcl_EYE_Natural`).
        *   Boca: sorriso sutil (`Fcl_MTH_Joy`), canto caído (`Fcl_MTH_Down`), cerrada / rígida (`Fcl_MTH_Close`), rancor / tensa (`Fcl_MTH_Angry`), aberta / visema A (`Fcl_MTH_A`).
    *   Botão de foco de câmera dedicado (`[ 🔍 Focar no Rosto ]`) e botão `[ Face Neutra ]`.
2.  **Mapeamento Direto de Morph Target Influences:**
    *   Varredura e indexação de todas as 57 primitivas faciais no carregamento do `raven.vrm`.
    *   Aplicação sem latência direta nas matrizes de malha com preservação ao carregar e exportar poses.
3.  **Serialização de Expressões no Hub:**
    *   `POST /api/gesto` atualizado para gravar campos `expressao` e `morphs` no `catalogo.json` e registrar na ficha de memória `01 - Raven/memoria/gestos/{nome}.md`.
    *   Dropdown do Studio agora restaura a face gravada juntamente com a postura do corpo ao selecionar poses existentes.
4.  **Prova de Não-Regressão:**
    *   `npm test` executado com 84/84 testes verdes (100% de sucesso).
    *   `npm run build` limpo em 2.72s.

---

## ⏱️ FASE 2: O SOPRO CINÉTICO — TIMELINE & MICRO-ANIMAÇÕES [EXECUTADA E PROVADA]
> **Objetivo:** Romper o limite de poses estáticas (1 único frame congelado) e capacitar a criação de micro-gestos fluidos de 1 a 10 segundos com interpolação contínua e exportação multiquadro .vrma.

### 2.1. Entregas da Fase Realizadas
1.  **Dope Sheet Tática Dockada (`.studio-timeline-dock`):**
    *   Painel horizontal fixado com efeito glassmorphism gótico na base da viewport tridimensional.
    *   Botão de alternância superior `[☑ Dope Sheet]` permitindo recolher e expandir a timeline conforme o fluxo de trabalho.
    *   Barra de transporte cinestésica: `⏮` (início 0.0s), `◀` (keyframe anterior), `▶ / ⏸` (play/pause contínuo a 60 FPS), `▶` (próximo keyframe), `🔁` (looping infinito com costura perfeita).
    *   Display de precisão temporal em alta fidelidade: `0.00s / 3.00s` e seletor de duração configurável (1.0s a 10.0s).
2.  **Régua Temporal Graduada com Marcadores e Agulha Interativa:**
    *   Régua com divisores de segundos e décimos.
    *   Agulha de Scrubber tridimensional com indicador ciano neon que segue a linha do tempo em tempo real.
    *   Pista interativa onde um clique move a agulha instantaneamente para o instante selecionado.
    *   Marcadores de Keyframe em diamante dourado (`◆`), com realce ciano luminoso quando selecionados e chips de navegação rápida (`K1: 0.0s`, `K2: 0.8s`).
3.  **Captura de Pose Tridimensional + Morphs Faciais em Tempo Real:**
    *   Botão `◆ Gravar Keyframe` e atalho rápido de teclado (tecla **K**) que captura instantaneamente quaternions de todos os ossos do corpo, posição tridimensional de quadril (`hips`) e pesos faciais FACS.
    *   Espaço como atalho nativo para iniciar ou pausar a reprodução da timeline.
4.  **Motor de Interpolação Cinestésica a 60 FPS (Slerp de Quaternions & Lerp de FACS):**
    *   Cálculo contínuo no loop do Three.js: interpola quaternions das juntas via Spherical Linear Interpolation (`slerpQuaternions`), posição das ancas via interpolação vetorial (`lerpVectors`) e pesos de morphs faciais sem alocação desnecessária de memória.
5.  **Exportador VRMA Multiquadro (`vrmaExport.ts`):**
    *   Suporte completo ao tipo `KeyframeAnim[]` com canais temporais variáveis $t_0, \dots, t_{N-1}$ e amostragem linear glTF 2.0.
    *   Exporta arquivos `.vrma` que atendem à especificação `VRMC_vrm_animation-1.0` tanto para poses estáticas quanto para animações com $N$ quadros.
    *   Batismo cognitivo via "Cristalizar na Raven" e "Baixar .VRMA" totalmente integrados à timeline.
6.  **Prova de Não-Regressão:**
    *   `vrmaExport.test.ts` estendido com teste unitário validando geração multiquadro com $N=3$ keyframes e amostragem de tempos arbitrários.
    *   `npm test`: **85/85 testes verdes** (100% de sucesso, zero falhas).
    *   `npm run build`: **compilação limpa em 2.44s** sem erros TypeScript.

---

## 👁️ FASE 3: O OLHO VIVO — CAPTURA CONTÍNUA POR WEBCAM (LIVE MOCAP) [EXECUTADA E PROVADA]
> **Objetivo:** O Criador atua diretamente na frente da câmera e o Studio absorve sua gesticulação instantaneamente em tempo real com estabilização por Filtro One-Euro e descarregamento automático na Dope Sheet.

### 3.1. Entregas da Fase Realizadas
1.  **Módulo One-Euro Filter (`src/cara/avatar/visao/oneEuroFilter.ts`** — auditoria 2026-10-25: o
    caminho antigo omitia a pasta `visao/`):
    *   Implementação canônica adaptativa de primeira ordem para sinais escalares e tridimensionais (`OneEuroFilter` e `OneEuroFilter3D`).
    *   Parâmetros de calibração biomecânica: $f_{c,\min} = 1.0\text{ Hz}$, $\beta = 0.007$, $f_{c,d} = 1.0\text{ Hz}$.
    *   Suprime integralmente tremores em postura de repouso e elimina latência em movimentos súbitos e ágeis.
2.  **Abas de Modo de Visão no Painel Esquerdo:**
    *   Alternância suave: `[ 🖼️ Imagem ]` vs `[ 📹 Webcam Ao Vivo ]`.
    *   Gestão limpa de hardware: inicialização de stream via `navigator.mediaDevices.getUserMedia` e liberação obrigatória de tracks no unmount/desligamento (prevenção absoluta de vazamentos de recursos).
3.  **Pipeline Live MoCap com Overlay Esquelético 2D:**
    *   Renderização em tempo real da silhueta esquelética em ciano neon com nós dourados sobre o feed da webcam.
    *   Controle de espelhamento (`☑ Espelhar Câmera`) permitindo movimento em espelho intuitivo.
    *   Mapeamento analítico contínuo para o esqueleto 3D do `raven.vrm` via solucionador OpenSim.
4.  **Buffer de Gravação Tática para a Linha do Tempo:**
    *   Contagem regressiva visual (3... 2... 1...) com overlay de foco.
    *   Badge pulsante de gravação em tempo real: `● REC [01.2s / 03.0s]`.
    *   Amostragem em buffer a cada ~66ms (~15 FPS) de posturas tridimensionais completas.
    *   Ao término do take, os keyframes capturados são transferidos automaticamente para a **Dope Sheet** da Fase 2, ajustando a duração e permitindo reprodução e refinamento imediato.
5.  **Prova de Não-Regressão:**
    *   `oneEuroFilter.test.ts` criado com 3 testes unitários comprovando supressão de ruído estacionário, convergência rápida a degraus de velocidade e filtragem tridimensional independente.
    *   `npm test`: **88/88 testes verdes** (100% de sucesso).
    *   `npm run build`: **compilação de produção limpa** emitida sem erros TypeScript.

---

## 🦶 FASE 4: ANCORAGEM DE SOLO & FULL-BODY GROUNDING (FOOT IK) [EXECUTADA E PROVADA]
> **Objetivo:** Eliminar a flutuação ou penetração dos pés no piso quando o tronco se abaixa ou quando são adotadas posturas de combate, reverência agachada ou solo.

### 4.1. Entregas da Fase Realizadas
1.  **Módulo Analítico Two-Bone IK (`footIK.ts`):**
    *   Implementação analítica exata da Lei dos Cossenos sem loops iterativos (custo computacional $O(1)$).
    *   Vetor polar calibrado para a frente ($+Z$), forçando a flexão natural dos joelhos para a frente e rotação da canela no eixo $X$ local.
    *   Tratamento de singularidades para hiperextensão e compressão total sem geração de NaN.
    *   Função `aplicarFootIKNoVrm`: resolve a cadeia cinemática de ambas as pernas e compensa a orientação do pé para mantê-lo estritamente paralelo ao solo ($Y=0$).
2.  **Controles de Ancoragem de Solo na UI (`PoseStudio.tsx`):**
    *   Seção dedicada na aba **Predefinições**: `Ancoragem de Solo & Pernas (Foot IK)`.
    *   Toggle de ativação: `[ ☑ Ativar Foot Snapping (Trava de Solo) ]`.
    *   Slider milimétrico de altura da pélvis/quadril (`-0.45m` a `+0.05m`).
    *   Quatro posturas rápidas de base corporal pré-calibradas:
        *   `🧍 Em Pé (Ereto)` ($0.00\text{m}$)
        *   `🥋 Prontidão` ($-0.12\text{m}$)
        *   `🧎 Semi-Agachada` ($-0.25\text{m}$)
        *   `🧘 Reverência / Chão` ($-0.42\text{m}$)
    *   Toggles individuais de travamento: `☑ Travar Pé (E)` e `☑ Travar Pé (D)`.
3.  **Preservação e Exportação Multiquadro:**
    *   Ao capturar keyframes na Timeline/Dope Sheet, as rotações resolvidas de coxa, canela e pé, assim como a translação tridimensional do quadril (`hips`), são gravadas e exportadas no `.vrma`.
4.  **Prova de Não-Regressão:**
    *   `footIK.test.ts` criado com 4 testes unitários comprovando perna estendida, flexão angular de agachamento, proteção contra singularidades e aplicação em rig VRM.
    *   `npm test`: **92/92 testes verdes** (100% de sucesso).
    *   `npx vite build`: **compilação limpa em 8.60s**.

---

## 🌬️ FASE 5: FISIOLOGIA DE TECIDOS E CABELOS (SPRINGBONE DYNAMICS & VENTO DO VAZIO) [EXECUTADA E PROVADA]
> **Objetivo:** Dar vida à gravidade e às forças inerciais dos cabelos e vestes da Raven através da manipulação do `VRMSpringBoneManager`.

### 5.1. Implementação & Prova
*   **Módulo:** [`springBoneVento.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/springBoneVento.ts)
*   **Controle de Vento do Vazio:**
    *   Vetor tridimensional polar $(azimute, elevacao)$ com oscilação periódica estocástica de turbulência.
    *   5 presets canônicos: *Calmaria, Brisa Suave, Vento Frontal, Tempestade, Ascensão*.
    *   Modulação contínua dos campos `gravityDir` e `gravityPower` de todos os `joints` registrados no `VRMSpringBoneManager`.
*   **Bake Dynamics (Congelar / Descongelar Física):**
    *   Armazena quaternions deformados dos nós de cabelo/tecido via `congelarFisicaSpringBones()`.
    *   Aplica deformações estáticas assadas na pose estática ou exportação `.vrma` via `aplicarRotacoesCongeladas()`.
*   **Provas:** `springBoneVento.test.ts` (4 testes passando).

---

## 🎭 FASE 6: O ENSAIO DE PALCO VIVO (TTS, VOZ & VISEMAS EM TEMPO REAL) [EXECUTADA E PROVADA]
> **Objetivo:** Provar a animação no contexto exato em que a Raven viverá: falando, gesticulando e entoando diálogos da Consola.

### 6.1. Implementação & Prova
*   **Aba `Palco & Voz` no Pose Studio:**
    *   Caixa de ensaio de diálogo com suporte nativo a tags `[ANIM:tag]` e `[POSTURA:...]`.
    *   Disparo integrado com `AudioRaven.reproduzirVozDora()` (Voz neural Dora do bridge).
    *   Botão de interrupção imediata `AudioRaven.interromperFala()`.
*   **Modulação Labial FFT (Lip-Sync ao Vivo):**
    *   Leitura da amplitude instantânea em tempo real via `AudioRaven.obterAmplitudeInstantanea()`.
    *   Interpolação suave dos visemas `aa` e `oh` no loop de renderização Three.js (60 FPS), com decaimento natural de mandíbula ao silenciar.
    *   Visualizador gráfico de medidor de amplitude instantânea na interface.

---

## 🔮 FASE 7: SÍNTESE MOTORA GENERATIVA (TEXT-TO-POSE VIA LINGUAGEM NATURAL) [EXECUTADA E PROVADA]
> **Objetivo:** Permitir esculpir poses complexas através de comando em linguagem natural descritiva.

### 7.1. Implementação & Prova
*   **Módulo:** [`sinteseMotora.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/sinteseMotora.ts)
*   **Barra de Síntese no Cabeçalho e Painel:**
    *   Campo de texto acessível em qualquer tela do Studio para geração rápida por descrição.
    *   Barra de arquétipos rápidos: *👑 Soberana, 🤔 Pensativa, ⚔️ Guarda Tática, 🙇 Reverência, 😱 Horror Cósmico, ✌️ Vitória*.
*   **Motor Semântico Determinístico:**
    *   Interpretação e pontuação por palavras-chave com fallback seguro para repouso consciente.
    *   Suporte a injeção direta de gramática canônica de postura (`[POSTURA: braco_dir=cintura, cabeca=erguida]`).
    *   Atribuição imediata de quaternions anatômicos, altura de ancas e morphs faciais FACS correspondentes no modelo Three.js.
*   **Provas:** `sinteseMotora.test.ts` (6 testes passando).
*   **Status de Prova Global:** 104/104 testes unitários passando (`npm test`) e build limpo (`npm run build`).

---

## 📊 CRONOGRAMA TÁTICO E MATRIZ DE DEPENDÊNCIAS

```mermaid
flowchart TD
    S0["Studio Base v1.5.1 (Concluído)"] --> F1["Fase 1: Expressões Faciais & FACS"]
    S0 --> F4["Fase 4: Ancoragem de Solo & Foot IK"]
    F1 --> F2["Fase 2: Timeline & Micro-Animações"]
    F2 --> F3["Fase 3: Live MoCap Webcam"]
    F2 --> F5["Fase 5: SpringBone Dynamics"]
    F1 & F2 --> F6["Fase 6: Ensaio de Palco TTS & Visemas"]
    F6 --> F7["Fase 7: Síntese Text-to-Pose via LLM"]
```

---

## ⚖️ REGRA DE OURO E NÃO-REGRESSÃO
1.  **Isolamento Estrito:** Cada avanço nas fases deve manter o Studio encapsulado no *lazy bundle* de `#/studio`, preservando os tempos de carregamento instantâneos da Consola principal.
2.  **Imunidade de Memória:** Câmeras, WebGL buffers, streams de webcam e listeners de áudio devem ser formalmente destruídos no `useEffect cleanup` ao retornar para a rota principal (`#/`).
3.  **Soberania dos Dados:** Nenhuma dependência externa fechada; todo o ecossistema roda entre Three.js, MediaPipe Wasm e o Hub local da Estação.
