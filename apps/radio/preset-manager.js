/**
 * 📜 CÓDEX DE PRESETS & CATÁLOGO DE OBRAS DO ABISMO (v2.2)
 * Central de Obras Musicais, Partituras Procedurais, Álbuns Gravados e Peças Alquímicas Consagradas
 */

(function () {
  const presetRegistry = [
    // === CATEGORIA 1: PARTITURAS PROCEDURAIS JS (15 Obras) ===
    {
      id: 'mourning-abyss',
      name: 'The Mourning Abyss',
      categoria: 'procedural_js',
      tipo: 'Dungeon Ambient',
      duracao: '02:40 (Loop)',
      path: 'raw/1.js',
      description: 'Lamentos fúnebres de sintetizador sobre masmorras esquecidas.'
    },
    {
      id: 'velvet-sanctuary',
      name: 'The Velvet Sanctuary',
      categoria: 'procedural_js',
      tipo: 'Funeral Dirge',
      duracao: '07:31',
      path: 'raw/2.js',
      description: 'Ode orquestral sombria em andamento lento (34 BPM), evocando capelas subterrâneas.'
    },
    {
      id: 'stormbringer-shadow',
      name: 'Stormbringer Shadow',
      categoria: 'procedural_js',
      tipo: 'Black Metal / Retro Pulse',
      duracao: '01:39',
      path: 'raw/3.js',
      description: 'Velocidade implacável a 155 BPM inspirada em chiptune sujo e riffs nórdicos.'
    },
    {
      id: 'eternal-champion',
      name: 'The Eternal Champion',
      categoria: 'procedural_js',
      tipo: 'Epic Orchestral RPG',
      duracao: '02:54',
      path: 'raw/4.js',
      description: 'Tema heróico corrompido pela decadência do Vazio.'
    },
    {
      id: 'blood-and-souls',
      name: 'Blood & Souls',
      categoria: 'procedural_js',
      tipo: 'Gothic Ritual Synth',
      duracao: '02:00',
      path: 'raw/final.js',
      description: 'Clímax sacrílego em compasso ritual de 64 BPM.'
    },
    {
      id: 'velvet-champion',
      name: 'Velvet Champion (Base)',
      categoria: 'procedural_js',
      tipo: 'Dark Neoclassical',
      duracao: '01:49',
      path: 'raw/velvet-champion.js',
      description: 'Convergência entre o lamento fúnebre e a glória do Campeão Eterno.'
    },
    {
      id: 'velvet-champion-2',
      name: 'Velvet Champion II',
      categoria: 'procedural_js',
      tipo: 'Melodic Orchestral',
      duracao: '01:46',
      path: 'raw/velvet-champion-2.js',
      description: 'Melodia completa de The Eternal Champion com textura melancólica.'
    },
    {
      id: 'velvet-champion-3',
      name: 'Velvet Champion III',
      categoria: 'procedural_js',
      tipo: 'Neoclassical Variations',
      duracao: '02:13',
      path: 'raw/velvet-champion-3.js',
      description: 'Variações harmônicas estendidas em 40 compassos a 72 BPM.'
    },
    {
      id: 'velvet-champion-4',
      name: 'Velvet Champion IV',
      categoria: 'procedural_js',
      tipo: 'Solemn Abyssal Waltz',
      duracao: '02:13',
      path: 'raw/velvet-champion-4.js',
      description: 'Progressão grave de encerramento triunfal fúnebre.'
    },
    {
      id: 'velvet-champion-ec-solo',
      name: 'Velvet Champion (EC Solo)',
      categoria: 'procedural_js',
      tipo: 'Solo Orchestral',
      duracao: '02:13',
      path: 'raw/velvet-champion-ec-solo.js',
      description: 'Destaque para o solo agudo do sintetizador sobre a base aveludada.'
    },
    {
      id: 'abner-theme-recreated',
      name: 'Abner Theme Recreated',
      categoria: 'procedural_js',
      tipo: 'Survival Horror',
      duracao: '02:03',
      path: 'raw/abner-theme-recreated.js',
      description: 'Reconstrução fiel da trilha de mistério com ambiência opressiva.'
    },
    {
      id: 'abner-theme',
      name: 'Abner Theme (Multi-Layer)',
      categoria: 'procedural_js',
      tipo: 'Layered Horror',
      duracao: '02:03',
      path: 'raw/abner-theme.js',
      description: '5 camadas texturais com pitch-shift cromático, reverb de convolução e delays rítmicos.'
    },
    {
      id: 'the-unforgiven',
      name: 'The Unforgiven',
      categoria: 'procedural_js',
      tipo: 'Industrial Doom',
      duracao: '02:33',
      path: 'raw/fuera.js',
      description: 'Cadência fúnebre rastejante a 50 BPM com ressonâncias metálicas industriais.'
    },
    {
      id: 'soundmanager-kit',
      name: 'SoundManager Ritual Kit',
      categoria: 'procedural_js',
      tipo: 'Lo-Fi Dungeon Percussion',
      duracao: '01:08',
      path: 'raw/soundmanager.js',
      description: 'Sequência de batidas rituais e percussão de masmorra vintage.'
    },
    {
      id: 'abyssal-synth',
      name: 'Abyssal Studio Core Engine',
      categoria: 'procedural_js',
      tipo: 'Synth Core Engine',
      duracao: '∞ Infinito',
      path: 'src/studio.js',
      description: 'Motor de síntese modular em tempo real com gerador de envelope e distorção analógica.'
    },

    // === CATEGORIA 2: ÁLBUNS GRAVADOS & MASTERIZADOS MP3 (7 Obras) ===
    {
      id: 'album-fluorescent-keep',
      name: 'The Fluorescent Keep',
      categoria: 'album_mp3',
      tipo: 'Dungeon Synth',
      duracao: '04:41',
      path: 'albums/1-The Fluorescent Keep.mp3',
      description: 'Álbum Parte I: Paisagem sonora envolvente de câmaras iluminadas por fogo fátuo.'
    },
    {
      id: 'album-hollow-mal',
      name: 'Hollow Mal',
      categoria: 'album_mp3',
      tipo: 'Dark Ambient / Void Drone',
      duracao: '07:37',
      path: 'albums/2-Hollow Mal.mp3',
      description: 'Álbum Parte II: Ressonância sub-harmônica de corredores amaldiçoados.'
    },
    {
      id: 'album-aimless-wandering',
      name: 'Aimless Wandering',
      categoria: 'album_mp3',
      tipo: 'Funeral Doom / Long Drone',
      duracao: '12:37',
      path: 'albums/3-Aimless Wandering.mp3',
      description: 'Álbum Parte III: A maior odisseia do abismo. Mais de 12 minutos de solidão ininterrupta.'
    },
    {
      id: 'album-reaching-vault',
      name: 'Reaching the Vault',
      categoria: 'album_mp3',
      tipo: 'Crypt Explorer Synth',
      duracao: '05:48',
      path: 'albums/4-Reaching the Vault.mp3',
      description: 'Álbum Parte IV: Tensão progressiva ao quebrar os lacres do cofre arcaico.'
    },
    {
      id: 'album-liminal-sickness',
      name: 'Liminal Sickness',
      categoria: 'album_mp3',
      tipo: 'Claustrophobic Horror',
      duracao: '03:37',
      path: 'albums/5-Liminal Sickness.mp3',
      description: 'Álbum Parte V: Frequências desestabilizadoras e vertigem sensorial.'
    },
    {
      id: 'album-fibonacci-gate',
      name: 'Fibonacci Gate (Phi-Oscillation)',
      categoria: 'album_mp3',
      tipo: 'Mathematical Horror',
      duracao: '07:46',
      path: 'albums/6-Fibonacci Gate (Phi-Oscillation).mp3',
      description: 'Álbum Parte VI: Modulação algorítmica espiralada baseada na proporção áurea.'
    },
    {
      id: 'asset-abner-theme-master',
      name: 'Abner Theme (Master Gravado)',
      categoria: 'album_mp3',
      tipo: 'Survival Horror Master',
      duracao: '01:29',
      path: 'assets/abner_theme.mp3',
      description: 'A matriz gravada original que definiu a atmosfera gótica do universo.'
    },

    // === CATEGORIA 3: MOTORES SOUNDFONT GÓTICOS (2 Obras) ===
    {
      id: 'gothic-cathedral-synth',
      name: 'Catedral Gótica SoundFont',
      categoria: 'soundfont',
      tipo: 'Polifonia Sacra Interativa',
      duracao: 'Ao Vivo (2 Oitavas)',
      path: 'gothic.html',
      description: '7 Instrumentos GeneralUser GS: Órgão de Catedral, Cravo, Cello, Coro Sacro e Sinos.'
    },
    {
      id: 'procedural-void-composer',
      name: 'O Forjador de Salmos Alquímico',
      categoria: 'soundfont',
      tipo: 'Harmonia Orquestral Formal',
      duracao: 'Forja Sob Demanda',
      path: 'drone_js/index.html',
      description: 'Forjador com 7 matrizes de filtros, roteiro de movimentos (Lead Sheet) e consagração.'
    },

    // === CATEGORIA 4: PRESETS ALQUÍMICOS ASSINADOS (4 Obras) ===
    {
      id: 'preset-lamento-mordecai',
      name: 'O Lamento de Mordecai',
      categoria: 'alquimia',
      tipo: 'Alquimia: Mi Frígio',
      duracao: '01:45',
      path: 'drone_js/index.html?altar=cripta&mood=phrygian&root=E&pulse=cortejo&ensemble=herege&soloist=cello&structure=salmo',
      description: 'Violoncelo solo arrastando-se a 38 BPM em Mi Frígio com sinos rituais funerários.',
      params: { altar: 'cripta', mood: 'phrygian', root: 'E', pulse: 'cortejo', ensemble: 'herege', soloist: 'cello', structure: 'salmo' }
    },
    {
      id: 'preset-toccata-abismo',
      name: 'A Toccata do Abismo',
      categoria: 'alquimia',
      tipo: 'Alquimia: Ré Menor Harmônica',
      duracao: '01:32',
      path: 'drone_js/index.html?altar=catedral&mood=harmonic_minor&root=D&pulse=marcha&ensemble=camara&soloist=organ&structure=preludio',
      description: 'Órgão de tubos de catedral e cravo em diálogo contrapontístico rápido bachiano.',
      params: { altar: 'catedral', mood: 'harmonic_minor', root: 'D', pulse: 'marcha', ensemble: 'camara', soloist: 'organ', structure: 'preludio' }
    },
    {
      id: 'preset-salmo-talho',
      name: 'O Salmo do Talho Humano',
      categoria: 'alquimia',
      tipo: 'Alquimia: Dó Funeral Doom',
      duracao: '02:20',
      path: 'drone_js/index.html?altar=catedral&mood=funeral_doom&root=C&pulse=cortejo&ensemble=juizo_final&soloist=choir&structure=requiem',
      description: 'Coro polifônico sombrio com trítonos dissonantes e batidas de tímpanos rituais.',
      params: { altar: 'catedral', mood: 'funeral_doom', root: 'C', pulse: 'cortejo', ensemble: 'juizo_final', soloist: 'choir', structure: 'requiem' }
    },
    {
      id: 'preset-capela-sussurros',
      name: 'A Capela dos Sussurros',
      categoria: 'alquimia',
      tipo: 'Alquimia: Lá Dórico',
      duracao: '01:15',
      path: 'drone_js/index.html?altar=floresta&mood=dorian&root=A&pulse=missa&ensemble=camara&soloist=harpsichord&structure=preludio',
      description: 'Cravo barroco delicado sobre ar gélido e ressonância de cordas em Lá Menor Dórico.',
      params: { altar: 'floresta', mood: 'dorian', root: 'A', pulse: 'missa', ensemble: 'camara', soloist: 'harpsichord', structure: 'preludio' }
    }
  ];

  function getConsecratedPieces() {
    try {
      const stored = localStorage.getItem('aethelgard_consecrated_pieces');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  function getAllPresets() {
    const consecrated = getConsecratedPieces();
    return [...consecrated, ...presetRegistry];
  }

  function removeConsecratedPiece(id) {
    try {
      const list = getConsecratedPieces().filter(item => item.id !== id);
      localStorage.setItem('aethelgard_consecrated_pieces', JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getBaseUrl(currentUrl = window.location.href) {
    if (/\/src\//i.test(currentUrl)) {
      return currentUrl.replace(/src\/index\.html.*$/i, '');
    }
    return currentUrl.replace(/index\.html.*$/i, '');
  }

  function resolvePresetUrl(path, currentUrl = window.location.href) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return new URL(path, getBaseUrl(currentUrl)).href;
  }

  function getPresetByPath(path) {
    return getAllPresets().find((preset) => preset.path === path) || null;
  }

  function getPresetById(id) {
    return getAllPresets().find((preset) => preset.id === id) || null;
  }

  function loadPreset(path, options = {}) {
    const preset = getPresetByPath(path) || { path, name: path };
    const url = resolvePresetUrl(path, options.currentUrl || window.location.href);
    const onLoaded = options.onLoaded || (() => {});
    const onError = options.onError || (() => {});

    return new Promise((resolve, reject) => {
      const existing = document.getElementById('dynamic-preset-script');
      if (existing) existing.remove();

      const script = document.createElement('script');
      script.id = 'dynamic-preset-script';
      script.src = url;
      script.async = true;

      script.onload = () => {
        window.PresetManager.currentPreset = preset;
        onLoaded(preset, url);
        resolve(preset);
      };

      script.onerror = () => {
        onError(preset, url);
        reject(new Error(`Não foi possível carregar o preset: ${path}`));
      };

      document.body.appendChild(script);
    });
  }

  const PresetManager = {
    presets: presetRegistry,
    getAllPresets,
    getConsecratedPieces,
    removeConsecratedPiece,
    currentPreset: null,
    getPresetByPath,
    getPresetById,
    resolvePresetUrl,
    loadPreset
  };

  window.PresetManager = PresetManager;
})();
