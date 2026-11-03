/**
 * MODEL LIST UI · A LISTA DAS ALMAS
 * Gerencia a renderização e interação da barra lateral esquerda de modelos.
 */

export class ModelListUI {
  constructor({
    container,
    searchInput,
    searchClearBtn,
    filterPills,
    bulkBar,
    catalog,
    onSelectModel,
    onDeleteSingle,
    onBatchDelete
  }) {
    this.container = container;
    this.searchInput = searchInput;
    this.searchClearBtn = searchClearBtn;
    this.filterPills = filterPills;
    this.bulkBar = bulkBar;
    this.catalog = catalog;
    this.onSelectModel = onSelectModel;
    this.onDeleteSingle = onDeleteSingle;
    this.onBatchDelete = onBatchDelete;

    this._bindEvents();
  }

  _bindEvents() {
    // Busca por texto com debounce suave
    this.searchInput.addEventListener('input', (e) => {
      const val = e.target.value;
      if (val) {
        this.searchClearBtn.classList.add('visible');
      } else {
        this.searchClearBtn.classList.remove('visible');
      }
      this.catalog.setSearchQuery(val);
      this.render();
    });

    this.searchClearBtn.addEventListener('click', () => {
      this.searchInput.value = '';
      this.searchClearBtn.classList.remove('visible');
      this.catalog.setSearchQuery('');
      this.render();
    });

    // Pílulas de filtro
    this.filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        this.filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const filterType = pill.dataset.filter;
        this.catalog.setActiveFilter(filterType);
        this.render();
      });
    });

    // Ações em Massa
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
  }

  render() {
    const items = this.catalog.getFilteredItems();
    this.container.innerHTML = '';

    if (items.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.style.padding = '30px 10px';
      emptyDiv.style.textAlign = 'center';
      emptyDiv.style.color = 'var(--ash)';
      emptyDiv.style.fontSize = '0.75rem';
      emptyDiv.innerHTML = `
        <div style="font-size: 1.8rem; margin-bottom: 8px;">📭</div>
        Nenhum modelo FBX encontrado neste filtro.
      `;
      this.container.appendChild(emptyDiv);
      this._updateBulkBarState();
      return;
    }

    const query = this.catalog.searchQuery;

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = `model-card ${item.id === this.catalog.selectedId ? 'active' : ''} ${item.markedDelete ? 'marked-delete' : ''}`;
      card.dataset.id = item.id;

      // Checkbox
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'model-card-check';
      check.checked = item.selected;
      check.title = 'Selecionar para exportação ou ação em lote';
      check.addEventListener('click', (e) => {
        e.stopPropagation();
        this.catalog.toggleSelected(item.id);
        this._updateBulkBarState();
      });

      // Informações
      const info = document.createElement('div');
      info.className = 'model-card-info';

      const nameDiv = document.createElement('div');
      nameDiv.className = 'model-card-name';
      nameDiv.title = item.path;
      nameDiv.innerHTML = this._highlightMatch(item.name, query);

      const metaDiv = document.createElement('div');
      metaDiv.className = 'model-card-meta';

      const sizeSpan = document.createElement('span');
      sizeSpan.textContent = this.catalog.formatBytes(item.size);

      metaDiv.appendChild(sizeSpan);

      if (item.inspected) {
        if (item.hasAnimations) {
          const animBadge = document.createElement('span');
          animBadge.className = 'badge-anim';
          animBadge.textContent = `🎬 ${item.animationsCount} anim`;
          metaDiv.appendChild(animBadge);
        } else {
          const staticBadge = document.createElement('span');
          staticBadge.className = 'badge-static';
          staticBadge.textContent = '🧱 estático';
          metaDiv.appendChild(staticBadge);
        }
      }

      info.appendChild(nameDiv);
      info.appendChild(metaDiv);

      // Ações Rápidas (Favoritar, Deletar)
      const actions = document.createElement('div');
      actions.className = 'model-card-actions';

      // Botão Favorito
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

      // Botão Excluir/Remover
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

      actions.appendChild(btnFav);
      actions.appendChild(btnDel);

      card.appendChild(check);
      card.appendChild(info);
      card.appendChild(actions);

      // Clique no card seleciona e exibe no visualizador
      card.addEventListener('click', () => {
        this.catalog.selectItem(item.id);
        this._updateActiveCardClass(card);
        if (this.onSelectModel) {
          this.onSelectModel(item);
        }
      });

      this.container.appendChild(card);
    });

    this._updateBulkBarState();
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
