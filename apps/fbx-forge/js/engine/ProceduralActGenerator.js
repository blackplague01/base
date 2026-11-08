/**
 * PROCEDURAL ACT & BORDER GENERATOR PLUGIN · BONE (FBX FORGE)
 * O Arquiteto do Vazio · Geração Procedural por Semente (Perlin FBM + Câmaras Góticas + Bordas do Ato)
 *
 * Responsabilidade:
 * Migra a matemática procedural pesada (Perlin Noise 2D, Veias Abissais e Salas Modulares de Masmorra)
 * do cliente de jogo para um Plugin de Autoria dentro do BONE.
 * Gera um mapa 24x24 (terrainGrid + nodes) pronto para ambientação manual na viewport 3D
 * e posterior consagração via "✨ Consagrar Cápsula".
 */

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
    descricao: 'Ergue paredes góticas, cantos 90°, pilares e portais cercando as câmaras; recorta o exterior como abismo Void.'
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
    nome: '🧱 Cripta Modular dos Ossos (Câmara + Antecâmara + Santuário)',
    defaultBorder: 'clausura_dungeon',
    baseTerrain: 'butcher_stone'
  },
  dungeon_slaughter: {
    id: 'dungeon_slaughter',
    projectId: 'dungeon',
    nome: '🩸 Abatedouro de Sangue (Ala de Evisceração & Jaulas)',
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
  }
};

export class ProceduralActGenerator {
  /**
   * Gera um pacote completo de Mapa Persistente (3.1.0-persistent-map) a partir de uma semente e regras de borda.
   * @param {Object} options { seed, archetypeId, borderMode, density, projectDesc, sceneDesc, catalog }
   */
  static generateMapData(options = {}) {
    const gridSize = 24;
    const TILE_SIZE = 4.0;
    const seed = Number(options.seed) || Math.floor(100000 + Math.random() * 899999);
    const archetypeId = options.archetypeId || (options.projectDesc?.id === 'dungeon' ? 'dungeon_crypt' : 'necro_dark_forest');
    const archetype = ACT_ARCHETYPES[archetypeId] || ACT_ARCHETYPES.necro_dark_forest;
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

    const placements = []; // { col, row, modelId, gridObjectId, rotY, footprint, category, subpack, path }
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
      const rotRad = Number(((rotDeg * Math.PI) / 180).toFixed(4));
      placements.push({
        col: gx,
        row: gy,
        modelId,
        gridObjectId: gridObjectId || modelId,
        rotY: rotRad,
        footprint: fp
      });
      terrainGrid[gx][gy].objeto = gridObjectId || modelId;
      return true;
    };

