# 🩸 PLANO MESTRE · MALICE (SURVIVAL HORROR GODOT 4.7) · V2.4
> **Dossiê Canônico: Controle TPS Over-The-Shoulder (RE4 Style), Iluminação Dual-Cone, Topologia Sagrada & Gestão de GPU**  
> *Data:* 2026-11-09 · *Status:* APROVADO E CONSOLIDADO · *Stack:* Godot 4.7 (GL Compatibility / WebAssembly)

---

## 1. Topologia Oficial do Mundo Malice
1. **Local 00 — Casa do Protagonista (`casa_refugio_interior.tscn`):**
   - O primeiro local do jogo ("Safehouse Awakening"). Zona segura e intimista.
   - Contém o cofre/baú de itens, bancada, lareira volumétrica e a porta de saída para a rua (`[E] Sair para a Cidade`).
2. **Setor 01 — Cidade Urbana Externa (`setor_01_cidade.tscn`):**
   - A cidade exterior do jogo montada com o pack modular `low_poly_small_town.glb`.
   - Contém `NavigationRegion3D` (NavMesh), os infectados patrulhando (Cavaleiro Negro e Dr. Plague), caixas de suprimentos balísticos/médicos e a soleira de retorno ao refúgio (`[E] Entrar no Refúgio`).
3. **Limpeza Arquitetural:**
   - O antigo "Setor 01 Quarentena" (resquício procedural do Three.js) e "Setor 02 Distrito" foram definitivamente purgados e consolidados na estrutura acima.

---

## 2. O Paradigma de Câmera & Controle: TPS Over-The-Shoulder (Resident Evil 4 Style)
O Malice opera sob a perspectiva visceral de terceira pessoa guiada pelo mouse:
* **Mouse Look Livre & Captura de Cursor (`Input.MOUSE_MODE_CAPTURED`):**
  * Movimento horizontal do mouse gira o **corpo do sobrevivente (Yaw)** em 360°.
  * Movimento vertical do mouse inclina a câmera (**Pitch**) com trava angular entre $-55^\circ$ e $+60^\circ$.
* **SpringArm3D Anti-Colisão:**
  * Câmera apoiada sobre o ombro direito do herói (`X: 0.55m, Y: 0.2m`, distância `3.2m`, `FOV 55°`).
  * O braço retrátil impede que a câmera atravesse paredes, portas ou esquinas em corredores apertados.
* **Mira Tática & Zoom Dinâmico (`Botão Direito do Mouse`):**
  * Segurar RMB aproxima suavemente a câmera para `2.2m` com `FOV 46°`, permitindo alinhamento fino de tiro balístico e acerto crítico de pontos fracos.
* **Movimentação Relativa Direcional:**
  * `W`: Avança para a direção focal da câmera.
  * `S`: Passo de recuo tático (65% da velocidade padrão).
  * `A` / `D`: Strafing lateral tático (80% da velocidade).
  * `Shift`: Corrida frontal acelerada (consumo de estamina e elevação de BPM).
* **Gestão de Cursor Inteligente:**
  * Ao abrir o **Inventário (`[TAB]`)** ou o **Menu de Pausa (`[ESC]`)**, o mouse é liberado automaticamente (`MOUSE_MODE_VISIBLE`). Ao fechar a interface, a captura é restabelecida sem solavancos de rotação.

---

## 3. Engenharia de Iluminação de Horror Noir & Lanterna Tática
Inspirada nos padrões de referência da comunidade Godot Horror (*AdeelTariq*, *Lets Make It Spooky* e *PSX Visuals*):
* **Lanterna Dual-Cone (Dois Cones Complementares):**
  * **Hotspot Central (`SpotLightHotspot`):** Feixe pontual de alta intensidade ($4.2$), ângulo fechado ($20^\circ$), alcance estendido ($28\text{ m}$) e sombras nítidas ativadas. É a luz perfurante da escuridão.
  * **Corona de Penumbra (`SpotLightPenumbra`):** Feixe suave e difuso ($0.8$), ângulo aberto ($55^\circ$), alcance de $18\text{ m}$ e sem sombras. Preenche o campo de visão periférico e elimina bordas cortantes artificiais.
  * **Luz de Borda Corporal (`OmniBodyLight`):** Luz fria de baixa intensidade no tórax para destacar o relevo do casaco e o contorno da silhueta do sobrevivente.
* **Tratamento de Mundo (`WorldEnvironment`):**
  * Luz ambiente azulada/fria de quarentena militar (`#181614` a `#202228`), prevenindo o preto puro absoluto ou cinza de driver.
  * **Tonemapper ACES Filmic:** Evita saturação estourada de brancos na parede e confere textura aveludada às sombras.
  * **Glow & Bloom:** Discreto ($0.6$), propagando o brilho quente da lareira e das lâmpadas de vapor de sódio.

---

## 4. Gestão Térmica de GPU & Menu de Pausa Temporal
Herdado da arquitetura do *Necro Tower* (`apps/town-builder`):
* **Pausa Temporal (`[ESC]` e Perda de Foco):**
  * O jogo congela a simulação de gameplay instantaneamente.
  * **Descanso Térmico da GPU:** `Engine.max_fps = 20` limita o loop de renderização para aliviar temperatura e consumo de energia. Ao retornar, restaura a taxa plena sem soluços.
* **Painel de Engenharia & Telemetria:**
  * Monitor de FPS, Draw Calls, consumo de VRAM e RAM estática.
  * Modos de depuração: *God Mode*, *Recarga de Munição/Kits* e *Teleporte de Emergência*.
