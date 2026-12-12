/**
 * AETHELGARD SOUNDTRACK BRIDGE (v1.1 - Gothic Orquestral)
 * Módulo exportável ES6 para orquestração sonora nos Biomas e Atos do Town Builder.
 * Sinergia Soberana: apps/radio ↔ apps/town-builder
 */

export class AethelgardSoundtrack {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.currentAto = null;
        this.activeNodes = [];
        this.volume = 0.5;
        this.isMuted = false;
        this.initialized = false;
        this.gothicPlayer = null;
    }

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        if (typeof window.WebAudioFontPlayer === 'function') {
            this.gothicPlayer = new window.WebAudioFontPlayer();
        }

        this.initialized = true;
    }

    async ensureAudio() {
        this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
            await this.ctx.resume();
        }
    }

    /**
     * Comuta o tema procedural conforme o Ato do Town Builder
     * @param {'ato_1' | 'ato_2' | 'ato_3'} atoId 
     */
    async playAtoTheme(atoId) {
        await this.ensureAudio();
        if (this.currentAto === atoId) return;
        this.stopTheme(0.8);
        this.currentAto = atoId;

        const now = this.ctx.currentTime + 0.1;
        const bus = this.ctx.createGain();
        bus.gain.setValueAtTime(0, now);
        bus.gain.linearRampToValueAtTime(1.0, now + 1.2);
        bus.connect(this.masterGain);

        switch (atoId) {
            case 'ato_1':
                // Ato I: Floresta Negra — Drone suave de carvalho e sino distante
                this._spawnForestPad(bus, now);
                break;
            case 'ato_2':
                // Ato II: Distrito do Talho / Criptas — Fita analógica e bordão fúnebre
                this._spawnCryptRoom(bus, now);
                break;
            case 'ato_3':
                // Ato III: Terras Mortas / Astral — Drone abissal em sub-grave detunado
                this._spawnAstralVoid(bus, now);
                break;
            default:
                this._spawnForestPad(bus, now);
        }

        this.activeNodes.push(bus);
    }

    /**
     * Toca Sino Tubular ou Alerta de Consagração de Monumento
     */
    playSacredBell(pitch = 69) {
        if (!this.ctx) this.init();
        const bellData = window._tone_0140_GeneralUserGS_sf2_file;
        if (this.gothicPlayer && bellData) {
            try {
                this.gothicPlayer.queueWaveTable(this.ctx, this.masterGain, bellData, this.ctx.currentTime, pitch, 4.0, 0.7);
                return;
            } catch (e) {}
        }

        // Fallback procedural
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, this.ctx.currentTime);
        g.gain.setValueAtTime(0.4, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2.5);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 2.5);
    }

    _spawnForestPad(dest, time) {
        [110.0, 164.81, 220.0].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, time);

            g.gain.setValueAtTime(0, time);
            g.gain.linearRampToValueAtTime(0.08 / (idx + 1), time + 2.0);

            osc.connect(g);
            g.connect(dest);
            osc.start(time);
            this.activeNodes.push(osc);
        });
    }

    _spawnCryptRoom(dest, time) {
        const hissBuffer = this._createTapeHissBuffer(4.0);
        const hiss = this.ctx.createBufferSource();
        const hissFilter = this.ctx.createBiquadFilter();
        const hissGain = this.ctx.createGain();

        hiss.buffer = hissBuffer;
        hiss.loop = true;
        hissFilter.type = 'bandpass';
        hissFilter.frequency.setValueAtTime(1400, time);
        hissFilter.Q.value = 1.2;

        hissGain.gain.setValueAtTime(0.04, time);

        hiss.connect(hissFilter);
        hissFilter.connect(hissGain);
        hissGain.connect(dest);
        hiss.start(time);
        this.activeNodes.push(hiss);

        const drone = this.ctx.createOscillator();
        const droneG = this.ctx.createGain();
        drone.type = 'sawtooth';
        drone.frequency.setValueAtTime(65.41, time);
        droneG.gain.setValueAtTime(0.09, time);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180, time);

        drone.connect(filter);
        filter.connect(droneG);
        droneG.connect(dest);
        drone.start(time);
        this.activeNodes.push(drone);
    }

    _spawnAstralVoid(dest, time) {
        [-7, 0, 7].forEach(detune => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(55.0, time);
            osc.detune.setValueAtTime(detune, time);

            g.gain.setValueAtTime(0, time);
            g.gain.linearRampToValueAtTime(0.12, time + 3.0);

            osc.connect(g);
            g.connect(dest);
            osc.start(time);
            this.activeNodes.push(osc);
        });
    }

    _createTapeHissBuffer(seconds) {
        const rate = this.ctx.sampleRate;
        const length = rate * seconds;
        const buffer = this.ctx.createBuffer(1, length, rate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5;
        }
        return buffer;
    }

    stopTheme(fadeTime = 1.0) {
        if (!this.ctx || this.activeNodes.length === 0) return;
        const now = this.ctx.currentTime;
        this.activeNodes.forEach(node => {
            try {
                if (node.gain) {
                    node.gain.linearRampToValueAtTime(0.001, now + fadeTime);
                }
                if (typeof node.stop === 'function') {
                    node.stop(now + fadeTime);
                }
            } catch (e) {}
        });
        setTimeout(() => {
            this.activeNodes = [];
            this.currentAto = null;
        }, fadeTime * 1000 + 100);
    }

    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
        }
    }
}

export default AethelgardSoundtrack;
