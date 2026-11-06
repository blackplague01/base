/**
 * VOID_OS TouchHandler
 * Manipulação de gestos de toque móvel, Thumbstick flutuante virtual,
 * Pinch-to-Zoom e aplicação de ferramentas de pincel/cursor na grade isométrica.
 */

export const STICK_MAX_RADIUS = 45;

export const touchState = {
  stickActive: false,
  stickId: null,
  startX: 0,
  startY: 0,
  currentX: 0,
  currentY: 0,
  vx: 0,
  vy: 0,
  pinchActive: false,
  initialPinchDist: 0,
  initialPinchZoom: 1.0,
  longPressTimer: null,
  longPressTriggered: false,
  touches: new Map()
};

/**
 * Atualiza o deslocamento suave da câmara quando o joystick virtual está inclinado
 */
export function atualizarVirtualStickMovement(dt, camera, touchStateObj = touchState, onMove = null) {
  if (touchStateObj.stickActive && (touchStateObj.vx !== 0 || touchStateObj.vy !== 0)) {
    const vel = 360 * (1 / camera.zoom);
    camera.x -= touchStateObj.vx * vel * dt;
    camera.y -= touchStateObj.vy * vel * dt;
    if (onMove) onMove();
  }
}

/**
 * Converte a posição do ponteiro na tela para as coordenadas inteiras da grade isométrica
 */
export function obterPosicaoRelativa(clientX, clientY, canvas, camera, screenToIso) {
  const rect = canvas.getBoundingClientRect();
  const mundoX = (clientX - rect.left - camera.x) / camera.zoom;
  const mundoY = (clientY - rect.top - camera.y) / camera.zoom;
  return screenToIso(mundoX, mundoY);
}

/**
 * Algoritmo Flood-Fill de 4 direções para substituição de terrenos contíguos
 */
export function floodFillTerreno(startX, startY, alvo, novo, grid, gridSize = 24) {
  if (!grid || startX < 0 || startX >= gridSize || startY < 0 || startY >= gridSize) return;
  if (alvo === novo) return;

  const fila = [[startX, startY]];
  const visitado = new Set();

  while (fila.length > 0) {
    const [x, y] = fila.pop();
    const chave = `${x},${y}`;
    if (visitado.has(chave)) continue;
    visitado.add(chave);

    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) continue;
    if (!grid[x] || !grid[x][y] || grid[x][y].terreno !== alvo) continue;

    grid[x][y].terreno = novo;
    fila.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}

/**
 * Normaliza pegadas de estruturas e árvores (suporta "4x4", "2x2", "2x1", "1x1" ou { w, h })
 */
export function normalizarFootprint(footprint) {
  if (!footprint) return { w: 1, h: 1 };
  if (typeof footprint === 'object' && Number.isInteger(footprint.w) && Number.isInteger(footprint.h)) {
    return { w: Math.max(1, footprint.w), h: Math.max(1, footprint.h) };
  }
  if (typeof footprint === 'string') {
    const partes = footprint.toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);
    return { w: Math.max(1, partes[0] || 1), h: Math.max(1, partes[1] || 1) };
  }
  return { w: 1, h: 1 };
}

/**
 * Remove atomicamente um objeto e todas as células bloqueadas por sua pegada (footprint)
 */
