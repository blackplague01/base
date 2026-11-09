/**
 * FBX & GLB FORGE · PONTO DE ENTRADA PRINCIPAL
 * O Arquiteto do Vazio · Regência dos Assets e Dissecador de Cenários 3D
 */

import { FileStore } from './core/FileStore.js?v=2.4.5';
import { AssetCatalog } from './core/AssetCatalog.js?v=2.4.5';
import { FootprintValidator } from './core/FootprintValidator.js?v=2.4.5';
import { ProjectGovernanceManager } from './core/ProjectGovernance.js?v=2.4.5';
import { MapSerializer } from './core/MapSerializer.js?v=2.6.0_surgical_modes';
import { Viewer3D } from './engine/Viewer3D.js?v=2.6.0_surgical_modes';
import { DioramaComposer } from './engine/DioramaComposer.js?v=2.4.5';
import { ProceduralActGenerator, BORDER_MODES, ACT_ARCHETYPES } from './engine/ProceduralActGenerator.js?v=2.4.5';
import { ModelListUI } from './ui/ModelListUI.js?v=2.4.5';
import { AnimationControls } from './ui/AnimationControls.js?v=2.4.5';
import { SceneTreeUI } from './ui/SceneTreeUI.js?v=2.4.5';
import { ModalUI } from './ui/ModalUI.js?v=2.4.5';
import { LightLayersUI } from './ui/LightLayersUI.js?v=2.4.5';
import { FileSystemUI } from './ui/FileSystemUI.js?v=2.5.0';
import { SceneDockUI } from './ui/SceneDockUI.js?v=2.5.2_player_col';
import { ProjectPreferencesUI } from './ui/ProjectPreferencesUI.js?v=2.5.0';
import { SplashScreenUI } from './ui/SplashScreenUI.js?v=2.5.0';

class FBXForgeApp {
  constructor() {
    this.fileStore = new FileStore();
    this.catalog = new AssetCatalog();
    this.projectGovernance = new ProjectGovernanceManager();
    this.dioramaComposer = new DioramaComposer();
    this.viewer = null;
    this.listUI = null;
    this.animControls = null;
    this.sceneTreeUI = null;
    this.lightLayersUI = null;
    this.sceneDockUI = null;
    this.fileSystemUI = null;
    this.projectPreferencesUI = null;
    this.splashScreenUI = null;
    this.activeDockTab = 'scene';
    this.modal = null;

    this.activeCameraPreset = 'perspective';
    this.lastForgedName = 'large_oak_tree_002_lod0001.glb';
    this.forgedHistory = ['large_oak_tree_002_lod0001.glb'];
    this._orchestrateRunId = 0;
    this._hasUnsavedMapChanges = false;
    this._pendingDeletedItems = [];
  }

  async init() {
    // 1. Inicializa o Visualizador 3D (Three.js)
    const canvas = document.getElementById('canvas3d');
    this.viewer = new Viewer3D(canvas);

    // 2. Modais e Toasts
    this.modal = new ModalUI();

    // 2.1 Preferências do Projeto & Engine (Estilo Godot Project Settings & Blender Preferences)
    this.projectPreferencesUI = new ProjectPreferencesUI({
      governance: this.projectGovernance,
      viewer: this.viewer,
      onSave: (projDesc) => {
        this._updateTelemetry();
        this._updateHeaderProjectPill();
        this.modal.showToast(`⚙️ Preferências salvas para [${projDesc.nome}]`, 'gold');
        this.logScanner(`Configurações de Engine gravadas: Target [${projDesc.engine_governance.engine_alvo}], Grid [${projDesc.engine_governance.grid_isometrica.tile_dimensao_m.join('x')}m]`, 'log-cyan');
      }
    });

    // 2.2 Splash Screen & Project Manager Launcher (Estilo Godot Project Manager & Blender Splash)
    this.splashScreenUI = new SplashScreenUI({
      governance: this.projectGovernance,
      onSelectProject: async (projectId) => {
        await this.handleSwitchProject(projectId);
      }
    });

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

    // 4. UI da Lista de Modelos (Barra Esquerda · ARQUIVO DE ALMAS)
    this.listUI = new ModelListUI({
      container: document.getElementById('modelListContainer'),
      searchInput: document.getElementById('searchInput'),
      searchClearBtn: document.getElementById('searchClearBtn'),
      filterPills: document.querySelectorAll('.pill-btn'),
      bulkBar: document.getElementById('sidebarBulkBar'),
      catalog: this.catalog,
      modal: this.modal,
      onSelectModel: (item) => {
        if (this.orchestratorViewMode === 'act_scene' && this.viewer.currentModel && (this.viewer.currentModel.userData?.isMasterScene || (this.viewer.currentModel.name || '').startsWith('MasterScene_'))) {
          const matchingNode = this.viewer.currentModel.children.find(
            ch => ch.userData?.modelId === item.modelId || ch.name === item.name || ch.name === item.modelId
          );
          if (matchingNode) {
            this.viewer.selectNode(matchingNode);
            const nodeMeta = this.viewer._extractMetadata(matchingNode);
            this._updateInspectorUI(item, nodeMeta, []);
            this.modal.showToast(`🎯 Bone focado na Cena: ${item.name}`, 'gold');
            return;
          }
        }
        this.loadModelIntoViewer(item);
      },
      onDeleteSingle: (item) => this.handleDeleteModel(item),
      onBatchDelete: (items) => this.handleBatchDelete(items),
      onReplaceGeometry: (item, file) => {
        if (file) {
          this.executeReplaceGeometry(item, file);
        } else {
          this.triggerReplaceGeometry(item);
        }
      },
      onSaveManifest: () => this.saveManifestJson(true),
      onActChange: async (actVal) => {
        const game = this.catalog.currentGame || 'necro';
        if (this.projectGovernance.currentProjectId !== game) {
          this.projectGovernance.selectProject(game);
        }
        let targetSceneId = null;
        if (game === 'dungeon') {
          targetSceneId = 'estrato_1_cripta';
        } else if (actVal === 'ATO_II' || actVal === 'ato_2') {
          targetSceneId = 'ato_2_talho';
        } else if (actVal === 'LEGIAO' || actVal === 'legiao') {
          targetSceneId = 'legiao_soberana';
        } else {
          targetSceneId = 'ato_1_floresta';
        }
        this.projectGovernance.selectScene(targetSceneId);
        if (this.orchestratorViewMode === 'act_scene') {
          await this.handleOrchestrateActScene();
        }
      }
    });

    // 5. UI da Árvore de Peças do Cenário (CÓDEX DA CRIAÇÃO · Dissecador 3D)
    this.sceneTreeUI = new SceneTreeUI({
      container: document.getElementById('sceneTreeContainer'),
      searchInput: document.getElementById('sceneSearchInput'),
      selectedNodeInfo: document.getElementById('selectedNodeInfo'),
      btnDeleteSelected: document.getElementById('btnDeleteSelectedNode'),
      btnExportPrunedGLB: document.getElementById('btnExportPrunedGLB'),
      btnIsolateSelected: document.getElementById('btnIsolateSelectedNode'),
      btnExportIsolatedGLB: document.getElementById('btnExportIsolatedGLB'),
      viewer: this.viewer,
      modal: this.modal,
      fileStore: this.fileStore,
      onAssetForged: (finalName, blob) => this._onAssetForged(finalName, blob)
    });

    // 5.5 Gestor de Camadas e Nós de Iluminação (Estilo Godot 4)
    this.lightLayersUI = new LightLayersUI({
      viewer: this.viewer,
      catalog: this.catalog,
      modal: this.modal
    });

    // 5.6 Painel de Cena & Árvore de Nós (Godot Scene Dock no Painel Esquerdo)
    this.sceneDockUI = new SceneDockUI({
      container: document.getElementById('dockSceneContainer'),
      viewer: this.viewer,
      catalog: this.catalog,
      projectGovernance: this.projectGovernance,
      getViewMode: () => this.orchestratorViewMode,
      lightLayersUI: this.lightLayersUI,
      sceneTreeUI: this.sceneTreeUI,
      listUI: this.listUI,
      modal: this.modal,
      onNodeSelected: (nodeId, type, nodeData) => {
        if ((type === 'mesh' || type === 'object' || type === 'group') && nodeData) {
          this.viewer.selectNode(nodeData);
        } else if (type === 'player_hero' || type.startsWith('player_')) {
          if (typeof this.viewer.selectPlayerHero === 'function') {
            this.viewer.selectPlayerHero(type);
          }
        }
      },
      onNodeDoubleClicked: (nodeData, catalogItem) => {
        if (catalogItem) {
          const nodeMeta = this.viewer._extractMetadata(nodeData);
          this._updateInspectorUI(catalogItem, nodeMeta, []);
        }
      }
    });

    // 5.7 FileSystem Dock (Explorador Físico de Disco & Upload Direto no Macbunto)
    this.fileSystemUI = new FileSystemUI({
      container: document.getElementById('dockFileSystemContainer'),
      projectSelect: document.getElementById('selectProjectClient'),
      catalog: this.catalog,
      modal: this.modal,
      onSelectFile: (fileInfo) => {
        this.logScanner(`📁 Arquivo selecionado no FileSystem: ${fileInfo.caminho}`, 'log-cyan');
      },
      onOpenFile: (fileInfo) => {
        this._loadPhysicalFileIntoViewer(fileInfo);
      },
      onInstantiateFile: (fileInfo) => {
        this._instantiatePhysicalFileIntoScene(fileInfo);
      }
    });

    // 5.8 Alternância de Abas do Dock Esquerdo (Scene vs FileSystem vs Catálogo)
    this._bindLeftDockTabs();

    // 6. Ligações dos Metadados do Modelo Carregado
    this.viewer.onModelLoaded = (metadata, animations) => {
      const activeItem = this.catalog.getSelectedItem();
      if (activeItem) {
        this.catalog.updateItemInspection(activeItem.id, {
          animations,
          meta: metadata
        });
        this._updateInspectorUI(activeItem, metadata, animations);
        this.animControls.updateForModel(animations);
        if (this.sceneTreeUI.clearLayerSelection) {
          this.sceneTreeUI.clearLayerSelection();
        }
        this.sceneTreeUI.render();
        if (this.sceneDockUI) {
          this.sceneDockUI.render();
        }
        if (this.lightLayersUI) {
          this.lightLayersUI.setActiveItem(activeItem);
        }
        this._updateTelemetry();
        this.listUI.render();

        const lightSelect = document.getElementById('lightSelect');
        if (lightSelect && this.viewer.activeLightingPreset) {
          lightSelect.value = this.viewer.activeLightingPreset;
        }
      }
    };

    // 6.5 Sincronização Bi-direcional do Nó Selecionado no Palco 3D -> Painéis Laterais
    const existingOnNodeSelected = this.viewer.onNodeSelected;
    this.viewer.onNodeSelected = (node) => {
      if (typeof existingOnNodeSelected === 'function') {
        existingOnNodeSelected(node);
      }
      this._syncTransformInputs(node);
      if (this.sceneDockUI && node) {
        this.sceneDockUI.syncSelectionFrom3D(node);
      }
      if (node) {
        const nodeName = node.name || 'Malha Sem Nome';
        const vertCount = (node.geometry && node.geometry.attributes && node.geometry.attributes.position) ? node.geometry.attributes.position.count : 0;
        this.logScanner(`🎯 Peça 3D selecionada no palco: "${nodeName}" (${vertCount.toLocaleString()} vértices)`, 'log-cyan');

        // Feedback visual bi-direcional: destaca o Bone no painel esquerdo e carrega ficha no Inspetor direito
        const rawBase = (node.userData?.modelId || nodeName).replace(/\.[^/.]+$/, '').replace(/_\d+$/, '').toLowerCase();
        const catalogItem = this.catalog.items.find(
          i => (i.modelId || '').toLowerCase() === rawBase ||
               (i.name || '').toLowerCase() === nodeName.toLowerCase() ||
               i.id === nodeName
        );
        if (catalogItem) {
          this.catalog.selectItem(catalogItem.id);
          if (this.listUI) {
            this.listUI.render();
            this.listUI.scrollToActive();
          }
          const nodeMeta = this.viewer._extractMetadata(node);
          this._updateInspectorUI(catalogItem, nodeMeta, []);
          const colLayer = this.projectGovernance.resolveCollisionLayer(catalogItem);
          this.logScanner(`🦴 Bone Sincronizado: [${catalogItem.modelId}] · Footprint: ${catalogItem.footprint} · Layer Godot: [${colLayer.layerId}] ${colLayer.layerName}`, 'log-gold');
        }
      }
    };

    // 7. Conecta Eventos e Abas
    this._bindHeaderActions();
    this._bindViewportHUD();
    this._bindInspectorActions();
    this._bindAnimationInfusion();
    this._bindInspectorTabs();
    this._bindLoreTabActions();
    this._bindPipelineScanner();
    this._bindDragAndDrop();
    this._bindKeyboardShortcuts();
    this._bindBoneStudioControls();

    // 8. Carregamento Inicial do Manifesto Canônico do Void
    this.catalog.subscribe((event, data) => {
      this._updateTelemetry();
      this._syncBoneOutliner();
    });

    // Purificação de resíduos obsoletos de sessões legadas no armazenamento local
    try {
      const saved = localStorage.getItem('fbx_forge_custom_assets');
      if (saved && (
        saved.includes('kaykit') || 
        saved.includes('arch_gate') || 
        saved.includes('assets/models') ||
        saved.includes('arvore_floresta_03') ||
        saved.includes('arvore_floresta_05') ||
        saved.includes('arvore_floresta_07') ||
        saved.includes('arvore_floresta_09')
      )) {
        localStorage.removeItem('fbx_forge_custom_assets');
        console.log('[FBX Forge] Cache obsoleto de sessão purificado com sucesso (árvores redundantes e resíduos eliminados).');
      }
    } catch (e) {}

    // 8.1 Carregamento do Pipeline & Feedback na Splash Screen
    this.splashScreenUI?.updatePipelineProgress(25, 'Carregando Manifesto Canônico do Domínio Void...');
    await this.catalog.loadVoidDomainPreset();
    if (this.catalog.canonicalManifest) {
      this.projectGovernance.syncFromManifest(this.catalog.canonicalManifest);
    }
    this.splashScreenUI?.updatePipelineProgress(65, 'Indexando Bones Canônicos & Metadados de Engine...');

    // 9. Processamento de Modelo Solicitado via URL (Dissecador de Ficheiros do Hub)
    const urlParams = new URLSearchParams(window.location.search);
    const targetModel = urlParams.get('model') || urlParams.get('asset') || urlParams.get('path');
    const sourceApp = urlParams.get('app') || 'town-builder';

    // Splash Screen Launcher: se não há modelo específico na URL e não está configurado para pular
    const skipSplash = localStorage.getItem('bone_skip_splash') === 'true';
    if (!targetModel && !skipSplash && this.splashScreenUI) {
      this.splashScreenUI.open();
    }

    let itemToLoad = null;

    if (targetModel) {
      const targetBase = targetModel.split('/').pop().toLowerCase();
      const targetNormalizado = targetModel.replace(/^\/+/, '').toLowerCase();

      // Procura primeiro correspondência no catálogo já populado pelo manifesto
      itemToLoad = this.catalog.items.find(i => {
        const idLower = (i.id || '').toLowerCase();
        const nameLower = (i.name || '').toLowerCase();
        const pathLower = (i.path || '').replace(/^\/+/, '').toLowerCase();
        return idLower === targetNormalizado ||
               nameLower === targetBase ||
               pathLower.endsWith(targetNormalizado) ||
               targetNormalizado.endsWith(pathLower) ||
               (i.canonicalPath && i.canonicalPath.toLowerCase().endsWith(targetBase));
      });

      if (itemToLoad) {
        itemToLoad.selected = true;
        this.catalog.selectItem(itemToLoad.id);
        const biomaInfo = itemToLoad.biome ? ` (${itemToLoad.biome} · ${itemToLoad.act || 'Ato Geral'})` : '';
        this.modal.showToast(`🛡️ Mapeado no Manifesto Canônico: ${itemToLoad.name}${biomaInfo}`, 'gold');
      } else {
        // Asset do pack não mapeado explicitamente: indexa dinamicamente para auditoria
        const nomeArquivo = targetModel.split('/').pop();
        const ext = '.' + nomeArquivo.split('.').pop().toLowerCase();
        const idDinamico = 'audit_' + nomeArquivo.replace(/[^a-zA-Z0-9_-]/g, '_');

        let urlCompleta = targetModel;
        if (!urlCompleta.startsWith('http://') && !urlCompleta.startsWith('https://') && !urlCompleta.startsWith('/')) {
          urlCompleta = `/apps/${sourceApp}/${targetModel}`;
        }

        const ehGLB = ext === '.glb' || ext === '.gltf';

        itemToLoad = {
          id: idDinamico,
          name: nomeArquivo,
          path: urlCompleta,
          format: ehGLB ? 'glb' : 'fbx',
          category: targetModel.includes('natureza') ? 'natureza' : (targetModel.includes('vias') ? 'vias' : 'infra'),
          biome: targetModel.includes('floresta') ? 'Floresta Primordial' : 'Pack de Assets',
          act: targetModel.includes('ato1') ? 'ato_i' : 'ato_desconhecido',
          actLabel: targetModel.includes('ato1') ? '🌲 Ato I' : '📦 Pack',
          papel: nomeArquivo.replace(/\.[^/.]+$/, '').replace(/_/g, ' '),
          tipo: ehGLB ? 'Malha Estática GLB' : 'Malha / Rig FBX',
          lore: `Asset auditado via Dissecador de Ficheiros (/apps/${sourceApp}/${targetModel}). Espelhando representação exata da aplicação.`,
          tags: ['auditoria', 'dissecador', ext.slice(1)],
          selected: true,
          canonico: false,
          size: 0
        };

        this.catalog.items.unshift(itemToLoad);
        this.catalog.selectItem(itemToLoad.id);
        this.modal.showToast(`🔍 Auditoria Direta de Asset: ${nomeArquivo} contra o Manifesto`, 'info');
      }
    }

    this.listUI.render();
    this._updateTelemetry();
    this._updateHeaderProjectPill();
    this._syncBoneOutliner();
    this.splashScreenUI?.updatePipelineProgress(100, 'Pipeline Concluído. Workspace Pronto.');

    if (!itemToLoad) {
      itemToLoad = this.catalog.items.find(i => i.modelId === 'dr_plague') || this.catalog.getSelectedItem() || this.catalog.items[0];
    }

    if (itemToLoad) {
      this.catalog.selectItem(itemToLoad.id);
      this.loadModelIntoViewer(itemToLoad);
      this.listUI.scrollToActive();
    }
  }

  // ================= BONE STUDIO WORKSPACE CONTROLS =================

