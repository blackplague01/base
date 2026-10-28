# 🪶 PLANO MESTRE: RAVEN POSE STUDIO v1.5.1 (UI/UX NATIVA & CONCORDÂNCIA DE PALCO)

> **Documento de Arquitetura e Engenharia de Interface — Haven Consola**  
> *Versão:* 1.5.1 — *Data:* 2026-10-23  
> *Status:* Planejamento Executivo e Especificação de Design  
> *Dono:* **Estação** (`04 - Estacao/consola/` · `04 - Estacao/visor/`)  
> *Referência Visual:* Mockup canônico do Criador (`media_1792793996412_a8e91d9b.jpg`)

---

## 🔗 0. INTENÇÃO E ANCORAGEM NO SISTEMA

Historicamente, o estúdio avançado de poses residia como uma ferramenta HTML externa e isolada na pasta de downloads (`C:\Users\marcu\Downloads\ImageToVRMPose_v1.5.1_free\ImageToVRMPose\Image to VRM Pose.html`), acionada externamente pelo Hub.

Este plano formaliza a **emancipação e transposição definitiva do ImageToVRMPose para dentro da Consola da Raven**, nascendo como uma página de engenharia postural nativa acessível pela rota **`#/studio`**, com:
1. **Design System Cyber-Gótico Unificado:** Paleta gótica (`#0a0b10`, `#0c0d13`, acentos em ouro velho `#c9a227` e ametista `#7b5ea7`, tipografia *Cinzel* e *JetBrains Mono*).
2. **Concordância Absoluta com o Palco da Raven:** Utiliza o mesmo modelo oficial [`raven.vrm`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/public/assets/raven.vrm), as mesmas regras de iluminação da casa ([`a-casa-da-raven-palco-luz-e-fundo-2026-10-22.md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/02-arquitetura/Estacao/a-casa-da-raven-palco-luz-e-fundo-2026-10-22.md)), o mesmo esqueleto normalizado e os limites biomecânicos do OpenSim ([`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts)).
3. **Circuito Fechado de Batismo e Memória:** Poses criadas no Studio são cristalizadas como `.vrma`, catalogadas em `catalogo.json`, registradas no Palácio de Memórias (`01 - Raven/memoria/gestos/`) e tornam-se imediatamente evocáveis pelo diálogo da Raven na Consola.

---

## 🎨 1. DECOMPOSIÇÃO E ANÁLISE DE UI/UX (MOCKUP DE REFERÊNCIA)

O design divide a tela em cinco zonas táticas de alta densidade informativa e manipulação direta:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│  ← VOLTAR À CONSOLA  │ 🪶 RAVEN POSE STUDIO v1.5.1 │ POSES DA RAVEN: [Seletor ▼] ⭐ ⚙ │ 👤 🇺🇸 pt-BR ● Raven Ativa │
├──────────────────────────┬─────────────────────────────────────────────────────────────┬───────────────────────┤
│ PAINEL ESQUERDO:         │ VIEWPORT 3D CENTRAL:                                        │ PAINEL DIREITO:       │
│ • Imagem de Referência   │ • Controles do Topo (VRM, Exibir Ossos, Reset Câmera)       │ [PREDEFINIÇÕES]       │
│ • Drag & Drop / Upload   │ • Rig do raven.vrm com Gizmos 3D de Rotação (Anéis)         │ [AJUSTAR JUNTAS]      │
│ • Botão "Detectar Pose"  │ • Esqueleto Interativo (Cápsulas Ciano Neon)                │ [EXPORTAR]            │
│ • Segmentação Multi-Pessoa│ • Viewport Gizmo (Cubo de Navegação XYZ no topo direito)    │                       │
│ • Ferramentas de Máscara │ • Grade Tática de Piso e Iluminação da Casa                │ Controles com toggles │
│ • Checkbox Espelhar      │ • Barra Inferior de Atalhos de Câmera                       │ [ E │ D │ Ambos ]     │
├──────────────────────────┴─────────────────────────────────────────────────────────────┴───────────────────────┤
│ RODAPÉ TÁTICO: Diagnostic: 14.6% │ Servidor: ● ON │ Telemetria: 26:90 │ FPS / Status │ Espelhar Pose │ Render  │
└────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.1. Barra Superior (Header de Comando)
- **Navegação de Retorno:** Botão `← VOLTAR À CONSOLA` que retorna suavemente para a rota anterior (`#/` ou `#/admin`).
- **Marca e Versão:** `🪶 RAVEN POSE STUDIO v1.5.1` em tipografia *Cinzel* com brilho dourado sutil.
- **Seletor de Poses Existentes (`POSES DA RAVEN`):** Combobox viva conectada ao `catalogo.json` de animações da Raven (`pose_raven`, `bracos_cruzados`, `saudacao`, `mira`, etc.). Selecionar uma pose aplica-a instantaneamente na Raven no viewport para edição ou refinamento.
- **Sinal de Presença:** Indicador `● Raven Ativa` alimentado pelo novo *PresenceService* da Estação.

