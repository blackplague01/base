/**
 * main.js — Orquestrador do Protótipo Zero (Travessia da Babitonga).
 * Liga a camada DOM (HUD e telas) ao motor Canvas com limpeza segura de EventListeners.
 */

import { SoundEngine } from './audio.js';
import { BabitongaWorld } from './world.js';
import { BabitongaRenderer } from './renderer.js';

const STATE = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  ENDED: 'ENDED',
};

class GameApp {
  constructor() {
    this.ac = new AbortController();
    this.sound = new SoundEngine();

    this.canvas = document.getElementById('game-canvas');
    this.hud = document.getElementById('hud');
    this.hudHearts = document.getElementById('hud-hearts');
    this.hudScore = document.getElementById('hud-score');
    this.hudDist = document.getElementById('hud-dist');
    this.hudProgressBar = document.getElementById('hud-progress-bar');

    this.loreToast = document.getElementById('lore-toast');
    this.loreTag = document.getElementById('lore-tag');
    this.loreText = document.getElementById('lore-text');
    this.loreTimeout = null;

    this.touchControls = document.getElementById('touch-controls');
    this.btnBoost = document.getElementById('btn-boost');
    this.btnMute = document.getElementById('btn-mute');
    this.btnPause = document.getElementById('btn-pause');

    this.screenMenu = document.getElementById('screen-menu');
    this.screenPause = document.getElementById('screen-pause');
    this.screenEnd = document.getElementById('screen-end');
    this.screenCode = document.getElementById('screen-code');

    this.endBadge = document.getElementById('end-badge');
    this.endTitle = document.getElementById('end-title');
    this.endDesc = document.getElementById('end-desc');
    this.statScore = document.getElementById('stat-score');
    this.statToninhas = document.getElementById('stat-toninhas');
    this.statGuaras = document.getElementById('stat-guaras');
    this.statMemorias = document.getElementById('stat-memorias');
    this.endDiscoveries = document.getElementById('end-discoveries');
    this.discoveriesList = document.getElementById('discoveries-list');

    this.state = STATE.MENU;
    this.previousScreenBeforeCode = null;
    this.rafId = null;
    this.lastTimestamp = 0;

    this.input = {
      left: false,
      right: false,
      up: false,
      down: false,
      pointerActive: false,
      pointerX: null,
      pointerY: null,
    };

    const rect = this._fitCanvas();
    this.world = new BabitongaWorld(rect.width, rect.height, {
      onPaddle: () => this.sound.playPaddle(),
      onHit: () => this.sound.playHit(),
      onCollect: (kind, memoryData) => {
        if (kind === 'memoria') {
          this.sound.playCollectMemory();
          if (memoryData) {
            this._showLoreToast(memoryData.tag, `${memoryData.title}: ${memoryData.text}`);
          }
        } else {
          this.sound.playCollectWildlife();
        }
      },
      onVictory: (summary) => {
        this.sound.playVictory();
        this._showEndScreen(true, summary);
      },
      onGameOver: (summary) => {
        this.sound.playGameOver();
        this._showEndScreen(false, summary);
      },
    });
    this.renderer = new BabitongaRenderer(this.canvas);

    this._bindEvents();
    this._startLoop();
  }

