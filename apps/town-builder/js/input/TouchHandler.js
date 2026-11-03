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

  for (let dx = 0; dx < tamanhoPincel; dx++) {
    for (let dy = 0; dy < tamanhoPincel; dy++) {
      const tx = gx - offset + dx;
      const ty = gy - offset + dy;
      if (tx < 0 || tx >= gridSize || ty < 0 || ty >= gridSize) continue;

      const celula = grid[tx][ty];
      if (ferramentaAtual === "apagar") {
        if (filtroCamada === "objetos") {
          if (celula.objeto) {
            celula.objeto = null;
            houveMudanca = true;
          }
        } else if (filtroCamada === "terreno") {
          if (celula.terreno !== "grass") {
            celula.terreno = "grass";
            houveMudanca = true;
          }
        } else {
          if (celula.objeto) {
            celula.objeto = null;
            houveMudanca = true;
          } else if (celula.terreno !== "grass") {
            celula.terreno = "grass";
            houveMudanca = true;
          }
        }
      } else if (ferramentaAtual === "pintar" && def) {
        if (def.tipo === "terreno") {
          if (filtroCamada !== "objetos") {
            if (celula.terreno !== def.id) {
              celula.terreno = def.id;
              houveMudanca = true;
            }
          }
        } else {
          if (filtroCamada !== "terreno") {
            if (celula.objeto !== def.id) {
              celula.objeto = def.id;
              celula.nivel = 1;
              houveMudanca = true;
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
