import { store, RAVEN_DIRECTIVES, escapeHtml } from './store.js';

const BREATH_MODES = {
  calm: {
    id: 'calm',
    name: 'Calmante 4-2-6',
    phases: [
      { key: 'inhale', label: 'Inspire', duration: 4, fromScale: 0.72, toScale: 1.52, freq: 220 },
      { key: 'hold', label: 'Segure', duration: 2, fromScale: 1.52, toScale: 1.52, freq: 261.6 },
      { key: 'exhale', label: 'Expire Lento', duration: 6, fromScale: 1.52, toScale: 0.72, freq: 174.6 }
    ]
  },
  box: {
    id: 'box',
    name: 'Quadrada 4-4-4-4',
    phases: [
      { key: 'inhale', label: 'Inspire', duration: 4, fromScale: 0.72, toScale: 1.52, freq: 220 },
      { key: 'hold', label: 'Segure', duration: 4, fromScale: 1.52, toScale: 1.52, freq: 261.6 },
      { key: 'exhale', label: 'Expire', duration: 4, fromScale: 1.52, toScale: 0.72, freq: 174.6 },
      { key: 'hold', label: 'Vazio', duration: 4, fromScale: 0.72, toScale: 0.72, freq: 146.8 }
    ]
  }
};

function formatMMSS(totalSec) {
  const safe = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createCravingEngine(overlayEl, { onCompleteAndLog, onToast }) {
  let isOpen = false;
  let rafId = null;
  let audioCtx = null;
  let cleanups = [];

  let durationSec = 180;
  let modeKey = 'calm';
  let startedAt = 0;
  let lastPhaseIndex = -1;
  let directiveIndex = 0;
  let completedAlerted = false;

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

  function playTone(freq) {
    const state = store.getState();
    if (!state.config.soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        audioCtx = new AudioCtor();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } catch {
      // Sem áudio disponível no dispositivo
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  }

  function loop(nowMs) {
    if (!isOpen) return;

    const elapsedSec = (nowMs - startedAt) / 1000;
    const remainingSec = Math.max(0, durationSec - elapsedSec);

    const countdownEl = overlayEl.querySelector('#craving-countdown');
    const progressEl = overlayEl.querySelector('#craving-progress');
    if (countdownEl) {
      countdownEl.textContent = remainingSec > 0 ? formatMMSS(remainingSec) : '00:00 · ONDA SUPERADA';
    }
    if (progressEl) {
      const pct = Math.min(100, (elapsedSec / durationSec) * 100);
      progressEl.style.width = `${pct.toFixed(1)}%`;
      if (pct >= 100) progressEl.classList.add('done');
    }

    if (remainingSec <= 0 && !completedAlerted) {
      completedAlerted = true;
      playTone(329.6);
    }

    const mode = BREATH_MODES[modeKey];
    const totalCycle = mode.phases.reduce((acc, p) => acc + p.duration, 0);
    const cyclePos = elapsedSec % totalCycle;

    let acc = 0;
    let activeIndex = 0;
    let phaseElapsed = 0;
    for (let i = 0; i < mode.phases.length; i += 1) {
      const p = mode.phases[i];
      if (cyclePos < acc + p.duration) {
        activeIndex = i;
        phaseElapsed = cyclePos - acc;
        break;
      }
      acc += p.duration;
    }

    const phase = mode.phases[activeIndex];
    const frac = Math.min(1, Math.max(0, phaseElapsed / phase.duration));
    const scale = phase.fromScale + (phase.toScale - phase.fromScale) * frac;
    const phaseRemain = Math.max(1, Math.ceil(phase.duration - phaseElapsed));

    const auraEl = overlayEl.querySelector('#breath-aura');
    const labelEl = overlayEl.querySelector('#breath-phase-label');
    const secEl = overlayEl.querySelector('#breath-phase-sec');

    if (auraEl) {
      auraEl.style.transform = `scale(${scale.toFixed(3)})`;
      if (activeIndex !== lastPhaseIndex) {
        auraEl.classList.remove('phase-inhale', 'phase-hold', 'phase-exhale');
        auraEl.classList.add(`phase-${phase.key}`);
        if (lastPhaseIndex !== -1) {
          playTone(phase.freq);
        }
        lastPhaseIndex = activeIndex;
      }
    }
    if (labelEl) labelEl.textContent = phase.label;
    if (secEl) secEl.textContent = `${phaseRemain}s`;

    rafId = requestAnimationFrame(loop);
  }

  function renderPanel() {
    clearBindings();
    const state = store.getState();
    const directive = RAVEN_DIRECTIVES[directiveIndex % RAVEN_DIRECTIVES.length];

    overlayEl.innerHTML = `
      <div class="craving-panel">
        <div class="craving-header">
          <div>
            <div class="craving-title">PROTOCOLO DE FISSURA</div>
            <div class="brand-sub">ATRAVESSE A ONDA SEM CEDER</div>
          </div>
          <button type="button" class="btn-close-modal" id="btn-craving-close" aria-label="Fechar">×</button>
        </div>

        <div class="craving-controls-bar">
          <div class="chip-group" role="group" aria-label="Duração da onda">
            <button type="button" class="chip ${durationSec === 180 ? 'selected' : ''}" data-dur="180">3 min</button>
            <button type="button" class="chip ${durationSec === 240 ? 'selected' : ''}" data-dur="240">4 min</button>
            <button type="button" class="chip ${durationSec === 300 ? 'selected' : ''}" data-dur="300">5 min</button>
          </div>
          <div class="chip-group" role="group" aria-label="Ritmo respiratório">
            <button type="button" class="chip ${modeKey === 'calm' ? 'selected' : ''}" data-mode="calm">4-2-6</button>
            <button type="button" class="chip ${modeKey === 'box' ? 'selected' : ''}" data-mode="box">4-4-4-4</button>
            <button type="button" class="chip ${state.config.soundEnabled ? 'selected' : ''}" id="btn-toggle-sound">
              ${state.config.soundEnabled ? '🔊 Som' : '🔇 Mudo'}
            </button>
          </div>
        </div>

        <div class="breath-stage">
          <div class="breath-ring-wrap">
            <div class="breath-aura phase-inhale" id="breath-aura"></div>
            <div class="breath-center">
              <div class="breath-phase-label" id="breath-phase-label">Inspire</div>
              <div class="breath-phase-sec" id="breath-phase-sec">4s</div>
            </div>
          </div>

          <div class="craving-countdown" id="craving-countdown">${formatMMSS(durationSec)}</div>
          <div class="progress-track">
            <div class="progress-fill" id="craving-progress" style="width: 0%"></div>
          </div>
        </div>

        <div class="raven-directive">
          <div style="font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--gold); margin-bottom: 5px;">
            Âncora da Raven
          </div>
          <p id="raven-directive-text">${escapeHtml(directive)}</p>
          <p style="margin-top: 8px; font-size: 0.82rem; color: var(--text-secondary);">
            <strong>Seu Pacto:</strong> “${escapeHtml(state.config.anchorReason)}”
          </p>
          <button type="button" class="btn btn-outline" id="btn-next-directive" style="margin-top: 10px; padding: 6px 10px; font-size: 0.76rem;">
            Outra Âncora
          </button>
        </div>

        <div class="checklist">
          <label class="check-item">
            <input type="checkbox" class="chk-action">
            <span>Beber um copo cheio de água gelada devagar</span>
          </label>
          <label class="check-item">
            <input type="checkbox" class="chk-action">
            <span>Soltar a mandíbula, baixar os ombros e descruzar os braços</span>
          </label>
          <label class="check-item">
            <input type="checkbox" class="chk-action">
            <span>Mudar de cômodo ou afastar-se fisicamente do gatilho agora</span>
          </label>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-emerald" id="btn-craving-won" style="flex: 1;">
            ✓ Onda Vencida
          </button>
          <button type="button" class="btn btn-gold" id="btn-craving-won-log" style="flex: 1;">
            ✓ Venci + Registrar Gatilho
          </button>
        </div>
      </div>
    `;

    bind(overlayEl.querySelector('#btn-craving-close'), 'click', close);

    overlayEl.querySelectorAll('[data-dur]').forEach((btn) => {
      bind(btn, 'click', () => {
        durationSec = Number(btn.dataset.dur) || 180;
        startedAt = performance.now();
        lastPhaseIndex = -1;
        completedAlerted = false;
        renderPanel();
      });
    });

    overlayEl.querySelectorAll('[data-mode]').forEach((btn) => {
      bind(btn, 'click', () => {
        modeKey = btn.dataset.mode === 'box' ? 'box' : 'calm';
        startedAt = performance.now();
        lastPhaseIndex = -1;
        renderPanel();
      });
    });

    bind(overlayEl.querySelector('#btn-toggle-sound'), 'click', () => {
      const curr = store.getState().config.soundEnabled;
      store.updateConfig({ soundEnabled: !curr });
      renderPanel();
    });

    bind(overlayEl.querySelector('#btn-next-directive'), 'click', () => {
      directiveIndex = (directiveIndex + 1) % RAVEN_DIRECTIVES.length;
      const el = overlayEl.querySelector('#raven-directive-text');
      if (el) el.textContent = RAVEN_DIRECTIVES[directiveIndex];
    });

    overlayEl.querySelectorAll('.chk-action').forEach((chk) => {
      bind(chk, 'change', () => {
        chk.closest('.check-item')?.classList.toggle('checked', chk.checked);
      });
    });

    bind(overlayEl.querySelector('#btn-craving-won'), 'click', () => {
      store.recordCravingVictory();
      onToast('Mais uma onda derrotada. O controle segue com você.');
      close();
    });

    bind(overlayEl.querySelector('#btn-craving-won-log'), 'click', () => {
      close();
      onCompleteAndLog();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    bind(document, 'keydown', onKeyDown);
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    durationSec = 180;
    startedAt = performance.now();
    lastPhaseIndex = -1;
    completedAlerted = false;
    directiveIndex = Math.floor(Math.random() * RAVEN_DIRECTIVES.length);

    overlayEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderPanel();
    rafId = requestAnimationFrame(loop);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    stopLoop();
    clearBindings();
    overlayEl.classList.add('hidden');
    overlayEl.innerHTML = '';
    document.body.style.overflow = '';
  }

  return {
    open,
    close,
    destroy: close
  };
}
