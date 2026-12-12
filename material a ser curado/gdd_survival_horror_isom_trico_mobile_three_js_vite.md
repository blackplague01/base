# GAME DESIGN DOCUMENT (GDD)
## PROJETO: CÓLERA / MALICE (Working Title)
**Gênero:** Survival Horror Isométrico / Twin-Stick Shooter  
**Inspirações Centrais:** *Project Zomboid* (Sistemas profundos, sobrevivência e persistência) + *Hatred* (Niilismo, agressividade, brutalidade visual)  
**Plataforma Alvo:** Mobile Web / PWA & WebGL Mobile (Android / iOS via Navegador ou Capacitor)  
**Stack Técnica Principal:** Vite, Three.js, WebGL2, TypeScript, TailwindCSS/HTML5 UI Overlay  

---

# PÁGINA 1: VISÃO GERAL, PILARES & ARQUITETURA TÉCNICA (THREE.JS + VITE)

## 1. Premissa & Tom do Jogo
Em um centro urbano brutalista dos anos 90 devastado por um patógeno químico militar, você encarna um sociopata em decadência. Não há busca por cura nem redenção: o objetivo é durar o máximo de dias possível acumulando munição, purificando áreas por puro desprezo à contaminação e fortificando esconderijos antes da noite cair.

### Pilares Fundamentais:
1. **Hostilidade Sistêmica:** Cada bala conta, armas emperram, portas fazem barulho e ferimentos infeccionam.
2. **Violência Catártica e Estética Grayscale:** Cenários e modelos em tons monocromáticos de asfalto e ferrugem com alto contraste para vermelho vivo (sangue, projéteis traçantes, fogo e lanternas).
3. **Ergonomia Mobile-First:** Profundidade de teclado/mouse condensada em controles touch inteligentes de baixo atrito.

---

## 2. Pipeline de Engenharia & Tecnologias

### 2.1. Stack de Desenvolvimento
* **Empacotador:** Vite (HMR ultra-rápido para testes locais em emulador/dispositivos móveis na mesma rede Wi-Fi).
* **Engine de Renderização 3D:** Three.js (r160+) gerenciando cena, iluminação isométrica, modelos GLTF com baixa contagem de polígonos (*low poly*) e animações via `AnimationMixer`.
* **Camada de UI / HUD:** DOM desacoplado com TailwindCSS montado em cima do `<canvas>` do Three.js (garante texto nítido em telas retina/AMOLED sem sobrecarregar buffers de renderização 3D).
* **Física & Colisão:** Three-mesh-bvh ou biblioteca leve baseada em grid 2.5D (tile-based) para detecção de paredes, linha de visada (*Field of View*) e oclusão de visão.

### 2.2. Configuração da Câmera Isométrica em Three.js
Para evitar distorção de perspectiva e simular a fidelidade isométrica clássica:
* **Uso de `OrthographicCamera`:**
  ```javascript
  const aspect = window.innerWidth / window.innerHeight;
  const d = 14; // Frustum size calibrado para mobile
  const camera = new THREE.OrthographicCamera(
    -d * aspect, d * aspect, d, -d, 0.1, 1000
  );
  // Ângulo clássico isométrico dimétrico:
  camera.position.set(20, 20, 20);
  camera.lookAt(0, 0, 0);
  ```
* **Camera Rig Suave:** `lerp` nos eixos X e Z para acompanhar a posição do avatar sem induzir enjoo de movimento (*motion sickness*).

### 2.3. Shader de Iluminação e Campo de Visão (Fog of War)
* Implementação via pós-processamento customizado ou canvas 2D de máscara: áreas fora da linha de visão do protagonista ficam completamente encobertas por sombras negras (*Shadow Cast 2D*).
* Inimigos e objetos móveis fora da lanterna ou campo de visão direto não têm suas malhas desenhadas (Frustum Culling + Occlusion Culling manual).

---

# PÁGINA 2: ARQUITETURA DE HUDS TOUCH, ERGONOMIA & PAINÉIS

## 1. Mapeamento Ergonômico de Telas Touch (Layout Geral)

A interface em tempo real divide a tela para evitar que os dedos cubram o campo de ação central e a linha de visada do jogador.

