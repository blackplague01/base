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

## 🚀 Execução e Comandos

```bash
# Executar a suíte de testes de integridade do Dungeon
node apps/dungeon/tests/e2e_dungeon_builder.test.mjs

# Iniciar servidor de desenvolvimento Vite local
cd apps/dungeon
npm run dev
```
