/**
 * VOID_OS DB_Bits
 * Registro Canônico dos Bits de Evolução (Marcos de Produção Acumulada).
 * Cada entrega de recurso alimenta o acumulador vitalício; ao atingir a meta X,
 * o Bit acende permanentemente e destrava estruturas específicas no Catálogo.
 */

export const BITS_EVOLUCAO = [
  {
    id: "bit_madeira_15",
    nome: "Bit I · Fardo de Toras Negras",
    recurso: "madeira",
    icone: "🪵",
    meta: 15,
    desbloqueia: ["stockpile", "lantern", "infra_camara_despojos_era1_nv2"],
    desc: "Acumular 15 Madeiras destrava Câmara dos Despojos e Poste com Fogo."
  },
  {
    id: "bit_madeira_40",
    nome: "Bit II · Vigas da Serraria Rúnica",
    recurso: "madeira",
    icone: "🪵",
    meta: 40,
    desbloqueia: ["sawmill", "tower", "windmill", "butcher_table", "poi_torre_vigia_obsidiana_era1_nv2"],
    desc: "Acumular 40 Madeiras destrava Talho dos Exumados, Câmara Rúnica, Moinho e Torre de Obsidiana."
  },
  {
    id: "bit_carne_20",
    nome: "Bit III · Desossa Primordial",
    recurso: "carneOssos",
    icone: "🦴",
    meta: 20,
    desbloqueia: ["bone_wall", "graveyard", "infra_granja_visceral_era1_nv2"],
    desc: "Acumular 20 Carne & Ossos destrava Muralha de Ossos, Cemitério e Granja Visceral."
  },
  {
    id: "bit_carne_55",
    nome: "Bit IV · Forja de Medula e Aço",
    recurso: "carneOssos",
    icone: "🦴",
    meta: 55,
    desbloqueia: ["blacksmith", "crypt", "militar_caserna_legiao_era1_nv2"],
    desc: "Acumular 55 Carne & Ossos destrava Forja Vulcânica e Cripta de Ossos."
  },
  {
    id: "bit_essencia_15",
    nome: "Bit V · Condensação do Éter",
    recurso: "essencia",
    icone: "✨",
    meta: 15,
    desbloqueia: ["soul_well", "worship_totem", "blood_altar"],
    desc: "Acumular 15 Essências Puras destrava Poço de Almas, Totem e Altar de Sacrifícios."
  },
  {
    id: "bit_essencia_40",
    nome: "Bit VI · Ruptura do Véu Abissal",
    recurso: "essencia",
    icone: "✨",
    meta: 40,
    desbloqueia: ["void_obelisk", "void_gate", "nexus", "temple"],
    desc: "Acumular 40 Essências Puras destrava Monólito do Vazio, Portal das Fendas e Templo."
  }
];

/**
 * Mapa rápido itemId -> bit que o destrava
 */
export const MAPA_ITEM_BIT = (() => {
  const m = new Map();
  for (const b of BITS_EVOLUCAO) {
    for (const itemId of b.desbloqueia) {
      m.set(itemId, b);
    }
  }
  return m;
})();
