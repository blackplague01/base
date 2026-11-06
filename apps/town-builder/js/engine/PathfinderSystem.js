/**
 * VOID_OS PathfinderSystem
 * Sistema soberano de navegação em grade isométrica 2:1.
 * Opera com motor dual:
 * 1. EasyStar.js (v0.4.4): A* com time-slicing assíncrono, desvio de quinas e custo de estradas.
 * 2. Motor A* Nativo: Algoritmo interno em ES6 para execução instantânea síncrona e headless/Node.
 */

export const CUSTOS_TERRENO = {
  ESTRADA: 1.0,         // Cobblestone, dirt, pontes — o caminho sagrado
  TERRENO_LIVRE: 4.0,   // Grama escura, clareiras abertas
  ELEVACAO_PASSO: 2.5,  // Custo adicional por desnível
  INFINITO: 999999.0    // Bloqueado / Intransponível
};

export const TIPO_TILE_EASYSTAR = {
  BLOQUEADO: 0,
  ESTRADA: 1,
  LIVRE: 2
};

const DIRS_4 = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 }
];

class PriorityQueue {
  constructor() {
    this.items = [];
  }

  push(element, priority) {
    let inserted = false;
    for (let i = 0; i < this.items.length; i++) {
      if (priority < this.items[i].priority) {
        this.items.splice(i, 0, { element, priority });
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      this.items.push({ element, priority });
    }
  }

  pop() {
    return this.items.shift()?.element;
  }

  isEmpty() {
    return this.items.length === 0;
  }
}

class PathfinderSystemClass {
  constructor() {
    this._pathCache = new Map();
    this._CACHE_TTL_MS = 4000;
    this._MAX_CACHE_ENTRIES = 150;
    this._totalCalculos = 0;
    this._cacheHits = 0;
    this._ultimoTempoCalculoMs = 0;

    // Instância do EasyStar.js
    this._easystar = null;
    this._easystarPronto = false;
    this._ultimoGridSnapshot = null;
  }

  /**
   * Inicializa o EasyStar.js caso a biblioteca esteja presente no DOM/Window
   */
  initEasyStar(grid = null) {
    const EasyStarLib = typeof window !== "undefined" ? (window.EasyStar?.js || window.EasyStar) : null;
    if (!EasyStarLib) {
      this._easystar = null;
      this._easystarPronto = false;
      return false;
    }

    try {
      this._easystar = new EasyStarLib();
      this._easystar.setAcceptableTiles([TIPO_TILE_EASYSTAR.ESTRADA, TIPO_TILE_EASYSTAR.LIVRE]);
      this._easystar.setTileCost(TIPO_TILE_EASYSTAR.ESTRADA, CUSTOS_TERRENO.ESTRADA);
      this._easystar.setTileCost(TIPO_TILE_EASYSTAR.LIVRE, CUSTOS_TERRENO.TERRENO_LIVRE);
      this._easystar.enableDiagonals();
      this._easystar.disableCornerCutting();
      this._easystar.setIterationsPerCalculation(5000);

      this._easystarPronto = true;
      if (grid) {
        this.sincronizarGrade(grid);
      }
      return true;
    } catch (e) {
      console.warn("[PathfinderSystem] Falha ao inicializar EasyStar, operando em modo A* nativo:", e);
      this._easystar = null;
      this._easystarPronto = false;
      return false;
    }
  }

  /**
   * Converte a matriz de objetos do grid em uma matriz numérica de 2D para o EasyStar
   */
  sincronizarGrade(grid) {
    this.invalidarCache();
    if (!grid || !this._easystarPronto || !this._easystar) return;

    const size = grid.length;
    const matrix = [];

    for (let y = 0; y < size; y++) {
      matrix[y] = [];
      for (let x = 0; x < size; x++) {
        const cell = grid[x]?.[y];
        if (!cell) {
          matrix[y][x] = TIPO_TILE_EASYSTAR.BLOQUEADO;
          continue;
        }

        const ehVia = cell.terreno === "cobblestone" || cell.terreno === "dirt" || cell.objeto === "wood_bridge" || cell.objeto === "gate";
        const ehObstaculo = cell.objeto && cell.objeto !== "wood_bridge" && cell.objeto !== "gate";

        if (ehObstaculo) {
          matrix[y][x] = TIPO_TILE_EASYSTAR.BLOQUEADO;
        } else if (ehVia) {
          matrix[y][x] = TIPO_TILE_EASYSTAR.ESTRADA;
        } else {
          matrix[y][x] = TIPO_TILE_EASYSTAR.LIVRE;
        }
      }
    }

    try {
      this._easystar.setGrid(matrix);
      this._ultimoGridSnapshot = grid;
    } catch (e) {
      console.warn("[PathfinderSystem] Erro ao sincronizar matriz no EasyStar:", e);
    }
  }

