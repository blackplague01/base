// =============================================================================
// 🩸 MALICE STUDIO · CampaignDirectorUI (Campaign Director & Campo Paramétrico)
// Strict "Véu entre Mundos": DOM UI only; notifies 3D Stage via EngineRegistry.
// =============================================================================

import {
  ATMOSPHERE_PRESETS,
  HERD_BEHAVIORS,
  PARAMETRIC_AXES,
  createBlankCampaignEvent,
  evaluateCampaignIncursion,
  normalizeCampaignData
} from './CampaignSimulator.js';

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const createSeed = () => `inc-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
const parseCsv = (text) => Array.from(new Set(String(text || '').split(',').map((s) => s.trim()).filter(Boolean)));
const fmtAxis = (axis, value) => (axis.integer ? String(Math.round(Number(value) || 0)) : (Number(value) || 0).toFixed(2));
const mapActors = (raw) => (Array.isArray(raw) ? raw : raw?.actors || [])
  .map((a) => ({ id: String(a?.id || ''), name: String(a?.name || a?.id || ''), kind: String(a?.kind || 'actor') }))
  .filter((a) => a.id);
const renderOptions = (items, selected) => items
  .map(([val, label]) => `<option value="${esc(val)}"${val === selected ? ' selected' : ''}>${esc(label)}</option>`)
  .join('');
const renderCheckPills = (items, selectedList, attr, emptyMsg) => {
  if (!items.length) return `<span class="studio-status">${emptyMsg}</span>`;
  const set = new Set(selectedList || []);
  return items.map((val) =>
    `<label style="display:inline-flex;align-items:center;gap:4px;margin:2px 8px 2px 0;font-size:12px;cursor:pointer;">` +
    `<input type="checkbox" ${attr}="${esc(val)}" value="${esc(val)}"${set.has(val) ? ' checked' : ''} /><code>${esc(val)}</code></label>`
  ).join('');
};
const toggleArrayItem = (arr, item, checked) => {
  const set = new Set(arr || []);
  if (checked) set.add(item); else set.delete(item);
  return Array.from(set);
};

export class CampaignDirectorUI {
  constructor({ container, registry, api } = {}) {
    if (!container) throw new Error('CampaignDirectorUI requires a container element');
    this.container = container;
    this.registry = registry || null;
    this.api = api || null;
    this.campaign = normalizeCampaignData({});
    this.actors = [];
    this.existsOnDisk = false;
    this.dirty = false;
    this.saving = false;
    this.statusMessage = 'Carregando dados da campanha...';
    this.statusKind = 'info';
    this.sectorId = 'setor_01_cidade';
    this.activeFlags = new Set();
    this.seed = createSeed();
    this.selectedIndex = -1;
    this.lastSimulation = null;
    this._root = null;
    this._destroyed = false;
    this._abortController = null;
    this._unsubs = [];
    this._events = [
      ['click', this._onClick.bind(this)],
      ['input', this._onInput.bind(this)],
      ['change', this._onChange.bind(this)],
      ['keydown', this._onKeydown.bind(this)]
    ];
  }

  async mount() {
    if (this._destroyed) return;
    this._abortController = new AbortController();
    const { signal } = this._abortController;
    this._buildShell();
    this._setStatus('Carregando campanha e catálogo de atores...', 'info');

    const actorsCall = typeof this.api?.listActors === 'function' ? this.api.listActors(signal)
      : typeof this.api?.getActors === 'function' ? this.api.getActors(signal) : Promise.resolve({ actors: [] });
    const campaignCall = typeof this.api?.getCampaign === 'function'
      ? this.api.getCampaign(signal) : Promise.resolve({ existsOnDisk: false, data: {} });

    const [campaignRes, actorsRes] = await Promise.allSettled([campaignCall, actorsCall]);
    if (this._destroyed) return;

    if (campaignRes.status === 'fulfilled' && campaignRes.value) {
      const payload = campaignRes.value;
      this.existsOnDisk = Boolean(payload.existsOnDisk);
      this.campaign = normalizeCampaignData(payload.data && typeof payload.data === 'object' ? payload.data : payload);
      this._setStatus(this.existsOnDisk ? 'Carregado de data/campaign/campaign_director.json' : 'Template padrão (ainda não salvo em disco)', 'ok');
    } else {
      this.existsOnDisk = false;
      this.campaign = normalizeCampaignData({});
      this._setStatus(`Erro ao carregar campanha (${campaignRes.reason?.message || 'bridge indisponível'}); usando template padrão.`, 'error');
    }

    if (actorsRes.status === 'fulfilled' && actorsRes.value) this.actors = mapActors(actorsRes.value);
    this.sectorId = this.campaign.events[0]?.sector || this.campaign.sectors[0]?.id || 'setor_01_cidade';
    this.selectedIndex = this.campaign.events.length > 0 ? 0 : -1;
    this.activeFlags = new Set(this.campaign.storyFlagsCatalog.includes('mote_ativo') ? ['mote_ativo'] : []);

    if (typeof this.registry?.on === 'function') {
      this._unsubs.push(this.registry.on('actors:updated', (payload) => {
        const list = mapActors(payload);
        if (list.length > 0) { this.actors = list; this._renderInspector(); }
      }));
    }

    this._renderAll();
    this._runSimulation(true);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this._abortController?.abort();
    this._abortController = null;
    for (const unsub of this._unsubs) { try { unsub(); } catch { /* noop */ } }
    this._unsubs = [];
    if (this._root) {
      for (const [type, fn] of this._events) this._root.removeEventListener(type, fn);
      this._root.remove();
      this._root = null;
    }
    this.container.innerHTML = '';
  }

  _buildShell() {
    this.container.innerHTML = '';
    const root = document.createElement('section');
    root.className = 'cd-workspace';
    root.innerHTML = `
      <header class="studio-panel" data-cd-region="topbar" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;"></header>
      <div class="studio-grid-3">
        <div class="studio-panel">
          <h3 style="margin:0 0 10px 0;">Campo Paramétrico &amp; Story Flags</h3>
          <div data-cd-region="sliders"></div>
          <div data-cd-region="flags" style="margin-top:12px;"></div>
          <div data-cd-region="sim-output" style="margin-top:14px;"></div>
        </div>
        <div class="studio-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <h3 style="margin:0;">Eventos da Campanha</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;" data-cd-region="event-actions"></div>
          </div>
          <div class="studio-list" data-cd-region="event-list"></div>
        </div>
        <div class="studio-panel">
          <h3 style="margin:0 0 10px 0;">Inspetor do Evento</h3>
          <div data-cd-region="inspector"></div>
        </div>
      </div>`;
    for (const [type, fn] of this._events) root.addEventListener(type, fn);
    this.container.appendChild(root);
    this._root = root;
  }

  _region(name) { return this._root?.querySelector(`[data-cd-region="${name}"]`) || null; }

  _setStatus(message, kind = 'info') {
    this.statusMessage = message;
    this.statusKind = kind;
    this._renderTopbar();
  }

  _markDirty() {
    this.dirty = true;
    this._setStatus('Alterações não salvas em campaign_director.json', 'warn');
  }

  _runSimulation(emitStage = false) {
    const sim = evaluateCampaignIncursion({
      campaign: this.campaign, activeFlags: this.activeFlags,
      sectorId: this.sectorId, parametricField: this.campaign.parametricField, seed: this.seed
    });
    this.lastSimulation = sim;
    this._renderSimulationOutput();
    this._renderEventList();
    if (emitStage && typeof this.registry?.emit === 'function') {
      this.registry.emit('campaign:parametricChanged', {
        ...this.campaign.parametricField,
        atmospherePreset: sim.atmospherePreset,
        herdBehavior: sim.herdBehavior,
        sectorId: sim.sectorId,
        ephemeralDigest: sim.ephemeralDigest
      });
    }
    return sim;
  }

  _renderAll() {
    this._renderTopbar(); this._renderSliders(); this._renderFlagsAndSector();
    this._renderEventList(); this._renderInspector(); this._renderSimulationOutput();
  }

  _renderTopbar() {
    const el = this._region('topbar');
    if (!el) return;
    const srcBadge = this.existsOnDisk
      ? '<span class="studio-badge">DISCO · data/campaign/campaign_director.json</span>'
      : '<span class="studio-badge">TEMPLATE PADRÃO (NÃO SALVO)</span>';
    el.innerHTML =
      `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">` +
      `<strong style="letter-spacing:0.06em;">CAMPAIGN DIRECTOR · MALICE</strong>${srcBadge}` +
      `${this.dirty ? '<span class="studio-badge">MODIFICADO</span>' : ''}` +
      `<span class="studio-status" data-status="${esc(this.statusKind)}">${esc(this.statusMessage)}</span></div>` +
      `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">` +
      `<button type="button" class="studio-btn" data-cd-action="export-json">Exportar JSON</button>` +
      `<button type="button" class="studio-btn studio-btn--primary" data-cd-action="save-campaign"${this.saving ? ' disabled' : ''}>` +
      `${this.saving ? 'Salvando...' : 'Salvar campaign_director.json'}</button></div>`;
  }

  _renderSliders() {
    const el = this._region('sliders');
    if (!el) return;
    el.innerHTML = PARAMETRIC_AXES.map((axis) => {
      const val = this.campaign.parametricField[axis.key] ?? axis.defaultValue;
      return `<div class="studio-field" style="margin-bottom:8px;">` +
        `<label style="display:flex;justify-content:space-between;gap:8px;"><span>${esc(axis.label)}</span>` +
        `<code data-cd-axis-val="${axis.key}">${esc(fmtAxis(axis, val))}</code></label>` +
        `<input type="range" data-cd-axis="${axis.key}" min="${axis.min}" max="${axis.max}" step="${axis.step}" value="${val}" style="width:100%;" /></div>`;
    }).join('');
  }

  _renderFlagsAndSector() {
    const el = this._region('flags');
    if (!el) return;
    const sectorOpts = renderOptions(this.campaign.sectors.map((s) => [s.id, s.nome || s.id]), this.sectorId);
    const flagsHtml = this.campaign.storyFlagsCatalog.length > 0
      ? this.campaign.storyFlagsCatalog.map((fl) =>
          `<label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:4px;">` +
          `<input type="checkbox" data-cd-sim-flag="${esc(fl)}"${this.activeFlags.has(fl) ? ' checked' : ''} /><code>${esc(fl)}</code></label>`
        ).join('')
      : '<div class="studio-status">Nenhuma Story Flag cadastrada.</div>';
    el.innerHTML =
      `<div class="studio-field" style="margin-bottom:10px;"><label for="cd-sim-sector">Setor da Incursão</label>` +
      `<select id="cd-sim-sector" data-cd-sim-sector style="width:100%;">${sectorOpts}</select></div>` +
      `<div class="studio-field"><label>Story Flags Ativas (${this.activeFlags.size}/${this.campaign.storyFlagsCatalog.length})</label>` +
      `<div class="studio-list" style="max-height:150px;overflow:auto;padding:6px 8px;">${flagsHtml}</div>` +
      `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;"><input type="text" data-cd-new-flag placeholder="nova_story_flag" style="flex:1 1 120px;min-width:0;" />` +
      `<button type="button" class="studio-btn" data-cd-action="add-flag">+ Adicionar Flag</button></div></div>`;
  }

  _renderSimulationOutput() {
    const el = this._region('sim-output');
    if (!el) return;
    const sim = this.lastSimulation;
    if (!sim) { el.innerHTML = '<div class="studio-status">Aguardando simulação...</div>'; return; }

    const selectedHtml = sim.selectedEvents.length > 0
      ? sim.selectedEvents.map((e) =>
          `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid rgba(201,162,39,0.12);">` +
          `<span><strong>${esc(e.titulo)}</strong> <small>(${esc(e.id)})</small></span><span class="studio-badge">w=${e.effectiveWeight}</span></div>`
        ).join('')
      : '<div class="studio-status">Nenhum evento disparado neste estado paramétrico.</div>';

    const blockedHtml = sim.blockedReasons.length > 0
      ? sim.blockedReasons.map((b) =>
          `<div style="padding:4px 0;font-size:12px;border-bottom:1px solid rgba(217,56,66,0.12);">` +
          `<strong>${esc(b.titulo)}</strong>: <span style="opacity:0.85;">${esc(b.reason)}</span></div>`
        ).join('')
      : '<div class="studio-status">Nenhum evento bloqueado.</div>';

    el.innerHTML = `
      <div class="studio-panel" style="padding:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong>Simulador ao Vivo</strong>
          <button type="button" class="studio-btn" data-cd-action="reroll-seed">Simular Nova Incursão</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <span class="studio-badge">MANADA: ${esc(sim.herdBehavior)}</span>
          <span class="studio-badge">ATMOSFERA: ${esc(sim.atmospherePreset)}</span>
          <span class="studio-badge" title="Digest Efêmero (.zos)">${esc(sim.ephemeralDigest)}</span>
        </div>
        <div style="font-size:11px;opacity:0.75;margin-bottom:8px;">Seed: <code>${esc(sim.seed)}</code> · Elegíveis: ${sim.eligibleEvents.length} · Disparados: ${sim.selectedEvents.length}</div>
        <div style="margin-bottom:8px;"><div style="font-size:11px;text-transform:uppercase;opacity:0.8;margin-bottom:4px;">Eventos Disparados na Incursão</div>${selectedHtml}</div>
        <div><div style="font-size:11px;text-transform:uppercase;opacity:0.8;margin-bottom:4px;">Eventos Bloqueados (${sim.blockedReasons.length})</div>${blockedHtml}</div>
      </div>`;
  }

  _renderEventList() {
    const actionsEl = this._region('event-actions');
    const hasSel = this.selectedIndex >= 0 && this.selectedIndex < this.campaign.events.length;
    if (actionsEl) {
      actionsEl.innerHTML =
        `<button type="button" class="studio-btn studio-btn--primary" data-cd-action="new-event">+ Novo Evento</button>` +
        `<button type="button" class="studio-btn" data-cd-action="dup-event"${hasSel ? '' : ' disabled'}>Duplicar</button>` +
        `<button type="button" class="studio-btn studio-btn--danger" data-cd-action="del-event"${hasSel ? '' : ' disabled'}>Remover</button>`;
    }
    const el = this._region('event-list');
    if (!el) return;
    if (this.campaign.events.length === 0) {
      el.innerHTML = '<div class="studio-status">Nenhum evento configurado. Clique em "+ Novo Evento".</div>';
      return;
    }

    const sim = this.lastSimulation;
    const eligibleMap = new Map((sim?.eligibleEvents || []).map((e) => [e.id, e]));
    const selectedSet = new Set((sim?.selectedEvents || []).map((e) => e.id));

    el.innerHTML = this.campaign.events.map((evt, idx) => {
      const eligible = eligibleMap.get(evt.id);
      const statusBadge = eligible
        ? `<span class="studio-badge" data-state="${selectedSet.has(evt.id) ? 'active' : 'eligible'}">ATIVO NA SIMULAÇÃO${selectedSet.has(evt.id) ? ' ★' : ''}</span>`
        : '<span class="studio-badge" data-state="blocked">BLOQUEADO</span>';
      return `<div class="studio-panel cd-event-card" data-cd-select-event="${idx}" style="cursor:pointer;padding:10px;margin-bottom:8px;${idx === this.selectedIndex ? 'outline:1px solid #c9a227;' : ''}">
        <div class="cd-event-card-head">
          <div class="cd-event-card-title"><strong>${esc(evt.titulo || evt.id)}</strong><div style="font-size:11px;opacity:0.75;"><code>${esc(evt.id)}</code></div></div>
          ${statusBadge}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="studio-badge">${esc(evt.sector)}</span>
          <span class="studio-badge">${evt.ephemeral ? 'EFÊMERO' : 'PERSISTENTE'}</span>
          <span class="studio-badge">peso ${Number(evt.weight).toFixed(2)}${eligible ? ` → ${eligible.effectiveWeight}` : ''}</span>
        </div>
      </div>`;
    }).join('');
  }

  _renderInspector() {
    const el = this._region('inspector');
    if (!el) return;
    const evt = this.campaign.events[this.selectedIndex];
    if (!evt) {
      el.innerHTML = '<div class="studio-status">Selecione um evento para editar suas condições, atores e efeitos.</div>';
      return;
    }

    const sectorOpts = renderOptions(this.campaign.sectors.map((s) => [s.id, s.nome || s.id]), evt.sector);
    const herdOpts = renderOptions([['', '(usar emergente do campo)'], ...HERD_BEHAVIORS.map((b) => [b, b])], evt.effects.herdBehavior);
    const atmoOpts = renderOptions([['', '(usar emergente do campo)'], ...ATMOSPHERE_PRESETS.map((p) => [p, p])], evt.effects.atmospherePreset);
    const reqBoxes = renderCheckPills(this.campaign.storyFlagsCatalog, evt.conditions.requiresFlags, 'data-cd-req-flag', 'Sem flags no catálogo');
    const forbidBoxes = renderCheckPills(this.campaign.storyFlagsCatalog, evt.conditions.forbidsFlags, 'data-cd-forbid-flag', 'Sem flags no catálogo');
    const actorBoxes = renderCheckPills(this.actors.map((a) => a.id), evt.actors, 'data-cd-actor-check', 'Nenhum ator carregado (.tres).');
    const flagDatalist = this.campaign.storyFlagsCatalog.map((f) => `<option value="${esc(f)}"></option>`).join('');

    el.innerHTML = `
      <div class="studio-field"><label>ID do Evento</label><input type="text" data-cd-field="id" value="${esc(evt.id)}" style="width:100%;" /></div>
      <div class="studio-field"><label>Título</label><input type="text" data-cd-field="titulo" value="${esc(evt.titulo)}" style="width:100%;" /></div>
      <div class="cd-field-row-2">
        <div class="studio-field"><label>Setor</label><select data-cd-field="sector" style="width:100%;">${sectorOpts}</select></div>
        <div class="studio-field"><label>Peso</label><input type="number" data-cd-field="weight" min="0.05" max="20" step="0.05" value="${evt.weight}" style="width:100%;" /></div>
      </div>
      <div class="studio-field"><label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-cd-field="ephemeral"${evt.ephemeral ? ' checked' : ''} /><span>Evento Efêmero (incursão única / .zos)</span></label></div>
      <fieldset style="border:1px solid rgba(201,162,39,0.22);padding:10px;margin:10px 0;min-width:0;">
        <legend style="font-size:12px;">Condições</legend>
        <div class="studio-field"><label>Requer Flags (todas ativas)</label><div>${reqBoxes}</div></div>
        <div class="studio-field"><label>Proíbe Flags (nenhuma ativa)</label><div>${forbidBoxes}</div></div>
        <div class="cd-field-row-2">
          <div class="studio-field"><label>Min Paranoia</label><input type="number" data-cd-cond="minParanoia" min="0" max="1" step="0.05" value="${evt.conditions.minParanoia}" style="width:100%;" /></div>
          <div class="studio-field"><label>Max Paranoia</label><input type="number" data-cd-cond="maxParanoia" min="0" max="1" step="0.05" value="${evt.conditions.maxParanoia}" style="width:100%;" /></div>
          <div class="studio-field"><label>Min Estranheza</label><input type="number" data-cd-cond="minEstranheza" min="0" max="1" step="0.05" value="${evt.conditions.minEstranheza}" style="width:100%;" /></div>
          <div class="studio-field"><label>Min Profundidade</label><input type="number" data-cd-cond="minProfundidade" min="0" max="12" step="1" value="${evt.conditions.minProfundidade}" style="width:100%;" /></div>
        </div>
      </fieldset>
      <fieldset style="border:1px solid rgba(201,162,39,0.22);padding:8px;margin:10px 0;">
        <legend style="font-size:12px;">Atores Envolvidos</legend>
        <div style="max-height:95px;overflow:auto;margin-bottom:6px;">${actorBoxes}</div>
        <div class="studio-field"><label>IDs (separados por vírgula)</label><input type="text" data-cd-field="actorsCsv" value="${esc((evt.actors || []).join(', '))}" style="width:100%;" /></div>
      </fieldset>
      <fieldset style="border:1px solid rgba(201,162,39,0.22);padding:8px;margin:10px 0;">
        <legend style="font-size:12px;">Efeitos</legend>
        <div class="studio-field"><label>Comportamento da Manada</label><select data-cd-effect="herdBehavior" style="width:100%;">${herdOpts}</select></div>
        <div class="studio-field"><label>Preset Atmosférico</label><select data-cd-effect="atmospherePreset" style="width:100%;">${atmoOpts}</select></div>
        <div class="studio-field">
          <label>Conceder Flag ao Concluir</label>
          <input type="text" list="cd-flags-datalist" data-cd-effect="grantFlagOnComplete" value="${esc(evt.effects.grantFlagOnComplete)}" placeholder="ex: encontrou_pessoa_torre" style="width:100%;" />
          <datalist id="cd-flags-datalist">${flagDatalist}</datalist>
        </div>
      </fieldset>`;
  }

  _onKeydown(event) {
    if (event.key === 'Enter' && event.target?.matches?.('[data-cd-new-flag]')) { event.preventDefault(); this._handleAddFlag(); }
  }

  _onClick(event) {
    const actionEl = event.target?.closest?.('[data-cd-action]');
    if (actionEl) {
      const actions = {
        'save-campaign': () => void this._handleSaveCampaign(),
        'export-json': () => this._handleExportJson(),
        'add-flag': () => this._handleAddFlag(),
        'reroll-seed': () => { this.seed = createSeed(); this._runSimulation(true); },
        'new-event': () => this._handleNewEvent(),
        'dup-event': () => this._handleDuplicateEvent(),
        'del-event': () => this._handleDeleteEvent()
      };
      actions[actionEl.dataset.cdAction]?.();
      return;
    }
    const row = event.target?.closest?.('[data-cd-select-event]');
    if (!row) return;
    const idx = Number(row.dataset.cdSelectEvent);
    if (Number.isInteger(idx) && idx >= 0 && idx < this.campaign.events.length) {
      this.selectedIndex = idx;
      this._renderEventList();
      this._renderInspector();
    }
  }

  _onInput(event) {
    const t = event.target;
    if (!t) return;
    if (t.dataset.cdAxis) {
      const axis = PARAMETRIC_AXES.find((a) => a.key === t.dataset.cdAxis);
      if (!axis) return;
      const val = axis.integer ? Math.round(Number(t.value)) : Number(Number(t.value).toFixed(3));
      this.campaign.parametricField[axis.key] = val;
      const readout = this._root?.querySelector(`[data-cd-axis-val="${axis.key}"]`);
      if (readout) readout.textContent = fmtAxis(axis, val);
      this.dirty = true;
      this._renderTopbar();
      this._runSimulation(true);
      return;
    }
    const evt = this.campaign.events[this.selectedIndex];
    if (!evt) return;
    if (t.dataset.cdField) {
      const f = t.dataset.cdField;
      if (f === 'id') evt.id = t.value.trim() || evt.id;
      else if (f === 'titulo') evt.titulo = t.value;
      else if (f === 'weight') evt.weight = Math.max(0.05, Number(t.value) || 0.05);
      else if (f === 'actorsCsv') {
        evt.actors = parseCsv(t.value);
        const set = new Set(evt.actors);
        this._root?.querySelectorAll('[data-cd-actor-check]').forEach((cb) => { cb.checked = set.has(cb.dataset.cdActorCheck); });
      }
    } else if (t.dataset.cdCond) {
      const k = t.dataset.cdCond;
      evt.conditions[k] = k === 'minProfundidade' ? Math.round(Number(t.value) || 0) : (Number(t.value) || 0);
    } else if (t.dataset.cdEffect) evt.effects[t.dataset.cdEffect] = t.value.trim();
    else return;
    this._markDirty();
    this._runSimulation(false);
  }

  _onChange(event) {
    const t = event.target;
    if (!t) return;
    if (t.hasAttribute('data-cd-sim-sector')) { this.sectorId = t.value; this._runSimulation(true); return; }
    if (t.dataset.cdSimFlag) {
      if (t.checked) this.activeFlags.add(t.dataset.cdSimFlag); else this.activeFlags.delete(t.dataset.cdSimFlag);
      this._renderFlagsAndSector();
      this._runSimulation(false);
      return;
    }
    const evt = this.campaign.events[this.selectedIndex];
    if (!evt) return;
    if (t.dataset.cdField === 'sector') evt.sector = t.value;
    else if (t.dataset.cdField === 'ephemeral') evt.ephemeral = Boolean(t.checked);
    else if (t.dataset.cdReqFlag) evt.conditions.requiresFlags = toggleArrayItem(evt.conditions.requiresFlags, t.value, t.checked);
    else if (t.dataset.cdForbidFlag) evt.conditions.forbidsFlags = toggleArrayItem(evt.conditions.forbidsFlags, t.value, t.checked);
    else if (t.dataset.cdActorCheck) {
      evt.actors = toggleArrayItem(evt.actors, t.dataset.cdActorCheck, t.checked);
      const csv = this._root?.querySelector('[data-cd-field="actorsCsv"]');
      if (csv) csv.value = evt.actors.join(', ');
    } else if (t.dataset.cdEffect) evt.effects[t.dataset.cdEffect] = t.value;
    else return;
    this._markDirty();
    this._runSimulation(false);
  }

  _commitEventListChange() {
    this._markDirty();
    this._renderInspector();
    this._runSimulation(false);
  }

  _handleAddFlag() {
    const input = this._root?.querySelector('[data-cd-new-flag]');
    const cleaned = input?.value.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || '';
    if (!cleaned) return;
    if (!this.campaign.storyFlagsCatalog.includes(cleaned)) this.campaign.storyFlagsCatalog.push(cleaned);
    this.activeFlags.add(cleaned);
    input.value = '';
    this._renderFlagsAndSector();
    this._commitEventListChange();
  }

  _handleNewEvent() {
    this.campaign.events.push(createBlankCampaignEvent(this.sectorId, this.campaign.events));
    this.selectedIndex = this.campaign.events.length - 1;
    this._commitEventListChange();
  }

  _handleDuplicateEvent() {
    const src = this.campaign.events[this.selectedIndex];
    if (!src) return;
    const clone = structuredClone(src);
    const used = new Set(this.campaign.events.map((e) => e.id));
    let n = 2;
    while (used.has(`${src.id}_copy${n}`)) n += 1;
    clone.id = `${src.id}_copy${n}`;
    clone.titulo = `${src.titulo} (Cópia)`;
    this.campaign.events.splice(this.selectedIndex + 1, 0, clone);
    this.selectedIndex += 1;
    this._commitEventListChange();
  }

  _handleDeleteEvent() {
    if (this.selectedIndex < 0 || this.selectedIndex >= this.campaign.events.length) return;
    this.campaign.events.splice(this.selectedIndex, 1);
    this.selectedIndex = Math.min(this.selectedIndex, this.campaign.events.length - 1);
    this._commitEventListChange();
  }

  async _handleSaveCampaign() {
    if (this.saving || typeof this.api?.saveCampaign !== 'function') return;
    this.saving = true;
    this._setStatus('Salvando data/campaign/campaign_director.json...', 'info');
    try {
      await this.api.saveCampaign(this.campaign, this._abortController?.signal);
      if (this._destroyed) return;
      this.existsOnDisk = true;
      this.dirty = false;
      this.saving = false;
      this._setStatus('Salvo com sucesso em data/campaign/campaign_director.json', 'ok');
      this.registry?.emit?.('campaign:saved', { campaign: this.campaign });
    } catch (err) {
      if (this._destroyed) return;
      this.saving = false;
      this._setStatus(`Falha ao salvar: ${err?.message || 'erro desconhecido'}`, 'error');
    }
  }

  _handleExportJson() {
    const blob = new Blob([JSON.stringify(this.campaign, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campaign_director.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    this._setStatus('JSON exportado (campaign_director.json).', 'ok');
  }
}

export default CampaignDirectorUI;
