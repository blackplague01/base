// =============================================================================
// 🩸 MALICE STUDIO · Actor Schema Constants, Render Helpers & Create Modal
// =============================================================================

export const ENEMY_ARCHETYPE_OPTIONS = [
  { value: 0, label: '0 — Sombrio (Perseguidor / BPM)' },
  { value: 1, label: '1 — Emboscador (Furtivo / Letal)' }
];

export const VISUAL_ARCHETYPE_OPTIONS = [
  { value: 0, label: '0 — Padrão (Desgarrado Base)' },
  { value: 1, label: '1 — Errante (desgarrado_errante.glb)' },
  { value: 2, label: '2 — Coletor (desgarrado_coletor.glb)' },
  { value: 3, label: '3 — Acuado (desgarrado_acuado.glb)' },
  { value: 4, label: '4 — Story NPC / Torre (desgarrado_coletor.glb)' }
];

export const ENEMY_STAT_GROUPS = [
  {
    title: 'Combate & Locomoção',
    fields: [
      { key: 'weight_kg', label: 'Peso (kg)', min: 20, max: 250, step: 1, def: 80 },
      { key: 'max_hp', label: 'Vida Máxima (HP)', min: 20, max: 500, step: 1, def: 60 },
      { key: 'speed', label: 'Velocidade (m/s)', min: 1, max: 8, step: 0.1, def: 3.2 },
      { key: 'attack_damage', label: 'Dano de Ataque', min: 5, max: 100, step: 1, def: 20 },
      { key: 'attack_range', label: 'Alcance de Ataque (m)', min: 1, max: 4, step: 0.1, def: 1.8 },
      { key: 'attack_cooldown', label: 'Cooldown de Ataque (s)', min: 0.3, max: 3, step: 0.05, def: 1.2 }
    ]
  },
  {
    title: 'Sentidos & Detecção de Pânico',
    fields: [
      { key: 'sombrio_bpm_threshold', label: 'Limiar BPM (Sombrio)', min: 80, max: 999, step: 1, def: 130 },
      { key: 'stealth_detection_radius', label: 'Raio Furtivo (m)', min: 1, max: 10, step: 0.1, def: 3.5 },
      { key: 'hearing_sensitivity', label: 'Sensibilidade Auditiva', min: 0.1, max: 5, step: 0.05, def: 1.0 },
      { key: 'flashlight_detection_range', label: 'Detecção Lanterna (m)', min: 0, max: 60, step: 0.5, def: 22.0 },
      { key: 'taquicardia_hearing_radius', label: 'Raio Taquicardia (m)', min: 0, max: 60, step: 0.5, def: 28.0 }
    ]
  }
];

export const NPC_STAT_GROUPS = [
  {
    title: 'Vitalidade, Fuga & Contágio de Pânico',
    fields: [
      { key: 'max_hp', label: 'Vida Máxima (HP)', min: 10, max: 300, step: 1, def: 50 },
      { key: 'walk_speed', label: 'Velocidade Caminhada', min: 0.5, max: 4, step: 0.05, def: 1.25 },
      { key: 'flee_speed', label: 'Velocidade Fuga', min: 1, max: 7, step: 0.1, def: 3.8 },
      { key: 'panic_duration', label: 'Duração do Pânico (s)', min: 0, max: 20, step: 0.5, def: 6.0 },
      { key: 'panic_contagion_radius', label: 'Raio Contágio Pânico (m)', min: 0, max: 30, step: 0.5, def: 12.0 },
      { key: 'max_stamina', label: 'Stamina Máxima', min: 40, max: 300, step: 5, def: 100 }
    ]
  }
];

export const CORE_ANIMATIONS_BY_KIND = {
  enemy: ['idle', 'walk', 'run', 'attack', 'hit', 'death', 'scream', 'stalk', 'alert'],
  npc: ['idle', 'idle_nervous', 'walk', 'run', 'cansado', 'scavenge', 'hit', 'death', 'talk', 'cower']
};

