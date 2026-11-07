/**
 * VOID_OS AbyssalVeinsGenerator (Fase III)
 * Gerador Procedural Orgânico "Abyssal Veins" adaptado do legado (ProceduralGenerator.js)
 * para a matriz isométrica 2:1 do WorldSystem.
 * Esculpe clareiras orgânicas, vias sinuosas, ramificações secundárias e expansões de Atos I, II e III.
 * Protocolo do Arquiteto do Vazio.
 */

import { EngineRegistry } from "../core/EngineRegistry.js";
import { WorldSystem, GRID_SIZE, criarGridVazio } from "./WorldSystem.js";
import { PerlinNoiseClass } from "./PerlinNoise.js";

export class AbyssalVeinsGeneratorClass {
  constructor() {
    this.lastGenerationReport = null;
  }

  /**
   * Resolve a matriz 2D do grid a partir de um array direto ou instância do WorldSystem
   * @param {Array|object} worldSystemOrGrid
   * @param {number} defaultSize
   * @returns {Array}
   */
  _resolveGrid(worldSystemOrGrid = null, defaultSize = GRID_SIZE) {
    if (Array.isArray(worldSystemOrGrid)) {
      return worldSystemOrGrid;
    }
    if (worldSystemOrGrid && Array.isArray(worldSystemOrGrid.grid)) {
      return worldSystemOrGrid.grid;
    }
    if (worldSystemOrGrid && Array.isArray(worldSystemOrGrid.activeGrid)) {
      return worldSystemOrGrid.activeGrid;
    }
    if (WorldSystem && Array.isArray(WorldSystem.activeGrid)) {
      return WorldSystem.activeGrid;
    }
    const novo = criarGridVazio(defaultSize);
    if (worldSystemOrGrid && typeof worldSystemOrGrid === "object") {
      worldSystemOrGrid.grid = novo;
      worldSystemOrGrid.activeGrid = novo;
    }
    return novo;
  }

  /**
   * Normaliza o identificador de terreno do legado ('path_a', 'road', 'tile_dark')
   * para os terrenos canônicos do WorldSystem ('dirt', 'cobblestone', 'corrupted_soil', 'dark_grass')
   */
  _normalizeTerrain(tileId) {
    if (!tileId || tileId === "void") return "dark_grass";
    if (tileId === "path_a") return "dirt";
    if (tileId === "road") return "cobblestone";
    if (tileId === "tile_dark") return "dirt";
    return tileId;
  }

  /**
   * Define o terreno de uma célula com segurança de bordas e preserva metadados de via
   */
  _setCellTerrain(grid, x, y, tileId, clearObject = false) {
    const w = grid.length;
    const h = grid[0] ? grid[0].length : w;
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    if (gx < 0 || gx >= w || gy < 0 || gy >= h) return;
    if (!grid[gx] || !grid[gx][gy]) return;

    const cell = grid[gx][gy];
    const resolvedTerrain = this._normalizeTerrain(tileId);
    cell.terreno = resolvedTerrain;
    cell.viaId = tileId;

    if (resolvedTerrain === "dirt" || resolvedTerrain === "cobblestone") {
      cell.elevacao = 0;
    }
    if (clearObject && !this._isProtectedCoreObject(cell.objeto)) {
      cell.objeto = null;
      cell.bloqueado = false;
      cell.ancora = null;
    }
  }

  _isProtectedCoreObject(objId) {
    if (!objId) return false;
    return (
      objId === "nexus" ||
      objId === "poi_nucleo_senhorial_era1_nv1" ||
      objId === "poi_nexus_primordial_era2_nv1" ||
      objId === "cabana_pioneira_floresta" ||
      objId === "shack" ||
      objId === "butcher_table" ||
      objId === "temple" ||
      objId === "void_obelisk"
    );
  }

