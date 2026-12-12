// =============================================================================
// SYSTEM: AudioSystem (Abner Theme - Dark Reimagined)
// TRACK: Abner Theme — modified version with heavy effects processing
// Loads original MP3 and transforms it: deep reverb, pitch shift, filtering
// =============================================================================

window.AudioSystem = {
    ctx: null,
    masterGain: null,
    sources: [],
    buffer: null,
    isPlaying: false,

    init() {
        if (this.ctx) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.6;
        this.masterGain.connect(this.ctx.destination);
    },

    async loadBuffer() {
        if (this.buffer) return this.buffer;
        const resp = await fetch('assets/abner_theme.mp3');
        const arrayBuffer = await resp.arrayBuffer();
        this.buffer = await this.ctx.decodeAudioData(arrayBuffer);
        return this.buffer;
    },

    async startLoop() {
        if (this.isPlaying) return;
        this.isPlaying = true;

        try {
            const buffer = await this.loadBuffer();
            this.sources = [];

            // === LAYER 1: Original, lowpass filtered, quieter ===
            this.sources.push(this.createLayer(buffer, {
                playbackRate: 0.85,
                gain: 0.25,
                filter: { type: 'lowpass', freq: 800, Q: 1.5 },
                detune: -200
            }));

            // === LAYER 2: Pitched down, heavy reverb ===
            this.sources.push(this.createLayer(buffer, {
                playbackRate: 0.7,
                gain: 0.18,
                filter: { type: 'lowpass', freq: 1200, Q: 0.7 },
                detune: -400,
                reverb: 0.85,
                delay: { time: 0.8, feedback: 0.6, mix: 0.3 }
            }));

            // === LAYER 3: Normal pitch, shimmer reverb ===
            this.sources.push(this.createLayer(buffer, {
                playbackRate: 1.0,
                gain: 0.12,
                filter: { type: 'highpass', freq: 2000, Q: 0.5 },
                detune: 0,
                reverb: 0.9,
                delay: { time: 1.2, feedback: 0.5, mix: 0.25 }
            }));

            // === LAYER 4: Octave up, ethereal ===
            this.sources.push(this.createLayer(buffer, {
                playbackRate: 1.5,
                gain: 0.06,
                filter: { type: 'bandpass', freq: 3000, Q: 0.8 },
                detune: 100,
                reverb: 0.95,
                delay: { time: 0.6, feedback: 0.7, mix: 0.4 }
            }));

            // === LAYER 5: Sub bass drone from original ===
            this.sources.push(this.createLayer(buffer, {
                playbackRate: 0.5,
                gain: 0.20,
                filter: { type: 'lowpass', freq: 150, Q: 2 },
                detune: -600
            }));

        } catch (err) {
            console.error('Erro ao tocar:', err);
            this.isPlaying = false;
        }
    },

    createLayer(buffer, opts) {
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.playbackRate.value = opts.playbackRate || 1.0;
        if (opts.detune) src.detune.value = opts.detune;

        const layerGain = this.ctx.createGain();
        layerGain.gain.value = opts.gain || 0.15;

        let chain = src;

        // Filter
        if (opts.filter) {
            const filter = this.ctx.createBiquadFilter();
            filter.type = opts.filter.type;
            filter.frequency.value = opts.filter.freq;
            filter.Q.value = opts.filter.Q || 1;
            chain.connect(filter);
            chain = filter;
        }

        // Delay
        if (opts.delay) {
            const delayNode = this.ctx.createDelay(2.0);
            delayNode.delayTime.value = opts.delay.time;
            const feedback = this.ctx.createGain();
            feedback.gain.value = opts.delay.feedback;
            const dryGain = this.ctx.createGain();
            dryGain.gain.value = 1 - opts.delay.mix;
            const wetGain = this.ctx.createGain();
            wetGain.gain.value = opts.delay.mix;

            chain.connect(dryGain);
            chain.connect(delayNode);
            delayNode.connect(feedback);
            feedback.connect(delayNode);
            delayNode.connect(wetGain);
            dryGain.connect(layerGain);
            wetGain.connect(layerGain);
            chain = null;
        }

        // Reverb
        if (opts.reverb && chain) {
            const convolver = this.ctx.createConvolver();
            convolver.buffer = this.buildReverb(6.0);
            const dryGain = this.ctx.createGain();
            dryGain.gain.value = 1 - opts.reverb;
            const wetGain = this.ctx.createGain();
            wetGain.gain.value = opts.reverb;

            chain.connect(dryGain);
            chain.connect(convolver);
            convolver.connect(wetGain);
            dryGain.connect(layerGain);
            wetGain.connect(layerGain);
            chain = null;
        }

        // Direct to layer gain
        if (chain) {
            chain.connect(layerGain);
        }

        layerGain.connect(this.masterGain);
        src.start(0);
        return src;
    },

    buildReverb(duration) {
        const rate = this.ctx.sampleRate;
        const length = rate * duration;
        const impulse = this.ctx.createBuffer(2, length, rate);
        const L = impulse.getChannelData(0);
        const R = impulse.getChannelData(1);
        for (let i = 0; i < length; i++) {
            const n = i / length;
            const decay = Math.pow(1 - n, 2.5);
            L[i] = (Math.random() * 2 - 1) * decay;
            R[i] = (Math.random() * 2 - 1) * decay;
        }
        return impulse;
    },

    stop() {
        this.sources.forEach(s => { try { s.stop(); } catch(e) {} });
        this.sources = [];
        this.isPlaying = false;
    }
};