  _fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
  }

  _bindEvents() {
    const { signal } = this.ac;

    window.addEventListener(
      'resize',
      () => {
        const rect = this._fitCanvas();
        this.world.resize(rect.width, rect.height);
      },
      { signal }
    );

    window.addEventListener('beforeunload', () => this.destroy(), { signal });

    // Botões de tela
    document.getElementById('btn-start').addEventListener('click', () => this.startGame(), { signal });
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause(false), { signal });
    document.getElementById('btn-restart-pause').addEventListener('click', () => this.startGame(), { signal });
    document.getElementById('btn-play-again').addEventListener('click', () => this.startGame(), { signal });

    document.getElementById('btn-code').addEventListener('click', () => this._openCodeModal(this.screenMenu), { signal });
    document.getElementById('btn-end-code').addEventListener('click', () => this._openCodeModal(this.screenEnd), { signal });
    document.getElementById('btn-close-code').addEventListener('click', () => this._closeCodeModal(), { signal });

    this.btnPause.addEventListener('click', () => this.togglePause(), { signal });
    this.btnMute.addEventListener(
      'click',
      () => {
        const muted = this.sound.toggleMute();
        this.btnMute.textContent = muted ? '🔇' : '🔊';
      },
      { signal }
    );

    this.btnBoost.addEventListener(
      'pointerdown',
      (e) => {
        e.stopPropagation();
        this.sound.unlock();
        if (this.state === STATE.PLAYING) {
          this.world.triggerBoost();
          this.btnBoost.classList.add('active');
          window.setTimeout(() => this.btnBoost.classList.remove('active'), 180);
        }
      },
      { signal }
    );

    // Teclado
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = true;
        if (e.code === 'ArrowUp' || e.code === 'KeyW') this.input.up = true;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') this.input.down = true;

        if (e.code === 'Space' && this.state === STATE.PLAYING) {
          e.preventDefault();
          this.world.triggerBoost();
        }
        if (e.code === 'Escape' && (this.state === STATE.PLAYING || this.state === STATE.PAUSED)) {
          this.togglePause();
        }
      },
      { signal }
    );

    window.addEventListener(
      'keyup',
      (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = false;
        if (e.code === 'ArrowUp' || e.code === 'KeyW') this.input.up = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') this.input.down = false;
      },
      { signal }
    );

    // Ponteiro / Toque no Canvas
    this.canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (this.state !== STATE.PLAYING) return;
        this.sound.unlock();
        this.input.pointerActive = true;
        this.input.pointerX = e.clientX;
        this.input.pointerY = e.clientY;
      },
      { signal }
    );

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!this.input.pointerActive || this.state !== STATE.PLAYING) return;
        this.input.pointerX = e.clientX;
        this.input.pointerY = e.clientY;
      },
      { signal }
    );

    const stopPointer = () => {
      this.input.pointerActive = false;
    };
    window.addEventListener('pointerup', stopPointer, { signal });
    window.addEventListener('pointercancel', stopPointer, { signal });
  }

  startGame() {
    this.sound.unlock();
    this.world.reset();
    this.state = STATE.PLAYING;
    this._clearToast();

    this.screenMenu.classList.add('hidden');
    this.screenPause.classList.add('hidden');
    this.screenEnd.classList.add('hidden');
    this.screenCode.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.touchControls.classList.remove('hidden');

    this._syncHud();
    this._showLoreToast('Baía da Babitonga', 'Rumo ao Trapiche de Itapoá! Aviste toninhas, guarás e garrafas de memória.');
  }

  togglePause(forcePause = null) {
    if (this.state !== STATE.PLAYING && this.state !== STATE.PAUSED) return;
    const shouldPause = forcePause !== null ? forcePause : this.state === STATE.PLAYING;
    this.state = shouldPause ? STATE.PAUSED : STATE.PLAYING;
    this.screenPause.classList.toggle('hidden', !shouldPause);
  }

  _openCodeModal(originScreen) {
    this.previousScreenBeforeCode = originScreen;
    if (originScreen) originScreen.classList.add('hidden');
    this.screenCode.classList.remove('hidden');
  }

  _closeCodeModal() {
    this.screenCode.classList.add('hidden');
    if (this.previousScreenBeforeCode) {
      this.previousScreenBeforeCode.classList.remove('hidden');
      this.previousScreenBeforeCode = null;
    }
  }

  _showLoreToast(tag, text) {
    this._clearToast();
    this.loreTag.textContent = tag;
    this.loreText.textContent = text;
    this.loreToast.classList.remove('hidden');
    this.loreTimeout = window.setTimeout(() => {
      this.loreToast.classList.add('hidden');
    }, 5200);
  }

  _clearToast() {
    if (this.loreTimeout) {
      window.clearTimeout(this.loreTimeout);
      this.loreTimeout = null;
    }
    this.loreToast.classList.add('hidden');
  }

  _showEndScreen(victory, summary) {
    this.state = STATE.ENDED;
    this.input.pointerActive = false;
    this.hud.classList.add('hidden');
    this.touchControls.classList.add('hidden');
    this._clearToast();

    this.endBadge.textContent = victory ? 'Chegada ao Trapiche' : 'A Maré Virou';
    this.endTitle.textContent = victory ? 'Travessia Concluída!' : 'A Canoa Precisou Atracar';
    this.endDesc.textContent = victory
      ? 'Você atravessou a Baía da Babitonga no entardecer e trouxe consigo registros vivos de Itapoá.'
      : `Você percorreu ${summary.progress}% da baía antes dos impactos encerrarem a travessia. Tente novamente!`;

    this.statScore.textContent = String(summary.score);
    this.statToninhas.textContent = String(summary.toninhas);
    this.statGuaras.textContent = String(summary.guaras);
    this.statMemorias.textContent = String(summary.memorias);

    this.discoveriesList.innerHTML = '';
    if (summary.discovered.length > 0) {
      summary.discovered.forEach((mem) => {
        const li = document.createElement('li');
        li.textContent = `• ${mem.title}`;
        this.discoveriesList.appendChild(li);
      });
      this.endDiscoveries.classList.remove('hidden');
    } else {
      this.endDiscoveries.classList.add('hidden');
    }

    this.screenEnd.classList.remove('hidden');
  }

  _syncHud() {
    const filled = '♥'.repeat(Math.max(0, this.world.hearts));
    const empty = '♡'.repeat(Math.max(0, 3 - this.world.hearts));
    this.hudHearts.textContent = `${filled}${empty}`;
    this.hudScore.textContent = String(Math.round(this.world.score));

    const pct = Math.round(this.world.getProgress() * 100);
    this.hudDist.textContent = `${pct}%`;
    this.hudProgressBar.style.width = `${pct}%`;
  }

  _startLoop() {
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTimestamp) / 1000);
      this.lastTimestamp = now;

      if (this.state === STATE.PLAYING) {
        this.world.update(dt, this.input);
        this._syncHud();
      } else {
        // Fundo vivo suave mesmo no menu
        this.world.elapsed += dt;
        this.world.distance += dt * 18;
      }

      this.renderer.render(this.world);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this._clearToast();
    this.ac.abort();
    this.sound.destroy();
  }
}

new GameApp();
