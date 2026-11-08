/**
 * DUNGEON STUDIO MODULE · O ARQUITETO DO VAZIO
 * Módulo Soberano e Desacoplado para Engenharia de Masmorras Modulares (Ato II).
 * 
 * Funcionalidades:
 * 1. Seleção de Bones / Peças 3D (Paredes, Cantos, Pilares, Portais, Dispositivos e Pavimentos).
 * 2. Manipulação Direta: Rotação euclidiana (0°, 90°, 180°, 270°) com Tecla 'R' e offset coplanar de cantos (±7.625u).
 * 3. Modos de Pincel: Unitário, Caixa / Sala Retangular com auto-tiling, Corredor e Borracha / Demolir.
 * 4. Ghost Preview 3D: Holograma translúcido sob o cursor em tempo real.
 * 5. I/O de Blueprints: Exportação e Importação de JSON compatíveis com o Godot e o jogo.
 * 6. Dualidade Estrita: DOM para controles, WebGL puro para visualização 3D.
 */

import { DungeonBuilderTool, DUNGEON_PIECES, DUNGEON_ROTATIONS } from "./DungeonBuilderTool.js";
import { SoundSystem } from "../core/SoundSystem.js";

export const STUDIO_PALETTE = [
  {
    categoria: "Alvenaria & Estrutura",
    icone: "🧱",
    itens: [
      { id: "talho_int_parede_reta_1x1", nome: "Parede Reta", icone: "🧱", rotPadrao: 90 },
      { id: "talho_int_parede_canto_1x1", nome: "Canto 90°", icone: "📐", rotPadrao: 90, isCorner: true },
      { id: "talho_int_pilar_gotico_1x1", nome: "Pilar Gótico", icone: "🏛", rotPadrao: 0 },
      { id: "talho_int_parede_ruina_vazio_1x1", nome: "Parede Ruína", icone: "💥", rotPadrao: 90 }
    ]
  },
  {
    categoria: "Aberturas & Portais",
    icone: "🚪",
    itens: [
      { id: "talho_int_portal_arqueado_1x1", nome: "Arco Simples", icone: "🚪", rotPadrao: 270 },
      { id: "talho_int_portas_duplas_madeira_ferro", nome: "Portas Duplas", icone: "⛩", rotPadrao: 270 }
    ]
  },
  {
    categoria: "Dispositivos & Anatomia",
    icone: "🥩",
    itens: [
      { id: "talho_disp_pedestal_evisceracao_1x1", nome: "Mesa Talho", icone: "🥩", rotPadrao: 0 },
      { id: "talho_disp_gaiola_vertical_humana_1x1", nome: "Jaula Humana", icone: "⛓", rotPadrao: 0 },
      { id: "talho_disp_gaiola_suspensa_2x2", nome: "Gaiola Suspensa", icone: "🪤", rotPadrao: 0 },
      { id: "talho_prop_estatua_guardiao_relevo_2x2", nome: "Guardião Relevo", icone: "🗿", rotPadrao: 0 },
      { id: "talho_prop_candelabro_gotico_teto", nome: "Candelabro Teto", icone: "🏮", rotPadrao: 0 },
      { id: "talho_prop_barril_sangue_1x1", nome: "Barril Sangue", icone: "🛢", rotPadrao: 0 },
      { id: "talho_prop_caixote_ossos_1x1", nome: "Caixa Ossos", icone: "📦", rotPadrao: 0 },
      { id: "talho_prop_estante_grimoires_1x1", nome: "Grimórios", icone: "📚", rotPadrao: 0 }
    ]
  },
  {
    categoria: "Pavimentação & Solo",
    icone: "🪨",
    itens: [
      { id: "terreno:dungeon_stone", nome: "Piso Cantaria", icone: "🪨", isTerrain: true, tipo: "dungeon_stone" },
      { id: "terreno:dungeon_ritual", nome: "Piso Ritual", icone: "🩸", isTerrain: true, tipo: "dungeon_ritual" },
      { id: "terreno:dark_grass", nome: "Solo Selvagem", icone: "🌲", isTerrain: true, tipo: "dark_grass" }
    ]
  }
];

