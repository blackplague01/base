/**
 * SceneDockUI.js · Painel de Cena & Árvore de Nós Soberana (Estilo Godot 4)
 * 
 * Posicionado no painel lateral esquerdo (Dock Scene), exibe a árvore canônica
 * de nós da cena em edição (Peça Solo ou Cena do Ato):
 * - Nó Raiz (Cena do Ato ou Objeto Mestre Bone)
 * - MeshInstance3D (Sub-malhas com toggle de visibilidade e tintura)
 * - Light3D (OmniLight3D e SpotLight3D com indicador de cor e flicker)
 * - CollisionShape3D (Colisor e Footprint da grade)
 * - PlayerSpawn (Marcador 3D de nascimento do jogador)
 */

export class SceneDockUI {
  constructor({
    container,
    viewer,
    catalog,
    lightLayersUI,
    sceneTreeUI,
    modal,
    onNodeSelected = null
  }) {
    this.container = container;
    this.viewer = viewer;
    this.catalog = catalog;
    this.lightLayersUI = lightLayersUI;
    this.sceneTreeUI = sceneTreeUI;
    this.modal = modal;
    this.onNodeSelected = onNodeSelected;

    this.selectedNodeId = null;
    this.selectedNodeType = null; // 'root' | 'mesh' | 'light' | 'collision' | 'spawn'
    this.searchQuery = '';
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
          <!-- BOTÃO ADICIONAR NÓ (DROPDOWN) -->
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

    if (this.selectedNodeType === 'mesh' && this.viewer.currentModel) {
      this.viewer.currentModel.traverse((child) => {
        if (child.uuid === this.selectedNodeId && typeof this.viewer.focusOnMesh === 'function') {
          this.viewer.focusOnMesh(child);
        }
      });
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

    const activeItem = this.catalog ? this.catalog.getSelectedItem() : null;
    const currentModel = this.viewer ? this.viewer.currentModel : null;

    if (!activeItem && !currentModel) {
      scrollArea.innerHTML = `
        <div style="padding: 24px; text-align: center; color: #64748b; font-size: 0.7rem;">
          Nenhum modelo ou cena carregada.<br/>
          <span style="font-size: 0.65rem; color: #475569;">Selecione um asset no FileSystem ou gere uma Cena do Ato.</span>
        </div>
      `;
      if (badge) badge.textContent = '0 nós';
      return;
    }

    scrollArea.innerHTML = '';
    let totalNodesCount = 1; // Nó Raiz

    // 1. NÓ RAIZ (Node3D / Bone Master)
    const rootName = activeItem ? (activeItem.name || activeItem.id || 'Cena') : 'MasterScene';
    const isRootSelected = (this.selectedNodeId === 'root');

    const rootEl = document.createElement('div');
    rootEl.className = `bone-scene-node-row ${isRootSelected ? 'selected' : ''}`;
    rootEl.style.cssText = `
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 6px;
      border-radius: 3px;
      cursor: pointer;
      font-size: 0.72rem;
      color: ${isRootSelected ? '#fbbf24' : '#f8fafc'};
      background: ${isRootSelected ? 'rgba(251, 191, 36, 0.15)' : 'rgba(255, 255, 255, 0.03)'};
      border-left: ${isRootSelected ? '2px solid #fbbf24' : '2px solid transparent'};
      font-weight: bold;
    `;
    rootEl.innerHTML = `
      <span style="font-size: 0.65rem; color: #94a3b8;">▼</span>
      <span style="font-size: 0.85rem;">🏛️</span>
      <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${rootName}</span>
      <span style="font-size: 0.58rem; color: #64748b; background: rgba(0,0,0,0.3); padding: 1px 4px; border-radius: 2px;">Node3D</span>
    `;
    rootEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectNode('root', 'root', rootName);
    });
    scrollArea.appendChild(rootEl);

    // CONTAINER DE FILHOS
    const childrenContainer = document.createElement('div');
    childrenContainer.style.cssText = 'display: flex; flex-direction: column; gap: 2px; margin-left: 14px; border-left: 1px dashed rgba(255,255,255,0.08); padding-left: 6px; margin-top: 2px;';

