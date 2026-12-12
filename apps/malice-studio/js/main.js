// =============================================================================
// 🩸 MALICE STUDIO · Application Orchestrator (ES6 Module)
// Coordinates Tabs, Bridge Telemetry, Three.js Stage, DOM Transport & 3 UIs.
// Enforces Véu entre Mundos and full teardown without memory leaks.
// =============================================================================

import engineRegistry from './core/EngineRegistry.js';
import MaliceApi from './core/MaliceApi.js';
import { StageViewport3D } from './stage/StageViewport3D.js';
import { ActorInspectorUI } from './ui/ActorInspectorUI.js';
import { NarrativeEditorUI } from './ui/NarrativeEditorUI.js';
import { CampaignDirectorUI } from './ui/CampaignDirectorUI.js';

class MaliceStudioApp {
  constructor() {
    this.registry = engineRegistry;
    this.api = MaliceApi;
    this.stage = null;
    this.uis = {};
    this._activeTab = 'actors';
    this._domCleanups = [];
    this._busUnsubs = [];
    this._toastTimers = new Set();
    this._transport = { name: '', paused: false, loop: true, speed: 1, isScrubbing: false };
    this._stageOpts = { autoRotate: false, wireframe: false, showGrid: true };
  }

  _listenDom(el, type, handler, opts) {
    if (!el) return;
    el.addEventListener(type, handler, opts);
    this._domCleanups.push(() => el.removeEventListener(type, handler, opts));
  }

  _listenBus(event, handler) {
    this._busUnsubs.push(this.registry.on(event, handler));
  }

