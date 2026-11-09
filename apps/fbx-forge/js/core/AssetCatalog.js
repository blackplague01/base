/**
 * ASSET CATALOG · O TOMO DE ALMAS & MODELOS (VERSÃO CÁPSULAS & BIOMAS)
 * Centraliza o estado dos modelos (FBX / GLB / GLTF), categorização por DNA do Necro,
 * árvore de pastas, criação/renomeação de nós, auditoria de integridade e geração de manifestos canônicos.
 * Conectado diretamente a manifesto_necro_void.json para sincronia com o ecossistema Town-Builder.
 */

import { FootprintValidator, DOGMA_MEDICAO } from './FootprintValidator.js';

export const VERTICAIS_CONQUISTAS = {
  VERTICAL_I: {
    id: 'VERTICAL_I',
    titulo: 'Vertical I · O Arquiteto da Matéria',
    subtitulo: 'Infraestrutura, Bastião, Serraria & Logística',
    cor: '#c9a227',
    conquistas: [
      { id: 'primeiro_bastião', nome: 'O Primeiro Bastião', ato: 'ATO_I', metaAssets: ['cabana_pioneira_floresta'] },
      { id: 'povoamento_sombrio', nome: 'Povoamento Sombrio', ato: 'ATO_I', metaAssets: ['casa_enxaimel_floresta'] },
      { id: 'estocagem_do_abismo', nome: 'Estocagem do Abismo', ato: 'ATO_I', metaAssets: ['celeiro_graos_floresta'] },
      { id: 'olhar_do_vazio', nome: 'O Olhar do Vazio', ato: 'ATO_I', metaAssets: ['torre_vigia_floresta'] },
      { id: 'lenhador_ancestral', nome: 'Lenhador Ancestral', ato: 'ATO_I', metaAssets: ['arvore_floresta_01', 'arvore_floresta_02', 'sawmill'] },
      { id: 'lenhador_sombrio', nome: 'Ceifador da Floresta Negra', ato: 'ATO_I', metaAssets: ['arvore_floresta_04', 'arvore_floresta_06', 'arvore_floresta_08', 'arvore_floresta_10'] }
    ]
  },
  VERTICAL_III: {
    id: 'VERTICAL_III',
    titulo: 'Vertical III · A Soberania da Legião',
    subtitulo: 'Servos & Arrastadores do Ato I',
    cor: '#22d3ee',
    conquistas: [
      { id: 'olhar_de_mordecai', nome: 'O Olhar de Mordecai', ato: 'ATO_I', metaAssets: ['tier1_arrastador_mordecai'] },
      { id: 'despertar_dos_servos', nome: 'Despertar dos Servos', ato: 'ATO_I', metaAssets: ['tier1_cria_cadaverica'] }
    ]
  },
  VERTICAL_IV: {
    id: 'VERTICAL_IV',
    titulo: 'Vertical IV · As Infrações do Vazio',
    subtitulo: 'Santuário de Almas & Liturgia Primordial',
    cor: '#c084fc',
    conquistas: [
      { id: 'sede_de_almas', nome: 'A Sede de Almas', ato: 'ATO_I', metaAssets: ['sanctuary'] }
    ]
  }
};

/**
 * Matriz Canônica dos 23 Slots Funcionais do Ato I
 * Contrato inviolável auditado pelo Gatekeeper de Pré-Voo
 */
export const SLOTS_CANONICOS_ATO_1 = [
  { slot_id: 'ATO1_NAT_01', ordem: 'NATUREZA', papel: 'recurso_madeira', cascaPadrao: 'arvore_floresta_01', fp: '4x4' },
  { slot_id: 'ATO1_NAT_02', ordem: 'NATUREZA', papel: 'recurso_madeira', cascaPadrao: 'arvore_floresta_02', fp: '4x4' },
  { slot_id: 'ATO1_NAT_03', ordem: 'NATUREZA', papel: 'recurso_madeira', cascaPadrao: 'arvore_floresta_04', fp: '2x2' },
  { slot_id: 'ATO1_NAT_04', ordem: 'NATUREZA', papel: 'recurso_madeira', cascaPadrao: 'arvore_floresta_06', fp: '2x2' },
  { slot_id: 'ATO1_NAT_05', ordem: 'NATUREZA', papel: 'recurso_madeira', cascaPadrao: 'arvore_floresta_08', fp: '1x1' },
  { slot_id: 'ATO1_NAT_06', ordem: 'NATUREZA', papel: 'recurso_madeira', cascaPadrao: 'arvore_floresta_10', fp: '1x1' },
  { slot_id: 'ATO1_INF_01', ordem: 'INFRA', papel: 'moradia_basica', cascaPadrao: 'cabana_pioneira_floresta', fp: '2x2', conquista: 'arch_first_shelter' },
  { slot_id: 'ATO1_INF_02', ordem: 'INFRA', papel: 'moradia_expandida', cascaPadrao: 'casa_enxaimel_floresta', fp: '2x2', conquista: 'legion_expansion' },
  { slot_id: 'ATO1_INF_03', ordem: 'INFRA', papel: 'deposito_despojos', cascaPadrao: 'celeiro_graos_floresta', fp: '2x2', conquista: 'arch_stockpile_order' },
  { slot_id: 'ATO1_INF_04', ordem: 'INFRA', papel: 'refino_madeira', cascaPadrao: 'sawmill', fp: '2x2', conquista: 'reap_dark_steel' },
  { slot_id: 'ATO1_INF_05', ordem: 'INFRA', papel: 'sentinela_vigia', cascaPadrao: 'torre_vigia_floresta', fp: '2x2', conquista: 'void_first_bell' },
  { slot_id: 'ATO1_INF_06', ordem: 'INFRA', papel: 'perimetro_muralha', cascaPadrao: 'fence_gate', fp: '1x1', conquista: 'arch_fortress_rise' },
  { slot_id: 'ATO1_ADR_01', ordem: 'ADERECOS', papel: 'ponto_iluminacao', cascaPadrao: 'post_lantern', fp: '1x1' },
  { slot_id: 'ATO1_ADR_02', ordem: 'ADERECOS', papel: 'ponto_descanso', cascaPadrao: 'bench', fp: '1x1' },
  { slot_id: 'ATO1_ADR_03', ordem: 'ADERECOS', papel: 'marcador_ritual', cascaPadrao: 'pumpkin_orange_jackolantern', fp: '1x1' },
  { slot_id: 'ATO1_ADR_04', ordem: 'ADERECOS', papel: 'obstrucao_mineral', cascaPadrao: 'rocks_deco', fp: '1x1' },
  { slot_id: 'ATO1_ADR_05', ordem: 'ADERECOS', papel: 'residuo_toco', cascaPadrao: 'stump', fp: '1x1' },
  { slot_id: 'ATO1_ADR_06', ordem: 'ADERECOS', papel: 'flora_alivio', cascaPadrao: 'flowers', fp: '1x1' },
  { slot_id: 'ATO1_MAG_01', ordem: 'CONQUISTA', papel: 'santuario_almas', cascaPadrao: 'sanctuary', fp: '3x3', conquista: 'arch_necropolis' },
  { slot_id: 'ATO1_VIA_01', ordem: 'TERRENOS', papel: 'piso_tabuas', cascaPadrao: 'piso_tabuas_floresta', fp: '1x1' },
  { slot_id: 'ATO1_VIA_02', ordem: 'TERRENOS', papel: 'trilha_batida', cascaPadrao: 'path_a', fp: '1x1' },
  { slot_id: 'ATO1_TER_01', ordem: 'TERRENOS', papel: 'solo_grama_escura', cascaPadrao: 'terreno_dark_grass', fp: '1x1' },
  { slot_id: 'ATO1_TER_02', ordem: 'TERRENOS', papel: 'solo_terra_batida', cascaPadrao: 'terreno_dirt', fp: '1x1' },
  { slot_id: 'ATO1_TER_03', ordem: 'TERRENOS', papel: 'solo_calcamanto_pedra', cascaPadrao: 'terreno_cobblestone', fp: '1x1' },
  { slot_id: 'ATO1_TER_04', ordem: 'TERRENOS', papel: 'solo_corrompido_vazio', cascaPadrao: 'terreno_corrupted_soil', fp: '1x1' },
  { slot_id: 'ATO1_LEG_01', ordem: 'LEGIAO', papel: 'coletor_lenhador', cascaPadrao: 'tier1_cria_cadaverica', fp: '1x1', conquista: 'legion_initiate' },
  { slot_id: 'ATO1_LEG_02', ordem: 'LEGIAO', papel: 'arrastador_corpos', cascaPadrao: 'tier1_arrastador_mordecai', fp: '1x1', conquista: 'reap_first_corpse' }
];

