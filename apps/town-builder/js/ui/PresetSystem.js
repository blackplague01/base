/**
 * VOID_OS PresetSystem
 * Presets Canônicos dos 5 Atos do Reino mapeados a partir do BiomeManifest.js.
 */

import { PerlinNoiseClass } from "../engine/PerlinNoise.js";
import { AbyssalVeinsGenerator } from "../engine/AbyssalVeinsGenerator.js";
import { DungeonBuilderTool } from "../engine/DungeonBuilderTool.js";

export const PRESET_IDS = {
  CLEAR: "clear",
  DARK_FOREST: "dark_forest",
  BUTCHER_DISTRICT: "butcher_district",
  TALHO_DUNGEON: "talho_dungeon",
  SWAMP_PEST: "swamp_pest",
  WASTELAND_DEAD: "wasteland_dead",
  LIVING_VILLAGE: "living_village"
};

/**
 * Aplica um Mapa Persistente (3.1.0-persistent-map do FBX Forge / MapSerializer) diretamente à grade 24x24 do jogo.
 */
export function aplicarMapaPersistenteNoGrid(mapData, grid, gridSize = 24) {
  if (!mapData || !Array.isArray(mapData.nodes)) return false;

  // 1. Restaura o terreno base a partir de terrainGrid (se disponível) ou preserva o solo existente
  const hasTerrainGrid = Array.isArray(mapData.terrainGrid) && mapData.terrainGrid.length > 0;
  for (let x = 0; x < gridSize; x++) {
    if (!grid[x]) grid[x] = [];
    for (let y = 0; y < gridSize; y++) {
      const savedCell = hasTerrainGrid ? mapData.terrainGrid[x]?.[y] : null;
      grid[x][y] = {
        terreno: savedCell?.terreno || grid[x][y]?.terreno || "dark_grass",
        objeto: null,
        elevacao: savedCell?.elevacao ?? grid[x][y]?.elevacao ?? 0,
        faseAnim: grid[x][y]?.faseAnim ?? (Math.random() * Math.PI * 2),
        nivel: 1,
        bloqueado: false,
        ancora: null
      };
    }
  }

  // 2. Posiciona todos os nós/bones serializados na grade 24x24 respeitando seus footprints
  for (const node of mapData.nodes) {
    let gx = node.gridCoords?.col;
    let gy = node.gridCoords?.row;
    if (typeof gx !== "number" || typeof gy !== "number") {
      const px = node.transform?.position?.[0] ?? 0;
      const pz = node.transform?.position?.[2] ?? 0;
      gx = Math.round((px + 46.0) / 4.0);
      gy = Math.round((pz + 46.0) / 4.0);
    }
    if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) continue;

    const objId = node.gridObjectId || node.modelId || (node.name ? node.name.replace(/\.[^/.]+$/, "") : null);
    if (!objId) continue;

    if (grid[gx][gy].terreno === "void") {
      grid[gx][gy].terreno = "dark_grass";
    }

    grid[gx][gy].objeto = objId;
    grid[gx][gy].bloqueado = false;
    grid[gx][gy].ancora = null;
    if (node.transform?.rotation) {
      grid[gx][gy].rotacaoY = node.transform.rotation[1] || 0;
    }

    const fpRaw = String(node.footprint || "1x1").toLowerCase().replace(/×/g, "x");
    const [fpW, fpH] = fpRaw.split("x").map(n => parseInt(n, 10) || 1);
    if (fpW > 1 || fpH > 1) {
      for (let dx = 0; dx < fpW; dx++) {
        for (let dy = 0; dy < fpH; dy++) {
          if (dx === 0 && dy === 0) continue;
          const nx = gx + dx;
          const ny = gy + dy;
          if (nx < gridSize && ny < gridSize) {
            if (grid[nx][ny].terreno === "void") {
              grid[nx][ny].terreno = grid[gx][gy].terreno || "dark_grass";
            }
            if (!grid[nx][ny].objeto) {
              grid[nx][ny].bloqueado = true;
              grid[nx][ny].ancora = { x: gx, y: gy };
            }
          }
        }
      }
    }
  }

  return true;
}

/**
 * Aplica um preset procedural/canônico à grade do reino
 */
