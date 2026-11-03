/**
 * FBX FORGE · PONTO DE ENTRADA PRINCIPAL
 * O Arquiteto do Vazio · Regência das Almas e Modelos FBX
 */

import { FileStore } from './core/FileStore.js';
import { AssetCatalog } from './core/AssetCatalog.js';
import { Viewer3D } from './engine/Viewer3D.js';
import { ModelListUI } from './ui/ModelListUI.js';
import { AnimationControls } from './ui/AnimationControls.js';
import { ModalUI } from './ui/ModalUI.js';

class FBXForgeApp {
  constructor() {
    this.fileStore = new FileStore();
    this.catalog = new AssetCatalog();
    this.viewer = null;
    this.listUI = null;
    this.animControls = null;
    this.modal = null;

    this.activeCameraPreset = 'perspective';
  }

  async init() {
    // 1. Inicializa o Visualizador 3D (Three.js)
    const canvas = document.getElementById('canvas3d');
    this.viewer = new Viewer3D(canvas);

    // 2. Modais e Toasts
    this.modal = new ModalUI();

    // 3. Controles de Animação
    this.animControls = new AnimationControls({
      barElement: document.getElementById('animationBar'),
      selectElement: document.getElementById('animSelect'),
      btnPlay: document.getElementById('btnAnimPlay'),
      btnStop: document.getElementById('btnAnimStop'),
      scrubber: document.getElementById('animScrubber'),
      timeLabel: document.getElementById('animTimeLabel'),
      speedSelect: document.getElementById('speedSelect'),
      btnLoop: document.getElementById('btnLoop'),
      viewer: this.viewer
    });

    // 4. UI da Lista de Modelos (Barra Esquerda)
    this.listUI = new ModelListUI({
      container: document.getElementById('modelListContainer'),
      searchInput: document.getElementById('searchInput'),
      searchClearBtn: document.getElementById('searchClearBtn'),
      filterPills: document.querySelectorAll('.pill-btn'),
      bulkBar: document.getElementById('sidebarBulkBar'),
      catalog: this.catalog,
      onSelectModel: (item) => this.loadModelIntoViewer(item),
      onDeleteSingle: (item) => this.handleDeleteModel(item),
      onBatchDelete: (items) => this.handleBatchDelete(items)
    });

    // 5. Ligações dos Metadados do Modelo Carregado
    this.viewer.onModelLoaded = (metadata, animations) => {
      const activeItem = this.catalog.getSelectedItem();
      if (activeItem) {
        this.catalog.updateItemInspection(activeItem.id, {
          animations,
          meta: metadata
        });
        this._updateInspectorUI(activeItem, metadata, animations);
        this.animControls.updateForModel(animations);
        this._updateTelemetry();
        this.listUI.render();
      }
    };

    // 6. Conecta Eventos do Topo e Viewport
    this._bindHeaderActions();
    this._bindViewportHUD();
    this._bindInspectorActions();
    this._bindDragAndDrop();
    this._bindKeyboardShortcuts();

    // 7. Render Inicial do Catálogo
    this.catalog.subscribe((event, data) => {
      this._updateTelemetry();
    });

    this.listUI.render();
    this._updateTelemetry();

    // 8. Ancoragem Automática da Biblioteca Necro
    const btnNecroLibrary = document.getElementById('btnNecroLibrary');
    if (btnNecroLibrary) {
      setTimeout(() => btnNecroLibrary.click(), 300);
    }
  }

  // ================= AÇÕES DO CABEÇALHO =================

