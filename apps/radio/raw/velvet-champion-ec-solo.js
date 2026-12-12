/*
 * VELVET CHAMPION — Eternal Champion Solo (chorus)
 * Versão que usa a base melancólica da Velvet Sanctuary e, no refrão,
 * executa um solo mais rápido inspirado em The Eternal Champion.
 */

window.AudioSystem = {
    SETTINGS: {
        MASTER_VOL: 0.5,
        MUSIC_VOL: 0.62,
        REVERB_AMT: 0.94
    },

    ctx: null,
    masterGain: null,
    musicBus: null,
    reverbNode: null,
    initialized: false,
    isPlaying: false,
    BPM: 72,
    currentMeasure: 0,
    nextMeasureTime: 0,
    totalMeasures: 40,

    N: {
        'D2': 73.42,
        'A2': 110.00,
        'Bb2': 116.54,
        'D3': 146.83,
        'F3': 174.61,
        'A3': 220.00,
        'Bb3': 233.08,
        'C4': 261.63,
        'D4': 293.66,
        'F4': 349.23,
        'A4': 440.00,
        'Bb4': 466.16,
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

        // intro
        if (m < 8) {
            this.inst_Drone(this.N['D2'], t, b * 8);
            this.inst_Pad(this.N['D3'], t, b * 8);
            this.inst_Harp(this.N['D3'], t, b * 2);
        }

        // development
        if (m >= 8 && m < 20) {
            this.inst_Drone(this.N['D2'], t, b * 6);
            this.inst_Pad(this.N['D3'], t, b * 6);
            this.inst_Strings(this.N['D4'], t, b * 3);
        }

        // chorus: insert faster solo inspired by The Eternal Champion
        if (m >= 20 && m < 32) {
            this.inst_Drone(this.N['D2'], t, b * 6);
            this.inst_Pad(this.N['D3'], t, b * 6);

            // Solo (eighth-note subdivisions across the measure)
            const solo = [
                ['D5', 0.0], ['Bb4', 0.5], ['A4', 1.0], ['F4', 1.5],
                ['D4', 2.0], ['A3', 2.5], ['Bb3', 3.0], ['D4', 3.5]
            ];

            solo.forEach(([note, offset]) => {
                // lead is more present so higher volume
                this.inst_Lead(this.N[note], t + offset * b, b * 0.45, 0.2);
            });

            // reinforce with brass and strings
            this.inst_Brass(this.N['A3'], t + b * 0.6, b * 2.2);
            this.inst_Strings(this.N['D4'], t + b * 1.2, b * 2.4);
        }

        // outro
        if (m >= 32) {
            this.inst_Drone(this.N['D2'], t, b * 5);
            this.inst_Pad(this.N['A2'], t, b * 5);
            this.inst_Harp(this.N['D5'], t + b * 0.2, b * 1.5);
        }

        if (m % 2 === 0) this.inst_Kick(t);
        if (m % 4 === 1) this.inst_Snare(t + b * 2);
    },

    inst_Drone(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.08, t);
        g.gain.linearRampToValueAtTime(0.08, t + d);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Pad(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.8);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Harp(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + d);
    },

    inst_Lead(f, t, d, vol = 0.14) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        // slight unison detune via second oscillator
        const u = this.ctx.createOscillator(); u.type = 'sawtooth'; u.frequency.value = f * 1.002;
        const ug = this.ctx.createGain(); ug.gain.value = 0.5 * vol;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        u.connect(ug); ug.connect(g); o.connect(g); g.connect(this.musicBus);
        o.start(t); u.start(t); o.stop(t + d); u.stop(t + d);
    },

    inst_Strings(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.5); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Brass(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(220, t);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Kick(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(18, t + 0.42);
        g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.42);
    },

    inst_Snare(t) {
        const noise = this.ctx.createBufferSource();
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.16, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1500;
        const g = this.ctx.createGain(); g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        noise.connect(filter); filter.connect(g); g.connect(this.musicBus);
        noise.start(t);
    }
};
