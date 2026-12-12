// =============================================================================
// 🩸 MALICE STUDIO · Narrative Active Node Inspector (Column 3 Sub-Module)
// Handles node ID cascade rename, type switcher, BBCode text, actions & options
// =============================================================================

import {
  VALID_NODE_TYPES,
  cascadeRenameNode,
  escHtml,
  renderBBCodePreview
} from './NarrativeValidator.js';

const INPUT_STYLE = 'background:#0c0d13;color:#e6e2d8;border:1px solid #30354a;padding:5px 8px;border-radius:4px;';

export const NODE_TYPE_COLORS = {
  dialogue: '#3b82f6',
  choice: '#c9a227',
  outcome: '#10b981',
  action: '#d93842'
};

export function renderValidatorDrawerHtml(report) {
  return `
    <div class="studio-panel" style="background:#11131d;border:1px solid ${report.valid ? '#2b4a3a' : '#d93842'};border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:6px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-family:Cinzel,serif;font-size:0.86rem;color:${report.valid ? '#6ee7b7' : '#d93842'};">
          ${report.valid ? '✓ INTEGRIDADE OK' : `✕ ${report.errors.length} ERRO(S)`} · ${report.warnings.length} AVISO(S) · ${report.stats.nodeCount} NÓS
        </strong>
        <button type="button" class="studio-btn" data-role="close-val" style="padding:2px 8px;">✕</button>
      </div>
      ${report.errors.length === 0 && report.warnings.length === 0
        ? '<div style="font-size:0.8rem;color:#6ee7b7;">Nenhum erro, link quebrado ou nó órfão detectado.</div>'
        : `<div style="display:flex;flex-direction:column;gap:4px;max-height:150px;overflow-y:auto;font-family:'JetBrains Mono',monospace;font-size:0.75rem;">
            ${report.errors.map((e) => `<div style="color:#f87171;display:flex;justify-content:space-between;gap:8px;"><span>[ERRO] ${escHtml(e.message)}</span>${e.nodeId ? `<button type="button" class="studio-btn" data-jump-node="${escHtml(e.nodeId)}" style="padding:1px 6px;font-size:0.7rem;">Ir</button>` : ''}</div>`).join('')}
            ${report.warnings.map((w) => `<div style="color:#fbbf24;display:flex;justify-content:space-between;gap:8px;"><span>[AVISO] ${escHtml(w.message)}</span>${w.nodeId ? `<button type="button" class="studio-btn" data-jump-node="${escHtml(w.nodeId)}" style="padding:1px 6px;font-size:0.7rem;">Ir</button>` : ''}</div>`).join('')}
          </div>`}
    </div>`;
}

