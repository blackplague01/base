/**
 * SCENE TREE UI · O DISSECADOR DE CENÁRIOS E CAMADAS MODULARES
 * Gerencia a inspeção, seleção múltipla e dissecação cirúrgica de modelos 3D:
 * 1. MODO CAMADAS (Default, estilo Godot _all_mi): Lista plana de todas as sub-malhas/MeshInstance3D,
 *    com checkboxes de multi-seleção, agrupamento de famílias (tronco + folhas), isolamento solo,
 *    tintura, exportação de peça individual e FORJA DE GLB MULTI-CAMADAS UNIFICADO.
 * 2. MODO OUTLINER: Árvore hierárquica completa de grupos, armatures e nós da cena.
 */

import { DioramaComposer } from '../engine/DioramaComposer.js';

export class SceneTreeUI {
  constructor({
    container,
    searchInput,
    selectedNodeInfo,
    btnDeleteSelected,
    btnExportPrunedGLB,
    btnIsolateSelected,
    btnExportIsolatedGLB,
    viewer,
    modal,
    fileStore,
    onAssetForged = null
  }) {
    this.container = container;
    this.dioramaComposer = new DioramaComposer();
    this.searchInput = searchInput;
    this.selectedNodeInfo = selectedNodeInfo;
    this.btnDeleteSelected = btnDeleteSelected;
    this.btnExportPrunedGLB = btnExportPrunedGLB;
    this.btnIsolateSelected = btnIsolateSelected;
    this.btnExportIsolatedGLB = btnExportIsolatedGLB;
    this.viewer = viewer;
    this.modal = modal;
    this.fileStore = fileStore;
    this.onAssetForged = onAssetForged;

    // Elementos de alternância entre Camadas Modulares e Outliner
    this.btnToggleDissectorMode = document.getElementById('btnToggleDissectorMode');
    this.dissectorModeIcon = document.getElementById('dissectorModeIcon');
    this.dissectorModeTitle = document.getElementById('dissectorModeTitle');
    this.sceneNodeCount = document.getElementById('sceneNodeCount');
    this.btnRestoreAllVis = document.getElementById('btnRestoreAllVis');
    this.btnExportMultiLayersGLB = document.getElementById('btnExportMultiLayersGLB');

    // Estado de Multi-Seleção de Camadas (Para Forja Cirúrgica de GLB)
    this.selectedLayerUuids = new Set();

    // Modo padrão: 'layers' (Camadas & Sub-malhas diretas estilo Godot _all_mi)
    this.dissectorMode = 'layers';
    this.searchQuery = '';

    this._bindEvents();
    this._updateModeControls();
  }

