/**
 * VOID_OS InteriorSubmapSystem (Fase IV.B)
 * Sistema de Sub-Masmorras, Câmaras Internas e Autolink de Portais Core.
 * Resgatado e expandido a partir de GridEngine.js do legado (build_dungeons).
 * Permite adentrar o interior isométrico de estruturas core com snapshot atômico
 * do mundo exterior (outerWorldSnapshot) e restauração 100% íntegra.
 * Protocolo do Arquiteto do Vazio.
 */

import { EngineRegistry } from "../core/EngineRegistry.js";
import { GameState } from "../core/GameState.js";
import { WorldSystem, GRID_SIZE, criarGridVazio } from "./WorldSystem.js";
import { PathfinderSystem } from "./PathfinderSystem.js";
import { InfluenceSphereSystem } from "./InfluenceSphereSystem.js";

/**
 * Tabela Canônica de Autolink de Portais Core (GridEngine.js)
 */
export const CORE_PORTAL_AUTOLINKS = {
  nexus: {
    target: "nexus_blueprint",
    name: "Câmara Interna do Nexus Primordial",
    floorTerrain: "cobblestone",
    borderTerrain: "corrupted_soil",
    centerPiece: "void_obelisk",
    props: [
      { dx: -3, dy: -3, id: "worship_totem" },
      { dx: 3, dy: -3, id: "worship_totem" },
      { dx: -3, dy: 3, id: "soul_well" },
      { dx: 3, dy: 3, id: "blood_altar" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_guardiao_1", nome: "Guardião do Nexus #1", tier: 3, papelEspecial: "ascenso", dx: -2, dy: 0 },
      { id: "int_guardiao_2", nome: "Guardião do Nexus #2", tier: 3, papelEspecial: "ascenso", dx: 2, dy: 0 }
    ]
  },
  poi_nucleo_senhorial_era1_nv1: {
    target: "nexus_blueprint",
    name: "Câmara Interna do Nexus Primordial",
    floorTerrain: "cobblestone",
    borderTerrain: "corrupted_soil",
    centerPiece: "void_obelisk",
    props: [
      { dx: -3, dy: -3, id: "worship_totem" },
      { dx: 3, dy: -3, id: "worship_totem" },
      { dx: -3, dy: 3, id: "soul_well" },
      { dx: 3, dy: 3, id: "blood_altar" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_guardiao_1", nome: "Guardião do Nexus #1", tier: 3, papelEspecial: "ascenso", dx: -2, dy: 0 }
    ]
  },
  poi_nexus_primordial_era2_nv1: {
    target: "nexus_blueprint",
    name: "Câmara Interna do Nexus Primordial",
    floorTerrain: "cobblestone",
    borderTerrain: "corrupted_soil",
    centerPiece: "void_obelisk",
    props: [
      { dx: -3, dy: -3, id: "worship_totem" },
      { dx: 3, dy: -3, id: "worship_totem" },
      { dx: -3, dy: 3, id: "soul_well" },
      { dx: 3, dy: 3, id: "blood_altar" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_guardiao_1", nome: "Guardião do Nexus #1", tier: 3, papelEspecial: "ascenso", dx: -2, dy: 0 },
      { id: "int_guardiao_2", nome: "Guardião do Nexus #2", tier: 3, papelEspecial: "ascenso", dx: 2, dy: 0 }
    ]
  },
  butcher_table: {
    target: "talho_blueprint",
    name: "Distrito Subterrâneo do Talho",
    floorTerrain: "cobblestone",
    borderTerrain: "dirt",
    centerPiece: "butcher_table",
    props: [
      { dx: -2, dy: -2, id: "blood_altar" },
      { dx: 2, dy: -2, id: "stockpile" },
      { dx: -2, dy: 2, id: "crates" },
      { dx: 2, dy: 2, id: "prop_barril_visceral" },
      { dx: 0, dy: -3, id: "coffin" },
      { dx: 0, dy: 4, id: "gate" }
    ],
    servants: [
      { id: "int_esfolador_1", nome: "Mestre Esfolador #1", tier: 2, papelEspecial: "esfolador", dx: -1, dy: 1 },
      { id: "int_arrastador_1", nome: "Arrastador do Talho #2", tier: 1, papelEspecial: "arrastador", dx: 1, dy: 1 }
    ]
  },
  talho_camara_principal: {
    target: "talho_camara_blueprint",
    name: "Câmara Soberana do Talho & Evisceração",
    floorTerrain: "cobblestone",
    borderTerrain: "corrupted_soil",
    centerPiece: "talho_disp_pedestal_evisceracao_1x1",
    props: [
      { dx: 0, dy: -1, id: "talho_disp_gaiola_suspensa_2x2" },
      { dx: -3, dy: -2, id: "talho_disp_gaiola_vertical_humana_1x1" },
      { dx: -3, dy: 1, id: "talho_prop_estante_grimoires_1x1" },
      { dx: 3, dy: -2, id: "talho_prop_barril_sangue_1x1" },
      { dx: 3, dy: 1, id: "talho_prop_caixote_ossos_1x1" },
      { dx: 0, dy: -4, id: "talho_prop_estatua_guardiao_relevo_2x2" },
      { dx: -2, dy: -2, id: "talho_int_pilar_gotico_1x1" },
      { dx: 2, dy: -2, id: "talho_int_pilar_gotico_1x1" },
      { dx: -2, dy: 2, id: "talho_int_pilar_gotico_1x1" },
      { dx: 2, dy: 2, id: "talho_int_pilar_gotico_1x1" },
      { dx: 0, dy: 5, id: "talho_int_portal_arqueado_1x1" }
    ],
    servants: [
      { id: "servo_esfolador_chefe", nome: "Mestre Esfolador Kaelen", tier: 2, papelEspecial: "esfolador", dx: -1, dy: 0 },
      { id: "servo_arrastador_corpos", nome: "Arrastador Mordecai", tier: 1, papelEspecial: "arrastador", dx: 0, dy: 2 }
    ]
  },
  cowking: {
    target: "talho_blueprint",
    name: "Distrito Subterrâneo do Talho",
    floorTerrain: "cobblestone",
    borderTerrain: "dirt",
    centerPiece: "butcher_table",
    props: [
      { dx: -2, dy: -2, id: "blood_altar" },
      { dx: 2, dy: -2, id: "stockpile" },
      { dx: -2, dy: 2, id: "crates" },
      { dx: 2, dy: 2, id: "prop_barril_visceral" },
      { dx: 0, dy: 4, id: "gate" }
    ],
    servants: [
      { id: "int_esfolador_1", nome: "Mestre Esfolador #1", tier: 2, papelEspecial: "esfolador", dx: -1, dy: 1 }
    ]
  },
  crypt: {
    target: "cripta_blueprint",
    name: "Cripta dos Ossos Exumados",
    floorTerrain: "corrupted_soil",
    borderTerrain: "cobblestone",
    centerPiece: "crypt",
    props: [
      { dx: -3, dy: -2, id: "coffin" },
      { dx: 3, dy: -2, id: "coffin" },
      { dx: -2, dy: 2, id: "graveyard" },
      { dx: 2, dy: 2, id: "graveyard" },
      { dx: 0, dy: -3, id: "soul_well" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_arrastador_cripta", nome: "Exumador da Cripta #1", tier: 1, papelEspecial: "arrastador", dx: 0, dy: 2 }
    ]
  },
  coffin: {
    target: "cripta_blueprint",
    name: "Cripta dos Ossos Exumados",
    floorTerrain: "corrupted_soil",
    borderTerrain: "cobblestone",
    centerPiece: "crypt",
    props: [
      { dx: -3, dy: -2, id: "coffin" },
      { dx: 3, dy: -2, id: "coffin" },
      { dx: -2, dy: 2, id: "graveyard" },
      { dx: 2, dy: 2, id: "graveyard" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_arrastador_cripta", nome: "Exumador da Cripta #1", tier: 1, papelEspecial: "arrastador", dx: 0, dy: 2 }
    ]
  },
  sawmill: {
    target: "sawmill_blueprint",
    name: "Câmara Rúnica de Serraria e Forja",
    floorTerrain: "cobblestone",
    borderTerrain: "dirt",
    centerPiece: "sawmill",
    props: [
      { dx: -2, dy: -2, id: "blacksmith" },
      { dx: 2, dy: -2, id: "stockpile" },
      { dx: -2, dy: 2, id: "prop_pilha_toras_negras" },
      { dx: 2, dy: 2, id: "crates" },
      { dx: 0, dy: 4, id: "gate" }
    ],
    servants: [
      { id: "int_artifice_1", nome: "Artífice Rúnico #1", tier: 1, papelEspecial: "servical", dx: -1, dy: 1 }
    ]
  },
  temple: {
    target: "BP_Sanctuary",
    name: "Santuário Astral do Vazio",
    floorTerrain: "corrupted_soil",
    borderTerrain: "cobblestone",
    centerPiece: "temple",
    props: [
      { dx: -3, dy: -3, id: "void_obelisk" },
      { dx: 3, dy: -3, id: "void_obelisk" },
      { dx: -2, dy: 2, id: "soul_well" },
      { dx: 2, dy: 2, id: "worship_totem" },
      { dx: 0, dy: -3, id: "blood_altar" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_sacerdote_1", nome: "Sacerdote do Vazio #1", tier: 3, papelEspecial: "ascenso", dx: 0, dy: 2 }
    ]
  },
  sanctuary: {
    target: "BP_Sanctuary",
    name: "Santuário Astral do Vazio",
    floorTerrain: "corrupted_soil",
    borderTerrain: "cobblestone",
    centerPiece: "temple",
    props: [
      { dx: -3, dy: -3, id: "void_obelisk" },
      { dx: 3, dy: -3, id: "void_obelisk" },
      { dx: -2, dy: 2, id: "soul_well" },
      { dx: 2, dy: 2, id: "worship_totem" },
      { dx: 0, dy: 4, id: "void_gate" }
    ],
    servants: [
      { id: "int_sacerdote_1", nome: "Sacerdote do Vazio #1", tier: 3, papelEspecial: "ascenso", dx: 0, dy: 2 }
    ]
  }
};

export class InteriorSubmapSystemClass {
  constructor() {
    this.isInsideSubmap = false;
    this.activeSubmap = null;
    this.outerWorldSnapshot = null;
    this.boundGridRef = null;
    this.boundAgentsRef = null;
  }

  /**
   * Resolve a configuração de Autolink para um ID de estrutura
   * @param {string} objectId
   * @returns {object|null}
   */
  getAutolinkForObject(objectId) {
    if (!objectId || typeof objectId !== "string") return null;
    if (CORE_PORTAL_AUTOLINKS[objectId]) {
      const def = CORE_PORTAL_AUTOLINKS[objectId];
      return {
        sourceId: objectId,
        target: def.target,
        targetDungeon: def.target,
        name: def.name,
        type: "NARRATIVE",
        triggerType: "ON_ENTER",
        action: "teleport",
        autoLinked: true,
        blueprint: def
      };
    }

    if (objectId.includes("nexus") || objectId.includes("nucleo_senhorial")) {
      return this.getAutolinkForObject("nexus");
    }
    if (objectId.includes("butcher") || objectId.includes("talho") || objectId.includes("cowking")) {
      return this.getAutolinkForObject("butcher_table");
    }
    if (objectId.includes("crypt") || objectId.includes("cripta") || objectId.includes("coffin")) {
      return this.getAutolinkForObject("crypt");
    }
    if (objectId.includes("sawmill") || objectId.includes("serraria")) {
      return this.getAutolinkForObject("sawmill");
    }
    if (objectId.includes("temple") || objectId.includes("templo") || objectId.includes("santuario") || objectId.includes("sanctuary")) {
      return this.getAutolinkForObject("temple");
    }

    return null;
  }

  /**
   * Verifica se uma célula (gx, gy) da grade possui uma estrutura com Autolink de Interior
   */
  getAutolinkAt(gx, gy, grid = null) {
    const targetGrid = this._resolveGrid(grid);
    if (!targetGrid || !targetGrid[gx] || !targetGrid[gx][gy]) return null;

    let cell = targetGrid[gx][gy];
    if (!cell.objeto && cell.ancora && targetGrid[cell.ancora.x]?.[cell.ancora.y]) {
      cell = targetGrid[cell.ancora.x][cell.ancora.y];
    }
    if (!cell || !cell.objeto) return null;

    return this.getAutolinkForObject(cell.objeto);
  }

  _resolveGrid(worldOrGrid = null) {
    if (Array.isArray(worldOrGrid)) return worldOrGrid;
    if (worldOrGrid && Array.isArray(worldOrGrid.grid)) return worldOrGrid.grid;
    if (worldOrGrid && Array.isArray(worldOrGrid.activeGrid)) return worldOrGrid.activeGrid;
    if (this.boundGridRef && Array.isArray(this.boundGridRef)) return this.boundGridRef;
    if (WorldSystem && Array.isArray(WorldSystem.activeGrid)) return WorldSystem.activeGrid;
    return null;
  }

  _resolveAgents(agentsOrState = null) {
    if (Array.isArray(agentsOrState)) return agentsOrState;
    if (agentsOrState && Array.isArray(agentsOrState.criaturas)) return agentsOrState.criaturas;
    if (this.boundAgentsRef && Array.isArray(this.boundAgentsRef)) return this.boundAgentsRef;
    if (GameState && Array.isArray(GameState.criaturas)) return GameState.criaturas;
    return null;
  }

  /**
   * Constrói a matriz isométrica 24x24 da sub-masmorra / câmara interna a partir do blueprint
   */
  _buildInteriorBlueprintGrid(blueprintDef, size = GRID_SIZE) {
    const subGrid = criarGridVazio(size);
    const center = Math.floor(size / 2);
    const roomHalfW = 5;
    const roomHalfH = 5;

    // 1. Preenche o abismo externo e esculpe o salão da câmara interna com paredes de osso
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const dx = Math.abs(x - center);
        const dy = Math.abs(y - center);

        if (dx <= roomHalfW && dy <= roomHalfH) {
          const isWall = dx === roomHalfW || dy === roomHalfH;
          subGrid[x][y].terreno = isWall ? blueprintDef.borderTerrain : blueprintDef.floorTerrain;
          subGrid[x][y].elevacao = 0;

          // Paredes perimetrais com abertura no portal sul (dx === 0, y === center + roomHalfH)
          if (isWall && !(x === center && y === center + roomHalfH)) {
            subGrid[x][y].objeto = "bone_wall";
          }
        } else {
          subGrid[x][y].terreno = "corrupted_soil";
          subGrid[x][y].elevacao = 0;
        }
      }
    }

    // 2. Assenta a peça central da câmara
    if (blueprintDef.centerPiece && subGrid[center]?.[center]) {
      subGrid[center][center].objeto = blueprintDef.centerPiece;
      subGrid[center][center].terreno = blueprintDef.floorTerrain;
    }

    // 3. Assenta pilares, bancadas, altares e o portal de saída
    if (Array.isArray(blueprintDef.props)) {
      for (const p of blueprintDef.props) {
        const px = center + p.dx;
        const py = center + p.dy;
        if (px >= 0 && px < size && py >= 0 && py < size && subGrid[px]?.[py]) {
          subGrid[px][py].objeto = p.id;
          subGrid[px][py].terreno = blueprintDef.floorTerrain;
        }
      }
    }

    return subGrid;
  }

  /**
   * Adentra o interior de uma estrutura Core, salvando um snapshot atômico do mapa exterior
   * e carregando o blueprint da sub-masmorra in-place.
   * @param {number} gx Coordenada X da estrutura
   * @param {number} gy Coordenada Y da estrutura
   * @param {Array|object} worldOrGrid Matriz do mundo exterior ou instância WorldSystem
   * @param {Array} agentsList Lista de criaturas do mundo exterior
   * @returns {object} Resultado da transição
   */
  enterInterior(gx, gy, worldOrGrid = null, agentsList = null) {
    const grid = this._resolveGrid(worldOrGrid);
    if (!grid) {
      return { success: false, reason: "no_grid" };
    }
    this.boundGridRef = grid;

    const agents = this._resolveAgents(agentsList);
    if (agents) {
      this.boundAgentsRef = agents;
    }

    // Se já estiver em um submapa, permite sair antes ou retornar erro controlado
    if (this.isInsideSubmap) {
      this.exitToOverworld(grid, agents);
    }

    const link = this.getAutolinkAt(gx, gy, grid) || this.getAutolinkForObject("nexus");
    if (!link) {
      return { success: false, reason: "no_autolink" };
    }

    // 1. Salva Snapshot Atômico Profundo do Mundo Exterior
    this.outerWorldSnapshot = {
      timestamp: Date.now(),
      entryGx: gx,
      entryGy: gy,
      sourceId: link.sourceId,
      targetBlueprint: link.target,
      biomaAtivo: GameState ? GameState.biomaAtivo : "dark_forest",
      atoAtual: GameState ? GameState.atoAtual : 1,
      gridSnapshot: JSON.parse(JSON.stringify(grid)),
      agentsSnapshot: agents ? JSON.parse(JSON.stringify(agents)) : []
    };

    // 2. Constrói o mapa interno do Blueprint e copia in-place para a grade ativa
    const size = grid.length || GRID_SIZE;
    const center = Math.floor(size / 2);
    const interiorGrid = this._buildInteriorBlueprintGrid(link.blueprint, size);

    for (let x = 0; x < size; x++) {
      if (!grid[x]) grid[x] = [];
      for (let y = 0; y < size; y++) {
        grid[x][y] = interiorGrid[x][y];
      }
    }

    // 3. Instancia os servos internos da câmara
    const interiorServants = (link.blueprint.servants || []).map((s, idx) => ({
      id: s.id || `int_servo_${idx + 1}`,
      nome: s.nome,
      tier: s.tier || 1,
      papelEspecial: s.papelEspecial || "servical",
      xp: 0,
      proximoXp: 50,
      x: center + (s.dx || 0),
      y: center + (s.dy || 0),
      tx: center + (s.dx || 0),
      ty: center + (s.dy || 0),
      prevX: center + (s.dx || 0),
      prevY: center + (s.dy || 0),
      homeX: center,
      homeY: center,
      vel: 1.4,
      fase: 0,
      pausa: 0,
      estado: "procurar",
      alvoTrabalho: null,
      carga: 0,
      timerTrabalho: 0,
      fomeEscassez: 0,
      orderQueue: []
    }));

    if (agents) {
      agents.length = 0;
      for (const sv of interiorServants) {
        agents.push(sv);
      }
    }

    this.isInsideSubmap = true;
    this.activeSubmap = {
      blueprintId: link.target,
      name: link.name,
      sourceId: link.sourceId,
      entryGx: gx,
      entryGy: gy,
      centerGx: center,
      centerGy: center
    };

    PathfinderSystem.invalidarCache();
    if (InfluenceSphereSystem) {
      InfluenceSphereSystem.rebuildSpheresFromWorld(grid);
    }

    // Atualiza a cena 3D e foca a câmera suavemente no centro da câmara
    const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
    if (threeMap) {
      if (typeof threeMap.syncGrid === "function") threeMap.syncGrid(grid);
      if (agents && typeof threeMap.syncCreatures === "function") threeMap.syncCreatures(agents);
      if (typeof threeMap.markDirty === "function") threeMap.markDirty(1500);
    }

    const fgSys = EngineRegistry.get("ForegroundLayer");
    if (fgSys && typeof fgSys.tweenCameraTo === "function") {
      fgSys.tweenCameraTo(center, center, 1.45, 900);
    }

    return {
      success: true,
      blueprintId: link.target,
      name: link.name,
      activeSubmap: this.activeSubmap,
      grid,
      interiorServants,
      outerWorldSnapshot: this.outerWorldSnapshot
    };
  }

  /**
   * Retorna da sub-masmorra para o mundo exterior, restaurando 100% do estado salvo em outerWorldSnapshot.
   * @param {Array|object} worldOrGrid Matriz do grid ou instância WorldSystem
   * @param {Array} agentsList Lista de criaturas ativa
   * @returns {object} Resultado da restauração
   */
  exitToOverworld(worldOrGrid = null, agentsList = null) {
    if (!this.isInsideSubmap || !this.outerWorldSnapshot) {
      return { success: false, reason: "not_in_submap" };
    }

    const grid = this._resolveGrid(worldOrGrid);
    const agents = this._resolveAgents(agentsList);
    const snap = this.outerWorldSnapshot;

    // 1. Restaura 100% das células do grid exterior in-place
    if (grid && Array.isArray(snap.gridSnapshot)) {
      const size = snap.gridSnapshot.length;
      grid.length = size;
      for (let x = 0; x < size; x++) {
        grid[x] = snap.gridSnapshot[x].map(cell => ({ ...cell }));
      }
    }

    // 2. Restaura 100% dos servos e criaturas exteriores in-place
    if (agents && Array.isArray(snap.agentsSnapshot)) {
      agents.length = 0;
      for (const ag of snap.agentsSnapshot) {
        agents.push({ ...ag });
      }
    }

    if (GameState) {
      GameState.biomaAtivo = snap.biomaAtivo || GameState.biomaAtivo;
      GameState.atoAtual = snap.atoAtual || GameState.atoAtual;
    }

    const exitedSubmap = this.activeSubmap;
    this.isInsideSubmap = false;
    this.activeSubmap = null;
    this.outerWorldSnapshot = null;

    PathfinderSystem.invalidarCache();
    if (InfluenceSphereSystem && grid) {
      InfluenceSphereSystem.rebuildSpheresFromWorld(grid);
    }

    const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
    if (threeMap && grid) {
      if (typeof threeMap.syncGrid === "function") threeMap.syncGrid(grid);
      if (agents && typeof threeMap.syncCreatures === "function") threeMap.syncCreatures(agents);
      if (typeof threeMap.markDirty === "function") threeMap.markDirty(1500);
    }

    const fgSys = EngineRegistry.get("ForegroundLayer");
    if (fgSys && typeof fgSys.tweenCameraTo === "function" && exitedSubmap) {
      fgSys.tweenCameraTo(exitedSubmap.entryGx, exitedSubmap.entryGy, 1.0, 800);
    }

    return {
      success: true,
      restoredFrom: exitedSubmap ? exitedSubmap.blueprintId : "submap",
      entryGx: exitedSubmap ? exitedSubmap.entryGx : 11,
      entryGy: exitedSubmap ? exitedSubmap.entryGy : 11,
      grid,
      agents
    };
  }
}

export const InteriorSubmapSystem = new InteriorSubmapSystemClass();

EngineRegistry.register("InteriorSubmap", InteriorSubmapSystem);
EngineRegistry.register("interiorSubmap", InteriorSubmapSystem);
