/**
 * audio.js — Sintetizador procedural leve em Web Audio API.
 * Projetado para funcionar sem arquivos MP3/WAV externos e sem travar no iOS/Android:
 * o AudioContext só é criado/retomado dentro de uma interação direta do usuário.
 */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) {
      this.unlock();
    }
    return this.muted;
  }

  _playTone(freq, duration, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPaddle() {
    this._playTone(170, 0.14, 'triangle', 0.09, 95);
    this._playTone(320, 0.09, 'sine', 0.04, 190, 0.03);
  }

  playCollectWildlife() {
    this._playTone(523.25, 0.14, 'sine', 0.1, 659.25, 0);
    this._playTone(783.99, 0.22, 'sine', 0.09, 880, 0.08);
  }

  playCollectMemory() {
    this._playTone(440, 0.16, 'triangle', 0.1, null, 0);
    this._playTone(554.37, 0.16, 'triangle', 0.1, null, 0.09);
    this._playTone(659.25, 0.26, 'sine', 0.11, null, 0.18);
  }

  playHit() {
    this._playTone(135, 0.22, 'sawtooth', 0.11, 52, 0);
    this._playTone(90, 0.18, 'square', 0.06, 45, 0.03);
  }

  playVictory() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this._playTone(n, 0.28, 'triangle', 0.11, null, idx * 0.11);
    });
  }

  playGameOver() {
    this._playTone(260, 0.25, 'triangle', 0.1, 190, 0);
    this._playTone(185, 0.38, 'sine', 0.1, 110, 0.2);
  }

  destroy() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
