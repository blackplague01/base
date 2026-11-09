/**
 * PROCEDURAL ACT & BORDER GENERATOR PLUGIN · DUNGEON RUNTIME & BONE (FBX FORGE)
 * O Arquiteto do Vazio · Geração Procedural por Semente (Perlin FBM + Solver Topológico de Paredes & Quinas em L + Bordas do Ato)
 *
 * Responsabilidade:
 * Gera mapas persistentes 3.1.0-persistent-map com Perlin Noise 2D e Solver Topológico de Clausura Gótica
 * (_solveWallTopologyFromMask) usando os mesmos assets canônicos do Ato II (Cripta & Abatedouro em L).
 */

export const DUNGEON_WALL_ROTATIONS = {
  WALL_WEST: 0,
  WALL_EAST: 180,
  WALL_NORTH: 90,
  WALL_SOUTH: 270,
  CORNER_NE: 0,
  CORNER_NW: 90,
  CORNER_SW: 180,
  CORNER_SE: 270
};

export class SeededPerlin2D {
  constructor(seed = 420666) {
    this.seed = Number(seed) || 420666;
    this.p = new Uint8Array(512);
    this._initPermutation(this.seed);
  }

  _initPermutation(seed) {
    const perm = new Uint8Array(256);
    for (let i = 0; i < 256; i++) perm[i] = i;
    let s = (seed >>> 0) || 1;
    for (let i = 255; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      const tmp = perm[i];
      perm[i] = perm[j];
      perm[j] = tmp;
    }
    for (let i = 0; i < 512; i++) {
      this.p[i] = perm[i & 255];
    }
  }

  static _fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  static _lerp(t, a, b) {
    return a + t * (b - a);
  }

  static _grad(hash, x, y) {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2.0 * v : 2.0 * v);
  }

  noise2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = SeededPerlin2D._fade(xf);
    const v = SeededPerlin2D._fade(yf);

    const aa = this.p[this.p[X] + Y];
    const ab = this.p[this.p[X] + Y + 1];
    const ba = this.p[this.p[X + 1] + Y];
    const bb = this.p[this.p[X + 1] + Y + 1];

    const x1 = SeededPerlin2D._lerp(u, SeededPerlin2D._grad(aa, xf, yf), SeededPerlin2D._grad(ba, xf - 1, yf));
    const x2 = SeededPerlin2D._lerp(u, SeededPerlin2D._grad(ab, xf, yf - 1), SeededPerlin2D._grad(bb, xf - 1, yf - 1));
    return Math.max(0, Math.min(1, (SeededPerlin2D._lerp(v, x1, x2) + 1) * 0.5));
  }

  fbm2D(x, y, octaves = 3, lacunarity = 2.0, gain = 0.5) {
    let total = 0;
    let frequency = 1.0;
    let amplitude = 1.0;
    let maxValue = 0;
    for (let i = 0; i < octaves; i++) {
      total += this.noise2D(x * frequency, y * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }
    return maxValue > 0 ? total / maxValue : 0.5;
  }
}

export const ACT_ARCHETYPES = {
  dungeon_crypt: {
    id: 'dungeon_crypt',
    projectId: 'dungeon',
    nome: '🧱 Cripta Modular dos Ossos (Catedral + Átrio Norte + Ala em L)',
    defaultBorder: 'clausura_dungeon',
    baseTerrain: 'butcher_stone'
  },
  dungeon_slaughter: {
    id: 'dungeon_slaughter',
    projectId: 'dungeon',
    nome: '🩸 Abatedouro de Sangue (Câmara Principal + Anexo de Evisceração em L)',
    defaultBorder: 'clausura_dungeon',
    baseTerrain: 'butcher_stone'
  },
  dungeon_catacombs: {
    id: 'dungeon_catacombs',
    projectId: 'dungeon',
    nome: '💀 Estrato III · Catacumbas das Câmaras (Multissalas & Corredores)',
    defaultBorder: 'clausura_dungeon',
    baseTerrain: 'butcher_stone'
  }
};

