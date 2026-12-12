// =============================================================================
// ENGINE: Blood & Souls (Gothic Orchestral Dungeon Synth)
// VERSÃO: 2.0 (The Vampire Lord's Requiem)
// =============================================================================

window.AudioSystem = {
    SETTINGS: {
        MASTER_VOL: 0.5,
        MUSIC_VOL: 0.6,
        REVERB_AMT: 0.75, // Reverb massivo para a catedral
    },

    ctx: null,
    masterGain: null,
    musicBus: null,
    reverbNode: null,
    initialized: false,
    isPlaying: false,
    BPM: 64, 
    currentMeasure: 0,
    nextMeasureTime: 0,
    totalMeasures: 32, // Ciclo longo de composição

    // Escala Ré Menor Harmônica (D, E, F, G, A, Bb, C#)
    N: {
        'D1': 36.71, 'A1': 55.00, 'D2': 73.42, 'A2': 110.00, 'Bb2': 116.54,
        'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08, 'C#4': 277.18,
        'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'A4': 440.00, 'Bb4': 466.16, 'C#5': 554.37, 'D5': 587.33
    },

    init() {
        if (this.initialized) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.SETTINGS.MASTER_VOL;

        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.buildCathedralReverb(5.0);

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.SETTINGS.MUSIC_VOL;

        this.musicBus.connect(this.reverbNode);
        this.reverbNode.connect(this.masterGain);
        this.musicBus.connect(this.masterGain); 

        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
    },

    buildCathedralReverb(duration) {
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

    stop() { this.isPlaying = false; },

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
    // COMPOSIÇÃO (O BALÉ DAS TREVAS)
    // =========================================================================
    playMeasure(m) {
        const t = this.nextMeasureTime;
        const b = 60.0 / this.BPM;

        // ATO 1: INTRODUÇÃO SOLENE (Dark Souls Vibes)
        if (m < 8) {
            if (m % 4 === 0) this.inst_AbyssalBell(this.N['D2'], t);
            this.inst_SpectralChoir(this.N['D3'], t, b * 4);
            this.inst_GreatCello(this.N['D2'], t, b * 4);
            if (m % 2 === 0) this.inst_RitualPercussion(t);
        }

        // ATO 2: O CASTELO DESPERTA (Castlevania Vibes)
        if (m >= 8 && m < 24) {
            // Baixo pulsante
            this.inst_CathedralOrgan(this.N['D2'], t, b);
            this.inst_CathedralOrgan(this.N['A1'], t + b*2, b);

            // Arpejos de Cravo (Gothic Harpsichord) - 16th notes
            const notes = ['D4', 'F4', 'A4', 'D5', 'A4', 'F4', 'D4', 'A3'];
            notes.forEach((n, i) => {
                this.inst_GothicHarpsichord(this.N[n], t + (i * 0.5 * b), 0.3);
            });

            // Melodia de Órgão Dramática
            if (m % 2 === 0) {
                this.inst_CathedralOrgan(this.N['D4'], t, b * 2);
                this.inst_CathedralOrgan(this.N['E4'], t + b * 2, b);
                this.inst_CathedralOrgan(this.N['F4'], t + b * 3, b);
            }

            this.inst_RitualPercussion(t);
            this.inst_RitualPercussion(t + b * 2);
        }

        // ATO 3: O CONFRONTO FINAL (Epic Climax)
        if (m >= 24) {
            this.inst_AbyssalBell(this.N['D1'], t);
            this.inst_SpectralChoir(this.N['D4'], t, b * 2);
            this.inst_SpectralChoir(this.N['Bb3'], t + b*2, b * 2);
            
            // Percussão pesada
            for(let i=0; i<4; i++) {
                this.inst_RitualPercussion(t + i*b);
                this.inst_AnvilHit(t + i*b + 0.25*b);
            }
        }
    },

    // =========================================================================
    // INSTRUMENTOS
    // =========================================================================

    inst_AbyssalBell(f, t) {
        if(!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        // Adiciona harmônicos metálicos
        const h = this.ctx.createOscillator();
        h.type = 'sine'; h.frequency.value = f * 2.45;
        const hg = this.ctx.createGain(); hg.gain.value = 0.1;
        
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.4, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 4);
        
        h.connect(hg); hg.connect(g);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); h.start(t);
        o.stop(t + 4.1); h.stop(t + 4.1);
    },

    inst_CathedralOrgan(f, t, d) {
        if(!Number.isFinite(f)) return;
        const nodes = [0, 2, 7, 12].map(semi => {
            const o = this.ctx.createOscillator();
            o.type = 'sawtooth';
            o.frequency.value = f * Math.pow(2, semi/12);
            return o;
        });
        const g = this.ctx.createGain();
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass'; filt.frequency.value = 1200;

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.1);
        g.gain.linearRampToValueAtTime(0, t + d);

        nodes.forEach(n => { n.connect(filt); n.start(t); n.stop(t + d); });
        filt.connect(g); g.connect(this.musicBus);
    },

    inst_GothicHarpsichord(f, t, d) {
        if(!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        
        const attack = 0.005;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.25, t + attack);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);

        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d + 0.1);
    },

    inst_SpectralChoir(f, t, d) {
        if(!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const bp = this.ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f;
        
        bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 5;

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + d/2);
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(bp); bp.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_GreatCello(f, t, d) {
        if(!Number.isFinite(f)) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        
        const f2 = this.ctx.createBiquadFilter();
        f2.type = 'lowpass'; f2.frequency.value = 600;

        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.5);
        g.gain.linearRampToValueAtTime(0.2, t + d - 0.5);
        g.gain.linearRampToValueAtTime(0, t + d);

        o.connect(f2); f2.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + d);
    },

    inst_RitualPercussion(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(80, t);
        o.frequency.exponentialRampToValueAtTime(0.01, t + 0.5);
        g.gain.setValueAtTime(0.8, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + 0.5);
    },

    inst_AnvilHit(t) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = 2500;
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        o.connect(g); g.connect(this.musicBus);
        o.start(t); o.stop(t + 0.1);
    }
};