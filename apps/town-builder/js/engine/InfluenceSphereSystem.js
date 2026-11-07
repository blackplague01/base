/**
 * VOID_OS InfluenceSphereSystem (Fase II.A)
 * Sistema de Globo Auxiliar de Influência Contínua e Auras Rúnicas Radiais.
 * Inspirado em GridEngine.js e IMPLEMENTACAO_GLOBO_AUXILIAR.md do legado Necro.
 * Protocolo do Arquiteto do Vazio.
 */

import { EngineRegistry } from "../core/EngineRegistry.js";
import { WorldSystem, GRID_SIZE, TILE_W, TILE_H, gxToIsoX, gxToIsoY } from "./WorldSystem.js";

/**
 * Definições Canônicas das Esferas de Influência por Estrutura Emissora
 */
export const EMITTER_DEFINITIONS = {
  worship_totem: {
    type: "soul_dissipation",
    name: "Aura de Dissipação da Sede de Almas",
    baseRadius: 3.5,
    color: "rgba(34, 211, 238, 0.65)",
    fillColor: "rgba(34, 211, 238, 0.12)",
    curve: "smoothstep",
    soulProtection: 1.0,
    visionBoost: 0.15,
    minSpeedBonus: 0.05,
    maxSpeedBonus: 0.15
  },
  shrine: {
    type: "soul_dissipation",
    name: "Aura de Dissipação da Sede de Almas",
    baseRadius: 3.5,
    color: "rgba(34, 211, 238, 0.65)",
    fillColor: "rgba(34, 211, 238, 0.12)",
    curve: "smoothstep",
    soulProtection: 1.0,
    visionBoost: 0.15,
    minSpeedBonus: 0.05,
    maxSpeedBonus: 0.15
  },
  tower: {
    type: "abyssal_vigilance",
    name: "Aura de Vigilância Abissal",
    baseRadius: 6.0,
    color: "rgba(250, 204, 21, 0.65)",
    fillColor: "rgba(250, 204, 21, 0.10)",
    curve: "smoothstep",
    soulProtection: 0.25,
    visionBoost: 1.0,
    minSpeedBonus: 0.0,
    maxSpeedBonus: 0.10
  },
  torre_vigia_floresta: {
    type: "abyssal_vigilance",
    name: "Aura de Vigilância Abissal",
    baseRadius: 6.0,
    color: "rgba(250, 204, 21, 0.65)",
    fillColor: "rgba(250, 204, 21, 0.10)",
    curve: "smoothstep",
    soulProtection: 0.25,
    visionBoost: 1.0,
    minSpeedBonus: 0.0,
    maxSpeedBonus: 0.10
  },
  poi_torre_vigia_obsidiana_era1_nv1: {
    type: "abyssal_vigilance",
    name: "Aura de Vigilância Abissal",
    baseRadius: 6.0,
    color: "rgba(250, 204, 21, 0.65)",
    fillColor: "rgba(250, 204, 21, 0.10)",
    curve: "smoothstep",
    soulProtection: 0.25,
    visionBoost: 1.0,
    minSpeedBonus: 0.0,
    maxSpeedBonus: 0.10
  },
  poi_torre_vigia_obsidiana_era1_nv2: {
    type: "abyssal_vigilance",
    name: "Aura de Vigilância Abissal",
    baseRadius: 6.0,
    color: "rgba(250, 204, 21, 0.65)",
    fillColor: "rgba(250, 204, 21, 0.10)",
    curve: "smoothstep",
    soulProtection: 0.35,
    visionBoost: 1.25,
    minSpeedBonus: 0.05,
    maxSpeedBonus: 0.15
  },
  poi_torre_vigilante_espectro_era2_nv1: {
    type: "abyssal_vigilance",
    name: "Aura de Vigilância Abissal",
    baseRadius: 6.0,
    color: "rgba(168, 85, 247, 0.65)",
    fillColor: "rgba(168, 85, 247, 0.12)",
    curve: "smoothstep",
    soulProtection: 0.5,
    visionBoost: 1.5,
    minSpeedBonus: 0.10,
    maxSpeedBonus: 0.20
  },
  butcher_table: {
    type: "butcher_mass",
    name: "Aura da Missa do Talho",
    baseRadius: 4.0,
    color: "rgba(239, 68, 68, 0.70)",
    fillColor: "rgba(239, 68, 68, 0.14)",
    curve: "smoothstep",
    soulProtection: 0.2,
    visionBoost: 0.0,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.50
  },
  cowking: {
    type: "butcher_mass",
    name: "Aura da Missa do Talho",
    baseRadius: 4.0,
    color: "rgba(239, 68, 68, 0.70)",
    fillColor: "rgba(239, 68, 68, 0.14)",
    curve: "smoothstep",
    soulProtection: 0.2,
    visionBoost: 0.0,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.50
  },
  nexus: {
    type: "sovereign_architect",
    name: "Aura Soberana do Arquiteto",
    baseRadius: 5.0,
    color: "rgba(192, 132, 252, 0.70)",
    fillColor: "rgba(192, 132, 252, 0.14)",
    curve: "smoothstep",
    soulProtection: 0.85,
    visionBoost: 0.5,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.50
  },
  temple: {
    type: "sovereign_architect",
    name: "Aura Soberana do Arquiteto",
    baseRadius: 5.0,
    color: "rgba(192, 132, 252, 0.70)",
    fillColor: "rgba(192, 132, 252, 0.14)",
    curve: "smoothstep",
    soulProtection: 0.90,
    visionBoost: 0.5,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.50
  },
  poi_nucleo_senhorial_era1_nv1: {
    type: "sovereign_architect",
    name: "Aura Soberana do Arquiteto",
    baseRadius: 5.0,
    color: "rgba(201, 162, 39, 0.65)",
    fillColor: "rgba(201, 162, 39, 0.12)",
    curve: "smoothstep",
    soulProtection: 0.65,
    visionBoost: 0.4,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.45
  },
  poi_nexus_primordial_era2_nv1: {
    type: "sovereign_architect",
    name: "Aura Soberana do Arquiteto",
    baseRadius: 5.0,
    color: "rgba(192, 132, 252, 0.75)",
    fillColor: "rgba(192, 132, 252, 0.15)",
    curve: "smoothstep",
    soulProtection: 1.0,
    visionBoost: 0.6,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.50
  },
  magia_santuario_devocao_era1_nv1: {
    type: "sovereign_architect",
    name: "Aura Soberana do Arquiteto",
    baseRadius: 5.0,
    color: "rgba(192, 132, 252, 0.65)",
    fillColor: "rgba(192, 132, 252, 0.12)",
    curve: "smoothstep",
    soulProtection: 0.85,
    visionBoost: 0.4,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.45
  },
  magia_templo_primordial_era2_nv1: {
    type: "sovereign_architect",
    name: "Aura Soberana do Arquiteto",
    baseRadius: 5.0,
    color: "rgba(192, 132, 252, 0.75)",
    fillColor: "rgba(192, 132, 252, 0.15)",
    curve: "smoothstep",
    soulProtection: 1.0,
    visionBoost: 0.6,
    minSpeedBonus: 0.25,
    maxSpeedBonus: 0.50
  }
};

