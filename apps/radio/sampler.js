/**
 * Dungeon Synth Sampler Engine (v2.0 - Soberano)
 * Carrega e manipula o grimório completo de 116 samples do Erang usando Web Audio API
 * Suporta filtros dinâmicos de categoria e modo MPC via teclado QWERTY.
 */

class DungeonSampler {
    constructor() {
        this.audioCtx = null;
        this.samples = [];
        this.loadedBuffers = new Map();
        this.activeSources = new Set();
        this.currentFilter = 'TODOS';
        this.searchTerm = '';
        
        // Atalhos QWERTY estilo MPC para os primeiros 16 itens visíveis
        this.mpcKeys = ['1', '2', '3', '4', 'q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'z', 'x', 'c', 'v'];
        this.visibleItemMap = new Map(); // key -> { sample, element }

        // Configurações globais
        this.speed = 1.0;
        this.volume = 0.7;
        
        // Elementos da UI
        this.sampleGrid = document.getElementById('sampleList');
        this.categoryFiltersContainer = document.getElementById('categoryFilters');
        this.speedSlider = document.getElementById('speedControl');
        this.speedValue = document.getElementById('speedValue');
        this.volumeSlider = document.getElementById('volumeControl');
        this.volumeValue = document.getElementById('volumeValue');
        this.searchInput = document.getElementById('sampleSearch');
        this.unlockBtn = document.getElementById('unlockAudio');

        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.carregarIndiceSamples();
    }

    async carregarIndiceSamples() {
        try {
            const res = await fetch('sampler/samples_index.json');
            if (res.ok) {
                this.samples = await res.json();
            } else {
                throw new Error("Falha no fetch de samples_index.json");
            }
        } catch (err) {
            console.warn("Usando catálogo de contingência:", err);
            // Fallback de contingência
            this.samples = [
                { id: 2, name: "Dark_Dungeon_CHORD_01", type: "CHORD", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 02 Dark_Dungeon_CHORD_01.mp3" },
                { id: 3, name: "Dark_Dungeon_CHORD_02", type: "CHORD", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 03 Dark_Dungeon_CHORD_02.mp3" },
                { id: 4, name: "Dark_Dungeon_KEY_01", type: "KEY", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 04 Dark_Dungeon_KEY_01.mp3" },
                { id: 8, name: "Dark_Dungeon_KEY_05-conquista", type: "KEY", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 08 Dark_Dungeon_KEY_05-conquista.mp3" },
                { id: 18, name: "Dark_Dungeon_ORGAN_01", type: "ORGAN", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 18 Dark_Dungeon_ORGAN_01.mp3" },
                { id: 28, name: "Dark_Dungeon_PAD_01", type: "PAD", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 28 Dark_Dungeon_PAD_01.mp3" },
                { id: 34, name: "Dark_Dungeon_PERCUSSION_01", type: "PERC", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 34 Dark_Dungeon_PERCUSSION_01.mp3" },
                { id: 40, name: "Dark_Dungeon_PIANO_01", type: "PIANO", path: "sampler/Erang - Dark Dungeon Synth Free Sample Pack/Erang - Dark Dungeon Synth Free Sample Pack - 40 Dark_Dungeon_PIANO_01.mp3" }
            ];
        }

        this.renderCategoryFilters();
        this.filtrarERenderizar();
    }

    renderCategoryFilters() {
        if (!this.categoryFiltersContainer) return;
        this.categoryFiltersContainer.innerHTML = '';

        const tipos = ['TODOS', ...new Set(this.samples.map(s => s.type).filter(Boolean))].sort();

        tipos.forEach(tipo => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `filter-btn ${this.currentFilter === tipo ? 'active' : ''}`;
            const count = tipo === 'TODOS' ? this.samples.length : this.samples.filter(s => s.type === tipo).length;
            btn.textContent = `${tipo} (${count})`;
            btn.addEventListener('click', () => {
                this.currentFilter = tipo;
                this.renderCategoryFilters();
                this.filtrarERenderizar();
            });
            this.categoryFiltersContainer.appendChild(btn);
        });
    }

    setupEventListeners() {
        this.unlockBtn.addEventListener('click', () => {
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume();
            }
            this.unlockBtn.innerText = "Áudio Ativo ⚡";
            this.unlockBtn.classList.add('active');
        });

        this.speedSlider.addEventListener('input', (e) => {
            this.speed = parseFloat(e.target.value);
            this.speedValue.innerText = `${this.speed.toFixed(2)}x`;
            this.updateActivePitches();
        });

        this.volumeSlider.addEventListener('input', (e) => {
            this.volume = parseFloat(e.target.value);
            this.volumeValue.innerText = `${Math.round(this.volume * 100)}%`;
        });

        this.searchInput.addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase().trim();
            this.filtrarERenderizar();
        });

        // Atalhos de Teclado QWERTY para os primeiros 16 itens visíveis
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            const key = e.key.toLowerCase();
            if (this.visibleItemMap.has(key)) {
                e.preventDefault();
                const item = this.visibleItemMap.get(key);
                this.playSample(item.sample, item.element);
            }
        });
    }

    filtrarERenderizar() {
        const filtrados = this.samples.filter(s => {
            const bateTipo = this.currentFilter === 'TODOS' || s.type === this.currentFilter;
            if (!bateTipo) return false;
            if (this.searchTerm) {
                const bateNome = s.name.toLowerCase().includes(this.searchTerm);
                const bateTipoNome = s.type.toLowerCase().includes(this.searchTerm);
                if (!bateNome && !bateTipoNome) return false;
            }
            return true;
        });

        this.renderSamples(filtrados);
    }

    renderSamples(samplesToRender) {
        this.sampleGrid.innerHTML = '';
        this.visibleItemMap.clear();

        if (samplesToRender.length === 0) {
            this.sampleGrid.innerHTML = '<div class="loading">Nenhum timbre encontrado para os critérios selecionados.</div>';
            return;
        }

        samplesToRender.forEach((sample, index) => {
            const div = document.createElement('div');
            div.className = 'sample-item';

            const mpcKey = index < this.mpcKeys.length ? this.mpcKeys[index].toUpperCase() : null;
            if (mpcKey) {
                this.visibleItemMap.set(this.mpcKeys[index], { sample, element: div });
            }

            div.innerHTML = `
                <div class="sample-item-top">
                    <span class="sample-type">${sample.type}</span>
                    ${mpcKey ? `<span class="sample-key-badge" title="Pressione [${mpcKey}] no teclado">[${mpcKey}]</span>` : ''}
                </div>
                <span class="sample-name" title="${sample.name}">${sample.name}</span>
            `;

            div.addEventListener('click', () => this.playSample(sample, div));
            this.sampleGrid.appendChild(div);
        });
    }

    async playSample(sample, element) {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume();
            if (this.unlockBtn) {
                this.unlockBtn.innerText = "Áudio Ativo ⚡";
                this.unlockBtn.classList.add('active');
            }
        }

        try {
            element.classList.add('playing');
            
            // Carregar buffer se ainda não existir
            let buffer;
            if (this.loadedBuffers.has(sample.path)) {
                buffer = this.loadedBuffers.get(sample.path);
            } else {
                const encodedPath = encodeURI(sample.path);
                const response = await fetch(encodedPath);
                const arrayBuffer = await response.arrayBuffer();
                buffer = await this.audioCtx.decodeAudioData(arrayBuffer);
                this.loadedBuffers.set(sample.path, buffer);
            }

            const source = this.audioCtx.createBufferSource();
            const gainNode = this.audioCtx.createGain();
            
            source.buffer = buffer;
            source.playbackRate.value = this.speed;
            gainNode.gain.value = this.volume;

            source.connect(gainNode);
            gainNode.connect(this.audioCtx.destination);

            source.start(0);
            
            const sourceObj = { source, gainNode };
            this.activeSources.add(sourceObj);

            source.onended = () => {
                element.classList.remove('playing');
                this.activeSources.delete(sourceObj);
                try {
                    source.disconnect();
                    gainNode.disconnect();
                } catch (e) {}
            };

        } catch (err) {
            console.error("Erro ao tocar sample:", err);
            element.classList.remove('playing');
        }
    }

    updateActivePitches() {
        this.activeSources.forEach(obj => {
            try {
                obj.source.playbackRate.setTargetAtTime(this.speed, this.audioCtx.currentTime, 0.05);
            } catch (e) {}
        });
    }
}

// Iniciar quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    window.sampler = new DungeonSampler();
});