export function renderEntryPointsHtml(eps, nodeIds) {
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-family:Cinzel,serif;font-size:0.82rem;color:#c9a227;">ENTRY POINTS (${eps.length})</strong>
      <button type="button" class="studio-btn" data-role="add-ep" style="padding:2px 8px;font-size:0.74rem;">+ Regra</button>
    </div>
    <div class="studio-list" style="display:flex;flex-direction:column;gap:8px;">
      ${eps.length === 0 ? '<div style="font-size:0.76rem;color:#6b7280;">Nenhum entryPoint. Usará startNode.</div>' : ''}
      ${eps.map((ep, idx) => `
        <div style="background:#141724;border:1px solid #262b3d;border-radius:5px;padding:8px;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="studio-badge" style="font-family:'JetBrains Mono',monospace;font-size:0.7rem;color:#c9a227;">#${idx + 1} Prioridade</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="studio-btn" data-ep-up="${idx}" ${idx === 0 ? 'disabled' : ''} style="padding:1px 5px;font-size:0.72rem;">↑</button>
              <button type="button" class="studio-btn" data-ep-down="${idx}" ${idx === eps.length - 1 ? 'disabled' : ''} style="padding:1px 5px;font-size:0.72rem;">↓</button>
              <button type="button" class="studio-btn studio-btn--danger" data-ep-del="${idx}" style="padding:1px 6px;font-size:0.72rem;">✕</button>
            </div>
          </div>
          <select data-ep-node="${idx}" style="${INPUT_STYLE}font-family:'JetBrains Mono',monospace;font-size:0.75rem;padding:4px 6px;">
            <option value="">(selecione nó)</option>
            ${ep.node && !nodeIds.includes(ep.node) ? `<option value="${escHtml(ep.node)}" selected>⚠ ${escHtml(ep.node)}</option>` : ''}
            ${nodeIds.map((id) => `<option value="${escHtml(id)}" ${id === ep.node ? 'selected' : ''}>${escHtml(id)}</option>`).join('')}
          </select>
          <input type="text" data-ep-req="${idx}" value="${escHtml((ep.requiresFlags || []).join(', '))}" placeholder="requiresFlags: flag1, flag2" style="${INPUT_STYLE}color:#6ee7b7;font-family:'JetBrains Mono',monospace;font-size:0.73rem;padding:4px 6px;" />
          <input type="text" data-ep-forb="${idx}" value="${escHtml((ep.forbidsFlags || []).join(', '))}" placeholder="forbidsFlags: flag3" style="${INPUT_STYLE}color:#f87171;font-family:'JetBrains Mono',monospace;font-size:0.73rem;padding:4px 6px;" />
        </div>`).join('')}
    </div>`;
}

export function renderNodeMapHtml({ doc, selectedNodeId, searchQuery, orphanSet, epTargets }) {
  const nodes = doc.narrativeFlow.nodes;
  const q = searchQuery.trim().toLowerCase();
  const entries = Object.entries(nodes).filter(([id, n]) =>
    !q || id.toLowerCase().includes(q) || String(n?.text || '').toLowerCase().includes(q) || String(n?.type || '').toLowerCase().includes(q)
  );
  return `
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;">
      <strong style="font-family:Cinzel,serif;font-size:0.82rem;color:#c9a227;">MAPA DE NÓS (${Object.keys(nodes).length})</strong>
      <input type="search" data-role="node-search" value="${escHtml(searchQuery)}" placeholder="Filtrar ID, texto ou tipo..." style="${INPUT_STYLE}font-size:0.76rem;" />
      <div style="display:flex;gap:4px;">
        <select data-role="new-node-type" style="flex:1;${INPUT_STYLE}font-size:0.75rem;padding:4px 6px;">
          ${VALID_NODE_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}
        </select>
        <button type="button" class="studio-btn studio-btn--primary" data-role="add-node" style="padding:4px 10px;font-size:0.75rem;">+ Nó</button>
      </div>
    </div>
    <div class="studio-list" style="display:flex;flex-direction:column;gap:6px;">
      ${entries.map(([id, n]) => {
        const active = id === selectedNodeId;
        const tColor = NODE_TYPE_COLORS[n?.type] || '#6b7280';
        const snippet = String(n?.text || '').replace(/\[[^\]]+\]/g, '').slice(0, 54);
        return `
          <div data-node-card="${escHtml(id)}" style="background:${active ? '#1d1620' : '#131622'};border:1px solid ${active ? '#d93842' : '#25293a'};border-radius:5px;padding:7px 8px;cursor:pointer;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
              <strong style="font-family:'JetBrains Mono',monospace;font-size:0.78rem;color:${active ? '#f5d061' : '#e6e2d8'};word-break:break-all;">${escHtml(id)}</strong>
              <span class="studio-badge" style="font-size:0.65rem;padding:1px 6px;border-radius:4px;background:${tColor}22;color:${tColor};border:1px solid ${tColor}66;">${escHtml(n?.type || 'dialogue')}</span>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;font-family:'JetBrains Mono',monospace;font-size:0.65rem;">
              ${id === doc.narrativeFlow.startNode ? '<span style="color:#6ee7b7;">[START]</span>' : ''}
              ${epTargets.has(id) ? '<span style="color:#c9a227;">[EP]</span>' : ''}
              ${orphanSet.has(id) ? '<span style="color:#f87171;">[ÓRFÃO]</span>' : ''}
            </div>
            <div style="font-size:0.72rem;color:#8e94a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(snippet || '(sem texto)')}</div>
            <div style="display:flex;justify-content:flex-end;gap:4px;">
              <button type="button" class="studio-btn" data-node-dup="${escHtml(id)}" style="padding:1px 6px;font-size:0.68rem;">Duplicar</button>
              <button type="button" class="studio-btn studio-btn--danger" data-node-del="${escHtml(id)}" style="padding:1px 6px;font-size:0.68rem;">Excluir</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

export class NarrativeNodeInspector {
  constructor({ host, onDirty, onGraphChanged, onRename, onStatus }) {
    this.host = host;
    this.onDirty = onDirty;
    this.onGraphChanged = onGraphChanged;
    this.onRename = onRename;
    this.onStatus = onStatus;
    this._disposers = [];
    this._doc = null;
    this._nodeId = '';
  }

  _listen(el, evt, fn) {
    if (!el) return;
    el.addEventListener(evt, fn);
    this._disposers.push(() => el.removeEventListener(evt, fn));
  }

  _clearListeners() {
    while (this._disposers.length > 0) this._disposers.pop()();
  }

  _nextNodeOptionsHtml(selectedValue) {
    const nodeIds = Object.keys(this._doc?.narrativeFlow?.nodes || {});
    const broken = selectedValue && selectedValue !== 'END_EVENT' && !nodeIds.includes(selectedValue);
    return `
      <option value="END_EVENT" ${selectedValue === 'END_EVENT' || !selectedValue ? 'selected' : ''}>END_EVENT (Encerrar)</option>
      ${broken ? `<option value="${escHtml(selectedValue)}" selected>⚠ ${escHtml(selectedValue)} (quebrado)</option>` : ''}
      ${nodeIds.map((id) => `<option value="${escHtml(id)}" ${id === selectedValue ? 'selected' : ''}>${escHtml(id)}</option>`).join('')}
    `;
  }

  render(doc, nodeId) {
    this._doc = doc;
    this._nodeId = nodeId;
    this._clearListeners();
    if (!this.host) return;

    const node = doc?.narrativeFlow?.nodes?.[nodeId];
    if (!node) {
      this.host.innerHTML = '<div style="color:#8e94a8;font-size:0.82rem;">Selecione um nó no Mapa de Nós para inspecionar e editar.</div>';
      return;
    }

    const actions = Array.isArray(node.actions) ? node.actions : [];
    const options = Array.isArray(node.options) ? node.options : [];

    this.host.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;border-bottom:1px solid #24283a;padding-bottom:10px;">
          <label class="studio-field" style="flex:1;min-width:160px;display:flex;flex-direction:column;gap:3px;">
            <span style="font-size:0.72rem;color:#9ca3af;">ID do Nó (cascata em startNode, entryPoints, nextNode e options)</span>
            <input type="text" data-role="rename-input" value="${escHtml(nodeId)}" style="${INPUT_STYLE}color:#f5d061;font-family:'JetBrains Mono',monospace;font-size:0.82rem;" />
          </label>
          <button type="button" class="studio-btn" data-role="rename-btn">Renomear ID</button>
          <label class="studio-field" style="display:flex;flex-direction:column;gap:3px;">
            <span style="font-size:0.72rem;color:#9ca3af;">Tipo</span>
            <select data-role="node-type" style="${INPUT_STYLE}">
              ${VALID_NODE_TYPES.map((t) => `<option value="${t}" ${node.type === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </label>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
          <label class="studio-field" style="display:flex;flex-direction:column;gap:3px;">
            <span style="font-size:0.72rem;color:#9ca3af;">speakerName override (opcional)</span>
            <input type="text" data-node-prop="speakerName" value="${escHtml(node.speakerName || '')}" placeholder="Herda speakerName do grafo" style="${INPUT_STYLE}font-size:0.8rem;" />
          </label>
          <label class="studio-field" style="display:flex;flex-direction:column;gap:3px;">
            <span style="font-size:0.72rem;color:#9ca3af;">title (opcional)</span>
            <input type="text" data-node-prop="title" value="${escHtml(node.title || '')}" placeholder="Título do cabeçalho" style="${INPUT_STYLE}font-size:0.8rem;" />
          </label>
          ${node.type !== 'choice' ? `
            <label class="studio-field" style="display:flex;flex-direction:column;gap:3px;">
              <span style="font-size:0.72rem;color:#9ca3af;">nextNode</span>
              <select data-role="node-next" style="${INPUT_STYLE}font-family:'JetBrains Mono',monospace;font-size:0.78rem;">
                ${this._nextNodeOptionsHtml(node.nextNode)}
              </select>
            </label>` : ''}
        </div>

        <div class="studio-field" style="display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:0.72rem;color:#9ca3af;">Texto (BBCode suportado)</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="studio-btn" data-bb="[color=#e04850]|[/color]" style="padding:1px 6px;font-size:0.7rem;color:#e04850;">+ Carmesim</button>
              <button type="button" class="studio-btn" data-bb="[b]|[/b]" style="padding:1px 6px;font-size:0.7rem;">+ Negrito</button>
            </div>
          </div>
          <textarea data-role="node-text" rows="4" style="${INPUT_STYLE}padding:8px;font-family:'JetBrains Mono',monospace;font-size:0.8rem;resize:vertical;">${escHtml(node.text || '')}</textarea>
          <div data-role="bb-preview" style="background:#0a0b10;border:1px dashed #2a2e42;border-radius:4px;padding:7px 9px;font-size:0.8rem;color:#cbd5e1;">
            ${renderBBCodePreview(node.text || '(pré-visualização BBCode)')}
          </div>
        </div>

        <div style="background:#131622;border:1px solid #24283a;border-radius:5px;padding:10px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-family:Cinzel,serif;font-size:0.8rem;color:#d93842;">AÇÕES DO NÓ (${actions.length})</strong>
            <button type="button" class="studio-btn" data-role="add-action" style="padding:2px 8px;font-size:0.74rem;">+ Ação</button>
          </div>
          ${actions.map((act, idx) => `
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#0c0d13;padding:6px;border-radius:4px;border:1px solid #262b3d;">
              <select data-act-type="${idx}" style="background:#141724;color:#e6e2d8;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-size:0.76rem;">
                <option value="set_flag" ${act.type === 'set_flag' ? 'selected' : ''}>set_flag</option>
                <option value="open_trade" ${act.type === 'open_trade' ? 'selected' : ''}>open_trade</option>
              </select>
              ${act.type === 'set_flag' ? `
                <input type="text" data-act-flag="${idx}" value="${escHtml(act.flag || '')}" placeholder="nome_da_flag"
                  style="flex:1;min-width:130px;background:#141724;color:#f5d061;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-family:'JetBrains Mono',monospace;font-size:0.76rem;" />
                <select data-act-val="${idx}" style="background:#141724;color:#6ee7b7;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-size:0.76rem;">
                  <option value="true" ${act.value !== false ? 'selected' : ''}>true</option>
                  <option value="false" ${act.value === false ? 'selected' : ''}>false</option>
                </select>` : '<span style="font-size:0.74rem;color:#9ca3af;flex:1;">Abre a interface de troca do NPC</span>'}
              <button type="button" class="studio-btn studio-btn--danger" data-act-del="${idx}" style="padding:2px 7px;font-size:0.72rem;">✕</button>
            </div>`).join('')}
        </div>

        ${node.type === 'choice' ? this._renderOptionsBlockHtml(options) : ''}
      </div>`;

    this._bindEvents(node);
  }

  _renderOptionsBlockHtml(options) {
    return `
      <div style="background:#131622;border:1px solid #c9a22755;border-radius:5px;padding:10px;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-family:Cinzel,serif;font-size:0.8rem;color:#c9a227;">OPÇÕES DE ESCOLHA (${options.length})</strong>
          <button type="button" class="studio-btn studio-btn--primary" data-role="add-opt" style="padding:2px 8px;font-size:0.74rem;">+ Opção</button>
        </div>
        ${options.map((opt, idx) => {
          const actType = opt.action?.type || '';
          return `
            <div style="background:#0c0d13;border:1px solid #262b3d;border-radius:4px;padding:8px;display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;gap:6px;align-items:center;">
                <input type="text" data-opt-text="${idx}" value="${escHtml(opt.text || '')}" placeholder="Texto da opção..."
                  style="flex:1;background:#141724;color:#e6e2d8;border:1px solid #30354a;padding:4px 7px;border-radius:4px;font-size:0.78rem;" />
                <button type="button" class="studio-btn" data-opt-up="${idx}" ${idx === 0 ? 'disabled' : ''} style="padding:2px 6px;font-size:0.72rem;">↑</button>
                <button type="button" class="studio-btn" data-opt-down="${idx}" ${idx === options.length - 1 ? 'disabled' : ''} style="padding:2px 6px;font-size:0.72rem;">↓</button>
                <button type="button" class="studio-btn studio-btn--danger" data-opt-del="${idx}" style="padding:2px 7px;font-size:0.72rem;">✕</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                <select data-opt-next="${idx}" style="flex:1;min-width:150px;background:#141724;color:#f5d061;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-family:'JetBrains Mono',monospace;font-size:0.74rem;">
                  ${this._nextNodeOptionsHtml(opt.nextNode)}
                </select>
                <select data-opt-act="${idx}" style="background:#141724;color:#e6e2d8;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-size:0.74rem;">
                  <option value="" ${!actType ? 'selected' : ''}>Sem ação</option>
                  <option value="open_trade" ${actType === 'open_trade' ? 'selected' : ''}>action: open_trade</option>
                  <option value="set_flag" ${actType === 'set_flag' ? 'selected' : ''}>action: set_flag</option>
                </select>
                ${actType === 'set_flag' ? `<input type="text" data-opt-flag="${idx}" value="${escHtml(opt.action?.flag || '')}" placeholder="flag" style="width:130px;background:#141724;color:#6ee7b7;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-family:'JetBrains Mono',monospace;font-size:0.74rem;" />` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  _bindEvents(node) {
    const host = this.host;
    const renameInput = host.querySelector('[data-role="rename-input"]');
    this._listen(host.querySelector('[data-role="rename-btn"]'), 'click', () => {
      const res = cascadeRenameNode(this._doc, this._nodeId, renameInput.value);
      if (!res.ok) {
        this.onStatus?.(res.error, 'error');
        return;
      }
      this.onDirty?.();
      this.onStatus?.(`Nó renomeado para "${res.newId}" com cascata completa.`, 'ok');
      this.onRename?.(res.newId);
    });

    this._listen(host.querySelector('[data-role="node-type"]'), 'change', (e) => {
      node.type = e.target.value;
      if (node.type === 'choice' && !Array.isArray(node.options)) {
        node.options = [{ text: 'Continuar', nextNode: node.nextNode || 'END_EVENT' }];
        delete node.nextNode;
      } else if (node.type !== 'choice' && !node.nextNode) {
        node.nextNode = 'END_EVENT';
      }
      this.onDirty?.();
      this.onGraphChanged?.();
      this.render(this._doc, this._nodeId);
    });

    host.querySelectorAll('[data-node-prop]').forEach((el) => {
      this._listen(el, 'input', () => {
        if (el.value.trim()) node[el.dataset.nodeProp] = el.value;
        else delete node[el.dataset.nodeProp];
        this.onDirty?.();
      });
    });

    const nextSel = host.querySelector('[data-role="node-next"]');
    if (nextSel) {
      this._listen(nextSel, 'change', () => {
        node.nextNode = nextSel.value;
        this.onDirty?.();
        this.onGraphChanged?.();
      });
    }

    const textArea = host.querySelector('[data-role="node-text"]');
    const preview = host.querySelector('[data-role="bb-preview"]');
    this._listen(textArea, 'input', () => {
      node.text = textArea.value;
      if (preview) preview.innerHTML = renderBBCodePreview(node.text);
      this.onDirty?.();
    });

    host.querySelectorAll('[data-bb]').forEach((btn) => {
      this._listen(btn, 'click', () => {
        const [openTag, closeTag] = btn.dataset.bb.split('|');
        const s = textArea.selectionStart;
        const e = textArea.selectionEnd;
        const sel = textArea.value.slice(s, e) || 'destaque';
        textArea.value = textArea.value.slice(0, s) + openTag + sel + closeTag + textArea.value.slice(e);
        node.text = textArea.value;
        if (preview) preview.innerHTML = renderBBCodePreview(node.text);
        this.onDirty?.();
      });
    });

    this._listen(host.querySelector('[data-role="add-action"]'), 'click', () => {
      if (!Array.isArray(node.actions)) node.actions = [];
      node.actions.push({ type: 'set_flag', flag: '', value: true });
      this.onDirty?.();
      this.render(this._doc, this._nodeId);
    });

    host.querySelectorAll('[data-act-type]').forEach((el) => {
      const idx = Number(el.dataset.actType);
      this._listen(el, 'change', () => {
        node.actions[idx] = el.value === 'open_trade'
          ? { type: 'open_trade' }
          : { type: 'set_flag', flag: node.actions[idx]?.flag || '', value: true };
        this.onDirty?.();
        this.render(this._doc, this._nodeId);
      });
    });
    host.querySelectorAll('[data-act-flag]').forEach((el) => {
      this._listen(el, 'input', () => { node.actions[Number(el.dataset.actFlag)].flag = el.value; this.onDirty?.(); });
    });
    host.querySelectorAll('[data-act-val]').forEach((el) => {
      this._listen(el, 'change', () => { node.actions[Number(el.dataset.actVal)].value = el.value === 'true'; this.onDirty?.(); });
    });
    host.querySelectorAll('[data-act-del]').forEach((el) => {
      this._listen(el, 'click', () => {
        node.actions.splice(Number(el.dataset.actDel), 1);
        if (node.actions.length === 0) delete node.actions;
        this.onDirty?.();
        this.render(this._doc, this._nodeId);
      });
    });

    const addOpt = host.querySelector('[data-role="add-opt"]');
    if (addOpt) {
      this._listen(addOpt, 'click', () => {
        if (!Array.isArray(node.options)) node.options = [];
        node.options.push({ text: 'Nova opção', nextNode: 'END_EVENT' });
        this.onDirty?.();
        this.render(this._doc, this._nodeId);
      });
    }

    const swapOpt = (i, j) => {
      if (!Array.isArray(node.options) || j < 0 || j >= node.options.length) return;
      [node.options[i], node.options[j]] = [node.options[j], node.options[i]];
      this.onDirty?.();
      this.render(this._doc, this._nodeId);
    };
    host.querySelectorAll('[data-opt-text]').forEach((el) => this._listen(el, 'input', () => { node.options[Number(el.dataset.optText)].text = el.value; this.onDirty?.(); }));
    host.querySelectorAll('[data-opt-next]').forEach((el) => this._listen(el, 'change', () => { node.options[Number(el.dataset.optNext)].nextNode = el.value; this.onDirty?.(); this.onGraphChanged?.(); }));
    host.querySelectorAll('[data-opt-act]').forEach((el) => this._listen(el, 'change', () => {
      const idx = Number(el.dataset.optAct);
      if (!el.value) delete node.options[idx].action;
      else if (el.value === 'open_trade') node.options[idx].action = { type: 'open_trade' };
      else node.options[idx].action = { type: 'set_flag', flag: '', value: true };
      this.onDirty?.();
      this.render(this._doc, this._nodeId);
    }));
    host.querySelectorAll('[data-opt-flag]').forEach((el) => this._listen(el, 'input', () => {
      const idx = Number(el.dataset.optFlag);
      if (node.options[idx].action) node.options[idx].action.flag = el.value;
      this.onDirty?.();
    }));
    host.querySelectorAll('[data-opt-up]').forEach((b) => this._listen(b, 'click', () => swapOpt(Number(b.dataset.optUp), Number(b.dataset.optUp) - 1)));
    host.querySelectorAll('[data-opt-down]').forEach((b) => this._listen(b, 'click', () => swapOpt(Number(b.dataset.optDown), Number(b.dataset.optDown) + 1)));
    host.querySelectorAll('[data-opt-del]').forEach((b) => this._listen(b, 'click', () => {
      node.options.splice(Number(b.dataset.optDel), 1);
      this.onDirty?.();
      this.onGraphChanged?.();
      this.render(this._doc, this._nodeId);
    }));
  }

  destroy() {
    this._clearListeners();
    if (this.host) this.host.innerHTML = '';
    this.host = null;
    this._doc = null;
  }
}
