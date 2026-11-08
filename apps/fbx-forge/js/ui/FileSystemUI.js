/**
 * FileSystemUI.js · Sistema de Arquivos em Disco (Estilo Godot 4)
 * 
 * Fornece a exploração física e soberana dos assets em disco do Macbunto (/apps/<app_id>/assets/...)
 * com ingestão direta (Drag & Drop / Upload HTTP PUT), eliminação de FTP externo,
 * criação de pastas, renomeação e instanciação direta no Santuário 3D.
 */

export class FileSystemUI {
  constructor({
    container,
    projectSelect,
    catalog,
    modal,
    onSelectFile = null,
    onOpenFile = null,
    onInstantiateFile = null
  }) {
    this.container = container;
    this.projectSelect = projectSelect;
    this.catalog = catalog;
    this.modal = modal;
    this.onSelectFile = onSelectFile;
    this.onOpenFile = onOpenFile;
    this.onInstantiateFile = onInstantiateFile;

    this.currentProjectId = 'dungeon';
    this.currentFolder = 'assets';
    this.filesData = null;
    this.folderTree = {};
    this.expandedFolders = new Set(['assets', 'assets/packs', 'assets/packs/ato2_talho', 'assets/packs/ato2_talho/interiores']);
    this.selectedFilePath = null;
    this.searchQuery = '';

    this._eventListeners = [];

    this._init();
  }

  _init() {
    if (!this.container) return;
    this._buildSkeleton();
    this._bindEvents();
    this.syncFromProject(this.currentProjectId);
  }

  _addListener(element, event, handler) {
    if (!element) return;
    element.addEventListener(event, handler);
    this._eventListeners.push({ element, event, handler });
  }

  _buildSkeleton() {
    this.container.innerHTML = `
      <div class="bone-fs-wrapper" style="display: flex; flex-direction: column; height: 100%; width: 100%; background: #0c0d14; color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        
        <!-- BARRA SUPERIOR DO FILESYSTEM -->
        <div class="bone-fs-toolbar" style="display: flex; gap: 4px; padding: 6px; background: #131620; border-bottom: 1px solid #1e2436; align-items: center; flex-wrap: wrap;">
          <button id="btnFsRefresh" class="bone-icon-btn" title="Recarregar Arquivos do Disco (Macbunto)" style="font-size: 0.72rem; padding: 3px 6px;">
            🔄 Sincronizar
          </button>
          <button id="btnFsUpload" class="bone-icon-btn" title="Enviar Arquivos (.glb, .fbx, texturas)" style="font-size: 0.72rem; padding: 3px 6px; color: #38bdf8; border-color: rgba(56, 189, 248, 0.4);">
            ⬆️ Enviar Asset
          </button>
          <button id="btnFsNewFolder" class="bone-icon-btn" title="Criar Nova Pasta" style="font-size: 0.72rem; padding: 3px 6px; color: #fbbf24;">
            + Pasta
          </button>
          <input type="file" id="fsHiddenFileInput" multiple accept=".glb,.fbx,.gltf,.png,.jpg,.jpeg,.webp,.json" style="display:none;" />
          <span id="fsStatusLabel" style="margin-left: auto; font-size: 0.65rem; color: #94a3b8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Conectando...</span>
        </div>

        <!-- BARRA DE BUSCA E NAVEGAÇÃO -->
        <div style="padding: 6px; background: rgba(0,0,0,0.25); border-bottom: 1px solid #1e2436;">
          <input type="text" id="fsSearchInput" class="bone-search-input" placeholder="Filtrar arquivos em disco..." style="width: 100%; font-size: 0.68rem; padding: 4px 6px; height: 26px; border-radius: 3px; background: #080a10; border: 1px solid #222634; color: #f8fafc;" />
        </div>

        <!-- ÁREA DA ÁRVORE DE ARQUIVOS COM SUPORTE A DRAG & DROP -->
        <div id="fsTreeScrollArea" class="bone-fs-tree-scroll" style="flex: 1; overflow-y: auto; overflow-x: hidden; padding: 4px; position: relative;">
          <div id="fsTreeContent" style="display: flex; flex-direction: column; gap: 2px;">
            <div style="padding: 16px; text-align: center; color: #64748b; font-size: 0.7rem;">
              Lendo arquivos de /apps/${this.currentProjectId}/...
            </div>
          </div>

          <!-- DROPZONE OVERLAY EM TEMPO REAL -->
          <div id="fsDropOverlay" style="display: none; position: absolute; inset: 0; background: rgba(14, 165, 233, 0.22); border: 2px dashed #38bdf8; border-radius: 4px; justify-content: center; align-items: center; z-index: 50; pointer-events: none;">
            <div style="background: #0b0f19; padding: 12px 18px; border-radius: 6px; border: 1px solid #38bdf8; text-align: center; box-shadow: 0 4px 20px rgba(0,0,0,0.8);">
              <span style="font-size: 1.8rem;">📥</span>
              <div style="font-weight: bold; color: #38bdf8; font-size: 0.78rem; margin-top: 4px;">SOLTAR ARQUIVOS PARA UPLOAD</div>
              <div style="font-size: 0.65rem; color: #94a3b8;">Gravação atômica no Macbunto em /${this.currentFolder}/</div>
            </div>
          </div>
        </div>

        <!-- RODAPÉ DE AÇÕES DO ARQUIVO SELECIONADO -->
        <div id="fsFileActionFooter" style="padding: 6px; background: #090b12; border-top: 1px solid #1e2436; display: flex; flex-direction: column; gap: 4px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span id="fsSelectedName" style="font-size: 0.66rem; color: #38bdf8; font-weight: bold; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 220px;">Nenhum arquivo selecionado</span>
            <span id="fsSelectedSize" style="font-size: 0.6rem; color: #64748b;">-</span>
          </div>
          <div style="display: flex; gap: 4px;">
            <button id="btnFsOpen" class="bone-icon-btn" style="flex: 1; font-size: 0.65rem; padding: 3px; color: #fbbf24; border-color: rgba(251, 191, 36, 0.4);" disabled>
              👁️ Abrir Solo
            </button>
            <button id="btnFsInstantiate" class="bone-icon-btn" style="flex: 1; font-size: 0.65rem; padding: 3px; color: #4ade80; border-color: rgba(74, 222, 128, 0.4);" disabled>
              ➕ Instanciar
            </button>
            <button id="btnFsDelete" class="bone-icon-btn" style="font-size: 0.65rem; padding: 3px 6px; color: #ef4444;" disabled title="Excluir arquivo do disco">
              🗑️
            </button>
          </div>
        </div>

      </div>
    `;
  }