  /**
   * Expura entradas expiradas para prevenir Memory Leaks em sessões longas
   */
  _purgarCacheExpirado(agora) {
    for (const [chave, entrada] of this._pathCache.entries()) {
      if ((agora - entrada.timestamp) >= this._CACHE_TTL_MS) {
        this._pathCache.delete(chave);
      }
    }
    if (this._pathCache.size >= this._MAX_CACHE_ENTRIES) {
      let iter = 0;
      const alvoRemocao = Math.floor(this._MAX_CACHE_ENTRIES * 0.3);
      for (const chave of this._pathCache.keys()) {
        this._pathCache.delete(chave);
        iter++;
        if (iter >= alvoRemocao) break;
      }
    }
  }

  /**
   * Limpa o cache de caminhos quando o mundo sofrer mutações (construção/demolição)
   */
  invalidarCache() {
    this._pathCache.clear();
  }

  /**
   * Determina o custo de travessia para uma célula específica (Motor Nativo)
   */
  calcularCusto(fromX, fromY, toX, toY, grid, targetX, targetY) {
    const size = grid.length;
    if (toX < 0 || toY < 0 || toX >= size || toY >= size) return CUSTOS_TERRENO.INFINITO;

    const cell = grid[toX]?.[toY];
    if (!cell) return CUSTOS_TERRENO.INFINITO;

    const ehDestinoFinal = (toX === targetX && toY === targetY);
    if (!ehDestinoFinal && cell.objeto) {
      if (cell.objeto !== "wood_bridge" && cell.objeto !== "gate") {
        return CUSTOS_TERRENO.INFINITO;
      }
    }

    let custoBase = CUSTOS_TERRENO.TERRENO_LIVRE;
    const t = cell.terreno;

    if (t === "cobblestone" || t === "dirt" || cell.objeto === "wood_bridge" || cell.objeto === "gate") {
      custoBase = CUSTOS_TERRENO.ESTRADA;
    }

    const fromCell = grid[fromX]?.[fromY];
    if (fromCell && cell.elevacao !== undefined && fromCell.elevacao !== undefined) {
      const diffElev = Math.abs(cell.elevacao - fromCell.elevacao);
      if (diffElev > 0) {
        custoBase += diffElev * CUSTOS_TERRENO.ELEVACAO_PASSO;
      }
    }

    return custoBase;
  }