export function aplicarPreset(nome, grid, gridSize = 24, callbacks = {}) {
  const {
    salvarHistorico,
    dispararSussurro,
    dispararSussurroAleatorio,
    onModoNoiteChange
  } = callbacks;

  // Limpar a grade com solo base padrão
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      grid[x][y] = {
        terreno: "dark_grass",
        objeto: null,
        elevacao: 0,
        faseAnim: Math.random() * Math.PI * 2,
        nivel: 1
      };
    }
  }

  if (nome === "clear") {
    if (salvarHistorico) salvarHistorico();
    if (dispararSussurro) dispararSussurro("O plano foi purificado. O Vazio aguarda novas fundações.");
    return;
  }

  if (nome === "dark_forest") {
    // 0. Caminho Rápido Soberano: se já existe Mapa Persistente completo (terrainGrid + nodes) consagrado pelo BONE, hidrata direto sem rodar Perlin!
    try {
      if (typeof localStorage !== "undefined") {
        const cachedMap = localStorage.getItem("fbx_forge_map_necro_ato_1_floresta");
        if (cachedMap) {
          const parsedMap = JSON.parse(cachedMap);
          if (parsedMap && Array.isArray(parsedMap.nodes) && parsedMap.nodes.length > 0 && Array.isArray(parsedMap.terrainGrid)) {
            aplicarMapaPersistenteNoGrid(parsedMap, grid, gridSize);
            if (salvarHistorico) salvarHistorico();
            return;
          }
        }
      }
    } catch (e) {}

    // ATO I: FLORESTA NEGRA (Fallback Determinístico Canônico: 420666)
    const seed = 420666;
    const noiseGen = new PerlinNoiseClass(seed);

    // 1. Geração de Bioma de Solo, Recorte Abissal Orgânico e Micro-elevação Contínua via FBM
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        // Distância ao centro do reino [11.5, 11.5]
        const distCentro = Math.hypot(x - 11.5, y - 11.5);

        // Modulação orgânica do contorno do abismo via Ruído Perlin (quebra a silhueta geométrica rígida)
        const nBorda = noiseGen.fbm2D(x * 0.16 + 23.7, y * 0.16 + 61.3, 2, 2.0, 0.5);
        const raioLimite = 11.6 + (nBorda - 0.5) * 3.6;

        // Promontório sagrado do Esquife de Transição em [3][3] (garante solo firme até a borda)
        const distEsquife = Math.hypot(x - 3, y - 3);
        const ehPromontorioEsquife = distEsquife <= 2.2;

        // Células nos extremos que ultrapassam a costa orgânica caem no Vazio abissal (sem malha 3D)
        if (distCentro > raioLimite && !ehPromontorioEsquife && Math.hypot(x - 11, y - 11) > 6.5) {
          grid[x][y].terreno = "void";
          grid[x][y].objeto = null;
          grid[x][y].elevacao = 0;
          continue;
        }

        // Escala 0.13 para criar clareiras orgânicas e depressões de terra úmida
        const nTerreno = noiseGen.fbm2D(x * 0.13, y * 0.13, 3, 2.0, 0.5);

        // Depressões orgânicas viram terra batida/lamaçal, elevações viram relva escura
        if (nTerreno < 0.36) {
          grid[x][y].terreno = "dirt";
          grid[x][y].elevacao = 0;
        } else {
          grid[x][y].terreno = "dark_grass";
          // Micro-elevação sutil de 0.0 a 0.5 para dar volume ao terreno 3D
          grid[x][y].elevacao = Number((Math.max(0, nTerreno - 0.36) * 0.45).toFixed(2));
        }
      }
    }

    // 2. Clareira de Civilização & Veias Abissais Orgânicas unindo o Núcleo Central [11,11]
    // à Cabana [9,11], ao Totem [13,11] e ao Esquife de Transição [3,3]
    if (AbyssalVeinsGenerator) {
      AbyssalVeinsGenerator.carvePresetVeins(grid, "dark_forest");
    }
    grid[11][11].terreno = "cobblestone";
    grid[11][11].elevacao = 0;
    grid[10][11].terreno = "cobblestone";
    grid[10][11].elevacao = 0;
    grid[9][11].terreno = "cobblestone";
    grid[9][11].elevacao = 0;

    // Núcleo Central Senhorial (onde os servos depositam a madeira inicial)
    grid[11][11].objeto = "poi_nucleo_senhorial_era1_nv1"; // +2 Pop

    // Apenas UMA Cabana pioneira inicial (Soberana em Pegada 2×2: Âncora [8, 11] + Bloqueados [9,11], [8,12], [9,12])
    grid[8][11].objeto = "cabana_pioneira_floresta"; // +1 Pop (Âncora 2x2)
    grid[8][11].bloqueado = false;
    grid[9][11].objeto = null;
    grid[9][11].bloqueado = true;
    grid[9][11].ancora = { x: 8, y: 11 };
    grid[8][12].objeto = null;
    grid[8][12].bloqueado = true;
    grid[8][12].ancora = { x: 8, y: 11 };
    grid[9][12].objeto = null;
    grid[9][12].bloqueado = true;
    grid[9][12].ancora = { x: 8, y: 11 };

    // Itens Canônicos da Colônia Inicial do Ato I (Sincronia Estrita com o FBX Forge)
    grid[9][10].objeto = "piso_tabuas_floresta";           // Passadiço de tábuas
    grid[11][9].objeto = "post_lantern";                   // Poste com Lampião de Óleo (ilumina a noite)
    grid[7][11].objeto = "post_lantern";                   // Poste com Lampião de Óleo
    grid[9][13].objeto = "fence_gate";                     // Portão rústico de entrada
    grid[8][13].objeto = "fence_gate";                     // Portão rústico
    grid[10][13].objeto = "fence_gate";                    // Portão rústico
    grid[10][9].objeto = "bench";                          // Banco rústico dos colonos
    grid[8][9].objeto = "bench";                           // Banco rústico dos colonos
    grid[12][10].objeto = "pumpkin_orange_jackolantern";   // Abóbora ritual iluminada
    grid[12][11].objeto = "rocks_deco";                    // Penedo natural monolítico
    grid[12][9].objeto = "pumpkin_orange_jackolantern";    // Abóbora ritual iluminada
    grid[7][12].objeto = "post_lantern";                   // Poste com lampião de óleo vigília
    grid[13][11].objeto = "shrine";                        // Totem de almas do despertar
    grid[3][3].objeto = "coffin";                          // Esquife ancestral da transição para o Ato II

    // 3. Distribuição Ecológica Soberana (Dois Passes Perlin + Reserva de Footprint 4x4, 2x2 e 1x1)
    // Matriz de controle estrito de ocupação para evitar sobreposição de pegadas multi-tile
    const ocupado = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));

    // Reserva sagrada da clareira central e entorno da colônia inicial + Vazio abissal
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (grid[x][y].terreno === "void" || Math.hypot(x - 10, y - 11) <= 3.4 || grid[x][y].objeto || grid[x][y].bloqueado) {
          ocupado[x][y] = true;
        }
      }
    }

    // Pré-computa o mapa de ruído de dois passes:
    // - cluster: delimita 3 a 5 manchas macroscópicas de bosque denso
    // - densidade: variação micro de fertilidade e textura lenhosa
    const cluster = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
    const scores = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const c = noiseGen.fbm2D((x + 67.3) * 0.08, (y + 31.7) * 0.08, 2, 2.0, 0.5);
        const d = noiseGen.fbm2D((x + 137.9) * 0.17, (y + 91.2) * 0.17, 3, 2.0, 0.5);
        cluster[x][y] = c;
        scores[x][y] = c * 0.55 + d * 0.45;
      }
    }

    // PASSO A: TIER 3 · MONUMENTOS ANCESTRAIS (4×4 · 5 Cargas · 25 Madeiras)
    // Núcleos colossais irrecuperáveis nos picos absolutos de fertilidade florestal
    const arvoresTier3 = ["arvore_floresta_01", "arvore_floresta_02"];
    const candT3 = [];
    for (let x = 1; x <= gridSize - 5; x++) {
      for (let y = 1; y <= gridSize - 5; y++) {
        let livre = true;
        let sum = 0;
        for (let dx = 0; dx < 4 && livre; dx++) {
          for (let dy = 0; dy < 4 && livre; dy++) {
            if (ocupado[x + dx][y + dy]) livre = false;
            sum += scores[x + dx][y + dy];
          }
        }
        if (livre) {
          candT3.push({ x, y, avg: sum / 16 });
        }
      }
    }
    candT3.sort((a, b) => b.avg - a.avg);

    const posT3 = [];
    let idxT3 = 0;
    for (const c of candT3) {
      if (posT3.length >= 3) break;
      if (c.avg < 0.56) break;
      const perto = posT3.some(p => Math.hypot(p.x - c.x, p.y - c.y) < 6.5);
      if (perto) continue;

      let aindaLivre = true;
      for (let dx = 0; dx < 4 && aindaLivre; dx++) {
        for (let dy = 0; dy < 4 && aindaLivre; dy++) {
          if (ocupado[c.x + dx][c.y + dy]) aindaLivre = false;
        }
      }
      if (aindaLivre) {
        const idModeloT3 = arvoresTier3[idxT3 % arvoresTier3.length];
        idxT3++;
        grid[c.x][c.y].objeto = idModeloT3;
        for (let dx = 0; dx < 4; dx++) {
          for (let dy = 0; dy < 4; dy++) {
            ocupado[c.x + dx][c.y + dy] = true;
            if (dx !== 0 || dy !== 0) {
              grid[c.x + dx][c.y + dy].bloqueado = true;
              grid[c.x + dx][c.y + dy].ancora = { x: c.x, y: c.y };
            }
          }
        }
        posT3.push(c);
      }
    }

    // PASSO B: TIER 2 · GUARDIÃS DO BOSQUE (2×2 · 3 Cargas · 12 Madeiras)
    // Anel intermediário denso ao redor dos monumentos e nos centros de mata fechada
    const arvoresTier2 = ["arvore_floresta_04", "arvore_floresta_06"];
    const candT2 = [];
    for (let x = 0; x <= gridSize - 2; x++) {
      for (let y = 0; y <= gridSize - 2; y++) {
        let livre = true;
        let sum = 0;
        for (let dx = 0; dx < 2 && livre; dx++) {
          for (let dy = 0; dy < 2 && livre; dy++) {
            if (ocupado[x + dx][y + dy]) livre = false;
            sum += scores[x + dx][y + dy];
          }
        }
        if (livre) candT2.push({ x, y, avg: sum / 4 });
      }
    }
    candT2.sort((a, b) => b.avg - a.avg);

    let countT2 = 0;
    let idxT2 = 0;
    for (const c of candT2) {
      if (countT2 >= 18) break;
      if (c.avg < 0.52) break;

      let aindaLivre = true;
      for (let dx = 0; dx < 2 && aindaLivre; dx++) {
        for (let dy = 0; dy < 2 && aindaLivre; dy++) {
          if (ocupado[c.x + dx][c.y + dy]) aindaLivre = false;
        }
      }
      if (aindaLivre) {
        const idModeloT2 = arvoresTier2[idxT2 % arvoresTier2.length];
        idxT2++;
        grid[c.x][c.y].objeto = idModeloT2;
        for (let dx = 0; dx < 2; dx++) {
          for (let dy = 0; dy < 2; dy++) {
            ocupado[c.x + dx][c.y + dy] = true;
            if (dx !== 0 || dy !== 0) {
              grid[c.x + dx][c.y + dy].bloqueado = true;
              grid[c.x + dx][c.y + dy].ancora = { x: c.x, y: c.y };
            }
          }
        }
        countT2++;
      }
    }

    // PASSO C: TIER 1 · ÁRVORES DE BORDA (1×1 · 2 Cargas) & CEPOS RESIDUAIS
    // Periferia dos bosques (renováveis por sementes após destoca)
    const arvoresTier1 = ["arvore_floresta_08", "arvore_floresta_10"];
    let idxT1 = 0;
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (ocupado[x][y]) continue;
        if (grid[x][y].objeto) continue;

        const cl = cluster[x][y];
        const sc = scores[x][y];

        // Árvores de borda florescem apenas dentro das manchas orgânicas de bosque
        if (cl >= 0.45 && sc >= 0.53) {
          const idModeloT1 = arvoresTier1[idxT1 % arvoresTier1.length];
          idxT1++;
          grid[x][y].objeto = idModeloT1;
          ocupado[x][y] = true;
        } else if (cl >= 0.42 && sc >= 0.47) {
          // Borda exterior do bosque: flora canônica do Ato I (Mudas 1x1 da Forja & Cepos)
          const modHash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
          if (modHash > 0.72) {
            const idModeloT1 = arvoresTier1[idxT1 % arvoresTier1.length];
            idxT1++;
            grid[x][y].objeto = idModeloT1;
            ocupado[x][y] = true;
          } else if (modHash > 0.46) {
            grid[x][y].objeto = "stump";
            ocupado[x][y] = true;
          }
        }
      }
    }

    // PASSO D: ADEREÇOS DO ATO I (FALÉSIAS ROCHOSAS, PENEDOS E FLORES SILVESTRES)
    // 1. Escarpas rochosas de borda: guarnecem o limite entre a terra firme e o Vazio
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (ocupado[x][y] || grid[x][y].objeto || grid[x][y].terreno === "void") continue;

        // Verifica se é um tile de falésia (adjacente ao Vazio)
        let vizinhoVoid = false;
        const vizinhos = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [vx, vy] of vizinhos) {
          const nx = x + vx;
          const ny = y + vy;
          if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize || grid[nx][ny].terreno === "void") {
            vizinhoVoid = true;
            break;
          }
        }

        if (vizinhoVoid) {
          const hCliff = Math.abs(Math.sin(x * 43.19 + y * 83.71) * 31415.92) % 1;
          if (hCliff > 0.55) {
            grid[x][y].objeto = "rocks_deco";
            ocupado[x][y] = true;
          }
        }
      }
    }

    // 2. Semeia rochas decorativas e flores nas clareiras e limites do ecossistema
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        if (ocupado[x][y] || grid[x][y].objeto || grid[x][y].terreno === "void") continue;
        const hProp = Math.abs(Math.sin(x * 37.17 + y * 91.43) * 29173.81) % 1;

        if (grid[x][y].terreno === "dirt" && hProp > 0.88) {
          grid[x][y].objeto = "rocks_deco"; // Penedo monolítico natural
          ocupado[x][y] = true;
        } else if (grid[x][y].terreno === "dark_grass" && hProp > 0.94) {
          grid[x][y].objeto = "rocks_deco"; // Penedo monolítico natural
          ocupado[x][y] = true;
        } else if (grid[x][y].terreno === "dark_grass" && hProp > 0.86 && hProp <= 0.94) {
          grid[x][y].objeto = "flowers"; // Flores silvestres da floresta negra
          ocupado[x][y] = true;
        }
      }
    }

    // Se houver Mapa Persistente editado pelo Orquestrador (FBX Forge) para o Ato I, aplica suas posições soberanas
    try {
      if (typeof localStorage !== "undefined") {
        const cachedMap = localStorage.getItem("fbx_forge_map_necro_ato_1_floresta");
        if (cachedMap) {
          const parsedMap = JSON.parse(cachedMap);
          if (parsedMap && Array.isArray(parsedMap.nodes) && parsedMap.nodes.length > 0) {
            aplicarMapaPersistenteNoGrid(parsedMap, grid, gridSize);
          }
        }
      }
    } catch (e) {}
  } else if (nome === "butcher_district") {
    // ATO II: DISTRITO DO TALHO (Ciclo Visceral · Processamento de Corpos em Carne & Ossos)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y].terreno = "dirt";
      }
    }
    if (AbyssalVeinsGenerator) {
      AbyssalVeinsGenerator.carvePresetVeins(grid, "butcher_district");
    }
    for (let x = 6; x <= 17; x++) {
      for (let y = 6; y <= 17; y++) {
        grid[x][y].terreno = "cobblestone";
      }
    }
    grid[10][10].objeto = "butcher_table";
    grid[13][10].objeto = "sawmill";
    grid[10][13].objeto = "stockpile";
    grid[13][13].objeto = "blacksmith";
    grid[8][8].objeto = "cottage"; // +2 Pop
    grid[15][8].objeto = "militar_caserna_legiao_era1_nv1"; // +2 Pop
    grid[8][15].objeto = "comercio_bazar_escombros_era1_nv1";
    grid[15][15].objeto = "graveyard"; // Fonte de cadáveres para os Esfoladores
    grid[8][10].objeto = "crates";
    grid[15][10].objeto = "prop_barril_visceral";
    grid[11][8].objeto = "lantern";
    grid[12][15].objeto = "lantern";

    try {
      if (typeof localStorage !== "undefined") {
        const cachedMap2 = localStorage.getItem("fbx_forge_map_necro_ato_2_talho");
        if (cachedMap2) {
          const parsedMap2 = JSON.parse(cachedMap2);
          if (parsedMap2 && Array.isArray(parsedMap2.nodes) && parsedMap2.nodes.length > 0) {
            aplicarMapaPersistenteNoGrid(parsedMap2, grid, gridSize);
          }
        }
      }
    } catch (e) {}
  } else if (nome === "talho_dungeon" || nome === "talho_interior") {
    // GRANDE COMPLEXO DO TALHO & LABORATÓRIO (Ato II - Masmorra Modular Distribuída)
    // Forjado pelo pipeline soberano do DungeonBuilderTool com 4 setores integrados
    DungeonBuilderTool.generateGrandDungeon(grid, gridSize);

    if (dispararSussurro) {
      dispararSussurro("O Grande Complexo do Talho desperta. As câmaras de evisceração, o laboratório de códices e o santuário do guardião ressoam no abismo.");
    }
  } else if (nome === "swamp_pest") {
    // ATO III: PÂNTANO DA PESTE (Canais Estígios e Destilação de Essência)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const d = Math.abs(x - y);
        if (d <= 2) grid[x][y].terreno = "water_deep";
        else if (d <= 4) grid[x][y].terreno = "water_shallow";
        else grid[x][y].terreno = "dark_grass";
      }
    }
    grid[8][8].terreno = "cobblestone"; grid[8][8].objeto = "wood_bridge";
    grid[15][15].terreno = "cobblestone"; grid[15][15].objeto = "wood_bridge";
    grid[6][9].objeto = "comercio_porto_pesqueiro_era1_nv1";
    grid[14][17].objeto = "comercio_porto_abissal_era2_nv1";
    grid[6][12].objeto = "temple";
    grid[12][6].objeto = "soul_well";
    grid[5][15].objeto = "infra_cela_habitacao_tipo3_era1_nv1"; // +1 Pop
    grid[16][6].objeto = "cottage"; // +2 Pop
    grid[15][5].objeto = "worship_totem";
    grid[4][10].objeto = "flora_bosque_pinheiros_degradado";
    grid[18][12].objeto = "recurso_jazida_ouro_almas_1";
  } else if (nome === "wasteland_dead") {
    // ATO III: TERRAS MORTAS (CIDADELA DO VAZIO)
    if (onModoNoiteChange) onModoNoiteChange(true);

    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y].terreno = "corrupted_soil";
      }
    }
    for (let i = 5; i <= 18; i++) {
      grid[i][5].objeto = "bone_wall";
      grid[i][18].objeto = "bone_wall";
      grid[5][i].objeto = "bone_wall";
      grid[18][i].objeto = "bone_wall";
      grid[i][11].terreno = "cobblestone";
      grid[11][i].terreno = "cobblestone";
    }
    grid[11][5].objeto = "void_gate";
    grid[11][18].objeto = "void_gate";
    grid[5][11].objeto = "gate";
    grid[18][11].objeto = "gate";

    grid[11][11].objeto = "void_obelisk";
    grid[8][8].objeto = "crypt";
    grid[14][8].objeto = "crypt";
    grid[8][14].objeto = "blood_altar";
    grid[14][14].objeto = "soul_well";
    grid[9][11].objeto = "graveyard";
    grid[13][11].objeto = "graveyard";
  } else if (nome === "living_village") {
    // ALDEIA DA FRONTEIRA
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y].terreno = "grass";
      }
    }
    if (AbyssalVeinsGenerator) {
      AbyssalVeinsGenerator.carvePresetVeins(grid, "living_village");
    }
    for (let i = 0; i < gridSize; i++) {
      const ry = Math.floor(i * 0.7) + 3;
      if (ry < gridSize) {
        grid[i][ry].terreno = "water_deep";
        if (ry + 1 < gridSize) grid[i][ry + 1].terreno = "water_shallow";
      }
    }
    grid[10][10].terreno = "cobblestone"; grid[10][10].objeto = "wood_bridge";
    grid[8][6].objeto = "cottage";
    grid[7][8].objeto = "cottage";
    grid[9][8].objeto = "cottage";
    grid[6][6].objeto = "blacksmith";
    grid[11][6].objeto = "granary";
    grid[12][8].objeto = "windmill";
    grid[8][8].objeto = "fountain";
  }

  if (salvarHistorico) salvarHistorico();
  if (dispararSussurroAleatorio) dispararSussurroAleatorio();
}
