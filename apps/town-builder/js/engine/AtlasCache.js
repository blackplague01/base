/**
 * VOID_OS AtlasCache
 * Sistema de pré-renderização offscreen para blocos e terrenos estáticos.
 * Converte chamadas de desenho repetitivas em consultas O(1) com drawImage.
 */

export const AtlasCache = {
  terrenos: new Map(),
  objetos: new Map(),

  /**
   * Inicializa o dicionário de cache offscreen
   */
  init(CATALOGO, TILE_W = 64, TILE_H = 32, desenharTileTerrenoVetorial, desenharObjetoVetorial) {
    if (typeof document === "undefined") return;

    this.terrenos.clear();
    this.objetos.clear();

    const tiposTerreno = ["grass", "dark_grass", "dirt", "sand", "snow", "rock", "cobblestone", "corrupted_soil"];
    for (const t of tiposTerreno) {
      const cv = document.createElement("canvas");
      cv.width = TILE_W + 8;
      cv.height = TILE_H + 16;
      const cx = cv.getContext("2d");
      if (desenharTileTerrenoVetorial) {
        desenharTileTerrenoVetorial(cx, (TILE_W + 8) / 2, 2, t, 0);
      }
      this.terrenos.set(t, cv);
    }

    if (CATALOGO) {
      for (const item of Object.values(CATALOGO)) {
        if (item.tipo !== "terreno" && !item.animado) {
          const cv = document.createElement("canvas");
          cv.width = 80;
          cv.height = 110;
          const cx = cv.getContext("2d");
          if (desenharObjetoVetorial) {
            desenharObjetoVetorial(cx, 40, 92 - TILE_H / 2, item.id, 0, 0);
          }
          this.objetos.set(item.id, cv);
        }
      }
    }
  }
};
