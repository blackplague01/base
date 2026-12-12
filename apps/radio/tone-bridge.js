/**
 * 🎻 TONE SF2 ORCHESTRAL TRANSMUTER & BRIDGE (v1.0)
 * Transmuta as partituras procedurais do Códex (Velvet Champion, Mourning Abyss, etc.)
 * para serem executadas com instrumentos acústicos reais (WebAudioFont SoundFonts).
 *
 * Mapeamento:
 * - inst_Harp / inst_Piano   ➔ Cravo Barroco (_tone_0060) ou Cello (_tone_0420)
 * - inst_Lead                ➔ Violoncelo Acústico Solo (_tone_0420) ou Cravo
 * - inst_Strings             ➔ Slow Strings Orquestrais (_tone_0440)
 * - inst_Pad / inst_Drone    ➔ Órgão de Tubos de Catedral (_tone_0190) ou Coro (_tone_0520)
 * - inst_Brass               ➔ Ensemble de Cordas Fortes + Órgão
 * - inst_CathedralOrgan      ➔ Órgão de Tubos (_tone_0190)
 * - inst_GothicHarpsichord   ➔ Cravo Barroco (_tone_0060)
 * - inst_GreatCello          ➔ Violoncelo Solo (_tone_0420)
 * - inst_SpectralChoir       ➔ Coro Sacro (_tone_0520)
 * - inst_AbyssalBell         ➔ Sinos Tubulares de Bronze (_tone_0140)
 * - inst_Kick / Bateria      ➔ Tímpanos Rituais (_tone_0470) + Sub-kick analógico
 */

class ToneSF2Bridge {
  constructor() {
    this.enabled = true; // Ativo por padrão
    this.soloist = 'auto'; // 'auto', 'cello', 'harpsichord', 'organ', 'choir', 'bells'
    this.fontPlayer = null;
    this.activeAudios = new Set();
  }

  getPlayer() {
    if (!this.fontPlayer && typeof window.WebAudioFontPlayer !== 'undefined') {
      this.fontPlayer = new window.WebAudioFontPlayer();
    }
    return this.fontPlayer;
  }

  freqToMidi(freq) {
    if (typeof freq !== 'number' || isNaN(freq) || freq <= 0) return 60;
    const midi = Math.round(12 * Math.log2(freq / 440) + 69);
    return Math.max(12, Math.min(110, midi));
  }

  getPreset(name) {
    const map = {
      organ: window._tone_0190_GeneralUserGS_sf2_file,
      harpsichord: window._tone_0060_GeneralUserGS_sf2_file,
      cello: window._tone_0420_GeneralUserGS_sf2_file,
      strings: window._tone_0440_GeneralUserGS_sf2_file,
      choir: window._tone_0520_GeneralUserGS_sf2_file,
      bells: window._tone_0140_GeneralUserGS_sf2_file,
      timpani: window._tone_0470_GeneralUserGS_sf2_file
    };
    return map[name] || null;
  }

  resolveSoloistPreset(defaultType = 'harpsichord') {
    if (this.soloist && this.soloist !== 'auto') {
      const custom = this.getPreset(this.soloist);
      if (custom) return custom;
    }
    return this.getPreset(defaultType);
  }

  /**
   * Transmuta uma instância de AudioSystem para tocar via Tone SF2 SoundFonts
   */
  transmute(audioSystem) {
    if (!audioSystem || typeof audioSystem !== 'object') return;

    // Se já estiver transmutado, não re-encapsula
    if (audioSystem.__isToneTransmuted) {
      audioSystem.__toneEnabled = this.enabled;
      audioSystem.__toneSoloist = this.soloist;
      return;
    }

    const self = this;
    const orig = {};
    const instrumentNames = [
      'inst_Harp',
      'inst_Piano',
      'inst_Lead',
      'inst_Strings',
      'inst_Pad',
      'inst_Drone',
      'inst_Brass',
      'inst_FuneralOrgan',
      'inst_CathedralOrgan',
      'inst_GothicHarpsichord',
      'inst_GreatCello',
      'inst_SpectralChoir',
      'inst_DungeonChoir',
      'inst_AbyssalBell',
      'inst_GlassBell',
      'inst_ShatteredBell',
      'inst_BitBell',
      'inst_Kick',
      'inst_DoomKick',
      'inst_BattleDrums'
    ];

    // Guarda referências dos métodos originais
    instrumentNames.forEach(fnName => {
      if (typeof audioSystem[fnName] === 'function') {
        orig[fnName] = audioSystem[fnName].bind(audioSystem);
      }
    });

    audioSystem.__originalMethods = orig;
    audioSystem.__isToneTransmuted = true;
    audioSystem.__toneEnabled = this.enabled;
    audioSystem.__toneSoloist = this.soloist;

    function playWavetable(ctx, target, preset, time, midiPitch, duration, volume) {
      const player = self.getPlayer();
      if (player && ctx && target && preset) {
        try {
          player.queueWaveTable(ctx, target, preset, time, midiPitch, duration, volume);
          return true;
        } catch (err) {
          console.warn("Falha ao enfileirar wavetable:", err);
        }
      }
      return false;
    }

    // 1. HARP / PIANO ➔ Cravo Barroco ou Soloist
    if (orig.inst_Harp || audioSystem.inst_Harp) {
      audioSystem.inst_Harp = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Harp ? orig.inst_Harp(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const preset = self.resolveSoloistPreset('harpsichord');
        const vol = customVol || 0.42;
        const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 1.2, vol);
        if (!success && orig.inst_Harp) orig.inst_Harp(f, t, d, customVol);
      };
    }