    // 2. GERAÇÃO POR ARQUÉTIPO + DEFINIÇÃO DE BORDAS
    if (archetypeId === 'dungeon_crypt' || archetypeId === 'dungeon_slaughter') {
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
    const nodes = placements.map((p, idx) => {
      const catalogItem = catalog?.items?.find(
        i => (i.modelId || '').toLowerCase() === p.modelId.toLowerCase() ||
             (i.name || '').replace(/\.[^/.]+$/, '').toLowerCase() === p.modelId.toLowerCase()
      );
      const fileName = catalogItem?.name || `${p.modelId}.glb`;
      const defaultPack = p.modelId.startsWith('talho_')
        ? `../town-builder/assets/packs/ato2_talho/interiores/${fileName}`
        : `../town-builder/assets/packs/ato1_floresta/natureza/${fileName}`;

      const px = Number(((p.col - 11.5) * TILE_SIZE).toFixed(3));
      const pz = Number(((p.row - 11.5) * TILE_SIZE).toFixed(3));

      return {
        instanceId: `${p.modelId}_${idx}`,
        modelId: catalogItem?.modelId || p.modelId,
        gridObjectId: p.gridObjectId || p.modelId,
        name: fileName,
        path: catalogItem?.path || defaultPack,
        format: catalogItem?.format || 'glb',
        category: catalogItem?.category || (p.modelId.startsWith('arvore_') ? 'NATUREZA' : 'INFRA'),
        subpack: catalogItem?.subpack || (p.modelId.startsWith('arvore_') ? 'NATUREZA' : 'INFRA'),
        footprint: catalogItem?.footprint || p.footprint || '1x1',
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
        density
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
   * Constrói Estrato de Masmorra Gótica com Borda de Clausura (Paredes + Cantos + Pilares + Portais) e Exterior em Void
   */
  static _buildDungeonStratum({ gridSize, noise, archetypeId, borderMode, density, terrainGrid, placePiece }) {
    // Define retângulo da câmara principal com leve variação por semente
    const minX = 4;
    const maxX = 19;
    const minY = 4;
    const maxY = 19;

    // 1. Aplica recorte de borda no terreno (tudo fora da câmara vira 'void' se clausura_dungeon ou costa_abissal)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const insideChamber = x >= minX && x <= maxX && y >= minY && y <= maxY;
        if (!insideChamber && (borderMode === 'clausura_dungeon' || borderMode === 'costa_abissal')) {
          terrainGrid[x][y].terreno = 'void';
        } else {
          terrainGrid[x][y].terreno = 'butcher_stone';
        }
      }
    }

    // 2. Se Clausura Gótica, ergue o perímetro arquitetônico completo (Cantos, Paredes, Pilares e Portais)
    if (borderMode === 'clausura_dungeon' || borderMode === 'cinturao_florestal') {
      // 4 Cantos 90°
      placePiece(minX, minY, 'talho_int_parede_canto_1x1', 0, '1x1');
      placePiece(maxX, minY, 'talho_int_parede_canto_1x1', 90, '1x1');
      placePiece(maxX, maxY, 'talho_int_parede_canto_1x1', 180, '1x1');
      placePiece(minX, maxY, 'talho_int_parede_canto_1x1', 270, '1x1');

      const midX = Math.floor((minX + maxX) / 2);
      const midY = Math.floor((minY + maxY) / 2);

      // Paredes Norte (y = minY) e Sul (y = maxY)
      for (let x = minX + 1; x < maxX; x++) {
        if (x === midX) {
          placePiece(x, minY, 'talho_int_portal_arqueado_1x1', 0, '1x1');
          placePiece(x, maxY, 'talho_int_portas_duplas_madeira_ferro', 180, '1x1');
        } else if ((x - minX) % 4 === 0) {
          placePiece(x, minY, 'talho_int_pilar_gotico_1x1', 0, '1x1');
          placePiece(x, maxY, 'talho_int_pilar_gotico_1x1', 0, '1x1');
        } else {
          const nRuina = noise.noise2D(x * 0.35, minY * 0.35);
          const wallId = nRuina > 0.78 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
          placePiece(x, minY, wallId, 0, '1x1');
          placePiece(x, maxY, wallId, 180, '1x1');
        }
      }

      // Paredes Oeste (x = minX) e Leste (x = maxX)
      for (let y = minY + 1; y < maxY; y++) {
        if (y === midY) {
          placePiece(minX, y, 'talho_int_portal_arqueado_1x1', 90, '1x1');
          placePiece(maxX, y, 'talho_int_portal_arqueado_1x1', 270, '1x1');
        } else if ((y - minY) % 4 === 0) {
          placePiece(minX, y, 'talho_int_pilar_gotico_1x1', 0, '1x1');
          placePiece(maxX, y, 'talho_int_pilar_gotico_1x1', 0, '1x1');
        } else {
          const nRuina = noise.noise2D(minX * 0.35, y * 0.35);
          const wallId = nRuina > 0.78 ? 'talho_int_parede_ruina_vazio_1x1' : 'talho_int_parede_reta_1x1';
          placePiece(minX, y, wallId, 90, '1x1');
          placePiece(maxX, y, wallId, 270, '1x1');
        }
      }
    }

    // 3. Núcleo Ritualístico Central (Torus 4x4) e Colunata Interna
    placePiece(10, 10, 'talho_int_piso_ritual_torus_4x4', 0, '4x4');
    placePiece(7, 7, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    placePiece(16, 7, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    placePiece(7, 16, 'talho_int_pilar_gotico_1x1', 0, '1x1');
    placePiece(16, 16, 'talho_int_pilar_gotico_1x1', 0, '1x1');

    // Guardiões e Dispositivos Viscerais
    placePiece(11, 5, 'talho_prop_estatua_guardiao_relevo_2x2', 0, '2x2');
    if (archetypeId === 'dungeon_slaughter') {
      placePiece(6, 9, 'talho_disp_pedestal_evisceracao_1x1', 0, '1x1');
      placePiece(17, 9, 'talho_disp_pedestal_evisceracao_1x1', 180, '1x1');
      placePiece(6, 14, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
      placePiece(16, 14, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
    } else {
      placePiece(6, 10, 'talho_disp_pedestal_evisceracao_1x1', 90, '1x1');
      placePiece(17, 10, 'talho_disp_gaiola_vertical_humana_1x1', 270, '1x1');
      placePiece(8, 15, 'talho_disp_gaiola_suspensa_2x2', 0, '2x2');
    }

    // 4. Semeadura Perlin de Mobiliário Gótico (Grimórios, Barris de Sangue, Caixotes de Ossos, Candelabros)
    const propThreshold = density === 'dense' ? 0.56 : (density === 'sparse' ? 0.74 : 0.65);
    const propsPool = [
      'talho_prop_estante_grimoires_1x1',
      'talho_prop_barril_sangue_1x1',
      'talho_prop_caixote_ossos_1x1',
      'talho_prop_candelabro_gotico_teto',
      'talho_disp_gaiola_vertical_humana_1x1'
    ];

    for (let x = minX + 1; x <= maxX - 1; x++) {
      for (let y = minY + 1; y <= maxY - 1; y++) {
        // Mantém corredores centrais livres (x=11..12 ou y=11..12)
        if (x === 11 || x === 12 || y === 11 || y === 12) continue;
        const nVal = noise.fbm2D(x * 0.28, y * 0.28, 2, 2.0, 0.5);
        if (nVal > propThreshold) {
          const pickIdx = Math.floor((noise.noise2D(x * 1.7, y * 1.7) * 100)) % propsPool.length;
          const rot = (Math.floor(noise.noise2D(y * 1.3, x * 1.3) * 4) % 4) * 90;
          placePiece(x, y, propsPool[pickIdx], rot, '1x1');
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

    // 3. Estruturas Canônicas Centrais
    placePiece(11, 11, 'santuario_necro_estatuas', 0, '2x2', 'poi_nucleo_senhorial_era1_nv1');
    placePiece(8, 11, 'cabana_pioneira_floresta', 0, '2x2', 'cottage');
    placePiece(14, 11, 'torre_vigia_floresta', 0, '2x2', 'worship_totem');
    placePiece(11, 8, 'casa_enxaimel_floresta', 0, '2x2', 'sawmill');
    placePiece(11, 14, 'celeiro_madeira_floresta', 0, '2x2', 'stockpile');
    placePiece(3, 3, 'lapide_pedra_musgo_01', 0, '1x1', 'poi_esquife_transicao_ato2');

    // 4. Bordas de Contenção Física (Cinturão Florestal, Clausura ou Falésia Abissal)
    const treeModels = [
      'arvore_morta_sem_folhas',
      'arvore_carvalho_sombrio_01',
      'arvore_carvalho_sombrio_02',
      'arvore_pinheiro_torto_01',
      'arvore_pinheiro_torto_02'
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
          const borderModel = (x + y) % 3 === 0 ? 'rocha_musgo_floresta_01' : treeModels[(x * 7 + y * 13) % treeModels.length];
          placePiece(x, y, borderModel, ((x + y) % 4) * 90, '1x1', borderModel === 'rocha_musgo_floresta_01' ? 'rocks_deco' : 'tree');
        } else if (borderMode === 'costa_abissal' && isNearVoid && Math.hypot(x - 3, y - 3) > 2.2) {
          if ((x * 11 + y * 17) % 3 !== 0) {
            const cliffModel = (x + y) % 2 === 0 ? 'rocha_musgo_floresta_01' : 'arvore_morta_sem_folhas';
            placePiece(x, y, cliffModel, ((x * 3 + y) % 4) * 90, '1x1', cliffModel === 'rocha_musgo_floresta_01' ? 'rocks_deco' : 'tree');
          }
        } else if (borderMode === 'clausura_dungeon' && isOuterRing && (x === 1 || x === gridSize - 2 || y === 1 || y === gridSize - 2)) {
          placePiece(x, y, 'cerca_ferro_gotica_1x1', x === 1 || x === gridSize - 2 ? 90 : 0, '1x1', 'fence');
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
          placePiece(x, y, chosenTree, rot, '1x1', 'tree');
        } else if (nBosque > forestThreshold - 0.07 && (x * 19 + y * 37) % 5 === 0) {
          placePiece(x, y, 'rocha_musgo_floresta_01', 0, '1x1', 'rocks_deco');
        }
      }
    }
  }
}
