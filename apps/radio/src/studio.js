/**
 * AETHELGARD ENGINE v12.0 - "THE ABYSSAL SYNTH" (OTIMIZADO)
 * Composição evoluída: melancolia, drone e uma linha de lead mais emocional.
 * Otimizações Soberanas:
 * - Cache estático e dinâmico de curvas WaveShaper (zero GC stutter na Main Thread).
 * - Desconexão explícita de grafos de áudio via onended (prevenção absoluta de memory leaks).
 */

window.AudioSystem = {
    BPM: 48,
    ctx: null,
    masterGain: null,
    voices: {},
    isPlaying: false,
    step: 0,

    init() {
        if (this.ctx) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.8;
        this.masterGain.connect(this.ctx.destination);

        this.voices.AbyssalDrone = new DroneVoice(this.ctx, this.masterGain, "Drone");
        this.voices.DungeonLead = new LeadVoice(this.ctx, this.masterGain, "Lead");
        this.voices.RitualKick = new RitualVoice(this.ctx, this.masterGain, "Kick");
        this.voices.GhostPad = new PadVoice(this.ctx, this.masterGain, "Pad");
        this.voices.FarBell = new BellVoice(this.ctx, this.masterGain, "Bell");
    },

    startLoop() {
        this.isPlaying = true;
        this.nextTick = this.ctx.currentTime;
        const scheduler = () => {
            if (!this.isPlaying) return;
            while (this.nextTick < this.ctx.currentTime + 0.1) {
                this.playTick(this.nextTick);
                this.nextTick += (60 / this.BPM) / 2;
            }
            setTimeout(scheduler, 25);
        };
        scheduler();
    },

    playTick(t) {
        const s = this.step % 16;
        const beat = 60 / this.BPM;

        // Drone grave e sustentado como base da melancolia.
        if (s % 8 === 0) this.voices.AbyssalDrone.play(82.41, t, beat * 4.4);

        // Linha melódica em progressão lenta e emocional.
        const notes = [164.81, 0, 147.83, 0, 174.61, 0, 164.81, 0, 147.83, 0, 130.81, 0, 123.47, 0, 110.00, 0];
        if (notes[s] > 0) this.voices.DungeonLead.play(notes[s], t, beat * 1.0);

        // Pad etéreo para reforçar a atmosfera.
        if (s % 4 === 0) this.voices.GhostPad.play(110.00, t + beat * 0.1, beat * 3.2);

        // Sino distante e quase memorável.
        if (s === 0 || s === 8) this.voices.FarBell.play(196.00, t, beat * 1.6);

        // Kick mais pesado e profundo.
        if (s % 4 === 0) this.voices.RitualKick.play(55, t, 0.45);

        this.step++;
    },

    stop() { this.isPlaying = false; },
    getVoiceNames() { return Object.keys(this.voices); }
};

// --- CLASSE VOZ DE DRONE (MULTI-OSCILADOR COM CACHE E PURGE) ---
class DroneVoice {
    constructor(ctx, dest) {
        this.ctx = ctx;
        this.dest = dest;
        this.isMuted = false;
        this.settings = { wave: 'sawtooth', drive: 18, detune: 14 };
        this._currentDrive = this.settings.drive;
        this._cachedCurve = this.makeDistortionCurve(this.settings.drive);
    }

    getCurve(driveAmount) {
        if (this._currentDrive !== driveAmount || !this._cachedCurve) {
            this._currentDrive = driveAmount;
            this._cachedCurve = this.makeDistortionCurve(driveAmount);
        }
        return this._cachedCurve;
    }

    play(freq, time, dur) {
        if (this.isMuted) return;

        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const shaper = this.ctx.createWaveShaper();

        shaper.curve = this.getCurve(this.settings.drive);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(350, time);
        filter.frequency.exponentialRampToValueAtTime(90, time + dur);

        let endedCount = 0;
        const detunes = [-this.settings.detune, 0, this.settings.detune];
        detunes.forEach(d => {
            const o = this.ctx.createOscillator();
            o.type = this.settings.wave;
            o.frequency.setValueAtTime(freq, time);
            o.detune.setValueAtTime(d, time);
            o.connect(shaper);
            o.onended = () => {
                try { o.disconnect(); } catch (e) {}
                endedCount++;
                if (endedCount === detunes.length) {
                    try {
                        shaper.disconnect();
                        filter.disconnect();
                        gain.disconnect();
                    } catch (e) {}
                }
            };
            o.start(time);
            o.stop(time + dur);
        });

        shaper.connect(filter);
        filter.connect(gain);
        gain.connect(this.dest);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.16, time + dur * 0.2);
        gain.gain.linearRampToValueAtTime(0, time + dur);
    }

    makeDistortionCurve(amount) {
        const k = amount;
        const n_samples = 44100;
        const curve = new Float32Array(n_samples);
        for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1;
            curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
        }
        return curve;
    }
}

// --- CLASSE VOZ DE LEAD (SQUARE COM PURGE) ---
class LeadVoice {
    constructor(ctx, dest) {
        this.ctx = ctx;
        this.dest = dest;
        this.isMuted = false;
        this.settings = { wave: 'square', detune: 0 };
    }

    play(freq, time, dur) {
        if (this.isMuted) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        o.type = this.settings.wave;
        o.frequency.setValueAtTime(freq, time);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, time);
        filter.Q.value = 0.8;

        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(0.08, time + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);

        o.connect(filter);
        filter.connect(g);
        g.connect(this.dest);

        o.onended = () => {
            try {
                o.disconnect();
                filter.disconnect();
                g.disconnect();
            } catch (e) {}
        };

        o.start(time);
        o.stop(time + dur);
    }
}

// --- CLASSE VOZ RITUAL (IMPACTO COM PURGE) ---
class RitualVoice {
    constructor(ctx, dest) {
        this.ctx = ctx;
        this.dest = dest;
        this.isMuted = false;
    }

    play(freq, time, dur) {
        if (this.isMuted) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        o.frequency.setValueAtTime(freq, time);
        o.frequency.exponentialRampToValueAtTime(0.01, time + dur);
        g.gain.setValueAtTime(0.55, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);

        o.connect(g);
        g.connect(this.dest);

        o.onended = () => {
            try {
                o.disconnect();
                g.disconnect();
            } catch (e) {}
        };

        o.start(time);
        o.stop(time + dur);
    }
}

// --- CLASSE PAD ETERNO (COM PURGE) ---
class PadVoice {
    constructor(ctx, dest) {
        this.ctx = ctx;
        this.dest = dest;
        this.isMuted = false;
    }

    play(freq, time, dur) {
        if (this.isMuted) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        o.type = 'sine';
        o.frequency.setValueAtTime(freq, time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, time);

        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(0.04, time + 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);

        o.connect(filter);
        filter.connect(g);
        g.connect(this.dest);

        o.onended = () => {
            try {
                o.disconnect();
                filter.disconnect();
                g.disconnect();
            } catch (e) {}
        };

        o.start(time);
        o.stop(time + dur);
    }
}

// --- CLASSE SINO DISTANTE (COM PURGE) ---
class BellVoice {
    constructor(ctx, dest) {
        this.ctx = ctx;
        this.dest = dest;
        this.isMuted = false;
    }

    play(freq, time, dur) {
        if (this.isMuted) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, time);

        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(0.06, time + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);

        o.connect(g);
        g.connect(this.dest);

        o.onended = () => {
            try {
                o.disconnect();
                g.disconnect();
            } catch (e) {}
        };

        o.start(time);
        o.stop(time + dur);
    }
}
