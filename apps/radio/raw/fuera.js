/**
 * VOID RADIO v11.0 - "THE UNFORGIVEN" EDITION
 * ----------------------------------------------------------------
 * Composição: Baseada na partitura original (Hetfield, Ulrich, Hammett)
 * Estilo: Acoustic Doom / Industrial Metal
 */

class VoidDrone {
    constructor(ctx, destination, name) {
        this.ctx = ctx; this.dest = destination; this.name = name; this.isMuted = false;
        this.settings = { wave: 'sawtooth', detune: 12, drive: 15, drift: 1.5 };
    }
    getSaturation(amount) {
        const k = amount, n = 44100, curve = new Float32Array(n);
        for (let i = 0; i < n; ++i) {
            const x = (i * 2) / n - 1;
            curve[i] = (3 + k) * x * 20 * (Math.PI / 180) / (Math.PI + k * Math.abs(x));
        }
        return curve;
    }
    play(freq, time, dur, vol = 0.1) {
        if (this.isMuted || !freq) return;
        const oscs = [this.ctx.createOscillator(), this.ctx.createOscillator()];
        const gain = this.ctx.createGain();
        const shaper = this.ctx.createWaveShaper();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.setValueAtTime(600, time);
        shaper.curve = this.getSaturation(this.settings.drive);
        oscs.forEach((o, i) => {
            o.type = this.settings.wave;
            o.frequency.setValueAtTime(freq, time);
            o.detune.setValueAtTime((i - 0.5) * this.settings.detune, time);
            o.connect(shaper); o.start(time); o.stop(time + dur);
        });
        shaper.connect(filter); filter.connect(gain); gain.connect(this.dest);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(vol, time + dur * 0.5);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    }
}

class VoidInstrument {
    constructor(ctx, destination, name) {
        this.ctx = ctx; this.dest = destination; this.name = name; this.isMuted = false;
        this.settings = { wave: 'triangle', detune: 0, drive: 2 };
    }
    play(freq, time, dur, vol = 0.2) {
        if (this.isMuted || !freq || isNaN(freq)) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();
        o.type = this.settings.wave;
        o.frequency.setValueAtTime(freq, time);
        f.type = 'lowpass'; f.frequency.setValueAtTime(1200, time);
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(vol, time + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);
        o.connect(f); f.connect(g); g.connect(this.dest);
        o.start(time); o.stop(time + dur);
    }
}

class VoidRitual {
    constructor(ctx, destination, name) {
        this.ctx = ctx; this.dest = destination; this.name = name; this.isMuted = false;
    }
    play(freq, time, dur, vol = 0.5) {
        if (this.isMuted) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(freq, time);
        o.frequency.exponentialRampToValueAtTime(0.01, time + dur);
        g.gain.setValueAtTime(vol, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);
        o.connect(g); g.connect(this.dest);
        o.start(time); o.stop(time + dur);
    }
}

class VoidSpace {
    constructor(ctx, dest) {
        this.input = ctx.createGain();
        const delay = ctx.createDelay();
        const feedback = ctx.createGain();
        delay.delayTime.value = 0.4; feedback.gain.value = 0.4;
        this.input.connect(delay); delay.connect(feedback); feedback.connect(delay);
        delay.connect(dest); this.input.connect(dest);
    }
}

window.AudioSystem = {
    initialized: false, BPM: 68, step: 0, voices: {}, isPlaying: false,
    N: { 
        'A2': 110.00, 'B2': 123.47, 'C3': 130.81, 'D3': 146.83, 
        'E3': 164.81, 'G3': 196.00, 'A3': 220.00, 'G#2': 103.83, 'E2': 82.41
    },

    init() {
        if (this.initialized) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.fx = new VoidSpace(this.ctx, this.masterGain);
        this.voices.MourningDrone = new VoidDrone(this.ctx, this.masterGain, "MourningDrone");
        this.voices.AcousticGuitar = new VoidInstrument(this.ctx, this.fx.input, "AcousticGuitar");
        this.voices.PenitentKick = new VoidRitual(this.ctx, this.masterGain, "PenitentKick");
        this.initialized = true;
    },

    tick(t) {
        const s = this.step % 32; // Loop de 32 passos para comportar a frase
        const b = 60 / this.BPM;

        // 1. CAMADA DE DRONE (Fundo atmosférico em Am)
        if (s === 0) this.voices.MourningDrone.play(this.N['A2'], t, b * 8, 0.1);
        if (s === 16) this.voices.MourningDrone.play(this.N['E2'], t, b * 8, 0.08);

        // 2. CAMADA RITUAL (O peso da percussão)
        if (s % 8 === 0) this.voices.PenitentKick.play(50, t, 0.6, 0.7);
        if (s % 8 === 4) this.voices.PenitentKick.play(40, t, 0.3, 0.4);

        // 3. CAMADA MELÓDICA (O Arpejo da Partitura)
        // Mapeamento simplificado do dedilhado inicial (Intro)
        const arpeggio = [
            this.N['A2'], this.N['E3'], this.N['A3'], this.N['E3'],
            this.N['C3'], this.N['E3'], this.N['A3'], this.N['E3'],
            this.N['G2'], this.N['D3'], this.N['G3'], this.N['D3'],
            this.N['E2'], this.N['B2'], this.N['E3'], this.N['B2']
        ];
        
        // Melodia do Verso: "New blood joins this earth..."
        const melody = [
            this.N['E3'], 0, this.N['E3'], 0, this.N['E3'], this.N['C3'], this.N['B2'], 0,
            this.N['A2'], 0, this.N['G2'], 0, this.N['A2'], 0, 0, 0
        ];

        if (s < 16) {
            // Intro Arpeggio
            this.voices.AcousticGuitar.play(arpeggio[s], t, b * 0.5, 0.25);
        } else {
            // Verse Melody
            if (melody[s-16] > 0) {
                this.voices.AcousticGuitar.play(melody[s-16], t, b * 0.8, 0.3);
            }
        }

        this.step++;
    },

    startLoop() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        const scheduler = () => {
            if (!this.isPlaying) return;
            while (this.nextTick < this.ctx.currentTime + 0.1) {
                this.tick(this.nextTick);
                this.nextTick += (60 / this.BPM) / 2;
            }
            setTimeout(scheduler, 25);
        };
        this.nextTick = this.ctx.currentTime;
        scheduler();
    },

    stop() { this.isPlaying = false; },
    getVoiceNames() { return ["MourningDrone", "AcousticGuitar", "PenitentKick"]; }
};