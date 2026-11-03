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
    corCasta: "#d97706",
    proximaEvolucao: "cottage",
    custoEvolucao: { madeira: 25, carneOssos: 15, essencia: 0 }
  },
  stockpile: {
    id: "stockpile",
    nome: "Câmara dos Despojos",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 34,
    desc: "Armazenamento logístico (+5 Provisões).",
    proximaEvolucao: "infra_camara_despojos_era1_nv2",
    custoEvolucao: { madeira: 35, carneOssos: 20, essencia: 0 }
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
    chamine: [18, -26],
    proximaEvolucao: "infra_mansao_abissal_tipo1_era2_nv1",
    custoEvolucao: { madeira: 50, carneOssos: 30, essencia: 10 }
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
    corCasta: "#94a3b8",
    proximaEvolucao: "poi_torre_vigia_obsidiana_era1_nv2",
    custoEvolucao: { madeira: 40, carneOssos: 25, essencia: 5 }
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
    alma: 6,
    proximaEvolucao: "magia_templo_primordial_era2_nv1",
    custoEvolucao: { madeira: 60, carneOssos: 40, essencia: 25 }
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
  },

  // 8. LINHAGENS EVOLUTIVAS FBX (Substituição Progressiva)
  // Linhagem A: Habitações dos Servos
  infra_cela_habitacao_tipo1_era1_nv1: {
    id: "infra_cela_habitacao_tipo1_era1_nv1",
    nome: "Cela dos Servos I",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 36,
    desc: "Acomoda 1 servo. Pode ser aprimorada e substituída pela Cela Enxaimel.",
    pop: 1,
    casta: "servical",
    corCasta: "#d97706",
    fbx: "infra_cela_habitacao_tipo1_era1_nv1.fbx",
    proximaEvolucao: "infra_cela_habitacao_tipo1_era1_nv2",
    custoEvolucao: { madeira: 25, carneOssos: 15, essencia: 0 }
  },
  infra_cela_habitacao_tipo1_era1_nv2: {
    id: "infra_cela_habitacao_tipo1_era1_nv2",
    nome: "Cela Enxaimel II",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 40,
    desc: "Habitação reforçada (+2 Colonos). Substitui a cela rústica.",
    pop: 2,
    casta: "colono",
    corCasta: "#10b981",
    chamine: [16, -26],
    fbx: "infra_cela_habitacao_tipo1_era1_nv2.fbx",
    proximaEvolucao: "infra_mansao_abissal_tipo1_era2_nv1",
    custoEvolucao: { madeira: 50, carneOssos: 30, essencia: 10 }
  },
  infra_mansao_abissal_tipo1_era2_nv1: {
    id: "infra_mansao_abissal_tipo1_era2_nv1",
    nome: "Mansão Abissal III",
    cat: "infra",
    tipo: "predio",
    tomo: 3,
    altura: 52,
    desc: "Solar gótico do Vazio (+4 Aristocratas/Guardas). Ápice residencial.",
    pop: 4,
    casta: "falange",
    corCasta: "#c084fc",
    fbx: "infra_mansao_abissal_tipo1_era2_nv1.fbx"
  },

  // Linhagem B: Casernas da Legião
  militar_caserna_legiao_era1_nv1: {
    id: "militar_caserna_legiao_era1_nv1",
    nome: "Caserna da Legião I",
    cat: "legiao",
    tipo: "predio",
    tomo: 1,
    altura: 44,
    desc: "Guarnição rústica de infantaria (+2 Guardas). Treina recrutas da terra.",
    pop: 2,
    casta: "guarda",
    corCasta: "#94a3b8",
    fbx: "militar_caserna_legiao_era1_nv1.fbx",
    proximaEvolucao: "militar_caserna_legiao_era1_nv2",
    custoEvolucao: { madeira: 35, carneOssos: 25, essencia: 0 }
  },
  militar_caserna_legiao_era1_nv2: {
    id: "militar_caserna_legiao_era1_nv2",
    nome: "Caserna Blindada II",
    cat: "legiao",
    tipo: "predio",
    tomo: 2,
    altura: 50,
    desc: "Posto militar com armaria de ferro (+3 Guardas veteranos).",
    pop: 3,
    casta: "guarda",
    corCasta: "#cbd5e1",
    fbx: "militar_caserna_legiao_era1_nv2.fbx",
    proximaEvolucao: "militar_guarnicao_abissal_era2_nv1",
    custoEvolucao: { madeira: 60, carneOssos: 40, essencia: 15 }
  },
  militar_guarnicao_abissal_era2_nv1: {
    id: "militar_guarnicao_abissal_era2_nv1",
    nome: "Guarnição Abissal III",
    cat: "legiao",
    tipo: "predio",
    tomo: 3,
    altura: 64,
    desc: "Fortaleza da Legião Imortal (+5 Cavaleiros do Vazio). Ápice marcial.",
    pop: 5,
    casta: "falange",
    corCasta: "#f43f5e",
    luz: [0, -20, 42, "rgba(244,63,94,0.7)"],
    fbx: "militar_guarnicao_abissal_era2_nv1.fbx"
  },

  // Linhagem C: Bastilhas de Arqueiros
  militar_bastilha_flecheiros_era1_nv1: {
    id: "militar_bastilha_flecheiros_era1_nv1",
    nome: "Bastilha de Flecheiros I",
    cat: "legiao",
    tipo: "predio",
    tomo: 1,
    altura: 42,
    desc: "Reduto de disparo rústico com seteiras de vigia.",
    pop: 1,
    casta: "guarda",
    corCasta: "#94a3b8",
    fbx: "militar_bastilha_flecheiros_era1_nv1.fbx",
    proximaEvolucao: "militar_bastilha_flecheiros_era1_nv2",
    custoEvolucao: { madeira: 30, carneOssos: 20, essencia: 0 }
  },
  militar_bastilha_flecheiros_era1_nv2: {
    id: "militar_bastilha_flecheiros_era1_nv2",
    nome: "Bastilha Reforçada II",
    cat: "legiao",
    tipo: "predio",
    tomo: 2,
    altura: 48,
    desc: "Torreão de balistas com miras ampliadas contra invasores.",
    pop: 2,
    casta: "guarda",
    corCasta: "#cbd5e1",
    fbx: "militar_bastilha_flecheiros_era1_nv2.fbx",
    proximaEvolucao: "militar_baluarte_espectral_era2_nv1",
    custoEvolucao: { madeira: 55, carneOssos: 35, essencia: 10 }
  },
  militar_baluarte_espectral_era2_nv1: {
    id: "militar_baluarte_espectral_era2_nv1",
    nome: "Baluarte Espectral III",
    cat: "legiao",
    tipo: "predio",
    tomo: 3,
    altura: 62,
    desc: "Bateria de artilharia espectral canalizada pelo Vazio.",
    pop: 3,
    casta: "falange",
    corCasta: "#38bdf8",
    luz: [0, -24, 46, "rgba(56,189,248,0.7)"],
    fbx: "militar_baluarte_espectral_era2_nv1.fbx"
  },

  // Linhagem D: Torres de Vigia
  poi_torre_vigia_obsidiana_era1_nv1: {
    id: "poi_torre_vigia_obsidiana_era1_nv1",
    nome: "Atalaia de Madeira I",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 48,
    desc: "Posto de vigia básico com escada e abrigo para sentinela.",
    pop: 1,
    casta: "guarda",
    corCasta: "#94a3b8",
    fbx: "poi_torre_vigia_obsidiana_era1_nv1.fbx",
    proximaEvolucao: "poi_torre_vigia_obsidiana_era1_nv2",
    custoEvolucao: { madeira: 35, carneOssos: 20, essencia: 0 }
  },
  poi_torre_vigia_obsidiana_era1_nv2: {
    id: "poi_torre_vigia_obsidiana_era1_nv2",
    nome: "Torre de Obsidiana II",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 60,
    desc: "Torre de pedra negra com tocha de aviso acesa (+1 Vigia).",
    pop: 1,
    casta: "guarda",
    corCasta: "#94a3b8",
    animado: true,
    luz: [0, -42, 38, "rgba(245,158,11,0.7)"],
    fbx: "poi_torre_vigia_obsidiana_era1_nv2.fbx",
    proximaEvolucao: "poi_torre_vigilante_espectro_era2_nv1",
    custoEvolucao: { madeira: 60, carneOssos: 40, essencia: 15 }
  },
  poi_torre_vigilante_espectro_era2_nv1: {
    id: "poi_torre_vigilante_espectro_era2_nv1",
    nome: "Agulha Astral III",
    cat: "infra",
    tipo: "predio",
    tomo: 3,
    altura: 78,
    desc: "Mirante astral coroado pelo olho etéreo do Vazio (+2 Vigias).",
    pop: 2,
    casta: "sacerdote",
    corCasta: "#a855f7",
    animado: true,
    luz: [0, -56, 52, "rgba(168,85,247,0.85)"],
    fbx: "poi_torre_vigilante_espectro_era2_nv1.fbx"
  },

  // Linhagem E: Centro de Comando (Town Center / Núcleo)
  poi_nucleo_senhorial_era1_nv1: {
    id: "poi_nucleo_senhorial_era1_nv1",
    nome: "Núcleo Pioneiro I",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 52,
    desc: "Coração do assentamento com fogueira senhorial e cofre inicial.",
    pop: 2,
    casta: "colono",
    corCasta: "#10b981",
    animado: true,
    luz: [0, -14, 38, "rgba(245,158,11,0.7)"],
    fbx: "poi_nucleo_senhorial_era1_nv1.fbx",
    proximaEvolucao: "poi_nucleo_senhorial_era1_nv2",
    custoEvolucao: { madeira: 60, carneOssos: 40, essencia: 10 }
  },
  poi_nucleo_senhorial_era1_nv2: {
    id: "poi_nucleo_senhorial_era1_nv2",
    nome: "Salão Senhorial II",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 68,
    desc: "Prefeitura feudal em cantaria lavrada com torreão de sino.",
    pop: 4,
    casta: "colono",
    corCasta: "#10b981",
    fbx: "poi_nucleo_senhorial_era1_nv2.fbx",
    proximaEvolucao: "poi_trono_cidadela_abissal_era2_nv1",
    custoEvolucao: { madeira: 100, carneOssos: 70, essencia: 30 }
  },
  poi_trono_cidadela_abissal_era2_nv1: {
    id: "poi_trono_cidadela_abissal_era2_nv1",
    nome: "Trono da Cidadela III",
    cat: "infra",
    tipo: "predio",
    tomo: 3,
    altura: 92,
    desc: "Palácio Imperial do Vazio governando o destino de todas as almas.",
    pop: 8,
    casta: "falange",
    corCasta: "#f59e0b",
    animado: true,
    luz: [0, -60, 70, "rgba(245,158,11,0.85)"],
    fbx: "poi_trono_cidadela_abissal_era2_nv1.fbx"
  },

  // Linhagem F: Armazéns e Logística
  infra_camara_despojos_era1_nv1: {
    id: "infra_camara_despojos_era1_nv1",
    nome: "Depósito de Despojos I",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 34,
    desc: "Armazém rústico coberto para estocagem de madeira e ossos (+5 Provisões).",
    fbx: "infra_camara_despojos_era1_nv1.fbx",
    proximaEvolucao: "infra_camara_despojos_era1_nv2",
    custoEvolucao: { madeira: 30, carneOssos: 15, essencia: 0 }
  },
  infra_camara_despojos_era1_nv2: {
    id: "infra_camara_despojos_era1_nv2",
    nome: "Armazém Murado II",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 42,
    desc: "Galpão protegido por paredes de pedra (+10 Provisões).",
    fbx: "infra_camara_despojos_era1_nv2.fbx",
    proximaEvolucao: "infra_camara_relicario_era2_nv1",
    custoEvolucao: { madeira: 55, carneOssos: 35, essencia: 10 }
  },
  infra_camara_relicario_era2_nv1: {
    id: "infra_camara_relicario_era2_nv1",
    nome: "Relicário Abissal III",
    cat: "infra",
    tipo: "predio",
    tomo: 3,
    altura: 56,
    desc: "Câmara subterrânea blindada para tesouros e essências (+25 Provisões).",
    fbx: "infra_camara_relicario_era2_nv1.fbx"
  },

  // Linhagem G: Templos e Devoção Arcana
  magia_santuario_devocao_era1_nv1: {
    id: "magia_santuario_devocao_era1_nv1",
    nome: "Capela dos Ecos I",
    cat: "magic",
    tipo: "predio",
    tomo: 1,
    altura: 44,
    desc: "Pequeno santuário de pedras onde ressoam os ecos dos mortos (+2 Almas).",
    alma: 2,
    fbx: "magia_santuario_devocao_era1_nv1.fbx",
    proximaEvolucao: "magia_santuario_devocao_era1_nv2",
    custoEvolucao: { madeira: 40, carneOssos: 30, essencia: 5 }
  },
  magia_santuario_devocao_era1_nv2: {
    id: "magia_santuario_devocao_era1_nv2",
    nome: "Santuário Consagrado II",
    cat: "magic",
    tipo: "predio",
    tomo: 2,
    altura: 58,
    desc: "Altar elevado com fogueiras de resina e nave de oração (+4 Almas).",
    alma: 4,
    animado: true,
    luz: [0, -22, 40, "rgba(147,51,234,0.7)"],
    fbx: "magia_santuario_devocao_era1_nv2.fbx",
    proximaEvolucao: "magia_templo_primordial_era2_nv1",
    custoEvolucao: { madeira: 80, carneOssos: 50, essencia: 25 }
  },
  magia_templo_primordial_era2_nv1: {
    id: "magia_templo_primordial_era2_nv1",
    nome: "Templo Primordial III",
    cat: "magic",
    tipo: "predio",
    tomo: 3,
    altura: 74,
    desc: "Catedral cósmica canalizadora de pura Essência do Vazio (+8 Almas).",
    alma: 8,
    casta: "sacerdote",
    corCasta: "#9333ea",
    animado: true,
    luz: [0, -36, 56, "rgba(168,85,247,0.85)"],
    fbx: "magia_templo_primordial_era2_nv1.fbx"
  },

  // Linhagem H: Cultivo Agrícola
  infra_granja_visceral_era1_nv1_trigo: {
    id: "infra_granja_visceral_era1_nv1_trigo",
    nome: "Granja de Trigo I",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    altura: 38,
    desc: "Canteiro de cereais carmesins com celeiro básico (+3 Provisões).",
    fbx: "infra_granja_visceral_era1_nv1_trigo.fbx",
    proximaEvolucao: "infra_granja_visceral_era1_nv2_trigo",
    custoEvolucao: { madeira: 30, carneOssos: 15, essencia: 0 }
  },
  infra_granja_visceral_era1_nv2_trigo: {
    id: "infra_granja_visceral_era1_nv2_trigo",
    nome: "Granja Expandida II",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    altura: 46,
    desc: "Silos de madeira escura com vasta seara cultivada (+6 Provisões).",
    fbx: "infra_granja_visceral_era1_nv2_trigo.fbx",
    proximaEvolucao: "infra_herdade_abissal_era2_nv1_trigo",
    custoEvolucao: { madeira: 60, carneOssos: 35, essencia: 10 }
  },
  infra_herdade_abissal_era2_nv1_trigo: {
    id: "infra_herdade_abissal_era2_nv1_trigo",
    nome: "Herdade Abissal III",
    cat: "infra",
    tipo: "predio",
    tomo: 3,
    altura: 58,
    desc: "Herdade senhorial com irrigação mágica de rendimento contínuo (+12 Provisões).",
    fbx: "infra_herdade_abissal_era2_nv1_trigo.fbx"
  },

  // POIs & Props de Exploração
  poi_nexus_primordial_era2_nv1: {
    id: "poi_nexus_primordial_era2_nv1",
    nome: "Maravilha: O Nexus Primordial",
    cat: "magic",
    tipo: "predio",
    tomo: 3,
    altura: 96,
    desc: "Maravilha Cósmica! Pináculo flutuante que dita as leis do universo e atrai almas soberanas (+15 Almas).",
    alma: 15,
    animado: true,
    luz: [0, -50, 75, "rgba(192,132,252,0.9)"],
    fbx: "poi_nexus_primordial_era2_nv1.fbx"
  },
  poi_maravilha_ancestral_era1_nv1: {
    id: "poi_maravilha_ancestral_era1_nv1",
    nome: "Maravilha: Colunata dos Antigos",
    cat: "magic",
    tipo: "predio",
    tomo: 2,
    altura: 84,
    desc: "Megalítico monumento consagrado à sobrevivência imortal contra o abismo (+10 Almas).",
    alma: 10,
    animado: true,
    luz: [0, -38, 60, "rgba(245,158,11,0.8)"],
    fbx: "poi_maravilha_ancestral_era1_nv1.fbx"
  },
  poi_mina_extracao_carvao_e_ossos: {
    id: "poi_mina_extracao_carvao_e_ossos",
    nome: "Mina dos Fósseis Abissais",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 34,
    desc: "Boca de mina profunda para extração de linhito e ossos fossilizados.",
    fbx: "poi_mina_extracao_carvao_e_ossos.fbx"
  },
  recurso_jazida_ouro_almas_1: {
    id: "recurso_jazida_ouro_almas_1",
    nome: "Filão de Pirita das Almas",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 22,
    desc: "Veio mineral cintilante emergindo da rocha negra.",
    fbx: "recurso_jazida_ouro_almas_1.fbx"
  },
  prop_barril_visceral: {
    id: "prop_barril_visceral",
    nome: "Barril de Seiva Vital",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 16,
    desc: "Tonel de madeira carcomida vedado com breu negro.",
    fbx: "prop_barril_visceral.fbx"
  },
  prop_caixote_despojos: {
    id: "prop_caixote_despojos",
    nome: "Caixote de Espólios",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 16,
    desc: "Caixa reforçada guardando restos de equipamentos da legião.",
    fbx: "prop_caixote_despojos.fbx"
  },
  prop_pilha_toras_negras: {
    id: "prop_pilha_toras_negras",
    nome: "Pilha de Toras Negras",
    cat: "natureza",
    tipo: "objeto",
    tomo: 1,
    altura: 18,
    desc: "Carga de carvalho negro pronta para abastecer as câmaras de refino.",
    fbx: "prop_pilha_toras_negras.fbx"
  }
};