  _bindHeaderActions() {
    // Botão Biblioteca Necro (Carregamento Imediato dos 128 FBX do Servidor)
    const btnNecroLibrary = document.getElementById('btnNecroLibrary');
    if (btnNecroLibrary) {
      btnNecroLibrary.addEventListener('click', async () => {
        try {
          this.modal.showToast('A invocar Códice de 128 Modelos FBX...', 'gold');
          const res = await this.fileStore.loadFromManifest(
            '/apps/town-builder/assets/models/MANIFESTO_LORE_FBX.json',
            '/apps/town-builder/assets/models/'
          );
          this.catalog.setFiles(res.fileEntries);
          this.listUI.render();
          const dropzone = document.getElementById('dropzoneOverlay');
          if (dropzone) dropzone.style.display = 'none';
          const firstItem = this.catalog.getSelectedItem();
          if (firstItem) {
            this.loadModelIntoViewer(firstItem);
          }
          this.modal.showToast(`128 modelos FBX do Domínio Necro ancorados com sucesso!`, 'success');
        } catch (err) {
          console.error(err);
          this.modal.showToast(`Erro ao carregar biblioteca: ${err.message}`, 'blood');
        }
      });
    }

    // Botão Abrir Diretório (File System Access API)
    const btnOpenFolder = document.getElementById('btnOpenFolder');
    btnOpenFolder.addEventListener('click', async () => {
      try {
        if (this.fileStore.hasNativeDirectoryAccess()) {
          const res = await this.fileStore.openDirectoryPicker();
          if (res) {
            this._processLoadedFiles(res);
          }
        } else {
          // Fallback para input de pasta
          document.getElementById('inputFolderFallback').click();
        }
      } catch (err) {
        console.error('Erro ao abrir pasta:', err);
        this.modal.showToast(`Erro ao abrir pasta: ${err.message}`, 'blood');
      }
    });

    // Input Fallback de Diretório
    const inputFolderFallback = document.getElementById('inputFolderFallback');
    inputFolderFallback.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const res = this.fileStore.loadFromFilesList(e.target.files);
        this._processLoadedFiles(res);
      }
    });

    // Botão Carregar Arquivos Avulsos
    const btnLoadFiles = document.getElementById('btnLoadFiles');
    const inputFilesFallback = document.getElementById('inputFilesFallback');
    btnLoadFiles.addEventListener('click', () => {
      inputFilesFallback.click();
    });
    inputFilesFallback.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const res = this.fileStore.loadFromFilesList(e.target.files);
        this._processLoadedFiles(res);
      }
    });

    // Botão Associar Textura Complementar
    const btnAddTexture = document.getElementById('btnAddTexture');
    const inputTexture = document.getElementById('inputTexture');
    btnAddTexture.addEventListener('click', () => {
      inputTexture.click();
    });
    inputTexture.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        const texUrl = this.fileStore.setTextureFile(file);
        this.viewer.applyTexture(texUrl);
        this.modal.showToast(`Textura '${file.name}' aplicada com sucesso!`, 'success');
      }
    });

    // Botão Exportar Selecionados (ZIP)
    const btnExportZip = document.getElementById('btnExportZip');
    btnExportZip.addEventListener('click', () => this.exportSelectedAsZip());

    // Botão Rápido Isometria 2:1
    const btnQuickIso = document.getElementById('btnQuickIso');
    btnQuickIso.addEventListener('click', () => {
      this.viewer.setCameraPreset('isometric');
      this._updateActivePresetButton('btnCamIso');
      this.modal.showToast('Câmera alinhada à Isometria 2:1 do Necro', 'gold');
    });
  }

  _processLoadedFiles(res) {
    const fileEntries = [];
    if (this.fileStore.directoryHandle) {
      for (const [path, handle] of this.fileStore.fileHandles.entries()) {
        fileEntries.push({ path, size: 0 });
      }
    } else {
      for (const [path, file] of this.fileStore.fileBlobs.entries()) {
        fileEntries.push({ path, size: file.size });
      }
    }

    if (fileEntries.length === 0) {
      this.modal.showToast('Nenhum arquivo .fbx encontrado na pasta selecionada.', 'blood');
      return;
    }

    this.catalog.setFiles(fileEntries);
    this.listUI.render();

    // Esconde o overlay de dropzone
    const dropzone = document.getElementById('dropzoneOverlay');
    if (dropzone) {
      dropzone.style.display = 'none';
    }

    // Se houver textura na pasta, aplica
    if (this.fileStore.activeTextureURL) {
      this.viewer.applyTexture(this.fileStore.activeTextureURL);
    }

    // Carrega o primeiro modelo
    const firstItem = this.catalog.getSelectedItem();
    if (firstItem) {
      this.loadModelIntoViewer(firstItem);
    }

    this.modal.showToast(`${fileEntries.length} modelos FBX catalogados de '${res.folderName}'`, 'success');
  }

  // ================= VIEWPORT HUD =================

  _bindViewportHUD() {
    // 1. Presets de Câmera
    const camButtons = {
      btnCamPersp: 'perspective',
      btnCamIso: 'isometric',
      btnCamTop: 'top',
      btnCamFront: 'front',
      btnCamReset: 'reset'
    };

    for (const [btnId, preset] of Object.entries(camButtons)) {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener('click', () => {
          this.viewer.setCameraPreset(preset);
          this._updateActivePresetButton(btnId);
        });
      }
    }

    // 2. Modos de Exibição
    const btnClay = document.getElementById('btnClay');
    if (btnClay) {
      btnClay.addEventListener('click', () => {
        const isC = this.viewer.toggleClayMode();
        btnClay.classList.toggle('active', isC);
        this.modal.showToast(isC ? 'Modo Escultura Clay ativado' : 'Materiais originais restaurados', 'gold');
      });
    }

    const btnWireframe = document.getElementById('btnWireframe');
    if (btnWireframe) {
      btnWireframe.addEventListener('click', () => {
        const isW = this.viewer.toggleWireframe();
        btnWireframe.classList.toggle('active', isW);
      });
    }

    const btnBones = document.getElementById('btnBones');
    if (btnBones) {
      btnBones.addEventListener('click', () => {
        const isB = this.viewer.toggleSkeleton();
        btnBones.classList.toggle('active', isB);
      });
    }

    const btnBBox = document.getElementById('btnBBox');
    if (btnBBox) {
      btnBBox.addEventListener('click', () => {
        const isBox = this.viewer.toggleBoundingBox();
        btnBBox.classList.toggle('active', isBox);
      });
    }

    const btnGrid = document.getElementById('btnGrid');
    if (btnGrid) {
      btnGrid.addEventListener('click', () => {
        const isG = this.viewer.toggleGrid();
        btnGrid.classList.toggle('active', isG);
      });
    }

    // 3. Presets de Iluminação & Intensidade
    const lightSelect = document.getElementById('lightSelect');
    if (lightSelect) {
      lightSelect.addEventListener('change', (e) => {
        this.viewer.setLightingPreset(e.target.value);
        this.modal.showToast(`Iluminação: ${e.target.options[e.target.selectedIndex].text}`, 'gold');
      });
    }

    const lightIntensitySelect = document.getElementById('lightIntensitySelect');
    if (lightIntensitySelect) {
      lightIntensitySelect.addEventListener('change', (e) => {
        this.viewer.setLightIntensity(e.target.value);
        this.modal.showToast(`Intensidade da Luz ajustada para ${e.target.options[e.target.selectedIndex].text}`, 'gold');
      });
    }
  }

  _updateActivePresetButton(activeId) {
    const ids = ['btnCamPersp', 'btnCamIso', 'btnCamTop', 'btnCamFront'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', id === activeId);
    });
  }

  // ================= INSPECTOR ACTIONS =================

  _bindInspectorActions() {
    const btnInspectDelete = document.getElementById('btnInspectDelete');
    if (btnInspectDelete) {
      btnInspectDelete.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item) this.handleDeleteModel(item);
      });
    }

    const btnInspectDownload = document.getElementById('btnInspectDownload');
    if (btnInspectDownload) {
      btnInspectDownload.addEventListener('click', async () => {
        const item = this.catalog.getSelectedItem();
        if (item) {
          const fileObj = await this.fileStore.getFileObject(item.path);
          if (fileObj) {
            this._downloadBlob(fileObj, item.name);
          }
        }
      });
    }

    const btnInspectJSON = document.getElementById('btnInspectJSON');
    if (btnInspectJSON) {
      btnInspectJSON.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item) {
          const jsonReport = JSON.stringify({
            name: item.name,
            path: item.path,
            sizeBytes: item.size,
            hasAnimations: item.hasAnimations,
            animationsCount: item.animationsCount,
            animationNames: item.animationNames,
            meta: item.meta,
            favorite: item.favorite,
            tags: item.tags
          }, null, 2);

          this.modal.alert({
            title: `Metadados: ${item.name}`,
            content: `
              <p style="margin-bottom: 8px; color: var(--ash);">Estrutura de dados canônica para Godot e Engine Registry:</p>
              <pre style="background: #040508; border: 1px solid var(--borda-gotica); padding: 10px; border-radius: 4px; overflow-x: auto; color: var(--gold-bright); font-size: 0.72rem;">${jsonReport}</pre>
            `
          });
        }
      });
    }
  }

  // ================= CARREGAMENTO DE MODELO NO VIEWER =================

  async loadModelIntoViewer(item) {
    if (!item) return;

    try {
      this.modal.showToast(`A invocar modelo: ${item.name}...`, 'gold');
      const buffer = await this.fileStore.getFBXArrayBuffer(item.path);

      // Atualiza tamanho real caso não estivesse cacheado
      if (item.size === 0) {
        item.size = buffer.byteLength;
      }

      await this.viewer.loadFBXFromBuffer(buffer, item.name);
    } catch (err) {
      console.error('Falha ao renderizar modelo no Viewer3D:', err);
      this.modal.showToast(`Erro ao carregar '${item.name}': ${err.message}`, 'blood');
    }
  }

  _updateInspectorUI(item, meta, animations) {
    // 1. Título e Caminho
    document.getElementById('specFileName').textContent = item.name;
    document.getElementById('specFilePath').textContent = item.path;
    document.getElementById('specFileSize').textContent = this.catalog.formatBytes(item.size);

    // 2. Geometria e Dimensões
    if (meta) {
      document.getElementById('specVertices').textContent = meta.vertices.toLocaleString();
      document.getElementById('specTriangles').textContent = meta.triangles.toLocaleString();
      document.getElementById('specMeshes').textContent = meta.meshes;
      document.getElementById('specBones').textContent = meta.bones;
      document.getElementById('specDimX').textContent = `${meta.dimensions.x}m`;
      document.getElementById('specDimY').textContent = `${meta.dimensions.y}m`;
      document.getElementById('specDimZ').textContent = `${meta.dimensions.z}m`;
    }

    // 3. Tabela de Animações
    const animTableBody = document.getElementById('animTableBody');
    const animCountBadge = document.getElementById('specAnimCountBadge');

    if (!animations || animations.length === 0) {
      animCountBadge.textContent = '0 clipes';
      animCountBadge.className = 'badge-static';
      animTableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--ash); padding: 12px;">Nenhuma animação encontrada. Modelo estático.</td></tr>`;
      return;
    }

    animCountBadge.textContent = `${animations.length} clipes`;
    animCountBadge.className = 'badge-anim';
    animTableBody.innerHTML = '';

    animations.forEach((clip, index) => {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';

      const tdPlay = document.createElement('td');
      tdPlay.style.width = '24px';
      tdPlay.textContent = '▶️';
      tdPlay.title = 'Tocar este clipe';

      const tdName = document.createElement('td');
      tdName.textContent = clip.name || `Clip #${index + 1}`;
      tdName.style.fontWeight = '600';

      const tdDur = document.createElement('td');
      tdDur.textContent = `${clip.duration.toFixed(2)}s`;
      tdDur.style.textAlign = 'right';
      tdDur.style.color = 'var(--gold-bright)';

      tr.appendChild(tdPlay);
      tr.appendChild(tdName);
      tr.appendChild(tdDur);

      tr.addEventListener('click', () => {
        this.viewer.playAnimationIndex(index);
        this.animControls.select.value = index;
        this.animControls.updatePlayState(true);
      });

      animTableBody.appendChild(tr);
    });
  }

  _updateTelemetry() {
    const stats = this.catalog.getStats();
    document.getElementById('telemetryTotal').textContent = stats.total;
    document.getElementById('telemetryAnim').textContent = stats.animatedCount;
    document.getElementById('telemetryStatic').textContent = stats.staticCount;
    document.getElementById('telemetrySize').textContent = this.catalog.formatBytes(stats.totalBytes);
  }

  // ================= GESTÃO DE ARQUIVOS (EXCLUSÃO REAL NO DISCO) =================

  async handleDeleteModel(item) {
    const isNativeDisk = Boolean(this.fileStore.directoryHandle);
    const dangerPrompt = isNativeDisk
      ? `<p>Tem a certeza absoluta de que deseja <strong>DELETAR PERMANENTEMENTE</strong> o arquivo do seu disco rígido?</p>
         <p style="color: var(--blood-bright); margin-top: 8px; font-weight: bold;">⚠️ Caminho: ${item.path}</p>
         <p style="font-size: 0.75rem; color: var(--ash); margin-top: 6px;">Esta ação é irreversível.</p>`
      : `<p>Deseja remover <strong>${item.name}</strong> da lista da sessão?</p>`;

    const confirmed = await this.modal.confirm({
      title: isNativeDisk ? 'Excluir Arquivo do Disco' : 'Remover Modelo',
      message: dangerPrompt,
      confirmText: isNativeDisk ? 'Excluir do Disco' : 'Remover da Lista',
      isDanger: true
    });

    if (!confirmed) return;

    try {
      await this.fileStore.deleteFilePermanently(item.path);
      this.catalog.removeItem(item.id);
      this.listUI.render();

      const nextItem = this.catalog.getSelectedItem();
      if (nextItem) {
        this.loadModelIntoViewer(nextItem);
      } else {
        this.viewer.clearModel();
      }

      this.modal.showToast(`Arquivo '${item.name}' eliminado com sucesso.`, 'blood');
    } catch (err) {
      console.error('Falha ao excluir arquivo:', err);
      this.modal.showToast(`Falha ao excluir arquivo: ${err.message}`, 'blood');
    }
  }

  async handleBatchDelete(items) {
    if (items.length === 0) return;

    const isNativeDisk = Boolean(this.fileStore.directoryHandle);
    const confirmed = await this.modal.confirm({
      title: `Excluir em Massa (${items.length} itens)`,
      message: `
        <p>Tem a certeza de que deseja excluir <strong>${items.length}</strong> arquivos selecionados?</p>
        ${isNativeDisk ? '<p style="color: var(--blood-bright); margin-top: 6px;">Os arquivos serão apagados fisicamente do diretório do sistema!</p>' : ''}
      `,
      confirmText: 'Excluir Selecionados',
      isDanger: true
    });

    if (!confirmed) return;

    let deletedCount = 0;
    for (const item of items) {
      try {
        await this.fileStore.deleteFilePermanently(item.path);
        deletedCount++;
      } catch (err) {
        console.error(`Falha ao excluir ${item.path}:`, err);
      }
    }

    this.catalog.removeMultiple(items.map(i => i.id));
    this.listUI.render();

    const nextItem = this.catalog.getSelectedItem();
    if (nextItem) {
      this.loadModelIntoViewer(nextItem);
    } else {
      this.viewer.clearModel();
    }

    this.modal.showToast(`${deletedCount} arquivos foram expurgados com sucesso.`, 'blood');
  }

  // ================= EXPORTAÇÃO EM ZIP (JSZIP) =================

  async exportSelectedAsZip() {
    let itemsToExport = this.catalog.items.filter(i => i.selected);
    if (itemsToExport.length === 0) {
      // Se nenhum marcado, exporta todos os filtrados
      itemsToExport = this.catalog.getFilteredItems();
    }

    if (itemsToExport.length === 0) {
      this.modal.showToast('Nenhum modelo disponível para exportação.', 'blood');
      return;
    }

    if (typeof JSZip === 'undefined') {
      this.modal.showToast('Biblioteca JSZip não encontrada.', 'blood');
      return;
    }

    this.modal.showToast(`A preparar pacote ZIP com ${itemsToExport.length} modelos...`, 'gold');

    try {
      const zip = new JSZip();
      const folderAnim = zip.folder('animados');
      const folderStatic = zip.folder('estaticos');

      for (const item of itemsToExport) {
        const buffer = await this.fileStore.getFBXArrayBuffer(item.path);
        const targetFolder = item.hasAnimations ? folderAnim : folderStatic;
        targetFolder.file(item.name, buffer);
      }

      // Adiciona manifesto de catálogo em JSON para fácil integração no Godot
      const manifest = {
        gerado_em: new Date().toISOString(),
        total_modelos: itemsToExport.length,
        modelos: itemsToExport.map(i => ({
          nome: i.name,
          tamanho_bytes: i.size,
          possui_animacoes: i.hasAnimations,
          quantidade_animacoes: i.animationsCount,
          nomes_animacoes: i.animationNames,
          metadados: i.meta
        }))
      };
      zip.file('catalogo_modelos.json', JSON.stringify(manifest, null, 2));

      // Se houver textura activa, anexa também
      if (this.fileStore.textureBlobs.size > 0) {
        const texFolder = zip.folder('texturas');
        for (const [texName, texFile] of this.fileStore.textureBlobs.entries()) {
          const texBuf = await texFile.arrayBuffer();
          texFolder.file(texName, texBuf);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      this._downloadBlob(zipBlob, `fbx_organizados_${Date.now()}.zip`);
      this.modal.showToast('Exportação concluída com sucesso!', 'success');
    } catch (err) {
      console.error('Erro na exportação ZIP:', err);
      this.modal.showToast(`Erro ao exportar ZIP: ${err.message}`, 'blood');
    }
  }

  _downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ================= DRAG & DROP =================

  _bindDragAndDrop() {
    const dropzone = document.getElementById('dropzoneOverlay');

    const preventDefault = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((name) => {
      window.addEventListener(name, preventDefault, false);
    });

    window.addEventListener('dragover', () => {
      if (dropzone) dropzone.classList.add('drag-hover');
    });

    window.addEventListener('dragleave', (e) => {
      if (e.clientX <= 0 || e.clientY <= 0) {
        if (dropzone) dropzone.classList.remove('drag-hover');
      }
    });

    window.addEventListener('drop', (e) => {
      if (dropzone) dropzone.classList.remove('drag-hover');
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length > 0) {
        const res = this.fileStore.loadFromFilesList(dt.files);
        this._processLoadedFiles(res);
      }
    });
  }

  // ================= ATALHOS DE TECLADO =================

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Ignora atalhos se o utilizador estiver digitando no campo de busca
      if (document.activeElement === document.getElementById('searchInput')) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.viewer.togglePlayPause();
          this.animControls.updatePlayState(this.viewer.isPlaying);
          break;

        case 'ArrowDown':
          e.preventDefault();
          {
            const next = this.catalog.getNextItem();
            if (next) {
              this.catalog.selectItem(next.id);
              this.loadModelIntoViewer(next);
              this.listUI.render();
              this.listUI.scrollToActive();
            }
          }
          break;

        case 'ArrowUp':
          e.preventDefault();
          {
            const prev = this.catalog.getPrevItem();
            if (prev) {
              this.catalog.selectItem(prev.id);
              this.loadModelIntoViewer(prev);
              this.listUI.render();
              this.listUI.scrollToActive();
            }
          }
          break;

        case 'KeyC':
          {
            const isClay = this.viewer.toggleClayMode();
            const btnClay = document.getElementById('btnClay');
            if (btnClay) btnClay.classList.toggle('active', isClay);
            this.modal.showToast(isClay ? 'Modo Escultura Clay ativado' : 'Materiais originais restaurados', 'gold');
          }
          break;

        case 'KeyI':
          this.viewer.setCameraPreset('isometric');
          this._updateActivePresetButton('btnCamIso');
          this.modal.showToast('Câmera: Isometria 2:1', 'gold');
          break;

        case 'KeyW':
          {
            const isW = this.viewer.toggleWireframe();
            document.getElementById('btnWireframe').classList.toggle('active', isW);
          }
          break;

        case 'KeyB':
          {
            const isB = this.viewer.toggleSkeleton();
            document.getElementById('btnBones').classList.toggle('active', isB);
          }
          break;

        case 'KeyG':
          {
            const isG = this.viewer.toggleGrid();
            document.getElementById('btnGrid').classList.toggle('active', isG);
          }
          break;

        case 'Delete':
          {
            const item = this.catalog.getSelectedItem();
            if (item) this.handleDeleteModel(item);
          }
          break;
      }
    });
  }
}

// INICIALIZAÇÃO IMEDIATA
window.addEventListener('DOMContentLoaded', () => {
  const app = new FBXForgeApp();
  app.init().catch(err => console.error('Erro na inicialização de FBX Forge:', err));
  window.FBX_FORGE = app; // Exposição no escopo global para depuração
});
