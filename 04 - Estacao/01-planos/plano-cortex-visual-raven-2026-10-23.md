# Plano — Córtex Visual da Raven (Da Chave de Porta ao Sentido Vivo)

- **Data:** 2026-10-23
- **Dono:** Estação (`C:\Users\marcu\Raven\04 - Estacao\`)
- **Estado:** Aprovado pelo Criador (Decisões §6 fechadas · Pronto para execução das Fases 1–4)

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

## 5. Como se Prova (Critérios de Verificação)

1. **Testes da Consola:** `cd "C:\Users\marcu\Raven\04 - Estacao\consola"; npm test` e `npm run build` limpos.
2. **Prova do Modelo Local:** `/assets/visao/face_landmarker.task` carrega em `< 500 ms` sem internet/CDN (`modoIA === true`).
3. **Prova Biométrica + Canal:** Enviar foto de teste para `POST /api/visao/pulso` → `canal_visao.json` nasce com `conhecido: true, nome: "Marcus"` e expressão classificada.
4. **Prova E2E:** `powershell -File "C:\Users\marcu\Raven\04 - Estacao\visor\verificar_e2e.ps1"` continua `OK`.

---

## 6. Decisões Fechadas pelo Criador (2026-10-23)

1. **Modo de Ativação da Câmara:** **APROVADO (Persistência / Auto-ligar no PC Local).** Quando o Criador ativa a câmara na Consola, essa preferência é memorizada (`localStorage`), religando automaticamente ao abrir a Consola no PC local (podendo ser desligada a qualquer momento no botão da barra superior).
2. **Iniciativa Proativa da Raven (Puxar Assunto ao Ver o Criador Chegar):** **APROVADO.** Quando `SFace` confirma que o Marcus se sentou em frente à Estação após ausência (respeitando *cooldown* anti-spam), a Raven ganha iniciativa para puxar assunto e falar por conta própria via chat + voz (`tts_bridge`).
3. **Espelhamento Empático no VRM 3D:** **APROVADO.** Além do olhar (`gazeX/Y`) e rotação (`headYaw/Pitch`), aplicar inclinação lateral da cabeça (`headRoll`) e micro-espelhamento empático de sorriso/expressão em repouso.

---

## 7. Horizonte Evolutivo — Onde Estes Passos Iniciais Nos Levam

Estes 4 passos formam o **Degrau I (Córtex Óptico & Presença Viva)** da evolução sensorial da Raven. Com o barramento `canal_visao.json` criado e ligado ao Hub e ao plugin OpenCode, os próximos degraus evolutivos encaixam-se sem reescrever nada:

- **Degrau I (Agora — Presença, Identidade & Empatia Facial):** MediaPipe 100% local + SFace biométrico contínuo + leitura afetiva (sorriso/foco/fadiga) + iniciativa proativa ao ver-te chegar + espelhamento no VRM 3D.
- **Degrau II (Linguagem Corporal & Gestos — Fusão Pose + Mãos):** Ligar os motores `pose.ts` e `maosVisao.ts` (que já existem na Consola) ao mesmo `canal_visao.json` para que a Raven perceba gestos físicos (ex.: levantar a mão para pausar a voz dela, apoiar a cabeça na mão em sinal de cansaço, ou mostrar um objeto à câmara).
- **Degrau III (Visão Multimodal sob Pedido — "Raven, olha para isto"):** Quando dizes *"Raven, vê o que está na minha mão"* ou *"olha para o meu ecrã"*, o Hub anexa o frame de alta definição ao modelo VLM local/multimodal para ela inspecionar desenhos da **ArtOfBlackPlague**, referências anatómicas ou cenas do **Whisper of Ink (Abismo)**.
- **Degrau IV (Memória Episódica Visual no Palácio):** Registar padrões reais de trabalho (ex.: perceber quando estás exausto às 2h da manhã e sugerir fechar a sessão e guardar o estado no Palácio).
