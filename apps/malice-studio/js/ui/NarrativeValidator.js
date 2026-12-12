// =============================================================================
// 🩸 MALICE STUDIO · Narrative Graph Validator, Cascade Helpers & Simulator
// Full parity with MaliceNarrativeEngine (scripts/systems/narrative_engine.gd)
// =============================================================================

export const VALID_NODE_TYPES = ['dialogue', 'choice', 'outcome', 'action'];

export const DEFAULT_STORY_FLAGS = [
  'mote_ativo',
  'falou_homem_torre',
  'investigando_torre',
  'trocou_pessoa_torre_agua',
  'encontrou_pessoa_torre',
  'confianca_homem_torre',
  'homem_migrou_setor_2'
];

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderBBCodePreview(text) {
  let html = escHtml(text || '');
  html = html.replace(/\[color=(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)\]([\s\S]*?)\[\/color\]/g, '<span style="color:$1;">$2</span>');
  html = html.replace(/\[b\]([\s\S]*?)\[\/b\]/g, '<strong>$1</strong>');
  html = html.replace(/\[i\]([\s\S]*?)\[\/i\]/g, '<em>$1</em>');
  return html.replace(/\n/g, '<br>');
}

export function createStarterNarrativeGraph(id, speakerName) {
  const cleanId = String(id || 'novo_dialogo')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_') || 'novo_dialogo';
  const cleanSpeaker = String(speakerName || cleanId).trim();
  return {
    id: cleanId,
    speakerName: cleanSpeaker,
    narrativeFlow: {
      startNode: 'inicio',
      entryPoints: [],
      nodes: {
        inicio: {
          type: 'dialogue',
          text: 'O silêncio desta rua esconde mais do que névoa.',
          nextNode: 'END_EVENT'
        }
      }
    }
  };
}

export function cascadeRenameNode(doc, oldId, rawNewId) {
  const flow = doc?.narrativeFlow;
  if (!flow || !flow.nodes || !flow.nodes[oldId]) {
    return { ok: false, error: 'Nó de origem não encontrado.' };
  }
  const newId = String(rawNewId || '').trim().replace(/\s+/g, '_');
  if (!newId || !/^[A-Za-z0-9_.-]+$/.test(newId)) {
    return { ok: false, error: 'ID inválido. Use letras, números, _, - ou .' };
  }
  if (newId === 'END_EVENT') {
    return { ok: false, error: '"END_EVENT" é reservado pelo motor narrativo.' };
  }
  if (newId === oldId) {
    return { ok: true, newId };
  }
  if (Object.prototype.hasOwnProperty.call(flow.nodes, newId)) {
    return { ok: false, error: `Já existe um nó chamado "${newId}".` };
  }

  const rebuilt = {};
  for (const [k, v] of Object.entries(flow.nodes)) {
    rebuilt[k === oldId ? newId : k] = v;
  }
  flow.nodes = rebuilt;

  if (flow.startNode === oldId) flow.startNode = newId;

  if (Array.isArray(flow.entryPoints)) {
    for (const ep of flow.entryPoints) {
      if (ep && ep.node === oldId) ep.node = newId;
    }
  }

  for (const node of Object.values(flow.nodes)) {
    if (!node || typeof node !== 'object') continue;
    if (node.nextNode === oldId) node.nextNode = newId;
    if (Array.isArray(node.options)) {
      for (const opt of node.options) {
        if (opt && opt.nextNode === oldId) opt.nextNode = newId;
      }
    }
  }

  return { ok: true, newId };
}