export class InfluenceSphereSystemClass {
  constructor() {
    this.spheres = [];
    this.lastGridRef = null;
  }

  /**
   * Resolve a definição de emissor para um ID de objeto
   * @param {string} objectId
   * @returns {object|null}
   */
  getEmitterDefinition(objectId) {
    if (!objectId || typeof objectId !== "string") return null;
    if (EMITTER_DEFINITIONS[objectId]) return EMITTER_DEFINITIONS[objectId];

    if (objectId.includes("totem") || objectId.includes("shrine")) {
      return EMITTER_DEFINITIONS.worship_totem;
    }
    if (objectId.includes("torre") || objectId.includes("tower")) {
      return EMITTER_DEFINITIONS.tower;
    }
    if (objectId.includes("butcher") || objectId.includes("talho") || objectId.includes("cowking")) {
      return EMITTER_DEFINITIONS.butcher_table;
    }
    if (objectId.includes("nexus") || objectId.includes("temple") || objectId.includes("templo") || objectId.includes("santuario")) {
      return EMITTER_DEFINITIONS.nexus;
    }
    return null;
  }

  /**
   * Calcula o raio efetivo considerando o nível de upgrade (1..3).
   * Nível 1 = 100% do raio base; cada nível adicional expande o raio em +15%
   * (ou se applyLevelDirect for usado, 1 + (level - 1) * 0.15).
   * @param {number} baseRadius
   * @param {number} level
   * @returns {number}
   */
  calculateEffectiveRadius(baseRadius, level = 1) {
    const safeLevel = Math.max(1, Math.min(3, Number(level) || 1));
    const expansionFactor = 1 + (safeLevel - 1) * 0.15;
    return Number((baseRadius * expansionFactor).toFixed(4));
  }

