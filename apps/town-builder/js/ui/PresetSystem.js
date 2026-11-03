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
    // ATO I: FLORESTA NEGRA
    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        grid[x][y].terreno = (x + y) % 4 === 0 ? "dirt" : "dark_grass";
      }
    }
    for (let i = 4; i <= 19; i++) {
      grid[i][11].terreno = "cobblestone";
      grid[11][i].terreno = "cobblestone";
    }
    grid[11][11].objeto = "nexus";
    grid[9][9].objeto = "shack";
    grid[13][9].objeto = "shack";
    grid[9][13].objeto = "stockpile";
    grid[13][13].objeto = "worship_totem";
    grid[11][7].objeto = "lantern";
    grid[11][15].objeto = "lantern";

    for (let n = 0; n < 30; n++) {
      const rx = Math.floor(Math.random() * gridSize);
      const ry = Math.floor(Math.random() * gridSize);
      if (!grid[rx][ry].objeto && grid[rx][ry].terreno !== "cobblestone") {
        grid[rx][ry].objeto = Math.random() > 0.3 ? "pine" : "oak";
      }
    }
  } else if (nome === "butcher_district") {
    // DISTRITO DO TALHO (CICLO VISCERAL)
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
    grid[8][10].objeto = "crates";
    grid[15][10].objeto = "crates";
    grid[11][8].objeto = "lantern";
    grid[12][15].objeto = "lantern";
  } else if (nome === "swamp_pest") {
    // ATO II: PÂNTANO DA PESTE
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
    grid[6][12].objeto = "temple";
    grid[12][6].objeto = "soul_well";
    grid[5][15].objeto = "shack";
    grid[15][5].objeto = "worship_totem";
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