export class ProceduralActGenerator {
  static generateMapData(options = {}) {
    const archetypeId = options.archetypeId || 'dungeon_slaughter';
    const gridSize = options.gridSize || (archetypeId === 'dungeon_catacombs' ? 44 : 24);
    const TILE_SIZE = 4.0;
    const seed = Number(options.seed) || Math.floor(100000 + Math.random() * 899999);
    const archetype = ACT_ARCHETYPES[archetypeId] || ACT_ARCHETYPES.dungeon_slaughter;
    const borderMode = options.borderMode || archetype.defaultBorder || 'clausura_dungeon';
    const density = options.density || 'balanced';
    const catalog = options.catalog;

    const noise = new SeededPerlin2D(seed);

    const terrainGrid = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => ({
        terreno: archetype.baseTerrain,
        elevacao: 0,
        objeto: null
      }))
    );

    const placements = [];
    const occupied = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));

    const markOccupied = (gx, gy, fp = '1x1') => {
      const [w, h] = String(fp || '1x1').toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
          if (gx + dx < gridSize && gy + dy < gridSize) {
            occupied[gx + dx][gy + dy] = true;
          }
        }
      }
    };

    const canFit = (gx, gy, fp = '1x1') => {
      const [w, h] = String(fp || '1x1').toLowerCase().replace(/×/g, 'x').split('x').map(n => parseInt(n, 10) || 1);
      if (gx < 0 || gy < 0 || gx + w > gridSize || gy + h > gridSize) return false;
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
          if (occupied[gx + dx][gy + dy]) return false;
          if (terrainGrid[gx + dx][gy + dy].terreno === 'void') return false;
        }
      }
      return true;
    };

    const placePiece = (gx, gy, modelId, rotDeg = 0, fp = '1x1', gridObjectId = null) => {
      if (!canFit(gx, gy, fp)) return false;
      markOccupied(gx, gy, fp);
      const normalizedDeg = ((rotDeg % 360) + 360) % 360;
      const rotRad = Number(((normalizedDeg * Math.PI) / 180).toFixed(4));
      placements.push({
        col: gx,
        row: gy,
        modelId,
        instanceId: gridObjectId || `${modelId}_${placements.length}`,
        gridObjectId: gridObjectId || modelId,
        rotY: rotRad,
        rotDeg: normalizedDeg,
        footprint: fp
      });
      terrainGrid[gx][gy].objeto = gridObjectId || modelId;
      return true;
    };

    this._buildDungeonStratum({
      gridSize,
      seed,
      noise,
      archetypeId,
      borderMode,
      density,
      terrainGrid,
      placePiece,
      occupied
    });

    const nodes = placements.map((p, idx) => {
      const catalogItem = catalog?.items?.find(
        i => (i.modelId || '').toLowerCase() === p.modelId.toLowerCase()
      );
      const fileName = catalogItem?.name || `${p.modelId}.glb`;
      const defaultPack = `./assets/packs/ato2_talho/interiores/${fileName}`;

      const halfGrid = (gridSize * 0.5) - 0.5;
      const px = Number(((p.col - halfGrid) * TILE_SIZE).toFixed(3));
      const pz = Number(((p.row - halfGrid) * TILE_SIZE).toFixed(3));

      return {
        instanceId: p.instanceId || `${p.modelId}_${idx}`,
        modelId: catalogItem?.modelId || p.modelId,
        gridObjectId: p.gridObjectId || p.modelId,
        name: fileName,
        path: catalogItem?.path || defaultPack,
        format: 'glb',
        category: 'INFRA',
        subpack: 'INFRA',
        footprint: p.footprint || '1x1',
        transform: {
          position: [px, 0, pz],
          rotation: [0, p.rotY || 0, 0],
          scale: [1, 1, 1]
        },
        gridCoords: {
          col: p.col,
          row: p.row
        }
      };
    });

    const projectDesc = options.projectDesc || { id: 'dungeon', nome: 'DUNGEON VOID' };
    const sceneDesc = options.sceneDesc || {
      id: archetypeId === 'dungeon_catacombs' ? 'estrato_3_catacumbas' : (archetypeId === 'dungeon_slaughter' ? 'estrato_2_abatedouro' : 'estrato_1_cripta'),
      nome: archetype.nome
    };

    const halfG = (gridSize * 0.5) - 0.5;

    return {
      schemaVersion: '3.1.0-persistent-map',
      projectId: projectDesc.id,
      projectName: projectDesc.nome,
      sceneId: sceneDesc.id,
      sceneName: sceneDesc.nome,
      godotScenePath: `res://scenes/${sceneDesc.id}.tscn`,
      updatedAt: new Date().toISOString(),
      generatorMeta: {
        seed,
        archetypeId,
        borderMode,
        density,
        topologySolverVersion: 3
      },
      gridSpecs: {
        proporcao: '2:1',
        tile_dimensao_m: [2.0, 2.0]
      },
      nodeCount: nodes.length,
      nodes,
      terrainGrid,
      chambers: archetypeId === 'dungeon_catacombs' ? [
        { id: 'atrio', name: 'Átrio do Despertar', minCol: 17, maxCol: 27, minRow: 2, maxRow: 12 },
        { id: 'salao', name: 'Grande Salão Ritualístico', minCol: 14, maxCol: 30, minRow: 15, maxRow: 31 },
        { id: 'ossario', name: 'Ossário dos Titãs', minCol: 2, maxCol: 12, minRow: 16, maxRow: 30 },
        { id: 'bile', name: 'Laboratório da Bile Inundada', minCol: 32, maxCol: 42, minRow: 16, maxRow: 30 },
        { id: 'santuario', name: 'Santuário Oculto', minCol: 3, maxCol: 13, minRow: 32, maxRow: 42 },
        { id: 'portal', name: 'Câmara do Portal Ancestral', minCol: 16, maxCol: 28, minRow: 33, maxRow: 42 }
      ] : [],
      playerSpawn: {
        position: archetypeId === 'dungeon_catacombs'
          ? [Number(((22 - halfG) * TILE_SIZE).toFixed(2)), 0, Number(((6 - halfG) * TILE_SIZE).toFixed(2))]
          : [0, 0, 0]
      }
    };
  }

  static _solveWallTopologyFromMask({ gridSize, isInside, noise, placePiece, portalCoords }) {
    const isWall = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));

    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isInside[x][y]) continue;
        const extN = (y === 0 || !isInside[x][y - 1]);
        const extS = (y === gridSize - 1 || !isInside[x][y + 1]);
        const extW = (x === 0 || !isInside[x - 1][y]);
        const extE = (x === gridSize - 1 || !isInside[x + 1][y]);
        if (extN || extS || extW || extE) {
          isWall[x][y] = true;
        }
      }
    }

    const concaveCornerMap = new Map();
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isInside[x][y] || isWall[x][y]) continue;
        const wN = y > 0 && isWall[x][y - 1];
        const wS = y < gridSize - 1 && isWall[x][y + 1];
        const wW = x > 0 && isWall[x - 1][y];
        const wE = x < gridSize - 1 && isWall[x + 1][y];

        if (wN && wW && (x === 0 || y === 0 || !isInside[x - 1][y - 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_SE);
          isWall[x][y] = true;
        } else if (wN && wE && (x === gridSize - 1 || y === 0 || !isInside[x + 1][y - 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_SW);
          isWall[x][y] = true;
        } else if (wS && wW && (x === 0 || y === gridSize - 1 || !isInside[x - 1][y + 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_NE);
          isWall[x][y] = true;
        } else if (wS && wE && (x === gridSize - 1 || y === gridSize - 1 || !isInside[x + 1][y + 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_NW);
          isWall[x][y] = true;
        }
      }
    }

    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isWall[x][y]) continue;

        const concaveRot = concaveCornerMap.get(`${x},${y}`);
        if (concaveRot !== undefined) {
          placePiece(x, y, 'talho_int_parede_canto_1x1', concaveRot, '1x1');
          continue;
        }

        const extN = (y === 0 || !isInside[x][y - 1]);
        const extS = (y === gridSize - 1 || !isInside[x][y + 1]);
        const extW = (x === 0 || !isInside[x - 1][y]);
        const extE = (x === gridSize - 1 || !isInside[x + 1][y]);

        const portalSpec = portalCoords ? portalCoords.get(`${x},${y}`) : null;

        if (extN && extW) {
          placePiece(x, y, 'talho_int_parede_canto_1x1', DUNGEON_WALL_ROTATIONS.CORNER_NW, '1x1');
          continue;
        }
        if (extN && extE) {
          placePiece(x, y, 'talho_int_parede_canto_1x1', DUNGEON_WALL_ROTATIONS.CORNER_NE, '1x1');
          continue;
        }
        if (extS && extW) {
          placePiece(x, y, 'talho_int_parede_canto_1x1', DUNGEON_WALL_ROTATIONS.CORNER_SW, '1x1');
          continue;
        }
        if (extS && extE) {
          placePiece(x, y, 'talho_int_parede_canto_1x1', DUNGEON_WALL_ROTATIONS.CORNER_SE, '1x1');
          continue;
        }

        if (extN) {
          const rot = DUNGEON_WALL_ROTATIONS.WALL_NORTH;
          if (portalSpec) {
            placePiece(x, y, portalSpec.modelId, rot, '1x1');
          } else {
            const nRuina = noise.noise2D(x * 0.35, y * 0.35);
            const wallId = nRuina > 0.84 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
            placePiece(x, y, wallId, rot, '1x1');
          }
          continue;
        }
        if (extS) {
          const rot = DUNGEON_WALL_ROTATIONS.WALL_SOUTH;
          if (portalSpec) {
            placePiece(x, y, portalSpec.modelId, rot, '1x1');
          } else {
            const nRuina = noise.noise2D(x * 0.35, y * 0.35);
            const wallId = nRuina > 0.84 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
            placePiece(x, y, wallId, rot, '1x1');
          }
          continue;
        }

        if (extW) {
          const rot = DUNGEON_WALL_ROTATIONS.WALL_WEST;
          if (portalSpec) {
            placePiece(x, y, portalSpec.modelId, rot, '1x1');
          } else {
            const nRuina = noise.noise2D(x * 0.35, y * 0.35);
            const wallId = nRuina > 0.84 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
            placePiece(x, y, wallId, rot, '1x1');
          }
          continue;
        }
        if (extE) {
          const rot = DUNGEON_WALL_ROTATIONS.WALL_EAST;
          if (portalSpec) {
            placePiece(x, y, portalSpec.modelId, rot, '1x1');
          } else {
            const nRuina = noise.noise2D(x * 0.35, y * 0.35);
            const wallId = nRuina > 0.84 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
            placePiece(x, y, wallId, rot, '1x1');
          }
          continue;
        }

        placePiece(x, y, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      }
    }

    return isWall;
  }

  static _buildDungeonStratum({ gridSize, seed, noise, archetypeId, borderMode, density, terrainGrid, placePiece }) {
    const isInside = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    const fillRect = (x0, y0, x1, y1) => {
      for (let x = Math.max(1, x0); x <= Math.min(gridSize - 2, x1); x++) {
        for (let y = Math.max(1, y0); y <= Math.min(gridSize - 2, y1); y++) {
          isInside[x][y] = true;
        }
      }
    };

    const portalCoords = new Map();

    // Variação topológica procedural por semente para que cada geração Perlin do Estrato II crie alas e câmaras inéditas com os mesmos assets!
    const wingVariant = Math.abs(seed) % 3;

    if (archetypeId === 'dungeon_catacombs') {
      // 1. Átrio do Despertar (Norte)
      fillRect(18, 3, 26, 10);
      // Corredor Norte -> Centro
      fillRect(21, 10, 23, 16);

      // 2. Grande Salão Ritualístico (Centro, onde fica o Altar Torus 4x4)
      fillRect(15, 16, 29, 30);

      // 3. Ala Oeste: Corredor + Câmara do Ossário dos Titãs
      fillRect(9, 21, 15, 23);
      fillRect(3, 17, 10, 29);

      // 4. Ala Leste: Corredor + Laboratório da Bile Inundada
      fillRect(29, 21, 35, 23);
      fillRect(34, 17, 41, 29);

      // 5. Ala Sudoeste: Beco Produtivo / Santuário Oculto
      fillRect(6, 29, 8, 35);
      fillRect(4, 34, 11, 41);

      // 6. Ala Sul: Corredor + Câmara do Portal Ancestral
      fillRect(21, 30, 23, 35);
      fillRect(17, 35, 27, 41);

      // Portais arqueados e portas góticas conectando as câmaras
      portalCoords.set('22,10', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('22,16', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('15,22', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('9,22', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('29,22', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('35,22', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('7,29', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('22,30', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('22,35', { modelId: 'talho_int_portas_duplas_madeira_ferro' });
    } else if (archetypeId === 'dungeon_slaughter') {
      // Nave Central do Abatedouro (sempre aloja o Altar Torus 4x4 e Pilares)
      fillRect(4, 5, 18, 19);
      if (wingVariant === 0) {
        // Ala Norte-Leste de Evisceração em L
        fillRect(11, 2, 20, 12);
        portalCoords.set('15,2', { modelId: 'talho_int_portal_arqueado_1x1' });
        portalCoords.set('20,7', { modelId: 'talho_int_portal_arqueado_1x1' });
      } else if (wingVariant === 1) {
        // Ala Noroeste + Corredor Leste em L Duplo
        fillRect(2, 2, 12, 11);
        fillRect(14, 8, 21, 17);
        portalCoords.set('7,2', { modelId: 'talho_int_portal_arqueado_1x1' });
        portalCoords.set('21,12', { modelId: 'talho_int_portal_arqueado_1x1' });
      } else {
        // Cruciforme Sanguíneo + Ala Sul-Leste
        fillRect(7, 2, 16, 21);
        fillRect(12, 12, 21, 20);
        portalCoords.set('11,2', { modelId: 'talho_int_portal_arqueado_1x1' });
        portalCoords.set('21,16', { modelId: 'talho_int_portal_arqueado_1x1' });
      }
      portalCoords.set('11,19', { modelId: 'talho_int_portas_duplas_madeira_ferro' });
      portalCoords.set('4,12', { modelId: 'talho_int_portal_arqueado_1x1' });
    } else {
      fillRect(4, 5, 19, 19);
      fillRect(7, 2, 16, 5);
      portalCoords.set('11,2', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('11,19', { modelId: 'talho_int_portas_duplas_madeira_ferro' });
      portalCoords.set('4,12', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('19,12', { modelId: 'talho_int_portal_arqueado_1x1' });
    }

    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isInside[x][y] && (borderMode === 'clausura_dungeon' || borderMode === 'costa_abissal')) {
          terrainGrid[x][y].terreno = 'void';
        } else {
          terrainGrid[x][y].terreno = 'butcher_stone';
        }
      }
    }

    let isWall = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    if (borderMode === 'clausura_dungeon' || borderMode === 'cinturao_florestal') {
      isWall = this._solveWallTopologyFromMask({
        gridSize,
        isInside,
        noise,
        placePiece,
        portalCoords
      });
    }

    if (archetypeId === 'dungeon_catacombs') {
      // Núcleo Ritualístico Central (Torus 4x4) no Grande Salão (centro em 20, 21)
      placePiece(20, 21, 'talho_int_piso_ritual_torus_4x4', 0, '4x4');
      // Colunatas do Grande Salão
      placePiece(17, 18, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(27, 18, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(17, 28, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(27, 28, 'talho_int_pilar_gotico_1x1', 0, '1x1');

      // Câmara do Ossário (Oeste): Baú / Pedestal de Relíquia + Gaiolas
      placePiece(5, 23, 'talho_disp_pedestal_evisceracao_1x1', DUNGEON_WALL_ROTATIONS.WALL_WEST, '1x1', 'bau_ossario');
      placePiece(4, 19, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
      placePiece(4, 26, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');

      // Laboratório da Bile (Leste): Pedestais e Estátuas
      placePiece(39, 23, 'talho_disp_pedestal_evisceracao_1x1', DUNGEON_WALL_ROTATIONS.WALL_EAST, '1x1', 'bau_bile');
      placePiece(36, 19, 'talho_disp_gaiola_vertical_humana_1x1', 0, '1x1');
      placePiece(36, 26, 'talho_disp_gaiola_vertical_humana_1x1', 0, '1x1');

      // Santuário Oculto (Beco Produtivo Sudoeste): Baú de Relíquia Ancestral
      placePiece(7, 37, 'talho_disp_pedestal_evisceracao_1x1', DUNGEON_WALL_ROTATIONS.WALL_NORTH, '1x1', 'bau_santuario');
      placePiece(5, 39, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');

      // Câmara do Portal (Sul): Portal Gigante e Estátuas Guardiãs
      placePiece(22, 40, 'talho_prop_estatua_guardiao_relevo_2x2', DUNGEON_WALL_ROTATIONS.WALL_SOUTH, '2x2');
      placePiece(19, 37, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(25, 37, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    } else {
      // Núcleo Ritualístico Central (Torus 4x4) e Colunata Interna Simétrica
      placePiece(10, 10, 'talho_int_piso_ritual_torus_4x4', 0, '4x4');
      placePiece(7, 8, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(16, 8, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(7, 15, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      placePiece(16, 15, 'talho_int_pilar_gotico_1x1', 0, '1x1');

      if (archetypeId === 'dungeon_slaughter') {
        placePiece(14, 4, 'talho_prop_estatua_guardiao_relevo_2x2', DUNGEON_WALL_ROTATIONS.WALL_NORTH, '2x2');
        placePiece(6, 9, 'talho_disp_pedestal_evisceracao_1x1', DUNGEON_WALL_ROTATIONS.WALL_WEST, '1x1');
        placePiece(16, 9, 'talho_disp_pedestal_evisceracao_1x1', DUNGEON_WALL_ROTATIONS.WALL_EAST, '1x1');
        placePiece(6, 16, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
        placePiece(15, 16, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
      } else {
        placePiece(11, 4, 'talho_prop_estatua_guardiao_relevo_2x2', DUNGEON_WALL_ROTATIONS.WALL_NORTH, '2x2');
        placePiece(6, 11, 'talho_disp_pedestal_evisceracao_1x1', DUNGEON_WALL_ROTATIONS.WALL_WEST, '1x1');
        placePiece(17, 11, 'talho_disp_gaiola_vertical_humana_1x1', DUNGEON_WALL_ROTATIONS.WALL_EAST, '1x1');
        placePiece(8, 16, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
      }
    }

    for (let x = 2; x < gridSize - 2; x++) {
      for (let y = 2; y < gridSize - 2; y++) {
        if (!isInside[x][y] || isWall[x][y]) continue;
        if (x === 11 || x === 12 || y === 11 || y === 12) continue;

        const nProp = noise.fbm2D((x + (seed % 97)) * 0.31, (y + (seed % 53)) * 0.31, 2, 2.0, 0.5);
        const wallAdjacentNorth = isWall[x][y - 1] && !isWall[x - 1][y] && !isWall[x + 1][y];
        const wallAdjacentSouth = isWall[x][y + 1] && !isWall[x - 1][y] && !isWall[x + 1][y];
        const wallAdjacentWest = isWall[x - 1][y] && !isWall[x][y - 1] && !isWall[x][y + 1];
        const wallAdjacentEast = isWall[x + 1][y] && !isWall[x][y - 1] && !isWall[x][y + 1];

        const wallThreshold = density === 'dense' ? 0.52 : (density === 'sparse' ? 0.72 : 0.60);
        if (nProp > wallThreshold) {
          if (wallAdjacentNorth) {
            placePiece(x, y, 'talho_prop_estante_grimoires_1x1', DUNGEON_WALL_ROTATIONS.WALL_NORTH, '1x1');
            continue;
          }
          if (wallAdjacentSouth) {
            placePiece(x, y, 'talho_prop_estante_grimoires_1x1', DUNGEON_WALL_ROTATIONS.WALL_SOUTH, '1x1');
            continue;
          }
          if (wallAdjacentWest) {
            const propId = (x + y) % 2 === 0 ? 'talho_prop_estante_grimoires_1x1' : 'talho_disp_gaiola_vertical_humana_1x1';
            placePiece(x, y, propId, DUNGEON_WALL_ROTATIONS.WALL_WEST, '1x1');
            continue;
          }
          if (wallAdjacentEast) {
            const propId = (x + y) % 2 === 0 ? 'talho_prop_estante_grimoires_1x1' : 'talho_disp_gaiola_vertical_humana_1x1';
            placePiece(x, y, propId, DUNGEON_WALL_ROTATIONS.WALL_EAST, '1x1');
            continue;
          }
        }

        const floorThreshold = density === 'dense' ? 0.68 : (density === 'sparse' ? 0.82 : 0.75);
        if (nProp > floorThreshold && !wallAdjacentNorth && !wallAdjacentSouth && !wallAdjacentWest && !wallAdjacentEast) {
          const interiorPool = [
            'talho_prop_barril_sangue_1x1',
            'talho_prop_caixote_ossos_1x1',
            'talho_prop_candelabro_gotico_teto'
          ];
          const pickIdx = Math.abs(Math.floor(noise.noise2D(x * 1.7, y * 1.7) * 100)) % interiorPool.length;
          const rot = (Math.abs(Math.floor(noise.noise2D(y * 1.3, x * 1.3) * 4)) % 2) * 90;
          placePiece(x, y, interiorPool[pickIdx], rot, '1x1');
        }
      }
    }
  }
}
