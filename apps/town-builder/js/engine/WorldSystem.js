/**
 * VOID_OS WorldSystem
 * Geometria Isométrica 2:1, Matriz de Terrenos do Reino e Navegabilidade.
 * Protocolo do Arquiteto do Vazio.
 */

import { VoidStorage } from "../core/VoidStorage.js";
import { PathfinderSystem } from "./PathfinderSystem.js";

export const GRID_SIZE = 24;
export const TILE_W = 64;
export const TILE_H = 32;
export const STORAGE_KEY = "void_os_town_builder_necro_lore_v3";

/**
 * Converte coordenadas de grade (gx, gy) em coordenadas isométricas cartesianas (X)
 */
export function gxToIsoX(gx, gy) {
  return (gx - gy) * (TILE_W / 2);
}

/**
 * Converte coordenadas de grade (gx, gy) em coordenadas isométricas cartesianas (Y)
 */
export function gxToIsoY(gx, gy) {
  return (gx + gy) * (TILE_H / 2);
}

/**
 * Converte coordenadas de grade (gx, gy) no par isométrico 2:1 { x, y }
 */
export function gxToIso(gx, gy) {
  return {
    x: gxToIsoX(gx, gy),
    y: gxToIsoY(gx, gy)
  };
}

export const isoX = gxToIsoX;
export const isoY = gxToIsoY;

/**
 * Projeta coordenadas de tela em coordenadas da grade isométrica
 */
export function screenToIso(sx, sy) {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  const x = (sx / halfW + sy / halfH) / 2;
  const y = (sy / halfH - sx / halfW) / 2;
  return { x: Math.floor(x), y: Math.floor(y) };
}

/**
 * Verifica se a célula do mapa é caminhável para servos e criaturas
 */
export function ehCelulaCaminhavel(x, y, grid) {
  if (!grid || x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return false;
  const c = grid[x][y];
  if (!c) return false;
  if (c.terreno === "void") return false;
  if (c.bloqueado) return false;
  if (c.objeto === "wood_bridge" || c.objeto === "gate" || c.objeto === "flowers") return true;
  if (c.terreno && c.terreno.startsWith("water")) return false;
  if (!c.objeto) return true;
  return false;
}

/**
 * Verifica se a célula é uma via de trânsito prioritário (estrada de pedra ou terra)
 */
export function ehViaPreferencial(x, y, grid) {
  if (!grid || x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return false;
  const c = grid[x][y];
  if (!c) return false;
  return c.terreno === "cobblestone" || c.terreno === "dirt" || c.objeto === "wood_bridge" || c.objeto === "gate";
}

/**
 * Verifica se existe determinado edifício construído na grade
 */
export function gridTemObjeto(idObjeto, grid) {
  if (!grid) return false;
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (grid[x] && grid[x][y] && grid[x][y].objeto === idObjeto) return true;
    }
  }
  return false;
}

/**
 * Cria uma nova matriz de grade padrão
 */
export function criarGridVazio(size = GRID_SIZE) {
  const novoGrid = [];
  for (let x = 0; x < size; x++) {
    novoGrid[x] = [];
    for (let y = 0; y < size; y++) {
      novoGrid[x][y] = {
        terreno: "dark_grass",
        objeto: null,
        elevacao: 0,
        faseAnim: Math.random() * Math.PI * 2,
        nivel: 1
      };
    }
  }
  WorldSystem.activeGrid = novoGrid;
  WorldSystem.grid = novoGrid;
  return novoGrid;
}

/**
 * Salva a grade no VoidStorage (DexieDB) com espelho síncrono no localStorage
 * e invalida o cache de rotas do Pathfinder
 */
export function salvarNoStorage(grid, key = STORAGE_KEY) {
  try {
    if (Array.isArray(grid)) {
      WorldSystem.activeGrid = grid;
      WorldSystem.grid = grid;
    }
    VoidStorage.salvarGrid(grid);
    PathfinderSystem.invalidarCache();
  } catch (err) {
    console.warn("[WorldSystem] Erro ao salvar grade:", err);
  }
}

/**
 * Carrega a grade do VoidStorage / localStorage
 */
export function carregarDoStorage(key = STORAGE_KEY, size = GRID_SIZE) {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === size) {
          return parsed;
        }
      }
    }
    const memGrid = VoidStorage._memoryStore?.get("grid_active");
    if (Array.isArray(memGrid) && memGrid.length === size) {
      return memGrid;
    }
  } catch (err) {
    console.warn("[WorldSystem] Erro ao carregar grade:", err);
  }
  return null;
}

/**
 * Ciclo Digestivo da Flora: regenera árvores e flora colhidas a partir de sementes incubadas no solo
 */
export function atualizarRegeneracaoFlora(grid, dt, spawnParticula = null, isoX = null, isoY = null, gridSize = GRID_SIZE) {
  if (!grid) return;
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const c = grid[x][y];
      if (!c) continue;

      // Se há uma semente em incubação no solo sem objeto obstruindo
      if (c.sementeTimer > 0) {
        c.sementeTimer -= dt;
        if (c.sementeTimer <= 0) {
          c.sementeTimer = 0;
          if (!c.objeto) {
            // Brota a nova árvore vegetal (Tier 1 Soberano: renovável na periferia)
            const opcoesTier1 = ["arvore_floresta_08", "arvore_floresta_09", "arvore_floresta_10"];
            const novoTipo = c.sementeTipo || opcoesTier1[Math.floor(Math.random() * opcoesTier1.length)];
            c.objeto = novoTipo;
            c.cargasFlora = 2;
            c.sementeTipo = null;

            if (spawnParticula && isoX && isoY) {
              const rxIso = isoX(x, y);
              const ryIso = isoY(x, y);
              spawnParticula(rxIso, ryIso, 0, -18, 0.6, 2.5, "ouro");
            }
          }
        }
      }
    }
  }
}

export const WorldSystem = {
  GRID_SIZE,
  TILE_W,
  TILE_H,
  STORAGE_KEY,
  activeGrid: null,
  grid: null,
  gxToIso,
  gxToIsoX,
  gxToIsoY,
  isoX,
  isoY,
  screenToIso,
  ehCelulaCaminhavel,
  ehViaPreferencial,
  gridTemObjeto,
  criarGridVazio,
  salvarNoStorage,
  carregarDoStorage,
  atualizarRegeneracaoFlora
};
