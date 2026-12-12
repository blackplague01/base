/**
 * Dungeon Drone Generator V2 - Motor de Composição Melódica
 * 
 * Novas funcionalidades:
 * - Engine de Escalas (Minor, Phrygian)
 * - Transposição em semitones usando playbackRate formula
 * - Sequenciador de frases musicais
 */

class ProceduralComposer {
    constructor() {
        this.audioCtx = null;
        this.masterGain = null;
        this.isPlaying = false;
        this.layers = [];

        // Configurações
        this.intensity = 6;
        this.darkness = 0.7;
        this.currentScale = 'minor';

        // Definição de Escalas (distância em semitones de Dó)
        this.scales = {
            minor: [0, 2, 3, 5, 7, 8, 10, 12],
            phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
            aeolian: [0, 2, 3, 5, 7, 8, 10, 12]
        };

        this.samplePool = {
            drone: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 47 Dark_Dungeon_TAPE_HISS_03-pesada-neplina.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 58 sfx_drone.mp3"
            ],
            melodic_c: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 01 strings_01_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 09 Key_02_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 40 Dark_Dungeon_PIANO_01.mp3"
            ],
            atmos: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 07 sfx_wind.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 14 sfx_catacomb.mp3"
            ]
        };

        this.bufferCache = new Map();

        // UI
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.logEl = document.getElementById('statusLog');
        this.visualizer = document.getElementById('visualizer');
        this.melodyContainer = document.getElementById('melody-visualizer');

        this.init();
    }

    init() {
        this.startBtn.addEventListener('click', () => this.start());
        this.stopBtn.addEventListener('click', () => this.stop());

        document.getElementById('intensity').addEventListener('input', (e) => this.intensity = parseInt(e.target.value));
        document.getElementById('darkness').addEventListener('input', (e) => this.darkness = parseFloat(e.target.value));
        document.getElementById('scaleSelect').addEventListener('change', (e) => this.currentScale = e.target.value);
    }

    log(msg) { this.logEl.innerText = `[V2] ${msg}`; }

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
        this.log("Iniciando Composição Procedural...");

        this.startDroneLoop();
        this.startMelodyLoop();
        this.animateVisualizer();
    }

    stop() {
        this.isPlaying = false;
        this.startBtn.classList.remove('hidden');
        this.stopBtn.classList.add('hidden');
        this.log("Composição encerrada.");
        this.layers.forEach(l => {
            if (l.gainNode) {
                l.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
                l.gainNode.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.5);
                setTimeout(() => l.source.stop(), 1000);
            }
        });
        this.layers = [];
    }

    async getBuffer(url) {
        if (this.bufferCache.has(url)) return this.bufferCache.get(url);
        const resp = await fetch(url);
        const arrayBuf = await resp.arrayBuffer();
        const buf = await this.audioCtx.decodeAudioData(arrayBuf);
        this.bufferCache.set(url, buf);
        return buf;
    }

    // Lógica Transposição: Freq = Original * 2^(semitones/12)
    calculatePlaybackRate(semitones) {
        return Math.pow(2, semitones / 12) * this.darkness;
    }

    async playNote(type, semitones = 0, volume = 0.3) {
        if (!this.isPlaying) return;

        const pool = this.samplePool[type];
        const url = pool[Math.floor(Math.random() * pool.length)];
        const buffer = await this.getBuffer(url);

        const source = this.audioCtx.createBufferSource();
        const gainNode = this.audioCtx.createGain();
        const filter = this.audioCtx.createBiquadFilter();

        source.buffer = buffer;
        source.playbackRate.value = this.calculatePlaybackRate(semitones);

        gainNode.gain.value = 0;
        filter.type = "lowpass";
        filter.frequency.value = 2000 * this.darkness;

        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);

        const now = this.audioCtx.currentTime;
        const fadeIn = (type === 'drone') ? 5 : 0.1;
        const fadeOut = (type === 'drone') ? 5 : 2;
        const duration = (type === 'drone') ? buffer.duration / source.playbackRate.value : 4;

        gainNode.gain.setTargetAtTime(volume, now, fadeIn);
        gainNode.gain.setTargetAtTime(0, now + duration - fadeOut, fadeOut);

        source.start(now);
        source.stop(now + duration + 1);

        if (type === 'melodic_c') this.visualizeNote(semitones);

        const layer = { source, gainNode };
        this.layers.push(layer);
        source.onended = () => this.layers = this.layers.filter(l => l !== layer);
    }

    startDroneLoop() {
        if (!this.isPlaying) return;
        this.playNote('drone', -12, 0.4); // Drone uma oitava abaixo
        this.playNote('atmos', 0, 0.2);

        // Agenda o próximo drone próximo ao fim do atual
        setTimeout(() => this.startDroneLoop(), 20000 + Math.random() * 10000);
    }

    async startMelodyLoop() {
        if (!this.isPlaying) return;

        // Gera uma frase musical
        const phraseLength = 2 + Math.floor(Math.random() * 4);
        const scale = this.scales[this.currentScale];

        this.log(`Compondo frase de ${phraseLength} notas...`);

        for (let i = 0; i < phraseLength; i++) {
            if (!this.isPlaying) break;

            // Escolhe uma nota da escala
            const noteIndex = Math.floor(Math.random() * scale.length);
            const semitones = scale[noteIndex];

            this.playNote('melodic_c', semitones, 0.25);

            // Tempo entre notas (baseado na intensidade)
            const wait = (2000 / (this.intensity / 2)) + (Math.random() * 1000);
            await new Promise(r => setTimeout(r, wait));
        }

        // Tempo entre frases
        const pause = 4000 + (Math.random() * 8000 / (this.intensity / 2));
        setTimeout(() => this.startMelodyLoop(), pause);
    }

    visualizeNote(semitones) {
        const bar = document.createElement('div');
        bar.className = 'melody-bar';
        bar.style.height = `${(semitones + 12) * 4}px`;
        this.melodyContainer.appendChild(bar);
        setTimeout(() => bar.remove(), 2000);
    }

    animateVisualizer() {
        if (!this.isPlaying) return;
        const s = 1 + (Math.random() * 5);
        this.visualizer.style.transform = `scaleY(${s})`;
        setTimeout(() => this.animateVisualizer(), 150);
    }
}

window.addEventListener('load', () => new ProceduralComposer());
