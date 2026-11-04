/**
 * VOID_OS PresetSystem
 * Presets Canônicos dos 5 Atos do Reino mapeados a partir do BiomeManifest.js.
 */

export const PRESET_IDS = {
  CLEAR: "clear",
  DARK_FOREST: "dark_forest",
  BUTCHER_DISTRICT: "butcher_district",
  SWAMP_PEST: "swamp_pest",
  WASTELAND_DEAD: "wasteland_dead",
  LIVING_VILLAGE: "living_village"
};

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
    // ATO I: FLORESTA NEGRA (Assentamento Pioneiro · Tomo 1 · Assets Modulares Sobejanos)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y].terreno = (x + y) % 4 === 0 ? "dirt" : "dark_grass";
      }
    }
    for (let i = 4; i <= 19; i++) {
      grid[i][11].terreno = "cobblestone";
      grid[11][i].terreno = "cobblestone";
    }
    grid[11][11].objeto = "poi_nucleo_senhorial_era1_nv1"; // +2 Pop
    grid[9][9].objeto = "cabana_pioneira_floresta"; // Nova Cabana Pioneira Modular
    grid[13][9].objeto = "casa_enxaimel_floresta"; // Nova Moradia Enxaimel Modular
    grid[9][13].objeto = "celeiro_graos_floresta"; // Novo Celeiro Feudal Modular
    grid[16][11].objeto = "torre_vigia_floresta"; // Âncora Dimensional: Torre de Vigia Medieval
    grid[13][13].objeto = "infra_campo_cultivo_terroso_nv1";
    grid[8][11].objeto = "prop_pilha_toras_negras";
    grid[14][11].objeto = "recurso_jazida_pedra_vazio_1";
    grid[11][7].objeto = "lantern";
    grid[11][15].objeto = "lantern";

    const especiesFlora = [
      "arvore_floresta_01",
      "arvore_floresta_02",
      "arvore_floresta_03",
      "arvore_floresta_04",
      "arvore_floresta_05",
      "arvore_floresta_06",
      "flora_carvalho_ancestral_1",
      "flora_pinheiro_sombrio"
    ];
    for (let n = 0; n < 32; n++) {
      const rx = Math.floor(Math.random() * gridSize);
      const ry = Math.floor(Math.random() * gridSize);
      if (!grid[rx][ry].objeto && grid[rx][ry].terreno !== "cobblestone") {
        grid[rx][ry].objeto = especiesFlora[n % especiesFlora.length];
      }
    }
  } else if (nome === "butcher_district") {
    // ATO II: DISTRITO DO TALHO (Ciclo Visceral · Processamento de Corpos em Carne & Ossos)
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y].terreno = "dirt";
      }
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
