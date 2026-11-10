# 🩸 DOSSIÊ DE CONTEXTO MESTRE · MALICE (GODOT 4.7) · V2.4
> **Documento Canônico de Memória, Arquitetura e Engenharia**  
> *Versão:* 2.4.0 · *Data:* 09/11/2026 · *Autor:* O Arquiteto do Vazio & Usuário  
> *Localização do Projeto:* `C:\Users\marcu\Documents\malice\`  
> *Target de Deploy:* PC Desktop (.exe) e Web (HTML5 / WebAssembly no Macbunto `http://192.168.15.42:8080/malice/`)

---

## 1. HISTÓRICO & A TOPOLOGIA DO MUNDO CANÔNICO
A arquitetura de mundos do Malice opera sob a regra de ouro do **Ciclo de Incursão e Extração (Safehouse Loop)**:
* **Local 00 — O Refúgio Inicial (Casa do Protagonista · `casa_refugio_interior.tscn`):**
  * É onde o sobrevivente desperta ao clicar em `[NOVO JOGO]`.
  * Ambiente seguro sem inimigos: piso de madeira, lareira crepitante com WorldEnvironment suave, baú de arsenal/stash, bancada de talho e a porta blindada de saída para a rua (`ActionZone_Saida`).
* **Setor 01 — O Mundo Externo (A Cidade Urbana · `setor_01_cidade.tscn`):**
  * O distrito urbano consolidado com o pack modular `low_poly_small_town.glb`.
  * Contém a malha `NavigationRegion3D` (NavMesh), os infectados em patrulha (Cavaleiro Necro e Dr. Plague), os containers de saque (`ammo`, `medical`, `scrap`, `electronics`, `gunpowder` e talho de cadáveres) e a porta de retorno ao refúgio (`ActionZone_Entrada_Casa`).

**A Stack Oficial Godot:**
* **Engine:** Godot 4.7 (`gl_compatibility` - OpenGL estável em Desktop e Web).
* **Resolução:** 1600x900 (Canvas Items, aspect expand).
* **Cena Inicial do Executável:** `res://scenes/ui/main_menu.tscn` -> `lazy_loading_screen.tscn` -> `casa_refugio_interior.tscn`.
* **Autoloads Globais:**
  * `SceneTransition` (`res://scenes/ui/scene_transition.gd`): Fade diegético entre portas e setores.
  * `SaveManager` (`res://scenes/ui/save_manager.gd`): Persistência em `user://saves/malice_save_slot_1.json`.
  * `PauseMenu` (`res://scenes/ui/pause_menu.tscn`): Suspensão temporal, opções de debug e descanso térmico da GPU a 20 FPS.

---

## 2. PARADIGMA DE CÂMERA & CONTROLE TPS (3 PRESETS: TPS, ISOMÉTRICO 2:1 & TÁTICA)
O sobrevivente opera com controle dinâmico de câmera adaptável tanto para combate tático quanto para exploração estratégica, alternável a qualquer momento via tecla `[C]` ou pelo Painel de Debug (`[ESC]`):
* **Preset 1 — TPS Clássico Over-the-Shoulder (RE4 Style):**
  * Ombro direito (`X: +0.55m, Y: 0.2m`, distância `3.2m`, `FOV 55°`, `Pitch -15°`).
  * Mira tática (`RMB`): zoom suave para distância `2.2m`, `offset X: +0.72m`, `FOV 46°`.
* **Preset 2 — Quase 2:1 Isométrico no Flanco Esquerdo (Herança Necro / Zombonk):**
  * Projeção diagonal na lateral esquerda (`X: -1.85m, Y: 0.25m`, distância `8.5m`, `FOV 40°` teleobjetiva, `Pitch -35°`).
  * Concede visualização isométrica 2:1 autêntica das esquinas, mantendo o controle corporal responsivo.
  * Mira tática (`RMB`): aproximação para distância `5.8m`, `offset X: -1.4m`, `FOV 36°`.
* **Preset 3 — Tática Ampla Panorâmica (Macro Top-Down / Quarteirão):**
  * Câmera panorâmica elevada (`X: 0.0m, Y: 0.3m`, distância `15.0m`, `FOV 48°`, `Pitch -50°`).
  * Visão tática de águia para leitura espacial de hordas, patrulhas de Cavaleiros e posicionamento de loots.
  * Mira tática (`RMB`): foco intermediário em `10.5m`, `FOV 42°`.
* **Controle e Mouse Look:**
  * Movimento horizontal gira o **corpo do sobrevivente (Yaw)** em 360°.
  * Movimento vertical do mouse inclina a câmera (**Pitch**) com clamp protetivo de $-65^\circ$ a $+45^\circ$.
