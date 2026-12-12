const STORAGE_KEY = 'cinza_zero_state_v1';

export const DEFAULT_TRIGGERS = [
  'Café',
  'Estresse',
  'Código / Trabalho',
  'Pós-refeição',
  'Ansiedade',
  'Tédio',
  'Madrugada / Insônia',
  'Social / Álcool',
  'Raiva / Frustração',
  'Hábito automático'
];

export const RAVEN_DIRECTIVES = [
  'A fissura é só um pico químico de 3 a 5 minutos. Ela não dá ordens; ela só faz barulho.',
  'Você não precisa lutar contra o resto da vida agora — só precisa atravessar os próximos 180 segundos.',
  'Um cigarro nunca acalma o estresse: ele só reinicia a dívida de abstinência para a próxima hora.',
  'Beba água gelada, solte os ombros e alongue a expiração. O nervo vago derruba o pulso em menos de um minuto.',
  'A nicotina sai do sangue em 72 horas. Depois disso, quem insiste é apenas a memória do hábito — e hábitos morrem de inanição.',
  'Marcus, você forja mundos inteiros linha por linha. Não entregue o comando do seu corpo a um tubo de cinzas.',
  'Mude de ambiente agora: levante, lave o rosto ou troque de cômodo. Quebre o circuito espacial do gatilho.'
];

function createDefaultState() {
  return {
    version: 1,
    config: {
      started: false,
      quitTimestamp: null,
      cigsPerDay: 20,
      packPrice: 12.0,
      cigsPerPack: 20,
      anchorReason: 'Retomar o domínio absoluto do meu corpo, fôlego e foco.',
      soundEnabled: true
    },
    cravingsWon: 0,
    triggers: [],
    attempts: []
  };
}

function sanitizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  const cfg = raw.config && typeof raw.config === 'object' ? raw.config : {};
  const quitTs = typeof cfg.quitTimestamp === 'number' && Number.isFinite(cfg.quitTimestamp)
    ? cfg.quitTimestamp
    : null;

  return {
    version: 1,
    config: {
      started: Boolean(cfg.started && quitTs !== null),
      quitTimestamp: quitTs,
      cigsPerDay: Math.max(1, Math.min(120, Number(cfg.cigsPerDay) || 20)),
      packPrice: Math.max(0.5, Math.min(500, Number(cfg.packPrice) || 12)),
      cigsPerPack: Math.max(1, Math.min(100, Number(cfg.cigsPerPack) || 20)),
      anchorReason: typeof cfg.anchorReason === 'string' && cfg.anchorReason.trim()
        ? cfg.anchorReason.trim().slice(0, 280)
        : base.config.anchorReason,
      soundEnabled: cfg.soundEnabled !== false
    },
    cravingsWon: Math.max(0, Math.floor(Number(raw.cravingsWon) || 0)),
    triggers: Array.isArray(raw.triggers)
      ? raw.triggers
          .filter((item) => item && typeof item === 'object' && item.id)
          .slice(0, 1000)
      : [],
    attempts: Array.isArray(raw.attempts)
      ? raw.attempts
          .filter((item) => item && typeof item === 'object' && item.startedAt)
          .slice(0, 200)
      : []
  };
}

class CinzaStore extends EventTarget {
  constructor() {
    super();
    this._state = this._load();
  }