    if (orig.inst_Piano || audioSystem.inst_Piano) {
      audioSystem.inst_Piano = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Piano ? orig.inst_Piano(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const preset = self.resolveSoloistPreset('harpsichord');
        const vol = customVol || 0.45;
        const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 1.0, vol);
        if (!success && orig.inst_Piano) orig.inst_Piano(f, t, d, customVol);
      };
    }

    // 2. LEAD ➔ Violoncelo Acústico Expressivo ou Soloist
    if (orig.inst_Lead || audioSystem.inst_Lead) {
      audioSystem.inst_Lead = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Lead ? orig.inst_Lead(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const preset = self.resolveSoloistPreset('cello');
        const vol = customVol || 0.52;
        const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 1.8, vol);
        if (!success && orig.inst_Lead) orig.inst_Lead(f, t, d, customVol);
      };
    }

    // 3. STRINGS ➔ Slow Strings Orquestrais
    if (orig.inst_Strings || audioSystem.inst_Strings) {
      audioSystem.inst_Strings = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Strings ? orig.inst_Strings(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const preset = self.getPreset('strings');
        const vol = customVol || 0.32;
        const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 2.5, vol);
        if (!success && orig.inst_Strings) orig.inst_Strings(f, t, d, customVol);
      };
    }

    // 4. PAD ➔ Órgão de Tubos de Catedral + Coro de Almas
    if (orig.inst_Pad || audioSystem.inst_Pad) {
      audioSystem.inst_Pad = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Pad ? orig.inst_Pad(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const organPreset = self.getPreset('organ');
        const choirPreset = self.getPreset('choir');
        const vol = customVol || 0.28;
        
        let success = false;
        if (organPreset) {
          success = playWavetable(this.ctx, this.musicBus || this.masterGain, organPreset, t, midi, d || 3.0, vol * 0.7);
        }
        if (choirPreset) {
          playWavetable(this.ctx, this.musicBus || this.masterGain, choirPreset, t, midi, d || 3.0, vol * 0.4);
        }
        if (!success && orig.inst_Pad) orig.inst_Pad(f, t, d, customVol);
      };
    }

    // 5. DRONE ➔ Órgão de Tubos em Registro Grave + Cello Sub
    if (orig.inst_Drone || audioSystem.inst_Drone) {
      audioSystem.inst_Drone = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Drone ? orig.inst_Drone(f, t, d, customVol) : null;
        const midi = Math.max(24, Math.min(48, self.freqToMidi(f))); // Mantém nos graves nobres
        const organPreset = self.getPreset('organ');
        const celloPreset = self.getPreset('cello');
        const vol = customVol || 0.35;

        let success = false;
        if (organPreset) {
          success = playWavetable(this.ctx, this.musicBus || this.masterGain, organPreset, t, midi, d || 4.0, vol * 0.8);
        }
        if (celloPreset) {
          playWavetable(this.ctx, this.musicBus || this.masterGain, celloPreset, t, midi, d || 4.0, vol * 0.4);
        }
        if (!success && orig.inst_Drone) orig.inst_Drone(f, t, d, customVol);
      };
    }

    // 6. BRASS ➔ Tutti de Cordas & Clímax de Órgão
    if (orig.inst_Brass || audioSystem.inst_Brass) {
      audioSystem.inst_Brass = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_Brass ? orig.inst_Brass(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const stringsPreset = self.getPreset('strings');
        const organPreset = self.getPreset('organ');
        const vol = customVol || 0.38;

        let success = false;
        if (stringsPreset) {
          success = playWavetable(this.ctx, this.musicBus || this.masterGain, stringsPreset, t, midi, d || 2.0, vol);
        }
        if (organPreset) {
          playWavetable(this.ctx, this.musicBus || this.masterGain, organPreset, t, midi + 12, d || 2.0, vol * 0.4);
        }
        if (!success && orig.inst_Brass) orig.inst_Brass(f, t, d, customVol);
      };
    }

    // 7. ÓRGÃOS EXPLÍCITOS
    ['inst_FuneralOrgan', 'inst_CathedralOrgan'].forEach(fn => {
      if (orig[fn] || audioSystem[fn]) {
        audioSystem[fn] = function(f, t, d, customVol) {
          if (!audioSystem.__toneEnabled) return orig[fn] ? orig[fn](f, t, d, customVol) : null;
          const midi = self.freqToMidi(f);
          const preset = self.getPreset('organ');
          const vol = customVol || 0.48;
          const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 2.5, vol);
          if (!success && orig[fn]) orig[fn](f, t, d, customVol);
        };
      }
    });

    // 8. CRAVO EXPLÍCITO
    if (orig.inst_GothicHarpsichord || audioSystem.inst_GothicHarpsichord) {
      audioSystem.inst_GothicHarpsichord = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_GothicHarpsichord ? orig.inst_GothicHarpsichord(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const preset = self.getPreset('harpsichord');
        const vol = customVol || 0.45;
        const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 1.2, vol);
        if (!success && orig.inst_GothicHarpsichord) orig.inst_GothicHarpsichord(f, t, d, customVol);
      };
    }

    // 9. VIOLONCELO EXPLÍCITO
    if (orig.inst_GreatCello || audioSystem.inst_GreatCello) {
      audioSystem.inst_GreatCello = function(f, t, d, customVol) {
        if (!audioSystem.__toneEnabled) return orig.inst_GreatCello ? orig.inst_GreatCello(f, t, d, customVol) : null;
        const midi = self.freqToMidi(f);
        const preset = self.getPreset('cello');
        const vol = customVol || 0.50;
        const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 2.2, vol);
        if (!success && orig.inst_GreatCello) orig.inst_GreatCello(f, t, d, customVol);
      };
    }

    // 10. CORO EXPLÍCITO
    ['inst_SpectralChoir', 'inst_DungeonChoir'].forEach(fn => {
      if (orig[fn] || audioSystem[fn]) {
        audioSystem[fn] = function(f, t, d, customVol) {
          if (!audioSystem.__toneEnabled) return orig[fn] ? orig[fn](f, t, d, customVol) : null;
          const midi = self.freqToMidi(f);
          const preset = self.getPreset('choir');
          const vol = customVol || 0.40;
          const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 3.0, vol);
          if (!success && orig[fn]) orig[fn](f, t, d, customVol);
        };
      }
    });

    // 11. SINOS EXPLÍCITOS
    ['inst_AbyssalBell', 'inst_GlassBell', 'inst_ShatteredBell', 'inst_BitBell'].forEach(fn => {
      if (orig[fn] || audioSystem[fn]) {
        audioSystem[fn] = function(f, t, d, customVol) {
          if (!audioSystem.__toneEnabled) return orig[fn] ? orig[fn](f, t, d, customVol) : null;
          const midi = self.freqToMidi(f);
          const preset = self.getPreset('bells');
          const vol = customVol || 0.48;
          const success = playWavetable(this.ctx, this.musicBus || this.masterGain, preset, t, midi, d || 2.5, vol);
          if (!success && orig[fn]) orig[fn](f, t, d, customVol);
        };
      }
    });

    // 12. PERCUSSÃO / BUMBO ➔ Tímpanos Rituais + Sub-Kick original
    ['inst_Kick', 'inst_DoomKick', 'inst_BattleDrums'].forEach(fn => {
      if (orig[fn] || audioSystem[fn]) {
        audioSystem[fn] = function(t) {
          if (audioSystem.__toneEnabled) {
            const timpaniPreset = self.getPreset('timpani');
            if (timpaniPreset) {
              playWavetable(this.ctx, this.musicBus || this.masterGain, timpaniPreset, t, 36, 1.2, 0.45);
            }
          }
          // Dispara também o kick analógico original para garantir o soco nos sub-graves
          if (orig[fn]) orig[fn](t);
        };
      }
    });

    console.log("🕯️ [ToneBridge] AudioSystem transmutado com sucesso para Orquestra Tone SF2!");
  }

  /**
   * Restaura os métodos de sintetizador originais de um AudioSystem
   */
  restore(audioSystem) {
    if (!audioSystem || !audioSystem.__originalMethods) return;
    Object.keys(audioSystem.__originalMethods).forEach(fnName => {
      audioSystem[fnName] = audioSystem.__originalMethods[fnName];
    });
    audioSystem.__isToneTransmuted = false;
    audioSystem.__toneEnabled = false;
    console.log("⚡ [ToneBridge] AudioSystem restaurado para Síntese Crua Vintage.");
  }
}

window.ToneBridge = new ToneSF2Bridge();
