/**
 * DUNGEON BUILDER TOOL · O ARQUITETO DO VAZIO
 * Pipeline Soberano de Construção e Engenharia de Masmorras Modulares (Ato II).
 * Garante alinhamento euclidiano perfeito de paredes, cantos côncavos em 90°,
 * portais perimétricos, pisos táteis de cantaria e exportação/importação de Blueprints.
 */

export const DUNGEON_PIECES = {
  WALL_STRAIGHT: 'talho_int_parede_reta_1x1',
  WALL_CORNER: 'talho_int_parede_canto_1x1',
  WALL_BREACH: 'talho_int_parede_ruina_vazio_1x1',
  WALL_PILLAR: 'talho_int_pilar_gotico_1x1',
  PORTAL_ARCH: 'talho_int_portal_arqueado_1x1',
  DOORS_DOUBLE: 'talho_int_portas_duplas_madeira_ferro',
  DEVICE_ALTAR: 'talho_disp_pedestal_evisceracao_1x1',
  DEVICE_CAGE_HANGING: 'talho_disp_gaiola_suspensa_2x2',
  DEVICE_CAGE_HUMAN: 'talho_disp_gaiola_vertical_humana_1x1',
  PROP_CHANDELIER: 'talho_prop_candelabro_gotico_teto',
  PROP_STATUE_GUARDIAN: 'talho_prop_estatua_guardiao_relevo_2x2',
  PROP_GRIMOIRES: 'talho_prop_estante_grimoires_1x1',
  PROP_BARREL_BLOOD: 'talho_prop_barril_sangue_1x1',
  PROP_CRATE_BONES: 'talho_prop_caixote_ossos_1x1'
};

export const DUNGEON_ROTATIONS = {
  // Paredes retas (alinhadas aos eixos do motor)
  WALL_NORTH: 90,
  WALL_SOUTH: 270,
  WALL_WEST: 0,
  WALL_EAST: 180,
  // Cantos voltados rigorosamente para o interior do recinto
  CORNER_NW: 90,
  CORNER_NE: 0,
  CORNER_SE: 270,
  CORNER_SW: 180
};

export class DungeonBuilderToolClass {
  /**
   * Preenche uma região com pavimento de masmorra
   */
  fillFloor(grid, x1, y1, width, height, floorType = 'dungeon_stone') {
    const x2 = Math.min(grid.length - 1, x1 + width - 1);
    const y2 = Math.min((grid[0] ? grid[0].length : 24) - 1, y1 + height - 1);

    for (let x = Math.max(0, x1); x <= x2; x++) {
      for (let y = Math.max(0, y1); y <= y2; y++) {
        if (grid[x] && grid[x][y]) {
          grid[x][y].terreno = floorType;
        }
      }
    }
  }

