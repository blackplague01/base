/**
 * 🌌 O FORJADOR DE SALMOS DO ABISMO · MOTOR PROCEDURAL ALQUÍMICO (v3.2 - TECIDO CONTÍNUO)
 * 
 * ARQUITETURA DE ARRANJO DINÂMICO & PULSO RÍTMICO ININTERRUPTO
 * - Eliminação total do "efeito acorde bloco com pausa".
 * - Arpejo perpétuo contínuo em 8 colcheias por compasso (Cravo/Cordas).
 * - Linha de baixo rítmica em semínimas (Saw Bass + Cello) amarrada ao pulso.
 * - Cadência de marcha ritual do Bumbo (Groove contínuo nos tempos 1, 2, 3 e 4).
 * - Ligadura de órgão e coro (Legato contínuo) conectando as transições harmônicas.
 */

class AlchemyPsalmForge {
  constructor() {
    this.ctx = null;
    this.fontPlayer = null;
    this.synthGain = null;
    this.subBassGain = null;
    this.kickGain = null;
    this.reverbConvolver = null;
    this.currentPiece = null;

    // Estado do Player
    this.isPlaying = false;
    this.isPaused = false;
    this.playbackStartTime = 0;
    this.pausedAtOffset = 0;
    this.schedulerTimer = null;
    this.currentScheduledNoteIndex = 0;
    this.activeVoiceCount = 0;

    // Visualizador Canvas
    this.canvas = null;
    this.canvasCtx = null;
    this.visualNotes = [];
    this.animFrameId = null;

    // Mapeamento dos instrumentos para resolução dinâmica de window[...]
    this.instrumentVarMap = {
      organ: '_tone_0190_GeneralUserGS_sf2_file',
      harpsichord: '_tone_0060_GeneralUserGS_sf2_file',
      cello: '_tone_0420_GeneralUserGS_sf2_file',
      strings: '_tone_0440_GeneralUserGS_sf2_file',
      choir: '_tone_0520_GeneralUserGS_sf2_file',
      bells: '_tone_0140_GeneralUserGS_sf2_file',
      timpani: '_tone_0470_GeneralUserGS_sf2_file'
    };

    // Cores dos instrumentos para o Canvas
    this.instColors = {
      organ: '#818cf8',
      choir: '#38bdf8',
      cello: '#dc2626',
      harpsichord: '#c9a227',
      bells: '#f8fafc',
      timpani: '#d97706',
      sawbass: '#ec4899',
      kick: '#f43f5e'
    };

    // Vocabulário de Títulos Heráldicos
    this.nameLexicon = {
      prefixos: [
        'Liturgia', 'Salmo', 'Lamento', 'Cântico', 'Elegia', 
        'Missa Fúnebre', 'Requiem', 'Ode Sombria', 'Prece Proibida', 'Balada'
      ],
      sufixos: [
        'das Lágrimas Esquecidas', 'da Sécula Maldita', 'dos Vitrais Cinzentos',
        'da Cripta Profanada', 'dos Ossos Errantes', 'do Abismo Silencioso',
        'do Campeão Sem Nome', 'da Catedral Submersa', 'do Vazio Imortal', 'do Talho Sagrado'
      ]
    };

    // Tonalidades Fundamentais MIDI
    this.rootPitchMap = {
      'C': 36, // Dó 2
      'D': 38, // Ré 2
      'E': 40, // Mi 2
      'G': 43, // Sol 2
      'A': 45, // Lá 2
      'B': 47  // Si 2
    };

    // Modos Harmônicos com Dicionário Expandido de Acordes
    this.modes = {
      harmonic_minor: {
        name: 'Menor Harmônica',
        scale: [0, 2, 3, 5, 7, 8, 11],
        chords: [
          { name: 'i (Dm9)', rootOffset: 0, intervals: [0, 3, 7, 14] },
          { name: 'iv (Gm7)', rootOffset: 5, intervals: [5, 8, 12, 15] },
          { name: 'bVI (Bb maj7)', rootOffset: 8, intervals: [8, 12, 15, 19] },
          { name: 'ii° (Edim)', rootOffset: 2, intervals: [2, 5, 8, 12] },
          { name: 'V7 (A7 b9)', rootOffset: 7, intervals: [7, 11, 14, 18] },
          { name: 'bIII+ (Faug)', rootOffset: 3, intervals: [3, 7, 12, 15] },
          { name: 'vii° (C#dim)', rootOffset: 11, intervals: [11, 14, 17, 20] },
          { name: 'iv sus4 (G sus4)', rootOffset: 5, intervals: [5, 10, 12, 17] }
        ]
      },
      phrygian: {
        name: 'Frígia do Vazio',
        scale: [0, 1, 3, 5, 7, 8, 10],
        chords: [
          { name: 'i (Dm7)', rootOffset: 0, intervals: [0, 3, 7, 10] },
          { name: 'bII (Eb maj7)', rootOffset: 1, intervals: [1, 5, 8, 12] },
          { name: 'iv (Gm)', rootOffset: 5, intervals: [5, 8, 12, 15] },
          { name: 'bVI (Bb)', rootOffset: 8, intervals: [8, 12, 15, 17] },
          { name: 'bVII (C7)', rootOffset: 10, intervals: [10, 14, 17, 20] },
          { name: 'bIII (F add9)', rootOffset: 3, intervals: [3, 7, 10, 14] },
          { name: 'v° (Adim)', rootOffset: 7, intervals: [7, 10, 13, 17] },
          { name: 'bII sus2 (Eb sus2)', rootOffset: 1, intervals: [1, 3, 8, 13] }
        ]
      },
      dorian: {
        name: 'Dórica Melancólica',
        scale: [0, 2, 3, 5, 7, 9, 10],
        chords: [
          { name: 'i (Dm9)', rootOffset: 0, intervals: [0, 3, 7, 14] },
          { name: 'IV (G7 dórico)', rootOffset: 5, intervals: [5, 9, 12, 15] },
          { name: 'bIII (F maj7)', rootOffset: 3, intervals: [3, 7, 10, 14] },
          { name: 'v (Am7)', rootOffset: 7, intervals: [7, 10, 14, 17] },
          { name: 'bVII (C add9)', rootOffset: 10, intervals: [10, 14, 17, 21] },
          { name: 'ii (Em7)', rootOffset: 2, intervals: [2, 5, 9, 12] },
          { name: 'vi° (Bdim)', rootOffset: 9, intervals: [9, 12, 15, 18] },
          { name: 'IV sus2 (G sus2)', rootOffset: 5, intervals: [5, 7, 12, 16] }
        ]
      },
      funeral_doom: {
        name: 'Funeral Doom',
        scale: [0, 1, 3, 6, 7, 8, 11],
        chords: [
          { name: 'i (Dm-abyss)', rootOffset: 0, intervals: [0, 3, 7, 12] },
          { name: 'bV (Ab/Trítono)', rootOffset: 6, intervals: [6, 10, 13, 18] },
          { name: 'bII (Eb opressão)', rootOffset: 1, intervals: [1, 5, 8, 13] },
          { name: 'iv (Gm lento)', rootOffset: 5, intervals: [5, 8, 12, 17] },
          { name: 'vii° (C#dim)', rootOffset: 11, intervals: [11, 14, 17, 21] },
          { name: 'bVI (Bb5)', rootOffset: 8, intervals: [8, 15, 20] }
        ]
      }
    };
  }

