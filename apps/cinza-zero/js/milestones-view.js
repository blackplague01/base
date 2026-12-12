import { store, escapeHtml } from './store.js';
import { evaluateMilestones, formatRemaining } from './milestones.js';

export function createMilestonesView(container, { onNavigate }) {
  let refreshTimer = null;
  const cleanups = [];

  function bind(el, event, handler) {
    if (!el) return;
    el.addEventListener(event, handler);
    cleanups.push(() => el.removeEventListener(event, handler));
  }

  function clearBindings() {
    if (refreshTimer !== null) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
    while (cleanups.length > 0) {
      cleanups.pop()();
    }
  }

  function render() {
    clearBindings();
    const metrics = store.getMetrics(Date.now());

    if (!metrics.started) {
      container.innerHTML = `
        <section class="gothic-card">
          <div class="section-title"><span>🫀 Recuperação Biológica</span></div>
          <p class="section-subtitle">
            Inicie o corte seco na aba Vigília para acompanhar a linha do tempo real de recuperação do seu organismo.
          </p>
          <button type="button" class="btn btn-gold" id="btn-go-start">Ir para Vigília</button>
        </section>
      `;
      bind(container.querySelector('#btn-go-start'), 'click', () => onNavigate('dashboard'));
      return;
    }

    const evalM = evaluateMilestones(metrics.elapsedMs);
    const overallPct = Math.round((evalM.completedCount / evalM.totalCount) * 100);

    const itemsHtml = evalM.items
      .map((m) => {
        const isNext = evalM.next && evalM.next.id === m.id;
        const itemClass = m.completed
          ? 'milestone-item completed'
          : isNext
            ? 'milestone-item active-next'
            : 'milestone-item';
        const badgeClass = m.completed ? 'milestone-badge done' : 'milestone-badge';
        const fillClass = m.completed ? 'progress-fill done' : 'progress-fill';

        return `
          <article class="${itemClass}">
            <div class="milestone-head">
              <span class="milestone-name">${m.completed ? '✓ ' : ''}${escapeHtml(m.title)}</span>
              <span class="${badgeClass}">${escapeHtml(m.label)} · ${Math.floor(m.progress)}%</span>
            </div>
            <div class="progress-track">
              <div class="${fillClass}" style="width: ${m.progress.toFixed(1)}%"></div>
            </div>
            <p class="milestone-desc">${escapeHtml(m.description)}</p>
            <div class="milestone-footer">
              <span>${m.completed ? 'Marco consolidado' : isNext ? 'Em progresso agora' : 'Horizonte futuro'}</span>
              <span>${escapeHtml(formatRemaining(m.remainingMs))}</span>
            </div>
          </article>
        `;
      })
      .join('');

    container.innerHTML = `
      <section class="gothic-card">
        <div class="section-title">
          <span>🫀 Linha do Tempo Biológica</span>
          <span class="milestone-badge ${evalM.completedCount === evalM.totalCount ? 'done' : ''}">
            ${evalM.completedCount}/${evalM.totalCount} (${overallPct}%)
          </span>
        </div>
        <p class="section-subtitle">
          Cada marco abaixo reflete respostas fisiológicas documentadas da retirada da nicotina e do monóxido de carbono.
        </p>
        <div class="milestone-list">
          ${itemsHtml}
        </div>
      </section>
    `;

    refreshTimer = setInterval(render, 15000);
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
