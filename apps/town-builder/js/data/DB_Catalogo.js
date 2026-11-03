/**
 * VOID_OS DB_Catalogo
 * Catálogo dos 40 elementos físicos e terrains canônicos.
 */

export const CATALOGO = {
  // 1. INFRAESTRUTURA
  shack: {
    id: "shack",
    nome: "Cela Santuário",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 36,
    desc: "Habitação simples. Cada cela abriga exatamente 1 criatura soberana.",
    pop: 1,
    casta: "servical",
    corCasta: "#d97706"
  },
  stockpile: {
    id: "stockpile",
    nome: "Câmara dos Despojos",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 34,
    desc: "Armazenamento logístico (+5 Provisões)."
  },
  granary: {
    id: "granary",
    nome: "Celeiro Rústico",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 36,
    desc: "Armazém para secagem de grãos e fardos (+4 Provisões)."
  },
  cottage: {
    id: "cottage",
    nome: "Cottage da Vila",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 38,
    desc: "Residência rural com chaminé ativa (+2 Colonos).",
    pop: 2,
    casta: "colono",
    corCasta: "#10b981",
    chamine: [18, -26]
  },
  tower: {
    id: "tower",
    nome: "Torre de Obsidiana",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 68,
    desc: "Vigia fortificada com ameias (+1 Vigia).",
    pop: 1,
    casta: "guarda",
    corCasta: "#94a3b8"
  },

  // 2. REFINO VISCERAL
  butcher_table: {
    id: "butcher_table",
    nome: "Talho dos Exumados",
    cat: "refino",
    tipo: "predio",
    tomo: 2,
    altura: 44,
    desc: "Desperta o Ceifador (Tier 2)! Órgão visceral de dissecção de corpos em Carne & Ossos (+50% de eficácia).",
    casta: "esfolador",
    corCasta: "#dc2626",
    chamine: [14, -30],
    faiscas: true,
    luz: [0, -12, 34, "rgba(220,38,38,0.7)"]
  },
  sawmill: {
    id: "sawmill",
    nome: "Câmara Rúnica",
    cat: "refino",
    tipo: "predio",
    tomo: 2,
    altura: 46,
    desc: "Forja rúnica onde a matéria-prima é refinada sob calor místico.",
    casta: "forjador",
    corCasta: "#ea580c",
    chamine: [16, -28],
    faiscas: true,
    animado: true,
    luz: [0, -10, 38, "rgba(234,88,12,0.7)"]
  },
  blacksmith: {
    id: "blacksmith",
    nome: "Forja Vulcânica",
    cat: "refino",
    tipo: "predio",
    tomo: 2,
    altura: 42,
    desc: "Forja viva com brasas incandescentes e faíscas.",
    chamine: [16, -28],
    faiscas: true,
    animado: true,
    luz: [0, -10, 38, "rgba(255,140,40,0.65)"]
  },
  windmill: {
    id: "windmill",
    nome: "Moinho de Trigo",
    cat: "refino",
    tipo: "predio",
    tomo: 2,
    altura: 56,
    desc: "Moinho com pás giratórias contínuas (+5 Provisões).",
    animado: true
  },

  // 3. MAGIA & ÂNCORAS
  nexus: {
    id: "nexus",
    nome: "Fonte Primordial (Nexus)",
    cat: "magic",
    tipo: "predio",
    tomo: 3,
    altura: 80,
    desc: "Coração do Domínio. Catalisa a Essência Pura dos Guardiões Ascensos (+1 Essência extra).",
    luz: [0, -32, 60, "rgba(192,132,252,0.85)"],
    alma: 10
  },
  temple: {
    id: "temple",
    nome: "Templo da Devoção",
    cat: "magic",
    tipo: "predio",
    tomo: 3,
    altura: 64,
    desc: "Desperta o Guardião Ascenso (Tier 3)! Santuário sagrado para fabricação contínua de Essência Pura.",
    casta: "sacerdote",
    corCasta: "#9333ea",
    luz: [0, -26, 45, "rgba(147,51,234,0.75)"],
    alma: 6
  },
  worship_totem: {
    id: "worship_totem",
    nome: "Totem de Adoração",
    cat: "magic",
    tipo: "objeto",
    tomo: 3,
    altura: 26,
    desc: "Âncora rúnica contra as fendas do Vazio (+2 Almas).",
    animado: true,
    luz: [0, -14, 28, "rgba(34,211,238,0.7)"],
    alma: 2
  },
  blood_altar: {
    id: "blood_altar",
    nome: "Altar de Sacrifícios",
    cat: "magic",
    tipo: "objeto",
    tomo: 3,
    altura: 28,
    desc: "Piscina de Sangue primordial (+5 Almas, canalização cósmica).",
    animado: true,
    luz: [0, -10, 36, "rgba(220,38,38,0.75)"],
    alma: 5,
    vazio: 8
  },
  soul_well: {
    id: "soul_well",
    nome: "Poço de Almas",
    cat: "magic",
    tipo: "objeto",
    tomo: 3,
    altura: 24,
    desc: "Vórtice espectral de onde emana a essência pura (+4 Almas).",
    animado: true,
    luz: [0, -8, 32, "rgba(34,211,238,0.65)"],
    alma: 4
  },

  // 4. LEGIÃO IMORTAL
  crypt: {
    id: "crypt",
    nome: "Cripta de Ossos",
    cat: "legiao",
    tipo: "predio",
    tomo: 3,
    altura: 48,
    desc: "Tumba militar profana. Desperta guardiões e reforça os abrigos.",
    pop: 4,
    casta: "falange",
    corCasta: "#e2e8f0",
    luz: [0, -18, 38, "rgba(74,222,128,0.65)"]
  },
  void_obelisk: {
    id: "void_obelisk",
    nome: "Monólito do Vazio",
    cat: "legiao",
    tipo: "predio",
    tomo: 3,
    altura: 72,
    desc: "Cristal pulsante da fenda interplanar que guia os Guardiões Ascensos.",
    animado: true,
    luz: [0, -42, 50, "rgba(192,132,252,0.8)"],
    alma: 8,
    vazio: 12
  },
  void_gate: {
    id: "void_gate",
    nome: "Portal das Fendas",
    cat: "legiao",
    tipo: "objeto",
    tomo: 3,
    altura: 38,
    desc: "Arcada interplanar guardada pela Vontade do Lorde.",
    animado: true,
    luz: [0, -16, 40, "rgba(168,85,247,0.7)"],
    vazio: 10
  },
  bone_wall: {
    id: "bone_wall",
    nome: "Muralha de Ossos",
    cat: "legiao",
    tipo: "objeto",
    tomo: 2,
    altura: 26,
    desc: "Paredão maciço de costelas e crânios. Fonte e defesa.",
    vazio: 2
  },
  gate: {
    id: "gate",
    nome: "Portão Nobre de Ferro",
    cat: "legiao",
    tipo: "objeto",
    tomo: 3,
    altura: 32,
    desc: "Arcada de granito com grade levadiça levada pela legião."
  },

  // 5. TERRENOS
  dark_grass: {
    id: "dark_grass",
    nome: "Relva Sombria (Ato I)",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 1,
    desc: "Vegetação densa e úmida típica da Floresta Negra."
  },
  corrupted_soil: {
    id: "corrupted_soil",
    nome: "Solo Abissal (Ato III)",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 3,
    desc: "Terra escura com fissuras de energia carmesim e matéria do Vazio.",
    vazio: 2
  },
  grass: {
    id: "grass",
    nome: "Gramado Verde",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 1,
    desc: "Vegetação viva dos limites do império."
  },
  dirt: {
    id: "dirt",
    nome: "Terra Batida",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 1,
    desc: "Solo rústico preparado para cultivo ou caminhos de servos."
  },
  sand: {
    id: "sand",
    nome: "Areia Dourada",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 1,
    desc: "Faixa litorânea ou terreno sedimentar."
  },
  snow: {
    id: "snow",
    nome: "Neve Nórdica",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 1,
    desc: "Manto gélido das montanhas esquecidas."
  },
  rock: {
    id: "rock",
    nome: "Encosta Rochosa",
    cat: "terrenos",
    tipo: "terreno",
    tomo: 1,
    desc: "Platô de pedregulho e minério vil."
  },

  // 6. ÁGUAS & VIAS
  cobblestone: {
    id: "cobblestone",
    nome: "Calçada de Pedra",
    cat: "aguas",
    tipo: "terreno",
    tomo: 1,
    desc: "Pavimento polido. Via prioritária para os passos dos servos."
  },
  water_deep: {
    id: "water_deep",
    nome: "Água Profunda",
    cat: "aguas",
    tipo: "terreno",
    tomo: 1,
    desc: "Abismo aquático com reflexos e correnteza.",
    animado: true
  },
  water_shallow: {
    id: "water_shallow",
    nome: "Rio / Canal",
    cat: "aguas",
    tipo: "terreno",
    tomo: 1,
    desc: "Água rasa com ondulações suaves.",
    animado: true
  },
  wood_bridge: {
    id: "wood_bridge",
    nome: "Ponte de Madeira",
    cat: "aguas",
    tipo: "objeto",
    tomo: 1,
    altura: 14,
    desc: "Passarela elevada para cruzar correntes e pântanos."
  },
  wall_h: {
    id: "wall_h",
    nome: "Muro Leste",
    cat: "aguas",
    tipo: "objeto",
    tomo: 1,
    altura: 24,
    desc: "Muralha de pedra com baluartes defensivos."
  },
  wall_v: {
    id: "wall_v",
    nome: "Muro Sul",
    cat: "aguas",
    tipo: "objeto",
    tomo: 1,
    altura: 24,
    desc: "Muralha de pedra para fechamento perimetral."
  },

  // 7. NATUREZA & PROPS
  pine: {
    id: "pine",
    nome: "Pinheiro da Floresta",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 44,
    desc: "Conífera de madeira negra da Floresta Negra."
  },
  oak: {
    id: "oak",
    nome: "Carvalho Ancestral",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 42,
    desc: "Árvore frondosa que desafia a entropia do Vazio."
  },
  fountain: {
    id: "fountain",
    nome: "Fonte das Almas",
    cat: "natureza",
    tipo: "objeto",
    tomo: 3,
    altura: 26,
    desc: "Monumento imperial com jorro d'água cristalina (+1 Alma).",
    animado: true,
    alma: 1
  },
  lantern: {
    id: "lantern",
    nome: "Poste com Fogo",
    cat: "natureza",
    tipo: "objeto",
    tomo: 2,
    altura: 24,
    desc: "Luminária de ferro fundido com chama crepitante.",
    animado: true,
    luz: [0, -21, 34, "rgba(255,179,0,0.7)"]
  },
  crates: {
    id: "crates",
    nome: "Carga de Provisões",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 16,
    desc: "Barris e caixas com espólios recuperados."
  },
  graveyard: {
    id: "graveyard",
    nome: "Cripta Ancestral",
    cat: "natureza",
    tipo: "objeto",
    tomo: 2,
    altura: 18,
    desc: "Lápides e cruzes cobertas de líquen (+2 Almas).",
    alma: 2,
    vazio: 2
  },
  flowers: {
    id: "flowers",
    nome: "Flores Silvestres",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 8,
    desc: "Pequenas flores que brotam na beira dos caminhos."
  },
  rocks_deco: {
    id: "rocks_deco",
    nome: "Penedo Natural",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 12,
    desc: "Agrupamento de pedras e afloramento rochoso."
  },
  stump: {
    id: "stump",
    nome: "Cepo de Madeira",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 10,
    desc: "Toco residual de árvore abatida. Drena a última seiva de madeira (+1 🪵) e deixa o solo pronto para germinação."
  }
};