  /**
   * Inicialização do Contexto de Áudio e Barramentos
   */
  initAudio() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();

    if (window.WebAudioFontPlayer) {
      this.fontPlayer = new window.WebAudioFontPlayer();
    }

    // Barramento Master
    this.synthGain = this.ctx.createGain();
    this.synthGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

    // Barramento de Baixo de Serra (Saw Bass)
    this.subBassGain = this.ctx.createGain();
    this.subBassGain.gain.setValueAtTime(0.70, this.ctx.currentTime);

    // Barramento de Bumbo Ritual (Kick)
    this.kickGain = this.ctx.createGain();
    this.kickGain.gain.setValueAtTime(0.90, this.ctx.currentTime);

    // Reverb Convolucional de Catedral
    this.reverbConvolver = this.ctx.createConvolver();
    this.reverbConvolver.buffer = this._generateImpulse(4.5, 2.5);

    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.38, this.ctx.currentTime);

    // Conexões
    this.synthGain.connect(this.reverbConvolver);
    this.kickGain.connect(this.reverbConvolver);
    this.subBassGain.connect(this.reverbConvolver);

    this.reverbConvolver.connect(wetGain);
    wetGain.connect(this.ctx.destination);

    this.synthGain.connect(this.ctx.destination);
    this.subBassGain.connect(this.ctx.destination);
    this.kickGain.connect(this.ctx.destination);
  }

  _generateImpulse(durationSec = 4.5, decay = 2.5) {
    const rate = this.ctx ? this.ctx.sampleRate : 44100;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const env = Math.exp(-t * decay);
      left[i] = (Math.random() * 2 - 1) * env;
      right[i] = (Math.random() * 2 - 1) * env;
    }
    return impulse;
  }

  _getInstrumentData(key) {
    const varName = this.instrumentVarMap[key];
    if (!varName) return null;
    return window[varName] || null;
  }

  /**
   * 🥁 SÍNTESE DO BUMBO RITUAL (KICK SUB-DROP)
   */
  synthesizeKick(time, velocity = 0.8) {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(34, time + 0.12);

    gain.gain.setValueAtTime(velocity * 0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);

    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(320, time);
    clickGain.gain.setValueAtTime(velocity * 0.40, time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

    clickOsc.connect(clickGain);
    clickGain.connect(this.kickGain);

    osc.connect(gain);
    gain.connect(this.kickGain);

    osc.start(time);
    osc.stop(time + 0.40);
    clickOsc.start(time);
    clickOsc.stop(time + 0.03);

    this.visualNotes.push({
      x: this.canvas ? this.canvas.width : 1000,
      midi: 24,
      instrument: 'kick',
      color: this.instColors.kick,
      duration: 0.35,
      alpha: 1.0,
      size: 14
    });
  }

  /**
   * 🌫️ SÍNTESE DO BAIXO DE SERRA HARMÔNICO (SAW BASS PULSO)
   */
  synthesizeSawBass(midiPitch, time, durationSec, velocity = 0.6) {
    if (!this.ctx) return;

    const freq = 440 * Math.pow(2, (midiPitch - 69) / 12);
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, time);
    filter.frequency.exponentialRampToValueAtTime(80, time + durationSec * 0.7);
    filter.Q.setValueAtTime(3.5, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(velocity * 0.45, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + durationSec * 0.95);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.subBassGain);

    osc.start(time);
    osc.stop(time + durationSec);

    this.visualNotes.push({
      x: this.canvas ? this.canvas.width : 1000,
      midi: midiPitch,
      instrument: 'sawbass',
      color: this.instColors.sawbass,
      duration: durationSec,
      alpha: 0.85,
      size: 7
    });
  }

  /**
   * ⚔️ ETAPA 1: FORJAR COMPOSIÇÃO COM TECIDO RÍTMICO CONTÍNUO (SEM PAUSAS)
   */
  forgeComposition(params) {
    const { 
      altar, mood, root = 'D', pulse, ensemble, 
      soloist = 'auto', structure = 'balada', subbass = 'completo' 
    } = params;

    const rootPitch = this.rootPitchMap[root] || 38;
    const mode = this.modes[mood] || this.modes.harmonic_minor;
    
    // Métrica e BPM
    let bpm = 52;
    let beatsPerBar = 4;
    if (pulse === 'cortejo') { bpm = 38; beatsPerBar = 4; }
    else if (pulse === 'marcha') { bpm = 74; beatsPerBar = 4; }
    else if (pulse === 'valsa_macabra') { bpm = 48; beatsPerBar = 3; }
    else if (pulse === 'lamento_68') { bpm = 54; beatsPerBar = 6; }

    const secondsPerBeat = 60 / bpm;
    const secondsPerBar = secondsPerBeat * (beatsPerBar === 6 ? 3 : beatsPerBar);

    // ROTEIRO FORMAL DAS SEÇÕES
    let totalBars = 36;
    let movements = [];

    if (structure === 'preludio') {
      totalBars = 16;
      movements = [
        { name: 'I. Abertura do Altar (Intro)', startBar: 0, endBar: 3, role: 'intro' },
        { name: 'II. Tema Central (Estrofe)', startBar: 4, endBar: 7, role: 'verse' },
        { name: 'III. Clímax Solene (Refrão)', startBar: 8, endBar: 11, role: 'chorus' },
        { name: 'IV. Coda Cadencial', startBar: 12, endBar: 15, role: 'coda' }
      ];
    } else if (structure === 'salmo') {
      totalBars = 24;
      movements = [
        { name: 'I. Chamada das Sombras (Intro)', startBar: 0, endBar: 3, role: 'intro' },
        { name: 'II. Estrofe dos Condenados', startBar: 4, endBar: 7, role: 'verse' },
        { name: 'III. Refrão Sacro (Chorus I)', startBar: 8, endBar: 15, role: 'chorus' },
        { name: 'IV. Clímax dos Vitrais', startBar: 16, endBar: 19, role: 'climax' },
        { name: 'V. Coda do Abismo', startBar: 20, endBar: 23, role: 'coda' }
      ];
    } else if (structure === 'requiem') {
      totalBars = 32;
      movements = [
        { name: 'I. Entrada Fúnebre (Intro)', startBar: 0, endBar: 3, role: 'intro' },
        { name: 'II. Estrofe I (Lamento)', startBar: 4, endBar: 9, role: 'verse' },
        { name: 'III. Refrão da Morte (Chorus I)', startBar: 10, endBar: 15, role: 'chorus' },
        { name: 'IV. Solo / Ponte Modal', startBar: 16, endBar: 21, role: 'solo' },
        { name: 'V. Refrão Clímax (Chorus II)', startBar: 22, endBar: 27, role: 'climax' },
        { name: 'VI. Coda Cadencial', startBar: 28, endBar: 31, role: 'coda' }
      ];
    } else if (structure === 'sinfonia') {
      totalBars = 48;
      movements = [
        { name: 'I. Prelúdio das Cinzas', startBar: 0, endBar: 3, role: 'intro' },
        { name: 'II. Estrofe I (Tema)', startBar: 4, endBar: 11, role: 'verse' },
        { name: 'III. Refrão da Catedral (Chorus I)', startBar: 12, endBar: 19, role: 'chorus' },
        { name: 'IV. Estrofe II (Variação)', startBar: 20, endBar: 27, role: 'verse' },
        { name: 'V. O Solo dos Hereges (Ponte)', startBar: 28, endBar: 35, role: 'solo' },
        { name: 'VI. Refrão Monumental (Clímax)', startBar: 36, endBar: 43, role: 'climax' },
        { name: 'VII. O Repouso Eterno (Coda)', startBar: 44, endBar: 47, role: 'coda' }
      ];
    } else {
      totalBars = 64;
      movements = [
        { name: 'I. O Despertar da Cripta', startBar: 0, endBar: 7, role: 'intro' },
        { name: 'II. Estrofe I (Lamento)', startBar: 8, endBar: 15, role: 'verse' },
        { name: 'III. Refrão Sacro (Chorus I)', startBar: 16, endBar: 23, role: 'chorus' },
        { name: 'IV. Estrofe II (Contraponto)', startBar: 24, endBar: 31, role: 'verse' },
        { name: 'V. O Solo da Loucura (Bridge)', startBar: 32, endBar: 39, role: 'solo' },
        { name: 'VI. Refrão II (Apoteose)', startBar: 40, endBar: 47, role: 'chorus' },
        { name: 'VII. Clímax do Juízo Final (Tutti)', startBar: 48, endBar: 55, role: 'climax' },
        { name: 'VIII. Coda Abissal e Sino Fúnebre', startBar: 56, endBar: 63, role: 'coda' }
      ];
    }

    const totalDurationSec = totalBars * secondsPerBar;

    // Batismo Heráldico
    const pref = this.nameLexicon.prefixos[Math.floor(Math.random() * this.nameLexicon.prefixos.length)];
    const suf = this.nameLexicon.sufixos[Math.floor(Math.random() * this.nameLexicon.sufixos.length)];
    const opNumber = Math.floor(Math.random() * 88) + 1;
    const rootNameMap = { 'C': 'Dó', 'D': 'Ré', 'E': 'Mi', 'G': 'Sol', 'A': 'Lá', 'B': 'Si' };
    const pieceTitle = `${pref} ${suf}`;
    const pieceSubtitle = `Escrita em ${rootNameMap[root] || root} ${mode.name} a ${bpm} BPM (${beatsPerBar}/4) · ${movements.length} Movimentos (Op. ${opNumber})`;

    // Motivo Condutor de 4 Notas
    const motifDegrees = [
      0,
      mode.scale[Math.floor(Math.random() * 3) + 1],
      mode.scale[Math.floor(Math.random() * 2) + 3],
      mode.scale[Math.floor(Math.random() * 2) + 1]
    ];

    const allNoteEvents = [];
    const barEvents = [];
    let currentChordIndex = 0;

    const enableKick = subbass === 'completo' || subbass === 'somente_bumbo';
    const enableSaw = subbass === 'completo' || subbass === 'drone_serra';

    // Loop de Compassos
    for (let bar = 0; bar < totalBars; bar++) {
      const mov = movements.find((m) => bar >= m.startBar && bar <= m.endBar) || movements[0];

      // Progressão Harmônica Encadeada
      if (mov.role === 'intro') {
        currentChordIndex = 0;
      } else if (mov.role === 'verse') {
        const verseCycle = [0, 1, 2, 0];
        currentChordIndex = verseCycle[bar % verseCycle.length] % mode.chords.length;
      } else if (mov.role === 'chorus') {
        const chorusCycle = [2, 5, 4, 3, 0];
        currentChordIndex = chorusCycle[bar % chorusCycle.length] % mode.chords.length;
      } else if (mov.role === 'solo') {
        currentChordIndex = (bar * 2 + 1) % mode.chords.length;
      } else if (mov.role === 'climax') {
        currentChordIndex = (bar % 2 === 0) ? (mode.chords.length - 1) : 0;
      } else {
        currentChordIndex = 0;
      }

      const chord = mode.chords[currentChordIndex];
      const barStartTime = bar * secondsPerBar;

      // 1. 🥁 CADÊNCIA RÍTMICA DO BUMBO (O PASSO DA MARCHA SEM BURACo)
      if (enableKick) {
        if (mov.role === 'chorus') {
          // Refrão: Bumbo nos tempos 1 e 3, com ghost note no contratempo
          allNoteEvents.push({ type: 'kick', time: barStartTime, velocity: 0.88 });
          allNoteEvents.push({ type: 'kick', time: barStartTime + secondsPerBeat * 2, velocity: 0.72 });
          allNoteEvents.push({ type: 'kick', time: barStartTime + secondsPerBeat * 3.5, velocity: 0.45 });
        } else if (mov.role === 'climax') {
          // Clímax: Batida a cada tempo (1, 2, 3, 4) como marcha triunfal
          for (let b = 0; b < beatsPerBar; b++) {
            allNoteEvents.push({ 
              type: 'kick', 
              time: barStartTime + b * secondsPerBeat, 
              velocity: b === 0 ? 0.95 : 0.75 
            });
          }
        } else if (mov.role === 'verse') {
          // Estrofe: Pulso suave no tempo 1 e tempo 3
          allNoteEvents.push({ type: 'kick', time: barStartTime, velocity: 0.58 });
          allNoteEvents.push({ type: 'kick', time: barStartTime + secondsPerBeat * 2, velocity: 0.42 });
        }
      }

      // 2. 🌫️ BAIXO RÍTMICO EM SEMÍNIMAS (WALKING / OSTINATO BASS)
      if (enableSaw && mov.role !== 'intro') {
        const chordBassRoot = rootPitch - 12 + chord.rootOffset;
        const fifthPitch = chordBassRoot + 7;
        const octavePitch = chordBassRoot + 12;

        // Padrão de 4 tempos no baixo: Tônica -> Quinta -> Tônica/8ª -> Nota de aproximação
        const bassPattern = [
          { pitch: chordBassRoot, timeOffset: 0, dur: secondsPerBeat * 0.9 },
          { pitch: fifthPitch, timeOffset: secondsPerBeat, dur: secondsPerBeat * 0.85 },
          { pitch: octavePitch, timeOffset: secondsPerBeat * 2, dur: secondsPerBeat * 0.9 },
          { pitch: chordBassRoot + 2, timeOffset: secondsPerBeat * 3, dur: secondsPerBeat * 0.8 }
        ];

        bassPattern.forEach(bp => {
          allNoteEvents.push({
            type: 'sawbass',
            pitch: bp.pitch,
            time: barStartTime + bp.timeOffset,
            duration: bp.dur,
            velocity: (mov.role === 'chorus' || mov.role === 'climax') ? 0.72 : 0.45
          });
        });
      }

      // 3. 🗝️ ARPEJO PERPÉTUO EM COLCHEIAS (O TECIDO QUE PREENCHE O COMPASSO INTEIRO)
      const hasHarpsichord = soloist === 'harpsichord' || ensemble === 'camara' || ensemble === 'juizo_final' || ensemble === 'liturgia';
      if (hasHarpsichord && (mov.role === 'verse' || mov.role === 'chorus' || mov.role === 'solo' || mov.role === 'climax')) {
        // Padrão de 8 passos por compasso: sobe e desce pelas notas do acorde
        const pitchesInChord = chord.intervals.map(i => rootPitch + 24 + i);
        const arpeggioPattern = [
          pitchesInChord[0],
          pitchesInChord[1] || pitchesInChord[0] + 3,
          pitchesInChord[2] || pitchesInChord[0] + 7,
          pitchesInChord[3] || pitchesInChord[0] + 12,
          pitchesInChord[2] || pitchesInChord[0] + 7,
          pitchesInChord[1] || pitchesInChord[0] + 3,
          pitchesInChord[0],
          (pitchesInChord[0] + 2) // Nota de passagem
        ];

        const stepTime = secondsPerBar / 8;
        for (let s = 0; s < 8; s++) {
          allNoteEvents.push({
            type: 'soundfont',
            instrument: 'harpsichord',
            pitch: arpeggioPattern[s % arpeggioPattern.length],
            time: barStartTime + s * stepTime,
            duration: stepTime * 0.92,
            volume: mov.role === 'chorus' ? 0.58 : 0.46
          });
        }
      }

      // 4. ⛪ ÓRGÃO DE TUBOS (LEGATO CONTÍNUO COM LIGADURA CROSSFADE)
      const hasOrgan = soloist === 'organ' || ensemble === 'liturgia' || ensemble === 'juizo_final';
      if (hasOrgan && mov.role !== 'intro') {
        chord.intervals.forEach((interval) => {
          allNoteEvents.push({
            type: 'soundfont',
            instrument: 'organ',
            pitch: rootPitch + 12 + interval,
            time: barStartTime,
            duration: secondsPerBar * 1.04, // Ligadura sutil sobre a barra de compasso
            volume: soloist === 'organ' ? 0.72 : ((mov.role === 'chorus' || mov.role === 'climax') ? 0.62 : 0.44)
          });
        });
      }

      // 5. 👻 CORO SACRO (SUSTENTAÇÃO POLIFÔNICA NO REFRÃO E CLÍMAX)
      const hasChoir = soloist === 'choir' || (ensemble === 'liturgia' || ensemble === 'juizo_final') && (mov.role === 'chorus' || mov.role === 'climax');
      if (hasChoir) {
        const rootInterval = chord.intervals[0] || 0;
        const fifthInterval = chord.intervals[2] || 7;
        allNoteEvents.push({
          type: 'soundfont',
          instrument: 'choir',
          pitch: rootPitch + 24 + rootInterval,
          time: barStartTime,
          duration: secondsPerBar * 1.04,
          volume: soloist === 'choir' ? 0.68 : 0.48
        });
        allNoteEvents.push({
          type: 'soundfont',
          instrument: 'choir',
          pitch: rootPitch + 24 + fifthInterval,
          time: barStartTime,
          duration: secondsPerBar * 1.04,
          volume: soloist === 'choir' ? 0.62 : 0.42
        });
      }

      // 6. 🎻 VIOLONCELO SOLO (LAMENTO EXPRESSIVO COM ANACRUSE E CONTRAPONTO)
      const hasCello = soloist === 'cello' || ensemble === 'herege' || ensemble === 'camara' || ensemble === 'juizo_final';
      if (hasCello && (mov.role === 'intro' || mov.role === 'verse' || mov.role === 'solo' || mov.role === 'coda' || soloist === 'cello')) {
        const noteIndex = bar % 4;
        const degree = motifDegrees[noteIndex];
        
        // Frase 1: Entrada suave no tempo 0.5 (respiração da frase)
        allNoteEvents.push({
          type: 'soundfont',
          instrument: 'cello',
          pitch: rootPitch + 12 + degree,
          time: barStartTime + (noteIndex === 0 ? 0 : secondsPerBeat * 0.5),
          duration: secondsPerBeat * 2.2,
          volume: soloist === 'cello' ? 0.84 : 0.72
        });

        // Frase 2: Resposta melódica no tempo 2.5 conduzindo ao fim do compasso
        if (mov.role === 'solo' || soloist === 'cello' || mov.role === 'verse') {
          const secondDegree = mode.scale[(degree + 2) % mode.scale.length];
          allNoteEvents.push({
            type: 'soundfont',
            instrument: 'cello',
            pitch: rootPitch + 12 + secondDegree,
            time: barStartTime + secondsPerBeat * 2.5,
            duration: secondsPerBeat * 1.3,
            volume: soloist === 'cello' ? 0.78 : 0.64
          });
        }
      }

      // 7. 🔔 SINOS TUBULARES (ACENTOS MÍSTICOS ESPARSOS)
      const hasBells = ensemble === 'liturgia' || ensemble === 'juizo_final';
      if (hasBells && (mov.role === 'chorus' || mov.role === 'climax' || mov.role === 'coda')) {
        if (bar % 2 === 0) {
          allNoteEvents.push({
            type: 'soundfont',
            instrument: 'bells',
            pitch: rootPitch + 36,
            time: barStartTime,
            duration: secondsPerBeat * 4,
            volume: 0.65
          });
        }
      }

      // 8. 🥁 TÍMPANOS RITUAIS (NO CLÍMAX DA PEÇA)
      const hasTimpani = ensemble === 'juizo_final' && mov.role === 'climax';
      if (hasTimpani) {
        allNoteEvents.push({
          type: 'soundfont',
          instrument: 'timpani',
          pitch: rootPitch,
          time: barStartTime,
          duration: 1.8,
          volume: 0.80
        });
      }

      barEvents.push({
        barIndex: bar,
        movement: mov,
        chord: chord,
        startTime: barStartTime,
        duration: secondsPerBar
      });
    }

    allNoteEvents.sort((a, b) => a.time - b.time);

    this.currentPiece = {
      id: `alquimia-${Date.now()}`,
      params,
      title: pieceTitle,
      subtitle: pieceSubtitle,
      mode: mode.name,
      root: root,
      bpm: bpm,
      beatsPerBar: beatsPerBar,
      totalBars: totalBars,
      totalDurationSec: totalDurationSec,
      movements: movements,
      bars: barEvents,
      notes: allNoteEvents,
      timestamp: new Date().toISOString()
    };

    return this.currentPiece;
  }

  /**
   * 🎹 ETAPA 2: REPRODUÇÃO VIA SCHEDULER DE LOOKAHEAD
   */
  playPiece(offsetSec = 0) {
    if (!this.currentPiece) return;
    this.initAudio();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.playbackStartTime = this.ctx.currentTime - offsetSec;

    this.currentScheduledNoteIndex = 0;
    while (
      this.currentScheduledNoteIndex < this.currentPiece.notes.length &&
      this.currentPiece.notes[this.currentScheduledNoteIndex].time < offsetSec
    ) {
      this.currentScheduledNoteIndex++;
    }

    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => {
      if (!this.isPlaying) return;

      const elapsed = this.ctx.currentTime - this.playbackStartTime;
      if (elapsed >= this.currentPiece.totalDurationSec) {
        this.stopPiece();
        return;
      }

      const lookaheadWindow = elapsed + 0.15;
      while (
        this.currentScheduledNoteIndex < this.currentPiece.notes.length &&
        this.currentPiece.notes[this.currentScheduledNoteIndex].time <= lookaheadWindow
      ) {
        const ev = this.currentPiece.notes[this.currentScheduledNoteIndex];
        const scheduledTime = this.playbackStartTime + ev.time;

        if (ev.type === 'kick') {
          this.synthesizeKick(scheduledTime, ev.velocity);
        } else if (ev.type === 'sawbass') {
          this.synthesizeSawBass(ev.pitch, scheduledTime, ev.duration, ev.velocity);
        } else {
          this._triggerSoundFontNote(
            ev.instrument,
            ev.pitch,
            scheduledTime,
            ev.duration,
            ev.volume
          );
        }

        this.currentScheduledNoteIndex++;
      }

      this.updatePlaybackUI(elapsed);
    }, 40);
  }

  _triggerSoundFontNote(instrumentKey, midiPitch, time, durationSec, volume) {
    if (!this.ctx || !this.fontPlayer) return;
    const instData = this._getInstrumentData(instrumentKey);
    if (!instData) return;

    try {
      this.fontPlayer.queueWaveTable(
        this.ctx,
        this.synthGain,
        instData,
        time,
        midiPitch,
        durationSec,
        volume
      );

      const color = this.instColors[instrumentKey] || '#ffffff';
      this.visualNotes.push({
        x: this.canvas ? this.canvas.width : 1000,
        midi: midiPitch,
        instrument: instrumentKey,
        color: color,
        duration: durationSec,
        alpha: 1.0,
        size: Math.max(3, Math.min(8, volume * 10))
      });

      this.activeVoiceCount++;
      setTimeout(() => {
        this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
      }, durationSec * 1000);
    } catch (err) {
      console.warn("Erro ao emitir nota:", err);
    }
  }

  pausePiece() {
    if (!this.isPlaying || this.isPaused) return;
    this.isPaused = true;
    this.isPlaying = false;
    this.pausedAtOffset = this.ctx.currentTime - this.playbackStartTime;

    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  stopPiece() {
    this.isPlaying = false;
    this.isPaused = false;
    this.pausedAtOffset = 0;
    this.currentScheduledNoteIndex = 0;

    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    this.updatePlaybackUI(0);

    const btnPlayText = document.getElementById('play-pause-text');
    const btnPlayIcon = document.getElementById('play-pause-icon');
    if (btnPlayText) btnPlayText.textContent = 'TOCAR OBRA FORJADA';
    if (btnPlayIcon) btnPlayIcon.textContent = '▶';

    const statusLog = document.getElementById('statusLog');
    if (statusLog) statusLog.textContent = '> PEÇA_FINALIZADA: A execução foi encerrada em repouso solene.';
  }

  updatePlaybackUI(elapsedSec) {
    if (!this.currentPiece) return;

    const total = this.currentPiece.totalDurationSec;
    const progressPercent = Math.min(100, (elapsedSec / total) * 100);

    const progressBar = document.getElementById('timeline-progress-bar');
    if (progressBar) progressBar.style.width = `${progressPercent}%`;

    const timeCurrent = document.getElementById('playback-time-current');
    const timeTotal = document.getElementById('playback-time-total');
    if (timeCurrent) timeCurrent.textContent = this.formatTime(elapsedSec);
    if (timeTotal) timeTotal.textContent = this.formatTime(total);

    const secondsPerBar = total / this.currentPiece.totalBars;
    const currentBar = Math.min(this.currentPiece.totalBars - 1, Math.floor(elapsedSec / secondsPerBar));
    const activeBarData = this.currentPiece.bars[currentBar];

    if (activeBarData) {
      const chordBadge = document.getElementById('telemetry-chord');
      const barBadge = document.getElementById('telemetry-bar');
      const notesBadge = document.getElementById('telemetry-notes');
      const movLabel = document.getElementById('timeline-current-movement');

      if (chordBadge) chordBadge.textContent = `ACORDE: ${activeBarData.chord.name}`;
      if (barBadge) barBadge.textContent = `COMPASSO: ${String(currentBar + 1).padStart(2, '0')} / ${this.currentPiece.totalBars}`;
      if (notesBadge) notesBadge.textContent = `VOZES ATIVAS: ${this.activeVoiceCount}`;
      if (movLabel) movLabel.textContent = activeBarData.movement.name;

      const segments = document.querySelectorAll('.timeline-segment');
      segments.forEach((seg, idx) => {
        const segData = this.currentPiece.movements[idx];
        if (segData && currentBar >= segData.startBar && currentBar <= segData.endBar) {
          seg.classList.add('active');
        } else {
          seg.classList.remove('active');
        }
      });
    }
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  initCanvas() {
    this.canvas = document.getElementById('score-canvas');
    if (!this.canvas) return;
    this.canvasCtx = this.canvas.getContext('2d');
    this.startCanvasRender();
  }

  startCanvasRender() {
    const render = () => {
      if (this.canvasCtx && this.canvas) {
        const ctx = this.canvasCtx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.fillStyle = 'rgba(7, 8, 14, 0.22)';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(201, 162, 39, 0.12)';
        ctx.lineWidth = 1;
        const staffLines = [45, 75, 105, 135, 165, 195];
        staffLines.forEach((y) => {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        });

        ctx.strokeStyle = 'rgba(220, 38, 38, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(120, 0);
        ctx.lineTo(120, h);
        ctx.stroke();

        const speed = 2.4;
        for (let i = this.visualNotes.length - 1; i >= 0; i--) {
          const n = this.visualNotes[i];
          n.x -= speed;

          const normalizedMidi = (n.midi - 24) / (84 - 24);
          const y = h - (normalizedMidi * (h - 60) + 30);

          ctx.save();
          ctx.globalAlpha = Math.max(0.1, n.alpha);
          ctx.fillStyle = n.color;
          ctx.shadowColor = n.color;
          ctx.shadowBlur = 10;

          ctx.beginPath();
          ctx.arc(n.x, y, n.size, 0, Math.PI * 2);
          ctx.fill();

          const tailLength = Math.min(120, n.duration * 25);
          ctx.strokeStyle = n.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(n.x, y);
          ctx.lineTo(n.x + tailLength, y);
          ctx.stroke();

          ctx.restore();

          if (n.x + tailLength < 0) {
            this.visualNotes.splice(i, 1);
          }
        }
      }
      this.animFrameId = requestAnimationFrame(render);
    };

    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    this.animFrameId = requestAnimationFrame(render);
  }
}

// Conexão dos Eventos no DOM
document.addEventListener('DOMContentLoaded', () => {
  const forge = new AlchemyPsalmForge();
  forge.initCanvas();

  const btnForge = document.getElementById('btn-forge-composition');
  const btnRandom = document.getElementById('btn-randomize-alchemy');
  const pieceCard = document.getElementById('forged-piece-card');

  const btnPlayPause = document.getElementById('btn-play-pause');
  const btnStop = document.getElementById('btn-stop-piece');
  const btnRestart = document.getElementById('btn-restart-piece');

  const btnConsecrate = document.getElementById('btn-consecrate-codex');
  const btnExportStudio = document.getElementById('btn-export-studio');
  const btnDownloadScore = document.getElementById('btn-download-score');
  const consecrateFeedback = document.getElementById('consecrate-feedback');

  const selectAltar = document.getElementById('filter-altar');
  const selectMood = document.getElementById('filter-mood');
  const selectRoot = document.getElementById('filter-root');
  const selectPulse = document.getElementById('filter-pulse');
  const selectEnsemble = document.getElementById('filter-ensemble');
  const selectSoloist = document.getElementById('filter-soloist');
  const selectStructure = document.getElementById('filter-structure');
  const selectSubbass = document.getElementById('filter-subbass');

  function getSelectedParams() {
    return {
      altar: selectAltar ? selectAltar.value : 'catedral',
      mood: selectMood ? selectMood.value : 'harmonic_minor',
      root: selectRoot ? selectRoot.value : 'D',
      pulse: selectPulse ? selectPulse.value : 'missa',
      ensemble: selectEnsemble ? selectEnsemble.value : 'liturgia',
      soloist: selectSoloist ? selectSoloist.value : 'auto',
      structure: selectStructure ? selectStructure.value : 'salmo',
      subbass: selectSubbass ? selectSubbass.value : 'completo'
    };
  }

  // Preenchimento de parâmetros via URL (se chamado pelo Códex)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('altar') && selectAltar) selectAltar.value = urlParams.get('altar');
  if (urlParams.has('mood') && selectMood) selectMood.value = urlParams.get('mood');
  if (urlParams.has('root') && selectRoot) selectRoot.value = urlParams.get('root');
  if (urlParams.has('pulse') && selectPulse) selectPulse.value = urlParams.get('pulse');
  if (urlParams.has('ensemble') && selectEnsemble) selectEnsemble.value = urlParams.get('ensemble');
  if (urlParams.has('soloist') && selectSoloist) selectSoloist.value = urlParams.get('soloist');
  if (urlParams.has('structure') && selectStructure) selectStructure.value = urlParams.get('structure');
  if (urlParams.has('subbass') && selectSubbass) selectSubbass.value = urlParams.get('subbass');

  // ⚔️ 1. FORJAR A COMPOSIÇÃO
  if (btnForge) {
    btnForge.addEventListener('click', () => {
      forge.stopPiece();
      const params = getSelectedParams();
      const piece = forge.forgeComposition(params);

      if (pieceCard) pieceCard.classList.remove('hidden');

      const titleEl = document.getElementById('piece-title');
      const subEl = document.getElementById('piece-subtitle');
      const metaScale = document.getElementById('piece-meta-scale');
      const metaBpm = document.getElementById('piece-meta-bpm');
      const metaBars = document.getElementById('piece-meta-bars');
      const metaDur = document.getElementById('piece-meta-duration');
      const timelineSegments = document.getElementById('timeline-segments');

      if (titleEl) titleEl.textContent = piece.title;
      if (subEl) subEl.textContent = piece.subtitle;
      if (metaScale) metaScale.textContent = `ESCALA: ${piece.mode.toUpperCase()}`;
      if (metaBpm) metaBpm.textContent = `PULSO: ${piece.bpm} BPM (${piece.beatsPerBar}/4)`;
      if (metaBars) metaBars.textContent = `COMPASSOS: ${piece.totalBars}`;
      if (metaDur) metaDur.textContent = `DURAÇÃO: ${forge.formatTime(piece.totalDurationSec)}`;

      if (timelineSegments) {
        timelineSegments.innerHTML = '';
        piece.movements.forEach((mov, idx) => {
          const seg = document.createElement('div');
          seg.className = `timeline-segment ${idx === 0 ? 'active' : ''}`;
          seg.textContent = mov.name;
          timelineSegments.appendChild(seg);
        });
      }

      const btnPlayText = document.getElementById('play-pause-text');
      const btnPlayIcon = document.getElementById('play-pause-icon');
      if (btnPlayText) btnPlayText.textContent = 'TOCAR OBRA FORJADA';
      if (btnPlayIcon) btnPlayIcon.textContent = '▶';

      forge.updatePlaybackUI(0);

      const stateBadge = document.getElementById('composer-state-badge');
      if (stateBadge) stateBadge.textContent = 'ESTADO: OBRA FORJADA · PRONTA';

      const statusLog = document.getElementById('statusLog');
      if (statusLog) {
        statusLog.textContent = `> FORJA_CONCLUÍDA: [${piece.title}] (${piece.totalBars} compassos) com arranjo de estrofe, refrão e bumbo ritual. Clique em TOCAR OBRA FORJADA.`;
      }

      if (consecrateFeedback) consecrateFeedback.classList.add('hidden');
      pieceCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // 🎲 RANDOMIZAR ALQUIMIA
  if (btnRandom) {
    btnRandom.addEventListener('click', () => {
      const randomizeSelect = (select) => {
        if (!select) return;
        select.selectedIndex = Math.floor(Math.random() * select.options.length);
      };

      randomizeSelect(selectAltar);
      randomizeSelect(selectMood);
      randomizeSelect(selectRoot);
      randomizeSelect(selectPulse);
      randomizeSelect(selectEnsemble);
      randomizeSelect(selectSoloist);
      randomizeSelect(selectStructure);
      randomizeSelect(selectSubbass);

      const statusLog = document.getElementById('statusLog');
      if (statusLog) {
        statusLog.textContent = '> ALQUIMIA_ALEATÓRIA: Matrizes sorteadas. Clique em FORJAR COMPOSIÇÃO para consagrar.';
      }
    });
  }

  // ▶ 2. TOCAR / PAUSAR
  if (btnPlayPause) {
    btnPlayPause.addEventListener('click', () => {
      if (!forge.currentPiece) {
        alert("Forje uma composição primeiro clicando no botão 'FORJAR COMPOSIÇÃO PROCEDURAL'!");
        return;
      }

      const btnPlayText = document.getElementById('play-pause-text');
      const btnPlayIcon = document.getElementById('play-pause-icon');

      if (forge.isPlaying) {
        forge.pausePiece();
        if (btnPlayText) btnPlayText.textContent = 'RETOMAR OBRA';
        if (btnPlayIcon) btnPlayIcon.textContent = '▶';
      } else {
        forge.playPiece(forge.pausedAtOffset);
        if (btnPlayText) btnPlayText.textContent = 'PAUSAR';
        if (btnPlayIcon) btnPlayIcon.textContent = '⏸';
      }
    });
  }

  // ⏹ PARAR
  if (btnStop) {
    btnStop.addEventListener('click', () => forge.stopPiece());
  }

  // 🔁 REINICIAR
  if (btnRestart) {
    btnRestart.addEventListener('click', () => {
      if (!forge.currentPiece) return;
      forge.stopPiece();
      forge.playPiece(0);
      const btnPlayText = document.getElementById('play-pause-text');
      const btnPlayIcon = document.getElementById('play-pause-icon');
      if (btnPlayText) btnPlayText.textContent = 'PAUSAR';
      if (btnPlayIcon) btnPlayIcon.textContent = '⏸';
    });
  }

  // 💾 3. CONSAGRAR NO CÓDEX DE PRESETS (PERSISTÊNCIA)
  if (btnConsecrate) {
    btnConsecrate.addEventListener('click', () => {
      if (!forge.currentPiece) return;
      const piece = forge.currentPiece;

      try {
        const stored = localStorage.getItem('aethelgard_consecrated_pieces');
        const list = stored ? JSON.parse(stored) : [];

        const exists = list.some(item => item.id === piece.id);
        if (!exists) {
          const codexEntry = {
            id: piece.id,
            name: piece.title,
            categoria: 'consecrated',
            tipo: `Alquimia: ${piece.mode}`,
            duracao: forge.formatTime(piece.totalDurationSec),
            path: 'drone_js/index.html',
            description: piece.subtitle,
            params: piece.params,
            timestamp: piece.timestamp
          };
          list.unshift(codexEntry);
          localStorage.setItem('aethelgard_consecrated_pieces', JSON.stringify(list));

          if (window.parent && window.parent.document) {
            window.parent.dispatchEvent(new CustomEvent('aethelgard_piece_consecrated', { detail: codexEntry }));
          }
        }

        if (consecrateFeedback) {
          consecrateFeedback.textContent = `✨ Salmo [${piece.title}] consagrado no Códex de Presets! A obra está gravada na memória sagrada.`;
          consecrateFeedback.classList.remove('hidden');
        }

        const statusLog = document.getElementById('statusLog');
        if (statusLog) {
          statusLog.textContent = `> CONSAGRAÇÃO_CONCLUÍDA: [${piece.title}] foi gravado no Códex de Presets.`;
        }
      } catch (err) {
        console.error("Erro ao consagrar no Códex:", err);
      }
    });
  }

  // ⚡ CARREGAR NO MONITOR CRT ESTÚDIO
  if (btnExportStudio) {
    btnExportStudio.addEventListener('click', () => {
      if (!forge.currentPiece) return;
      if (window.parent && window.parent.document) {
        const studioTab = window.parent.document.querySelector('.tab-btn[data-tab="studio"]');
        if (studioTab) {
          studioTab.click();
        }
      }
    });
  }

  // 📜 BAIXAR CÓDIGO DA PARTITURA JS
  if (btnDownloadScore) {
    btnDownloadScore.addEventListener('click', () => {
      if (!forge.currentPiece) return;
      const piece = forge.currentPiece;
      const jsonContent = JSON.stringify(piece, null, 2);
      const jsCode = `/**\n * 📜 Partitura Forjada: ${piece.title}\n * ${piece.subtitle}\n */\nwindow.ForgedPsalmScore = ${jsonContent};\n`;

      const blob = new Blob([jsCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${piece.title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}.js`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  window.AlchemyPsalmForgeInstance = forge;
});