export function desalocarObjetoEFootprint(tx, ty, grid, gridSize = 24, CATALOGO = null) {
  if (!grid || tx < 0 || tx >= gridSize || ty < 0 || ty >= gridSize) return false;
  const celula = grid[tx][ty];
  if (!celula) return false;

  let ax = tx;
  let ay = ty;
  if (celula.ancora && Number.isInteger(celula.ancora.x) && Number.isInteger(celula.ancora.y)) {
    ax = celula.ancora.x;
    ay = celula.ancora.y;
  }

  const celAncora = grid[ax] && grid[ax][ay];
  const objId = celAncora ? celAncora.objeto : null;
  const def = (CATALOGO && objId) ? CATALOGO[objId] : null;
  const fp = normalizarFootprint(def ? def.footprint : null);
  const fpW = fp.w;
  const fpH = fp.h;

  let limpou = false;
  for (let dx = 0; dx < fpW; dx++) {
    for (let dy = 0; dy < fpH; dy++) {
      const px = ax + dx;
      const py = ay + dy;
      if (px >= 0 && px < gridSize && py >= 0 && py < gridSize) {
        const c = grid[px][py];
        if (c.objeto || c.bloqueado || c.ancora) {
          c.objeto = null;
          c.bloqueado = false;
          c.ancora = null;
          c.nivel = 1;
          limpou = true;
        }
      }
    }
  }
  return limpou;
}

/**
 * Aplicação das ferramentas de pincel, borracha, conta-gotas, balde ou cursor
 */
