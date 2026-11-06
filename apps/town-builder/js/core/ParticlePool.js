/**
 * VOID_OS ParticlePool
 * Sistema de Pooling de Partículas Isométricas pré-alocadas (Zero Garbage Collection Spikes).
 */

const isMobileDevice = typeof navigator !== "undefined" && (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (typeof window !== "undefined" && window.innerWidth < 840));
export const MAX_PARTICULAS = isMobileDevice ? 64 : 192;

export const particlePool = Array.from({ length: MAX_PARTICULAS }, () => ({
  ativa: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  vida: 0,
  tamanho: 0,
  tipo: "fumaca"
}));

let _bridge3DCallback = null;

/**
 * Registra ponte de sincronização com o motor 3D ShaderMaterial (VoidParticleEngine3D)
 */
export function setParticleBridge3D(fn) {
  _bridge3DCallback = typeof fn === "function" ? fn : null;
}

/**
 * Spawna uma partícula reaproveitando um slot inativo do pool e espelha no ShaderMaterial 3D
 */
export function spawnParticula(x, y, vx, vy, vida, tamanho, tipo = "fumaca") {
  if (_bridge3DCallback) {
    _bridge3DCallback(x, y, vx, vy, vida, tamanho, tipo);
  }
  for (let i = 0; i < MAX_PARTICULAS; i++) {
    const p = particlePool[i];
    if (!p.ativa) {
      p.ativa = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.vida = vida;
      p.tamanho = tamanho;
      p.tipo = tipo;
      return p;
    }
  }
  return null;
}

/**
 * Retorna o número de partículas atualmente ativas
 */
export function contarParticulasAtivas() {
  let count = 0;
  for (let i = 0; i < MAX_PARTICULAS; i++) {
    if (particlePool[i].ativa) count++;
  }
  return count;
}

/**
 * Atualiza o ciclo de vida e posições das partículas
 */
export function atualizarParticulas(dt, animacoesAtivas = true, grid = null, CATALOGO = null, isoX = null, isoY = null, gridSize = 24) {
  if (!animacoesAtivas) return;

  // Emissões ambientais de chaminés e forjas no mapa
  if (grid && CATALOGO && isoX && isoY) {
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const c = grid[x][y];
        if (c && c.objeto) {
          const def = CATALOGO[c.objeto];
          if (def && def.chamine && Math.random() < 0.12) {
            spawnParticula(
              isoX(x, y) + def.chamine[0],
              isoY(x, y) + def.chamine[1],
              (Math.random() - 0.2) * 8,
              -Math.random() * 16 - 10,
              1.0,
              3 + Math.random() * 3,
              "fumaca"
            );
          }
          if (def && def.faiscas && Math.random() < 0.15) {
            spawnParticula(
              isoX(x, y) + (Math.random() - 0.5) * 8,
              isoY(x, y) - 10,
              (Math.random() - 0.5) * 12,
              -Math.random() * 20 - 15,
              0.8,
              2,
              "faisca"
            );
          }
        }
      }
    }
  }

  // Integração física dos projéteis no pool
  for (let i = 0; i < MAX_PARTICULAS; i++) {
    const p = particlePool[i];
    if (!p.ativa) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vida -= dt * 0.7;
    p.tamanho += dt * 3;
    if (p.vida <= 0) {
      p.ativa = false;
    }
  }
}

/**
 * Renderiza todas as partículas ativas no contexto 2D
 */
export function renderizarParticulas(context) {
  for (let i = 0; i < MAX_PARTICULAS; i++) {
    const p = particlePool[i];
    if (!p.ativa) continue;

    const vidaClamp = Math.max(0, Math.min(1, p.vida));
    context.save();

    if (p.tipo === "fumaca") {
      context.fillStyle = `rgba(220, 220, 230, ${vidaClamp * 0.45})`;
      context.beginPath();
      context.arc(p.x, p.y, Math.max(1, p.tamanho), 0, Math.PI * 2);
      context.fill();
    } else if (p.tipo === "faisca" || p.tipo === "fogo") {
      context.fillStyle = `rgba(255, 170, 0, ${vidaClamp})`;
      context.fillRect(p.x - p.tamanho / 2, p.y - p.tamanho / 2, p.tamanho, p.tamanho);
    } else if (p.tipo === "ouro") {
      context.fillStyle = `rgba(234, 179, 8, ${vidaClamp})`;
      context.beginPath();
      context.arc(p.x, p.y, Math.max(1, p.tamanho * 0.8), 0, Math.PI * 2);
      context.fill();
    } else if (p.tipo === "madeira") {
      context.fillStyle = `rgba(180, 83, 9, ${vidaClamp})`;
      context.fillRect(p.x - p.tamanho / 2, p.y - p.tamanho / 2, p.tamanho, p.tamanho);
    } else if (p.tipo === "sangue") {
      context.fillStyle = `rgba(220, 38, 38, ${vidaClamp * 0.85})`;
      context.beginPath();
      context.arc(p.x, p.y, Math.max(1, p.tamanho * 0.9), 0, Math.PI * 2);
      context.fill();
    } else if (p.tipo === "magia") {
      context.fillStyle = `rgba(192, 132, 252, ${vidaClamp * 0.9})`;
      context.shadowColor = "#c084fc";
      context.shadowBlur = 6;
      context.beginPath();
      context.arc(p.x, p.y, Math.max(1, p.tamanho * 0.85), 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = `rgba(255, 255, 255, ${vidaClamp * 0.5})`;
      context.fillRect(p.x, p.y, p.tamanho, p.tamanho);
    }

    context.restore();
  }
}
