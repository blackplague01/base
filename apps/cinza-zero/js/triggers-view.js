import { store, DEFAULT_TRIGGERS, escapeHtml } from './store.js';

function getPeriodKey(timestamp) {
  const hour = new Date(timestamp).getHours();
  if (hour < 6) return 'madrugada';
  if (hour < 12) return 'manha';
  if (hour < 18) return 'tarde';
  return 'noite';
}

function analyzePatterns(triggers) {
  const categoryMap = new Map();
  const periods = {
    madrugada: { label: 'Madrugada (00h–06h)', count: 0 },
    manha: { label: 'Manhã (06h–12h)', count: 0 },
    tarde: { label: 'Tarde (12h–18h)', count: 0 },
    noite: { label: 'Noite (18h–24h)', count: 0 }
  };

  for (const item of triggers) {
    const prev = categoryMap.get(item.category) || { count: 0, totalIntensity: 0 };
    prev.count += 1;
    prev.totalIntensity += item.intensity;
    categoryMap.set(item.category, prev);

    const pKey = getPeriodKey(item.timestamp);
    periods[pKey].count += 1;
  }

  const topCategories = Array.from(categoryMap.entries())
    .map(([name, info]) => ({
      name,
      count: info.count,
      avgIntensity: (info.totalIntensity / info.count).toFixed(1)
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const maxCategoryCount = topCategories[0]?.count || 1;
  const maxPeriodCount = Math.max(
    0,
    periods.madrugada.count,
    periods.manha.count,
    periods.tarde.count,
    periods.noite.count
  );

  return {
    topCategories,
    maxCategoryCount,
    periods,
    maxPeriodCount
  };
}

export function createTriggersView(container, { onToast, preselectOutcome = 'vencida' }) {
  let selectedCategory = DEFAULT_TRIGGERS[0];
  let selectedIntensity = 3;
  let selectedOutcome = preselectOutcome;
  let filterOutcome = 'todos';
  const cleanups = [];

  function bind(el, event, handler) {
    if (!el) return;
    el.addEventListener(event, handler);
    cleanups.push(() => el.removeEventListener(event, handler));
  }

  function clearBindings() {
    while (cleanups.length > 0) {
      cleanups.pop()();
    }
  }

  function render() {
    clearBindings();
    const state = store.getState();
    const triggers = state.triggers;
    const patterns = analyzePatterns(triggers);

    const filtered = filterOutcome === 'todos'
      ? triggers
      : triggers.filter((t) => t.outcome === filterOutcome);

    const chipsHtml = DEFAULT_TRIGGERS.map((cat) => `
      <button type="button" class="chip ${selectedCategory === cat ? 'selected' : ''}" data-cat="${escapeHtml(cat)}">
        ${escapeHtml(cat)}
      </button>
    `).join('');

    const intensityHtml = [1, 2, 3, 4, 5].map((lvl) => `
      <button type="button" class="intensity-btn ${selectedIntensity === lvl ? 'active' : ''}" data-lvl="${lvl}">
        ${lvl}
      </button>
    `).join('');

    const topCatHtml = patterns.topCategories.length > 0
      ? patterns.topCategories.map((cat) => {
          const pct = Math.round((cat.count / patterns.maxCategoryCount) * 100);
          return `
            <div class="bar-row">
              <div class="bar-row-head">
                <span class="bar-row-label">${escapeHtml(cat.name)}</span>
                <span class="bar-row-val">${cat.count}x · força ${cat.avgIntensity}/5</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width: ${pct}%"></div>
              </div>
            </div>
          `;
        }).join('')
      : '<p class="empty-state">Registre gatilhos para revelar seus padrões dominantes.</p>';

    const periodsHtml = Object.values(patterns.periods)
      .map((p) => {
        const isHot = patterns.maxPeriodCount > 0 && p.count === patterns.maxPeriodCount;
        return `
          <div class="period-cell ${isHot ? 'hot' : ''}">
            <span class="period-name">${escapeHtml(p.label)}</span>
            <span class="period-count">${p.count}</span>
          </div>
        `;
      })
      .join('');

    const logHtml = filtered.length > 0
      ? filtered.slice(0, 60).map((item) => {
          const dt = new Date(item.timestamp).toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          });
          const labelOutcome = item.outcome === 'vencida'
            ? 'Vencida'
            : item.outcome === 'quase'
              ? 'Quase cedi'
              : 'Recaída';
          return `
            <article class="log-item">
              <div class="log-item-head">
                <div>
                  <span class="log-tag">${escapeHtml(item.category)}</span>
                  <span class="log-meta"> · Intensidade ${item.intensity}/5 · ${escapeHtml(dt)}</span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="badge-outcome ${item.outcome}">${labelOutcome}</span>
                  <button type="button" class="btn-icon-del" data-del-id="${escapeHtml(item.id)}" title="Remover registro">✕</button>
                </div>
              </div>
              ${item.note ? `<p class="log-note">${escapeHtml(item.note)}</p>` : ''}
            </article>
          `;
        }).join('')
      : '<div class="empty-state">Nenhum registro nesta categoria ainda.</div>';

    container.innerHTML = `
      <section class="gothic-card">
        <div class="section-title">
          <span>🕯️ Registrar Gatilho</span>
        </div>
        <p class="section-subtitle">
          Mapeie o que acendeu a fissura agora. Conhecer o padrão desarma o hábito automático.
        </p>

        <form id="trigger-form" class="form-grid">
          <div class="field">
            <label>O que disparou?</label>
            <div class="chip-group" id="cat-chips">
              ${chipsHtml}
            </div>
            <input type="text" id="custom-cat" class="input" placeholder="Ou digite outro gatilho específico (opcional)" maxlength="60" style="margin-top: 6px;">
          </div>

          <div class="field">
            <label>Intensidade da fissura (1 = leve · 5 = extrema)</label>
            <div class="intensity-row">
              ${intensityHtml}
            </div>
          </div>

          <div class="field">
            <label>Desfecho da onda</label>
            <div class="chip-group">
              <button type="button" class="chip ${selectedOutcome === 'vencida' ? 'selected-emerald' : ''}" data-outcome="vencida">✓ Vencida</button>
              <button type="button" class="chip ${selectedOutcome === 'quase' ? 'selected' : ''}" data-outcome="quase">⚡ Quase cedi</button>
              <button type="button" class="chip ${selectedOutcome === 'recaida' ? 'selected-crimson' : ''}" data-outcome="recaida">✕ Recaída</button>
            </div>
          </div>

          <div class="field">
            <label for="trigger-note">Nota rápida (opcional)</label>
            <textarea id="trigger-note" class="textarea" placeholder="O que funcionou para cortar a fissura ou o que aconteceu?" maxlength="320"></textarea>
          </div>

          <button type="submit" class="btn btn-gold">
            Gravar no Diário de Gatilhos
          </button>
        </form>
      </section>

      <section class="pattern-grid">
        <article class="gothic-card">
          <div class="section-title"><span>🎯 Gatilhos Dominantes</span></div>
          <div class="bar-list">
            ${topCatHtml}
          </div>
        </article>

        <article class="gothic-card">
          <div class="section-title"><span>🌙 Horários de Risco</span></div>
          <p class="section-subtitle">O bloco em carmesim marca sua janela mais vulnerável.</p>
          <div class="period-grid">
            ${periodsHtml}
          </div>
        </article>
      </section>

      <section class="gothic-card">
        <div class="section-title">
          <span>📜 Histórico (${triggers.length})</span>
          <div class="chip-group">
            <button type="button" class="chip ${filterOutcome === 'todos' ? 'selected' : ''}" data-filter="todos" style="padding:4px 9px; font-size:0.75rem;">Todos</button>
            <button type="button" class="chip ${filterOutcome === 'vencida' ? 'selected-emerald' : ''}" data-filter="vencida" style="padding:4px 9px; font-size:0.75rem;">Vencidas</button>
            <button type="button" class="chip ${filterOutcome === 'quase' ? 'selected' : ''}" data-filter="quase" style="padding:4px 9px; font-size:0.75rem;">Quase</button>
            <button type="button" class="chip ${filterOutcome === 'recaida' ? 'selected-crimson' : ''}" data-filter="recaida" style="padding:4px 9px; font-size:0.75rem;">Recaída</button>
          </div>
        </div>
        <div class="log-list">
          ${logHtml}
        </div>
      </section>
    `;

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      bind(btn, 'click', () => {
        selectedCategory = btn.dataset.cat;
        const customInput = container.querySelector('#custom-cat');
        if (customInput) customInput.value = '';
        render();
      });
    });

    container.querySelectorAll('[data-lvl]').forEach((btn) => {
      bind(btn, 'click', () => {
        selectedIntensity = Number(btn.dataset.lvl) || 3;
        render();
      });
    });

    container.querySelectorAll('[data-outcome]').forEach((btn) => {
      bind(btn, 'click', () => {
        selectedOutcome = btn.dataset.outcome;
        render();
      });
    });

    container.querySelectorAll('[data-filter]').forEach((btn) => {
      bind(btn, 'click', () => {
        filterOutcome = btn.dataset.filter;
        render();
      });
    });

    container.querySelectorAll('[data-del-id]').forEach((btn) => {
      bind(btn, 'click', () => {
        store.removeTrigger(btn.dataset.delId);
        onToast('Registro removido.');
      });
    });

    bind(container.querySelector('#trigger-form'), 'submit', (e) => {
      e.preventDefault();
      const customVal = container.querySelector('#custom-cat').value.trim();
      const category = customVal || selectedCategory;
      const note = container.querySelector('#trigger-note').value;

      store.addTrigger({
        category,
        intensity: selectedIntensity,
        outcome: selectedOutcome,
        note
      });

      if (selectedOutcome === 'recaida') {
        onToast('Gatilho registrado. Se precisar reiniciar o cronômetro, use a aba Pacto.');
      } else {
        onToast(`Gatilho "${category}" gravado no diário.`);
      }

      selectedIntensity = 3;
      selectedOutcome = 'vencida';
    });
  }

  const onStoreChange = () => render();
  store.addEventListener('change', onStoreChange);
  render();

  return {
    destroy() {
      clearBindings();
      store.removeEventListener('change', onStoreChange);
    }
  };
}