  /**
   * Esculpe uma clareira orgânica com bordas suavizadas por erosão estocástica
   */
  _drawOrganicClearing(grid, x, y, width, height, tileId = "dirt") {
    const w = grid.length;
    const h = grid[0] ? grid[0].length : w;
    const startX = Math.max(1, Math.floor(x));
    const startY = Math.max(1, Math.floor(y));
    const endX = Math.min(w - 1, Math.floor(x + width));
    const endY = Math.min(h - 1, Math.floor(y + height));

    for (let ry = startY; ry < endY; ry++) {
      for (let rx = startX; rx < endX; rx++) {
        this._setCellTerrain(grid, rx, ry, tileId, true);
      }
    }

    const edgeFade = Math.max(1, Math.floor(Math.min(width, height) * 0.2));
    for (let i = 0; i < edgeFade; i++) {
      for (let ry = startY + i; ry < endY - i; ry++) {
        if (Math.random() < 0.32) this._setCellTerrain(grid, startX + i, ry, "dark_grass", false);
        if (Math.random() < 0.32) this._setCellTerrain(grid, endX - 1 - i, ry, "dark_grass", false);
      }
      for (let rx = startX + i; rx < endX - i; rx++) {
        if (Math.random() < 0.32) this._setCellTerrain(grid, rx, startY + i, "dark_grass", false);
        if (Math.random() < 0.32) this._setCellTerrain(grid, rx, endY - 1 - i, "dark_grass", false);
      }
    }

    return {
      x: startX,
      y: startY,
      w: Math.max(2, endX - startX),
      h: Math.max(2, endY - startY),
      cx: Math.floor((startX + endX) / 2),
      cy: Math.floor((startY + endY) / 2)
    };
  }

  /**
   * Posiciona a Clareira Central Soberana (Nexus)
   */
  _placeCentralClearing(grid, w, h, tileId = "cobblestone") {
    const sizeW = Math.max(5, Math.min(8, Math.floor(w / 4)));
    const sizeH = Math.max(5, Math.min(8, Math.floor(h / 4)));
    const x = Math.floor((w - sizeW) / 2);
    const y = Math.floor((h - sizeH) / 2);
    return this._drawOrganicClearing(grid, x, y, sizeW, sizeH, tileId);
  }

  /**
   * Posiciona clareiras nas fronteiras do domínio
   */
  _placeEdgeClearing(grid, w, h, edge = "left", tileId = "dirt") {
    const sizeW = Math.max(4, Math.min(6, Math.floor(w / 5)));
    const sizeH = Math.max(4, Math.min(6, Math.floor(h / 5)));
    let x = 2;
    let y = Math.floor((h - sizeH) / 2);

    if (edge === "right") x = w - sizeW - 2;
    else if (edge === "top") {
      x = Math.floor((w - sizeW) / 2);
      y = 2;
    } else if (edge === "bottom") {
      x = Math.floor((w - sizeW) / 2);
      y = h - sizeH - 2;
    }

    return this._drawOrganicClearing(grid, x, y, sizeW, sizeH, tileId);
  }

  /**
   * Verifica sobreposição entre clareiras com margem de respiro
   */
  _clearingsOverlap(clearing, list, padding = 1) {
    return list.some(other =>
      clearing.x < other.x + other.w + padding &&
      clearing.x + clearing.w + padding > other.x &&
      clearing.y < other.y + other.h + padding &&
      clearing.y + clearing.h + padding > other.y
    );
  }

