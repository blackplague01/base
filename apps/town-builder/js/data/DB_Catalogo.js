/**
 * VOID_OS DB_Catalogo · O CÓDICE CANÔNICO DO DOMÍNIO (ATO I)
 * Contrato Ontológico Estrito: Exatamente os 23 slots funcionais do Ato I.
 * Todos os artefatos estranhos ao Ato I foram expurgados definitivamente.
 */

import { CATALOGO_ATO1_FLORESTA } from './catalogo_ato1_floresta.js';

export const CATALOGO = {};

// Injeta os 23 slots canônicos do Ato I ordenados por ordemCusto
const _entries = Object.entries(CATALOGO_ATO1_FLORESTA).sort(
  (a, b) => (a[1].ordemCusto || 0) - (b[1].ordemCusto || 0)
);

for (const [k, v] of _entries) {
  CATALOGO[k] = v;
}

// Canonização de Luzes e Vigília Noturna para os itens ativos do Ato I
if (CATALOGO.post_lantern && !CATALOGO.post_lantern.luz) {
  CATALOGO.post_lantern.tipoLuz = "luminaria";
  CATALOGO.post_lantern.luz = [0, -10, 26, "rgba(255,179,0,0.85)"];
}
if (CATALOGO.torre_vigia_floresta && !CATALOGO.torre_vigia_floresta.luz) {
  CATALOGO.torre_vigia_floresta.tipoLuz = "vigilia";
  CATALOGO.torre_vigia_floresta.luz = [0, -38, 42, "rgba(245,158,11,0.75)"];
}
if (CATALOGO.sanctuary && !CATALOGO.sanctuary.luz) {
  CATALOGO.sanctuary.tipoLuz = "magico";
  CATALOGO.sanctuary.luz = [0, -10, 30, "#38bdf8"];
}
if (CATALOGO.sawmill && !CATALOGO.sawmill.luz) {
  CATALOGO.sawmill.tipoLuz = "magico";
  CATALOGO.sawmill.luz = [0, -18, 38, "rgba(168,85,247,0.75)"];
}
if (CATALOGO.pumpkin_orange_jackolantern && !CATALOGO.pumpkin_orange_jackolantern.luz) {
  CATALOGO.pumpkin_orange_jackolantern.tipoLuz = "magico";
  CATALOGO.pumpkin_orange_jackolantern.luz = [0, -4, 20, "rgba(251,146,60,0.7)"];
}

// ═══════════════════════════════════════════════════════════════════════════
// ÂNCORAS ONTOLÓGICAS DE COMPATIBILIDADE INTERNA (OCULTAS NO CÓDICE VISUAL)
// Mapeiam identificadores legados do motor diretamente para os slots do Ato I
// garantindo que Drawer/Códice exibam EXATAMENTE os 23 slots canônicos.
// ═══════════════════════════════════════════════════════════════════════════
export const ALIASES_CANONICOS = {
  shack: "cabana_pioneira_floresta",
  cottage: "casa_enxaimel_floresta",
  stockpile: "celeiro_graos_floresta",
  granary: "celeiro_graos_floresta",
  tower: "torre_vigia_floresta",
  lantern: "post_lantern",
  gate: "fence_gate",
  butcher_table: "sawmill",
  cowking: "sanctuary",
  shrine: "sanctuary",
  coffin: "sanctuary",
  poi_nucleo_senhorial_era1_nv1: "sanctuary",
  pine: "arvore_floresta_08",
  oak: "arvore_floresta_01",
  tree_pine: "arvore_floresta_08",
  tree_oak: "arvore_floresta_01",
  prop_agrupamento_rochas_abissais: "rocks_deco",
  bone_wall: "fence_gate",
  void_obelisk: "sanctuary"
};

for (const [alias, canonicalId] of Object.entries(ALIASES_CANONICOS)) {
  if (CATALOGO[canonicalId]) {
    CATALOGO[alias] = {
      ...CATALOGO[canonicalId],
      id: alias,
      tomo: alias === "void_obelisk" ? 3 : (alias === "bone_wall" ? 2 : CATALOGO[canonicalId].tomo),
      pop: (alias === "shack" || alias === "cottage") ? 3 : (alias === "granary" || alias === "stockpile" ? undefined : CATALOGO[canonicalId].pop),
      ocultoNoCatalogo: true
    };
  }
}

// Re-ordena deterministicamente todas as entradas (canônicas e compatibilidade) por ordem de custo
const _sortedKeys = Object.keys(CATALOGO).sort(
  (a, b) => (CATALOGO[a].ordemCusto || 0) - (CATALOGO[b].ordemCusto || 0)
);
const _tempMap = { ...CATALOGO };
for (const k of Object.keys(CATALOGO)) {
  delete CATALOGO[k];
}
for (const k of _sortedKeys) {
  CATALOGO[k] = _tempMap[k];
}
