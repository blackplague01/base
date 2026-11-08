/**
 * LightLayersUI.js · Gestor de Camadas e Nós de Iluminação (Estilo Godot 4)
 * 
 * Permite adicionar, calibrar e inspecionar nós de luz (OmniLight3D / SpotLight3D)
 * anexados ao Bone selecionado, com sincronia ao vivo no Viewport 3D Three.js
 * e persistência canônica no manifesto_necro_void.json.
 */

export class LightLayersUI {
  constructor({ viewer, catalog, modal }) {
    this.viewer = viewer;
    this.catalog = catalog;
    this.modal = modal;

    this.container = document.getElementById('lightNodesContainer');
    this.countBadge = document.getElementById('lblLightNodesCount');
    this.btnAddOmni = document.getElementById('btnAddOmniLight');
    this.btnAddSpot = document.getElementById('btnAddSpotLight');

    this.activeItem = null;
    this.activeLights = [];

    this._bindEvents();
  }

  _bindEvents() {
    if (this.btnAddOmni) {
      this.btnAddOmni.addEventListener('click', () => this.addLightNode('OmniLight3D'));
    }
    if (this.btnAddSpot) {
      this.btnAddSpot.addEventListener('click', () => this.addLightNode('SpotLight3D'));
    }

    // Escuta seleção de modelo no catálogo
    if (this.catalog) {
      if (typeof this.catalog.subscribe === 'function') {
        this.catalog.subscribe((event, data) => {
          if (event === 'modelo_selecionado' || event === 'catalogo_atualizado') {
            this.setActiveItem(data?.item || this.catalog.getSelectedItem());
          }
        });
      } else if (typeof this.catalog.on === 'function') {
        this.catalog.on('modelo_selecionado', (item) => {
          this.setActiveItem(item);
        });
      }
    }
  }

  setActiveItem(item) {
    this.activeItem = item;
    if (!item) {
      this.activeLights = [];
      this.render();
      this._syncViewerLights();
      return;
    }

    // Carrega luzes do item ou presets canônicos
    if (Array.isArray(item.luzes) && item.luzes.length > 0) {
      this.activeLights = JSON.parse(JSON.stringify(item.luzes));
    } else if (item.bone && Array.isArray(item.bone.luzes) && item.bone.luzes.length > 0) {
      this.activeLights = JSON.parse(JSON.stringify(item.bone.luzes));
    } else {
      // Fallback para presets conhecidos (ex: candelabro, tocha, pedestal)
      const presets = this._getKnownPresets(item.modelId || item.id || '');
      this.activeLights = presets ? JSON.parse(JSON.stringify(presets)) : [];
      if (this.activeLights.length > 0) {
        item.luzes = this.activeLights;
      }
    }

    this.render();
    this._syncViewerLights();
  }

  _getKnownPresets(rawId) {
    const id = rawId.toLowerCase();
    if (id.includes('candelabro')) {
      return [
        {
          id: 'luz_candelabro_topo',
          nome: 'Chama das Velas (Cúpula)',
          tipo: 'OmniLight3D',
          cor: '#f59e0b',
          energia: 2.8,
          alcance: 14.0,
          offset: [0, 6.5, 0],
          sombra: true,
          flicker: true
        }
      ];
    }
    if (id.includes('pedestal_evisceracao') || id.includes('talho_disp')) {
      return [
        {
          id: 'luz_talho_ritual',
          nome: 'Brasa Ritual Carmesim',
          tipo: 'OmniLight3D',
          cor: '#dc2626',
          energia: 1.5,
          alcance: 8.0,
          offset: [0, 2.8, 0],
          sombra: false,
          flicker: false
        }
      ];
    }
    if (id.includes('ritual_torus') || id.includes('altar')) {
      return [
        {
          id: 'luz_torus_astral',
          nome: 'Vórtice do Vazio',
          tipo: 'OmniLight3D',
          cor: '#a855f7',
          energia: 3.2,
          alcance: 16.0,
          offset: [0, 1.8, 0],
          sombra: true,
          flicker: true
        }
      ];
    }
    if (id.includes('lampiao') || id.includes('tocha')) {
      return [
        {
          id: 'luz_tocha_fogo',
          nome: 'Chama de Óleo',
          tipo: 'OmniLight3D',
          cor: '#fbbf24',
          energia: 2.2,
          alcance: 10.0,
          offset: [0, 3.5, 0],
          sombra: true,
          flicker: true
        }
      ];
    }
    return null;
  }

