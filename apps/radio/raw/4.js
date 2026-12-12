// =============================================================================
// SYSTEM: AudioSystem (The Mourning Abyss)
// TRACK 4: The Eternal Champion (Fate of the Black Sword)
// STYLE: Epic Orchestral RPG (Final Fantasy & Zelda Fusion)
// INSPIRATION: Elric / Nobuo Uematsu / Koji Kondo
// =============================================================================

window.AudioSystem = {
    SETTINGS: { MASTER_VOL: 0.5, MUSIC_VOL: 0.45, REVERB_AMT: 0.75 },
    ctx: null, masterGain: null, musicBus: null, initialized: false, isPlaying: false,
    BPM: 88, // Andante Maestoso
    currentMeasure: 0, nextMeasureTime: 0, totalMeasures: 64,

    N: {
        'D2': 73.42, 'F2': 87.31, 'A2': 110.00, 'Bb2': 116.54, 'C3': 130.81,
        'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08, 'C4': 261.63,
        'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16, 'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'A5': 880.00
    },

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;
        
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildDarkImpulse(5.0); 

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
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, 3) * this.SETTINGS.REVERB_AMT;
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

    stop() { this.isPlaying = false; if(this.masterGain) this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); },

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
    // COMPOSIÇÃO: O DESTINO FINAL
    // =========================================================================
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // CAMADA 1: Harpa de Cristal (Estilo FF Prelude)
        this.phrase_CrystalHarp(t, b, m);

        // CAMADA 2: Piano de Cristal (Melodia Emocional)
        if (m % 2 === 0) this.phrase_UematsuPiano(t, b, m);

        // CAMADA 3: Cordas Imperiais (Marcha de Zelda)
        if (m >= 16) this.phrase_ImperialStrings(t, b, m);

        // CAMADA 4: Percussão Orquestral (Timpani & Snare)
        if (m >= 16 && m < 60) this.inst_BattleDrums(t, b);

        // CAMADA 5: O Grito da Tempestade (Metais Mórbidos)
        if (m >= 32) this.phrase_StormBrass(t, b, m);
    },

    // =========================================================================
    // FRASES
    // =========================================================================
    
    phrase_CrystalHarp(t, b, m) {
        const play = (n, s) => this.inst_Harp(this.N[n], t + s*b, 1.5);
        // Arpejo ascendente e descendente
        let root = (m % 8 < 4) ? 'D3' : 'Bb2';
        play(root, 0); play('A3', 0.5); play('D4', 1); play('F4', 1.5);
        play('A4', 2); play('F4', 2.5); play('D4', 3); play('A3', 3.5);
    },

    phrase_UematsuPiano(t, b, m) {
        const play = (n, s, d) => this.inst_Piano(this.N[n], t + s*b, d*b);
        const step = m % 4;
        if (step === 0) { play('D4', 0, 4); play('F4', 2, 2); play('E4', 3, 1); }
        if (step === 2) { play('A4', 0, 4); play('Bb4', 2, 1); play('A4', 3, 1); }
    },

    phrase_ImperialStrings(t, b, m) {
        const play = (n, s, d) => this.inst_Strings(this.N[n], t + s*b, d*b);
        let root = (m % 8 < 4) ? 'D3' : 'Bb2';
        play(root, 0, 4);
        if (m % 4 === 2) play('A2', 0, 4);
    },

    phrase_StormBrass(t, b, m) {
        const play = (n, s, d) => this.inst_Brass(this.N[n], t + s*b, d*b);
        if (m % 8 === 0) play('D2', 0, 4);
        if (m % 8 === 4) play('Eb2', 0, 4); // Nota mórbida/conflitante
    },

    // =========================================================================
    // INSTRUMENTOS
    // =========================================================================

    inst_Harp(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + d);
    },

    inst_Piano(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const harmonic = this.ctx.createOscillator(); harmonic.frequency.value = f * 2;
        const hg = this.ctx.createGain(); hg.gain.value = 0.5;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d + 2);
        harmonic.connect(hg); hg.connect(g); o.connect(g); g.connect(this.musicBus);
        o.start(t); harmonic.start(t); o.stop(t + d + 2); harmonic.stop(t + d + 2);
    },

    inst_Strings(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 800;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 1); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_Brass(f, t, d) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(200, t); lp.frequency.exponentialRampToValueAtTime(1000, t + 0.1);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.05); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_BattleDrums(t, b) {
        // Timpani
        const k = this.ctx.createOscillator(); const kg = this.ctx.createGain();
        k.frequency.setValueAtTime(90, t); k.frequency.exponentialRampToValueAtTime(40, t + 0.2);
        kg.gain.setValueAtTime(0.4, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        k.connect(kg); kg.connect(this.musicBus); k.start(t); k.stop(t + 0.5);

        // Snare (Zelda Style)
        if (this.currentMeasure % 2 === 0) {
            [1, 1.5, 2].forEach(s => {
                const n = this.ctx.createBufferSource();
                const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.05, this.ctx.sampleRate);
                const d = buf.getChannelData(0); for(let i=0; i<d.length; i++) d[i] = Math.random()*2-1;
                n.buffer = buf; const ng = this.ctx.createGain();
                ng.gain.setValueAtTime(0.05, t + s*b); ng.gain.exponentialRampToValueAtTime(0.001, t + s*b + 0.05);
                n.connect(ng); ng.connect(this.musicBus); n.start(t + s*b);
            });
        }
    }
};