class DungeonStudioClass {
  constructor() {
    this.ativo = false;
    this.threeEngine = null;
    this.grid = null;
    this.catalogo = null;
    this.onRequestSync = null;

    // Estado da Ferramenta
    this.ferramenta = "tile"; // "tile", "box", "corridor", "eraser", "inspect"
    this.boneSelecionado = "talho_int_parede_reta_1x1";
    this.rotacaoAtual = 90;
    this.terrenoSelecionado = "dungeon_stone";
    this.autoTilingAtivo = true;

    // Seleção de Área (Box / Corredor)
    this.dragStart = null;
    this.celulaInspecionada = null;

    // Ghost Preview 3D
    this.ghostGroup = null;
    this.ghostMaterial = null;
    this.currentHover = { gx: -1, gy: -1 };

    // Elementos DOM
    this.hudEl = null;
    this.dockAbaEl = null;
    this._listeners = [];
  }

  /**
   * Inicializa o módulo vinculando ao motor Three.js e à grade do jogo
   */
  init(threeEngine, grid, catalogo, onRequestSync) {
    this.threeEngine = threeEngine;
    this.grid = grid;
    this.catalogo = catalogo;
    this.onRequestSync = onRequestSync || (() => {
      if (this.threeEngine && typeof this.threeEngine.syncGrid === "function") {
        this.threeEngine.syncGrid(this.grid);
        this.threeEngine.markDirty(300);
      }
    });

    this._initGhostMesh();
    this._initAtalhosTeclado();
    this.montarDockJoaninha();
    this.montarFloatingHUD();

    console.log("[DungeonStudio] Módulo do Arquiteto do Vazio ancorado. Tecla F4 ou B para ativar.");
  }

