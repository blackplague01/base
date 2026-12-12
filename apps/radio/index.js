/**
 * 🌌 AETHELGARD OBELISK RADIO · ORQUESTRADOR CENTRAL SPA & CÓDEX (v4.0)
 * Player Nativo Integrado para Partituras JS com Ponte Transmutadora Tone SF2
 */

document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.tab-btn');
  const panes = document.querySelectorAll('.stage-pane');
  const list = document.getElementById('music-list');
  const iframeStudio = document.getElementById('iframe-studio');
  const iframeDrone = document.getElementById('iframe-drone');
  const searchInput = document.getElementById('codex-search');
  const filterButtons = document.querySelectorAll('.filter-btn');

  // Controles de Transmutação Orquestral Tone SF2
  const btnEngineTone = document.getElementById('btn-engine-tone');
  const btnEngineSynth = document.getElementById('btn-engine-synth');
  const selectSoloist = document.getElementById('select-tone-soloist');

  let activeFilter = 'all';
  let searchQuery = '';

  // Gerenciador de Reprodução Direta de Partituras JS no Códex
  const scorePlaybackManager = {
    activePresetId: null,
    audioSystemInstance: null,

    stopActive() {
      if (this.audioSystemInstance && typeof this.audioSystemInstance.stop === 'function') {
        try {
          this.audioSystemInstance.stop();
        } catch (e) {
          console.warn("Erro ao parar AudioSystem anterior:", e);
        }
      }
      this.activePresetId = null;
      this.audioSystemInstance = null;
      this.updateButtonLabels();
      document.querySelectorAll('.active-playing-badge').forEach(b => b.remove());
    },

    updateButtonLabels() {
      const isTone = window.ToneBridge && window.ToneBridge.enabled;
      document.querySelectorAll('.btn-score-play').forEach(btn => {
        const isThisPlaying = btn.dataset.presetId === this.activePresetId;
        if (isThisPlaying) {
          btn.textContent = '⏹ PARAR EXECUÇÃO';
          btn.classList.add('playing');
        } else {
          btn.textContent = isTone ? '🎻 TOCAR (TONE SF2)' : '⚡ TOCAR (SINTETIZADO)';
          btn.classList.remove('playing');
        }
      });
    },

    updateLiveBadge(cardElement) {
      if (!cardElement || !this.audioSystemInstance) return;
      let liveBadge = cardElement.querySelector('.active-playing-badge');
      const metaRow = cardElement.querySelector('.music-badges-row');
      if (!metaRow) return;

      if (!liveBadge) {
        liveBadge = document.createElement('span');
        liveBadge.className = 'badge badge-playing active-playing-badge';
        metaRow.appendChild(liveBadge);
      }

      const isTone = window.ToneBridge && window.ToneBridge.enabled;
      const bpm = this.audioSystemInstance.BPM || 72;
      if (isTone) {
        const soloistName = window.ToneBridge.soloist === 'auto' ? 'Orquestra Sacra' : window.ToneBridge.soloist.toUpperCase();
        liveBadge.textContent = `🎻 TONE SF2 · ${soloistName} (${bpm} BPM)`;
        liveBadge.style.background = 'rgba(16, 185, 129, 0.2)';
        liveBadge.style.borderColor = '#10b981';
        liveBadge.style.color = '#34d399';
      } else {
        liveBadge.textContent = `⚡ SÍNTESE CRUA VINTAGE (${bpm} BPM)`;
        liveBadge.style.background = 'rgba(217, 119, 6, 0.2)';
        liveBadge.style.borderColor = '#d97706';
        liveBadge.style.color = '#fbbf24';
      }
    },

    async playScore(preset, cardElement, playBtn) {
      if (this.activePresetId === preset.id) {
        this.stopActive();
        return;
      }

      this.stopActive();
      playBtn.textContent = '⏳ TRANSMUTANDO...';

      try {
        await window.PresetManager.loadPreset(preset.path);
        
        if (window.AudioSystem) {
          const sys = window.AudioSystem;

          // Aplica a Transmutação Tone SF2 antes de inicializar o motor
          if (window.ToneBridge) {
            if (window.ToneBridge.enabled) {
              window.ToneBridge.transmute(sys);
            } else {
              window.ToneBridge.restore(sys);
            }
          }

          if (typeof sys.init === 'function') sys.init();
          if (typeof sys.startLoop === 'function') sys.startLoop();

          this.activePresetId = preset.id;
          this.audioSystemInstance = sys;

          playBtn.dataset.presetId = preset.id;
          this.updateButtonLabels();
          this.updateLiveBadge(cardElement);
        } else {
          alert(`Partitura carregada, mas AudioSystem não encontrado em ${preset.path}`);
          this.updateButtonLabels();
        }
      } catch (err) {
        console.error("Erro ao executar partitura:", err);
        alert(`Erro ao carregar partitura: ${err.message}`);
        this.updateButtonLabels();
      }
    }
  };

  // CONFIGURAÇÃO DOS CONTROLES DO MOTOR ORQUESTRAL
  if (btnEngineTone && btnEngineSynth) {
    btnEngineTone.addEventListener('click', () => {
      btnEngineTone.classList.add('active');
      btnEngineSynth.classList.remove('active');
      if (window.ToneBridge) {
        window.ToneBridge.enabled = true;
        if (scorePlaybackManager.audioSystemInstance) {
          window.ToneBridge.transmute(scorePlaybackManager.audioSystemInstance);
          const activeCard = document.querySelector(`.music-item[data-preset-id="${scorePlaybackManager.activePresetId}"]`);
          scorePlaybackManager.updateLiveBadge(activeCard);
        }
      }
      scorePlaybackManager.updateButtonLabels();
    });

    btnEngineSynth.addEventListener('click', () => {
      btnEngineSynth.classList.add('active');
      btnEngineTone.classList.remove('active');
      if (window.ToneBridge) {
        window.ToneBridge.enabled = false;
        if (scorePlaybackManager.audioSystemInstance) {
          window.ToneBridge.restore(scorePlaybackManager.audioSystemInstance);
          const activeCard = document.querySelector(`.music-item[data-preset-id="${scorePlaybackManager.activePresetId}"]`);
          scorePlaybackManager.updateLiveBadge(activeCard);
        }
      }
      scorePlaybackManager.updateButtonLabels();
    });
  }

  if (selectSoloist) {
    selectSoloist.addEventListener('change', () => {
      if (window.ToneBridge) {
        window.ToneBridge.soloist = selectSoloist.value;
        if (scorePlaybackManager.audioSystemInstance && window.ToneBridge.enabled) {
          window.ToneBridge.transmute(scorePlaybackManager.audioSystemInstance);
          const activeCard = document.querySelector(`.music-item[data-preset-id="${scorePlaybackManager.activePresetId}"]`);
          scorePlaybackManager.updateLiveBadge(activeCard);
        }
      }
    });
  }

  // 1. ALTERNÂNCIA SUAVE DE ABAS (IFRAMES PERMANECEM VIVOS)
  function switchTab(targetTab) {
    tabs.forEach(t => t.classList.remove('active'));
    panes.forEach(p => p.classList.remove('active'));

    const tabBtn = document.querySelector(`.tab-btn[data-tab="${targetTab}"]`);
    const targetPane = document.getElementById(`pane-${targetTab}`);

    if (tabBtn) tabBtn.classList.add('active');
    if (targetPane) targetPane.classList.add('active');
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  // 2. BUSCA E FILTROS DINÂMICOS
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter');
      renderMusicList();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderMusicList();
    });
  }

  // 3. RENDERIZAÇÃO DO CÓDEX SAGRADO
  function renderMusicList() {
    if (!list) return;
    list.innerHTML = '';

    const allPresets = window.PresetManager.getAllPresets();
    const filtered = allPresets.filter(item => {
      const matchFilter = (activeFilter === 'all') || (item.categoria === activeFilter);
      const matchSearch = !searchQuery || 
        item.name.toLowerCase().includes(searchQuery) ||
        (item.style && item.style.toLowerCase().includes(searchQuery)) ||
        (item.key && item.key.toLowerCase().includes(searchQuery)) ||
        (item.desc && item.desc.toLowerCase().includes(searchQuery));
      return matchFilter && matchSearch;
    });

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <p>Nenhuma composição encontrada para o filtro atual.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(item => {
      const card = document.createElement('div');
      card.className = 'music-item';
      card.dataset.presetId = item.id;

      // Cabeçalho do Card
      const header = document.createElement('div');
      header.className = 'music-header';

      const title = document.createElement('h3');
      title.className = 'music-title';
      title.textContent = item.name;

      const metaRow = document.createElement('div');
      metaRow.className = 'music-badges-row';

      // Badge de Categoria
      const catBadge = document.createElement('span');
      catBadge.className = `badge badge-${item.categoria}`;
      const catLabels = {
        'procedural_js': 'PARTITURA JS',
        'album_mp3': 'ÁLBUM GRAVADO',
        'soundfont': 'SOUNDFONT',
        'alquimia': 'PRESET ALQUÍMICO',
        'consecrated': 'CONSAGRADA 💾'
      };
      catBadge.textContent = catLabels[item.categoria] || item.categoria.toUpperCase();
      metaRow.appendChild(catBadge);

      // Badge de Duração
      if (item.duration) {
        const durBadge = document.createElement('span');
        durBadge.className = 'badge badge-duration';
        durBadge.textContent = `⏱️ ${item.duration}`;
        metaRow.appendChild(durBadge);
      }

      // Badge de Tonalidade
      if (item.key) {
        const keyBadge = document.createElement('span');
        keyBadge.className = 'badge badge-key';
        keyBadge.textContent = `🎼 ${item.key}`;
        metaRow.appendChild(keyBadge);
      }

      // Badge de BPM
      if (item.bpm) {
        const bpmBadge = document.createElement('span');
        bpmBadge.className = 'badge badge-bpm';
        bpmBadge.textContent = `⚡ ${item.bpm} BPM`;
        metaRow.appendChild(bpmBadge);
      }

      header.appendChild(title);
      header.appendChild(metaRow);
      card.appendChild(header);

      // Descrição & Detalhes
      if (item.desc) {
        const desc = document.createElement('p');
        desc.className = 'music-desc';
        desc.textContent = item.desc;
        card.appendChild(desc);
      }

      // Estilo ou Roteiro
      if (item.style) {
        const styleP = document.createElement('p');
        styleP.className = 'music-meta';
        styleP.innerHTML = `<strong>Estilo:</strong> ${item.style}`;
        card.appendChild(styleP);
      }

      // Barra de Ações do Card
      const actions = document.createElement('div');
      actions.className = 'music-actions';

      if (item.categoria === 'album_mp3') {
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.preload = 'none';
        audio.src = item.path;
        audio.className = 'music-audio-player';
        actions.appendChild(audio);

        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'btn-action btn-cat-album';
        actionBtn.textContent = 'Ouvir Álbum 💿';
        actionBtn.addEventListener('click', () => {
          if (audio.paused) {
            audio.play();
            actionBtn.textContent = 'Pausar ⏸️';
          } else {
            audio.pause();
            actionBtn.textContent = 'Ouvir Álbum 💿';
          }
        });
        actions.appendChild(actionBtn);
      } else if (item.categoria === 'alquimia' || item.categoria === 'consecrated') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'btn-action btn-cat-alchemy';
        actionBtn.textContent = 'Injetar no Forjador 🎛️';
        actionBtn.addEventListener('click', () => {
          scorePlaybackManager.stopActive();
          switchTab('drone');
          if (iframeDrone && iframeDrone.contentWindow) {
            iframeDrone.contentWindow.postMessage({
              type: 'LOAD_ALCHEMICAL_PRESET',
              preset: item
            }, '*');
          }
        });
        actions.appendChild(actionBtn);

        if (item.categoria === 'consecrated') {
          const deleteBtn = document.createElement('button');
          deleteBtn.type = 'button';
          deleteBtn.className = 'btn-action btn-cat-delete';
          deleteBtn.textContent = '🗑️ Desfazer';
          deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm(`Deseja remover a obra consagrada [${item.name}] da memória sagrada?`)) {
              window.PresetManager.removeConsecratedPiece(item.id);
              renderMusicList();
            }
          });
          actions.appendChild(deleteBtn);
        }
      } else if (item.categoria === 'soundfont') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'btn-action btn-cat-soundfont';
        if (item.id === 'gothic-cathedral-synth') {
          actionBtn.textContent = 'Abrir na Catedral ⛪';
          actionBtn.addEventListener('click', () => switchTab('gothic'));
        } else {
          actionBtn.textContent = 'Abrir o Forjador 🌌';
          actionBtn.addEventListener('click', () => switchTab('drone'));
        }
        actions.appendChild(actionBtn);
      } else {
        // === PARTITURAS PROCEDURAIS JS (PLAYER NATIVO INSTANTÂNEO COM PONTE TONE) ===
        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.dataset.presetId = item.id;
        const isPlaying = scorePlaybackManager.activePresetId === item.id;
        const isTone = window.ToneBridge && window.ToneBridge.enabled;

        playBtn.className = `btn-action btn-score-play ${isPlaying ? 'playing' : ''}`;
        playBtn.textContent = isPlaying 
          ? '⏹ PARAR EXECUÇÃO' 
          : (isTone ? '🎻 TOCAR (TONE SF2)' : '⚡ TOCAR (SINTETIZADO)');

        playBtn.addEventListener('click', () => {
          scorePlaybackManager.playScore(item, card, playBtn);
        });
        actions.appendChild(playBtn);

        const studioBtn = document.createElement('button');
        studioBtn.type = 'button';
        studioBtn.className = 'btn-action btn-cat-subtle';
        studioBtn.textContent = 'CRT Estúdio 🎛️';
        studioBtn.addEventListener('click', () => {
          scorePlaybackManager.stopActive();
          if (iframeStudio) {
            iframeStudio.src = `src/index.html?preset=${encodeURIComponent(item.path)}`;
          }
          switchTab('studio');
        });
        actions.appendChild(studioBtn);
      }

      card.appendChild(actions);
      list.appendChild(card);
    });

    if (scorePlaybackManager.activePresetId) {
      const activeCard = document.querySelector(`.music-item[data-preset-id="${scorePlaybackManager.activePresetId}"]`);
      if (activeCard) scorePlaybackManager.updateLiveBadge(activeCard);
    }
  }

  renderMusicList();
});
