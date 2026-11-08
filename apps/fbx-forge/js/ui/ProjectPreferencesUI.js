/**
 * PROJECT PREFERENCES UI · O ARQUITETO DO VAZIO
 * Modal de Configuração & Governança do Projeto (Estilo Godot Project Settings & Blender Preferences).
 * Permite inspecionar e calibrar diretrizes de Engine (Godot 4.3+), Camadas de Colisão,
 * Proporções de Grade Isométrica 2:1 e Parâmetros PBR da Viewport.
 */

export class ProjectPreferencesUI {
  /**
   * @param {Object} options
   * @param {import('../core/ProjectGovernance.js').ProjectGovernanceManager} options.governance
   * @param {import('../engine/Viewer3D.js').Viewer3D} options.viewer
   * @param {Function} options.onSave
   */
  constructor({ governance, viewer, onSave }) {
    this.governance = governance;
    this.viewer = viewer;
    this.onSave = onSave;

    this.container = null;
    this.activeTab = 'general';
    this._listeners = [];

    this._createDOM();
  }

  _createDOM() {
    const existing = document.getElementById('boneProjectPreferencesModal');
    if (existing) existing.remove();

    this.container = document.createElement('div');
    this.container.id = 'boneProjectPreferencesModal';
    this.container.className = 'bone-prefs-backdrop';
    this.container.style.display = 'none';

    this.container.innerHTML = `
      <div class="bone-prefs-dialog" role="dialog" aria-modal="true">
        <header class="bone-prefs-header">
          <div class="bone-prefs-title-wrap">
            <span class="bone-prefs-icon">⚙️</span>
            <div>
              <h2 class="bone-prefs-title">Preferências do Projeto & Engine</h2>
              <span class="bone-prefs-subtitle" id="prefsProjectSubtitle">Necro Void · Governança Estilo project.godot</span>
            </div>
          </div>
          <button class="bone-prefs-close" id="btnPrefsClose" title="Fechar (ESC)">✕</button>
        </header>

        <div class="bone-prefs-body">
          <aside class="bone-prefs-nav">
            <button class="bone-prefs-tab-btn active" data-tab="general">
              <span class="tab-icon">📁</span> Geral & Godot
            </button>
            <button class="bone-prefs-tab-btn" data-tab="physics">
              <span class="tab-icon">🛡️</span> Física & Colisão
            </button>
            <button class="bone-prefs-tab-btn" data-tab="grid">
              <span class="tab-icon">📐</span> Grade & Isometria
            </button>
            <button class="bone-prefs-tab-btn" data-tab="lighting">
              <span class="tab-icon">🕯️</span> Iluminação & Viewport
            </button>
          </aside>

          <main class="bone-prefs-content">
            <!-- ABA 1: GERAL & GODOT -->
            <section class="bone-prefs-pane active" id="panePrefsGeneral">
              <h3 class="pane-title">Configurações Canônicas de Engine</h3>
              
              <div class="prefs-form-group">
                <label>Identificador do Projeto:</label>
                <input type="text" id="prefProjectId" class="bone-input-dark" readonly disabled />
              </div>

              <div class="prefs-form-group">
                <label>Nome do Projeto:</label>
                <input type="text" id="prefProjectName" class="bone-input-dark" />
              </div>

              <div class="prefs-form-group">
                <label>Engine Alvo de Exportação:</label>
                <select id="prefEngineTarget" class="bone-select-dark">
                  <option value="Godot 4.3+ / Three.js PBR">Godot 4.3+ / Three.js PBR</option>
                  <option value="Godot 4.4 / Forward+">Godot 4.4 / Forward+</option>
                  <option value="Pure WebGL / Vanilla JS">Pure WebGL / Vanilla JS</option>
                </select>
              </div>

              <div class="prefs-form-group">
                <label>Cena Principal de Inicialização (main_scene):</label>
                <select id="prefMainScene" class="bone-select-dark"></select>
              </div>

              <div class="prefs-form-group">
                <label>Raiz dos Atos no Godot (res://):</label>
                <input type="text" id="prefGodotRoot" class="bone-input-dark" value="res://scenes/" />
              </div>
            </section>

            <!-- ABA 2: FÍSICA & COLISÃO -->
            <section class="bone-prefs-pane" id="panePrefsPhysics">
              <h3 class="pane-title">Camadas de Colisão Física 3D (Collision Layers Godot)</h3>
              <p class="pane-desc">Mapeamento dos 5 bits canônicos de colisão rígida do motor:</p>
              
              <div class="prefs-collision-grid" id="prefsCollisionLayersContainer"></div>
            </section>

            <!-- ABA 3: GRADE & ISOMETRIA -->
            <section class="bone-prefs-pane" id="panePrefsGrid">
              <h3 class="pane-title">Métrica Espacial & Grade Isométrica 2:1</h3>
              
              <div class="prefs-form-group">
                <label>Proporção da Câmera:</label>
                <select id="prefGridRatio" class="bone-select-dark">
                  <option value="2:1">Isométrica 2:1 (Canônica do Vazio)</option>
                  <option value="1:1">Ortogonal 1:1</option>
                </select>
              </div>

              <div class="prefs-form-row">
                <div class="prefs-form-group half">
                  <label>Largura do Tile (X em metros):</label>
                  <input type="number" id="prefTileX" class="bone-input-dark" step="0.5" min="0.5" value="2.0" />
                </div>
                <div class="prefs-form-group half">
                  <label>Profundidade do Tile (Z em metros):</label>
                  <input type="number" id="prefTileZ" class="bone-input-dark" step="0.5" min="0.5" value="2.0" />
                </div>
              </div>

              <div class="prefs-form-group">
                <label>Fator de Escala Modular Padrão (cm -> m):</label>
                <input type="number" id="prefModularScale" class="bone-input-dark" step="0.01" value="0.10" />
                <span class="field-hint">1 tile de 20 unidades Three.js = 200cm Blender -> Fator 0.10.</span>
              </div>
            </section>

            <!-- ABA 4: ILUMINAÇÃO & VIEWPORT -->
            <section class="bone-prefs-pane" id="panePrefsLighting">
              <h3 class="pane-title">Presets PBR da Viewport 3D</h3>
              
              <div class="prefs-form-group">
                <label>Preset de Iluminação Inicial:</label>
                <select id="prefLightingPreset" class="bone-select-dark">
                  <option value="night">🌙 Noite de Luar (Moonlight Canônico)</option>
                  <option value="sunset">🌅 Crepúsculo Abissal</option>
                  <option value="studio">💡 Estúdio Neutro</option>
                  <option value="dawn">✨ Alvorecer Carmesim</option>
                </select>
              </div>

              <div class="prefs-form-group">
                <label>Resolução de Sombras Projetadas (Shadow Map):</label>
                <select id="prefShadowResolution" class="bone-select-dark">
                  <option value="1024">1024x1024 (Rápido / Mobile)</option>
                  <option value="2048" selected>2048x2048 (Alta Fidelidade)</option>
                  <option value="4096">4096x4096 (Cinemático PBR)</option>
                </select>
              </div>

              <div class="prefs-form-group checkbox-group">
                <label class="bone-checkbox-label">
                  <input type="checkbox" id="prefFlickerTorches" checked />
                  <span>Ativar Flicker Orgânico de Chamas (PointLights e Tochas)</span>
                </label>
              </div>
            </section>
          </main>
        </div>

        <footer class="bone-prefs-footer">
          <div class="footer-left">
            <span class="status-indicator">●</span> Governança Ativa: <strong id="prefsActiveProjectLabel">NECRO</strong>
          </div>
          <div class="footer-right">
            <button class="bone-btn-secondary" id="btnPrefsCancel">Cancelar</button>
            <button class="bone-btn-primary" id="btnPrefsSave">💾 Salvar Preferências</button>
          </div>
        </footer>
      </div>
    `;

    document.body.appendChild(this.container);
    this._bindEvents();
  }