    // 2. NÓS DE SUB-MALHAS (MeshInstance3D)
    if (currentModel) {
      const meshes = [];
      currentModel.traverse((child) => {
        if (child.isMesh) meshes.push(child);
      });

      for (const mesh of meshes) {
        const meshName = mesh.name || 'MeshInstance3D';
        if (this.searchQuery && !meshName.toLowerCase().includes(this.searchQuery)) {
          continue;
        }

        totalNodesCount++;
        const isSelected = (this.selectedNodeId === mesh.uuid);
        const isVisible = (mesh.visible !== false);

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

        const triCount = mesh.geometry?.index ? (mesh.geometry.index.count / 3) : (mesh.geometry?.attributes?.position?.count / 3 || 0);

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

    // 3. NÓS DE LUZ (OmniLight3D / SpotLight3D)
    const lights = this.lightLayersUI ? this.lightLayersUI.activeLights : (activeItem?.luzes || []);
    if (Array.isArray(lights)) {
      lights.forEach((light, idx) => {
        const lightId = `light_${idx}`;
        const isSelected = (this.selectedNodeId === lightId);
        const lightName = light.name || `Light_${idx + 1}`;
        const isOmni = (light.tipo === 'OmniLight3D' || !light.tipo);
        const icon = isOmni ? '💡' : '🔦';

        if (this.searchQuery && !lightName.toLowerCase().includes(this.searchQuery)) {
          return;
        }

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
          <span style="font-size: 0.75rem;">${icon}</span>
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

    // 4. NÓ DE COLISÃO (CollisionShape3D)
    if (activeItem && activeItem.footprint) {
      const colId = 'collision_node';
      const isSelected = (this.selectedNodeId === colId);
      totalNodesCount++;

      const colRow = document.createElement('div');
      colRow.className = `bone-scene-node-row ${isSelected ? 'selected' : ''}`;
      colRow.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 6px;
        border-radius: 3px;
        cursor: pointer;
        font-size: 0.68rem;
        color: ${isSelected ? '#a3e635' : '#cbd5e1'};
        background: ${isSelected ? 'rgba(163, 230, 53, 0.15)' : 'transparent'};
        border-left: ${isSelected ? '2px solid #a3e635' : '2px solid transparent'};
      `;
      colRow.innerHTML = `
        <span style="font-size: 0.75rem; color: #a3e635;">🛡️</span>
        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">CollisionShape3D</span>
        <span style="font-size: 0.58rem; color: #4ade80;">${activeItem.footprint}</span>
      `;
      colRow.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectNode(colId, 'collision', `CollisionShape3D (${activeItem.footprint})`, activeItem);
      });
      childrenContainer.appendChild(colRow);
    }

    // 5. NÓ DE PLAYER SPAWN (Marker3D / PlayerSpawn)
    if (activeItem && activeItem.playerSpawn) {
      const spawnId = 'spawn_node';
      const isSelected = (this.selectedNodeId === spawnId);
      totalNodesCount++;

      const spawnRow = document.createElement('div');
      spawnRow.className = `bone-scene-node-row ${isSelected ? 'selected' : ''}`;
      spawnRow.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 6px;
        border-radius: 3px;
        cursor: pointer;
        font-size: 0.68rem;
        color: ${isSelected ? '#f43f5e' : '#cbd5e1'};
        background: ${isSelected ? 'rgba(244, 63, 94, 0.15)' : 'transparent'};
        border-left: ${isSelected ? '2px solid #f43f5e' : '2px solid transparent'};
      `;
      spawnRow.innerHTML = `
        <span style="font-size: 0.75rem; color: #f43f5e;">⚔️</span>
        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">PlayerSpawn</span>
        <span style="font-size: 0.58rem; color: #f43f5e;">Marker3D</span>
      `;
      spawnRow.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectNode(spawnId, 'spawn', 'PlayerSpawn', activeItem.playerSpawn);
      });
      childrenContainer.appendChild(spawnRow);
    }

    scrollArea.appendChild(childrenContainer);

    if (badge) {
      badge.textContent = `${totalNodesCount} nós`;
    }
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
    if (type === 'mesh') icon = '🔹';
    else if (type === 'light') icon = '💡';
    else if (type === 'collision') icon = '🛡️';
    else if (type === 'spawn') icon = '⚔️';
    if (footerIcon) footerIcon.textContent = icon;

    if (btnDelete) {
      btnDelete.disabled = (type === 'root');
    }

    this.render();

    // Sincroniza com inspetor direito
    this._syncInspectorWithNode(type, nodeData);

    if (typeof this.onNodeSelected === 'function') {
      this.onNodeSelected(nodeId, type, nodeData);
    }
  }

  _syncInspectorWithNode(type, nodeData) {
    if (type === 'light') {
      // Abre e destaca o acordeão de luzes
      const secLight = document.getElementById('secLightNodes');
      if (secLight && !secLight.classList.contains('open')) {
        secLight.classList.add('open');
      }
      secLight?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (type === 'mesh') {
      // Abre e destaca o transform e dissector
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

  destroy() {
    for (const { element, event, handler } of this._eventListeners) {
      if (element) element.removeEventListener(event, handler);
    }
    this._eventListeners = [];
    if (this.container) this.container.innerHTML = '';
  }
}
