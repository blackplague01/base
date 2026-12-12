/**
 * AETHELGARD v12.0 - MASTER ENGINE (DEBUG MODE)
 * Foco: Resolução de injeção dinâmica e estados de áudio.
 */

class AethelgardEngine {
    constructor() {
        this.version = "12.0.0-DEBUG";
        this.ctx = null;
        this.analyser = null;
        this.state = "OFFLINE";
        
        this.debug("SYSTEM", "Engine carregada. Aguardando interação...");
    }

    debug(module, msg, type = "info") {
        const consoleUI = document.getElementById('console-output');
        const timestamp = new Date().toLocaleTimeString().split(' ')[0];
        console.log(`%c[${module}] ${msg}`, "color: #00ff66");
        
        if (consoleUI) {
            const color = type === 'error' ? '#ff0033' : '#888';
            consoleUI.innerHTML += `<div style="color:${color}">> [${timestamp}] [${module}] ${msg}</div>`;
            consoleUI.scrollTop = consoleUI.scrollHeight;
        }
    }

    async initAudio() {
        if (this.ctx && this.ctx.state !== 'suspended') return;

        try {
            if (!this.ctx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                this.ctx = new AudioContext();
                
                this.masterGain = this.ctx.createGain();
                this.analyser = this.ctx.createAnalyser();
                this.analyser.fftSize = 1024;
                
                this.masterGain.connect(this.analyser);
                this.analyser.connect(this.ctx.destination);
                
                this.debug("AUDIO", "Contexto de áudio criado.", "success");
            }
            
            if (this.ctx.state === 'suspended') {
                await this.ctx.resume();
                this.debug("AUDIO", "Contexto retomado com sucesso.", "success");
            }
        } catch (e) {
            this.debug("AUDIO", "Erro ao iniciar áudio: " + e.message, "error");
        }
    }

    // --- CARREGADOR DE SCRIPT EXTERNO ---
    async injectScript(file) {
        this.debug("LOADER", `Lendo arquivo: ${file.name}...`);
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            const code = e.target.result;

            try {
                // 1. Limpa o AudioSystem antigo se existir
                if (window.AudioSystem && window.AudioSystem.stop) {
                    window.AudioSystem.stop();
                    this.debug("CLEANER", "Sistema antigo parado.");
                }

                // 2. Remove tags de script anteriores para evitar duplicidade
                const oldScript = document.getElementById('dynamic-script');
                if (oldScript) oldScript.remove();

                // 3. Injeta o novo script
                const script = document.createElement('script');
                script.id = 'dynamic-script';
                script.textContent = code;
                document.body.appendChild(script);

                // 4. Valida se o objeto foi injetado com sucesso
                setTimeout(async () => {
                    if (window.AudioSystem) {
                        this.debug("SYNC", "Objeto AudioSystem mapeado!", "success");
                        
                        // Garante que o áudio está pronto
                        await this.initAudio();
                        
                        // Passa o contexto da Engine para o script externo se necessário
                        if (window.AudioSystem.init) {
                            window.AudioSystem.init();
                            this.debug("SYNC", "AudioSystem inicializado.", "success");
                            
                            if (window.AudioSystem.startLoop) {
                                window.AudioSystem.startLoop();
                                this.debug("ENGINE", "Loop iniciado.", "success");
                                this.updateButton(true);
                            }
                        }
                    } else {
                        this.debug("ERROR", "O arquivo carregado não contém 'window.AudioSystem'.", "error");
                    }
                }, 100);

            } catch (err) {
                this.debug("LOADER", "Erro de sintaxe no JS: " + err.message, "error");
            }
        };
        reader.readAsText(file);
    }

    updateButton(isPlaying) {
        const btn = document.getElementById('btn-play');
        if (btn) {
            btn.textContent = isPlaying ? "TERMINATE VOID" : "INITIALIZE VOID";
            btn.style.background = isPlaying ? "#fff" : "none";
            btn.style.color = isPlaying ? "#000" : "#fff";
        }
    }
}

// --- BOOT E EVENTOS ---
document.addEventListener('DOMContentLoaded', () => {
    const Engine = new AethelgardEngine();
    window.Aethelgard = Engine; // Expõe para debug manual no console

    const monitor = document.getElementById('monitor');
    const fileInput = document.getElementById('file-input');

    // Clique no monitor abre seleção de arquivo
    monitor.addEventListener('click', () => fileInput.click());

    // Input de arquivo
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) Engine.injectScript(file);
    });

    // Drag and Drop
    monitor.addEventListener('dragover', (e) => { e.preventDefault(); monitor.style.borderColor = "#fff"; });
    monitor.addEventListener('dragleave', () => { monitor.style.borderColor = ""; });
    monitor.addEventListener('drop', (e) => {
        e.preventDefault();
        monitor.style.borderColor = "";
        const file = e.dataTransfer.files[0];
        if (file && file.name.endsWith('.js')) Engine.injectScript(file);
    });

    // Botão de Play (necessário para o primeiro 'Resume' do áudio)
    document.getElementById('btn-play').addEventListener('click', async () => {
        await Engine.initAudio();
        if (window.AudioSystem && window.AudioSystem.startLoop) {
            window.AudioSystem.startLoop();
            Engine.updateButton(true);
        }
    });
});