export function aplicarPincel(
  gx,
  gy,
  ferramentaAtual,
  tileSelecionado,
  tamanhoPincel,
  filtroCamada,
  grid,
  CATALOGO,
  callbacks = {}
) {
  const {
    abrirInspecaoCultural,
    selecionarTile,
    atualizarBotoesFerramentas,
    salvarHistorico,
    dispararSussurro,
    gridSize = 24
  } = callbacks;

  if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) return;

  if (ferramentaAtual === "cursor") {
    if (abrirInspecaoCultural) abrirInspecaoCultural(gx, gy);
    return;
  }

  const def = CATALOGO ? CATALOGO[tileSelecionado] : null;

  if (ferramentaAtual === "gotas") {
    const celula = grid[gx][gy];
    if (selecionarTile) {
      selecionarTile(celula.objeto || celula.terreno);
    }
    if (atualizarBotoesFerramentas) {
      atualizarBotoesFerramentas("pintar");
    }
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(25);
    return;
  }

  if (ferramentaAtual === "balde") {
    if (filtroCamada === "objetos") {
      if (dispararSussurro) dispararSussurro("Balde de tinta afeta apenas terrenos (filtro atual: Só Prédios).");
      return;
    }
    const celula = grid[gx][gy];
    if (def && def.tipo === "terreno" && celula.terreno !== def.id) {
      floodFillTerreno(gx, gy, celula.terreno, def.id, grid, gridSize);
      if (salvarHistorico) salvarHistorico();
      if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(30);
    }
    return;
  }

  let houveMudanca = false;
  const offset = Math.floor((tamanhoPincel - 1) / 2);

  // 1. Ferramenta Apagar: expurga objetos (e seus footprints atômicos) ou reverte terrenos
  if (ferramentaAtual === "apagar") {
    for (let dx = 0; dx < tamanhoPincel; dx++) {
      for (let dy = 0; dy < tamanhoPincel; dy++) {
        const tx = gx - offset + dx;
        const ty = gy - offset + dy;
        if (tx < 0 || tx >= gridSize || ty < 0 || ty >= gridSize) continue;

        const celula = grid[tx][ty];
        if (filtroCamada === "objetos") {
          if (celula.objeto || celula.bloqueado || celula.ancora) {
            if (desalocarObjetoEFootprint(tx, ty, grid, gridSize, CATALOGO)) {
              houveMudanca = true;
            }
          }
        } else if (filtroCamada === "terreno") {
          if (celula.terreno !== "grass") {
            celula.terreno = "grass";
            houveMudanca = true;
          }
        } else {
          if (celula.objeto || celula.bloqueado || celula.ancora) {
            if (desalocarObjetoEFootprint(tx, ty, grid, gridSize, CATALOGO)) {
              houveMudanca = true;
            }
          } else if (celula.terreno !== "grass") {
            celula.terreno = "grass";
            houveMudanca = true;
          }
        }
      }
    }
  } else if (ferramentaAtual === "pintar" && def) {
    // 2. Pintura de Terreno
    if (def.tipo === "terreno") {
      if (filtroCamada !== "objetos") {
        for (let dx = 0; dx < tamanhoPincel; dx++) {
          for (let dy = 0; dy < tamanhoPincel; dy++) {
            const tx = gx - offset + dx;
            const ty = gy - offset + dy;
            if (tx < 0 || tx >= gridSize || ty < 0 || ty >= gridSize) continue;
            const celula = grid[tx][ty];
            if (celula.terreno !== def.id) {
              celula.terreno = def.id;
              houveMudanca = true;
            }
          }
        }
      }
    } else {
      // 3. Pintura de Objetos / Flora / Monumentos
      if (filtroCamada !== "terreno") {
        const fp = normalizarFootprint(def.footprint);
        const fpW = fp.w;
        const fpH = fp.h;

        if (fpW > 1 || fpH > 1) {
          // Validação atômica de pegada multi-tile (2x2, 4x4)
          if (gx + fpW > gridSize || gy + fpH > gridSize) {
            if (dispararSussurro) dispararSussurro(`Espaço insuficiente nos confins do mapa para erigir ${def.nome || 'estrutura'} (${fpW}x${fpH}).`);
            return;
          }

          let impedimento = null;
          for (let fx = 0; fx < fpW; fx++) {
            for (let fy = 0; fy < fpH; fy++) {
              const cx = gx + fx;
              const cy = gy + fy;
              const c = grid[cx][cy];
              if (c.terreno === "water") {
                impedimento = "Águas profundas impedem a fundação.";
                break;
              }
              if (c.objeto || c.bloqueado) {
                impedimento = "Área obstruída por outra estrutura.";
                break;
              }
            }
            if (impedimento) break;
          }

          if (impedimento) {
            if (dispararSussurro) dispararSussurro(impedimento);
            return;
          }

          // Assenta a estrutura atômica com âncora soberana e periferia bloqueada
          for (let fx = 0; fx < fpW; fx++) {
            for (let fy = 0; fy < fpH; fy++) {
              const cx = gx + fx;
              const cy = gy + fy;
              const c = grid[cx][cy];
              if (fx === 0 && fy === 0) {
                c.objeto = def.id;
                c.nivel = 1;
                c.bloqueado = false;
                c.ancora = null;
              } else {
                c.objeto = null;
                c.nivel = 1;
                c.bloqueado = true;
                c.ancora = { x: gx, y: gy };
              }
            }
          }
          houveMudanca = true;
        } else {
          // Estrutura 1x1 convencional com raio de pincel
          for (let dx = 0; dx < tamanhoPincel; dx++) {
            for (let dy = 0; dy < tamanhoPincel; dy++) {
              const tx = gx - offset + dx;
              const ty = gy - offset + dy;
              if (tx < 0 || tx >= gridSize || ty < 0 || ty >= gridSize) continue;
              const c = grid[tx][ty];
              if (c.terreno === "water") continue;
              if (c.bloqueado || c.ancora) {
                desalocarObjetoEFootprint(tx, ty, grid, gridSize, CATALOGO);
              }
              if (c.objeto !== def.id) {
                c.objeto = def.id;
                c.nivel = 1;
                c.bloqueado = false;
                c.ancora = null;
                houveMudanca = true;
              }
            }
          }
        }
      }
    }
  }

  if (houveMudanca) {
    if (
      ferramentaAtual === "pintar" &&
      def &&
      def.pop > 0 &&
      dispararSussurro &&
      typeof window !== "undefined" &&
      window.GameState &&
      Array.isArray(window.GameState.criaturas) &&
      window.GameState.criaturas.length >= 16
    ) {
      dispararSussurro("⚠️ Limite da Legião (16/16 almas): habitação erguida como monumento, sem despertar novos servos.");
    }
    if (salvarHistorico) salvarHistorico();
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);
  }
}