  /**
   * Constrói um recinto/sala fechado com perímetro de alvenaria e cantos automáticos
   */
  buildRoom(grid, config) {
    const {
      x,
      y,
      width,
      height,
      floorType = 'dungeon_stone',
      doors = [], // Array de { x, y, side: 'N'|'S'|'W'|'E' }
      breaches = [], // Array de { x, y }
      pillars = [] // Array de { x, y }
    } = config;

    const xEnd = x + width - 1;
    const yEnd = y + height - 1;

    // 1. Pavimenta o piso interno e perimetral
    this.fillFloor(grid, x, y, width, height, floorType);

    // 2. Paredes Norte e Sul
    for (let curX = x + 1; curX < xEnd; curX++) {
      // Norte
      if (!doors.some(d => d.x === curX && d.y === y)) {
        const isBreach = breaches.some(b => b.x === curX && b.y === y);
        grid[curX][y].objeto = isBreach ? DUNGEON_PIECES.WALL_BREACH : DUNGEON_PIECES.WALL_STRAIGHT;
        grid[curX][y].rotacao = DUNGEON_ROTATIONS.WALL_NORTH;
      }
      // Sul
      if (!doors.some(d => d.x === curX && d.y === yEnd)) {
        const isBreach = breaches.some(b => b.x === curX && b.y === yEnd);
        grid[curX][yEnd].objeto = isBreach ? DUNGEON_PIECES.WALL_BREACH : DUNGEON_PIECES.WALL_STRAIGHT;
        grid[curX][yEnd].rotacao = DUNGEON_ROTATIONS.WALL_SOUTH;
      }
    }

    // 3. Paredes Oeste e Leste
    for (let curY = y + 1; curY < yEnd; curY++) {
      // Oeste
      if (!doors.some(d => d.x === x && d.y === curY)) {
        const isBreach = breaches.some(b => b.x === x && b.y === curY);
        grid[x][curY].objeto = isBreach ? DUNGEON_PIECES.WALL_BREACH : DUNGEON_PIECES.WALL_STRAIGHT;
        grid[x][curY].rotacao = DUNGEON_ROTATIONS.WALL_WEST;
      }
      // Leste
      if (!doors.some(d => d.x === xEnd && d.y === curY)) {
        const isBreach = breaches.some(b => b.x === xEnd && b.y === curY);
        grid[xEnd][curY].objeto = isBreach ? DUNGEON_PIECES.WALL_BREACH : DUNGEON_PIECES.WALL_STRAIGHT;
        grid[xEnd][curY].rotacao = DUNGEON_ROTATIONS.WALL_EAST;
      }
    }

    // 4. Cantos Côncavos (Quinas voltadas para dentro)
    grid[x][y].objeto = DUNGEON_PIECES.WALL_CORNER;
    grid[x][y].rotacao = DUNGEON_ROTATIONS.CORNER_NW;

    grid[xEnd][y].objeto = DUNGEON_PIECES.WALL_CORNER;
    grid[xEnd][y].rotacao = DUNGEON_ROTATIONS.CORNER_NE;

    grid[xEnd][yEnd].objeto = DUNGEON_PIECES.WALL_CORNER;
    grid[xEnd][yEnd].rotacao = DUNGEON_ROTATIONS.CORNER_SE;

    grid[x][yEnd].objeto = DUNGEON_PIECES.WALL_CORNER;
    grid[x][yEnd].rotacao = DUNGEON_ROTATIONS.CORNER_SW;

    // 5. Portais Arqueados de Entrada/Saída
    for (const door of doors) {
      if (grid[door.x] && grid[door.x][door.y]) {
        grid[door.x][door.y].objeto = DUNGEON_PIECES.PORTAL_ARCH;
        let rot = DUNGEON_ROTATIONS.WALL_SOUTH;
        if (door.side === 'N') rot = DUNGEON_ROTATIONS.WALL_NORTH;
        if (door.side === 'W') rot = DUNGEON_ROTATIONS.WALL_WEST;
        if (door.side === 'E') rot = DUNGEON_ROTATIONS.WALL_EAST;
        grid[door.x][door.y].rotacao = rot;
      }
    }

    // 6. Pilares Estruturais da Abóbada
    for (const p of pillars) {
      if (grid[p.x] && grid[p.x][p.y] && !grid[p.x][p.y].objeto) {
        grid[p.x][p.y].objeto = DUNGEON_PIECES.WALL_PILLAR;
        grid[p.x][p.y].rotacao = 0;
      }
    }
  }

