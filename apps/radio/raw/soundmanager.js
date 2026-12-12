// =============================================================================
// ENGINE: SoundManager (Dungeon Synth Drum Kit)
// VERSÃO: 1.0 (Ritualistic Percussion Set)
// DESCRIÇÃO: Motor de síntese focado em baterias lo-fi e ambiência.
// =============================================================================

window.AudioSystem = {
    SETTINGS: {
        MASTER_VOL: 0.5,
        MUSIC_VOL: 0.6,
        REVERB_AMT: 0.7,
        TAPE_NOISE: 0.003
    },

    ctx: null,
    masterGain: null,
    musicBus: null,
    reverbNode: null,
    initialized: false,
    isPlaying: false,
    BPM: 56, // Tempo clássico lento de Dungeon Synth
    currentMeasure: 0,
    nextMeasureTime: 0,
    totalMeasures: 16,

    // Tabela de frequências para instrumentos tonais (Sinos/Toms)
    N: {
        'C1': 32.70, 'C2': 65.41, 'C3': 130.81, 'C4': 261.63,
        'D2': 73.42, 'E2': 82.41, 'G2': 98.00, 'A2': 110.00
    },

    // =========================================================================
    // 1. SETUP INTERNO
    // =========================================================================
    init() {
        if (this.initialized) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;

        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildDungeonReverb(4.0);

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.SETTINGS.MUSIC_VOL;

        // Cadeia: Bus -> Reverb -> Master
        this.musicBus.connect(this.reverbNode);
        this.reverbNode.connect(this.masterGain);
        this.musicBus.connect(this.masterGain); // Sinal Dry

        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
    },

    buildDungeonReverb(duration) {
        const rate = this.ctx.sampleRate;
        const length = rate * duration;
        const impulse = this.ctx.createBuffer(2, length, rate);
        const L = impulse.getChannelData(0), R = impulse.getChannelData(1);
        for (let i = 0; i < length; i++) {
            const n = i/length;
            const noise = (Math.random() * 2 - 1) * Math.pow(1 - n, 3);
            L[i] = noise; R[i] = noise;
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
            const secondsPerBeat = 60.0 / this.BPM;
            this.nextMeasureTime += secondsPerBeat * 4;
            this.currentMeasure = (this.currentMeasure + 1) % this.totalMeasures;
        }
        setTimeout(() => this.scheduler(), 25);
    },

    // =========================================================================
    // 2. SEQUENCIADOR (O RITMO BASE)
    // =========================================================================
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // Ambiência constante
        if (m % 4 === 0) this.inst_DungeonAmbient(t, b * 16);

        // Ritmo Ritualístico (Lento e pesado)
        // Bumbo nos tempos 1 e 3
        this.inst_DungeonKick(t);
        this.inst_DungeonKick(t + b * 2);

        // Caixa (Snare) nos tempos 2 e 4
        this.inst_RitualSnare(t + b);
        this.inst_RitualSnare(t + b * 3);

        // Hi-Hats em colcheias (mais baixo)
        for(let i=0; i<8; i++) {
            this.inst_GhostHat(t + (i * 0.5 * b));
        }

        // Acentos Metálicos e Toms
        if (m % 4 === 0) this.inst_Anvil(this.N['C4'], t);
        if (m % 8 === 7) {
            this.inst_EchoTom(this.N['G2'], t + b * 3, b);
            this.inst_EchoTom(this.N['D2'], t + b * 3.5, b);
        }
    },

    // =========================================================================
    // 3. INSTRUMENTOS (SÍNTESE)
    // =========================================================================

    // Bumbo profundo com queda de frequência
    inst_DungeonKick(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(0.01, t + 0.5);
        g.gain.setValueAtTime(0.8, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + 0.5);
    },

    // Caixa ruidosa com filtro passa-baixa
    inst_RitualSnare(t) {
        const noise = this.ctx.createBufferSource();
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for(let i=0; i<buf.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buf;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.3, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

        noise.connect(filter); filter.connect(g); g.connect(this.musicBus);
        noise.start(t); noise.stop(t + 0.3);
    },

    // Hi-hat curto e fantasmagórico
    inst_GhostHat(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();
        o.type = 'square'; o.frequency.value = 8000;
        f.type = 'highpass'; f.frequency.value = 5000;
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.connect(f); f.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + 0.1);
    },

    // Tom ressonante estilo Gated Reverb
    inst_EchoTom(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f/2, t + d);
        g.gain.setValueAtTime(0.4, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    // Bigorna / Sino Metálico (Som clássico de Dungeon)
    inst_Anvil(f, t) {
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o1.type = 'sine'; o1.frequency.value = f;
        o2.type = 'sine'; o2.frequency.value = f * 1.51; // Inarmônico
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.3, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.0);
        o1.connect(g); o2.connect(g); g.connect(this.musicBus);
        o1.start(t); o1.stop(t + 2.1); o2.start(t); o2.stop(t + 2.1);
    },

    // Ruído de fundo (Vento / Fita velha)
    inst_DungeonAmbient(t, d) {
        const noise = this.ctx.createBufferSource();
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for(let i=0; i<buf.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buf;
        noise.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, t);
        filter.Q.value = 10;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + 2);
        g.gain.linearRampToValueAtTime(0, t + d);

        noise.connect(filter); filter.connect(g); g.connect(this.musicBus);
        noise.start(t); noise.stop(t + d);
    }
};