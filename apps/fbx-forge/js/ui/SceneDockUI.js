/**
 * SceneDockUI.js · Painel de Cena & Grafo Hierárquico de Nós (Estilo Godot 4)
 * 
 * Posicionado no painel lateral esquerdo (Dock Scene), exibe o verdadeiro grafo
 * de nós (Scene Graph) com suporte a agrupamento Pai/Filho, camadas de luz,
 * colisores, chamadas/scripts de ação e marcador PlayerSpawn:
 * 
 * - MODO CENA DO ATO:
 *   • Nó Raiz: 🏛️ Nome da Cena Ativa (ex: Estrato I · Cripta dos Ossos)
 *   • 📁 Iluminação & Frestas (Luar Direcional, Luz Ambiente)
 *   • 📁 Pavimentação & Terreno (Agrupador colapsável dos blocos de piso)
 *   • 📁 Estrutura & Paredes (Paredes, cantos e portais instanciados no mapa)
 *   • 📁 Dispositivos & Mobiliário (Entidades com nós filhos de Mesh, Luz e Ações)
 *   • ⚔️ PlayerSpawn (Marker3D de nascimento do jogador)
 * 
 * - MODO PEÇA SOLO (DISSECAÇÃO):
 *   • Nó Raiz: 🦴 Bone Master (Nome do modelo inspecionado)
 *   • 🔹 MeshInstance3D (Sub-malhas individuais com visibilidade e vértices)
 *   • 💡 Light3D (OmniLight3D / SpotLight3D anexadas)
 *   • 🛡️ CollisionShape3D (Footprint do grid)
 */

export class SceneDockUI {
  constructor({
    container,
    viewer,
    catalog,
    projectGovernance = null,
    lightLayersUI = null,
    sceneTreeUI = null,
    listUI = null,
    modal = null,
    getViewMode = null,
    onNodeSelected = null,
    onNodeDoubleClicked = null
  }) {
    this.container = container;
    this.viewer = viewer;
    this.catalog = catalog;
    this.projectGovernance = projectGovernance;
    this.lightLayersUI = lightLayersUI;
    this.sceneTreeUI = sceneTreeUI;
    this.listUI = listUI;
    this.modal = modal;
    this.getViewMode = getViewMode;
    this.onNodeSelected = onNodeSelected;
    this.onNodeDoubleClicked = onNodeDoubleClicked;

    this.selectedNodeId = null;
    this.selectedNodeType = null; // 'root' | 'group' | 'object' | 'mesh' | 'light' | 'collision' | 'spawn'
    this.selectedNodeName = '';
    this.searchQuery = '';
    
    // Grupos colapsáveis por padrão na Cena
    this.expandedFolders = new Set(['group_props', 'group_structure', 'group_lights']);
    this.expandedObjects = new Set();
    this.hiddenFolders = new Set();
    this.hiddenNodes = new Set();

    this._eventListeners = [];
    this._inspectorListeners = [];

    this._defaultPlayerConfig = {
      name: 'Ceifador Carniçal',
      speed: 6.0,
      position: [0, 0, 0],
      model: {
        file: 'tier2_ceifador_carnical.fbx',
        name: 'Ceifador Carniçal (Tier 2)',
        scale: 1.0,
        offsetY: 0.0,
        castShadow: true
      },
      animation: {
        defaultAnim: 'idle',
        speed: 1.0
      },
      light: {
        name: 'Luz Âmbar da Tocha',
        color: '#f59e0b',
        energy: 2.4,
        range: 18.0,
        attenuation: 1.5,
        shadow: true,
        flicker: true
      },
      camera: {
        projection: 'isometric_2_1',
        size: 28.0,
        pitch: 35.264,
        yaw: 45.0,
        targetY: 1.2
      },
      collision: {
        shape: 'capsule',
        radius: 0.6,
        height: 1.8,
        offsetY: 1.2
      }
    };

    this._init();
  }

  _clearInspectorListeners() {
    for (const { element, event, handler } of this._inspectorListeners) {
      if (element) element.removeEventListener(event, handler);
    }
    this._inspectorListeners = [];
  }

  _addInspectorListener(element, event, handler) {
    if (!element) return;
    element.addEventListener(event, handler);
    this._inspectorListeners.push({ element, event, handler });
  }

  _getPlayerConfig() {
    const master = this.viewer?.currentModel;
    const defaults = JSON.parse(JSON.stringify(this._defaultPlayerConfig));
    if (!master) return defaults;
    if (!master.userData) master.userData = {};
    if (!master.userData.playerConfig) {
      master.userData.playerConfig = defaults;
    } else {
      const p = master.userData.playerConfig;
      if (!p.model) p.model = { ...defaults.model };
      if (!p.animation) p.animation = { ...defaults.animation };
      if (!p.light) p.light = { ...defaults.light };
      if (!p.camera) p.camera = { ...defaults.camera };
      if (!p.collision) p.collision = { ...defaults.collision };
      else {
        p.collision.shape = p.collision.shape || defaults.collision.shape;
        p.collision.radius = Number(p.collision.radius) || defaults.collision.radius;
        p.collision.height = Number(p.collision.height) || defaults.collision.height;
        p.collision.offsetY = (p.collision.offsetY !== undefined) ? Number(p.collision.offsetY) : defaults.collision.offsetY;
      }
      if (!Array.isArray(p.position)) p.position = [0, 0, 0];
    }
    return master.userData.playerConfig;
  }

  _init() {
    if (!this.container) return;
    this._buildSkeleton();
    this._bindEvents();
    this.render();
  }

  _addListener(element, event, handler) {
    if (!element) return;
    element.addEventListener(event, handler);
    this._eventListeners.push({ element, event, handler });
  }

  _buildSkeleton() {
    this.container.innerHTML = `
      <div class="bone-scene-dock-wrapper" style="display: flex; flex-direction: column; height: 100%; width: 100%; background: #0c0d14; color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        
        <!-- BARRA DE FERRAMENTAS DO SCENE DOCK -->
        <div class="bone-scene-toolbar" style="display: flex; gap: 4px; padding: 6px; background: #131620; border-bottom: 1px solid #1e2436; align-items: center; flex-wrap: wrap;">
          <!-- BOTÃO ADICIONAR NÓ (DROPDOWN ESTILO GODOT) -->
          <div class="bone-add-node-wrap" style="position: relative;">
            <button id="btnSceneAddNode" class="bone-icon-btn" title="Adicionar Nó à Cena (Godot)" style="font-size: 0.72rem; padding: 3px 8px; color: #4ade80; border-color: rgba(74, 222, 128, 0.4); font-weight: bold;">
              + Nó ▾
            </button>
            <div id="sceneAddNodeDropdown" style="display: none; position: absolute; top: 100%; left: 0; margin-top: 2px; background: #11141e; border: 1px solid #334155; border-radius: 4px; box-shadow: 0 4px 16px rgba(0,0,0,0.8); z-index: 100; min-width: 170px; padding: 4px 0;">
              <div class="scene-dropdown-opt" data-type="omni_light" style="padding: 6px 10px; font-size: 0.68rem; color: #fbbf24; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                <span>💡</span> OmniLight3D
              </div>
              <div class="scene-dropdown-opt" data-type="spot_light" style="padding: 6px 10px; font-size: 0.68rem; color: #38bdf8; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                <span>🔦</span> SpotLight3D
              </div>
              <div class="scene-dropdown-opt" data-type="player_spawn" style="padding: 6px 10px; font-size: 0.68rem; color: #f43f5e; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                <span>⚔️</span> PlayerSpawn
              </div>
              <div class="scene-dropdown-opt" data-type="collision_shape" style="padding: 6px 10px; font-size: 0.68rem; color: #a3e635; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                <span>🛡️</span> CollisionShape3D
              </div>
            </div>
          </div>

          <button id="btnSceneRestoreVis" class="bone-icon-btn" title="Restaurar Visibilidade Geral de Malhas e Nós" style="font-size: 0.72rem; padding: 3px 6px;">
            👁️ Todas
          </button>
          
          <button id="btnSceneFocusNode" class="bone-icon-btn" title="Focar Câmera no Nó Selecionado [F]" style="font-size: 0.72rem; padding: 3px 6px; color: #38bdf8;">
            🎯 Focar (F)
          </button>

          <button id="btnSceneDeleteNode" class="bone-icon-btn" title="Remover Nó Selecionado" style="font-size: 0.72rem; padding: 3px 6px; color: #ef4444;" disabled>
            🗑️ Excluir
          </button>

          <span id="sceneTotalNodesBadge" style="margin-left: auto; font-size: 0.62rem; color: #94a3b8; background: #1a1e2e; padding: 2px 6px; border-radius: 3px;">
            0 nós
          </span>
        </div>

        <!-- BUSCA RÁPIDA DE NÓS NA HIERARQUIA -->
        <div style="padding: 6px; background: rgba(0,0,0,0.25); border-bottom: 1px solid #1e2436;">
          <input type="text" id="sceneNodeSearchInput" class="bone-search-input" placeholder="Filtrar nós da cena ativa..." style="width: 100%; font-size: 0.68rem; padding: 4px 6px; height: 26px; border-radius: 3px; background: #080a10; border: 1px solid #222634; color: #f8fafc;" />
        </div>

        <!-- ÁRVORE VIVA DE NÓS (SCENE TREE GRAPH) -->
        <div id="sceneTreeScrollArea" style="flex: 1; overflow-y: auto; overflow-x: hidden; padding: 6px 4px; display: flex; flex-direction: column; gap: 2px;">
          <div style="padding: 20px; text-align: center; color: #64748b; font-size: 0.7rem;">
            Nenhum modelo ou cena ativa no Santuário 3D.
          </div>
        </div>

        <!-- RODAPÉ DE STATUS DO NÓ SELECIONADO -->
        <div id="sceneNodeFooter" style="padding: 6px; background: #090b12; border-top: 1px solid #1e2436; display: flex; justify-content: space-between; align-items: center; font-size: 0.65rem;">
          <div style="display: flex; align-items: center; gap: 6px; overflow: hidden;">
            <span id="sceneFooterIcon" style="font-size: 0.85rem;">🌲</span>
            <span id="sceneFooterNodeName" style="color: #cbd5e1; font-weight: bold; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px;">Nenhum nó ativo</span>
          </div>
          <span id="sceneFooterNodeType" style="color: #64748b;">-</span>
        </div>

      </div>
    `;
  }

  _bindEvents() {
    const btnSceneAddNode = this.container.querySelector('#btnSceneAddNode');
    const dropdown = this.container.querySelector('#sceneAddNodeDropdown');
    const btnSceneRestoreVis = this.container.querySelector('#btnSceneRestoreVis');
    const btnSceneFocusNode = this.container.querySelector('#btnSceneFocusNode');
    const btnSceneDeleteNode = this.container.querySelector('#btnSceneDeleteNode');
    const searchInput = this.container.querySelector('#sceneNodeSearchInput');

    if (btnSceneAddNode && dropdown) {
      this._addListener(btnSceneAddNode, 'click', (e) => {
        e.stopPropagation();
        dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
      });

      this._addListener(document, 'click', () => {
        dropdown.style.display = 'none';
      });

      const options = dropdown.querySelectorAll('.scene-dropdown-opt');
      options.forEach(opt => {
        this._addListener(opt, 'click', (e) => {
          e.stopPropagation();
          dropdown.style.display = 'none';
          const type = opt.dataset.type;
          this.handleAddNode(type);
        });
      });
    }

    if (btnSceneRestoreVis) {
      this._addListener(btnSceneRestoreVis, 'click', () => {
        this.hiddenFolders.clear();
        this.hiddenNodes.clear();
        if (this.sceneTreeUI && typeof this.sceneTreeUI.handleRestoreAllVisibility === 'function') {
          this.sceneTreeUI.handleRestoreAllVisibility();
        }
        if (this.viewer && this.viewer.currentModel) {
          this.viewer.currentModel.visible = true;
          this.viewer.currentModel.traverse((child) => {
            child.visible = true;
          });
        }
        if (this.viewer && this.viewer.playerHeroGroup) {
          this.viewer.playerHeroGroup.visible = true;
          this.viewer.playerHeroGroup.traverse((child) => {
            child.visible = true;
          });
        }
        if (this.viewer && this.viewer.customLightGroup) {
          this.viewer.customLightGroup.visible = true;
        }
        if (this.viewer && this.viewer.lights) {
          if (this.viewer.lights.ambient) this.viewer.lights.ambient.visible = true;
          if (this.viewer.lights.key) this.viewer.lights.key.visible = true;
        }
        this.render();
        if (this.modal) this.modal.showToast('Visibilidade restaurada para todas as camadas e nós.', 'success');
      });
    }

    if (btnSceneFocusNode) {
      this._addListener(btnSceneFocusNode, 'click', () => {
        this.handleFocusSelectedNode();
      });
    }

    if (btnSceneDeleteNode) {
      this._addListener(btnSceneDeleteNode, 'click', () => {
        this.handleDeleteSelectedNode();
      });
    }

    if (searchInput) {
      this._addListener(searchInput, 'input', (e) => {
        this.searchQuery = (e.target.value || '').trim().toLowerCase();
        this.render();
      });
    }
  }

