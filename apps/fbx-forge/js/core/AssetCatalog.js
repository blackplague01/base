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
      { id: 'primeiro_bastião', nome: 'O Primeiro Bastião', ato: 'ATO_I', metaAssets: ['cabana_pioneira_floresta', 'nexus'] },
      { id: 'povoamento_sombrio', nome: 'Povoamento Sombrio', ato: 'ATO_I', metaAssets: ['casa_enxaimel_floresta'] },
      { id: 'estocagem_do_abismo', nome: 'Estocagem do Abismo', ato: 'ATO_I', metaAssets: ['celeiro_graos_floresta', 'granary', 'stockpile'] },
      { id: 'olhar_do_vazio', nome: 'O Olhar do Vazio', ato: 'ATO_I', metaAssets: ['torre_vigia_floresta', 'tower'] },
      { id: 'lenhador_ancestral', nome: 'Lenhador Ancestral', ato: 'ATO_I', metaAssets: ['arvore_floresta_01', 'arvore_floresta_02', 'arvore_floresta_03', 'sawmill'] },
      { id: 'lenhador_sombrio', nome: 'Ceifador da Floresta Negra', ato: 'ATO_I', metaAssets: ['arvore_floresta_04', 'arvore_floresta_08'] }
    ]
  },
  VERTICAL_II: {
    id: 'VERTICAL_II',
    titulo: 'Vertical II · A Missa do Talho',
    subtitulo: 'Evisceração, Criptas, Sarcófagos & Relíquias',
    cor: '#dc2626',
    conquistas: [
      { id: 'missa_do_talho', nome: 'A Missa do Talho', ato: 'ATO_II', metaAssets: ['butcher_table', 'cowking', 'talho'] },
      { id: 'banquete_dos_carniçais', nome: 'Banquete dos Carniçais', ato: 'ATO_II', metaAssets: ['shrine', 'bone_altar', 'blood_fountain'] },
      { id: 'despertar_da_nobreza_putrefata', nome: 'Despertar da Nobreza Putrefata', ato: 'ATO_II', metaAssets: ['coffin_decorated', 'sarcophagus', 'crypt'] }
    ]
  },
  VERTICAL_III: {
    id: 'VERTICAL_III',
    titulo: 'Vertical III · A Soberania da Legião',
    subtitulo: 'Servos, Arrastadores, Esfoladores & Guardiões',
    cor: '#22d3ee',
    conquistas: [
      { id: 'olhar_de_mordecai', nome: 'O Olhar de Mordecai', ato: 'ATO_I', metaAssets: ['tier1_arrastador_mordecai', 'arrastador'] },
      { id: 'despertar_dos_servos', nome: 'Despertar dos Servos', ato: 'ATO_I', metaAssets: ['tier1_cria_cadaverica', 'servical'] },
      { id: 'ceifa_abissal', nome: 'A Ceifa Abissal', ato: 'ATO_II', metaAssets: ['tier2_ceifador_carnical', 'esfolador'] },
      { id: 'ascensao_ao_vazio', nome: 'Ascensão ao Vazio', ato: 'ATO_III', metaAssets: ['tier3_guardiao_ascenso', 'ascenso'] }
    ]
  },
  VERTICAL_IV: {
    id: 'VERTICAL_IV',
    titulo: 'Vertical IV · As Infrações do Vazio',
    subtitulo: 'Âncoras, Portais Abissais, Santuários & Liturgia',
    cor: '#c084fc',
    conquistas: [
      { id: 'sede_de_almas', nome: 'A Sede de Almas', ato: 'ATO_I', metaAssets: ['worship_totem', 'sanctuary', 'soul_brazier'] },
      { id: 'travessia_do_abismo', nome: 'A Travessia do Abismo', ato: 'ATO_III', metaAssets: ['void_portal', 'runic_pillar', 'iron_gate'] }
    ]
  }
};