  /**
   * Inicializa o grupo do holograma / ghost preview 3D
   */
  _initGhostMesh() {
    if (!this.threeEngine || !this.threeEngine.scene || typeof THREE === "undefined") return;

    this.ghostGroup = new THREE.Group();
    this.ghostGroup.name = "DungeonStudio_GhostGroup";
    this.ghostGroup.visible = false;
    this.threeEngine.scene.add(this.ghostGroup);

    this.ghostMaterial = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      wireframe: false,
      depthWrite: false
    });
  }

  /**
   * Registra atalhos de teclado (R para rotacionar, Del/X para borracha, B/F4 para alternar)
   */
  _initAtalhosTeclado() {
    if (typeof window === "undefined") return;
    const handler = (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

      // Alternar Modo Arquiteto: F4 ou Tecla B
      if (e.key === "F4" || ((e.key === "b" || e.key === "B") && !e.ctrlKey && !e.altKey && !e.shiftKey)) {
        e.preventDefault();
        this.toggle();
        return;
      }

      if (!this.ativo) return;

      // Rotacionar: Tecla R
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        this.rotacionar(90);
      }

      // Borracha: Tecla Delete ou X
      if (e.key === "Delete" || e.key === "x" || e.key === "X") {
        e.preventDefault();
        this.selecionarFerramenta("eraser");
      }

      // Modos de Pincel Numéricos: 1 = Tile, 2 = Box, 3 = Corredor, 4 = Inspetor
      if (e.key === "1") this.selecionarFerramenta("tile");
      if (e.key === "2") this.selecionarFerramenta("box");
      if (e.key === "3") this.selecionarFerramenta("corridor");
      if (e.key === "4") this.selecionarFerramenta("inspect");
    };

    window.addEventListener("keydown", handler);
    this._listeners.push({ el: window, evt: "keydown", fn: handler });
  }

  /**
   * Alterna a visibilidade do Estúdio
   */
  toggle() {
    if (this.ativo) {
      this.fechar();
    } else {
      this.abrir();
    }
  }

  /**
   * Abre o estúdio, desativa modo câmera livre (para permitir pintura direta) e exibe HUD
   */
  abrir() {
    this.ativo = true;
    if (this.hudEl) this.hudEl.style.display = "flex";
    if (this.ghostGroup) this.ghostGroup.visible = true;

    // Libera cliques do mouse para colocação direta no mapa
    if (this.threeEngine && typeof this.threeEngine.setModoCameraLivre === "function") {
      this.threeEngine.setModoCameraLivre(false);
    }

    this.atualizarGhostMesh();
    this.atualizarUI();
    if (SoundSystem && typeof SoundSystem.playToolSwitch === "function") {
      SoundSystem.playToolSwitch();
    }
    console.log("[DungeonStudio] Modo Arquiteto ATIVADO. Cliques diretos habilitados na grade.");
  }

  /**
   * Fecha o estúdio, restaura modo de navegação de câmera livre e remove preview 3D
   */
  fechar() {
    this.ativo = false;
    this.dragStart = null;
    if (this.hudEl) this.hudEl.style.display = "none";
    if (this.ghostGroup) this.ghostGroup.visible = false;

    // Restaura pan de câmera padrão ao fechar
    if (this.threeEngine && typeof this.threeEngine.setModoCameraLivre === "function") {
      this.threeEngine.setModoCameraLivre(true);
    }

    console.log("[DungeonStudio] Modo Arquiteto DESATIVADO.");
  }

  /**
   * Rotaciona a peça em passos de 90°
   */
  rotacionar(delta = 90) {
    this.rotacaoAtual = ((this.rotacaoAtual + delta) % 360 + 360) % 360;
    this.atualizarGhostMesh();
    this.atualizarUI();

    // Se houver célula inspecionada, rotaciona a peça existente nela imediatamente!
    if (this.celulaInspecionada && this.grid) {
      const { gx, gy } = this.celulaInspecionada;
      if (this.grid[gx] && this.grid[gx][gy] && this.grid[gx][gy].objeto) {
        this.grid[gx][gy].rotacao = this.rotacaoAtual;
        this.onRequestSync();
        if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
          this.threeEngine.markDirty(300);
        }
      }
    }

    if (SoundSystem && typeof SoundSystem.playRotate === "function") {
      SoundSystem.playRotate();
    }
  }

  /**
   * Define o bone ou piso atualmente selecionado
   */
  selecionarBone(item) {
    if (typeof item === "string") {
      // Procura na paleta
      for (const cat of STUDIO_PALETTE) {
        const found = cat.itens.find(i => i.id === item);
        if (found) {
          item = found;
          break;
        }
      }
    }

    if (!item) return;

    if (item.isTerrain) {
      this.boneSelecionado = item.id;
      this.terrenoSelecionado = item.tipo;
    } else {
      this.boneSelecionado = item.id;
      if (typeof item.rotPadrao === "number") {
        this.rotacaoAtual = item.rotPadrao;
      }
    }

    this.ferramenta = "tile";
    this.dragStart = null;
    this.atualizarGhostMesh();
    this.atualizarUI();

    if (SoundSystem && typeof SoundSystem.playToolSwitch === "function") {
      SoundSystem.playToolSwitch();
    }
  }

  /**
   * Define a ferramenta ativa
   */
  selecionarFerramenta(nome) {
    this.ferramenta = nome;
    this.dragStart = null;
    this.atualizarGhostMesh();
    this.atualizarUI();

    if (SoundSystem && typeof SoundSystem.playToolSwitch === "function") {
      SoundSystem.playToolSwitch();
    }
  }

  /**
   * Intercepta o hover na grade para posicionar o Ghost Mesh 3D
   */
  handleTileHover(gx, gy) {
    if (!this.ativo) return;
    this.currentHover = { gx, gy };

    if (!this.threeEngine || !this.ghostGroup) return;

    if (gx < 0 || gy < 0 || gx >= this.grid.length || gy >= this.grid[0].length) {
      this.ghostGroup.visible = false;
      return;
    }

    this.ghostGroup.visible = true;
    const wpos = this.threeEngine.gridToWorld(gx, gy, 0);

    let offsetX = 0;
    let offsetZ = 0;

    // Compensação coplanar de cantos (±7.625)
    if (this.boneSelecionado === "talho_int_parede_canto_1x1") {
      const rotNorm = ((Math.round(this.rotacaoAtual) % 360) + 360) % 360;
      const off = 7.625;
      if (rotNorm === 90) { offsetX += off; offsetZ += off; }
      else if (rotNorm === 0) { offsetX -= off; offsetZ += off; }
      else if (rotNorm === 270) { offsetX -= off; offsetZ -= off; }
      else if (rotNorm === 180) { offsetX += off; offsetZ -= off; }
    }

    this.ghostGroup.position.set(wpos.x + offsetX, wpos.y, wpos.z + offsetZ);
    this.ghostGroup.rotation.y = (this.rotacaoAtual || 0) * (Math.PI / 180);
  }

  /**
   * Atualiza a geometria do Ghost Mesh 3D clonando o bone selecionado
   */
  atualizarGhostMesh() {
    if (!this.ghostGroup || !this.threeEngine) return;

    // Limpa filhos anteriores
    while (this.ghostGroup.children.length > 0) {
      this.ghostGroup.remove(this.ghostGroup.children[0]);
    }

    if (this.ferramenta === "eraser") {
      // Indicador vermelho de remoção
      const geom = new THREE.BoxGeometry(19, 12, 19);
      const mat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65 });
      const box = new THREE.Mesh(geom, mat);
      box.position.y = 6;
      this.ghostGroup.add(box);
      return;
    }

    if (this.boneSelecionado.startsWith("terreno:")) {
      // Indicador plano de pavimento
      const geom = new THREE.PlaneGeometry(19.8, 19.8);
      geom.rotateX(-Math.PI / 2);
      const cor = this.boneSelecionado.includes("ritual") ? 0xdc2626 : 0x94a3b8;
      const mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55 });
      const plane = new THREE.Mesh(geom, mat);
      plane.position.y = 0.5;
      this.ghostGroup.add(plane);
      return;
    }

    // Busca o modelo FBX/GLB no cache do motor
    const fbxData = this.threeEngine.fbxCache ? this.threeEngine.fbxCache[this.boneSelecionado] : null;
    if (fbxData && fbxData.fbxObject) {
      const clone = fbxData.fbxObject.clone(true);
      const scale = (this.threeEngine.TILE_SIZE / 200.0);
      clone.scale.set(scale, scale, scale);

      // Substitui materiais por holograma âmbar
      clone.traverse((child) => {
        if (child.isMesh) {
          child.material = this.ghostMaterial;
        }
      });
      this.ghostGroup.add(clone);
    } else {
      // Geometria padrão cúbica enquanto carrega
      const geom = new THREE.BoxGeometry(18, 18, 18);
      const box = new THREE.Mesh(geom, this.ghostMaterial);
      box.position.y = 9;
      this.ghostGroup.add(box);
    }
  }

  /**
   * Processa o clique em uma célula da grade
   */
  handleTileClick(gx, gy, e) {
    if (!this.ativo || !this.grid) return false;
    if (gx < 0 || gy < 0 || gx >= this.grid.length || gy >= this.grid[0].length) return false;

    const cell = this.grid[gx][gy];

    // 1. MODO INSPETOR
    if (this.ferramenta === "inspect") {
      this.celulaInspecionada = { gx, gy, cell };
      if (cell.objeto) {
        this.boneSelecionado = cell.objeto;
        this.rotacaoAtual = cell.rotacao || 0;
      }
      this.atualizarUI();
      if (SoundSystem && typeof SoundSystem.playClick === "function") SoundSystem.playClick();
      return true;
    }

    // 2. MODO BORRACHA / DEMOLIR
    if (this.ferramenta === "eraser") {
      cell.objeto = null;
      cell.rotacao = 0;
      this.onRequestSync();
      if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
        this.threeEngine.markDirty(300);
      }
      if (SoundSystem && typeof SoundSystem.playDemolish === "function") SoundSystem.playDemolish();
      return true;
    }

    // 3. MODO PINCEL UNITÁRIO
    if (this.ferramenta === "tile") {
      if (this.boneSelecionado.startsWith("terreno:")) {
        cell.terreno = this.terrenoSelecionado;
      } else {
        cell.objeto = this.boneSelecionado;
        cell.rotacao = this.rotacaoAtual;
        // Se colocar parede num piso vazio, assegura o chão de pedra
        if (!cell.terreno || cell.terreno === "dark_grass") {
          cell.terreno = "dungeon_stone";
        }
      }
      this.onRequestSync();
      if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
        this.threeEngine.markDirty(300);
      }
      if (SoundSystem && typeof SoundSystem.playBuild === "function") SoundSystem.playBuild();
      return true;
    }

    // 4. MODO SALA RETANGULAR (BOX)
    if (this.ferramenta === "box") {
      if (!this.dragStart) {
        this.dragStart = { gx, gy };
        this.atualizarUI();
        return true;
      }

      // Segundo clique fecha a sala
      const x1 = Math.min(this.dragStart.gx, gx);
      const y1 = Math.min(this.dragStart.gy, gy);
      const w = Math.abs(this.dragStart.gx - gx) + 1;
      const h = Math.abs(this.dragStart.gy - gy) + 1;

      DungeonBuilderTool.buildRoom(this.grid, {
        x: x1,
        y: y1,
        width: w,
        height: h,
        floorType: this.terrenoSelecionado || 'dungeon_stone'
      });

      this.dragStart = null;
      this.onRequestSync();
      if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
        this.threeEngine.markDirty(300);
      }
      if (SoundSystem && typeof SoundSystem.playBuild === "function") SoundSystem.playBuild();
      this.atualizarUI();
      return true;
    }

    // 5. MODO CORREDOR
    if (this.ferramenta === "corridor") {
      if (!this.dragStart) {
        this.dragStart = { gx, gy };
        this.atualizarUI();
        return true;
      }

      DungeonBuilderTool.buildCorridor(
        this.grid,
        this.dragStart.gx,
        this.dragStart.gy,
        gx,
        gy,
        2,
        this.terrenoSelecionado || 'dungeon_stone'
      );

      this.dragStart = null;
      this.onRequestSync();
      if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
        this.threeEngine.markDirty(300);
      }
      if (SoundSystem && typeof SoundSystem.playBuild === "function") SoundSystem.playBuild();
      this.atualizarUI();
      return true;
    }

    return false;
  }

  /**
   * Exporta o Blueprint do mapa atual em formato JSON para download
   */
  exportarBlueprintJSON() {
    if (!this.grid || typeof document === "undefined") return;
    const blueprint = DungeonBuilderTool.exportBlueprint(this.grid, 'mapa_talho_personalizado');
    const jsonStr = JSON.stringify(blueprint, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `blueprint_${blueprint.id}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log("[DungeonStudio] Blueprint exportado com sucesso.");
  }

  /**
   * Importa um arquivo JSON de Blueprint e reconstrói a masmorra na tela
   */
  importarBlueprintJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const blueprint = JSON.parse(e.target.result);
        const ok = DungeonBuilderTool.importBlueprint(blueprint, this.grid);
        if (ok) {
          this.onRequestSync();
          if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
            this.threeEngine.markDirty(300);
          }
          console.log("[DungeonStudio] Blueprint importado com sucesso:", blueprint.nome);
        }
      } catch (err) {
        console.error("[DungeonStudio] Falha ao importar blueprint:", err);
      }
    };
    reader.readAsText(file);
  }

  /**
   * Limpa a grade completa para pavimento de cantaria
   */
  limparTudo() {
    if (!confirm("Deseja purificar o mapa e zerar todas as paredes da masmorra?")) return;
    DungeonBuilderTool.clearGrid(this.grid, 'dungeon_stone');
    this.onRequestSync();
    if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
      this.threeEngine.markDirty(300);
    }
  }

  /**
   * Carrega o preset oficial do Complexo do Talho (24x24)
   */
  carregarPresetTalho() {
    DungeonBuilderTool.generateGrandDungeon(this.grid, this.grid.length);
    this.onRequestSync();
    if (this.threeEngine && typeof this.threeEngine.markDirty === "function") {
      this.threeEngine.markDirty(300);
    }
  }

  /**
   * Constrói o HTML da 4ª aba na Joaninha (painelDebugSoberano)
   */
  montarDockJoaninha() {
    if (typeof document === "undefined") return;
    const abasFita = document.querySelector(".debug-abas-fita");
    const debugConteudo = document.querySelector(".debug-conteudo");
    if (!abasFita || !debugConteudo) return;

    // 1. Botão da Aba
    const btnTab = document.createElement("button");
    btnTab.className = "debug-tab-btn";
    btnTab.dataset.dtab = "arquiteto";
    btnTab.id = "btnTabDbgArquiteto";
    btnTab.innerHTML = "🏰 Estúdio Masmorra";
    btnTab.onclick = () => {
      document.querySelectorAll(".debug-tab-btn").forEach((b) => b.classList.remove("ativa"));
      document.querySelectorAll(".debug-aba-painel").forEach((p) => p.classList.remove("ativa"));
      btnTab.classList.add("ativa");
      const painel = document.getElementById("debugAba_arquiteto");
      if (painel) painel.classList.add("ativa");
      this.abrir();
    };
    abasFita.appendChild(btnTab);

    // 2. Painel de Conteúdo da Aba
    const painelEl = document.createElement("div");
    painelEl.className = "debug-aba-painel";
    painelEl.id = "debugAba_arquiteto";
    painelEl.innerHTML = `
      <div class="debug-secao-titulo">🏰 ESTÚDIO DO ARQUITETO · ATO II</div>
      <p style="font-size: 10px; color: #cbd5e1; margin-bottom: 8px;">
        Ferramenta de engenharia para posicionar paredes, cantos 90°, portais arqueados e dispositivos do Talho.
      </p>

      <div style="display: flex; gap: 6px; margin-bottom: 8px;">
        <button class="btn-acao destaque" id="btnDbgAtivarHUD" style="flex: 1; font-size: 10px;">
          ⚡ Ativar Barra de Construção
        </button>
        <button class="btn-acao" id="btnDbgGirar" style="font-size: 10px;">
          ↺ Girar 90° (Tecla R)
        </button>
      </div>

      <div class="debug-secao-titulo">PLANTAS & PRESETS</div>
      <div style="display: flex; gap: 6px; flex-wrap: wrap;">
        <button class="btn-acao" id="btnDbgExportarBP" style="flex: 1; font-size: 9.5px;">💾 Exportar JSON</button>
        <button class="btn-acao" id="btnDbgImportarBP" style="flex: 1; font-size: 9.5px;">📂 Importar JSON</button>
        <input type="file" id="inputDbgImportarBP" accept=".json" style="display: none;" />
        <button class="btn-acao" id="btnDbgPresetTalho" style="flex: 1; font-size: 9.5px;">⚡ Preset Talho 24x24</button>
        <button class="btn-acao perigo" id="btnDbgLimparTudo" style="flex: 1; font-size: 9.5px;">🧹 Limpar Mapa</button>
      </div>
    `;

    debugConteudo.appendChild(painelEl);
    this.dockAbaEl = painelEl;

    // Vincula ações da aba
    painelEl.querySelector("#btnDbgAtivarHUD").onclick = () => this.abrir();
    painelEl.querySelector("#btnDbgGirar").onclick = () => this.rotacionar(90);
    painelEl.querySelector("#btnDbgExportarBP").onclick = () => this.exportarBlueprintJSON();
    painelEl.querySelector("#btnDbgPresetTalho").onclick = () => this.carregarPresetTalho();
    painelEl.querySelector("#btnDbgLimparTudo").onclick = () => this.limparTudo();

    const inputFile = painelEl.querySelector("#inputDbgImportarBP");
    painelEl.querySelector("#btnDbgImportarBP").onclick = () => inputFile.click();
    inputFile.onchange = (e) => {
      if (e.target.files && e.target.files[0]) {
        this.importarBlueprintJSON(e.target.files[0]);
      }
    };
  }

  /**
   * Constrói a Barra Flutuante Soberana de Construção (Floating HUD)
   */
  montarFloatingHUD() {
    if (typeof document === "undefined") return;
    let hud = document.getElementById("estudioArquitetoHUD");
    if (hud) hud.remove();

    hud = document.createElement("div");
    hud.id = "estudioArquitetoHUD";
    hud.className = "estudio-arquiteto-hud";
    hud.style.display = "none";

    hud.innerHTML = `
      <div class="estudio-hud-cabecalho">
        <div class="estudio-hud-titulo">
          <span class="estudio-hud-icone">🏰</span>
          <strong>ESTÚDIO DO ARQUITETO</strong>
          <span class="badge-fase">ATO II · TALHO</span>
        </div>
        <div style="display: flex; gap: 6px; align-items: center;">
          <span class="hud-status-banner" id="hudStatusBanner" style="font-family: var(--fonte-mono); font-size: 9px; color: #fbbf24; background: rgba(0,0,0,0.5); padding: 2px 8px; border-radius: 3px; border: 1px solid rgba(251, 191, 36, 0.3);">Pincel Unitário Ativo</span>
          <button class="btn-fechar-hud" id="btnFecharEstudioHUD" title="Fechar Estúdio (F4 / B)">✕</button>
        </div>
      </div>

      <!-- MODOS DE PINCEL -->
      <div class="estudio-hud-linha">
        <span class="hud-label">PINCEL:</span>
        <button class="btn-tool-hud ativa" data-ferramenta="tile" title="Colocar peça única (Atalho: 1)">🖱 Unitário</button>
        <button class="btn-tool-hud" data-ferramenta="box" title="Arrastar para erguer sala 4 paredes (Atalho: 2)">📦 Sala</button>
        <button class="btn-tool-hud" data-ferramenta="corridor" title="Arrastar corredor de 2 tiles (Atalho: 3)">🚇 Corredor</button>
        <button class="btn-tool-hud perigo" data-ferramenta="eraser" title="Apagar peça do bloco (Atalho: Del / X)">🧹 Borracha</button>
        <button class="btn-tool-hud" data-ferramenta="inspect" title="Inspecionar célula (Atalho: 4)">🔍 Inspecionar</button>
      </div>

      <!-- BIBLIOTECA DE BONES / PEÇAS -->
      <div class="estudio-palette-container" id="estudioPaletteContainer">
        <!-- Injetado dinamicamente via renderPaletteItems() -->
      </div>

      <!-- CONTROLE DE ROTAÇÃO E ESTADO -->
      <div class="estudio-hud-rodape">
        <div class="hud-rotacao-controle">
          <span class="hud-label">ROTAÇÃO:</span>
          <button class="btn-rot-hud" id="btnHudRotMenos" title="Girar -90°">↺ -90°</button>
          <strong class="hud-rot-val" id="hudRotVal">90°</strong>
          <button class="btn-rot-hud" id="btnHudRotMais" title="Girar +90° (Tecla R)">↻ +90° (R)</button>
        </div>

        <div class="hud-acoes-blueprints">
          <button class="btn-bp-hud" id="btnHudExportarBP" title="Salvar Blueprint JSON">💾 Salvar JSON</button>
          <button class="btn-bp-hud" id="btnHudImportarBP" title="Carregar Blueprint JSON">📂 Abrir JSON</button>
          <button class="btn-bp-hud" id="btnHudPresetTalho" title="Resetar Masmorra Canônica">⚡ Masmorra Canônica</button>
        </div>
      </div>
    `;

    document.body.appendChild(hud);
    this.hudEl = hud;

    this._bindEventosHUD();
    this.renderPaletteItems();
  }

  /**
   * Renderiza os itens da paleta categorizados com botões no HUD
   */
  renderPaletteItems() {
    const container = document.getElementById("estudioPaletteContainer");
    if (!container) return;

    const botoesExistentes = container.querySelectorAll('.estudio-item-btn');
    if (botoesExistentes.length > 0) {
      botoesExistentes.forEach((btn) => {
        if (btn.dataset.boneId === this.boneSelecionado) {
          btn.classList.add("selecionado");
        } else {
          btn.classList.remove("selecionado");
        }
      });
      return;
    }

    container.innerHTML = "";

    STUDIO_PALETTE.forEach((cat) => {
      const catDiv = document.createElement("div");
      catDiv.className = "estudio-categoria-bloco";

      const catTitulo = document.createElement("div");
      catTitulo.className = "estudio-cat-titulo";
      catTitulo.innerHTML = `<span>${cat.icone}</span> ${cat.categoria}`;
      catDiv.appendChild(catTitulo);

      const gridDiv = document.createElement("div");
      gridDiv.className = "estudio-itens-grid";

      cat.itens.forEach((item) => {
        const btn = document.createElement("button");
        btn.className = "estudio-item-btn";
        btn.dataset.boneId = item.id;
        if (this.boneSelecionado === item.id) btn.classList.add("selecionado");
        btn.innerHTML = `<span class="item-btn-ico">${item.icone}</span> <span class="item-btn-txt">${item.nome}</span>`;
        btn.onclick = (e) => {
          e.stopPropagation();
          this.selecionarBone(item);
        };
        gridDiv.appendChild(btn);
      });

      catDiv.appendChild(gridDiv);
      container.appendChild(catDiv);
    });
  }

  /**
   * Liga os eventos e botões do HUD flutuante
   */
  _bindEventosHUD() {
    if (!this.hudEl) return;

    // Impede que cliques na barra de ferramentas atravessem para o mapa 3D
    const pararPropagacao = (e) => e.stopPropagation();
    this.hudEl.addEventListener('pointerdown', pararPropagacao);
    this.hudEl.addEventListener('mousedown', pararPropagacao);
    this.hudEl.addEventListener('click', pararPropagacao);

    // Fechar
    const btnFechar = this.hudEl.querySelector("#btnFecharEstudioHUD");
    if (btnFechar) btnFechar.onclick = () => this.fechar();

    // Pincéis
    this.hudEl.querySelectorAll(".btn-tool-hud").forEach((btn) => {
      btn.onclick = () => this.selecionarFerramenta(btn.dataset.ferramenta);
    });

    // Rotação
    const btnMenos = this.hudEl.querySelector("#btnHudRotMenos");
    if (btnMenos) btnMenos.onclick = () => this.rotacionar(-90);

    const btnMais = this.hudEl.querySelector("#btnHudRotMais");
    if (btnMais) btnMais.onclick = () => this.rotacionar(90);

    // Blueprints
    const btnExp = this.hudEl.querySelector("#btnHudExportarBP");
    if (btnExp) btnExp.onclick = () => this.exportarBlueprintJSON();

    const btnImp = this.hudEl.querySelector("#btnHudImportarBP");
    if (btnImp) {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json";
      input.style.display = "none";
      document.body.appendChild(input);
      input.onchange = (e) => {
        if (e.target.files && e.target.files[0]) this.importarBlueprintJSON(e.target.files[0]);
      };
      btnImp.onclick = () => input.click();
    }

    const btnPreset = this.hudEl.querySelector("#btnHudPresetTalho");
    if (btnPreset) btnPreset.onclick = () => this.carregarPresetTalho();
  }

  /**
   * Sincroniza classes ativas, status banner e rótulos do HUD
   */
  atualizarUI() {
    if (!this.hudEl) return;

    // Atualiza botões de ferramenta
    this.hudEl.querySelectorAll(".btn-tool-hud").forEach((btn) => {
      if (btn.dataset.ferramenta === this.ferramenta) {
        btn.classList.add("ativa");
      } else {
        btn.classList.remove("ativa");
      }
    });

    // Atualiza valor de rotação
    const rotVal = this.hudEl.querySelector("#hudRotVal");
    if (rotVal) rotVal.innerText = `${this.rotacaoAtual}°`;

    // Atualiza banner de instrução
    const banner = this.hudEl.querySelector("#hudStatusBanner");
    if (banner) {
      if (this.ferramenta === "tile") {
        banner.innerText = `Pincel: Clique na grade para posicionar (Roda/R para girar)`;
        banner.style.color = "#fbbf24";
      } else if (this.ferramenta === "box") {
        if (!this.dragStart) {
          banner.innerText = `Sala: Clique no 1º canto da câmara...`;
          banner.style.color = "#38bdf8";
        } else {
          banner.innerText = `Canto inicial em (${this.dragStart.gx}, ${this.dragStart.gy}). Clique no canto oposto!`;
          banner.style.color = "#a855f7";
        }
      } else if (this.ferramenta === "corridor") {
        if (!this.dragStart) {
          banner.innerText = `Corredor: Clique no ponto de partida...`;
          banner.style.color = "#38bdf8";
        } else {
          banner.innerText = `Início em (${this.dragStart.gx}, ${this.dragStart.gy}). Clique no término!`;
          banner.style.color = "#a855f7";
        }
      } else if (this.ferramenta === "eraser") {
        banner.innerText = `Borracha: Clique no bloco para eviscerar/demolir`;
        banner.style.color = "#f87171";
      } else if (this.ferramenta === "inspect") {
        banner.innerText = `Inspetor: Clique na célula para ler metadados`;
        banner.style.color = "#e2e8f0";
      }
    }

    // Atualiza seleção na paleta
    this.renderPaletteItems();
  }

  /**
   * Destrói elementos e remove listeners
   */
  destruir() {
    this._listeners.forEach(({ el, evt, fn }) => el.removeEventListener(evt, fn));
    this._listeners = [];

    if (this.hudEl) {
      this.hudEl.remove();
      this.hudEl = null;
    }
    if (this.ghostGroup && this.threeEngine && this.threeEngine.scene) {
      this.threeEngine.scene.remove(this.ghostGroup);
      this.ghostGroup = null;
    }
  }
}

export const DungeonStudioModule = new DungeonStudioClass();