  _bindEvents() {
    const btnFsRefresh = this.container.querySelector('#btnFsRefresh');
    const btnFsUpload = this.container.querySelector('#btnFsUpload');
    const btnFsNewFolder = this.container.querySelector('#btnFsNewFolder');
    const fsHiddenFileInput = this.container.querySelector('#fsHiddenFileInput');
    const fsSearchInput = this.container.querySelector('#fsSearchInput');
    const fsTreeScrollArea = this.container.querySelector('#fsTreeScrollArea');
    const fsDropOverlay = this.container.querySelector('#fsDropOverlay');
    const btnFsOpen = this.container.querySelector('#btnFsOpen');
    const btnFsInstantiate = this.container.querySelector('#btnFsInstantiate');
    const btnFsDelete = this.container.querySelector('#btnFsDelete');

    this._addListener(btnFsRefresh, 'click', () => {
      this.syncFromProject(this.currentProjectId, true);
    });

    this._addListener(btnFsUpload, 'click', () => {
      if (fsHiddenFileInput) fsHiddenFileInput.click();
    });

    this._addListener(fsHiddenFileInput, 'change', (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        this.handleUploadFiles(files, this.currentFolder);
      }
      e.target.value = '';
    });

    this._addListener(btnFsNewFolder, 'click', () => {
      this.promptCreateFolder();
    });

    this._addListener(fsSearchInput, 'input', (e) => {
      this.searchQuery = (e.target.value || '').trim().toLowerCase();
      this.render();
    });

