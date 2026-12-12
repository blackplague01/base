import {
  store,
  formatCurrencyBRL,
  formatLifeRecovered,
  escapeHtml
} from './store.js';
import { evaluateMilestones, formatRemaining } from './milestones.js';

function pad2(num) {
  return String(Math.max(0, Math.floor(num))).padStart(2, '0');
}

function toLocalDateTimeInputValue(date = new Date()) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function createDashboardView(container, { onOpenCraving, onNavigate, onToast }) {
  let tickTimer = null;
  const cleanups = [];

  function bind(el, event, handler) {
    if (!el) return;
    el.addEventListener(event, handler);
    cleanups.push(() => el.removeEventListener(event, handler));
  }

  function clearBindings() {
    if (tickTimer !== null) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    while (cleanups.length > 0) {
      const fn = cleanups.pop();
      fn();
    }
  }

  function renderOnboarding(state) {
    const cfg = state.config;
    container.innerHTML = `
      <section class="gothic-card">
        <div class="section-title">
          <span>🕯️ Selar o Corte Seco</span>
        </div>
        <p class="section-subtitle">
          Defina o marco zero do seu corte seco. A partir deste instante, cada segundo limpo, cigarro evitado e recuperação biológica será rastreado offline no seu dispositivo.
        </p>

        <form id="onboarding-form" class="form-grid">
          <div class="form-grid two-col">
            <div class="field">
              <label for="ob-datetime">Momento do último cigarro</label>
              <input id="ob-datetime" type="datetime-local" class="input" value="${toLocalDateTimeInputValue()}" required>
            </div>
            <div class="field">
              <label for="ob-cigs-day">Cigarros por dia (média anterior)</label>
              <input id="ob-cigs-day" type="number" min="1" max="120" class="input" value="${cfg.cigsPerDay}" required>
            </div>
          </div>

          <div class="form-grid two-col">
            <div class="field">
              <label for="ob-pack-price">Preço do maço (R$)</label>
              <input id="ob-pack-price" type="number" step="0.5" min="1" max="500" class="input" value="${cfg.packPrice.toFixed(2)}" required>
            </div>
            <div class="field">
              <label for="ob-cigs-pack">Cigarros por maço</label>
              <input id="ob-cigs-pack" type="number" min="1" max="100" class="input" value="${cfg.cigsPerPack}" required>
            </div>
          </div>

          <div class="field">
            <label for="ob-anchor">Sua âncora mental (aparece nas crises)</label>
            <textarea id="ob-anchor" class="textarea" maxlength="280">${escapeHtml(cfg.anchorReason)}</textarea>
          </div>

          <div class="btn-row">
            <button type="button" id="btn-quit-now" class="btn btn-gold">
              Zerar Agora (Neste Instante)
            </button>
            <button type="submit" class="btn btn-outline">
              Iniciar com Data/Hora Acima
            </button>
          </div>
        </form>
      </section>
    `;

    const form = container.querySelector('#onboarding-form');
    const btnNow = container.querySelector('#btn-quit-now');

    function submitWithTimestamp(customTs) {
      const cigsPerDay = Number(container.querySelector('#ob-cigs-day').value);
      const packPrice = Number(container.querySelector('#ob-pack-price').value);
      const cigsPerPack = Number(container.querySelector('#ob-cigs-pack').value);
      const anchorReason = container.querySelector('#ob-anchor').value;

      store.startQuit({
        quitTimestamp: customTs,
        cigsPerDay,
        packPrice,
        cigsPerPack,
        anchorReason
      });
      onToast('Pacto de corte seco selado. O cronômetro está vivo.');
    }

    bind(btnNow, 'click', () => {
      submitWithTimestamp(Date.now());
    });

    bind(form, 'submit', (e) => {
      e.preventDefault();
      const dtVal = container.querySelector('#ob-datetime').value;
      const parsed = dtVal ? new Date(dtVal).getTime() : Date.now();
      const safeTs = Number.isFinite(parsed) ? Math.min(parsed, Date.now()) : Date.now();
      submitWithTimestamp(safeTs);
    });
  }

  function renderActiveDashboard(state) {
    container.innerHTML = `
      <section class="gothic-card hero-clock-card">
        <div class="hero-eyebrow">Tempo Limpo · Corte Seco</div>

        <div class="clock-grid" aria-live="off">
          <div class="clock-unit">
            <span class="clock-value" id="clk-days">00</span>
            <span class="clock-label">Dias</span>
          </div>
          <div class="clock-unit">
            <span class="clock-value" id="clk-hours">00</span>
            <span class="clock-label">Horas</span>
          </div>
          <div class="clock-unit">
            <span class="clock-value" id="clk-mins">00</span>
            <span class="clock-label">Min</span>
          </div>
          <div class="clock-unit">
            <span class="clock-value" id="clk-secs">00</span>
            <span class="clock-label">Seg</span>
          </div>
        </div>

        <blockquote class="anchor-quote" id="dash-anchor">
          “${escapeHtml(state.config.anchorReason)}”
        </blockquote>

        <button type="button" class="btn-sos-hero" id="btn-sos-hero">
          <span class="pulse-dot"></span>
          ESTOU COM FISSURA · ATIVAR PROTOCOLO
        </button>
      </section>

      <section class="stats-grid">
        <article class="stat-card">
          <span class="stat-label">Cigarros Evitados</span>
          <span class="stat-value" id="stat-cigs">0</span>
          <span class="stat-meta" id="stat-cigs-rate">${state.config.cigsPerDay}/dia evitados</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Economizado</span>
          <span class="stat-value emerald" id="stat-money">R$ 0,00</span>
          <span class="stat-meta">Maço ${formatCurrencyBRL(state.config.packPrice)}</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Ondas Vencidas</span>
          <span class="stat-value" id="stat-cravings">${state.cravingsWon}</span>
          <span class="stat-meta" id="stat-resistance">Resistência: 100%</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Vida Recuperada</span>
          <span class="stat-value emerald" id="stat-life">0 min</span>
          <span class="stat-meta">~11 min / cigarro</span>
        </article>
      </section>

      <section class="gothic-card">
        <div class="section-title">
          <span>🫀 Próximo Marco Biológico</span>
          <button type="button" class="btn btn-outline" id="btn-see-milestones" style="padding: 5px 10px; font-size: 0.74rem;">
            Ver Todos
          </button>
        </div>
        <div class="milestone-highlight" id="next-milestone-box"></div>
      </section>

      <section class="gothic-card">
        <div class="section-title">
          <span>🕯️ Registro Rápido de Gatilho</span>
          <button type="button" class="btn btn-outline" id="btn-see-triggers" style="padding: 5px 10px; font-size: 0.74rem;">
            Abrir Diário
          </button>
        </div>
        <p class="section-subtitle" id="dash-trigger-summary"></p>
      </section>
    `;

    bind(container.querySelector('#btn-sos-hero'), 'click', () => onOpenCraving());
    bind(container.querySelector('#btn-see-milestones'), 'click', () => onNavigate('milestones'));
    bind(container.querySelector('#btn-see-triggers'), 'click', () => onNavigate('triggers'));

    updateLiveNumbers();
    tickTimer = setInterval(updateLiveNumbers, 1000);
  }

  function updateLiveNumbers() {
    const metrics = store.getMetrics(Date.now());
    if (!metrics.started) return;

    const elDays = container.querySelector('#clk-days');
    if (!elDays) return;

    elDays.textContent = String(metrics.days).padStart(2, '0');
    container.querySelector('#clk-hours').textContent = pad2(metrics.hours);
    container.querySelector('#clk-mins').textContent = pad2(metrics.minutes);
    container.querySelector('#clk-secs').textContent = pad2(metrics.seconds);

    container.querySelector('#stat-cigs').textContent = metrics.cigsAvoided.toLocaleString('pt-BR');
    container.querySelector('#stat-money').textContent = formatCurrencyBRL(metrics.moneySaved);
    container.querySelector('#stat-cravings').textContent = String(metrics.cravingsWon);
    container.querySelector('#stat-resistance').textContent = `Resistência: ${metrics.resistanceRate}%`;
    container.querySelector('#stat-life').textContent = formatLifeRecovered(metrics.lifeMinutesSaved);

    const evalM = evaluateMilestones(metrics.elapsedMs);
    const box = container.querySelector('#next-milestone-box');
    if (evalM.next) {
      const m = evalM.next;
      box.innerHTML = `
        <div class="milestone-head">
          <span class="milestone-name">${escapeHtml(m.title)}</span>
          <span class="milestone-badge">${escapeHtml(m.label)} · ${Math.floor(m.progress)}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${m.progress.toFixed(1)}%"></div>
        </div>
        <p class="milestone-desc">${escapeHtml(m.description)}</p>
        <div class="milestone-footer">
          <span>${evalM.completedCount} de ${evalM.totalCount} marcos conquistados</span>
          <span>${escapeHtml(formatRemaining(m.remainingMs))}</span>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="milestone-head">
          <span class="milestone-name">Todos os 13 marcos biológicos conquistados</span>
          <span class="milestone-badge done">100%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill done" style="width: 100%"></div>
        </div>
        <p class="milestone-desc">Um ano completo de ruptura. Seu organismo fechou o ciclo principal de reconstrução.</p>
      `;
    }

    const state = store.getState();
    const summaryEl = container.querySelector('#dash-trigger-summary');
    if (state.triggers.length === 0) {
      summaryEl.textContent = 'Nenhum gatilho registrado ainda. Sempre que sentir vontade, use o botão de Fissura ou registre o que disparou a onda para mapear seus horários críticos.';
    } else {
      const latest = state.triggers[0];
      const dt = new Date(latest.timestamp).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      summaryEl.textContent = `Total de ${state.triggers.length} registros. Último gatilho: ${latest.category} (intensidade ${latest.intensity}/5) em ${dt}.`;
    }
  }

  function render() {
    clearBindings();
    const state = store.getState();
    if (!state.config.started) {
      renderOnboarding(state);
    } else {
      renderActiveDashboard(state);
    }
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