  /**
   * Cria clareiras secundárias ramificadas ao redor da sequência principal
   */
  _placeBranchClearings(grid, mainPath, count, w, h, tileId = "dirt", existingClearings = []) {
    const branches = [];
    const directions = ["north", "south", "east", "west"];
    const anchors = mainPath.concat(existingClearings);
    if (anchors.length === 0) return branches;

    const attempts = Math.max(count * 10, 36);
    for (let i = 0; i < attempts && branches.length < count; i++) {
      const anchor = anchors[i % anchors.length];
      const dir = directions[i % directions.length];
      const cw = Math.max(3, Math.min(5, Math.floor(w / 6)));
      const ch = Math.max(3, Math.min(5, Math.floor(h / 6)));
      const gap = Math.max(2, Math.floor(Math.min(w, h) / 10));

      let x = anchor.cx - Math.floor(cw / 2);
      let y = anchor.cy - Math.floor(ch / 2);

      if (dir === "north") y = anchor.y - ch - gap;
      else if (dir === "south") y = anchor.y + anchor.h + gap;
      else if (dir === "east") x = anchor.x + anchor.w + gap;
      else if (dir === "west") x = anchor.x - cw - gap;

      const candidate = {
        x: Math.max(1, Math.min(w - cw - 2, Math.floor(x))),
        y: Math.max(1, Math.min(h - ch - 2, Math.floor(y))),
        w: cw,
        h: ch
      };
      candidate.cx = candidate.x + Math.floor(candidate.w / 2);
      candidate.cy = candidate.y + Math.floor(candidate.h / 2);

      if (!this._clearingsOverlap(candidate, branches.concat(mainPath, existingClearings), 1)) {
        const carved = this._drawOrganicClearing(grid, candidate.x, candidate.y, candidate.w, candidate.h, tileId);
        branches.push(carved);
      }
    }

    return branches;
  }

  /**
   * Conecta sequencialmente uma lista de clareiras por vias sinuosas
   */
  _connectSequence(grid, clearings, tileId = "path_a", thickness = 2) {
    if (!Array.isArray(clearings) || clearings.length < 2) return 0;
    let connected = 0;
    for (let i = 1; i < clearings.length; i++) {
      this._carveCorridor(grid, clearings[i - 1], clearings[i], tileId, thickness);
      connected++;
    }
    return connected;
  }

  /**
   * Conecta clareiras ramificadas ao nó principal mais próximo
   */
  _connectBranches(grid, branches, mainPath, tileId = "path_a", thickness = 2) {
    if (!Array.isArray(branches) || !Array.isArray(mainPath) || mainPath.length === 0) return;
    for (const branch of branches) {
      let nearest = mainPath[0];
      let bestDist = Infinity;
      for (const node of mainPath) {
        const d = Math.hypot(node.cx - branch.cx, node.cy - branch.cy);
        if (d < bestDist) {
          bestDist = d;
          nearest = node;
        }
      }
      this._carveCorridor(grid, nearest, branch, tileId, thickness);
    }
  }

  /**
   * Esculpe um corredor em L / sinuoso entre duas clareiras
   */
  _carveCorridor(grid, from, to, tileId = "path_a", thickness = 2) {
    const start = { x: from.cx ?? from.x, y: from.cy ?? from.y };
    const end = { x: to.cx ?? to.x, y: to.cy ?? to.y };
    const corner = { x: start.x, y: end.y };

    this._carveThickLine(grid, start, corner, tileId, thickness);
    this._carveThickLine(grid, corner, end, tileId, thickness);
  }

  /**
   * Esculpe um segmento de via com espessura controlada
   */
  _carveThickLine(grid, from, to, tileId = "path_a", thickness = 2) {
    const half = Math.max(0, Math.floor((thickness - 1) / 2));
    if (from.x === to.x) {
      const startY = Math.min(from.y, to.y);
      const endY = Math.max(from.y, to.y);
      for (let y = startY; y <= endY; y++) {
        for (let dx = -half; dx <= half; dx++) {
          this._setCellTerrain(grid, from.x + dx, y, tileId, true);
        }
      }
    } else if (from.y === to.y) {
      const startX = Math.min(from.x, to.x);
      const endX = Math.max(from.x, to.x);
      for (let x = startX; x <= endX; x++) {
        for (let dy = -half; dy <= half; dy++) {
          this._setCellTerrain(grid, x, from.y + dy, tileId, true);
        }
      }
    } else {
      const mid = { x: to.x, y: from.y };
      this._carveThickLine(grid, from, mid, tileId, thickness);
      this._carveThickLine(grid, mid, to, tileId, thickness);
    }
  }