    // Drag & Drop no painel do FileSystem
    let dragCounter = 0;
    this._addListener(fsTreeScrollArea, 'dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      if (fsDropOverlay) fsDropOverlay.style.display = 'flex';
    });

    this._addListener(fsTreeScrollArea, 'dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    this._addListener(fsTreeScrollArea, 'dragleave', (e) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        if (fsDropOverlay) fsDropOverlay.style.display = 'none';
      }
    });

    this._addListener(fsTreeScrollArea, 'drop', (e) => {
      e.preventDefault();
      dragCounter = 0;
      if (fsDropOverlay) fsDropOverlay.style.display = 'none';
      const files = Array.from(e.dataTransfer.files || []);
      if (files.length > 0) {
        this.handleUploadFiles(files, this.currentFolder);
      }
    });

    this._addListener(btnFsOpen, 'click', () => {
      if (!this.selectedFilePath) return;
      const fileObj = this._findFileByPath(this.selectedFilePath);
      if (fileObj && typeof this.onOpenFile === 'function') {
        this.onOpenFile(fileObj);
      }
    });

    this._addListener(btnFsInstantiate, 'click', () => {
      if (!this.selectedFilePath) return;
      const fileObj = this._findFileByPath(this.selectedFilePath);
      if (fileObj && typeof this.onInstantiateFile === 'function') {
        this.onInstantiateFile(fileObj);
      }
    });

    this._addListener(btnFsDelete, 'click', () => {
      if (!this.selectedFilePath) return;
      this.handleDeleteFile(this.selectedFilePath);
    });
  }

  async syncFromProject(projectId, showToast = false) {
    this.currentProjectId = projectId || 'dungeon';
    const fsStatusLabel = this.container.querySelector('#fsStatusLabel');
    if (fsStatusLabel) fsStatusLabel.textContent = `Sincronizando ${this.currentProjectId}...`;

    try {
      const response = await fetch(`/apps/${this.currentProjectId}/_arquivos`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ao ler arquivos`);
      }
      const data = await response.json();
      this.filesData = data;

      if (fsStatusLabel) {
        const total = data.total_arquivos || data.itens?.length || 0;
        fsStatusLabel.textContent = `${total} ficheiros em disco`;
      }

      this._buildFolderTree(data.itens || []);
      this.render();

      if (showToast && this.modal) {
        this.modal.showToast(`FileSystem: ${data.itens?.length || 0} arquivos carregados de ${this.currentProjectId}`, 'gold');
      }
    } catch (err) {
      console.warn(`[FileSystemUI] Falha ao carregar do endpoint /apps/${this.currentProjectId}/_arquivos:`, err);
      // Fallback gracioso para dados locais do catálogo
      this._buildFallbackFromCatalog();
      if (fsStatusLabel) fsStatusLabel.textContent = `Catálogo Local (${this.currentProjectId})`;
    }
  }

  _buildFallbackFromCatalog() {
    const items = this.catalog?.items || [];
    const simulatedItens = items.map(item => {
      const relPath = item.path || `assets/packs/ato2_talho/interiores/${item.name || item.id}.glb`;
      const fileName = relPath.split('/').pop();
      const ext = fileName.includes('.') ? ('.' + fileName.split('.').pop()) : '.glb';
      return {
        nome: fileName,
        caminho: relPath.replace(/^\.\//, ''),
        pasta: false,
        tamanho: item.rawFileSize || 102400,
        ext: ext,
        modificado_em: new Date().toISOString()
      };
    });

    this.filesData = {
      id: this.currentProjectId,
      itens: simulatedItens,
      total_arquivos: simulatedItens.length
    };
    this._buildFolderTree(simulatedItens);
    this.render();
  }

  _buildFolderTree(itens) {
    const root = {
      name: 'Raiz',
      path: '',
      isFolder: true,
      children: new Map(),
      files: []
    };

    for (const item of itens) {
      if (item.pasta) continue;

      const parts = item.caminho.split('/');
      const fileName = parts.pop();
      let current = root;

      let currentPath = '';
      for (const part of parts) {
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        if (!current.children.has(part)) {
          current.children.set(part, {
            name: part,
            path: currentPath,
            isFolder: true,
            children: new Map(),
            files: []
          });
        }
        current = current.children.get(part);
      }

      current.files.push({
        ...item,
        name: fileName,
        fullPath: item.caminho
      });
    }

    this.folderTree = root;
  }

  render() {
    if (!this.container) return;
    const content = this.container.querySelector('#fsTreeContent');
    if (!content) return;

    if (!this.folderTree || (!this.folderTree.children?.size && !this.folderTree.files?.length)) {
      content.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #64748b; font-size: 0.7rem;">
          Nenhum arquivo encontrado em /apps/${this.currentProjectId}/assets/.
        </div>
      `;
      return;
    }

    content.innerHTML = '';
    this._renderFolderNode(this.folderTree, content, 0);
  }

  _renderFolderNode(folderNode, parentEl, depth = 0) {
    // Renderiza sub-pastas
    const sortedSubfolders = Array.from(folderNode.children.values()).sort((a, b) => a.name.localeCompare(b.name));

    for (const subfolder of sortedSubfolders) {
      const isExpanded = this.expandedFolders.has(subfolder.path);
      const isCurrentFolder = (this.currentFolder === subfolder.path);

      const folderRow = document.createElement('div');
      folderRow.className = `bone-fs-folder-row ${isCurrentFolder ? 'active' : ''}`;
      folderRow.style.cssText = `
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 3px 6px;
        padding-left: ${depth * 14 + 6}px;
        cursor: pointer;
        border-radius: 3px;
        font-size: 0.68rem;
        color: ${isCurrentFolder ? '#fbbf24' : '#cbd5e1'};
        background: ${isCurrentFolder ? 'rgba(251, 191, 36, 0.1)' : 'transparent'};
        user-select: none;
      `;

      folderRow.innerHTML = `
        <span style="font-size: 0.6rem; color: #64748b; width: 12px; display: inline-block;">${isExpanded ? '▼' : '▶'}</span>
        <span style="font-size: 0.85rem;">📁</span>
        <strong style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${subfolder.name}</strong>
        <span style="margin-left: auto; font-size: 0.58rem; color: #64748b;">${subfolder.files.length}</span>
      `;

      folderRow.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isExpanded) {
          this.expandedFolders.delete(subfolder.path);
        } else {
          this.expandedFolders.add(subfolder.path);
        }
        this.currentFolder = subfolder.path;
        this.render();
      });

      // Suporte a soltar arquivos direto nesta pasta
      folderRow.addEventListener('dragover', (e) => {
        e.preventDefault();
        folderRow.style.background = 'rgba(56, 189, 248, 0.25)';
      });
      folderRow.addEventListener('dragleave', () => {
        folderRow.style.background = isCurrentFolder ? 'rgba(251, 191, 36, 0.1)' : 'transparent';
      });
      folderRow.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        folderRow.style.background = isCurrentFolder ? 'rgba(251, 191, 36, 0.1)' : 'transparent';
        const files = Array.from(e.dataTransfer.files || []);
        if (files.length > 0) {
          this.handleUploadFiles(files, subfolder.path);
        }
      });

      parentEl.appendChild(folderRow);

      if (isExpanded) {
        const subContainer = document.createElement('div');
        this._renderFolderNode(subfolder, subContainer, depth + 1);
        parentEl.appendChild(subContainer);
      }
    }

    // Renderiza arquivos da pasta atual
    const sortedFiles = [...folderNode.files].sort((a, b) => a.name.localeCompare(b.name));

    for (const file of sortedFiles) {
      if (this.searchQuery && !file.name.toLowerCase().includes(this.searchQuery)) {
        continue;
      }

      const isSelected = (this.selectedFilePath === file.fullPath);
      const ext = (file.ext || '').toLowerCase();
      let icon = '📄';
      let iconColor = '#94a3b8';

      if (ext === '.glb') {
        icon = '⚡';
        iconColor = '#fbbf24';
      } else if (ext === '.fbx') {
        icon = '📦';
        iconColor = '#38bdf8';
      } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
        icon = '🖼️';
        iconColor = '#a855f7';
      } else if (ext === '.json') {
        icon = '⚙️';
        iconColor = '#4ade80';
      }

      const fileRow = document.createElement('div');
      fileRow.className = `bone-fs-file-row ${isSelected ? 'selected' : ''}`;
      fileRow.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 6px;
        padding-left: ${depth * 14 + 20}px;
        cursor: pointer;
        border-radius: 3px;
        font-size: 0.68rem;
        color: ${isSelected ? '#38bdf8' : '#e2e8f0'};
        background: ${isSelected ? 'rgba(56, 189, 248, 0.15)' : 'transparent'};
        border-left: ${isSelected ? '2px solid #38bdf8' : '2px solid transparent'};
      `;

      const sizeStr = file.tamanho ? `${(file.tamanho / 1024).toFixed(0)} KB` : '';

      fileRow.innerHTML = `
        <span style="font-size: 0.75rem; color: ${iconColor};">${icon}</span>
        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;" title="${file.fullPath}">${file.name}</span>
        <span style="font-size: 0.58rem; color: #64748b;">${sizeStr}</span>
      `;

      fileRow.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectFile(file);
      });

      fileRow.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        this.selectFile(file);
        if (typeof this.onOpenFile === 'function') {
          this.onOpenFile(file);
        }
      });

      parentEl.appendChild(fileRow);
    }
  }

  selectFile(file) {
    this.selectedFilePath = file.fullPath;
    const fsSelectedName = this.container.querySelector('#fsSelectedName');
    const fsSelectedSize = this.container.querySelector('#fsSelectedSize');
    const btnFsOpen = this.container.querySelector('#btnFsOpen');
    const btnFsInstantiate = this.container.querySelector('#btnFsInstantiate');
    const btnFsDelete = this.container.querySelector('#btnFsDelete');

    if (fsSelectedName) fsSelectedName.textContent = file.name;
    if (fsSelectedSize) fsSelectedSize.textContent = file.tamanho ? `${(file.tamanho / 1024).toFixed(1)} KB` : '-';

    const is3d = ['.glb', '.fbx', '.gltf'].includes((file.ext || '').toLowerCase());
    if (btnFsOpen) btnFsOpen.disabled = !is3d;
    if (btnFsInstantiate) btnFsInstantiate.disabled = !is3d;
    if (btnFsDelete) btnFsDelete.disabled = false;

    this.render();

    if (typeof this.onSelectFile === 'function') {
      this.onSelectFile(file);
    }
  }

  async handleUploadFiles(files, targetFolder) {
    if (!files || files.length === 0) return;
    const folder = targetFolder || this.currentFolder || 'assets';
    const fsStatusLabel = this.container.querySelector('#fsStatusLabel');

    if (this.modal) {
      this.modal.showToast(`Iniciando envio de ${files.length} arquivo(s) para /${folder}...`, 'gold');
    }

    let successCount = 0;
    for (const file of files) {
      const targetSubPath = `/${folder}/${file.name}`.replace(/\/+/g, '/');
      const url = `/apps/${this.currentProjectId}${targetSubPath}`;

      if (fsStatusLabel) fsStatusLabel.textContent = `Gravando ${file.name}...`;

      try {
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type || 'application/octet-stream'
          },
          body: file
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        successCount++;
      } catch (err) {
        console.error(`[FileSystemUI] Erro ao gravar ${file.name}:`, err);
        if (this.modal) {
          this.modal.showToast(`Erro ao gravar ${file.name}: ${err.message}`, 'error');
        }
      }
    }

    if (successCount > 0) {
      if (this.modal) {
        this.modal.showToast(`✨ ${successCount} arquivo(s) gravados com sucesso em ${this.currentProjectId}!`, 'success');
      }
      await this.syncFromProject(this.currentProjectId, false);
    }
  }

  async promptCreateFolder() {
    const folderName = prompt('Nome da nova pasta em /' + this.currentFolder + ':', 'nova_pasta');
    if (!folderName) return;

    const cleanName = folderName.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    const targetPath = `/${this.currentFolder}/${cleanName}/.keep`.replace(/\/+/g, '/');
    const url = `/apps/${this.currentProjectId}${targetPath}`;

    try {
      const response = await fetch(url, {
        method: 'PUT',
        body: new Blob([''], { type: 'text/plain' })
      });
      if (response.ok) {
        if (this.modal) this.modal.showToast(`Pasta criada: ${cleanName}`, 'success');
        this.expandedFolders.add(`${this.currentFolder}/${cleanName}`.replace(/^\//, ''));
        await this.syncFromProject(this.currentProjectId);
      }
    } catch (err) {
      if (this.modal) this.modal.showToast(`Erro ao criar pasta: ${err.message}`, 'error');
    }
  }

  async handleDeleteFile(filePath) {
    if (!confirm(`Tem certeza que deseja excluir "${filePath}" do disco do Macbunto?`)) {
      return;
    }

    // Envia PUT com marcador ou DELETE
    const targetUrl = `/apps/${this.currentProjectId}/${filePath}`.replace(/\/+/g, '/');
    try {
      const res = await fetch(targetUrl, { method: 'DELETE' });
      if (res.ok) {
        if (this.modal) this.modal.showToast(`Arquivo excluído: ${filePath}`, 'gold');
        this.selectedFilePath = null;
        await this.syncFromProject(this.currentProjectId);
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      if (this.modal) this.modal.showToast(`Falha ao excluir arquivo: ${err.message}`, 'error');
    }
  }

  _findFileByPath(filePath) {
    if (!this.filesData || !Array.isArray(this.filesData.itens)) return null;
    return this.filesData.itens.find(f => f.caminho === filePath || f.caminho === filePath.replace(/^\//, ''));
  }

  destroy() {
    for (const { element, event, handler } of this._eventListeners) {
      if (element) {
        element.removeEventListener(event, handler);
      }
    }
    this._eventListeners = [];
    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}