  /**
   * Calcula o peso contínuo da esfera com interpolação suave (smoothstep ou curvas do legado)
   * @param {number} dist Distância euclidiana em tiles até o centro do emissor
   * @param {number} radius Raio efetivo da esfera
   * @param {string} curve Curva ('smoothstep', 'ease-in-out', 'ease-in', 'ease-out', 'linear')
   * @returns {{ rawWeight: number, weight: number }}
   */
  calculateWeight(dist, radius, curve = "smoothstep") {
    if (radius <= 0 || dist >= radius) {
      return { rawWeight: 0, weight: 0 };
    }
    const rawWeight = Math.max(0, Math.min(1, 1 - dist / radius));
    let weight = rawWeight;

    switch (curve) {
      case "ease-in":
        weight = rawWeight * rawWeight;
        break;
      case "ease-out":
        weight = rawWeight * (2 - rawWeight);
        break;
      case "linear":
        weight = rawWeight;
        break;
      case "ease-in-out":
      case "smoothstep":
      default:
        weight = rawWeight * rawWeight * (3 - 2 * rawWeight);
        break;
    }

    return {
      rawWeight: Number(rawWeight.toFixed(4)),
      weight: Number(Math.max(0, Math.min(1, weight)).toFixed(4))
    };
  }

  /**
   * Escaneia o grid do WorldSystem e indexa todos os emissores ativos.
   * @param {Array|object} worldOrGrid Matriz 2D do grid ou instância contendo .grid
   * @returns {Array} Lista de esferas indexadas
   */
  rebuildSpheresFromWorld(worldOrGrid = null) {
    let grid = null;
    if (Array.isArray(worldOrGrid)) {
      grid = worldOrGrid;
    } else if (worldOrGrid && Array.isArray(worldOrGrid.grid)) {
      grid = worldOrGrid.grid;
    } else if (worldOrGrid && Array.isArray(worldOrGrid.activeGrid)) {
      grid = worldOrGrid.activeGrid;
    } else if (WorldSystem && Array.isArray(WorldSystem.activeGrid)) {
      grid = WorldSystem.activeGrid;
    } else {
      const regWorld = EngineRegistry.get("World");
      if (regWorld && Array.isArray(regWorld.activeGrid)) {
        grid = regWorld.activeGrid;
      } else if (typeof window !== "undefined" && Array.isArray(window.grid)) {
        grid = window.grid;
      }
    }

    this.spheres = [];
    if (!Array.isArray(grid)) return this.spheres;

    this.lastGridRef = grid;
    const sizeX = grid.length;

    for (let gx = 0; gx < sizeX; gx++) {
      const col = grid[gx];
      if (!Array.isArray(col)) continue;
      for (let gy = 0; gy < col.length; gy++) {
        const cell = col[gy];
        if (!cell || !cell.objeto) continue;
        // Evita duplicar células escravas de footprints multi-tile
        if (cell.bloqueado && cell.ancora && (cell.ancora.x !== gx || cell.ancora.y !== gy)) {
          continue;
        }

        const def = this.getEmitterDefinition(cell.objeto);
        if (!def) continue;

        const level = Math.max(1, Math.min(3, Number(cell.nivel) || 1));
        const radius = this.calculateEffectiveRadius(def.baseRadius, level);

        this.spheres.push({
          id: `sphere_${cell.objeto}_${gx}_${gy}`,
          objectId: cell.objeto,
          buildingId: cell.objeto,
          type: def.type,
          name: def.name,
          gx,
          gy,
          level,
          baseRadius: def.baseRadius,
          radius,
          activationDistance: Number((radius * 0.7).toFixed(2)),
          curve: def.curve || "smoothstep",
          color: def.color,
          fillColor: def.fillColor,
          soulProtection: def.soulProtection || 0,
          visionBoost: def.visionBoost || 0,
          minSpeedBonus: def.minSpeedBonus || 0,
          maxSpeedBonus: def.maxSpeedBonus || 0
        });
      }
    }

    return this.spheres;
  }

