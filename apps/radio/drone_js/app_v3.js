/**
 * Dungeon Drone Generator V3 - Ritual Funeral Doom Engine
 * 
 * Evoluções:
 * - Orquestra Completa: Rotação dinâmica de todos os timbres C disponíveis.
 * - Funeral Doom Logic: Percussão ultra-grave e ritmos arrastados.
 * - Dissonance Engine: Notas fora da escala para tensão doom.
 * - Ritual Scheduling: Eventos sonoros longos e sobrepostos.
 */

class RitualComposer {
    constructor() {
        this.audioCtx = null;
        this.masterGain = null;
        this.isPlaying = false;
        this.layers = [];

        // Configurações V3
        this.intensity = 4;
        this.darkness = 0.5;
        this.currentScale = 'funeral';

        // Escalas V3 (Semitones)
        this.scales = {
            funeral: [0, 2, 3, 5, 7, 8, 10, 12], // Menor Natural
            crypt: [0, 1, 3, 5, 7, 8, 10, 12],   // Phrygian
            abyss: [0, 1, 6, 7, 10, 11, 12]      // Dissonante / Tritone focus
        };

        // Orquestra Completa Dinâmica
        this.orchestra = {
            percussion: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 03 percussion_01_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 10 percussion_02_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 34 Dark_Dungeon_PERCUSSION_01.mp3"
            ],
            strings: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 01 strings_01_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 22 strings_10_C.mp3"
            ],
            organ_keys: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 22 Dark_Dungeon_ORGAN_05.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 25 Key_05_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 30 Key_10_C.mp3"
            ],
            solos: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 40 Dark_Dungeon_PIANO_01.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 06 Lead_01_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 39 Lead_03_C.mp3"
            ],
            atmos: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 47 Dark_Dungeon_TAPE_HISS_03-pesada-neplina.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 07 sfx_wind.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 59 sfx_emptiness.mp3"
            ]
        };

        this.bufferCache = new Map();

        // UI
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.logEl = document.getElementById('statusLog');
        this.visualizer = document.getElementById('visualizer');
        this.circle = document.getElementById('ritual-circle');

        this.init();
    }

    init() {
        this.startBtn.addEventListener('click', () => this.start());
        this.stopBtn.addEventListener('click', () => this.stop());

        document.getElementById('intensity').addEventListener('input', (e) => this.intensity = parseInt(e.target.value));
        document.getElementById('darkness').addEventListener('input', (e) => this.darkness = parseFloat(e.target.value));
        document.getElementById('scaleSelect').addEventListener('change', (e) => this.currentScale = e.target.value);
    }

    log(msg) { this.logEl.innerText = `[V3 RITUAL] ${msg}`; }

    async start() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioCtx.createGain();
            this.masterGain.connect(this.audioCtx.destination);
        }
        if (this.audioCtx.state === 'suspended') await this.audioCtx.resume();

        this.isPlaying = true;
        this.startBtn.classList.add('hidden');
        this.stopBtn.classList.remove('hidden');
        this.log("O Ritual de Funeral Doom começou.");

        this.startAtmosLoop();
        this.startMelodyLoop();
        this.startPercussionRitual();
        this.animateVisuals();
    }

    stop() {
        this.isPlaying = false;
        this.startBtn.classList.remove('hidden');
        this.stopBtn.classList.add('hidden');
        this.log("O silêncio sepulcral retorna.");
        this.layers.forEach(l => {
            if (l.gainNode) {
                l.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
                l.gainNode.gain.setTargetAtTime(0, this.audioCtx.currentTime, 1);
                setTimeout(() => l.source.stop(), 2000);
            }
        });
        this.layers = [];
    }

    async getBuffer(url) {
        if (this.bufferCache.has(url)) return this.bufferCache.get(url);
        const resp = await fetch(url);
        const arrayBuf = await resp.arrayBuffer();
        return await this.audioCtx.decodeAudioData(arrayBuf);
    }

    calculatePlaybackRate(semitones) {
        // Na V3, multiplicamos pelo darkness para permitir tons ultra-graves
        return Math.pow(2, semitones / 12) * this.darkness;
    }

    async spawnSound(group, semitones = 0, volume = 0.3, customFade = 5) {
        if (!this.isPlaying) return;

        const pool = this.orchestra[group];
        const url = pool[Math.floor(Math.random() * pool.length)];

        try {
            const buffer = await this.getBuffer(url);
            const source = this.audioCtx.createBufferSource();
            const gainNode = this.audioCtx.createGain();
            const filter = this.audioCtx.createBiquadFilter();

            source.buffer = buffer;
            source.playbackRate.value = this.calculatePlaybackRate(semitones);

            gainNode.gain.value = 0;
            filter.type = "lowpass";
            filter.frequency.value = 800 * (this.darkness + 0.5);

            source.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(this.masterGain);

            const now = this.audioCtx.currentTime;
            const duration = buffer.duration / source.playbackRate.value;

            gainNode.gain.setTargetAtTime(volume, now, customFade);
            gainNode.gain.setTargetAtTime(0, now + duration - customFade, customFade);

            source.start(now);
            source.stop(now + duration + 1);

            const layer = { source, gainNode, group };
            this.layers.push(layer);
            source.onended = () => this.layers = this.layers.filter(l => l !== layer);

        } catch (e) { console.error("Ritual Interrompido:", e); }
    }

    // Loops Procedurais V3
    startAtmosLoop() {
        if (!this.isPlaying) return;
        this.spawnSound('atmos', -12, 0.5, 10); // Atmosfera ultra grave
        setTimeout(() => this.startAtmosLoop(), 15000 + Math.random() * 10000);
    }

    async startMelodyLoop() {
        if (!this.isPlaying) return;

        const instrumentGroup = Math.random() < 0.5 ? 'strings' : 'organ_keys';
        const phraseLength = 3 + Math.floor(Math.random() * 3);
        const scale = this.scales[this.currentScale];

        this.log(`Ecossistema Melódico: ${instrumentGroup}...`);

        for (let i = 0; i < phraseLength; i++) {
            if (!this.isPlaying) break;

            const noteIndex = Math.floor(Math.random() * scale.length);
            const semitones = scale[noteIndex];

            // Toca a nota principal
            this.spawnSound(instrumentGroup, semitones, 0.2, 1);

            // Ocasionalmente toca um solo ou nota dissonante
            if (Math.random() < 0.3) {
                this.spawnSound('solos', semitones + (Math.random() < 0.5 ? 0 : 0.5), 0.15, 0.5);
            }

            // Tempo Funeral Doom: Muito lento
            const wait = (4000 / (this.intensity / 2)) + (Math.random() * 2000);
            await new Promise(r => setTimeout(r, wait));
        }

        setTimeout(() => this.startMelodyLoop(), 5000 + Math.random() * 10000);
    }

    startPercussionRitual() {
        if (!this.isPlaying) return;

        // Batidas rítmicas lentas (1 a cada 8-12 segundos)
        const volume = 0.4 + (this.intensity / 20);
        this.spawnSound('percussion', -24, volume, 0.1); // Percussão 2 oitavas abaixo para o PESO

        this.log("Percussão de Procissão disparada.");

        const interval = (12000 / (this.intensity / 2)) + (Math.random() * 2000);
        setTimeout(() => this.startPercussionRitual(), interval);
    }

    animateVisuals() {
        if (!this.isPlaying) return;

        // O círculo ritualístico pulsa com o volume dos graves
        const scale = 1 + (Math.random() * 0.2 * this.intensity);
        this.circle.style.transform = `translate(-50%, -50%) scale(${scale})`;
        this.circle.style.opacity = 0.1 + (Math.random() * 0.2);

        const barHeight = 1 + (Math.random() * 15 * (this.intensity / 5));
        this.visualizer.style.transform = `scaleY(${barHeight})`;

        setTimeout(() => this.animateVisuals(), 200);
    }
}

window.addEventListener('load', () => new RitualComposer());
