/*
 * VELVET CHAMPION
 * Hybrid preset combining The Velvet Sanctuary and The Eternal Champion.
 * Tone: melancholic, solemn, expansive, with a faint sense of hope.
 */

window.AudioSystem = {
    SETTINGS: {
        MASTER_VOL: 0.5,
        MUSIC_VOL: 0.55,
        REVERB_AMT: 0.85
    },

    ctx: null,
    masterGain: null,
    musicBus: null,
    reverbNode: null,
    initialized: false,
    isPlaying: false,
    BPM: 70,
    currentMeasure: 0,
    nextMeasureTime: 0,
    totalMeasures: 32,

    N: {
        'D2': 73.42,
        'A2': 110.00,
        'Bb2': 116.54,
        'D3': 146.83,
        'F3': 174.61,
        'A3': 220.00,
        'Bb3': 233.08,
        'D4': 293.66,
        'F4': 349.23,
        'A4': 440.00,
        'D5': 587.33
    },

    init() {
        if (this.initialized) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;

        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildReverb(6.0);

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.SETTINGS.MUSIC_VOL;

        this.musicBus.connect(this.reverbNode);
        this.reverbNode.connect(this.masterGain);
        this.musicBus.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
    },

    buildReverb(duration) {
        const rate = this.ctx.sampleRate;
        const length = rate * duration;
        const impulse = this.ctx.createBuffer(2, length, rate);
        const L = impulse.getChannelData(0);
        const R = impulse.getChannelData(1);
        for (let i = 0; i < length; i++) {
            const n = i / length;
            const noise = (Math.random() * 2 - 1) * Math.pow(1 - n, 3) * this.SETTINGS.REVERB_AMT;
            L[i] = noise;
            R[i] = noise;
        }
        return impulse;
    },

    startLoop() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.nextMeasureTime = this.ctx.currentTime + 0.1;
        this.scheduler();
    },

    stop() {
        this.isPlaying = false;
    },

    scheduler() {
        if (!this.isPlaying) return;
        while (this.nextMeasureTime < this.ctx.currentTime + 0.1) {
            this.playMeasure(this.currentMeasure);
            const beat = 60.0 / this.BPM;
            this.nextMeasureTime += beat * 4;
            this.currentMeasure = (this.currentMeasure + 1) % this.totalMeasures;
        }
        setTimeout(() => this.scheduler(), 25);
    },

    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // Base melancólica: drone e pad longos.
        this.inst_Drone(this.N['D2'], t, b * 8);
        this.inst_Pad(this.N['D3'], t, b * 8);

        // Camada ritual / veludo: harmonia lenta.
        if (m % 4 === 0) {
            this.inst_Harp(this.N['D3'], t, b * 2);
            this.inst_Harp(this.N['F3'], t + b * 0.5, b * 2);
            this.inst_Harp(this.N['A3'], t + b * 1.0, b * 2);
        }

        // Camada épica: entrada gradual de majestade.
        if (m >= 8) {
            if (m % 2 === 0) this.inst_Strings(this.N['D4'], t, b * 3);
            if (m % 4 === 0) this.inst_Brass(this.N['A3'], t + b * 1.5, b * 2);
        }

        // Percussão ritual com peso crescente.
        if (m % 2 === 0) this.inst_Kick(t);
        if (m % 4 === 1) this.inst_Snare(t + b * 2);

        // Clímax emocional no fim do ciclo.
        if (m >= 24) {
            this.inst_Harp(this.N['D4'], t + b * 0.2, b * 2.5);
            this.inst_Strings(this.N['A4'], t + b * 0.5, b * 2.5);
        }
    },

    inst_Drone(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const lp = this.ctx.createBiquadFilter();
        o.type = 'sawtooth';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 120;
        g.gain.setValueAtTime(0.12, t);
        g.gain.linearRampToValueAtTime(0.12, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Pad(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const lp = this.ctx.createBiquadFilter();
        o.type = 'triangle';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 700;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.7);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Harp(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Strings(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const lp = this.ctx.createBiquadFilter();
        o.type = 'sawtooth';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Brass(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const lp = this.ctx.createBiquadFilter();
        o.type = 'sawtooth';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(200, t);
        lp.frequency.exponentialRampToValueAtTime(600, t + 0.2);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Kick(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(90, t);
        o.frequency.exponentialRampToValueAtTime(20, t + 0.45);
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + 0.45);
    },

    inst_Snare(t) {
        const noise = this.ctx.createBufferSource();
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.15, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.04, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        noise.connect(filter); filter.connect(g); g.connect(this.musicBus);
        noise.start(t);
    }
};