  /**
   * Busca a esfera de influência ancorada na raiz (gx, gy)
   */
  getSphereAtRoot(gx, gy) {
    const rx = Number(gx);
    const ry = Number(gy);
    return this.spheres.find((s) => s.gx === rx && s.gy === ry) || null;
  }

  /**
   * Registra ou atualiza uma esfera de influência para um edifício em (gx, gy)
   */
  registerSphere(gx, gy, objectId, level = 1) {
    const def = this.getEmitterDefinition(objectId);
    if (!def) return null;
    const existingIdx = this.spheres.findIndex((s) => s.gx === Number(gx) && s.gy === Number(gy));
    if (existingIdx !== -1) {
      this.spheres.splice(existingIdx, 1);
    }
    return this.addSphere({ gx, gy, objectId, level });
  }

  /**
   * Retorna o resumo textual canônico da Aura Ativa para o Visor de Essência (InspecaoModal)
   */
  getAuraSummaryForBuilding(objectId, level = 1) {
    const def = this.getEmitterDefinition(objectId);
    if (!def) return null;
    const radius = this.calculateEffectiveRadius(def.baseRadius, level);
    let effectLabel = def.name;
    if (def.type === "butcher_mass") {
      const pct = Math.round((def.minSpeedBonus || 0.25) * 100);
      effectLabel = `Frenesi Visceral +${pct}%`;
    } else if (def.type === "soul_dissipation") {
      effectLabel = `Dissipação de Sede de Almas -100%`;
    } else if (def.type === "abyssal_vigilance") {
      const pctVis = Math.round((def.visionBoost || 1.0) * 100);
      effectLabel = `Vigilância Abissal +${pctVis}% Visão`;
    } else if (def.type === "sovereign_architect") {
      const pct = Math.round((def.minSpeedBonus || 0.25) * 100);
      effectLabel = `Soberania do Arquiteto +${pct}%`;
    }
    return {
      name: def.name,
      type: def.type,
      radius,
      effectLabel,
      formatted: `Aura: ${effectLabel} (Raio ${radius.toFixed(1)}m)`
    };
  }

  /**
   * Registra manualmente uma esfera de influência (útil para triggers customizados ou testes)
   */
  addSphere(config) {
    if (!config) return null;
    const def = this.getEmitterDefinition(config.objectId || config.id) || EMITTER_DEFINITIONS.worship_totem;
    const level = Math.max(1, Math.min(3, Number(config.level || config.nivel) || 1));
    const baseRadius = Number(config.baseRadius || config.radius) || def.baseRadius;
    const radius = config.radius !== undefined && !config.level && !config.nivel
      ? Number(config.radius)
      : this.calculateEffectiveRadius(baseRadius, level);

    const sphere = {
      id: config.id || `sphere_${config.objectId || "custom"}_${config.gx ?? 0}_${config.gy ?? 0}`,
      objectId: config.objectId || config.id || "worship_totem",
      buildingId: config.objectId || config.id || "worship_totem",
      type: config.type || def.type,
      name: config.name || def.name,
      gx: Number(config.gx ?? config.rx ?? 0),
      gy: Number(config.gy ?? config.ry ?? 0),
      level,
      baseRadius,
      radius,
      activationDistance: Number(config.activationDistance || (radius * 0.7)),
      curve: config.curve || def.curve || "smoothstep",
      color: config.color || def.color,
      fillColor: config.fillColor || def.fillColor,
      soulProtection: config.soulProtection ?? def.soulProtection ?? 0,
      visionBoost: config.visionBoost ?? def.visionBoost ?? 0,
      minSpeedBonus: config.minSpeedBonus ?? def.minSpeedBonus ?? 0,
      maxSpeedBonus: config.maxSpeedBonus ?? def.maxSpeedBonus ?? 0
    };

    this.spheres.push(sphere);
    return sphere;
  }