* **Liberação de Cursor Inteligente:**
  * Ao abrir o **Inventário (`[TAB]`)** ou o **Menu de Pausa (`[ESC]`)**, o mouse se solta automaticamente (`MOUSE_MODE_VISIBLE`). Ao fechar, a captura é restabelecida sem saltos na câmera.

---

## 3. ENGENHARIA DE ILUMINAÇÃO DE HORROR NOIR & LANTERNA TÁTICA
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

## 4. SISTEMA ACÚSTICO DE RUÍDOS & FURTIVIDADE (STEALTH / ZOMBONK)
Inspirado na matriz sonora de `apps/dark/js/main.js`:
* **Emissão Acústica Dinâmica do Sobrevivente (`noise_radius`):**
  * **Em Repouso / Silêncio:** Raio base de $1.0\text{ m}$.
  * **Caminhada Tática:** Expande para $2.5\text{ m}$.
  * **Corrida Rápida (`Shift`):** Expande para $5.8\text{ m}$.
  * **Golpe de Machadinha:** Ruído de impacto contido de $4.5\text{ m}$.
  * **Disparo Balístico (Pistola 9mm):** Estampido estrondoso de **$24.0\text{ m}$** de raio acústico que atravessa paredes e quarteirões!
  * **Taquicardia & Pânico:** Quando $\text{BPM} > 75$, a respiração ofegante gera ruído passivo de até $10.0\text{ m}$.
  * **Coleta & Saque:** Abertura de armários ou talho gera ruído tático de $4.5\text{ m}$.
* **Anel Acústico 3D (`NoiseRing`):**
  * Anel diegético projetado sobre o chão nos pés do sobrevivente (`TorusMesh` translúcido).
  * Escala dinamicamente com o `noise_radius` em tempo real.
  * Transiciona de cor: âmbar/dourado suave em stealth ($\le 8\text{ m}$) para **Vermelho Alerta Pulsante (`#ef4444`)** quando o ruído ultrapassa o limiar de perigo.
* **Percepção e Audição dos Inimigos (`enemy_ai.gd`):**
  * Inimigos escutam ruídos via `on_noise_detected(origin, radius, is_gunshot)`.
  * Se estiverem no raio de um tiro ($24\text{ m}$), entram instantaneamente em **`PURSUIT`** (perseguição furiosa).
  * Se ouvirem passos ou recarga, viram o corpo e entram em **`INVESTIGATE`**, caminhando até a origem do som.

---

## 5. SISTEMA DE LOOTS VISÍVEIS NO MUNDO 3D & BEACONS LUMINESCENTES
* **Containers & Carcaças Diegéticas (`loot_item.tscn`):**
  * Em vez de marcadores abstratos ou discos invisíveis, cada recurso possui malha 3D autêntica (`res://assets/models/props/`):
    * `AMMO`: Caixa de Munição Militar (`dark_caixa_municao_militar_1x1.glb`) + Beacon Dourado Balístico (`#f59e0b`).
    * `MEDICAL`: Armário / Kit Médico Cirúrgico (`dark_armario_medico_parede_1x1.glb`) + Beacon Vermelho Médico (`#ef4444`).
    * `SCRAP`: Caçamba de Sucata Industrial (`dark_lixeira_conteiner_2x1.glb`) + Beacon Azul Aço (`#38bdf8`).
    * `GUNPOWDER`: Tambor Militar de Combustão (`dark_tambor_combustao_1x1.glb`) + Beacon Laranja Combustão (`#f97316`).
    * `CORPSE_BODY`: Cadáver de Soldado (`dark_cadaver_soldado_1x1.glb`) + Beacon Púrpura Necrótico (`#a855f7`).
    * `ELECTRONICS`: Painel / Circuito Eletrônico + Beacon Ciano Neon (`#06b6d4`).
* **Sinalizador Luminoso (OmniLight3D Beacon):** Ilumina o asfalto e paredes escuras ao redor do loot com alcance de $4.8\text{ m}$, visível a longas distâncias.
* **Flutuação & Rotação Diegética:** Movimento senoidal vertical suave e rotação contínua no eixo Y.
* **Rótulos 3D Dinâmicos (Distance LOD):**
  * À distância ($> 2.5\text{ m}$ e $\le 18\text{ m}$): exibe badge temático flutuante (ex: `[ 📦 MUNIÇÃO 9MM ]`).
  * Em proximidade ($\le 2.5\text{ m}$): expande para prompt de interação `[E] SAQUEAR CAIXA DE MUNIÇÃO (+14 BALAS 9MM)`.

---