  /**
   * Propaga veias orgânicas de terreno e flora a partir das clareiras
   */
  _growVeins(grid, clearings, tileId = "dirt", thickness = 1, branchCount = 8, w = GRID_SIZE, h = GRID_SIZE) {
    const seeds = clearings && clearings.length > 0
      ? clearings.map(r => ({ x: r.cx, y: r.cy }))
      : [{ x: Math.floor(w / 2), y: Math.floor(h / 2) }];

    const totalBranches = Math.max(branchCount, seeds.length);
    let carvedNodes = 0;

    for (let i = 0; i < totalBranches; i++) {
      const seed = seeds[i % seeds.length];
      let x = seed.x;
      let y = seed.y;
      let angle = (i / totalBranches) * Math.PI * 2;
      let life = Math.max(6, Math.floor(Math.min(w, h) / 3));

      while (life > 0) {
        this._drawOrganicCircle(grid, x, y, thickness, tileId);
        carvedNodes++;
        angle += (Math.sin(i * 3.1 + life * 0.7) * 0.45);
        x += Math.cos(angle) * 1.25;
        y += Math.sin(angle) * 1.25;

        if (x < 2 || x >= w - 2) {
          angle = Math.PI - angle;
          x = Math.max(2, Math.min(w - 3, x));
        }
        if (y < 2 || y >= h - 2) {
          angle = -angle;
          y = Math.max(2, Math.min(h - 3, y));
        }
        life--;
      }
    }

    return carvedNodes;
  }

