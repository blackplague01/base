/**
 * AETHELGARD GOTHIC SYNTH (v1.0 - Soberano)
 * Orquestrador do WebAudioFontPlayer para timbres acústicos e orquestrais sacros.
 * Timbres carregados localmente: Órgão de Tubos, Cravo, Cello, Cordas, Coro, Sinos, Tímpanos.
 */

export class AethelgardGothicSynth {
    constructor(audioCtx = null, destination = null) {
        this.ctx = audioCtx;
        this.dest = destination;
        this.player = null;
        this.reverbNode = null;
        this.synthGain = null;
        this.activeEnvelopes = [];
        this.maxPolyphony = 12;
        this.currentInstrument = 'church_organ';
        this.initialized = false;

        // Mapeamento dos instrumentos carregados no escopo global
        this.instruments = {
            church_organ: {
                id: 'church_organ',
                name: 'Órgão de Tubos de Catedral',
                icone: '⛪',
                varName: '_tone_0190_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0190_GeneralUserGS_sf2_file.js'
            },
            harpsichord: {
                id: 'harpsichord',
                name: 'Cravo Fúnebre Renascentista',
                icone: '🗝️',
                varName: '_tone_0060_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0060_GeneralUserGS_sf2_file.js'
            },
            cello: {
                id: 'cello',
                name: 'Violoncelo Melancólico Solo',
                icone: '🎻',
                varName: '_tone_0420_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0420_GeneralUserGS_sf2_file.js'
            },
            tremolo_strings: {
                id: 'tremolo_strings',
                name: 'Cordas em Tremolo (Tensão)',
                icone: '🕸️',
                varName: '_tone_0440_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0440_GeneralUserGS_sf2_file.js'
            },
            choir: {
                id: 'choir',
                name: 'Coro Sacro / Vozes do Abismo',
                icone: '👻',
                varName: '_tone_0520_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0520_GeneralUserGS_sf2_file.js'
            },
            bells: {
                id: 'bells',
                name: 'Sinos Tubulares Ancestrais',
                icone: '🔔',
                varName: '_tone_0140_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0140_GeneralUserGS_sf2_file.js'
            },
            timpani: {
                id: 'timpani',
                name: 'Tímpanos Rituais de Marcha',
                icone: '🥁',
                varName: '_tone_0470_GeneralUserGS_sf2_file',
                script: 'vendor/webaudiofont/instruments/0470_GeneralUserGS_sf2_file.js'
            }
        };
    }

    init() {
        if (this.initialized) return;
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Instancia o player do WebAudioFont
        if (typeof window.WebAudioFontPlayer === 'function') {
            this.player = new window.WebAudioFontPlayer();
        } else {
            console.warn("WebAudioFontPlayer ainda não carregado no escopo global.");
        }

        // Barramento mestre do sintetizador
        this.synthGain = this.ctx.createGain();
        this.synthGain.gain.value = 0.85;

        // Reverb Convolucional Escuro (Catedral de Pedra)
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this._buildDarkImpulse(5.5);

        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.45;

        this.synthGain.connect(this.reverbNode);
        this.reverbNode.connect(wetGain);

        const out = this.dest || this.ctx.destination;
        wetGain.connect(out);
        this.synthGain.connect(out);

        this.initialized = true;
    }

