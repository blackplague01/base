// =============================================================================
// 🩸 MALICE STUDIO · Actor .tres Calibrator UI (EnemyData & DesgarradoData)
// =============================================================================

import {
  ActorCreateModal,
  BASIC_ANIMATIONS_BY_KIND,
  CORE_ANIMATIONS_BY_KIND,
  ENEMY_STAT_GROUPS,
  NPC_STAT_GROUPS,
  escHtml,
  renderActorListHtml,
  renderEnemyIdentityHtml,
  renderNpcIdentityHtml,
  renderStatGroupsHtml
} from './ActorCreateModal.js';

const ENEMY_SAVE_KEYS = [
  'enemy_name', 'archetype', 'variant', 'weight_kg', 'max_hp', 'speed',
  'attack_damage', 'attack_range', 'attack_cooldown', 'sombrio_bpm_threshold',
  'stealth_detection_radius', 'hearing_sensitivity', 'flashlight_detection_range',
  'taquicardia_hearing_radius', 'allowed_animations'
];

const NPC_SAVE_KEYS = [
  'display_name', 'visual_archetype', 'max_hp', 'walk_speed', 'flee_speed',
  'panic_duration', 'panic_contagion_radius', 'max_stamina', 'is_invulnerable',
  'is_talkable', 'speaker_name', 'narrative_flow_path', 'is_merchant', 'allowed_animations'
];

function clearDisposers(list) {
  while (list.length > 0) list.pop()();
}

export class ActorInspectorUI {
  constructor({ container, registry, api }) {
    this.container = container;
    this.registry = registry;
    this.api = api;

    this.actors = [];
    this.items = [];
    this.narratives = [];
    this.selectedActor = null;
    this.draft = {};
    this.dirty = false;
    this._tradeDirtyKeys = new Set();
    this.stageAnimations = [];
    this.saving = false;

    this._shellDisposers = [];
    this._listDisposers = [];
    this._editorDisposers = [];
    this._animDisposers = [];
    this._regUnsubscribers = [];
    this._createModal = null;
    this._els = {};
  }

  _listen(bucket, el, evt, fn) {
    if (!el) return;
    el.addEventListener(evt, fn);
    bucket.push(() => el.removeEventListener(evt, fn));
  }

  _sub(event, handler) {
    if (!this.registry?.on) return;
    const unsub = this.registry.on(event, handler);
    if (typeof unsub === 'function') this._regUnsubscribers.push(unsub);
  }

  async _fetchActors() {
    const fn = this.api.listActors || this.api.getActors;
    const res = await fn.call(this.api);
    return Array.isArray(res) ? res : (res?.actors || [...(res?.enemies || []), ...(res?.npcs || [])]);
  }

  async _fetchItems() {
    const fn = this.api.listItems || this.api.getItems;
    const res = await fn.call(this.api);
    return Array.isArray(res) ? res : (res?.items || []);
  }

  async _fetchNarratives() {
    const fn = this.api.listNarratives || this.api.getNarratives;
    const res = await fn.call(this.api);
    return Array.isArray(res) ? res : (res?.narratives || []);
  }

  async _saveResource(relPath, updates) {
    if (typeof this.api.saveResource === 'function') return this.api.saveResource(relPath, updates);
    return this.api.updateResource(relPath, updates);
  }

  async mount() {
    if (!this.container) return;
    this._renderShell();

    this._createModal = new ActorCreateModal({
      host: this._els.createHost,
      api: this.api,
      onCreated: async (res) => {
        this._setStatus(`Ator criado: ${res?.path || res?.actor?.id || 'novo .tres'}`, 'ok');
        await this.reloadAll(res?.actor?.path || res?.path);
        this.registry?.emit('actors:changed', { actors: this.actors });
        this.registry?.emit('actors:updated', { actors: this.actors });
      }
    });

    this._sub('stage:animationsLoaded', (payload) => {
      const list = Array.isArray(payload) ? payload : (payload?.animations || payload?.clips || []);
      this.stageAnimations = list.map((item) => (typeof item === 'string' ? item : item?.name)).filter(Boolean);
      this._renderAnimationsMatrix();
    });

    this._sub('narrative:saved', async () => {
      try {
        this.narratives = await this._fetchNarratives();
        if (this.selectedActor?.kind === 'npc') this._renderEditor();
      } catch {
        // Ignore transient refresh failure
      }
    });

    await this.reloadAll();
  }

