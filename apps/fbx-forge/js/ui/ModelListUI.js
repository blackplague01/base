/**
 * MODEL LIST UI · O ARQUIVO DE ALMAS & ÁRVORE DE DIRETÓRIOS
 * Gerencia a hierarquia canônica de assets, categorização por biomas/atos,
 * criação de pastas, renomeação de itens, drag & drop e reclassificação.
 */

export class ModelListUI {
  constructor({
    container,
    searchInput,
    searchClearBtn,
    filterPills,
    bulkBar,
    catalog,
    modal,
    onSelectModel,
    onDeleteSingle,
    onBatchDelete,
    onReplaceGeometry,
    onSaveManifest,
    onActChange
  }) {
    this.container = container;
    this.searchInput = searchInput;
    this.searchClearBtn = searchClearBtn;
    this.filterPills = filterPills;
    this.bulkBar = bulkBar;
    this.catalog = catalog;
    this.modal = modal;
    this.onSelectModel = onSelectModel;
    this.onDeleteSingle = onDeleteSingle;
    this.onBatchDelete = onBatchDelete;
    this.onReplaceGeometry = onReplaceGeometry;
    this.onSaveManifest = onSaveManifest;
    this.onActChange = onActChange;

    this.viewMode = 'list'; // 'list' | 'tree'
    this.draggedItemId = null;
    this._bindEvents();
  }

