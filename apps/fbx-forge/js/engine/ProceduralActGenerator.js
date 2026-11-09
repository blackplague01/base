/**
 * PROCEDURAL ACT & BORDER GENERATOR PLUGIN · BONE (FBX FORGE)
 * O Arquiteto do Vazio · Geração Procedural por Semente (Perlin FBM + Solver Topológico de Paredes & Quinas em L + Bordas do Ato)
 *
 * Responsabilidade:
 * Migra a matemática procedural pesada (Perlin Noise 2D, Veias Abissais e Salas Modulares de Masmorra)
 * do cliente de jogo para um Plugin de Autoria dentro do BONE.
 * Inclui o Solver Topológico de Clausura Gótica (_solveWallTopologyFromMask) que garante:
 *   1. Alinhamento contínuo de linhas horizontais (Norte=90°, Sul=270°) e verticais (Oeste=0°, Leste=180°);
 *   2. Orientação exata de quinas em L (convexas e côncavas: NW=90°, NE=0°, SE=270°, SW=180°);
 *   3. Colunatas internas e mobiliário gótico ancorados paralelamente às paredes.
 */

export const DUNGEON_WALL_ROTATIONS = {
  // Peças lineares (parede_reta, parede_ruina, portal_arqueado, portas_duplas) têm comprimento nativo no eixo Z em 0°:
  WALL_WEST: 0,    // Linha vertical (x = const), face interna voltada para +X (Leste)
  WALL_EAST: 180,  // Linha vertical (x = const), face interna voltada para -X (Oeste)
  WALL_NORTH: 90,  // Linha horizontal (y = const), face interna voltada para +Z (Sul)
  WALL_SOUTH: 270, // Linha horizontal (y = const), face interna voltada para -Z (Norte)

  // Quina em L (talho_int_parede_canto_1x1) com pivô na interseção das linhas de centro dos braços:
  // Em 0°, os braços estendem-se para -X (Oeste) e +Z (Sul).
  CORNER_NE: 0,    // Conecta parede Oeste (-X) e parede Sul (+Z) -> Quina Nordeste (maxX, minY)
  CORNER_NW: 90,   // Conecta parede Leste (+X) e parede Sul (+Z) -> Quina Noroeste (minX, minY)
  CORNER_SW: 180,  // Conecta parede Leste (+X) e parede Norte (-Z) -> Quina Sudoeste (minX, maxY)
  CORNER_SE: 270   // Conecta parede Oeste (-X) e parede Norte (-Z) -> Quina Sudeste (maxX, maxY)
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

export const BORDER_MODES = {
  CLAUSURA_DUNGEON: {
    id: 'clausura_dungeon',
    nome: '🧱 Clausura Gótica (Muralha de Cripta + Exterior Void)',
    descricao: 'Ergue paredes góticas contínuas, quinas em L (convexas e côncavas), colunata interna e portais cercando as câmaras; recorta o exterior como abismo Void.'
  },
  COSTA_ABISSAL: {
    id: 'costa_abissal',
    nome: '🌑 Costa Abissal Perlin (Ilha Suspensa no Vazio)',
    descricao: 'Erosão orgânica via Perlin Noise que recorta as bordas externas em falésias sobre o Vazio e guarnece a margem com rochas e árvores.'
  },
  CINTURAO_FLORESTAL: {
    id: 'cinturao_florestal',
    nome: '🌲 Cinturão Intransponível (Mata Fechada & Penedos)',
    descricao: 'Mantém a grade 24×24 sólida e sela os 2 tiles externos com uma barreira densa de árvores mortas e rochas monolíticas.'
  },
  PLACA_ABERTA: {
    id: 'placa_aberta',
    nome: '📐 Placa Plana Soberana (Sem Recorte de Borda)',
    descricao: 'Grade 24×24 integralmente aberta para blocagem livre.'
  }
};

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
  necro_dark_forest: {
    id: 'necro_dark_forest',
    projectId: 'necro',
    nome: '🌲 Floresta Negra (Clareira Senhorial + Veias Abissais)',
    defaultBorder: 'costa_abissal',
    baseTerrain: 'dark_grass'
  },
  necro_butcher_district: {
    id: 'necro_butcher_district',
    projectId: 'necro',
    nome: '🥩 Distrito do Talho (Pátio de Cantaria & Forjas)',
    defaultBorder: 'costa_abissal',
    baseTerrain: 'dirt'
  },
  dark_safehouse_modular: {
    id: 'dark_safehouse_modular',
    projectId: 'dark',
    nome: '🏠 Casa Modular do Protagonista (modular_pack + Jardim Perlin & Rua Noir)',
    defaultBorder: 'clausura_dungeon',
    baseTerrain: 'assoalho_madeira'
  },
  dark_quarantine_city_blocks: {
    id: 'dark_quarantine_city_blocks',
    projectId: 'dark',
    nome: '🏙️ Quarteirões da Quarentena (low_poly_small_town + Avenidas, Casas & Postos Militares)',
    defaultBorder: 'muro_concreto_perimetro',
    baseTerrain: 'asfalto'
  }
};

