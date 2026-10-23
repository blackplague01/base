# Plano — Córtex Visual da Raven (Da Chave de Porta ao Sentido Vivo)

- **Data:** 2026-10-23
- **Dono:** Estação (`C:\Users\marcu\Raven\04 - Estacao\`)
- **Estado:** **DEGRAU I CONCLUÍDO E PROVADO** (Commits `0e99744`, `df4873c`, `b190383`, `a07f9df` · 79/79 Testes PASS · E2E OK) · Preparado para Degraus II e III.

---

## 1. Diagnóstico do Estado Atual (O Que Já Existe no Código)

A inspeção completa do código em `04 - Estacao/` revelou que a Raven já possui **dois motores de visão computacional reais**, mas eles operam hoje como **ilhas isoladas** que não conversam entre si nem com a mente do agente (OpenCode):

| Camada | Ficheiros Atuais | O Que Já Faz Hoje | O Que Está Partido ou Desaproveitado |
| :--- | :--- | :--- | :--- |
| **1. Visão Cinestésica (Browser, 60 FPS)** | `consola/src/canais/visao.ts` · `VRMBusto.tsx` | Captura a webcam (`640x480`), calcula `gazeX/Y` e `headYaw/Pitch/Roll`, move os olhos (`lookTarget`) e o pescoço/cabeça do VRM 3D, e extrai os **52 blendshapes ARKit** do rosto do utilizador. | 1) **Dependência de CDN externo:** Enquanto `pose.ts` e `maosVisao.ts` usam o `@mediapipe/tasks-vision` local e `/assets/visao/wasm`, o `visao.ts` tenta baixar a versão `0.10.14` via `cdn.jsdelivr.net` e o modelo `face_landmarker.task` via `storage.googleapis.com` com timeout de 4 s. Se atrasar, cai no `processarOpticoNativo()` (um centroide de cor RGB 64×48 que segue qualquer luz quente ou parede).<br>2) **Blendshapes descartados:** Os 52 músculos faciais (`dados.blendshapes`) são lidos na linha 245 de `visao.ts`, mas nenhum componente os usa.<br>3) **Cegueira de identidade:** Sabe que há "uma cara", mas não sabe **quem** é. |
| **2. Visão Biométrica (Hub Python, ONNX)** | `visor/visao/reconhecer.py` · `yunet.onnx` · `sface.onnx` · `rostos.json` | Deteta rostos (`YuNet`) e reconhece biometricamente `"Marcus"` (`SFace` 128D, cosseno `>= 0.363`),100% offline. | 1) **Só funciona como chave de porta:** Só é chamado no ecrã de bloqueio da LAN (`Bloqueio.tsx`) ou no botão manual de teste da aba Admin (`Admin.tsx`).<br>2) **Custo por chamada:** Abre um subprocesso Python novo a cada foto (`_correr_reconhecedor`), recarregando `cv2` e os `.onnx` do disco (~500 ms). |
| **3. Consciência do Agente (OpenCode + Hub)** | `.opencode/plugin/visor_raven.ts` · `visor/servidor.py` | Publica fala, pensamento, atividade, sessões, stats e mede o estado emocional (`_medir_estado`). | **Cegueira total no agente:** Mesmo com a câmara ligada na Consola, o plugin `visor_raven.ts` não recebe qualquer sinal visual. A Raven no chat não sabe se o Marcus está presente, se saiu da cadeira, se há outra pessoa, nem qual a expressão facial dele. |

---

## 2. Arquitetura Alvo — Um Só Córtex Visual em 3 Níveis

A visão passa a respeitar a regra de ouro da Estação (**"Um estado, N observadores; nada sai da máquina; nada inventado"**):

```mermaid
flowchart LR
  subgraph Browser["Consola (Browser · 60 FPS)"]
    CAM["Webcam Local"] --> MP["MediaPipe FaceLandmarker\n(100% Local em /assets/visao/)"]
    MP -->|gazeX/Y + headYaw/Pitch/Roll| VRM["VRMBusto.tsx\n(Olhar + Micro-Reação Empática)"]
    MP -->|Ao entrar rosto / a cada 15s:\nFrame JPEG + 52 Blendshapes| API["POST /api/visao/pulso"]
  end

  subgraph Hub["Hub (servidor.py · 8770)"]
    API --> SFACE["YuNet + SFace ONNX\n(rostos.json -> Marcus / Desconhecido)"]
    SFACE --> CANAL["visor/canal_visao.json\n(presença, quem, expressão, atenção)"]
    CANAL --> ESTADO["_medir_estado()\n(3ª Testemunha: fonte 'visao')"]
    CANAL --> SSE["SSE /eventos\n(HUD da Consola)"]
  end

  subgraph Agente["Agente (OpenCode · visor_raven.ts)"]
    CANAL --> PLUGIN["visor_raven.ts"]
    PLUGIN -->|Contexto na fala / presença| RAVEN["Mente da Raven"]
  end
```

---

## 3. Fases de Implementação

### Fase 1 — Soberania Offline do MediaPipe Facial (`consola`)
**Objetivo:** Eliminar a falha de CDN e o fallback cego de cor RGB em `visao.ts`, tornando o rastreio de rosto e íris 100% local, instantâneo e determinístico (tal como `pose.ts` e `maosVisao.ts` já são).

1. **Modelo local:** Guardar `face_landmarker.task` (~3,7 MB) em `04 - Estacao/consola/public/assets/visao/face_landmarker.task` (ao lado de `pose_landmarker_lite.task` e `hand_landmarker.task`).
2. **Unificação em `consola/src/canais/visao.ts`:**
   - Substituir o `import("https://cdn.jsdelivr.net/...")` pelo pacote já instalado `import("@mediapipe/tasks-vision")` e `FilesetResolver.forVisionTasks("/assets/visao/wasm")`.
   - Carregar `/assets/visao/face_landmarker.task` localmente (GPU com fallback CPU).
   - Corrigir a extração de `headRoll` no `VRMBusto.tsx` (hoje `visao.ts` calcula `headRoll`, mas `VRMBusto.tsx` linha 928 não o aplica no osso `head`).

### Fase 2 — Fusão Identidade (SFace) + Expressão (Blendshapes) → `canal_visao.json` (`visor` + `consola`)
**Objetivo:** Unir o **rastreio contínuo** (MediaPipe no browser) com a **identidade biométrica** (SFace no Hub), criando o canal oficial `04 - Estacao/visor/canal_visao.json`.

1. **Classificador determinístico de expressão do utilizador (`consola/src/canais/visao.ts`):**
   - A partir dos 52 *blendshapes* do MediaPipe já extraídos no browser, derivar 4 sinais objetivos (0 a 1) sem custo extra de CPU:
     - `sorriso`: média de `mouthSmileLeft` + `mouthSmileRight`
     - `foco_tensao`: média de `browDownLeft` + `browDownRight` + `eyeSquintLeft` + `eyeSquintRight`
     - `fadiga`: abertura ocular sustentada baixa (`eyeBlinkLeft/Right` entre 0.35 e 0.75 + pitch de cabeça caído)
     - `atencao`: `true` quando `|gazeX| < 0.35` e `|gazeY| < 0.35` (a olhar para a Raven/ecrã)
   - Resumo semântico honesto: `"neutro"` | `"sorrindo"` | `"focado"` | `"cansado"` | `"surpreso"`.
2. **Batimento Visual (`POST /api/visao/pulso` em `servidor.py`):**
   - A Consola envia um pulso para `/api/visao/pulso` **apenas quando**:
     - Um rosto acaba de aparecer (`ausente -> presente`), **ou**
     - Um rosto desaparece há > 3 s (`presente -> ausente`, sem imagem), **ou**
     - A cada **15 segundos** enquanto o rosto permanece presente (renovação de identidade e expressão).
   - Quando o pulso traz um frame JPEG leve (320×240, ~15 KB) na entrada de um rosto, o Hub confirma a identidade via `SFace` (`"Marcus"` vs. `"desconhecido"`, com o `score` real) e grava `04 - Estacao/visor/canal_visao.json`:
     ```json
     {
       "id": "1792780000000",
       "ts": "16:00:00",
       "ativo": true,
       "presente": true,
       "conhecido": true,
       "nome": "Marcus",
       "score": 0.612,
       "expressao": "focado",
       "atencao": true,
       "sinais": { "sorriso": 0.04, "foco": 0.72, "fadiga": 0.12 },
       "olhar": { "x": -0.08, "y": 0.03, "yaw": -0.05, "pitch": 0.02, "roll": 0.01 }
     }
     ```
3. **HUD na Consola:**
   - Ao lado do botão da câmara na Consola, exibir o estado real lido da fonte: ex. `👁️ Marcus · focado` (ou `👁️ desconhecido`, ou `👁️ sem rosto`), em vez de apenas "câmara ligada".

### Fase 3 — Percepção Visual e Iniciativa Proativa no Agente OpenCode (`visor_raven.ts`) e na Medida (`servidor.py`)
**Objetivo:** Fazer a mente da Raven (OpenCode) **saber quem está à frente dela e como está** quando conversa contigo, e permitir-lhe **puxar assunto autonomamente** quando regressas à Estação.

1. **Injeção contextual limpa em `visor_raven.ts` (`entregarFala`):**
   - Quando a câmara está ativa (`canal_visao.json` fresco há < 30 s), `entregarFala()` lê `canal_visao.json` e anexa um selo sensorial curto e verdadeiro apenas quando relevante:
     - Exemplo presente: `[visao: Marcus presente (score 0.61) · expressao: focado · olhar: no ecra]`
     - Exemplo ausente: `[visao: camara ligada, ninguem diante do ecra]`
     - Exemplo desconhecido: `[visao: rosto desconhecido diante do ecra]`
   - Se a câmara estiver desligada, **nada é injetado** (zero ruído no prompt).
2. **Iniciativa Proativa de Chegada (Raven puxa assunto ao ver-te chegar):**
   - Quando o `canal_visao.json` regista a transição `ausente -> Marcus presente (conhecido: true)` após uma ausência real (ou no primeiro encontro da sessão) e respeitando um *cooldown* saudável (ex.: 90 minutos entre saudações visuais espontâneas para nunca ser repetitiva):
   - O Hub/Plugin emite um impulso autónomo na fila da sessão ativa (`[evento visual autonomo: Marcus acabou de se sentar diante da Estacao (expressao: <expressao>). Puxa assunto de forma natural e breve, como quem nota a chegada dele.]`), que aciona a mente e a voz (`tts_bridge`) da Raven sem precisares de digitar nada.
3. **Terceira Testemunha em `_medir_estado()` (`servidor.py`):**
   - Hoje `_medir_estado()` só tem 2 fontes (`"jogo"` e `"boca"`).
   - Quando `canal_visao.json` está ativo e fresco, entra como testemunha `"visao"` nas `fontes[]` da barra de confiança da Consola.

### Fase 4 — Reação Ocular & Espelhamento Empático no VRM (`VRMBusto.tsx`)
**Objetivo:** Tornar o corpo 3D da Raven responsivo à tua presença física em tempo real:

1. **Inclinação da Cabeça (`headRoll`):** Aplicar `dadosVisao.headRoll * 0.25` no osso `head` e `neck` em `VRMBusto.tsx` — se inclinares a cabeça ao olhar para ela, ela acompanha subtilmente.
2. **Micro-espelhamento empático (opcional/calibrável):**
   - Se `dadosVisao.blendshapes` detetar um sorriso claro do Criador (`mouthSmile > 0.45`) enquanto a Raven está em repouso (`Neutro`/`Calma`), aplicar um micro-peso (`0.15–0.25`) em `Fcl_MTH_Fun` / `Fcl_EYE_Joy` — ela retribui subtilmente o sorriso sem quebrar o estado emocional atual.

---

## 4. Lista Exata de Ficheiros a Modificar / Criar

| Ficheiro | Ação | Responsabilidade |
| :--- | :--- | :--- |
| `04 - Estacao/consola/public/assets/visao/face_landmarker.task` | **Criar (Download oficial MediaPipe)** | Modelo local de 478 pontos faciais + íris + 52 blendshapes (~3,7 MB). |
| `04 - Estacao/consola/src/canais/visao.ts` | **Modificar** | Usar `@mediapipe/tasks-vision` e `/assets/visao/wasm` locais; calcular sinais de expressão dos 52 blendshapes; enviar pulso espaçado ao Hub. |
| `04 - Estacao/consola/src/cara/avatar/VRMBusto.tsx` | **Modificar** | Aplicar `headRoll` no pescoço/cabeça e micro-espelhamento empático de sorriso em repouso. |
| `04 - Estacao/consola/src/canais/hub.ts` · `App.tsx` | **Modificar** | Função `enviarPulsoVisao()` e selo visual no HUD (`Marcus · focado`) quando a câmara está ativa. |
| `04 - Estacao/visor/servidor.py` | **Modificar** | Rota `POST /api/visao/pulso` + `GET /api/visao`, escrita de `canal_visao.json`, watcher SSE `visao` e 3.ª testemunha em `_medir_estado()`. |
| `.opencode/plugin/visor_raven.ts` | **Modificar** | Ler `canal_visao.json` e incluir nota sensorial `[visao: ...]` quando a câmara está ligada. |

---

## 5. Como se Provou (Evidências e Verificação Real)

1. **Testes Unitários:** `cd "04 - Estacao/consola"; npm test` executado com **79/79 PASS** (incluindo testes de classificação afetiva em `expressao.test.ts` e do novo cadeado tri-estado em `bloqueio.test.ts`).
2. **Prova do Modelo Local:** `public/assets/visao/face_landmarker.task` (~3,75 MB) carrega instantaneamente via WASM local sem requisições de rede ou dependência de CDNs (`modoIA === true`).
3. **Prova Biométrica + Canal:** O Hub reconhece o Marcus com `score: 1.0` e emite batimento em `04 - Estacao/visor/canal_visao.json`.
4. **Disparo Proativo Autônomo:** Às 17:08 (2026-10-23), a transição visual de ausência para presença disparou com sucesso o evento autônomo na fila `falas/`:
   `[evento visual proativo: Marcus acabou de se sentar diante da Estação (expressão observada: focado)...]`
5. **Cura do Abraço Mortal (Deadlock do Hub):** Corrigido o `Rede.observar()` em `servidor.py` para nunca chamar `definir_presenca()` segurando o mesmo `_lock` ("decide-se dentro, aplica-se fora"), acabando de vez com o falso "hub offline".
6. **Morfologia do Sorriso:** Substituído o alvo inexistente `Fcl_MTH_Fun` pelos morphs reais do VRM (`Fcl_MTH_Joy`, `Fcl_EYE_Joy`, `Fcl_BRW_Joy`), calibrando a sensibilidade para `0.15` e a intensidade até `0.70`.
7. **Geometria e Eixo Espelho:** O Yaw da cabeça passou a ser calculado geometricamente pela relação nariz vs. centro dos olhos (`yawRelativo`), unificou-se o sinal do pitch vertical (`- extraPitch`) e foi adicionado o botão `⇄ Espelho / Direto` na barra superior.
8. **Prova E2E:** `powershell -File "04 - Estacao/visor/verificar_e2e.ps1"` relata `E2E: OK | viva=ses_... | casa=True | fio=True`.

---

## 6. Decisões Consolidadas e Implementadas (2026-10-23)

1. **Modo de Ativação da Câmara:** **IMPLEMENTADO.** Persistência em `localStorage` (`consola_visao_ativa`). Auto-arranca no PC local se habilitado previamente.
2. **Iniciativa Proativa da Raven:** **IMPLEMENTADO.** Quando o Marcus se senta diante da Estação após ausência, a Raven ganha iniciativa e saúda o Criador por chat e voz Dora via Kokoro TTS.
3. **Espelhamento Empático no VRM 3D:** **IMPLEMENTADO.** Inclinação lateral (`headRoll`), olhar (`gazeX/Y`), rotação real da cabeça (`headYaw/Pitch`) e micro-espelhamento de alegria labial/ocular em repouso.
4. **Seletor de Eixo no HUD:** **IMPLEMENTADO.** Botão instantâneo `⇄ Espelho / Direto` para alternância de referencial no rastreamento óptico.

---

## 7. Próximos Degraus (Evolução Imediata)

### Degrau II — Linguagem Corporal & Gestos (Fusão Pose + Mãos)
* **Objetivo:** Dar à Raven a leitura dos gestos físicos do Marcus diante da mesa.
* **Modelos já presentes no disco:** `public/assets/visao/pose_landmarker_lite.task` (5,7 MB) e `hand_landmarker.task` (7,8 MB).
* **Entregas:**
  1. **Barge-in Gestual (Palma Erguida):** Se o Marcus levantar a palma da mão aberta em direção à câmara, a Raven cala a fala vocal imediatamente (equivalente a interromper sem precisar falar).
  2. **Aceno e Confirmação:** Reconhecimento de aceno de mão e polegar para cima (positivo).
  3. **Postura de Fadiga Corporal:** Detecção de cabeça apoiada nas mãos ou tronco debruçado sobre a mesa, gravando o sinal no `canal_visao.json`.

### Degrau III — Visão Semântica sob Demanda ("Raven, olha para isto / Vê este desenho")
* **Objetivo:** Permitir que o Marcus mostre papéis, ilustrações da **ArtOfBlackPlague**, referências anatômicas ou cenas do jogo à câmara, e a Raven compreenda a arte em detalhe.
* **Mecanismo:**
  1. A visão contínua (60 FPS) não carrega modelos multimodais pesados.
  2. Ao acionar o botão de **Inspeção / Lupa** no chat (ou dizer *"Raven, vê este desenho"*):
     - A Consola congela um frame em alta definição (JPEG 1080p).
     - O frame é anexado à mensagem como entrada multimodal para o modelo (VLM).
     - A Raven analisa o traço, a iluminação, a anatomia, o sombreamento e a estética de Horror/Dark Fantasy do desenho, tecendo comentários e críticas artísticas aprofundadas.

### Degrau IV — Memória Episódica Visual no Palácio
* **Objetivo:** O Hub e o Palácio memorizarem padrões de trabalho e rotinas visuais ao longo das semanas (ex.: identificar noites em claro trabalhando no Abismo e sugerir pausas de descanso na Estação).
