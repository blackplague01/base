# 📜 PIPELINE CANÔNICO DE AVATARES VRM 1.0 — HAVEN CONSOLA
> **Documento Arquitetural e Técnico de Engenharia de Avatares**  
> *Versão:* 3.1.0 — *Status:* Canônico / Ativo  
> *Referência Principal:* Consola Raven / Módulo Three-VRM (`VRMBusto.tsx`) / Motor de Posing

---

## 🏛️ 1. HISTÓRICO DE ITERAÇÕES E DIAGNÓSTICO DOS MODELOS

| Versão / Codinome | Formato | Arquivo Fonte / Destino | Status | Diagnóstico Técnico |
| :--- | :--- | :--- | :--- | :--- |
| **Raven VRM Oficial (Teste)** | `.vrm` | `/assets/raven.vrm` | **CANÔNICO OFICIAL** | **57 Morphs Nativos, 54 Ossos Humanóides.** Rosto, olhos, pálpebras e boca perfeitamente calibrados sem deformação de malha. Lip-sync ágil com áudio Dora, rastreamento de olhar (gaze) límpido e estética anime/gótica com cabelos violáceos e íris escarlate. |
| **Eliza VRM** | `.vrm` | `legado/eliza_defeituosa.vrm` | **DEFEITUOSO / ARQUIVADO** | Falhas de sombreamento nos dentes (superfície metálica/branca reflexiva nos visemas abertos), assimetria bucal e incompatibilidade estética com a fluidez pretendida na Consola. |
| **Mother / Raven (v5)** | `.vrm` | `legado/raven_v5_imperfeita.vrm` | **ABANDONADO / REJEITADO** | **Falha Crítica de Rigging Facial.** Piscar de olhos invertia as pálpebras e cílios para o interior da órbita craniana; articulação da mandíbula deformava a boca em formato de "W" angular. |
| **Serena (v3 / v4)** | `.glb` | `legado/raven_v3.glb`, `raven_v4.glb` | **LEGADO / ARQUIVADO** | Manequins estáticos em A-pose sem suporte a blendshapes nem expressões procedurais. |

> **Nota de verificação (2026-11-28):** inspeção direta dos binários VRM em `public/assets/` mostrou que `raven.vrm` possui apenas as 14 expressões preset (`happy`, `angry`, `sad`, `relaxed`, `surprised`, `aa`, `ih`, `ou`, `ee`, `oh`, `blink`, `blinkLeft`, `blinkRight`, `neutral`), enquanto as 24 expressões customizadas `Raven_*` (`Raven_Foco`, `Raven_Sussurro`, `Raven_Corvo`, etc.) existem apenas em `raven_oficial.vrm`.

---

## 👑 2. ESPECIFICAÇÃO DO MODELO OFICIAL (`raven.vrm`)

### A. Estrutura Óssea e Hierarquia (VRM 1.0)
A armadura do modelo oficial obedece rigorosamente às especificações do consórcio VRM:
*   `hips` (origem de translação corporal)
*   `spine` ➔ `chest` ➔ `upperChest`
*   `neck` ➔ `head`
*   `leftEye` / `rightEye` (ossos de controle de gaze direta)
*   `leftShoulder` ➔ `leftUpperArm` ➔ `leftLowerArm` ➔ `leftHand`
*   `rightShoulder` ➔ `rightUpperArm` ➔ `rightLowerArm` ➔ `rightHand`
*   `leftUpperLeg` ➔ `leftLowerLeg` ➔ `leftFoot` ➔ `leftToes`
*   `rightUpperLeg` ➔ `rightLowerLeg` ➔ `rightFoot` ➔ `rightToes`

### B. Morfologia e Blendshapes (57 Morph Targets)
O modelo possui 57 morph targets nativos esculpidos sem perda volumétrica:
*   **Visemas Vocálicos:** `aa`, `ih`, `ou`, `ee`, `oh` — articulação limpa da cavidade oral em resposta ao áudio Dora FFT.
*   **Controle Ocular:** `blink`, `blinkLeft`, `blinkRight` — fechamento completo e suave das pálpebras com sincronia absoluta das pestanas.
*   **Expressões Emocionais:** `happy`, `angry`, `sad`, `relaxed`, `surprised`, `neutral` e extensões customizadas Raven (`Raven_Alegria`, `Raven_Tristeza`, etc.).

---

## 🛠️ 3. CONFIGURAÇÃO NA CONSOLA (`VRMBusto.tsx`)

Na Consola Raven ([`VRMBusto.tsx`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/VRMBusto.tsx)):
1.  **Modelo Padrão:** Configurado para `const VRM_PADRAO = "/assets/raven.vrm"`.
2.  **Sincronização Labial (Lip Sync):** Modulação em tempo real via hook `useFrame` alimentado pela amplitude instantânea da voz Dora (`AudioRaven`).
3.  **Rastreamento de Olhar (Gaze):** Pupilas escarlates convergem para a posição do mouse combinada a microssacadas biológicas aleatórias.
4.  **Enquadramento Automático:** Módulo `contrato.ts` normaliza as distâncias focais para os modos de câmera `Close`, `Torso` e `Inteiro`.

