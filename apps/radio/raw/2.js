// =============================================================================
// SYSTEM: AudioSystem (The Mourning Abyss)
// TRACK 8: The Obsidian Eclipse (Requiem for a Fallen World)
// STYLE: Funeral Dirge / Dark Orchestral / Blackened Ambient
// FINAL: The Hero Dies. Evil Wins.
// =============================================================================

window.AudioSystem = {
    SETTINGS: { MASTER_VOL: 0.5, MUSIC_VOL: 0.45, REVERB_AMT: 0.95 },
    ctx: null, masterGain: null, musicBus: null, initialized: false, isPlaying: false,
    BPM: 34, // Marcha fúnebre agoniantemente lenta
    currentMeasure: 0, nextMeasureTime: 0, totalMeasures: 64,

    N: {
        'D1': 36.71, 'Eb1': 38.89, 'G1': 49.00, 'Ab1': 51.91, 'A1': 55.00,
        'D2': 73.42, 'Eb2': 77.78, 'A2': 110.00, 'Bb2': 116.54,
        'D3': 146.83, 'Eb3': 155.56, 'F#3': 185.00, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08, 'C#4': 277.18,
        'D4': 293.66, 'Eb4': 311.13, 'F4': 349.23, 'A4': 440.00, 'D5': 587.33
    },

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;
        
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildDarkImpulse(10.0); // O eco eterno do vazio

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.SETTINGS.MUSIC_VOL;
        this.musicBus.connect(this.reverbNode);
        this.reverbNode.connect(this.masterGain);
        this.musicBus.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
    },

    buildDarkImpulse(duration) {
        const rate = this.ctx.sampleRate;
        const length = rate * duration;
        const impulse = this.ctx.createBuffer(2, length, rate);
        for (let ch = 0; ch < 2; ch++) {
            const data = impulse.getChannelData(ch);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i/length, 4) * this.SETTINGS.REVERB_AMT;
            }
        }
        return impulse;
    },

    startLoop() {
        this.isPlaying = true;
        this.currentMeasure = 0;
        this.nextMeasureTime = this.ctx.currentTime + 0.1;
        this.scheduler();
    },

    stop() { this.isPlaying = false; if(this.masterGain) this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 1.5); },

    scheduler() {
        if (!this.isPlaying) return;
        while (this.nextMeasureTime < this.ctx.currentTime + 0.1) {
            this.playMeasure(this.currentMeasure);
            const b = 60.0 / this.BPM;
            this.nextMeasureTime += b * 4;
            this.currentMeasure = (this.currentMeasure + 1) % this.totalMeasures;
        }
        setTimeout(() => this.scheduler(), 25);
    },

    // =========================================================================
    // COMPOSIÇÃO: O TRIUNFO DAS TREVAS
    // =========================================================================
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // CAMADA 1: O Vazio de Obsidiana (Drone Sub-grave constante)
        this.inst_ObsidianDrone(this.N['D1'], t, b * 4.1);

        // CAMADA 2: O Réquiem do Herói (Órgão Melancólico e Dissonante)
        if (m < 48) {
            this.phrase_HeroRequiem(t, b, m);
        }

        // CAMADA 3: O Sino da Última Hora (Tolls of Doom)
        if (m % 8 === 0) this.inst_ShatteredBell(this.N['D2'], t);
        if (m % 8 === 4) this.inst_ShatteredBell(this.N['Eb2'], t);

        // CAMADA 4: Percussão do Fim (Kicks Distorcidos e Arrastados)
        if (m >= 16) {
            this.inst_DoomKick(t);
            if (m % 2 === 1) this.inst_DustSnare(t + b * 2);
        }

        // ATO FINAL: A Corrupção Total
        if (m >= 48) {
            this.inst_CorruptionNoise(t, b * 4);
        }
    },

    // =========================================================================
    // FRASES
    // =========================================================================
    
    phrase_HeroRequiem(t, b, m) {
        const play = (n, s, d) => this.inst_FuneralOrgan(this.N[n], t + s*b, d*b);
        const step = m % 16;
        
        // Melodia de despedida, baseada no tema de Zelda/Melniboné, mas em tom de morte
        if (step === 0) play('D3', 0, 4);
        if (step === 2) play('Eb3', 0, 4);
        if (step === 4) play('D3', 0, 4);
        if (step === 6) play('Bb2', 0, 4);
        if (step === 8) { play('D4', 0, 2); play('C#4', 2, 2); }
        if (step === 10) { play('Bb3', 0, 4); }
        if (step === 12) { play('Eb3', 0, 4); }
        if (step === 14) { play('A2', 0, 8); }
    },

    // =========================================================================
    // INSTRUMENTOS
    // =========================================================================

    // Órgão Fúnebre (Mistura de Harmônicos com tremolo lento)
    inst_FuneralOrgan(f, t, d) {
        const g = this.ctx.createGain();
        [1, 1.5, 2, 2.5].forEach(h => {
            const o = this.ctx.createOscillator();
            o.type = (h === 1) ? 'sawtooth' : 'sine';
            o.frequency.value = f * h;
            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass'; lp.frequency.value = 600;
            o.connect(lp); lp.connect(g);
            o.start(t); o.stop(t + d);
        });
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.12, t + 1);
        g.gain.linearRampToValueAtTime(0, t + d);
        g.connect(this.musicBus);
    },

    // O Drone da Escuridão Eterna
    inst_ObsidianDrone(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 80;
        g.gain.setValueAtTime(0.2, t);
        g.gain.linearRampToValueAtTime(0.2, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    // Sino Quebrado (Dissonância Metálica)
    inst_ShatteredBell(f, t) {
        const o = this.ctx.createOscillator(); const m = this.ctx.createOscillator();
        const mg = this.ctx.createGain(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        m.type = 'sawtooth'; m.frequency.value = f * 1.414; mg.gain.value = 200;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 6);
        m.connect(mg); mg.connect(o.frequency); o.connect(g); g.connect(this.musicBus);
        o.start(t); m.start(t); o.stop(t + 6); m.stop(t + 6);
    },

    // Bumbo do Destino (Abafado e pesado)
    inst_DoomKick(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(20, t + 0.8);
        g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 1);
    },

    // Snare de Poeira (Som de desintegração)
    inst_DustSnare(t) {
        const n = this.ctx.createBufferSource();
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
        const data = b.getChannelData(0); for(let i=0; i<data.length; i++) data[i] = (Math.random()*2-1) * Math.pow(1 - i/data.length, 3);
        n.buffer = b;
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        n.connect(f); f.connect(g); g.connect(this.musicBus);
        n.start(t);
    },

    // Ruído de Corrupção (A destruição final do sinal)
    inst_CorruptionNoise(t, d) {
        const n = this.ctx.createBufferSource();
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate * d, this.ctx.sampleRate);
        const data = b.getChannelData(0); for(let i=0; i<data.length; i++) data[i] = (Math.random()*2-1);
        n.buffer = b;
        const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(100, t); f.frequency.exponentialRampToValueAtTime(20, t + d);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + d/2); g.gain.linearRampToValueAtTime(0, t + d);
        n.connect(f); f.connect(g); g.connect(this.musicBus);
        n.start(t);
    }
};