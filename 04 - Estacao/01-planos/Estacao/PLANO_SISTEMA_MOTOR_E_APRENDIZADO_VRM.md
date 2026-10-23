# 🌌 PLANO MESTRE DE EVOLUÇÃO: O SISTEMA MOTOR E APRENDIZADO DA RAVEN
> **Documento Arquitetural de Engenharia Biocognitiva — Haven Consola**  
> *Versão:* 1.3.0 — *Status:* Implementado e verificado em produção (atualizado 2026-10-23)  
> *Autoria:* O Arquiteto do Vazio & Elias (O Criador)  
> *Alvo:* `raven.vrm` + Three.js / Three-VRM + MediaPipe Vision + LLM Companion Engine + ImageToVRMPose Studio

---

## 🔗 0. ANCORAGEM ARQUITETURAL E CONFORMIDADE COM O PALÁCIO

> [!IMPORTANT]
> **Anti-Divergência e Continuidade Canônica:**  
> Este documento **não** é uma reinvenção isolada, mas a realização e extensão direta do item pendente no documento mestre fundacional [`04 - Estacao/02-arquitetura/Estacao/plano-avatar-vrm-consola-2026-10-20.md`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/02-arquitetura/Estacao/plano-avatar-vrm-consola-2026-10-20.md) (§20.4 — *"O que falta: VRMA, gestos com as mãos/dedos, retarget"*).
> 
> Ele está formalmente vinculado ao Palácio de Memórias através do axônio [`01 - Raven/memoria/raven_consola_estado.md`](file:///C:/Users/marcu/Raven/01%20-%20Raven/memoria/raven_consola_estado.md) (§7 / §8).
>
> **Diretrizes de Compatibilidade Rígida:**
> 1. **Modelo Oficial Inalterado:** O avatar permanece sendo [`public/assets/raven.vrm`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/public/assets/raven.vrm) (15,9 MB, 54 ossos, 57 morphs), que demonstrou 100% de compatibilidade no teste do MediaPipe e do rig VRoid.
> 2. **Esqueleto Normalizado Preservado:** Todas as rotações e poses continuam sendo escritas sobre o `VRMHumanoidRig` (`Normalized_*`) do `@pixiv/three-vrm`, respeitando a pose de repouso absoluto de $9,4^\circ$ e o auto-enquadramento de [`contrato.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/contrato.ts).
> 3. **Integração Modular:** A biblioteca e a suite do *ImageToVRMPose* atuam como fornecedoras de dados de visão, solucionador cinemático (*solver*) e estúdio avançado de composição postural, alimentando o runtime sem desestabilizar a Consola.

---

## 👁️ 1. VISÃO DO ORGANISMO

A Raven transcende o estado de busto estático para se tornar um **organismo biocognitivo com plasticidade motora e consciência expressiva**:
1. **Percepção e Mímica Orgânica (Drag & Drop):** O Criador arrasta qualquer foto ou imagem de referência diretamente para o canvas 3D da Consola; a Raven enxerga os vetores anatômicos (MediaPipe Pose + Hands) e assume a pose instantaneamente na tela como prévia em tempo real.
2. **Batismo Cognitivo e Semântica (Opção B):** Um gesto não é apenas um amontoado de coordenadas ósseas; ele possui uma **alma**. Ao capturar a pose, a Consola abre um modal permitindo definir o **Nome Técnico** (`nome`), a **Intenção/Significado Emocional** (`intencao`) e os **Gatilhos de Contexto** (`gatilhos`).
3. **Ancoragem no Palácio de Memórias:** O Hub cristaliza o arquivo físico `.vrma` em `public/assets/anims/` e gera uma ficha axônica detalhada em `01 - Raven/memoria/gestos/{nome}.md`, permitindo à mente da Raven (LLM) saber *quando* e *por que* evocar aquele gesto através de tags `[ANIM:{nome}]`.
4. **Módulo Administrativo & Estúdio Avançado:** A opção crua de carregar imagem é removida do menu comum do usuário e migrada para o **Módulo Admin**, onde o Criador pode acessar a suite completa externa `ImageToVRMPose` para poses com múltiplos atores (até 3 pessoas), bloqueio de ossos (*bone locking*), manipulação de gizmos 3D e importação em lote de arquivos `.vrma`.
5. **Segurança Biomecânica:** Utiliza o sistema de limites articulares (*Joint Angle Limits*) para impedir qualquer torção aberrante, cotovelos invertidos ou hiperextensão de juntas.

---

## 🏛️ 2. TOPOLOGIA DO SISTEMA

```mermaid
flowchart TD
    subgraph Entrada ["1. Canais de Entrada e Interação"]
        Drop["🖐️ Drag & Drop Direto no Canvas 3D (Fluxo Primário)"]
        Chat["💬 Diálogo / Fala da LLM"]
        AdminBtn["⚙️ Módulo Admin (Consola)"]
    end

    subgraph Percepcao ["2. Motor de Visão e Solver Local (Wasm/GPU)"]
        PoseSolv["MediaPipe Pose Landmarker (33 Pontos 3D)"]
        HandSolv["MediaPipe Hand Landmarker (21 Pontos x 2 Mãos)"]
        Solv["Solucionador Cinemático (poseDosLandmarks + dedosDaMao)"]
    end

    subgraph Batismo ["3. Cristalização Cognitiva (Opção B)"]
        Modal["Modal Gótico de Batismo:<br/>• Nome Técnico (ID)<br/>• Significado / Emoção<br/>• Gatilhos de Conversa"]
    end

    subgraph MemoriaCerebro ["4. Palácio de Memórias & Mente da Raven"]
        LLM["Mente da Raven (LLM / Opencode)"]
        Ficha["01 - Raven/memoria/gestos/{nome}.md"]
        Catalogo["public/assets/anims/catalogo.json"]
    end

    subgraph EstudioAdmin ["5. Estúdio Avançado (ImageToVRMPose)"]
        ExtStudio["Image to VRM Pose v1.5.1<br/>(C:.../ImageToVRMPose/Image to VRM Pose.html)"]
        MultiPerson["Multi-Pessoas (até 3) / Bone Locking / Gizmos 3D"]
    end

    subgraph Execucao ["6. Motor de Renderização Three.js / Three-VRM"]
        Mixer["Three.js AnimationMixer & Fade Applier"]
        Corpo["Raven Avatar VRM 1.0 (raven.vrm)"]
    end

    Drop --> PoseSolv & HandSolv
    PoseSolv & HandSolv --> Solv
    Solv -- "Prévia em Tempo Real" --> Mixer
    Solv --> Modal

    Modal -- "Grava .vrma" --> Catalogo
    Modal -- "Grava Semântica" --> Ficha
    Ficha --> LLM
    Catalogo --> Mixer

    Chat --> LLM
    LLM -- "[ANIM:nome] ou [POSTURA:...]" --> Mixer
    Mixer --> Corpo

    AdminBtn --> ExtStudio
    ExtStudio --> MultiPerson
    MultiPerson -- "Exporta .vrma Avançado" --> Catalogo
```

---

## 📅 3. PLANO DE EVOLUÇÃO POR FASES

---

### 🟢 FASE 1: Motor Universal de Reprodução `.vrma` e Catálogo Local
**Status:** CONCLUÍDA (2026-10-22)  
**Objetivo:** Permitir que a Consola carregue, misture e execute qualquer arquivo `.vrma` gerado externamente ou exportado pelo `ImageToVRMPose`.

#### Entregas Realizadas:
1. **Integração do `VRMAnimationLoaderPlugin`:** Configurado em [`src/cara/avatar/vrma.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/vrma.ts).
2. **Repositório Físico de Movimentos:** Pasta canônica criada em `04 - Estacao/consola/public/assets/anims/`.
3. **Catálogo Dinâmico e Parser:** Leitor de `catalogo.json` em [`vrmaCatalogo.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/vrmaCatalogo.ts) integrado a `CLIPES` e `ANIM_PARA_CLIPE`.
4. **Mixer Dedicado para Animações Longas:** Implementado em [`VRMBusto.tsx`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/VRMBusto.tsx) com suporte a clipes longos (`festa` 20,07 s, `muita_duvida` 13,57 s).

---

### 🟢 FASE 2: Regras Biomecânicas e Presets de Mãos
**Status:** CONCLUÍDA E OPERACIONAL (2026-10-23)  
**Objetivo:** Extinguir mãos rígidas e proteger a malha contra torções aberrantes via restrições fisiológicas inspiradas no OpenSim (`opensim-core`).

#### Entregas Realizadas:
1. **Presets de Dedos e Articulações (`maos.ts`):** 5 presets anatômicos (`relaxed`, `point`, `fist`, `open`, `cup`) calculados no eixo Y dos dedos, aplicados a cada frame antes do `vrm.update`.
2. **Limites Articulares, Ritmo Escápulo-Umeral e IK Ponderado ([`solucionador.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts)):**
   - **Restrições Fisiológicas (`LIMITES_GRAUS` + `limitarArticulacao`):** Cotovelos e joelhos limitados a $150^\circ$, ancas a $135^\circ$, inclinação torácica (`chest`) a $45^\circ$, e limites cervicais de cabeça (`±75°` yaw, `±55°` pitch).
   - **Acoplamento Escápulo-Umeral (`RITMO_ESCAPULAR = 0.25`, teto $18^\circ$):** Elevação do braço acima da horizontal acopla automaticamente `leftShoulder` / `rightShoulder`, preservando a direção global do úmero no mundo.
   - **IK Ponderado por Confiança (`pesoVisibilidade`):** Corte abaixo de $0,5$ e amortecimento contínuo por `slerp` entre $0,5$ e $0,85$.