  async boot() {
    this._cacheDom();
    this._bindTabsAndStageControls();
    this._bindTransportControls();
    this._bindBusEvents();

    this.stage = new StageViewport3D({ host: this.dom.stageCanvasHost, registry: this.registry, api: this.api });
    this.registry.registerService('stage', this.stage);
    this.registry.registerService('api', this.api);
    await this.refreshBridgeStatus();

    for (const [key, UiClass, container] of [
      ['actors', ActorInspectorUI, this.dom.tabActors],
      ['narrative', NarrativeEditorUI, this.dom.tabNarrative],
      ['campaign', CampaignDirectorUI, this.dom.tabCampaign]
    ]) {
      try {
        const ui = new UiClass({ container, registry: this.registry, api: this.api });
        this.uis[key] = ui;
        await ui.mount();
      } catch (err) {
        console.error(`[MaliceStudio] Failed to mount UI "${key}":`, err);
        this.showToast(`Falha ao montar aba "${key}": ${err.message}`, 'error');
      }
    }
    this.setActiveTab('actors');
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      workspace: $('studio-workspace'),
      tabButtons: Array.from(document.querySelectorAll('.studio-tab[data-tab]')),
      tabActors: $('tab-actors'), tabNarrative: $('tab-narrative'), tabCampaign: $('tab-campaign'),
      bridgeStatusPanel: $('bridge-status-panel'),
      bridgeIndicator: $('bridge-indicator'), bridgeStatusText: $('bridge-status-text'),
      btnRefreshBridge: $('btn-refresh-bridge'), btnHeaderToggleStage: $('btn-header-toggle-stage'),
      countEnemies: $('count-enemies'), countNpcs: $('count-npcs'),
      countNarratives: $('count-narratives'), countItems: $('count-items'),
      stageCanvasHost: $('stage-canvas-host'), stageActorKind: $('stage-actor-kind'),
      stageActorName: $('stage-actor-name'), stageModelPath: $('stage-model-path'),
      stageOverlay: $('stage-overlay-status'), stageOverlayText: $('stage-overlay-text'),
      btnResetCam: $('btn-stage-reset-cam'), btnAutoRotate: $('btn-stage-autorotate'),
      btnWireframe: $('btn-stage-wireframe'), btnGrid: $('btn-stage-grid'),
      btnCollapseStage: $('btn-stage-collapse'), btnExpandRail: $('btn-stage-expand-rail'),
      playBtn: $('transport-play-btn'), clipSelect: $('transport-clip-select'),
      scrubber: $('transport-scrubber'), timecode: $('transport-timecode'),
      loopBtn: $('transport-loop-btn'), speedSelect: $('transport-speed-select'),
      atmoParanoia: $('atmo-paranoia'), atmoEscassez: $('atmo-escassez'),
      atmoEstranheza: $('atmo-estranheza'), atmoAcustica: $('atmo-acustica'),
      atmoPoco: $('atmo-poco'), toastContainer: $('toast-container')
    };
  }

  _setStageCollapsed(collapsed) {
    const isCollapsed = Boolean(collapsed);
    this.dom.workspace.classList.toggle('stage-collapsed', isCollapsed);
    this.dom.workspace.classList.toggle('is-stage-collapsed', isCollapsed);
    this.dom.workspace.classList.toggle('has-stage-open', !isCollapsed);
    this.dom.btnCollapseStage?.setAttribute('aria-pressed', String(isCollapsed));
    if (this.dom.btnHeaderToggleStage) {
      this.dom.btnHeaderToggleStage.classList.toggle('is-active', !isCollapsed);
      this.dom.btnHeaderToggleStage.setAttribute('aria-pressed', String(!isCollapsed));
    }
    if (!isCollapsed) {
      requestAnimationFrame(() => this.stage?._handleResize?.());
    }
  }

  _bindTabsAndStageControls() {
    for (const btn of this.dom.tabButtons) {
      this._listenDom(btn, 'click', () => btn.dataset.tab && this.setActiveTab(btn.dataset.tab));
    }
    this._listenDom(this.dom.btnRefreshBridge, 'click', () => this.refreshBridgeStatus(true));
    this._listenDom(this.dom.btnResetCam, 'click', () => this.registry.emit('stage:resetCamera'));

    const bindStageToggle = (btn, key) => {
      this._listenDom(btn, 'click', () => {
        this._stageOpts[key] = !this._stageOpts[key];
        btn.classList.toggle('is-active', this._stageOpts[key]);
        btn.setAttribute('aria-pressed', String(this._stageOpts[key]));
        this.registry.emit('stage:setOptions', { [key]: this._stageOpts[key] });
      });
    };
    bindStageToggle(this.dom.btnAutoRotate, 'autoRotate');
    bindStageToggle(this.dom.btnWireframe, 'wireframe');
    bindStageToggle(this.dom.btnGrid, 'showGrid');

    const toggleStage = () => {
      const collapsed = this.dom.workspace.classList.contains('stage-collapsed');
      this._setStageCollapsed(!collapsed);
    };
    this._listenDom(this.dom.btnCollapseStage, 'click', toggleStage);
    this._listenDom(this.dom.btnHeaderToggleStage, 'click', toggleStage);
    this._listenDom(this.dom.btnExpandRail, 'click', () => this._setStageCollapsed(false));
  }

  setActiveTab(tabKey) {
    if (!['actors', 'narrative', 'campaign'].includes(tabKey)) return;
    this._activeTab = tabKey;

    for (const btn of this.dom.tabButtons) {
      const active = btn.dataset.tab === tabKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }

    const panes = { actors: this.dom.tabActors, narrative: this.dom.tabNarrative, campaign: this.dom.tabCampaign };
    for (const [key, pane] of Object.entries(panes)) {
      if (!pane) continue;
      const active = key === tabKey;
      pane.classList.toggle('is-active', active);
      pane.hidden = !active;
    }

    const isWide = tabKey !== 'actors';
    this.dom.workspace.classList.toggle('mode-wide-editor', isWide);
    this._setStageCollapsed(isWide);
    this.registry.setState('activeTab', tabKey);
    this.registry.emit('studio:tabChanged', { tab: tabKey });
  }

  _bindTransportControls() {
    this._listenDom(this.dom.playBtn, 'click', () => {
      this._transport.paused = !this._transport.paused;
      this.dom.playBtn.textContent = this._transport.paused ? '▶' : '❚❚';
      this.registry.emit('stage:playAnimation', {
        name: this._transport.name, paused: this._transport.paused,
        loop: this._transport.loop, speed: this._transport.speed
      });
    });

    this._listenDom(this.dom.clipSelect, 'change', () => {
      this._transport.name = this.dom.clipSelect.value;
      this._transport.paused = false;
      this.dom.playBtn.textContent = '❚❚';
      this.registry.emit('stage:playAnimation', {
        name: this._transport.name, paused: false,
        loop: this._transport.loop, speed: this._transport.speed
      });
    });

    this._listenDom(this.dom.loopBtn, 'click', () => {
      this._transport.loop = !this._transport.loop;
      this.dom.loopBtn.classList.toggle('is-active', this._transport.loop);
      this.dom.loopBtn.setAttribute('aria-pressed', String(this._transport.loop));
      this.registry.emit('stage:playAnimation', { loop: this._transport.loop });
    });

    this._listenDom(this.dom.speedSelect, 'change', () => {
      this._transport.speed = Number(this.dom.speedSelect.value) || 1;
      this.registry.emit('stage:playAnimation', { speed: this._transport.speed });
    });

    this._listenDom(this.dom.scrubber, 'pointerdown', () => { this._transport.isScrubbing = true; });
    this._listenDom(this.dom.scrubber, 'pointerup', () => { this._transport.isScrubbing = false; });
    this._listenDom(this.dom.scrubber, 'input', () => {
      this.registry.emit('stage:seekAnimation', { progress: Number(this.dom.scrubber.value) / 1000 });
    });
  }

  _bindBusEvents() {
    this._listenBus('narrative:openPath', (payload) => {
      const targetPath = typeof payload === 'string' ? payload : (payload?.path || payload?.narrativePath || '');
      this.setActiveTab('narrative');
      if (!targetPath) return;
      this.registry.setState('narrative:requestedPath', targetPath);
      const nav = this.uis.narrative;
      if (typeof nav?.openByPath === 'function') nav.openByPath(targetPath);
      else if (typeof nav?.openPath === 'function') nav.openPath(targetPath);
      else if (typeof nav?.openNarrative === 'function') nav.openNarrative(targetPath);
      else if (typeof nav?.loadNarrative === 'function') nav.loadNarrative(targetPath);
    });

    this._listenBus('stage:loading', ({ actor }) => {
      this._updateStageHeader(actor);
      this._setStageOverlay(`Materializando ${actor?.modelPath || 'modelo 3D'}...`, false);
    });
    this._listenBus('stage:actorLoaded', ({ actor }) => {
      this._updateStageHeader(actor);
      this.dom.stageOverlay.classList.add('is-hidden');
      this.dom.stageOverlay.classList.remove('is-error');
    });
    this._listenBus('stage:error', ({ message, actor }) => {
      if (actor) this._updateStageHeader(actor);
      this._setStageOverlay(message || 'Erro ao carregar modelo 3D.', true);
    });
    this._listenBus('stage:animationsLoaded', ({ animations = [], active = '' }) => {
      this._populateAnimationTransport(animations, active);
    });
    this._listenBus('stage:animationTime', ({ name, currentTime, duration, progress, paused }) => {
      if (name) this._transport.name = name;
      this._transport.paused = Boolean(paused);
      this.dom.playBtn.textContent = this._transport.paused ? '▶' : '❚❚';
      if (!this._transport.isScrubbing) this.dom.scrubber.value = String(Math.round((progress || 0) * 1000));
      this.dom.timecode.textContent = `${(currentTime || 0).toFixed(2)}s / ${(duration || 0).toFixed(2)}s`;
      if (name && this.dom.clipSelect.value !== name) this.dom.clipSelect.value = name;
    });

    this._listenBus('campaign:parametricChanged', (payload) => {
      const f = payload?.parametricField || payload;
      if (!f || typeof f !== 'object') return;
      if (f.paranoia !== undefined) this.dom.atmoParanoia.textContent = Number(f.paranoia).toFixed(2);
      if (f.escassez !== undefined) this.dom.atmoEscassez.textContent = Number(f.escassez).toFixed(2);
      if (f.estranheza !== undefined) this.dom.atmoEstranheza.textContent = Number(f.estranheza).toFixed(2);
      if (f.pressao_acustica !== undefined) this.dom.atmoAcustica.textContent = Number(f.pressao_acustica).toFixed(2);
      if (f.profundidade_poco !== undefined) this.dom.atmoPoco.textContent = String(Math.round(Number(f.profundidade_poco)));
    });

    const onToast = (p) => {
      if (typeof p === 'string') this.showToast(p, 'info');
      else if (p?.message) this.showToast(p.message, p.type || 'info');
    };
    this._listenBus('ui:toast', onToast);
    this._listenBus('toast:show', onToast);
    this._listenBus('bridge:refreshStatus', () => this.refreshBridgeStatus(false));
    this._listenBus('actors:changed', () => this.refreshBridgeStatus(false));
    this._listenBus('narrative:saved', () => this.refreshBridgeStatus(false));
  }

  _updateStageHeader(actor) {
    if (!actor) return;
    const isEnemy = actor.kind === 'enemy';
    this.dom.stageActorKind.textContent = isEnemy ? 'INIMIGO' : 'NPC';
    this.dom.stageActorKind.classList.toggle('is-enemy', isEnemy);
    this.dom.stageActorKind.classList.toggle('is-npc', !isEnemy);
    this.dom.stageActorName.textContent = actor.name || actor.id || 'Ator';
    this.dom.stageModelPath.textContent = actor.modelPath || '—';
  }

  _setStageOverlay(text, isError) {
    this.dom.stageOverlayText.textContent = text;
    this.dom.stageOverlay.classList.remove('is-hidden');
    this.dom.stageOverlay.classList.toggle('is-error', Boolean(isError));
  }

  _populateAnimationTransport(animations, active) {
    const hasClips = Array.isArray(animations) && animations.length > 0;
    this.dom.clipSelect.innerHTML = '';

    if (!hasClips) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Sem clipes no .glb';
      this.dom.clipSelect.appendChild(opt);
      this.dom.timecode.textContent = '0.00s / 0.00s';
      this.dom.scrubber.value = '0';
    } else {
      for (const clip of animations) {
        const opt = document.createElement('option');
        opt.value = clip.name;
        opt.textContent = `${clip.name} (${Number(clip.duration || 0).toFixed(1)}s)`;
        this.dom.clipSelect.appendChild(opt);
      }
      this.dom.clipSelect.value = active || animations[0].name;
      this._transport.name = this.dom.clipSelect.value;
      this._transport.paused = false;
    }

    for (const el of [this.dom.playBtn, this.dom.clipSelect, this.dom.scrubber, this.dom.loopBtn, this.dom.speedSelect]) {
      el.disabled = !hasClips;
    }
    this.dom.playBtn.textContent = this._transport.paused ? '▶' : '❚❚';
  }

  async refreshBridgeStatus(notify = false) {
    this.dom.bridgeIndicator.classList.remove('is-online', 'is-offline');
    this.dom.bridgeIndicator.classList.add('is-loading');
    this.dom.bridgeStatusText.textContent = 'Verificando Bridge...';
    try {
      const status = await this.api.getStatus();
      const online = Boolean(status?.accessible);
      this.dom.bridgeIndicator.classList.remove('is-loading');
      this.dom.bridgeIndicator.classList.toggle('is-online', online);
      this.dom.bridgeIndicator.classList.toggle('is-offline', !online);
      const rootPath = status?.maliceRoot || 'C:\\Users\\marcu\\Documents\\malice';
      this.dom.bridgeStatusText.textContent = online ? 'Bridge Online' : 'Projeto Inacessível';
      if (this.dom.bridgeStatusPanel) this.dom.bridgeStatusPanel.title = `Bridge Local · ${rootPath}`;
      if (this.dom.bridgeIndicator) this.dom.bridgeIndicator.title = `Projeto Malice: ${rootPath}`;

      const c = status?.counts || {};
      this.dom.countEnemies.textContent = `E:${c.enemies ?? 0}`;
      this.dom.countNpcs.textContent = `N:${c.npcs ?? 0}`;
      this.dom.countNarratives.textContent = `G:${c.narratives ?? 0}`;
      this.dom.countItems.textContent = `I:${c.items ?? 0}`;
      this.registry.setState('bridgeStatus', status);
      if (notify) this.showToast('Bridge local sincronizada.', online ? 'ok' : 'warn');
    } catch (err) {
      this.dom.bridgeIndicator.classList.remove('is-loading', 'is-online');
      this.dom.bridgeIndicator.classList.add('is-offline');
      this.dom.bridgeStatusText.textContent = 'Bridge Offline';
      if (notify) this.showToast(`Bridge offline: ${err.message}`, 'error');
    }
  }

  showToast(message, type = 'info') {
    if (!message || !this.dom.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    this.dom.toastContainer.appendChild(toast);
    const timer = window.setTimeout(() => {
      this._toastTimers.delete(timer);
      toast.remove();
    }, 3400);
    this._toastTimers.add(timer);
  }

  dispose() {
    for (const t of this._toastTimers) window.clearTimeout(t);
    this._toastTimers.clear();
    for (const ui of Object.values(this.uis)) {
      try { ui?.destroy?.(); } catch (err) { console.error('[MaliceStudio] UI destroy error:', err); }
    }
    this.uis = {};
    this.stage?.dispose();
    this.stage = null;
    for (const fn of this._domCleanups) fn();
    this._domCleanups = [];
    for (const unsub of this._busUnsubs) unsub();
    this._busUnsubs = [];
    this.registry.dispose();
  }
}

const app = new MaliceStudioApp();
window.__maliceStudio = app;
window.addEventListener('beforeunload', () => app.dispose());
app.boot().catch((err) => console.error('[MaliceStudio] Fatal boot error:', err));
