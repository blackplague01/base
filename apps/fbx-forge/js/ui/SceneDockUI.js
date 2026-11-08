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
    modal = null,
    getViewMode = null,
    onNodeSelected = null
  }) {
    this.container = container;
    this.viewer = viewer;
    this.catalog = catalog;
    this.projectGovernance = projectGovernance;
    this.lightLayersUI = lightLayersUI;
    this.sceneTreeUI = sceneTreeUI;
    this.modal = modal;
    this.getViewMode = getViewMode;
    this.onNodeSelected = onNodeSelected;

    this.selectedNodeId = null;
    this.selectedNodeType = null; // 'root' | 'group' | 'object' | 'mesh' | 'light' | 'collision' | 'spawn'
    this.searchQuery = '';
    
    // Grupos colapsáveis por padrão na Cena
    this.expandedFolders = new Set(['group_props', 'group_structure', 'group_lights']);
    this.expandedObjects = new Set();

    this._eventListeners = [];

    this._init();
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
          
          <button id="btnSceneFocusNode" class="bone-icon-btn" title="Focar Câmera no Nó Selecionado" style="font-size: 0.72rem; padding: 3px 6px; color: #38bdf8;">
            🎯 Focar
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
        if (this.sceneTreeUI && typeof this.sceneTreeUI.handleRestoreAllVisibility === 'function') {
          this.sceneTreeUI.handleRestoreAllVisibility();
        }
        if (this.viewer && this.viewer.currentModel) {
          this.viewer.currentModel.traverse((child) => {
            if (child.isMesh) child.visible = true;
          });
        }
        this.render();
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
    if (!this.selectedNodeId || !this.viewer) return;

    if (this.selectedNodeType === 'object' || this.selectedNodeType === 'mesh') {
      if (this.viewer.selectedNode && typeof this.viewer.focusOnMesh === 'function') {
        this.viewer.focusOnMesh(this.viewer.selectedNode);
      } else if (this.viewer.currentModel) {
        this.viewer.currentModel.traverse((child) => {
          if (child.uuid === this.selectedNodeId || child.name === this.selectedNodeId) {
            this.viewer.focusOnMesh(child);
          }
        });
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
      // Remove objeto instanciado na cena
      if (this.viewer && this.viewer.currentModel) {
        const toRemove = this.viewer.currentModel.children.find(
          c => c.uuid === this.selectedNodeId || c.name === this.selectedNodeId
        );
        if (toRemove) {
          this.viewer.currentModel.remove(toRemove);
          if (this.viewer.selectedNode === toRemove) this.viewer.selectNode(null);
          this.selectedNodeId = null;
          this.render();
          if (this.modal) this.modal.showToast(`Nó '${toRemove.name}' removido da cena.`, 'blood');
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
    const groupPropsNodes = [];
    let lightCount = 0;

    for (const child of masterScene.children) {
      if (child.userData?.isTerrainLayer || (child.name || '').startsWith('Camada_Terrenos_')) {
        groupTerrainNodes.push(child);
        continue;
      }

      const cleanId = String(child.userData?.modelId || child.name || '').toLowerCase().replace(/\.[^/.]+$/, '');
      const isWallOrStructure = (
        cleanId.includes('parede') ||
        cleanId.includes('portal') ||
        cleanId.includes('porta') ||
        cleanId.includes('pilar') ||
        cleanId.includes('muro') ||
        cleanId.includes('canto')
      );

      if (isWallOrStructure) {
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
        renderChildren: (container) => {
          for (const wallNode of groupStructureNodes) {
            this._renderSceneEntityNode(container, wallNode, '🧱');
          }
        }
      });
    }

    // 5. PASTA 4: DISPOSITIVOS & MOBILIÁRIO (Candelabros, gaiolas, pedestais, grimórios)
    if (groupPropsNodes.length > 0) {
      this._renderFolderGroup(sceneNodesWrapper, {
        id: 'group_props',
        icon: '📦',
        title: 'Dispositivos & Mobiliário',
        countLabel: `${groupPropsNodes.length} entidades`,
        color: '#c084fc',
        renderChildren: (container) => {
          for (const propNode of groupPropsNodes) {
            this._renderSceneEntityNode(container, propNode, '📦');
          }
        }
      });
    }

    // 6. NÓ DE PLAYER SPAWN (Marker3D de entrada)
    const spawnNode = masterScene.userData?.playerSpawn || (this.catalog && this.catalog.getSelectedItem()?.playerSpawn);
    if (spawnNode || true) {
      totalNodesCount++;
      const isSpawnSelected = (this.selectedNodeId === 'scene_spawn');
      const spawnEl = document.createElement('div');
      spawnEl.className = `bone-scene-node-row ${isSpawnSelected ? 'selected' : ''}`;
      spawnEl.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 6px;
        border-radius: 3px;
        cursor: pointer;
        font-size: 0.68rem;
        color: ${isSpawnSelected ? '#f43f5e' : '#cbd5e1'};
        background: ${isSpawnSelected ? 'rgba(244, 63, 94, 0.15)' : 'transparent'};
        border-left: ${isSpawnSelected ? '2px solid #f43f5e' : '2px solid transparent'};
      `;
      spawnEl.innerHTML = `
        <span style="font-size: 0.75rem; color: #f43f5e;">⚔️</span>
        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">PlayerSpawn (Entrada do Herói)</span>
        <span style="font-size: 0.58rem; color: #f43f5e; background: rgba(244,63,94,0.15); padding: 1px 4px; border-radius: 2px;">Marker3D</span>
      `;
      spawnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectNode('scene_spawn', 'spawn', 'PlayerSpawn (Marker3D)');
      });
      sceneNodesWrapper.appendChild(spawnEl);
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
      color: ${isSelected ? '#38bdf8' : '#e2e8f0'};
      background: ${isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent'};
      border-left: ${isSelected ? '2px solid #38bdf8' : '2px solid transparent'};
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
      <span style="font-size: 0.56rem; color: #64748b; background: rgba(0,0,0,0.3); padding: 1px 4px; border-radius: 2px;">Node3D</span>
    `;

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
   * Helper para renderizar pastas retráteis de grupo (Pastas Lógicas de Cena)
   */
  _renderFolderGroup(parentEl, { id, icon, title, countLabel, color, renderChildren }) {
    const isExpanded = this.expandedFolders.has(id);

    const folderRow = document.createElement('div');
    folderRow.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 4px 6px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 0.68rem;
      color: ${color || '#cbd5e1'};
      background: rgba(255, 255, 255, 0.02);
      font-weight: 600;
      user-select: none;
    `;
    folderRow.innerHTML = `
      <span style="font-size: 0.58rem; color: #64748b; width: 10px; text-align: center;">${isExpanded ? '▼' : '▶'}</span>
      <span style="font-size: 0.8rem;">${icon}</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${title}</span>
      <span style="font-size: 0.58rem; color: #64748b; margin-left: auto;">${countLabel || ''}</span>
    `;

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
  _renderSubItemRow(parentEl, { icon, title, badge, color, onClick }) {
    const row = document.createElement('div');
    row.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 2px 4px;
      border-radius: 2px;
      cursor: pointer;
      font-size: 0.65rem;
      color: ${color || '#cbd5e1'};
    `;
    row.innerHTML = `
      <span style="font-size: 0.72rem;">${icon}</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${title}</span>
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

    const footerIcon = this.container.querySelector('#sceneFooterIcon');
    const footerName = this.container.querySelector('#sceneFooterNodeName');
    const footerType = this.container.querySelector('#sceneFooterNodeType');
    const btnDelete = this.container.querySelector('#btnSceneDeleteNode');

    if (footerName) footerName.textContent = nodeName || nodeId;
    if (footerType) footerType.textContent = type.toUpperCase();

    let icon = '🌲';
    if (type === 'object') icon = '📦';
    else if (type === 'mesh') icon = '🔹';
    else if (type === 'light') icon = '💡';
    else if (type === 'collision') icon = '🛡️';
    else if (type === 'spawn') icon = '⚔️';
    else if (type === 'group') icon = '📁';
    if (footerIcon) footerIcon.textContent = icon;

    if (btnDelete) {
      btnDelete.disabled = (type === 'root' || type === 'group');
    }

    this.render();

    // Sincroniza com o inspetor direito
    this._syncInspectorWithNode(type, nodeData);

    if (typeof this.onNodeSelected === 'function') {
      this.onNodeSelected(nodeId, type, nodeData);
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
    for (const { element, event, handler } of this._eventListeners) {
      if (element) element.removeEventListener(event, handler);
    }
    this._eventListeners = [];
    if (this.container) this.container.innerHTML = '';
  }
}