  _renderShell() {
    clearDisposers(this._shellDisposers);
    this.container.innerHTML = `
      <section class="studio-panel" style="display:flex;flex-direction:column;gap:12px;height:100%;color:#e6e2d8;">
        <header style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid #262938;padding-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h2 style="margin:0;font-family:Cinzel,serif;font-size:1.05rem;color:#c9a227;letter-spacing:0.06em;">CALIBRADOR DE ATORES (.tres)</h2>
            <span class="studio-badge" data-role="count-badge" style="font-family:'JetBrains Mono',monospace;font-size:0.72rem;padding:2px 8px;background:#191c29;border:1px solid #30354a;border-radius:999px;">0 atores</span>
            <span class="studio-badge" data-role="dirty-badge" style="font-family:'JetBrains Mono',monospace;font-size:0.72rem;padding:2px 8px;border-radius:999px;background:#16241c;color:#6ee7b7;border:1px solid #2b4a3a;">✓ Sincronizado</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="studio-btn" data-role="btn-create">+ Novo Ator (.tres)</button>
            <button type="button" class="studio-btn" data-role="btn-reload">↻ Recarregar</button>
            <button type="button" class="studio-btn studio-btn--primary" data-role="btn-save" disabled>Salvar .tres</button>
          </div>
        </header>
        <div data-role="create-host" style="display:none;"></div>
        <div class="studio-status" data-role="status" style="font-size:0.8rem;min-height:1.1em;font-family:'JetBrains Mono',monospace;"></div>
        <div class="actor-split-grid" style="display:grid;grid-template-columns:minmax(190px,235px) minmax(0,1fr);gap:14px;align-items:start;">
          <aside class="studio-panel" data-role="actor-list" style="background:#0f111a;border:1px solid #232738;border-radius:6px;padding:10px;max-height:72vh;overflow-y:auto;"></aside>
          <div data-role="editor-host" style="display:flex;flex-direction:column;gap:12px;min-width:0;"></div>
        </div>
      </section>`;

    this._els = {
      countBadge: this.container.querySelector('[data-role="count-badge"]'),
      dirtyBadge: this.container.querySelector('[data-role="dirty-badge"]'),
      btnCreate: this.container.querySelector('[data-role="btn-create"]'),
      btnReload: this.container.querySelector('[data-role="btn-reload"]'),
      btnSave: this.container.querySelector('[data-role="btn-save"]'),
      createHost: this.container.querySelector('[data-role="create-host"]'),
      status: this.container.querySelector('[data-role="status"]'),
      actorList: this.container.querySelector('[data-role="actor-list"]'),
      editorHost: this.container.querySelector('[data-role="editor-host"]')
    };

    this._listen(this._shellDisposers, this._els.btnCreate, 'click', () => this._createModal?.toggle());
    this._listen(this._shellDisposers, this._els.btnReload, 'click', () => this.reloadAll(this.selectedActor?.path));
    this._listen(this._shellDisposers, this._els.btnSave, 'click', () => this._handleSave());
  }

