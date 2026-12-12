/**
 * renderer.js — Renderização 100% procedural em Canvas 2D.
 * Retrata o entardecer sobre a Baía da Babitonga, margens de manguezal,
 * canoa caiçara, toninhas, guarás-vermelhos, garrafas de memória e o Trapiche.
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(rgbA, rgbB, t) {
  const r = Math.round(lerp(rgbA[0], rgbB[0], t));
  const g = Math.round(lerp(rgbA[1], rgbB[1], t));
  const b = Math.round(lerp(rgbA[2], rgbB[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export class BabitongaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(world) {
    const ctx = this.ctx;
    const w = world.width;
    const h = world.height;
    const progress = world.getProgress();

    ctx.save();

    // Screen shake suave no impacto
    if (world.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * world.shakeStrength * 2;
      const sy = (Math.random() - 0.5) * world.shakeStrength * 2;
      ctx.translate(sx, sy);
    }

    this._drawWater(ctx, w, h, world.distance, world.elapsed, progress);
    this._drawMangroveBanks(ctx, w, h, world.getBankWidth(), world.distance);

    if (progress > 0.86) {
      this._drawTrapiche(ctx, w, h, progress);
    }

    this._drawWakes(ctx, world.wakes);
    this._drawObstacles(ctx, world.obstacles, world.elapsed);
    this._drawCollectibles(ctx, world.collectibles, world.elapsed);
    this._drawCanoe(ctx, world.player, world.elapsed);
    this._drawParticles(ctx, world.particles);

    ctx.restore();
  }

  _drawWater(ctx, w, h, distance, elapsed, progress) {
    // Transição atmosférica: fim de tarde azul-turquesa -> ouro -> crepúsculo profundo
    const topColor = lerpColor([14, 72, 92], [18, 25, 52], progress);
    const midColor = lerpColor([11, 52, 74], [12, 22, 42], progress);
    const botColor = lerpColor([8, 34, 54], [9, 14, 28], progress);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, botColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Reflexo dourado do pôr do sol na água
    const sunGlow = ctx.createRadialGradient(w * 0.5, 0, 12, w * 0.5, h * 0.14, w * 0.52);
    const sunAlpha = lerp(0.32, 0.14, progress);
    sunGlow.addColorStop(0, `rgba(242, 185, 80, ${sunAlpha})`);
    sunGlow.addColorStop(0.5, `rgba(232, 118, 72, ${sunAlpha * 0.45})`);
    sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h * 0.65);

    // Ondículas paralelas em movimento
    ctx.strokeStyle = 'rgba(170, 232, 240, 0.11)';
    ctx.lineWidth = 1.5;
    const spacing = 42;
    const offsetY = (distance * 0.78) % spacing;

    for (let y = -spacing + offsetY; y < h + spacing; y += spacing) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 48) {
        const wave = Math.sin(x * 0.025 + elapsed * 2.1 + y * 0.03) * 4;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  }

  _drawMangroveBanks(ctx, w, h, bankW, distance) {
    const step = 64;
    const offset = (distance * 0.9) % step;

    // Margem esquerda
    ctx.fillStyle = '#0c231c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let y = -step; y <= h + step; y += step) {
      const wy = y + offset;
      const sway = Math.sin((y + distance * 0.9) * 0.015) * 9;
      ctx.lineTo(bankW + sway, wy);
    }
    ctx.lineTo(0, h + step);
    ctx.closePath();
    ctx.fill();

    // Margem direita
    ctx.beginPath();
    ctx.moveTo(w, 0);
    for (let y = -step; y <= h + step; y += step) {
      const wy = y + offset;
      const sway = Math.cos((y + distance * 0.9) * 0.014) * 9;
      ctx.lineTo(w - bankW - sway, wy);
    }
    ctx.lineTo(w, h + step);
    ctx.closePath();
    ctx.fill();

    // Copas de mangue estilizadas nas duas margens
    for (let y = -step; y <= h + step; y += step) {
      const wy = y + offset;
      ctx.fillStyle = '#15382c';
      ctx.beginPath();
      ctx.arc(bankW * 0.45, wy, bankW * 0.46, 0, Math.PI * 2);
      ctx.arc(w - bankW * 0.45, wy + 24, bankW * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTrapiche(ctx, w, h, progress) {
    // O Trapiche de Itapoá surge no topo conforme a chegada se aproxima
    const t = (progress - 0.86) / 0.14;
    const dockY = lerp(-90, h * 0.18, t);
    const dockW = Math.min(260, w * 0.56);
    const dockX = (w - dockW) * 0.5;

    ctx.save();
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(dockX, dockY, dockW, 38);

    // Tábuas de madeira
    ctx.strokeStyle = '#3b2414';
    ctx.lineWidth = 2;
    for (let x = dockX + 14; x < dockX + dockW; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, dockY);
      ctx.lineTo(x, dockY + 38);
      ctx.stroke();
    }

    // Lanternas douradas do trapiche
    const lanterns = [dockX + 12, dockX + dockW - 12];
    lanterns.forEach((lx) => {
      const glow = ctx.createRadialGradient(lx, dockY + 19, 2, lx, dockY + 19, 34);
      glow.addColorStop(0, 'rgba(242, 207, 102, 0.95)');
      glow.addColorStop(1, 'rgba(242, 207, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, dockY + 19, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(lx, dockY + 19, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#f2cf66';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRAPICHE DE ITAPOÁ', w * 0.5, dockY + 23);
    ctx.restore();
  }

  _drawWakes(ctx, wakes) {
    wakes.forEach((w) => {
      ctx.strokeStyle = `rgba(180, 238, 245, ${w.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    });
  }

  _drawObstacles(ctx, obstacles, elapsed) {
    obstacles.forEach((ob) => {
      ctx.save();
      ctx.translate(ob.x, ob.y);

      if (ob.kind === 'tronco') {
        ctx.rotate(ob.angle + Math.sin(elapsed * 2 + ob.x) * 0.05);
        ctx.fillStyle = '#6f482b';
        ctx.beginPath();
        ctx.roundRect(-28, -9, 56, 18, 8);
        ctx.fill();
        ctx.strokeStyle = '#9c6c46';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, -2);
        ctx.lineTo(14, -2);
        ctx.moveTo(-10, 4);
        ctx.lineTo(20, 4);
        ctx.stroke();
      } else if (ob.kind === 'rede') {
        // Rede de pesca com boias alaranjadas
        ctx.strokeStyle = 'rgba(220, 226, 235, 0.58)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let gx = -18; gx <= 18; gx += 9) {
          ctx.beginPath();
          ctx.moveTo(gx, -13);
          ctx.lineTo(gx, 13);
          ctx.stroke();
        }
        // Boias
        [-22, 0, 22].forEach((bx) => {
          ctx.fillStyle = '#f0713e';
          ctx.beginPath();
          ctx.arc(bx, -10, 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Pedra rasa com espuma ao redor
        ctx.strokeStyle = 'rgba(205, 240, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 22 + Math.sin(elapsed * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#53606e';
        ctx.beginPath();
        ctx.moveTo(-18, 4);
        ctx.lineTo(-10, -14);
        ctx.lineTo(8, -16);
        ctx.lineTo(19, -2);
        ctx.lineTo(12, 14);
        ctx.lineTo(-12, 13);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    });
  }

  _drawCollectibles(ctx, collectibles, elapsed) {
    collectibles.forEach((item) => {
      ctx.save();
      ctx.translate(item.x, item.y);

      if (item.kind === 'toninha') {
        const jump = Math.sin(item.phase) * 5;
        // Aura na água
        ctx.strokeStyle = 'rgba(143, 211, 244, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 6, 24, 10, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Corpo prateado-azulado da toninha em arco
        ctx.translate(0, jump);
        ctx.fillStyle = '#9fd9f5';
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 8, -0.25, 0, Math.PI * 2);
        ctx.fill();
        // Bico longo característico da toninha
        ctx.strokeStyle = '#bce6fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(14, -4);
        ctx.lineTo(24, -8);
        ctx.stroke();
        // Nadadeira dorsal
        ctx.fillStyle = '#73b8dd';
        ctx.beginPath();
        ctx.moveTo(-2, -6);
        ctx.lineTo(4, -14);
        ctx.lineTo(7, -5);
        ctx.closePath();
        ctx.fill();
      } else if (item.kind === 'guara') {
        // Sombra leve na água abaixo do voo
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(6, 18, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        const flap = Math.sin(item.phase) * 10;
        const dir = item.vx >= 0 ? 1 : -1;
        ctx.scale(dir, 1);

        // Asas escarlates do guará-vermelho
        ctx.strokeStyle = '#f04740';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.quadraticCurveTo(-12, -14 + flap, -22, -6 + flap);
        ctx.moveTo(-2, 0);
        ctx.quadraticCurveTo(-8, 12 - flap * 0.6, -18, 8 - flap * 0.6);
        ctx.stroke();

        // Corpo e bico curvo
        ctx.fillStyle = '#ff5a52';
        ctx.beginPath();
        ctx.ellipse(2, 0, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2d1c1c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.quadraticCurveTo(20, 0, 22, 6);
        ctx.stroke();
      } else if (item.kind === 'memoria') {
        // Garrafa luminosa com pergaminho de memória caiçara
        const pulse = 1 + Math.sin(elapsed * 5 + item.phase) * 0.14;
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28 * pulse);
        glow.addColorStop(0, 'rgba(242, 207, 102, 0.75)');
        glow.addColorStop(1, 'rgba(242, 207, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(Math.sin(item.phase) * 0.22);
        ctx.fillStyle = 'rgba(210, 245, 240, 0.88)';
        ctx.beginPath();
        ctx.roundRect(-8, -11, 16, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#c9a227';
        ctx.fillRect(-4, -15, 8, 5);
        ctx.fillStyle = '#f4dfb0';
        ctx.fillRect(-4, -4, 8, 10);
      }

      ctx.restore();
    });
  }

  _drawCanoe(ctx, player, elapsed) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.tilt);

    // Pisca suavemente durante invulnerabilidade pós-colisão
    if (player.invuln > 0 && Math.floor(elapsed * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Brilho sutil durante remada forte
    if (player.boostTimer > 0) {
      const aura = ctx.createRadialGradient(0, 4, 8, 0, 4, 38);
      aura.addColorStop(0, 'rgba(56, 217, 192, 0.45)');
      aura.addColorStop(1, 'rgba(56, 217, 192, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 4, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    // Remo animado dos lados
    const paddleSwing = Math.sin(player.paddlePhase) * 10;
    ctx.strokeStyle = '#d8b37c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-24, 6 + paddleSwing);
    ctx.moveTo(10, -2);
    ctx.lineTo(24, 6 - paddleSwing);
    ctx.stroke();

    // Casco da canoa caiçara
    ctx.fillStyle = '#8b4d28';
    ctx.strokeStyle = '#e3be87';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.quadraticCurveTo(16, -8, 12, 24);
    ctx.quadraticCurveTo(0, 31, -12, 24);
    ctx.quadraticCurveTo(-16, -8, 0, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Interior e bancos de madeira
    ctx.fillStyle = '#532a14';
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(10, -5, 7, 18);
    ctx.quadraticCurveTo(0, 23, -7, 18);
    ctx.quadraticCurveTo(-10, -5, 0, -21);
    ctx.closePath();
    ctx.fill();

    // Remador com chapéu de palha caiçara
    ctx.fillStyle = '#2d7d78';
    ctx.beginPath();
    ctx.arc(0, 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e7c677';
    ctx.beginPath();
    ctx.arc(0, 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87d34';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  _drawParticles(ctx, particles) {
    particles.forEach((p) => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
}
