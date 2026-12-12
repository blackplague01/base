// =============================================================================
// SYSTEM: AudioSystem (The Mourning Abyss)
// TRACK: The Velvet Sanctuary (Corridor 00)
// STYLE: Survival Horror Safe Room / Resident Evil Style
// INSPIRATION: Masami Ueda / Akari Kaida / Silent Hill / RE2 Save Room
// =============================================================================

window.AudioSystem = {
    SETTINGS: { MASTER_VOL: 0.5, MUSIC_VOL: 0.4, REVERB_AMT: 0.8 },
    ctx: null, masterGain: null, musicBus: null, initialized: false, isPlaying: false,
    BPM: 48, // Lento, meditativo, porém tenso
    currentMeasure: 0, nextMeasureTime: 0, totalMeasures: 32,

    N: {
        'A1': 55.00, 'E2': 82.41, 'G#2': 103.83, 'A2': 110.00,
        'C3': 130.81, 'E3': 164.81, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
        'C5': 523.25, 'E5': 659.25, 'G5': 783.99, 'B5': 987.77
    },

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;
        
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildDarkImpulse(6.0); 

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
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i/length, 3) * this.SETTINGS.REVERB_AMT;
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

    stop() { this.isPlaying = false; if(this.masterGain) this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5); },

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
    // COMPOSIÇÃO: O CONFORTO DA SOLIDÃO
    // =========================================================================
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // CAMADA 1: O Hiss da Sala (Som de Fita)
        if (m % 4 === 0) this.inst_TapeHiss(t, b * 4);

        // CAMADA 2: O Piano da Sala Segura (Rhodes Style)
        this.phrase_RhodesArp(t, b, m);

        // CAMADA 3: Pad Etéreo (Vultos no corredor)
        if (m % 8 === 0) this.inst_EtherealPad(this.N['A2'], t, b * 8);

        // CAMADA 4: Sinos de Cristal (Relógio de Parede Distante)
        if (m % 4 === 2) this.inst_GlassBell(this.N['E5'], t + b*2);
    },

    // =========================================================================
    // FRASES
    // =========================================================================
    
    phrase_RhodesArp(t, b, m) {
        const play = (n, s) => this.inst_RhodesPiano(this.N[n], t + s*b, 4.0);
        // Progressão Resident Evil: Am9 -> G#m9 (Dissonância clássica)
        const step = m % 4;
        if (step === 0) { play('A2', 0); play('E3', 1); play('B3', 2); play('C4', 3); }
        if (step === 1) { play('G4', 0); play('B4', 2); }
        if (step === 2) { play('G#2', 0); play('E3', 1); play('B3', 2); play('C4', 3); }
        if (step === 3) { play('A4', 0.5); play('E5', 2); }
    },

    // =========================================================================
    // INSTRUMENTOS
    // =========================================================================

    // Piano Rhodes (Sintetizado com Tremolo)
    inst_RhodesPiano(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        
        // Tremolo de Rhodes (Modulação de Amplitude)
        const lfo = this.ctx.createOscillator(); const lg = this.ctx.createGain();
        lfo.frequency.value = 4.5; // Velocidade do tremolo
        lg.gain.value = 0.2; 
        lfo.connect(lg); lg.connect(g.gain);

        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000;
        
        g.gain.setValueAtTime(0.1, t);
        g.gain.linearRampToValueAtTime(0.25, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); lfo.start(t); o.stop(t + d); lfo.stop(t + d);
    },

    // Pad de "Ar Condicionado" e Mistério
    inst_EtherealPad(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 400;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + d/2); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(fl); fl.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    // Sinos de Vidro (Relógio ou Itens brilhando)
    inst_GlassBell(f, t) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 4);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 4);
    },

    // Ruído de Fita VHS (Tape Hiss)
    inst_TapeHiss(t, d) {
        const b = this.ctx.createBuffer(1, this.ctx.sampleRate * d, this.ctx.sampleRate);
        const data = b.getChannelData(0); for(let i=0; i<data.length; i++) data[i] = (Math.random()*2-1) * 0.015;
        const n = this.ctx.createBufferSource(); n.buffer = b;
        const fl = this.ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 2000;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1); g.gain.linearRampToValueAtTime(0, t + d);
        n.connect(fl); fl.connect(g); g.connect(this.musicBus);
        n.start(t);
    }
};