  _load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return createDefaultState();
      return sanitizeState(JSON.parse(saved));
    } catch {
      return createDefaultState();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._state));
    } catch {
      // Storage indisponível em modo restrito; mantém em memória
    }
    this.dispatchEvent(new CustomEvent('change', { detail: this.getState() }));
  }

  getState() {
    return structuredClone(this._state);
  }

  startQuit({ quitTimestamp, cigsPerDay, packPrice, cigsPerPack, anchorReason }) {
    const ts = typeof quitTimestamp === 'number' && Number.isFinite(quitTimestamp)
      ? quitTimestamp
      : Date.now();

    this._state.config = {
      ...this._state.config,
      started: true,
      quitTimestamp: ts,
      cigsPerDay: Math.max(1, Math.min(120, Number(cigsPerDay) || 20)),
      packPrice: Math.max(0.5, Math.min(500, Number(packPrice) || 12)),
      cigsPerPack: Math.max(1, Math.min(100, Number(cigsPerPack) || 20)),
      anchorReason: (anchorReason || '').trim() || this._state.config.anchorReason
    };
    this._save();
  }

  updateConfig(partial) {
    this._state.config = sanitizeState({
      ...this._state,
      config: { ...this._state.config, ...partial }
    }).config;
    this._save();
  }

  recordCravingVictory() {
    this._state.cravingsWon += 1;
    this._save();
  }

  addTrigger({ category, intensity, outcome, note, timestamp }) {
    const entry = {
      id: `trg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: typeof timestamp === 'number' ? timestamp : Date.now(),
      category: (category || 'Hábito automático').trim().slice(0, 60),
      intensity: Math.max(1, Math.min(5, Math.round(Number(intensity) || 3))),
      outcome: ['vencida', 'quase', 'recaida'].includes(outcome) ? outcome : 'vencida',
      note: (note || '').trim().slice(0, 320)
    };

    this._state.triggers.unshift(entry);
    if (entry.outcome === 'vencida') {
      this._state.cravingsWon += 1;
    }
    this._save();
    return entry;
  }

  removeTrigger(id) {
    const before = this._state.triggers.length;
    this._state.triggers = this._state.triggers.filter((t) => t.id !== id);
    if (this._state.triggers.length !== before) {
      this._save();
    }
  }

  recordRelapse(note = '') {
    const now = Date.now();
    if (this._state.config.started && this._state.config.quitTimestamp) {
      const durationMs = Math.max(0, now - this._state.config.quitTimestamp);
      this._state.attempts.unshift({
        startedAt: this._state.config.quitTimestamp,
        endedAt: now,
        durationMs,
        note: (note || '').trim().slice(0, 240)
      });
    }
    this._state.config.quitTimestamp = now;
    this._state.config.started = true;
    this._save();
  }

  exportJSON() {
    return JSON.stringify(this._state, null, 2);
  }

  importJSON(jsonText) {
    const parsed = JSON.parse(jsonText);
    this._state = sanitizeState(parsed);
    this._save();
  }

  resetAll() {
    this._state = createDefaultState();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage indisponível
    }
    this.dispatchEvent(new CustomEvent('change', { detail: this.getState() }));
  }

  getMetrics(now = Date.now()) {
    const { config, triggers, cravingsWon } = this._state;
    if (!config.started || !config.quitTimestamp) {
      return {
        started: false,
        elapsedMs: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        cigsAvoided: 0,
        moneySaved: 0,
        lifeMinutesSaved: 0,
        cravingsWon,
        resistanceRate: 100
      };
    }

    const elapsedMs = Math.max(0, now - config.quitTimestamp);
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const elapsedDays = elapsedMs / 86400000;
    const cigsAvoidedExact = elapsedDays * config.cigsPerDay;
    const cigsAvoided = Math.floor(cigsAvoidedExact);
    const pricePerCig = config.packPrice / config.cigsPerPack;
    const moneySaved = cigsAvoidedExact * pricePerCig;
    const lifeMinutesSaved = Math.floor(cigsAvoidedExact * 11);

    const totalLogged = triggers.length;
    const nonRelapse = triggers.filter((t) => t.outcome !== 'recaida').length;
    const resistanceRate = totalLogged > 0 ? Math.round((nonRelapse / totalLogged) * 100) : 100;

    return {
      started: true,
      elapsedMs,
      days,
      hours,
      minutes,
      seconds,
      cigsAvoided,
      moneySaved,
      lifeMinutesSaved,
      cravingsWon,
      resistanceRate
    };
  }
}

export const store = new CinzaStore();

export function formatCurrencyBRL(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value) || 0);
}

export function formatLifeRecovered(totalMinutes) {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  if (hours < 24) return `${hours}h ${totalMinutes % 60}m`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}d ${remHours}h`;
}

export function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