  /**
   * Limpa todas as esferas indexadas
   */
  clearSpheres() {
    this.spheres = [];
  }

  /**
   * Retorna todas as auras ativas sobre a coordenada fracionária ou inteira (gx, gy)
   * com interpolação contínua e multiplicadores combinados.
   * @param {number} gx Coordenada X na grade
   * @param {number} gy Coordenada Y na grade
   * @param {Array} optionalGrid Grade opcional para auto-rebuild caso spheres esteja vazia
   * @returns {{
   *   gx: number,
   *   gy: number,
   *   activeAuras: Array,
   *   auras: Array,
   *   weight: number,
   *   maxWeight: number,
   *   speedMultiplier: number,
   *   soulProtection: number,
   *   visionBoost: number,
   *   hasButcherAura: boolean,
   *   hasSovereignAura: boolean,
   *   hasTotemAura: boolean,
   *   hasVigilanceAura: boolean
   * }}
   */
  getInfluenceAt(gx, gy, optionalGrid = null) {
    if (optionalGrid) {
      this.rebuildSpheresFromWorld(optionalGrid);
    } else if (this.spheres.length === 0 && this.lastGridRef) {
      this.rebuildSpheresFromWorld(this.lastGridRef);
    }

    const px = Number(gx) || 0;
    const py = Number(gy) || 0;
    const activeAuras = [];

    let maxWeight = 0;
    let bestSpeedBonus = 0;
    let totalSoulProtection = 0;
    let totalVisionBoost = 0;

    let hasButcherAura = false;
    let hasSovereignAura = false;
    let hasTotemAura = false;
    let hasVigilanceAura = false;

    for (const s of this.spheres) {
      const dx = px - s.gx;
      const dy = py - s.gy;
      const dist = Math.hypot(dx, dy);

      if (dist < s.radius) {
        const { rawWeight, weight } = this.calculateWeight(dist, s.radius, s.curve);
        if (rawWeight <= 0) continue;

        // Bônus de velocidade dentro do raio:
        // Para butcher_table / cowking / nexus / temple: interpola de +25% (borda) até +50% (centro)
        const speedBonus = s.maxSpeedBonus > 0
          ? s.minSpeedBonus + (s.maxSpeedBonus - s.minSpeedBonus) * weight
          : 0;

        const soulProt = s.soulProtection * weight;
        const visBoost = s.visionBoost * weight;

        if (weight > maxWeight) maxWeight = weight;
        if (speedBonus > bestSpeedBonus) bestSpeedBonus = speedBonus;
        totalSoulProtection = Math.min(2.0, totalSoulProtection + soulProt);
        totalVisionBoost = Math.min(3.0, totalVisionBoost + visBoost);

        if (s.type === "butcher_mass") hasButcherAura = true;
        if (s.type === "sovereign_architect") hasSovereignAura = true;
        if (s.type === "soul_dissipation") hasTotemAura = true;
        if (s.type === "abyssal_vigilance") hasVigilanceAura = true;

        activeAuras.push({
          id: s.id,
          objectId: s.objectId,
          type: s.type,
          name: s.name,
          gx: s.gx,
          gy: s.gy,
          level: s.level,
          radius: s.radius,
          distance: Number(dist.toFixed(4)),
          rawWeight,
          weight,
          speedBonus: Number(speedBonus.toFixed(4)),
          soulProtection: Number(soulProt.toFixed(4)),
          visionBoost: Number(visBoost.toFixed(4)),
          color: s.color
        });
      }
    }

    activeAuras.sort((a, b) => a.distance - b.distance);

    const speedMultiplier = Number((1.0 + bestSpeedBonus).toFixed(4));

    return {
      gx: px,
      gy: py,
      activeAuras,
      auras: activeAuras,
      weight: Number(maxWeight.toFixed(4)),
      maxWeight: Number(maxWeight.toFixed(4)),
      speedMultiplier,
      soulProtection: Number(totalSoulProtection.toFixed(4)),
      visionBoost: Number(totalVisionBoost.toFixed(4)),
      hasButcherAura,
      hasSovereignAura,
      hasTotemAura,
      hasVigilanceAura
    };
  }

