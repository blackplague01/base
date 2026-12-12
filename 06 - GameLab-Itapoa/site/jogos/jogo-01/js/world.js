/**
 * world.js — Simulação física leve e estado do mundo da Baía da Babitonga.
 * Totalmente desacoplado do DOM: emite eventos/callbacks para UI e áudio.
 */

import { GAME_CONFIG, BABITONGA_MEMORIES } from './config.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

export class BabitongaWorld {
  constructor(width, height, callbacks = {}) {
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    this.callbacks = callbacks;
    this.reset();
  }

  resize(width, height) {
    const prevW = this.width || width;
    const prevH = this.height || height;
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);

    if (this.player) {
      const rx = this.player.x / prevW;
      const ry = this.player.y / prevH;
      this.player.x = clamp(rx * this.width, this.getBankWidth() + 26, this.width - this.getBankWidth() - 26);
      this.player.y = clamp(ry * this.height, 90, this.height - 65);
    }
  }

  getBankWidth() {
    return clamp(this.width * GAME_CONFIG.player.marginRatioX, 24, 96);
  }

  reset() {
    this.elapsed = 0;
    this.distance = 0;
    this.score = 0;
    this.hearts = GAME_CONFIG.player.maxHearts;
    this.toninhas = 0;
    this.guaras = 0;
    this.memorias = 0;
    this.discovered = [];
    this.memoryIndex = 0;

    this.shakeTime = 0;
    this.shakeStrength = 0;

    this.player = {
      x: this.width * 0.5,
      y: this.height * 0.74,
      vx: 0,
      vy: 0,
      tilt: 0,
      paddlePhase: 0,
      invuln: 0,
      boostTimer: 0,
      boostCooldown: 0,
    };

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.wakes = [];

    this.nextObstacleIn = 1.1;
    this.nextWildlifeIn = 1.6;
    this.nextMemoryIn = 6.0;
    this.finished = false;
  }

  getProgress() {
    return clamp(this.distance / GAME_CONFIG.targetDistance, 0, 1);
  }

  triggerBoost() {
    if (this.player.boostCooldown > 0 || this.finished) return false;
    this.player.boostTimer = GAME_CONFIG.boostDuration;
    this.player.boostCooldown = GAME_CONFIG.boostCooldown;
    this._spawnSplash(this.player.x, this.player.y + 24, '#7de7d8', 9);
    this.callbacks.onPaddle?.();
    return true;
  }

  update(dt, input) {
    if (this.finished) return;

    this.elapsed += dt;
    const progress = this.getProgress();

    // Velocidade cresce de forma gentil ao longo da travessia
    let scrollSpeed =
      GAME_CONFIG.baseScrollSpeed +
      (GAME_CONFIG.maxScrollSpeed - GAME_CONFIG.baseScrollSpeed) * progress;

    if (this.player.boostTimer > 0) {
      this.player.boostTimer = Math.max(0, this.player.boostTimer - dt);
      scrollSpeed *= GAME_CONFIG.boostMultiplier;
    }
    if (this.player.boostCooldown > 0) {
      this.player.boostCooldown = Math.max(0, this.player.boostCooldown - dt);
    }
    if (this.player.invuln > 0) {
      this.player.invuln = Math.max(0, this.player.invuln - dt);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    this.distance += scrollSpeed * dt;
    this.score += scrollSpeed * dt * 0.08;

    // Movimento da canoa (teclado ou toque/ponteiro)
    const bank = this.getBankWidth();
    const minX = bank + 26;
    const maxX = this.width - bank - 26;
    const minY = Math.max(88, this.height * 0.24);
    const maxY = this.height - 64;

    if (input.pointerActive && input.pointerX !== null && input.pointerY !== null) {
      const dx = input.pointerX - this.player.x;
      const dy = input.pointerY - 46 - this.player.y;
      const factor = Math.min(1, dt * 11);
      this.player.vx = (dx * factor) / Math.max(dt, 0.001);
      this.player.vy = (dy * factor) / Math.max(dt, 0.001);
      this.player.x += dx * factor;
      this.player.y += dy * factor;
    } else {
      let ax = 0;
      let ay = 0;
      if (input.left) ax -= 1;
      if (input.right) ax += 1;
      if (input.up) ay -= 1;
      if (input.down) ay += 1;

      if (ax !== 0 && ay !== 0) {
        const inv = 1 / Math.SQRT2;
        ax *= inv;
        ay *= inv;
      }

      const targetVx = ax * GAME_CONFIG.player.speedX;
      const targetVy = ay * GAME_CONFIG.player.speedY;
      this.player.vx += (targetVx - this.player.vx) * Math.min(1, dt * 10);
      this.player.vy += (targetVy - this.player.vy) * Math.min(1, dt * 10);
      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;
    }

    this.player.x = clamp(this.player.x, minX, maxX);
    this.player.y = clamp(this.player.y, minY, maxY);

    const desiredTilt = clamp(this.player.vx / 480, -0.34, 0.34);
    this.player.tilt += (desiredTilt - this.player.tilt) * Math.min(1, dt * 9);
    this.player.paddlePhase += dt * (this.player.boostTimer > 0 ? 11 : 5.5);

    // Esteira da canoa na água
    if (Math.random() < 0.65) {
      this.wakes.push({
        x: this.player.x + randRange(-5, 5),
        y: this.player.y + 24,
        radius: 6,
        alpha: 0.42,
      });
    }

    // Geração de elementos (para de gerar perto da chegada ao trapiche)
    if (progress < 0.94) {
      this.nextObstacleIn -= dt;
      if (this.nextObstacleIn <= 0) {
        this._spawnObstacle(progress);
        const factor = 1 - progress * 0.32;
        this.nextObstacleIn = randRange(
          GAME_CONFIG.spawn.obstacleMin * factor,
          GAME_CONFIG.spawn.obstacleMax * factor
        );
      }

      this.nextWildlifeIn -= dt;
      if (this.nextWildlifeIn <= 0) {
        this._spawnWildlife();
        this.nextWildlifeIn = randRange(GAME_CONFIG.spawn.wildlifeMin, GAME_CONFIG.spawn.wildlifeMax);
      }

      this.nextMemoryIn -= dt;
      if (this.nextMemoryIn <= 0 && this.memoryIndex < BABITONGA_MEMORIES.length) {
        this._spawnMemory();
        this.nextMemoryIn = GAME_CONFIG.spawn.memoryInterval;
      }
    }

    this._updateObstacles(dt, scrollSpeed);
    this._updateCollectibles(dt, scrollSpeed);
    this._updateEffects(dt, scrollSpeed);

    // Verifica chegada ao Trapiche
    if (this.distance >= GAME_CONFIG.targetDistance) {
      this.finished = true;
      this.score += GAME_CONFIG.scores.arrivalBonus + this.hearts * GAME_CONFIG.scores.heartBonus;
      this.callbacks.onVictory?.(this.getSummary());
    }
  }

  _spawnObstacle(progress) {
    const bank = this.getBankWidth();
    const minX = bank + 38;
    const maxX = this.width - bank - 38;
    const types = ['tronco', 'rede', 'pedra'];
    const kind = types[Math.floor(Math.random() * types.length)];

    this.obstacles.push({
      kind,
      x: randRange(minX, maxX),
      y: -48,
      radius: kind === 'rede' ? 26 : kind === 'tronco' ? 24 : 20,
      angle: randRange(-0.35, 0.35),
      driftX: kind === 'tronco' ? randRange(-18, 18) : 0,
      speedFactor: 1 + progress * 0.15,
    });
  }

  _spawnWildlife() {
    const bank = this.getBankWidth();
    const minX = bank + 44;
    const maxX = this.width - bank - 44;
    const isToninha = Math.random() < 0.55;

    if (isToninha) {
      this.collectibles.push({
        kind: 'toninha',
        x: randRange(minX, maxX),
        y: -40,
        radius: 24,
        phase: Math.random() * Math.PI * 2,
        vx: randRange(-26, 26),
        speedFactor: 0.92,
      });
    } else {
      // Guará cruza o céu da baía em diagonal suave
      const fromLeft = Math.random() < 0.5;
      this.collectibles.push({
        kind: 'guara',
        x: fromLeft ? minX : maxX,
        y: -36,
        radius: 25,
        phase: Math.random() * Math.PI * 2,
        vx: fromLeft ? randRange(36, 72) : randRange(-72, -36),
        speedFactor: 0.85,
      });
    }
  }

  _spawnMemory() {
    const bank = this.getBankWidth();
    const minX = bank + 46;
    const maxX = this.width - bank - 46;
    const memoryData = BABITONGA_MEMORIES[this.memoryIndex];
    this.memoryIndex += 1;

    this.collectibles.push({
      kind: 'memoria',
      x: randRange(minX, maxX),
      y: -42,
      radius: 23,
      phase: Math.random() * Math.PI * 2,
      vx: 0,
      speedFactor: 0.88,
      memoryData,
    });
  }

  _updateObstacles(dt, scrollSpeed) {
    const bank = this.getBankWidth();
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const ob = this.obstacles[i];
      ob.y += scrollSpeed * ob.speedFactor * dt;
      ob.x += ob.driftX * dt;
      if (ob.x < bank + 30 || ob.x > this.width - bank - 30) {
        ob.driftX *= -1;
      }

      if (ob.y > this.height + 70) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (this.player.invuln <= 0) {
        const dx = ob.x - this.player.x;
        const dy = ob.y - this.player.y;
        const hitDist = ob.radius + GAME_CONFIG.player.radius - 4;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          this.obstacles.splice(i, 1);
          this._handlePlayerHit();
        }
      }
    }
  }

  _updateCollectibles(dt, scrollSpeed) {
    const bank = this.getBankWidth();
    for (let i = this.collectibles.length - 1; i >= 0; i -= 1) {
      const item = this.collectibles[i];
      item.phase += dt * (item.kind === 'guara' ? 9 : 4.2);
      item.y += scrollSpeed * item.speedFactor * dt;
      item.x += item.vx * dt;

      if (item.kind === 'toninha' && (item.x < bank + 30 || item.x > this.width - bank - 30)) {
        item.vx *= -1;
      }

      if (item.y > this.height + 70 || item.x < -80 || item.x > this.width + 80) {
        this.collectibles.splice(i, 1);
        continue;
      }

      const dx = item.x - this.player.x;
      const dy = item.y - this.player.y;
      const pickDist = item.radius + GAME_CONFIG.player.radius + 8;
      if (dx * dx + dy * dy <= pickDist * pickDist) {
        this.collectibles.splice(i, 1);
        this._handleCollect(item);
      }
    }
  }

  _handlePlayerHit() {
    this.hearts -= 1;
    this.player.invuln = GAME_CONFIG.player.invulnSeconds;
    this.shakeTime = 0.28;
    this.shakeStrength = 8;
    this._spawnSplash(this.player.x, this.player.y, '#f05d5e', 14);
    this.callbacks.onHit?.(this.hearts);

    if (this.hearts <= 0) {
      this.finished = true;
      this.callbacks.onGameOver?.(this.getSummary());
    }
  }

  _handleCollect(item) {
    if (item.kind === 'toninha') {
      this.toninhas += 1;
      this.score += GAME_CONFIG.scores.toninha;
      this._spawnSplash(item.x, item.y, '#8fd3f4', 12);
      this.callbacks.onCollect?.('toninha', null);
    } else if (item.kind === 'guara') {
      this.guaras += 1;
      this.score += GAME_CONFIG.scores.guara;
      this._spawnSplash(item.x, item.y, '#f0544f', 12);
      this.callbacks.onCollect?.('guara', null);
    } else if (item.kind === 'memoria') {
      this.memorias += 1;
      this.score += GAME_CONFIG.scores.memoria;
      this._spawnSplash(item.x, item.y, '#f2cf66', 16);
      if (item.memoryData) {
        this.discovered.push(item.memoryData);
        this.callbacks.onCollect?.('memoria', item.memoryData);
      }
    }
  }

  _spawnSplash(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + randRange(-0.25, 0.25);
      const speed = randRange(45, 145);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randRange(0.32, 0.65),
        maxLife: 0.65,
        size: randRange(2.5, 5.5),
        color,
      });
    }
  }

  _updateEffects(dt, scrollSpeed) {
    for (let i = this.wakes.length - 1; i >= 0; i -= 1) {
      const w = this.wakes[i];
      w.y += scrollSpeed * 0.72 * dt;
      w.radius += dt * 22;
      w.alpha -= dt * 0.7;
      if (w.alpha <= 0) {
        this.wakes.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  getSummary() {
    return {
      score: Math.round(this.score),
      toninhas: this.toninhas,
      guaras: this.guaras,
      memorias: this.memorias,
      hearts: Math.max(0, this.hearts),
      progress: Math.round(this.getProgress() * 100),
      discovered: [...this.discovered],
    };
  }
}