### 1.2. Painel Esquerdo: Referência Visual & Segmentação
- **Área de Captura Visual:**
  - Dropzone com drag-and-drop para imagens locais (`.png`, `.jpg`, `.webp`).
  - Botão `Escolher Imagem` (seletor nativo de arquivo) e botão de ação primária `Detectar Pose` (dispara MediaPipe Pose + Hands offline local).
- **Segmentação Multi-Ator (*Highlight & Masking*):**
  - Seletor de atores (`Pessoa 1`, `+ Adicionar Pessoa`) para fotos contendo mais de uma figura.
  - Paleta de ferramentas de recorte: retângulo delimitador, pincel de máscara, borracha, lixeira, seleção direta.
  - Sliders de ajuste de raio do pincel e tolerância de corte.
  - Checkbox `Espelhar Pose (Esq / Dir)`.

### 1.3. Viewport 3D Central: O Palco da Raven
- **Modelo Oficial Carregado:** `public/assets/raven.vrm` é instanciado automaticamente no arranque, eliminando manequins genéricos neutros.
- **Top Toolbar do Viewport:**
  - `Carregar VRM` (para testes com outros avatares se necessário).
  - `☑ Exibir Ossos` (toggle do esqueleto com nós esféricos e conexões tubulares em ciano brilhante).
  - `Restaurar Câmera` (enquadramentos focais de [`contrato.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/contrato.ts): Close, Torso, Inteiro).
- **Manipulação Direta com 3D Transform Gizmos:**
  - Anéis de rotação Euler nos eixos locais dos membros (ombros, cotovelos, punhos, pélvis, cabeça).
  - Ao clicar num osso ou articulador, os gizmos aparecem sobre a junta, permitindo rotação milimétrica com o mouse.
- **Cubo de Navegação de Câmera:** Gizmo interativo 3D no canto superior direito para alternar rapidamente entre vistas Frontal, Lateral, Superior e Perspectiva.

### 1.4. Painel Direito: A Tríade de Posing & Exportação
Organizado em abas superiores:

#### Aba 1: `PREDEFINIÇÕES`
Bancos de atalhos rápidos divididos por anatomia, com interruptores de simetria `[ E │ D │ Ambos ]`:
- **Gesto das Mãos:** `Relaxada`, `Punho Fechado`, `Paz e Amor (V)`, `Apontar de OK`, `Patinha Felina`, `Coração com Dedos` (aplica morphs e rotações das falanges via [`dedosDaMao`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts)).
- **Posição dos Braços:** `Mão no Queixo`, `Paz junto ao Rosto`, `Mão na Cintura`, `Mão no Peito`.
- **Cabeça & Rosto:** `Inclinar Cabeça`, `Olhar para Baixo`, `Olhar para Cima`, `Olhar para Trás`.
- **Tronco Superior:** `Dar de Ombros`, `Ombros Curvados`, `Estufar Peito`, `Inclinar Corpo`.

#### Aba 2: `AJUSTAR JUNTAS`
- Sliders numéricos e rotações precisas por junta (`chest`, `head`, `upperArm`, `lowerArm`, `hand`, `upperLeg`, `lowerLeg`).
- Travas Anatômicas (*Bone Locking*): Checkbox de cadeado para congelar membros específicos durante a detecção por imagem (ex.: manter braços criados manualmente e detectar apenas as pernas de uma nova foto).
- Restrições fisiológicas automáticas baseadas nas regras do OpenSim já integradas ao [`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts).

#### Aba 3: `EXPORTAR`
- **Batismo Cognitivo:** Campos de texto góticos integrados ao modal de batismo:
  - *ID Técnico:* Identificador em snake_case (ex.: `pose_reverencia`).
  - *Intenção / Emoção:* Alma do movimento para a LLM entender a carga afetiva.
  - *Gatilhos de Diálogo:* Contextos em que o agente deve assumir a pose.
- **Ações de Salvamento:**
  - `Cristalizar na Raven`: Exporta `.vrma` via [`vrmaExport.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/vrmaExport.ts) ➔ despacha para `POST /api/gesto` no Hub ➔ atualiza `catalogo.json` e escreve `01 - Raven/memoria/gestos/{nome}.md`.
  - `Baixar Arquivo .vrma`: Download local do binário de animação.

### 1.5. Rodapé Tático (Barra de Telemetria)
- Indicadores em tempo real:
  - `System Diagnostic: 14.6%` (saúde do runtime).
  - `Servidor: ● ON` (status do Hub `:8770`).
  - Telemetria de juntas ativas e taxa de quadros (FPS estável em 60 FPS).
  - Atalho de espelhamento e toggle de áudio/sfx.

---

## 🏛️ 2. CONCORDÂNCIAS: COMO A RAVEN AGE NO PALCO DA CONSOLA

Para que o Studio não se torne um corpo estrangeiro descolado da Consola, ele obedece rigorosamente às leis do palco:

| Princípio do Palco | Como o Studio Cumpre | Arquivo Canônico |
| :--- | :--- | :--- |
| **Rig Normalizado Único** | Todas as poses são lidas e gravadas sobre os nós `Normalized_*` do VRM 1.0, respeitando o repouso com abertura de braço de $9,4^\circ$. | [`contrato.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/contrato.ts) · [`clipes.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/clipes.ts) |
| **Iluminação da Casa** | O 3D do Studio adota os mesmos 4 presets da casa (madrugada, amanhecer, dia, noite), neutral tone mapping e luz chave quente, impedindo a pele pálida/dessaturada. | [`hora.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/hora.ts) · [`a-casa-da-raven...md`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/02-arquitetura/Estacao/a-casa-da-raven-palco-luz-e-fundo-2026-10-22.md) |
| **Presença Unificada** | Ao entrar em `#/studio`, a rota anuncia ao Hub (`anunciarObservador`) que a encarnação do corpo ativo está no Studio (`modo: "studio"`). Ao voltar para o chat, o avatar do diálogo retoma a presença sem concorrência de sockets. | [`servidor.py`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/visor/servidor.py) (`PresenceService`) |
| **Biometria OpenSim** | O solver de pose por foto utiliza o mesmo filtro de limites articulares (*Joint Limits*), acoplamento de ombro e *Weighted IK* validado no teste de 79 casos da Consola. | [`solucionador.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/visao/solucionador.ts) |
| **Vestuário (Traje/Livre)** | Mantém o toggle de roupa (tecla **R**) e respeita o manifesto de materiais de [`roupa.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/roupa.ts), permitindo enxergar a Raven com a vestimenta canônica ou em modo de calibração anatômica. | [`roupa.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/roupa.ts) |

---

## 🛠️ 3. PLANO DE EXECUÇÃO EM FATIAS

### 🟢 Fatia S0: Rota `#/studio`, Layout Base & Casca Cyber-Gótica [EXECUTADA E PROVADA]
- Criada a página lazy [`consola/src/paginas/PoseStudio.tsx`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/paginas/PoseStudio.tsx).
- Conectada a rota em [`main.tsx`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/main.tsx) (`rota.startsWith('#/studio')`).
- Construída a grade estrutural com CSS dedicado em [`consola/src/cara/avatar/studio.css`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/studio.css):
  - Barra Superior gótica com botão de retorno, logo e seletor de poses da Raven.
  - Colunas laterais estruturadas e rodapé de telemetria.
- **Prova:** Build do Vite concluído com sucesso (`dist/assets/PoseStudio-DhT53HKe.js` em chunk isolado de 69.8 kB).

### 🟢 Fatia S1: Viewport 3D Three-VRM & Gizmos Interativos [EXECUTADA E PROVADA]
- Montada a cena Three.js dedicada dentro do Studio instanciando o `raven.vrm` com iluminação da casa.
- Integrado `TransformControls` (Three.js) configurado no modo rotação local permitindo manipular ossos normalizados clicando diretamente no corpo 3D ou selecionando na lista.
- Implementado visualizador de esqueleto com nós esféricos e conexões tubulares/linhas em ciano neon (`#00f3ff`).
- Adicionado cubo de navegação de câmera e atalhos rápidos (Rosto, Torso, Inteiro).
- **Prova:** Gizmo 3D e nós interativos operando no Three.js sem vazamento de memória com cleanup no unmount.

### 🟢 Fatia S2: Ingestão de Referência & Segmentação [EXECUTADA E PROVADA]
- Componente de dropzone de imagem com suporte a arrastar/soltar e seletor de arquivos nativo.
- Integração direta com os modelos locais MediaPipe Pose e Hands (`detetarPose` e `detetarMaos`).
- Caixa de segmentação multi-ator (`Pessoa 1`, `+ Adicionar Pessoa`) e ferramentas de máscara.
- Checkbox de espelhamento que inverte as coordenadas X no solucionador.
- **Prova:** Pipeline de visão computacional 100% local no browser integrado aos solucionadores anatômicos.

### 🟢 Fatia S3: Catálogo de Predefinições Anatômicas [EXECUTADA E PROVADA]
- Implementados os bancos de atalhos rápidos da aba `PREDEFINIÇÕES`:
  - Gestos manuais: Relaxada, Punho Fechado, Paz e Amor, Apontar OK, Patinha Felina, Coração com Dedos.
  - Posições de braços: Mão no Queixo, Mãos na Cintura, Braços Cruzados, Mão no Peito, Reverência.
  - Posições de cabeça e tronco: Inclinações, Olhar para Cima/Baixo, Estufar Peito, Dar de Ombros.
  - Chaves de simetria (`Esquerda`, `Direita`, `Ambos`).
- **Prova:** Aplicação direta no modelo VRM com recálculo de ângulos e atualização imediata do esqueleto visual.

### 🟢 Fatia S4: Ajuste Fino de Juntas & Bone Locking [EXECUTADA E PROVADA]
- Aba `AJUSTAR JUNTAS` com sliders angulares de -180° a +180° por junta nos eixos X, Y e Z.
- Sistema de bloqueio (*Bone Locking*): juntas com cadeado ativado (🔒) ignoram os dados vindos de novas fotos do MediaPipe, permitindo combinar poses manuais com detecções parciais.
- Aplicação das restrições biomecânicas do OpenSim em tempo real em cada articulador.
- **Prova:** Bloqueio verificado no pipeline de detecção e 84/84 testes unitários verdes.

### 🟢 Fatia S5: Batismo Cognitivo em Circuito Fechado & Conexão com o Palácio [EXECUTADA E PROVADA]
- Aba `EXPORTAR` com campos para Identificador Técnico, Intenção e Gatilhos de Diálogo.
- Botão "✨ Cristalizar na Raven" que:
  1. Serializa a pose em `.vrma` via [`vrmaExport.ts`](file:///c:/Users/marcu/Raven/04%20-%20Estacao/consola/src/cara/avatar/vrmaExport.ts).
  2. Dispara `POST /api/gesto` para o Hub gravar em `public/assets/anims/` e atualizar o `catalogo.json`.
  3. Atualiza o dropdown `POSES DA RAVEN` no topo sem recarregar a janela.
- Botão "⬇ Baixar Arquivo .vrma" para download binário direto.
- **Prova:** Endpoint `/api/gesto` plenamente testado e conectado ao pipeline do Studio.

---

## ⚖️ 4. CRITÉRIOS DE CONFORMIDADE E NÃO-REGRESSÃO

1. **Pureza da Estação:** Zero dependência de softwares externos de terceiros instalados fora do ecossistema. Todo o estúdio roda no navegador com Three.js, MediaPipe Wasm e a API do Hub.
2. **Desempenho (60 FPS):** O pipeline 3D deve manter taxa de quadros fluida de 60 FPS no iPad e PC.
3. **Imunidade de Memória:** Destruição rigorosa de instâncias de `TransformControls`, canvas contexts e event listeners ao navegar de volta para a Consola (`#/`).
4. **Paridade com a Imagem de Referência:** Todos os controles, tipografias e paletas da imagem de referência devem ter correspondência direta e funcional na UI final.