  _bindEvents() {
    const btnClose = this.container.querySelector('#btnPrefsClose');
    const btnCancel = this.container.querySelector('#btnPrefsCancel');
    const btnSave = this.container.querySelector('#btnPrefsSave');

    const handleClose = () => this.close();
    btnClose?.addEventListener('click', handleClose);
    btnCancel?.addEventListener('click', handleClose);
    this._listeners.push(
      { el: btnClose, ev: 'click', fn: handleClose },
      { el: btnCancel, ev: 'click', fn: handleClose }
    );

    const handleSave = () => this._save();
    btnSave?.addEventListener('click', handleSave);
    this._listeners.push({ el: btnSave, ev: 'click', fn: handleSave });

    // Abas laterais
    const tabBtns = this.container.querySelectorAll('.bone-prefs-tab-btn');
    tabBtns.forEach(btn => {
      const fn = () => {
        const tab = btn.dataset.tab;
        this._switchTab(tab);
      };
      btn.addEventListener('click', fn);
      this._listeners.push({ el: btn, ev: 'click', fn });
    });

    // Fechar ao clicar fora ou ESC
    const handleBackdrop = (e) => {
      if (e.target === this.container) this.close();
    };
    this.container.addEventListener('click', handleBackdrop);
    this._listeners.push({ el: this.container, ev: 'click', fn: handleBackdrop });

    const handleKeydown = (e) => {
      if (this.isOpen() && e.key === 'Escape') {
        this.close();
      }
    };
    window.addEventListener('keydown', handleKeydown);
    this._listeners.push({ el: window, ev: 'keydown', fn: handleKeydown });
  }

