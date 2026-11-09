# DUNGEON VOID · Gothic Map Builder & Crawler (Edição Ato II)

> **Aplicação Soberana:** Construtor de masmorras góticas e motor de exploração isométrica 2:1, executado em Vanilla JS puro (ES6 Modules) com Three.js PBR. O jogo opera sob a arquitetura do **Ato II (Distrito do Talho & Criptas)**, consumindo os 16 assets canônicos homologados no manifesto `dungeon`.

---

## 🗝️ 1. Pilares Arquiteturais do Jogo

1. **Ato II como Bioma Nativo:**
   - Todo o acervo do `dungeon_essential_kit.glb` é reaproveitado diretamente sem duplicação de dados em disco.
   - 16 Bones canônicos ancorados rigorosamente em $Y_{min} = 0.000m$, com escala normalizada nos 20u da célula 3D.
2. **Dualidade Estrita (DOM vs WebGL):**
   - O Three.js processa apenas o canvas 3D e shaders de iluminação.
   - Toda a paleta, seleção de modos, blueprint modal e HUD residem no DOM com o tema Cyber-Gothic Void.
3. **Pincéis Inteligentes de Edição:**
   - **Unitário (`📐`):** Insere ou substitui uma peça com rotação configurada (0°, 90°, 180°, 270°).
   - **Sala / Caixa (`🔲`):** Auto-tiling de salas retangulares, orientando automaticamente os 4 cantos 90° e as paredes contínuas.
   - **Borracha (`💥`):** Demolição e purificação de células.
   - **Girar Peça (`R`):** Avanço quântico de 90° com atualização no *ghost preview*.
4. **Modo Explorador / Playtest (`⚔️` ou `F2`):**
   - O arquiteto pode instantaneamente descer à masmorra com o avatar de Cavaleiro do Vazio.
   - Controles WASD / Setas alinhados à grade isométrica 2:1 com colisão física em tempo real contra paredes e pilares.
5. **I/O de Blueprints:**
   - Serialização e desserialização de masmorras em JSON estruturado, compatível com o Godot e o cliente web.

---

## ⚔️ 2. Arquitetura de Runtime Web & Combate Visceral

1. **O Nó Pai `PlayerCharacterBody3D` (Three.js Group):**
   - A raiz lógica governa posição de grade 2:1, velocidade ($4.2\text{ m/s}$), colisão estrita contra sólidos e tocha âmbar (`OmniLight3D`).
   - A casca visual (`VisualModel_Tier2_Ceifador`) é injetada como nó filho carregado via `FBXLoader` com rig Mixamo e atlas de textura PBR.
2. **Ciclo de Combate & Sistema de Ondas (1 a 4):**
   - **Monstro 01 (`monstro_01.fbx`):** Cria Cadavérica patrulhando em FSM com alcance de aggro ($14\text{ m}$), golpe corpo a corpo e animação de morte com congelamento estático e expurgo de loop de ataque.
   - **Recuo & Repulsão Mútua:** Knockback direcional ao sofrer impacto ($0.85\text{ m}$) e proibição de transpassar o corpo do monstro vivo (`canStandOnMonster: false`).
   - **Ondas Contínuas:** Eliminar os monstros de uma onda engatilha automaticamente a onda subsequente (Ondas 1 a 4) com intervalo ritual de $3.2\text{ s}$.
3. **Altar de Refino Torus 4x4 (`talho_int_piso_ritual_torus_4x4`):**
   - Célula central de ritual com Billboard 3D flutuante exibindo contadores em tempo real de Cadáveres Coletados e Essência do Vazio Refinada.
   - Interação via tecla `[ E ]` ao adentrar o raio sagrado ($4\times4$ tiles).

---

## 🔮 3. Alavanca com o Oráculo Three.js MCP (`threejsresources.com`)

O runtime do Dungeon evolui em sintonia com o servidor MCP remoto:
- **Transpilação TSL:** Shaders de poça de sangue e névoa espectral convertidos de GLSL para nós TSL prontos para WebGPU.
- **Pós-Processamento Otimizado:** Passes de vinheta gótica e bloom calibrados por snippets certificados para manter 60 FPS estáveis no mobile.

---

## 🚀 Execução e Comandos

```bash
# Executar a suíte de testes de integridade do Dungeon
node apps/dungeon/tests/e2e_dungeon_builder.test.mjs

# Iniciar servidor de desenvolvimento Vite local
cd apps/dungeon
npm run dev
```