  _bindEvents() {
    if (this.searchInput) {
      this.searchInput.addEventListener('input', (e) => {
        this.searchQuery = (e.target.value || '').trim().toLowerCase();
        this.render();
      });
    }

    if (this.btnToggleDissectorMode) {
      this.btnToggleDissectorMode.addEventListener('click', () => {
        this.dissectorMode = this.dissectorMode === 'layers' ? 'tree' : 'layers';
        this._updateModeControls();
        this.render();
        const modeLabel = this.dissectorMode === 'layers' ? 'Camadas & Sub-malhas (_all_mi)' : 'Árvore Outliner Completa';
        this.modal.showToast(`Modo alterado para: ${modeLabel}`, 'gold');
      });
    }

    if (this.btnRestoreAllVis) {
      this.btnRestoreAllVis.addEventListener('click', () => {
        this.handleRestoreAllVisibility();
      });
    }

    if (this.btnDeleteSelected) {
      this.btnDeleteSelected.addEventListener('click', () => {
        this.handleDeleteSelectedNode();
      });
    }

    if (this.btnExportPrunedGLB) {
      this.btnExportPrunedGLB.addEventListener('click', () => {
        this.handleExportPrunedGLB();
      });
    }

    if (this.btnIsolateSelected) {
      this.btnIsolateSelected.addEventListener('click', () => {
        this.handleToggleIsolate();
      });
    }

    if (this.btnExportIsolatedGLB) {
      this.btnExportIsolatedGLB.addEventListener('click', () => {
        this.handleExportIsolatedGLB();
      });
    }

    if (this.btnExportMultiLayersGLB) {
      this.btnExportMultiLayersGLB.addEventListener('click', () => {
        this.handleExportSelectedLayersGLB();
      });
    }

    // Tintura de Material em tempo real via color picker
    const colorPicker = document.getElementById('nodeColorPicker');
    if (colorPicker) {
      colorPicker.addEventListener('input', (e) => {
        if (this.viewer.selectedNode) {
          this.viewer.setNodeColor(e.target.value);
          this._updateActiveLayerColor(e.target.value);
        }
      });
    }

    // Presets góticos de cores
    const presetBtns = document.querySelectorAll('.color-preset-btn');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const color = btn.dataset.color;
        if (color && this.viewer.selectedNode) {
          this.viewer.setNodeColor(color);
          if (colorPicker) colorPicker.value = color;
          this._updateActiveLayerColor(color);
          this.modal.showToast(`Tintura aplicada à peça: ${btn.title || color}`, 'gold');
        } else if (!this.viewer.selectedNode) {
          this.modal.showToast('Selecione uma peça na cena antes de aplicar tintura.', 'blood');
        }
      });
    });

    // Ouve seleção pelo Raycaster do Viewer3D
    const prevOnNodeSelected = this.viewer.onNodeSelected;
    this.viewer.onNodeSelected = (node) => {
      if (typeof prevOnNodeSelected === 'function') {
        prevOnNodeSelected(node);
      }
      this.updateSelectedNodeDisplay(node);
      this._highlightNodeInList(node);

      // Comuta automaticamente para a seção do Cenário & Dissecação no BONE Studio
      if (node) {
        const secDiss = document.getElementById('secDissector');
        if (secDiss) {
          secDiss.classList.add('open');
          secDiss.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        document.querySelectorAll('.bone-prop-icon-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.tab === 'tabSceneTree');
        });

        // Suporte legado a abas se existirem
        const tabBtn = document.querySelector('.tab-btn[data-tab="tabSceneTree"]');
        if (tabBtn && !tabBtn.classList.contains('active')) {
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
          tabBtn.classList.add('active');
          document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
          const pane = document.getElementById('tabSceneTree');
          if (pane) pane.classList.add('active');
        }
        if (this.modal) {
          const pieceName = node.name || (node.isMesh ? 'Malha' : 'Grupo');
          this.modal.showToast(`🎯 Peça '${pieceName}' selecionada no Santuário!`, 'gold');
        }
      }
    };

    // Ouve modificação da cena (quando um nó é deletado, isolado ou colorido)
    this.viewer.onSceneModified = () => {
      this.render();
      this.updateSelectedNodeDisplay(this.viewer.selectedNode);
    };
  }

  _updateModeControls() {
    if (this.dissectorMode === 'layers') {
      if (this.btnToggleDissectorMode) {
        this.btnToggleDissectorMode.textContent = '🌲 Outliner';
        this.btnToggleDissectorMode.title = 'Alternar para Árvore Completa da Cena (Outliner)';
      }
      if (this.dissectorModeIcon) this.dissectorModeIcon.textContent = '👕';
      if (this.dissectorModeTitle) this.dissectorModeTitle.textContent = 'CAMADAS & MALHAS MODULARES';
    } else {
      if (this.btnToggleDissectorMode) {
        this.btnToggleDissectorMode.textContent = '👕 Camadas';
        this.btnToggleDissectorMode.title = 'Alternar para Lista Plana de Camadas / Malhas (Godot _all_mi)';
      }
      if (this.dissectorModeIcon) this.dissectorModeIcon.textContent = '🌲';
      if (this.dissectorModeTitle) this.dissectorModeTitle.textContent = 'ÁRVORE DE NÓS (OUTLINER)';
    }
  }

  _updateActiveLayerColor(hexColor) {
    if (!this.viewer.selectedNode) return;
    const activeRow = this.container?.querySelector(`.layer-card-row[data-uuid="${this.viewer.selectedNode.uuid}"]`);
    if (activeRow) {
      const dot = activeRow.querySelector('.layer-color-indicator');
      if (dot) dot.style.background = hexColor;
    }
  }

  updateSelectedNodeDisplay(node) {
    if (!this.selectedNodeInfo) return;

    const colorPicker = document.getElementById('nodeColorPicker');

    if (!node) {
      this.selectedNodeInfo.innerHTML = `
        <div style="color: var(--ash); font-size: 0.72rem;">Nenhuma peça selecionada na cena.</div>
        <div style="color: var(--ash-dark); font-size: 0.65rem;">Clique em qualquer objeto no visor 3D ou selecione na lista de camadas.</div>
      `;
      if (this.btnDeleteSelected) this.btnDeleteSelected.disabled = true;
      if (this.btnIsolateSelected) {
        this.btnIsolateSelected.disabled = true;
        this.btnIsolateSelected.textContent = '👁️ Isolar Peça';
      }
      if (this.btnExportIsolatedGLB) this.btnExportIsolatedGLB.disabled = true;
      if (colorPicker) colorPicker.disabled = true;
      return;
    }

    const currentColor = this.viewer.getNodeColor();
    if (colorPicker) {
      colorPicker.disabled = false;
      colorPicker.value = currentColor;
    }

    this._updateActiveLayerColor(currentColor);

    const name = node.name || (node.isMesh ? 'Mesh' : 'Grupo');
    let verts = 0;
    let tris = 0;
    if (node.isMesh && node.geometry) {
      verts = node.geometry.attributes?.position?.count || 0;
      tris = node.geometry.index ? Math.round(node.geometry.index.count / 3) : Math.round(verts / 3);
    }

    const isIsolated = Boolean(this.viewer.isolatedNode && this.viewer.isolatedNode.uuid === node.uuid);

    this.selectedNodeInfo.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <strong style="color: var(--ether); font-size: 0.78rem; word-break: break-all;">${name}</strong>
        <span style="font-size: 0.65rem; padding: 1px 4px; background: rgba(34,211,238,0.15); color: #22d3ee; border-radius: 2px;">${node.type}</span>
      </div>
      <div style="display: flex; gap: 8px; font-size: 0.68rem; color: var(--ash); margin-top: 3px;">
        <span>Vértices: <strong style="color: var(--bone);">${verts.toLocaleString()}</strong></span>
        <span>Triângulos: <strong style="color: var(--bone);">${tris.toLocaleString()}</strong></span>
        ${isIsolated ? '<span style="color: var(--gold-bright); font-weight: bold;">[ISOLADO]</span>' : ''}
      </div>
    `;

    if (this.btnDeleteSelected) this.btnDeleteSelected.disabled = false;
    if (this.btnIsolateSelected) {
      this.btnIsolateSelected.disabled = false;
      this.btnIsolateSelected.textContent = isIsolated ? '👓 Restaurar Cena' : '👁️ Isolar Peça';
    }
    if (this.btnExportIsolatedGLB) this.btnExportIsolatedGLB.disabled = false;
  }

  handleToggleIsolate() {
    if (!this.viewer.selectedNode) return;
    const isNowIsolated = this.viewer.toggleIsolateSelectedNode();
    this.updateSelectedNodeDisplay(this.viewer.selectedNode);
    this.render();
    if (isNowIsolated) {
      this.modal.showToast(`Peça '${this.viewer.selectedNode.name || 'nó'}' isolada no Santuário.`, 'gold');
    } else {
      this.modal.showToast('Visibilidade da cena completa restaurada.', 'success');
    }
  }

  handleRestoreAllVisibility() {
    if (!this.viewer || !this.viewer.currentModel) return;

    this.viewer.restoreIsolation();
    this.viewer.currentModel.traverse((child) => {
      child.visible = true;
    });

    this.render();
    this.modal.showToast('Visibilidade de todas as 130+ camadas restaurada com sucesso!', 'success');
  }

  async handleExportIsolatedGLB(targetNode = null) {
    const node = targetNode || this.viewer.selectedNode;
    if (!node) {
      this.modal.showToast('Selecione uma peça na cena para exportar.', 'blood');
      return;
    }

    if (this.viewer.selectedNode !== node) {
      this.viewer.selectNode(node);
      this.updateSelectedNodeDisplay(node);
    }

    const rawName = (node.name || 'peca_isolada').trim().replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const chosenName = await this.modal.prompt({
      title: 'Exportar Peça Isolada em GLB',
      message: 'Defina o nome do novo modelo 3D extraído da cena (normalizado ao solo Y=0):',
      defaultValue: `${rawName}.glb`,
      placeholder: 'ex: lapide_cripta_01.glb',
      confirmText: 'Exportar GLB'
    });

    if (!chosenName) return;

    let finalName = chosenName.trim();
    if (!finalName.endsWith('.glb')) {
      finalName += '.glb';
    }

    this.modal.showToast(`Extraindo e normalizando '${finalName}' ao solo...`, 'gold');

    try {
      const blob = await this.viewer.exportSelectedNodeToGLB(true);
      const res = await this.fileStore.saveGLBToDisk(blob, finalName);

      if (res.mode === 'disk') {
        this.modal.showToast(`Peça isolada salva diretamente como '${res.fileName}'!`, 'success');
      } else {
        this.modal.showToast(`Download de '${res.fileName}' iniciado com sucesso!`, 'success');
      }
    } catch (err) {
      console.error('Falha ao exportar peça isolada:', err);
      this.modal.showToast(`Erro ao exportar peça: ${err.message}`, 'blood');
    }
  }

  async handleDeleteSelectedNode(targetNode = null) {
    const node = targetNode || this.viewer.selectedNode;
    if (!node) return;

    if (this.viewer.selectedNode !== node) {
      this.viewer.selectNode(node);
      this.updateSelectedNodeDisplay(node);
    }

    const name = node.name || 'peça selecionada';

    const confirmed = await this.modal.confirm({
      title: 'Podar Camada do Modelo',
      message: `
        <p>Tem a certeza de que deseja <strong>DELETAR</strong> a camada/peça:</p>
        <p style="color: var(--blood-bright); font-weight: bold; margin-top: 6px;">${name}</p>
        <p style="font-size: 0.72rem; color: var(--ash); margin-top: 6px;">
          Esta sub-malha será extirpada da cena tridimensional. Você poderá salvar o modelo limpo em um novo arquivo .glb.
        </p>
      `,
      confirmText: 'Deletar Parte',
      isDanger: true
    });

    if (!confirmed) return;

    const deleted = this.viewer.deleteSelectedNode();
    this.render();
    this.modal.showToast(`Camada '${deleted}' foi extirpada da cena.`, 'blood');
  }

  async handleExportPrunedGLB() {
    if (!this.viewer.currentModel) {
      this.modal.showToast('Nenhum modelo carregado para exportar.', 'blood');
      return;
    }

    this.modal.showToast('A reempacotar cenário limpo em arquivo GLB binário...', 'gold');

    try {
      const blob = await this.viewer.exportCurrentSceneToGLB(true);
      const defaultName = `cenario_podado_${Date.now()}.glb`;
      const res = await this.fileStore.saveGLBToDisk(blob, defaultName);

      if (res.mode === 'disk') {
        this.modal.showToast(`Cenário salvo diretamente na pasta como '${res.fileName}'!`, 'success');
      } else {
        this.modal.showToast(`Download de '${res.fileName}' iniciado com sucesso!`, 'success');
      }
    } catch (err) {
      console.error('Falha ao exportar GLB:', err);
      this.modal.showToast(`Erro ao exportar GLB: ${err.message}`, 'blood');
    }
  }

  // ================= SISTEMA CIRÚRGICO DE MULTI-SELEÇÃO & FORJA GLB =================

  clearLayerSelection() {
    this.selectedLayerUuids.clear();
    this._updateMultiSelectUI();
  }

  toggleLayerSelection(uuid, isChecked) {
    if (isChecked) {
      this.selectedLayerUuids.add(uuid);
    } else {
      this.selectedLayerUuids.delete(uuid);
    }

    const row = this.container?.querySelector(`.layer-card-row[data-uuid="${uuid}"]`);
    if (row) {
      row.classList.toggle('checked-layer', isChecked);
      const chk = row.querySelector('.layer-select-checkbox');
      if (chk) chk.checked = isChecked;
    }

    this._updateMultiSelectUI();
  }

  selectAllLayers(checked) {
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
    const visibleMeshes = allMeshes.filter(m => {
      if (!this.searchQuery) return true;
      const q = this.searchQuery;
      return (
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.materialName && m.materialName.toLowerCase().includes(q)) ||
        (m.textureName && m.textureName.toLowerCase().includes(q))
      );
    });

    for (const m of visibleMeshes) {
      if (checked) {
        this.selectedLayerUuids.add(m.uuid);
      } else {
        this.selectedLayerUuids.delete(m.uuid);
      }
      const row = this.container?.querySelector(`.layer-card-row[data-uuid="${m.uuid}"]`);
      if (row) {
        row.classList.toggle('checked-layer', checked);
        const chk = row.querySelector('.layer-select-checkbox');
        if (chk) chk.checked = checked;
      }
    }

    this._updateMultiSelectUI();
    const count = this.selectedLayerUuids.size;
    this.modal.showToast(checked ? `Todas as ${count} camadas visíveis marcadas.` : 'Seleção de camadas limpa.', 'gold');
  }

  /**
   * Detecta o prefixo da família da camada (ex: tronco e folhas da mesma árvore/LOD)
   * Exemplos:
   * - "Large_oak_tree_003_LOD0_Bark_0" -> "Large_oak_tree_003_LOD0"
   * - "arvore_pinheiro_01_folhas" -> "arvore_pinheiro_01"
   */
  _detectFamilyPrefix(name) {
    if (!name) return '';
    const clean = name.trim();

    // Padrão com LOD: captura tudo até _LOD\d+
    const lodMatch = clean.match(/^(.*_LOD\d+)/i);
    if (lodMatch) return lodMatch[1];

    // Padrão sem LOD: remove sufixos conhecidos de materiais/peças
    const stripped = clean.replace(/_(bark|leaves|cluster|wood|foliage|folhas|tronco|mat|mesh|geo)(_\d+)?$/i, '');
    if (stripped !== clean) return stripped;

    // Fallback: pega até o último underscore
    const lastUnderscore = clean.lastIndexOf('_');
    if (lastUnderscore > 3) {
      return clean.substring(0, lastUnderscore);
    }

    return clean;
  }

  selectLayersByPrefix(prefix) {
    if (!prefix) return;
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
    const prefixLower = prefix.toLowerCase();

    let matchesCount = 0;
    for (const m of allMeshes) {
      if (m.name && m.name.toLowerCase().startsWith(prefixLower)) {
        this.selectedLayerUuids.add(m.uuid);
        matchesCount++;
        const row = this.container?.querySelector(`.layer-card-row[data-uuid="${m.uuid}"]`);
        if (row) {
          row.classList.add('checked-layer');
          const chk = row.querySelector('.layer-select-checkbox');
          if (chk) chk.checked = true;
        }
      }
    }

    this._updateMultiSelectUI();
    this.modal.showToast(`🔗 Grupo '${prefix}' selecionado: ${matchesCount} camadas reunidas (tronco + folhagem)!`, 'success');
  }

  handleGroupActiveFamily() {
    const activeNode = this.viewer.selectedNode;
    if (!activeNode) {
      this.modal.showToast('Selecione uma peça na lista para identificar seu par/família.', 'blood');
      return;
    }

    const prefix = this._detectFamilyPrefix(activeNode.name);
    if (!prefix) {
      this.modal.showToast(`Não foi possível inferir prefixo para '${activeNode.name}'.`, 'blood');
      return;
    }

    this.selectLayersByPrefix(prefix);
  }

  handleToggleIsolateSelectedLayers() {
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
    const selectedNodes = allMeshes
      .filter(m => this.selectedLayerUuids.has(m.uuid))
      .map(m => m.ref);

    if (selectedNodes.length === 0) {
      this.modal.showToast('Marque ao menos uma camada nos checkboxes para isolar.', 'blood');
      return;
    }

    const isIsolated = this.viewer.isolateMultipleNodes(selectedNodes);
    this.render();

    if (isIsolated) {
      this.modal.showToast(`👁️ ${selectedNodes.length} camadas isoladas no visor 3D para inspeção limpa.`, 'gold');
    } else {
      this.modal.showToast('Visibilidade da cena completa restaurada.', 'success');
    }
  }

  _inferCommonName(names) {
    if (!names || names.length === 0) return 'novo_modelo';
    if (names.length === 1) return names[0];

    // Encontra o maior prefixo comum entre todos os nomes
    let prefix = names[0];
    for (let i = 1; i < names.length; i++) {
      while (!names[i].toLowerCase().startsWith(prefix.toLowerCase()) && prefix.length > 0) {
        prefix = prefix.substring(0, prefix.length - 1);
      }
    }

    prefix = prefix.replace(/_+$/, '');
    return prefix || 'conjunto_camadas';
  }

  async handleExportSelectedLayersGLB() {
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
    const selectedNodes = allMeshes
      .filter(m => this.selectedLayerUuids.has(m.uuid))
      .map(m => m.ref);

    if (selectedNodes.length === 0) {
      this.modal.showToast('Marque ao menos duas camadas nos checkboxes (ex: tronco + folhas) para forjar o GLB.', 'blood');
      return;
    }

    const names = selectedNodes.map(m => m.name || 'camada');
    let suggestedName = this._inferCommonName(names) || 'arvore_forjada';
    suggestedName = suggestedName.trim().replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();

    let totalVerts = 0;
    let totalTris = 0;
    for (const node of selectedNodes) {
      if (node.isMesh && node.geometry) {
        const v = node.geometry.attributes?.position?.count || 0;
        const t = node.geometry.index ? Math.round(node.geometry.index.count / 3) : Math.round(v / 3);
        totalVerts += v;
        totalTris += t;
      }
    }

    const chosenName = await this.modal.prompt({
      title: 'Forjar GLB Multi-Camadas (Cirurgia de Assets)',
      message: `
        <div style="font-size: 0.72rem; color: #cbd5e1; margin-bottom: 6px;">
          Você está unindo <strong>${selectedNodes.length} camadas</strong> em um único modelo GLB compacto:
        </div>
        <div style="max-height: 90px; overflow-y: auto; background: rgba(0,0,0,0.3); border: 1px solid var(--bone-border-dark); border-radius: 3px; padding: 4px 8px; margin-bottom: 6px;">
          ${names.map(n => `<div style="color: var(--bone-cyan); font-size: 0.65rem;">• ${n}</div>`).join('')}
        </div>
        <div style="display: flex; gap: 12px; font-size: 0.68rem; color: var(--bone-gold-bright); margin-bottom: 6px;">
          <span>Vértices Totais: <strong>${totalVerts.toLocaleString()}</strong></span>
          <span>Triângulos Totais: <strong>${totalTris.toLocaleString()}</strong></span>
        </div>
        <p style="font-size: 0.68rem; color: var(--ash);">
          As geometrias manterão sua posição relativa exata no espaço 3D (ex: folhas no topo do tronco) e o modelo será assentado no solo (Y=0) e centralizado.
        </p>
      `,
      defaultValue: `${suggestedName}.glb`,
      placeholder: 'ex: carvalho_ancestral_lod0.glb',
      confirmText: 'Forjar GLB Unificado'
    });

    if (!chosenName) return;

    let finalName = chosenName.trim();
    if (!finalName.endsWith('.glb')) {
      finalName += '.glb';
    }

    this.modal.showToast(`Consolidando ${selectedNodes.length} camadas e forjando '${finalName}'...`, 'gold');

    try {
      const blob = await this.viewer.exportSelectedLayersToGLB(selectedNodes, suggestedName, true);
      const res = await this.fileStore.saveGLBToDisk(blob, finalName);

      const sizeKb = Math.round(blob.size / 1024);
      if (res.mode === 'disk') {
        this.modal.showToast(`GLB Forjado com sucesso (${sizeKb} KB, ${selectedNodes.length} camadas) em '${res.fileName}'!`, 'success');
      } else {
        this.modal.showToast(`Download de '${res.fileName}' iniciado (${sizeKb} KB, ${selectedNodes.length} camadas)!`, 'success');
      }

      if (typeof this.onAssetForged === 'function') {
        this.onAssetForged(finalName, blob);
      }
    } catch (err) {
      console.error('Falha ao forjar GLB multi-camadas:', err);
      this.modal.showToast(`Erro ao forjar GLB: ${err.message}`, 'blood');
    }
  }

  async handleExportDioramaBlueprint() {
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
    const selectedNodes = allMeshes
      .filter(m => this.selectedLayerUuids.has(m.uuid))
      .map(m => m.ref);

    if (selectedNodes.length === 0) {
      this.modal.showToast('Marque ao menos uma camada nos checkboxes para compor o Diorama.', 'blood');
      return null;
    }

    const names = selectedNodes.map(m => m.name || 'peca');
    const suggestedName = (this._inferCommonName(names) || 'diorama_forjado')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .toLowerCase();

    this.dioramaComposer.clear();
    for (let i = 0; i < selectedNodes.length; i++) {
      const node = selectedNodes[i];
      const id = `${node.name || 'peca'}_${i}`;
      this.dioramaComposer.addPiece(id, node, {
        dx: node.position?.x ?? 0,
        dy: node.position?.y ?? 0,
        dz: node.position?.z ?? 0,
        rotY: node.rotation?.y ?? 0,
        scale: node.scale?.x ?? 1.0
      });
    }

    const blueprint = this.dioramaComposer.computeDioramaBlueprint(`${suggestedName}_blueprint`);
    const jsonStr = JSON.stringify(blueprint, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    this.fileStore.downloadBlob(blob, `${blueprint.blueprintId}.json`);
    this.modal.showToast(`🏛️ Blueprint de Diorama '${blueprint.blueprintId}.json' (${blueprint.footprint}) exportado!`, 'success');
    return blueprint;
  }

  _updateMultiSelectUI() {
    const count = this.selectedLayerUuids.size;
    const badge = this.container?.querySelector('#multiSelectedBadge');
    if (badge) {
      badge.textContent = `${count} sel`;
    }

    const btnIsolateMulti = this.container?.querySelector('#btnIsolateMulti');
    if (btnIsolateMulti) {
      btnIsolateMulti.disabled = count === 0;
    }

    const btnExportMulti = this.container?.querySelector('#btnExportMulti');
    if (btnExportMulti) {
      btnExportMulti.disabled = count === 0;
      btnExportMulti.textContent = count > 1 ? `💾 Forjar GLB (${count})` : (count === 1 ? '💾 Exportar (1)' : '💾 Forjar GLB');
    }

    if (this.btnExportMultiLayersGLB) {
      this.btnExportMultiLayersGLB.disabled = count === 0;
      this.btnExportMultiLayersGLB.textContent = `📦 Forjar GLB Multi-Camadas (${count})`;
    }

    const chkSelectAll = this.container?.querySelector('#chkSelectAllLayers');
    if (chkSelectAll) {
      const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
      chkSelectAll.checked = count > 0 && count === allMeshes.length;
      chkSelectAll.indeterminate = count > 0 && count < allMeshes.length;
    }
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    if (!this.viewer || !this.viewer.currentModel) {
      this.container.innerHTML = `
        <div style="padding: 16px; text-align: center; color: var(--ash); font-size: 0.72rem;">
          Nenhum modelo carregado na cena.
        </div>
      `;
      if (this.sceneNodeCount) this.sceneNodeCount.textContent = '0 malhas';
      return;
    }

    if (this.dissectorMode === 'layers') {
      this._renderLayersMode();
    } else {
      this._renderTreeMode();
    }
  }

  _renderLayersMode() {
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];

    // Atualiza badge de contagem geral
    if (this.sceneNodeCount) {
      const total = allMeshes.length;
      this.sceneNodeCount.textContent = `${total} ${total === 1 ? 'camada' : 'camadas'}`;
    }

    if (allMeshes.length === 0) {
      this.container.innerHTML = `
        <div style="padding: 16px; text-align: center; color: var(--ash); font-size: 0.72rem;">
          Nenhuma sub-malha encontrada neste modelo.
        </div>
      `;
      return;
    }

    // Toolbar de Ações Multi-Camadas no topo da lista
    const toolbar = document.createElement('div');
    toolbar.className = 'multi-layers-toolbar';

    const countSelected = this.selectedLayerUuids.size;

    toolbar.innerHTML = `
      <div class="multi-toolbar-left">
        <label class="multi-check-all-label" title="Marcar ou desmarcar todas as camadas visíveis">
          <input type="checkbox" id="chkSelectAllLayers" ${countSelected > 0 && countSelected === allMeshes.length ? 'checked' : ''} />
          <span>Todos</span>
        </label>
        <button class="btn-multi-tool" id="btnGroupFamily" title="Marcar automaticamente o par/família (ex: tronco + folhas) da peça ativa">
          🔗 Par/Grupo
        </button>
      </div>
      <div class="multi-toolbar-right">
        <span class="multi-count-badge" id="multiSelectedBadge">${countSelected} sel</span>
        <button class="btn-multi-tool" id="btnIsolateMulti" title="Isolar no visor 3D apenas as camadas marcadas" ${countSelected === 0 ? 'disabled' : ''}>
          👁️ Isolar
        </button>
        <button class="btn-multi-tool" id="btnComposeDiorama" title="Exportar Blueprint JSON de Diorama Multi-Props compatível com DataExporter" ${countSelected === 0 ? 'disabled' : ''}>
          🏛️ Diorama
        </button>
        <button class="btn-multi-tool btn-multi-forge" id="btnExportMulti" title="Unir e exportar camadas marcadas em um novo GLB leve e normalizado" ${countSelected === 0 ? 'disabled' : ''}>
          ${countSelected > 1 ? `💾 Forjar GLB (${countSelected})` : '💾 Forjar GLB'}
        </button>
      </div>
    `;

    // Eventos da toolbar
    const chkSelectAll = toolbar.querySelector('#chkSelectAllLayers');
    if (chkSelectAll) {
      chkSelectAll.addEventListener('change', (e) => {
        this.selectAllLayers(e.target.checked);
      });
    }

    const btnGroupFamily = toolbar.querySelector('#btnGroupFamily');
    if (btnGroupFamily) {
      btnGroupFamily.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleGroupActiveFamily();
      });
    }

    const btnIsolateMulti = toolbar.querySelector('#btnIsolateMulti');
    if (btnIsolateMulti) {
      btnIsolateMulti.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleToggleIsolateSelectedLayers();
      });
    }

    const btnComposeDiorama = toolbar.querySelector('#btnComposeDiorama');
    if (btnComposeDiorama) {
      btnComposeDiorama.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleExportDioramaBlueprint();
      });
    }

    const btnExportMulti = toolbar.querySelector('#btnExportMulti');
    if (btnExportMulti) {
      btnExportMulti.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleExportSelectedLayersGLB();
      });
    }

    this.container.appendChild(toolbar);

    // Filtragem por busca
    const filtered = allMeshes.filter(m => {
      if (!this.searchQuery) return true;
      const q = this.searchQuery;
      return (
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.materialName && m.materialName.toLowerCase().includes(q)) ||
        (m.textureName && m.textureName.toLowerCase().includes(q))
      );
    });

    if (filtered.length === 0) {
      const emptyMsg = document.createElement('div');
      emptyMsg.style.cssText = 'padding: 16px; text-align: center; color: var(--ash); font-size: 0.72rem;';
      emptyMsg.textContent = `Nenhuma camada corresponde à busca: "${this.searchQuery}".`;
      this.container.appendChild(emptyMsg);
      return;
    }

    const fragment = document.createDocumentFragment();

    for (const layer of filtered) {
      const isSelected = Boolean(this.viewer.selectedNode && this.viewer.selectedNode.uuid === layer.uuid);
      const isIsolated = Boolean(this.viewer.isolatedNode && this.viewer.isolatedNode.uuid === layer.uuid);
      const isChecked = this.selectedLayerUuids.has(layer.uuid);

      const row = document.createElement('div');
      row.className = `layer-card-row ${isSelected ? 'active' : ''} ${isChecked ? 'checked-layer' : ''} ${!layer.visible ? 'hidden-layer' : ''}`;
      row.dataset.uuid = layer.uuid;

      // 0. Checkbox de Multi-Seleção
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'layer-select-checkbox';
      chk.checked = isChecked;
      chk.title = 'Marcar esta camada para forja em lote de GLB unificado';
      chk.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleLayerSelection(layer.uuid, chk.checked);
      });

      // 1. Indicador de Cor do Material
      const colorDot = document.createElement('div');
      colorDot.className = 'layer-color-indicator';
      colorDot.style.background = layer.materialColor || '#ffffff';
      colorDot.title = `Cor: ${layer.materialColor || '#ffffff'} (Clique para mudar cor desta camada)`;
      colorDot.addEventListener('click', (e) => {
        e.stopPropagation();
        this.viewer.selectNode(layer.ref);
        this.updateSelectedNodeDisplay(layer.ref);
        this._highlightNodeInList(layer.ref);
        const picker = document.getElementById('nodeColorPicker');
        if (picker) picker.click();
      });

      // 2. Informações da Peça (Nome e Sub-detalhes)
      const nameWrap = document.createElement('div');
      nameWrap.className = 'layer-name-wrap';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'layer-title';
      titleSpan.textContent = layer.name;
      titleSpan.title = `${layer.name} (${layer.type})`;

      const subSpan = document.createElement('div');
      subSpan.className = 'layer-sub';

      const vText = `${layer.vertexCount.toLocaleString()}v / ${layer.triangleCount.toLocaleString()}t`;
      let detailsHtml = `<span>${vText}</span>`;
      if (layer.materialName && layer.materialName !== 'Padrão') {
        detailsHtml += `<span>Mat: ${layer.materialName}</span>`;
      }
      if (layer.textureName) {
        const simpleTex = layer.textureName.split('/').pop().split('\\').pop();
        detailsHtml += `<span title="${layer.textureName}">🖼️ ${simpleTex}</span>`;
      }
      subSpan.innerHTML = detailsHtml;

      nameWrap.appendChild(titleSpan);
      nameWrap.appendChild(subSpan);

      // 3. Ações Rápidas por Camada
      const actions = document.createElement('div');
      actions.className = 'layer-actions';

      // 🔗 Agrupar Família Desta Peça (Tronco + Folhas)
      const btnLinkFamily = document.createElement('button');
      btnLinkFamily.className = 'btn-layer-action';
      btnLinkFamily.title = 'Marcar automaticamente todas as peças desta árvore/família';
      btnLinkFamily.textContent = '🔗';
      btnLinkFamily.addEventListener('click', (e) => {
        e.stopPropagation();
        const prefix = this._detectFamilyPrefix(layer.name);
        this.selectLayersByPrefix(prefix);
      });

      // 👁️ Visibilidade
      const btnVis = document.createElement('button');
      btnVis.className = 'btn-layer-action';
      btnVis.title = layer.visible ? 'Ocultar esta camada' : 'Exibir esta camada';
      btnVis.textContent = layer.visible ? '👁️' : '🕶️';
      btnVis.addEventListener('click', (e) => {
        e.stopPropagation();
        const newVis = !layer.ref.visible;
        layer.ref.visible = newVis;
        layer.visible = newVis;
        row.classList.toggle('hidden-layer', !newVis);
        btnVis.textContent = newVis ? '👁️' : '🕶️';
        btnVis.title = newVis ? 'Ocultar esta camada' : 'Exibir esta camada';
      });

      // 🎯 Solo (Isolamento Exclusivo Individual)
      const btnSolo = document.createElement('button');
      btnSolo.className = `btn-layer-action solo ${isIsolated ? 'active' : ''}`;
      btnSolo.title = isIsolated ? 'Restaurar cena inteira' : 'Isolar exclusivamente esta camada (Solo)';
      btnSolo.textContent = '🎯';
      btnSolo.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.viewer.isolatedNode && this.viewer.isolatedNode.uuid === layer.uuid) {
          this.viewer.restoreIsolation();
          this.updateSelectedNodeDisplay(this.viewer.selectedNode);
          this.render();
          this.modal.showToast('Visibilidade da cena restaurada.', 'success');
        } else {
          this.viewer.selectNode(layer.ref);
          this.viewer.toggleIsolateSelectedNode();
          this.updateSelectedNodeDisplay(layer.ref);
          this.render();
          this.modal.showToast(`Camada '${layer.name}' isolada no Santuário.`, 'gold');
        }
      });

      // 🎨 Tintura Rápida
      const btnTint = document.createElement('button');
      btnTint.className = 'btn-layer-action';
      btnTint.title = 'Mudar cor desta camada (Tintura)';
      btnTint.textContent = '🎨';
      btnTint.addEventListener('click', (e) => {
        e.stopPropagation();
        this.viewer.selectNode(layer.ref);
        this.updateSelectedNodeDisplay(layer.ref);
        this._highlightNodeInList(layer.ref);
        const picker = document.getElementById('nodeColorPicker');
        if (picker) picker.click();
      });

      // 💾 Exportar GLB desta peça normalizada individual
      const btnExport = document.createElement('button');
      btnExport.className = 'btn-layer-action';
      btnExport.title = 'Exportar apenas esta sub-malha normalizada como novo arquivo GLB';
      btnExport.textContent = '💾';
      btnExport.addEventListener('click', (e) => {
        e.stopPropagation();
        this.viewer.selectNode(layer.ref);
        this.updateSelectedNodeDisplay(layer.ref);
        this._highlightNodeInList(layer.ref);
        this.handleExportIsolatedGLB(layer.ref);
      });

      // 🗑️ Deletar Camada
      const btnDel = document.createElement('button');
      btnDel.className = 'btn-layer-action btn-del';
      btnDel.title = 'Extirpar esta camada do modelo';
      btnDel.textContent = '🗑️';
      btnDel.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleDeleteSelectedNode(layer.ref);
      });

      actions.appendChild(btnLinkFamily);
      actions.appendChild(btnVis);
      actions.appendChild(btnSolo);
      actions.appendChild(btnTint);
      actions.appendChild(btnExport);
      actions.appendChild(btnDel);

      row.appendChild(chk);
      row.appendChild(colorDot);
      row.appendChild(nameWrap);
      row.appendChild(actions);

      // Clique na linha seleciona o nó no visualizador 3D
      row.addEventListener('click', () => {
        this.viewer.selectNode(layer.ref);
        this.updateSelectedNodeDisplay(layer.ref);
        this._highlightNodeInList(layer.ref);
      });

      fragment.appendChild(row);
    }

    this.container.appendChild(fragment);
  }

  _renderTreeMode() {
    const tree = this.viewer.getSceneHierarchy(4);
    if (!tree) {
      this.container.innerHTML = `
        <div style="padding: 16px; text-align: center; color: var(--ash); font-size: 0.72rem;">
          Nenhum nó encontrado na árvore da cena.
        </div>
      `;
      return;
    }

    if (this.sceneNodeCount) {
      this.sceneNodeCount.textContent = 'Árvore Outliner';
    }

    const fragment = document.createDocumentFragment();
    this._renderNodeRecursive(tree, fragment, 0);
    this.container.appendChild(fragment);
  }

  _renderNodeRecursive(node, parentElement, depth) {
    if (!node) return;

    // Filtro por texto
    if (this.searchQuery && !node.name.toLowerCase().includes(this.searchQuery)) {
      const hasMatchingChild = node.children && node.children.some(c => c.name.toLowerCase().includes(this.searchQuery));
      if (!hasMatchingChild) return;
    }

    const row = document.createElement('div');
    row.className = `scene-node-row ${this.viewer.selectedNode && this.viewer.selectedNode.uuid === node.uuid ? 'active' : ''}`;
    row.dataset.uuid = node.uuid;
    row.style.paddingLeft = `${depth * 12 + 6}px`;

    // Ícone por tipo
    const iconSpan = document.createElement('span');
    iconSpan.style.marginRight = '6px';
    iconSpan.style.fontSize = '0.75rem';
    iconSpan.textContent = node.isMesh ? '📦' : '📁';

    // Nome
    const nameSpan = document.createElement('span');
    nameSpan.className = 'scene-node-name';
    nameSpan.textContent = node.name;
    nameSpan.title = `${node.name} (${node.type})`;

    // Metadados (Vértices)
    const metaSpan = document.createElement('span');
    metaSpan.className = 'scene-node-meta';
    if (node.isMesh && node.vertexCount > 0) {
      metaSpan.textContent = `${node.vertexCount}v`;
    } else if (node.childrenCount > 0) {
      metaSpan.textContent = `${node.childrenCount} nós`;
    }

    // Ações Rápidas (Ocultar, Deletar)
    const actionsGroup = document.createElement('div');
    actionsGroup.className = 'scene-node-actions';

    // Botão Visibilidade
    const btnVis = document.createElement('button');
    btnVis.className = 'btn-card-action';
    btnVis.title = node.visible ? 'Ocultar elemento' : 'Exibir elemento';
    btnVis.textContent = node.visible ? '👁️' : '🕶️';
    btnVis.addEventListener('click', (e) => {
      e.stopPropagation();
      const newVis = !node.visible;
      node.visible = newVis;
      this.viewer.setNodeVisibilityByUuid(node.uuid, newVis);
      btnVis.textContent = newVis ? '👁️' : '🕶️';
    });

    // Botão Excluir
    const btnDel = document.createElement('button');
    btnDel.className = 'btn-card-action btn-del';
    btnDel.title = 'Extirpar este elemento da cena';
    btnDel.textContent = '🗑️';
    btnDel.addEventListener('click', (e) => {
      e.stopPropagation();
      let targetObj = null;
      this.viewer.currentModel?.traverse((child) => {
        if (child.uuid === node.uuid) targetObj = child;
      });
      if (targetObj) {
        this.handleDeleteSelectedNode(targetObj);
      }
    });

    actionsGroup.appendChild(btnVis);
    actionsGroup.appendChild(btnDel);

    row.appendChild(iconSpan);
    row.appendChild(nameSpan);
    row.appendChild(metaSpan);
    row.appendChild(actionsGroup);

    // Clique seleciona nó
    row.addEventListener('click', () => {
      let targetObj = null;
      this.viewer.currentModel?.traverse((child) => {
        if (child.uuid === node.uuid) targetObj = child;
      });
      if (targetObj) {
        this.viewer.selectNode(targetObj);
        this.updateSelectedNodeDisplay(targetObj);
        this._highlightNodeInList(targetObj);
      }
    });

    parentElement.appendChild(row);

    // Renderiza filhos recursivamente
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        this._renderNodeRecursive(child, parentElement, depth + 1);
      }
    }
  }

  _highlightNodeInList(node) {
    if (!this.container) return;
    const allRows = this.container.querySelectorAll('.layer-card-row, .scene-node-row');
    allRows.forEach(r => r.classList.remove('active'));

    if (node) {
      const targetRow = this.container.querySelector(`[data-uuid="${node.uuid}"]`);
      if (targetRow) {
        targetRow.classList.add('active');
        targetRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }
}