export const DICIONARIO_CANONICO = {
  // ═══════════════════════════════════════════════════════════════════════
  // ATO I · FLORESTA NEGRA (EXCLUSIVAMENTE OS 23 SLOTS CANÔNICOS SOBERANOS)
  // ═══════════════════════════════════════════════════════════════════════

  // 1. INFRAESTRUTURA CANÔNICA DO ATO I (6 ESTRUTURAS)
  'cabana_pioneira_floresta': { slot_id: 'ATO1_INF_01', tipo: 'Infraestrutura Pioneira', papel: 'Cabana Pioneira dos Servos (Pop +2)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'moradia', criticidade: 'vital', footprint: '2x2', custo: { madeira: 15, carneOssos: 0, essencia: 0 }, sagaGoal: 'primeiro_bastião', autolinkBlueprint: 'cabana_blueprint' },
  'casa_enxaimel_floresta': { slot_id: 'ATO1_INF_02', tipo: 'Habitação Feudal', papel: 'Moradia Enxaimel Feudal (Pop +3)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'moradia', criticidade: 'vital', footprint: '2x2', custo: { madeira: 35, carneOssos: 0, essencia: 0 }, sagaGoal: 'povoamento_sombrio', autolinkBlueprint: 'casa_enxaimel_blueprint' },
  'celeiro_graos_floresta': { slot_id: 'ATO1_INF_03', tipo: 'Estoque Feudal', papel: 'Celeiro Feudal de Provisões (Cap 150)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'estoque', criticidade: 'vital', footprint: '2x2', custo: { madeira: 25, carneOssos: 0, essencia: 0 }, sagaGoal: 'estocagem_do_abismo', autolinkBlueprint: 'granary_blueprint' },
  'sawmill': {
    slot_id: 'ATO1_INF_04',
    tipo: 'Engenho Florestal',
    papel: 'Serraria Rústica da Floresta Negra',
    ato: 'ATO_I',
    ordem: 'infra',
    cat: 'INFRA',
    subpack: 'INFRA',
    especialidade: 'refino',
    criticidade: 'vital',
    footprint: '2x2',
    custo: { madeira: 40, carneOssos: 0, essencia: 0 },
    sagaGoal: 'lenhador_ancestral',
    autolinkBlueprint: 'sawmill_blueprint',
    operacao: 'serraria',
    vagasTrabalho: 2,
    castaTrabalho: 'servical',
    insumoProducao: 'tora_bruta',
    produtoGerado: 'madeira_refinada',
    taxaProducao: '2 Toras -> 5 Tábuas (ciclo: 6s)'
  },
  'torre_vigia_floresta': { slot_id: 'ATO1_INF_05', tipo: 'Sentinela Medieval', papel: 'Torre de Vigia Medieval (Visão 16)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'artilharia', criticidade: 'conquista', footprint: '2x2', custo: { madeira: 60, carneOssos: 0, essencia: 0 }, sagaGoal: 'olhar_do_vazio', autolinkBlueprint: 'tower_blueprint' },
  'fence_gate': { slot_id: 'ATO1_INF_06', tipo: 'Paliçada de Madeira', papel: 'Portão Rústico de Entrada', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'artilharia', criticidade: 'vital', footprint: '1x1', custo: { madeira: 5, carneOssos: 0, essencia: 0 } },

  // 2. NATUREZA (6 ÁRVORES CANÔNICAS DO ATO I)
  'arvore_floresta_01': { slot_id: 'ATO1_NAT_01', tipo: 'Monumento Ancestral', papel: 'Carvalho Ancestral Primordial (4x4)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '4x4', lootTipo: 'madeira', lootQtd: 25, cargasFlora: 5, degradacaoPara: 'arvore_floresta_04', sagaGoal: 'lenhador_ancestral' },
  'arvore_floresta_02': { slot_id: 'ATO1_NAT_02', tipo: 'Monumento Ancestral', papel: 'Freixo Centenário do Vazio (4x4)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '4x4', lootTipo: 'madeira', lootQtd: 25, cargasFlora: 5, degradacaoPara: 'arvore_floresta_06', sagaGoal: 'lenhador_ancestral' },
  'arvore_floresta_04': { slot_id: 'ATO1_NAT_03', tipo: 'Guardiã do Bosque', papel: 'Pinheiro Sombrio Robusto (2x2)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '2x2', lootTipo: 'madeira', lootQtd: 12, cargasFlora: 3, degradacaoPara: 'arvore_floresta_08', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_06': { slot_id: 'ATO1_NAT_04', tipo: 'Guardiã do Bosque', papel: 'Carvalho Marcado pelo Vazio (2x2)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '2x2', lootTipo: 'madeira', lootQtd: 12, cargasFlora: 3, degradacaoPara: 'arvore_floresta_10', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_08': { slot_id: 'ATO1_NAT_05', tipo: 'Árvore de Borda', papel: 'Tronco Esguio Ressequido (1x1)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '1x1', lootTipo: 'madeira', lootQtd: 6, cargasFlora: 2, degradacaoPara: 'stump', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_10': { slot_id: 'ATO1_NAT_06', tipo: 'Árvore de Borda', papel: 'Galho Retorcido do Abismo (1x1)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '1x1', lootTipo: 'madeira', lootQtd: 6, cargasFlora: 2, degradacaoPara: 'stump', sagaGoal: 'lenhador_sombrio' },

  // 3. ADEREÇOS (6 SLOTS CANÔNICOS DO ATO I)
  'post_lantern': { slot_id: 'ATO1_ADR_01', tipo: 'Iluminação Externa', papel: 'Poste com Lampião de Óleo Noturno', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'vital', footprint: '1x1', custo: { madeira: 4, carneOssos: 0, essencia: 0 } },
  'bench': { slot_id: 'ATO1_ADR_02', tipo: 'Mobiliário Rústico', papel: 'Banco de Madeira dos Colonos', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'mobiliario', criticidade: 'cosmetico', footprint: '1x1' },
  'pumpkin_orange_jackolantern': { slot_id: 'ATO1_ADR_03', tipo: 'Adereço de Fronteira', papel: 'Abóbora Marcadora Ritual Iluminada', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'rocks_deco': { slot_id: 'ATO1_ADR_04', tipo: 'Geologia do Bioma', papel: 'Penedo Natural Monolítico', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },
  'stump': { slot_id: 'ATO1_ADR_05', tipo: 'Flora Residual', papel: 'Cepo de Madeira Ancestral', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },
  'flowers': { slot_id: 'ATO1_ADR_06', tipo: 'Flora Silvestre', papel: 'Flores Silvestres da Floresta', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },

  // 4. MAGIA & MONUMENTO (1 SLOT SAGRADO DO ATO I)
  'sanctuary': { slot_id: 'ATO1_MAG_01', tipo: 'Santuário de Devoção', papel: 'Santuário Consagrado do Vazio', ato: 'ATO_I', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'magia', criticidade: 'conquista', footprint: '3x3', custo: { madeira: 45, carneOssos: 25, essencia: 5 }, sagaGoal: 'sede_de_almas', autolinkBlueprint: 'BP_Sanctuary' },

  // 5. TERRENOS & VIAS (6 SLOTS CANÔNICOS DO ATO I: 2 VIAS + 4 TILES DE BIOMA)
  'piso_tabuas_floresta': { slot_id: 'ATO1_VIA_01', tipo: 'Via Florestal', papel: 'Passadiço de Tábuas de Madeira', ato: 'ATO_I', ordem: 'terrenos', cat: 'TERRENOS', subpack: 'TERRENOS', especialidade: 'vias', criticidade: 'cosmetico', footprint: '1x1', custo: { madeira: 1, carneOssos: 0, essencia: 0 } },
  'path_a': { slot_id: 'ATO1_VIA_02', tipo: 'Via Florestal', papel: 'Trilha de Terra e Folhagens A', ato: 'ATO_I', ordem: 'terrenos', cat: 'TERRENOS', subpack: 'TERRENOS', especialidade: 'vias', criticidade: 'cosmetico', footprint: '1x1', custo: { madeira: 1, carneOssos: 0, essencia: 0 } },
  'terreno_dark_grass': { slot_id: 'ATO1_TER_01', tipo: 'Solo Base do Bioma', papel: 'Tile de Grama Escura da Floresta (1x1)', ato: 'ATO_I', ordem: 'terrenos', cat: 'TERRENOS', subpack: 'TERRENOS', especialidade: 'solos', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 0, essencia: 0 } },
  'terreno_dirt': { slot_id: 'ATO1_TER_02', tipo: 'Solo Base do Bioma', papel: 'Tile de Terra Revolvida / Estrada (1x1)', ato: 'ATO_I', ordem: 'terrenos', cat: 'TERRENOS', subpack: 'TERRENOS', especialidade: 'solos', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 0, essencia: 0 } },
  'terreno_cobblestone': { slot_id: 'ATO1_TER_03', tipo: 'Solo Base do Bioma', papel: 'Tile de Calçamento de Pedra Sombria (1x1)', ato: 'ATO_I', ordem: 'terrenos', cat: 'TERRENOS', subpack: 'TERRENOS', especialidade: 'solos', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 0, essencia: 0 } },
  'terreno_corrupted_soil': { slot_id: 'ATO1_TER_04', tipo: 'Solo Base do Bioma', papel: 'Tile de Solo Corrompido pelo Vazio (1x1)', ato: 'ATO_I', ordem: 'terrenos', cat: 'TERRENOS', subpack: 'TERRENOS', especialidade: 'solos', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 0, essencia: 0 } },

  // 6. LEGIÃO & CRIATURAS (2 SLOTS SOBERANOS DO ATO I)
  'tier1_cria_cadaverica': { slot_id: 'ATO1_LEG_01', tipo: 'Criatura Soberana', papel: 'Cria Cadavérica · Servo Coletor', ato: 'ATO_I', ordem: 'legiao', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'servical', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 2, footprint: '1x1', sagaGoal: 'despertar_dos_servos', aptoTalho: false },
  'tier1_arrastador_mordecai': { slot_id: 'ATO1_LEG_02', tipo: 'Criatura Soberana', papel: 'Arrastador Mordecai · Coletor de Despojos', ato: 'ATO_I', ordem: 'legiao', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'arrastador', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 3, footprint: '1x1', sagaGoal: 'olhar_de_mordecai', aptoTalho: false },
  'servical': { slot_id: 'ATO1_LEG_01', tipo: 'Criatura Soberana', papel: 'Cria Cadavérica · Servo Coletor', ato: 'ATO_I', ordem: 'legiao', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'servical', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 2, footprint: '1x1', sagaGoal: 'despertar_dos_servos', aptoTalho: false },
  'arrastador': { slot_id: 'ATO1_LEG_02', tipo: 'Criatura Soberana', papel: 'Arrastador Mordecai · Coletor de Despojos', ato: 'ATO_I', ordem: 'legiao', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'arrastador', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 3, footprint: '1x1', sagaGoal: 'olhar_de_mordecai', aptoTalho: false }
};

export class AssetCatalog {
  constructor() {
    this.items = [];
    this.selectedId = null;
    this.searchQuery = '';
    this.currentGame = 'necro'; // 'necro' | 'dungeon'
    this.activeFilter = 'all'; // 'all' | 'animated' | 'static' | 'favorites' | 'markedDelete' | 'glb_only' | 'fbx_only'
    this.ordemFilter = 'all'; // 'all' | 'infra' | 'refino' | 'magic' | 'legiao' | 'natureza' | 'aguas' | 'terrenos' | 'aderecos'
    this.actFilter = 'ATO_I'; // Padrão Canônico: Foco Estrito no Ato I
    this.subpackFilter = 'all'; // 'all' | 'INFRA' | 'NATUREZA' | 'CONQUISTA' | 'ADERECOS' | 'LEGIAO'
    this.specialtyFilter = 'all'; // 'all' | 'habitacao' | 'estoque' | 'defesa' | etc.
    this.viewMode = 'list'; // 'list' | 'tree'
    this.customFolders = new Set();
    this.listeners = new Set();
    this.canonicalManifest = null;
  }

  /**
   * Retorna os jogos registrados no manifesto
   */
  listGames() {
    if (this.canonicalManifest && this.canonicalManifest.jogos) {
      return Object.keys(this.canonicalManifest.jogos);
    }
    return ['necro'];
  }

  /**
   * Alterna a instância do jogo ativo (ex: 'necro' ou 'dungeon') e repopula o catálogo
   */
  async selectGame(gameId) {
    if (!gameId) return;
    this.currentGame = gameId;
    if (gameId === 'dungeon') {
      this.actFilter = 'estrato_1_cripta';
    } else if (gameId === 'dark') {
      this.actFilter = 'setor_01_quarentena';
    } else {
      this.actFilter = 'ATO_I';
    }

    if (gameId === 'dark') {
      try {
        const candidateUrls = [
          './data/manifesto_dark.json',
          '../dark/data/manifesto_dark.json',
          '/apps/dark/data/manifesto_dark.json'
        ];
        let darkManifest = null;
        for (const u of candidateUrls) {
          try {
            const res = await fetch(u);
            if (res.ok) {
              darkManifest = await res.json();
              break;
            }
          } catch (e) {}
        }
        if (darkManifest) {
          this._populateFromCanonicalManifest(darkManifest);
        }
      } catch (err) {
        console.warn('[AssetCatalog] Falha ao carregar manifesto_dark.json:', err);
      }
    } else if (this.canonicalManifest) {
      this._populateFromCanonicalManifest(this.canonicalManifest);
      if (typeof document !== 'undefined') {
        const actSelect = document.getElementById('filterActSelect');
        const actLabel = document.querySelector('label[for="filterActSelect"]');
        if (actSelect) {
          if (gameId === 'dungeon') {
            if (actLabel) actLabel.textContent = 'Estrato / Câmara';
            actSelect.innerHTML = `
              <option value="all">🏛️ Todos os Estratos</option>
              <option value="estrato_1_cripta" selected>🧱 Estrato I · Cripta dos Ossos</option>
              <option value="estrato_2_abatedouro">🩸 Estrato II · Abatedouro de Sangue</option>
            `;
          } else {
            if (actLabel) actLabel.textContent = 'Ato / Bioma';
            actSelect.innerHTML = `
              <option value="all">🏛️ Todos os Atos</option>
              <option value="ATO_I" selected>🌲 Ato I · Floresta</option>
              <option value="ATO_II">🩸 Ato II · Talho</option>
              <option value="ATO_III">✨ Ato III · Vazio</option>
              <option value="SEM_ATO">📦 Sem Ato (Geral)</option>
            `;
          }
          actSelect.value = this.actFilter;
        }
      }
      this.notify('catalogo_atualizado', { total: this.items.length, game: this.currentGame });
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify(eventType, payload) {
    for (const listener of this.listeners) {
      try {
        listener(eventType, payload);
      } catch (e) {
        console.error('Erro no listener de AssetCatalog:', e);
      }
    }
  }

  setFiles(filesMeta) {
    this.items = filesMeta.map((f) => {
      const fileName = f.path.split('/').pop();
      const ext = fileName.split('.').pop().toLowerCase();
      const rawBase = fileName.replace(/\.[^/.]+$/, '').toLowerCase();
      const canon = DICIONARIO_CANONICO[rawBase];

      const resolvedId = f.defOverride?.id || f.defOverride?.modelId || f.path;
      const resolvedModelId = f.defOverride?.modelId || f.defOverride?.id || rawBase;
      const resolvedName = f.defOverride?.name || fileName || rawBase;
      const resolvedFormat = f.defOverride?.format || (canon ? canon.formato : ext) || ext;

      const category = f.defOverride?.cat || f.defOverride?.category || (canon ? canon.cat : this._inferCategory(fileName, f.path));
      const act = f.defOverride?.act || (canon ? canon.ato : this._inferAct(fileName, f.path));
      const subpack = f.defOverride?.subpack || (canon ? (canon.subpack || category) : category);
      const especialidade = f.defOverride?.especialidade || (canon && canon.especialidade ? canon.especialidade : this._inferSpecialty({ name: resolvedName, subpack, category }));
      const ordem = f.defOverride?.ordem || (canon && canon.ordem) || this._inferOrdem({ name: resolvedName, category, subpack, especialidade, act });
      const criticidade = f.defOverride?.criticidade || (canon ? (canon.criticidade || 'cosmetico') : 'cosmetico');
      const itemTipo = f.defOverride?.tipo || f.defOverride?.role || (canon ? canon.tipo : this._inferTipoGenerico(category, act));
      const itemPapel = f.defOverride?.papel || f.defOverride?.role || (canon ? canon.papel : resolvedName);

      const lootTipo = canon ? (canon.lootTipo || 'madeira') : this._inferLootTipo(category, act);
      const lootQtd = canon ? (canon.lootQtd || 1) : 1;
      const footprint = f.defOverride?.footprint || (canon ? (canon.footprint || '1x1') : '1x1');
      const aptoTalho = canon ? (canon.aptoTalho || false) : (act === 'ATO_II');
      const degradacaoPara = canon ? (canon.degradacaoPara || '') : '';
      const sagaGoal = canon ? (canon.sagaGoal || '') : '';
      const autolinkBlueprint = canon ? (canon.autolinkBlueprint || null) : null;
      const cota = canon ? (canon.cota || null) : null;
      const custo = canon && canon.custo ? canon.custo : { madeira: 10, carneOssos: 0, essencia: 0 };

      // Caminho físico canônico e URL no servidor Macbunto de acordo com o jogo ativo
      const appFolder = this.currentGame === 'dungeon' ? 'dungeon' : (this.currentGame === 'dark' ? 'dark' : 'town-builder');
      let macbuntoPath = f.path.replace(/^\.\.\/(town-builder|dungeon|dark)\//, '').replace(/^\.\//, '').replace(/^apps\/dark\//, '');
      if (!macbuntoPath.startsWith('assets/')) {
        macbuntoPath = `assets/${macbuntoPath}`;
      }
      if (f.defOverride?.sourceNode) {
        macbuntoPath = `${macbuntoPath} [${f.defOverride.sourceNode}]`;
      }

      return {
        id: resolvedId,
        modelId: resolvedModelId,
        canonId: resolvedModelId,
        path: f.path,
        macbuntoPath,
        macbuntoUrl: `http://192.168.15.42:8080/apps/${appFolder}/${macbuntoPath}`,
        name: resolvedName,
        format: resolvedFormat, // 'fbx' | 'glb' | 'gltf'
        size: f.size || 0,
        ordem, // 'infra' | 'refino' | 'magic' | 'legiao' | 'natureza' | 'aguas' | 'terrenos' | 'aderecos'
        category, // 'INFRA' | 'NATUREZA' | 'TALHO' | 'ADERECOS' | 'CRIATURAS' | 'LEGIAO'
        subpack, // 'INFRA' | 'NATUREZA' | 'CONQUISTA' | 'ADERECOS' | 'LEGIAO'
        especialidade, // 'habitacao' | 'estoque' | 'defesa' | 'vias' | 'refino' | 'arvores' | etc.
        criticidade, // 'vital' | 'conquista' | 'recurso' | 'cosmetico' | 'inimigo'
        act, // 'ATO_I' | 'ATO_II' | 'ATO_III' | 'LEGIAO' | 'SETOR_00' | 'SETOR_01'
        actLabel: act === 'ATO_I' ? '🌲 Ato I: Floresta' : (act === 'ATO_II' ? '🩸 Ato II: Talho' : (act === 'LEGIAO' ? '👥 Legião / Criaturas' : (act === 'SETOR_00' ? '🏠 Setor 0: Residência' : (act === 'SETOR_01' ? '🩸 Setor 1: Quarentena' : '✨ Ato III: Terras Mortas')))),
        tipo: itemTipo,
        papel: itemPapel,
        lootTipo,
        lootQtd,
        footprint,
        aptoTalho,
        degradacaoPara,
        sagaGoal,
        autolinkBlueprint,
        cota,
        custo,
        canonico: !!canon,
        sourceGlb: f.defOverride?.sourceGlb || null,
        sourceNode: f.defOverride?.sourceNode || null,
        subMesh: f.defOverride?.subMesh || null,
        luzes: f.defOverride?.luzes || [],
        colisor: f.defOverride?.colisor || null,
        collider: null,
        footprintValidation: null,
        tags: [category.toLowerCase(), act.toLowerCase(), subpack.toLowerCase(), criticidade, resolvedFormat],
        theme: 'necro - void',
        hasAnimations: false,
        animationsCount: 0,
        animationNames: [],
        selected: false,
        favorite: false,
        markedDelete: false,
        meta: null,
        inspected: false
      };
    });

    this.items.sort((a, b) => String(a.name || a.id || '').localeCompare(String(b.name || b.id || '')));
    this.selectedId = this.items.length > 0 ? this.items[0].id : null;
    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  /**
   * Carrega a coleção oficial a partir do manifesto_necro_void.json unificado.
   * Se offline ou ausente, usa o preset canônico de arquivos padrão.
   */
  async loadVoidDomainPreset() {
    // Popula imediatamente o fallback canônico para garantir consistência síncrona
    if (this.items.length === 0) {
      this._loadPresetFallback();
    }

    // 1. Tenta carregar manifesto canônico compartilhado
    let loadedFromManifest = false;
    const candidateUrls = [
      './data/manifesto_necro_void.json',
      '../town-builder/js/data/manifesto_necro_void.json',
      '/apps/town-builder/js/data/manifesto_necro_void.json'
    ];

    for (const url of candidateUrls) {
      try {
        const resp = await fetch(url);
        if (resp.ok) {
          const manifestJson = await resp.json();
          if (manifestJson && manifestJson.biomas_e_atos) {
            this.canonicalManifest = manifestJson;
            this._populateFromCanonicalManifest(manifestJson);
            loadedFromManifest = true;
            console.log(`[FBX Forge] Manifesto canônico carregado de: ${url}`);
            break;
          }
        }
      } catch (e) {
        // tenta próxima url
      }
    }

    // 1.1 Se falhar via fetch (ex: ambiente Node.js de teste), carrega via FS
    if (!loadedFromManifest && typeof process !== 'undefined' && process.versions?.node) {
      try {
        const fs = await import('node:fs');
        const path = await import('node:path');
        const candidatePaths = [
          path.resolve('apps/fbx-forge/data/manifesto_necro_void.json'),
          path.resolve('data/manifesto_necro_void.json'),
          path.resolve('../fbx-forge/data/manifesto_necro_void.json'),
          path.resolve('apps/town-builder/js/data/manifesto_necro_void.json')
        ];
        for (const p of candidatePaths) {
          if (fs.existsSync(p)) {
            const raw = fs.readFileSync(p, 'utf8');
            const manifestJson = JSON.parse(raw);
            if (manifestJson && manifestJson.biomas_e_atos) {
              this.canonicalManifest = manifestJson;
              this._populateFromCanonicalManifest(manifestJson);
              loadedFromManifest = true;
              console.log(`[FBX Forge] Manifesto canônico carregado via FS de: ${p}`);
              break;
            }
          }
        }
      } catch (e) {}
    }

    if (!loadedFromManifest) {
      console.warn('[FBX Forge] Usando fallback embutido para catálogo canônico.');
      this._loadPresetFallback();
    }

    // Preserva itens customizados do usuário salvos no localStorage, expurgando fantasmas e árvores obsoletas
    try {
      const saved = localStorage.getItem('fbx_forge_custom_assets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const CANONICAL_6_TREES = new Set([
            'arvore_floresta_01',
            'arvore_floresta_02',
            'arvore_floresta_04',
            'arvore_floresta_06',
            'arvore_floresta_08',
            'arvore_floresta_10'
          ]);
          const OBSOLETE_TREES = new Set([
            'arvore_floresta_03',
            'arvore_floresta_05',
            'arvore_floresta_07',
            'arvore_floresta_09'
          ]);

          const validCustoms = [];
          for (const p of parsed) {
            const baseId = (p.modelId || p.id || p.name || '').split('/').pop().replace(/\.[^/.]+$/, '').toLowerCase();

            // Rejeição sumária de qualquer árvore obsoleta (03, 05, 07, 09)
            if (OBSOLETE_TREES.has(baseId)) continue;

            // Rejeita resíduos obsoletos que tentem se passar por KayKit, models ou fantasmas
            if (p.path && (p.path.includes('kaykit') || p.path.includes('assets/models'))) continue;
            if (p.caminho && (p.caminho.includes('kaykit') || p.caminho.includes('assets/models'))) continue;
            if (p.name && (p.name.includes('arch_gate') || p.name.includes('pumpkin_yellow') || p.name.includes('sanctuary'))) continue;
            
            // Para natureza no Ato 1: estritamente as 6 árvores canônicas
            if (baseId.startsWith('arvore_floresta_') && !CANONICAL_6_TREES.has(baseId)) {
              continue;
            }

            if (!this.items.some(i => i.id === p.id || i.name === p.name)) {
              this.items.push(p);
            }
            validCustoms.push(p);
          }
          // Regrava o localStorage limpo, sem resíduos
          localStorage.setItem('fbx_forge_custom_assets', JSON.stringify(validCustoms));
        }
      }
    } catch (e) {}

    // Purga definitiva: garante que this.items contenha estritamente as 6 árvores canônicas de natureza
    const OBSOLETE_TREES_PURGE = new Set([
      'arvore_floresta_03',
      'arvore_floresta_05',
      'arvore_floresta_07',
      'arvore_floresta_09'
    ]);
    this.items = this.items.filter(item => {
      const baseId = (item.modelId || item.id || item.name || '').split('/').pop().replace(/\.[^/.]+$/, '').toLowerCase();
      return !OBSOLETE_TREES_PURGE.has(baseId);
    });

    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  _populateFromCanonicalManifest(manifest) {
    const fileEntries = [];

    // Suporte ao Manifesto Próprio de Cólera / Malice (dark)
    if (this.currentGame === 'dark' || (manifest && manifest.id === 'dark' && Array.isArray(manifest.items))) {
      for (const itemDef of (manifest.items || [])) {
        let rawPath = itemDef.path;
        if (!rawPath) {
          if (itemDef.sourceGlb) {
            rawPath = `apps/dark/assets/models/${itemDef.sourceGlb}`;
          } else {
            rawPath = `apps/dark/assets/models/${itemDef.id}.glb`;
          }
        }
        const cleanRel = String(rawPath).replace(/^apps\/dark\//, '').replace(/^\.\//, '');
        const fullPath = cleanRel.startsWith('..') ? cleanRel : `../dark/${cleanRel}`;
        const isLegiao = (itemDef.category === 'LEGIAO' || itemDef.subpack === 'LEGIAO' || itemDef.criticidade === 'inimigo');
        fileEntries.push({
          path: fullPath,
          size: itemDef.format === 'fbx' ? 2950000 : 32000,
          defOverride: {
            ...itemDef,
            id: itemDef.id,
            nome: itemDef.name || itemDef.nome,
            name: itemDef.name || itemDef.nome,
            act: isLegiao ? 'LEGIAO' : (itemDef.act || 'SETOR_01'),
            subpack: itemDef.subpack || (isLegiao ? 'LEGIAO' : 'INFRA'),
            cat: itemDef.category || (isLegiao ? 'LEGIAO' : 'INFRA'),
            ordem: isLegiao ? 'legiao' : (itemDef.subpack?.toLowerCase() || 'infra'),
            luzes: itemDef.luzes || []
          }
        });
      }
      this.setFiles(fileEntries);
      if (typeof document !== 'undefined') {
        const actSelect = document.getElementById('filterActSelect');
        const actLabel = document.querySelector('label[for="filterActSelect"]');
        if (actSelect && actLabel) {
          actLabel.textContent = 'Setor / Zona';
          actSelect.innerHTML = `
            <option value="all" selected>🩸 Todos os Setores & Legião</option>
            <option value="SETOR_00">🏠 Mapa 00 · Casa do Protagonista</option>
            <option value="SETOR_01">🩸 Setor 01 · Quarentena (Noir)</option>
            <option value="LEGIAO">🧟 Legião & Inimigos Hostis</option>
          `;
          actSelect.value = 'all';
          this.actFilter = 'all';
        }
      }
      this.notify('catalogo_atualizado', { total: this.items.length, game: this.currentGame });
      return;
    }

    const gameData = (manifest.jogos && manifest.jogos[this.currentGame])
      ? manifest.jogos[this.currentGame]
      : manifest;

    // 1. Itera sobre os Biomas e seus Sub-Packs
    const biomas = gameData.biomas_e_atos || {};
    for (const [key, bioma] of Object.entries(biomas)) {
      const actKey = key === 'ato_1' ? 'ATO_I' : (key === 'ato_2' || key.includes('ato_2') ? 'ATO_II' : (key === 'ato_3' ? 'ATO_III' : 'ATO_I'));
      const subpacks = bioma.subpacks || {};

      for (const [subpackName, items] of Object.entries(subpacks)) {
        if (!Array.isArray(items)) continue;
        for (const itemDef of items) {
          const appTarget = this.currentGame === 'dungeon' ? '../dungeon' : '../town-builder';
          const fullPath = itemDef.caminho.startsWith('..') ? itemDef.caminho : `${appTarget}/${itemDef.caminho}`;
          if (fileEntries.some(e => e.path === fullPath)) continue;
          fileEntries.push({
            path: fullPath,
            size: 32000,
            defOverride: {
              ...itemDef,
              act: actKey,
              subpack: subpackName,
              cat: subpackName === 'INFRA' ? 'INFRA' : (subpackName === 'NATUREZA' ? 'NATUREZA' : (subpackName === 'CONQUISTA' ? 'TALHO' : (subpackName === 'LEGIAO' ? 'CRIATURAS' : (subpackName === 'TERRENOS' ? 'TERRENOS' : 'ADERECOS')))),
              ordem: itemDef.ordem || (subpackName === 'LEGIAO' ? 'legiao' : (subpackName === 'TERRENOS' ? 'terrenos' : undefined))
            }
          });
        }
      }
    }

    // 2. Itera sobre a Tríade de Criaturas
    const criaturas = gameData.triade_criaturas_soberanas || [];
    for (const criaDef of criaturas) {
      const fullPath = criaDef.caminho_modelo.startsWith('..') ? criaDef.caminho_modelo : `../town-builder/${criaDef.caminho_modelo}`;
      if (fileEntries.some(e => e.path === fullPath)) continue;
      const act = criaDef.ato || (criaDef.id.includes('tier1') ? 'ATO_I' : (criaDef.id.includes('tier2') ? 'ATO_II' : 'ATO_III'));
      fileEntries.push({
        path: fullPath,
        size: fullPath.includes('mordecai') ? 11671000 : 180000,
        defOverride: {
          ...criaDef,
          act,
          subpack: 'LEGIAO',
          cat: 'CRIATURAS',
          ordem: 'legiao'
        }
      });
    }

    // 3. Reconciliação Soberana (exclusiva para o projeto Necro): Garante que todos os itens canônicos essenciais estejam ancorados no bioma correto
    if (this.currentGame !== 'dungeon' && this.currentGame !== 'dark') {
      const aliasIgnore = new Set(['servical', 'arrastador', 'esfolador', 'ascenso']);
      for (const [key, canonDef] of Object.entries(DICIONARIO_CANONICO)) {
        if (aliasIgnore.has(key)) continue;
        const alreadyPresent = fileEntries.some(e => {
          const fileName = e.path.split('/').pop().replace(/\.[^/.]+$/, '').toLowerCase();
          const defId = (e.defOverride?.id || '').toLowerCase();
          return fileName === key.toLowerCase() || defId === key.toLowerCase();
        });
        if (!alreadyPresent) {
          let defaultRelPath = `assets/packs/ato1_floresta/infra/${key}.fbx`;
          if (key.startsWith('arvore_floresta_')) {
            defaultRelPath = `assets/packs/ato1_floresta/natureza/${key}.glb`;
          } else if (['cabana_pioneira_floresta', 'casa_enxaimel_floresta', 'celeiro_graos_floresta', 'torre_vigia_floresta', 'shrine', 'sawmill'].includes(key)) {
            defaultRelPath = `assets/packs/ato1_floresta/infra/${key}.glb`;
          } else if (key === 'piso_tabuas_floresta' || key === 'path_a' || key.startsWith('terreno_')) {
            defaultRelPath = `assets/packs/ato1_floresta/vias/${key}.glb`;
          } else if (['nexus', 'iron_gate', 'void_gate'].includes(key)) {
            defaultRelPath = `assets/packs/ato2_talho/infra/${key}.glb`;
          } else if (canonDef.subpack === 'LEGIAO' || canonDef.cat === 'CRIATURAS') {
            defaultRelPath = `assets/characters/models/${key}.fbx`;
          } else if (canonDef.ato === 'ATO_II') {
            const folder = canonDef.subpack === 'INFRA' ? 'infra' : 'aderecos';
            defaultRelPath = `assets/packs/ato2_talho/${folder}/${key}.fbx`;
          } else {
            const folder = canonDef.subpack === 'INFRA' ? 'infra' : (canonDef.subpack === 'NATUREZA' ? 'natureza' : 'aderecos');
            defaultRelPath = `assets/packs/ato1_floresta/${folder}/${key}.fbx`;
          }
          fileEntries.push({
            path: `../town-builder/${defaultRelPath}`,
            size: 32000,
            defOverride: {
              id: key,
              nome: canonDef.papel || key,
              caminho: defaultRelPath,
              act: canonDef.ato || 'ATO_I',
              subpack: canonDef.subpack || canonDef.cat || 'INFRA',
              cat: canonDef.cat || 'INFRA',
              ordem: canonDef.ordem
            }
          });
        }
      }
    }

    // Constrói catálogo aplicando overrides
    this.items = fileEntries.map(f => {
      const fileName = f.path.split('/').pop();
      const ext = fileName.split('.').pop().toLowerCase();
      const rawBase = fileName.replace(/\.[^/.]+$/, '').toLowerCase();
      const canon = DICIONARIO_CANONICO[rawBase] || {};
      const def = f.defOverride || {};

      const act = def.act || canon.ato || 'ATO_I';
      const category = def.cat || canon.cat || 'INFRA';
      const subpack = def.subpack || canon.subpack || category;
      const especialidade = def.especialidade || canon.especialidade || this._inferSpecialty({ name: fileName, subpack, category });
      const ordem = def.ordem || (canon && canon.ordem) || this._inferOrdem({ name: fileName, category, subpack, especialidade, act });
      const criticidade = def.criticidade || canon.criticidade || 'cosmetico';
      // PROTOCOLO DE IMUTABILIDADE DO VAZIO: O Dicionário Canônico tem soberania absoluta sobre o footprint.
      const footprint = ((canon.footprint || def.footprint || '1x1')).replace(/×/g, 'x');
      const sagaGoal = def.saga_goal || canon.sagaGoal || '';
      const autolinkBlueprint = def.autolink_blueprint || canon.autolinkBlueprint || null;
      const cota = def.cota || canon.cota || null;
      const custo = def.custo || canon.custo || { madeira: 10, carneOssos: 0, essencia: 0 };
      const papel = def.nome || canon.papel || fileName;
      const tipo = def.lore || canon.tipo || 'Asset do Vazio';

      // Resolução de Slot Funcional e Ontologia Canônica
      const slotDef = SLOTS_CANONICOS_ATO_1.find(s => s.cascaPadrao === rawBase || (def.slot_id && s.slot_id === def.slot_id));
      const slotId = def.slot_id || (slotDef ? slotDef.slot_id : (canon.slot_id || null));
      const papelOntologico = def.papel || (slotDef ? slotDef.papel : (canon.papelOntologico || null));
      const tagsOntologicas = Array.isArray(def.tags) ? def.tags : (Array.isArray(canon.tags) ? canon.tags : []);
      const capacidade = def.capacidade || canon.capacidade || null;
      const conquistaVinculada = def.conquista_vinculada || (slotDef ? slotDef.conquista : (canon.conquista_vinculada || null));

      const appFolder = this.currentGame === 'dungeon' ? 'dungeon' : (this.currentGame === 'dark' ? 'dark' : 'town-builder');
      let macbuntoPath = f.path.replace(/^\.\.\/(town-builder|dungeon|dark)\//, '').replace(/^\.\//, '');
      if (!macbuntoPath.startsWith('assets/')) {
        macbuntoPath = `assets/${macbuntoPath}`;
      }

      const resolvedModelId = def.id || rawBase;
      const displayName = def.name || def.nome || canon.papel || fileName;
      const resolvedName = fileName || displayName;

      return {
        id: def.id || f.path,
        modelId: resolvedModelId,
        canonId: resolvedModelId,
        slotId,
        slot_id: slotId,
        papelOntologico,
        role: papelOntologico,
        tagsOntologicas,
        capacidade,
        conquistaVinculada,
        conquista_vinculada: conquistaVinculada,
        path: f.path,
        macbuntoPath,
        macbuntoUrl: `http://192.168.15.42:8080/apps/${appFolder}/${macbuntoPath}`,
        name: resolvedName,
        displayName: displayName,
        label: displayName,
        format: ext,
        size: f.size || 0,
        ordem, // 'infra' | 'refino' | 'magic' | 'legiao' | 'natureza' | 'aguas' | 'terrenos' | 'aderecos'
        category,
        subpack,
        especialidade,
        criticidade,
        act,
        actLabel: this.currentGame === 'dark'
          ? (act === 'SETOR_00' ? '🏠 Setor 00: Residência' : (act === 'LEGIAO' ? '🧟 Legião Hostil' : '🩸 Setor 01: Quarentena'))
          : (act === 'ATO_I' ? '🌲 Ato I: Floresta' : (act === 'ATO_II' ? '🩸 Ato II: Talho' : (act === 'LEGIAO' ? '👥 Legião / Criaturas' : '✨ Ato III: Terras Mortas'))),
        tipo,
        papel,
        lootTipo: def.recurso_colheita || def.recurso_foco || canon.lootTipo || 'madeira',
        lootQtd: def.quantidade_colheita || def.capacidade_carga || canon.lootQtd || 1,
        footprint,
        aptoTalho: def.criticidade === 'recurso' || act === 'ATO_II' || !!canon.aptoTalho,
        degradacaoPara: def.degradacao_sucessor || canon.degradacaoPara || '',
        sagaGoal,
        autolinkBlueprint,
        cota,
        custo,
        operacao: def.operacao || canon.operacao || 'passivo',
        capacidadeEstoque: def.capacidade_estoque || canon.capacidadeEstoque || 0,
        recursoEstocado: def.recurso_estocado || canon.recursoEstocado || 'todos',
        vagasTrabalho: def.vagas_trabalho || canon.vagasTrabalho || 0,
        castaTrabalho: def.casta_trabalho || canon.castaTrabalho || 'nenhuma',
        insumoProducao: def.insumo_producao || canon.insumoProducao || 'nenhum',
        produtoGerado: def.produto_gerado || canon.produtoGerado || 'nenhum',
        taxaProducao: def.taxa_producao || canon.taxaProducao || '',
        tipoBonus: def.tipo_bonus || canon.tipoBonus || 'nenhum',
        valorBonus: def.valor_bonus || canon.valorBonus || '',
        canonico: true,
        collider: def.colisor || null,
        footprintValidation: null,
        tags: [category.toLowerCase(), act.toLowerCase(), subpack.toLowerCase(), criticidade, ext],
        theme: 'necro - void',
        hasAnimations: act === 'LEGIAO',
        animationsCount: act === 'LEGIAO' ? 5 : 0,
        animationNames: act === 'LEGIAO' ? ['anim_idle', 'anim_walk', 'anim_work', 'anim_attack', 'anim_death'] : [],
        selected: false,
        favorite: criticidade === 'vital',
        markedDelete: false,
        meta: null,
        inspected: false
      };
    });

    this.items.sort((a, b) => String(a.name || a.id || '').localeCompare(String(b.name || b.id || '')));
    this.selectedId = this.items.length > 0 ? this.items[0].id : null;
  }

  _loadPresetFallback() {
    const presetFiles = [
      { path: '../town-builder/assets/packs/ato1_floresta/infra/cabana_pioneira_floresta.glb', size: 142000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/casa_enxaimel_floresta.glb', size: 185000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/celeiro_graos_floresta.glb', size: 210000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/sawmill.glb', size: 290000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/torre_vigia_floresta.glb', size: 340000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/sanctuary.glb', size: 42000 },
      { path: '../town-builder/assets/packs/ato1_floresta/vias/piso_tabuas_floresta.glb', size: 18000 },
      { path: '../town-builder/assets/packs/ato1_floresta/vias/path_a.glb', size: 18000 },
      // 6 Árvores Canônicas do Ato I (GLB Oficial)
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_01.glb', size: 85000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_02.glb', size: 85000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_04.glb', size: 45000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_06.glb', size: 45000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_08.glb', size: 25000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_10.glb', size: 25000 },
      // Adereços e Portão
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/fence_gate.fbx', size: 12000 },
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/post_lantern.fbx', size: 14000 },
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/bench.fbx', size: 15000 },
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/pumpkin_orange_jackolantern.fbx', size: 18000 },
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/rocks_deco.fbx', size: 22000 },
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/stump.fbx', size: 16000 },
      { path: '../town-builder/assets/packs/ato1_floresta/aderecos/flowers.fbx', size: 12000 },
      // Legião Canônica
      { path: '../town-builder/assets/characters/models/tier1_arrastador_mordecai.fbx', size: 11671000 },
      { path: '../town-builder/assets/characters/models/tier1_cria_cadaverica.fbx', size: 124000 }
    ];

    const aliasIgnore = new Set(['servical', 'arrastador', 'esfolador', 'ascenso']);
    for (const [key, canonDef] of Object.entries(DICIONARIO_CANONICO)) {
      if (aliasIgnore.has(key)) continue;
      if (key.startsWith('arvore_floresta_')) continue;
      if (key === 'shrine' || key === 'sawmill' || key === 'nexus' || key === 'crypt') continue;
      if (!presetFiles.some(p => p.path.includes(key))) {
        const act = canonDef.ato === 'ATO_II' ? 'ato2_talho' : 'ato1_floresta';
        const folder = canonDef.subpack === 'INFRA' ? 'infra' : (canonDef.subpack === 'NATUREZA' ? 'natureza' : 'aderecos');
        presetFiles.push({
          path: `../town-builder/assets/packs/${act}/${folder}/${key}.fbx`,
          size: 32000
        });
      }
    }

    this.setFiles(presetFiles);
  }

  saveCustomItemsToStorage() {
    try {
      const customs = this.items.filter(i => i.canonico === false || (i.tags && i.tags.includes('custom')));
      localStorage.setItem('fbx_forge_custom_assets', JSON.stringify(customs));
    } catch (e) {}
  }

  createFolder(folderPath) {
    const clean = folderPath.trim().replace(/^\/+|\/+$/g, '');
    if (!clean) return;
    this.customFolders.add(clean);
    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  renameFolder(oldPath, newPath) {
    const oldClean = oldPath.trim().replace(/^\/+|\/+$/g, '');
    const newClean = newPath.trim().replace(/^\/+|\/+$/g, '');
    if (!oldClean || !newClean || oldClean === newClean) return;

    if (this.customFolders.has(oldClean)) {
      this.customFolders.delete(oldClean);
      this.customFolders.add(newClean);
    }

    for (const item of this.items) {
      if (item.path.startsWith(oldClean + '/')) {
        item.path = newClean + item.path.substring(oldClean.length);
        item.id = item.path;
      } else if (item.path === oldClean) {
        item.path = newClean;
        item.id = item.path;
      }
    }
    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  renameItem(id, newName) {
    const item = this.items.find(i => i.id === id);
    if (!item || !newName) return;
    const cleanName = newName.trim();
    if (!cleanName) return;

    let finalName = cleanName;
    if (!finalName.includes('.')) {
      finalName = `${cleanName}.${item.format}`;
    }

    const parts = item.path.split('/');
    parts.pop();
    parts.push(finalName);
    item.name = finalName;
    item.path = parts.join('/');
    item.id = item.path;
    this.notify('item_atualizado', item);
  }

  duplicateItem(id, newName) {
    const item = this.items.find(i => i.id === id);
    if (!item) return null;

    const baseName = item.name.replace(/\.[^/.]+$/, '');
    const cleanName = (newName || `${baseName}_variante`).trim();
    let finalName = cleanName;
    if (!finalName.includes('.')) {
      finalName = `${cleanName}.${item.format}`;
    }

    const parts = item.path.split('/');
    parts.pop();
    parts.push(finalName);
    const newPath = parts.join('/');

    const newItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: newPath,
      path: newPath,
      name: finalName,
      canonico: false,
      isNew: true,
      modified: true,
      selected: false,
      favorite: false
    };

    this.items.push(newItem);
    this.selectedId = newItem.id;
    this.notify('catalogo_atualizado', { total: this.items.length });
    this.notify('item_atualizado', newItem);
    return newItem;
  }

  moveItemToFolder(id, targetFolderPath) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;
    const cleanFolder = (targetFolderPath || '').trim().replace(/^\/+|\/+$/g, '');
    item.path = cleanFolder ? `${cleanFolder}/${item.name}` : item.name;
    item.id = item.path;

    const lower = cleanFolder.toLowerCase();
    if (lower.includes('ato1') || lower.includes('ato_i') || lower.includes('floresta')) {
      item.act = 'ATO_I';
      item.actLabel = '🌲 Ato I: Floresta';
    } else if (lower.includes('ato2') || lower.includes('ato_ii') || lower.includes('talho') || lower.includes('cripta')) {
      item.act = 'ATO_II';
      item.actLabel = '🩸 Ato II: Talho';
    } else if (lower.includes('legiao') || lower.includes('minion') || lower.includes('character')) {
      item.act = 'LEGIAO';
      item.actLabel = '👥 Legião / Criaturas';
    }

    this.notify('item_atualizado', item);
  }

  _inferLootTipo(category, act) {
    if (act === 'ATO_II') {
      if (category === 'TALHO') return 'ossos';
      if (category === 'ADERECOS') return 'almas';
      return 'carneOssos';
    }
    if (category === 'NATUREZA') return 'madeira';
    return 'madeira';
  }

  _inferTipoGenerico(category, act) {
    if (act === 'LEGIAO') return 'Criatura Soberana';
    if (act === 'ATO_II') {
      if (category === 'TALHO') return 'Despojo / Abate Interno';
      if (category === 'ADERECOS') return 'Adereço / Luz da Cripta';
      return 'Arquitetura Subterrânea';
    }
    if (category === 'NATUREZA') return 'Flora / Recurso Silvestre';
    if (category === 'INFRA') return 'Infraestrutura Rústica';
    return 'Elemento de Fronteira';
  }

  _inferCategory(name, path) {
    const s = `${name} ${path}`.toLowerCase();
    if (s.includes('bone') || s.includes('meat') || s.includes('corpse') || s.includes('flesh') || s.includes('talho')) {
      return 'TALHO';
    }
    if (s.includes('tree') || s.includes('rock') || s.includes('forest') || s.includes('ground') || s.includes('terrain') || s.includes('road') || s.includes('nature') || s.includes('wood')) {
      return 'NATUREZA';
    }
    if (s.includes('candle') || s.includes('coffin') || s.includes('crypt') || s.includes('urn') || s.includes('potion') || s.includes('chest') || s.includes('bench')) {
      return 'ADERECOS';
    }
    if (s.includes('player') || s.includes('character') || s.includes('monster') || s.includes('ghost') || s.includes('creature') || s.includes('zombie') || s.includes('npc') || s.includes('tentaculo')) {
      return 'CRIATURAS';
    }
    if (s.includes('arch') || s.includes('gate') || s.includes('fence') || s.includes('wall') || s.includes('pillar') || s.includes('house') || s.includes('tower') || s.includes('bridge') || s.includes('muro')) {
      return 'INFRA';
    }
    return 'INFRA';
  }

  _inferSpecialty(item) {
    if (item && item.especialidade) return item.especialidade;
    const name = ((item && item.name) || '').toLowerCase();
    const subpack = ((item && (item.subpack || item.category)) || '').toUpperCase();

    if (subpack === 'INFRA') {
      if (name.includes('cabana') || name.includes('casa') || name.includes('house') || name.includes('hut') || name.includes('enxaimel')) return 'habitacao';
      if (name.includes('celeiro') || name.includes('estoque') || name.includes('granary') || name.includes('stockpile') || name.includes('barrel') || name.includes('crate')) return 'estoque';
      if (name.includes('torre') || name.includes('tower') || name.includes('fence') || name.includes('gate') || name.includes('wall') || name.includes('palissada')) return 'defesa';
      if (name.includes('piso') || name.includes('tabua') || name.includes('path') || name.includes('road') || name.includes('via')) return 'vias';
      if (name.includes('talho') || name.includes('table') || name.includes('cowking') || name.includes('refino') || name.includes('furnace') || name.includes('sawmill')) return 'refino';
      if (name.includes('arch') || name.includes('pillar') || name.includes('crypt') || name.includes('nexus')) return 'arquitetura';
      return 'geral';
    }

    if (subpack === 'NATUREZA') {
      if (name.includes('arvore') || name.includes('tree') || name.includes('pinheiro') || name.includes('pine') || name.includes('stump') || name.includes('carvalho')) return 'arvores';
      if (name.includes('pumpkin') || name.includes('abobora') || name.includes('cogumelo') || name.includes('mushroom') || name.includes('recurso')) return 'recursos';
      if (name.includes('dirt') || name.includes('solo') || name.includes('floor') || name.includes('tile')) return 'solos';
      if (name.includes('grave') || name.includes('cova') || name.includes('fosso')) return 'covas';
      return 'geral';
    }

    if (subpack === 'CONQUISTA' || subpack === 'TALHO') {
      if (name.includes('shrine') || name.includes('totem') || name.includes('altar') || name.includes('fountain')) return 'totens';
      if (name.includes('coffin') || name.includes('sarcofago') || name.includes('sarcophagus')) return 'sarcofagos';
      if (name.includes('talho') || name.includes('butcher')) return 'talho';
      return 'marcos';
    }

    if (subpack === 'ADERECOS') {
      if (name.includes('candle') || name.includes('lantern') || name.includes('luz') || name.includes('post_lantern') || name.includes('lampiao') || name.includes('torch') || name.includes('brazier')) return 'iluminacao';
      if (name.includes('bench') || name.includes('banco') || name.includes('table') || name.includes('chair')) return 'mobiliario';
      if (name.includes('bone') || name.includes('ribcage') || name.includes('skull') || name.includes('reliquia')) return 'reliquias';
      if (name.includes('gravemarker') || name.includes('gravestone') || name.includes('plaque') || name.includes('lapide')) return 'lapides';
      return 'props';
    }

    if (subpack === 'LEGIAO' || subpack === 'CRIATURAS') {
      if (name.includes('mordecai')) return 'soberano';
      if (name.includes('cria') || name.includes('zumbi')) return 'menor';
      if (name.includes('ceifador') || name.includes('carnical')) return 'visceral';
      if (name.includes('guardiao')) return 'guardiao';
      return 'servos';
    }

    return 'geral';
  }

  _inferOrdem(item) {
    if (item && item.ordem) return item.ordem;
    const name = ((item && item.name) || '').toLowerCase();
    const cat = ((item && item.category) || '').toLowerCase();
    const subpack = ((item && item.subpack) || '').toLowerCase();
    const spec = ((item && item.especialidade) || '').toLowerCase();
    const act = ((item && item.act) || '').toLowerCase();

    // 1. Legião Imortal (Criaturas, servos, mordecai, ceifador, cria)
    if ((cat === 'criaturas' || subpack === 'legiao' || act === 'legiao' || name.includes('mordecai') || name.includes('cria') || name.includes('ceifador') || name.includes('zombie')) && !name.includes('estatua')) {
      return 'legiao';
    }

    // 2. Pisos, Terrenos & Solos (Prioridade antes de 'talho' para classificar talho_int_piso_* e terreno_* em Terrenos)
    if (cat === 'terrenos' || subpack === 'terrenos' || spec === 'solos' || spec === 'covas' || name.startsWith('terreno_') || name.includes('_piso_') || name === 'piso_tabuas_floresta' || name === 'path_a' || name.includes('floor_dirt') || name.includes('floor_grass') || name.includes('terrain') || name.includes('dirt') || name.includes('grave') || name.includes('fosso')) {
      return 'terrenos';
    }

    // 3. Infraestrutura Arquitetônica de Dungeon / Cripta (Paredes, Pilares, Portas, Portais)
    if (name.includes('_parede_') || name.includes('_pilar_') || name.includes('_portas_') || name.includes('_portal_') || name.startsWith('talho_int_')) {
      return 'infra';
    }

    // 4. Adereços de Cripta / Talho (Props decorativos e relíquias)
    if (name.startsWith('talho_prop_')) {
      return 'aderecos';
    }

    // 5. Refino Visceral (Mesas de talho, cowking, bancadas de evisceração, talho_disp_*)
    if (spec === 'refino' || cat === 'talho' || subpack === 'talho' || name.startsWith('talho_disp_') || name.includes('butcher') || name.includes('cowking') || name.includes('talho') || name.includes('eviscera')) {
      return 'refino';
    }

    // 3. Magia & Âncoras (Totens de almas, santuários, shrine, altar)
    if (spec === 'totens' || name.includes('shrine') || name.includes('worship') || name.includes('totem') || name.includes('altar') || name.includes('santuario') || name.includes('sanctuary') || name.includes('ancora') || name.includes('portal')) {
      return 'magic';
    }

    // 4. Vias & Correntes (Pisos de tábuas, caminhos, passadiços, estradas)
    if (spec === 'vias' || name.includes('path') || name.includes('piso') || name.includes('passadico') || name.includes('bridge') || name.includes('ponte') || name.includes('road')) {
      return 'aguas';
    }

    // 5. Solos e Biomas (Terra revolvida, terrenos, covas, fossos)
    if (spec === 'solos' || spec === 'covas' || name.includes('floor_dirt') || name.includes('floor_grass') || name.includes('terrain') || name.includes('dirt') || name.includes('grave') || name.includes('fosso')) {
      return 'terrenos';
    }

    // 6. Natureza Canônica (Ato I = Estritamente arvore_floresta_01..10)
    if (name.startsWith('arvore_floresta_') || spec === 'arvores') {
      return 'natureza';
    }
    if (cat === 'natureza' || subpack === 'natureza') {
      if ((act === 'ato_i' || act === 'ato1') && (name.includes('tree_') || name.includes('pine')) && !name.startsWith('arvore_floresta_')) {
        return 'terrenos';
      }
      return 'natureza';
    }

    // 7. Adereços & Props (Postes de lampião, bancos, abóboras decoradas, ossadas, crânios)
    if (cat === 'aderecos' || subpack === 'aderecos' || spec === 'props' || spec === 'iluminacao' || spec === 'mobiliario' || spec === 'reliquias' || spec === 'lapides' || name.includes('pumpkin') || name.includes('lantern') || name.includes('bench') || name.includes('candle') || name.includes('skull') || name.includes('bone') || name.includes('ribcage') || name.includes('coffin') || name.includes('stump') || name.includes('flowers') || name.includes('rocks_deco')) {
      return 'aderecos';
    }

    // 8. Natureza genérica para outros atos (não polui Ato I)
    if (name.includes('tree') || name.includes('arvore') || name.includes('pine') || name.includes('carvalho')) {
      if (act === 'ato_i' || act === 'ato1') return 'terrenos';
      return 'natureza';
    }

    // 9. Infraestrutura (Casas, celeiros, armazéns, cercas, torres, arcos, criptas)
    if (cat === 'infra' || subpack === 'infra' || spec === 'habitacao' || spec === 'moradia' || spec === 'estoque' || spec === 'defesa' || spec === 'artilharia' || spec === 'vias' || spec === 'arquitetura' || name.includes('cabana') || name.includes('casa') || name.includes('granary') || name.includes('celeiro') || name.includes('stockpile') || name.includes('torre') || name.includes('fence') || name.includes('gate') || name.includes('wall') || name.includes('arch') || name.includes('pillar') || name.includes('crypt')) {
      return 'infra';
    }

    return 'infra';
  }

  _inferAct(name, path) {
    const s = `${name} ${path}`.toLowerCase();
    if (s.includes('player') || s.includes('character') || s.includes('monster') || s.includes('ghost') || s.includes('creature') || s.includes('zombie') || s.includes('cria') || s.includes('ceifador') || s.includes('guardiao') || s.includes('mordecai') || s.includes('servical') || s.includes('arrastador') || s.includes('esfolador') || s.includes('ascenso')) {
      if (s.includes('ceifador') || s.includes('esfolador') || s.includes('tier2')) return 'ATO_II';
      if (s.includes('guardiao') || s.includes('ascenso') || s.includes('tier3')) return 'ATO_III';
      return 'ATO_I';
    }
    if (s.includes('bone') || s.includes('meat') || s.includes('corpse') || s.includes('flesh') || s.includes('talho') ||
        s.includes('candle') || s.includes('coffin') || s.includes('crypt') || s.includes('grave') || s.includes('ribcage') ||
        s.includes('skull') || s.includes('shrine') || s.includes('plaque') || s.includes('arch') || s.includes('pillar') ||
        s.includes('sarcophagus') || s.includes('fountain') || s.includes('interior')) {
      return 'ATO_II';
    }
    if (s.includes('void_portal') || s.includes('runic_pillar') || s.includes('ato3') || s.includes('ato_iii')) {
      return 'ATO_III';
    }
    return 'ATO_I';
  }

  updateItemInspection(id, { animations, meta }) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;

    item.inspected = true;
    item.animationsCount = animations ? animations.length : 0;
    item.hasAnimations = item.animationsCount > 0;
    item.animationNames = animations ? animations.map(a => a.name || 'Clip Sem Nome') : [];
    item.meta = meta;

    // PROTOCOLO DE IMUTABILIDADE DO VAZIO: O footprint canônico é sagrado!
    // A Bounding Box do Three.js NUNCA deve sobrescrever o footprint definido no manifesto/dicionário.
    // Apenas atribui fallback caso o item venha sem nenhum footprint estabelecido.
    if (!item.footprint && meta && meta.footprint) {
      item.footprint = (meta.footprint.tiles || '1x1').replace('×', 'x');
    }
    if (meta && meta.collider && !item.collider) {
      item.collider = meta.collider;
    }

    // Valida a geometria inspecionada contra o Footprint Canônico declarado
    if (meta && meta.dimensions) {
      const metrics = meta.footprintValidation || FootprintValidator.analyze({
        width: meta.dimensions.x,
        height: meta.dimensions.y,
        depth: meta.dimensions.z,
        minY: meta.minY ?? 0,
        centerX: meta.centerX ?? 0,
        centerZ: meta.centerZ ?? 0
      });
      item.footprintValidation = FootprintValidator.validateAgainstDeclared(metrics, item.footprint || '1x1');
    }

    if (item.hasAnimations && item.category === 'INFRA') {
      item.category = 'CRIATURAS';
      item.subpack = 'LEGIAO';
    }

    this.notify('item_inspecionado', item);
  }

  setItemCategory(id, category) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.category = category;
      this.notify('item_atualizado', item);
    }
  }

  selectItem(id) {
    if (this.selectedId === id) return;
    this.selectedId = id;
    this.notify('selecao_mudou', this.getSelectedItem());
  }

  getSelectedItem() {
    return this.items.find(i => i.id === this.selectedId) || null;
  }

  getNextItem() {
    const visible = this.getFilteredItems();
    const curIdx = visible.findIndex(i => i.id === this.selectedId);
    if (curIdx >= 0 && curIdx < visible.length - 1) {
      return visible[curIdx + 1];
    }
    return null;
  }

  getPrevItem() {
    const visible = this.getFilteredItems();
    const curIdx = visible.findIndex(i => i.id === this.selectedId);
    if (curIdx > 0) {
      return visible[curIdx - 1];
    }
    return null;
  }

  setSearchQuery(q) {
    this.searchQuery = (q || '').trim().toLowerCase();
    this.notify('filtro_mudou', { query: this.searchQuery, filter: this.activeFilter });
  }

  setActiveFilter(filterName) {
    this.activeFilter = filterName;
    this.notify('filtro_mudou', { query: this.searchQuery, filter: this.activeFilter });
  }

  setOrdemFilter(ordem) {
    this.ordemFilter = ordem || 'all';
    this.specialtyFilter = 'all'; // reseta especialidade ao trocar ordem
    this.notify('filtro_mudou', { ordem: this.ordemFilter, act: this.actFilter, filter: this.activeFilter });
  }

  setActFilter(act) {
    this.actFilter = act || 'all';
    this.specialtyFilter = 'all'; // reseta especialidade ao trocar ato
    this.notify('filtro_mudou', { ordem: this.ordemFilter, act: this.actFilter, subpack: this.subpackFilter, specialty: this.specialtyFilter, filter: this.activeFilter });
  }

  setSubpackFilter(subpack) {
    this.subpackFilter = subpack || 'all';
    this.specialtyFilter = 'all'; // reseta especialidade ao trocar subpack
    this.notify('filtro_mudou', { act: this.actFilter, subpack: this.subpackFilter, specialty: this.specialtyFilter, filter: this.activeFilter });
  }

  setSpecialtyFilter(specialty) {
    this.specialtyFilter = specialty || 'all';
    this.notify('filtro_mudou', { act: this.actFilter, subpack: this.subpackFilter, specialty: this.specialtyFilter, filter: this.activeFilter });
  }

  getSpecialtiesForOrdem(ordem = this.ordemFilter, act = this.actFilter) {
    const list = this.items.filter(item => {
      if (act !== 'all' && item.act !== act) return false;
      if (ordem !== 'all') {
        const matchesTerrenos = ordem === 'terrenos' && (item.ordem === 'terrenos' || item.ordem === 'aguas' || item.ordem === 'vias');
        if (!matchesTerrenos && item.ordem !== ordem) return false;
      }
      return true;
    });
    const set = new Set();
    for (const item of list) {
      if (item.especialidade) set.add(item.especialidade);
    }
    return Array.from(set);
  }

  getSpecialtiesForSubpack(subpack = this.subpackFilter, act = this.actFilter) {
    const list = this.items.filter(item => {
      if (act !== 'all' && item.act !== act) return false;
      if (subpack !== 'all' && (item.subpack || item.category) !== subpack) return false;
      return true;
    });
    const set = new Set();
    for (const item of list) {
      if (item.especialidade) set.add(item.especialidade);
    }
    return Array.from(set);
  }

  toggleFavorite(id) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.favorite = !item.favorite;
      this.notify('item_atualizado', item);
    }
  }

  toggleMarkedDelete(id) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.markedDelete = !item.markedDelete;
      this.notify('item_atualizado', item);
    }
  }

  toggleSelected(id) {
    const item = this.items.find(i => i.id === id);
    if (item) {
      item.selected = !item.selected;
      this.notify('selecoes_massa_mudou', { count: this.getSelectedCount() });
    }
  }

  selectAllVisible(select = true) {
    const visible = this.getFilteredItems();
    for (const item of visible) {
      item.selected = select;
    }
    this.notify('selecoes_massa_mudou', { count: this.getSelectedCount() });
  }

  invertSelection() {
    const visible = this.getFilteredItems();
    for (const item of visible) {
      item.selected = !item.selected;
    }
    this.notify('selecoes_massa_mudou', { count: this.getSelectedCount() });
  }

  getSelectedCount() {
    return this.items.filter(i => i.selected).length;
  }

  removeItem(id) {
    const idx = this.items.findIndex(i => i.id === id);
    if (idx >= 0) {
      const removed = this.items.splice(idx, 1)[0];
      if (this.selectedId === id) {
        this.selectedId = this.items.length > 0 ? this.items[Math.min(idx, this.items.length - 1)].id : null;
      }
      this.notify('item_removido', removed);
    }
  }

  removeMultiple(ids) {
    const idSet = new Set(ids);
    this.items = this.items.filter(i => !idSet.has(i.id));
    if (idSet.has(this.selectedId)) {
      this.selectedId = this.items.length > 0 ? this.items[0].id : null;
    }
    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  getFilteredItems() {
    return this.items.filter(item => {
      // 1. Busca textual abrangente (ID, Nome do Modelo, Caminho e Atributos)
      if (this.searchQuery) {
        const matchId = (item.modelId || '').toLowerCase().includes(this.searchQuery) || (item.canonId || '').toLowerCase().includes(this.searchQuery);
        const matchName = (item.name || '').toLowerCase().includes(this.searchQuery);
        const matchPath = (item.path || '').toLowerCase().includes(this.searchQuery);
        const matchAnim = (item.animationNames || []).some(a => a.toLowerCase().includes(this.searchQuery));
        const matchCat = (item.category || '').toLowerCase().includes(this.searchQuery);
        const matchSub = (item.subpack || '').toLowerCase().includes(this.searchQuery);
        const matchSpec = (item.especialidade || '').toLowerCase().includes(this.searchQuery);
        const matchGoal = (item.sagaGoal || '').toLowerCase().includes(this.searchQuery);
        const matchPapel = (item.papel || '').toLowerCase().includes(this.searchQuery);
        if (!matchId && !matchName && !matchPath && !matchAnim && !matchCat && !matchSub && !matchSpec && !matchGoal && !matchPapel) {
          return false;
        }
      }

      // 1.5 Filtro de Ordem do Domínio (Nível 1 Soberano: infra, refino, magic, legiao, natureza, terrenos/vias, aderecos)
      if (this.ordemFilter !== 'all') {
        const matchesTerrenos = this.ordemFilter === 'terrenos' && (item.ordem === 'terrenos' || item.ordem === 'aguas' || item.ordem === 'vias');
        if (!matchesTerrenos && item.ordem !== this.ordemFilter) {
          return false;
        }
      }

      // 2. Filtro de Ato / Bioma / Estrato
      if (this.actFilter !== 'all') {
        const isDungeonStratum = this.currentGame === 'dungeon' && (this.actFilter === 'estrato_1_cripta' || this.actFilter === 'estrato_2_abatedouro');
        if (!isDungeonStratum && item.act !== this.actFilter) {
          return false;
        }
      }

      // 3. Filtro de Sub-Pack
      if (this.subpackFilter !== 'all' && (item.subpack || item.category) !== this.subpackFilter) {
        return false;
      }

      // 4. Filtro de Especialidade Funcional
      if (this.specialtyFilter !== 'all' && item.especialidade !== this.specialtyFilter) {
        return false;
      }

      // 5. Filtros de legado / atalhos de clique
      if (this.activeFilter.startsWith('cat_')) {
        const targetCat = this.activeFilter.replace('cat_', '');
        return item.category === targetCat;
      }

      if (this.activeFilter.startsWith('act_')) {
        const targetAct = this.activeFilter.replace('act_', '');
        return item.act === targetAct;
      }

      if (this.activeFilter.startsWith('sub_')) {
        const targetSub = this.activeFilter.replace('sub_', '');
        return (item.subpack || item.category) === targetSub;
      }

      switch (this.activeFilter) {
        case 'animated':
          return item.hasAnimations;
        case 'static':
          return !item.hasAnimations && item.inspected;
        case 'favorites':
          return item.favorite;
        case 'markedDelete':
          return item.markedDelete;
        case 'glb_only':
          return item.format === 'glb' || item.format === 'gltf';
        case 'fbx_only':
          return item.format === 'fbx';
        case 'all':
        default:
          return true;
      }
    });
  }

  /**
   * Constrói uma árvore de diretórios para exibição hierárquica
   */
  getFolderTree() {
    const root = { name: 'Raiz', path: '', isDirectory: true, children: new Map(), items: [] };

    for (const folder of this.customFolders) {
      const parts = folder.split('/');
      let current = root;
      let currPath = '';
      for (const part of parts) {
        currPath = currPath ? `${currPath}/${part}` : part;
        if (!current.children.has(part)) {
          current.children.set(part, {
            name: part,
            path: currPath,
            isDirectory: true,
            children: new Map(),
            items: []
          });
        }
        current = current.children.get(part);
      }
    }

    for (const item of this.getFilteredItems()) {
      const parts = item.path.split('/');
      parts.pop();

      let current = root;
      let currPath = '';
      for (const part of parts) {
        currPath = currPath ? `${currPath}/${part}` : part;
        if (!current.children.has(part)) {
          current.children.set(part, {
            name: part,
            path: currPath,
            isDirectory: true,
            children: new Map(),
            items: []
          });
        }
        current = current.children.get(part);
      }
      current.items.push(item);
    }

    return root;
  }

  /**
   * Auditoria de Integridade de Bioma / Cápsula
   * Verifica se assets vitais, cotas de colheita e objetivos de saga estão satisfeitos.
   */
  auditBiomeIntegrity(actKey = 'ATO_I') {
    const biomeItems = this.items.filter(i => i.act === actKey);
    const vitalMissing = [];
    const quotas = [];
    const sagaGoals = [];

    let totalBytes = 0;
    const subpackCounts = { INFRA: 0, NATUREZA: 0, CONQUISTA: 0, ADERECOS: 0, LEGIAO: 0 };

    // 1. Contagens e Pesos
    for (const item of biomeItems) {
      totalBytes += item.size;
      const sub = item.subpack || item.category || 'INFRA';
      if (subpackCounts[sub] !== undefined) subpackCounts[sub]++;
      if (item.sagaGoal && !sagaGoals.includes(item.sagaGoal)) {
        sagaGoals.push(item.sagaGoal);
      }
    }

    // 2. Identificação de Itens Modificados / Novos na Sessão
    const modifiedItems = biomeItems.filter(i => i.isNew || i.modified || i.canonico === false);

    // 3. Checagem de Cotas
    if (actKey === 'ATO_I') {
      const treeCount = biomeItems.filter(i => (i.subpack === 'NATUREZA' || i.category === 'NATUREZA' || i.ordem === 'natureza') && (i.name.includes('arvore') || i.name.includes('tree'))).length;
      quotas.push({
        tipo: 'Árvores Colhíveis (Madeira)',
        desejado: 4,
        encontrado: treeCount,
        atingido: treeCount >= 4
      });

      const infraVital = biomeItems.filter(i => (i.subpack === 'INFRA' || i.category === 'INFRA' || i.ordem === 'infra') && i.criticidade === 'vital').length;
      quotas.push({
        tipo: 'Infraestruturas Vitais (Cabana/Casa/Celeiro)',
        desejado: 3,
        encontrado: infraVital,
        atingido: infraVital >= 3
      });

      const butcherTable = this.items.find(i => i.name.includes('butcher_table') || i.name.includes('coffin') || i.sagaGoal === 'missa_do_talho');
      if (!butcherTable) {
        vitalMissing.push('Mesa do Talho (Transição para Ato II)');
      }
    } else if (actKey === 'ATO_II') {
      const talhoProps = biomeItems.filter(i => i.subpack === 'ADERECOS' || i.category === 'TALHO').length;
      quotas.push({
        tipo: 'Despojos & Ossos de Evisceração',
        desejado: 4,
        encontrado: talhoProps,
        atingido: talhoProps >= 4
      });
    }

    // 4. GATEKEEPER DE PRÉ-VOO: Auditoria dos 23 Slots Funcionais Canônicos
    let slotsGatekeeper = null;
    if (actKey === 'ATO_I') {
      const slotResults = SLOTS_CANONICOS_ATO_1.map(s => {
        const itemEncontrado = this.items.find(i => (i.slot_id && i.slot_id.toUpperCase() === s.slot_id) || i.modelId === s.cascaPadrao || i.canonId === s.cascaPadrao);
        return {
          slot_id: s.slot_id,
          ordem: s.ordem,
          papel: s.papel,
          cascaPadrao: s.cascaPadrao,
          fp: s.fp,
          presente: !!itemEncontrado,
          modelo: itemEncontrado ? itemEncontrado.name : null
        };
      });

      const totalSlots = SLOTS_CANONICOS_ATO_1.length;
      const validos = slotResults.filter(s => s.presente).length;
      const faltando = slotResults.filter(s => !s.presente).map(s => `${s.slot_id} (${s.papel})`);
      const ordens = {
        NATUREZA: slotResults.filter(s => s.ordem === 'NATUREZA' && s.presente).length,
        INFRA: slotResults.filter(s => s.ordem === 'INFRA' && s.presente).length,
        ADERECOS: slotResults.filter(s => s.ordem === 'ADERECOS' && s.presente).length,
        CONQUISTA: slotResults.filter(s => s.ordem === 'CONQUISTA' && s.presente).length,
        TERRENOS: slotResults.filter(s => s.ordem === 'TERRENOS' && s.presente).length,
        LEGIAO: slotResults.filter(s => s.ordem === 'LEGIAO' && s.presente).length
      };

      slotsGatekeeper = {
        totalSlots,
        validos,
        aprovado: validos === totalSlots,
        faltando,
        ordens,
        slots: slotResults
      };

      if (!slotsGatekeeper.aprovado) {
        vitalMissing.push(`Gatekeeper de Pré-Voo: Faltam ${faltando.length} slots (${faltando.join(', ')})`);
      }
    }

    const isValid = vitalMissing.length === 0 && quotas.every(q => q.atingido);

    return {
      actKey,
      biomeName: actKey === 'ATO_I' ? 'Ato I · A Floresta Negra' : (actKey === 'ATO_II' ? 'Ato II · O Distrito do Talho' : 'Legião de Criaturas'),
      totalItems: biomeItems.length,
      subpackCounts,
      modifiedItems,
      totalBytes,
      formattedSize: this.formatBytes(totalBytes),
      vitalMissing,
      quotas,
      slotsGatekeeper,
      sagaGoals,
      isValid
    };
  }

  /**
   * Audita simultaneamente a integridade do Bioma e as 4 Verticais de Conquistas (Saga Goals & Blueprints).
   * @param {string} actFilter Filtro de ato ('all' | 'ATO_I' | 'ATO_II' | 'ATO_III')
   */
  auditAchievementsAndBiomes(actFilter = 'all') {
    const biomeAudit = this.auditBiomeIntegrity(actFilter === 'all' ? 'ATO_I' : actFilter);

    // Indexa IDs base e sagaGoals presentes no catálogo
    const catalogBaseIds = new Set();
    const catalogGoals = new Set();
    const blueprintsLinked = new Set();

    for (const item of this.items) {
      const baseId = (item.name || '').replace(/\.[^/.]+$/, '').toLowerCase();
      catalogBaseIds.add(baseId);
      if (item.sagaGoal) catalogGoals.add(item.sagaGoal);
      if (item.autolinkBlueprint) blueprintsLinked.add(item.autolinkBlueprint);
      const canon = DICIONARIO_CANONICO[baseId];
      if (canon) {
        if (canon.sagaGoal) catalogGoals.add(canon.sagaGoal);
        if (canon.autolinkBlueprint) blueprintsLinked.add(canon.autolinkBlueprint);
      }
    }

    const verticalsReport = {};
    let totalAchievements = 0;
    let coveredAchievements = 0;

    for (const [vertKey, vertDef] of Object.entries(VERTICAIS_CONQUISTAS)) {
      const filteredConquistas = vertDef.conquistas.filter(c => actFilter === 'all' || c.ato === actFilter);
      const auditedConquistas = filteredConquistas.map(c => {
        const matchedAssets = c.metaAssets.filter(assetKey => catalogBaseIds.has(assetKey.toLowerCase()));
        const isCovered = catalogGoals.has(c.id) || matchedAssets.length > 0;
        totalAchievements++;
        if (isCovered) coveredAchievements++;

        return {
          ...c,
          coberta: isCovered,
          assetsEncontrados: matchedAssets
        };
      });

      verticalsReport[vertKey] = {
        id: vertDef.id,
        titulo: vertDef.titulo,
        subtitulo: vertDef.subtitulo,
        cor: vertDef.cor,
        total: auditedConquistas.length,
        cobertas: auditedConquistas.filter(a => a.coberta).length,
        conquistas: auditedConquistas
      };
    }

    return {
      actFilter,
      biomeAudit,
      verticals: verticalsReport,
      totalAchievements,
      coveredAchievements,
      coverageRatio: totalAchievements > 0 ? parseFloat((coveredAchievements / totalAchievements).toFixed(2)) : 1.0,
      blueprintsLinked: Array.from(blueprintsLinked),
      allVerticalsHealthy: coveredAchievements === totalAchievements
    };
  }

  /**
   * Constrói o manifesto de assets detalhado para ferramentas e testes E2E
   */
  generateManifest() {
    return {
      manifesto_versao: "2.0.0-necro-void",
      data_geracao: new Date().toISOString(),
      total_assets: this.items.length,
      pastas_customizadas: Array.from(this.customFolders),
      assets: this.items.map(item => ({
        id: item.id,
        nome_arquivo: item.name,
        caminho: item.path,
        formato: item.format,
        ato: item.act,
        categoria: item.category,
        subpack: item.subpack,
        especialidade: item.especialidade,
        footprint: item.footprint,
        autolink_blueprint: item.autolinkBlueprint || undefined,
        tamanho_bytes: item.size
      }))
    };
  }

  /**
   * Constrói o manifesto canônico em formato de Cápsula Unificada de Biomas
   */
  generateCanonicalBiomeManifest() {
    const base = this.canonicalManifest ? JSON.parse(JSON.stringify(this.canonicalManifest)) : {};

    base.$schema = "https://json-schema.org/draft/2020-12/schema";
    base.jogo = "necro - void";
    base.titulo = "necro - void · Manifesto Canônico de Atos, Biomas, Sub-Packs & Cápsulas 3D";
    base.versao = "2.0.0-capsulas";
    base.data_homologacao = new Date().toISOString().split('T')[0];
    base.arquiteto = "O Arquiteto do Vazio";
    base.dogmaMedicao = DOGMA_MEDICAO;
    base.dogma_medicao = DOGMA_MEDICAO;
    base.verticaisConquistas = VERTICAIS_CONQUISTAS;
    base.verticais_conquistas = VERTICAIS_CONQUISTAS;

    if (!base.biomas_e_atos) base.biomas_e_atos = {};
    if (!base.biomas_e_atos.ato_1) base.biomas_e_atos.ato_1 = { id: "ato1_floresta_negra", nome: "Ato I · A Floresta Negra", subpacks: {} };
    if (!base.biomas_e_atos.ato_2) base.biomas_e_atos.ato_2 = { id: "ato2_distrito_do_talho", nome: "Ato II · O Distrito do Talho", subpacks: {} };
    if (!base.biomas_e_atos.ato_3) base.biomas_e_atos.ato_3 = { id: "ato3_terras_mortas", nome: "Ato III · As Terras Mortas & Bastião Abissal", subpacks: {} };

    // Agrupa itens do catálogo por Bioma e Sub-Pack
    const mapSubpacks = (actKey) => {
      const itemsOfAct = this.items.filter(i => i.act === actKey);
      const subpacks = { INFRA: [], NATUREZA: [], TERRENOS: [], CONQUISTA: [], ADERECOS: [], LEGIAO: [] };

      for (const item of itemsOfAct) {
        const sub = item.subpack || item.category || 'ADERECOS';
        const targetSubKey = subpacks[sub] ? sub : 'ADERECOS';

        subpacks[targetSubKey].push({
          id: item.name.replace(/\.[^/.]+$/, '').toLowerCase(),
          nome: item.papel || item.name,
          ordem: item.ordem || undefined,
          slot_id: item.slot_id || item.slotId || undefined,
          papel: item.papelOntologico || item.role || undefined,
          role: item.role || item.papelOntologico || undefined,
          tags: (item.tagsOntologicas && item.tagsOntologicas.length > 0) ? item.tagsOntologicas : undefined,
          capacidade: item.capacidade || undefined,
          conquista_vinculada: item.conquista_vinculada || item.conquistaVinculada || undefined,
          formato: item.format,
          tipo_midia: (item.tipo_midia || (item.format === 'png' || item.format === 'webp' ? 'billboard_png' : undefined)),
          caminho: item.path ? item.path.replace(/^\.\.\/town-builder\//, '') : `assets/${item.name}`,
          criticidade: item.criticidade || 'cosmetico',
          footprint: (item.footprint || '1x1').replace('×', 'x'),
          colisor: item.collider || (item.meta?.dimensions ? [item.meta.dimensions.x, item.meta.dimensions.y, item.meta.dimensions.z] : [1.0, 1.0, 1.0]),
          custo: item.custo || { madeira: 10, carneOssos: 0, essencia: 0 },
          saga_goal: item.sagaGoal || undefined,
          sagaGoal: item.sagaGoal || undefined,
          autolink_blueprint: item.autolinkBlueprint || undefined,
          autolinkBlueprint: item.autolinkBlueprint || undefined,
          cota: item.cota || undefined,
          recurso_colheita: item.lootTipo || undefined,
          quantidade_colheita: item.lootQtd || undefined,
          degradacao_sucessor: item.degradacaoPara || undefined,
          // Propriedades Econômicas, Operacionais & Bônus (Motor Void)
          operacao: item.operacao || undefined,
          capacidade_estoque: item.capacidadeEstoque || undefined,
          recurso_estocado: item.recursoEstocado || undefined,
          vagas_trabalho: item.vagasTrabalho || undefined,
          casta_trabalho: item.castaTrabalho || undefined,
          insumo_producao: item.insumoProducao || undefined,
          produto_gerado: item.produtoGerado || undefined,
          taxa_producao: item.taxaProducao || undefined,
          tipo_bonus: item.tipoBonus || undefined,
          valor_bonus: item.valorBonus || undefined
        });
      }
      return subpacks;
    };

    base.biomas_e_atos.ato_1.subpacks = mapSubpacks('ATO_I');
    base.biomas_e_atos.ato_2.subpacks = mapSubpacks('ATO_II');
    base.biomas_e_atos.ato_3.subpacks = mapSubpacks('ATO_III');

    // Tríade da Legião
    const legiaoItems = this.items.filter(i => i.act === 'LEGIAO' || i.subpack === 'LEGIAO' || i.category === 'CRIATURAS');
    if (legiaoItems.length > 0) {
      base.triade_criaturas_soberanas = legiaoItems.map(c => ({
        id: c.name.replace(/\.[^/.]+$/, '').toLowerCase(),
        nome: c.papel || c.name,
        slot_id: c.slot_id || c.slotId || undefined,
        papel: c.papelOntologico || c.role || undefined,
        role: c.role || c.papelOntologico || undefined,
        tags: (c.tagsOntologicas && c.tagsOntologicas.length > 0) ? c.tagsOntologicas : undefined,
        capacidade: c.capacidade || undefined,
        conquista_vinculada: c.conquista_vinculada || c.conquistaVinculada || undefined,
        ato: c.act || 'ATO_I',
        caminho_modelo: c.path.replace(/^\.\.\/town-builder\//, ''),
        subpack: 'LEGIAO',
        criticidade: 'vital',
        footprint: c.footprint || '1x1',
        colisor: c.collider || [0.6, 2.4, 0.6],
        recurso_foco: c.lootTipo || 'madeira',
        saga_goal: c.sagaGoal || undefined,
        sagaGoal: c.sagaGoal || undefined,
        autolink_blueprint: c.autolinkBlueprint || undefined,
        autolinkBlueprint: c.autolinkBlueprint || undefined,
        lore: c.tipo || 'Criatura Soberana'
      }));
    }

    return base;
  }

  getStats() {
    let totalBytes = 0;
    let animatedCount = 0;
    let staticCount = 0;
    let glbCount = 0;
    let fbxCount = 0;
    let markedDeleteCount = 0;
    let selectedCount = 0;

    for (const item of this.items) {
      totalBytes += item.size;
      if (item.hasAnimations) animatedCount++;
      else if (item.inspected) staticCount++;
      if (item.format === 'glb' || item.format === 'gltf') glbCount++;
      else if (item.format === 'fbx') fbxCount++;
      if (item.markedDelete) markedDeleteCount++;
      if (item.selected) selectedCount++;
    }

    return {
      total: this.items.length,
      animatedCount,
      staticCount,
      glbCount,
      fbxCount,
      markedDeleteCount,
      selectedCount,
      totalBytes
    };
  }

  formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }
}