export function validateNarrativeGraph(doc) {
  const errors = [];
  const warnings = [];
  const flow = doc?.narrativeFlow;
  const nodes = flow?.nodes && typeof flow.nodes === 'object' ? flow.nodes : {};
  const nodeIds = Object.keys(nodes);
  const entryPoints = Array.isArray(flow?.entryPoints) ? flow.entryPoints : [];

  if (!doc || !flow || nodeIds.length === 0) {
    errors.push({ code: 'EMPTY_GRAPH', message: 'Grafo vazio: nenhum nó encontrado em narrativeFlow.nodes.' });
  }

  if (!flow?.startNode) {
    errors.push({ code: 'MISSING_START', message: 'startNode não está definido.' });
  } else if (!nodes[flow.startNode]) {
    errors.push({
      code: 'BROKEN_START',
      message: `startNode "${flow.startNode}" não existe em nodes{}.`
    });
  }

  entryPoints.forEach((ep, idx) => {
    if (!ep?.node) {
      errors.push({ code: 'BROKEN_EP', message: `EntryPoint #${idx + 1} não possui nó de destino.` });
    } else if (!nodes[ep.node]) {
      errors.push({
        code: 'BROKEN_EP',
        message: `EntryPoint #${idx + 1} aponta para nó inexistente "${ep.node}".`
      });
    }
  });

  for (const [id, node] of Object.entries(nodes)) {
    if (!node || typeof node !== 'object') {
      errors.push({ code: 'INVALID_NODE', nodeId: id, message: `Nó "${id}" está malformado.` });
      continue;
    }
    const type = node.type || 'dialogue';
    if (!VALID_NODE_TYPES.includes(type)) {
      warnings.push({ code: 'UNKNOWN_TYPE', nodeId: id, message: `Nó "${id}" usa tipo desconhecido "${type}".` });
    }
    if (type !== 'action' && !String(node.text || '').trim()) {
      warnings.push({ code: 'EMPTY_TEXT', nodeId: id, message: `Nó "${id}" (${type}) está com texto vazio.` });
    }
    if (type === 'choice') {
      if (!Array.isArray(node.options) || node.options.length === 0) {
        errors.push({ code: 'CHOICE_NO_OPTIONS', nodeId: id, message: `Nó choice "${id}" não possui opções.` });
      } else {
        node.options.forEach((opt, i) => {
          if (!String(opt?.text || '').trim()) {
            warnings.push({ code: 'EMPTY_OPTION', nodeId: id, message: `Opção #${i + 1} de "${id}" está sem texto.` });
          }
          if (opt?.nextNode && opt.nextNode !== 'END_EVENT' && !nodes[opt.nextNode]) {
            errors.push({
              code: 'BROKEN_OPTION_NEXT',
              nodeId: id,
              message: `Opção #${i + 1} de "${id}" aponta para nó inexistente "${opt.nextNode}".`
            });
          }
          if (opt?.action?.type === 'set_flag' && !String(opt.action.flag || '').trim()) {
            errors.push({
              code: 'INVALID_ACTION',
              nodeId: id,
              message: `Opção #${i + 1} de "${id}" tem ação set_flag sem nome de flag.`
            });
          }
        });
      }
    } else if (node.nextNode && node.nextNode !== 'END_EVENT' && !nodes[node.nextNode]) {
      errors.push({
        code: 'BROKEN_NEXT',
        nodeId: id,
        message: `Nó "${id}" tem nextNode inexistente "${node.nextNode}".`
      });
    }

    if (Array.isArray(node.actions)) {
      node.actions.forEach((act, idx) => {
        if (act?.type === 'set_flag' && !String(act.flag || '').trim()) {
          errors.push({
            code: 'INVALID_ACTION',
            nodeId: id,
            message: `Ação #${idx + 1} em "${id}" (set_flag) está sem nome de flag.`
          });
        }
      });
    }
  }

  // Reachability BFS
  const reachable = new Set();
  const queue = [];
  if (flow?.startNode && nodes[flow.startNode]) queue.push(flow.startNode);
  for (const ep of entryPoints) {
    if (ep?.node && nodes[ep.node]) queue.push(ep.node);
  }
  while (queue.length > 0) {
    const cur = queue.shift();
    if (reachable.has(cur)) continue;
    reachable.add(cur);
    const n = nodes[cur];
    if (!n) continue;
    if (n.nextNode && n.nextNode !== 'END_EVENT' && nodes[n.nextNode] && !reachable.has(n.nextNode)) {
      queue.push(n.nextNode);
    }
    if (Array.isArray(n.options)) {
      for (const opt of n.options) {
        if (opt?.nextNode && opt.nextNode !== 'END_EVENT' && nodes[opt.nextNode] && !reachable.has(opt.nextNode)) {
          queue.push(opt.nextNode);
        }
      }
    }
  }

  const orphans = nodeIds.filter((id) => !reachable.has(id));
  for (const orphanId of orphans) {
    warnings.push({
      code: 'ORPHAN_NODE',
      nodeId: orphanId,
      message: `Nó órfão inalcançável: "${orphanId}" (não atingível por startNode nem entryPoints).`
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    reachableNodes: reachable,
    orphans,
    stats: {
      nodeCount: nodeIds.length,
      entryPointCount: entryPoints.length,
      orphanCount: orphans.length
    }
  };
}

export function collectGraphFlags(doc) {
  const set = new Set(DEFAULT_STORY_FLAGS);
  const flow = doc?.narrativeFlow;
  if (!flow) return Array.from(set);

  for (const ep of flow.entryPoints || []) {
    for (const f of ep?.requiresFlags || []) if (f) set.add(f);
    for (const f of ep?.forbidsFlags || []) if (f) set.add(f);
  }
  for (const node of Object.values(flow.nodes || {})) {
    for (const act of node?.actions || []) {
      if (act?.flag) set.add(act.flag);
    }
    for (const opt of node?.options || []) {
      if (opt?.action?.flag) set.add(opt.action.flag);
    }
  }
  return Array.from(set).sort();
}

export class NarrativeSimulatorPanel {
  constructor({ container, onFocusNode }) {
    this.container = container;
    this.onFocusNode = onFocusNode;
    this.doc = null;
    this.flags = {};
    this.customFlags = [];
    this.currentNodeId = null;
    this.ended = false;
    this.matchedSource = '';
    this.logs = [];
    this._disposers = [];
  }

  _listen(el, evt, fn) {
    if (!el) return;
    el.addEventListener(evt, fn);
    this._disposers.push(() => el.removeEventListener(evt, fn));
  }

  _clearListeners() {
    while (this._disposers.length > 0) this._disposers.pop()();
  }

  setDocument(doc, autoStart = false) {
    this.doc = doc;
    if (autoStart) this.start();
    else this.render();
  }

  _resolveEntry() {
    const flow = this.doc?.narrativeFlow;
    if (!flow) return { nodeId: null, reason: 'Sem narrativeFlow' };
    const eps = Array.isArray(flow.entryPoints) ? flow.entryPoints : [];
    for (let i = 0; i < eps.length; i++) {
      const ep = eps[i];
      const req = Array.isArray(ep.requiresFlags) ? ep.requiresFlags : [];
      const forb = Array.isArray(ep.forbidsFlags) ? ep.forbidsFlags : [];
      const reqOk = req.every((f) => Boolean(this.flags[f]));
      const forbOk = forb.every((f) => !this.flags[f]);
      if (reqOk && forbOk && ep.node) {
        return { nodeId: ep.node, reason: `EntryPoint #${i + 1} → ${ep.node}` };
      }
    }
    return { nodeId: flow.startNode || null, reason: `Fallback startNode → ${flow.startNode || '(vazio)'}` };
  }

  _executeAction(act, source) {
    if (!act || !act.type) return;
    if (act.type === 'set_flag' && act.flag) {
      const nextVal = act.value !== undefined ? Boolean(act.value) : true;
      this.flags[act.flag] = nextVal;
      this.logs.push(`[ACTION:${source}] set_flag("${act.flag}", ${nextVal})`);
    } else if (act.type === 'open_trade') {
      this.logs.push(`[ACTION:${source}] open_trade() — Interface de troca disparada`);
    } else {
      this.logs.push(`[ACTION:${source}] ${act.type}`);
    }
  }

  _enterNode(nodeId) {
    if (!nodeId || nodeId === 'END_EVENT') {
      this.currentNodeId = null;
      this.ended = true;
      this.logs.push('■ END_EVENT — Conversa encerrada.');
      this.render();
      return;
    }
    const node = this.doc?.narrativeFlow?.nodes?.[nodeId];
    if (!node) {
      this.currentNodeId = null;
      this.ended = true;
      this.logs.push(`✕ ERRO: nó "${nodeId}" não encontrado no grafo.`);
      this.render();
      return;
    }
    this.currentNodeId = nodeId;
    this.ended = false;
    this.logs.push(`▸ Entrou em [${nodeId}] (${node.type || 'dialogue'})`);
    if (Array.isArray(node.actions)) {
      for (const act of node.actions) this._executeAction(act, nodeId);
    }
    this.render();
  }

  start() {
    this.logs = [];
    const { nodeId, reason } = this._resolveEntry();
    this.matchedSource = reason;
    this.logs.push(`★ Resolução de entrada: ${reason}`);
    this._enterNode(nodeId);
  }

  render() {
    if (!this.container) return;
    this._clearListeners();
    if (!this.doc) {
      this.container.innerHTML = '';
      return;
    }

    const allFlags = Array.from(new Set([...collectGraphFlags(this.doc), ...this.customFlags])).sort();
    const node = this.currentNodeId ? this.doc.narrativeFlow?.nodes?.[this.currentNodeId] : null;
    const speaker = node?.speakerName || node?.title || this.doc.speakerName || this.doc.id || 'NPC';

    this.container.innerHTML = `
      <div class="studio-panel" style="background:#10121c;border:1px solid #c9a22766;border-radius:6px;padding:12px;display:grid;grid-template-columns:minmax(220px,280px) minmax(0,1fr);gap:14px;">
        <div style="display:flex;flex-direction:column;gap:8px;border-right:1px solid #24283a;padding-right:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-family:Cinzel,serif;color:#c9a227;font-size:0.84rem;">STORY FLAGS ATIVAS</strong>
            <button type="button" class="studio-btn" data-role="clear-flags" style="font-size:0.72rem;padding:2px 6px;">Zerar</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;max-height:190px;overflow-y:auto;">
            ${allFlags.map((flag) => `
              <label style="display:flex;align-items:center;gap:6px;font-family:'JetBrains Mono',monospace;font-size:0.74rem;cursor:pointer;">
                <input type="checkbox" data-sim-flag="${escHtml(flag)}" ${this.flags[flag] ? 'checked' : ''} style="accent-color:#d93842;" />
                <span style="color:${this.flags[flag] ? '#f5d061' : '#9ca3af'};">${escHtml(flag)}</span>
              </label>
            `).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            <input type="text" data-role="custom-flag" placeholder="nova_flag..."
              style="flex:1;min-width:0;background:#0c0d13;color:#e6e2d8;border:1px solid #30354a;padding:4px 6px;border-radius:4px;font-family:'JetBrains Mono',monospace;font-size:0.74rem;" />
            <button type="button" class="studio-btn" data-role="add-flag" style="padding:4px 8px;">+</button>
          </div>
          <button type="button" class="studio-btn studio-btn--primary" data-role="sim-start">▶ Iniciar / Reiniciar</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <strong style="font-family:Cinzel,serif;color:#d93842;font-size:0.88rem;">SIMULADOR DE DIÁLOGO</strong>
            <span style="font-family:'JetBrains Mono',monospace;font-size:0.72rem;color:#9ca3af;">${escHtml(this.matchedSource || 'Clique em Iniciar para testar')}</span>
          </div>

          <div style="background:#0c0d13;border:1px solid #2b3044;border-radius:6px;padding:12px;min-height:110px;display:flex;flex-direction:column;gap:8px;">
            ${node ? `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong style="color:#f5d061;font-family:Cinzel,serif;font-size:0.9rem;">${escHtml(speaker)}</strong>
                <button type="button" class="studio-btn" data-role="focus-current" style="font-family:'JetBrains Mono',monospace;font-size:0.7rem;padding:2px 7px;">
                  [${escHtml(this.currentNodeId)}] · ${escHtml(node.type || 'dialogue')}
                </button>
              </div>
              <div style="font-size:0.86rem;line-height:1.45;color:#e6e2d8;">${renderBBCodePreview(node.text || '(sem texto)')}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
                ${node.type === 'choice' && Array.isArray(node.options)
                  ? node.options.map((opt, idx) => `
                      <button type="button" class="studio-btn" data-sim-opt="${idx}" style="border-color:#c9a22788;">
                        ${idx + 1}. ${escHtml(opt.text || '(opção vazia)')}
                        ${opt.action?.type ? `<span style="color:#d93842;font-size:0.7rem;"> [${escHtml(opt.action.type)}]</span>` : ''}
                      </button>
                    `).join('')
                  : `<button type="button" class="studio-btn studio-btn--primary" data-role="sim-next">Avançar → (${escHtml(node.nextNode || 'END_EVENT')})</button>`}
              </div>
            ` : `
              <div style="color:#8e94a8;font-size:0.82rem;">
                ${this.ended ? '■ Evento encerrado (END_EVENT). Altere as flags à esquerda e clique em Iniciar novamente.' : 'Selecione flags de teste à esquerda e clique em "▶ Iniciar / Reiniciar".'}
              </div>
            `}
          </div>

          <div style="background:#0a0b10;border:1px solid #1e2230;border-radius:4px;padding:8px;max-height:110px;overflow-y:auto;font-family:'JetBrains Mono',monospace;font-size:0.72rem;color:#9ca3af;">
            ${this.logs.length === 0 ? '<div>Log de ações vazio.</div>' : this.logs.map((l) => `<div>${escHtml(l)}</div>`).join('')}
          </div>
        </div>
      </div>
    `;

    this.container.querySelectorAll('[data-sim-flag]').forEach((cb) => {
      this._listen(cb, 'change', () => {
        this.flags[cb.dataset.simFlag] = Boolean(cb.checked);
        this.render();
      });
    });

    this._listen(this.container.querySelector('[data-role="clear-flags"]'), 'click', () => {
      this.flags = {};
      this.render();
    });

    const addFlagInput = this.container.querySelector('[data-role="custom-flag"]');
    this._listen(this.container.querySelector('[data-role="add-flag"]'), 'click', () => {
      const f = String(addFlagInput?.value || '').trim();
      if (!f) return;
      if (!this.customFlags.includes(f)) this.customFlags.push(f);
      this.flags[f] = true;
      this.render();
    });

    this._listen(this.container.querySelector('[data-role="sim-start"]'), 'click', () => this.start());

    const focusBtn = this.container.querySelector('[data-role="focus-current"]');
    if (focusBtn && this.currentNodeId) {
      this._listen(focusBtn, 'click', () => this.onFocusNode?.(this.currentNodeId));
    }

    const nextBtn = this.container.querySelector('[data-role="sim-next"]');
    if (nextBtn && node) {
      this._listen(nextBtn, 'click', () => this._enterNode(node.nextNode || 'END_EVENT'));
    }

    this.container.querySelectorAll('[data-sim-opt]').forEach((btn) => {
      this._listen(btn, 'click', () => {
        const idx = Number(btn.dataset.simOpt);
        const opt = node?.options?.[idx];
        if (!opt) return;
        this.logs.push(`↳ Escolha: "${opt.text}"`);
        if (opt.action) this._executeAction(opt.action, `${this.currentNodeId}.opt${idx + 1}`);
        this._enterNode(opt.nextNode || 'END_EVENT');
      });
    });
  }

  destroy() {
    this._clearListeners();
    if (this.container) this.container.innerHTML = '';
    this.container = null;
    this.doc = null;
  }
}
