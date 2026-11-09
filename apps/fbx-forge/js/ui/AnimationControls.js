/**
 * ANIMATION CONTROLS · O CONDUTOR DE MOVIMENTO
 * Controla a reprodução, scrubbing, velocidade e loop de animações FBX.
 */

import { GAME_SHARED_ANIMATIONS } from '../engine/Viewer3D.js';

export class AnimationControls {
  constructor({
    barElement,
    selectElement,
    btnPlay,
    btnStop,
    scrubber,
    timeLabel,
    speedSelect,
    btnLoop,
    viewer
  }) {
    this.bar = barElement;
    this.select = selectElement;
    this.btnPlay = btnPlay;
    this.btnStop = btnStop;
    this.scrubber = scrubber;
    this.timeLabel = timeLabel;
    this.speedSelect = speedSelect;
    this.btnLoop = btnLoop;
    this.viewer = viewer;

    this.isScrubbing = false;
    this.isLooping = true;

    this._bindEvents();
    this._bindViewerTicks();
  }

  _bindEvents() {
    // 1. Play / Pause
    this.btnPlay.addEventListener('click', () => {
      const playing = this.viewer.togglePlayPause();
      this.updatePlayState(playing);
    });

    // 2. Stop
    this.btnStop.addEventListener('click', () => {
      this.viewer.stopAnimation();
      this.updatePlayState(false);
      this.scrubber.value = 0;
      this._updateTimeDisplay(0, this.viewer.getClipDuration());
    });

    // 3. Seletor de Clipe de Animação (Embutidas & Animações do Jogo)
    this.select.addEventListener('change', async (e) => {
      const val = e.target.value;
      if (val.startsWith('game_')) {
        const gameKey = val.replace('game_', '');
        await this.viewer.playGameAnimation(gameKey);
        this.updatePlayState(true);
      } else {
        const idx = parseInt(val, 10);
        this.viewer.playAnimationIndex(idx);
        this.updatePlayState(true);
      }
    });

    // 4. Scrubber / Linha do Tempo
    this.scrubber.addEventListener('mousedown', () => {
      this.isScrubbing = true;
    });

    this.scrubber.addEventListener('touchstart', () => {
      this.isScrubbing = true;
    }, { passive: true });

    this.scrubber.addEventListener('input', (e) => {
      const targetTime = parseFloat(e.target.value);
      this.viewer.seekAnimation(targetTime);
      this._updateTimeDisplay(targetTime, this.viewer.getClipDuration());
    });

    const endScrub = () => {
      if (this.isScrubbing) {
        this.isScrubbing = false;
      }
    };
    window.addEventListener('mouseup', endScrub);
    window.addEventListener('touchend', endScrub);

    // 5. Seletor de Velocidade
    this.speedSelect.addEventListener('change', (e) => {
      const speed = parseFloat(e.target.value);
      this.viewer.setSpeed(speed);
    });

    // 6. Modo Loop / Clamp
    this.btnLoop.addEventListener('click', () => {
      this.isLooping = !this.isLooping;
      this.viewer.setLoopMode(this.isLooping);
      this.btnLoop.classList.toggle('active', this.isLooping);
      this.btnLoop.title = this.isLooping ? 'Loop Contínuo (Repetir)' : 'Executar Uma Vez (Pausar no Fim)';
      this.btnLoop.textContent = this.isLooping ? '🔁' : '➡️';
    });
  }

  _bindViewerTicks() {
    this.viewer.onAnimationTick = (curTime, totalDuration, frame) => {
      if (!this.isScrubbing) {
        this.scrubber.max = totalDuration || 1;
        this.scrubber.value = curTime;
        this._updateTimeDisplay(curTime, totalDuration, frame);
      }
    };
  }

  _updateTimeDisplay(curTime, totalDuration, frame) {
    const formatTime = (t) => {
      const sec = Math.floor(t);
      const ms = Math.floor((t % 1) * 100);
      return `${sec.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}s`;
    };

    const curStr = formatTime(curTime);
    const totStr = formatTime(totalDuration);
    const frameStr = frame !== undefined ? `[${frame}f]` : '';

    this.timeLabel.innerHTML = `<span>${curStr} / ${totStr}</span> <span style="color: var(--gold-bright);">${frameStr}</span>`;
  }

  /**
   * Atualiza a barra de animação quando um novo modelo é carregado
   * Exibe clipes embutidos e clipes canônicos do jogo (Dungeon / Necro) para esqueletos.
   */
  updateForModel(animations) {
    const hasNative = Array.isArray(animations) && animations.length > 0;
    const hasSkeleton = Boolean(this.viewer.hasSkeleton);

    if (!hasNative && !hasSkeleton) {
      this.bar.classList.remove('visible');
      this.select.innerHTML = '';
      return;
    }

    // Exibe a barra e preenche os clipes
    this.bar.classList.add('visible');
    this.select.innerHTML = '';

    // 1. Clipes Nativos Embutidos no Arquivo 3D
    if (hasNative) {
      const nativeGroup = document.createElement('optgroup');
      nativeGroup.label = '📁 Animações Embutidas no Arquivo';
      animations.forEach((clip, index) => {
        const opt = document.createElement('option');
        opt.value = String(index);
        const durStr = clip.duration.toFixed(2);
        opt.textContent = `${clip.name || `Clip #${index + 1}`} (${durStr}s)`;
        nativeGroup.appendChild(opt);
      });
      this.select.appendChild(nativeGroup);
    }

    // 2. Animações Compartilhadas Canônicas do Jogo (Dungeon / Necro) se tiver esqueleto
    if (hasSkeleton) {
      const gameGroup = document.createElement('optgroup');
      gameGroup.label = '⚔️ Animações Canônicas do Jogo (Dungeon / Necro)';
      GAME_SHARED_ANIMATIONS.forEach(ga => {
        const opt = document.createElement('option');
        opt.value = `game_${ga.id}`;
        opt.textContent = ga.name;
        gameGroup.appendChild(opt);
      });
      this.select.appendChild(gameGroup);
    }

    if (hasNative) {
      this.select.value = '0';
      this.scrubber.value = 0;
      this.scrubber.max = animations[0].duration || 1;
      this.updatePlayState(true);
      this._updateTimeDisplay(0, animations[0].duration, 0);
    } else if (hasSkeleton) {
      this.select.value = 'game_idle';
      this.scrubber.value = 0;
      this.scrubber.max = 2.93;
      this.updatePlayState(true);
      this._updateTimeDisplay(0, 2.93, 0);
    }
  }

  updatePlayState(isPlaying) {
    this.btnPlay.innerHTML = isPlaying ? '⏸️' : '▶️';
    this.btnPlay.title = isPlaying ? 'Pausar Animação [Barra de Espaço]' : 'Reproduzir Animação [Barra de Espaço]';
  }
}