  /**
   * Desenha um círculo orgânico na grade
   */
  _drawOrganicCircle(grid, cx, cy, radius, tileId) {
    const w = grid.length;
    const h = grid[0] ? grid[0].length : w;
    const r2 = radius * radius;
    const ir = Math.ceil(radius);

    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        const nx = Math.floor(cx + dx);
        const ny = Math.floor(cy + dy);
        if (nx >= 1 && nx < w - 1 && ny >= 1 && ny < h - 1) {
          if (dx * dx + dy * dy <= r2) {
            this._setCellTerrain(grid, nx, ny, tileId, false);
          }
        }
      }
    }
  }

  /**
   * Suaviza quinas e remove tiles isolados para manter continuidade orgânica
   */
  _smoothEdges(grid, w = GRID_SIZE, h = GRID_SIZE, tileId = "dirt") {
    const resolved = this._normalizeTerrain(tileId);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          if (!grid[x] || !grid[x][y]) continue;
          let neighbors = 0;
          if (grid[x + 1]?.[y]?.terreno === resolved) neighbors++;
          if (grid[x - 1]?.[y]?.terreno === resolved) neighbors++;
          if (grid[x]?.[y + 1]?.terreno === resolved) neighbors++;
          if (grid[x]?.[y - 1]?.terreno === resolved) neighbors++;

          if (neighbors >= 3) {
            grid[x][y].terreno = resolved;
          }
        }
      }
    }
  }

  /**
   * Executa a geração completa "Abyssal Veins" sobre a grade do WorldSystem
   */
  generateMassive(worldSystemOrGrid = null, config = {}) {
    const grid = this._resolveGrid(worldSystemOrGrid);
    const w = grid.length;
    const h = grid[0] ? grid[0].length : w;
    const roadTile = config.floorTile || config.roadTile || "path_a";
    const corridorWidth = Math.max(1, Number(config.brushSize) || 2);
    const branchCount = Math.max(3, Number(config.branchCount) || 4);
    const veinIntensity = Math.max(4, Number(config.veinIntensity) || 6);

    const entrance = this._placeEdgeClearing(grid, w, h, "left", roadTile);
    const goal = this._placeEdgeClearing(grid, w, h, "right", roadTile);
    const hub = this._placeCentralClearing(grid, w, h, "road");

    const mainPath = [entrance, hub, goal];
    const branches = this._placeBranchClearings(grid, mainPath, branchCount, w, h, roadTile, mainPath);
    const allClearings = mainPath.concat(branches);

    const corridorsCarved = this._connectSequence(grid, mainPath, roadTile, corridorWidth);
    this._connectBranches(grid, branches, mainPath, roadTile, Math.max(1, corridorWidth - 1));
    const veinsGrown = this._growVeins(grid, allClearings, roadTile, 1, veinIntensity, w, h);
    this._smoothEdges(grid, w, h, roadTile);

    this.lastGenerationReport = {
      grid,
      hub,
      entrance,
      goal,
      clearings: allClearings,
      mainClearings: mainPath,
      branchClearings: branches,
      corridorsCarved,
      veinsGrown
    };

    return this.lastGenerationReport;
  }

  /**
   * Esculpe ou expande o bioma de acordo com o Ato consagrado:
   * - ATO_I: Floresta Negra (clareiras orgânicas, vias de terra, árvores modulares e santuário inicial)
   * - ATO_II: Distrito do Talho (vias de pedra escura 'road'/'cobblestone', criptas e bancadas de talho)
   * - ATO_III: Fendas Astrais (solo corrompido, santuários, obeliscos do vazio e veias de essência)
   * @param {string|number} actId 'ATO_I' | 'ATO_II' | 'ATO_III' | 1 | 2 | 3
   * @param {object|Array} worldSystem Instância do WorldSystem ou matriz 2D do grid
   */
  carveBiomeExpansion(actId = "ATO_I", worldSystem = null) {
    const grid = this._resolveGrid(worldSystem);
    const w = grid.length;
    const h = grid[0] ? grid[0].length : w;
    const cx = Math.floor(w / 2) - 1;
    const cy = Math.floor(h / 2) - 1;

    const normAct = String(actId).toUpperCase().trim();
    const isAct2 = normAct === "ATO_II" || normAct === "ATO_2" || normAct === "2" || normAct === "BUTCHER_DISTRICT";
    const isAct3 = normAct === "ATO_III" || normAct === "ATO_3" || normAct === "3" || normAct === "WASTELAND_DEAD" || normAct === "SWAMP_PEST";

    const structuresPlaced = [];
    const placeObj = (gx, gy, objId, terrainOverride = null) => {
      if (gx < 0 || gx >= w || gy < 0 || gy >= h || !grid[gx]?.[gy]) return;
      if (terrainOverride) {
        this._setCellTerrain(grid, gx, gy, terrainOverride, false);
      }
      grid[gx][gy].objeto = objId;
      grid[gx][gy].bloqueado = false;
      grid[gx][gy].ancora = null;
      structuresPlaced.push({ gx, gy, objeto: objId });
    };

    if (!isAct2 && !isAct3) {
      // =====================================================================
      // ATO I: FLORESTA NEGRA (ABYSSAL VEINS + BOSQUE ANCESTRAL)
      // =====================================================================
      const noise = new PerlinNoiseClass(101);
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          const n = noise.fbm2D(x * 0.14, y * 0.14, 3, 2.0, 0.5);
          grid[x][y].terreno = n < 0.36 ? "dirt" : "dark_grass";
          grid[x][y].elevacao = n >= 0.36 ? Number(((n - 0.36) * 0.4).toFixed(2)) : 0;
        }
      }

      const gen = this.generateMassive(grid, {
        floorTile: "path_a",
        brushSize: 2,
        branchCount: 4,
        veinIntensity: 6
      });

      // Garante estradas reais conectando o centro às clareiras
      this._setCellTerrain(grid, cx, cy, "road", true);
      placeObj(cx, cy, "poi_nucleo_senhorial_era1_nv1", "cobblestone");
      placeObj(cx - 2, cy, "cabana_pioneira_floresta", "cobblestone");
      placeObj(cx + 2, cy, "shrine", "cobblestone");
      placeObj(3, 3, "coffin", "dirt");

      // Semeia árvores nas bordas das veias
      const treeTypes = ["arvore_floresta_08", "arvore_floresta_10", "arvore_floresta_04", "arvore_floresta_06", "arvore_floresta_01", "arvore_floresta_02"];
      let tIdx = 0;
      for (let x = 1; x < w - 1; x++) {
        for (let y = 1; y < h - 1; y++) {
          if (Math.hypot(x - cx, y - cy) < 4.0) continue;
          if (grid[x][y].terreno === "dark_grass" && !grid[x][y].objeto && (x * 7 + y * 13) % 5 === 0) {
            placeObj(x, y, treeTypes[tIdx % treeTypes.length]);
            tIdx++;
          }
        }
      }

      return {
        actId: "ATO_I",
        grid,
        clearings: gen.clearings,
        corridorsCarved: gen.corridorsCarved,
        veinsGrown: gen.veinsGrown,
        structuresPlaced
      };
    }

    if (isAct2) {
      // =====================================================================
      // ATO II: DISTRITO DO TALHO (VIAS DE PEDRA ESCURA, CRIPTAS E TALHO)
      // =====================================================================
      const hub = this._placeCentralClearing(grid, w, h, "road");
      const northWing = this._placeEdgeClearing(grid, w, h, "top", "road");
      const southWing = this._placeEdgeClearing(grid, w, h, "bottom", "path_a");
      const branches = this._placeBranchClearings(grid, [northWing, hub, southWing], 3, w, h, "road", [hub]);

      const corridorsCarved = this._connectSequence(grid, [northWing, hub, southWing], "road", 2);
      this._connectBranches(grid, branches, [northWing, hub, southWing], "path_a", 2);
      const veinsGrown = this._growVeins(grid, [hub, northWing, southWing, ...branches], "road", 1, 6, w, h);
      this._smoothEdges(grid, w, h, "road");

      // Estruturas Canônicas do Distrito do Talho
      placeObj(cx - 1, cy - 1, "butcher_table", "cobblestone");
      placeObj(cx + 2, cy - 1, "sawmill", "cobblestone");
      placeObj(cx - 1, cy + 2, "stockpile", "cobblestone");
      placeObj(cx + 2, cy + 2, "crypt", "cobblestone");
      placeObj(northWing.cx, northWing.cy, "graveyard", "cobblestone");
      placeObj(southWing.cx, southWing.cy, "coffin", "dirt");

      return {
        actId: "ATO_II",
        grid,
        clearings: [hub, northWing, southWing, ...branches],
        corridorsCarved,
        veinsGrown,
        structuresPlaced
      };
    }

    // =======================================================================
    // ATO III: FENDAS ASTRAIS (SOLO CORROMPIDO, SANTUÁRIOS E VEIAS DE ESSÊNCIA)
    // =======================================================================
    const hub = this._placeCentralClearing(grid, w, h, "corrupted_soil");
    const eastRift = this._placeEdgeClearing(grid, w, h, "right", "corrupted_soil");
    const westRift = this._placeEdgeClearing(grid, w, h, "left", "corrupted_soil");
    const branches = this._placeBranchClearings(grid, [westRift, hub, eastRift], 4, w, h, "corrupted_soil", [hub]);

    const corridorsCarved = this._connectSequence(grid, [westRift, hub, eastRift], "corrupted_soil", 2);
    this._connectBranches(grid, branches, [westRift, hub, eastRift], "road", 2);
    const veinsGrown = this._growVeins(grid, [hub, westRift, eastRift, ...branches], "corrupted_soil", 1, 8, w, h);
    this._smoothEdges(grid, w, h, "corrupted_soil");

    // Santuários, Monólitos e Veias de Essência Pura
    placeObj(cx, cy, "nexus", "cobblestone");
    placeObj(cx - 2, cy - 2, "temple", "corrupted_soil");
    placeObj(cx + 2, cy - 2, "void_obelisk", "corrupted_soil");
    placeObj(cx - 2, cy + 2, "soul_well", "corrupted_soil");
    placeObj(cx + 2, cy + 2, "worship_totem", "corrupted_soil");
    placeObj(eastRift.cx, eastRift.cy, "recurso_jazida_ouro_almas_1", "corrupted_soil");
    placeObj(westRift.cx, westRift.cy, "recurso_jazida_ouro_almas_1", "corrupted_soil");

    return {
      actId: "ATO_III",
      grid,
      clearings: [hub, westRift, eastRift, ...branches],
      corridorsCarved,
      veinsGrown,
      structuresPlaced
    };
  }

  /**
   * Esculpe veias orgânicas e clareiras diretamente nos Presets Canônicos (PresetSystem.js)
   * preservando 100% das estruturas obrigatórias e cotas ecológicas dos testes.
   */
  carvePresetVeins(grid, presetName = "dark_forest") {
    if (!Array.isArray(grid) || grid.length === 0) return null;
    const w = grid.length;
    const h = grid[0] ? grid[0].length : w;

    if (presetName === "dark_forest") {
      // Conecta organicamente o Núcleo Central [11,11] à Cabana [9,11], ao Totem [13,11] e ao Esquife [3,3]
      const hubNode = { cx: 11, cy: 11, x: 9, y: 9, w: 4, h: 4 };
      const cabinNode = { cx: 9, cy: 11, x: 8, y: 10, w: 3, h: 3 };
      const totemNode = { cx: 13, cy: 11, x: 12, y: 10, w: 3, h: 3 };
      const coffinNode = { cx: 3, cy: 3, x: 2, y: 2, w: 3, h: 3 };

      // Clareira do Esquife [3,3] e via orgânica até a Cabana [9,11] e Totem [13,11]
      this._drawOrganicCircle(grid, 3, 3, 1.5, "path_a");
      this._carveCorridor(grid, coffinNode, cabinNode, "path_a", 1);
      this._carveCorridor(grid, cabinNode, hubNode, "road", 1);
      this._carveCorridor(grid, hubNode, totemNode, "road", 1);

      this.lastGenerationReport = {
        presetName,
        hub: hubNode,
        clearings: [coffinNode, cabinNode, hubNode, totemNode],
        corridorsCarved: 3
      };
      return this.lastGenerationReport;
    }

    if (presetName === "butcher_district") {
      const butcherHub = { cx: 10, cy: 10 };
      const graveyardNode = { cx: 15, cy: 15 };
      const northGate = { cx: 11, cy: 3 };
      const westGate = { cx: 3, cy: 11 };
      this._carveCorridor(grid, northGate, butcherHub, "road", 2);
      this._carveCorridor(grid, westGate, butcherHub, "path_a", 2);
      this._carveCorridor(grid, butcherHub, graveyardNode, "road", 2);
      this._growVeins(grid, [butcherHub, graveyardNode], "road", 1, 4, w, h);
      this.lastGenerationReport = {
        presetName,
        hub: butcherHub,
        clearings: [northGate, westGate, butcherHub, graveyardNode],
        corridorsCarved: 3
      };
      return this.lastGenerationReport;
    }

    if (presetName === "living_village") {
      const fountainHub = { cx: 8, cy: 8 };
      const bridgeNode = { cx: 10, cy: 10 };
      const smithNode = { cx: 6, cy: 6 };
      const millNode = { cx: 12, cy: 8 };
      this._carveCorridor(grid, smithNode, fountainHub, "path_a", 1);
      this._carveCorridor(grid, fountainHub, bridgeNode, "road", 1);
      this._carveCorridor(grid, fountainHub, millNode, "path_a", 1);
      this.lastGenerationReport = {
        presetName,
        hub: fountainHub,
        clearings: [smithNode, fountainHub, bridgeNode, millNode],
        corridorsCarved: 3
      };
      return this.lastGenerationReport;
    }

    return null;
  }
}

export const AbyssalVeinsGenerator = new AbyssalVeinsGeneratorClass();

EngineRegistry.register("AbyssalVeins", AbyssalVeinsGenerator);
EngineRegistry.register("abyssalVeins", AbyssalVeinsGenerator);