## 6. INVENTÁRIO TÁTICO & GRADE DE SLOTS (SLOTSGRID)
* **Estrutura de Grade (`SlotsGrid` em `inventory_ui.tscn`):**
  * GridContainer com colunas táteis (mínimo 12 slots formatados).
  * **Design dos Slots:** Fundo gótico escuro `#0e1017`, cantos arredondados, bordas de ferro `#2a2e3d` e highlight dourado `#eab308` quando selecionado.
  * **Glifos & Badges:** Cada slot exibe o glifo do recurso (`🔫`, `🪓`, `📦`, `✚`, `⚙`, `⚡`, `💥`, `🥩`, `🦴`, `🔮`), badge de estado ativo `[EM USO]` em verde vibrante, e caixa dourada de contagem de stack (`x36`, `12/12`, etc.).
  * **Slots Vazios (`· VAZIO ·`):** Preenchem a matriz estrutural para estética clássica de Survival Horror.
* **Painel de Inspeção & Ações:**
  * Exibe detalhes somáticos do item selecionado, lore e botão de ação funcional (`RECARREGAR NO PENTE`, `EQUIPAR MACHADINHA`, `APLICAR BANDAGEM`).
* **Abertura e Teclas Rápidas:**
  * Tecla `[TAB]` ou `[I]` abre e fecha o inventário; libera o cursor do mouse e restaura a captura ao sair.

---

## 7. PERSISTÊNCIA, MENU DE PAUSA & PAINEL DE DEBUG INTEGRADO
* **Persistência (`save_manager.gd`):** Coordenadas, biometria (HP, Estamina, BPM), arsenal e inventário salvos em `user://saves/malice_save_slot_1.json`.
* **Pausa Temporal diegética (`[ESC]` e Perda de Foco):** `Engine.max_fps = 20` limita o loop de renderização para aliviar temperatura e consumo de energia (descanso térmico de GPU/CPU). O mouse é liberado automaticamente (`MOUSE_MODE_VISIBLE`).
* **Painel de Debug Integrado (Acessível via `[ESC]` -> Botão "Painel de Debug"):**
  * **Telemetria em Tempo Real:** Exibição dinâmica de FPS da Engine, consumo de memória VRAM e RAM estática.
  * **Modo Imortal (God Mode / Sem Morte):** Checkbox que trava HP em $9999$, BPM em $65$ e estamina cheia.
  * **Recarga Tática Total:** Botão de injeção direta de munições ($12$ no pente, $48$ na reserva) e kits médicos no stash.
  * **Teleporte de Emergência:** Botão de teleporte instantâneo para a segurança do Refúgio (`casa_refugio_interior.tscn`).
  * **Seletor de Presets de Câmera:** Dropdown comutador dinâmico entre TPS Clássico (Direita 3.2m), Isométrico 2:1 (Flanco Esquerdo 8.5m) e Tática Ampla Panorâmica (15.0m).

---

## 8. COMBATE BALÍSTICO, RETÍCULO HUD, NÉVOA RETRÔ E PROVA E2E AUTOMATIZADA
* **Névoa Oclusiva Retro (GL Compatibility):** `Environment` calibrado em `fog_mode = 1` (Depth Fog), `fog_depth_begin = 2.0m`, `fog_depth_end = 28.0m`, cor `#0b0f17` unificada ao céu procedural e câmera do player com corte `far = 42.0m`, eliminando a quebra visual da linha do horizonte e recriando a atmosfera de Silent Hill.
* **Muzzle Flash 3D & Tracers:** Clarão dinâmico na ponta da arma via `OmniLight3D` (5.5 de energia por 0.08s) e rastro traçante balístico luminoso (`ImmediateMesh` aditivo).
* **Crosshair HUD Diegético:** Retículo central com 4 linhas táteis; fecha dispersão e ganha opacidade total no RMB (mira) e vibra/expande elasticamente (recoil kick) no LMB (tiro).
* **Prova E2E Automatizada (`tests/e2e_probe_combat_fog.gd`):** Suíte de testes headless validando ponta a ponta a inicialização do setor, parâmetros de névoa, HUD/Flash balístico, raycast com colisão física e reação de perseguição da IA inimiga com saída limpa `PASS`.

---

## 9. CRONOGRAMA DE MUNDOS E CENAS OFICIAIS

| Cena | Papel Arquitetural | Conexões de Saída / Entrada |
| :--- | :--- | :--- |
| `scenes/ui/main_menu.tscn` | Ponto de Entrada do Executável | Direciona para `lazy_loading_screen.tscn` |
| `scenes/ui/lazy_loading_screen.tscn` | Transição Assíncrona com Lore | Despacha para o destino memorizado (padrão: Casa do Protagonista) |
| `scenes/interiores/casa_refugio_interior.tscn` | **Local 00: O Refúgio Seguro** | Porta `ActionZone_Saida` `[E]` -> `setor_01_cidade.tscn` |
| `scenes/setores/setor_01_cidade.tscn` | **Setor 01: A Cidade Urbana (Mundo Externo)** | Porta `ActionZone_Entrada_Casa` `[E]` -> `casa_refugio_interior.tscn` |