    async ensureAudio() {
        this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
            await this.ctx.resume();
        }
    }

    _getInstrumentData(instrumentKey) {
        const info = this.instruments[instrumentKey] || this.instruments.church_organ;
        return window[info.varName] || null;
    }

    /**
     * Toca uma nota MIDI com tratamento de polifonia e Voice Stealing
     */
    playNote(midiPitch = 60, duration = 1.5, volume = 0.75, instrumentKey = null, startTime = null) {
        if (!this.player || !this.ctx) {
            this.init();
        }
        if (!this.player) return null;

        const instKey = instrumentKey || this.currentInstrument;
        const instData = this._getInstrumentData(instKey);
        if (!instData) {
            console.warn(`Instrumento ${instKey} não encontrado na memória global.`);
            return null;
        }

        const t = startTime !== null ? startTime : this.ctx.currentTime;

        // Voice Stealing: purga as notas mais antigas se passar do teto
        this._managePolyphony();

        try {
            const envelope = this.player.queueWaveTable(
                this.ctx,
                this.synthGain,
                instData,
                t,
                midiPitch,
                duration,
                volume
            );

            if (envelope) {
                this.activeEnvelopes.push({ envelope, expireTime: t + duration + 0.5 });
            }
            return envelope;
        } catch (err) {
            console.error("Erro ao tocar nota no WebAudioFont:", err);
            return null;
        }
    }

    playChord(midiPitches = [60, 63, 67], duration = 2.0, volume = 0.65, instrumentKey = null) {
        const t = this.ctx ? this.ctx.currentTime : 0;
        midiPitches.forEach(p => {
            this.playNote(p, duration, volume, instrumentKey, t);
        });
    }

    _managePolyphony() {
        const now = this.ctx ? this.ctx.currentTime : 0;
        this.activeEnvelopes = this.activeEnvelopes.filter(item => item.expireTime > now);

        while (this.activeEnvelopes.length >= this.maxPolyphony) {
            const oldest = this.activeEnvelopes.shift();
            if (oldest && oldest.envelope && typeof oldest.envelope.cancel === 'function') {
                try { oldest.envelope.cancel(); } catch (e) {}
            }
        }
    }

    setInstrument(instrumentKey) {
        if (this.instruments[instrumentKey]) {
            this.currentInstrument = instrumentKey;
        }
    }

    setVolume(vol) {
        if (this.synthGain && this.ctx) {
            this.synthGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime, 0.05);
        }
    }

    _buildDarkImpulse(duration) {
        const rate = this.ctx.sampleRate;
        const length = rate * duration;
        const impulse = this.ctx.createBuffer(2, length, rate);
        for (let ch = 0; ch < 2; ch++) {
            const data = impulse.getChannelData(ch);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.2) * 0.7;
            }
        }
        return impulse;
    }

    /**
     * Toca demonstração clássica de órgão sacro (Toccata Abissal)
     */
    playDemoToccata() {
        this.ensureAudio();
        const t0 = this.ctx.currentTime + 0.1;
        const inst = 'church_organ';
        
        // Frase clássica dramática em Ré Menor: D5 -> C#5 -> D5 -> A4
        const notes = [
            { p: 74, d: 0.18, off: 0.0 },  // D5
            { p: 73, d: 0.18, off: 0.22 }, // C#5
            { p: 74, d: 0.6,  off: 0.44 }, // D5 (fermata)
            { p: 69, d: 0.4,  off: 1.1 },  // A4
            { p: 65, d: 0.4,  off: 1.55 }, // F4
            { p: 62, d: 1.2,  off: 2.0 },  // D4
            // Acorde final de órgão com baixo pedal D2
            { p: 38, d: 3.5,  off: 3.3 },  // D2 (pedaleira)
            { p: 50, d: 3.0,  off: 3.3 },  // D3
            { p: 57, d: 3.0,  off: 3.3 },  // A3
            { p: 62, d: 3.0,  off: 3.3 },  // D4
            { p: 65, d: 3.0,  off: 3.3 }   // F4
        ];

        notes.forEach(n => {
            this.playNote(n.p, n.d, 0.8, inst, t0 + n.off);
        });
    }

    /**
     * Toca demonstração fúnebre de Cravo & Cello (Safe Room / Castlevania mood)
     */
    playDemoHarpsichord() {
        this.ensureAudio();
        const t0 = this.ctx.currentTime + 0.1;
        
        // Cravo arpejado em Lá Menor
        const harps = [
            { p: 57, d: 0.35, off: 0.0 }, // A3
            { p: 60, d: 0.35, off: 0.2 }, // C4
            { p: 64, d: 0.35, off: 0.4 }, // E4
            { p: 69, d: 0.8,  off: 0.6 }, // A4
            { p: 67, d: 0.35, off: 1.4 }, // G4
            { p: 64, d: 0.35, off: 1.6 }, // E4
            { p: 60, d: 0.35, off: 1.8 }, // C4
            { p: 57, d: 1.5,  off: 2.0 }  // A3
        ];
        harps.forEach(n => {
            this.playNote(n.p, n.d, 0.7, 'harpsichord', t0 + n.off);
        });

        // Cello profundo de acompanhamento
        this.playNote(45, 3.2, 0.85, 'cello', t0 + 0.1);
        this.playNote(43, 3.0, 0.85, 'cello', t0 + 2.0);
    }
}

window.AethelgardGothicSynth = AethelgardGothicSynth;
export default AethelgardGothicSynth;