---

## 📂 4. ARQUITETURA DO DIRETÓRIO DE ASSETS

```
04 - Estacao/consola/public/assets/
├── raven.vrm                          <-- [CANÔNICO OFICIAL] Modelo de teste VRM promovido a oficial
├── anims/                             <-- Repositório canônico de arquivos .vrma
│   ├── catalogo.json                  <-- Manifesto dinâmico de gestos aprendidos
│   ├── pose_raven.vrma                <-- Poses autorais cristalizadas
│   └── animacao.vrma                  <-- Clipes longos com mixer dedicado
├── visao/                             <-- Modelos neurais locais Wasm (MediaPipe)
│   ├── pose_landmarker_lite.task      <-- 33 marcos corporais 3D
│   └── hand_landmarker.task           <-- 21 marcos manuais por mão
├── dev/
│   ├── raven_teste.vrm                <-- Fonte original do teste VRoid
│   └── build_raven_final_vrm.py       <-- Script arquivado de compilação da v5
└── legado/
    ├── eliza_defeituosa.vrm           <-- Eliza arquivada por defeitos de shader e assimetria
    ├── raven_v5_imperfeita.vrm        <-- Mother / Raven com falha de rig facial
    ├── raven_v3.glb                   <-- Serena GLB original
    └── raven_v4.glb                   <-- Serena GLB com ajuste de pose
```

- **Texturas extraídas para repintura autoral (2026-11-28):** `04 - Estacao/avatar-texturas/raven_oficial/` (24 PNGs + `mapa_texturas.md` + `folha_referencia.jpg`, extraídas sem alterar `public/` ou `dist/`).

---

## 🖐️ 5. CICLO DE APRENDIZADO MOTOR: DRAG & DROP E BATISMO COGNITIVO

A Consola possui um pipeline de aprendizado biomecânico e cognitivo em circuito fechado:

1. **Ingestão Orgânica (Drag & Drop no Canvas 3D):**
   - O usuário arrasta uma imagem de referência de pose e a solta sobre a Raven em [`App.tsx`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx).
   - O MediaPipe Wasm offline (`pose.ts` e `maosVisao.ts`) extrai 33 pontos corporais e 42 manuais em GPU/Wasm local.
   - O solucionador cinemático (`solucionador.ts`) mapeia as rotações para os ossos normalizados do VRM.
   - A Raven assume a pose imediatamente na tela como prévia em tempo real.

2. **Batismo Cognitivo (Opção B — `ModalBatismoCognitivo.tsx`):**
   - Abre-se o modal gótico solicitando:
     - **ID Técnico:** Sanitizado via [`higienizarGesto.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/higienizarGesto.ts) para gerar tags `[ANIM:{id}]`.
     - **Significado / Emoção:** Descrição da alma do movimento para a LLM compreender o porquê de usá-lo.
     - **Gatilhos de Diálogo:** Contextos da conversa em que a pose deve ser evocada.

3. **Cristalização e Persistência no Palácio:**
   - O binário `.vrma` é gerado via [`vrmaExport.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/vrmaExport.ts) e despachado para `POST /api/gesto`.
   - O Hub (`servidor.py`) atualiza `public/assets/anims/catalogo.json` e escreve a ficha axônica em `01 - Raven/memoria/gestos/{nome}.md`.
   - O catálogo dinâmico em memória é recarregado sem necessidade de reiniciar a página.

---

## ⚙️ 6. MÓDULO ADMINISTRATIVO & POSE STUDIO EXTERNO

Para operações posturais avançadas além da foto única:
- O card **Pose Studio (ImageToVRMPose)** está integrado na rota de administração (`#/admin` em [`Admin.tsx`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/Admin.tsx)).
- Ao clicar em "abrir", o Hub executa o aplicativo desktop local:  
  📁 [`C:\Users\marcu\Downloads\ImageToVRMPose_v1.5.1_free\ImageToVRMPose\Image to VRM Pose.html`](file:///C:/Users/marcu/Downloads/ImageToVRMPose_v1.5.1_free/ImageToVRMPose/Image%20to%20VRM%20Pose.html)
- **Capacidades Oferecidas:**
  1. *Composição Multi-Personagem:* Até 3 pessoas simultâneas em cena com caixas de detecção independentes e *Erase Brush*.
  2. *Bloqueio de Ossos (Bone Locking):* Composição híbrida (ex: pernas de uma foto e braços de outra).
  3. *Gizmos 3D Manuais:* Rotação e translação de precisão milimétrica com histórico de *undo*.
  4. *Limites Biomecânicos:* Restrições anatômicas ativas prevenindo hiperextensão de juntas.