  addLightNode(tipo = 'OmniLight3D') {
    if (!this.activeItem) {
      if (this.modal) this.modal.showToast('Selecione uma peça no Arquivo de Almas antes de criar um nó de luz.', 'blood');
      return;
    }

    const idx = this.activeLights.length + 1;
    const isSpot = tipo === 'SpotLight3D';
    const novaLuz = {
      id: `luz_${Date.now()}_${idx}`,
      nome: isSpot ? `SpotLight_${idx} (Foco)` : `OmniLight_${idx} (Tocha)`,
      tipo,
      cor: isSpot ? '#38bdf8' : '#f59e0b',
      energia: isSpot ? 3.5 : 2.5,
      alcance: isSpot ? 20.0 : 12.0,
      offset: [0, 4.0, 0],
      sombra: true,
      flicker: !isSpot,
      spotAngle: isSpot ? 45 : undefined,
      spotPenumbra: isSpot ? 0.4 : undefined
    };

    this.activeLights.push(novaLuz);
    this._persistItemLights();
    this.render();
    this._syncViewerLights();

    if (this.modal) {
      this.modal.showToast(`Nó [${tipo}] ancorado na peça '${this.activeItem.name}'.`, 'gold');
    }
  }

  removeLightNode(id) {
    this.activeLights = this.activeLights.filter(l => l.id !== id);
    this._persistItemLights();
    this.render();
    this._syncViewerLights();
  }

  updateLightProperty(id, prop, value) {
    const light = this.activeLights.find(l => l.id === id);
    if (!light) return;

    if (prop === 'offset_x') light.offset[0] = parseFloat(value) || 0;
    else if (prop === 'offset_y') light.offset[1] = parseFloat(value) || 0;
    else if (prop === 'offset_z') light.offset[2] = parseFloat(value) || 0;
    else if (prop === 'energia' || prop === 'alcance' || prop === 'spotAngle' || prop === 'spotPenumbra') {
      light[prop] = parseFloat(value) || 0;
    } else {
      light[prop] = value;
    }

    this._persistItemLights();
    this._syncViewerLights();
  }

  _persistItemLights() {
    if (!this.activeItem) return;
    this.activeItem.luzes = this.activeLights;
    if (this.activeItem.bone) {
      this.activeItem.bone.luzes = this.activeLights;
    }
  }

  _syncViewerLights() {
    if (this.viewer && typeof this.viewer.setCustomLightNodes === 'function') {
      this.viewer.setCustomLightNodes(this.activeLights);
    }
  }