```
+-----------------------------------------------------------------------------------+
| [ DIA 04 — 22:15 ]                   [ PAUSA / NOTAS ]       [ BPM: 142 ] [AFLIÇÕES] |
| Clima: Chuva Ácida                                            [Sangria] [Exaustão]  |
|                                                                                   |
|                                  [ CAMPO VISUAL ]                                 |
|                                 (Cena Isométrica)                                 |
|                                                                                   |
|       ( JOYSTICK )                                              [ BOTAO DISPARO ] |
|        ESQUERDO                                                 (Mira Twin-Stick) |
|       Movimento                                                 [ RECARREGAR / JAM]
|                                                                                   |
| [SAQUE] [MOCHILA] [CURA]                                        [ AÇÃO CONTEXTO ] |
| (Gaveta Retrátil)                                               (Executar/Pular)  |
+-----------------------------------------------------------------------------------+
```

---

## 2. Detalhamento dos Painéis de HUD

### 2.1. Barra de Topo (Sobrevivência Temporal & Biometria)
* **Contador de Dias & Horas (Superior Esquerdo):**
  * `DIA [XX]` em fonte militar condensada.
  * Relógio digital simulado (avançando em tempo acelerado).
  * Marcador de Clima (impacta ruído de passos e visibilidade da lanterna).
* **Painel de Estresse & Aflições (Superior Direito):**
  * Eletrocardiograma / Batimentos (BPM): 60 a 80 (calmo), 120 a 160 (sob estresse/tiroteio), 180+ (pânico). Aumenta dispersão do tiro e causa vinheta escura nas bordas.
  * Linha de Ícones de Status (*Moodlets*): Ícones com preenchimento circular mostrando gravidade (Fome, Sede, Ferida Aberta, Intoxicação, Psicose).

### 2.2. Controles Primários de Combate (Twin-Stick Mobile)
* **Joystick Esquerdo (Dinâmico):** Ativado em qualquer ponto da metade esquerda da tela. Arraste curto faz o personagem caminhar agachado/silencioso; arraste máximo faz o personagem correr (consumindo estamina).
* **Joystick Direito (Direção da Mira & Disparo):**
  * Arrastar o stick projeta um cone de laser visual e lanterna no Three.js.
  * Soltar com o polegar ou botão de gatilho integrado dispara a arma.
  * Sistema de "Snap Magnético" leve (Aim Assist) voltado para o tórax do infectado mais próximo no arco de mira.
* **Botão de Ação Contextual (Acima do Disparo):**
  * Inimigo cambaleante no chão: **EXECUTAR** (animação de pisão/machadada que reduz pânico instantaneamente).
  * Janela quebrada: **TRANSPOR**.
  * Porta trancada: **CHUTAR / ARROMBAR**.

---

## 3. Menus Modais (Design Otimizado para Toque)

### 3.1. Gaveta de Inventário & Saque Rápido (Bottom-Left)
* **Problema:** Telas cheias de itens travam a visualização do perigo ao redor.
* **Solução:** Gaveta retrátil na lateral. Ao se aproximar de um corpo ou armário, a gaveta expande automaticamente em lista horizontal com cards grandes (48x48px mínimos para toque seguro).
* **Botão "Saque Rápido":** Coleta munição e remédios com um único toque sem precisar abrir a mochila principal.

### 3.2. Painel de Anatomia e Saúde (Acesso Rápido com 1 Toque)
* Silhueta simplificada dividida em 4 zonas móveis de toque: **Cabeça, Tronco, Braços, Pernas**.
* Feridas listadas com código de cor:
  * Vermelho Piscando: Sangramento ativo (Exige Torniquete / Bandagem).
  * Roxo: Infecção de ferimento (Exige Álcool / Antibiótico).
  * Cinza: Fratura (Exige Tala improvisada).
* **Tratamento:** O toque na lesão abre o card do item médico necessário e uma barra de canalização circular (2 a 4 segundos). Mover o joystick esquerdo cancela o curativo para fuga imediata.

---

# PÁGINA 3: LOOP DE GAMEPLAY, CICLO DE DIAS & OTIMIZAÇÕES THREE.JS

## 1. Loop Principal de Gameplay (Game Loop)

O jogo opera em um ciclo fechado onde o tempo é o recurso mais escasso.