export const DICIONARIO_CANONICO = {
  // ═══════════════════════════════════════════════════════════════════════
  // ATO I · FLORESTA NEGRA (EXTERIOR)
  // ═══════════════════════════════════════════════════════════════════════

  // 1. INFRAESTRUTURA (SUB-ORDENS FUNCIONAIS: MORADIA, ESTOQUE, ARTILHARIA, VIAS)
  'cabana_pioneira_floresta': { tipo: 'Infraestrutura Pioneira', papel: 'Cabana Pioneira dos Servos (Pop +2)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'moradia', criticidade: 'vital', footprint: '1x1', custo: { madeira: 15, carneOssos: 0, essencia: 0 }, sagaGoal: 'primeiro_bastião', autolinkBlueprint: 'cabana_blueprint' },
  'casa_enxaimel_floresta': { tipo: 'Habitação Feudal', papel: 'Moradia Enxaimel Feudal (Pop +3)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'moradia', criticidade: 'vital', footprint: '2x2', custo: { madeira: 35, carneOssos: 0, essencia: 0 }, sagaGoal: 'povoamento_sombrio', autolinkBlueprint: 'casa_enxaimel_blueprint' },
  'celeiro_graos_floresta': { tipo: 'Estoque Feudal', papel: 'Celeiro Feudal de Provisões (Cap 150)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'estoque', criticidade: 'vital', footprint: '2x2', custo: { madeira: 25, carneOssos: 0, essencia: 0 }, sagaGoal: 'estocagem_do_abismo', autolinkBlueprint: 'granary_blueprint' },
  'granary': {
    tipo: 'Estoque Feudal',
    papel: 'Celeiro Feudal de Provisões',
    ato: 'ATO_I',
    ordem: 'infra',
    cat: 'INFRA',
    subpack: 'INFRA',
    especialidade: 'estoque',
    criticidade: 'vital',
    footprint: '2x2',
    custo: { madeira: 25, carneOssos: 0, essencia: 0 },
    sagaGoal: 'estocagem_do_abismo',
    autolinkBlueprint: 'granary_blueprint',
    operacao: 'armazenamento',
    capacidadeEstoque: 200,
    recursoEstocado: 'provisoes',
    vagasTrabalho: 1,
    castaTrabalho: 'colono',
    insumoProducao: 'graos_trigo',
    produtoGerado: 'provisoes_secas',
    taxaProducao: '2 Trigo -> 4 Provisões',
    tipoBonus: 'bonus_preservacao',
    valorBonus: '+30% contra podridão'
  },
  'stockpile': {
    tipo: 'Câmara Logística',
    papel: 'Câmara de Despojos & Matéria',
    ato: 'ATO_I',
    ordem: 'infra',
    cat: 'INFRA',
    subpack: 'INFRA',
    especialidade: 'estoque',
    criticidade: 'vital',
    footprint: '2x2',
    custo: { madeira: 35, carneOssos: 10, essencia: 0 },
    sagaGoal: 'estocagem_do_abismo',
    autolinkBlueprint: 'stockpile_blueprint',
    operacao: 'armazenamento',
    capacidadeEstoque: 350,
    recursoEstocado: 'todos',
    vagasTrabalho: 2,
    castaTrabalho: 'servo',
    tipoBonus: 'bonus_capacidade',
    valorBonus: '+100 un global'
  },
  'nexus': {
    tipo: 'Coração Soberano',
    papel: 'Nexus Abissal · Trono da Soberania (Ato I)',
    ato: 'ATO_I',
    ordem: 'infra',
    cat: 'INFRA',
    subpack: 'INFRA',
    especialidade: 'arquitetura',
    criticidade: 'vital',
    footprint: '4x4',
    custo: { madeira: 100, carneOssos: 50, essencia: 10 },
    sagaGoal: 'primeiro_bastião',
    autolinkBlueprint: 'nexus_blueprint',
    operacao: 'comando_soberano',
    capacidadeEstoque: 500,
    recursoEstocado: 'todos',
    vagasTrabalho: 2,
    castaTrabalho: 'sacerdote'
  },
  'sawmill': {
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
  'tower': {
    tipo: 'Sentinela Medieval',
    papel: 'Torre de Vigia do Bastião (Legado)',
    ato: 'ATO_I',
    ordem: 'infra',
    cat: 'INFRA',
    subpack: 'INFRA',
    especialidade: 'artilharia',
    criticidade: 'conquista',
    footprint: '2x2',
    custo: { madeira: 60, carneOssos: 10, essencia: 0 },
    sagaGoal: 'olhar_do_vazio',
    autolinkBlueprint: 'tower_blueprint'
  },
  'torre_vigia_floresta': { tipo: 'Sentinela Medieval', papel: 'Torre de Vigia Medieval (Visão 16)', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'artilharia', criticidade: 'conquista', footprint: '2x2', custo: { madeira: 60, carneOssos: 0, essencia: 0 }, sagaGoal: 'olhar_do_vazio', autolinkBlueprint: 'tower_blueprint' },
  'fence': { tipo: 'Paliçada de Madeira', papel: 'Cerca Rústica de Limite do Acampamento', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'artilharia', criticidade: 'vital', footprint: '1x1', custo: { madeira: 2, carneOssos: 0, essencia: 0 } },
  'fence_broken': { tipo: 'Paliçada de Madeira', papel: 'Cerca de Madeira Fraturada', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'artilharia', criticidade: 'cosmetico', footprint: '1x1', custo: { madeira: 1, carneOssos: 0, essencia: 0 } },
  'fence_gate': { tipo: 'Paliçada de Madeira', papel: 'Portão Rústico de Entrada', ato: 'ATO_I', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'artilharia', criticidade: 'vital', footprint: '1x1', custo: { madeira: 5, carneOssos: 0, essencia: 0 } },
  'piso_tabuas_floresta': { tipo: 'Via Florestal', papel: 'Passadiço de Tábuas de Madeira', ato: 'ATO_I', ordem: 'aguas', cat: 'INFRA', subpack: 'INFRA', especialidade: 'vias', criticidade: 'cosmetico', footprint: '1x1', custo: { madeira: 1, carneOssos: 0, essencia: 0 } },
  'path_a': { tipo: 'Via Florestal', papel: 'Trilha de Terra e Folhagens A', ato: 'ATO_I', ordem: 'aguas', cat: 'INFRA', subpack: 'INFRA', especialidade: 'vias', criticidade: 'cosmetico', footprint: '1x1' },

  // 2. MAGIA & ÂNCORAS
  'worship_totem': { tipo: 'Monumento de Almas', papel: 'Totem de Almas do Despertar', ato: 'ATO_I', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'magia', criticidade: 'conquista', footprint: '1x1', custo: { madeira: 20, carneOssos: 0, essencia: 0 }, sagaGoal: 'sede_de_almas', autolinkBlueprint: 'BP_Sanctuary' },
  'sanctuary': { tipo: 'Santuário de Devoção', papel: 'Santuário Consagrado do Vazio', ato: 'ATO_I', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'magia', criticidade: 'conquista', footprint: '3x3', custo: { madeira: 45, carneOssos: 25, essencia: 5 }, sagaGoal: 'sede_de_almas', autolinkBlueprint: 'BP_Sanctuary' },

  // 3. NATUREZA (EXATAMENTE AS 10 ÁRVORES CANÔNICAS SOBERANAS DO ATO I)
  'arvore_floresta_01': { tipo: 'Monumento Ancestral', papel: 'Carvalho Ancestral Primordial (4x4)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '4x4', lootTipo: 'madeira', lootQtd: 25, cargasFlora: 5, degradacaoPara: 'arvore_floresta_04', sagaGoal: 'lenhador_ancestral' },
  'arvore_floresta_02': { tipo: 'Monumento Ancestral', papel: 'Freixo Centenário do Vazio (4x4)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '4x4', lootTipo: 'madeira', lootQtd: 25, cargasFlora: 5, degradacaoPara: 'arvore_floresta_05', sagaGoal: 'lenhador_ancestral' },
  'arvore_floresta_03': { tipo: 'Monumento Ancestral', papel: 'Olmo Negro Colossal (4x4)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '4x4', lootTipo: 'madeira', lootQtd: 25, cargasFlora: 5, degradacaoPara: 'arvore_floresta_06', sagaGoal: 'lenhador_ancestral' },
  'arvore_floresta_04': { tipo: 'Guardiã do Bosque', papel: 'Pinheiro Sombrio Robusto (2x2)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '2x2', lootTipo: 'madeira', lootQtd: 12, cargasFlora: 3, degradacaoPara: 'arvore_floresta_08', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_05': { tipo: 'Guardiã do Bosque', papel: 'Bétula Retorcida da Névoa (2x2)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '2x2', lootTipo: 'madeira', lootQtd: 12, cargasFlora: 3, degradacaoPara: 'arvore_floresta_09', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_06': { tipo: 'Guardiã do Bosque', papel: 'Carvalho Marcado pelo Vazio (2x2)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '2x2', lootTipo: 'madeira', lootQtd: 12, cargasFlora: 3, degradacaoPara: 'arvore_floresta_10', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_07': { tipo: 'Guardiã do Bosque', papel: 'Faia Sombria da Fronteira (2x2)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '2x2', lootTipo: 'madeira', lootQtd: 12, cargasFlora: 3, degradacaoPara: 'arvore_floresta_08', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_08': { tipo: 'Árvore de Borda', papel: 'Tronco Esguio Ressequido (1x1)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '1x1', lootTipo: 'madeira', lootQtd: 6, cargasFlora: 2, degradacaoPara: 'stump', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_09': { tipo: 'Árvore de Borda', papel: 'Árvore Seca da Clareira (1x1)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '1x1', lootTipo: 'madeira', lootQtd: 6, cargasFlora: 2, degradacaoPara: 'stump', sagaGoal: 'lenhador_sombrio' },
  'arvore_floresta_10': { tipo: 'Árvore de Borda', papel: 'Galho Retorcido do Abismo (1x1)', ato: 'ATO_I', ordem: 'natureza', cat: 'NATUREZA', subpack: 'NATUREZA', especialidade: 'arvores', criticidade: 'recurso', footprint: '1x1', lootTipo: 'madeira', lootQtd: 6, cargasFlora: 2, degradacaoPara: 'stump', sagaGoal: 'lenhador_sombrio' },

  // 4. ADEREÇOS (EXATAMENTE OS 10 ADEREÇOS CANÔNICOS DO ATO I)
  'post': { tipo: 'Infraestrutura Rústica', papel: 'Poste Tosco de Madeira', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'post_lantern': { tipo: 'Iluminação Externa', papel: 'Poste com Lampião de Óleo Noturno', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'vital', footprint: '1x1', custo: { madeira: 4, carneOssos: 0, essencia: 0 } },
  'bench': { tipo: 'Mobiliário Rústico', papel: 'Banco de Madeira dos Colonos', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'mobiliario', criticidade: 'cosmetico', footprint: '1x1' },
  'bench_decorated': { tipo: 'Mobiliário Rústico', papel: 'Banco Gravado com Runas da Floresta', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'mobiliario', criticidade: 'cosmetico', footprint: '1x1' },
  'pumpkin_orange_jackolantern': { tipo: 'Adereço de Fronteira', papel: 'Abóbora Marcadora Ritual Iluminada', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'pumpkin_yellow_jackolantern': { tipo: 'Adereço de Fronteira', papel: 'Abóbora Rúnica Brilhante', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'rocks_deco': { tipo: 'Geologia do Bioma', papel: 'Penedo Natural Monolítico', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },
  'prop_agrupamento_rochas_abissais': { tipo: 'Geologia do Bioma', papel: 'Agrupamento de Rochas da Floresta', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },
  'stump': { tipo: 'Flora Residual', papel: 'Cepo de Madeira Ancestral', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },
  'flowers': { tipo: 'Flora Silvestre', papel: 'Flores Silvestres da Floresta', ato: 'ATO_I', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'props', criticidade: 'cosmetico', footprint: '1x1' },

  // ═══════════════════════════════════════════════════════════════════════
  // ATO II · O DISTRITO DO TALHO (INTERIOR / CRIPTAS)
  // ═══════════════════════════════════════════════════════════════════════
  'talho': {
    tipo: 'Câmara de Evisceração',
    papel: 'O Talho Visceral dos Exumados',
    ato: 'ATO_II',
    ordem: 'refino',
    cat: 'TALHO',
    subpack: 'TALHO',
    especialidade: 'refino',
    criticidade: 'vital',
    footprint: '3x3',
    custo: { madeira: 45, carneOssos: 25, essencia: 2 },
    sagaGoal: 'missa_do_talho',
    autolinkBlueprint: 'talho_blueprint',
    aptoTalho: true
  },
  'butcher_table': { 
    tipo: 'Bancada de Desmembramento', 
    papel: 'Mesa do Talho dos Exumados (Ato II)', 
    ato: 'ATO_II', 
    ordem: 'refino',
    cat: 'TALHO', 
    subpack: 'TALHO', 
    especialidade: 'refino',
    criticidade: 'vital', 
    footprint: '2x2', 
    custo: { madeira: 30, carneOssos: 15, essencia: 0 }, 
    sagaGoal: 'missa_do_talho',
    autolinkBlueprint: 'talho_blueprint',
    operacao: 'bancada_talho',
    capacidadeEstoque: 50,
    recursoEstocado: 'despojos',
    vagasTrabalho: 1,
    castaTrabalho: 'esfolador',
    insumoProducao: 'corpos_cadaveres',
    produtoGerado: 'carne_ossos',
    taxaProducao: '1 Cadáver -> 3 Carne + 2 Ossos (ciclo: 5s)',
    tipoBonus: 'bonus_talho',
    valorBonus: '+50%',
    aptoTalho: true
  },
  'cowking': { 
    tipo: 'Bancada de Desmembramento', 
    papel: 'Bancada do Talho do Rei Vaca (Ato II)', 
    ato: 'ATO_II', 
    ordem: 'refino',
    cat: 'TALHO', 
    subpack: 'TALHO', 
    especialidade: 'refino',
    criticidade: 'vital', 
    footprint: '2x2', 
    custo: { madeira: 40, carneOssos: 20, essencia: 2 }, 
    sagaGoal: 'missa_do_talho',
    autolinkBlueprint: 'talho_blueprint',
    operacao: 'bancada_talho',
    capacidadeEstoque: 60,
    recursoEstocado: 'despojos',
    vagasTrabalho: 1,
    castaTrabalho: 'esfolador',
    insumoProducao: 'corpos_cadaveres',
    produtoGerado: 'carne_ossos',
    taxaProducao: '1 Cadáver -> 4 Carne + 3 Ossos (ciclo: 4s)',
    tipoBonus: 'bonus_talho',
    valorBonus: '+75%',
    aptoTalho: true
  },
  'bone_a': { tipo: 'Despojo Visceral', papel: 'Fêmur Limpo & Ossada Curta (2 Ossos)', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'reliquias', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 2, aptoTalho: true },
  'bone_b': { tipo: 'Despojo Visceral', papel: 'Par de Ossos Longos Desossados (3 Ossos)', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'reliquias', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 3, aptoTalho: true },
  'bone_c': { tipo: 'Despojo Visceral', papel: 'Pilha de Fragmentos Ósseos (5 Ossos)', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'reliquias', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 5, aptoTalho: true },
  'ribcage': { tipo: 'Matéria do Abate', papel: 'Caixa Torácica de Evisceração (6 Ossos)', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'reliquias', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 6, aptoTalho: true },
  'skull': { tipo: 'Relíquia do Talho', papel: 'Crânio Humano Calcinado (1 Alma)', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'reliquias', criticidade: 'cosmetico', footprint: '1x1', lootTipo: 'almas', lootQtd: 1, aptoTalho: true },
  'skull_candle': { tipo: 'Iluminação Interna', papel: 'Crânio-Luminária de Rito Macabro', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1', aptoTalho: true },
  'post_skull': { tipo: 'Guarda da Câmara', papel: 'Pique com Crânio Sentinela', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'reliquias', criticidade: 'cosmetico', footprint: '1x1', aptoTalho: true },
  'candle': { tipo: 'Iluminação Interna', papel: 'Vela Simples de Sebo Cadavérico', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'candle_thin': { tipo: 'Iluminação Interna', papel: 'Vela Esguia da Cripta', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'candle_melted': { tipo: 'Iluminação Interna', papel: 'Vela Derretida em Laje de Pedra', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'candle_triple': { tipo: 'Iluminação Interna', papel: 'Candelabro Triplo de Cera Macabra', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'lantern_standing': { tipo: 'Iluminação Interna', papel: 'Lampião Fúnebre de Ferro Negro', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'lantern_hanging': { tipo: 'Iluminação Interna', papel: 'Lamparina Suspensa de Corrente', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'cosmetico', footprint: '1x1' },
  'torch_wall': { tipo: 'Iluminação Mural', papel: 'Arandela de Fogo Fátuo da Cripta', ato: 'ATO_II', ordem: 'aderecos', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'iluminacao', criticidade: 'vital', footprint: '1x1', custo: { madeira: 2, carneOssos: 2, essencia: 0 }, aptoTalho: true },
  'soul_brazier': { tipo: 'Pira de Almas', papel: 'Braseiro de Essência Espectral', ato: 'ATO_II', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'iluminacao', criticidade: 'conquista', footprint: '1x1', custo: { madeira: 5, carneOssos: 10, essencia: 2 }, sagaGoal: 'sede_de_almas', aptoTalho: true },
  'shrine': { tipo: 'Altar de Evisceração', papel: 'Santuário de Abate dos Carniçais', ato: 'ATO_II', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'totens', criticidade: 'conquista', footprint: '2x2', custo: { madeira: 0, carneOssos: 50, essencia: 5 }, sagaGoal: 'banquete_dos_carniçais', autolinkBlueprint: 'BP_Sanctuary', aptoTalho: true },
  'shrine_candles': { tipo: 'Altar Consagrado', papel: 'Santuário com Chamas Rituais Acesas', ato: 'ATO_II', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'totens', criticidade: 'conquista', footprint: '2x2', autolinkBlueprint: 'BP_Sanctuary', aptoTalho: true },
  'bone_altar': { tipo: 'Altar Ossuário', papel: 'Altar de Ossos Entrelaçados', ato: 'ATO_II', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'totens', criticidade: 'conquista', footprint: '2x2', custo: { madeira: 0, carneOssos: 45, essencia: 4 }, sagaGoal: 'banquete_dos_carniçais', autolinkBlueprint: 'BP_Sanctuary', aptoTalho: true },
  'blood_fountain': { tipo: 'Fonte Hemática', papel: 'Fonte de Sangue Coagulado', ato: 'ATO_II', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'totens', criticidade: 'conquista', footprint: '2x2', custo: { madeira: 0, carneOssos: 60, essencia: 8 }, sagaGoal: 'banquete_dos_carniçais', aptoTalho: true },
  'plaque': { tipo: 'Laje Funerária', papel: 'Placa de Selamento de Cripta', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'lapides', criticidade: 'cosmetico', footprint: '1x1' },
  'plaque_candles': { tipo: 'Laje Sacrificial', papel: 'Laje de Evisceração com Velas Acesas', ato: 'ATO_II', cat: 'ADERECOS', subpack: 'ADERECOS', especialidade: 'lapides', criticidade: 'cosmetico', footprint: '1x1' },
  'arch': { tipo: 'Arquitetura Interior', papel: 'Arco de Sustentação em Pedra Gótica', ato: 'ATO_II', cat: 'INFRA', subpack: 'INFRA', especialidade: 'arquitetura', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 10, essencia: 0 } },
  'arch_gate': { tipo: 'Arquitetura Interior', papel: 'Portal Gradeado de Ferro e Pedra', ato: 'ATO_II', cat: 'INFRA', subpack: 'INFRA', especialidade: 'arquitetura', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 15, essencia: 0 } },
  'iron_gate': { tipo: 'Portão Sepulcral', papel: 'Portão de Ferro Forjado das Criptas', ato: 'ATO_II', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'arquitetura', criticidade: 'vital', footprint: '2x1', custo: { madeira: 5, carneOssos: 20, essencia: 0 }, sagaGoal: 'travessia_do_abismo' },
  'pillar': { tipo: 'Arquitetura Interior', papel: 'Pilar de Sustentação de Câmara Subterrânea', ato: 'ATO_II', cat: 'INFRA', subpack: 'INFRA', especialidade: 'arquitetura', criticidade: 'vital', footprint: '1x1', custo: { madeira: 0, carneOssos: 8, essencia: 0 } },
  'runic_pillar': { tipo: 'Obelisco Rúnico', papel: 'Pilar Rúnico de Contenção do Vazio', ato: 'ATO_III', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'arquitetura', criticidade: 'conquista', footprint: '1x1', custo: { madeira: 0, carneOssos: 25, essencia: 5 }, sagaGoal: 'travessia_do_abismo' },
  'void_portal': { tipo: 'Fenda Dimensional', papel: 'Portal Abissal do Vazio Profundo', ato: 'ATO_III', ordem: 'magic', cat: 'CONQUISTA', subpack: 'CONQUISTA', especialidade: 'magia', criticidade: 'conquista', footprint: '3x3', custo: { madeira: 0, carneOssos: 80, essencia: 25 }, sagaGoal: 'travessia_do_abismo', autolinkBlueprint: 'void_portal_blueprint' },
  'crypt': { tipo: 'Câmara Fúnebre', papel: 'Cripta Lacrada de Dessecação', ato: 'ATO_II', ordem: 'infra', cat: 'INFRA', subpack: 'INFRA', especialidade: 'arquitetura', criticidade: 'vital', footprint: '2x2', custo: { madeira: 0, carneOssos: 40, essencia: 0 }, sagaGoal: 'despertar_da_nobreza_putrefata', autolinkBlueprint: 'cripta_blueprint' },
  'sarcophagus': { tipo: 'Monumento Sepulcral', papel: 'Sarcófago Real dos Reis Exumados', ato: 'ATO_II', ordem: 'aderecos', cat: 'TALHO', subpack: 'CONQUISTA', especialidade: 'sarcofagos', criticidade: 'conquista', footprint: '2x1', custo: { madeira: 0, carneOssos: 45, essencia: 3 }, sagaGoal: 'despertar_da_nobreza_putrefata', autolinkBlueprint: 'cripta_blueprint', aptoTalho: true },
  'coffin': { tipo: 'Recipiente Sepulcral', papel: 'Ataúde de Pedra dos Exumados', ato: 'ATO_II', cat: 'TALHO', subpack: 'CONQUISTA', especialidade: 'sarcofagos', criticidade: 'conquista', footprint: '2x1', autolinkBlueprint: 'cripta_blueprint', aptoTalho: true },
  'coffin_decorated': { tipo: 'Recipiente Sepulcral', papel: 'Sarcófago de Aristocrata Eviscerado', ato: 'ATO_II', cat: 'TALHO', subpack: 'CONQUISTA', especialidade: 'sarcofagos', criticidade: 'conquista', footprint: '2x1', custo: { madeira: 0, carneOssos: 35, essencia: 2 }, sagaGoal: 'despertar_da_nobreza_putrefata', autolinkBlueprint: 'cripta_blueprint', aptoTalho: true },
  'grave_a': { tipo: 'Sepultura Interna', papel: 'Túmulo Profanado de Câmara', ato: 'ATO_II', cat: 'TALHO', subpack: 'NATUREZA', especialidade: 'covas', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 4, aptoTalho: true },
  'grave_a_destroyed': { tipo: 'Sepultura Interna', papel: 'Sepulcro Rompido por Carniçais', ato: 'ATO_II', cat: 'TALHO', subpack: 'NATUREZA', especialidade: 'covas', criticidade: 'cosmetico', footprint: '1x1', aptoTalho: true },
  'grave_b': { tipo: 'Sepultura Interna', papel: 'Cova Rasa de Despojos', ato: 'ATO_II', cat: 'TALHO', subpack: 'NATUREZA', especialidade: 'covas', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 3, aptoTalho: true },
  'floor_dirt_grave': { tipo: 'Fosso Interno', papel: 'Fosso de Sepultamento em Cripta', ato: 'ATO_II', cat: 'TALHO', subpack: 'NATUREZA', especialidade: 'covas', criticidade: 'recurso', footprint: '1x1', lootTipo: 'ossos', lootQtd: 3, aptoTalho: true },
  'gravemarker_a': { tipo: 'Marcador Ritual', papel: 'Lápide Fúnebre Gravada com Runas', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'lapides', criticidade: 'cosmetico', footprint: '1x1', aptoTalho: true },
  'gravemarker_b': { tipo: 'Marcador Ritual', papel: 'Lápide Rúnica Esguia', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'lapides', criticidade: 'cosmetico', footprint: '1x1', aptoTalho: true },
  'gravestone': { tipo: 'Marcador Ritual', papel: 'Monólito Tumular Selado', ato: 'ATO_II', cat: 'TALHO', subpack: 'ADERECOS', especialidade: 'lapides', criticidade: 'cosmetico', footprint: '1x1', aptoTalho: true },

  // LEGIÃO DE CRIATURAS SOBERANAS
  'tier1_arrastador_mordecai': { tipo: 'Servo Soberano', papel: 'Mordecai · O Arrastador Cadavérico', ato: 'ATO_I', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'arrastador', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 3, footprint: '1x1', sagaGoal: 'olhar_de_mordecai', aptoTalho: false, ordem: 'legiao' },
  'tier1_cria_cadaverica': { tipo: 'Servo Menor', papel: 'Serviçal Cadavérico (Colono do Vazio)', ato: 'ATO_I', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'servical', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 2, footprint: '1x1', sagaGoal: 'despertar_dos_servos', aptoTalho: false, ordem: 'legiao' },
  'tier2_ceifador_carnical': { tipo: 'Servo Visceral', papel: 'Esfolador Carniçal do Talho', ato: 'ATO_II', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'esfolador', criticidade: 'vital', lootTipo: 'carneOssos', lootQtd: 4, footprint: '1x1', sagaGoal: 'ceifa_abissal', aptoTalho: true, ordem: 'legiao' },
  'tier3_guardiao_ascenso': { tipo: 'Entidade Guardiã', papel: 'Guardião Ascenso das Fendas', ato: 'ATO_III', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'ascenso', criticidade: 'vital', lootTipo: 'essencia', lootQtd: 5, footprint: '1x1', sagaGoal: 'ascensao_ao_vazio', aptoTalho: false, ordem: 'legiao' },
  'arrastador': { tipo: 'Servo Soberano', papel: 'Mordecai · O Arrastador Cadavérico', ato: 'ATO_I', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'arrastador', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 3, footprint: '1x1', sagaGoal: 'olhar_de_mordecai', aptoTalho: false, ordem: 'legiao' },
  'servical': { tipo: 'Servo Menor', papel: 'Serviçal Cadavérico (Colono do Vazio)', ato: 'ATO_I', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'servical', criticidade: 'vital', lootTipo: 'madeira', lootQtd: 2, footprint: '1x1', sagaGoal: 'despertar_dos_servos', aptoTalho: false, ordem: 'legiao' },
  'esfolador': { tipo: 'Servo Visceral', papel: 'Esfolador Carniçal do Talho', ato: 'ATO_II', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'esfolador', criticidade: 'vital', lootTipo: 'carneOssos', lootQtd: 4, footprint: '1x1', sagaGoal: 'ceifa_abissal', aptoTalho: true, ordem: 'legiao' },
  'ascenso': { tipo: 'Entidade Guardiã', papel: 'Guardião Ascenso das Fendas', ato: 'ATO_III', cat: 'CRIATURAS', subpack: 'LEGIAO', especialidade: 'ascenso', criticidade: 'vital', lootTipo: 'essencia', lootQtd: 5, footprint: '1x1', sagaGoal: 'ascensao_ao_vazio', aptoTalho: false, ordem: 'legiao' }
};

export class AssetCatalog {
  constructor() {
    this.items = [];
    this.selectedId = null;
    this.searchQuery = '';
    this.activeFilter = 'all'; // 'all' | 'animated' | 'static' | 'favorites' | 'markedDelete' | 'glb_only' | 'fbx_only'
    this.ordemFilter = 'all'; // 'all' | 'infra' | 'refino' | 'magic' | 'legiao' | 'natureza' | 'aguas' | 'terrenos' | 'aderecos'
    this.actFilter = 'all'; // 'all' | 'ATO_I' | 'ATO_II' | 'ATO_III' | 'LEGIAO'
    this.subpackFilter = 'all'; // 'all' | 'INFRA' | 'NATUREZA' | 'CONQUISTA' | 'ADERECOS' | 'LEGIAO'
    this.specialtyFilter = 'all'; // 'all' | 'habitacao' | 'estoque' | 'defesa' | etc.
    this.viewMode = 'list'; // 'list' | 'tree'
    this.customFolders = new Set();
    this.listeners = new Set();
    this.canonicalManifest = null;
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

      const category = canon ? canon.cat : this._inferCategory(fileName, f.path);
      const act = canon ? canon.ato : this._inferAct(fileName, f.path);
      const subpack = canon ? (canon.subpack || category) : category;
      const especialidade = canon && canon.especialidade ? canon.especialidade : this._inferSpecialty({ name: fileName, subpack, category });
      const ordem = (canon && canon.ordem) || this._inferOrdem({ name: fileName, category, subpack, especialidade, act });
      const criticidade = canon ? (canon.criticidade || 'cosmetico') : 'cosmetico';
      const itemTipo = canon ? canon.tipo : this._inferTipoGenerico(category, act);
      const itemPapel = canon ? canon.papel : fileName;

      const lootTipo = canon ? (canon.lootTipo || 'madeira') : this._inferLootTipo(category, act);
      const lootQtd = canon ? (canon.lootQtd || 1) : 1;
      const footprint = canon ? (canon.footprint || '1x1') : '1x1';
      const aptoTalho = canon ? (canon.aptoTalho || false) : (act === 'ATO_II');
      const degradacaoPara = canon ? (canon.degradacaoPara || '') : '';
      const sagaGoal = canon ? (canon.sagaGoal || '') : '';
      const autolinkBlueprint = canon ? (canon.autolinkBlueprint || null) : null;
      const cota = canon ? (canon.cota || null) : null;
      const custo = canon && canon.custo ? canon.custo : { madeira: 10, carneOssos: 0, essencia: 0 };

      // Caminho físico canônico e URL no servidor Macbunto
      let macbuntoPath = f.path.replace(/^\.\.\/town-builder\//, '').replace(/^\.\//, '');
      if (!macbuntoPath.startsWith('assets/')) {
        macbuntoPath = `assets/${macbuntoPath}`;
      }

      return {
        id: f.path,
        modelId: rawBase,
        canonId: rawBase,
        path: f.path,
        macbuntoPath,
        macbuntoUrl: `http://192.168.15.42:8080/apps/town-builder/${macbuntoPath}`,
        name: fileName,
        format: ext, // 'fbx' | 'glb' | 'gltf'
        size: f.size || 0,
        ordem, // 'infra' | 'refino' | 'magic' | 'legiao' | 'natureza' | 'aguas' | 'terrenos' | 'aderecos'
        category, // 'INFRA' | 'NATUREZA' | 'TALHO' | 'ADERECOS' | 'CRIATURAS'
        subpack, // 'INFRA' | 'NATUREZA' | 'CONQUISTA' | 'ADERECOS' | 'LEGIAO'
        especialidade, // 'habitacao' | 'estoque' | 'defesa' | 'vias' | 'refino' | 'arvores' | etc.
        criticidade, // 'vital' | 'conquista' | 'recurso' | 'cosmetico'
        act, // 'ATO_I' | 'ATO_II' | 'ATO_III' | 'LEGIAO'
        actLabel: act === 'ATO_I' ? '🌲 Ato I: Floresta' : (act === 'ATO_II' ? '🩸 Ato II: Talho' : (act === 'LEGIAO' ? '👥 Legião / Criaturas' : '✨ Ato III: Terras Mortas')),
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
        collider: null,
        footprintValidation: null,
        tags: [category.toLowerCase(), act.toLowerCase(), subpack.toLowerCase(), criticidade, ext],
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

    this.items.sort((a, b) => a.name.localeCompare(b.name));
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

    // Preserva itens customizados do usuário salvos no localStorage, expurgando fantasmas obsoletos
    try {
      const saved = localStorage.getItem('fbx_forge_custom_assets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            // Rejeita resíduos obsoletos que tentem se passar por KayKit, models ou fantasmas
            if (p.path && (p.path.includes('kaykit') || p.path.includes('assets/models'))) continue;
            if (p.caminho && (p.caminho.includes('kaykit') || p.caminho.includes('assets/models'))) continue;
            if (p.name && (p.name.includes('arch_gate') || p.name.includes('pumpkin_yellow') || p.name.includes('sanctuary'))) continue;
            if (p.act === 'ATO_I' && p.ordem === 'natureza' && !p.name.startsWith('arvore_floresta_')) {
              continue;
            }
            if (!this.items.some(i => i.id === p.id || i.name === p.name)) {
              this.items.push(p);
            }
          }
        }
      }
    } catch (e) {}

    this.notify('catalogo_atualizado', { total: this.items.length });
  }

  _populateFromCanonicalManifest(manifest) {
    const fileEntries = [];

    // 1. Itera sobre os Biomas e seus Sub-Packs
    const biomas = manifest.biomas_e_atos || {};
    for (const [key, bioma] of Object.entries(biomas)) {
      const actKey = key === 'ato_1' ? 'ATO_I' : (key === 'ato_2' ? 'ATO_II' : (key === 'ato_3' ? 'ATO_III' : 'ATO_I'));
      const subpacks = bioma.subpacks || {};

      for (const [subpackName, items] of Object.entries(subpacks)) {
        if (!Array.isArray(items)) continue;
        for (const itemDef of items) {
          const fullPath = itemDef.caminho.startsWith('..') ? itemDef.caminho : `../town-builder/${itemDef.caminho}`;
          if (fileEntries.some(e => e.path === fullPath)) continue;
          fileEntries.push({
            path: fullPath,
            size: 32000,
            defOverride: {
              ...itemDef,
              act: actKey,
              subpack: subpackName,
              cat: subpackName === 'INFRA' ? 'INFRA' : (subpackName === 'NATUREZA' ? 'NATUREZA' : (subpackName === 'CONQUISTA' ? 'TALHO' : (subpackName === 'LEGIAO' ? 'CRIATURAS' : 'ADERECOS'))),
              ordem: subpackName === 'LEGIAO' ? 'legiao' : undefined
            }
          });
        }
      }
    }

    // 2. Itera sobre a Tríade de Criaturas
    const criaturas = manifest.triade_criaturas_soberanas || [];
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

    // 3. Reconciliação Soberana: Garante que todos os itens canônicos essenciais estejam ancorados no bioma correto
    const aliasIgnore = new Set(['servical', 'arrastador', 'esfolador', 'ascenso']);
    for (const [key, canonDef] of Object.entries(DICIONARIO_CANONICO)) {
      if (aliasIgnore.has(key)) continue;
      const alreadyPresent = fileEntries.some(e => {
        const fileName = e.path.split('/').pop().replace(/\.[^/.]+$/, '').toLowerCase();
        return fileName === key.toLowerCase();
      });
      if (!alreadyPresent) {
        let defaultRelPath = `assets/packs/ato1_floresta/infra/${key}.fbx`;
        if (key.startsWith('arvore_floresta_')) {
          defaultRelPath = `assets/packs/ato1_floresta/natureza/${key}.glb`;
        } else if (['cabana_pioneira_floresta', 'casa_enxaimel_floresta', 'celeiro_graos_floresta', 'torre_vigia_floresta', 'shrine', 'sawmill'].includes(key)) {
          defaultRelPath = `assets/packs/ato1_floresta/infra/${key}.glb`;
        } else if (key === 'piso_tabuas_floresta') {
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
      const ordem = (canon && canon.ordem) || this._inferOrdem({ name: fileName, category, subpack, especialidade, act });
      const criticidade = def.criticidade || canon.criticidade || 'cosmetico';
      // PROTOCOLO DE IMUTABILIDADE DO VAZIO: O Dicionário Canônico tem soberania absoluta sobre o footprint.
      const footprint = ((canon.footprint || def.footprint || '1x1')).replace(/×/g, 'x');
      const sagaGoal = def.saga_goal || canon.sagaGoal || '';
      const autolinkBlueprint = def.autolink_blueprint || canon.autolinkBlueprint || null;
      const cota = def.cota || canon.cota || null;
      const custo = def.custo || canon.custo || { madeira: 10, carneOssos: 0, essencia: 0 };
      const papel = def.nome || canon.papel || fileName;
      const tipo = def.lore || canon.tipo || 'Asset do Vazio';

      let macbuntoPath = f.path.replace(/^\.\.\/town-builder\//, '').replace(/^\.\//, '');
      if (!macbuntoPath.startsWith('assets/')) {
        macbuntoPath = `assets/${macbuntoPath}`;
      }

      return {
        id: f.path,
        modelId: rawBase,
        canonId: rawBase,
        path: f.path,
        macbuntoPath,
        macbuntoUrl: `http://192.168.15.42:8080/apps/town-builder/${macbuntoPath}`,
        name: fileName,
        format: ext,
        size: f.size || 0,
        ordem, // 'infra' | 'refino' | 'magic' | 'legiao' | 'natureza' | 'aguas' | 'terrenos' | 'aderecos'
        category,
        subpack,
        especialidade,
        criticidade,
        act,
        actLabel: act === 'ATO_I' ? '🌲 Ato I: Floresta' : (act === 'ATO_II' ? '🩸 Ato II: Talho' : (act === 'LEGIAO' ? '👥 Legião / Criaturas' : '✨ Ato III: Terras Mortas')),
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

    this.items.sort((a, b) => a.name.localeCompare(b.name));
    this.selectedId = this.items.length > 0 ? this.items[0].id : null;
  }

  _loadPresetFallback() {
    const presetFiles = [
      { path: '../town-builder/assets/packs/ato1_floresta/infra/cabana_pioneira_floresta.glb', size: 142000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/casa_enxaimel_floresta.glb', size: 185000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/celeiro_graos_floresta.glb', size: 210000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/torre_vigia_floresta.glb', size: 340000 },
      { path: '../town-builder/assets/packs/ato1_floresta/vias/piso_tabuas_floresta.glb', size: 18000 },
      { path: '../town-builder/assets/packs/ato1_floresta/infra/shrine.glb', size: 42000 },
      // 10 Árvores Canônicas do Ato I (GLB Oficial)
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_01.glb', size: 85000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_02.glb', size: 85000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_03.glb', size: 85000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_04.glb', size: 45000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_05.glb', size: 45000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_06.glb', size: 45000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_07.glb', size: 45000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_08.glb', size: 25000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_09.glb', size: 25000 },
      { path: '../town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_10.glb', size: 25000 },
      // Legião Canônica
      { path: '../town-builder/assets/characters/models/tier1_arrastador_mordecai.fbx', size: 11671000 },
      { path: '../town-builder/assets/characters/models/tier1_cria_cadaverica.fbx', size: 124000 },
      { path: '../town-builder/assets/characters/models/tier2_ceifador_carnical.fbx', size: 198000 },
      { path: '../town-builder/assets/characters/models/tier3_guardiao_ascenso.fbx', size: 284000 }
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
    if (cat === 'criaturas' || subpack === 'legiao' || act === 'legiao' || name.includes('mordecai') || name.includes('cria') || name.includes('ceifador') || name.includes('guardiao') || name.includes('zombie')) {
      return 'legiao';
    }

    // 2. Refino Visceral (Mesas de talho, cowking, bancadas de evisceração)
    if (spec === 'refino' || cat === 'talho' || subpack === 'talho' || name.includes('butcher') || name.includes('cowking') || name.includes('talho') || name.includes('eviscera')) {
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
      if (ordem !== 'all' && item.ordem !== ordem) return false;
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

      // 1.5 Filtro de Ordem do Domínio (Nível 1 Soberano: infra, refino, magic, legiao, natureza, aguas, terrenos, aderecos)
      if (this.ordemFilter !== 'all' && item.ordem !== this.ordemFilter) {
        return false;
      }

      // 2. Filtro de Ato / Bioma
      if (this.actFilter !== 'all' && item.act !== this.actFilter) {
        return false;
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
      const subpacks = { INFRA: [], NATUREZA: [], CONQUISTA: [], ADERECOS: [], LEGIAO: [] };

      for (const item of itemsOfAct) {
        const sub = item.subpack || item.category || 'ADERECOS';
        const targetSubKey = subpacks[sub] ? sub : 'ADERECOS';

        subpacks[targetSubKey].push({
          id: item.name.replace(/\.[^/.]+$/, '').toLowerCase(),
          nome: item.papel || item.name,
          formato: item.format,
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