  _switchTab(tabId) {
    this.activeTab = tabId;
    const tabBtns = this.container.querySelectorAll('.bone-prefs-tab-btn');
    const panes = this.container.querySelectorAll('.bone-prefs-pane');

    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    panes.forEach(p => p.classList.toggle('active', p.id === `panePrefs${tabId.charAt(0).toUpperCase() + tabId.slice(1)}`));
  }

  open() {
    this._populateFromGovernance();
    this.container.style.display = 'flex';
  }

  close() {
    this.container.style.display = 'none';
  }

  isOpen() {
    return this.container && this.container.style.display === 'flex';
  }

  _populateFromGovernance() {
    const projDesc = this.governance.getActiveProjectDescriptor();
    if (!projDesc) return;

    const subTitle = document.getElementById('prefsProjectSubtitle');
    const activeLabel = document.getElementById('prefsActiveProjectLabel');
    if (subTitle) subTitle.textContent = `${projDesc.nome} (v${projDesc.versao || '3.0.0'})`;
    if (activeLabel) activeLabel.textContent = projDesc.id.toUpperCase();

    // 1. Geral
    const idInput = document.getElementById('prefProjectId');
    const nameInput = document.getElementById('prefProjectName');
    const engineSel = document.getElementById('prefEngineTarget');
    const mainSceneSel = document.getElementById('prefMainScene');
    const godotRoot = document.getElementById('prefGodotRoot');

    if (idInput) idInput.value = projDesc.id;
    if (nameInput) nameInput.value = projDesc.nome;
    if (engineSel) engineSel.value = projDesc.engine_governance?.engine_alvo || 'Godot 4.3+ / Three.js PBR';
    if (godotRoot) godotRoot.value = projDesc.engine_governance?.godot_root || 'res://scenes/';

    // Preenche opções de cenas do projeto
    if (mainSceneSel) {
      mainSceneSel.innerHTML = '';
      const cenas = projDesc.cenas_do_projeto || {};
      for (const [sId, sDef] of Object.entries(cenas)) {
        const opt = document.createElement('option');
        opt.value = sId;
        opt.textContent = `${sDef.icone || '🎬'} ${sDef.nome}`;
        if (sId === projDesc.engine_governance?.cena_principal) opt.selected = true;
        mainSceneSel.appendChild(opt);
      }
    }

    // 2. Física & Camadas de Colisão
    const colContainer = document.getElementById('prefsCollisionLayersContainer');
    if (colContainer) {
      colContainer.innerHTML = '';
      const layers = projDesc.engine_governance?.collision_layers || {
        1: 'Terreno_Natural',
        2: 'Estruturas_e_Muralhas',
        3: 'Recursos_Colheitaveis',
        4: 'Servos_e_Legiao',
        5: 'Santuarios_e_Altares'
      };

      for (let bit = 1; bit <= 8; bit++) {
        const val = layers[bit] || (bit <= 5 ? `Camada_${bit}` : `Livre_${bit}`);
        const row = document.createElement('div');
        row.className = 'prefs-collision-row';
        row.innerHTML = `
          <span class="bit-badge">Bit ${bit}</span>
          <input type="text" class="bone-input-dark collision-input" data-bit="${bit}" value="${val}" />
        `;
        colContainer.appendChild(row);
      }
    }

    // 3. Grade & Métrica
    const tileDim = projDesc.engine_governance?.grid_isometrica?.tile_dimensao_m || [2.0, 2.0];
    const tileX = document.getElementById('prefTileX');
    const tileZ = document.getElementById('prefTileZ');
    if (tileX) tileX.value = tileDim[0] || 2.0;
    if (tileZ) tileZ.value = tileDim[1] || 2.0;

    // 4. Viewport Defaults
    if (this.viewer) {
      const presetSel = document.getElementById('prefLightingPreset');
      if (presetSel && this.viewer.activeLightingPreset) {
        presetSel.value = this.viewer.activeLightingPreset;
      }
    }
  }