  /**
   * Heurística Manhattan
   */
  heuristica(x1, y1, x2, y2) {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  /**
   * Encontra vizinhos caminháveis adjacentes a um alvo ocupado (ex: árvore, rocha, celeiro)
   */
  encontrarVizinhoMaisAcessivel(targetX, targetY, startX, startY, grid) {
    const size = grid.length;
    let melhorVizinho = null;
    let menorDist = Infinity;

    for (const d of DIRS_4) {
      const nx = targetX + d.dx;
      const ny = targetY + d.dy;
      if (nx >= 0 && ny >= 0 && nx < size && ny < size) {
        const c = grid[nx][ny];
        const livre = !c.objeto || c.objeto === "wood_bridge" || c.objeto === "gate";
        if (livre) {
          const dist = Math.hypot(nx - startX, ny - startY);
          if (dist < menorDist) {
            menorDist = dist;
            melhorVizinho = { x: nx, y: ny };
          }
        }
      }
    }
    return melhorVizinho;
  }

  /**
   * Encontra o trajeto A* ideal conectando a origem ao destino.
   * Retorna array de waypoints ordenados: [{x, y}, {x, y}, ...]
   */
  encontrarCaminho(startX, startY, targetX, targetY, grid, opcoes = {}) {
    if (!grid || grid.length === 0) return [];

    const sx = Math.max(0, Math.min(grid.length - 1, Math.round(startX)));
    const sy = Math.max(0, Math.min(grid.length - 1, Math.round(startY)));
    let tx = Math.max(0, Math.min(grid.length - 1, Math.round(targetX)));
    let ty = Math.max(0, Math.min(grid.length - 1, Math.round(targetY)));

    if (sx === tx && sy === ty) return [];

    // Se o destino estiver ocupado por um obstáculo e não for caminhável, busca o vizinho livre
    const targetCell = grid[tx]?.[ty];
    const targetBloqueado = targetCell?.objeto && targetCell.objeto !== "wood_bridge" && targetCell.objeto !== "gate";
    if (targetBloqueado && !opcoes.alvoExato) {
      const vizinho = this.encontrarVizinhoMaisAcessivel(tx, ty, sx, sy, grid);
      if (vizinho) {
        tx = vizinho.x;
        ty = vizinho.y;
        if (sx === tx && sy === ty) return [];
      }
    }

    // Consulta de Cache com TTL
    const cacheKey = `${sx},${sy}->${tx},${ty}`;
    const agora = Date.now();
    const cached = this._pathCache.get(cacheKey);
    if (cached && (agora - cached.timestamp) < this._CACHE_TTL_MS) {
      this._cacheHits++;
      return [...cached.path];
    }

    const tInicio = performance?.now ? performance.now() : 0;
    this._totalCalculos++;

    // 1. Tenta calcular via EasyStar com time-slicing se estiver ativo
    if (this._easystarPronto && this._easystar && this._ultimoGridSnapshot === grid) {
      let caminhoEasyStar = null;
      try {
        this._easystar.findPath(sx, sy, tx, ty, (path) => {
          if (path && Array.isArray(path)) {
            // EasyStar retorna {x, y} de tiles
            caminhoEasyStar = path.map(p => ({ x: p.x, y: p.y }));
            if (caminhoEasyStar.length > 0 && caminhoEasyStar[0].x === sx && caminhoEasyStar[0].y === sy) {
              caminhoEasyStar.shift(); // remove ponto de partida
            }
          }
        });
        this._easystar.calculate();

        if (caminhoEasyStar && caminhoEasyStar.length > 0) {
          if (tInicio && performance?.now) {
            this._ultimoTempoCalculoMs = performance.now() - tInicio;
          }
          if (this._pathCache.size >= this._MAX_CACHE_ENTRIES) {
            this._purgarCacheExpirado(agora);
          }
          this._pathCache.set(cacheKey, { path: caminhoEasyStar, timestamp: agora });
          return caminhoEasyStar;
        }
      } catch (e) {
        // Fallback silencioso para o A* nativo se EasyStar falhar
      }
    }

    // 2. Motor A* Nativo (Fallback Robusto & Headless)
    const pq = new PriorityQueue();
    const gScore = new Map();
    const veiopor = new Map();

    const startKey = `${sx},${sy}`;
    gScore.set(startKey, 0);
    pq.push({ x: sx, y: sy }, this.heuristica(sx, sy, tx, ty));

    const maxIteracoes = opcoes.maxIteracoes || 400;
    let iteracoes = 0;
    let destinoAlcancado = false;

    while (!pq.isEmpty() && iteracoes < maxIteracoes) {
      iteracoes++;
      const atual = pq.pop();
      if (!atual) break;

      if (atual.x === tx && atual.y === ty) {
        destinoAlcancado = true;
        break;
      }

      const atualKey = `${atual.x},${atual.y}`;
      const scoreAtual = gScore.get(atualKey) ?? Infinity;

      for (const d of DIRS_4) {
        const nx = atual.x + d.dx;
        const ny = atual.y + d.dy;

        const custoPasso = this.calcularCusto(atual.x, atual.y, nx, ny, grid, tx, ty);
        if (custoPasso >= CUSTOS_TERRENO.INFINITO) continue;

        const novoG = scoreAtual + custoPasso;
        const vizinhoKey = `${nx},${ny}`;
        const vizinhoScore = gScore.get(vizinhoKey) ?? Infinity;

        if (novoG < vizinhoScore) {
          gScore.set(vizinhoKey, novoG);
          veiopor.set(vizinhoKey, atual);
          const fScore = novoG + this.heuristica(nx, ny, tx, ty);
          pq.push({ x: nx, y: ny }, fScore);
        }
      }
    }

    if (!destinoAlcancado) {
      return [{ x: tx, y: ty }];
    }

    // Reconstrução do caminho nativo
    const caminho = [];
    let currKey = `${tx},${ty}`;
    let curr = { x: tx, y: ty };

    while (curr && !(curr.x === sx && curr.y === sy)) {
      caminho.unshift({ x: curr.x, y: curr.y });
      curr = veiopor.get(currKey);
      if (curr) {
        currKey = `${curr.x},${curr.y}`;
      }
    }

    if (tInicio && performance?.now) {
      this._ultimoTempoCalculoMs = performance.now() - tInicio;
    }

    if (this._pathCache.size >= this._MAX_CACHE_ENTRIES) {
      this._purgarCacheExpirado(agora);
    }

    this._pathCache.set(cacheKey, { path: caminho, timestamp: agora });
    return caminho;
  }

  /**
   * Processa fatias pendentes de cálculo assíncrono do EasyStar (chamado no loop 60 FPS)
   */
  processarCiclo() {
    if (this._easystarPronto && this._easystar) {
      try {
        this._easystar.calculate();
      } catch (e) {}
    }
  }

  obterTelemetria() {
    return {
      motor: this._easystarPronto ? "EasyStar.js (Time-Sliced) + A* Fallback" : "A* Nativo Soberano",
      totalCalculos: this._totalCalculos,
      cacheHits: this._cacheHits,
      itensEmCache: this._pathCache.size,
      ultimoTempoMs: Number(this._ultimoTempoCalculoMs.toFixed(3))
    };
  }
}

export const PathfinderSystem = new PathfinderSystemClass();