  render() {
    if (!this.container) return;

    const count = this.activeLights.length;
    if (this.countBadge) {
      this.countBadge.textContent = `${count} ${count === 1 ? 'nó' : 'nós'}`;
    }

    if (count === 0) {
      this.container.innerHTML = `
        <div style="color: #64748b; font-size: 0.65rem; text-align: center; padding: 12px 4px; background: rgba(0,0,0,0.2); border: 1px dashed #334155; border-radius: 4px;">
          Nenhum nó de luz anexado a este Bone.<br/>
          Clique em <strong>+ OmniLight3D</strong> ou <strong>+ SpotLight3D</strong> acima para criar uma camada.
        </div>
      `;
      return;
    }

    this.container.innerHTML = '';
    this.activeLights.forEach((light) => {
      const isSpot = light.tipo === 'SpotLight3D';
      const card = document.createElement('div');
      card.className = 'bone-light-card';
      card.style.cssText = `
        background: #0d121f;
        border: 1px solid ${isSpot ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.3)'};
        border-radius: 4px;
        padding: 6px 8px;
        margin-bottom: 6px;
      `;

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 3px;">
          <div style="display: flex; align-items: center; gap: 5px;">
            <span>${isSpot ? '🔦' : '💡'}</span>
            <input type="text" class="bone-field-input light-name-input" value="${light.nome}" style="font-size: 0.68rem; font-weight: bold; width: 140px; padding: 1px 4px; background: transparent; border: 1px dashed rgba(255,255,255,0.15); color: #f8fafc;" />
            <span style="font-size: 0.58rem; color: ${isSpot ? '#38bdf8' : '#f59e0b'}; background: rgba(0,0,0,0.3); padding: 1px 4px; border-radius: 2px;">${light.tipo}</span>
          </div>
          <button type="button" class="btn-delete-light" title="Excluir nó de luz" style="background: transparent; border: none; color: #ef4444; cursor: pointer; font-size: 0.75rem;">🗑️</button>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 4px;">
          <div>
            <span style="font-size: 0.6rem; color: #94a3b8; display: block;">Cor da Chama:</span>
            <div style="display: flex; align-items: center; gap: 4px; margin-top: 1px;">
              <input type="color" class="light-color-input" value="${light.cor}" style="width: 22px; height: 20px; padding: 0; border: 1px solid #334155; background: transparent; cursor: pointer;" />
              <span class="light-color-hex" style="font-size: 0.62rem; color: #cbd5e1; font-family: monospace;">${light.cor}</span>
            </div>
          </div>
          <div>
            <span style="font-size: 0.6rem; color: #94a3b8; display: block;">Energia (Intensidade):</span>
            <input type="number" step="0.2" class="bone-field-input light-energy-input" value="${light.energia}" style="width: 100%; font-size: 0.68rem; padding: 2px 4px;" />
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 4px;">
          <div>
            <span style="font-size: 0.6rem; color: #94a3b8; display: block;">Alcance / Raio (m):</span>
            <input type="number" step="1.0" class="bone-field-input light-range-input" value="${light.alcance}" style="width: 100%; font-size: 0.68rem; padding: 2px 4px;" />
          </div>
          <div style="display: flex; flex-direction: column; justify-content: center; gap: 3px;">
            <label style="font-size: 0.6rem; color: #cbd5e1; display: flex; align-items: center; gap: 4px; cursor: pointer;">
              <input type="checkbox" class="light-shadow-input" ${light.sombra ? 'checked' : ''} />
              Sombra Projetada
            </label>
            <label style="font-size: 0.6rem; color: #cbd5e1; display: flex; align-items: center; gap: 4px; cursor: pointer;">
              <input type="checkbox" class="light-flicker-input" ${light.flicker ? 'checked' : ''} />
              Flicker Orgânico (Chama)
            </label>
          </div>
        </div>

        ${isSpot ? `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 4px;">
          <div>
            <span style="font-size: 0.6rem; color: #38bdf8; display: block;">Ângulo do Cone (°):</span>
            <input type="number" step="5" class="bone-field-input light-angle-input" value="${light.spotAngle || 45}" style="width: 100%; font-size: 0.68rem; padding: 2px 4px;" />
          </div>
          <div>
            <span style="font-size: 0.6rem; color: #38bdf8; display: block;">Penumbra da Borda:</span>
            <input type="number" step="0.1" max="1.0" min="0" class="bone-field-input light-penumbra-input" value="${light.spotPenumbra || 0.4}" style="width: 100%; font-size: 0.68rem; padding: 2px 4px;" />
          </div>
        </div>
        ` : ''}

        <div style="border-top: 1px dashed rgba(255,255,255,0.06); padding-top: 3px; margin-top: 3px;">
          <span style="font-size: 0.58rem; color: #64748b; display: block; margin-bottom: 2px;">Offset Relativo [X, Y, Z] (Metros):</span>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3px;">
            <input type="number" step="0.5" class="bone-field-input light-ox-input" value="${light.offset[0]}" placeholder="X" style="font-size: 0.65rem; padding: 1px 2px; text-align: center;" />
            <input type="number" step="0.5" class="bone-field-input light-oy-input" value="${light.offset[1]}" placeholder="Y" style="font-size: 0.65rem; padding: 1px 2px; text-align: center; color: #22c55e;" />
            <input type="number" step="0.5" class="bone-field-input light-oz-input" value="${light.offset[2]}" placeholder="Z" style="font-size: 0.65rem; padding: 1px 2px; text-align: center;" />
          </div>
        </div>
      `;

      // Eventos dos inputs
      card.querySelector('.btn-delete-light').addEventListener('click', () => this.removeLightNode(light.id));

      const nameInput = card.querySelector('.light-name-input');
      nameInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'nome', e.target.value));

      const colorInput = card.querySelector('.light-color-input');
      const hexSpan = card.querySelector('.light-color-hex');
      colorInput.addEventListener('input', (e) => {
        hexSpan.textContent = e.target.value;
        this.updateLightProperty(light.id, 'cor', e.target.value);
      });

      const energyInput = card.querySelector('.light-energy-input');
      energyInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'energia', e.target.value));

      const rangeInput = card.querySelector('.light-range-input');
      rangeInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'alcance', e.target.value));

      const shadowInput = card.querySelector('.light-shadow-input');
      shadowInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'sombra', e.target.checked));

      const flickerInput = card.querySelector('.light-flicker-input');
      flickerInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'flicker', e.target.checked));

      if (isSpot) {
        const angleInput = card.querySelector('.light-angle-input');
        if (angleInput) angleInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'spotAngle', e.target.value));
        const penumbraInput = card.querySelector('.light-penumbra-input');
        if (penumbraInput) penumbraInput.addEventListener('change', (e) => this.updateLightProperty(light.id, 'spotPenumbra', e.target.value));
      }

      const ox = card.querySelector('.light-ox-input');
      const oy = card.querySelector('.light-oy-input');
      const oz = card.querySelector('.light-oz-input');
      ox.addEventListener('change', (e) => this.updateLightProperty(light.id, 'offset_x', e.target.value));
      oy.addEventListener('change', (e) => this.updateLightProperty(light.id, 'offset_y', e.target.value));
      oz.addEventListener('change', (e) => this.updateLightProperty(light.id, 'offset_z', e.target.value));

      this.container.appendChild(card);
    });
  }
}