export const BASIC_ANIMATIONS_BY_KIND = {
  enemy: ['attack', 'death', 'idle', 'run', 'walk'],
  npc: ['death', 'idle', 'run', 'walk']
};

const INPUT_STYLE = 'background:#0c0d13;color:#e6e2d8;border:1px solid #30354a;padding:6px 8px;border-radius:4px;';
const CARD_STYLE = 'background:#0f111a;border:1px solid #232738;border-radius:6px;padding:12px;';

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sanitizeActorId(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+/, '')
    .slice(0, 64);
}

export function resolveItemResPath(actor, fieldValue) {
  if (!fieldValue) return '';
  if (typeof fieldValue === 'string' && fieldValue.startsWith('res://')) return fieldValue;
  const m = typeof fieldValue === 'string' ? /^ExtResource\(\s*"((?:[^"\\]|\\.)*)"\s*\)$/.exec(fieldValue.trim()) : null;
  if (!m || !Array.isArray(actor?.extResources)) return '';
  return actor.extResources.find((ext) => ext.id === m[1])?.path || '';
}

export function renderActorListHtml(actors, selectedPath) {
  const enemies = actors.filter((a) => a.kind === 'enemy');
  const npcs = actors.filter((a) => a.kind !== 'enemy');
  const group = (title, accent, list) => `
    <div style="margin-bottom:12px;">
      <div style="font-family:Cinzel,serif;font-size:0.78rem;color:${accent};letter-spacing:0.08em;margin-bottom:6px;display:flex;justify-content:space-between;">
        <span>${title}</span><span>${list.length}</span>
      </div>
      <div class="studio-list" style="display:flex;flex-direction:column;gap:6px;">
        ${list.length === 0 ? '<div style="font-size:0.76rem;color:#6b7280;">Nenhum recurso encontrado.</div>' : ''}
        ${list.map((actor) => {
          const active = selectedPath === actor.path;
          const hp = actor.fields?.max_hp ?? '—';
          const tag = actor.kind === 'enemy'
            ? (Number(actor.fields?.archetype) === 1 ? 'Emboscador' : 'Sombrio')
            : `Arq. ${actor.fields?.visual_archetype ?? 0}`;
          return `
            <button type="button" data-actor-path="${escHtml(actor.path)}" style="text-align:left;width:100%;padding:8px 10px;border-radius:5px;cursor:pointer;background:${active ? '#1d1620' : '#131622'};border:1px solid ${active ? '#d93842' : '#25293a'};color:#e6e2d8;display:flex;flex-direction:column;gap:3px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong style="font-size:0.84rem;color:${active ? '#f5d061' : '#e6e2d8'};">${escHtml(actor.name)}</strong>
                <span class="studio-badge" style="font-size:0.66rem;padding:1px 6px;border-radius:4px;background:#0c0d13;border:1px solid #30354a;color:#a8a29e;">${escHtml(tag)}</span>
              </div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:0.7rem;color:#8e94a8;display:flex;justify-content:space-between;">
                <span>${escHtml(actor.id)}</span><span>HP ${escHtml(hp)}</span>
              </div>
            </button>`;
        }).join('')}
      </div>
    </div>`;
  return group('INIMIGOS (EnemyData)', '#d93842', enemies) + group('NPCS / DESGARRADOS (DesgarradoData)', '#c9a227', npcs);
}

export function renderStatGroupsHtml(groups, draft) {
  return groups.map((g) => `
    <div class="studio-panel" style="${CARD_STYLE}">
      <h3 style="margin:0 0 10px;font-family:Cinzel,serif;font-size:0.86rem;color:#c9a227;">${escHtml(g.title)}</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
        ${g.fields.map((f) => {
          const val = draft[f.key] ?? f.def;
          return `
            <div class="studio-field" style="display:flex;flex-direction:column;gap:4px;background:#131622;padding:8px;border-radius:4px;border:1px solid #222638;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <label style="font-size:0.76rem;color:#cbd5e1;">${escHtml(f.label)}</label>
                <input type="number" data-stat-num="${escHtml(f.key)}" min="${f.min}" max="${f.max}" step="${f.step}" value="${escHtml(val)}"
                  style="width:74px;background:#0c0d13;color:#f5d061;border:1px solid #30354a;border-radius:4px;padding:2px 6px;font-family:'JetBrains Mono',monospace;font-size:0.78rem;text-align:right;" />
              </div>
              <input type="range" data-stat-range="${escHtml(f.key)}" min="${f.min}" max="${f.max}" step="${f.step}" value="${escHtml(val)}" style="width:100%;accent-color:#d93842;" />
            </div>`;
        }).join('')}
      </div>
    </div>`).join('');
}