```
       [ MANHÃ / TARDE ]                     [ NOITE / MADRUGADA ]
  Exploração, Saque Urbano,              Fortificação, Hordas Hostis,
   Purga com Armas Leves                  Gasto Crítico de Munição
             |                                       |
             +-----------------> [ 00:00 ] <---------+
                           TRANSIÇÃO DE DIA
                       (Salvamento + Escalação)
```

### 1.1. Calibração Temporal Mobile
* **Duração de 1 Dia de Jogo:** **12 minutos reais** (7 minutos de dia / 5 minutos de noite). Ideal para sessões de jogo móvel.
* **Salvamento de Estado:**
  * Automático ao passar a noite em um abrigo seguro com porta trancada.
  * Persistência de dados locais via `IndexedDB` e `localStorage` (pentes, feridas, status de barricadas por coordenadas de grid).

---

## 2. A Progressão da Dificuldade pelos Dias

| Dias Sobrevividos | Eventos Globais | Impacto na Interface & Gameplay |
| :--- | :--- | :--- |
| **Dia 01 ao 03** | Primeiros Momentos do Caos | Água e luz ainda ativas nas casas; inimigos lentos e desorganizados. Som ambiente urbano abafado. |
| **Dia 04** | Queda da Rede Elétrica | Luzes públicas apagam permanentemente. HUD ativa indicador de bateria da lanterna do jogador. |
| **Dia 05 ao 09** | Contaminação Atmosférica | O ar fica tóxico em áreas baixas. O HUD exibe a durabilidade dos filtros da Máscara de Gás. |
| **Dia 10+** | Fase de Histeria | Infectados rápidos ("Runners") surgem no escuro; facções paramilitares hostis com fuzis patrulham ruas. |

---

## 3. Gestão de Ruído e Comportamento de Inimigos

Inspirado no *Hatred*, atirar causa satisfação visceral, mas no estilo *Zomboid*, o barulho é fatal:
* **Aura de Ruído (Visual Diegética):** Círculo branco translúcido que se expande ao redor do personagem no Three.js proporcional ao som emitido:
  * Passos agachados: Raio de 1 metro.
  * Corrida: Raio de 4 metros.
  * Quebra de janela: Raio de 12 metros.
  * Tiro de Escopeta 12GA: Raio de 45 metros (chama todos os infectados do quarteirão).

---

## 4. Otimizações Críticas para Three.js em Dispositivos Móveis

Para garantir estabilidade a **60 FPS** em smartphones intermediários:

1. **InstancedMesh para Elementos de Cenário:**
   * Detritos, postes, caixotes, cápsulas de bala no chão e multidões de infectados utilizam `THREE.InstancedMesh` para reduzir drasticamente as chamadas de desenho (*Draw Calls*).
2. **Texturas & Materiais:**
   * Texturas empacotadas no formato comprimido **KTX2 / Basis Universal** via Vite plugin, reduzindo o uso de VRAM móvel em até 70%.
   * Uso predominante de `MeshLambertMaterial` ou shaders customizados sem cálculos pesados de PBR físico (*MeshStandardMaterial* simplificado).
3. **Gerenciamento de Sombras:**
   * Sombras dinâmicas calculadas apenas para o jogador e uma fonte de luz pontual (lanterna). Inimigos utilizam decalques/círculos simples de sombra projetada no chão (*Blob Shadows*).
4. **Resolução Adaptativa:**
   * Detecção de queda de frames: se a taxa cair abaixo de 45 FPS, o renderizador ajusta dinamicamente `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25))`.

---

## 5. Tela de Morte (End Game)

Ao zerar os pontos vitais ou sofrer dano letal:
* Congelamento dramático da câmera com filtro preto e branco, sangue em vermelho puro cobrindo a lente.
* **Estatísticas Finais Exibidas:**
  * `VOCÊ SOBREVIVEU POR: [X] DIAS, [Y] HORAS`
  * `TOTAL DE EXECUTADOS: [N]`
  * `DISPAROS EFETUADOS: [N] (PRECISÃO: [%])`
  * `CAUSA DO ÓBITO: [Hemorragia / Dilaceração / Trauma Balístico]`
* Opção de reiniciar imediatamente limpando a sessão ou continuar o ciclo com novo personagem no mesmo mundo persistente.