  /**
   * Desenha no Canvas 2D o anel rúnico isométrico 2:1 (elipse projetada) da esfera de influência
   * quando uma estrutura emissora é inspecionada ou selecionada.
   * @param {CanvasRenderingContext2D} ctx Contexto 2D do Canvas
   * @param {Function|object} gxToIso Função conversora (gx, gy) => {x, y} ou objeto com isoX/isoY
   * @param {object} cam Estado da câmera ({ x, y, zoom })
   * @param {object|null} selectedCell Célula selecionada/inspecionada ({ x, y } ou { gx, gy })
   */
  renderInfluenceOverlay(ctx, gxToIso = null, cam = { x: 0, y: 0, zoom: 1 }, selectedCell = null) {
    if (!ctx) return 0;

    const projectIso = (gx, gy) => {
      if (typeof gxToIso === "function") {
        const res = gxToIso(gx, gy);
        if (res && typeof res === "object") return res;
      } else if (gxToIso && typeof gxToIso.isoX === "function" && typeof gxToIso.isoY === "function") {
        return { x: gxToIso.isoX(gx, gy), y: gxToIso.isoY(gx, gy) };
      }
      return { x: gxToIsoX(gx, gy), y: gxToIsoY(gx, gy) };
    };

    const selX = selectedCell ? (selectedCell.gx ?? selectedCell.x ?? null) : null;
    const selY = selectedCell ? (selectedCell.gy ?? selectedCell.y ?? null) : null;

    const targets = (selX !== null && selY !== null)
      ? this.spheres.filter(s => s.gx === selX && s.gy === selY)
      : this.spheres;

    let drawnCount = 0;

    for (const s of targets) {
      const center = projectIso(s.gx, s.gy);
      const cx = center.x;
      const cy = center.y + TILE_H / 2;

      // Projeção Isométrica 2:1: raio horizontal = R * (TILE_W / 2), raio vertical = R * (TILE_H / 2)
      const rx = s.radius * (TILE_W / 2);
      const ry = s.radius * (TILE_H / 2);
      const innerRx = rx * 0.7;
      const innerRy = ry * 0.7;

      ctx.save();

      // 1. Preenchimento suave da zona de influência
      ctx.fillStyle = s.fillColor || "rgba(76, 222, 128, 0.10)";
      ctx.beginPath();
      if (typeof ctx.ellipse === "function") {
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, rx, 0, Math.PI * 2);
      }
      ctx.fill();

      // 2. Anel externo sólido rúnico 2:1
      ctx.strokeStyle = s.color || "rgba(76, 222, 128, 0.65)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      if (typeof ctx.ellipse === "function") {
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, rx, 0, Math.PI * 2);
      }
      ctx.stroke();

      // 3. Anel interno de ativação (tracejado)
      if (typeof ctx.setLineDash === "function") {
        ctx.setLineDash([6, 4]);
      }
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (typeof ctx.ellipse === "function") {
        ctx.ellipse(cx, cy, innerRx, innerRy, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, innerRx, 0, Math.PI * 2);
      }
      ctx.stroke();
      if (typeof ctx.setLineDash === "function") {
        ctx.setLineDash([]);
      }

      ctx.restore();
      drawnCount++;
    }

    return drawnCount;
  }
}

export const InfluenceSphereSystem = new InfluenceSphereSystemClass();

EngineRegistry.register("InfluenceSphere", InfluenceSphereSystem);
EngineRegistry.register("influenceSphere", InfluenceSphereSystem);
