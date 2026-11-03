/**
 * VOID_OS WorldSystem
 * Geometria Isométrica 2:1, Matriz de Terrenos do Reino e Navegabilidade.
 * Protocolo do Arquiteto do Vazio.
 */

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
  return novoGrid;
}

/**
 * Salva a grade no localStorage
 */
export function salvarNoStorage(grid, key = STORAGE_KEY) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(key, JSON.stringify(grid));
  } catch (err) {
    console.warn("[WorldSystem] Erro ao salvar grade:", err);
  }
}

/**
 * Carrega a grade do localStorage
 */
export function carregarDoStorage(key = STORAGE_KEY, size = GRID_SIZE) {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === size) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn("[WorldSystem] Erro ao carregar grade:", err);
  }
  return null;
}

export const WorldSystem = {
  GRID_SIZE,
  TILE_W,
  TILE_H,
  STORAGE_KEY,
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
  carregarDoStorage
};