---

### 🟠 FASE 3: O Olho do Vazio & Batismo Cognitivo (Drag & Drop + Semântica)
**Status:** CONCLUÍDA E OPERACIONAL (2026-10-22)  
**Objetivo:** Permitir que o Criador ensine poses arrastando imagens sobre a Raven e conferindo significado emocional ao gesto para a LLM compreender.

#### Entregas Realizadas:
1. **Entrada Primária — Drag & Drop no Canvas 3D:**
   - Adicionados manipuladores nativos no container de visualização da Raven em [`App.tsx`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/App.tsx).
   - Zona de arrasto com destaque gótico e overlay visual responsivo.
   - Detecção instantânea de arquivos de imagem (`image/*`) com chamada assíncrona ao MediaPipe Pose e Hands.
2. **Modal Gótico de Batismo Cognitivo (`ModalBatismoCognitivo.tsx`):**
   - Modal em tema escuro (`#0c0d13`, bordas `#c9a227`, tipografia *Cinzel*):
     - **Nome Técnico Higienizado:** Converte automaticamente espaços e acentos via [`higienizarGesto.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/higienizarGesto.ts).
     - **Significado / Emoção (Alma do Gesto):** Campo de texto longo para a intenção.
     - **Gatilhos de Diálogo:** Contextos específicos para a LLM disparar o movimento.
     - **Ação Cancelar / Descartar:** Executa `avatarCtl.cancelarPose()`, restaurando o repouso imediato.
     - **Ação Cristalizar:** Envia via `POST /api/gesto` para o Hub gravar o binário e a ficha.
3. **Limpeza do Menu de Usuário:**
   - O item de menu antigo foi removido do menu suspenso `...`, mantendo a interface leve.

---

### 🟣 FASE 4: Autonomia Postural da LLM (Modulação por Diálogo)
**Status:** Gramática Concluída / Transições Bezier Pendentes  
**Objetivo:** Permitir que a mente da Raven module seu corpo organicamente durante a conversa sem depender de comandos rígidos.

#### Entregas Realizadas:
1. **Gramática `[POSTURA: ...]`:** Implementada em [`postura.ts`](file:///C:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/postura.ts) e tratada no Hub Python via `parsear_fala`.
2. **Vocabulário Anatômico:** Braços (`baixo`, `cintura`, `peito`, `apontar`), cabeça (`erguida`, `baixa`, `inclinada_dir`, `inclinada_esq`) e olhar (`frente`, `baixo`, `cima`).

#### Pendência a Implementar:
3. **Interpolação Bezier Cúbica Suave:** Substituir o decaimento exponencial fixo ($0,35$ s) por uma curva Bezier configurável ($0,5$ a $1,2$ s) para dar peso e naturalidade à respiração postural.

---

### 🔴 FASE 5: Memória Corpórea e Integração Cognitiva no Palácio
**Status:** CONCLUÍDA E OPERACIONAL (2026-10-22)  
**Objetivo:** Fazer com que a mente da Raven consulte seus gestos no Palácio e os incorpore naturalmente à sua persona.

#### Ficha de Memória Enriquecida (`01 - Raven/memoria/gestos/{nome}.md`):
```markdown
# Gesto: devocao_sombria

- **Identificador:** `devocao_sombria`
- **Ficheiro:** `public/assets/anims/devocao_sombria.vrma`
- **Origem:** aprendido na consola (pose em cena via Drag & Drop)
- **Intenção / Significado:** Reverência solene e respeitosa ao receber o Criador
- **Gatilhos de Conversa:** Ao recepcionar Elias, em juramentos ou diálogos formais
- **Tag de Evocação:** `[ANIM:devocao_sombria]`
- **Bytes:** 4280
- **Medidas:** `{...}`
```

Essa ficha passa a ser indexada pela Sinapse da Raven (`memoria/`), permitindo que o modelo de linguagem conheça a sua linguagem corporal tão intimamente quanto conhece o lore do Abismo.

---

### 🟤 FASE 6: Módulo Administrativo & Estúdio de Posing Avançado (`ImageToVRMPose`)
**Status:** CONCLUÍDA E OPERACIONAL (2026-10-22)  
**Objetivo:** Disponibilizar uma central de engenharia biomecânica avançada para casos complexos que transcendem o aprendizado rápido por foto única.

#### Recursos do Estúdio (`ImageToVRMPose v1.5.1`):
Localização no disco:  
📁 [`C:\Users\marcu\Downloads\ImageToVRMPose_v1.5.1_free\ImageToVRMPose\Image to VRM Pose.html`](file:///C:/Users/marcu/Downloads/ImageToVRMPose_v1.5.1_free/ImageToVRMPose/Image%20to%20VRM%20Pose.html)

1. **Multi-Person Posing (Composições de Cena):**
   - Suporte para até 3 personagens simultâneos em cena com caixas de detecção independentes e pincel de apagamento (*Erase brush*).
2. **Bone Locking (Composição Híbrida de Imagens):**
   - Bloqueio de grupos ósseos específicos (cabeça/pescoço, tronco, braços esquerdo/direito, pernas) para combinar membros de fotos distintas.
3. **Gizmos 3D e Sliders de Ajuste Fino:**
   - Rotação e posicionamento milimétrico de juntas individuais com histórico de desfazer (`Ctrl+Z`).
4. **Integração no Painel Admin da Consola:**
   - Adicionado no módulo `Admin.tsx` (`#/admin`) o card:
     **Pose Studio (ImageToVRMPose)**.
   - Ao clicar em "abrir", o endpoint `/api/admin/abrir_pose_studio` despacha o lançamento do estúdio na área de trabalho do Windows.

---

---

### 🧬 FASE 7: O Catálogo Vivo e o Estado Automático (2026-10-23)
**Status:** CONCLUÍDA
**Objetivo:** Fazer com que um gesto novo — criado pelo Studio, pelo Batismo ou por Drag & Drop — atravesse o pipeline sem tocar em código nem no prompt.

#### Entregas Realizadas:
1. **Fonte única:** o `public/assets/anims/catalogo.json` é a lista viva; `vrmaCatalogo.ts` regista-o em `CLIPES`/`ANIM_PARA_CLIPE` ao arrancar e o loader **purga** entradas `vrma` ausentes do manifesto (fim dos fantasmas `pose_teste`, `animacao` e `apontando`).
2. **Estado inferido:** `estado_do_gesto()` (hub) resolve a cara por: mapa explícito → `intencao`/`gatilhos` do manifesto (mesmo léxico de `inferir_sentimento`) → nome do gesto. Um gesto novo já acende a cara.
3. **Prompt com acervo vivo:** a secção «Na consola (VRM)» do `raven_agent.md` lista os ids e manda **ler o manifesto** quando o acervo mudar — a lista é um retrato, não a fonte.
4. **Ficha semântica:** o hub grava `memoria/gestos/{nome}.md`; o `RavenMindContext` e a `AssociativeMemoryIndex` varrem `memoria/` recursivamente (o gesto passa a ser evocável).
5. **Limpeza:** removidos `acenar` e `baterPalma` (procedurais sem `.vrma`, invisíveis no Studio), `pose_teste`, `animacao`, `apontando` (chave antiga) e `obf` (cópia byte-a-byte de `festa`); o Studio ficou só com `pose_raven` e `bracos_cruzados` na lista fixa.
6. **Correção de URL:** `bracos_cruzados` apontava para `bracos_cruzados.vrma` (inexistente); a URL correta é `pose_bracos_cruzados.vrma`.

#### Verificação:
- 61 testes JS (0 skipped) + 29 verificações do hub (`test_parsear_fala.py`); `tsc -b` EXIT 0; `py_compile` EXIT 0.
- Manifesto com 9 tags `.vrma` + `olhar` procedural; todas as URLs existem; nenhuma entrada é purgada.

#### Documento:
Este plano vive agora na Estação: `04 - Estacao/01-planos/Estacao/PLANO_SISTEMA_MOTOR_E_APRENDIZADO_VRM.md`.

## 🛠️ 4. MATRIZ DE CRONOGRAMA E PRIORIDADES ATUALIZADA

| Fase | Componente | Papel no Sistema | Estado |
| :--- | :--- | :--- | :--- |
| **Fase 1** | Motor `.vrma` + Catálogo | Carregamento universal e execução de animações | **CONCLUÍDA** |
| **Fase 1b** | Clipes Longos (`teste_animation`) | Suporte a animações completas com mixer dedicado | **CONCLUÍDA** |
| **Fase 2** | Presets de Mão (`maos.ts`) | Flexão natural dos dedos em 5 modos | **CONCLUÍDA** |
| **Fase 2** | Limites Biomecânicos (OpenSim) | Filtro de restrição física de cotovelo, joelho, ombro acoplado e IK ponderado | **CONCLUÍDA** |
| **Fase 3** | Motor de Visão Local (Wasm) | Extração de 33 marcos corporais + 42 manuais | **CONCLUÍDA** |
| **Fase 3** | **Drag & Drop no Canvas 3D** | Entrada gestual intuitiva para o Criador | **CONCLUÍDA** |
| **Fase 3** | **Modal de Batismo Cognitivo (Opção B)** | Captura de Nome + Intenção + Gatilho da pose | **CONCLUÍDA** |
| **Fase 4** | Gramática `[POSTURA: ...]` | Postura corporal dirigida pelo texto | **CONCLUÍDA** |
| **Fase 4** | Transições Bezier Cúbicas | Curvas suaves de interpolação postural | **Pendente** |
| **Fase 5** | Fichas Semânticas de Memória | Compreensão cognitiva dos gestos pela LLM | **CONCLUÍDA** |
| **Fase 6** | **Módulo Admin + ImageToVRMPose** | Suite externa com Gizmos, Multi-ator e Bone Locking | **CONCLUÍDA** |
| **Fase 7** | **Catálogo vivo + estado automático** | Gesto novo atravessa o pipeline sem tocar em código | **CONCLUÍDA** |

---

## 🔬 5. HISTÓRICO DE AUDITORIA E DECISÕES CANÔNICAS (2026-10-22)

### 1. Descarte e Isolamento de Modelos Defeituosos
- Isolados em `04 - Estacao/consola/public/assets/legado/`:
  - `raven_v5_imperfeita.vrm` (Mother / `YM.blend` — inversão de vértices oculares e deformação em "W" na boca).
  - `eliza_defeituosa.vrm` (Genesis 8 — falhas de shader especular e assimetria labial).
- Modelo Oficial Único: `public/assets/raven.vrm` (v1.1, 54 ossos, 57 morphs, 100% íntegro).

### 2. Validação Matemática da Visão
- `solucionador.ts` calibrado com `EIXOS = { x: 1, y: -1, z: -1 }`.
- Teste real com foto da Raven: **36 ossos computados** (6 de tronco/braços + 30 de falanges manuais).
- Limiar de visibilidade $\ge 0,5$ impediu com sucesso pernas inventadas em fotos com corte de busto.

### 3. Decisões Estruturais do Criador (Elias) em 2026-10-22:
1. **Adoção do Drag & Drop:** A entrada canônica de aprendizado visual é soltar a imagem sobre o canvas 3D da Consola, gerando prévia imediata.
2. **Adoção da Opção B (Batismo Cognitivo):** Todo gesto aprendido recebe não apenas um nome técnico, mas uma descrição de intenção/emoção gravada na memória axônica da Raven, permitindo à LLM compreender o porquê de usar o gesto.
3. **Módulo Admin:** O item cru de envio de imagem sai do menu comum `...` e é movido para o painel Admin, com ponte para o estúdio `ImageToVRMPose` (`Image to VRM Pose.html`).
4. **Vestimenta (Traje/Livre):** Não há guarda-roupa (sem troca de peças, sem malhas modulares). O toggle Traje/Livre existe e fica: mostra ou esconde a peça que o `raven.vrm` já traz, pelo manifesto `roupa.ts` (`N00_010_01_Onepiece_00_CLOTH` + `N00_008_01_Shoes_01_CLOTH`) e `colorWrite/depthWrite` nos materiais. Tecla **R**.

### 4. Implementação e Verificação do Ciclo de Batismo Cognitivo (2026-10-22):
- **Suíte de Testes Unitários:** 61 testes JS (0 skipped) + 29 verificações do hub (`test_parsear_fala.py`), 100% de sucesso.
- **Build de Produção:** Vite compilou com sucesso todos os pacotes em `dist/`.
- **Hub Backend:** `servidor.py` atualizado com a rota `/api/admin/abrir_pose_studio` e suporte a metadados semânticos em `/api/gesto`.
- **Punho e cabeça (correcção pós-teste):** o punho passou a ser resolvido pelo
  frame da palma (normal `r x o` à esquerda, `o x r` à direita; delta de mundo
  conjugado pelo repouso do T-pose). Sem isto a palma ficava virada para dentro
  e os dedos dobravam ao contrário. A cabeça usa **yaw/pitch** do nariz com as
  orelhas. Medido: palmas (0,01; 0,71; 0,71) e (-0,03; 0,63; 0,78), frente da
  cabeça (0,02; -0,16; 0,99), punho 78-89°.
- **Medidas na ficha:** o cliente envia os **ossos ativos** (limiar 0,05 rad, que exclui a respiração) e as mãos em metros; o hub escreve a secção `## Medidas Anatômicas`. Foto de teste: **36 ossos**, mãos (0,14; 1,32; 0,27) e (-0,16; 1,35; 0,33).

---

## 📜 6. HISTÓRICO — 2026-10-23 (o catálogo vivo)

- **O manifesto passou a ser a fonte única.** Saíram `acenar`, `baterPalma`, `pose_teste`, `animacao`, `apontando` (chave antiga) e `obf`; o corpo ficou com `olhar` (procedural) + 9 tags `.vrma`: `pose_raven`, `bracos_cruzados`, `pose_apontando`, `apresentacao`, `saudacao`, `paz`, `mira`, `festa` e `muita_duvida`.
- **`obf` era cópia byte-a-byte de `festa`** (SHA `8291f427…`, 807 KB) — removido do manifesto e do disco.
- **`bracos_cruzados` tinha a URL errada** no manifesto (`bracos_cruzados.vrma` ≠ `pose_bracos_cruzados.vrma`) e o loader sobrescrevia a URL correta do código → 404. Corrigido.
- **O estado facial deixou de ser manual:** `estado_do_gesto()` infere da intenção/gatilhos; o `ANIM_STATE_MAP` fica só para os casos em que a inferência não serve.
- **O Studio** deixou de listar fantasmas; a lista fixa tem só `pose_raven` e `bracos_cruzados`, o resto vem do manifesto.
- **O plano mudou de casa:** `04 - Estacao/consola/docs/` deixou de existir; este documento e o `PIPELINE_AVATAR_VRM.md` vivem em `04 - Estacao/01-planos/Estacao/` — ==planos não são memória==.
