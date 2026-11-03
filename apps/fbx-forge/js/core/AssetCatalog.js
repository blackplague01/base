/**
 * ASSET CATALOG · O TOMO DE ALMAS & MODELOS
 * Centraliza o estado dos arquivos FBX, busca, filtragem, seleções e metadados.
 */

export class AssetCatalog {
  constructor() {
    this.items = []; // Array<{ id, path, name, size, hasAnimations, animationsCount, animationNames, selected, favorite, markedDelete, tags, meta }>
    this.selectedId = null;
    this.searchQuery = '';
    this.activeFilter = 'all'; // 'all' | 'animated' | 'static' | 'favorites' | 'markedDelete'
    this.listeners = new Set();
  }

  /**
   * Assina notificações de mudança de estado
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify(eventType, payload) {
    for (const listener of this.listeners) {
      try {
        listener(eventType, payload);
      } catch (e) {
        console.error('Erro no listener de AssetCatalog:', e);
      }
    }
  }

  /**
   * Inicializa catálogo a partir de uma lista de nomes/caminhos e tamanhos
   */
  setFiles(filesMeta) {
    this.items = filesMeta.map((f, index) => {
      const fileName = f.path.split('/').pop();
      return {
        id: f.path,
        path: f.path,
        name: fileName,
        size: f.size || 0,
        hasAnimations: false,
        animationsCount: 0,
        animationNames: [],
        selected: false,
        favorite: false,
        markedDelete: false,
        tags: [],
        meta: null, // Guardará vertices, faces, dimensões, ossos
        inspected: false
      };
    });

    // Ordenação padrão alfabética
    this.items.sort((a, b) => a.name.localeCompare(b.name));
    this.selectedId = this.items.length > 0 ? this.items[0].id : null;
    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  /**
   * Registra metadados e animações inspecionadas no modelo
   */
  updateItemInspection(id, { animations, meta }) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;

    item.inspected = true;
    item.animationsCount = animations ? animations.length : 0;
    item.hasAnimations = item.animationsCount > 0;
    item.animationNames = animations ? animations.map(a => a.name || 'Clip Sem Nome') : [];
    item.meta = meta;

    this.notify('item_inspecionado', item);
  }

  /**
   * Define o modelo atualmente ativo na viewport
   */
  selectItem(id) {
    if (this.selectedId === id) return;
    this.selectedId = id;
    this.notify('selecao_mudou', this.getSelectedItem());
  }

  getSelectedItem() {
    return this.items.find(i => i.id === this.selectedId) || null;
  }

  getNextItem() {
    const visible = this.getFilteredItems();
    const curIdx = visible.findIndex(i => i.id === this.selectedId);
    if (curIdx >= 0 && curIdx < visible.length - 1) {
      return visible[curIdx + 1];
    }
    return null;
  }

  getPrevItem() {
    const visible = this.getFilteredItems();
    const curIdx = visible.findIndex(i => i.id === this.selectedId);
    if (curIdx > 0) {
      return visible[curIdx - 1];
    }
    return null;
  }

  setSearchQuery(q) {
    this.searchQuery = (q || '').trim().toLowerCase();
    this.notify('filtro_mudou', { query: this.searchQuery, filter: this.activeFilter });
  }

  setActiveFilter(filterName) {
    this.activeFilter = filterName;
    this.notify('filtro_mudou', { query: this.searchQuery, filter: this.activeFilter });
  }

  toggleFavorite(id) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.favorite = !item.favorite;
      this.notify('item_atualizado', item);
    }
  }

  toggleMarkedDelete(id) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.markedDelete = !item.markedDelete;
      this.notify('item_atualizado', item);
    }
  }

  toggleSelected(id) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.selected = !item.selected;
      this.notify('selecoes_massa_mudou', { count: this.getSelectedCount() });
    }
  }

  selectAllVisible(select = true) {
    const visible = this.getFilteredItems();
    for (const item of visible) {
      item.selected = select;
    }
    this.notify('selecoes_massa_mudou', { count: this.getSelectedCount() });
  }

  invertSelection() {
    const visible = this.getFilteredItems();
    for (const item of visible) {
      item.selected = !item.selected;
    }
    this.notify('selecoes_massa_mudou', { count: this.getSelectedCount() });
  }

  getSelectedCount() {
    return this.items.filter(i => i.selected).length;
  }

  removeItem(id) {
    const idx = this.items.findIndex(i => i.id === id);
    if (idx >= 0) {
      const removed = this.items.splice(idx, 1)[0];
      if (this.selectedId === id) {
        this.selectedId = this.items.length > 0 ? this.items[Math.min(idx, this.items.length - 1)].id : null;
      }
      this.notify('item_removido', removed);
    }
  }

  removeMultiple(ids) {
    const idSet = new Set(ids);
    this.items = this.items.filter(i => !idSet.has(i.id));
    if (idSet.has(this.selectedId)) {
      this.selectedId = this.items.length > 0 ? this.items[0].id : null;
    }
    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  /**
   * Retorna os itens filtrados e prontos para exibição na UI
   */
  getFilteredItems() {
    return this.items.filter(item => {
      // 1. Filtro de Texto
      if (this.searchQuery) {
        const matchName = item.name.toLowerCase().includes(this.searchQuery);
        const matchPath = item.path.toLowerCase().includes(this.searchQuery);
        const matchAnim = item.animationNames.some(a => a.toLowerCase().includes(this.searchQuery));
        if (!matchName && !matchPath && !matchAnim) {
          return false;
        }
      }

      // 2. Filtro de Categoria
      switch (this.activeFilter) {
        case 'animated':
          return item.hasAnimations;
        case 'static':
          return !item.hasAnimations && item.inspected;
        case 'favorites':
          return item.favorite;
        case 'markedDelete':
          return item.markedDelete;
        case 'all':
        default:
          return true;
      }
    });
  }

  /**
   * Estatísticas globais do catálogo
   */
  getStats() {
    let totalBytes = 0;
    let animatedCount = 0;
    let staticCount = 0;
    let markedDeleteCount = 0;
    let selectedCount = 0;

    for (const item of this.items) {
      totalBytes += item.size;
      if (item.hasAnimations) animatedCount++;
      else if (item.inspected) staticCount++;
      if (item.markedDelete) markedDeleteCount++;
      if (item.selected) selectedCount++;
    }

    return {
      total: this.items.length,
      animatedCount,
      staticCount,
      uninspected: this.items.length - (animatedCount + staticCount),
      markedDeleteCount,
      selectedCount,
      totalBytes
    };
  }

  formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }
}