export class ProceduralActGenerator {
  /**
   * Gera um pacote completo de Mapa Persistente (3.1.0-persistent-map) a partir de uma semente e regras de borda.
   * @param {Object} options { seed, archetypeId, borderMode, density, projectDesc, sceneDesc, catalog }
   */
  static generateMapData(options = {}) {
    const gridSize = 24;
    const seed = Number(options.seed) || Math.floor(100000 + Math.random() * 899999);
    const defaultArch = options.projectDesc?.id === 'dark'
      ? 'dark_safehouse_modular'
      : (options.projectDesc?.id === 'dungeon' ? 'dungeon_crypt' : 'necro_dark_forest');
    const archetypeId = options.archetypeId || defaultArch;
    const archetype = ACT_ARCHETYPES[archetypeId] || ACT_ARCHETYPES.necro_dark_forest;
    const TILE_SIZE = archetype.projectId === 'dark' ? 2.0 : 4.0;
    const borderMode = options.borderMode || archetype.defaultBorder || 'costa_abissal';
    const density = options.density || 'balanced'; // 'sparse' | 'balanced' | 'dense'
    const catalog = options.catalog;

    const noise = new SeededPerlin2D(seed);

    // 1. Inicializa matriz 24x24
    const terrainGrid = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => ({
        terreno: archetype.baseTerrain,
        elevacao: 0,
        objeto: null
      }))
    );

    const placements = []; // { col, row, modelId, gridObjectId, rotY, footprint, category, subpack, path, customPos, customName, luzes }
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

    const placePiece = (gx, gy, modelId, rotDeg = 0, fp = '1x1', gridObjectId = null, extra = null) => {
      if (!extra?.ignoreFit && !canFit(gx, gy, fp)) return false;
      if (!extra?.ignoreOccupy) markOccupied(gx, gy, fp);
      const normalizedDeg = ((rotDeg % 360) + 360) % 360;
      const rotRad = Number(((normalizedDeg * Math.PI) / 180).toFixed(4));
      placements.push({
        col: gx,
        row: gy,
        modelId,
        gridObjectId: gridObjectId || modelId,
        rotY: rotRad,
        rotDeg: normalizedDeg,
        footprint: fp,
        ...(extra || {})
      });
      if (gx >= 0 && gx < gridSize && gy >= 0 && gy < gridSize) {
        terrainGrid[gx][gy].objeto = gridObjectId || modelId;
      }
      return true;
    };

    // 2. GERAÇÃO POR ARQUÉTIPO + DEFINIÇÃO DE BORDAS
    if (archetypeId === 'dark_safehouse_modular') {
      this._buildDarkSafehouseModular({
        gridSize,
        seed,
        noise,
        borderMode,
        density,
        terrainGrid,
        placePiece
      });
    } else if (archetypeId === 'dark_quarantine_city_blocks') {
      this._buildDarkQuarantineCityBlocks({
        gridSize,
        seed,
        noise,
        borderMode,
        density,
        terrainGrid,
        placePiece
      });
    } else if (archetypeId === 'dungeon_crypt' || archetypeId === 'dungeon_slaughter') {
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
    } else {
      this._buildExteriorBiome({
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
    }

    // 3. Converte placements em nós canônicos 3.1.0-persistent-map
    const CANONICAL_EXTERIOR_PATHS = {
      sanctuary: { name: 'sanctuary.glb', path: '../town-builder/assets/packs/ato1_floresta/infra/sanctuary.glb', format: 'glb', category: 'INFRA' },
      cabana_pioneira_floresta: { name: 'cabana_pioneira_floresta.glb', path: '../town-builder/assets/packs/ato1_floresta/infra/cabana_pioneira_floresta.glb', format: 'glb', category: 'INFRA' },
      torre_vigia_floresta: { name: 'torre_vigia_floresta.glb', path: '../town-builder/assets/packs/ato1_floresta/infra/torre_vigia_floresta.glb', format: 'glb', category: 'INFRA' },
      casa_enxaimel_floresta: { name: 'casa_enxaimel_floresta.glb', path: '../town-builder/assets/packs/ato1_floresta/infra/casa_enxaimel_floresta.glb', format: 'glb', category: 'INFRA' },
      celeiro_graos_floresta: { name: 'celeiro_graos_floresta.glb', path: '../town-builder/assets/packs/ato1_floresta/infra/celeiro_graos_floresta.glb', format: 'glb', category: 'INFRA' },
      shrine: { name: 'shrine.glb', path: '../town-builder/assets/packs/ato1_floresta/infra/shrine.glb', format: 'glb', category: 'INFRA' },
      coffin: { name: 'coffin.fbx', path: '../town-builder/assets/packs/ato2_talho/aderecos/coffin.fbx', format: 'fbx', category: 'ADERECOS' },
      rocks_deco: { name: 'rocks_deco.fbx', path: '../town-builder/assets/packs/ato1_floresta/aderecos/rocks_deco.fbx', format: 'fbx', category: 'ADERECOS' },
      fence_gate: { name: 'fence_gate.fbx', path: '../town-builder/assets/packs/ato1_floresta/aderecos/fence_gate.fbx', format: 'fbx', category: 'ADERECOS' }
    };

    const nodes = placements.map((p, idx) => {
      const catalogItem = catalog?.items?.find(
        i => (i.modelId || '').toLowerCase() === p.modelId.toLowerCase() ||
             (i.name || '').replace(/\.[^/.]+$/, '').toLowerCase() === p.modelId.toLowerCase()
      );
      const extFallback = CANONICAL_EXTERIOR_PATHS[p.modelId];
      const fileName = p.customName || catalogItem?.name || extFallback?.name || `${p.modelId}.glb`;
      const defaultPack = p.path || extFallback?.path || (p.modelId.startsWith('dark_')
        ? `./assets/models/${p.modelId}.glb`
        : (p.modelId.startsWith('talho_')
          ? `../town-builder/assets/packs/ato2_talho/interiores/${fileName}`
          : `../town-builder/assets/packs/ato1_floresta/natureza/${fileName}`));

      const px = Array.isArray(p.customPos) ? p.customPos[0] : Number(((p.col - 11.5) * TILE_SIZE).toFixed(3));
      const py = Array.isArray(p.customPos) ? p.customPos[1] : 0;
      const pz = Array.isArray(p.customPos) ? p.customPos[2] : Number(((p.row - 11.5) * TILE_SIZE).toFixed(3));

      return {
        instanceId: p.instanceId || `${p.modelId}_${idx}`,
        modelId: catalogItem?.modelId || p.modelId,
        gridObjectId: p.gridObjectId || p.modelId,
        name: fileName,
        path: catalogItem?.path || defaultPack,
        format: catalogItem?.format || extFallback?.format || 'glb',
        category: p.category || catalogItem?.category || extFallback?.category || (p.modelId.startsWith('arvore_') ? 'NATUREZA' : 'INFRA'),
        subpack: p.subpack || catalogItem?.subpack || extFallback?.category || (p.modelId.startsWith('arvore_') ? 'NATUREZA' : 'INFRA'),
        footprint: catalogItem?.footprint || p.footprint || '1x1',
        transform: {
          position: [px, py, pz],
          rotation: [0, p.rotY || 0, 0],
          scale: [1, 1, 1]
        },
        gridCoords: {
          col: p.col,
          row: p.row
        },
        ...(Array.isArray(p.luzes) && p.luzes.length ? { luzes: p.luzes } : {})
      };
    });

    const projectDesc = options.projectDesc || { id: archetype.projectId, nome: archetype.projectId.toUpperCase() };
    const sceneDesc = options.sceneDesc || { id: 'estrato_1_cripta', nome: archetype.nome };

    return {
      schemaVersion: '3.1.0-persistent-map',
      projectId: projectDesc.id,
      projectName: projectDesc.nome,
      sceneId: sceneDesc.id,
      sceneName: sceneDesc.nome,
      godotScenePath: sceneDesc.cena_godot || `res://scenes/${sceneDesc.id}.tscn`,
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
      terrainGrid
    };
  }

  /**
   * Solver Topológico de Paredes e Quinas em L Consciente (v3)
   * Garante:
   * 1. Detecção perimetral estritamente ortogonal (evita invasão de piso por checagem diagonal);
   * 2. Quinas convexas (NW=90°, NE=0°, SE=270°, SW=180°) determinadas pelo quadrante de vazio externo;
   * 3. Quinas côncavas (dobras internas em L: NW=90°, NE=0°, SE=270°, SW=180°) perfeitamente integradas;
   * 4. Paredes horizontais (Norte=90°, Sul=270°) perfeitamente retas e contínuas sem quebra de rotação;
   * 5. Paredes verticais (Oeste=0°, Leste=180°) perfeitamente retas e contínuas sem quebra de rotação.
   */
  static _solveWallTopologyFromMask({ gridSize, isInside, noise, placePiece, portalCoords }) {
    const isWall = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));

    // 1. Identifica células de parede perimetral (que tocam exterior em pelo menos 1 direção ortogonal)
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

    // 2. Identifica Quinas Côncavas (vértices internos em L que tocam exterior somente em diagonal)
    const concaveCornerMap = new Map();
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isInside[x][y] || isWall[x][y]) continue;
        const wN = y > 0 && isWall[x][y - 1];
        const wS = y < gridSize - 1 && isWall[x][y + 1];
        const wW = x > 0 && isWall[x - 1][y];
        const wE = x < gridSize - 1 && isWall[x + 1][y];

        if (wN && wW && (x === 0 || y === 0 || !isInside[x - 1][y - 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_SE); // 270°
          isWall[x][y] = true;
        } else if (wN && wE && (x === gridSize - 1 || y === 0 || !isInside[x + 1][y - 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_SW); // 180°
          isWall[x][y] = true;
        } else if (wS && wW && (x === 0 || y === gridSize - 1 || !isInside[x - 1][y + 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_NE); // 0°
          isWall[x][y] = true;
        } else if (wS && wE && (x === gridSize - 1 || y === gridSize - 1 || !isInside[x + 1][y + 1])) {
          concaveCornerMap.set(`${x},${y}`, DUNGEON_WALL_ROTATIONS.CORNER_NW); // 90°
          isWall[x][y] = true;
        }
      }
    }

    // 3. Classifica cada célula perimetral com rotação e modelo consistentes
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isWall[x][y]) continue;

        // Quina Côncava identificada na Fase 2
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

        // A. Quinas Convexas (Exatamente 2 exteriores ortogonais adjacentes)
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

        // B. Paredes Horizontais Estritas (Toca exterior ao Norte ou Sul)
        if (extN) {
          const rot = DUNGEON_WALL_ROTATIONS.WALL_NORTH; // 90°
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
          const rot = DUNGEON_WALL_ROTATIONS.WALL_SOUTH; // 270°
          if (portalSpec) {
            placePiece(x, y, portalSpec.modelId, rot, '1x1');
          } else {
            const nRuina = noise.noise2D(x * 0.35, y * 0.35);
            const wallId = nRuina > 0.84 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
            placePiece(x, y, wallId, rot, '1x1');
          }
          continue;
        }

        // C. Paredes Verticais Estritas (Toca exterior a Oeste ou Leste)
        if (extW) {
          const rot = DUNGEON_WALL_ROTATIONS.WALL_WEST; // 0°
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
          const rot = DUNGEON_WALL_ROTATIONS.WALL_EAST; // 180°
          if (portalSpec) {
            placePiece(x, y, portalSpec.modelId, rot, '1x1');
          } else {
            const nRuina = noise.noise2D(x * 0.35, y * 0.35);
            const wallId = nRuina > 0.84 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
            placePiece(x, y, wallId, rot, '1x1');
          }
          continue;
        }

        // D. Fallback estrutural: Pilar Gótico de sustentação
        placePiece(x, y, 'talho_int_pilar_gotico_1x1', 0, '1x1');
      }
    }

    return isWall;
  }

  /**
   * Constrói Estrato de Masmorra Gótica com Solver Topológico de Paredes & Quinas em L (incluindo Alas em L e Átrios)
   */
  static _buildDungeonStratum({ gridSize, seed, noise, archetypeId, borderMode, density, terrainGrid, placePiece }) {
    // 1. Constrói máscara geométrica composta (Câmara Catedral + Átrio/Ala em L conforme arquétipo e semente)
    const isInside = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    const fillRect = (x0, y0, x1, y1) => {
      for (let x = Math.max(1, x0); x <= Math.min(gridSize - 2, x1); x++) {
        for (let y = Math.max(1, y0); y <= Math.min(gridSize - 2, y1); y++) {
          isInside[x][y] = true;
        }
      }
    };

    const portalCoords = new Map();

    if (archetypeId === 'dungeon_slaughter') {
      // Abatedouro em L: Nave Principal (4..18, 5..19) + Ala Norte-Leste de Evisceração (11..20, 2..12)
      fillRect(4, 5, 18, 19);
      fillRect(11, 2, 20, 12);
      portalCoords.set('15,2', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('11,19', { modelId: 'talho_int_portas_duplas_madeira_ferro' });
      portalCoords.set('4,12', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('20,7', { modelId: 'talho_int_portal_arqueado_1x1' });
    } else {
      // Cripta Modular dos Ossos: Nave Catedral (4..19, 5..19) + Átrio Norte Ritual (7..16, 2..5)
      fillRect(4, 5, 19, 19);
      fillRect(7, 2, 16, 5);
      portalCoords.set('11,2', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('11,19', { modelId: 'talho_int_portas_duplas_madeira_ferro' });
      portalCoords.set('4,12', { modelId: 'talho_int_portal_arqueado_1x1' });
      portalCoords.set('19,12', { modelId: 'talho_int_portal_arqueado_1x1' });
    }

    // 2. Aplica recorte de borda no terreno (tudo fora da máscara vira 'void' se clausura_dungeon ou costa_abissal)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (!isInside[x][y] && (borderMode === 'clausura_dungeon' || borderMode === 'costa_abissal')) {
          terrainGrid[x][y].terreno = 'void';
        } else {
          terrainGrid[x][y].terreno = 'butcher_stone';
        }
      }
    }

    // 3. Executa o Solver Topológico de Paredes Contínuas e Quinas em L (Convexas + Côncavas)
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

    // 4. Núcleo Ritualístico Central (Torus 4x4) e Colunata Interna Simétrica (afastada das paredes para não quebrar a linha!)
    placePiece(10, 10, 'talho_int_piso_ritual_torus_4x4', 0, '4x4');
    placePiece(7, 8, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    placePiece(16, 8, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    placePiece(7, 15, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    placePiece(16, 15, 'talho_int_pilar_gotico_1x1', 0, '1x1');

    // 5. Guardiões e Dispositivos Viscerais Alinhados aos Eixos Cardeais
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

    // 6. Mobiliário de Parede (Estantes de Grimórios e Gaiolas) encostado e paralelo às paredes internas
    for (let x = 2; x < gridSize - 2; x++) {
      for (let y = 2; y < gridSize - 2; y++) {
        if (!isInside[x][y] || isWall[x][y]) continue;
        // Preserva corredores dos portais (x=11..12 ou y=11..12)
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

        // Adereços internos (Barris de Sangue, Caixotes de Ossos, Candelabros) espaçados no salão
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

  /**
   * Constrói Bioma Exterior (Floresta Negra / Distrito do Talho) com Costa Abissal Perlin, Cinturão Florestal ou Clausura
   */
  static _buildExteriorBiome({ gridSize, noise, archetypeId, borderMode, density, terrainGrid, placePiece }) {
    // 1. Esculpe Terreno e Bordas do Ato
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const distCentro = Math.hypot(x - 11.5, y - 11.5);
        const nBorda = noise.fbm2D(x * 0.16 + 23.7, y * 0.16 + 61.3, 2, 2.0, 0.5);
        const raioLimite = 11.4 + (nBorda - 0.5) * 3.6;
        const ehPromontorioEsquife = Math.hypot(x - 3, y - 3) <= 2.3;

        if (borderMode === 'costa_abissal' && distCentro > raioLimite && !ehPromontorioEsquife && distCentro > 6.8) {
          terrainGrid[x][y].terreno = 'void';
          terrainGrid[x][y].elevacao = 0;
          continue;
        }

        const nTerreno = noise.fbm2D(x * 0.14, y * 0.14, 3, 2.0, 0.5);
        if (archetypeId === 'necro_butcher_district') {
          terrainGrid[x][y].terreno = distCentro < 5.5 ? 'cobblestone' : (nTerreno < 0.45 ? 'corrupted_soil' : 'dirt');
          terrainGrid[x][y].elevacao = 0;
        } else {
          if (nTerreno < 0.36) {
            terrainGrid[x][y].terreno = 'dirt';
            terrainGrid[x][y].elevacao = 0;
          } else {
            terrainGrid[x][y].terreno = 'dark_grass';
            terrainGrid[x][y].elevacao = Number((Math.max(0, nTerreno - 0.36) * 0.45).toFixed(2));
          }
        }
      }
    }

    // 2. Veias Abissais (Estradas de Pedra ligando o centro [11,11] ao Esquife [3,3] e leste [15,11])
    for (let step = 3; step <= 15; step++) {
      if (terrainGrid[step]?.[11] && terrainGrid[step][11].terreno !== 'void') {
        terrainGrid[step][11].terreno = 'cobblestone';
        terrainGrid[step][11].elevacao = 0;
      }
      if (step < 11 && terrainGrid[step]?.[step] && terrainGrid[step][step].terreno !== 'void') {
        terrainGrid[step][step].terreno = 'dirt';
        terrainGrid[step][step].elevacao = 0;
      }
    }

    // 3. Estruturas Canônicas Centrais (estritamente arquivos físicos homologados em disco)
    placePiece(11, 11, 'sanctuary', 0, '2x2', 'poi_nucleo_senhorial_era1_nv1');
    placePiece(8, 11, 'cabana_pioneira_floresta', 0, '2x2', 'cottage');
    placePiece(14, 11, 'torre_vigia_floresta', 0, '2x2', 'worship_totem');
    placePiece(11, 8, 'casa_enxaimel_floresta', 0, '2x2', 'sawmill');
    placePiece(11, 14, 'celeiro_graos_floresta', 0, '2x2', 'stockpile');
    placePiece(3, 3, 'coffin', 0, '1x1', 'poi_esquife_transicao_ato2');

    // 4. Bordas de Contenção Física (apenas as 6 árvores sobreviventes 01, 02, 04, 06, 08, 10 — sem 03, 05, 07, 09!)
    const treeModels = [
      'arvore_floresta_01',
      'arvore_floresta_02',
      'arvore_floresta_04',
      'arvore_floresta_06',
      'arvore_floresta_08',
      'arvore_floresta_10'
    ];

    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (terrainGrid[x][y].terreno === 'void') continue;
        const isOuterRing = x <= 1 || x >= gridSize - 2 || y <= 1 || y >= gridSize - 2;
        const isNearVoid =
          (x > 0 && terrainGrid[x - 1][y].terreno === 'void') ||
          (x < gridSize - 1 && terrainGrid[x + 1][y].terreno === 'void') ||
          (y > 0 && terrainGrid[x][y - 1].terreno === 'void') ||
          (y < gridSize - 1 && terrainGrid[x][y + 1].terreno === 'void');

        if (borderMode === 'cinturao_florestal' && isOuterRing) {
          const borderModel = (x + y) % 3 === 0 ? 'rocks_deco' : treeModels[(x * 7 + y * 13) % treeModels.length];
          placePiece(x, y, borderModel, ((x + y) % 4) * 90, '1x1', borderModel === 'rocks_deco' ? 'rocks_deco' : borderModel);
        } else if (borderMode === 'costa_abissal' && isNearVoid && Math.hypot(x - 3, y - 3) > 2.2) {
          if ((x * 11 + y * 17) % 3 !== 0) {
            const cliffModel = (x + y) % 2 === 0 ? 'rocks_deco' : treeModels[(x + y) % treeModels.length];
            placePiece(x, y, cliffModel, ((x * 3 + y) % 4) * 90, '1x1', cliffModel === 'rocks_deco' ? 'rocks_deco' : cliffModel);
          }
        } else if (borderMode === 'clausura_dungeon' && isOuterRing && (x === 1 || x === gridSize - 2 || y === 1 || y === gridSize - 2)) {
          placePiece(x, y, 'fence_gate', x === 1 || x === gridSize - 2 ? 0 : 90, '1x1', 'fence_gate');
        }
      }
    }

    // 5. Semeadura Perlin de Bosques e Adereços no Interior do Ato
    const forestThreshold = density === 'dense' ? 0.44 : (density === 'sparse' ? 0.64 : 0.53);
    for (let x = 2; x < gridSize - 2; x++) {
      for (let y = 2; y < gridSize - 2; y++) {
        if (terrainGrid[x][y].terreno === 'void' || terrainGrid[x][y].terreno === 'cobblestone') continue;
        const distCenter = Math.hypot(x - 11.5, y - 11.5);
        if (distCenter < 4.8) continue; // Preserva clareira central

        const nBosque = noise.fbm2D((x + 31.7) * 0.19, (y + 73.1) * 0.19, 3, 2.0, 0.5);
        if (nBosque > forestThreshold) {
          const idxTree = Math.abs(Math.floor(noise.noise2D(x * 0.9, y * 0.9) * 100)) % treeModels.length;
          const chosenTree = treeModels[idxTree] || treeModels[0];
          const rot = (Math.abs(Math.floor(noise.noise2D(y * 1.1, x * 1.1) * 4)) % 4) * 90;
          placePiece(x, y, chosenTree, rot, '1x1', chosenTree);
        } else if (nBosque > forestThreshold - 0.07 && (x * 19 + y * 37) % 5 === 0) {
          placePiece(x, y, 'rocks_deco', 0, '1x1', 'rocks_deco');
        }
      }
    }
  }

  /**
   * Constrói o Mapa 00: A Casa Modular do Protagonista (Malice / Dark)
   * Usa as peças arquitetônicas extraídas de modular_pack.glb (paredes de reboco, quinas em L,
   * janelas com vidraça, porta arqueada de madeira, varanda de madeira e chaminé de tijolos)
   * combinadas com Perlin Noise 2D para esculpir o solo interior/exterior e a rua frontal.
   */
  static _buildDarkSafehouseModular({ gridSize, seed, noise, borderMode, density, terrainGrid, placePiece }) {
    // 1. Esculpe o Solo Híbrido 24x24 (Interior Residencial x=7..14, y=7..14 + Quintal Perlin + Calçada + Rua Sul)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const isHouseInterior = (x >= 7 && x <= 14 && y >= 7 && y <= 14);
        if (isHouseInterior) {
          if (x >= 9 && x <= 11 && y >= 9 && y <= 11) {
            terrainGrid[x][y].terreno = 'tapete_gasto';
          } else if (x <= 9 && y >= 12) {
            terrainGrid[x][y].terreno = 'ladrilho_frio';
          } else if (x >= 12 && y <= 9) {
            terrainGrid[x][y].terreno = 'concreto_interno';
          } else {
            terrainGrid[x][y].terreno = 'assoalho_madeira';
          }
          terrainGrid[x][y].elevacao = 0;
          continue;
        }

        // Passeio frontal e caminho até a rua
        if (y === 15 || y === 16 || (x >= 10 && x <= 12 && y >= 14 && y <= 17)) {
          terrainGrid[x][y].terreno = 'calcada';
          terrainGrid[x][y].elevacao = 0;
          continue;
        }

        // Rua de Quarentena ao Sul (y >= 17) com variações Perlin (faixa, óleo, sangue)
        if (y >= 17) {
          const nStreet = noise.fbm2D((x + (seed % 71)) * 0.25, (y + (seed % 43)) * 0.25, 2, 2.0, 0.5);
          if (y === 19 && x % 3 !== 0) {
            terrainGrid[x][y].terreno = 'faixa';
          } else if (nStreet > 0.74) {
            terrainGrid[x][y].terreno = 'oleo';
          } else if (nStreet < 0.24) {
            terrainGrid[x][y].terreno = 'sangue';
          } else {
            terrainGrid[x][y].terreno = 'asfalto';
          }
          terrainGrid[x][y].elevacao = 0;
          continue;
        }

        // Pátio / Entorno Norte-Oeste-Leste com erosão Perlin
        const distCenter = Math.hypot(x - 11.0, y - 11.5);
        const nYard = noise.fbm2D((x + 19.3) * 0.18, (y + 47.1) * 0.18, 3, 2.0, 0.5);
        if (borderMode === 'costa_abissal' && distCenter > 10.8 + (nYard - 0.5) * 2.5) {
          terrainGrid[x][y].terreno = 'void';
        } else if (nYard > 0.62) {
          terrainGrid[x][y].terreno = 'calcada';
        } else if (nYard < 0.28) {
          terrainGrid[x][y].terreno = 'oleo';
        } else {
          terrainGrid[x][y].terreno = 'asfalto';
        }
        terrainGrid[x][y].elevacao = 0;
      }
    }

    const addCustomNode = (col, row, modelId, rotDeg, fp, instanceId, customName, customPos, category = 'INFRA', luzes = null) => {
      placePiece(col, row, modelId, rotDeg, fp, instanceId, {
        ignoreFit: true,
        ignoreOccupy: false,
        instanceId,
        customName,
        customPos,
        category,
        subpack: category,
        luzes
      });
    };

    // 2. CASCA ARQUITETÔNICA MODULAR DA CASA (Extraída de modular_pack.glb · Perímetro Convexo 16m x 14m)
    // Quinas em L (dark_casa_quina_reboco_2x2): NW=270° (West+North), NE=180° (East+North), SW=0° (West+South), SE=90° (East+South)
    addCustomNode(7, 8, 'dark_casa_quina_reboco_2x2', 270, '2x2', 'casa_quina_nw', 'Casa_Quina_Reboco_NW', [-7.0, 0, -6.0], 'INFRA');
    addCustomNode(14, 8, 'dark_casa_quina_reboco_2x2', 180, '2x2', 'casa_quina_ne', 'Casa_Quina_Reboco_NE', [5.0, 0, -6.0], 'INFRA');
    addCustomNode(7, 14, 'dark_casa_quina_reboco_2x2', 0, '2x2', 'casa_quina_sw', 'Casa_Quina_Reboco_SW', [-7.0, 0, 4.0], 'INFRA');
    addCustomNode(14, 14, 'dark_casa_quina_reboco_2x2', 90, '2x2', 'casa_quina_se', 'Casa_Quina_Reboco_SE', [5.0, 0, 4.0], 'INFRA');

    // Parede Norte (z = -8.0, x de -5.0 a +3.0) + Janela Norte com Vidraça + Chaminé de Tijolos Externa
    addCustomNode(9, 7, 'dark_casa_parede_reboco_2x1', 0, '2x1', 'casa_parede_norte_01', 'Casa_Parede_Norte_Oeste', [-3.0, 0, -8.0], 'INFRA');
    addCustomNode(10, 7, 'dark_casa_janela_vidro_1x1', 0, '1x1', 'casa_janela_norte', 'Casa_Janela_Vidro_Norte', [-0.2, 0, -8.0], 'INFRA');
    addCustomNode(12, 7, 'dark_casa_parede_reboco_2x1', 0, '2x1', 'casa_parede_norte_02', 'Casa_Parede_Norte_Leste', [1.8, 0, -8.0], 'INFRA');
    addCustomNode(8, 6, 'dark_casa_chamine_tijolo_1x1', 0, '1x1', 'casa_chamine_norte', 'Casa_Chamine_Tijolos_Lareira', [-5.2, 0, -8.5], 'ADERECOS', [
      {
        name: 'Brasa_Lareira_Casa',
        tipo: 'OmniLight3D',
        cor: '#f97316',
        energia: 2.4,
        alcance: 12.0,
        offset: [0, 1.4, 1.2],
        sombras: true
      }
    ]);

    // Parede Oeste (x = -9.0, z de -4.0 a +2.0) + Janela Lateral
    addCustomNode(6, 10, 'dark_casa_parede_reboco_2x1', 90, '2x1', 'casa_parede_oeste_01', 'Casa_Parede_Oeste_Centro', [-9.0, 0, -2.0], 'INFRA');
    addCustomNode(6, 12, 'dark_casa_janela_vidro_1x1', 90, '1x1', 'casa_janela_oeste', 'Casa_Janela_Vidro_Oeste', [-9.0, 0, 1.1], 'INFRA');

    // Parede Leste (x = +7.0, z de -4.0 a +2.0 · Cutaway Automático quando o jogador está no interior)
    addCustomNode(15, 10, 'dark_casa_parede_reboco_2x1', 270, '2x1', 'casa_parede_leste_01', 'Casa_Parede_Leste_Centro', [7.0, 0, -2.0], 'INFRA');
    addCustomNode(15, 12, 'dark_casa_janela_vidro_1x1', 270, '1x1', 'casa_janela_leste', 'Casa_Janela_Vidro_Leste', [7.0, 0, 1.1], 'INFRA');

    // Fachada Sul (z = +6.0, x de -5.0 a +3.0 · Cutaway Automático) + Porta Arqueada de Madeira + Varanda de Madeira
    addCustomNode(9, 15, 'dark_casa_parede_reboco_2x1', 0, '2x1', 'casa_parede_sul_oeste', 'Casa_Fachada_Sul_Oeste', [-3.0, 0, 6.0], 'INFRA');
    addCustomNode(11, 15, 'dark_casa_porta_madeira_1x1', 0, '1x1', 'portal_porta_rua', 'Porta_Saida_Para_Rua', [-0.2, 0, 6.0], 'INFRA', [
      {
        name: 'Luz_Saida_Rua',
        tipo: 'OmniLight3D',
        cor: '#38bdf8',
        energia: 1.9,
        alcance: 8.5,
        offset: [0, 2.2, -0.6],
        sombras: false
      }
    ]);
    addCustomNode(12, 15, 'dark_casa_janela_vidro_1x1', 0, '1x1', 'casa_janela_sul_leste', 'Casa_Janela_Sul_Leste', [1.8, 0, 6.0], 'INFRA');
    addCustomNode(9, 16, 'dark_casa_varanda_madeira_2x1', 0, '2x1', 'casa_varanda_frontal', 'Casa_Varanda_Madeira_Frontal', [-3.0, 0, 6.7], 'INFRA');

    // 3. ESTAÇÕES INTERATIVAS INTERNAS DA CASA DO PROTAGONISTA (Ciclo Zombonk)
    addCustomNode(13, 9, 'dark_caixa_municao_militar_1x1', 0, '1x1', 'estacao_cofre_arsenal', 'Estacao_Cofre_e_Arsenal', [3.2, 0, -4.8], 'CONQUISTA', [
      {
        name: 'Luz_Bancada_Arsenal',
        tipo: 'OmniLight3D',
        cor: '#f59e0b',
        energia: 2.3,
        alcance: 10.0,
        offset: [0, 2.2, 0],
        sombras: true
      }
    ]);
    addCustomNode(8, 12, 'dark_armario_medico_parede_1x1', 90, '1x1', 'estacao_bancada_talho', 'Estacao_Bancada_Talho_e_Quimica', [-5.8, 0, 1.5], 'CONQUISTA');
    addCustomNode(8, 9, 'dark_barricada_sacos_areia_2x1', 45, '2x1', 'estacao_radio_cama', 'Estacao_Colchao_e_Radio', [-5.2, 0, -4.8], 'ADERECOS');

    // 4. EXTERIOR PROCEDURAL PERLIN (Poste de Vapor de Sódio, Tambor Explosivo, Carro Abandonado e Barricadas)
    addCustomNode(13, 17, 'dark_poste_vapor_sodio_1x1', 0, '1x1', 'poste_calcada_casa', 'Poste_Luz_Frente_Casa', [3.8, 0, 9.5], 'ADERECOS', [
      {
        name: 'Luz_Poste_Casa',
        tipo: 'SpotLight3D',
        cor: '#f59e0b',
        energia: 3.2,
        alcance: 18.0,
        spotAngle: 52.0,
        offset: [0, 5.0, 0],
        sombras: true
      }
    ]);

    const barrelX = Number(((noise.noise2D(seed * 0.01, 4.2) - 0.5) * 6.0 + 4.5).toFixed(2));
    addCustomNode(14, 18, 'dark_tambor_combustao_1x1', 0, '1x1', 'tambor_rua_casa_01', 'Tambor_Combustao_Calçada', [barrelX, 0, 11.2], 'ADERECOS', [
      {
        name: 'Luz_Tambor_Casa',
        tipo: 'OmniLight3D',
        cor: '#ef4444',
        energia: 2.2,
        alcance: 10.0,
        offset: [0, 1.2, 0],
        sombras: false
      }
    ]);

    const carX = Number(((noise.noise2D(seed * 0.02, 9.1) - 0.5) * 5.0 - 5.5).toFixed(2));
    addCustomNode(8, 19, 'dark_carro_abandonado_2x2', 18, '2x2', 'carro_rua_casa', 'Sedan_Abandonado_Rua_Sul', [carX, 0, 12.8], 'ADERECOS');
  }

  /**
   * Constrói Quarteirões da Quarentena em Grade Urbana Perlin (low_poly_small_town suite)
   * Integra malha viária ortogonal (avenidas e cruzamentos) com calçadas em desnível,
   * alojamentos militares, postos de contenção com contêineres e postes de iluminação noturna.
   */
  static _buildDarkQuarantineCityBlocks({ gridSize, seed, noise, borderMode, density, terrainGrid, placePiece }) {
    // 1. Esculpe a Malha Viária em Cruz (Avenidas Central e Periférica) + Calçadas
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const isRoadX = (x >= 10 && x <= 13);
        const isRoadY = (y >= 10 && y <= 13);
        const isSidewalk = (
          (x === 9 || x === 14) && (y <= 9 || y >= 14) ||
          (y === 9 || y === 14) && (x <= 9 || x >= 14)
        );

        if (isRoadX || isRoadY) {
          const isCenterLine = (x === 11 || x === 12 || y === 11 || y === 12);
          const nNoise = noise.fbm2D((x + 7.3) * 0.22, (y + 13.9) * 0.22, 2, 2.0, 0.5);
          if (isCenterLine && (x % 3 !== 0 && y % 3 !== 0)) {
            terrainGrid[x][y].terreno = 'faixa';
          } else if (nNoise > 0.72) {
            terrainGrid[x][y].terreno = 'oleo';
          } else if (nNoise < 0.22) {
            terrainGrid[x][y].terreno = 'sangue';
          } else {
            terrainGrid[x][y].terreno = 'asfalto';
          }
          terrainGrid[x][y].elevacao = 0;
          continue;
        }

        if (isSidewalk) {
          terrainGrid[x][y].terreno = 'calcada';
          terrainGrid[x][y].elevacao = 0;
          continue;
        }

        // Lotes Urbanos (Quadras Internas)
        const nLot = noise.fbm2D((x + 31.7) * 0.15, (y + 53.1) * 0.15, 2, 2.0, 0.5);
        if (nLot > 0.6) {
          terrainGrid[x][y].terreno = 'calcada';
        } else if (nLot < 0.3) {
          terrainGrid[x][y].terreno = 'concreto_interno';
        } else {
          terrainGrid[x][y].terreno = 'asfalto';
        }
        terrainGrid[x][y].elevacao = 0;
      }
    }

    // 2. Lotes Estruturais com Ativos de low_poly_small_town
    // Setor Noroeste: Alojamento Militar & Gerador de Alta Voltagem
    placePiece(4, 4, 'dark_town_barrack_01', 0, '4x2', 'barrack_noroeste_01', {
      customName: 'Alojamento_Militar_Noroeste',
      category: 'INFRA'
    });
    placePiece(8, 4, 'dark_town_generator_01', 90, '2x1', 'gerador_noroeste', {
      customName: 'Gerador_Diesel_Noroeste',
      category: 'ADERECOS'
    });

    // Setor Nordeste: Checkpoint de Bloqueio com Contêineres Militares
    placePiece(16, 4, 'dark_town_container_01', 0, '3x1', 'conteiner_bloqueio_ne1', {
      customName: 'Conteiner_Militar_Verde_NE',
      category: 'INFRA'
    });
    placePiece(16, 6, 'dark_town_container_02', 90, '3x1', 'conteiner_bloqueio_ne2', {
      customName: 'Conteiner_Industrial_Laranja_NE',
      category: 'INFRA'
    });
    placePiece(20, 5, 'dark_barricada_sacos_areia_2x1', 0, '2x1', 'sacos_areia_ne', {
      customName: 'Barricada_Sacos_NE',
      category: 'INFRA'
    });

    // Setor Sudoeste: Posto de Triagem e Ambulância Abandonada
    placePiece(4, 16, 'dark_town_trailer_01', 0, '4x2', 'trailer_triagem_sw', {
      customName: 'Trailer_Triagem_Medica_SW',
      category: 'INFRA'
    });
    placePiece(4, 19, 'dark_town_van_01', 45, '3x2', 'van_resgate_sw', {
      customName: 'Van_Resgate_Acidentada_SW',
      category: 'ADERECOS'
    });

    // Setor Sudeste: Pátio Logístico Militar com Caminhão de Carga
    placePiece(16, 16, 'dark_town_truck_01', 0, '4x2', 'caminhao_carga_se', {
      customName: 'Caminhao_Militar_SE',
      category: 'ADERECOS'
    });
    placePiece(21, 16, 'dark_town_watertank_01', 0, '2x2', 'caixa_agua_se', {
      customName: 'Reservatorio_Agua_SE',
      category: 'ADERECOS'
    });

    // 3. Postes de Iluminação Noturna ao longo das Calçadas
    const lampPositions = [
      [9, 5], [9, 18], [14, 5], [14, 18],
      [5, 9], [18, 9], [5, 14], [18, 14]
    ];
    lampPositions.forEach(([lx, ly], idx) => {
      placePiece(lx, ly, 'dark_poste_vapor_sodio_1x1', 0, '1x1', `poste_iluminacao_${idx}`, {
        customName: `Poste_Vapor_Sodio_${idx}`,
        category: 'ADERECOS',
        luzes: [
          {
            name: `Luz_Poste_${idx}`,
            tipo: 'SpotLight3D',
            cor: '#f59e0b',
            energia: 3.5,
            alcance: 16.0,
            spotAngle: 48.0,
            offset: [0, 4.8, 0],
            sombras: true
          }
        ]
      });
    });

    // 4. Tambores de Fogo Táticos na Rua
    placePiece(11, 8, 'dark_tambor_combustao_1x1', 0, '1x1', 'tambor_cruzamento_norte', {
      customName: 'Tambor_Combustao_Norte',
      category: 'ADERECOS',
      luzes: [
        {
          name: 'Luz_Fogo_Norte',
          tipo: 'OmniLight3D',
          cor: '#ef4444',
          energia: 2.8,
          alcance: 12.0,
          offset: [0, 1.2, 0],
          sombras: false
        }
      ]
    });
    placePiece(12, 15, 'dark_tambor_combustao_1x1', 0, '1x1', 'tambor_cruzamento_sul', {
      customName: 'Tambor_Combustao_Sul',
      category: 'ADERECOS',
      luzes: [
        {
          name: 'Luz_Fogo_Sul',
          tipo: 'OmniLight3D',
          cor: '#ef4444',
          energia: 2.8,
          alcance: 12.0,
          offset: [0, 1.2, 0],
          sombras: false
        }
      ]
    });
  }
}
