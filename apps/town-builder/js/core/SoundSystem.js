/**
 * VOID_OS SoundSystem
 * Sintetizador de Áudio Procedural via Web Audio API.
 * Gera paisagens sonoras e efeitos viscerais em tempo real com zero arquivos externos de áudio.
 * Protocolo do Arquiteto do Vazio.
 */

class SoundSystemClass {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.iniciado = false;

    // Configurações e Volumes Canônicos (Estilo Necro Original)
    this.masterVolume = 0.75;
    this.musicVolume = 0.50;
    this.sfxVolume = 0.85;
    this.hapticAtivo = true;

    // Nós de Ganho Mestre
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;

    // Drone / Ambience Procedural
    this.droneOsc = null;
    this.droneGain = null;

    this.carregarPreferencias();
  }

  /**
   * Carrega preferências persistidas no armazenamento
   */
  carregarPreferencias() {
    try {
      if (typeof localStorage === "undefined") return;
      const raw = localStorage.getItem("void_sound_preferences_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.muted === "boolean") this.muted = parsed.muted;
        if (typeof parsed.masterVolume === "number") this.masterVolume = Math.max(0, Math.min(1, parsed.masterVolume));
        if (typeof parsed.musicVolume === "number") this.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
        if (typeof parsed.sfxVolume === "number") this.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
        if (typeof parsed.hapticAtivo === "boolean") this.hapticAtivo = parsed.hapticAtivo;
      }
    } catch (e) {}
  }

  /**
   * Salva preferências
   */
  salvarPreferencias() {
    try {
      if (typeof localStorage === "undefined") return;
      const payload = {
        muted: this.muted,
        masterVolume: this.masterVolume,
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        hapticAtivo: this.hapticAtivo
      };
      localStorage.setItem("void_sound_preferences_v1", JSON.stringify(payload));
    } catch (e) {}
  }

  /**
   * Inicializa o contexto de áudio sob demanda no primeiro gesto do usuário
   */
  iniciar() {
    if (this.iniciado && this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx = typeof window !== "undefined" ? (window.AudioContext || window.webkitAudioContext) : null;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.iniciado = true;

        // Conecta o pipeline mestre de ganho
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
        this.musicGain.connect(this.masterGain);

        this.iniciarDroneAmbiente();
      }
    } catch (e) {
      console.warn("[SoundSystem] Web Audio API não suportada:", e);
    }
  }

  /**
   * Suspende atomicamente toda a emissão sonora (Modo Repouso / Pausa de Foco)
   */
  pausar() {
    if (this.ctx && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    }
  }

  /**
   * Restaura o pipeline de áudio ao recuperar foco ou despausar
   */
  retomar() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Inicia o drone atmosférico do Vazio (Ambience procedural místico)
   */
  iniciarDroneAmbiente() {
    if (!this.ctx || this.droneOsc) return;
    try {
      const t = this.ctx.currentTime;
      this.droneOsc = this.ctx.createOscillator();
      this.droneGain = this.ctx.createGain();

      this.droneOsc.type = "sine";
      this.droneOsc.frequency.setValueAtTime(55, t); // Lá grave (A1)

      this.droneGain.gain.setValueAtTime(0.001, t);
      this.droneGain.gain.linearRampToValueAtTime(0.06 * this.musicVolume, t + 3.0);

      this.droneOsc.connect(this.droneGain);
      if (this.musicGain) {
        this.droneGain.connect(this.musicGain);
      } else {
        this.droneGain.connect(this.ctx.destination);
      }

      this.droneOsc.start(t);
    } catch (e) {}
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
    this.salvarPreferencias();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setValueAtTime(0.06 * this.musicVolume, this.ctx.currentTime);
    }
    this.salvarPreferencias();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
    this.salvarPreferencias();
  }

  setHaptic(val) {
    this.hapticAtivo = Boolean(val);
    this.salvarPreferencias();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
    this.salvarPreferencias();
    return !this.muted; // Retorna true se estiver ativo
  }

  /**
   * Helper seguro para conectar osciladores ao barramento de SFX
   */
  _conectarSFX(node, gainNode) {
    if (node && gainNode) {
      node.connect(gainNode);
      if (this.sfxGain) {
        gainNode.connect(this.sfxGain);
      } else if (this.masterGain) {
        gainNode.connect(this.masterGain);
      } else if (this.ctx) {
        gainNode.connect(this.ctx.destination);
      }
    }
  }

  /**
   * Clique suave de interface de usuário
   */
  playClick() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.04);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.04);
    } catch (e) {}
  }

  /**
   * Efeito de assentamento de madeira ou pedra na construção
   */
  playBuild(isWood = false) {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = isWood ? "triangle" : "square";
      const startFreq = isWood ? 240 : 160;
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.09);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.09);
    } catch (e) {}
  }

  /**
   * Estrondo surdo de demolição
   */
  playDemolish() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(30, t + 0.16);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.16);
    } catch (e) {}
  }

  /**
   * Arpejo cósmico de consagração de Tomo (Tríade Menor Mística)
   */
  playTomo() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const notas = [220, 261.63, 329.63, 440]; // Lá Menor

      notas.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = t + idx * 0.07;

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch (e) {}
  }

  /**
   * Ressonância rúnica de aprimoramento de nível estrutural
   */
  playUpgrade() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(330, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.14);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.22);
    } catch (e) {}
  }

  /**
   * Hino cerimonial triunfante da vitória de Ato (Limiar Conquistado)
   */
  playVictory() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const notas = [146.83, 220.00, 293.66, 349.23, 440.00, 587.33]; // D3, A3, D4, F4, A4, D5
      notas.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime(freq, t + idx * 0.1);

        gain.gain.setValueAtTime(0.001, t + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.2, t + idx * 0.1 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.1 + 0.85);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t + idx * 0.1);
        osc.stop(t + idx * 0.1 + 0.9);
      });
    } catch (e) {}
  }

  /**
   * Pulso visceral de mutação orgânica
   */
  playMutate() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      mod.frequency.setValueAtTime(45, t);
      modGain.gain.setValueAtTime(80, t);

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.25);

      mod.connect(modGain);
      modGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      mod.start(t);
      osc.start(t);
      mod.stop(t + 0.25);
      osc.stop(t + 0.25);
    } catch (e) {}
  }

  /**
   * Impacto cortante de combate visceral (anim_attack)
   */
  playAttack() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.16);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    } catch (e) {}
  }

  /**
   * Lamento sombrio e queda fatal (anim_death)
   */
  playDeath() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(35, t + 0.55);

      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    } catch (e) {}
  }

  /**
   * Convocação Solene de Criatura (Invocação Rúnica com subgrave e harmônico ascendente)
   */
  playSummon() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;

      // 1. Sub-grave primordial ascendente
      const oscSub = this.ctx.createOscillator();
      const gainSub = this.ctx.createGain();
      oscSub.type = "sine";
      oscSub.frequency.setValueAtTime(110, t);
      oscSub.frequency.exponentialRampToValueAtTime(220, t + 0.35);

      gainSub.gain.setValueAtTime(0.25, t);
      gainSub.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      oscSub.connect(gainSub);
      gainSub.connect(this.ctx.destination);
      oscSub.start(t);
      oscSub.stop(t + 0.45);

      // 2. Harmônico rúnico místico (Lá menor aberto)
      const oscHarm = this.ctx.createOscillator();
      const gainHarm = this.ctx.createGain();
      oscHarm.type = "triangle";
      oscHarm.frequency.setValueAtTime(440, t + 0.08);
      oscHarm.frequency.exponentialRampToValueAtTime(659.25, t + 0.4);

      gainHarm.gain.setValueAtTime(0.001, t);
      gainHarm.gain.setValueAtTime(0.18, t + 0.08);
      gainHarm.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

      oscHarm.connect(gainHarm);
      gainHarm.connect(this.ctx.destination);
      oscHarm.start(t + 0.08);
      oscHarm.stop(t + 0.55);
    } catch (e) {}
  }

  /**
   * Rejeição Rúnica / Bloqueio / Falta de Recursos ou Teto Habitacional
   * Dissonância dupla áspera com corte baixo para feedback imediato e inequívoco
   */
  playDenied() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "sawtooth";

      // Intervalo dissonante (segunda menor áspera: 150Hz e 141Hz)
      osc1.frequency.setValueAtTime(150, t);
      osc1.frequency.exponentialRampToValueAtTime(60, t + 0.14);

      osc2.frequency.setValueAtTime(141, t);
      osc2.frequency.exponentialRampToValueAtTime(56, t + 0.14);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.14);
      osc2.stop(t + 0.14);
    } catch (e) {}
  }

  playError() {
    this.playDenied();
  }

  /**
   * Pingo cristalino de recurso depositado por servos (Madeira, Alimento, Ossos)
   * Extremamente rápido e musical para não fatigar em coletas sucessivas
   */
  playResourceGain() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      // C6 (1046.5Hz) com micro-queda exponencial
      osc.frequency.setValueAtTime(1046.5, t);
      osc.frequency.exponentialRampToValueAtTime(1318.5, t + 0.04);

      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.08);
    } catch (e) {}
  }

  /**
   * Fanfarra mística de marco de progresso (Bit Milestone Conquistado)
   */
  playMilestoneUnlock() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const notas = [261.63, 311.13, 392.00, 466.16, 523.25]; // Dó Menor com 7ª e oitava

      notas.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = t + idx * 0.08;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(start);
        osc.stop(start + 0.6);
      });
    } catch (e) {}
  }

  /**
   * Clique seco e tátil de alternância de ferramenta / orbe
   */
  playToolSwitch() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, t);
      osc.frequency.exponentialRampToValueAtTime(500, t + 0.03);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.03);
    } catch (e) {}
  }

  /**
   * Ressonância fúnebre oca ao resgatar/arrastar um cadáver
   */
  playCorpseCollect() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(95, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.28);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.28);
    } catch (e) {}
  }

  /**
   * Pulso de foco de inspeção cultural (Modo Lupa)
   */
  playInspect() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.06);

      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.12);
    } catch (e) {}
  }

  /**
   * Ressonância eólica do ciclo celestial (Dia / Noite)
   */
  playCelestial() {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.exponentialRampToValueAtTime(65, t + 0.8);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.8);
    } catch (e) {}
  }
}

export const SoundSystem = new SoundSystemClass();