  /**
   * Constrói um corredor pavimentado entre duas salas
   */
  buildCorridor(grid, config) {
    const { x1, y1, x2, y2, floorType = 'dungeon_stone', walled = true } = config;
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        if (grid[x] && grid[x][y]) {
          grid[x][y].terreno = floorType;
          if (grid[x][y].objeto === DUNGEON_PIECES.WALL_STRAIGHT) {
            // Abre passagem no corredor
            grid[x][y].objeto = null;
          }
        }
      }
    }

    // Muros laterais de corredor se solicitados
    if (walled) {
      if (maxX - minX > maxY - minY) {
        // Corredor horizontal
        for (let x = minX; x <= maxX; x++) {
          if (minY - 1 >= 0 && !grid[x][minY - 1].objeto) {
            grid[x][minY - 1].objeto = DUNGEON_PIECES.WALL_STRAIGHT;
            grid[x][minY - 1].rotacao = DUNGEON_ROTATIONS.WALL_NORTH;
          }
          if (maxY + 1 < grid[0].length && !grid[x][maxY + 1].objeto) {
            grid[x][maxY + 1].objeto = DUNGEON_PIECES.WALL_STRAIGHT;
            grid[x][maxY + 1].rotacao = DUNGEON_ROTATIONS.WALL_SOUTH;
          }
        }
      } else {
        // Corredor vertical
        for (let y = minY; y <= maxY; y++) {
          if (minX - 1 >= 0 && !grid[minX - 1][y].objeto) {
            grid[minX - 1][y].objeto = DUNGEON_PIECES.WALL_STRAIGHT;
            grid[minX - 1][y].rotacao = DUNGEON_ROTATIONS.WALL_WEST;
          }
          if (maxX + 1 < grid.length && !grid[maxX + 1][y].objeto) {
            grid[maxX + 1][y].objeto = DUNGEON_PIECES.WALL_STRAIGHT;
            grid[maxX + 1][y].rotacao = DUNGEON_ROTATIONS.WALL_EAST;
          }
        }
      }
    }
  }

  /**
   * Forja o Grande Complexo da Masmorra & Laboratório do Talho (Ato II)
   * 4 Setores Funcionais Interligados:
   * 1. Laboratório de Evisceração Central
   * 2. Santuário & Códices do Guardião (Norte)
   * 3. Ala Alquímica e Cárcere de Corpos (Oeste)
   * 4. Entreposto de Despojos e Sangue (Leste)
   * 5. Portal Monumental de Entrada (Sul)
   */
  generateGrandDungeon(grid, gridSize = 24) {
    // 0. Base total da cripta: Lajes pesadas de masmorra em 100% da área
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y] = {
          terreno: 'dungeon_stone',
          objeto: null,
          elevacao: 0,
          rotacao: 0,
          nivel: 1
        };
      }
    }

    // ─────────────────────────────────────────────────────────────
    // SETOR 1: SALÃO CENTRAL DE TALHO E EVISCERAÇÃO (x: 5..18, y: 7..18)
    // ─────────────────────────────────────────────────────────────
    this.buildRoom(grid, {
      x: 5,
      y: 7,
      width: 14,
      height: 12,
      floorType: 'dungeon_stone',
      doors: [
        { x: 11, y: 7, side: 'N' },  // Para o Santuário Norte (Arco Duplo)
        { x: 12, y: 7, side: 'N' },
        { x: 5, y: 12, side: 'W' },  // Para o Laboratório Oeste
        { x: 18, y: 12, side: 'E' }, // Para o Depósito Leste
        { x: 11, y: 18, side: 'S' }, // Para o Corredor Sul (Arco Duplo)
        { x: 12, y: 18, side: 'S' }
      ],
      pillars: [
        { x: 8, y: 10 },
        { x: 15, y: 10 },
        { x: 8, y: 15 },
        { x: 15, y: 15 }
      ]
    });

    // Pavimento Rúnico Central (4x4 em torno do altar)
    this.fillFloor(grid, 10, 11, 4, 4, 'dungeon_ritual');

    // Mobília e Dispositivos Centrais
    grid[11][12].objeto = DUNGEON_PIECES.DEVICE_ALTAR;
    grid[11][12].rotacao = 0;

    grid[12][12].objeto = DUNGEON_PIECES.DEVICE_CAGE_HANGING;
    grid[12][12].rotacao = 0;

    grid[11][13].objeto = DUNGEON_PIECES.PROP_CHANDELIER;
    grid[11][13].rotacao = 0;

    // ─────────────────────────────────────────────────────────────
    // SETOR 2: SANTUÁRIO DO MONÓLITO & ARQUIVOS ANCESTRAIS (Norte - x: 8..15, y: 1..6)
    // ─────────────────────────────────────────────────────────────
    this.buildRoom(grid, {
      x: 8,
      y: 1,
      width: 8,
      height: 7,
      floorType: 'dungeon_ritual',
      doors: [
        { x: 11, y: 7, side: 'S' },
        { x: 12, y: 7, side: 'S' }
      ],
      breaches: [
        { x: 10, y: 1 } // Infiltração do Vazio no teto/parede norte
      ]
    });

    // Monólito Guardião Gigante no nicho do santuário
    grid[11][3].objeto = DUNGEON_PIECES.PROP_STATUE_GUARDIAN;
    grid[11][3].rotacao = 0;

    // Candelabro Sagrado
    grid[12][4].objeto = DUNGEON_PIECES.PROP_CHANDELIER;

    // ─────────────────────────────────────────────────────────────
    // SETOR 3: LABORATÓRIO ALQUÍMICO & CARCERAGEM (Oeste - x: 1..4, y: 9..15)
    // ─────────────────────────────────────────────────────────────
    this.buildRoom(grid, {
      x: 1,
      y: 9,
      width: 5,
      height: 7,
      floorType: 'dungeon_stone',
      doors: [
        { x: 5, y: 12, side: 'E' }
      ]
    });

    // Cárceres de isolamento e códices
    grid[2][10].objeto = DUNGEON_PIECES.DEVICE_CAGE_HUMAN;
    grid[2][14].objeto = DUNGEON_PIECES.DEVICE_CAGE_HUMAN;
    grid[2][12].objeto = DUNGEON_PIECES.PROP_GRIMOIRES;
    grid[2][12].rotacao = 90;

    // ─────────────────────────────────────────────────────────────
    // SETOR 4: ENTREPOSTO DE DESPOJOS, SANGUE E OSSOS (Leste - x: 18..22, y: 9..15)
    // ─────────────────────────────────────────────────────────────
    this.buildRoom(grid, {
      x: 18,
      y: 9,
      width: 5,
      height: 7,
      floorType: 'dungeon_stone',
      doors: [
        { x: 18, y: 12, side: 'W' }
      ]
    });

    // Depósito de barris e caixotes
    grid[20][10].objeto = DUNGEON_PIECES.PROP_BARREL_BLOOD;
    grid[21][10].objeto = DUNGEON_PIECES.PROP_BARREL_BLOOD;
    grid[20][11].objeto = DUNGEON_PIECES.PROP_BARREL_BLOOD;
    grid[20][13].objeto = DUNGEON_PIECES.PROP_CRATE_BONES;
    grid[21][13].objeto = DUNGEON_PIECES.PROP_CRATE_BONES;

    // ─────────────────────────────────────────────────────────────
    // SETOR 5: CORREDOR E PORTAL MONUMENTAL DE ACESSO AO SUL (x: 10..13, y: 18..22)
    // ─────────────────────────────────────────────────────────────
    this.fillFloor(grid, 10, 18, 4, 5, 'dungeon_stone');

    // Muros laterais do corredor de entrada
    for (let cy = 19; cy <= 21; cy++) {
      grid[10][cy].objeto = DUNGEON_PIECES.WALL_STRAIGHT;
      grid[10][cy].rotacao = DUNGEON_ROTATIONS.WALL_WEST;
      grid[13][cy].objeto = DUNGEON_PIECES.WALL_STRAIGHT;
      grid[13][cy].rotacao = DUNGEON_ROTATIONS.WALL_EAST;
    }

    // Portal Monumental no término da entrada (Arco Duplo Flanqueado por Pilares)
    grid[10][22].objeto = DUNGEON_PIECES.WALL_PILLAR;
    grid[10][22].rotacao = 0;

    grid[11][22].objeto = DUNGEON_PIECES.PORTAL_ARCH;
    grid[11][22].rotacao = DUNGEON_ROTATIONS.WALL_SOUTH;

    grid[12][22].objeto = DUNGEON_PIECES.PORTAL_ARCH;
    grid[12][22].rotacao = DUNGEON_ROTATIONS.WALL_SOUTH;

    grid[13][22].objeto = DUNGEON_PIECES.WALL_PILLAR;
    grid[13][22].rotacao = 0;
  }

  /**
   * Serializa a grade atual em um Blueprint JSON estruturado
   */
  exportBlueprint(grid, id = 'mapa_laboratorio_talho_expansao') {
    const blueprint = {
      id,
      nome: 'Grande Laboratório e Complexo de Masmorras do Talho',
      bioma: 'ato_2_talho_interiores',
      versao: '2.0.0-laboratorio-masmorra',
      grid_dimensao: grid.length,
      pecas: []
    };

    for (let x = 0; x < grid.length; x++) {
      for (let y = 0; y < grid[x].length; y++) {
        const cell = grid[x][y];
        if (cell && (cell.objeto || cell.terreno)) {
          blueprint.pecas.push({
            x,
            y,
            terreno: cell.terreno,
            objeto: cell.objeto || null,
            rotacao: cell.rotacao || 0,
            nivel: cell.nivel || 1
          });
        }
      }
    }
    return blueprint;
  }

  /**
   * Desserializa um Blueprint JSON estruturado de volta para a grade
   */
  importBlueprint(blueprint, grid) {
    if (!blueprint || !Array.isArray(blueprint.pecas)) return false;
    for (const item of blueprint.pecas) {
      const { x, y, terreno, objeto, rotacao, nivel } = item;
      if (grid[x] && grid[x][y]) {
        if (terreno) grid[x][y].terreno = terreno;
        grid[x][y].objeto = objeto || null;
        grid[x][y].rotacao = typeof rotacao === 'number' ? rotacao : 0;
        if (typeof nivel === 'number') grid[x][y].nivel = nivel;
      }
    }
    return true;
  }

  /**
   * Limpa a grade completa para um piso padrão de masmorra ou abismo
   */
  clearGrid(grid, floorType = 'dungeon_stone') {
    for (let x = 0; x < grid.length; x++) {
      for (let y = 0; y < grid[x].length; y++) {
        if (grid[x] && grid[x][y]) {
          grid[x][y].terreno = floorType;
          grid[x][y].objeto = null;
          grid[x][y].rotacao = 0;
          grid[x][y].nivel = 1;
        }
      }
    }
  }
}

export const DungeonBuilderTool = new DungeonBuilderToolClass();