  _bindBoneStudioControls() {
    // 0. Redimensionamento Drag & Toggles de Painéis (Esquerda/Direita) e Seleção de Projeto
    this._setupPanelResizersAndToggles();

    // 1. Acordeões Sanfonados estilo Blender Properties
    document.querySelectorAll('.bone-accordion-header').forEach(header => {
      header.addEventListener('click', () => {
        const sec = header.closest('.bone-accordion-section');
        if (sec) {
          sec.classList.toggle('open');
        }
      });
    });

    // 2. Abas Superiores do BONE (Assets, Shading, Pipeline, Lore Metadata)
    const boneNavTabs = document.querySelectorAll('.bone-nav-tab');
    boneNavTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        boneNavTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const targetTab = tab.dataset.tab;
        if (targetTab === 'tabSceneTree') {
          this._filterInspectorSections('dissector');
          this.sceneTreeUI.render();
          this._syncPropIconActive('tabSceneTree');
        } else if (targetTab === 'tabLore') {
          this._filterInspectorSections('lore');
          this._syncPropIconActive('tabLore');
        } else if (targetTab === 'tabSpecs') {
          this._filterInspectorSections('specs');
          this._syncPropIconActive('tabSpecs');
        }
      });
    });

    // 3. Barra Vertical de Ícones estilo Blender Properties (COLUNA DIREITA COM TOGGLE EXCLUSIVO)
    const propIconBtns = document.querySelectorAll('.bone-prop-icon-btn');
    propIconBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        propIconBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const tab = btn.dataset.tab;
        if (tab === 'tabSpecs') {
          this._filterInspectorSections('specs');
          this.modal.showToast('📐 Painel de Transform & Dimensões Técnicas', 'gold');
        } else if (tab === 'tabSceneTree') {
          this._filterInspectorSections('dissector');
          if (this.sceneTreeUI) this.sceneTreeUI.render();
          this.modal.showToast('🌲 Peça Selecionada & Ações 3D', 'gold');
        } else if (tab === 'tabLore') {
          this._filterInspectorSections('lore');
          this.modal.showToast('🏷️ Temas, Biomas, Conquistas, Custos & Loot', 'gold');
        } else if (btn.id === 'btnPropAnims') {
          this._filterInspectorSections('anims');
          const animBar = document.getElementById('animationBar');
          if (animBar) {
            const isHidden = animBar.style.display === 'none';
            animBar.style.display = isHidden ? 'flex' : 'none';
            this.modal.showToast(isHidden ? '🎬 Timeline de Animação aberta' : 'Timeline recolhida', 'gold');
          }
        } else if (btn.id === 'btnPropTextures') {
          this._filterInspectorSections('textures');
          this.modal.showToast('🎨 Materiais & Texturas focados', 'gold');
        } else if (btn.id === 'btnPropLighting') {
          const presets = ['default', 'warm_sunset', 'high_noon', 'night_moon', 'studio'];
          const current = this.viewer.activeLightingPreset || 'default';
          const nextIdx = (presets.indexOf(current) + 1) % presets.length;
          const next = presets[nextIdx];
          this.viewer.setLightingPreset(next);
          this.modal.showToast(`💡 Iluminação alterada: ${next.replace('_', ' ').toUpperCase()}`, 'gold');
        }
      });
    });

    // Filtro inicial do Inspetor: Ficha & Dimensões
    this._filterInspectorSections('specs');

    // 4. Ferramentas do Header da Viewport (Seleção, Translação X/Y/Z, Rotação, Escala, Duplicação)
    const toolBtns = document.querySelectorAll('.bone-tool-btn');
    toolBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const toolMode = btn.dataset.tool;

        if (toolMode === 'duplicate') {
          this.handleDuplicatePiece();
          return;
        }

        toolBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (toolMode === 'translate' || toolMode === 'rotate' || toolMode === 'scale') {
          // Comuta automaticamente para o Modo Edição
          const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
          if (modeSel && modeSel.value !== 'edit') {
            modeSel.value = 'edit';
            this.viewer.setWorkMode('edit');
          }
          this.viewer.setTransformMode(toolMode);
          const labels = { translate: '✥ Translação nos Eixos X, Y e Z', rotate: '↻ Rotação nos Eixos', scale: '⤢ Escala' };
          this.modal.showToast(`Gizmo 3D: ${labels[toolMode]} Ativo`, 'gold');
        } else if (toolMode === 'select') {
          const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
          if (modeSel) {
            modeSel.value = 'object';
            this.viewer.setWorkMode('object');
          }
          this.modal.showToast('Modo de Seleção Pura Ativo', 'gold');
        }
      });
    });

    // 5. Seletor de Modo de Trabalho (Objeto, Edição, Colisores, Shaders FX, Ambiência, Otimizador, Ancoragem)
    const modeSelect = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
    if (modeSelect) {
      modeSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        this.viewer.setWorkMode(val);
        this._renderSurgicalModeHud(val);

        if (val === 'edit') {
          this._activateToolButton('btnToolTranslate');
          this.viewer.setTransformMode('translate');
          this.modal.showToast('🛠️ Modo Edição Ativo: Gizmo 3D nos eixos X, Y e Z habilitado!', 'gold');
          this.logScanner('Modo Edição ativado: manipulação de translação/rotação habilitada.', 'log-cyan');
        
      // Vincula cliques diretos na barra de ferramentas Gizmo 3D (Select, Translate, Rotate, Scale, Duplicate)
      const bindToolBtn = (id, mode) => {
        const btn = document.getElementById(id);
        if (btn) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this._activateToolButton(id);
            if (mode === 'select') {
              const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
              if (modeSel) {
                modeSel.value = 'object';
                this.viewer.setWorkMode('object');
              }
            } else if (mode === 'duplicate') {
              this.handleDuplicatePiece();
            } else {
              const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
              if (modeSel && modeSel.value !== 'edit') {
                modeSel.value = 'edit';
                this.viewer.setWorkMode('edit');
              }
              this.viewer.setTransformMode(mode);
            }
          });
        }
      };
      bindToolBtn('btnToolSelect', 'select');
      bindToolBtn('btnToolTranslate', 'translate');
      bindToolBtn('btnToolRotate', 'rotate');
      bindToolBtn('btnToolScale', 'scale');
      bindToolBtn('btnToolDuplicate', 'duplicate');
      document.getElementById('btnToolUndo')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleUndo();
      });
      document.getElementById('btnToolRedo')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleRedo();
      });
} else if (val === 'collider') {
          document.getElementById('btnColliders')?.classList.add('active');
          this.modal.showToast('🛡️ Modo Colisores Ativo: Volumes Físicos Godot 4 (CollisionShape3D) gerados!', 'success');
          this.logScanner('🛡️ Modo Colisores ativado: cascas físicas verdes geradas para a cena ativa.', 'log-success');
        } else if (val === 'shader_fx') {
          document.getElementById('btnShaderFX')?.classList.add('active');
          this.modal.showToast('🔮 Modo Shaders & FX Ativo: Oráculo Three.js TSL / GLSL pronto!', 'gold');
          this.logScanner('🔮 Modo Shaders & FX ativado: selecione um preset visceral na barra superior do palco.', 'log-gold');
        } else if (val === 'ambience') {
          this.modal.showToast('🕯️ Modo Ambiência & Pós-FX Ativo: Calibração de Cripta e Bloom!', 'gold');
          this.logScanner('🕯️ Modo Ambiência ativado: controle de névoa abissal, lua de sangue e film grain.', 'log-cyan');
        } else if (val === 'optimizer') {
          this.modal.showToast('⚡ Modo Otimizador Web Mobile Ativo: Auditoria de Draw Calls e Malhas!', 'gold');
          this.logScanner('⚡ Modo Otimizador ativado: análise de performance 60 FPS Mobile iniciada.', 'log-gold');
        } else if (val === 'socket') {
          this.modal.showToast('🎭 Modo Ancoragem: Esqueleto revelado para acoplar armas/machados a ossos!', 'gold');
          this.logScanner('Modo Ancoragem ativado: hierarquia de ossos revelada.', 'log-gold');
        } else {
          this._activateToolButton('btnToolSelect');
          this.modal.showToast('📦 Modo Objeto: Inspeção e Ficha Técnica.', 'gold');
          this.logScanner('Modo Objeto ativado.', 'log-system');
        }
      });
    }

    // 5.5 Sincronização dos Inputs de Coordenadas Numéricas 3D (X, Y, Z)
    const inputX = document.getElementById('inputCoordX');
    const inputY = document.getElementById('inputCoordY');
    const inputZ = document.getElementById('inputCoordZ');
    const btnResetCoords = document.getElementById('btnResetCoords');

    const markStagedMapChange = () => {
      if (this.orchestratorViewMode === 'act_scene' || this.viewer.currentModel?.userData?.isMasterScene) {
        this._hasUnsavedMapChanges = true;
      }
    };

    const onCoordInput = () => {
      if (this.viewer.selectedNode) {
        this.viewer.setNodePosition(
          parseFloat(inputX.value) || 0,
          parseFloat(inputY.value) || 0,
          parseFloat(inputZ.value) || 0
        );
        markStagedMapChange();
      }
    };

    if (inputX) inputX.addEventListener('input', onCoordInput);
    if (inputY) inputY.addEventListener('input', onCoordInput);
    if (inputZ) inputZ.addEventListener('input', onCoordInput);

    if (btnResetCoords) {
      btnResetCoords.addEventListener('click', () => {
        if (this.viewer.selectedNode) {
          this.viewer.setNodePosition(0, 0, 0);
          this._syncTransformInputs(this.viewer.selectedNode);
          this.modal.showToast('Coordenadas zeradas na origem local.', 'gold');
          markStagedMapChange();
        }
      });
    }

    // Ouve transformações do Gizmo 3D (estagiadas no cliente até clicar em Consagrar Cápsula ou Salvar Mapa)
    this.viewer.onTransformChange = (node) => {
      if (node && (node.userData?.isPlayerHero || node === this.viewer.playerHeroGroup)) {
        const pCfg = this.sceneDockUI ? this.sceneDockUI._getPlayerConfig() : (this.viewer.currentModel?.userData?.playerConfig || {});
        pCfg.position = [
          Number(node.position.x.toFixed(2)),
          Number(node.position.y.toFixed(2)),
          Number(node.position.z.toFixed(2))
        ];
        const inX = document.getElementById('inspPlayerPosX');
        const inY = document.getElementById('inspPlayerPosY');
        const inZ = document.getElementById('inspPlayerPosZ');
        if (inX) inX.value = pCfg.position[0];
        if (inY) inY.value = pCfg.position[1];
        if (inZ) inZ.value = pCfg.position[2];
      }
      this._syncTransformInputs(node);
      if (this.sceneDockUI && node) {
        this.sceneDockUI.syncSelectionFrom3D(node);
      }
      markStagedMapChange();
    };

    // Ouve deleções, duplicações, colagens e undo/redo na Cena Master (estagiadas até Consagrar Cápsula)
    const prevOnSceneModified = this.viewer.onSceneModified;
    this.viewer.onSceneModified = (meta) => {
      if (typeof prevOnSceneModified === 'function') {
        prevOnSceneModified(meta);
      }
      this._syncBoneOutliner();
      markStagedMapChange();
    };

    // 6. Botão Pipeline no Header: Alterna Console
    const btnHeaderPipeline = document.getElementById('btnHeaderPipeline');
    if (btnHeaderPipeline) {
      btnHeaderPipeline.addEventListener('click', () => {
        const dock = document.getElementById('boneScannerDock');
        if (dock) dock.classList.toggle('collapsed');
      });
    }

    // 7. Viewport Shading estilo Blender
    const btnShadingMaterial = document.getElementById('btnShadingMaterial');
    const btnShadingRendered = document.getElementById('btnShadingRendered');
    const btnClay = document.getElementById('btnClay');
    const btnWireframe = document.getElementById('btnWireframe');
    const shadingButtons = [btnShadingMaterial, btnShadingRendered, btnClay, btnWireframe].filter(Boolean);

    const setActiveShading = (activeBtn) => {
      shadingButtons.forEach(b => b.classList.remove('active'));
      if (activeBtn) activeBtn.classList.add('active');
    };

    if (btnShadingMaterial) {
      btnShadingMaterial.addEventListener('click', () => {
        if (this.viewer.isClay) this.viewer.toggleClayMode();
        if (this.viewer.isWireframe) this.viewer.toggleWireframe();
        setActiveShading(btnShadingMaterial);
        this.modal.showToast('Shading: Texturas e Materiais Ativos', 'gold');
      });
    }

    if (btnShadingRendered) {
      btnShadingRendered.addEventListener('click', () => {
        if (this.viewer.isClay) this.viewer.toggleClayMode();
        this.viewer.setLightingPreset('high_noon');
        setActiveShading(btnShadingRendered);
        this.modal.showToast('Shading: Rendered (Iluminação Dramática)', 'gold');
      });
    }

    if (btnClay) {
      btnClay.addEventListener('click', () => {
        const isClay = this.viewer.toggleClayMode();
        if (isClay) {
          setActiveShading(btnClay);
          this.modal.showToast('Shading: Argila Sólida (Clay)', 'gold');
        } else {
          setActiveShading(btnShadingMaterial);
        }
      });
    }

    if (btnWireframe) {
      btnWireframe.addEventListener('click', () => {
        const isW = this.viewer.toggleWireframe();
        if (isW) {
          setActiveShading(btnWireframe);
          this.modal.showToast('Shading: Malha em Arame (Wireframe)', 'gold');
        } else {
          setActiveShading(btnShadingMaterial);
        }
      });
    }

    // 8. Dock do Pipeline Scanner
    const btnToggleScanner = document.getElementById('btnTogglePipelineScanner');
    const btnScanMinimize = document.getElementById('btnScanMinimize');
    const dock = document.getElementById('boneScannerDock');
    const toggleDock = () => {
      if (dock) dock.classList.toggle('collapsed');
    };
    if (btnToggleScanner) btnToggleScanner.addEventListener('click', toggleDock);
    if (btnScanMinimize) btnScanMinimize.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleDock();
    });

    const btnScanClear = document.getElementById('btnScanClear');
    if (btnScanClear) {
      btnScanClear.addEventListener('click', (e) => {
        e.stopPropagation();
        const body = document.getElementById('pipelineScannerBody');
        if (body) body.innerHTML = '';
      });
    }

    // 9. Rodapé Status Bar
    const btnFooterTimeline = document.getElementById('btnFooterTimeline');
    const animBar = document.getElementById('animationBar');
    if (btnFooterTimeline && animBar) {
      btnFooterTimeline.addEventListener('click', () => {
        const isHidden = animBar.style.display === 'none';
        animBar.style.display = isHidden ? 'flex' : 'none';
        btnFooterTimeline.style.color = isHidden ? 'var(--bone-gold-bright)' : '#94a3b8';
      });
    }

    const btnFooterConsole = document.getElementById('btnFooterConsole');
    if (btnFooterConsole && dock) {
      btnFooterConsole.addEventListener('click', () => {
        dock.classList.toggle('collapsed');
        btnFooterConsole.style.color = dock.classList.contains('collapsed') ? '#94a3b8' : 'var(--bone-gold-bright)';
      });
    }

    // 10. Botão Restaurar Visibilidade do Outliner
    const btnRestoreAllVis = document.getElementById('btnRestoreAllVis');
    if (btnRestoreAllVis) {
      btnRestoreAllVis.addEventListener('click', () => {
        if (this.viewer && this.viewer.currentModel) {
          this.viewer.currentModel.traverse(n => {
            if (n.isMesh) n.visible = true;
          });
          if (this.sceneTreeUI) this.sceneTreeUI.render();
          this.modal.showToast('Visibilidade de todas as sub-malhas restaurada', 'success');
        }
      });
    }

    // 11. Menus Dropdown da Viewport: View, Select, Object (Estilo Blender)
    const setupDropdown = (btnId, dropdownId) => {
      const btn = document.getElementById(btnId);
      const dropdown = document.getElementById(dropdownId);
      if (!btn || !dropdown) return;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.contains('open');
        document.querySelectorAll('.bone-menu-dropdown').forEach(d => d.classList.remove('open'));
        document.querySelectorAll('.bone-menu-item').forEach(m => m.classList.remove('active'));
        if (!isOpen) {
          dropdown.classList.add('open');
          btn.classList.add('active');
        }
      });
    };

    setupDropdown('menuViewBtn', 'dropdownView');
    setupDropdown('menuSelectBtn', 'dropdownSelect');
    setupDropdown('menuObjectBtn', 'dropdownObject');

    window.addEventListener('click', () => {
      document.querySelectorAll('.bone-menu-dropdown').forEach(d => d.classList.remove('open'));
      document.querySelectorAll('.bone-menu-item').forEach(m => m.classList.remove('active'));
    });

    // Ações do Menu View
    document.getElementById('menuItemCamIso')?.addEventListener('click', () => {
      this.viewer.setCameraPreset('isometric');
      this._updateActivePresetButton('btnCamIso');
      this.modal.showToast('Câmera: Isometria 2:1 Fixada', 'gold');
    });
    document.getElementById('menuItemCamPersp')?.addEventListener('click', () => {
      this.viewer.setCameraPreset('perspective');
      this._updateActivePresetButton('btnCamPersp');
      this.modal.showToast('Câmera: Perspectiva Livre 3D', 'gold');
    });
    document.getElementById('menuItemCamTop')?.addEventListener('click', () => {
      this.viewer.setCameraPreset('top');
      this._updateActivePresetButton('btnCamTop');
      this.modal.showToast('Câmera: Vista Superior (Top)', 'gold');
    });
    document.getElementById('menuItemCamFront')?.addEventListener('click', () => {
      this.viewer.setCameraPreset('front');
      this._updateActivePresetButton('btnCamFront');
      this.modal.showToast('Câmera: Vista Frontal (Frente)', 'gold');
    });
    document.getElementById('menuItemCamReset')?.addEventListener('click', () => {
      this.viewer.setCameraPreset('reset');
      this.modal.showToast('Enquadramento da Câmera Resetado', 'gold');
    });
    document.getElementById('menuItemGrid')?.addEventListener('click', () => {
      const isG = this.viewer.toggleGrid();
      document.getElementById('btnGrid')?.classList.toggle('active', isG);
      this.modal.showToast(`Grade Rúnica: ${isG ? 'Ativa' : 'Oculta'}`, 'gold');
    });
    document.getElementById('menuItemBBox')?.addEventListener('click', () => {
      const isBox = this.viewer.toggleBoundingBox();
      document.getElementById('btnBBox')?.classList.toggle('active', isBox);
      this.modal.showToast(`Bounding Box: ${isBox ? 'Ativa' : 'Oculta'}`, 'gold');
    });
    document.getElementById('menuItemBones')?.addEventListener('click', () => {
      const isB = this.viewer.toggleSkeleton();
      document.getElementById('btnBones')?.classList.toggle('active', isB);
      this.modal.showToast(`Esqueleto (Bones): ${isB ? 'Ativo' : 'Oculto'}`, 'gold');
    });

    // Ações do Menu Select
    document.getElementById('menuItemSelectAllPieces')?.addEventListener('click', () => {
      if (this.viewer && this.viewer.currentModel) {
        this.viewer.selectNode(this.viewer.currentModel);
        this.modal.showToast('Todas as peças do modelo selecionadas', 'gold');
      }
    });
    document.getElementById('menuItemDeselectPiece')?.addEventListener('click', () => {
      this.viewer.deselectNode();
      this.modal.showToast('Seleção limpa', 'gold');
    });
    document.getElementById('menuItemSelectNext')?.addEventListener('click', () => {
      if (!this.viewer || !this.viewer.currentModel) return;
      const meshes = [];
      this.viewer.currentModel.traverse(n => { if (n.isMesh) meshes.push(n); });
      if (meshes.length > 0) {
        const currIdx = meshes.indexOf(this.viewer.selectedNode);
        const nextNode = meshes[(currIdx + 1) % meshes.length];
        this.viewer.selectNode(nextNode);
      }
    });
    document.getElementById('menuItemSelectAllFiles')?.addEventListener('click', () => {
      this.catalog.selectAllVisible(true);
      this.listUI.render();
      this.modal.showToast('Todos os arquivos do catálogo selecionados', 'gold');
    });
    document.getElementById('menuItemInvertSelectFiles')?.addEventListener('click', () => {
      this.catalog.invertSelection();
      this.listUI.render();
      this.modal.showToast('Seleção de arquivos invertida', 'gold');
    });

    // Ações do Menu Object
    document.getElementById('menuItemUndo')?.addEventListener('click', () => {
      this.handleUndo();
    });
    document.getElementById('menuItemRedo')?.addEventListener('click', () => {
      this.handleRedo();
    });
    document.getElementById('menuItemCopyPiece')?.addEventListener('click', () => {
      this.handleCopyPiece();
    });
    document.getElementById('menuItemPastePiece')?.addEventListener('click', () => {
      this.handlePastePiece();
    });
    document.getElementById('menuItemCutPiece')?.addEventListener('click', () => {
      this.handleCutPiece();
    });
    document.getElementById('menuItemDuplicatePiece')?.addEventListener('click', () => {
      this.handleDuplicatePiece();
    });
    document.getElementById('menuItemIsolatePiece')?.addEventListener('click', () => {
      this.sceneTreeUI.handleToggleIsolate();
    });
    document.getElementById('menuItemRestoreAll')?.addEventListener('click', () => {
      this.viewer.restoreIsolation();
      if (this.viewer.currentModel) {
        this.viewer.currentModel.traverse(n => { if (n.isMesh) n.visible = true; });
      }
      this.sceneTreeUI.render();
      this.modal.showToast('Visibilidade da cena restaurada', 'success');
    });
    document.getElementById('menuItemDeletePiece')?.addEventListener('click', () => {
      this.sceneTreeUI.handleDeleteSelectedNode();
    });
    document.getElementById('menuItemExportPiece')?.addEventListener('click', () => {
      if (this.viewer.selectedNode) {
        this.sceneTreeUI.handleExportIsolatedGLB(this.viewer.selectedNode);
      } else {
        this.modal.showToast('Selecione uma peça antes de exportar', 'blood');
      }
    });
    document.getElementById('menuItemExportPruned')?.addEventListener('click', () => {
      this.sceneTreeUI.handleExportPrunedGLB();
    });
    document.getElementById('menuItemSaveComposition')?.addEventListener('click', () => {
      this.handleSaveCompositionToCurrent();
    });
    document.getElementById('menuItemQuickConsecrate')?.addEventListener('click', () => {
      this.handleConsagrarCapsula();
    });
  }

  _filterInspectorSections(category) {
    const allSections = {
      secTransform: ['specs', 'anims'],
      secMeshGeometry: ['specs', 'textures'],
      secCollision: ['specs'],
      secLore: ['lore'],
      secCustos: ['lore'],
      secLoot: ['lore'],
      secDissector: ['dissector', 'textures'],
      secSceneTree: ['dissector', 'textures', 'specs'],
      secActions: ['specs', 'lore', 'dissector', 'anims', 'textures']
    };

    for (const [secId, allowedCategories] of Object.entries(allSections)) {
      const sec = document.getElementById(secId);
      if (sec) {
        const isMatch = allowedCategories.includes(category);
        sec.style.display = isMatch ? 'block' : 'none';
        if (isMatch) {
          sec.classList.add('open');
        }
      }
    }

    const propContent = document.querySelector('.bone-properties-content');
    if (propContent) propContent.scrollTop = 0;
  }

  _syncPropIconActive(targetTab) {
    document.querySelectorAll('.bone-prop-icon-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === targetTab);
    });
  }

  // ================= DOCK DUAL: SCENE vs FILESYSTEM vs CATÁLOGO =================

  _bindLeftDockTabs() {
    const tabScene = document.getElementById('btnDockTabScene');
    const tabFs = document.getElementById('btnDockTabFileSystem');
    const tabCat = document.getElementById('btnDockTabCatalog');

    const dockScene = document.getElementById('dockSceneContainer');
    const dockFs = document.getElementById('dockFileSystemContainer');
    const dockCat = document.getElementById('dockCatalogContainer');

    const setDockTab = (dockName) => {
      this.activeDockTab = dockName;

      [tabScene, tabFs, tabCat].forEach(t => {
        if (!t) return;
        const isActive = (t.dataset.dock === dockName);
        t.classList.toggle('active', isActive);
        if (isActive) {
          t.style.background = '#131620';
          t.style.borderColor = '#334155';
          t.style.borderBottomColor = 'transparent';
          t.style.color = (dockName === 'scene') ? '#fbbf24' : (dockName === 'filesystem' ? '#38bdf8' : '#4ade80');
        } else {
          t.style.background = 'transparent';
          t.style.borderColor = 'transparent';
          t.style.color = '#94a3b8';
        }
      });

      if (dockScene) dockScene.style.display = (dockName === 'scene') ? 'flex' : 'none';
      if (dockFs) dockFs.style.display = (dockName === 'filesystem') ? 'flex' : 'none';
      if (dockCat) dockCat.style.display = (dockName === 'catalog') ? 'flex' : 'none';

      if (dockName === 'scene' && this.sceneDockUI) {
        this.sceneDockUI.render();
      } else if (dockName === 'filesystem' && this.fileSystemUI) {
        this.fileSystemUI.render();
      } else if (dockName === 'catalog' && this.listUI) {
        this.listUI.render();
      }
    };

    if (tabScene) tabScene.addEventListener('click', () => setDockTab('scene'));
    if (tabFs) tabFs.addEventListener('click', () => setDockTab('filesystem'));
    if (tabCat) tabCat.addEventListener('click', () => setDockTab('catalog'));
  }

  _loadPhysicalFileIntoViewer(fileInfo) {
    if (!fileInfo) return;
    const cleanPath = fileInfo.caminho.replace(/^\//, '');
    const modelId = fileInfo.nome.replace(/\.[^/.]+$/, '');
    const isMonster = modelId.includes('monstro') || modelId.includes('tier') || modelId.includes('infectado') || modelId.includes('mordecai') || modelId.includes('ceifador') || modelId.includes('guardiao') || modelId.includes('cria');
    let existingItem = this.catalog.items.find(i => (i.path || '').endsWith(fileInfo.nome) || i.modelId === modelId || i.id === modelId);
    if (!existingItem) {
      existingItem = {
        id: modelId,
        name: modelId,
        modelId: modelId,
        path: cleanPath,
        format: (fileInfo.ext || '.glb').replace('.', ''),
        category: isMonster ? 'LEGIAO' : 'INFRA',
        subpack: isMonster ? 'LEGIAO' : 'INFRA',
        footprint: '1x1'
      };
      this.catalog.items.push(existingItem);
    }
    this.catalog.selectItem(existingItem.id);
    this.loadModelIntoViewer(existingItem);
    this.modal.showToast(`👁️ Carregado do FileSystem: ${fileInfo.nome}`, 'gold');

    const tabScene = document.getElementById('btnDockTabScene');
    if (tabScene) tabScene.click();
  }

  async _instantiatePhysicalFileIntoScene(fileInfo) {
    if (!fileInfo) return;
    if (this.orchestratorViewMode !== 'act_scene') {
      const btnViewModeActScene = document.getElementById('btnViewModeActScene');
      if (btnViewModeActScene) btnViewModeActScene.click();
      await this.handleOrchestrateActScene();
    }
    const cleanPath = fileInfo.caminho.replace(/^\//, '');
    const modelId = fileInfo.nome.replace(/\.[^/.]+$/, '');
    const isMonster = modelId.includes('monstro') || modelId.includes('tier') || modelId.includes('infectado') || modelId.includes('mordecai') || modelId.includes('ceifador') || modelId.includes('guardiao') || modelId.includes('cria');

    try {
      if (this.viewer && this.viewer.currentModel) {
        const buffer = await this.fileStore.getModelArrayBuffer(cleanPath);
        const format = (fileInfo.ext || '.glb').replace('.', '').toLowerCase();
        const node = await this._parseModelBuffer(buffer, format, fileInfo.nome);
        if (node) {
          const isGLTF = (format === 'glb' || format === 'gltf');
          this.viewer.sanitizeAndEnhanceModel(node, fileInfo.nome, isGLTF);
          node.name = `${modelId}_${Date.now() % 10000}`;
          node.userData = {
            modelId: modelId,
            gridObjectId: modelId,
            category: isMonster ? 'LEGIAO' : 'INFRA'
          };
          this.viewer.currentModel.add(node);
          this.modal.showToast(`➕ Instanciado na Cena: ${fileInfo.nome}`, 'success');
          if (this.sceneDockUI) this.sceneDockUI.render();
          const tabScene = document.getElementById('btnDockTabScene');
          if (tabScene) tabScene.click();
        }
      }
    } catch (err) {
      this.modal.showToast(`Falha ao instanciar: ${err.message}`, 'error');
    }
  }

  _setupPanelResizersAndToggles() {
    let savedSidebarW = 385;
    let savedInspectorW = 350;

    const leftCol = document.getElementById('boneLeftColumn');
    const rightCol = document.getElementById('boneRightColumn');
    const resizerLeft = document.getElementById('resizerLeft');
    const resizerRight = document.getElementById('resizerRight');
    const btnToggleSidebar = document.getElementById('btnToggleSidebar');
    const btnExpandFloating = document.getElementById('btnExpandSidebarFloating');
    const btnToggleInspector = document.getElementById('btnToggleInspector');
    const selProject = document.getElementById('selectProjectClient');

    // 1. Alternância de Projeto / Cliente (necro / dungeon) via ProjectGovernance
    if (selProject) {
      selProject.addEventListener('change', async (e) => {
        await this.handleSwitchProject(e.target.value);
      });
    }

    // 2. Toggle Painel Esquerdo (Arquivo de Almas)
    const collapseLeft = () => {
      if (!leftCol) return;
      leftCol.classList.add('collapsed');
      document.documentElement.style.setProperty('--bone-sidebar-w', '0px');
      if (btnExpandFloating) btnExpandFloating.style.display = 'flex';
      this.modal.showToast('📑 Arquivo de Almas recolhido', 'gold');
      if (this.viewer && typeof this.viewer.onWindowResize === 'function') this.viewer.onWindowResize();
    };

    const expandLeft = () => {
      if (!leftCol) return;
      leftCol.classList.remove('collapsed');
      document.documentElement.style.setProperty('--bone-sidebar-w', `${savedSidebarW}px`);
      if (btnExpandFloating) btnExpandFloating.style.display = 'none';
      this.modal.showToast('📑 Arquivo de Almas expandido', 'gold');
      if (this.viewer && typeof this.viewer.onWindowResize === 'function') this.viewer.onWindowResize();
    };

    if (btnToggleSidebar) btnToggleSidebar.addEventListener('click', collapseLeft);
    if (btnExpandFloating) btnExpandFloating.addEventListener('click', expandLeft);

    // 3. Toggle Painel Direito (Inspetor / Blender Properties)
    const toggleRight = () => {
      if (!rightCol) return;
      const isCollapsed = rightCol.classList.toggle('collapsed');
      if (isCollapsed) {
        document.documentElement.style.setProperty('--bone-inspector-w', 'var(--bone-prop-icons-w)');
        this.modal.showToast('◧ Inspetor recolhido', 'gold');
      } else {
        document.documentElement.style.setProperty('--bone-inspector-w', `${savedInspectorW}px`);
        this.modal.showToast('◧ Inspetor expandido', 'gold');
      }
      if (this.viewer && typeof this.viewer.onWindowResize === 'function') this.viewer.onWindowResize();
    };

    if (btnToggleInspector) {
      btnToggleInspector.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleRight();
      });
    }

    // Se clicar em qualquer aba funcional do inspetor quando colapsado, expande automaticamente
    document.querySelectorAll('.bone-prop-icon-btn:not(#btnToggleInspector)').forEach(btn => {
      btn.addEventListener('click', () => {
        if (rightCol && rightCol.classList.contains('collapsed')) {
          rightCol.classList.remove('collapsed');
          document.documentElement.style.setProperty('--bone-inspector-w', `${savedInspectorW}px`);
          if (this.viewer && typeof this.viewer.onWindowResize === 'function') this.viewer.onWindowResize();
        }
      });
    });

    // 4. Resizer Painel Esquerdo (Arrastar Horizontalmente)
    if (resizerLeft) {
      let isDragging = false;
      resizerLeft.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isDragging = true;
        resizerLeft.classList.add('dragging');
        document.body.style.cursor = 'col-resize';
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const newW = Math.max(220, Math.min(600, e.clientX));
        savedSidebarW = newW;
        document.documentElement.style.setProperty('--bone-sidebar-w', `${newW}px`);
        if (this.viewer && typeof this.viewer.onWindowResize === 'function') this.viewer.onWindowResize();
      });

      window.addEventListener('mouseup', () => {
        if (isDragging) {
          isDragging = false;
          resizerLeft.classList.remove('dragging');
          document.body.style.cursor = '';
        }
      });
    }

    // 5. Resizer Painel Direito (Arrastar Horizontalmente)
    if (resizerRight) {
      let isDragging = false;
      resizerRight.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isDragging = true;
        resizerRight.classList.add('dragging');
        document.body.style.cursor = 'col-resize';
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const newW = Math.max(240, Math.min(650, window.innerWidth - e.clientX));
        savedInspectorW = newW;
        document.documentElement.style.setProperty('--bone-inspector-w', `${newW}px`);
        if (this.viewer && typeof this.viewer.onWindowResize === 'function') this.viewer.onWindowResize();
      });

      window.addEventListener('mouseup', () => {
        if (isDragging) {
          isDragging = false;
          resizerRight.classList.remove('dragging');
          document.body.style.cursor = '';
        }
      });
    }
  }

  _syncBoneOutliner() {
    const activeItem = this.catalog.getSelectedItem();
    const titleEl = document.getElementById('outlinerModelTitle');
    if (titleEl && activeItem) {
      titleEl.textContent = activeItem.name;
    }
    if (this.sceneTreeUI) {
      this.sceneTreeUI.render();
    }
  }

  // ================= PIPELINE SCANNER =================

  logScanner(msg, type = 'log-system') {
    const body = document.getElementById('pipelineScannerBody');
    if (!body) return;
    const now = new Date();
    const timeStr = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(Math.floor(now.getMilliseconds() / 10)).padStart(2, '0')}`;
    const line = document.createElement('div');
    line.className = `scanner-line ${type}`;
    line.textContent = `[${timeStr}] ${msg}`;
    body.appendChild(line);
    body.scrollTop = body.scrollHeight;
  }

  _bindPipelineScanner() {
    const panel = document.getElementById('pipelineScannerPanel');
    const btnToggle = document.getElementById('btnScannerToggle');
    const btnClear = document.getElementById('btnScannerClear');
    const promptInput = document.getElementById('pipelinePromptInput');
    const btnSend = document.getElementById('btnScannerSend');

    if (btnToggle && panel) {
      btnToggle.addEventListener('click', () => {
        panel.classList.toggle('minimized');
      });
    }

    if (btnClear) {
      btnClear.addEventListener('click', () => {
        const body = document.getElementById('pipelineScannerBody');
        if (body) body.innerHTML = '';
      });
    }

    const executeCommand = () => {
      if (!promptInput) return;
      const cmd = promptInput.value.trim().toLowerCase();
      if (!cmd) return;
      this.logScanner(`> ${cmd}`, 'log-cyan');
      promptInput.value = '';

      if (cmd === 'load void' || cmd === 'void') {
        const btn = document.getElementById('btnLoadVoidDomain');
        if (btn) btn.click();
      } else if (cmd.startsWith('load ') || cmd.startsWith('open ')) {
        const targetFile = cmd.replace(/^(load|open)\s+/, '').trim();
        if (targetFile === 'void') {
          const btn = document.getElementById('btnLoadVoidDomain');
          if (btn) btn.click();
        } else {
          this.loadModelByNameOrPath(targetFile);
        }
      } else if (cmd === 'bbox on') {
        if (!this.viewer.showBox) this.viewer.toggleBoundingBox();
        this.logScanner('Bounding Box: ATIVADA', 'log-success');
      } else if (cmd === 'bbox off') {
        if (this.viewer.showBox) this.viewer.toggleBoundingBox();
        this.logScanner('Bounding Box: DESATIVADA', 'log-warn');
      } else if (cmd === 'bbox') {
        const isBox = this.viewer.toggleBoundingBox();
        this.logScanner(`Bounding Box: ${isBox ? 'ON' : 'OFF'}`, 'log-cyan');
      } else if (cmd === 'wireframe' || cmd === 'wire') {
        const isWire = this.viewer.toggleWireframe();
        this.logScanner(`Wireframe: ${isWire ? 'ON' : 'OFF'}`, 'log-cyan');
      } else if (cmd === 'iso') {
        this.viewer.setCameraMode('isometric');
        this.logScanner('Câmera alinhada à Isometria 2:1 do Necro', 'log-success');
      } else if (cmd === 'top') {
        this.viewer.setCameraMode('top');
      } else if (cmd === '3d') {
        this.viewer.setCameraMode('perspective');
      } else if (cmd === 'clear') {
        const body = document.getElementById('pipelineScannerBody');
        if (body) body.innerHTML = '';
      } else if (cmd.startsWith('filter ')) {
        const filterTarget = cmd.replace('filter ', '').trim();
        if (filterTarget === 'ato1') this.catalog.setActiveFilter('act_ATO_I');
        else if (filterTarget === 'ato2') this.catalog.setActiveFilter('act_ATO_II');
        else if (filterTarget === 'all') this.catalog.setActiveFilter('all');
        this.listUI.render();
        this.logScanner(`Filtro ativo: ${filterTarget}`, 'log-success');
      } else if (cmd === 'help') {
        this.logScanner('Comandos disponíveis: load <arquivo.glb>, load void, bbox on/off, wireframe, iso, top, 3d, filter ato1/ato2/all, clear', 'log-system');
      } else {
        this.logScanner(`Comando não reconhecido: '${cmd}'. Digite 'help' para comandos.`, 'log-warn');
      }
    };

    if (btnSend) btnSend.addEventListener('click', executeCommand);
    if (promptInput) {
      promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') executeCommand();
      });
    }
  }

  // ================= GOVERNANÇA & ALTERNÂNCIA DE PROJETOS =================

  async handleSwitchProject(newGame) {
    const projDesc = this.projectGovernance.selectProject(newGame);
    await this.catalog.selectGame(newGame);
    if (this.listUI) this.listUI.render();
    if (this.fileSystemUI) {
      await this.fileSystemUI.syncFromProject(newGame, false);
    }
    this._updateTelemetry();
    this._updateHeaderProjectPill();
    const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();
    this.modal.showToast(`🏛️ ${projDesc.nome} · Main: ${sceneDesc ? sceneDesc.nome : newGame}`, 'gold');
    this.logScanner(`Governança comutada para [${newGame.toUpperCase()}] (${projDesc.engine_governance.engine_alvo}). Total: ${this.catalog.items.length} bones.`, 'log-cyan');

    if (this.orchestratorViewMode === 'act_scene') {
      await this.handleOrchestrateActScene();
    }
    if (this.sceneDockUI) {
      this.sceneDockUI.render();
    }
  }

  _updateHeaderProjectPill() {
    const projDesc = this.projectGovernance.getActiveProjectDescriptor();
    const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();
    const projId = this.projectGovernance.currentProjectId || 'necro';

    const shortProjName = (projId === 'dungeon')
      ? '🗝️ Dungeon'
      : (projId === 'dark' ? '🩸 Malice' : '🏛️ Necro');
    const labelProj = document.getElementById('headerProjectName') || document.getElementById('labelHeaderActiveProject');
    if (labelProj) {
      labelProj.textContent = shortProjName;
    }

    const selProject = document.getElementById('selectProjectClient');
    if (selProject && selProject.value !== projId) {
      selProject.value = projId;
    }

    const badge = document.getElementById('hubProjectBadge');
    if (badge) {
      badge.textContent = `PROJETO: ${projId.toUpperCase()}`;
    }

    const labelScene = document.getElementById('headerSceneName') || document.getElementById('labelHeaderActiveScene');
    if (labelScene) {
      const defaultFallback = (projId === 'dungeon')
        ? 'Estrato I: Cripta'
        : (projId === 'dark' ? 'Setor 01: Quarentena' : 'Ato I: Floresta');
      const cleanSceneName = sceneDesc ? sceneDesc.nome.replace(/\s*\(Main\)$/, '') : defaultFallback;
      labelScene.textContent = cleanSceneName;
    }

    // Preenche dinamicamente o dropdown de cenas do projeto ativo
    const dropdownScenes = document.getElementById('dropdownHeaderScenesList') || document.getElementById('menuDropdownHeaderScenes');
    const scenesList = this.projectGovernance.listScenesForActiveProject();
    if (dropdownScenes && scenesList && scenesList.length > 0) {
      dropdownScenes.innerHTML = '';
      const headerTitle = document.createElement('div');
      headerTitle.className = 'bone-dropdown-header';
      headerTitle.textContent = `Cenas · ${projDesc?.nome || projId.toUpperCase()}`;
      dropdownScenes.appendChild(headerTitle);

      scenesList.forEach(sc => {
        const btn = document.createElement('div');
        btn.className = 'bone-header-menu-item' + (sc.id === this.projectGovernance.currentSceneId ? ' active' : '');
        btn.dataset.sceneId = sc.id;
        const icon = sc.icone || (sc.tipo === 'dungeon' ? '🗝️' : '🌲');
        btn.innerHTML = `<span class="menu-label">${icon} ${sc.nome}</span>`;
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          this.projectGovernance.selectScene(sc.id);
          this._updateHeaderProjectPill();
          dropdownScenes.classList.remove('open');
          this.modal.showToast(`Cena ativada: ${sc.nome}`, 'gold');
          if (this.orchestratorViewMode === 'act_scene') {
            await this.handleOrchestrateActScene();
          }
        });
        dropdownScenes.appendChild(btn);
      });
    }
  }

  // ================= AÇÕES DO CABEÇALHO & MENUS EM CASCATA =================

  _bindHeaderActions() {
    // 1. Seletor Dual de Modo: Peça Solo vs Cena do Ato (Orquestrador Master)
    const btnSolo = document.getElementById('btnViewModeSolo');
    const btnActScene = document.getElementById('btnViewModeActScene');
    this.orchestratorViewMode = 'solo';

    this.setViewMode = async (mode) => {
      this.orchestratorViewMode = mode;
      if (btnSolo) btnSolo.classList.toggle('active', mode === 'solo');
      if (btnActScene) btnActScene.classList.toggle('active', mode === 'act_scene');

      if (mode === 'solo') {
        const item = this.catalog.getSelectedItem() || this.catalog.items[0];
        if (item) {
          await this.loadModelIntoViewer(item);
          this.modal.showToast(`🔬 Modo Peça Solo: ${item.name}`, 'gold');
        }
      } else {
        await this.handleOrchestrateActScene();
      }
      if (this.sceneDockUI) {
        this.sceneDockUI.render();
      }
    };

    if (btnSolo) {
      btnSolo.addEventListener('click', () => this.setViewMode('solo'));
    }
    if (btnActScene) {
      btnActScene.addEventListener('click', () => this.setViewMode('act_scene'));
    }

    // 2. Sistema de Dropdowns em Cascata estilo Blender 4 & Godot 4
    const dropdownGroups = [
      { triggerId: 'triggerMenuFile', menuId: 'dropdownMenuFile' },
      { triggerId: 'triggerMenuProject', menuId: 'dropdownMenuProject' },
      { triggerId: 'triggerMenuOrchestrate', menuId: 'dropdownMenuOrchestrate' },
      { triggerId: 'triggerMenuView', menuId: 'dropdownMenuView' },
      { triggerId: 'btnHeaderProjectPill', menuId: 'dropdownHeaderProjectsList' },
      { triggerId: 'btnHeaderScenePill', menuId: 'dropdownHeaderScenesList' }
    ];

    const closeAllDropdowns = () => {
      dropdownGroups.forEach(({ triggerId, menuId }) => {
        document.getElementById(menuId)?.classList.remove('open');
        document.getElementById(triggerId)?.classList.remove('active');
      });
    };

    dropdownGroups.forEach(({ triggerId, menuId }) => {
      const trigger = document.getElementById(triggerId);
      const menu = document.getElementById(menuId);
      if (!trigger || !menu) return;

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = menu.classList.contains('open');
        closeAllDropdowns();
        if (!isOpen) {
          menu.classList.add('open');
          trigger.classList.add('active');
        }
      });

      menu.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target.closest('.bone-menu-item') || e.target.closest('.bone-header-menu-item')) {
          closeAllDropdowns();
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (
        !e.target.closest('.bone-header-menu-wrap') &&
        !e.target.closest('.bone-menu-dropdown-wrap') &&
        !e.target.closest('.bone-header-dropdown') &&
        !e.target.closest('.bone-project-pill') &&
        !e.target.closest('.bone-scene-pill')
      ) {
        closeAllDropdowns();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
      }
    });

    // 3. Ações do Menu: ARQUIVO
    document.getElementById('menuItemFileOpenFolder')?.addEventListener('click', () => {
      document.getElementById('btnOpenFolder')?.click();
    });
    document.getElementById('menuItemFileSaveManifest')?.addEventListener('click', async () => {
      await this.saveManifestJson();
    });
    document.getElementById('menuItemFileExportGLB')?.addEventListener('click', async () => {
      await this._handleExportActiveBoneGLB();
    });
    document.getElementById('menuItemFilePurgeCache')?.addEventListener('click', () => {
      document.getElementById('btnPurgeCache')?.click();
    });

    // 4. Ações do Menu: PROJETO
    document.getElementById('menuItemProjectSplash')?.addEventListener('click', () => {
      this.splashScreenUI?.open();
    });
    document.getElementById('menuItemProjectNecro')?.addEventListener('click', async () => {
      await this.handleSwitchProject('necro');
    });
    document.getElementById('menuItemProjectDungeon')?.addEventListener('click', async () => {
      await this.handleSwitchProject('dungeon');
    });
    document.getElementById('menuItemProjectDark')?.addEventListener('click', async () => {
      await this.handleSwitchProject('dark');
    });
    document.getElementById('menuItemProjectPreferences')?.addEventListener('click', () => {
      this.projectPreferencesUI?.open();
    });
    document.getElementById('menuItemProjectReloadManifest')?.addEventListener('click', async () => {
      this.logScanner('Recarregando manifesto do domínio Void...', 'log-cyan');
      await this.catalog.loadVoidDomainPreset();
      this.listUI.render();
      this._updateTelemetry();
      this.modal.showToast('Manifesto recarregado com sucesso!', 'gold');
    });
    document.getElementById('menuItemProjectPipeline')?.addEventListener('click', () => {
      const dock = document.getElementById('boneScannerDock');
      if (dock) {
        dock.classList.toggle('collapsed');
        const isCollapsed = dock.classList.contains('collapsed');
        this.modal.showToast(isCollapsed ? '📟 Painel Pipeline/Scanner recolhido' : '📟 Painel Pipeline/Scanner expandido', 'gold');
      }
    });

    // Central Project Dropdown (botões com data-switch-project ou data-project-switch)
    document.querySelectorAll('[data-switch-project], [data-project-switch]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const targetProj = btn.dataset.switchProject || btn.dataset.projectSwitch;
        if (targetProj) {
          await this.handleSwitchProject(targetProj);
          closeAllDropdowns();
        }
      });
    });

    // 5. Ações do Menu: ORQUESTRAÇÃO
    document.getElementById('menuItemOrchSeed')?.addEventListener('click', async () => {
      await this.handleOpenProceduralGenerator();
    });
    document.getElementById('menuItemOrchSaveMap')?.addEventListener('click', async () => {
      await this.handleSaveSceneMap();
    });
    document.getElementById('menuItemOrchExportTscn')?.addEventListener('click', async () => {
      await this.handleExportGodotTscn();
    });
    document.getElementById('menuItemOrchConsecrate')?.addEventListener('click', async () => {
      await this.handleConsagrarCapsula();
    });

    // 6. Ações do Menu: VER / CÂMERA
    document.getElementById('menuItemViewIso')?.addEventListener('click', () => {
      this.viewer.setCameraPreset('isometric');
      this._updateActivePresetButton('btnCamIso');
      this.modal.showToast('Câmera alinhada à Isometria 2:1 do Necro', 'gold');
    });
    document.getElementById('menuItemViewWireframe')?.addEventListener('click', () => {
      if (this.viewer && typeof this.viewer.toggleWireframe === 'function') {
        this.viewer.toggleWireframe();
        this.modal.showToast('Modo Wireframe alternado', 'gold');
      }
    });
    document.getElementById('menuItemViewClay')?.addEventListener('click', () => {
      if (this.viewer && typeof this.viewer.setLightingPreset === 'function') {
        this.viewer.setLightingPreset('studio');
        this.modal.showToast('Modo Escultura Clay / Estúdio ativado', 'info');
      }
    });
    document.getElementById('menuItemViewBones')?.addEventListener('click', () => {
      if (this.viewer && typeof this.viewer.toggleSkeleton === 'function') {
        this.viewer.toggleSkeleton();
        this.modal.showToast('Esqueleto e Sockets alternados', 'info');
      }
    });
    document.getElementById('menuItemViewGrid')?.addEventListener('click', () => {
      if (this.viewer && typeof this.viewer.toggleGrid === 'function') {
        this.viewer.toggleGrid();
        this.modal.showToast('Grade espacial alternada', 'info');
      }
    });

    // 7. Botões da Zona Direita (Acesso Rápido)
    document.getElementById('btnHeaderPreferences')?.addEventListener('click', () => {
      this.projectPreferencesUI?.open();
    });
    document.getElementById('btnHeaderQuickOrchestrate')?.addEventListener('click', async () => {
      await this.handleOpenProceduralGenerator();
    });
    document.getElementById('btnHeaderLogo')?.addEventListener('click', () => {
      this.splashScreenUI?.open();
    });

    // 8. Botão Sagrado: Consagrar Cápsula do Bioma (com Auditoria de Integridade)
    const btnConsagrarCapsula = document.getElementById('btnConsagrarCapsula');
    if (btnConsagrarCapsula) {
      btnConsagrarCapsula.addEventListener('click', async () => {
        await this.handleConsagrarCapsula();
      });
    }

    // 9. Handlers para Elementos Legados (para backward compatibility com atalhos e testes)
    const btnPurgeCache = document.getElementById('btnPurgeCache');
    if (btnPurgeCache) {
      btnPurgeCache.addEventListener('click', async () => {
        const confirmed = await this.modal.confirm({
          title: 'Purificar Códice do Vazio',
          message: 'Deseja purificar o cache local e restaurar fielmente o manifesto canônico dos Atos e Ordens do Domínio Void?',
          confirmText: 'Purificar Códice',
          cancelText: 'Cancelar'
        });
        if (confirmed) {
          try {
            localStorage.removeItem('fbx_forge_custom_assets');
          } catch (e) {}
          this.logScanner('Purificando Códice e restaurando manifesto canônico...', 'log-cyan');
          await this.catalog.loadVoidDomainPreset();
          this.listUI.render();
          this._updateTelemetry();
          this._syncBoneOutliner();
          this.modal.showToast('Códice purificado. Manifesto canônico restaurado!', 'gold');
        }
      });
    }

    const btnOpenFolder = document.getElementById('btnOpenFolder');
    if (btnOpenFolder) {
      btnOpenFolder.addEventListener('click', async () => {
        try {
          if (this.fileStore.hasNativeDirectoryAccess()) {
            const res = await this.fileStore.openDirectoryPicker();
            if (res) {
              this._processLoadedFiles(res);
            }
          } else {
            document.getElementById('inputFolderFallback')?.click();
          }
        } catch (err) {
          console.error('Erro ao abrir pasta:', err);
          this.modal.showToast(`Erro ao abrir pasta: ${err.message}`, 'blood');
        }
      });
    }

    const inputFolderFallback = document.getElementById('inputFolderFallback');
    if (inputFolderFallback) {
      inputFolderFallback.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          const res = this.fileStore.loadFromFilesList(e.target.files);
          this._processLoadedFiles(res);
        }
      });
    }

    const btnLoadFiles = document.getElementById('btnLoadFiles');
    const inputFilesFallback = document.getElementById('inputFilesFallback');
    if (btnLoadFiles && inputFilesFallback) {
      btnLoadFiles.addEventListener('click', () => {
        inputFilesFallback.click();
      });
      inputFilesFallback.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          const res = this.fileStore.loadFromFilesList(e.target.files);
          this._processLoadedFiles(res);
        }
      });
    }

    const btnSaveManifest = document.getElementById('btnSaveManifest');
    if (btnSaveManifest) {
      btnSaveManifest.addEventListener('click', async () => {
        await this.saveManifestJson();
      });
    }

    const btnProceduralGenerator = document.getElementById('btnProceduralGenerator');
    if (btnProceduralGenerator) {
      btnProceduralGenerator.addEventListener('click', async () => {
        await this.handleOpenProceduralGenerator();
      });
    }

    const btnSaveSceneMap = document.getElementById('btnSaveSceneMap');
    if (btnSaveSceneMap) {
      btnSaveSceneMap.addEventListener('click', async () => {
        await this.handleSaveSceneMap();
      });
    }

    const btnExportGodotTscn = document.getElementById('btnExportGodotTscn');
    if (btnExportGodotTscn) {
      btnExportGodotTscn.addEventListener('click', async () => {
        await this.handleExportGodotTscn();
      });
    }

    const btnQuickIso = document.getElementById('btnQuickIso');
    if (btnQuickIso) {
      btnQuickIso.addEventListener('click', () => {
        this.viewer.setCameraPreset('isometric');
        this._updateActivePresetButton('btnCamIso');
        this.modal.showToast('Câmera alinhada à Isometria 2:1 do Necro', 'gold');
      });
    }
  }

  /**
   * Exporta a malha ou cena ativa como arquivo GLB com download / gravação em disco
   */
  async _handleExportActiveBoneGLB() {
    if (!this.viewer.currentModel) {
      this.modal.showToast('Nenhuma malha ativa para exportar como GLB', 'blood');
      return;
    }
    const item = this.catalog.getSelectedItem();
    const baseName = item ? item.name.replace(/\.[^/.]+$/, '') : (this.viewer.currentModel.name || 'bone_export');
    const finalName = `${baseName}.glb`;

    this.modal.showToast(`Empacotando '${finalName}' em formato GLB binário...`, 'gold');
    try {
      const blob = await this.viewer.exportCurrentSceneToGLB(true);
      await this.fileStore.saveGLBToDisk(blob, finalName, finalName);
      this.modal.showToast(`'${finalName}' exportado com sucesso!`, 'gold');
      this.logScanner(`Arquivo GLB exportado da viewport: ${finalName} (${this.catalog.formatBytes(blob.size)})`, 'log-cyan');
    } catch (err) {
      console.error('Falha na exportação GLB:', err);
      this.modal.showToast(`Falha ao exportar GLB: ${err.message}`, 'blood');
    }
  }

  /**
   * Salva o estado editado da Cena Master em JSON persistente (localStorage + servidor Macbunto + Live Sync)
   */
  async handleSaveSceneMap(silent = false) {
    if (!this.viewer.currentModel || !this.viewer.currentModel.children || this.viewer.currentModel.children.length === 0) {
      if (!silent) this.modal.showToast('Monte ou carregue uma Cena do Ato antes de salvar o mapa.', 'blood');
      return;
    }

    try {
      const projDesc = this.projectGovernance.getActiveProjectDescriptor();
      const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();
      const mapData = MapSerializer.serializeSceneGroup(
        this.viewer.currentModel,
        projDesc,
        sceneDesc,
        this.catalog
      );

      // Atualiza o terrainGrid em memória no sceneGroup para manter consistência imediata
      if (mapData.terrainGrid && this.viewer.currentModel.userData) {
        this.viewer.currentModel.userData.terrainGrid = mapData.terrainGrid;
      }

      MapSerializer.saveToLocalCache(mapData);

      // Dispara sinal reativo em tempo real (Live Sync) para o Town-Builder e Dungeon Builder abertos
      try {
        const channel = new BroadcastChannel('necro_void_sync');
        channel.postMessage({
          type: 'MAP_UPDATED',
          projectId: projDesc.id,
          sceneId: sceneDesc?.id || 'main',
          mapData,
          timestamp: Date.now()
        });
        channel.close();
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('necro_map_version', Date.now().toString());
        }
      } catch (e) {}

      const fileName = sceneDesc?.arquivo_mapa
        ? sceneDesc.arquivo_mapa.split('/').pop()
        : `${projDesc.id}_${sceneDesc?.id || 'main'}_map.json`;

      const jsonStr = JSON.stringify(mapData, null, 2);

      // Persiste diretamente no disco físico do servidor Macbunto (HTTP PUT) se arquivo_mapa definido
      let serverSaved = false;
      if (sceneDesc?.arquivo_mapa) {
        try {
          const targetServerUrl = '/' + sceneDesc.arquivo_mapa.replace(/^\/+/, '');
          const resp = await fetch(targetServerUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: jsonStr
          });
          if (resp.ok) {
            serverSaved = true;
            this.logScanner(`✓ Mapa persistente sincronizado em tempo real no servidor: ${targetServerUrl}`, 'log-cyan');
          }
        } catch (e) {}
      }

      if (!serverSaved && !silent) {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        this.fileStore.downloadBlob(blob, fileName);
      }

      this.logScanner(`🗺️ Mapa Persistente '${fileName}' salvo e sincronizado (${mapData.nodeCount} bones posicionados)!`, 'log-success');
      if (!silent) {
        this.modal.showToast(`🗺️ Mapa '${fileName}' salvo e sincronizado no jogo (${mapData.nodeCount} nós)!`, 'gold');
      } else {
        this.modal.showToast(`🔄 Posição sincronizada no mapa vivo (${sceneDesc?.nome || fileName})`, 'gold');
      }
    } catch (err) {
      console.error('[MapSerializer] Erro ao salvar mapa:', err);
      if (!silent) this.modal.showToast(`Erro ao salvar mapa: ${err.message}`, 'blood');
    }
  }

  /**
   * Exporta a Cena Master atual como uma PackedScene (.tscn) nativa do Godot 4.3+
   */
  async handleExportGodotTscn() {
    if (!this.viewer.currentModel || !this.viewer.currentModel.children || this.viewer.currentModel.children.length === 0) {
      this.modal.showToast('Monte uma Cena do Ato antes de exportar para o Godot (.tscn).', 'blood');
      return;
    }

    try {
      const projDesc = this.projectGovernance.getActiveProjectDescriptor();
      const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();
      const mapData = MapSerializer.serializeSceneGroup(
        this.viewer.currentModel,
        projDesc,
        sceneDesc,
        this.catalog
      );

      const tscnContent = MapSerializer.exportToGodotTscn(mapData);
      const fileName = sceneDesc?.cena_godot
        ? sceneDesc.cena_godot.split('/').pop()
        : `${projDesc.id}_${sceneDesc?.id || 'main'}.tscn`;

      const blob = new Blob([tscnContent], { type: 'text/plain;charset=utf-8' });
      this.fileStore.downloadBlob(blob, fileName);

      this.logScanner(`🤖 PackedScene Godot 4.3+ '${fileName}' gerada (${mapData.nodeCount} nós Node3D)!`, 'log-success');
      this.modal.showToast(`🤖 Cena Godot '${fileName}' exportada!`, 'gold');
    } catch (err) {
      console.error('[MapSerializer] Erro ao exportar .tscn:', err);
      this.modal.showToast(`Erro ao exportar .tscn: ${err.message}`, 'blood');
    }
  }

  /**
   * Plugin Gerador Procedural de Ato & Bordas (Perlin Noise 2D + Câmaras Modulares de Dungeon)
   * Permite sortear uma Seed, definir o estilo de Borda do Ato e gerar a estrutura base
   * diretamente no visor 3D do BONE para ambientação autoral antes de Consagrar a Cápsula.
   */
  async handleOpenProceduralGenerator() {
    const game = this.catalog.currentGame || 'necro';
    const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();
    const defaultArchetype = game === 'dark'
      ? 'dark_safehouse_modular'
      : (game === 'dungeon'
        ? (sceneDesc?.id === 'estrato_2_abatedouro' ? 'dungeon_slaughter' : 'dungeon_crypt')
        : (sceneDesc?.id === 'ato_2_talho' ? 'necro_butcher_district' : 'necro_dark_forest'));
    const defaultBorder = ACT_ARCHETYPES[defaultArchetype]?.defaultBorder || 'costa_abissal';
    const randomSeed = Math.floor(100000 + Math.random() * 899999);

    const archetypeOptionsHtml = Object.values(ACT_ARCHETYPES).map(a =>
      `<option value="${a.id}" ${a.id === defaultArchetype ? 'selected' : ''}>${a.nome}</option>`
    ).join('');

    const borderOptionsHtml = Object.values(BORDER_MODES).map(b =>
      `<option value="${b.id}" ${b.id === defaultBorder ? 'selected' : ''}>${b.nome}</option>`
    ).join('');

    const confirmed = await this.modal.confirm({
      title: `🎲 Forja Procedural de Ato & Bordas (${sceneDesc?.nome || game.toUpperCase()})`,
      message: `
        <div style="display: flex; flex-direction: column; gap: 10px; font-size: 0.75rem; color: #cbd5e1;">
          <p style="margin: 0; color: #94a3b8; line-height: 1.4;">
            Gere um layout base via <strong>Perlin Noise FBM & Regras de Borda</strong> diretamente no palco 3D do BONE. Após gerar, mova, adicione ou remova bones para criar a ambientação e clique em <strong>✨ Consagrar Cápsula</strong> para gravar no servidor.
          </p>

          <div>
            <label style="display: block; color: #fbbf24; font-weight: bold; margin-bottom: 4px;">1. Semente Procedural (Seed Determinística):</label>
            <div style="display: flex; gap: 6px;">
              <input type="number" id="procGenSeedInput" class="bone-field-input" value="${randomSeed}" style="flex: 1; font-family: monospace; font-size: 0.82rem; color: #38bdf8;" />
              <button type="button" id="btnRollRandomSeed" class="bone-icon-btn" style="padding: 4px 10px; color: #c084fc; border-color: rgba(192,132,252,0.4);" onclick="document.getElementById('procGenSeedInput').value = Math.floor(100000 + Math.random() * 899999)">🎲 Sortear</button>
            </div>
          </div>

          <div>
            <label style="display: block; color: #fbbf24; font-weight: bold; margin-bottom: 4px;">2. Arquétipo do Bioma / Masmorra:</label>
            <select id="procGenArchetypeSelect" class="bone-field-select" style="width: 100%;">
              ${archetypeOptionsHtml}
            </select>
          </div>

          <div>
            <label style="display: block; color: #fbbf24; font-weight: bold; margin-bottom: 4px;">3. Regra de Contenção & Bordas do Ato:</label>
            <select id="procGenBorderSelect" class="bone-field-select" style="width: 100%;">
              ${borderOptionsHtml}
            </select>
            <div style="font-size: 0.66rem; color: #94a3b8; margin-top: 3px;">
              • <strong>Clausura Gótica:</strong> Paredes + Cantos 90° + Portais cercando a câmara, exterior em <code>void</code>.<br/>
              • <strong>Costa Abissal:</strong> Recorte orgânico Perlin suspenso no Vazio com falésias e árvores nas margens.
            </div>
          </div>

          <div>
            <label style="display: block; color: #fbbf24; font-weight: bold; margin-bottom: 4px;">4. Densidade de Bosques / Mobiliário Gótico:</label>
            <select id="procGenDensitySelect" class="bone-field-select" style="width: 100%;">
              <option value="sparse">🌿 Esparsa (Mais clareiras / amplo espaço livre)</option>
              <option value="balanced" selected>⚖️ Equilibrada (Padrão Canônico)</option>
              <option value="dense">🌑 Densa (Mata fechada / câmara repleta)</option>
            </select>
          </div>
        </div>
      `,
      confirmText: '🎲 Gerar Ato no Visor 3D',
      cancelText: 'Cancelar'
    });

    if (!confirmed) return;

    const seedEl = document.getElementById('procGenSeedInput');
    const archEl = document.getElementById('procGenArchetypeSelect');
    const borderEl = document.getElementById('procGenBorderSelect');
    const densityEl = document.getElementById('procGenDensitySelect');

    const chosenSeed = Number(seedEl?.value) || randomSeed;
    const chosenArchetype = archEl?.value || defaultArchetype;
    const chosenBorder = borderEl?.value || defaultBorder;
    const chosenDensity = densityEl?.value || 'balanced';

    const projDesc = this.projectGovernance.getActiveProjectDescriptor();
    const activeSceneDesc = this.projectGovernance.getActiveSceneDescriptor();

    const generatedMapData = ProceduralActGenerator.generateMapData({
      seed: chosenSeed,
      archetypeId: chosenArchetype,
      borderMode: chosenBorder,
      density: chosenDensity,
      projectDesc: projDesc,
      sceneDesc: activeSceneDesc,
      catalog: this.catalog
    });

    this.orchestratorViewMode = 'act_scene';
    const btnSolo = document.getElementById('btnViewModeSolo');
    const btnActScene = document.getElementById('btnViewModeActScene');
    if (btnSolo && btnActScene) {
      btnActScene.classList.add('active');
      btnActScene.style.background = '#1e293b';
      btnActScene.style.color = '#fbbf24';
      btnSolo.classList.remove('active');
      btnSolo.style.background = 'transparent';
      btnSolo.style.color = '#94a3b8';
    }

    await this.handleOrchestrateActScene(generatedMapData);
    this._hasUnsavedMapChanges = true;
    this.modal.showToast(`🎲 Ato gerado (Seed #${chosenSeed}, Borda: ${chosenBorder})! Edite a ambientação e clique em '✨ Consagrar Cápsula' para salvar.`, 'gold');
    this.logScanner(`[Plugin Perlin Seed] Ato gerado com sucesso (Seed: ${chosenSeed}, Arquétipo: ${chosenArchetype}, Borda: ${chosenBorder}, ${generatedMapData.nodeCount} bones).`, 'log-gold');
  }

  /**
   * Orquestra e monta a cena viva completa do Ato/Estrato em 3D (Mapa Persistente + Master Graph)
   */
  async handleOrchestrateActScene(overrideMapData = null) {
    const runId = ++this._orchestrateRunId;
    const game = this.catalog.currentGame || 'necro';
    if (this.projectGovernance.currentProjectId !== game) {
      this.projectGovernance.selectProject(game);
    }

    // Sincroniza a cena ativa com o filtro de Ato/Estrato selecionado no catálogo
    const actFilter = this.catalog.actFilter || 'ATO_I';
    if (game === 'dark') {
      // Malice: cena única por setor; o filtro de Ato do necro não se aplica.
      const darkScene = this.projectGovernance.currentSceneId;
      this.projectGovernance.selectScene(darkScene && darkScene.startsWith('setor_') ? darkScene : 'setor_01_quarentena');
    } else if (game === 'dungeon') {
      if (actFilter === 'estrato_2_abatedouro' || actFilter === 'ESTRATO_II') {
        this.projectGovernance.selectScene('estrato_2_abatedouro');
      } else {
        this.projectGovernance.selectScene('estrato_1_cripta');
      }
    } else if (actFilter === 'ATO_II' || actFilter === 'ato_2') {
      this.projectGovernance.selectScene('ato_2_talho');
    } else if (actFilter === 'LEGIAO' || actFilter === 'legiao') {
      this.projectGovernance.selectScene('legiao_soberana');
    } else if (!this.projectGovernance.currentSceneId || this.projectGovernance.currentSceneId.startsWith('estrato_') || actFilter === 'ATO_I' || actFilter === 'ato_1') {
      this.projectGovernance.selectScene('ato_1_floresta');
    }

    const projDesc = this.projectGovernance.getActiveProjectDescriptor();
    const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();

    this.logScanner(`[Orquestrador Master] Montando ${sceneDesc?.nome || game.toUpperCase()} (${projDesc.engine_governance.engine_alvo})...`, 'log-cyan');
    this.modal.showToast(`🏛️ Montando ${sceneDesc?.nome || game.toUpperCase()}...`, 'gold');

    try {
      const sceneGroup = new THREE.Group();
      sceneGroup.name = `MasterScene_${game.toUpperCase()}_${(sceneDesc?.id || 'main').toUpperCase()}`;
      sceneGroup.userData = {
        isMasterScene: true,
        projectId: game,
        sceneId: sceneDesc?.id || 'main'
      };

      // 1. Usa overrideMapData (se vindo do Gerador Procedural Seed) ou carrega o Mapa Persistente salvo
      const savedMapResult = overrideMapData
        ? { source: `seed:${overrideMapData.generatorMeta?.seed || 'custom'}`, data: overrideMapData }
        : await MapSerializer.loadSavedMap(
            game,
            sceneDesc?.id || 'estrato_1_cripta',
            sceneDesc?.arquivo_mapa
          );

      if (savedMapResult && savedMapResult.data && Array.isArray(savedMapResult.data.nodes) && savedMapResult.data.nodes.length > 0) {
        const mapNodes = savedMapResult.data.nodes;

        // Calibração de Luz do Visualizador BONE para Malice (Noir Urbano Equilibrado)
        if (this.viewer && this.viewer.lights && game === 'dark') {
          if (this.viewer.lights.ambient) {
            this.viewer.lights.ambient.color.set(0x161c28);
            this.viewer.lights.ambient.intensity = 0.55;
          }
          if (this.viewer.lights.key) {
            this.viewer.lights.key.color.set(0x64748b);
            this.viewer.lights.key.intensity = 0.85;
          }
        }
        if (Array.isArray(savedMapResult.data.terrainGrid)) {
          sceneGroup.userData.terrainGrid = savedMapResult.data.terrainGrid;
        }
        // Preserva o contrato do cliente final (playerConfig, generatorMeta) para o round-trip BONE → Malice
        if (savedMapResult.data.playerConfig) {
          sceneGroup.userData.playerConfig = savedMapResult.data.playerConfig;
        }
        if (savedMapResult.data.generatorMeta) {
          sceneGroup.userData.generatorMeta = savedMapResult.data.generatorMeta;
        }
        this.logScanner(`🗺️ Mapa Persistente carregado (${savedMapResult.source}): ${mapNodes.length} bones posicionados.`, 'log-gold');

        const templateCache = new Map();
        // Malice (dark) é métrico e WYSIWYG: grelha 2m, sem auto-escala por footprint, nome de instância preservado.
        const isMetricProject = game === 'dark';
        const gridGovLoad = projDesc?.engine_governance?.grid_isometrica || {};
        const TILE_SIZE = Number(savedMapResult.data?.gridSpecs?.tile_bone_m || gridGovLoad.tile_bone_m) || (isMetricProject ? 2.0 : 4.0);
        const mapGridSize = (Array.isArray(savedMapResult.data?.terrainGrid) && savedMapResult.data.terrainGrid.length > 0)
          ? savedMapResult.data.terrainGrid.length
          : (Number(savedMapResult.data?.gridSpecs?.grid_size) || Number(gridGovLoad.grid_size) || 24);
        const GRID_HALF = (mapGridSize - 1) / 2;
        const ESCALAS_ADERECOS_INDIVIDUAIS = {
          pumpkin_orange_jackolantern: 0.38,
          pumpkin_orange: 0.38,
          bench: 0.58,
          bench_decorated: 0.58,
          flowers: 0.52,
          stump: 0.50,
          post_lantern: 0.42,
          post: 0.35,
          rocks_deco: 0.65,
          fence_gate: 0.85,
          fence: 0.85,
          fence_broken: 0.85
        };

        // 1.A Camada de Terrenos / Solo Base e Bordas do Mapa (respeita recorte 'void' nas bordas do Ato/Masmorra)
        if (Array.isArray(savedMapResult.data.terrainGrid)) {
          const terrainLayerGroup = new THREE.Group();
          terrainLayerGroup.name = `Camada_Terrenos_${sceneDesc?.id || 'bioma'}`;
          terrainLayerGroup.userData = { isTerrainLayer: true };

          const terrainTypeToAsset = {
            dark_grass: { modelId: 'terreno_dark_grass', name: 'terreno_dark_grass.glb', path: '../town-builder/assets/packs/ato1_floresta/vias/terreno_dark_grass.glb', color: 0x151e16 },
            dirt: { modelId: 'terreno_dirt', name: 'terreno_dirt.glb', path: '../town-builder/assets/packs/ato1_floresta/vias/terreno_dirt.glb', color: 0x261d16 },
            cobblestone: { modelId: 'terreno_cobblestone', name: 'terreno_cobblestone.glb', path: '../town-builder/assets/packs/ato1_floresta/vias/terreno_cobblestone.glb', color: 0x24262c },
            corrupted_soil: { modelId: 'terreno_corrupted_soil', name: 'terreno_corrupted_soil.glb', path: '../town-builder/assets/packs/ato1_floresta/vias/terreno_corrupted_soil.glb', color: 0x221529 },
            butcher_stone: { modelId: 'talho_int_piso_pedra_1x1', name: 'talho_int_piso_pedra_1x1.glb', path: '../town-builder/assets/packs/ato2_talho/interiores/talho_int_piso_pedra_1x1.glb', color: 0x1e2028 },
            // Malice (dark) · paleta urbana e residencial — espelha DARK_TERRAIN em apps/dark/js/main.js
            assoalho_madeira: { modelId: 'dark_assoalho_madeira_1x1', color: 0x2b1e16 },
            ladrilho_frio: { modelId: 'dark_ladrilho_frio_1x1', color: 0x222a33 },
            tapete_gasto: { modelId: 'dark_tapete_gasto_1x1', color: 0x3b171e },
            concreto_interno: { modelId: 'dark_concreto_interno_1x1', color: 0x1e232b },
            asfalto: { modelId: 'dark_asfalto_rachado_1x1', color: 0x0f1116 },
            calcada: { modelId: 'dark_calcada_meiofio_1x1', color: 0x1b2029 },
            faixa: { modelId: 'dark_faixa_pedestre_1x1', color: 0x524118 },
            oleo: { modelId: 'dark_poca_oleo_1x1', color: 0x050609 },
            bueiro: { modelId: 'dark_bueiro_1x1', color: 0x151921 },
            sangue: { modelId: 'dark_mancha_sangue_1x1', color: 0x2b040c },
            grama: { modelId: 'dark_grama_urbana_1x1', color: 0x243e22 },
            grama_parque: { modelId: 'dark_grama_parque_1x1', color: 0x2d5427 }
          };
          const defaultTerrain = gridGovLoad.terreno_padrao || (isMetricProject ? 'asfalto' : 'dark_grass');

          const tGrid = savedMapResult.data.terrainGrid;
          const tileGeom = new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.14, TILE_SIZE * 0.98);
          const matByType = {};

          for (let gx = 0; gx < tGrid.length; gx++) {
            const colArr = tGrid[gx];
            if (!Array.isArray(colArr)) continue;
            for (let gy = 0; gy < colArr.length; gy++) {
              const cell = colArr[gy];
              const tType = cell?.terreno || defaultTerrain;
              // Células 'void' representam o Abismo fora das bordas do Ato/Masmorra: jamais instanciam piso!
              if (tType === 'void') continue;

              const assetInfo = terrainTypeToAsset[tType] || terrainTypeToAsset[defaultTerrain] || terrainTypeToAsset.dark_grass;
              const isAdjacentToVoid =
                tGrid[gx - 1]?.[gy]?.terreno === 'void' ||
                tGrid[gx + 1]?.[gy]?.terreno === 'void' ||
                tGrid[gx]?.[gy - 1]?.terreno === 'void' ||
                tGrid[gx]?.[gy + 1]?.terreno === 'void';
              const isSpecialTile = tType !== 'dark_grass';
              const isSampledGrass = (gx % 2 === 0 && gy % 2 === 0) || isAdjacentToVoid;
              if (!isMetricProject && !isSpecialTile && !isSampledGrass) continue;

              if (!matByType[tType]) {
                matByType[tType] = new THREE.MeshStandardMaterial({
                  color: assetInfo.color,
                  roughness: tType === 'oleo' ? 0.25 : 0.92,
                  metalness: tType === 'oleo' ? 0.4 : 0.06
                });
              }
              const tileMesh = new THREE.Mesh(tileGeom, matByType[tType]);
              tileMesh.name = `${assetInfo.modelId}_${gx}_${gy}`;
              const wx = (gx - GRID_HALF) * TILE_SIZE;
              const wz = (gy - GRID_HALF) * TILE_SIZE;
              const elev = Number(cell?.elevacao) || 0;
              tileMesh.position.set(wx, -0.07 + elev, wz);
              tileMesh.receiveShadow = true;
              tileMesh.userData = {
                isTerrainTile: true,
                modelId: assetInfo.modelId,
                terrainType: tType,
                gridCoords: { col: gx, row: gy }
              };
              terrainLayerGroup.add(tileMesh);
            }
          }

          if (terrainLayerGroup.children.length > 0) {
            sceneGroup.add(terrainLayerGroup);
          }
        }

        for (const nodeEntry of mapNodes) {
          if (nodeEntry.category === 'HERO' || nodeEntry.instanceId === 'player_hero_spawner') {
            continue; // PlayerHero é renderizado de forma canônica e interativa por this.viewer.renderPlayerHero()
          }

          // Inimigos são entidades dinâmicas geradas e duplicadas via código (spawnDynamicInfected em apps/dark/js/main.js),
          // nunca estátuas estáticas embutidas no mapa de arquitetura e cenário.
          const cleanNodeId = String(nodeEntry.modelId || nodeEntry.name || '').replace(/\.[^/.]+$/, '').toLowerCase();
          if (game === 'dark' && (
            nodeEntry.category === 'INIMIGO' ||
            nodeEntry.category === 'LEGIAO' ||
            nodeEntry.category === 'INIMIGOS' ||
            cleanNodeId.includes('infectado') ||
            cleanNodeId.includes('monstro')
          )) {
            continue;
          }
          const liveCatItem = this.catalog.items.find(
            (it) => String(it.modelId || it.name || '').replace(/\.[^/.]+$/, '').toLowerCase() === cleanNodeId
          );
          let effectivePath = liveCatItem?.path || nodeEntry.path;
          let effectiveFormat = liveCatItem?.format || nodeEntry.format || 'glb';
          let effectiveName = liveCatItem?.name || nodeEntry.name;
          if (!effectivePath && cleanNodeId === 'cavaleiro_negro') {
            effectivePath = './assets/models/cavaleiro_negro.glb';
            effectiveFormat = 'glb';
          }

          const pos = nodeEntry.transform?.position || nodeEntry.position || [0, 0, 0];
          const rot = nodeEntry.transform?.rotation || nodeEntry.rotation || [0, 0, 0];
          const scl = nodeEntry.transform?.scale || nodeEntry.scale || [1, 1, 1];

          const posX = Array.isArray(pos) ? Number(pos[0] || 0) : Number(pos.x || 0);
          const posY = Array.isArray(pos) ? Number(pos[1] || 0) : Number(pos.y || 0);
          const posZ = Array.isArray(pos) ? Number(pos[2] || 0) : Number(pos.z || 0);

          const rotX = Array.isArray(rot) ? Number(rot[0] || 0) : Number(rot.x || 0);
          const rotY = Array.isArray(rot) ? Number(rot[1] || 0) : Number(rot.y || 0);
          const rotZ = Array.isArray(rot) ? Number(rot[2] || 0) : Number(rot.z || 0);

          const sclX = Array.isArray(scl) ? Number(scl[0] || 1) : (typeof scl === 'number' ? scl : Number(scl.x || 1));
          const sclY = Array.isArray(scl) ? Number(scl[1] || 1) : (typeof scl === 'number' ? scl : Number(scl.y || 1));
          const sclZ = Array.isArray(scl) ? Number(scl[2] || 1) : (typeof scl === 'number' ? scl : Number(scl.z || 1));

          try {
            let cachedEntry = templateCache.get(cleanNodeId);
            if (!cachedEntry && !cleanNodeId.startsWith('town_') && !cleanNodeId.startsWith('dark_town_') && liveCatItem?.sourceGlb !== 'low_poly_small_town.glb') {
              cachedEntry = templateCache.get(effectivePath);
            }

            // Suporte Canônico para extração modular atômica do pacote low_poly_small_town.glb
            if (!cachedEntry && (cleanNodeId.startsWith('town_') || cleanNodeId.startsWith('dark_town_') || liveCatItem?.sourceGlb === 'low_poly_small_town.glb')) {
              let townGltfParsed = templateCache.get('__town_master_parsed__');
              if (!townGltfParsed) {
                const buffer = await this.fileStore.getModelArrayBuffer('data/low_poly_small_town.glb');
                if (buffer) {
                  townGltfParsed = await this._parseModelBuffer(buffer, 'glb', 'low_poly_small_town.glb');
                  templateCache.set('__town_master_parsed__', townGltfParsed);
                }
              }

              if (townGltfParsed) {
                const modelToSourceNode = {
                  town_house_01: 'house01_1_3',
                  town_house_02: 'house02_1_18',
                  town_house_03: 'house03_1_7',
                  town_barrack_01: 'barrack01_1_47',
                  town_barrack_02: 'barrack02_1_49',
                  town_barrack_03: 'barrack03_1_51',
                  town_barrack_04: 'barrack04_1_20',
                  town_barn_01: 'barn01_1_16',
                  town_barn_02: 'barn01_2_39',
                  town_barn_03: 'barn03_1_9',
                  town_van_ambulance: 'van_1_200',
                  town_van_cargo: 'van_2_202',
                  town_truck_01: 'truck01_1_88',
                  town_trailer_01: 'trailer01_1_96',
                  town_container_01: 'container01_1_86',
                  town_container_02: 'container02_1_105',
                  town_container_03: 'container03_1_94',
                  town_generator_01: 'generator01_1_90',
                  town_watertank_01: 'watertank01_1_84',
                  town_utilitybox_01: 'utilitybox01_1_92',
                  town_fence_01: 'fence01_1_134',
                  town_fence_02: 'fence02_1_136',
                  town_street_lamp: 'StreetLamps_217',
                  town_pylon_pole: 'pole_8_174',
                  town_bench_01: 'bench01_1_176',
                  town_sign_01: 'sign01_1_188',
                  town_tree_01: 'Object_16',
                  town_tree_02: 'Object_17'
                };

                const targetSrc = liveCatItem?.sourceNode ||
                                  modelToSourceNode[cleanNodeId] ||
                                  modelToSourceNode[cleanNodeId.replace(/^dark_/, '')] ||
                                  cleanNodeId;
                const cleanKey = targetSrc.replace(/^dark_town_/, '').replace(/^town_/, '').toLowerCase();

                let targetSubNode = null;
                townGltfParsed.traverse(n => {
                  if (targetSubNode || !n.name) return;
                  const nn = n.name.toLowerCase();
                  if (nn === cleanKey || nn === targetSrc.toLowerCase()) {
                    targetSubNode = n;
                  }
                });

                if (!targetSubNode) {
                  townGltfParsed.traverse(n => {
                    if (targetSubNode || !n.name) return;
                    const nn = n.name.toLowerCase();
                    if (nn.startsWith(cleanKey) || nn.includes(`_${cleanKey}`)) {
                      targetSubNode = n;
                    }
                  });
                }

                if (targetSubNode) {
                  const clonedSub = targetSubNode.clone(true);
                  clonedSub.position.set(0, 0, 0);
                  clonedSub.rotation.set(0, 0, 0);
                  clonedSub.scale.set(1, 1, 1);
                  clonedSub.updateMatrixWorld(true);

                  const bbox = new THREE.Box3().setFromObject(clonedSub);
                  const center = bbox.getCenter(new THREE.Vector3());
                  const minY = bbox.min.y;

                  const wrapper = new THREE.Group();
                  wrapper.name = cleanNodeId;
                  clonedSub.position.x = -center.x;
                  clonedSub.position.z = -center.z;
                  clonedSub.position.y = -minY;
                  wrapper.add(clonedSub);

                  const dims = {
                    x: Math.max(0.1, bbox.max.x - bbox.min.x),
                    y: Math.max(0.1, bbox.max.y - bbox.min.y),
                    z: Math.max(0.1, bbox.max.z - bbox.min.z)
                  };

                  cachedEntry = { templateNode: wrapper, dimensions: dims };
                  templateCache.set(cleanNodeId, cachedEntry);
                }
              }
            }

            if (!cachedEntry && effectivePath) {
              const isTownPack = cleanNodeId.startsWith('town_') || cleanNodeId.startsWith('dark_town_') ||
                                 liveCatItem?.sourceGlb === 'low_poly_small_town.glb' ||
                                 effectivePath.includes('low_poly_small_town');
              if (isTownPack) {
                console.warn(`[Orchestrator] Peça '${cleanNodeId}' do pacote low_poly_small_town não mapeada. Criando placeholder isolado para evitar duplicação do pack.`);
                const fallbackMesh = this._createProceduralPlaceholder(effectiveName || cleanNodeId, posX, posZ);
                cachedEntry = { templateNode: fallbackMesh, dimensions: { x: 2, y: 2, z: 2 } };
                templateCache.set(cleanNodeId, cachedEntry);
              } else {
                const buffer = await this.fileStore.getModelArrayBuffer(effectivePath);
                const parsedObj = await this._parseModelBuffer(buffer, effectiveFormat, effectiveName);
                if (parsedObj) {
                  // Proteção anti-recursão: se um GLB em cache tiver herdado acidentalmente uma MasterScene ou Camada_Terrenos inteira, expurga-a
                  const nestedScenes = [];
                  parsedObj.traverse((c) => {
                    if (c !== parsedObj && ((c.name || '').startsWith('MasterScene_') || (c.name || '').startsWith('Camada_Terrenos_'))) {
                      nestedScenes.push(c);
                    }
                  });
                  for (const ns of nestedScenes) {
                    if (ns.parent) ns.parent.remove(ns);
                  }

                  const isGLTF = (effectiveFormat || '').toLowerCase() === 'glb' || (effectiveFormat || '').toLowerCase() === 'gltf' || (effectiveName || '').toLowerCase().endsWith('.glb');
                  const meta = this.viewer.sanitizeAndEnhanceModel(parsedObj, effectiveName || effectivePath, isGLTF);
                  const centeredWrapper = new THREE.Group();
                  centeredWrapper.name = `centered_${nodeEntry.modelId || effectiveName}`;
                  centeredWrapper.add(parsedObj);
                  centeredWrapper.updateMatrixWorld(true);
                  cachedEntry = { templateNode: centeredWrapper, dimensions: meta.dimensions };
                  templateCache.set(effectivePath, cachedEntry);
                }
              }
            }

            const subNode = cachedEntry ? cachedEntry.templateNode.clone(true) : null;
            if (subNode) {
              subNode.name = effectiveName || nodeEntry.modelId;
              const cleanId = String(nodeEntry.modelId || nodeEntry.name || '').toLowerCase().replace(/\.[^/.]+$/, '');
              const fpRaw = String(nodeEntry.footprint || '1x1').toLowerCase().replace(/×/g, 'x');
              const [fpW, fpH] = fpRaw.split('x').map(n => parseInt(n, 10) || 1);

              const isFlora =
                (nodeEntry.category === 'NATUREZA' || nodeEntry.subpack === 'NATUREZA') ||
                cleanId.startsWith('arvore_') ||
                cleanId.startsWith('flora_') ||
                ['tree', 'pine', 'oak', 'flowers', 'stump'].includes(cleanId);

              const ehAdereco =
                (nodeEntry.category === 'ADERECOS' || nodeEntry.subpack === 'ADERECOS') ||
                Object.prototype.hasOwnProperty.call(ESCALAS_ADERECOS_INDIVIDUAIS, cleanId);

              let targetRatio = (fpW > 1 || fpH > 1) ? 0.88 : 0.86;
              if (ehAdereco) {
                targetRatio = ESCALAS_ADERECOS_INDIVIDUAIS[cleanId] || 0.55;
              }

              const dims = cachedEntry.dimensions || { x: 2, y: 2, z: 2 };
              const targetWidth = TILE_SIZE * fpW * targetRatio;
              const targetDepth = TILE_SIZE * fpH * targetRatio;
              const scaleX = targetWidth / Math.max(0.001, dims.x);
              const scaleZ = targetDepth / Math.max(0.001, dims.z);

              const gx = nodeEntry.gridCoords?.col ?? Math.round((posX + 46) / 4);
              const gy = nodeEntry.gridCoords?.row ?? Math.round((posZ + 46) / 4);
              const fatorOrg = isFlora ? (0.91 + ((gx * 19 + gy * 43) % 18) * 0.01) : 1.0;

              let escalaCalculada = Math.min(scaleX, scaleZ) * fatorOrg;

              if (cleanId.startsWith('talho_')) {
                // Cripta Modular do Talho: escala métrica uniforme canônica (1 tile de 4.0m = 200cm Blender -> fator 0.02)
                // Garante que paredes retas (200cm), quinas em L, portais e pilares tenham a exata mesma altura, espessura e continuidade de linha!
                if (cleanId === 'talho_int_piso_ritual_torus_4x4') {
                  escalaCalculada = (TILE_SIZE * 4 * 0.96) / Math.max(0.001, dims.x, dims.z);
                } else if (Math.max(dims.x, dims.y, dims.z) > 20) {
                  escalaCalculada = TILE_SIZE / 200.0;
                } else {
                  const targetSpan = TILE_SIZE * Math.max(fpW, fpH) * 0.96;
                  escalaCalculada = targetSpan / Math.max(0.001, dims.x, dims.z);
                }
              }

              // Teto Estético de Altura para Flora (proporcional ao ThreeMapEngine: 34u / 5 = 6.8m em TILE_SIZE=4)
              if (isFlora && dims.y > 0) {
                const maxAlturaFlora = (fpW >= 4 || fpH >= 4) ? 6.8 : ((fpW >= 2 || fpH >= 2) ? 5.6 : 5.0);
                if (dims.y * escalaCalculada > maxAlturaFlora) {
                  escalaCalculada = (maxAlturaFlora / dims.y) * fatorOrg;
                }
              }

              const offsetX = isMetricProject ? 0 : (fpW - 1) * (TILE_SIZE / 2);
              const offsetZ = isMetricProject ? 0 : (fpH - 1) * (TILE_SIZE / 2);
              if (isMetricProject) {
                // GLBs do Malice já são métricos: o BONE mostra exatamente o que o runtime desenhará.
                escalaCalculada = 1.0;

                // CORRECAO CRITICA: Personagens FBX (ex: monstro_01, arrastador, ceifador) vêm do Mixamo em centimetros (~180 unidades)
                // Se a malha for FBX ou tiver altura superior a 15 metros, normaliza para estatura humana padrao (2.1m)!
                const isFBXCharacter = (effectiveFormat === 'fbx') ||
                  cleanId.includes('monstro') || cleanId.includes('arrastador') || cleanId.includes('ceifador') ||
                  (dims.y > 15 && (nodeEntry.category === 'INIMIGO' || nodeEntry.category === 'LEGIAO'));

                if (isFBXCharacter) {
                  // Mixamo/Synty FBX em centímetros (~144u): fator métrico uniforme canônico 0.0095
                  // Evita que zumbis rastejantes (dims.y pequeno) explodam para 8 metros de comprimento!
                  escalaCalculada = 0.0095;
                }
                subNode.name = nodeEntry.name || nodeEntry.instanceId || nodeEntry.modelId;
              }

              subNode.userData = {
                modelId: nodeEntry.modelId,
                gridObjectId: nodeEntry.gridObjectId || nodeEntry.modelId,
                instanceId: nodeEntry.instanceId,
                footprint: nodeEntry.footprint,
                gridCoords: nodeEntry.gridCoords,
                calibOffset: [offsetX, 0, offsetZ],
                calibScale: escalaCalculada,
                ...(Array.isArray(nodeEntry.luzes) && nodeEntry.luzes.length ? { luzes: nodeEntry.luzes } : {})
              };

              subNode.traverse((child) => {
                if (child.isMesh) {
                  child.castShadow = true;
                  child.receiveShadow = true;
                  if (child.material && typeof child.material.clone === 'function') {
                    child.material = child.material.clone();
                  }
                }
              });

              subNode.scale.set(
                sclX * escalaCalculada,
                sclY * escalaCalculada,
                sclZ * escalaCalculada
              );
              subNode.position.set(posX + offsetX, posY, posZ + offsetZ);
              subNode.rotation.set(rotX, rotY, rotZ);

              // Instancia luzes PBR do nó no BONE (ex: poste de sódio, tambor de fogo)
              if (Array.isArray(nodeEntry.luzes)) {
                nodeEntry.luzes.forEach(l => {
                  const [ox, oy, oz] = l.offset || [0, 2.0, 0];
                  if (l.tipo === 'SpotLight3D') {
                    const spot = new THREE.SpotLight(new THREE.Color(l.cor || 0xf59e0b), l.energia || 3.0, l.alcance || 18.0, ((l.spotAngle || 45) * Math.PI) / 180, 0.4, 1.2);
                    spot.position.set(ox, oy, oz);
                    spot.target.position.set(ox, 0, oz);
                    spot.castShadow = l.sombras !== false;
                    subNode.add(spot);
                    subNode.add(spot.target);
                  } else {
                    const omni = new THREE.PointLight(new THREE.Color(l.cor || 0xef4444), l.energia || 2.5, l.alcance || 12.0);
                    omni.position.set(ox, oy, oz);
                    omni.castShadow = l.sombras !== false;
                    subNode.add(omni);
                  }
                });
              }

              subNode.updateMatrixWorld(true);
              sceneGroup.add(subNode);
            }
          } catch (e) {
            const fallbackMesh = this._createProceduralPlaceholder(nodeEntry.name || nodeEntry.modelId, posX, posZ);
            fallbackMesh.userData = { modelId: nodeEntry.modelId, instanceId: nodeEntry.instanceId };
            sceneGroup.add(fallbackMesh);
          }
        }
      } else {
        // 2. Geração inicial estruturada se não houver mapa salvo ainda
        let itemsToLoad = [];
        if (game === 'dungeon') {
          itemsToLoad = this.catalog.items.filter(i => 
            (i.modelId || '').startsWith('talho_') ||
            (i.name || '').startsWith('talho_') ||
            (i.path || '').includes('talho_') ||
            i.act === 'ATO_II' ||
            i.act === 'ato_2'
          );
          if (itemsToLoad.length === 0) {
            itemsToLoad = [...this.catalog.items];
          }
        } else {
          itemsToLoad = this.catalog.items.filter(i => 
            i.act === 'ATO_I' || 
            i.act === 'ato_1' || 
            (i.slot_id && i.slot_id.startsWith('ATO1_')) ||
            (i.modelId || '').startsWith('arvore_') ||
            (i.modelId || '').startsWith('casa_') ||
            (i.modelId || '').startsWith('torre_')
          );
          if (itemsToLoad.length === 0) {
            itemsToLoad = [...this.catalog.items];
          }
        }

        const itemsCount = Math.min(itemsToLoad.length, 16);
        this.logScanner(`Carregando ${itemsCount} nós canônicos para a Cena Master (${game.toUpperCase()})...`, 'log-system');

        const cols = 4;
        const spacing = 12;

        for (let idx = 0; idx < itemsCount; idx++) {
          const item = itemsToLoad[idx];
          const gridCol = idx % cols;
          const gridRow = Math.floor(idx / cols);
          const posX = (gridCol - (cols - 1) / 2) * spacing;
          const posZ = (gridRow - (cols - 1) / 2) * spacing;

          try {
            const buffer = await this.fileStore.getModelArrayBuffer(item.path);
            const parsedObj = await this._parseModelBuffer(buffer, item.format, item.name);
            if (parsedObj) {
              const isGLTF = (item.format || '').toLowerCase() === 'glb' || (item.format || '').toLowerCase() === 'gltf';
              this.viewer.sanitizeAndEnhanceModel(parsedObj, item.name || item.path, isGLTF);
              const subNode = new THREE.Group();
              subNode.name = item.name || item.modelId || item.id;
              subNode.add(parsedObj);
              subNode.userData = {
                modelId: item.modelId,
                instanceId: `${item.modelId}_${idx}`,
                footprint: item.footprint
              };
              subNode.position.set(posX, 0, posZ);
              subNode.updateMatrixWorld(true);
              sceneGroup.add(subNode);
            }
          } catch (e) {
            console.warn(`[Orquestrador] Usando marcador procedimental PBR para peça ${item.name || item.id}:`, e);
            const fallbackMesh = this._createProceduralPlaceholder(item.name || item.id, posX, posZ);
            fallbackMesh.userData = { modelId: item.modelId, instanceId: `${item.modelId}_${idx}` };
            sceneGroup.add(fallbackMesh);
          }
        }
      }

      if (runId !== this._orchestrateRunId) {
        return;
      }

      if (sceneGroup.children.length === 0) {
        throw new Error('Nenhum nó pôde ser instanciado.');
      }

      // Garante que nenhuma MasterScene ou modelo solo anterior permaneça duplicado ou órfão na cena Three.js
      this.viewer.clearModel();
      const orphanMeshes = this.viewer.scene.children.filter(c => {
        if (!c) return false;
        if (c.isCamera || c.isLight || c.isGridHelper || c.name === 'CustomLightNodesGroup' || c === this.viewer.transformControls) return false;
        return true;
      });
      for (const orphan of orphanMeshes) {
        orphan.traverse((child) => {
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
        this.viewer.scene.remove(orphan);
      }

      this.viewer.currentModel = sceneGroup;
      sceneGroup.traverse((child) => {
        if (child.isMesh && child.material) {
          this.viewer.originalMaterials.set(child, Array.isArray(child.material) ? [...child.material] : child.material);
        }
      });
      this.viewer.scene.add(sceneGroup);
      this.viewer.fitCameraToModel(sceneGroup);

      // Instancia a representação física canônica do PlayerHero no Santuário/Cena Master
      if (typeof this.viewer.renderPlayerHero === 'function') {
        const pCfg = this.sceneDockUI ? this.sceneDockUI._getPlayerConfig() : (sceneGroup.userData.playerConfig || {});
        pCfg.game = game;
        this.viewer.renderPlayerHero(pCfg);
      }

      const dropzone = document.getElementById('dropzoneOverlay');
      if (dropzone) dropzone.style.display = 'none';

      this._syncBoneOutliner();
      if (this.sceneTreeUI) this.sceneTreeUI.render();
      if (this.sceneDockUI) {
        this.sceneDockUI.selectedNodeId = null;
        this.sceneDockUI.selectedNodeType = null;
        this.sceneDockUI.render();
      }

      // Limpa os resíduos da ficha do modelo solo anterior no Inspetor Direito
      const titleInsp = document.getElementById('nodeInspectorHeaderTitle');
      const badgeInsp = document.getElementById('nodeInspectorHeaderBadge');
      const bodyInsp = document.getElementById('nodeInspectorBody');
      const specFileName = document.getElementById('specFileName');
      const specFileSize = document.getElementById('specFileSize');

      if (titleInsp) titleInsp.textContent = `🏛️ ${sceneDesc?.nome || game.toUpperCase()}`;
      if (badgeInsp) {
        badgeInsp.textContent = 'Cena Godot 4';
        badgeInsp.style.color = '#fbbf24';
      }
      if (bodyInsp) {
        bodyInsp.innerHTML = `
          <div style="color: #64748b; font-size: 0.68rem; text-align: center; padding: 12px 6px;">
            Cena Master <strong>${sceneDesc?.nome || game.toUpperCase()}</strong> ativa.<br/>
            Selecione um nó na Árvore da Cena (Scene Tree) para editar suas propriedades ao vivo no motor.
          </div>
        `;
      }
      if (specFileName) specFileName.textContent = sceneDesc?.arquivo_mapa || `${game}_scene.json`;
      if (specFileSize) specFileSize.textContent = `${sceneGroup.children.length} nós vivos`;

      this.logScanner(`Cena Master '${sceneDesc?.nome || game.toUpperCase()}' montada com ${sceneGroup.children.length} bones interativos! Clique em qualquer peça no visor para editar.`, 'log-success');
      this.modal.showToast(`Cena montada (${sceneGroup.children.length} bones editáveis)!`, 'gold');
    } catch (err) {
      console.error('[Orquestrador] Erro ao montar cena:', err);
      this.modal.showToast(`Erro ao montar cena: ${err.message}`, 'blood');
      this.logScanner(`Erro na orquestração: ${err.message}`, 'log-warn');
    }
  }

  _createProceduralPlaceholder(name, posX, posZ) {
    const size = 3;
    const geom = new THREE.BoxGeometry(size, size, size);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x242d3d,
      roughness: 0.7,
      metalness: 0.3,
      wireframe: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = name;
    mesh.position.set(posX, size / 2, posZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  async _parseModelBuffer(buffer, format, name) {
    if (!buffer || buffer.byteLength === 0) return null;
    const detected = this.viewer?._detectFormatFromBuffer
      ? this.viewer._detectFormatFromBuffer(buffer, name || `model.${format || 'glb'}`)
      : (format || (name || '').split('.').pop() || '').toLowerCase();
    const ext = (detected || format || (name || '').split('.').pop() || '').toLowerCase();

    if (ext === 'glb' || ext === 'gltf') {
      return new Promise((resolve, reject) => {
        const loader = new THREE.GLTFLoader();
        loader.parse(buffer, '', (gltf) => {
          resolve(gltf.scene || (gltf.scenes && gltf.scenes[0]) || null);
        }, reject);
      });
    } else if (ext === 'fbx') {
      const loader = new THREE.FBXLoader();
      return loader.parse(buffer, '');
    } else if (ext === 'png' || ext === 'webp' || ext === 'jpg' || ext === 'jpeg') {
      // Suporte nativo a 2.5D PNG Billboard dentro da Camada do Ato
      return new Promise((resolve) => {
        const mime = ext === 'webp' ? 'image/webp' : 'image/png';
        const blobUrl = (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
          ? URL.createObjectURL(new Blob([buffer], { type: mime }))
          : name;
        const texLoader = new THREE.TextureLoader();
        texLoader.load(blobUrl, (texture) => {
          if (blobUrl.startsWith('blob:') && typeof URL.revokeObjectURL === 'function') {
            URL.revokeObjectURL(blobUrl);
          }
          texture.encoding = THREE.sRGBEncoding;
          const imgW = (texture.image && texture.image.width) || 256;
          const imgH = (texture.image && texture.image.height) || 256;
          const aspect = imgW / Math.max(1, imgH);
          const alturaQuad = 4.2;
          const larguraQuad = alturaQuad * aspect;

          const geomA = new THREE.PlaneGeometry(larguraQuad, alturaQuad);
          geomA.translate(0, alturaQuad / 2, 0);
          const geomB = new THREE.PlaneGeometry(larguraQuad, alturaQuad);
          geomB.translate(0, alturaQuad / 2, 0);
          geomB.rotateY(Math.PI / 2);

          const mat = new THREE.MeshStandardMaterial({
            map: texture,
            transparent: true,
            alphaTest: 0.45,
            side: THREE.DoubleSide,
            roughness: 0.85,
            metalness: 0.05
          });

          const group = new THREE.Group();
          group.name = `billboard_25d_${(name || 'sprite').replace(/\.[^/.]+$/, '')}`;
          const meshA = new THREE.Mesh(geomA, mat);
          const meshB = new THREE.Mesh(geomB, mat);
          meshA.castShadow = true;
          meshA.receiveShadow = true;
          meshB.castShadow = true;
          meshB.receiveShadow = true;
          meshA.userData = { isBillboard: true, isFlora: true };
          meshB.userData = { isBillboard: true, isFlora: true };
          group.add(meshA, meshB);
          group.userData = { isBillboard: true, isFlora: true };
          resolve(group);
        }, undefined, () => resolve(null));
      });
    }
    return null;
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
      this.modal.showToast('Nenhum arquivo 3D (.fbx, .glb, .gltf) ou Billboard (.png, .webp) encontrado.', 'blood');
      return;
    }

    this.catalog.setFiles(fileEntries);
    this.listUI.render();

    const dropzone = document.getElementById('dropzoneOverlay');
    if (dropzone) {
      dropzone.style.display = 'none';
    }

    const firstItem = this.catalog.getSelectedItem();
    if (firstItem) {
      this.loadModelIntoViewer(firstItem);
    }

    this.modal.showToast(`${fileEntries.length} modelos catalogados de '${res.folderName}'`, 'success');
  }

  // ================= VIEWPORT HUD =================

  _bindViewportHUD() {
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

    const btnColliders = document.getElementById('btnColliders');
    if (btnColliders) {
      btnColliders.addEventListener('click', () => {
        const count = this.viewer.toggleSceneColliders();
        const isActive = this.viewer.showColliders;
        btnColliders.classList.toggle('active', isActive);
        const modeSel = document.getElementById('selectWorkMode');
        if (isActive) {
          if (modeSel) modeSel.value = 'collider';
          this._renderSurgicalModeHud('collider');
          this.modal.showToast(`🛡️ Colisores Físicos Ativos (${count} CollisionShape3D)`, 'success');
        } else {
          if (modeSel && modeSel.value === 'collider') modeSel.value = 'object';
          this._renderSurgicalModeHud('object');
          this.modal.showToast('🛡️ Colisores Físicos ocultados', 'gold');
        }
      });
    }

    const btnShaderFX = document.getElementById('btnShaderFX');
    if (btnShaderFX) {
      btnShaderFX.addEventListener('click', () => {
        const modeSel = document.getElementById('selectWorkMode');
        const isGoingShader = !btnShaderFX.classList.contains('active');
        btnShaderFX.classList.toggle('active', isGoingShader);
        if (isGoingShader) {
          if (modeSel) modeSel.value = 'shader_fx';
          this._renderSurgicalModeHud('shader_fx');
          this.modal.showToast('🔮 Modo Shaders & FX (TSL / GLSL) Ativo', 'gold');
        } else {
          this.viewer.applyHorrorShaderPreset('none');
          if (modeSel && modeSel.value === 'shader_fx') modeSel.value = 'object';
          this._renderSurgicalModeHud('object');
          this.modal.showToast('Materiais PBR originais restaurados', 'gold');
        }
      });
    }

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
        this.modal.showToast(`Intensidade da Luz: ${e.target.options[e.target.selectedIndex].text}`, 'gold');
      });
    }
  }

  _clearSurgicalHudListeners() {
    if (Array.isArray(this._surgicalHudListeners)) {
      for (const { el, ev, fn } of this._surgicalHudListeners) {
        if (el) el.removeEventListener(ev, fn);
      }
    }
    this._surgicalHudListeners = [];
  }

  _addSurgicalHudListener(el, ev, fn) {
    if (!el) return;
    if (!Array.isArray(this._surgicalHudListeners)) this._surgicalHudListeners = [];
    el.addEventListener(ev, fn);
    this._surgicalHudListeners.push({ el, ev, fn });
  }

  /**
   * Renderiza a barra flutuante cirúrgica para os modos Collider, Shader FX, Ambience e Optimizer
   */
  _renderSurgicalModeHud(mode) {
    const hud = document.getElementById('surgicalModeHud');
    if (!hud) return;

    this._clearSurgicalHudListeners();

    if (!['collider', 'shader_fx', 'ambience', 'optimizer'].includes(mode)) {
      hud.style.display = 'none';
      hud.innerHTML = '';
      return;
    }

    hud.style.display = 'flex';
    const btnStyle = 'padding: 3px 9px; font-size: 0.68rem; border-radius: 999px; border: 1px solid #334155; background: #151926; color: #e2e8f0; cursor: pointer; font-weight: 600;';

    if (mode === 'collider') {
      const count = this.viewer.generateSceneColliders(this.viewer.activeColliderShapeMode || 'auto');
      hud.innerHTML = `
        <span style="color: #a3e635; font-weight: bold;">🛡️ Colisores (${count}):</span>
        <button data-col-shape="auto" style="${btnStyle} border-color: #a3e635; color: #a3e635;">⚡ Auto Hull</button>
        <button data-col-shape="capsule" style="${btnStyle}">💊 Cápsula</button>
        <button data-col-shape="cylinder" style="${btnStyle}">🛢️ Cilindro</button>
        <button data-col-shape="box" style="${btnStyle}">📦 Caixa AABB</button>
        <button data-col-shape="convex" style="${btnStyle}">💎 Convex Hull</button>
        <button id="btnHudHideColliders" style="${btnStyle} color: #f87171;">✕ Ocultar</button>
      `;

      hud.querySelectorAll('[data-col-shape]').forEach(btn => {
        this._addSurgicalHudListener(btn, 'click', () => {
          const shape = btn.getAttribute('data-col-shape');
          const c = this.viewer.generateSceneColliders(shape);
          this.modal.showToast(`🛡️ ${c} colisores regenerados no formato '${shape.toUpperCase()}'`, 'success');
          this.logScanner(`[Modo Colisores] ${c} CollisionShape3D gerados (${shape}).`, 'log-success');
          this._renderSurgicalModeHud('collider');
        });
      });

      const btnHide = hud.querySelector('#btnHudHideColliders');
      this._addSurgicalHudListener(btnHide, 'click', () => {
        this.viewer.toggleSceneColliders(false);
        document.getElementById('btnColliders')?.classList.remove('active');
        const modeSel = document.getElementById('selectWorkMode');
        if (modeSel) modeSel.value = 'object';
        this._renderSurgicalModeHud('object');
      });

    } else if (mode === 'shader_fx') {
      hud.innerHTML = `
        <span style="color: #c084fc; font-weight: bold;">🔮 Shaders TSL:</span>
        <button data-shader-preset="void_dissolve" style="${btnStyle} border-color: #f43f5e; color: #fda4af;">🔥 Dissolvência Abissal</button>
        <button data-shader-preset="spectral_runes" style="${btnStyle} border-color: #38bdf8; color: #7dd3fc;">💠 Runas Espectrais</button>
        <button data-shader-preset="blood_pulse" style="${btnStyle} border-color: #dc2626; color: #fca5a5;">🩸 Pulsação Visceral</button>
        <button data-shader-preset="psx_grim" style="${btnStyle}">📺 PSX Grim</button>
        <button id="btnHudInspectTSL" style="${btnStyle} border-color: #fbbf24; color: #fbbf24;">📜 Código TSL</button>
        <button data-shader-preset="none" style="${btnStyle} color: #94a3b8;">↺ PBR Original</button>
      `;

      hud.querySelectorAll('[data-shader-preset]').forEach(btn => {
        this._addSurgicalHudListener(btn, 'click', () => {
          const preset = btn.getAttribute('data-shader-preset');
          const tslCode = this.viewer.applyHorrorShaderPreset(preset);
          if (preset === 'none') {
            this.modal.showToast('Materiais PBR originais restaurados', 'gold');
          } else {
            this.modal.showToast(`🔮 Shader '${preset}' compilado e ativo!`, 'gold');
            this.logScanner(`[Shader & FX Forge] Preset '${preset}' ativo. Clique em '📜 Código TSL' para inspecionar o módulo WebGPU.`, 'log-gold');
          }
        });
      });

      const btnTSL = hud.querySelector('#btnHudInspectTSL');
      this._addSurgicalHudListener(btnTSL, 'click', () => {
        const preset = this.viewer.activeShaderPreset || 'void_dissolve';
        const code = this.viewer.getTSLCodeForPreset(preset);
        const dock = document.getElementById('boneScannerDock');
        if (dock) dock.classList.remove('collapsed');
        this.logScanner(`=== [ORÁCULO THREE.JS MCP · TSL MODULE (${preset.toUpperCase()})] ===\n${code}`, 'log-cyan');
        this.modal.showToast('📜 Módulo TSL (three/tsl) impresso no Pipeline Scanner!', 'success');
      });

    } else if (mode === 'ambience') {
      hud.innerHTML = `
        <span style="color: #fbbf24; font-weight: bold;">🕯️ Ambiência & Pós-FX:</span>
        <button data-amb-preset="crypt_abyss" style="${btnStyle}">🌑 Cripta Abissal</button>
        <button data-amb-preset="blood_moon" style="${btnStyle} color: #fca5a5;">🩸 Lua de Sangue</button>
        <button data-amb-preset="dense_mist" style="${btnStyle} color: #7dd3fc;">🌫️ Névoa Densa</button>
        <button data-amb-preset="soul_bloom" style="${btnStyle} border-color: #38bdf8; color: #38bdf8;">✨ Bloom de Almas</button>
        <button data-amb-preset="film_grain" style="${btnStyle} border-color: #fbbf24; color: #fbbf24;">🎞️ Film Grain Lo-Fi</button>
      `;

      hud.querySelectorAll('[data-amb-preset]').forEach(btn => {
        this._addSurgicalHudListener(btn, 'click', () => {
          const preset = btn.getAttribute('data-amb-preset');
          this.viewer.applyAmbiencePreset(preset);
          this.modal.showToast(`🕯️ Ambiência '${preset}' aplicada ao Santuário!`, 'gold');
          this.logScanner(`[Modo Ambiência] Preset atmosférico '${preset}' aplicado.`, 'log-cyan');
        });
      });

    } else if (mode === 'optimizer') {
      const stats = this.viewer.auditAndOptimizeScene(false);
      hud.innerHTML = `
        <span style="color: #4ade80; font-weight: bold;">⚡ Otimizador Web (${stats.meshes} malhas · ${stats.triangles.toLocaleString()} Δ):</span>
        <button id="btnHudRunOptimize" style="${btnStyle} border-color: #4ade80; color: #4ade80;">🗜️ Dedup & Otimizar Draw Calls</button>
        <button id="btnHudReportMobile" style="${btnStyle} border-color: #38bdf8; color: #38bdf8;">📊 Relatório 60 FPS Mobile</button>
      `;

      const btnOpt = hud.querySelector('#btnHudRunOptimize');
      this._addSurgicalHudListener(btnOpt, 'click', () => {
        const res = this.viewer.auditAndOptimizeScene(true);
        this.modal.showToast(`⚡ Cena otimizada! Draw calls estimados: ${res.drawCallsBefore} ➔ ${res.drawCallsAfter} (${res.uniqueMaterials} materiais únicos)`, 'success');
        this.logScanner(`[Otimizador Web] Frustum Culling + BoundingSpheres + Material Dedup concluídos: Draw Calls ${res.drawCallsBefore} ➔ ${res.drawCallsAfter}.`, 'log-success');
        this._renderSurgicalModeHud('optimizer');
      });

      const btnRep = hud.querySelector('#btnHudReportMobile');
      this._addSurgicalHudListener(btnRep, 'click', () => {
        const res = this.viewer.auditAndOptimizeScene(false);
        const dock = document.getElementById('boneScannerDock');
        if (dock) dock.classList.remove('collapsed');
        const statusText = res.mobileReady ? '✅ APROVADO PARA 60 FPS MOBILE' : '⚠️ ATENÇÃO: RECOMENDADO LOD / DRACO';
        this.logScanner(`[AUDITORIA MOBILE] ${statusText} | Malhas: ${res.meshes} | Vértices: ${res.vertices.toLocaleString()} | Triângulos: ${res.triangles.toLocaleString()} | Candidatos a InstancedMesh: ${res.instancingCandidates}`, 'log-gold');
        this.modal.showToast(statusText, res.mobileReady ? 'success' : 'gold');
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

  _activateToolButton(activeId) {
    const ids = ['btnToolSelect', 'btnToolTranslate', 'btnToolRotate', 'btnToolScale'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', id === activeId);
    });
  }

  _syncTransformInputs(node) {
    const inputX = document.getElementById('inputCoordX');
    const inputY = document.getElementById('inputCoordY');
    const inputZ = document.getElementById('inputCoordZ');

    if (!node) {
      if (inputX) { inputX.disabled = true; inputX.value = '0.00'; }
      if (inputY) { inputY.disabled = true; inputY.value = '0.00'; }
      if (inputZ) { inputZ.disabled = true; inputZ.value = '0.00'; }
      return;
    }

    if (inputX) {
      inputX.disabled = false;
      inputX.value = node.position.x.toFixed(2);
    }
    if (inputY) {
      inputY.disabled = false;
      inputY.value = node.position.y.toFixed(2);
    }
    if (inputZ) {
      inputZ.disabled = false;
      inputZ.value = node.position.z.toFixed(2);
    }

    // Sincroniza campos do Inspetor Lateral Godot 4
    const isPlayer = (node === this.viewer?.playerHeroGroup);
    if (isPlayer) {
      const pX = document.getElementById('inspPlayerPosX');
      const pY = document.getElementById('inspPlayerPosY');
      const pZ = document.getElementById('inspPlayerPosZ');
      if (pX) pX.value = node.position.x.toFixed(2);
      if (pY) pY.value = node.position.y.toFixed(2);
      if (pZ) pZ.value = node.position.z.toFixed(2);
      if (this.viewer?.playerConfig) {
        this.viewer.playerConfig.position = [
          Number(node.position.x.toFixed(2)),
          Number(node.position.y.toFixed(2)),
          Number(node.position.z.toFixed(2))
        ];
      }
    } else {
      const eX = document.getElementById('inspEntityPosX');
      const eY = document.getElementById('inspEntityPosY');
      const eZ = document.getElementById('inspEntityPosZ');
      if (eX) eX.value = node.position.x.toFixed(2);
      if (eY) eY.value = node.position.y.toFixed(2);
      if (eZ) eZ.value = node.position.z.toFixed(2);
    }

    const rotDeg = Math.round(((node.rotation?.y || 0) * 180) / Math.PI);
    const rotInput = document.getElementById('inspEntityRotY');
    const rotVal = document.getElementById('valEntityRotY');
    if (rotInput) rotInput.value = rotDeg;
    if (rotVal) rotVal.textContent = `${rotDeg}°`;

    const sX = document.getElementById('inspEntityScaleX');
    const sY = document.getElementById('inspEntityScaleY');
    const sZ = document.getElementById('inspEntityScaleZ');
    if (sX) sX.value = (node.scale?.x || 1.0).toFixed(4);
    if (sY) sY.value = (node.scale?.y || 1.0).toFixed(4);
    if (sZ) sZ.value = (node.scale?.z || 1.0).toFixed(4);
  }

  handleFocusSelected() {
    let target = this.viewer?.selectedNode;

    if (!target && this.sceneDockUI && this.sceneDockUI.selectedNodeId) {
      if (this.sceneDockUI.selectedNodeType === 'root') {
        target = this.viewer.currentModel;
      } else if (this.viewer.currentModel) {
        this.viewer.currentModel.traverse(child => {
          if (!target && (child.uuid === this.sceneDockUI.selectedNodeId || child.name === this.sceneDockUI.selectedNodeId)) {
            target = child;
          }
        });
      }
    }

    if (!target) {
      target = this.viewer?.currentModel;
    }

    if (target && this.viewer) {
      this.viewer.fitCameraToModel(target);
      const name = target.name || (this.orchestratorViewMode === 'act_scene' ? 'Cena Ativa' : 'Modelo');
      this.modal.showToast(`🎯 Câmera focada em: ${name} [F]`, 'gold');
      this.logScanner(`🎯 Foco ajustado na peça: ${name} [F]`, 'log-cyan');
    } else {
      this.modal.showToast('Nenhum objeto na cena para focar.', 'ash');
    }
  }

  handleDuplicatePiece() {
    if (!this.viewer.selectedNode) {
      this.modal.showToast('Selecione uma peça na cena para duplicar.', 'blood');
      return;
    }

    const clone = this.viewer.duplicateSelectedNode();
    if (clone) {
      // Comuta para o modo de edição com gizmo de translação
      const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
      if (modeSel && modeSel.value !== 'edit') {
        modeSel.value = 'edit';
        this.viewer.setWorkMode('edit');
      }
      this._activateToolButton('btnToolTranslate');
      this.viewer.setTransformMode('translate');

      this.sceneTreeUI.render();
      this._syncTransformInputs(clone);
      this.modal.showToast(`📋 Peça '${clone.name}' duplicada! Arraste pelas setas nos eixos X, Y ou Z.`, 'success');
      this.logScanner(`Peça duplicada no palco 3D: ${clone.name}`, 'log-cyan');
    }
  }

  handleCopyPiece() {
    if (!this.viewer.selectedNode) {
      this.modal.showToast('Selecione uma peça na cena para copiar [Ctrl+C].', 'blood');
      return;
    }

    const copied = this.viewer.copySelectedNode();
    if (copied) {
      const name = copied.name || 'peça';
      this.modal.showToast(`📋 Peça '${name}' copiada para o Clipboard 3D (pressione Ctrl+V para colar)!`, 'gold');
      this.logScanner(`Peça copiada para o Clipboard 3D: ${name}`, 'log-cyan');
    }
  }

  handlePastePiece() {
    const clone = this.viewer.pasteNodeFromClipboard();
    if (clone) {
      // Comuta para o modo de edição com gizmo de translação
      const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
      if (modeSel && modeSel.value !== 'edit') {
        modeSel.value = 'edit';
        this.viewer.setWorkMode('edit');
      }
      this._activateToolButton('btnToolTranslate');
      this.viewer.setTransformMode('translate');

      this.sceneTreeUI.render();
      this._syncTransformInputs(clone);
      this.modal.showToast(`📌 Peça '${clone.name}' colada na cena! Arraste com as setas (X, Y, Z).`, 'success');
      this.logScanner(`Peça colada do Clipboard 3D: ${clone.name}`, 'log-cyan');
    } else {
      this.modal.showToast('Área de Transferência 3D vazia. Selecione uma peça e pressione Ctrl+C.', 'blood');
    }
  }

  handleCutPiece() {
    if (!this.viewer.selectedNode) {
      this.modal.showToast('Selecione uma peça na cena para recortar [Ctrl+X].', 'blood');
      return;
    }

    const name = this.viewer.selectedNode.name || 'peça';
    const cut = this.viewer.cutSelectedNode();
    if (cut) {
      this.sceneTreeUI.render();
      this._syncTransformInputs(null);
      this.modal.showToast(`✂️ Peça '${name}' recortada da cena (pressione Ctrl+V para colar)!`, 'gold');
      this.logScanner(`Peça recortada da cena: ${name}`, 'log-cyan');
    }
  }

  async handleSaveCompositionToCurrent() {
    // Em modo Cena do Ato (MasterScene), redireciona para salvar o Mapa Persistente da Cena
    // em vez de esmagar um asset individual .glb com os 295 objetos do mapa!
    if (this.orchestratorViewMode === 'act_scene' || this.viewer.currentModel?.userData?.isMasterScene) {
      await this.handleSaveSceneMap(false);
      return;
    }

    const item = this.catalog.getSelectedItem();
    if (!this.viewer.currentModel) {
      this.modal.showToast('Nenhum modelo carregado na viewport para compor.', 'blood');
      return;
    }
    if (!item) {
      this.modal.showToast('Nenhum asset selecionado no catálogo.', 'blood');
      return;
    }

    const metrics = FootprintValidator.analyze(this.viewer.currentModel);
    const recommendedFp = metrics.recommendedFootprint || item.footprint || '1x1';
    const allMeshes = this.viewer.getAllMeshInstances ? this.viewer.getAllMeshInstances() : [];
    const meshCount = allMeshes.length || (this.viewer.currentModel.children ? this.viewer.currentModel.children.length : 1);

    const cleanBaseName = item.name.replace(/\.[^/.]+$/, '');
    const finalFileName = `${cleanBaseName}.glb`;

    const confirmed = await this.modal.confirm({
      title: 'Consolidar Composição no Asset Ativo',
      message: `
        <div style="font-size: 0.72rem; color: #cbd5e1; margin-bottom: 8px;">
          Você está consolidando uma <strong>composição viva de ${meshCount} elemento(s)</strong> diretamente no slot canônico:
        </div>
        <div style="background: rgba(0,0,0,0.4); border: 1px solid var(--bone-border-dark); border-radius: 4px; padding: 8px; margin-bottom: 8px;">
          <div style="color: var(--bone-cyan); font-weight: bold; margin-bottom: 4px;">• Arquivo: ${finalFileName}</div>
          <div style="color: var(--bone-gold); font-size: 0.7rem;">• Footprint Calculado: <strong>${recommendedFp}</strong> (${metrics.width.toFixed(1)}m × ${metrics.depth.toFixed(1)}m)</div>
          <div style="color: #94a3b8; font-size: 0.68rem;">• Base Vertical: Y_min = ${metrics.minY.toFixed(3)}m ${metrics.isGrounded ? '✅ (No Solo)' : '⚠️ (Ajustado a Y=0)'}</div>
        </div>
        <p style="font-size: 0.68rem; color: var(--ash);">
          A árvore de nós permanecerá aberta e modular. O modelo será empacotado como GLB com texturas embutidas e o manifesto sincronizado com o Town-Builder.
        </p>
      `,
      confirmText: 'Salvar Composição (GLB)',
      confirmClass: 'btn-gold'
    });

    if (!confirmed) return;

    this.modal.showToast(`Consolidando ${meshCount} elementos e forjando '${finalFileName}'...`, 'gold');

    try {
      const blob = await this.viewer.exportCurrentSceneToGLB(true);

      let targetPath = finalFileName;
      if (item.path) {
        const parts = item.path.split('/');
        parts.pop();
        targetPath = parts.length > 0 ? `${parts.join('/')}/${finalFileName}` : finalFileName;
      }

      const res = await this.fileStore.saveGLBToDisk(blob, finalFileName, targetPath);

      // Atualiza o item ativo com a nova casca GLB e o footprint calculado
      item.name = finalFileName;
      item.format = 'glb';
      item.tipo_midia = 'modelo_3d';
      item.path = targetPath;
      item.arquivo = targetPath;
      item.footprint = recommendedFp;
      item.size = blob.size;
      delete item.png;
      delete item.imagem;

      this.catalog.saveCustomItemsToStorage();
      await this.saveManifestJson(true);
      this._updateInspectorUI(item, this.viewer._extractMetadata(this.viewer.currentModel), this.viewer.currentAnimations);
      this.listUI.render();
      this._updateTelemetry();

      const sizeKb = Math.round(blob.size / 1024);
      if (res.mode === 'disk') {
        this.modal.showToast(`✨ Composição de ${meshCount} peças salva com sucesso em '${res.fileName}' (${sizeKb} KB, ${recommendedFp})!`, 'success');
      } else {
        this.modal.showToast(`✨ Download de '${res.fileName}' iniciado (${sizeKb} KB, ${recommendedFp})!`, 'success');
      }
      this.logScanner(`Composição consolidada no asset ativo: ${finalFileName} (${meshCount} peças, footprint: ${recommendedFp})`, 'log-success');
    } catch (err) {
      console.error('Falha ao salvar composição no asset ativo:', err);
      this.modal.showToast(`Erro ao salvar composição: ${err.message}`, 'blood');
      this.logScanner(`Erro ao salvar composição: ${err.message}`, 'log-blood');
    }
  }

  handleUndo() {
    const res = this.viewer.undo();
    if (res) {
      this.modal.showToast(`↶ ${res.desc}`, 'gold');
      if (this.sceneTreeUI) this.sceneTreeUI.render();
      if (this.sceneDockUI) {
        this.sceneDockUI.render();
        const sel = this.viewer.selectedNode;
        if (sel) {
          const isPlayer = (sel === this.viewer.playerHeroGroup);
          this.sceneDockUI._renderNodeInspector(
            isPlayer ? 'player_hero_node' : sel.name,
            isPlayer ? 'player_hero' : 'object',
            sel.name,
            sel
          );
        }
      }
      this._syncTransformInputs(this.viewer.selectedNode);
      this._updateTelemetry();
      this._hasUnsavedMapChanges = true;
    } else {
      this.modal.showToast('Nada para desfazer no histórico [Ctrl+Z].', 'default');
    }
  }

  handleRedo() {
    const res = this.viewer.redo();
    if (res) {
      this.modal.showToast(`↷ ${res.desc}`, 'gold');
      if (this.sceneTreeUI) this.sceneTreeUI.render();
      if (this.sceneDockUI) {
        this.sceneDockUI.render();
        const sel = this.viewer.selectedNode;
        if (sel) {
          const isPlayer = (sel === this.viewer.playerHeroGroup);
          this.sceneDockUI._renderNodeInspector(
            isPlayer ? 'player_hero_node' : sel.name,
            isPlayer ? 'player_hero' : 'object',
            sel.name,
            sel
          );
        }
      }
      this._syncTransformInputs(this.viewer.selectedNode);
      this._updateTelemetry();
      this._hasUnsavedMapChanges = true;
    } else {
      this.modal.showToast('Nada para refazer no histórico [Ctrl+Y].', 'default');
    }
  }

  // ================= ABAS DO INSPETOR (FICHA / OUTLINER / LORE) =================

  _bindInspectorTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const targetPaneId = btn.dataset.tab;
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        const pane = document.getElementById(targetPaneId);
        if (pane) pane.classList.add('active');

        if (targetPaneId === 'tabSceneTree') {
          this.sceneTreeUI.render();
        }
      });
    });
  }

  _bindLoreTabActions() {
    const inputPapel = document.getElementById('inputModelPapel');
    const inputTipo = document.getElementById('inputModelTipo');
    const selectAct = document.getElementById('selectModelAct');
    const selectSubpack = document.getElementById('selectModelSubpack');
    const selectCriticidade = document.getElementById('selectModelCriticidade');
    const selectFootprint = document.getElementById('selectModelFootprint');
    const inputSagaGoal = document.getElementById('inputModelSagaGoal');
    const inputCota = document.getElementById('inputModelCota');
    const selectCat = document.getElementById('selectModelCategory');
    const selectLootRes = document.getElementById('selectLootResource');
    const inputLootQtd = document.getElementById('inputLootAmount');
    const checkTalho = document.getElementById('checkAptoTalho');
    const inputDegrad = document.getElementById('inputDegradacao');
    const costWood = document.getElementById('costWood');
    const costBone = document.getElementById('costBone');
    const costEssence = document.getElementById('costEssence');

    // Campos de Operação, Estoque e Mão de Obra (Motor Void)
    const selectOperacaoTipo = document.getElementById('selectOperacaoTipo');
    const inputCapacidadeEstoque = document.getElementById('inputCapacidadeEstoque');
    const selectRecursoEstocado = document.getElementById('selectRecursoEstocado');
    const inputVagasTrabalho = document.getElementById('inputVagasTrabalho');
    const selectCastaTrabalho = document.getElementById('selectCastaTrabalho');
    const selectInsumoProducao = document.getElementById('selectInsumoProducao');
    const selectProdutoGerado = document.getElementById('selectProdutoGerado');
    const inputTaxaProducao = document.getElementById('inputTaxaProducao');
    const selectTipoBonus = document.getElementById('selectTipoBonus');
    const inputValorBonus = document.getElementById('inputValorBonus');

    const btnSaveLore = document.getElementById('btnSaveLoreToItem');

    if (btnSaveLore) {
      btnSaveLore.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item) {
          if (inputPapel && inputPapel.value.trim()) item.papel = inputPapel.value.trim();
          if (inputTipo && inputTipo.value.trim()) item.tipo = inputTipo.value.trim();
          if (selectAct) {
            item.act = selectAct.value;
            item.actLabel = selectAct.options[selectAct.selectedIndex]?.text || item.act;
          }
          if (selectSubpack) {
            item.subpack = selectSubpack.value;
            item.category = selectSubpack.value === 'INFRA' ? 'INFRA' : (selectSubpack.value === 'NATUREZA' ? 'NATUREZA' : (selectSubpack.value === 'LEGIAO' ? 'CRIATURAS' : 'TALHO'));
          }
          if (selectCriticidade) item.criticidade = selectCriticidade.value;
          if (selectFootprint) item.footprint = selectFootprint.value;
          if (inputSagaGoal) item.sagaGoal = inputSagaGoal.value.trim();
          if (inputCota) item.cota = inputCota.value ? parseInt(inputCota.value, 10) : null;
          if (selectCat && !selectSubpack) item.category = selectCat.value;
          if (selectLootRes) item.lootTipo = selectLootRes.value;
          if (inputLootQtd) item.lootQtd = parseInt(inputLootQtd.value, 10) || 1;
          if (checkTalho) item.aptoTalho = checkTalho.checked;
          if (inputDegrad) item.degradacaoPara = inputDegrad.value.trim();

          // Sincronização de Operação, Estoque, Mão de Obra e Refino
          if (selectOperacaoTipo) item.operacao = selectOperacaoTipo.value;
          if (inputCapacidadeEstoque) item.capacidadeEstoque = parseInt(inputCapacidadeEstoque.value, 10) || 0;
          if (selectRecursoEstocado) item.recursoEstocado = selectRecursoEstocado.value;
          if (inputVagasTrabalho) item.vagasTrabalho = parseInt(inputVagasTrabalho.value, 10) || 0;
          if (selectCastaTrabalho) item.castaTrabalho = selectCastaTrabalho.value;
          if (selectInsumoProducao) item.insumoProducao = selectInsumoProducao.value;
          if (selectProdutoGerado) item.produtoGerado = selectProdutoGerado.value;
          if (inputTaxaProducao) item.taxaProducao = inputTaxaProducao.value.trim();
          if (selectTipoBonus) item.tipoBonus = selectTipoBonus.value;
          if (inputValorBonus) item.valorBonus = inputValorBonus.value.trim();

          if (!item.custo) item.custo = { madeira: 0, carneOssos: 0, essencia: 0 };
          if (costWood) item.custo.madeira = parseInt(costWood.value, 10) || 0;
          if (costBone) item.custo.carneOssos = parseInt(costBone.value, 10) || 0;
          if (costEssence) item.custo.essencia = parseInt(costEssence.value, 10) || 0;

          item.modified = true;
          item.tags = [item.category.toLowerCase(), item.act.toLowerCase(), (item.subpack || '').toLowerCase(), item.criticidade, item.format];

          this._updateInspectorUI(item, this.viewer._extractMetadata(this.viewer.currentModel), this.viewer.currentAnimations);
          this.listUI.render();

          // Se estivermos na Cena Master do Ato, salva o mapa persistente + manifesto sem sobrescrever o GLB individual com a cena inteira
          if (this.orchestratorViewMode === 'act_scene' || this.viewer.currentModel?.userData?.isMasterScene) {
            this.saveManifestJson(true);
            this.handleSaveSceneMap(false);
          } else if (this.viewer.undoStack && this.viewer.undoStack.length > 0 && this.viewer.currentModel) {
            this.handleSaveCompositionToCurrent();
          } else {
            this.logScanner(`Metadados de '${item.name}' atualizados: ${item.papel} [${item.subpack}] | Footprint: ${item.footprint} | Criticidade: ${item.criticidade}`, 'log-success');
            this.modal.showToast(`Metadados de '${item.name}' aplicados com sucesso!`, 'success');
            this.saveManifestJson(true);
          }
        }
      });
    }

    if (selectFootprint) {
      selectFootprint.addEventListener('change', () => {
        const item = this.catalog.getSelectedItem();
        if (item) {
          item.footprint = selectFootprint.value;
          const specGrid = document.getElementById('specGridFootprint');
          if (specGrid) specGrid.textContent = `${selectFootprint.value} tile`;
          this.listUI.render();
          this.logScanner(`📐 Footprint de '${item.name}' ajustado para ${selectFootprint.value} e salvo`, 'log-cyan');
          this.modal.showToast(`📐 Footprint: ${selectFootprint.value} salvo!`, 'info');
          this.saveManifestJson(true);
        }
      });
    }
  }

  _bindInspectorActions() {
    const btnCopyCollider = document.getElementById('btnCopyCollider');
    if (btnCopyCollider) {
      btnCopyCollider.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item && item.collider) {
          const text = JSON.stringify(item.collider);
          navigator.clipboard.writeText(text);
          this.logScanner(`Colisor copiado para clipboard: ${text}`, 'log-cyan');
          this.modal.showToast(`Colisor ${text} copiado!`, 'success');
        } else if (item && item.meta?.dimensions) {
          const dims = [item.meta.dimensions.x, item.meta.dimensions.y, item.meta.dimensions.z];
          const text = JSON.stringify(dims);
          navigator.clipboard.writeText(text);
          this.logScanner(`Colisor copiado para clipboard: ${text}`, 'log-cyan');
          this.modal.showToast(`Colisor ${text} copiado!`, 'success');
        }
      });
    }

    const btnToggleBBoxInspect = document.getElementById('btnToggleBBoxInspect');
    if (btnToggleBBoxInspect) {
      btnToggleBBoxInspect.addEventListener('click', () => {
        const isBox = this.viewer.toggleBoundingBox();
        const btnBBox = document.getElementById('btnBBox');
        if (btnBBox) btnBBox.classList.toggle('active', isBox);
        this.logScanner(`Bounding Box 3D: ${isBox ? 'ATIVADA' : 'DESATIVADA'}`, 'log-cyan');
      });
    }

    const btnCopyDbId = document.getElementById('btnCopyDbId');
    if (btnCopyDbId) {
      btnCopyDbId.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item) {
          const rawId = item.name.replace(/\.[^/.]+$/, '').toLowerCase();
          navigator.clipboard.writeText(rawId);
          this.logScanner(`ID do DB copiado: "${rawId}"`, 'log-cyan');
          this.modal.showToast(`ID '${rawId}' copiado para a área de transferência!`, 'success');
        }
      });
    }

    const btnInspectDelete = document.getElementById('btnInspectDelete');
    if (btnInspectDelete) {
      btnInspectDelete.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item) this.handleDeleteModel(item);
      });
    }

    // Botão Substituir Arquivo 3D Mantendo IDs Canônicos
    const btnReplace3DModel = document.getElementById('btnReplace3DModel');
    const inputReplaceModelFallback = document.getElementById('inputReplaceModelFallback');
    if (btnReplace3DModel && inputReplaceModelFallback) {
      btnReplace3DModel.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (!item) {
          this.modal.showToast('Selecione um asset no Arquivo de Almas para substituir.', 'blood');
          return;
        }
        this.triggerReplaceGeometry(item);
      });

      inputReplaceModelFallback.addEventListener('change', async (e) => {
        if (e.target.files && e.target.files.length > 0) {
          const file = e.target.files[0];
          const item = this.catalog.getSelectedItem();
          if (item) {
            await this.executeReplaceGeometry(item, file);
          }
          inputReplaceModelFallback.value = '';
        }
      });
    }

    const btnInspectDownload = document.getElementById('btnInspectDownload');
    if (btnInspectDownload) {
      btnInspectDownload.addEventListener('click', async () => {
        const item = this.catalog.getSelectedItem();
        const currentSceneModel = this.viewer.currentModel;

        if (!item && !currentSceneModel) {
          this.modal.showToast('Nenhum modelo selecionado ou carregado para baixar.', 'blood');
          return;
        }

        const downloadName = (item ? item.name : 'modelo_exportado.glb').trim();
        this.modal.showToast(`Preparando download de '${downloadName}'...`, 'gold');

        try {
          let blob = null;

          // 1. Tenta recuperar o arquivo original ou em cache do FileStore
          if (item && item.path) {
            blob = await this.fileStore.getFileObject(item.path);
            if (!blob && item.name) {
              blob = await this.fileStore.getFileObject(item.name);
            }
          }

          // 2. Fallback: Se o arquivo bruto não existe no armazém/disco mas há malha ativa na cena 3D, exporta diretamente da viewport como GLB!
          if (!blob && currentSceneModel) {
            this.logScanner(`Arquivo original não encontrado no cache local. Exportando malha ativa da viewport como GLB...`, 'log-system');
            blob = await this.viewer.exportCurrentSceneToGLB(true);
          }

          if (blob) {
            const finalFileName = downloadName.endsWith('.glb') || downloadName.endsWith('.fbx') || downloadName.endsWith('.gltf')
              ? downloadName
              : `${downloadName}.glb`;
            this.fileStore.downloadBlob(blob, finalFileName);
            this.modal.showToast(`Download de '${finalFileName}' iniciado! Verifique sua pasta de Downloads.`, 'success');
            this.logScanner(`Download de '${finalFileName}' concluído (${(blob.size / 1024).toFixed(1)} KB)`, 'log-success');
          } else {
            throw new Error('Não foi possível obter o arquivo ou a malha 3D da cena.');
          }
        } catch (err) {
          console.error('Falha ao baixar modelo:', err);
          this.modal.showToast(`Erro ao baixar: ${err.message}`, 'blood');
          this.logScanner(`Falha no download: ${err.message}`, 'log-blood');
        }
      });
    }

    const btnSaveCompositionToCurrent = document.getElementById('btnSaveCompositionToCurrent');
    if (btnSaveCompositionToCurrent) {
      btnSaveCompositionToCurrent.addEventListener('click', () => {
        this.handleSaveCompositionToCurrent();
      });
    }

    const btnExportWithNewName = document.getElementById('btnExportWithNewName');
    if (btnExportWithNewName) {
      btnExportWithNewName.addEventListener('click', async () => {
        const item = this.catalog.getSelectedItem();
        if (!this.viewer.currentModel) {
          this.modal.showToast('Nenhum modelo carregado na viewport para salvar.', 'blood');
          return;
        }

        const baseName = item ? item.name.replace(/\.[^/.]+$/, '') : 'modelo_custom';
        const newName = await this.modal.prompt({
          title: 'Exportar Modelo Modificado (GLB)',
          message: 'Digite o nome do novo modelo 3D com as tinturas/modificações aplicadas:',
          defaultValue: `${baseName}_variante.glb`,
          placeholder: 'ex: tier1_camisa_carmesim.glb',
          confirmText: 'Exportar GLB'
        });

        if (!newName) return;

        let finalName = newName.trim();
        if (!finalName.endsWith('.glb')) {
          finalName += '.glb';
        }

        this.modal.showToast(`A empacotar '${finalName}' com novos materiais...`, 'gold');

        try {
          const blob = await this.viewer.exportCurrentSceneToGLB(true);

          let targetPath = finalName;
          if (item && item.path) {
            const parts = item.path.split('/');
            parts.pop();
            targetPath = parts.length > 0 ? `${parts.join('/')}/${finalName}` : finalName;
          }
          const res = await this.fileStore.saveGLBToDisk(blob, finalName, targetPath);

          const parentCategory = item ? item.category : 'NATUREZA';
          const parentSubpack = item ? (item.subpack || item.category) : 'NATUREZA';
          const parentAct = item ? item.act : 'ATO_I';
          const parentActLabel = item ? item.actLabel : '🌲 Ato I: Floresta';

          const newItem = {
            id: targetPath || res.fileName,
            path: targetPath || res.fileName,
            name: res.fileName,
            format: 'glb',
            size: blob.size,
            category: parentCategory,
            subpack: parentSubpack,
            act: parentAct,
            actLabel: parentActLabel,
            tipo: item ? `${item.tipo} (Variante)` : 'Variante Customizada',
            papel: item ? `${item.papel} (Variante)` : res.fileName,
            lootTipo: item ? item.lootTipo : 'madeira',
            lootQtd: item ? item.lootQtd : 1,
            footprint: item ? item.footprint : '1×1',
            aptoTalho: item ? item.aptoTalho : false,
            degradacaoPara: '',
            canonico: false,
            collider: item ? item.collider : null,
            tags: ['custom', 'tintura', 'glb', parentCategory.toLowerCase(), parentAct.toLowerCase()],
            theme: 'necro - void',
            hasAnimations: false,
            animationsCount: 0,
            animationNames: [],
            selected: false,
            favorite: true,
            markedDelete: false,
            meta: this.viewer._extractMetadata(this.viewer.currentModel),
            inspected: true
          };

          this.catalog.items.push(newItem);
          this.catalog.saveCustomItemsToStorage();
          this.catalog.selectItem(newItem.id);
          this.listUI.render();

          if (res.mode === 'disk') {
            this.modal.showToast(`Variante '${res.fileName}' salva diretamente no disco!`, 'success');
          } else {
            this.modal.showToast(`Download de '${res.fileName}' concluído com sucesso!`, 'success');
          }
        } catch (err) {
          console.error('Falha ao exportar modelo modificado:', err);
          this.modal.showToast(`Erro na exportação: ${err.message}`, 'blood');
        }
      });
    }

    const btnInspectJSON = document.getElementById('btnInspectJSON');
    if (btnInspectJSON) {
      btnInspectJSON.addEventListener('click', () => {
        const item = this.catalog.getSelectedItem();
        if (item) {
          const jsonReport = JSON.stringify({
            id: item.name.replace(/\.[^/.]+$/, '').toLowerCase(),
            nome: item.name,
            caminho: item.path,
            formato: item.format,
            categoria: item.category,
            tamanhoBytes: item.size,
            possuiAnimacoes: item.hasAnimations,
            quantidadeAnimacoes: item.animationsCount,
            nomesAnimacoes: item.animationNames,
            meta: item.meta,
            favorite: item.favorite,
            tags: item.tags
          }, null, 2);

          this.modal.alert({
            title: `Metadados: ${item.name}`,
            content: `
              <p style="margin-bottom: 8px; color: var(--ash);">Estrutura de dados canônica para o App VOID e Engine Registry:</p>
              <pre style="background: #040508; border: 1px solid var(--borda-gotica); padding: 10px; border-radius: 4px; overflow-x: auto; color: var(--gold-bright); font-size: 0.72rem;">${jsonReport}</pre>
            `
          });
        }
      });
    }
  }

  _bindAnimationInfusion() {
    const buttons = document.querySelectorAll('.btn-infuse-anim');
    buttons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const animName = btn.dataset.anim;
        if (!this.viewer.currentModel) {
          this.modal.showToast('Nenhum modelo carregado para infundir animação.', 'blood');
          return;
        }

        try {
          this.modal.showToast(`A infundir clipe '${animName}.fbx' no esqueleto...`, 'gold');
          const animCandidates = [
            `/apps/shared/assets/animations/${animName}.fbx`,
            `./assets/characters/animations/${animName}.fbx`,
            `../town-builder/assets/characters/animations/${animName}.fbx`
          ];
          let buffer = null;
          for (const cand of animCandidates) {
            try {
              buffer = await this.fileStore.getModelArrayBuffer(cand);
              if (buffer) break;
            } catch (_) {}
          }
          if (!buffer) throw new Error(`Clipe não encontrado: ${animName}.fbx`);

          const loader = new THREE.FBXLoader();
          const animObj = loader.parse(buffer, '');
          if (animObj.animations && animObj.animations.length > 0) {
            const clip = animObj.animations[0];
            clip.name = animName;

            const existingIdx = this.viewer.currentAnimations.findIndex((c) => c.name === animName);
            let clipIndex = existingIdx;
            if (existingIdx >= 0) {
              this.viewer.currentAnimations[existingIdx] = clip;
            } else {
              this.viewer.currentAnimations.push(clip);
              clipIndex = this.viewer.currentAnimations.length - 1;
            }

            if (!this.viewer.currentMixer) {
              this.viewer.currentMixer = new THREE.AnimationMixer(this.viewer.currentModel);
            }

            this.viewer.playAnimationIndex(clipIndex);
            this.animControls.updateForModel(this.viewer.currentAnimations);
            if (this.animControls.select) this.animControls.select.value = clipIndex;
            this.animControls.updatePlayState(true);

            const activeItem = this.catalog.getSelectedItem() || {
              name: 'Lacaio',
              format: 'fbx',
              size: 0,
              category: 'CRIATURAS'
            };
            this._updateInspectorUI(
              activeItem,
              this.viewer._extractMetadata(this.viewer.currentModel),
              this.viewer.currentAnimations
            );

            this.logScanner(`Animação '${animName}' infundida no esqueleto [${clip.duration.toFixed(2)}s].`, 'log-cyan');
            this.modal.showToast(`Clipe '${animName}' ativo no lacaio!`, 'success');
          } else {
            this.modal.showToast(`Nenhum clipe de esqueleto encontrado em ${animName}.fbx`, 'blood');
          }
        } catch (err) {
          console.error('Falha ao infundir animação:', err);
          this.modal.showToast(`Erro ao infundir animação: ${err.message}`, 'blood');
        }
      });
    });
  }

  // ================= SUBSTITUIÇÃO DE GEOMETRIA 3D PRESERVANDO REGRAS =================

  triggerReplaceGeometry(item) {
    if (!item) return;
    this.catalog.selectItem(item.id);
    const input = document.getElementById('inputReplaceModelFallback');
    if (input) {
      input.click();
    }
  }

  async executeReplaceGeometry(item, newFile) {
    if (!item || !newFile) return;

    const newExt = newFile.name.split('.').pop().toLowerCase();
    if (!['glb', 'gltf', 'fbx', 'png', 'webp'].includes(newExt)) {
      this.modal.showToast(`Formato .${newExt.toUpperCase()} não suportado. Use .glb, .fbx, .gltf ou .png/.webp (Billboard)`, 'blood');
      return;
    }

    const isBillboard = ['png', 'webp'].includes(newExt);

    const confirmContent = `
      <div style="font-size: 0.75rem; color: var(--bone);">
        <p>Você está prestes a substituir a casca visual de <strong>${item.name}</strong> pelo novo arquivo <strong>${newFile.name}</strong>${isBillboard ? ' (em formato Billboard 2.5D)' : ''}.</p>
        
        <div style="background: rgba(201, 162, 39, 0.08); border: 1px solid var(--borda-gotica); border-radius: 4px; padding: 8px; margin: 8px 0;">
          <div style="color: var(--gold-bright); font-weight: 700; margin-bottom: 4px;">GARANTIA DE GOVERNANÇA DO VAZIO (PRESERVAÇÃO ATÔMICA):</div>
          <ul style="margin: 0 0 0 16px; padding: 0; line-height: 1.5; color: var(--ash);">
            <li>ID no Banco: <strong style="color: var(--ether);">${item.name.replace(/\.[^/.]+$/, '').toLowerCase()}</strong></li>
            <li>Espaço na Grade (Footprint): <strong style="color: #4ade80;">${item.footprint || '1x1'}</strong></li>
            <li>Tipo de Casca: <strong style="color: #22d3ee;">${isBillboard ? 'Billboard PNG (2.5D Cilíndrico)' : 'Malha 3D (' + newExt.toUpperCase() + ')'}</strong></li>
            <li>Bioma / Ato: <strong style="color: var(--bone);">${item.act}</strong></li>
            <li>Sub-Pack: <strong style="color: var(--bone);">${item.subpack}</strong></li>
            <li>Criticidade: <strong style="color: var(--gold-bright);">${item.criticidade}</strong></li>
            <li>Vínculo de Conquista: <strong style="color: #22d3ee;">${item.sagaGoal || 'Nenhum'}</strong></li>
            <li>Custos de Construção: <strong style="color: var(--bone);">${JSON.stringify(item.custo || {})}</strong></li>
          </ul>
        </div>
        <p style="font-size: 0.7rem; color: var(--ash-dark);">
          Nenhuma regra, mecânica ou código do jogo será quebrado. Apenas a geometria visual e seus vértices serão atualizados.
        </p>
      </div>
    `;

    const confirmed = await this.modal.confirm({
      title: '🔄 Substituir Casca do Asset',
      message: confirmContent,
      confirmText: 'Substituir e Preservar Regras',
      isDanger: false
    });

    if (!confirmed) return;

    try {
      this.modal.showToast(`A substituir casca visual de '${item.name}'...`, 'gold');
      const buffer = await newFile.arrayBuffer();

      // Atualiza formato e se alterou extensão (ex: .fbx -> .png), sincroniza nomes e caminhos
      if (newExt !== item.format) {
        item.path = item.path.replace(new RegExp(`\\.${item.format}$`, 'i'), `.${newExt}`);
        item.name = item.name.replace(new RegExp(`\\.${item.format}$`, 'i'), `.${newExt}`);
        if (item.macbuntoPath) {
          item.macbuntoPath = item.macbuntoPath.replace(new RegExp(`\\.${item.format}$`, 'i'), `.${newExt}`);
        }
        item.id = item.path;
      }

      item.size = buffer.byteLength;
      item.format = newExt;
      if (isBillboard) {
        item.tipo_midia = 'billboard_png';
      } else {
        delete item.tipo_midia;
      }

      // Armazena no cache local do FileStore
      this.fileStore.fileBlobs.set(item.path, newFile);
      this.fileStore.fileBlobs.set(item.name, newFile);
      this.fileStore.fileBlobs.set(item.id, newFile);

      // Persistência direta no servidor do Bastião / Jogo
      let serverSaved = false;
      try {
        serverSaved = await this.fileStore.saveBufferToServer(buffer, item.path);
        if (serverSaved) {
          this.logScanner(`✓ Arquivo gravado no disco físico do Bastião: ${item.path}`, 'log-cyan');
        }
      } catch (err) {
        console.warn('Falha na persistência HTTP no servidor:', err);
      }

      // Se conectado ao disco local com permissão, sobrescreve arquivo real
      if (this.fileStore.directoryHandle && this.fileStore.fileHandles.has(item.path)) {
        try {
          const handle = this.fileStore.fileHandles.get(item.path);
          const writable = await handle.createWritable();
          await writable.write(buffer);
          await writable.close();
          this.logScanner(`Arquivo sobrescrito no disco físico local: ${item.path}`, 'log-cyan');
        } catch (e) {
          console.warn('Gravação direta no disco local falhou:', e);
        }
      }

      // Sincroniza os nós equivalentes no mapa persistente do Ato ativo (para que caminhos .glb / .png / .fbx não fiquem defasados)
      const cleanModelId = item.name.replace(/\.[^/.]+$/, '').toLowerCase();
      try {
        const projectDesc = this.projectGovernance.getCurrentProject();
        const sceneDesc = this.projectGovernance.getActiveScene();
        if (projectDesc && sceneDesc) {
          const savedMapRes = await MapSerializer.loadSavedMap(projectDesc.id, sceneDesc.id, sceneDesc.arquivo_mapa);
          if (savedMapRes && savedMapRes.data && Array.isArray(savedMapRes.data.nodes)) {
            let mapUpdated = false;
            for (const n of savedMapRes.data.nodes) {
              const nClean = String(n.modelId || n.name || '').replace(/\.[^/.]+$/, '').toLowerCase();
              if (nClean === cleanModelId) {
                n.path = item.path;
                n.name = item.name;
                n.format = item.format;
                mapUpdated = true;
              }
            }
            if (mapUpdated) {
              MapSerializer.saveToLocalCache(savedMapRes.data);
              this._hasUnsavedMapChanges = true;
            }
          }
        }
      } catch (e) {}

      let metadata = { vertices: 0, triangles: 0, meshes: 1, materials: 1, dimensions: { x: 2, y: 2, z: 2 } };
      if (this.orchestratorViewMode === 'act_scene' || this.orchestratorViewMode === 'scene_orchestrator') {
        await this.handleOrchestrateActScene();
      } else {
        // Recarrega na viewport 3D individual com autodetecção de formato
        await this.viewer.loadModelFromBuffer(buffer, newFile.name);
        metadata = this.viewer._extractMetadata(this.viewer.currentModel);
        this.catalog.updateItemInspection(item.id, {
          animations: this.viewer.currentAnimations,
          meta: metadata
        });
        this._updateInspectorUI(item, metadata, this.viewer.currentAnimations);
      }

      this.sceneTreeUI.render();
      this.listUI.render();
      this._updateTelemetry();
      await this.saveManifestJson(true);

      // Dispara sinal reativo explícito com evictModelId para purgar o cache Three.js do Town-Builder e Dungeon imediatamente
      try {
        const channel = new BroadcastChannel('necro_void_sync');
        channel.postMessage({
          type: 'MANIFEST_UPDATED',
          evictModelId: cleanModelId,
          replacedPath: item.path,
          timestamp: Date.now()
        });
        channel.close();
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('necro_manifest_version', Date.now().toString());
        }
      } catch (e) {}

      if (serverSaved) {
        const urlSalva = (typeof serverSaved === 'object' && serverSaved.url) ? serverSaved.url : (item.macbuntoPath || item.path); this.modal.showToast(`✓ Geometria de '${item.name}' gravada com sucesso no Macbunto em: ${urlSalva}`, 'success');
      } else {
        this.modal.showToast(`✓ Geometria de '${item.name}' substituída! Regras, IDs e colisão preservados.`, 'success');
      }
      this.logScanner(`Geometria de '${item.name}' atualizada [${metadata.vertices.toLocaleString()} vert]. IDs e footprint [${item.footprint}] intactos.`, 'log-success');
    } catch (err) {
      console.error('Falha ao substituir geometria do modelo:', err);
      this.modal.showToast(`Erro na substituição: ${err.message}`, 'blood');
    }
  }

  // ================= CARREGAMENTO POLIMÓRFICO NO VIEWER =================

  async loadModelIntoViewer(item) {
    if (!item) return;

    try {
      this.modal.showToast(`A carregar ${item.format.toUpperCase()}: ${item.name}...`, 'gold');
      const buffer = await this.fileStore.getModelArrayBuffer(item.path);

      if (item.size === 0) {
        item.size = buffer.byteLength;
      }

      // Limpa qualquer textura externa manual de modelos anteriores
      this.viewer.clearExternalTexture();

      // Para FBX externo com pasta de texturas importadas pelo usuário
      if (item.format === 'fbx' && this.fileStore.textureBlobs && this.fileStore.textureBlobs.size > 0) {
        const baseName = item.name.replace(/\.[^/.]+$/, '').toLowerCase();
        let matchedFile = null;
        for (const [texName, file] of this.fileStore.textureBlobs.entries()) {
          if (texName.includes(baseName) || baseName.includes(texName.replace(/\.[^/.]+$/, ''))) {
            matchedFile = file;
            break;
          }
        }
        if (!matchedFile && this.fileStore.activeTextureURL) {
          matchedFile = this.fileStore.textureBlobs.values().next().value;
        }
        if (matchedFile) {
          const url = URL.createObjectURL(matchedFile);
          this.viewer.applyTexture(url);
        }
      }

      await this.viewer.loadModelFromBuffer(buffer, item.name);
      if (this.lightLayersUI) {
        this.lightLayersUI.setActiveItem(item);
      }
    } catch (err) {
      console.error('Falha ao renderizar modelo no Viewer3D:', err);
      this.modal.showToast(`Erro ao carregar '${item.name}': ${err.message}`, 'blood');
    }
  }

  // ================= ABERTURA DIRETA DO SERVIDOR MACBUNTO =================

  async handleOpenFromServer() {
    const defaultVal = this.lastForgedName || 'large_oak_tree_002_lod0001.glb';

    let chipsHtml = '';
    if (this.forgedHistory && this.forgedHistory.length > 0) {
      chipsHtml = `
        <div style="margin-top: 10px; margin-bottom: 6px; font-weight: 600; color: var(--bone-gold); font-size: 0.76rem;">
          📜 Forjados Recentemente (clique para selecionar):
        </div>
        <div id="forgedChipsContainer" style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px;">
          ${this.forgedHistory.slice(0, 10).map(name => `
            <button type="button" class="forged-chip-btn" data-name="${name}" style="background: rgba(201,162,39,0.12); border: 1px solid rgba(201,162,39,0.35); padding: 4px 10px; border-radius: 4px; font-size: 0.72rem; cursor: pointer; color: #fff; font-family: inherit; transition: all 0.2s;">
              📦 ${name}
            </button>
          `).join('')}
        </div>
      `;
    }

    const messageHtml = `
      <span>Digite o nome de <b>qualquer</b> arquivo 3D (.glb ou .fbx) salvo no servidor Macbunto, ou clique em um dos itens forjados:</span>
      ${chipsHtml}
    `;

    setTimeout(() => {
      const container = document.getElementById('forgedChipsContainer');
      const input = document.querySelector('input.modal-prompt-input');
      if (container && input) {
        container.querySelectorAll('.forged-chip-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            input.value = btn.dataset.name;
            input.focus();
            input.select();
            container.querySelectorAll('.forged-chip-btn').forEach(b => b.style.borderColor = 'rgba(201,162,39,0.35)');
            btn.style.borderColor = 'var(--bone-gold-bright)';
            btn.style.background = 'rgba(201,162,39,0.25)';
          });
        });
      }
    }, 60);

    const fileName = await this.modal.prompt({
      title: '🌐 Abrir Modelo do Servidor Macbunto',
      message: messageHtml,
      defaultValue: defaultVal,
      placeholder: 'ex: large_oak_tree_002_lod0001.glb ou cabana_pioneira_floresta.glb',
      confirmText: 'Carregar do Servidor'
    });
    if (!fileName) return;
    await this.loadModelByNameOrPath(fileName.trim());
  }

  async loadModelByNameOrPath(nameOrPath) {
    if (!nameOrPath) return;
    const cleanName = nameOrPath.split('/').pop();
    let fullPath = nameOrPath;
    if (!fullPath.includes('/') && !fullPath.startsWith('.')) {
      fullPath = `../town-builder/assets/packs/ato1_floresta/infra/${nameOrPath}`;
    }

    try {
      this.modal.showToast(`Buscando '${cleanName}' no servidor Macbunto...`, 'gold');
      this.logScanner(`Carregando asset do servidor: ${fullPath}`, 'log-cyan');

      const buffer = await this.fileStore.getModelArrayBuffer(fullPath);
      if (!buffer || buffer.byteLength === 0) {
        throw new Error(`Arquivo não encontrado no servidor ou vazio: ${fullPath}`);
      }

      // Procura ou insere no catálogo
      let item = this.catalog.items.find(i => i.name === cleanName || i.path === fullPath);
      if (!item) {
        item = {
          id: fullPath,
          path: fullPath,
          name: cleanName,
          format: cleanName.split('.').pop().toLowerCase(),
          size: buffer.byteLength,
          category: 'NATUREZA',
          subpack: 'NATUREZA',
          criticidade: 'recurso',
          act: 'ATO_I',
          actLabel: '🌲 Ato I: Floresta',
          tipo: 'Asset Forjado',
          papel: cleanName.replace(/\.[^/.]+$/, ''),
          footprint: '2x2',
          canonico: false,
          tags: ['forjado', 'servidor', 'glb']
        };
        this.catalog.items.unshift(item);
        this.listUI.render();
      }

      this.catalog.selectItem(item.id);
      await this.viewer.loadModelFromBuffer(buffer, cleanName);

      this.modal.showToast(`✓ '${cleanName}' carregado com sucesso do servidor!`, 'success');
      this.logScanner(`Asset carregado com sucesso: ${cleanName} (${Math.round(buffer.byteLength / 1024)} KB)`, 'log-success');

      const meta = this.viewer._extractMetadata(this.viewer.currentModel);
      this._updateInspectorUI(item, meta, this.viewer.currentAnimations);
      this.sceneTreeUI.render();
      this._updateTelemetry();

      const dropzone = document.getElementById('dropzoneOverlay');
      if (dropzone) dropzone.style.display = 'none';
    } catch (err) {
      console.error('Falha ao carregar do servidor:', err);
      this.modal.showToast(`Erro ao carregar '${cleanName}': ${err.message}`, 'blood');
      this.logScanner(`Erro de carregamento: ${err.message}`, 'log-warn');
    }
  }

  _onAssetForged(finalName, blob) {
    this.lastForgedName = finalName;
    if (!this.forgedHistory) this.forgedHistory = [];
    if (!this.forgedHistory.includes(finalName)) {
      this.forgedHistory.unshift(finalName);
    }
    const fullPath = `../town-builder/assets/packs/ato1_floresta/infra/${finalName}`;

    // Adiciona o novo asset forjado ao catálogo imediatamente
    let item = this.catalog.items.find(i => i.name === finalName || i.path === fullPath);
    if (!item) {
      item = {
        id: fullPath,
        path: fullPath,
        name: finalName,
        format: 'glb',
        size: blob ? blob.size : 0,
        category: 'NATUREZA',
        subpack: 'NATUREZA',
        criticidade: 'recurso',
        act: 'ATO_I',
        actLabel: '🌲 Ato I: Floresta',
        tipo: 'Asset Forjado (Sub-malha)',
        papel: finalName.replace(/\.[^/.]+$/, ''),
        footprint: '2x2',
        canonico: false,
        tags: ['forjado', 'servidor', 'glb', 'recente']
      };
      this.catalog.items.unshift(item);
      this.listUI.render();
    }
    this.logScanner(`✨ Novo asset forjado e disponível: ${finalName}`, 'log-success');
  }

  _updateInspectorUI(item, meta, animations) {
    document.getElementById('specFileName').textContent = item.name;
    document.getElementById('specFilePath').textContent = item.path;
    document.getElementById('specFileSize').textContent = `${item.format.toUpperCase()} · ${this.catalog.formatBytes(item.size)}`;

    // Reconhecimento Canônico necro - void
    const boxPapel = document.getElementById('specItemPapel');
    const boxTipo = document.getElementById('specItemTipo');
    const boxActBadge = document.getElementById('specItemActBadge');
    const boxCatBadge = document.getElementById('specItemCatBadge');

    if (boxPapel) boxPapel.textContent = item.papel || item.name;
    if (boxTipo) boxTipo.textContent = `Função: ${item.tipo || 'Asset'}`;
    if (boxActBadge) {
      boxActBadge.className = `act-badge act-${(item.act || 'ato_i').toLowerCase()}`;
      boxActBadge.textContent = item.actLabel || '🌲 Ato I';
    }
    if (boxCatBadge) {
      boxCatBadge.className = `category-badge cat-${(item.category || 'infra').toLowerCase()}`;
      boxCatBadge.textContent = item.category;
    }

    // Reconhecimento de DB & Texturas / Tiles 2D
    const dbId = item.name.replace(/\.[^/.]+$/, '').toLowerCase();
    const dbIdEl = document.getElementById('specDbId');
    if (dbIdEl) dbIdEl.textContent = dbId;

    const extEl = document.getElementById('specFileExt');
    if (extEl) extEl.textContent = `.${item.format.toUpperCase()}`;

    const statusEl = document.getElementById('specDbStatus');
    if (statusEl) {
      if (item.canonico) {
        statusEl.innerHTML = '<span style="color: #4ade80;">🔗 Canônico</span>';
      } else {
        statusEl.innerHTML = '<span style="color: var(--ash);">📁 Importado</span>';
      }
    }

    // Miniatura 2D e Textura
    const thumbImg = document.getElementById('spec2DThumbnail');
    const placeholder = document.getElementById('spec2DPlaceholder');
    const texNameEl = document.getElementById('specTextureName');
    const gallery = document.getElementById('specTextureGallery');

    let primaryPreview = null;
    let primaryTexName = '-';

    if (meta && meta.textures && meta.textures.length > 0) {
      const validTex = meta.textures.find(t => t.preview);
      if (validTex) {
        primaryPreview = validTex.preview;
        primaryTexName = validTex.name;
      }
    }

    if (!primaryPreview) {
      try {
        primaryPreview = this.viewer.getSnapshotDataURL();
        if (primaryPreview) primaryTexName = 'Snapshot 2D (Iso)';
      } catch (e) {}
    }

    if (thumbImg && placeholder) {
      if (primaryPreview) {
        thumbImg.src = primaryPreview;
        thumbImg.style.display = 'block';
        placeholder.style.display = 'none';
      } else {
        thumbImg.style.display = 'none';
        placeholder.style.display = 'block';
      }
    }

    if (texNameEl) {
      texNameEl.textContent = primaryTexName;
      texNameEl.title = primaryTexName;
    }

    // Galeria de Texturas Extraídas
    if (gallery) {
      gallery.innerHTML = '';
      if (meta && meta.textures && meta.textures.length > 0) {
        meta.textures.forEach((tex, idx) => {
          const thumb = document.createElement('div');
          thumb.style.width = '38px';
          thumb.style.height = '38px';
          thumb.style.borderRadius = '3px';
          thumb.style.border = '1px solid var(--borda-gotica)';
          thumb.style.background = '#050608';
          thumb.style.overflow = 'hidden';
          thumb.style.cursor = 'pointer';
          thumb.style.flexShrink = '0';
          thumb.title = `${tex.name} (${tex.width}×${tex.height})`;

          if (tex.preview) {
            const img = document.createElement('img');
            img.src = tex.preview;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            thumb.appendChild(img);
          } else {
            thumb.innerHTML = `<span style="font-size: 0.6rem; color: var(--ash); display: flex; align-items: center; justify-content: center; height: 100%;">T${idx + 1}</span>`;
          }

          thumb.addEventListener('click', () => {
            if (thumbImg && tex.preview) {
              thumbImg.src = tex.preview;
              thumbImg.style.display = 'block';
              if (placeholder) placeholder.style.display = 'none';
              if (texNameEl) {
                texNameEl.textContent = tex.name;
                texNameEl.title = tex.name;
              }
            }
          });

          gallery.appendChild(thumb);
        });
      } else {
        gallery.innerHTML = `<span style="font-size: 0.62rem; color: var(--ash); padding: 2px 0;">Sem texturas PNG externas (Vertex Color / Embutidas).</span>`;
      }
    }

    if (meta) {
      const vEl = document.getElementById('specVertices'); if (vEl) vEl.textContent = meta.vertices.toLocaleString();
      const tEl = document.getElementById('specTriangles'); if (tEl) tEl.textContent = meta.triangles.toLocaleString();
      const mEl = document.getElementById('specMeshes'); if (mEl) mEl.textContent = meta.meshes;
      const bEl = document.getElementById('specBones'); if (bEl) bEl.textContent = meta.bones;
      const dxEl = document.getElementById('specDimX'); if (dxEl) dxEl.textContent = `${meta.dimensions.x}m`;
      const dyEl = document.getElementById('specDimY'); if (dyEl) dyEl.textContent = `${meta.dimensions.y}m`;
      const dzEl = document.getElementById('specDimZ'); if (dzEl) dzEl.textContent = `${meta.dimensions.z}m`;

      // Atualiza Colisor & Footprint no Mapa
      const fpEl = document.getElementById('specGridFootprint');
      const colEl = document.getElementById('specColliderVal');
      if (fpEl) {
        fpEl.textContent = meta.footprint ? `${meta.footprint.tiles} (${meta.footprint.areaM2}m²)` : '1×1 tile (4m²)';
      }
      if (colEl) {
        colEl.textContent = meta.collider ? `[${meta.collider.join(', ')}]` : `[${meta.dimensions.x}, ${meta.dimensions.y}, ${meta.dimensions.z}]`;
      }

      this.logScanner(`Mesh '${item.name}' carregada: ${meta.vertices.toLocaleString()} vert | Footprint: ${meta.footprint ? meta.footprint.tiles : '1x1'} | Colisor: [${meta.dimensions.x}, ${meta.dimensions.y}, ${meta.dimensions.z}]`, 'log-system');
    }

    // Sincroniza campos da aba Lore & Loot
    const inputPapel = document.getElementById('inputModelPapel');
    if (inputPapel) inputPapel.value = item.papel || item.name;

    const inputTipo = document.getElementById('inputModelTipo');
    if (inputTipo) inputTipo.value = item.tipo || 'Asset';

    const selectAct = document.getElementById('selectModelAct');
    if (selectAct && item.act) selectAct.value = item.act;

    const selectSubpack = document.getElementById('selectModelSubpack');
    if (selectSubpack) selectSubpack.value = item.subpack || item.category || 'INFRA';

    const selectCriticidade = document.getElementById('selectModelCriticidade');
    if (selectCriticidade) selectCriticidade.value = item.criticidade || 'cosmetico';

    const selectFootprint = document.getElementById('selectModelFootprint');
    if (selectFootprint) selectFootprint.value = item.footprint || '1x1';

    const inputSagaGoal = document.getElementById('inputModelSagaGoal');
    if (inputSagaGoal) inputSagaGoal.value = item.sagaGoal || '';

    const inputCota = document.getElementById('inputModelCota');
    if (inputCota) inputCota.value = item.cota || '';

    const costWood = document.getElementById('costWood');
    const costBone = document.getElementById('costBone');
    const costEssence = document.getElementById('costEssence');
    if (costWood && item.custo) costWood.value = item.custo.madeira ?? 10;
    if (costBone && item.custo) costBone.value = item.custo.carneOssos ?? 0;
    if (costEssence && item.custo) costEssence.value = item.custo.essencia ?? 0;

    const selectCat = document.getElementById('selectModelCategory');
    if (selectCat) selectCat.value = item.category;

    const selectLootRes = document.getElementById('selectLootResource');
    if (selectLootRes && item.lootTipo) selectLootRes.value = item.lootTipo;

    const inputLootQtd = document.getElementById('inputLootAmount');
    if (inputLootQtd && item.lootQtd) inputLootQtd.value = item.lootQtd;

    const checkTalho = document.getElementById('checkAptoTalho');
    if (checkTalho) checkTalho.checked = !!item.aptoTalho;

    const inputDegrad = document.getElementById('inputDegradacao');
    if (inputDegrad) inputDegrad.value = item.degradacaoPara || '';

    // Sincroniza campos de Operação, Estoque, Mão de Obra e Refino (Motor Void)
    const selectOperacaoTipo = document.getElementById('selectOperacaoTipo');
    if (selectOperacaoTipo) selectOperacaoTipo.value = item.operacao || 'passivo';

    const inputCapacidadeEstoque = document.getElementById('inputCapacidadeEstoque');
    if (inputCapacidadeEstoque) inputCapacidadeEstoque.value = item.capacidadeEstoque ?? '';

    const selectRecursoEstocado = document.getElementById('selectRecursoEstocado');
    if (selectRecursoEstocado) selectRecursoEstocado.value = item.recursoEstocado || 'todos';

    const inputVagasTrabalho = document.getElementById('inputVagasTrabalho');
    if (inputVagasTrabalho) inputVagasTrabalho.value = item.vagasTrabalho ?? '';

    const selectCastaTrabalho = document.getElementById('selectCastaTrabalho');
    if (selectCastaTrabalho) selectCastaTrabalho.value = item.castaTrabalho || 'nenhuma';

    const selectInsumoProducao = document.getElementById('selectInsumoProducao');
    if (selectInsumoProducao) selectInsumoProducao.value = item.insumoProducao || 'nenhum';

    const selectProdutoGerado = document.getElementById('selectProdutoGerado');
    if (selectProdutoGerado) selectProdutoGerado.value = item.produtoGerado || 'nenhum';

    const inputTaxaProducao = document.getElementById('inputTaxaProducao');
    if (inputTaxaProducao) inputTaxaProducao.value = item.taxaProducao || '';

    const selectTipoBonus = document.getElementById('selectTipoBonus');
    if (selectTipoBonus) selectTipoBonus.value = item.tipoBonus || 'nenhum';

    const inputValorBonus = document.getElementById('inputValorBonus');
    if (inputValorBonus) inputValorBonus.value = item.valorBonus || '';

    // Tabela de animações
    const animTableBody = document.getElementById('animTableBody');
    const animCountBadge = document.getElementById('specAnimCountBadge');

    if (animCountBadge) {
      animCountBadge.textContent = (!animations || animations.length === 0) ? '0 clipes' : `${animations.length} clipes`;
      animCountBadge.className = (!animations || animations.length === 0) ? 'badge-static' : 'badge-anim';
    }

    if (animTableBody) {
      if (!animations || animations.length === 0) {
        animTableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--ash); padding: 12px;">Nenhuma animação encontrada. Modelo estático.</td></tr>`;
      } else {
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
    }
  }

  _updateTelemetry() {
    const stats = this.catalog.getStats();
    const telTot = document.getElementById('telemetryTotal'); if (telTot) telTot.textContent = stats.total;
    const telAni = document.getElementById('telemetryAnim'); if (telAni) telAni.textContent = stats.animatedCount;
    const telGlb = document.getElementById('telemetryGLB'); if (telGlb) telGlb.textContent = stats.glbCount;
    const telFbx = document.getElementById('telemetryFBX'); if (telFbx) telFbx.textContent = stats.fbxCount;
    const telSiz = document.getElementById('telemetrySize'); if (telSiz) telSiz.textContent = this.catalog.formatBytes(stats.totalBytes);

    const dockFsCount = document.getElementById('dockFsFileCount');
    if (dockFsCount && this.fileSystemUI && this.fileSystemUI.filesData) {
      dockFsCount.textContent = this.fileSystemUI.filesData.total_arquivos || this.fileSystemUI.filesData.itens?.length || 0;
    }
    const dockSceneCount = document.getElementById('dockSceneNodeCount');
    if (dockSceneCount && this.viewer) {
      let count = 0;
      if (this.viewer.currentModel) {
        count = 1;
        this.viewer.currentModel.traverse(c => { if (c.isMesh) count++; });
      }
      dockSceneCount.textContent = count;
    }
  }

  // ================= CONSAGRAÇÃO DE CÁPSULA & MANIFESTO =================

  async handleConsagrarCapsula() {
    if (this.catalog.items.length === 0) {
      this.modal.showToast('Nenhum modelo indexado para auditar ou consagrar.', 'blood');
      return;
    }

    // Determina o ato em foco (filtro ativo ou item selecionado)
    let actKey = 'ATO_I';
    if (this.catalog.activeFilter.startsWith('act_')) {
      actKey = this.catalog.activeFilter.replace('act_', '');
    } else {
      const activeItem = this.catalog.getSelectedItem();
      if (activeItem && activeItem.act) {
        actKey = activeItem.act;
      }
    }

    const audit = this.catalog.auditBiomeIntegrity(actKey);
    const achReport = this.catalog.auditAchievementsAndBiomes('all');

    // 1. Bloco de Assets Modificados / Novos nesta Sessão
    let modifiedSectionHtml = '';
    if (audit.modifiedItems && audit.modifiedItems.length > 0) {
      const itemsListHtml = audit.modifiedItems.map(m => `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background: rgba(56, 189, 248, 0.04); border: 1px solid rgba(56, 189, 248, 0.2); border-radius: 4px; margin-bottom: 5px; font-size: 0.72rem;">
          <div style="display: flex; align-items: center; gap: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            <span style="color: #38bdf8;">📦</span>
            <strong style="color: #f1f5f9; font-size: 0.75rem;">${m.name}</strong>
            <span style="font-size: 0.62rem; color: #94a3b8; background: #131926; border: 1px solid #1e293b; padding: 1px 5px; border-radius: 3px;">${(m.subpack || m.category || 'GERAL').toUpperCase()}</span>
          </div>
          <span style="color: #4ade80; font-size: 0.65rem; font-weight: 700; background: rgba(74, 222, 128, 0.1); border: 1px solid rgba(74, 222, 128, 0.25); padding: 1px 6px; border-radius: 3px;">
            ${m.isNew ? '✨ NOVO CLONE' : '✏️ ALTERADO'}
          </span>
        </div>
      `).join('');

      modifiedSectionHtml = `
        <div style="background: #080c14; border: 1px solid #1e293b; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 0.72rem; color: #38bdf8; font-weight: 700; letter-spacing: 0.5px;">⚡ ASSETS ALTERADOS / NOVOS NESTA SESSÃO (${audit.modifiedItems.length})</span>
            <span style="font-size: 0.62rem; color: #64748b;">Consolidando no manifesto</span>
          </div>
          <div style="max-height: 120px; overflow-y: auto; padding-right: 4px;">
            ${itemsListHtml}
          </div>
        </div>
      `;
    } else {
      modifiedSectionHtml = `
        <div style="background: #080c14; border: 1px solid #1a2233; border-radius: 6px; padding: 8px 10px; margin-bottom: 12px; font-size: 0.72rem; color: #94a3b8; display: flex; align-items: gap: 8px;">
          <span style="color: #38bdf8; font-size: 0.85rem;">ℹ️</span>
          <span>Nenhum asset pendente de alteração. Todos os <strong>${audit.totalItems}</strong> modelos canônicos do bioma estão em conformidade e serão preservados.</span>
        </div>
      `;
    }

    // 1.B Gatekeeper de Pré-Voo (Os 23 Slots Funcionais Canônicos)
    let gatekeeperHtml = '';
    if (audit.slotsGatekeeper) {
      const g = audit.slotsGatekeeper;
      const statusColor = g.aprovado ? '#4ade80' : '#f87171';
      const statusBg = g.aprovado ? 'rgba(74, 222, 128, 0.08)' : 'rgba(239, 68, 68, 0.08)';
      const statusBorder = g.aprovado ? 'rgba(74, 222, 128, 0.3)' : 'rgba(239, 68, 68, 0.3)';
      const icon = g.aprovado ? '⚜️' : '⚠️';
      const textStatus = g.aprovado ? 'HOMOLOGADO PARA O ABISMO' : 'PENDENTE DE PREENCHIMENTO';

      const ordensBadges = Object.entries(g.ordens).map(([ord, count]) => `
        <span style="font-size: 0.62rem; color: #cbd5e1; background: #0c0f17; border: 1px solid #1e293b; padding: 2px 5px; border-radius: 3px;">
          ${ord}: <strong style="color: #38bdf8;">${count}</strong>
        </span>
      `).join(' ');

      gatekeeperHtml = `
        <div style="background: ${statusBg}; border: 1px solid ${statusBorder}; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.85rem;">${icon}</span>
              <strong style="color: ${statusColor}; font-size: 0.74rem; letter-spacing: 0.5px;">GATEKEEPER DE PRÉ-VOO: ${g.validos}/${g.totalSlots} SLOTS</strong>
            </div>
            <span style="font-size: 0.62rem; color: ${statusColor}; font-weight: 700; text-transform: uppercase;">${textStatus}</span>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px;">
            ${ordensBadges}
          </div>
        </div>
      `;
    }

    // 2. Distribuição por Sub-Packs (5 Colunas Limpas)
    const subpackHtml = Object.entries(audit.subpackCounts).map(([sub, count]) => `
      <div style="background: #0a0d15; padding: 6px 4px; border-radius: 4px; border: 1px solid #1e2436; font-size: 0.68rem; text-align: center;">
        <span style="color: #94a3b8; display: block; font-size: 0.62rem; margin-bottom: 2px;">${sub}</span>
        <strong style="color: #38bdf8; font-size: 0.75rem;">${count} itens</strong>
      </div>
    `).join('');

    // 3. Checagem de Cotas
    const quotasHtml = audit.quotas.map(q => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px solid rgba(255,255,255,0.05); font-size: 0.72rem;">
        <span style="color: #cbd5e1;">${q.atingido ? '✅' : '⚠️'} ${q.tipo}</span>
        <strong style="color: ${q.atingido ? '#4ade80' : '#f87171'};">${q.encontrado} / ${q.desejado}</strong>
      </div>
    `).join('');

    // 4. Objetivos de Saga
    const goalsHtml = audit.sagaGoals.length > 0
      ? audit.sagaGoals.map(g => `<span style="background: rgba(56, 189, 248, 0.06); border: 1px solid rgba(56, 189, 248, 0.22); color: #7dd3fc; padding: 2px 6px; border-radius: 3px; font-size: 0.65rem;">🎯 ${g}</span>`).join(' ')
      : '<span style="color: #64748b; font-size: 0.7rem;">Nenhum marco explícito.</span>';

    const warningsHtml = audit.vitalMissing.length > 0
      ? `<div style="margin-top: 10px; padding: 8px 12px; background: rgba(220, 38, 38, 0.12); border: 1px solid #ef4444; border-radius: 4px; color: #fca5a5; font-size: 0.72rem;">
           <strong>⚠️ Alerta de Integridade Vital:</strong>
           <ul style="margin: 4px 0 0 16px; padding: 0;">${audit.vitalMissing.map(m => `<li>${m}</li>`).join('')}</ul>
         </div>`
      : '';

    const dialogContent = `
      <div style="font-size: 0.75rem; color: #cbd5e1;">
        <p style="margin-bottom: 10px; line-height: 1.4; color: #94a3b8;">
          Auditoria de integridade e empacotamento da cápsula <strong style="color: #f1f5f9;">${audit.biomeName}</strong> para sincronia direta com o <em>necro - void</em>.
        </p>

        ${modifiedSectionHtml}
        ${gatekeeperHtml}

        <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-bottom: 12px;">
          ${subpackHtml}
        </div>

        <div style="background: #06080d; border: 1px solid #1c2333; border-radius: 4px; padding: 8px 10px; margin-bottom: 12px;">
          <div style="font-size: 0.68rem; color: #cbd5e1; font-weight: 700; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">AUDITORIA DE REGRAS E COTAS DO BIOMA:</div>
          ${quotasHtml}
        </div>

        <div style="margin-bottom: 10px;">
          <span style="font-size: 0.66rem; color: #64748b; display: block; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px;">Marcos de Conquista / Saga Cobertos (${achReport.coveredAchievements}/${achReport.totalAchievements} nas 4 Verticais):</span>
          <div style="display: flex; flex-wrap: wrap; gap: 4px;">${goalsHtml}</div>
        </div>

        <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: #94a3b8; padding: 8px 0; border-top: 1px solid #1a2233; margin-top: 6px;">
          <span>Total de Modelos no Bioma: <strong style="color: #f1f5f9;">${audit.totalItems}</strong></span>
          <span>Peso Estimado: <strong style="color: #38bdf8;">${audit.formattedSize}</strong></span>
        </div>

        <div style="margin-top: 4px; padding: 6px 8px; background: rgba(0,0,0,0.4); border-radius: 4px; font-size: 0.64rem; color: #64748b; line-height: 1.4;">
          💡 <strong>Salvamento Canônico:</strong> Ao consagrar, o manifesto completo (<em>manifesto_necro_void.json</em>) é consolidado e gravado, preservando todos os assets canônicos e integrando suas alterações.
        </div>

        ${warningsHtml}
      </div>
    `;

    const confirmed = await this.modal.confirm({
      title: `CONSAGRAR CÁPSULA · ${audit.biomeName.toUpperCase()}`,
      message: dialogContent,
      confirmText: 'Consagrar e Salvar Manifesto',
      btnClass: 'btn-void-blue',
      isDanger: false
    });

    if (!confirmed) return;

    try {
      const isMasterScene = Boolean(this.orchestratorViewMode === 'act_scene' || this.viewer.currentModel?.userData?.isMasterScene);
      const activeItem = this.catalog.getSelectedItem();

      // 1. Se estivermos em Cena do Ato (MasterScene), NUNCA sobrescreve um asset .glb individual com o mapa inteiro!
      // Em vez disso, aplica todas as alterações do cliente (translações, rotações, podas de árvores/objetos) no JSON do Mapa do Ato e sincroniza com o servidor e jogo vivo.
      if (isMasterScene) {
        await this.handleSaveSceneMap(true);
        if (this.viewer.undoStack) this.viewer.undoStack.length = 0;
        this._hasUnsavedMapChanges = false;
      } else if (this.viewer.currentModel && activeItem && this.viewer.undoStack && this.viewer.undoStack.length > 0) {
        // Modo Peça Solo: salva apenas a geometria GLB do asset individual caso tenha sofrido edição 3D
        try {
          this.logScanner(`Salvando geometria 3D alterada de '${activeItem.name}' antes de consagrar...`, 'log-cyan');
          const blob = await this.viewer.exportCurrentSceneToGLB(true);

          let targetPath = activeItem.name;
          if (activeItem.path) {
            const parts = activeItem.path.split('/');
            parts.pop();
            targetPath = parts.length > 0 ? `${parts.join('/')}/${activeItem.name}` : activeItem.name;
          }
          await this.fileStore.saveGLBToDisk(blob, activeItem.name, targetPath);
          this.viewer.undoStack.length = 0;
          this.logScanner(`✓ Geometria 3D de '${activeItem.name}' salva no disco com sucesso.`, 'log-success');
        } catch (geomErr) {
          console.warn('Aviso: Não foi possível salvar geometria 3D do modelo ativo durante a consagração:', geomErr);
        }
      }

      // 2. Se houver exclusões estagiadas no cliente (árvores/assets removidos da sessão), propaga agora para o Mapa Persistente e Jogo Vivo
      if (this._pendingDeletedItems && this._pendingDeletedItems.length > 0) {
        await this._syncDeletedModelsWithMapAndGame(this._pendingDeletedItems);
        this._pendingDeletedItems = [];
      }

      // 3. Compila e persiste o manifesto canônico no servidor e avisa os clientes conectados
      this.modal.showToast('A compilar cápsulas e salvar manifesto_necro_void.json...', 'gold');
      const canonicalManifest = this.catalog.generateCanonicalBiomeManifest();

      const res = await this.fileStore.saveManifestToDisk(canonicalManifest, 'manifesto_necro_void.json');
      this.catalog.canonicalManifest = canonicalManifest;

      try {
        const channel = new BroadcastChannel('necro_void_sync');
        channel.postMessage({
          type: 'MANIFEST_UPDATED',
          timestamp: Date.now()
        });
        channel.close();
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('necro_manifest_version', Date.now().toString());
        }
      } catch (e) {}

      if (res.mode === 'disk') {
        this.modal.showToast(`✓ Cápsula e Mapa consagrados e sincronizados com o servidor e jogo!`, 'success');
      } else {
        this.modal.showToast(`✓ Cápsula consagrada! Download de manifesto_necro_void.json concluído.`, 'success');
      }

      this.logScanner(`Cápsula '${audit.biomeName}' consagrada com sucesso: ${audit.totalItems} assets (${audit.formattedSize})`, 'log-success');
    } catch (err) {
      console.error('Erro na consagração da cápsula:', err);
      this.modal.showToast(`Erro na consagração: ${err.message}`, 'blood');
    }
  }

  // ================= SALVAMENTO DO MANIFESTO JSON =================

  async saveManifestJson(silent = false) {
    if (this.catalog.items.length === 0) {
      if (!silent) this.modal.showToast('Nenhum modelo indexado para salvar no manifesto.', 'blood');
      return;
    }

    const manifest = this.catalog.generateCanonicalBiomeManifest();
    if (!silent) this.modal.showToast('A compilar e salvar manifesto_necro_void.json...', 'gold');

    try {
      const res = await this.fileStore.saveManifestToDisk(manifest, 'manifesto_necro_void.json');
      if (res.mode === 'disk') {
        if (!silent) this.modal.showToast('✓ manifesto_necro_void.json gravado diretamente na pasta raiz!', 'success');
      } else {
        if (!silent) this.modal.showToast('✓ Download de manifesto_necro_void.json concluído!', 'success');
      }
      this.logScanner(`Manifesto unificado salvo com sucesso (${this.catalog.items.length} assets)`, 'log-success');
    } catch (err) {
      console.error('Erro ao gravar manifesto:', err);
      if (!silent) this.modal.showToast(`Erro ao salvar manifesto: ${err.message}`, 'blood');
    }
  }

  // ================= EXCLUSÃO REAL NO DISCO =================

  /**
   * Remove da Cena Master 3D local (no cliente) as instâncias dos modelos deletados na sessão.
   */
  _removeModelsFromClientMasterScene(deletedItems = []) {
    if (!deletedItems || deletedItems.length === 0) return;
    if (!this.viewer.currentModel?.userData?.isMasterScene) return;

    const deletedModelIds = deletedItems.map(item =>
      (item.modelId || item.name || '').replace(/\.[^/.]+$/, '').toLowerCase()
    ).filter(Boolean);
    const lowerSet = new Set(deletedModelIds);

    const toRemove = this.viewer.currentModel.children.filter(ch => {
      if (ch.userData?.isTerrainLayer) return false;
      const mId = String(ch.userData?.modelId || ch.name || '').replace(/\.[^/.]+$/, '').toLowerCase();
      const gId = String(ch.userData?.gridObjectId || '').replace(/\.[^/.]+$/, '').toLowerCase();
      return lowerSet.has(mId) || lowerSet.has(gId);
    });
    for (const node of toRemove) {
      if (this.viewer.selectedNode === node) this.viewer.deselectNode();
      this.viewer.currentModel.remove(node);
    }
    if (toRemove.length > 0) {
      this._hasUnsavedMapChanges = true;
      if (this.sceneTreeUI) this.sceneTreeUI.render();
      this._syncBoneOutliner();
    }
  }

  /**
   * Purga todas as instâncias de assets excluídos do Mapa Persistente em disco/localStorage
   * e transmite o sinal (BroadcastChannel) quando o usuário clica em Consagrar Cápsula.
   */
  async _syncDeletedModelsWithMapAndGame(deletedItems = []) {
    if (!deletedItems || deletedItems.length === 0) return;
    const deletedModelIds = deletedItems.map(item =>
      (item.modelId || item.name || '').replace(/\.[^/.]+$/, '').toLowerCase()
    ).filter(Boolean);

    // 1. Garante que qualquer nó remanescente na Cena Master ativa foi extirpado e salva o mapa se em Cena do Ato
    this._removeModelsFromClientMasterScene(deletedItems);

    if (this.viewer.currentModel?.userData?.isMasterScene) {
      await this.handleSaveSceneMap(true);
    } else {
      // 2. Se estiver em modo Peça Solo, purga diretamente do Mapa Persistente salvo e sincroniza com o servidor e jogo vivo
      const projDesc = this.projectGovernance.getActiveProjectDescriptor();
      const sceneDesc = this.projectGovernance.getActiveSceneDescriptor();
      const purgedMap = await MapSerializer.purgeModelsFromSavedMap(
        projDesc.id,
        sceneDesc?.id || 'ato_1_floresta',
        sceneDesc?.arquivo_mapa,
        deletedModelIds
      );
      if (purgedMap) {
        if (sceneDesc?.arquivo_mapa) {
          try {
            const targetServerUrl = '/' + sceneDesc.arquivo_mapa.replace(/^\/+/, '');
            await fetch(targetServerUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(purgedMap, null, 2)
            });
          } catch (e) {}
        }
        try {
          const channel = new BroadcastChannel('necro_void_sync');
          channel.postMessage({
            type: 'MAP_UPDATED',
            projectId: projDesc.id,
            sceneId: sceneDesc?.id || 'ato_1_floresta',
            mapData: purgedMap,
            deletedModelIds,
            timestamp: Date.now()
          });
          channel.close();
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('necro_map_version', Date.now().toString());
          }
        } catch (e) {}
      }
    }

    // 3. Emite MANIFEST_UPDATED com deletedModelIds para purgar da grade viva e do catálogo do jogo
    try {
      const channel = new BroadcastChannel('necro_void_sync');
      channel.postMessage({
        type: 'MANIFEST_UPDATED',
        deletedModelIds,
        timestamp: Date.now()
      });
      channel.close();
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('necro_manifest_version', Date.now().toString());
      }
    } catch (e) {}
  }

  async handleDeleteModel(item) {
    const isNativeDisk = Boolean(this.fileStore.directoryHandle && this.fileStore.fileHandles.has(item.path));
    const dangerPrompt = isNativeDisk
      ? `<p>Tem a certeza absoluta de que deseja <strong>DELETAR PERMANENTEMENTE</strong> o arquivo do seu disco rígido?</p>
         <p style="color: var(--blood-bright); margin-top: 8px; font-weight: bold;">⚠️ Caminho: ${item.path}</p>
         <p style="font-size: 0.75rem; color: var(--ash); margin-top: 6px;">Esta ação será aplicada ao servidor e jogo ao clicar em <strong>✨ Consagrar Cápsula</strong>.</p>`
      : `<p>Deseja remover <strong>${item.name}</strong> na sessão atual do cliente?</p>
         <p style="font-size: 0.72rem; color: var(--ash); margin-top: 4px;">A alteração ficará preparada no cliente e será gravada no servidor e aplicada ao jogo quando você clicar em <strong>✨ Consagrar Cápsula</strong>.</p>`;

    const confirmed = await this.modal.confirm({
      title: isNativeDisk ? 'Excluir Arquivo do Disco' : 'Remover do Catálogo (Sessão)',
      message: dangerPrompt,
      confirmText: isNativeDisk ? 'Excluir do Disco' : 'Remover no Cliente',
      isDanger: isNativeDisk
    });

    if (!confirmed) return;

    try {
      if (isNativeDisk) {
        await this.fileStore.deleteFilePermanently(item.path);
      } else if (this.fileStore.fileBlobs.has(item.path)) {
        this.fileStore.fileBlobs.delete(item.path);
      }

      this.catalog.removeItem(item.id);
      if (!this._pendingDeletedItems) this._pendingDeletedItems = [];
      this._pendingDeletedItems.push(item);

      // Remove visualmente na cena 3D aberta no cliente, mas aguarda "Consagrar Cápsula" para enviar ao servidor/jogo
      this._removeModelsFromClientMasterScene([item]);

      this.listUI.render();
      this._updateTelemetry();

      if (this.orchestratorViewMode !== 'act_scene') {
        const nextItem = this.catalog.getSelectedItem();
        if (nextItem) {
          this.loadModelIntoViewer(nextItem);
        } else {
          this.viewer.clearModel();
        }
      }

      this.modal.showToast(`'${item.name}' removido no cliente. Clique em '✨ Consagrar Cápsula' para aplicar ao jogo e servidor.`, 'gold');
      this.logScanner(`Asset '${item.name}' marcado para exclusão. Clique em '✨ Consagrar Cápsula' para confirmar no servidor.`, 'log-cyan');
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
        <p>Tem a certeza de que deseja remover <strong>${items.length}</strong> arquivos selecionados na sessão do cliente?</p>
        ${isNativeDisk ? '<p style="color: var(--blood-bright); margin-top: 6px;">Arquivos com permissão local serão apagados fisicamente do diretório!</p>' : '<p style="color: var(--ash); font-size: 0.72rem;">As alterações serão gravadas no servidor e aplicadas ao jogo ao clicar em <strong>✨ Consagrar Cápsula</strong>.</p>'}
      `,
      confirmText: 'Remover no Cliente',
      isDanger: isNativeDisk
    });

    if (!confirmed) return;

    let deletedCount = 0;
    for (const item of items) {
      try {
        if (isNativeDisk && this.fileStore.fileHandles.has(item.path)) {
          await this.fileStore.deleteFilePermanently(item.path);
        } else if (this.fileStore.fileBlobs.has(item.path)) {
          this.fileStore.fileBlobs.delete(item.path);
        }
        deletedCount++;
      } catch (err) {
        console.error(`Falha ao excluir ${item.path}:`, err);
      }
    }

    this.catalog.removeMultiple(items.map((i) => i.id));
    if (!this._pendingDeletedItems) this._pendingDeletedItems = [];
    this._pendingDeletedItems.push(...items);

    this._removeModelsFromClientMasterScene(items);

    this.listUI.render();
    this._updateTelemetry();

    if (this.orchestratorViewMode !== 'act_scene') {
      const nextItem = this.catalog.getSelectedItem();
      if (nextItem) {
        this.loadModelIntoViewer(nextItem);
      } else {
        this.viewer.clearModel();
      }
    }

    this.modal.showToast(`${deletedCount} assets removidos no cliente. Clique em '✨ Consagrar Cápsula' para aplicar ao servidor.`, 'gold');
  }

  // ================= EXPORTAÇÃO EM ZIP =================

  async exportSelectedAsZip() {
    let itemsToExport = this.catalog.items.filter(i => i.selected);
    if (itemsToExport.length === 0) {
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
        const buffer = await this.fileStore.getModelArrayBuffer(item.path);
        const targetFolder = item.hasAnimations ? folderAnim : folderStatic;
        targetFolder.file(item.name, buffer);
      }

      const manifest = this.catalog.generateManifest();
      zip.file('manifesto_assets.json', JSON.stringify(manifest, null, 2));

      if (this.fileStore.textureBlobs.size > 0) {
        const texFolder = zip.folder('texturas');
        for (const [texName, texFile] of this.fileStore.textureBlobs.entries()) {
          const texBuf = await texFile.arrayBuffer();
          texFolder.file(texName, texBuf);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      this.fileStore.downloadBlob(zipBlob, `assets_organizados_${Date.now()}.zip`);
      this.modal.showToast('Exportação ZIP concluída com sucesso!', 'success');
    } catch (err) {
      console.error('Erro na exportação ZIP:', err);
      this.modal.showToast(`Erro ao exportar ZIP: ${err.message}`, 'blood');
    }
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

    window.addEventListener('drop', async (e) => {
      if (dropzone) dropzone.classList.remove('drag-hover');
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length > 0) {
        const singleFile = dt.files[0];
        const singleExt = singleFile.name.split('.').pop().toLowerCase();
        const isModelOrBillboard = ['glb', 'gltf', 'fbx', 'png', 'webp'].includes(singleExt);
        const selectedItem = this.catalog.getSelectedItem();

        // Se soltou 1 único arquivo com um asset ativo (ex: arvore_floresta_01), aciona a substituição atômica imediatamente
        if (dt.files.length === 1 && selectedItem && isModelOrBillboard) {
          await this.executeReplaceGeometry(selectedItem, singleFile);
          return;
        }

        const res = this.fileStore.loadFromFilesList(dt.files);
        this._processLoadedFiles(res);
      }
    });
  }

  // ================= ATALHOS DE TECLADO =================

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT' || document.activeElement.tagName === 'TEXTAREA')) {
        const isHistoryKey = (e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z' || e.key === 'y' || e.key === 'Y');
        if (!isHistoryKey) {
          return;
        }
      }

      // Atalhos de Histórico e Área de Transferência 3D (Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+D)
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          if (e.shiftKey) {
            this.handleRedo();
          } else {
            this.handleUndo();
          }
          return;
        }
        if (e.key === 'y' || e.key === 'Y') {
          e.preventDefault();
          this.handleRedo();
          return;
        }
        if (e.key === 'c' || e.key === 'C') {
          e.preventDefault();
          this.handleCopyPiece();
          return;
        }
        if (e.key === 'v' || e.key === 'V') {
          e.preventDefault();
          this.handlePastePiece();
          return;
        }
        if (e.key === 'x' || e.key === 'X') {
          e.preventDefault();
          this.handleCutPiece();
          return;
        }
        if (e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          this.handleDuplicatePiece();
          return;
        }
      }

      // Tecla X avulsa (Atalho universal estilo Blender para extirpar a peça ativa)
      if (e.code === 'KeyX' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (this.viewer.selectedNode) {
          this.sceneTreeUI.handleDeleteSelectedNode();
        } else {
          this.modal.showToast('Nenhuma peça selecionada para extirpar [X].', 'blood');
        }
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.viewer.togglePlayPause();
          this.animControls.updatePlayState(this.viewer.isPlaying);
          break;

        case 'KeyW':
          if (e.shiftKey) {
            const isW = this.viewer.toggleWireframe();
            document.getElementById('btnWireframe')?.classList.toggle('active', isW);
          } else {
            // W ativa modo de Translação (Mover X, Y, Z)
            const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
            if (modeSel && modeSel.value !== 'edit') {
              modeSel.value = 'edit';
              this.viewer.setWorkMode('edit');
            }
            this._activateToolButton('btnToolTranslate');
            this.viewer.setTransformMode('translate');
            this.modal.showToast('Gizmo 3D: Translação (X, Y, Z) Ativa [W]', 'gold');
          }
          break;

        case 'KeyE':
          {
            // E ativa modo de Rotação
            const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
            if (modeSel && modeSel.value !== 'edit') {
              modeSel.value = 'edit';
              this.viewer.setWorkMode('edit');
            }
            this._activateToolButton('btnToolRotate');
            this.viewer.setTransformMode('rotate');
            this.modal.showToast('Gizmo 3D: Rotação Ativa [E]', 'gold');
          }
          break;

        case 'KeyR':
          {
            // R ativa modo de Escala
            const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
            if (modeSel && modeSel.value !== 'edit') {
              modeSel.value = 'edit';
              this.viewer.setWorkMode('edit');
            }
            this._activateToolButton('btnToolScale');
            this.viewer.setTransformMode('scale');
            this.modal.showToast('Gizmo 3D: Escala Ativa [R]', 'gold');
          }
          break;

        case 'KeyQ':
          {
            // Q ativa modo de Seleção Pura / Objeto
            const modeSel = document.getElementById('selectWorkMode') || document.querySelector('.bone-mode-select');
            if (modeSel) {
              modeSel.value = 'object';
              this.viewer.setWorkMode('object');
            }
            this._activateToolButton('btnToolSelect');
            this.modal.showToast('Modo Objeto: Seleção Ativa [Q]', 'gold');
          }
          break;

        case 'KeyF':
          e.preventDefault();
          this.handleFocusSelected();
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
          if (this.viewer.selectedNode) {
            // Se houver uma peça específica do cenário selecionada, remove a peça
            this.sceneTreeUI.handleDeleteSelectedNode();
          } else {
            // Caso contrário, solicita exclusão do arquivo inteiro
            const item = this.catalog.getSelectedItem();
            if (item) this.handleDeleteModel(item);
          }
          break;
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new FBXForgeApp();
  app.init().catch(err => console.error('Erro na inicialização de FBX Forge:', err));
  window.FBX_FORGE = app;
});