  async reloadAll(preferredPath = null) {
    this._setStatus('Carregando atores, itens e narrativas da Bridge...', 'info');
    const [actorsRes, itemsRes, narrativesRes] = await Promise.allSettled([
      this._fetchActors(),
      this._fetchItems(),
      this._fetchNarratives()
    ]);

    if (actorsRes.status === 'fulfilled') this.actors = actorsRes.value || [];
    else this._setStatus(`Erro ao listar atores: ${actorsRes.reason?.message || 'falha'}`, 'error');

    if (itemsRes.status === 'fulfilled') this.items = itemsRes.value || [];
    if (narrativesRes.status === 'fulfilled') this.narratives = narrativesRes.value || [];

    if (this._els.countBadge) {
      const enemiesCount = this.actors.filter((a) => a.kind === 'enemy').length;
      const npcsCount = this.actors.filter((a) => a.kind !== 'enemy').length;
      this._els.countBadge.textContent = `${enemiesCount} inimigos · ${npcsCount} NPCs`;
    }

    const target =
      (preferredPath && this.actors.find((a) => a.path === preferredPath)) ||
      (this.selectedActor && this.actors.find((a) => a.path === this.selectedActor.path)) ||
      this.actors[0] ||
      null;

    this._renderActorList();
    if (target) {
      this.selectActor(target);
      this._setStatus(`Conectado — ${this.actors.length} atores prontos para calibração.`, 'ok');
    } else {
      this.selectedActor = null;
      this._renderEditor();
    }
  }

  selectActor(actor) {
    if (!actor) return;
    this.selectedActor = actor;
    this.draft = structuredClone(actor.fields || {});
    if (!Array.isArray(this.draft.allowed_animations)) this.draft.allowed_animations = [];
    this._tradeDirtyKeys.clear();
    this._setDirty(false);
    this._renderActorList();
    this._renderEditor();
    this.registry?.emit('actor:selected', { actor });
  }

  _setDirty(flag) {
    this.dirty = Boolean(flag);
    if (this._els.btnSave) this._els.btnSave.disabled = !this.selectedActor || this.saving;
    if (this._els.dirtyBadge) {
      this._els.dirtyBadge.textContent = this.dirty ? '● Alterações pendentes' : '✓ Sincronizado';
      this._els.dirtyBadge.style.background = this.dirty ? '#2b1b14' : '#16241c';
      this._els.dirtyBadge.style.color = this.dirty ? '#fbbf24' : '#6ee7b7';
      this._els.dirtyBadge.style.borderColor = this.dirty ? '#c9a227' : '#2b4a3a';
    }
  }

  _setStatus(message, tone = 'info') {
    if (!this._els.status) return;
    const colors = { info: '#9ca3af', ok: '#6ee7b7', warn: '#fbbf24', error: '#d93842' };
    this._els.status.style.color = colors[tone] || colors.info;
    this._els.status.textContent = message;
  }

  _renderActorList() {
    clearDisposers(this._listDisposers);
    const host = this._els.actorList;
    if (!host) return;
    host.innerHTML = renderActorListHtml(this.actors, this.selectedActor?.path);
    host.querySelectorAll('[data-actor-path]').forEach((btn) => {
      this._listen(this._listDisposers, btn, 'click', () => {
        const found = this.actors.find((a) => a.path === btn.dataset.actorPath);
        if (found) this.selectActor(found);
      });
    });
  }

  _renderEditor() {
    clearDisposers(this._editorDisposers);
    clearDisposers(this._animDisposers);
    const host = this._els.editorHost;
    if (!host) return;

    const actor = this.selectedActor;
    if (!actor) {
      host.innerHTML = '<div class="studio-panel" style="padding:20px;color:#8e94a8;">Selecione um ator à esquerda para calibrar seus atributos .tres.</div>';
      return;
    }

    const isEnemy = actor.kind === 'enemy';
    const identityHtml = isEnemy
      ? renderEnemyIdentityHtml(actor, this.draft)
      : renderNpcIdentityHtml(actor, this.draft, this.narratives, this.items);
    const statsHtml = renderStatGroupsHtml(isEnemy ? ENEMY_STAT_GROUPS : NPC_STAT_GROUPS, this.draft);

    host.innerHTML = `${identityHtml}${statsHtml}<div class="studio-panel" data-role="anim-panel" style="background:#0f111a;border:1px solid #232738;border-radius:6px;padding:12px;"></div>`;
    this._bindEditorInputs(host);
    this._renderAnimationsMatrix();
  }

