// =============================================================================
// SYSTEM: AudioSystem (The Mourning Abyss)
// TRACK 3: Stormbringer's Shadow Over the 8-Bit Abyss
// STYLE: Black Metal / Dungeon Synth / Retro Game (Chiptune)
// INSPIRATION: Elric / Summoning / Castlevania NES / Burzum
// =============================================================================

window.AudioSystem = {
    SETTINGS: { MASTER_VOL: 0.5, MUSIC_VOL: 0.4, REVERB_AMT: 0.65 },
    ctx: null, masterGain: null, musicBus: null, initialized: false, isPlaying: false,
    BPM: 155, // Velocidade Black Metal
    currentMeasure: 0, nextMeasureTime: 0, totalMeasures: 64,

    N: {
        'D2': 73.42, 'Eb2': 77.78, 'A2': 110.00,
        'D3': 146.83, 'Eb3': 155.56, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08, 'C#4': 277.18,
        'D4': 293.66, 'Eb4': 311.13, 'F4': 349.23, 'A4': 440.00, 'Bb4': 466.16, 'D5': 587.33
    },

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;
        
        // Reverb Lo-Fi
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildDarkImpulse(3.0); 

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
                const n = i / length;
                // Ruído mais agressivo para o reverb lo-fi
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, 2) * this.SETTINGS.REVERB_AMT;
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

    stop() { this.isPlaying = false; if(this.masterGain) this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); },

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
    // COMPOSIÇÃO: CAOS MULTICAMADAS
    // =========================================================================
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // CAMADA 1: Tremolo Picking Synth (A "Guitarra" Black Metal)
        this.phrase_TremoloWall(t, b, m);

        // CAMADA 2: Blast Beat 8-Bit (Bateria)
        this.phrase_BlastBeat(t, b);

        // CAMADA 3: Dungeon Synth Pad (A Atmosfera)
        if (m % 4 === 0) this.inst_DungeonChoir(this.N['D3'], t, b * 4);

        // CAMADA 4: Retro Lead (O grito de Elric em onda quadrada)
        if (m >= 8 && m < 56) {
            this.phrase_SquareLead(t, b, m);
        }

        // CAMADA 5: Sinos da Perdição (Mórbido/Retrô)
        if (m % 8 === 7) this.inst_BitBell(this.N['A2'], t);
    },

    // =========================================================================
    // FRASES
    // =========================================================================
    
    phrase_TremoloWall(t, b, m) {
        const play = (n, s) => this.inst_TremoloSynth(this.N[n], t + s*b, 1.0*b);
        let root = 'D2';
        if (m % 16 >= 8) root = 'Eb2';
        if (m % 16 >= 12) root = 'Bb2';
        
        // Tremolo constante em semínimas (pulsação rápida interna no instrumento)
        play(root, 0); play(root, 1); play(root, 2); play(root, 3);
    },

    phrase_BlastBeat(t, b) {
        // Kick constante em colcheias
        for(let i=0; i<8; i++) {
            this.inst_ChipKick(t + i*0.5*b);
            // Snare (Noise) em contratempo rápido para efeito Blast Beat
            if(i % 2 === 1) this.inst_NoiseSnare(t + i*0.5*b);
        }
    },

    phrase_SquareLead(t, b, m) {
        const play = (n, s, d) => this.inst_SquareWave(this.N[n], t + s*b, d*b);
        const step = m % 4;
        if (step === 0) { play('D4', 0, 2); play('F4', 2, 2); }
        if (step === 1) { play('A4', 0, 2); play('Bb4', 2, 2); }
        if (step === 2) { play('D5', 0, 2); play('C#4', 2, 2); }
    },

    // =========================================================================
    // INSTRUMENTOS
    // =========================================================================

    // Guitarra Black Metal Simulada (Sawtooth com LFO de Ganho)
    inst_TremoloSynth(f, t, d) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const tremolo = this.ctx.createOscillator();
        const tremoloGain = this.ctx.createGain();

        o.type = 'sawtooth';
        o.frequency.value = f;

        // LFO para simular a palhetada rápida (Tremolo Picking)
        tremolo.frequency.value = 12; // 12Hz = Palhetada rápida
        tremoloGain.gain.value = 0.5;
        tremolo.connect(tremoloGain);
        tremoloGain.connect(g.gain);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 1500;

        g.gain.setValueAtTime(0.2, t);
        g.gain.linearRampToValueAtTime(0.2, t + d - 0.05);
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); tremolo.start(t); o.stop(t + d); tremolo.stop(t + d);
    },

    // Lead Retro 8-Bit
    inst_SquareWave(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'square'; o.frequency.value = f;
        // Vibrato Retrô
        const v = this.ctx.createOscillator(); const vg = this.ctx.createGain();
        v.frequency.value = 6; vg.gain.value = f * 0.02;
        v.connect(vg); vg.connect(o.frequency);

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); v.start(t); o.stop(t + d); v.stop(t + d);
    },

    // Pad de Masmorra (Dungeon Synth)
    inst_DungeonChoir(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 1); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    // Kick de Chipset
    inst_ChipKick(t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(0.01, t + 0.1);
        g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.1);
    },

    // Caixa de Ruído (Noise Snare)
    inst_NoiseSnare(t) {
        const bufferSize = this.ctx.sampleRate * 0.05;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass'; filter.frequency.value = 1000;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
        noise.connect(filter); filter.connect(g); g.connect(this.musicBus);
        noise.start(t);
    },

    // Sinos 8-bit
    inst_BitBell(f, t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 2);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 2);
    }
};