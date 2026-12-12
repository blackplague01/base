/**
 * VoidVisualizer (v2.0 - Soberano)
 * Osciloscópio Espectral e Rúnico em PixiJS com Ghost Trails e Blend Mode Aditivo.
 */

class VoidVisualizer {
    constructor(containerId = 'monitor') {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        // Limpa instâncias anteriores caso existam
        const oldCanvas = this.container.querySelector('canvas');
        if (oldCanvas) oldCanvas.remove();

        this.app = new PIXI.Application({
            resizeTo: this.container,
            backgroundAlpha: 0,
            antialias: true,
            autoDensity: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2)
        });

        this.container.appendChild(this.app.view);

        // Camadas visuais
        this.trailGraphics = new PIXI.Graphics();
        this.waveGraphics = new PIXI.Graphics();
        this.spectrumGraphics = new PIXI.Graphics();

        // Blend mode aditivo para brilho visceral de fósforo CRT
        this.waveGraphics.blendMode = PIXI.BLEND_MODES.ADD;
        this.spectrumGraphics.blendMode = PIXI.BLEND_MODES.ADD;

        this.app.stage.addChild(this.spectrumGraphics);
        this.app.stage.addChild(this.waveGraphics);

        this.analyser = null;
        this.dataTimeArray = null;
        this.dataFreqArray = null;
        this.connected = false;

        this.app.ticker.add(() => this.draw());
    }

    connectAudio(audioCtx, sourceNode) {
        if (!audioCtx || !sourceNode) return;
        try {
            this.analyser = audioCtx.createAnalyser();
            this.analyser.fftSize = 1024;
            this.analyser.smoothingTimeConstant = 0.82;

            sourceNode.connect(this.analyser);

            this.dataTimeArray = new Uint8Array(this.analyser.fftSize);
            this.dataFreqArray = new Uint8Array(this.analyser.frequencyBinCount);
            this.connected = true;
        } catch (err) {
            console.warn("Falha ao conectar analisador do visualizador:", err);
        }
    }

    draw() {
        if (!this.connected || !this.analyser) {
            this.drawIdlePulse();
            return;
        }

        this.analyser.getByteTimeDomainData(this.dataTimeArray);
        this.analyser.getByteFrequencyData(this.dataFreqArray);

        const width = this.app.screen.width;
        const height = this.app.screen.height;
        const centerY = height / 2;

        // 1. Espectrograma Rúnico de Sub-graves (Fundo)
        this.spectrumGraphics.clear();
        const barCount = 48;
        const barWidth = width / barCount;
        for (let i = 0; i < barCount; i++) {
            const freqVal = this.dataFreqArray[i * 2] || 0;
            const barHeight = (freqVal / 255) * (height * 0.45);
            if (barHeight > 2) {
                // Ouro decadente nos graves, carmesim nos agudos
                const color = i < 16 ? 0xc9a227 : 0x8b0000;
                this.spectrumGraphics.beginFill(color, 0.18);
                this.spectrumGraphics.drawRect(i * barWidth, height - barHeight, barWidth - 1, barHeight);
                this.spectrumGraphics.endFill();
            }
        }

        // 2. Onda de Fósforo CRT com Rastro Espectral
        this.waveGraphics.clear();
        // Linha externa de brilho
        this.waveGraphics.lineStyle(4, 0x22c55e, 0.25);
        this.drawWavePath(width, centerY, height);

        // Linha central nítida (verde fósforo)
        this.waveGraphics.lineStyle(1.8, 0x86efac, 0.95);
        this.drawWavePath(width, centerY, height);
    }

    drawWavePath(width, centerY, height) {
        const step = width / this.dataTimeArray.length;
        for (let i = 0; i < this.dataTimeArray.length; i += 2) {
            const v = this.dataTimeArray[i] / 128.0;
            const x = i * step;
            const y = centerY + (v - 1.0) * (height * 0.42);

            if (i === 0) {
                this.waveGraphics.moveTo(x, y);
            } else {
                this.waveGraphics.lineTo(x, y);
            }
        }
    }

    drawIdlePulse() {
        const width = this.app.screen.width;
        const centerY = this.app.screen.height / 2;
        const t = performance.now() * 0.002;

        this.spectrumGraphics.clear();
        this.waveGraphics.clear();

        this.waveGraphics.lineStyle(1.5, 0x22c55e, 0.4);
        this.waveGraphics.moveTo(0, centerY);
        for (let x = 0; x < width; x += 10) {
            const y = centerY + Math.sin(x * 0.02 + t) * 4;
            this.waveGraphics.lineTo(x, y);
        }
    }
}

window.VoidVisualizer = VoidVisualizer;