  _bindEditorInputs(host) {
    host.querySelectorAll('[data-text-field]').forEach((el) => {
      const key = el.dataset.textField;
      this._listen(this._editorDisposers, el, el.tagName === 'SELECT' ? 'change' : 'input', () => {
        this.draft[key] = el.value;
        this._setDirty(true);
        if (key === 'narrative_flow_path') {
          const openBtn = host.querySelector('[data-role="open-narrative"]');
          if (openBtn) openBtn.disabled = !el.value;
        }
      });
    });

    host.querySelectorAll('[data-int-field]').forEach((el) => {
      const key = el.dataset.intField;
      this._listen(this._editorDisposers, el, el.tagName === 'SELECT' ? 'change' : 'input', () => {
        const n = parseInt(el.value, 10);
        if (Number.isFinite(n)) {
          this.draft[key] = n;
          this._setDirty(true);
        }
      });
    });

    host.querySelectorAll('[data-bool-field]').forEach((el) => {
      const key = el.dataset.boolField;
      this._listen(this._editorDisposers, el, 'change', () => {
        this.draft[key] = Boolean(el.checked);
        this._setDirty(true);
      });
    });

    host.querySelectorAll('[data-trade-field]').forEach((el) => {
      const key = el.dataset.tradeField;
      this._listen(this._editorDisposers, el, 'change', () => {
        this.draft[key] = el.value || null;
        this._tradeDirtyKeys.add(key);
        this._setDirty(true);
      });
    });

    host.querySelectorAll('[data-stat-range]').forEach((rangeEl) => {
      const key = rangeEl.dataset.statRange;
      const numEl = host.querySelector(`[data-stat-num="${key}"]`);
      this._listen(this._editorDisposers, rangeEl, 'input', () => {
        const val = parseFloat(rangeEl.value);
        if (!Number.isFinite(val)) return;
        this.draft[key] = val;
        if (numEl) numEl.value = String(val);
        this._setDirty(true);
      });
      if (numEl) {
        this._listen(this._editorDisposers, numEl, 'input', () => {
          const val = parseFloat(numEl.value);
          if (!Number.isFinite(val)) return;
          this.draft[key] = val;
          rangeEl.value = String(val);
          this._setDirty(true);
        });
      }
    });

    const openNarrBtn = host.querySelector('[data-role="open-narrative"]');
    if (openNarrBtn) {
      this._listen(this._editorDisposers, openNarrBtn, 'click', () => {
        const path = this.draft.narrative_flow_path;
        if (path) this.registry?.emit('narrative:openPath', { path });
      });
    }
  }