  handleAddNode(type) {
    if (type === 'omni_light' || type === 'spot_light') {
      if (this.lightLayersUI) {
        const lightGodotType = (type === 'omni_light') ? 'OmniLight3D' : 'SpotLight3D';
        this.lightLayersUI.addLightNode(lightGodotType);
        this.render();
        if (this.modal) this.modal.showToast(`Nó ${lightGodotType} adicionado à cena!`, 'gold');
      }
    } else if (type === 'player_spawn') {
      const activeItem = this.catalog ? this.catalog.getSelectedItem() : null;
      if (activeItem) {
        activeItem.playerSpawn = {
          position: [0, 0, 0],
          rotation: [0, 0, 0]
        };
        this.render();
        if (this.modal) this.modal.showToast('Nó PlayerSpawn ancorado na cena!', 'success');
      }
    } else if (type === 'collision_shape') {
      const activeItem = this.catalog ? this.catalog.getSelectedItem() : null;
      if (activeItem) {
        activeItem.footprint = activeItem.footprint || '1x1';
        this.render();
        if (this.modal) this.modal.showToast(`Colisor 3D atualizado (${activeItem.footprint})`, 'gold');
      }
    }
  }

  handleFocusSelectedNode() {
    if (!this.viewer) return;

    if (this.selectedNodeType === 'root') {
      if (this.viewer.currentModel) {
        this.viewer.fitCameraToModel(this.viewer.currentModel);
        if (this.modal) this.modal.showToast('🎯 Foco na Cena Completa [F]', 'gold');
      }
      return;
    }

    let target = this.viewer.selectedNode;
    if (!target && this.selectedNodeId && this.viewer.currentModel) {
      this.viewer.currentModel.traverse((child) => {
        if (!target && (child.uuid === this.selectedNodeId || child.name === this.selectedNodeId)) {
          target = child;
        }
      });
    }

    if (!target) {
      target = this.viewer.currentModel;
    }

    if (target) {
      this.viewer.fitCameraToModel(target);
      if (this.modal) {
        const name = target.name || 'Objeto Selecionado';
        this.modal.showToast(`🎯 Câmera focada em: "${name}" [F]`, 'gold');
      }
    } else if (typeof this.viewer.resetCamera === 'function') {
      this.viewer.resetCamera();
    }
  }

  handleDeleteSelectedNode() {
    if (!this.selectedNodeId) return;

    if (this.selectedNodeType === 'light' && this.lightLayersUI) {
      const lightIdx = parseInt(this.selectedNodeId.replace('light_', ''), 10);
      if (!isNaN(lightIdx)) {
        this.lightLayersUI.removeLightNode(lightIdx);
        this.selectedNodeId = null;
        this.render();
      }
    } else if (this.selectedNodeType === 'spawn') {
      const activeItem = this.catalog ? this.catalog.getSelectedItem() : null;
      if (activeItem) {
        delete activeItem.playerSpawn;
        this.selectedNodeId = null;
        this.render();
        if (this.modal) this.modal.showToast('Marcador PlayerSpawn removido.', 'gold');
      }
    } else if (this.selectedNodeType === 'object') {
      // Remove objeto instanciado na cena com purga profunda de memória (Zero Memory Leak)
      if (this.viewer && this.viewer.currentModel) {
        const toRemove = this.viewer.currentModel.children.find(
          c => c.uuid === this.selectedNodeId || c.name === this.selectedNodeId
        );
        if (toRemove) {
          if (this.viewer.transformControls && this.viewer.transformControls.object === toRemove) {
            this.viewer.transformControls.detach();
          }
          this.viewer.currentModel.remove(toRemove);
          toRemove.traverse((child) => {
            if (child.isMesh) {
              if (child.geometry) child.geometry.dispose();
              if (child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach(m => {
                  if (m.map) m.map.dispose();
                  m.dispose();
                });
              }
            }
            if (child.isLight && typeof child.dispose === 'function') {
              child.dispose();
            }
          });
          if (this.viewer.selectedNode === toRemove) this.viewer.deselectNode();
          this.hiddenNodes.delete(toRemove.uuid);
          this.selectedNodeId = null;
          this.selectedNodeType = null;
          this.selectedNodeName = '';
          this.render();
          if (this.modal) this.modal.showToast(`Nó '${toRemove.name}' purgado da cena e da memória.`, 'blood');
        }
      }
    } else if (this.selectedNodeType === 'mesh' && this.sceneTreeUI) {
      if (typeof this.sceneTreeUI.handleDeleteSelectedNode === 'function') {
        this.sceneTreeUI.handleDeleteSelectedNode();
        this.selectedNodeId = null;
        this.render();
      }
    }
  }

  render() {
    const scrollArea = this.container.querySelector('#sceneTreeScrollArea');
    const badge = this.container.querySelector('#sceneTotalNodesBadge');
    if (!scrollArea) return;

    const currentModel = this.viewer ? this.viewer.currentModel : null;
    const isActScene = Boolean(
      (this.getViewMode && this.getViewMode() === 'act_scene') ||
      (currentModel && (currentModel.userData?.isMasterScene || (currentModel.name || '').startsWith('MasterScene_')))
    );

    if (isActScene && currentModel) {
      this._renderActSceneTree(scrollArea, badge, currentModel);
    } else {
      this._renderSoloPieceTree(scrollArea, badge, currentModel);
    }
  }

