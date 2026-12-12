/**
 * Dungeon Drone Generator - Engine Procedural
 */

class ProceduralDrone {
    constructor() {
        this.audioCtx = null;
        this.masterGain = null;
        this.isPlaying = false;
        this.layers = [];
        this.nextEventTime = 0;

        // Configurações
        this.intensity = 5;
        this.darkness = 0.8;

        // Mapeamento de samples por categoria (buscando fidelidade ao tom C quando disponível)
        this.samplePool = {
            base: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 47 Dark_Dungeon_TAPE_HISS_03-pesada-neplina.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 07 sfx_wind.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 58 sfx_drone.mp3"
            ],
            melodic: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 22 Dark_Dungeon_ORGAN_05.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 01 strings_01_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 11 Pad_02_C.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 54 Pad_10_C.mp3"
            ],
            accents: [
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 40 Dark_Dungeon_PIANO_01.mp3",
                "../sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dungeon Synth Free Samples Pack - 14 sfx_catacomb.mp3"
            ]
        };

        this.bufferCache = new Map();

        // UI
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.logEl = document.getElementById('statusLog');
        this.visualizer = document.getElementById('visualizer');

        this.init();
    }

    init() {
        this.startBtn.addEventListener('click', () => this.start());
        this.stopBtn.addEventListener('click', () => this.stop());

        document.getElementById('intensity').addEventListener('input', (e) => {
            this.intensity = parseInt(e.target.value);
        });

        document.getElementById('darkness').addEventListener('input', (e) => {
            this.darkness = parseFloat(e.target.value);
        });
    }

    log(msg) {
        this.logEl.innerText = `> ${msg}`;
    }

    async start() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioCtx.createGain();
            this.masterGain.connect(this.audioCtx.destination);
        }

        if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume();
        }

        this.isPlaying = true;
        this.startBtn.classList.add('hidden');
        this.stopBtn.classList.remove('hidden');
        this.log("Invocando camadas sonoras...");

        // Iniciar loop procedural
        this.tick();
        this.animateVisualizer();
    }

    stop() {
        this.isPlaying = false;
        this.startBtn.classList.remove('hidden');
        this.stopBtn.classList.add('hidden');
        this.log("O silêncio retorna à masmorra.");

        // Parar todas as camadas ativas suavemente
        this.layers.forEach(l => {
            if (l.gainNode) {
                l.gainNode.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.5);
                setTimeout(() => l.source.stop(), 1000);
            }
        });
        this.layers = [];
    }

    async getBuffer(url) {
        if (this.bufferCache.has(url)) return this.bufferCache.get(url);

        this.log(`Carregando essência: ${url.split('/').pop()}`);
        const resp = await fetch(url);
        const arrayBuf = await resp.arrayBuffer();
        const buf = await this.audioCtx.decodeAudioData(arrayBuf);
        this.bufferCache.set(url, buf);
        return buf;
    }

    async spawnLayer(type) {
        if (!this.isPlaying) return;

        const pool = this.samplePool[type];
        const url = pool[Math.floor(Math.random() * pool.length)];
        const buffer = await this.getBuffer(url);

        const source = this.audioCtx.createBufferSource();
        const gainNode = this.audioCtx.createGain();
        const filter = this.audioCtx.createBiquadFilter();

        source.buffer = buffer;

        // Lógica Procedural de Áudio
        // Pitch: Baseado no slider de escuridão + pequena variação aleatória
        const pitchBase = this.darkness;
        const pitchVar = (Math.random() * 0.1) - 0.05;
        source.playbackRate.value = pitchBase + pitchVar;

        // Volume: Baseado no tipo e intensidade
        const volBase = type === 'base' ? 0.4 : 0.2;
        gainNode.gain.value = 0; // Fade in

        // Filtro para dar ar de masmorra (Low pass)
        filter.type = "lowpass";
        filter.frequency.value = 1000 * this.darkness;

        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);

        const now = this.audioCtx.currentTime;
        const duration = buffer.duration / source.playbackRate.value;
        const fadeIn = 5 + Math.random() * 5;
        const fadeOut = 5 + Math.random() * 5;

        gainNode.gain.setTargetAtTime(volBase, now, fadeIn);

        // Programar fade out e parada
        gainNode.gain.setTargetAtTime(0, now + duration - fadeOut, fadeOut);

        source.start(now);
        source.stop(now + duration + 1);

        const layer = { source, gainNode, type };
        this.layers.push(layer);

        source.onended = () => {
            this.layers = this.layers.filter(l => l !== layer);
            if (this.isPlaying) this.log(`Camada ${type} dissipada.`);
        };
    }

    tick() {
        if (!this.isPlaying) return;

        const now = this.audioCtx.currentTime;

        // Gerenciar Densidade (Baseada na Intensidade)
        const activeBase = this.layers.filter(l => l.type === 'base').length;
        const activeMelodic = this.layers.filter(l => l.type === 'melodic').length;

        if (activeBase < 2) {
            this.spawnLayer('base');
        }

        // Melodias esparsas baseadas na intensidade
        if (activeMelodic < (this.intensity / 2) && Math.random() < 0.3) {
            this.spawnLayer('melodic');
        }

        // Acidentes sonoros rápidos
        if (Math.random() < (this.intensity / 50)) {
            this.spawnLayer('accents');
        }

        // Próximo check em 5 segundos
        setTimeout(() => this.tick(), 5000);
    }

    animateVisualizer() {
        if (!this.isPlaying) {
            this.visualizer.style.transform = `scaleY(1)`;
            return;
        }

        const s = 1 + (Math.random() * 10 * (this.intensity / 10));
        this.visualizer.style.transform = `scaleY(${s})`;
        this.visualizer.style.opacity = 0.3 + (Math.random() * 0.7);

        setTimeout(() => this.animateVisualizer(), 100 + Math.random() * 200);
    }
}

window.addEventListener('load', () => {
    new ProceduralDrone();
});