  _bindEvents() {
    // 1. Busca textual
    if (this.searchInput) {
      this.searchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        if (val) {
          if (this.searchClearBtn) this.searchClearBtn.classList.add('visible');
        } else {
          if (this.searchClearBtn) this.searchClearBtn.classList.remove('visible');
        }
        this.catalog.setSearchQuery(val);
        this.render();
      });
    }

    if (this.searchClearBtn) {
      this.searchClearBtn.addEventListener('click', () => {
        if (this.searchInput) this.searchInput.value = '';
        this.searchClearBtn.classList.remove('visible');
        this.catalog.setSearchQuery('');
        this.render();
      });
    }

    // 2. Filtros Hierárquicos Canônicos (Atos, Subpacks e Especialidades)
    this._bindHierarchicalFilters();

    // 3. Pílulas de filtro legado/atalhos rápidos
    if (this.filterPills) {
      this.filterPills.forEach((pill) => {
        pill.addEventListener('click', () => {
          this.filterPills.forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          const filterType = pill.dataset.filter;
          this.catalog.setActiveFilter(filterType);
          this.render();
        });
      });
    }

    // 4. Ações em Massa
    const btnSelectAll = document.getElementById('btnSelectAll');
    if (btnSelectAll) {
      btnSelectAll.addEventListener('click', () => {
        this.catalog.selectAllVisible(true);
        this.render();
      });
    }

    const btnInvertSelect = document.getElementById('btnInvertSelect');
    if (btnInvertSelect) {
      btnInvertSelect.addEventListener('click', () => {
        this.catalog.invertSelection();
        this.render();
      });
    }

    const btnBatchDelete = document.getElementById('btnBatchDelete');
    if (btnBatchDelete) {
      btnBatchDelete.addEventListener('click', () => {
        const selected = this.catalog.items.filter(i => i.selected);
        if (selected.length > 0 && this.onBatchDelete) {
          this.onBatchDelete(selected);
        }
      });
    }

    // 5. Alternador de Visualização Lista / Árvore
    const btnToggleViewMode = document.getElementById('btnToggleViewMode');
    if (btnToggleViewMode) {
      btnToggleViewMode.addEventListener('click', () => {
        this.viewMode = this.viewMode === 'list' ? 'tree' : 'list';
        btnToggleViewMode.textContent = this.viewMode === 'list' ? '📁 Árvore' : '📜 Lista';
        this.render();
      });
    }

    // 5. Botão [+ Pasta]
    const btnCreateFolder = document.getElementById('btnCreateFolder');
    if (btnCreateFolder) {
      btnCreateFolder.addEventListener('click', () => {
        this.handleCreateFolder();
      });
    }

    // 6. Botão [✏️ Renomear]
    const btnRenameModel = document.getElementById('btnRenameModel');
    if (btnRenameModel) {
      btnRenameModel.addEventListener('click', () => {
        const active = this.catalog.getSelectedItem();
        if (!active) {
          if (this.modal) this.modal.showToast('Selecione um asset no Arquivo de Almas para renomear.', 'blood');
          return;
        }
        this.handleRenameItem(active);
      });
    }

    // 7. Botão [📋 Duplicar]
    const btnDuplicateModel = document.getElementById('btnDuplicateModel');
    if (btnDuplicateModel) {
      btnDuplicateModel.addEventListener('click', () => {
        const active = this.catalog.getSelectedItem();
        if (!active) {
          if (this.modal) this.modal.showToast('Selecione um asset no Arquivo de Almas para duplicar.', 'blood');
          return;
        }
        this.handleDuplicateItem(active);
      });
    }
  }

  _bindHierarchicalFilters() {
    // 1. Matriz Canônica de Dropdowns: Ato, Ordem, Sub-Ordem & Formato
    const actSelect = document.getElementById('filterActSelect');
    const ordemSelect = document.getElementById('filterOrdemSelect');
    const specialtySelect = document.getElementById('filterSpecialtySelect');
    const formatSelect = document.getElementById('filterFormatSelect');

    if (actSelect) {
      actSelect.addEventListener('change', (e) => {
        this.catalog.setActFilter(e.target.value);
        this._updateSpecialtyDropdown();
        this.render();
        if (typeof this.onActChange === 'function') {
          this.onActChange(e.target.value);
        }
      });
    }

    if (ordemSelect) {
      ordemSelect.addEventListener('change', (e) => {
        this.catalog.setOrdemFilter(e.target.value);
        this._updateSpecialtyDropdown();
        this.render();
      });
    }

    if (specialtySelect) {
      specialtySelect.addEventListener('change', (e) => {
        this.catalog.setSpecialtyFilter(e.target.value);
        this.render();
      });
    }

    if (formatSelect) {
      formatSelect.addEventListener('change', (e) => {
        this.catalog.setActiveFilter(e.target.value);
        this.render();
      });
    }

    // Inicializa opções de especialidades
    this._updateSpecialtyDropdown();

    // Fallbacks para barras legadas de abas
    const actsNavBar = document.getElementById('actsNavBar');
    if (actsNavBar) {
      actsNavBar.querySelectorAll('.bone-ato-tab, .bone-ato-btn, .bone-act-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          actsNavBar.querySelectorAll('.bone-ato-tab, .bone-ato-btn, .bone-act-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          const act = tab.dataset.act;
          this.catalog.setActFilter(act);
          if (actSelect) actSelect.value = act;
          this._updateSpecialtyDropdown();
          this.render();
          if (typeof this.onActChange === 'function') {
            this.onActChange(act);
          }
        });
      });
    }

    const ordensNavBar = document.getElementById('ordensNavBar');
    if (ordensNavBar) {
      ordensNavBar.querySelectorAll('.bone-ordem-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          ordensNavBar.querySelectorAll('.bone-ordem-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          const ordem = tab.dataset.ordem;
          this.catalog.setOrdemFilter(ordem);
          if (ordemSelect) ordemSelect.value = ordem;
          this._updateSpecialtyDropdown();
          this.render();
        });
      });
    }

    const quickFiltersRow = document.getElementById('quickFiltersRow');
    if (quickFiltersRow) {
      quickFiltersRow.querySelectorAll('.bone-quick-pill, .bone-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          quickFiltersRow.querySelectorAll('.bone-quick-pill, .bone-pill').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          const filterType = pill.dataset.filter;
          this.catalog.setActiveFilter(filterType);
          if (formatSelect) formatSelect.value = filterType;
          this.render();
        });
      });
    }

    // Atualiza contadores numéricos de todos os menus de filtro
    this._updateFilterDropdownCounts();
  }

  _updateFilterDropdownCounts() {
    const actSelect = document.getElementById('filterActSelect');
    const ordemSelect = document.getElementById('filterOrdemSelect');
    const formatSelect = document.getElementById('filterFormatSelect');

    const total = this.catalog.items.length;
    const actCounts = { all: total, ATO_I: 0, ATO_II: 0, ATO_III: 0, SEM_ATO: 0 };

    for (const item of this.catalog.items) {
      const act = item.act || 'SEM_ATO';
      if (actCounts[act] !== undefined) {
        actCounts[act]++;
      } else {
        actCounts.SEM_ATO++;
      }
    }

    // Contagem de Ordens e Formatos reflete o Ato atualmente selecionado (se houver)
    const activeAct = this.catalog.actFilter || 'all';
    const itemsFilteredByAct = activeAct === 'all'
      ? this.catalog.items
      : this.catalog.items.filter(i => (i.act || 'SEM_ATO') === activeAct);

    const actTotal = itemsFilteredByAct.length;
    const ordemCounts = { all: actTotal, natureza: 0, aderecos: 0, infra: 0, refino: 0, magic: 0, legiao: 0, terrenos: 0, aguas: 0, outros: 0 };
    const formatCounts = { all: actTotal, glb_only: 0, fbx_only: 0, animated: 0, favorites: 0 };

    for (const item of itemsFilteredByAct) {
      const rawOrdem = (item.ordem || 'outros').toLowerCase();
      if (rawOrdem === 'vias' || rawOrdem === 'aguas' || rawOrdem === 'terrenos') {
        ordemCounts.terrenos++;
      } else if (ordemCounts[rawOrdem] !== undefined) {
        ordemCounts[rawOrdem]++;
      } else {
        ordemCounts.outros++;
      }

      if (item.format === 'glb') formatCounts.glb_only++;
      if (item.format === 'fbx') formatCounts.fbx_only++;
      if (item.hasAnimations) formatCounts.animated++;
      if (item.favorite) formatCounts.favorites++;
    }

    if (actSelect) {
      const isDungeon = this.catalog.currentGame === 'dungeon';
      const isDark = this.catalog.currentGame === 'dark';
      const actLabelEl = document.querySelector('label[for="filterActSelect"]');
      if (actLabelEl) {
        actLabelEl.textContent = isDungeon ? 'Estrato / Câmara' : (isDark ? 'Setor / Zona' : 'Ato / Bioma');
      }
      const actLabels = isDungeon ? {
        all: `🗝️ Todos os Estratos (${actCounts.all})`,
        ATO_I: `🧱 Estrato I · Cripta (${actCounts.ATO_I})`,
        ATO_II: `🩸 Estrato II · Abatedouro (${actCounts.ATO_II})`,
        ATO_III: `✨ Estrato III · Catacumbas (${actCounts.ATO_III})`,
        SEM_ATO: `📦 Geral (${actCounts.SEM_ATO})`
      } : (isDark ? {
        all: `🩸 Todos os Setores (${actCounts.all})`,
        SETOR_00: `🏠 Setor 00 · Refúgio (${actCounts.SETOR_00 || 0})`,
        SETOR_01: `🩸 Setor 01 · Quarentena (${actCounts.SETOR_01 || 0})`,
        SETOR_02: `☣️ Setor 02 · Esgotos (${actCounts.SETOR_02 || 0})`,
        SEM_ATO: `📦 Geral (${actCounts.SEM_ATO})`
      } : {
        all: `🏛️ Todos os Atos (${actCounts.all})`,
        ATO_I: `🌲 Ato I · Floresta (${actCounts.ATO_I})`,
        ATO_II: `🩸 Ato II · Talho (${actCounts.ATO_II})`,
        ATO_III: `✨ Ato III · Vazio (${actCounts.ATO_III})`,
        SEM_ATO: `📦 Sem Ato (Geral) (${actCounts.SEM_ATO})`
      });
      Array.from(actSelect.options).forEach(opt => {
        if (actLabels[opt.value]) opt.textContent = actLabels[opt.value];
      });
    }

    if (ordemSelect) {
      const isDungeon = this.catalog.currentGame === 'dungeon';
      const isDark = this.catalog.currentGame === 'dark';
      const ordemLabels = isDungeon ? {
        all: `Todas as Ordens (${ordemCounts.all})`,
        natureza: `🌿 Cavernas & Natureza (${ordemCounts.natureza})`,
        aderecos: `🪔 Adereços & Criptas (${ordemCounts.aderecos})`,
        infra: `⚙️ Arquitetura Gótica (${ordemCounts.infra})`,
        refino: `🩸 Refino & Talho (${ordemCounts.refino})`,
        magic: `🔮 Liturgia & Altar (${ordemCounts.magic})`,
        legiao: `💀 Bestiário & Heróis (${ordemCounts.legiao})`,
        terrenos: `⛰️ Pisos & Lajes (${ordemCounts.terrenos})`,
        outros: `📦 Outros (${ordemCounts.outros})`
      } : (isDark ? {
        all: `Todas as Ordens (${ordemCounts.all})`,
        natureza: `🌿 Vegetação Urbana (${ordemCounts.natureza})`,
        aderecos: `🪔 Barricadas & Adereços (${ordemCounts.aderecos})`,
        infra: `⚙️ Infra Brutalista (${ordemCounts.infra})`,
        refino: `🩸 Refino & Armas (${ordemCounts.refino})`,
        magic: `🔮 Miasma & Contágio (${ordemCounts.magic})`,
        legiao: `🧟 Infectados & Alvos (${ordemCounts.legiao})`,
        terrenos: `⛰️ Asfalto & Calçadas (${ordemCounts.terrenos})`,
        outros: `📦 Outros (${ordemCounts.outros})`
      } : {
        all: `Todas as Ordens (${ordemCounts.all})`,
        natureza: `🌿 Natureza (${ordemCounts.natureza})`,
        aderecos: `🪔 Adereços (${ordemCounts.aderecos})`,
        infra: `⚙️ Infraestrutura (${ordemCounts.infra})`,
        refino: `🩸 Refino Visceral (${ordemCounts.refino})`,
        magic: `🔮 Magia & Alquimia (${ordemCounts.magic})`,
        legiao: `💀 Legião / NPCs (${ordemCounts.legiao})`,
        terrenos: `⛰️ Terrenos & Vias (${ordemCounts.terrenos})`,
        outros: `📦 Outros / Extras (${ordemCounts.outros})`
      });
      Array.from(ordemSelect.options).forEach(opt => {
        if (ordemLabels[opt.value]) opt.textContent = ordemLabels[opt.value];
      });
    }

    if (formatSelect) {
      const formatLabels = {
        all: `Todos os Formatos (${formatCounts.all})`,
        glb_only: `⚡ Somente GLB (${formatCounts.glb_only})`,
        fbx_only: `📄 Somente FBX (${formatCounts.fbx_only})`,
        animated: `🎬 Com Animações (${formatCounts.animated})`,
        favorites: `⭐ Favoritos (${formatCounts.favorites})`
      };
      Array.from(formatSelect.options).forEach(opt => {
        if (formatLabels[opt.value]) opt.textContent = formatLabels[opt.value];
      });
    }
  }

  _updateSpecialtyDropdown() {
    const specialtySelect = document.getElementById('filterSpecialtySelect');
    if (!specialtySelect) return;

    const currentVal = this.catalog.specialtyFilter || 'all';
    const specialties = this.catalog.getSpecialtiesForOrdem(this.catalog.ordemFilter, this.catalog.actFilter);

    specialtySelect.innerHTML = '<option value="all">Todas Sub-Ordens</option>';

    const labels = {
      moradia: '🏠 Moradia',
      habitacao: '🏠 Moradia',
      estoque: '🌾 Estoque',
      artilharia: '🛡️ Artilharia',
      defesa: '🛡️ Artilharia',
      vias: '🪵 Vias',
      magia: '🔮 Magia',
      refino: '🩸 Refino Visceral',
      arquitetura: '🏛️ Arquitetura',
      arvores: '🌳 Árvores',
      recursos: '🎃 Recursos',
      solos: '🌱 Solos',
      covas: '🕳️ Covas',
      totens: '🔮 Totens',
      sarcofagos: '⚰️ Sarcófagos',
      talho: '🩸 Talho',
      marcos: '⚔️ Marcos',
      iluminacao: '🕯️ Iluminação',
      mobiliario: '🪑 Móveis',
      reliquias: '💀 Relíquias',
      lapides: '🪦 Lápides',
      props: '🪔 Props',
      servical: '🧟 Serviçal',
      arrastador: '👑 Arrastador',
      esfolador: '🩸 Esfolador',
      ascenso: '✨ Guardião',
      guardiao: '🛡️ Guardião',
      menor: '🧟 Menor',
      soberano: '👑 Soberano'
    };

    specialties.forEach((spec) => {
      const count = this.catalog.items.filter(item => {
        const matchesAct = this.catalog.actFilter === 'all' || item.act === this.catalog.actFilter;
        const matchesOrdem = this.catalog.ordemFilter === 'all' || item.ordem === this.catalog.ordemFilter;
        return matchesAct && matchesOrdem && item.especialidade === spec;
      }).length;
      const opt = document.createElement('option');
      opt.value = spec;
      opt.textContent = `${labels[spec] || spec.toUpperCase()} (${count})`;
      specialtySelect.appendChild(opt);
    });

    if (specialties.includes(currentVal)) {
      specialtySelect.value = currentVal;
    } else {
      specialtySelect.value = 'all';
      this.catalog.setSpecialtyFilter('all');
    }
  }

  _renderSpecialtiesStrip() {
    this._updateSpecialtyDropdown();
  }

  async handleDuplicateItem(item) {
    if (!this.modal) return;
    const baseName = item.name.replace(/\.[^/.]+$/, '');
    const newName = await this.modal.prompt({
      title: 'Duplicar Asset (Criar Variante)',
      message: `Criar variante/clone de <strong>${item.name}</strong>:`,
      defaultValue: `${baseName}_variante`,
      placeholder: 'ex: tier1_camisa_carmesim',
      confirmText: 'Duplicar'
    });

    if (!newName) return;

    const newItem = this.catalog.duplicateItem(item.id, newName.trim());
    this.render();
    if (this.onSelectModel && newItem) {
      this.onSelectModel(newItem);
    }
    this.modal.showToast(`Variante '${newItem.name}' forjada no catálogo.`, 'gold');
  }

  async handleCreateFolder(parentPath = '') {
    if (!this.modal) return;
    const placeholder = parentPath ? `${parentPath}/nova_pasta` : 'ex: ato1_floresta/props';
    const folderName = await this.modal.prompt({
      title: 'Criar Pasta no Arquivo de Almas',
      message: parentPath ? `Criar subpasta dentro de <strong>${parentPath}</strong>:` : 'Digite o caminho relativo da nova pasta:',
      defaultValue: '',
      placeholder,
      confirmText: 'Criar Pasta'
    });

    if (!folderName) return;

    const fullPath = parentPath ? `${parentPath}/${folderName.trim()}` : folderName.trim();
    this.catalog.createFolder(fullPath);

    // Muda automaticamente para visualização de árvore se estiver em lista
    if (this.viewMode !== 'tree') {
      this.viewMode = 'tree';
      const btnToggle = document.getElementById('btnToggleViewMode');
      if (btnToggle) btnToggle.textContent = '📜 Lista';
    }

    this.render();
    this.modal.showToast(`Pasta '${fullPath}' forjada no Arquivo de Almas.`, 'gold');
  }

  async handleRenameFolder(folderPath) {
    if (!this.modal) return;
    const oldName = folderPath.split('/').pop();
    const newName = await this.modal.prompt({
      title: 'Renomear Pasta de Assets',
      message: `Renomear pasta <strong>${folderPath}</strong>:`,
      defaultValue: oldName,
      confirmText: 'Renomear'
    });

    if (!newName || newName.trim() === oldName) return;

    const parts = folderPath.split('/');
    parts.pop();
    parts.push(newName.trim());
    const newPath = parts.join('/');

    this.catalog.renameFolder(folderPath, newPath);
    this.render();
    this.modal.showToast(`Pasta renomeada para '${newPath}'.`, 'gold');
  }

  async handleRenameItem(item) {
    if (!this.modal) return;
    const currentName = item.name.replace(/\.[^/.]+$/, '');
    const newName = await this.modal.prompt({
      title: 'Renomear Asset Canônico',
      message: `Digite o novo nome para <code>${item.name}</code>:`,
      defaultValue: currentName,
      confirmText: 'Salvar Nome'
    });

    if (!newName || newName.trim() === currentName) return;

    this.catalog.renameItem(item.id, newName.trim());
    this.render();
    this.modal.showToast(`Asset rebatizado como '${item.name}'.`, 'gold');
  }

  async handleMoveItem(item) {
    if (!this.modal) return;
    const currentFolder = item.path.includes('/') ? item.path.substring(0, item.path.lastIndexOf('/')) : '';
    const targetFolder = await this.modal.prompt({
      title: 'Mover Asset para Pasta',
      message: `Mover <strong>${item.name}</strong> para nova pasta (vazio para Raiz):`,
      defaultValue: currentFolder,
      placeholder: 'ex: ato2_talho/criptas ou ato1_floresta/natureza',
      confirmText: 'Mover'
    });

    if (targetFolder === null) return;

    this.catalog.moveItemToFolder(item.id, targetFolder.trim());
    this.render();
    this.modal.showToast(`'${item.name}' realocado para '${targetFolder || 'Raiz'}'.`, 'gold');
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    // Atualiza contadores numéricos nos dropdowns de filtros
    this._updateFilterDropdownCounts();

    // Atualiza faixa de especialidades dinamicamente
    this._renderSpecialtiesStrip();

    const items = this.catalog.getFilteredItems();

    if (items.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.style.padding = '30px 10px';
      emptyDiv.style.textAlign = 'center';
      emptyDiv.style.color = 'var(--ash)';
      emptyDiv.style.fontSize = '0.75rem';
      emptyDiv.innerHTML = `
        <div style="font-size: 1.8rem; margin-bottom: 8px;">📭</div>
        Nenhum modelo 3D encontrado neste filtro.
      `;
      this.container.appendChild(emptyDiv);
      this._updateBulkBarState();
      return;
    }

    if (this.viewMode === 'tree') {
      this._renderTreeView();
    } else {
      this._renderListView(items);
    }

    this._updateBulkBarState();
  }

  _renderListView(items) {
    items.forEach((item) => {
      const card = this._createCardElement(item);
      this.container.appendChild(card);
    });
  }

  _createCardElement(item) {
    const card = document.createElement('div');
    card.className = `model-card ${item.id === this.catalog.selectedId ? 'active' : ''} ${item.markedDelete ? 'marked-delete' : ''}`;
    card.dataset.id = item.id;
    card.draggable = true;

    // Drag & Drop Interno de Reorganização
    card.addEventListener('dragstart', (e) => {
      this.draggedItemId = item.id;
      e.dataTransfer.setData('text/plain', item.id);
      card.classList.add('dragging');
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      this.draggedItemId = null;
    });

    // Zona de Drop Direto de Arquivo Externo (Substituição Imediata de Geometria/Billboard)
    card.addEventListener('dragover', (e) => {
      if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
        e.stopPropagation();
        card.style.outline = '2px solid var(--gold-bright, #c9a227)';
        card.style.background = 'rgba(201, 162, 39, 0.12)';
      }
    });

    card.addEventListener('dragleave', () => {
      card.style.outline = '';
      card.style.background = '';
    });

    card.addEventListener('drop', (e) => {
      card.style.outline = '';
      card.style.background = '';
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        const file = e.dataTransfer.files[0];
        if (typeof this.onReplaceGeometry === 'function') {
          this.onReplaceGeometry(item, file);
        }
      }
    });

    // ================= LINHA 1: CABEÇALHO DO CARD (CHECK + NOME + BADGES DO TOPO) =================
    const headerRow = document.createElement('div');
    headerRow.className = 'model-card-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'model-card-title-group';

    // Checkbox de seleção em massa
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'model-card-check';
    check.checked = item.selected;
    check.addEventListener('click', (e) => {
      e.stopPropagation();
      this.catalog.toggleSelected(item.id);
      this._updateBulkBarState();
    });
    titleGroup.appendChild(check);

    const modelId = item.modelId || item.canonId || (item.name ? item.name.replace(/\.[^/.]+$/, '').toLowerCase() : item.id);
    const modelName = item.displayName || item.name;

    // 1. Exibição explícita do NOME DO ID (Requisito Canônico do Arquiteto)
    const idBadge = document.createElement('span');
    idBadge.className = 'model-card-id-badge';
    idBadge.title = `ID Canônico de Registro: ${modelId}`;
    idBadge.innerHTML = `<span class="id-prefix">ID:</span> <strong class="id-val">${this._highlightMatch(modelId, this.catalog.searchQuery)}</strong>`;
    titleGroup.appendChild(idBadge);

    // 2. Exibição explícita do NOME DO MODELO / ARQUIVO
    const nameSpan = document.createElement('span');
    nameSpan.className = 'model-card-name';
    nameSpan.title = `Arquivo do Modelo: ${modelName} | Caminho: ${item.path}`;
    nameSpan.innerHTML = `<span class="model-file-label">${this._highlightMatch(modelName, this.catalog.searchQuery)}</span>`;
    titleGroup.appendChild(nameSpan);

    headerRow.appendChild(titleGroup);

    // Badges do Topo (Ordem Canônica · Ato · Formato)
    const topBadges = document.createElement('div');
    topBadges.className = 'model-card-top-badges';

    // 1. Badge de Ordem do Domínio (Nível 1 Canônico)
    const ordem = item.ordem || 'infra';
    const ordemLabels = {
      infra: '⚙️ INFRA',
      refino: '🩸 REFINO',
      magic: '🔮 MAGIA',
      legiao: '💀 LEGIÃO',
      natureza: '🌿 NATUREZA',
      aguas: '🌊 VIAS',
      vias: '🌊 VIAS',
      terrenos: '⛰️ SOLOS',
      aderecos: '🪔 PROPS'
    };
    const ordemBadge = document.createElement('span');
    ordemBadge.className = `ordem-badge ordem-${ordem}`;
    ordemBadge.textContent = ordemLabels[ordem] || ordem.toUpperCase();
    topBadges.appendChild(ordemBadge);

    // 2. Badge de Divisão Espacial Dinâmica (Estrato / Setor / Ato)
    const isDungeon = this.catalog.currentGame === 'dungeon';
    const isDark = this.catalog.currentGame === 'dark';
    const actBadge = document.createElement('span');
    actBadge.className = `act-badge act-${(item.act || 'ato_i').toLowerCase()}`;
    let actBadgeLabel = '✨ Geral';

    if (isDungeon) {
      if (item.act === 'ATO_I') actBadgeLabel = '🧱 Estrato I';
      else if (item.act === 'ATO_II') actBadgeLabel = '🩸 Estrato II';
      else if (item.act === 'ATO_III') actBadgeLabel = '✨ Estrato III';
      else if (item.act === 'LEGIAO') actBadgeLabel = '💀 Bestiário';
      else actBadgeLabel = '📦 Geral';
    } else if (isDark) {
      if (item.act === 'SETOR_00') actBadgeLabel = '🏠 Setor 00';
      else if (item.act === 'SETOR_01') actBadgeLabel = '🩸 Setor 01';
      else if (item.act === 'SETOR_02') actBadgeLabel = '☣️ Setor 02';
      else if (item.act === 'LEGIAO') actBadgeLabel = '🧟 Infectados';
      else actBadgeLabel = '📦 Geral';
    } else {
      if (item.act === 'ATO_I') actBadgeLabel = '🌲 Ato I';
      else if (item.act === 'ATO_II') actBadgeLabel = '🩸 Ato II';
      else if (item.act === 'LEGIAO') actBadgeLabel = '🧟 Legião';
      else if (item.act === 'ATO_III') actBadgeLabel = '✨ Ato III';
    }
    actBadge.textContent = actBadgeLabel;
    topBadges.appendChild(actBadge);

    // 3. Badge de Formato
    const formatBadge = document.createElement('span');
    formatBadge.className = `format-badge badge-${item.format}`;
    formatBadge.textContent = item.format.toUpperCase();
    topBadges.appendChild(formatBadge);

    headerRow.appendChild(topBadges);

    // ================= LINHA 2: PAPEL CANÔNICO & TIPO =================
    const papelDiv = document.createElement('div');
    papelDiv.className = 'model-item-papel';
    const displayRelPath = item.macbuntoPath || item.path.replace(/^\.\.\/town-builder\//, '');
    papelDiv.innerHTML = `<span class="papel-desc">${item.papel || modelId}</span> <span class="papel-sep">·</span> <span class="papel-tipo">${item.tipo || 'Asset'}</span> <span class="papel-path" title="Caminho físico no Macbunto: ${displayRelPath}">📂 ${displayRelPath}</span>`;

    // ================= LINHA 3: METADADOS TÉCNICOS & FOOTPRINT =================
    const metaDiv = document.createElement('div');
    metaDiv.className = 'model-card-meta';

    // Footprint Interativo (clique para alternar)
    const fpBadge = document.createElement('span');
    fpBadge.className = 'badge-footprint';
    fpBadge.textContent = item.footprint ? `📐 ${item.footprint}` : '📐 1x1';
    fpBadge.title = 'Clique para alternar a pegada no grid (1x1 ⇄ 2x2 ⇄ 3x3)';
    fpBadge.style.cursor = 'pointer';
    fpBadge.style.userSelect = 'none';
    fpBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      const current = item.footprint || '1x1';
      const seq = ['1x1', '2x1', '2x2', '3x3', '4x4', '5x5'];
      const next = seq[(seq.indexOf(current) + 1) % seq.length] || '1x1';
      item.footprint = next;
      fpBadge.textContent = `📐 ${next}`;

      const sel = document.getElementById('selectModelFootprint');
      if (sel && this.catalog.getSelectedItem()?.name === item.name) {
        sel.value = next;
      }
      const specGrid = document.getElementById('specGridFootprint');
      if (specGrid && this.catalog.getSelectedItem()?.name === item.name) {
        specGrid.textContent = `${next} tile`;
      }

      if (this.modal) {
        this.modal.showToast(`📐 Pegada de '${item.name}' alterada para ${next} e salva no manifesto!`, 'info');
      }

      if (this.onSaveManifest) {
        this.onSaveManifest();
      }
    });
    metaDiv.appendChild(fpBadge);

    // Tamanho do arquivo
    const sizeSpan = document.createElement('span');
    sizeSpan.className = 'badge-size';
    sizeSpan.innerHTML = `🗂️ ${this.catalog.formatBytes(item.size)}`;
    metaDiv.appendChild(sizeSpan);

    // Status de Animação
    const statusBadge = document.createElement('span');
    statusBadge.className = 'badge-anim';
    if (item.hasAnimations) {
      statusBadge.style.color = '#c084fc';
      statusBadge.textContent = `🎬 animado (${item.animationsCount})`;
    } else {
      statusBadge.style.color = '#64748b';
      statusBadge.textContent = '🧱 estático';
    }
    metaDiv.appendChild(statusBadge);

    // Criticidade
    if (item.criticidade && item.criticidade !== 'cosmetico') {
      const critBadge = document.createElement('span');
      critBadge.style.fontSize = '0.60rem';
      critBadge.style.padding = '1px 4px';
      critBadge.style.borderRadius = '2px';
      critBadge.style.fontWeight = '700';

      if (item.criticidade === 'vital') {
        critBadge.style.background = 'rgba(239, 68, 68, 0.2)';
        critBadge.style.border = '1px solid #ef4444';
        critBadge.style.color = '#fca5a5';
        critBadge.textContent = '🔴 VITAL';
      } else if (item.criticidade === 'conquista') {
        critBadge.style.background = 'rgba(201, 162, 39, 0.2)';
        critBadge.style.border = '1px solid #c9a227';
        critBadge.style.color = '#fde047';
        critBadge.textContent = '⚔️ MARCO';
      } else if (item.criticidade === 'recurso') {
        critBadge.style.background = 'rgba(34, 197, 94, 0.2)';
        critBadge.style.border = '1px solid #22c55e';
        critBadge.style.color = '#86efac';
        critBadge.textContent = '🌱 RECURSO';
      }
      metaDiv.appendChild(critBadge);
    }

    // Especialidade
    if (item.especialidade && item.especialidade !== 'geral') {
      const specBadge = document.createElement('span');
      specBadge.className = 'badge-spec';
      specBadge.textContent = item.especialidade.toUpperCase();
      metaDiv.appendChild(specBadge);
    }

    // Cota
    if (item.cota) {
      const cotaBadge = document.createElement('span');
      cotaBadge.style.fontSize = '0.60rem';
      cotaBadge.style.padding = '1px 4px';
      cotaBadge.style.borderRadius = '2px';
      cotaBadge.style.background = 'rgba(56, 189, 248, 0.15)';
      cotaBadge.style.border = '1px solid #38bdf8';
      cotaBadge.style.color = '#7dd3fc';
      cotaBadge.textContent = `🎯 Cota: ${item.cota}`;
      metaDiv.appendChild(cotaBadge);
    }

    // Loot
    if (item.lootTipo && item.lootQtd) {
      const lootBadge = document.createElement('span');
      lootBadge.className = 'badge-loot';
      const icon = item.lootTipo === 'madeira' ? '🪵' : (item.lootTipo === 'ossos' ? '🦴' : (item.lootTipo === 'almas' ? '🕯️' : '🥩'));
      lootBadge.textContent = `${icon} ${item.lootQtd}`;
      metaDiv.appendChild(lootBadge);
    }

    if (item.aptoTalho) {
      const talhoBadge = document.createElement('span');
      talhoBadge.className = 'badge-talho';
      talhoBadge.textContent = '🩸 Talho';
      metaDiv.appendChild(talhoBadge);
    }

    // ================= LINHA 4: CAMINHO FÍSICO NO MACBUNTO =================
    const macbuntoRow = document.createElement('div');
    macbuntoRow.className = 'model-card-macbunto';
    const displayPath = item.macbuntoPath || item.path.replace(/^\.\.\/town-builder\//, '');
    macbuntoRow.innerHTML = `
      <span class="model-macbunto-path" title="${displayPath}">📁 ${displayPath}</span>
      <span class="model-macbunto-status status-sync">🟢 Macbunto</span>
    `;

    // ================= LINHA 5: RODAPÉ DE AÇÕES DO CARD (LARGURA TOTAL) =================
    const footerRow = document.createElement('div');
    footerRow.className = 'model-card-footer';

    // Botão Primário Soberano: Vincular / Substituir GLB Direto
    const btnVincularGLB = document.createElement('button');
    btnVincularGLB.className = 'btn-card-replace-glb';
    btnVincularGLB.title = 'Substituir malha 3D por novo GLB e atualizar Macbunto imediatamente';
    btnVincularGLB.innerHTML = '⚡ Vincular GLB';
    btnVincularGLB.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.onReplaceGeometry) {
        this.onReplaceGeometry(item);
      }
    });
    footerRow.appendChild(btnVincularGLB);

    // Ações Rápidas de Ícones à Direita
    const quickActions = document.createElement('div');
    quickActions.className = 'model-card-quick-actions';

    // Renomear
    const btnRename = document.createElement('button');
    btnRename.className = 'btn-card-action';
    btnRename.title = 'Renomear este asset';
    btnRename.textContent = '✏️';
    btnRename.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleRenameItem(item);
    });
    quickActions.appendChild(btnRename);

    // Duplicar Variante
    const btnDup = document.createElement('button');
    btnDup.className = 'btn-card-action';
    btnDup.title = 'Duplicar asset (criar variante)';
    btnDup.textContent = '📋';
    btnDup.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleDuplicateItem(item);
    });
    quickActions.appendChild(btnDup);

    // Substituir Malha 3D Mantendo IDs & Regras
    const btnReplace = document.createElement('button');
    btnReplace.className = 'btn-card-action';
    btnReplace.title = 'Substituir geometria 3D (mantém IDs e regras)';
    btnReplace.textContent = '🔄';
    btnReplace.style.color = 'var(--gold-bright)';
    btnReplace.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.onReplaceGeometry) {
        this.onReplaceGeometry(item);
      }
    });
    quickActions.appendChild(btnReplace);

    // Mover para Pasta
    const btnMove = document.createElement('button');
    btnMove.className = 'btn-card-action';
    btnMove.title = 'Mover asset para outra pasta';
    btnMove.textContent = '📂';
    btnMove.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleMoveItem(item);
    });
    quickActions.appendChild(btnMove);

    // Favorito
    const btnFav = document.createElement('button');
    btnFav.className = 'btn-card-action';
    btnFav.title = item.favorite ? 'Remover dos Favoritos' : 'Marcar como Favorito';
    btnFav.textContent = item.favorite ? '⭐' : '☆';
    if (item.favorite) btnFav.style.color = 'var(--gold-bright)';
    btnFav.addEventListener('click', (e) => {
      e.stopPropagation();
      this.catalog.toggleFavorite(item.id);
      this.render();
    });
    quickActions.appendChild(btnFav);

    // Deletar
    const btnDel = document.createElement('button');
    btnDel.className = 'btn-card-action btn-del';
    btnDel.title = 'Remover ou Excluir do Disco';
    btnDel.textContent = '🗑️';
    btnDel.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.onDeleteSingle) {
        this.onDeleteSingle(item);
      }
    });
    quickActions.appendChild(btnDel);

    footerRow.appendChild(quickActions);

    // ================= MONTAGEM VERTICAL DO CARD =================
    card.appendChild(headerRow);
    card.appendChild(papelDiv);
    card.appendChild(metaDiv);
    card.appendChild(macbuntoRow);
    card.appendChild(footerRow);

    card.addEventListener('click', () => {
      this.catalog.selectItem(item.id);
      this._updateActiveCardClass(card);
      if (this.onSelectModel) {
        this.onSelectModel(item);
      }
    });

    return card;
  }

  _renderTreeView() {
    const tree = this.catalog.getFolderTree();
    const fragment = document.createDocumentFragment();

    const renderFolder = (folderNode, parentEl, depth) => {
      if (folderNode.name !== 'Raiz') {
        const folderRow = document.createElement('div');
        folderRow.className = 'folder-tree-row';
        folderRow.style.paddingLeft = `${depth * 14 + 6}px`;

        // Zona de Drop
        folderRow.addEventListener('dragover', (e) => {
          e.preventDefault();
          folderRow.classList.add('drag-over');
        });

        folderRow.addEventListener('dragleave', () => {
          folderRow.classList.remove('drag-over');
        });

        folderRow.addEventListener('drop', (e) => {
          e.preventDefault();
          folderRow.classList.remove('drag-over');
          const itemId = e.dataTransfer.getData('text/plain') || this.draggedItemId;
          if (itemId) {
            this.catalog.moveItemToFolder(itemId, folderNode.path);
            this.render();
            if (this.modal) this.modal.showToast(`Asset movido para '${folderNode.path}'.`, 'gold');
          }
        });

        const iconSpan = document.createElement('span');
        iconSpan.style.marginRight = '6px';
        iconSpan.textContent = '📂';

        const nameStrong = document.createElement('strong');
        nameStrong.style.color = 'var(--gold)';
        nameStrong.style.fontSize = '0.75rem';
        nameStrong.textContent = folderNode.name;
        nameStrong.title = folderNode.path;

        const countSpan = document.createElement('span');
        countSpan.style.color = 'var(--ash)';
        countSpan.style.fontSize = '0.65rem';
        countSpan.style.marginLeft = 'auto';
        countSpan.textContent = `${folderNode.items.length} itens`;

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'folder-actions';
        actionsDiv.style.display = 'flex';
        actionsDiv.style.gap = '4px';
        actionsDiv.style.marginLeft = '8px';

        // Botão + Subpasta
        const btnAddSub = document.createElement('button');
        btnAddSub.className = 'btn-card-action';
        btnAddSub.title = `Criar subpasta em ${folderNode.name}`;
        btnAddSub.textContent = '+';
        btnAddSub.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleCreateFolder(folderNode.path);
        });

        // Botão Renomear Pasta
        const btnRenFolder = document.createElement('button');
        btnRenFolder.className = 'btn-card-action';
        btnRenFolder.title = `Renomear pasta ${folderNode.name}`;
        btnRenFolder.textContent = '✏️';
        btnRenFolder.addEventListener('click', (e) => {
          e.stopPropagation();
          this.handleRenameFolder(folderNode.path);
        });

        actionsDiv.appendChild(btnAddSub);
        actionsDiv.appendChild(btnRenFolder);

        folderRow.appendChild(iconSpan);
        folderRow.appendChild(nameStrong);
        folderRow.appendChild(countSpan);
        folderRow.appendChild(actionsDiv);

        parentEl.appendChild(folderRow);
      }

      // Renderiza subpastas
      for (const sub of folderNode.children.values()) {
        renderFolder(sub, parentEl, depth + 1);
      }

      // Renderiza arquivos desta pasta
      for (const item of folderNode.items) {
        const fileCard = this._createCardElement(item);
        fileCard.style.marginLeft = `${(depth + 1) * 12}px`;
        parentEl.appendChild(fileCard);
      }
    };

    renderFolder(tree, fragment, 0);
    this.container.appendChild(fragment);
  }

  _getCategoryLabel(cat) {
    switch (cat) {
      case 'INFRA': return '🏛️ Infra';
      case 'NATUREZA': return '🌲 Natureza';
      case 'TALHO': return '🩸 Talho';
      case 'ADERECOS': return '✨ Adereço';
      case 'CRIATURAS': return '👥 Criatura';
      default: return cat;
    }
  }

  _updateActiveCardClass(activeCard) {
    const cards = this.container.querySelectorAll('.model-card');
    cards.forEach(c => c.classList.remove('active'));
    activeCard.classList.add('active');
  }

  _updateBulkBarState() {
    const selectedCount = this.catalog.getSelectedCount();
    const countLabel = document.getElementById('selectedCountLabel');
    if (countLabel) {
      countLabel.textContent = `${selectedCount} sel`;
    }

    const filteredCount = this.catalog.getFilteredItems().length;
    const filteredBadge = document.getElementById('filteredCountLabel');
    if (filteredBadge) {
      filteredBadge.textContent = `${filteredCount} listados`;
      filteredBadge.title = `Exibindo ${filteredCount} de ${this.catalog.items.length} modelos cadastrados`;
    }
  }

  _highlightMatch(text, query) {
    if (!query) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<span style="color: var(--gold-bright); text-decoration: underline;">$1</span>');
  }

  scrollToActive() {
    const active = this.container.querySelector('.model-card.active');
    if (active) {
      active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
}