  /**
   * MODO CENA DO ATO · HIERARQUIA CANÔNICA DE NÓS (ESTILO GODOT 4)
   * Organiza o grafo por grupos lógicos: Ambiente/Luzes, Terreno, Paredes e Objetos/Dispositivos
   */
  _renderActSceneTree(scrollArea, badge, masterScene) {
    scrollArea.innerHTML = '';

    const sceneDesc = this.projectGovernance ? this.projectGovernance.getActiveSceneDescriptor() : null;
    const game = this.catalog ? this.catalog.currentGame : 'dungeon';
    const sceneName = sceneDesc?.nome || `${game.toUpperCase()} · Cena Principal`;

    // 1. NÓ RAIZ DA CENA (PackedScene / Node3D)
    const isRootSelected = (this.selectedNodeId === 'scene_root');
    const rootEl = document.createElement('div');
    rootEl.className = `bone-scene-node-row ${isRootSelected ? 'selected' : ''}`;
    rootEl.style.cssText = `
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 8px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.72rem;
      color: ${isRootSelected ? '#fbbf24' : '#f8fafc'};
      background: ${isRootSelected ? 'rgba(251, 191, 36, 0.18)' : 'rgba(255, 255, 255, 0.04)'};
      border-left: ${isRootSelected ? '3px solid #fbbf24' : '3px solid transparent'};
      font-weight: bold;
    `;
    rootEl.innerHTML = `
      <span style="font-size: 0.65rem; color: #fbbf24;">▼</span>
      <span style="font-size: 0.9rem;">🏛️</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${sceneName}</span>
      <span style="font-size: 0.58rem; color: #fbbf24; background: rgba(251,191,36,0.15); padding: 1px 5px; border-radius: 2px;">Cena Godot</span>
    `;
    rootEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectNode('scene_root', 'root', sceneName, masterScene);
    });
    scrollArea.appendChild(rootEl);

    // Contêiner de Nós da Cena
    const sceneNodesWrapper = document.createElement('div');
    sceneNodesWrapper.style.cssText = 'display: flex; flex-direction: column; gap: 2px; margin-left: 10px; border-left: 1px dashed rgba(255,255,255,0.08); padding-left: 6px; margin-top: 3px;';

    // Separação em Grupos Ontológicos
    const groupTerrainNodes = [];
    const groupStructureNodes = [];
    const groupNpcNodes = [];
    const groupPropsNodes = [];
    let lightCount = 0;

    for (const child of masterScene.children) {
      if (child.userData?.isTerrainLayer || (child.name || '').startsWith('Camada_Terrenos_')) {
        groupTerrainNodes.push(child);
        continue;
      }

      const cleanId = String(child.userData?.modelId || child.name || '').toLowerCase().replace(/\.[^/.]+$/, '');
      const isNpcOrHostile = (
        cleanId.includes('infectado') ||
        cleanId.includes('monstro') ||
        cleanId.includes('mordecai') ||
        cleanId.includes('ceifador') ||
        cleanId.includes('cria') ||
        child.userData?.category === 'LEGIAO' ||
        child.userData?.category === 'INIMIGOS'
      );

      const isWallOrStructure = (
        cleanId.includes('parede') ||
        cleanId.includes('portal') ||
        cleanId.includes('porta') ||
        cleanId.includes('pilar') ||
        cleanId.includes('muro') ||
        cleanId.includes('canto') ||
        cleanId.includes('grade')
      );

      if (isNpcOrHostile) {
        groupNpcNodes.push(child);
      } else if (isWallOrStructure) {
        groupStructureNodes.push(child);
      } else {
        groupPropsNodes.push(child);
      }
    }

    let totalNodesCount = 1 + masterScene.children.length;

    // 2. PASTA 1: ILUMINAÇÃO & AMBIENTE (Luar, DirectionalLight, Ambient)
    this._renderFolderGroup(sceneNodesWrapper, {
      id: 'group_lights',
      icon: '💡',
      title: 'Iluminação & Ambiente',
      countLabel: '3 nós de luz',
      color: '#fbbf24',
      targetObjects: [],
      renderChildren: (container) => {
        this._renderSubItemRow(container, {
          icon: '☀️',
          title: 'DirectionalLight3D (Luar Isométrico)',
          badge: 'Sombra PCF',
          color: '#cbd5e1',
          onClick: () => this.selectNode('light_moon', 'light', 'DirectionalLight3D Luar')
        });
        this._renderSubItemRow(container, {
          icon: '🕯️',
          title: 'AmbientLight (Penumbra Cripta)',
          badge: '0.75x',
          color: '#94a3b8',
          onClick: () => this.selectNode('light_ambient', 'light', 'AmbientLight Penumbra')
        });
      }
    });

    // 3. PASTA 2: PAVIMENTAÇÃO & TERRENO (Agrupador colapsável dos blocos de piso)
    if (groupTerrainNodes.length > 0) {
      const terrainLayer = groupTerrainNodes[0];
      const tileCount = terrainLayer.children ? terrainLayer.children.length : 0;
      this._renderFolderGroup(sceneNodesWrapper, {
        id: 'group_terrain',
        icon: '🪨',
        title: 'Pavimentação & Terreno',
        countLabel: `${tileCount} tiles`,
        color: '#94a3b8',
        targetObjects: groupTerrainNodes,
        renderChildren: (container) => {
          this._renderSubItemRow(container, {
            icon: '🏁',
            title: 'Grid 24×24 (96m² Solo de Cantaria)',
            badge: '4.0m tile',
            color: '#64748b',
            onClick: () => this.selectNode(terrainLayer.uuid, 'group', 'Camada de Terrenos', terrainLayer)
          });
        }
      });
    }

    // 4. PASTA 3: ESTRUTURAS & PAREDES (Paredes, cantos e abóbadas)
    if (groupStructureNodes.length > 0) {
      this._renderFolderGroup(sceneNodesWrapper, {
        id: 'group_structure',
        icon: '🧱',
        title: 'Estruturas & Paredes',
        countLabel: `${groupStructureNodes.length} nós`,
        color: '#38bdf8',
        targetObjects: groupStructureNodes,
        renderChildren: (container) => {
          for (const wallNode of groupStructureNodes) {
            this._renderSceneEntityNode(container, wallNode, '🧱');
          }
        }
      });
    }

    // 5. PASTA 4: LEGIÃO & INIMIGOS (Infectados, Shamblers, Runners, Monstros FBX)
    if (groupNpcNodes.length > 0) {
      this._renderFolderGroup(sceneNodesWrapper, {
        id: 'group_npcs',
        icon: '🧟',
        title: 'Legião & NPCs Hostis',
        countLabel: `${groupNpcNodes.length} entidades`,
        color: '#f43f5e',
        targetObjects: groupNpcNodes,
        renderChildren: (container) => {
          for (const npcNode of groupNpcNodes) {
            this._renderSceneEntityNode(container, npcNode, '🧟');
          }
        }
      });
    }

    // 6. PASTA 5: DISPOSITIVOS & MOBILIÁRIO (Candelabros, caixas, postes, carros)
    if (groupPropsNodes.length > 0) {
      this._renderFolderGroup(sceneNodesWrapper, {
        id: 'group_props',
        icon: '📦',
        title: 'Dispositivos & Mobiliário',
        countLabel: `${groupPropsNodes.length} entidades`,
        color: '#c084fc',
        targetObjects: groupPropsNodes,
        renderChildren: (container) => {
          for (const propNode of groupPropsNodes) {
            this._renderSceneEntityNode(container, propNode, '📦');
          }
        }
      });
    }

    // 6. NÓ DO PLAYER HERO (CharacterBody3D canônico com Modelo, Animações, Tocha e Câmera Filha)
    totalNodesCount++;
    const pCfg = this._getPlayerConfig();
    const isPlayerExpanded = this.expandedObjects.has('player_hero_node');
    const isPlayerSelected = (this.selectedNodeId === 'player_hero_node');
    const isPlayerVisible = this.viewer?.playerHeroGroup ? (this.viewer.playerHeroGroup.visible !== false && !this.hiddenNodes.has('player_hero_node')) : true;
    const playerEl = document.createElement('div');
    playerEl.className = `bone-scene-node-row ${isPlayerSelected ? 'selected' : ''}`;
    playerEl.setAttribute('data-node-id', 'player_hero_node');
    playerEl.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 4px 6px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 0.68rem;
      color: ${isPlayerSelected ? '#f43f5e' : '#fda4af'};
      background: ${isPlayerSelected ? 'rgba(244, 63, 94, 0.2)' : 'rgba(244, 63, 94, 0.05)'};
      border-left: ${isPlayerSelected ? '2px solid #f43f5e' : '2px solid transparent'};
      opacity: ${isPlayerVisible ? '1' : '0.45'};
      font-weight: 600;
    `;
    const arrowPlayer = isPlayerExpanded ? '▼' : '▶';
    const heroTitle = `PlayerHero (${pCfg.name || 'Ceifador Carniçal'})`;
    playerEl.innerHTML = `
      <span class="tree-arrow-toggle" style="font-size: 0.58rem; color: #f43f5e; width: 10px; text-align: center;">${arrowPlayer}</span>
      <span style="font-size: 0.8rem; color: #f43f5e;">⚔️</span>
      <span class="node-title-span" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${heroTitle}</span>
      <button type="button" class="tree-player-vis-toggle" style="background: none; border: none; cursor: pointer; font-size: 0.65rem; padding: 0 3px; color: ${isPlayerVisible ? '#f43f5e' : '#64748b'}; margin-right: 2px;" title="${isPlayerVisible ? 'Ocultar avatar' : 'Exibir avatar'}">
        ${isPlayerVisible ? '👁️' : '🕶️'}
      </button>
      <span style="font-size: 0.55rem; color: #f43f5e; background: rgba(244,63,94,0.18); padding: 1px 4px; border-radius: 2px;">CharacterBody3D</span>
    `;

    const playerVisBtn = playerEl.querySelector('.tree-player-vis-toggle');
    if (playerVisBtn) {
      playerVisBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.viewer && this.viewer.playerHeroGroup) {
          const nextVis = this.viewer.playerHeroGroup.visible === false;
          this.viewer.playerHeroGroup.visible = nextVis;
          if (nextVis) this.hiddenNodes.delete('player_hero_node');
          else this.hiddenNodes.add('player_hero_node');
          this.render();
        }
      });
    }

    const arrowToggle = playerEl.querySelector('.tree-arrow-toggle');
    if (arrowToggle) {
      arrowToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isPlayerExpanded) this.expandedObjects.delete('player_hero_node');
        else this.expandedObjects.add('player_hero_node');
        this.render();
      });
    }

    playerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectNode('player_hero_node', 'player_hero', heroTitle, pCfg);
    });

    sceneNodesWrapper.appendChild(playerEl);

    // Filhos do Player: VisualModel, AnimationTree, TorchLight, Camera3D, CollisionShape3D
    if (isPlayerExpanded) {
      const subPlayer = document.createElement('div');
      subPlayer.style.cssText = 'display: flex; flex-direction: column; gap: 2px; margin-left: 14px; border-left: 1px dashed rgba(244, 63, 94, 0.35); padding-left: 6px; margin-top: 2px;';

      // 1. VisualModel (FBX / SkinnedMesh)
      const visualTitle = `VisualModel (${pCfg.model?.file || 'tier2_ceifador_carnical.fbx'})`;
      this._renderSubItemRow(subPlayer, {
        id: 'player_visual',
        icon: '🔹',
        title: visualTitle,
        badge: 'SkinnedMesh',
        color: '#f43f5e',
        onClick: () => this.selectNode('player_visual', 'player_visual', visualTitle, pCfg.model)
      });

      // 2. AnimationPlayer (Mixamo Rig)
      const animTitle = `AnimationPlayer (${pCfg.animation?.defaultAnim || 'idle'}, walk, attack)`;
      this._renderSubItemRow(subPlayer, {
        id: 'player_anim',
        icon: '🎭',
        title: animTitle,
        badge: 'Mixamo',
        color: '#c084fc',
        onClick: () => this.selectNode('player_anim', 'player_anim', animTitle, pCfg.animation)
      });

      // 3. TorchLight (OmniLight3D)
      const lightTitle = `TorchLight (${pCfg.light?.name || 'Luz Âmbar'} ${pCfg.light?.energy || 2.4}x)`;
      this._renderSubItemRow(subPlayer, {
        id: 'player_light',
        icon: '🕯️',
        title: lightTitle,
        badge: 'OmniLight3D',
        color: '#fbbf24',
        onClick: () => this.selectNode('player_light', 'player_light', lightTitle, pCfg.light)
      });

      // 4. Camera3D (CameraRig Isométrica 2:1 Filha do Player!)
      const camProjText = (pCfg.camera?.projection === 'isometric_2_1') ? 'Isométrica 2:1' : 'Perspectiva';
      const camTitle = `Camera3D (${camProjText} size=${pCfg.camera?.size || 28})`;
      this._renderSubItemRow(subPlayer, {
        id: 'player_camera',
        icon: '🎥',
        title: camTitle,
        badge: 'Camera3D',
        color: '#38bdf8',
        onClick: () => this.selectNode('player_camera', 'player_camera', camTitle, pCfg.camera)
      });

      // 5. CollisionShape3D (Cápsula Física)
      const colTitle = `CollisionShape3D (${pCfg.collision?.shape || 'Cápsula'} ${pCfg.collision?.radius || 0.6}×${pCfg.collision?.height || 1.8})`;
      this._renderSubItemRow(subPlayer, {
        id: 'player_col',
        icon: '🛡️',
        title: colTitle,
        badge: 'Física',
        color: '#a3e635',
        onClick: () => this.selectNode('player_col', 'player_col', colTitle, pCfg.collision)
      });

      sceneNodesWrapper.appendChild(subPlayer);
    }

    scrollArea.appendChild(sceneNodesWrapper);

    if (badge) {
      badge.textContent = `${totalNodesCount} nós`;
    }
  }

  /**
   * Renderiza uma Entidade de Cena (Node3D com nós filhos de Malha, Luz e Colisão)
   */
  _renderSceneEntityNode(parentContainer, object3D, defaultIcon = '📦') {
    const rawName = object3D.name || 'Entidade_Node3D';
    if (this.searchQuery && !rawName.toLowerCase().includes(this.searchQuery)) {
      return;
    }

    const isSelected = (this.selectedNodeId === object3D.uuid || this.selectedNodeId === rawName);
    const isExpanded = this.expandedObjects.has(object3D.uuid);
    const cleanLabel = rawName.replace(/\.[^/.]+$/, '');

    // Detecta nós filhos acoplados (Luzes, Colisores, Meshes)
    const childLights = [];
    const childMeshes = [];
    object3D.traverse((c) => {
      if (c.isLight) childLights.push(c);
      if (c.isMesh) childMeshes.push(c);
    });

    const hasChildren = (childLights.length > 0 || childMeshes.length > 0 || object3D.userData?.luzes);

    const isNodeVisible = (object3D.visible !== false) && !this.hiddenNodes.has(object3D.uuid);

    const row = document.createElement('div');
    row.className = `bone-scene-node-row ${isSelected ? 'selected' : ''}`;
    row.setAttribute('data-node-id', object3D.uuid);
    row.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 3px 6px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 0.68rem;
      color: ${isSelected ? '#38bdf8' : (isNodeVisible ? '#e2e8f0' : '#64748b')};
      background: ${isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent'};
      border-left: ${isSelected ? '2px solid #38bdf8' : '2px solid transparent'};
      opacity: ${isNodeVisible ? '1' : '0.45'};
    `;

    const arrowIcon = hasChildren ? (isExpanded ? '▼' : '▶') : '•';

    let lightBadge = '';
    if (childLights.length > 0) {
      lightBadge = `<span style="font-size: 0.6rem; color: #fbbf24;" title="Contém ${childLights.length} nó(s) de luz acoplado(s)">💡</span>`;
    }

    row.innerHTML = `
      <span class="tree-arrow-toggle" style="font-size: 0.58rem; color: #64748b; width: 10px; text-align: center;">${arrowIcon}</span>
      <span style="font-size: 0.75rem;">${defaultIcon}</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;" title="${rawName}">${cleanLabel}</span>
      ${lightBadge}
      <button type="button" class="tree-node-vis-toggle" style="background: none; border: none; cursor: pointer; font-size: 0.65rem; padding: 0 3px; color: ${isNodeVisible ? '#94a3b8' : '#475569'}; margin-right: 2px;" title="${isNodeVisible ? 'Ocultar nó' : 'Exibir nó'}">
        ${isNodeVisible ? '👁️' : '🕶️'}
      </button>
      <span style="font-size: 0.56rem; color: #64748b; background: rgba(0,0,0,0.3); padding: 1px 4px; border-radius: 2px;">Node3D</span>
    `;

    const visBtn = row.querySelector('.tree-node-vis-toggle');
    if (visBtn) {
      visBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextVis = object3D.visible === false;
        object3D.visible = nextVis;
        if (nextVis) this.hiddenNodes.delete(object3D.uuid);
        else this.hiddenNodes.add(object3D.uuid);
        this.render();
      });
    }

    const arrowBtn = row.querySelector('.tree-arrow-toggle');
    if (arrowBtn && hasChildren) {
      arrowBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isExpanded) this.expandedObjects.delete(object3D.uuid);
        else this.expandedObjects.add(object3D.uuid);
        this.render();
      });
    }

    row.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectNode(object3D.uuid, 'object', cleanLabel, object3D);
    });

    row.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      this.handleNodeDoubleClicked(object3D, cleanLabel);
    });

    parentContainer.appendChild(row);

    // Se o nó estiver expandido, exibe seus componentes filhos (Mesh, Luz, Colisor)
    if (hasChildren && isExpanded) {
      const subGroup = document.createElement('div');
      subGroup.style.cssText = 'display: flex; flex-direction: column; gap: 2px; margin-left: 14px; border-left: 1px dashed rgba(56, 189, 248, 0.2); padding-left: 6px; margin-top: 2px;';

      // 1. Componente Geométrico (MeshInstance3D)
      if (childMeshes.length > 0) {
        this._renderSubItemRow(subGroup, {
          icon: '🔹',
          title: `MeshInstance3D (${childMeshes.length} malhas)`,
          badge: 'Visual 3D',
          color: '#94a3b8',
          onClick: () => this.selectNode(childMeshes[0].uuid, 'mesh', 'MeshInstance3D', childMeshes[0])
        });
      }

      // 2. Componentes de Luz Filhos (OmniLight3D / SpotLight3D)
      childLights.forEach((light, lIdx) => {
        const isOmni = light.isPointLight || light.type === 'PointLight';
        const lIcon = isOmni ? '💡' : '🔦';
        const hexColor = '#' + (light.color ? light.color.getHexString() : 'fbbf24');
        this._renderSubItemRow(subGroup, {
          icon: lIcon,
          title: `Light3D_${lIdx + 1} (${light.intensity?.toFixed(1) || '1.8'}x)`,
          badge: isOmni ? 'OmniLight3D' : 'SpotLight3D',
          color: hexColor,
          onClick: () => this.selectNode(`light_${lIdx}`, 'light', `Light3D_${lIdx + 1}`, light)
        });
      });

      // 3. Colisor Rúnico (CollisionShape3D)
      const fp = object3D.userData?.footprint || '1x1';
      this._renderSubItemRow(subGroup, {
        icon: '🛡️',
        title: `CollisionShape3D (${fp})`,
        badge: 'Física',
        color: '#a3e635',
        onClick: () => this.selectNode(`col_${object3D.uuid}`, 'collision', `CollisionShape3D (${fp})`, object3D)
      });

      parentContainer.appendChild(subGroup);
    }
  }

  /**
   * MODO PEÇA SOLO (DISSECAÇÃO CIRÚRGICA DE BONE)
   */
  _renderSoloPieceTree(scrollArea, badge, currentModel) {
    scrollArea.innerHTML = '';

    const activeItem = this.catalog ? this.catalog.getSelectedItem() : null;
    const rootName = activeItem ? (activeItem.name || activeItem.id || 'Peça Solo') : 'Bone Master';
    const isRootSelected = (this.selectedNodeId === 'root');

    const rootEl = document.createElement('div');
    rootEl.className = `bone-scene-node-row ${isRootSelected ? 'selected' : ''}`;
    rootEl.style.cssText = `
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 8px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.72rem;
      color: ${isRootSelected ? '#fbbf24' : '#f8fafc'};
      background: ${isRootSelected ? 'rgba(251, 191, 36, 0.18)' : 'rgba(255, 255, 255, 0.04)'};
      border-left: ${isRootSelected ? '3px solid #fbbf24' : '3px solid transparent'};
      font-weight: bold;
    `;
    rootEl.innerHTML = `
      <span style="font-size: 0.65rem; color: #fbbf24;">▼</span>
      <span style="font-size: 0.9rem;">🦴</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${rootName}</span>
      <span style="font-size: 0.58rem; color: #fbbf24; background: rgba(251,191,36,0.15); padding: 1px 5px; border-radius: 2px;">Bone Master</span>
    `;
    rootEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectNode('root', 'root', rootName, currentModel);
    });
    scrollArea.appendChild(rootEl);

    const childrenContainer = document.createElement('div');
    childrenContainer.style.cssText = 'display: flex; flex-direction: column; gap: 2px; margin-left: 10px; border-left: 1px dashed rgba(255,255,255,0.08); padding-left: 6px; margin-top: 3px;';

    let totalNodesCount = 1;

    // Sub-malhas geométricas (MeshInstance3D)
    if (currentModel) {
      const meshes = [];
      currentModel.traverse((child) => {
        if (child.isMesh) meshes.push(child);
      });

      for (const mesh of meshes) {
        const meshName = mesh.name || 'MeshInstance3D';
        if (this.searchQuery && !meshName.toLowerCase().includes(this.searchQuery)) continue;

        totalNodesCount++;
        const isSelected = (this.selectedNodeId === mesh.uuid);
        const isVisible = (mesh.visible !== false);
        const triCount = mesh.geometry?.index ? (mesh.geometry.index.count / 3) : (mesh.geometry?.attributes?.position?.count / 3 || 0);

        const meshRow = document.createElement('div');
        meshRow.className = `bone-scene-node-row ${isSelected ? 'selected' : ''}`;
        meshRow.style.cssText = `
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 3px 6px;
          border-radius: 3px;
          cursor: pointer;
          font-size: 0.68rem;
          color: ${isSelected ? '#38bdf8' : (isVisible ? '#cbd5e1' : '#64748b')};
          background: ${isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent'};
          border-left: ${isSelected ? '2px solid #38bdf8' : '2px solid transparent'};
        `;

        meshRow.innerHTML = `
          <button class="node-vis-toggle" style="background: none; border: none; cursor: pointer; font-size: 0.7rem; padding: 0; color: ${isVisible ? '#94a3b8' : '#475569'};" title="Alternar Visibilidade">
            ${isVisible ? '👁️' : '🕶️'}
          </button>
          <span style="font-size: 0.75rem; color: #38bdf8;">🔹</span>
          <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${meshName}</span>
          <span style="font-size: 0.58rem; color: #64748b;">${Math.round(triCount)} Δ</span>
        `;

        const visBtn = meshRow.querySelector('.node-vis-toggle');
        visBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          mesh.visible = !mesh.visible;
          this.render();
        });

        meshRow.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectNode(mesh.uuid, 'mesh', meshName, mesh);
        });

        childrenContainer.appendChild(meshRow);
      }
    }

    // Camadas de Luz Anexadas ao Bone
    const lights = this.lightLayersUI ? this.lightLayersUI.activeLights : (activeItem?.luzes || []);
    if (Array.isArray(lights)) {
      lights.forEach((light, idx) => {
        const lightId = `light_${idx}`;
        const isSelected = (this.selectedNodeId === lightId);
        const lightName = light.name || `Light_${idx + 1}`;
        const isOmni = (light.tipo === 'OmniLight3D' || !light.tipo);
        totalNodesCount++;

        const lightRow = document.createElement('div');
        lightRow.className = `bone-scene-node-row ${isSelected ? 'selected' : ''}`;
        lightRow.style.cssText = `
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 3px 6px;
          border-radius: 3px;
          cursor: pointer;
          font-size: 0.68rem;
          color: ${isSelected ? '#fbbf24' : '#e2e8f0'};
          background: ${isSelected ? 'rgba(251, 191, 36, 0.15)' : 'transparent'};
          border-left: ${isSelected ? '2px solid #fbbf24' : '2px solid transparent'};
        `;
        lightRow.innerHTML = `
          <span style="font-size: 0.75rem;">${isOmni ? '💡' : '🔦'}</span>
          <span style="width: 8px; height: 8px; border-radius: 50%; background: ${light.cor || '#fbbf24'}; display: inline-block;"></span>
          <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${lightName}</span>
          <span style="font-size: 0.58rem; color: #fbbf24;">${light.energia ?? 1.5}x</span>
          <span style="font-size: 0.58rem; color: #64748b;">${light.tipo || 'OmniLight3D'}</span>
        `;
        lightRow.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectNode(lightId, 'light', lightName, light);
        });
        childrenContainer.appendChild(lightRow);
      });
    }

    scrollArea.appendChild(childrenContainer);
    if (badge) badge.textContent = `${totalNodesCount} nós`;
  }

  /**
   * Helper para renderizar pastas retráteis de grupo (Pastas Lógicas de Cena) com Toggle de Visibilidade 👁️
   */
  _renderFolderGroup(parentEl, { id, icon, title, countLabel, color, renderChildren, targetObjects = [] }) {
    const isExpanded = this.expandedFolders.has(id);
    const isFolderVisible = !this.hiddenFolders.has(id);

    const folderRow = document.createElement('div');
    folderRow.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 4px 6px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 0.68rem;
      color: ${isFolderVisible ? (color || '#cbd5e1') : '#64748b'};
      background: ${isFolderVisible ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.25)'};
      opacity: ${isFolderVisible ? '1' : '0.55'};
      font-weight: 600;
      user-select: none;
    `;
    folderRow.innerHTML = `
      <span class="tree-folder-arrow" style="font-size: 0.58rem; color: #64748b; width: 10px; text-align: center;">${isExpanded ? '▼' : '▶'}</span>
      <span style="font-size: 0.8rem;">${icon}</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${title}</span>
      <span style="font-size: 0.58rem; color: #64748b; margin-left: auto; margin-right: 4px;">${countLabel || ''}</span>
      <button type="button" class="tree-folder-vis-toggle" style="background: none; border: none; cursor: pointer; font-size: 0.72rem; padding: 0 3px; color: ${isFolderVisible ? '#94a3b8' : '#475569'}; outline: none;" title="${isFolderVisible ? 'Ocultar camada' : 'Exibir camada'}">
        ${isFolderVisible ? '👁️' : '🕶️'}
      </button>
    `;

    const visBtn = folderRow.querySelector('.tree-folder-vis-toggle');
    if (visBtn) {
      visBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextVisible = this.hiddenFolders.has(id); // se estava oculto, próximo estado é visível (true)
        if (nextVisible) {
          this.hiddenFolders.delete(id);
        } else {
          this.hiddenFolders.add(id);
        }

        if (Array.isArray(targetObjects)) {
          targetObjects.forEach(obj => {
            if (obj) {
              obj.visible = nextVisible;
              if (nextVisible) this.hiddenNodes.delete(obj.uuid);
              else this.hiddenNodes.add(obj.uuid);
            }
          });
        }
        if (id === 'group_lights' && this.viewer) {
          if (this.viewer.customLightGroup) {
            this.viewer.customLightGroup.visible = nextVisible;
          }
          if (this.viewer.lights) {
            if (this.viewer.lights.ambient) this.viewer.lights.ambient.visible = nextVisible;
            if (this.viewer.lights.key) this.viewer.lights.key.visible = nextVisible;
          }
        }
        this.render();
      });
    }

    folderRow.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isExpanded) this.expandedFolders.delete(id);
      else this.expandedFolders.add(id);
      this.render();
    });

    parentEl.appendChild(folderRow);

    if (isExpanded) {
      const subContainer = document.createElement('div');
      subContainer.style.cssText = 'display: flex; flex-direction: column; gap: 2px; margin-left: 12px; border-left: 1px dashed rgba(255,255,255,0.08); padding-left: 6px; margin-top: 2px;';
      if (typeof renderChildren === 'function') {
        renderChildren(subContainer);
      }
      parentEl.appendChild(subContainer);
    }
  }

  /**
   * Helper para renderizar linhas simples de componentes filhos
   */
  _renderSubItemRow(parentEl, { id, icon, title, badge, color, onClick }) {
    const isSelected = (id && this.selectedNodeId === id);
    const row = document.createElement('div');
    if (id) row.setAttribute('data-node-id', id);
    row.className = `bone-scene-node-row ${isSelected ? 'selected' : ''}`;
    row.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 2px 4px;
      border-radius: 2px;
      cursor: pointer;
      font-size: 0.65rem;
      color: ${isSelected ? '#38bdf8' : (color || '#cbd5e1')};
      background: ${isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent'};
      border-left: ${isSelected ? '2px solid #38bdf8' : '2px solid transparent'};
    `;
    row.innerHTML = `
      <span style="font-size: 0.72rem;">${icon}</span>
      <span class="node-title-span" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${title}</span>
      <span style="font-size: 0.55rem; color: #64748b; background: rgba(0,0,0,0.25); padding: 1px 4px; border-radius: 2px;">${badge}</span>
    `;
    if (typeof onClick === 'function') {
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
      });
    }
    parentEl.appendChild(row);
  }

  selectNode(nodeId, type, nodeName, nodeData = null) {
    this.selectedNodeId = nodeId;
    this.selectedNodeType = type;
    this.selectedNodeName = nodeName || nodeId;

    const footerIcon = this.container.querySelector('#sceneFooterIcon');
    const footerName = this.container.querySelector('#sceneFooterNodeName');
    const footerType = this.container.querySelector('#sceneFooterNodeType');
    const btnDelete = this.container.querySelector('#btnSceneDeleteNode');

    if (footerName) footerName.textContent = nodeName || nodeId;
    if (footerType) footerType.textContent = type.toUpperCase();

    let icon = '🌲';
    if (type === 'object' || type === 'entity') icon = '📦';
    else if (type === 'mesh' || type === 'player_visual') icon = '🔹';
    else if (type === 'light' || type === 'player_light') icon = '💡';
    else if (type === 'collision' || type === 'player_col') icon = '🛡️';
    else if (type === 'spawn' || type === 'player_hero') icon = '⚔️';
    else if (type === 'player_camera') icon = '🎥';
    else if (type === 'player_anim') icon = '🎭';
    else if (type === 'group') icon = '📁';
    if (footerIcon) footerIcon.textContent = icon;

    if (btnDelete) {
      btnDelete.disabled = (type === 'root' || type === 'group' || type.startsWith('player_'));
    }

    // Atualiza classes selected nos nós da árvore
    const rows = this.container.querySelectorAll('.bone-scene-node-row');
    rows.forEach(r => {
      if (r.getAttribute('data-node-id') === nodeId) {
        r.classList.add('selected');
        r.style.background = 'rgba(56, 189, 248, 0.18)';
        r.style.borderLeft = '2px solid #38bdf8';
      } else {
        r.classList.remove('selected');
        r.style.background = 'transparent';
        r.style.borderLeft = '2px solid transparent';
      }
    });

    // Renderiza o Inspetor Godot 4 vivo na coluna direita
    this._renderNodeInspector(nodeId, type, nodeName, nodeData);

    // Sincroniza com o inspetor direito
    this._syncInspectorWithNode(type, nodeData);

    if (typeof this.onNodeSelected === 'function') {
      this.onNodeSelected(nodeId, type, nodeData);
    }
  }

  _renderNodeInspector(nodeId, type, nodeName, nodeData) {
    const secNode = document.getElementById('secNodeInspector');
    const titleEl = document.getElementById('nodeInspectorHeaderTitle');
    const badgeEl = document.getElementById('nodeInspectorHeaderBadge');
    const bodyEl = document.getElementById('nodeInspectorBody');

    if (!secNode || !bodyEl) return;
    if (!secNode.classList.contains('open')) {
      secNode.classList.add('open');
    }

    this._clearInspectorListeners();
    bodyEl.innerHTML = '';

    if (!nodeId) {
      if (titleEl) titleEl.textContent = '🔍 INSPETOR DE NÓ (GODOT 4)';
      if (badgeEl) {
        badgeEl.textContent = 'Nenhum';
        badgeEl.style.color = '#94a3b8';
      }
      bodyEl.innerHTML = `
        <div style="color: #64748b; font-size: 0.68rem; text-align: center; padding: 12px 6px;">
          Selecione um nó na Árvore da Cena (Scene Tree) para editar suas propriedades ao vivo no motor.
        </div>
      `;
      return;
    }

    const pCfg = this._getPlayerConfig();

    const updateTreeLabel = (targetId, newText) => {
      const row = this.container ? this.container.querySelector(`.bone-scene-node-row[data-node-id="${targetId}"] .node-title-span`) : null;
      if (row) row.textContent = newText;
      const footerName = this.container ? this.container.querySelector('#sceneFooterNodeName') : null;
      if (footerName && this.selectedNodeId === targetId) footerName.textContent = newText;
    };

    if (type === 'player_hero' || nodeId === 'player_hero_node') {
      const heroObj = this.viewer?.playerHeroGroup;
      if (titleEl) titleEl.textContent = `⚔️ ${pCfg.name || 'PlayerHero'}`;
      if (badgeEl) {
        badgeEl.textContent = 'CharacterBody3D';
        badgeEl.style.color = '#f43f5e';
      }

      const curRotDeg = Math.round(((heroObj?.rotation?.y || 0) * 180) / Math.PI);
      const curSx = (heroObj?.scale?.x ?? 1.0).toFixed(4);
      const curSy = (heroObj?.scale?.y ?? 1.0).toFixed(4);
      const curSz = (heroObj?.scale?.z ?? 1.0).toFixed(4);

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">⚔️ Nome do Nó (CharacterBody3D):</span>
            <input type="text" id="inspPlayerHeroName" class="bone-field-input" style="width: 100%; color: #f43f5e; font-weight: bold; margin-top: 2px;" value="${pCfg.name || 'Ceifador Carniçal'}" placeholder="Ex: PlayerHero (Ceifador)" />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <div>
              <span class="bone-field-label">Modo de Movimento:</span>
              <select id="inspPlayerMotionMode" class="bone-field-select" style="width: 100%; margin-top: 2px;">
                <option value="grounded">Terrestre (Grounded 3D)</option>
                <option value="floating">Flutuante (Espectro)</option>
              </select>
            </div>
            <div>
              <span class="bone-field-label">Velocidade (m/s): <strong id="valPlayerSpeed" style="color:#fbbf24;">${pCfg.speed || 6.0}</strong></span>
              <input type="range" id="inspPlayerSpeed" min="1" max="20" step="0.5" value="${pCfg.speed || 6.0}" style="width: 100%; accent-color: #f43f5e; margin-top: 4px;" />
            </div>
          </div>

          <div style="padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 4px;">
            <span class="bone-field-label" style="display:block; margin-bottom: 4px; color: #cbd5e1;">📍 Posição de Spawn (Godot Marker3D):</span>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
              <div>
                <span style="font-size: 0.6rem; color: #ef4444; font-weight: bold;">X (Lado)</span>
                <input type="number" id="inspPlayerPosX" class="bone-field-input" step="0.5" value="${heroObj ? heroObj.position.x.toFixed(2) : (pCfg.position?.[0] ?? 0)}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #22c55e; font-weight: bold;">Y (Chão)</span>
                <input type="number" id="inspPlayerPosY" class="bone-field-input" step="0.5" value="${heroObj ? heroObj.position.y.toFixed(2) : (pCfg.position?.[1] ?? 0)}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #3b82f6; font-weight: bold;">Z (Frente)</span>
                <input type="number" id="inspPlayerPosZ" class="bone-field-input" step="0.5" value="${heroObj ? heroObj.position.z.toFixed(2) : (pCfg.position?.[2] ?? 0)}" style="width: 100%; text-align: center;" />
              </div>
            </div>
          </div>
          <!-- ROTACAO EM Y -->
          <div style="padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 4px; margin-top: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span class="bone-field-label" style="color: #cbd5e1;">↻ Rotação (Girar Y):</span>
              <strong id="valPlayerRotY" style="font-size: 0.64rem; color: #38bdf8;">${curRotDeg}°</strong>
            </div>
            <input type="range" id="inspPlayerRotY" min="-180" max="180" step="5" value="${curRotDeg}" style="width: 100%; accent-color: #38bdf8;" />
          </div>

          <!-- ESCALA & DIMENSOES 3D -->
          <div style="padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 4px; margin-top: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span class="bone-field-label" style="color: #cbd5e1;">📐 Escala & Dimensões (X, Y, Z):</span>
              <button type="button" id="btnResetPlayerScale" class="btn-multi-tool" style="font-size: 0.58rem; padding: 1px 4px;">1.0x Padrão</button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
              <div>
                <span style="font-size: 0.6rem; color: #fbbf24; font-weight: bold;">Escala X</span>
                <input type="number" id="inspPlayerScaleX" class="bone-field-input" step="0.05" min="0.01" max="10" value="${curSx}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #fbbf24; font-weight: bold;">Escala Y (Alt)</span>
                <input type="number" id="inspPlayerScaleY" class="bone-field-input" step="0.05" min="0.01" max="10" value="${curSy}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #fbbf24; font-weight: bold;">Escala Z (Larg)</span>
                <input type="number" id="inspPlayerScaleZ" class="bone-field-input" step="0.05" min="0.01" max="10" value="${curSz}" style="width: 100%; text-align: center;" />
              </div>
            </div>
          </div>

          <div style="display: flex; gap: 4px; margin-top: 4px;">
            <button class="bone-icon-btn" id="btnInspFocusPlayer" style="flex: 1; color: #38bdf8; font-weight: bold;">🎯 Focar Avatar [F]</button>
            <button class="bone-icon-btn" id="btnInspResetPlayerSpawn" style="color: #94a3b8;">⟲ Reset [0,0,0]</button>
          </div>
        </div>
      `;

      const inputName = bodyEl.querySelector('#inspPlayerHeroName');
      const inputSpeed = bodyEl.querySelector('#inspPlayerSpeed');
      const valSpeed = bodyEl.querySelector('#valPlayerSpeed');
      const inputPosX = bodyEl.querySelector('#inspPlayerPosX');
      const inputPosY = bodyEl.querySelector('#inspPlayerPosY');
      const inputPosZ = bodyEl.querySelector('#inspPlayerPosZ');
      const inputRotY = bodyEl.querySelector('#inspPlayerRotY');
      const valRotY = bodyEl.querySelector('#valPlayerRotY');
      const inputScaleX = bodyEl.querySelector('#inspPlayerScaleX');
      const inputScaleY = bodyEl.querySelector('#inspPlayerScaleY');
      const inputScaleZ = bodyEl.querySelector('#inspPlayerScaleZ');
      const btnResetScale = bodyEl.querySelector('#btnResetPlayerScale');
      const btnFocus = bodyEl.querySelector('#btnInspFocusPlayer');
      const btnReset = bodyEl.querySelector('#btnInspResetPlayerSpawn');

      let beforePlayerSnapshot = null;
      const capturePlayerBefore = () => {
        if (!beforePlayerSnapshot && heroObj) {
          beforePlayerSnapshot = {
            pos: heroObj.position.clone(),
            rot: heroObj.rotation.clone(),
            scale: heroObj.scale.clone()
          };
        }
      };

      const pushPlayerHistoryChange = () => {
        if (beforePlayerSnapshot && heroObj && this.viewer && typeof this.viewer.pushHistory === 'function') {
          const cur = {
            pos: heroObj.position.clone(),
            rot: heroObj.rotation.clone(),
            scale: heroObj.scale.clone()
          };
          if (!cur.pos.equals(beforePlayerSnapshot.pos) || !cur.rot.equals(beforePlayerSnapshot.rot) || !cur.scale.equals(beforePlayerSnapshot.scale)) {
            this.viewer.pushHistory({
              type: 'transform',
              node: heroObj,
              before: beforePlayerSnapshot,
              after: cur
            });
            if (typeof this.viewer.onTransformChange === 'function') {
              this.viewer.onTransformChange(heroObj);
            }
          }
        }
        beforePlayerSnapshot = null;
      };

      if (inputName) {
        this._addInspectorListener(inputName, 'input', (e) => {
          pCfg.name = e.target.value.trim() || 'PlayerHero';
          if (titleEl) titleEl.textContent = `⚔️ ${pCfg.name}`;
          updateTreeLabel('player_hero_node', `PlayerHero (${pCfg.name})`);
        });
      }

      if (inputSpeed && valSpeed) {
        this._addInspectorListener(inputSpeed, 'input', (e) => {
          pCfg.speed = Number(e.target.value);
          valSpeed.textContent = pCfg.speed.toFixed(1);
        });
      }

      const syncPos = () => {
        const px = Number(inputPosX?.value || 0);
        const py = Number(inputPosY?.value || 0);
        const pz = Number(inputPosZ?.value || 0);
        pCfg.position = [px, py, pz];
        if (heroObj) {
          heroObj.position.set(px, py, pz);
          heroObj.updateMatrixWorld(true);
          if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          pushPlayerHistoryChange();
        }
      };
      [inputPosX, inputPosY, inputPosZ].forEach(inp => {
        if (inp) {
          this._addInspectorListener(inp, 'focus', capturePlayerBefore);
          this._addInspectorListener(inp, 'change', syncPos);
        }
      });

      if (inputRotY) {
        this._addInspectorListener(inputRotY, 'mousedown', capturePlayerBefore);
        this._addInspectorListener(inputRotY, 'input', (e) => {
          const deg = Number(e.target.value);
          if (heroObj) {
            heroObj.rotation.y = deg * (Math.PI / 180);
            heroObj.updateMatrixWorld(true);
            if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          }
          if (valRotY) valRotY.textContent = `${deg}°`;
        });
        this._addInspectorListener(inputRotY, 'change', pushPlayerHistoryChange);
      }

      const syncScale = () => {
        const sx = Math.max(0.0001, Number(inputScaleX?.value || 1.0));
        const sy = Math.max(0.0001, Number(inputScaleY?.value || 1.0));
        const sz = Math.max(0.0001, Number(inputScaleZ?.value || 1.0));
        if (heroObj) {
          heroObj.scale.set(sx, sy, sz);
          heroObj.updateMatrixWorld(true);
          if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          pushPlayerHistoryChange();
        }
      };
      [inputScaleX, inputScaleY, inputScaleZ].forEach(inp => {
        if (inp) {
          this._addInspectorListener(inp, 'focus', capturePlayerBefore);
          this._addInspectorListener(inp, 'change', syncScale);
        }
      });

      if (btnResetScale) {
        this._addInspectorListener(btnResetScale, 'click', () => {
          capturePlayerBefore();
          if (heroObj) {
            heroObj.scale.set(1, 1, 1);
            heroObj.updateMatrixWorld(true);
            if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          }
          if (inputScaleX) inputScaleX.value = '1.00';
          if (inputScaleY) inputScaleY.value = '1.00';
          if (inputScaleZ) inputScaleZ.value = '1.00';
          pushPlayerHistoryChange();
        });
      }

      if (btnFocus) {
        this._addInspectorListener(btnFocus, 'click', () => {
          if (heroObj && this.viewer && typeof this.viewer.fitCameraToModel === 'function') {
            this.viewer.fitCameraToModel(heroObj);
          } else {
            this.handleFocusSelectedNode();
          }
        });
      }

      if (btnReset) {
        this._addInspectorListener(btnReset, 'click', () => {
          capturePlayerBefore();
          if (inputPosX) inputPosX.value = '0.00';
          if (inputPosY) inputPosY.value = '0.00';
          if (inputPosZ) inputPosZ.value = '0.00';
          pCfg.position = [0, 0, 0];
          if (heroObj) {
            heroObj.position.set(0, 0, 0);
            heroObj.updateMatrixWorld(true);
            if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          }
          pushPlayerHistoryChange();
          if (this.modal) this.modal.showToast('📍 Spawn do Jogador resetado para [0, 0, 0]', 'success');
        });
      }

    } else if (type === 'player_visual' || nodeId === 'player_visual') {
      if (titleEl) titleEl.textContent = `🔹 VisualModel (${pCfg.model?.file || 'tier2_ceifador_carnical.fbx'})`;
      if (badgeEl) {
        badgeEl.textContent = 'SkinnedMesh';
        badgeEl.style.color = '#f43f5e';
      }

      const curFile = pCfg.model?.file || 'tier2_ceifador_carnical.fbx';

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">💀 Modelo 3D Base (Rig FBX / GLB):</span>
            <select id="inspVisualModelFile" class="bone-field-select" style="width: 100%; margin-top: 2px; color: #f43f5e; font-weight: bold;">
              <option value="tier2_ceifador_carnical.fbx" ${curFile === 'tier2_ceifador_carnical.fbx' ? 'selected' : ''}>💀 Tier 2: Ceifador Carniçal (tier2_ceifador_carnical.fbx)</option>
              <option value="tier1_cria_cadaverica.fbx" ${curFile === 'tier1_cria_cadaverica.fbx' ? 'selected' : ''}>🧟 Tier 1: Cria Cadavérica (tier1_cria_cadaverica.fbx)</option>
              <option value="tier1_arrastador_mordecai.fbx" ${curFile === 'tier1_arrastador_mordecai.fbx' ? 'selected' : ''}>🩸 Tier 1: Arrastador Mordecai (tier1_arrastador_mordecai.fbx)</option>
              <option value="tier3_guardiao_ascenso.fbx" ${curFile === 'tier3_guardiao_ascenso.fbx' ? 'selected' : ''}>⚔️ Tier 3: Guardião Ascenso (tier3_guardiao_ascenso.fbx)</option>
            </select>
          </div>

          <div>
            <span class="bone-field-label">Nome de Exibição do Modelo:</span>
            <input type="text" id="inspVisualModelName" class="bone-field-input" style="width: 100%; margin-top: 2px;" value="${pCfg.model?.name || 'Ceifador Carniçal'}" />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <div>
              <span class="bone-field-label">Escala: <strong id="valModelScale" style="color:#fbbf24;">${pCfg.model?.scale ?? 1.0}x</strong></span>
              <input type="range" id="inspModelScale" min="0.5" max="3.0" step="0.1" value="${pCfg.model?.scale ?? 1.0}" style="width: 100%; accent-color: #fbbf24; margin-top: 4px;" />
            </div>
            <div>
              <span class="bone-field-label">Offset Y: <strong id="valModelOffsetY" style="color:#22c55e;">${pCfg.model?.offsetY ?? 0.0}m</strong></span>
              <input type="range" id="inspModelOffsetY" min="-1.0" max="2.0" step="0.1" value="${pCfg.model?.offsetY ?? 0.0}" style="width: 100%; accent-color: #22c55e; margin-top: 4px;" />
            </div>
          </div>

          <label style="display: flex; align-items: center; gap: 6px; cursor: pointer; padding: 4px 6px; background: rgba(0,0,0,0.2); border: 1px solid #1e2436; border-radius: 3px; font-size: 0.68rem;">
            <input type="checkbox" id="inspModelCastShadow" ${pCfg.model?.castShadow !== false ? 'checked' : ''} />
            <span style="color: #cbd5e1;">🌑 Projetar Sombra no Piso (Cast Shadow)</span>
          </label>

          <div style="padding: 6px; background: rgba(244,63,94,0.08); border: 1px dashed rgba(244,63,94,0.3); border-radius: 3px; font-size: 0.65rem; color: #fda4af;">
            🎨 <strong>Atlas de Textura PBR:</strong> WBA_GradientAtlas_Halloween_v1.webp com Skinning e Roughness 0.65
          </div>
        </div>
      `;

      const selModel = bodyEl.querySelector('#inspVisualModelFile');
      const inputModelName = bodyEl.querySelector('#inspVisualModelName');
      const inputScale = bodyEl.querySelector('#inspModelScale');
      const valScale = bodyEl.querySelector('#valModelScale');
      const inputOffsetY = bodyEl.querySelector('#inspModelOffsetY');
      const valOffsetY = bodyEl.querySelector('#valModelOffsetY');
      const checkShadow = bodyEl.querySelector('#inspModelCastShadow');

      if (selModel) {
        this._addInspectorListener(selModel, 'change', (e) => {
          pCfg.model.file = e.target.value;
          const opt = e.target.options[e.target.selectedIndex];
          pCfg.model.name = opt ? opt.text.split(':')[1]?.trim() || e.target.value : e.target.value;
          if (inputModelName) inputModelName.value = pCfg.model.name;
          if (titleEl) titleEl.textContent = `🔹 VisualModel (${pCfg.model.file})`;
          updateTreeLabel('player_visual', `VisualModel (${pCfg.model.file})`);
          if (this.modal) this.modal.showToast(`🎭 Modelo alterado para ${pCfg.model.file}`, 'gold');
        });
      }

      if (inputModelName) {
        this._addInspectorListener(inputModelName, 'input', (e) => {
          pCfg.model.name = e.target.value;
        });
      }

      if (inputScale && valScale) {
        this._addInspectorListener(inputScale, 'input', (e) => {
          pCfg.model.scale = Number(e.target.value);
          valScale.textContent = `${pCfg.model.scale.toFixed(1)}x`;
        });
      }

      if (inputOffsetY && valOffsetY) {
        this._addInspectorListener(inputOffsetY, 'input', (e) => {
          pCfg.model.offsetY = Number(e.target.value);
          valOffsetY.textContent = `${pCfg.model.offsetY.toFixed(1)}m`;
        });
      }

      if (checkShadow) {
        this._addInspectorListener(checkShadow, 'change', (e) => {
          pCfg.model.castShadow = e.target.checked;
        });
      }

    } else if (type === 'player_anim' || nodeId === 'player_anim') {
      if (titleEl) titleEl.textContent = `🎭 AnimationPlayer (Mixamo)`;
      if (badgeEl) {
        badgeEl.textContent = 'Mixamo';
        badgeEl.style.color = '#c084fc';
      }

      const curAnim = pCfg.animation?.defaultAnim || 'idle';

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">🎭 Animação Ativa Padrão:</span>
            <select id="inspAnimDefault" class="bone-field-select" style="width: 100%; margin-top: 2px; color: #c084fc; font-weight: bold;">
              <option value="idle" ${curAnim === 'idle' ? 'selected' : ''}>🧘 Inércia (anim_idle.fbx)</option>
              <option value="walk" ${curAnim === 'walk' ? 'selected' : ''}>🚶 Marcha Sombria (anim_walk.fbx)</option>
              <option value="attack" ${curAnim === 'attack' ? 'selected' : ''}>⚔️ Golpe de Foice (anim_attack.fbx)</option>
            </select>
          </div>

          <div>
            <span class="bone-field-label">Velocidade de Reprodução: <strong id="valAnimSpeed" style="color:#c084fc;">${pCfg.animation?.speed ?? 1.0}x</strong></span>
            <input type="range" id="inspAnimSpeed" min="0.25" max="2.5" step="0.05" value="${pCfg.animation?.speed ?? 1.0}" style="width: 100%; accent-color: #c084fc; margin-top: 4px;" />
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 3px; font-size: 0.65rem;">
            <span style="color: #94a3b8;">Transição Suave (Cross-Fade):</span>
            <strong style="color: #c084fc;">0.20s</strong>
          </div>
        </div>
      `;

      const selAnim = bodyEl.querySelector('#inspAnimDefault');
      const inputSpeed = bodyEl.querySelector('#inspAnimSpeed');
      const valSpeed = bodyEl.querySelector('#valAnimSpeed');

      if (selAnim) {
        this._addInspectorListener(selAnim, 'change', (e) => {
          pCfg.animation.defaultAnim = e.target.value;
          updateTreeLabel('player_anim', `AnimationPlayer (${pCfg.animation.defaultAnim}, walk, attack)`);
        });
      }

      if (inputSpeed && valSpeed) {
        this._addInspectorListener(inputSpeed, 'input', (e) => {
          pCfg.animation.speed = Number(e.target.value);
          valSpeed.textContent = `${pCfg.animation.speed.toFixed(2)}x`;
        });
      }

    } else if (type === 'player_light' || nodeId === 'player_light') {
      if (titleEl) titleEl.textContent = `🕯️ TorchLight (${pCfg.light?.energy || 2.4}x)`;
      if (badgeEl) {
        badgeEl.textContent = 'OmniLight3D';
        badgeEl.style.color = '#fbbf24';
      }

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">Nome da Luz Filha:</span>
            <input type="text" id="inspLightName" class="bone-field-input" style="width: 100%; margin-top: 2px;" value="${pCfg.light?.name || 'Luz Âmbar da Tocha'}" />
          </div>

          <div>
            <span class="bone-field-label">Cor da Chama da Tocha:</span>
            <div style="display: flex; gap: 6px; align-items: center; margin-top: 3px;">
              <input type="color" id="inspLightColorPicker" value="${pCfg.light?.color || '#f59e0b'}" style="width: 32px; height: 26px; border: 1px solid #334155; border-radius: 3px; background: transparent; cursor: pointer;" />
              <div style="display: flex; gap: 3px; flex-wrap: wrap; flex: 1;">
                <button class="color-preset-btn" data-color="#f59e0b" style="background: #f59e0b; width: 18px; height: 18px; border: none; border-radius: 2px; cursor: pointer;" title="Âmbar Fogo"></button>
                <button class="color-preset-btn" data-color="#f97316" style="background: #f97316; width: 18px; height: 18px; border: none; border-radius: 2px;" title="Chama Alaranjada"></button>
                <button class="color-preset-btn" data-color="#ef4444" style="background: #ef4444; width: 18px; height: 18px; border: none; border-radius: 2px;" title="Sangue Carmesim"></button>
                <button class="color-preset-btn" data-color="#38bdf8" style="background: #38bdf8; width: 18px; height: 18px; border: none; border-radius: 2px;" title="Ciano Espectral"></button>
                <button class="color-preset-btn" data-color="#22c55e" style="background: #22c55e; width: 18px; height: 18px; border: none; border-radius: 2px;" title="Verde Necrópole"></button>
                <button class="color-preset-btn" data-color="#fbbf24" style="background: #fbbf24; width: 18px; height: 18px; border: none; border-radius: 2px;" title="Ouro Sagrado"></button>
              </div>
            </div>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="bone-field-label">Energia / Intensidade:</span>
              <strong id="valLightEnergy" style="color: #fbbf24; font-size: 0.72rem;">${pCfg.light?.energy ?? 2.4}x</strong>
            </div>
            <input type="range" id="inspLightEnergy" min="0.2" max="10.0" step="0.2" value="${pCfg.light?.energy ?? 2.4}" style="width: 100%; accent-color: #fbbf24; margin-top: 3px;" />
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="bone-field-label">Raio de Alcance (Omni Range):</span>
              <strong id="valLightRange" style="color: #38bdf8; font-size: 0.72rem;">${pCfg.light?.range ?? 18.0}m</strong>
            </div>
            <input type="range" id="inspLightRange" min="4" max="50" step="1" value="${pCfg.light?.range ?? 18.0}" style="width: 100%; accent-color: #38bdf8; margin-top: 3px;" />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <label style="display: flex; align-items: center; gap: 5px; cursor: pointer; padding: 4px; background: rgba(0,0,0,0.2); border: 1px solid #1e2436; border-radius: 3px; font-size: 0.65rem;">
              <input type="checkbox" id="inspLightFlicker" ${pCfg.light?.flicker !== false ? 'checked' : ''} />
              <span style="color: #fbbf24;">🔥 Oscilar Tocha</span>
            </label>
            <label style="display: flex; align-items: center; gap: 5px; cursor: pointer; padding: 4px; background: rgba(0,0,0,0.2); border: 1px solid #1e2436; border-radius: 3px; font-size: 0.65rem;">
              <input type="checkbox" id="inspLightShadow" ${pCfg.light?.shadow !== false ? 'checked' : ''} />
              <span style="color: #cbd5e1;">🌑 Sombra 3D</span>
            </label>
          </div>
        </div>
      `;

      const inputName = bodyEl.querySelector('#inspLightName');
      const inputColor = bodyEl.querySelector('#inspLightColorPicker');
      const inputEnergy = bodyEl.querySelector('#inspLightEnergy');
      const valEnergy = bodyEl.querySelector('#valLightEnergy');
      const inputRange = bodyEl.querySelector('#inspLightRange');
      const valRange = bodyEl.querySelector('#valLightRange');
      const checkFlicker = bodyEl.querySelector('#inspLightFlicker');
      const checkShadow = bodyEl.querySelector('#inspLightShadow');

      const applyLight = () => {
        if (this.viewer && typeof this.viewer.applyPlayerLightConfig === 'function') {
          this.viewer.applyPlayerLightConfig(pCfg.light);
        }
      };

      if (inputName) {
        this._addInspectorListener(inputName, 'input', (e) => {
          pCfg.light.name = e.target.value;
          updateTreeLabel('player_light', `TorchLight (${pCfg.light.name} ${pCfg.light.energy}x)`);
        });
      }

      if (inputColor) {
        this._addInspectorListener(inputColor, 'input', (e) => {
          pCfg.light.color = e.target.value;
          applyLight();
        });
      }

      const presetBtns = bodyEl.querySelectorAll('.color-preset-btn');
      presetBtns.forEach(btn => {
        this._addInspectorListener(btn, 'click', () => {
          const c = btn.getAttribute('data-color');
          if (c) {
            pCfg.light.color = c;
            if (inputColor) inputColor.value = c;
            applyLight();
          }
        });
      });

      if (inputEnergy && valEnergy) {
        this._addInspectorListener(inputEnergy, 'input', (e) => {
          pCfg.light.energy = Number(e.target.value);
          valEnergy.textContent = `${pCfg.light.energy.toFixed(1)}x`;
          if (titleEl) titleEl.textContent = `🕯️ TorchLight (${pCfg.light.energy}x)`;
          updateTreeLabel('player_light', `TorchLight (${pCfg.light.name} ${pCfg.light.energy}x)`);
          applyLight();
        });
      }

      if (inputRange && valRange) {
        this._addInspectorListener(inputRange, 'input', (e) => {
          pCfg.light.range = Number(e.target.value);
          valRange.textContent = `${pCfg.light.range.toFixed(1)}m`;
          applyLight();
        });
      }

      if (checkFlicker) {
        this._addInspectorListener(checkFlicker, 'change', (e) => {
          pCfg.light.flicker = e.target.checked;
        });
      }

      if (checkShadow) {
        this._addInspectorListener(checkShadow, 'change', (e) => {
          pCfg.light.shadow = e.target.checked;
        });
      }

    } else if (type === 'player_camera' || nodeId === 'player_camera') {
      const isIso = (pCfg.camera?.projection === 'isometric_2_1');
      if (titleEl) titleEl.textContent = `🎥 Camera3D (${isIso ? 'Isométrica 2:1' : 'Perspectiva'})`;
      if (badgeEl) {
        badgeEl.textContent = 'Camera3D';
        badgeEl.style.color = '#38bdf8';
      }

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">🎥 Modo de Projeção (Godot Camera3D):</span>
            <select id="inspCameraProjection" class="bone-field-select" style="width: 100%; margin-top: 2px; color: #38bdf8; font-weight: bold;">
              <option value="isometric_2_1" ${isIso ? 'selected' : ''}>🏛️ Isométrica 2:1 Ortográfica (Padrão Godot)</option>
              <option value="perspective" ${pCfg.camera?.projection === 'perspective' ? 'selected' : ''}>📐 Perspectiva 3D Livre (FOV 60°)</option>
              <option value="top_down" ${pCfg.camera?.projection === 'top_down' ? 'selected' : ''}>🛰️ Top-Down Tática (90° Perpendicular)</option>
            </select>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="bone-field-label">Zoom / Distância (Size):</span>
              <strong id="valCameraSize" style="color: #38bdf8; font-size: 0.72rem;">${pCfg.camera?.size ?? 28}</strong>
            </div>
            <input type="range" id="inspCameraSize" min="10" max="60" step="1" value="${pCfg.camera?.size ?? 28}" style="width: 100%; accent-color: #38bdf8; margin-top: 3px;" />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <div>
              <div style="display: flex; justify-content: space-between;">
                <span class="bone-field-label">Pitch:</span>
                <strong id="valCameraPitch" style="color: #fbbf24; font-size: 0.68rem;">${Math.round(pCfg.camera?.pitch ?? 35)}°</strong>
              </div>
              <input type="range" id="inspCameraPitch" min="15" max="85" step="1" value="${Math.round(pCfg.camera?.pitch ?? 35)}" style="width: 100%; accent-color: #fbbf24; margin-top: 3px;" />
            </div>
            <div>
              <div style="display: flex; justify-content: space-between;">
                <span class="bone-field-label">Yaw:</span>
                <strong id="valCameraYaw" style="color: #fbbf24; font-size: 0.68rem;">${Math.round(pCfg.camera?.yaw ?? 45)}°</strong>
              </div>
              <input type="range" id="inspCameraYaw" min="0" max="360" step="5" value="${Math.round(pCfg.camera?.yaw ?? 45)}" style="width: 100%; accent-color: #fbbf24; margin-top: 3px;" />
            </div>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="bone-field-label">Altura do Foco (Offset Y Alvo):</span>
              <strong id="valCameraTargetY" style="color: #22c55e; font-size: 0.72rem;">${pCfg.camera?.targetY ?? 1.2}m</strong>
            </div>
            <input type="range" id="inspCameraTargetY" min="0.0" max="6.0" step="0.2" value="${pCfg.camera?.targetY ?? 1.2}" style="width: 100%; accent-color: #22c55e; margin-top: 3px;" />
          </div>

          <div style="display: flex; gap: 4px; margin-top: 4px;">
            <button class="bone-icon-btn" id="btnInspAlignIso" style="flex: 1; color: #38bdf8;">📐 Travar Isometria 2:1</button>
            <button class="bone-icon-btn" id="btnInspAlignTop" style="color: #94a3b8;">🛰️ Vista Top</button>
          </div>
        </div>
      `;

      const selProj = bodyEl.querySelector('#inspCameraProjection');
      const inputSize = bodyEl.querySelector('#inspCameraSize');
      const valSize = bodyEl.querySelector('#valCameraSize');
      const inputPitch = bodyEl.querySelector('#inspCameraPitch');
      const valPitch = bodyEl.querySelector('#valCameraPitch');
      const inputYaw = bodyEl.querySelector('#inspCameraYaw');
      const valYaw = bodyEl.querySelector('#valCameraYaw');
      const inputTargetY = bodyEl.querySelector('#inspCameraTargetY');
      const valTargetY = bodyEl.querySelector('#valCameraTargetY');
      const btnAlignIso = bodyEl.querySelector('#btnInspAlignIso');
      const btnAlignTop = bodyEl.querySelector('#btnInspAlignTop');

      const applyCam = () => {
        if (this.viewer && typeof this.viewer.applyCameraConfig === 'function') {
          this.viewer.applyCameraConfig(pCfg.camera);
        }
      };

      if (selProj) {
        this._addInspectorListener(selProj, 'change', (e) => {
          pCfg.camera.projection = e.target.value;
          if (e.target.value === 'isometric_2_1') {
            pCfg.camera.pitch = 35.264;
            pCfg.camera.yaw = 45;
            if (inputPitch) inputPitch.value = '35';
            if (valPitch) valPitch.textContent = '35°';
            if (inputYaw) inputYaw.value = '45';
            if (valYaw) valYaw.textContent = '45°';
          }
          const isIsoNow = (pCfg.camera.projection === 'isometric_2_1');
          if (titleEl) titleEl.textContent = `🎥 Camera3D (${isIsoNow ? 'Isométrica 2:1' : 'Perspectiva'})`;
          updateTreeLabel('player_camera', `Camera3D (${isIsoNow ? 'Isométrica 2:1' : 'Perspectiva'} size=${pCfg.camera.size})`);
          applyCam();
        });
      }

      if (inputSize && valSize) {
        this._addInspectorListener(inputSize, 'input', (e) => {
          pCfg.camera.size = Number(e.target.value);
          valSize.textContent = pCfg.camera.size;
          updateTreeLabel('player_camera', `Camera3D (${pCfg.camera.projection === 'isometric_2_1' ? 'Isométrica 2:1' : 'Perspectiva'} size=${pCfg.camera.size})`);
          applyCam();
        });
      }

      if (inputPitch && valPitch) {
        this._addInspectorListener(inputPitch, 'input', (e) => {
          pCfg.camera.pitch = Number(e.target.value);
          valPitch.textContent = `${pCfg.camera.pitch}°`;
          applyCam();
        });
      }

      if (inputYaw && valYaw) {
        this._addInspectorListener(inputYaw, 'input', (e) => {
          pCfg.camera.yaw = Number(e.target.value);
          valYaw.textContent = `${pCfg.camera.yaw}°`;
          applyCam();
        });
      }

      if (inputTargetY && valTargetY) {
        this._addInspectorListener(inputTargetY, 'input', (e) => {
          pCfg.camera.targetY = Number(e.target.value);
          valTargetY.textContent = `${pCfg.camera.targetY.toFixed(1)}m`;
          applyCam();
        });
      }

      if (btnAlignIso) {
        this._addInspectorListener(btnAlignIso, 'click', () => {
          pCfg.camera.projection = 'isometric_2_1';
          pCfg.camera.pitch = 35.264;
          pCfg.camera.yaw = 45;
          if (selProj) selProj.value = 'isometric_2_1';
          if (inputPitch) inputPitch.value = '35';
          if (valPitch) valPitch.textContent = '35°';
          if (inputYaw) inputYaw.value = '45';
          if (valYaw) valYaw.textContent = '45°';
          applyCam();
          if (this.modal) this.modal.showToast('📐 Câmera travada na Isometria 2:1 Sagrada', 'gold');
        });
      }

      if (btnAlignTop) {
        this._addInspectorListener(btnAlignTop, 'click', () => {
          pCfg.camera.pitch = 85;
          if (inputPitch) inputPitch.value = '85';
          if (valPitch) valPitch.textContent = '85°';
          applyCam();
        });
      }

    } else if (type === 'player_col' || nodeId === 'player_col') {
      if (titleEl) titleEl.textContent = `🛡️ CollisionShape3D (${pCfg.collision?.shape || 'Cápsula'})`;
      if (badgeEl) {
        badgeEl.textContent = 'Física';
        badgeEl.style.color = '#a3e635';
      }

      const curShape = pCfg.collision?.shape || 'capsule';

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">🛡️ Forma da Colisão (Godot Shape):</span>
            <select id="inspColShape" class="bone-field-select" style="width: 100%; margin-top: 2px; color: #a3e635; font-weight: bold;">
              <option value="capsule" ${curShape === 'capsule' ? 'selected' : ''}>💊 Cápsula 3D (CapsuleShape3D - Recomendado)</option>
              <option value="cylinder" ${curShape === 'cylinder' ? 'selected' : ''}>🛢️ Cilindro 3D (CylinderShape3D)</option>
              <option value="box" ${curShape === 'box' ? 'selected' : ''}>📦 Caixa AABB (BoxShape3D)</option>
            </select>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <div>
              <div style="display: flex; justify-content: space-between;">
                <span class="bone-field-label">Raio:</span>
                <strong id="valColRadius" style="color: #a3e635; font-size: 0.68rem;">${pCfg.collision?.radius ?? 0.6}m</strong>
              </div>
              <input type="range" id="inspColRadius" min="0.2" max="2.0" step="0.05" value="${pCfg.collision?.radius ?? 0.6}" style="width: 100%; accent-color: #a3e635; margin-top: 3px;" />
            </div>
            <div>
              <div style="display: flex; justify-content: space-between;">
                <span class="bone-field-label">Altura:</span>
                <strong id="valColHeight" style="color: #a3e635; font-size: 0.68rem;">${pCfg.collision?.height ?? 1.8}m</strong>
              </div>
              <input type="range" id="inspColHeight" min="0.5" max="4.0" step="0.1" value="${pCfg.collision?.height ?? 1.8}" style="width: 100%; accent-color: #a3e635; margin-top: 3px;" />
            </div>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between;">
              <span class="bone-field-label">Offset Vertical Y:</span>
              <strong id="valColOffsetY" style="color: #22c55e; font-size: 0.68rem;">${pCfg.collision?.offsetY ?? 1.2}m</strong>
            </div>
            <input type="range" id="inspColOffsetY" min="0.0" max="3.0" step="0.1" value="${pCfg.collision?.offsetY ?? 1.2}" style="width: 100%; accent-color: #22c55e; margin-top: 3px;" />
          </div>
        </div>
      `;

      const selShape = bodyEl.querySelector('#inspColShape');
      const inputRadius = bodyEl.querySelector('#inspColRadius');
      const valRadius = bodyEl.querySelector('#valColRadius');
      const inputHeight = bodyEl.querySelector('#inspColHeight');
      const valHeight = bodyEl.querySelector('#valColHeight');
      const inputOffsetY = bodyEl.querySelector('#inspColOffsetY');
      const valOffsetY = bodyEl.querySelector('#valColOffsetY');

      const applyCol = () => {
        if (this.viewer && typeof this.viewer.updatePlayerCollider === 'function') {
          this.viewer.updatePlayerCollider(pCfg.collision);
        }
      };

      if (selShape) {
        this._addInspectorListener(selShape, 'change', (e) => {
          pCfg.collision.shape = e.target.value;
          updateTreeLabel('player_col', `CollisionShape3D (${pCfg.collision.shape} ${pCfg.collision.radius}×${pCfg.collision.height})`);
          applyCol();
        });
      }

      if (inputRadius && valRadius) {
        this._addInspectorListener(inputRadius, 'input', (e) => {
          pCfg.collision.radius = Number(e.target.value);
          valRadius.textContent = `${pCfg.collision.radius.toFixed(2)}m`;
          updateTreeLabel('player_col', `CollisionShape3D (${pCfg.collision.shape} ${pCfg.collision.radius}×${pCfg.collision.height})`);
          applyCol();
        });
      }

      if (inputHeight && valHeight) {
        this._addInspectorListener(inputHeight, 'input', (e) => {
          pCfg.collision.height = Number(e.target.value);
          valHeight.textContent = `${pCfg.collision.height.toFixed(1)}m`;
          updateTreeLabel('player_col', `CollisionShape3D (${pCfg.collision.shape} ${pCfg.collision.radius}×${pCfg.collision.height})`);
          applyCol();
        });
      }

      if (inputOffsetY && valOffsetY) {
        this._addInspectorListener(inputOffsetY, 'input', (e) => {
          pCfg.collision.offsetY = Number(e.target.value);
          valOffsetY.textContent = `${pCfg.collision.offsetY.toFixed(1)}m`;
          applyCol();
        });
      }

    } else if (nodeData && (type === 'object' || type === 'mesh' || nodeData.isObject3D)) {
      const obj = nodeData;
      const cleanName = (obj.name || nodeId).replace(/\.[^/.]+$/, '');
      if (titleEl) titleEl.textContent = `📦 ${cleanName}`;
      if (badgeEl) {
        badgeEl.textContent = obj.isMesh ? 'MeshInstance3D' : 'Node3D';
        badgeEl.style.color = '#38bdf8';
      }

      if (!obj.userData) obj.userData = {};
      if (!obj.userData.modelId) {
        obj.userData.modelId = String(obj.name || '').replace(/\.[^/.]+$/, '').replace(/_\d+$/, '');
      }

      const sourceAsset = obj.userData.modelId || 'desconhecido';
      const px = obj.position?.x?.toFixed(2) ?? '0.00';
      const py = obj.position?.y?.toFixed(2) ?? '0.00';
      const pz = obj.position?.z?.toFixed(2) ?? '0.00';
      const rotDeg = Math.round(((obj.rotation?.y || 0) * 180) / Math.PI);
      const sx = (obj.scale?.x ?? 1.0).toFixed(4);
      const sy = (obj.scale?.y ?? 1.0).toFixed(4);
      const sz = (obj.scale?.z ?? 1.0).toFixed(4);

      bodyEl.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div>
            <span class="bone-field-label">🏷️ Nome do Nó (Node3D):</span>
            <input type="text" id="inspEntityName" class="bone-field-input" style="width: 100%; margin-top: 2px; color: #38bdf8; font-weight: bold;" value="${obj.name || ''}" placeholder="Nome semântico da instância..." />
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px; font-size: 0.62rem; color: #64748b;">
              <span>🔒 Asset Físico (Origem):</span>
              <strong style="color: #fbbf24; font-family: monospace;">${sourceAsset}.glb</strong>
            </div>
          </div>

          <!-- POSIÇÃO 3D -->
          <div style="padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 4px;">
            <span class="bone-field-label" style="display:block; margin-bottom: 4px; color: #cbd5e1;">✥ Transform (Posição 3D):</span>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
              <div>
                <span style="font-size: 0.6rem; color: #ef4444; font-weight: bold;">X (Lado)</span>
                <input type="number" id="inspEntityPosX" class="bone-field-input" step="0.5" value="${px}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #22c55e; font-weight: bold;">Y (Altura)</span>
                <input type="number" id="inspEntityPosY" class="bone-field-input" step="0.5" value="${py}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #3b82f6; font-weight: bold;">Z (Frente)</span>
                <input type="number" id="inspEntityPosZ" class="bone-field-input" step="0.5" value="${pz}" style="width: 100%; text-align: center;" />
              </div>
            </div>
          </div>

          <!-- ROTAÇÃO Y (GIRAR) -->
          <div style="padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span class="bone-field-label" style="color: #cbd5e1;">↻ Rotação (Girar Y):</span>
              <span id="valEntityRotY" style="font-size: 0.65rem; color: #fbbf24; font-weight: bold;">${rotDeg}°</span>
            </div>
            <input type="range" id="inspEntityRotY" min="-180" max="180" step="5" value="${rotDeg}" style="width: 100%; cursor: pointer;" />
          </div>

          <!-- ESCALA & DIMENSÕES 3D (LARGURA, ALTURA, COMPRIMENTO) -->
          <div style="padding: 6px; background: rgba(0,0,0,0.25); border: 1px solid #1e2436; border-radius: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span class="bone-field-label" style="color: #cbd5e1;">📐 Escala & Dimensões (X, Y, Z):</span>
              <button id="btnResetEntityScale" class="bone-icon-btn" style="padding: 1px 5px; font-size: 0.55rem; color: #94a3b8;" title="Resetar escala para 1.0x">1.0x Padrão</button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
              <div>
                <span style="font-size: 0.6rem; color: #ef4444; font-weight: bold;">Largura (X)</span>
                <input type="number" id="inspEntityScaleX" class="bone-field-input" step="0.05" min="0.0001" value="${sx}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #22c55e; font-weight: bold;">Altura (Y)</span>
                <input type="number" id="inspEntityScaleY" class="bone-field-input" step="0.05" min="0.0001" value="${sy}" style="width: 100%; text-align: center;" />
              </div>
              <div>
                <span style="font-size: 0.6rem; color: #3b82f6; font-weight: bold;">Comp. (Z)</span>
                <input type="number" id="inspEntityScaleZ" class="bone-field-input" step="0.05" min="0.0001" value="${sz}" style="width: 100%; text-align: center;" />
              </div>
            </div>
          </div>

          <div style="display: flex; gap: 4px; margin-top: 4px;">
            <button class="bone-icon-btn" id="btnInspFocusEntity" style="flex: 1; color: #38bdf8; font-weight: bold;">🎯 Focar Objeto [F]</button>
            <button class="bone-icon-btn" id="btnInspDeleteEntity" style="color: #ef4444;">🗑️ Excluir Nó</button>
          </div>
        </div>
      `;

      const inputName = bodyEl.querySelector('#inspEntityName');
      const inputX = bodyEl.querySelector('#inspEntityPosX');
      const inputY = bodyEl.querySelector('#inspEntityPosY');
      const inputZ = bodyEl.querySelector('#inspEntityPosZ');
      const inputRotY = bodyEl.querySelector('#inspEntityRotY');
      const valRotY = bodyEl.querySelector('#valEntityRotY');
      const inputScaleX = bodyEl.querySelector('#inspEntityScaleX');
      const inputScaleY = bodyEl.querySelector('#inspEntityScaleY');
      const inputScaleZ = bodyEl.querySelector('#inspEntityScaleZ');
      const btnResetScale = bodyEl.querySelector('#btnResetEntityScale');
      const btnFocus = bodyEl.querySelector('#btnInspFocusEntity');
      const btnDelete = bodyEl.querySelector('#btnInspDeleteEntity');

      let beforeEntitySnapshot = null;
      const captureEntityBefore = () => {
        if (!beforeEntitySnapshot && obj.position) {
          beforeEntitySnapshot = {
            pos: obj.position.clone(),
            rot: obj.rotation.clone(),
            scale: obj.scale.clone()
          };
        }
      };

      const pushEntityHistoryChange = () => {
        if (beforeEntitySnapshot && obj && this.viewer && typeof this.viewer.pushHistory === 'function') {
          const cur = {
            pos: obj.position.clone(),
            rot: obj.rotation.clone(),
            scale: obj.scale.clone()
          };
          if (!cur.pos.equals(beforeEntitySnapshot.pos) || !cur.rot.equals(beforeEntitySnapshot.rot) || !cur.scale.equals(beforeEntitySnapshot.scale)) {
            this.viewer.pushHistory({
              type: 'transform',
              node: obj,
              before: beforeEntitySnapshot,
              after: cur
            });
            if (typeof this.viewer.onTransformChange === 'function') {
              this.viewer.onTransformChange(obj);
            }
          }
        }
        beforeEntitySnapshot = null;
      };

      if (inputName) {
        this._addInspectorListener(inputName, 'input', (e) => {
          obj.name = e.target.value.trim() || obj.name;
          updateTreeLabel(nodeId, obj.name);
        });
      }

      const syncObjPos = () => {
        if (obj.position) {
          obj.position.x = Number(inputX?.value || 0);
          obj.position.y = Number(inputY?.value || 0);
          obj.position.z = Number(inputZ?.value || 0);
          obj.updateMatrixWorld(true);
          if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          pushEntityHistoryChange();
        }
      };
      [inputX, inputY, inputZ].forEach(inp => {
        if (inp) {
          this._addInspectorListener(inp, 'focus', captureEntityBefore);
          this._addInspectorListener(inp, 'change', syncObjPos);
        }
      });

      // Listeners de Rotacao Y
      if (inputRotY) {
        this._addInspectorListener(inputRotY, 'mousedown', captureEntityBefore);
        this._addInspectorListener(inputRotY, 'input', (e) => {
          const deg = Number(e.target.value);
          if (obj.rotation) {
            obj.rotation.y = deg * (Math.PI / 180);
            obj.updateMatrixWorld(true);
            if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          }
          if (valRotY) valRotY.textContent = `${deg}°`;
        });
        this._addInspectorListener(inputRotY, 'change', pushEntityHistoryChange);
      }

      // Listeners de Escala 3D
      const syncObjScale = () => {
        if (obj.scale) {
          const sx = Math.max(0.0001, Number(inputScaleX?.value || 1.0));
          const sy = Math.max(0.0001, Number(inputScaleY?.value || 1.0));
          const sz = Math.max(0.0001, Number(inputScaleZ?.value || 1.0));
          obj.scale.set(sx, sy, sz);
          obj.updateMatrixWorld(true);
          if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          pushEntityHistoryChange();
        }
      };

      [inputScaleX, inputScaleY, inputScaleZ].forEach(inp => {
        if (inp) {
          this._addInspectorListener(inp, 'focus', captureEntityBefore);
          this._addInspectorListener(inp, 'change', syncObjScale);
        }
      });

      if (btnResetScale) {
        this._addInspectorListener(btnResetScale, 'click', () => {
          captureEntityBefore();
          if (obj.scale) {
            obj.scale.set(1, 1, 1);
            obj.updateMatrixWorld(true);
            if (this.viewer && this.viewer.selectionBox) this.viewer.selectionBox.update();
          }
          if (inputScaleX) inputScaleX.value = '1.00';
          if (inputScaleY) inputScaleY.value = '1.00';
          if (inputScaleZ) inputScaleZ.value = '1.00';
          pushEntityHistoryChange();
        });
      }


      if (btnFocus) {
        this._addInspectorListener(btnFocus, 'click', () => {
          if (this.viewer && typeof this.viewer.fitCameraToModel === 'function') {
            this.viewer.fitCameraToModel(obj);
          }
        });
      }

      if (btnDelete) {
        this._addInspectorListener(btnDelete, 'click', () => {
          this.handleDeleteSelectedNode();
        });
      }

    } else {
      if (titleEl) titleEl.textContent = `🔍 ${nodeName || 'Nó Selecionado'}`;
      if (badgeEl) {
        badgeEl.textContent = (type || 'NODE').toUpperCase();
        badgeEl.style.color = '#94a3b8';
      }
      bodyEl.innerHTML = `
        <div style="padding: 10px; text-align: center; color: #94a3b8; font-size: 0.68rem;">
          Nó <strong>${nodeName || nodeId}</strong> (${type}) selecionado.<br/>
          Propriedades estruturais disponíveis nos acordeões abaixo.
        </div>
      `;
    }
  }

  _syncInspectorWithNode(type, nodeData) {
    if (type === 'light') {
      const secLight = document.getElementById('secLightNodes');
      if (secLight && !secLight.classList.contains('open')) secLight.classList.add('open');
      secLight?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (type === 'object' || type === 'mesh') {
      const secTransform = document.getElementById('secTransform');
      const secDissector = document.getElementById('secDissector');
      if (secTransform && !secTransform.classList.contains('open')) secTransform.classList.add('open');
      if (secDissector && !secDissector.classList.contains('open')) secDissector.classList.add('open');
    } else if (type === 'collision') {
      const secCol = document.getElementById('secCollision');
      if (secCol && !secCol.classList.contains('open')) secCol.classList.add('open');
    } else if (type === 'root') {
      const secLore = document.getElementById('secLore');
      if (secLore && !secLore.classList.contains('open')) secLore.classList.add('open');
    }
  }

  handleNodeDoubleClicked(object3D, cleanLabel) {
    if (!object3D) return;

    // 1. Foca a câmera 3D no objeto selecionado
    if (this.viewer) {
      if (typeof this.viewer.fitCameraToModel === 'function') {
        this.viewer.fitCameraToModel(object3D);
      } else if (typeof this.viewer.focusOnMesh === 'function') {
        this.viewer.focusOnMesh(object3D);
      }
    }

    // 2. Localiza o Bone de origem no Catálogo
    const rawBase = (object3D.userData?.modelId || object3D.name || cleanLabel || '')
      .replace(/\.[^/.]+$/, '')
      .replace(/_\d+$/, '')
      .toLowerCase();

    const catalogItem = this.catalog?.items?.find(
      i => (i.modelId || '').toLowerCase() === rawBase ||
           (i.name || '').toLowerCase() === (object3D.name || '').toLowerCase() ||
           i.id === object3D.name ||
           (i.path || '').toLowerCase().includes(rawBase)
    );

    if (catalogItem) {
      this.catalog.selectItem(catalogItem.id);
      if (this.listUI) {
        this.listUI.render();
        this.listUI.scrollToActive();
      }

      // Comuta para a aba Catálogo no painel esquerdo
      const tabCatalog = document.getElementById('btnDockTabCatalog');
      if (tabCatalog) {
        tabCatalog.click();
      }

      if (this.modal) {
        this.modal.showToast(`🏛️ Ficha de [${catalogItem.name}] aberta no Catálogo e Inspetor`, 'gold');
      }
    }

    if (typeof this.onNodeDoubleClicked === 'function') {
      this.onNodeDoubleClicked(object3D, catalogItem);
    }
  }

  syncSelectionFrom3D(node) {
    if (!node) return;
    const currentModel = this.viewer ? this.viewer.currentModel : null;
    if (!currentModel) return;

    const isActScene = Boolean(
      (this.getViewMode && this.getViewMode() === 'act_scene') ||
      (currentModel.userData?.isMasterScene || (currentModel.name || '').startsWith('MasterScene_'))
    );

    if (isActScene) {
      // Procura se o nó é um filho direto da masterScene ou um descendente
      let targetEntity = node;
      while (targetEntity && targetEntity.parent && targetEntity.parent !== currentModel) {
        targetEntity = targetEntity.parent;
      }
      if (targetEntity && targetEntity.parent === currentModel) {
        this.selectedNodeId = targetEntity.uuid;
        this.selectedNodeType = 'object';
        const cleanId = String(targetEntity.userData?.modelId || targetEntity.name || '').toLowerCase();
        const isWall = (
          cleanId.includes('parede') ||
          cleanId.includes('portal') ||
          cleanId.includes('porta') ||
          cleanId.includes('pilar') ||
          cleanId.includes('muro') ||
          cleanId.includes('canto')
        );
        if (isWall) this.expandedFolders.add('group_structure');
        else this.expandedFolders.add('group_props');

        this.render();

        setTimeout(() => {
          const row = this.container ? this.container.querySelector(`.bone-scene-node-row[data-node-id="${targetEntity.uuid}"]`) : null;
          if (row) {
            row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 40);
      }
    } else {
      this.selectedNodeId = node.uuid;
      this.selectedNodeType = node.isMesh ? 'mesh' : (node.isLight ? 'light' : 'object');
      this.render();
      setTimeout(() => {
        const row = this.container ? this.container.querySelector(`.bone-scene-node-row[data-node-id="${node.uuid}"]`) : null;
        if (row) {
          row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 40);
    }
  }

  destroy() {
    this._clearInspectorListeners();
    for (const { element, event, handler } of this._eventListeners) {
      if (element) element.removeEventListener(event, handler);
    }
    this._eventListeners = [];
    if (this.container) this.container.innerHTML = '';
  }
}