export function renderEnemyIdentityHtml(actor, d) {
  return `
    <div class="studio-panel" style="${CARD_STYLE}">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <h3 style="margin:0;font-family:Cinzel,serif;font-size:0.9rem;color:#d93842;">IDENTIDADE · EnemyData</h3>
        <code style="font-family:'JetBrains Mono',monospace;font-size:0.74rem;color:#8e94a8;">${escHtml(actor.path)}</code>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">enemy_name</span>
          <input type="text" data-text-field="enemy_name" value="${escHtml(d.enemy_name ?? '')}" style="${INPUT_STYLE}" />
        </label>
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">archetype</span>
          <select data-int-field="archetype" style="${INPUT_STYLE}">
            ${ENEMY_ARCHETYPE_OPTIONS.map((o) => `<option value="${o.value}" ${Number(d.archetype ?? 0) === o.value ? 'selected' : ''}>${escHtml(o.label)}</option>`).join('')}
          </select>
        </label>
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">variant (int)</span>
          <input type="number" data-int-field="variant" min="0" max="99" step="1" value="${escHtml(d.variant ?? 0)}" style="${INPUT_STYLE}font-family:'JetBrains Mono',monospace;" />
        </label>
      </div>
    </div>`;
}

export function renderNpcIdentityHtml(actor, d, narratives, items) {
  const currentNarr = String(d.narrative_flow_path || '');
  const narrPaths = narratives.map((n) => n.resPath || `res://${n.path}`);
  const hasNarr = !currentNarr || narrPaths.includes(currentNarr);
  const offeredPath = resolveItemResPath(actor, d.trade_offered_item);
  const requestedPath = resolveItemResPath(actor, d.trade_requested_item);

  const itemSel = (fieldKey, label, cur) => `
    <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
      <span style="font-size:0.74rem;color:#9ca3af;">${escHtml(label)}</span>
      <select data-trade-field="${escHtml(fieldKey)}" style="${INPUT_STYLE}">
        <option value="">(Nenhum)</option>
        ${cur && !items.some((i) => i.resPath === cur) ? `<option value="${escHtml(cur)}" selected>${escHtml(cur)}</option>` : ''}
        ${items.map((item) => `<option value="${escHtml(item.resPath)}" ${item.resPath === cur ? 'selected' : ''}>${escHtml(item.title)} (${escHtml(item.id)})</option>`).join('')}
      </select>
    </label>`;

  return `
    <div class="studio-panel" style="${CARD_STYLE}display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <h3 style="margin:0;font-family:Cinzel,serif;font-size:0.9rem;color:#c9a227;">IDENTIDADE, NARRATIVA & COMÉRCIO · DesgarradoData</h3>
        <code style="font-family:'JetBrains Mono',monospace;font-size:0.74rem;color:#8e94a8;">${escHtml(actor.path)}</code>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">display_name</span>
          <input type="text" data-text-field="display_name" value="${escHtml(d.display_name ?? '')}" style="${INPUT_STYLE}" />
        </label>
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">visual_archetype (0..4)</span>
          <select data-int-field="visual_archetype" style="${INPUT_STYLE}">
            ${VISUAL_ARCHETYPE_OPTIONS.map((o) => `<option value="${o.value}" ${Number(d.visual_archetype ?? 0) === o.value ? 'selected' : ''}>${escHtml(o.label)}</option>`).join('')}
          </select>
        </label>
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">speaker_name</span>
          <input type="text" data-text-field="speaker_name" value="${escHtml(d.speaker_name ?? '')}" style="${INPUT_STYLE}" />
        </label>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:14px;padding:6px 8px;background:#131622;border-radius:4px;border:1px solid #222638;">
        ${[['is_invulnerable', 'Invulnerável'], ['is_talkable', 'Conversável (Talkable)'], ['is_merchant', 'Mercador (Trade)']].map(([k, lbl]) => `
          <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:0.8rem;">
            <input type="checkbox" data-bool-field="${k}" ${d[k] ? 'checked' : ''} style="accent-color:#c9a227;" /><span>${lbl}</span>
          </label>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end;">
        <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:0.74rem;color:#9ca3af;">narrative_flow_path</span>
          <select data-text-field="narrative_flow_path" style="${INPUT_STYLE}font-family:'JetBrains Mono',monospace;font-size:0.78rem;">
            <option value="">(Sem grafo narrativo)</option>
            ${!hasNarr ? `<option value="${escHtml(currentNarr)}" selected>${escHtml(currentNarr)}</option>` : ''}
            ${narratives.map((n) => {
              const rp = n.resPath || `res://${n.path}`;
              return `<option value="${escHtml(rp)}" ${rp === currentNarr ? 'selected' : ''}>${escHtml(rp)} — ${escHtml(n.speakerName || n.id)}</option>`;
            }).join('')}
          </select>
        </label>
        <button type="button" class="studio-btn studio-btn--primary" data-role="open-narrative" ${currentNarr ? '' : 'disabled'}>Editar Grafo →</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
        ${itemSel('trade_offered_item', 'trade_offered_item (Oferecido)', offeredPath)}
        ${itemSel('trade_requested_item', 'trade_requested_item (Exigido)', requestedPath)}
      </div>
    </div>`;
}

export class ActorCreateModal {
  constructor({ host, api, onCreated, onCancel }) {
    this.host = host;
    this.api = api;
    this.onCreated = onCreated;
    this.onCancel = onCancel;
    this.isOpen = false;
    this.busy = false;
    this._kind = 'enemy';
    this._disposers = [];
  }

  _listen(el, evt, handler) {
    if (!el) return;
    el.addEventListener(evt, handler);
    this._disposers.push(() => el.removeEventListener(evt, handler));
  }

  _clearListeners() {
    while (this._disposers.length > 0) this._disposers.pop()();
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    this.isOpen = true;
    this._render();
  }

  close() {
    this.isOpen = false;
    this._clearListeners();
    if (this.host) {
      this.host.innerHTML = '';
      this.host.style.display = 'none';
    }
  }

  _render() {
    if (!this.host) return;
    this._clearListeners();
    this.host.style.display = 'block';
    const archOptions = this._kind === 'enemy' ? ENEMY_ARCHETYPE_OPTIONS : VISUAL_ARCHETYPE_OPTIONS.slice(1);
    const folder = this._kind === 'enemy' ? 'data/enemies' : 'data/npcs';

    this.host.innerHTML = `
      <div class="studio-panel" style="margin:6px 0 10px;padding:12px;background:#12141e;border:1px solid #c9a22766;border-radius:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-family:Cinzel,serif;color:#c9a227;font-size:0.92rem;">+ FORJAR NOVO ATOR (.tres)</strong>
          <button type="button" class="studio-btn" data-role="close" style="padding:2px 8px;">✕</button>
        </div>
        <form data-role="form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;align-items:end;">
          <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
            <span style="font-size:0.75rem;color:#a8a29e;">Tipo de Recurso</span>
            <select data-role="kind" style="${INPUT_STYLE}">
              <option value="enemy" ${this._kind === 'enemy' ? 'selected' : ''}>Inimigo (EnemyData)</option>
              <option value="npc" ${this._kind === 'npc' ? 'selected' : ''}>NPC / Desgarrado (DesgarradoData)</option>
            </select>
          </label>
          <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
            <span style="font-size:0.75rem;color:#a8a29e;">Arquétipo Base</span>
            <select data-role="archetype" style="${INPUT_STYLE}">
              ${archOptions.map((o) => `<option value="${o.value}">${escHtml(o.label)}</option>`).join('')}
            </select>
          </label>
          <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
            <span style="font-size:0.75rem;color:#a8a29e;">ID Único (.tres)</span>
            <input type="text" data-role="id" required placeholder="${this._kind === 'enemy' ? 'enemy_espreitador' : 'npc_vigia_sul'}" style="${INPUT_STYLE}font-family:'JetBrains Mono',monospace;" />
          </label>
          <label class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
            <span style="font-size:0.75rem;color:#a8a29e;">Nome de Exibição</span>
            <input type="text" data-role="displayName" required placeholder="${this._kind === 'enemy' ? 'O Espreitador' : 'Vigia do Sul'}" style="${INPUT_STYLE}" />
          </label>
          <div style="display:flex;gap:8px;align-items:center;grid-column:1 / -1;justify-content:space-between;flex-wrap:wrap;">
            <code data-role="preview" style="font-family:'JetBrains Mono',monospace;font-size:0.75rem;color:#8e94a8;">Destino: ${folder}/&lt;id&gt;.tres</code>
            <div style="display:flex;gap:8px;">
              <button type="button" class="studio-btn" data-role="cancel">Cancelar</button>
              <button type="submit" class="studio-btn studio-btn--primary" data-role="submit">Criar .tres</button>
            </div>
          </div>
        </form>
        <div class="studio-status" data-role="status" style="margin-top:8px;font-size:0.78rem;min-height:1em;"></div>
      </div>`;

    const form = this.host.querySelector('[data-role="form"]');
    const kindSel = this.host.querySelector('[data-role="kind"]');
    const archSel = this.host.querySelector('[data-role="archetype"]');
    const idInput = this.host.querySelector('[data-role="id"]');
    const nameInput = this.host.querySelector('[data-role="displayName"]');
    const previewEl = this.host.querySelector('[data-role="preview"]');
    const statusEl = this.host.querySelector('[data-role="status"]');
    const submitBtn = this.host.querySelector('[data-role="submit"]');

    this._listen(kindSel, 'change', () => {
      this._kind = kindSel.value === 'npc' ? 'npc' : 'enemy';
      this._render();
    });
    this._listen(idInput, 'input', () => {
      const targetFolder = this._kind === 'enemy' ? 'data/enemies' : 'data/npcs';
      previewEl.textContent = `Destino: ${targetFolder}/${sanitizeActorId(idInput.value) || '<id>'}.tres`;
    });
    const onDismiss = () => { this.close(); this.onCancel?.(); };
    this._listen(this.host.querySelector('[data-role="close"]'), 'click', onDismiss);
    this._listen(this.host.querySelector('[data-role="cancel"]'), 'click', onDismiss);

    this._listen(form, 'submit', async (ev) => {
      ev.preventDefault();
      if (this.busy) return;
      const cleanId = sanitizeActorId(idInput.value);
      const displayName = String(nameInput.value || '').trim() || cleanId;
      if (!cleanId) {
        statusEl.style.color = '#d93842';
        statusEl.textContent = 'Informe um ID válido (letras minúsculas, números e _).';
        return;
      }
      this.busy = true;
      submitBtn.disabled = true;
      statusEl.style.color = '#c9a227';
      statusEl.textContent = 'Gravando novo recurso .tres...';
      try {
        const res = await this.api.createResource({ kind: this._kind, id: cleanId, displayName, archetype: Number(archSel.value) });
        this.busy = false;
        this.close();
        this.onCreated?.(res);
      } catch (err) {
        this.busy = false;
        submitBtn.disabled = false;
        statusEl.style.color = '#d93842';
        statusEl.textContent = err?.message || 'Falha ao criar recurso .tres.';
      }
    });
  }

  destroy() {
    this.close();
    this.host = null;
    this.api = null;
    this.onCreated = null;
    this.onCancel = null;
  }
}