  _save() {
    const projDesc = this.governance.getActiveProjectDescriptor();
    if (!projDesc) return;

    const nameInput = document.getElementById('prefProjectName');
    const engineSel = document.getElementById('prefEngineTarget');
    const mainSceneSel = document.getElementById('prefMainScene');
    const godotRoot = document.getElementById('prefGodotRoot');
    const tileX = document.getElementById('prefTileX');
    const tileZ = document.getElementById('prefTileZ');
    const presetSel = document.getElementById('prefLightingPreset');

    if (nameInput) projDesc.nome = nameInput.value.trim() || projDesc.nome;
    if (!projDesc.engine_governance) projDesc.engine_governance = {};

    if (engineSel) projDesc.engine_governance.engine_alvo = engineSel.value;
    if (mainSceneSel) projDesc.engine_governance.cena_principal = mainSceneSel.value;
    if (godotRoot) projDesc.engine_governance.godot_root = godotRoot.value.trim();

    if (!projDesc.engine_governance.grid_isometrica) projDesc.engine_governance.grid_isometrica = {};
    if (tileX && tileZ) {
      projDesc.engine_governance.grid_isometrica.tile_dimensao_m = [
        parseFloat(tileX.value) || 2.0,
        parseFloat(tileZ.value) || 2.0
      ];
    }

    // Salva camadas de colisão
    const colInputs = this.container.querySelectorAll('.collision-input');
    const updatedLayers = {};
    colInputs.forEach(inp => {
      const bit = parseInt(inp.dataset.bit, 10);
      const val = inp.value.trim();
      if (val) updatedLayers[bit] = val;
    });
    projDesc.engine_governance.collision_layers = updatedLayers;

    // Aplica iluminação se viewer existir
    if (this.viewer && presetSel) {
      this.viewer.setLightingPreset(presetSel.value);
    }

    // Notifica callback
    if (typeof this.onSave === 'function') {
      this.onSave(projDesc);
    }

    this.close();
  }

  destroy() {
    this._listeners.forEach(({ el, ev, fn }) => {
      el?.removeEventListener(ev, fn);
    });
    this._listeners = [];
    this.container?.remove();
    this.container = null;
  }
}
