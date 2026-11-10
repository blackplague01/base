/**
 * SOUND FX ENGINE · SÍNTESE DE ÁUDIO PROCEDURAL VISCERAL (WEB AUDIO API)
 * O Arquiteto do Vazio · Pureza Operacional & Efeitos Sonoros Nativos
 *
 * Não depende de arquivos externos (.mp3/.wav): sintetiza osciladores,
 * curvas exponenciais de ganho e filtros passa-faixa para simular cortes,
 * impactos na carne, transmutações no altar e acordes de ascensão.
 */

export class SoundFXEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.masterGain = null;
  }

  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.28, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn('[SoundFXEngine] Web Audio API indisponível:', e);
    }
  }

  _resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Som de Golpe / Corte (Sweep de ruído ou frequência aguda dependendo da classe)
   */
  playSlash(archetype = 'ceifador', tier = 1) {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    if (archetype === 'mago' || archetype === 'dr_peste') {
      // Projétil Arcano / Mágico: Ressonância com pitch descendente místico
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(740, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.22);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.23);
      return;
    }

    if (archetype === 'cavaleiro_negro') {
      // Cavaleiro Negro: Golpe Pesado com Sub-grave & Vento
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.35);

      gain.gain.setValueAtTime(0.48, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
      return;
    }

    // Ceifador / Profanador (Ladrão de Tumbas): Corte veloz
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = archetype === 'profanador' ? 520 : 380;
    osc.frequency.setValueAtTime(baseFreq + tier * 50, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.16);

    gain.gain.setValueAtTime(0.38, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  /**
   * Impacto Visceral na Carne / Dano no Monstro
   */
  playHitImpact(isCrit = false) {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 220 : 130, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);

    gain.gain.setValueAtTime(isCrit ? 0.6 : 0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  /**
   * Morte Cadavérica do Monstro (Crunch de ossos)
   */
  playMonsterDeath() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(25, t + 0.28);

    gain.gain.setValueAtTime(0.42, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.29);
  }

  /**
   * Transmutação no Altar Torus 4x4 (Zumbido rúnico harmônico)
   */
  playAltarTransmute() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [216, 432, 648].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.75, t + 0.65);

      const vol = 0.22 / (idx + 1);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.66);
    });
  }

  /**
   * Coleta de Cadáver (Clique rúnico sutil)
   */
  playPickup() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.08);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  /**
   * Dano sofrido pelo Jogador
   */
  playPlayerHurt() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.18);

    gain.gain.setValueAtTime(0.38, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  /**
   * Fanfarra Cerimonial de Ascensão Heroica (Tríade Mística)
   */
  playAscensionPortal() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      const startT = t + idx * 0.14;
      osc.frequency.setValueAtTime(freq, startT);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.setValueAtTime(0.35, startT);
      gain.gain.exponentialRampToValueAtTime(0.001, startT + 0.85);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startT);
      osc.stop(startT + 0.86);
    });
  }

  /**
   * Raio Arcano Miasmático (Doutor da Peste)
   * Sintetiza estalo elétrico zunindo com harmônicos esmeralda/violeta
   */
  playArcaneLightning() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.16);

    // Modulador FM para crepitação elétrica
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    mod.frequency.setValueAtTime(65, t);
    modGain.gain.setValueAtTime(450, t);
    mod.connect(osc.frequency);
    mod.start(t);
    mod.stop(t + 0.16);

    gain.gain.setValueAtTime(0.42, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  /**
   * Rodopio Whirlwind 360° (Cavaleiro Negro)
   * Vórtice pesado e cortante de ar e ferro abissal
   */
  playWhirlwind() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(80, t + 0.22);
    osc.frequency.linearRampToValueAtTime(35, t + 0.38);

    gain.gain.setValueAtTime(0.48, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.39);
  }

  /**
   * Dash Evasivo estilo Hades (Saqueador / Profanador)
   * Whoosh sibilante ultra veloz com corte de ar
   */
  playDash() {
    if (!this.enabled) return;
    this._resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.14);

    gain.gain.setValueAtTime(0.40, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  setVolume(vol) {
    if (!this.ctx) this.init();
    if (this.masterGain && this.ctx) {
      const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
      this.masterGain.gain.setValueAtTime(clamped * 0.45, this.ctx.currentTime);
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}