  _renderAnimationsMatrix() {
    clearDisposers(this._animDisposers);
    const panel = this._els.editorHost?.querySelector('[data-role="anim-panel"]');
    const actor = this.selectedActor;
    if (!panel || !actor) return;

    const kind = actor.kind === 'enemy' ? 'enemy' : 'npc';
    const currentSet = new Set(Array.isArray(this.draft.allowed_animations) ? this.draft.allowed_animations : []);
    const stageSet = new Set(this.stageAnimations);
    const allNames = Array.from(new Set([...(CORE_ANIMATIONS_BY_KIND[kind] || []), ...this.stageAnimations, ...currentSet])).sort();

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <h3 style="margin:0;font-family:Cinzel,serif;font-size:0.86rem;color:#c9a227;">MATRIZ DE ANIMAÇÕES PERMITIDAS (allowed_animations)</h3>
          <span style="font-size:0.72rem;color:#8e94a8;font-family:'JetBrains Mono',monospace;">${currentSet.size}/${allNames.length} ativas · ${stageSet.size} clips no palco 3D</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="studio-btn" data-role="anim-all">Habilitar Todas</button>
          <button type="button" class="studio-btn" data-role="anim-basic">Somente Básicas</button>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${allNames.map((name) => {
          const checked = currentSet.has(name);
          const inGlb = stageSet.has(name);
          return `
            <label style="display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:4px;cursor:pointer;background:${checked ? '#23171d' : '#131622'};border:1px solid ${checked ? '#d93842' : '#262b3d'};font-family:'JetBrains Mono',monospace;font-size:0.75rem;">
              <input type="checkbox" data-anim-name="${escHtml(name)}" ${checked ? 'checked' : ''} style="accent-color:#d93842;" />
              <span>${escHtml(name)}</span>${inGlb ? '<span title="Presente no .glb 3D" style="color:#6ee7b7;font-size:0.68rem;">●3D</span>' : ''}
            </label>`;
        }).join('')}
      </div>`;

    panel.querySelectorAll('[data-anim-name]').forEach((cb) => {
      this._listen(this._animDisposers, cb, 'change', () => {
        const next = new Set(this.draft.allowed_animations || []);
        if (cb.checked) next.add(cb.dataset.animName);
        else next.delete(cb.dataset.animName);
        this.draft.allowed_animations = Array.from(next).sort();
        this._setDirty(true);
        this._renderAnimationsMatrix();
      });
    });

    this._listen(this._animDisposers, panel.querySelector('[data-role="anim-all"]'), 'click', () => {
      this.draft.allowed_animations = [...allNames];
      this._setDirty(true);
      this._renderAnimationsMatrix();
    });

    this._listen(this._animDisposers, panel.querySelector('[data-role="anim-basic"]'), 'click', () => {
      this.draft.allowed_animations = [...(BASIC_ANIMATIONS_BY_KIND[kind] || ['idle', 'walk', 'run', 'death'])];
      this._setDirty(true);
      this._renderAnimationsMatrix();
    });
  }

  async _handleSave() {
    if (!this.selectedActor || this.saving) return;
    this.saving = true;
    this._setDirty(this.dirty);
    this._setStatus(`Salvando ${this.selectedActor.path} (patch cirúrgico .tres)...`, 'warn');

    const updates = {};
    const keys = this.selectedActor.kind === 'enemy' ? ENEMY_SAVE_KEYS : NPC_SAVE_KEYS;
    for (const k of keys) {
      if (this.draft[k] !== undefined) updates[k] = this.draft[k];
    }
    for (const tradeKey of this._tradeDirtyKeys) {
      updates[tradeKey] = this.draft[tradeKey] || null;
    }

    try {
      await this._saveResource(this.selectedActor.path, updates);
      this.saving = false;
      this._tradeDirtyKeys.clear();
      this._setStatus(`✓ Salvo com sucesso em ${this.selectedActor.path}`, 'ok');
      const savedPath = this.selectedActor.path;
      await this.reloadAll(savedPath);
      this.registry?.emit('actors:changed', { actors: this.actors });
      this.registry?.emit('actors:updated', { actors: this.actors });
      this.registry?.emit('actor:saved', { path: savedPath, actor: this.selectedActor });
    } catch (err) {
      this.saving = false;
      this._setDirty(true);
      this._setStatus(`Erro ao salvar .tres: ${err?.message || 'falha desconhecida'}`, 'error');
    }
  }

  destroy() {
    clearDisposers(this._shellDisposers);
    clearDisposers(this._listDisposers);
    clearDisposers(this._editorDisposers);
    clearDisposers(this._animDisposers);
    while (this._regUnsubscribers.length > 0) this._regUnsubscribers.pop()();
    this._createModal?.destroy();
    this._createModal = null;
    if (this.container) this.container.innerHTML = '';
    this._els = {};
  }
}

export default ActorInspectorUI;
