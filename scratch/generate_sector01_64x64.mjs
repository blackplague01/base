import fs from 'fs';

// Configurações Globais do Grid 64x64 (128m x 128m no mundo 3D euclidiano)
const GRID_SIZE = 64;
const TILE_SIZE = 2.0;
const HALF_GRID = (GRID_SIZE - 1) / 2; // 31.5

// Conversor de coordenada de grade (0..63) para mundo 3D
function gridToWorld(gx, gy, elev = 0) {
  const wx = (gx - HALF_GRID) * TILE_SIZE;
  const wz = (gy - HALF_GRID) * TILE_SIZE;
  return [Math.round(wx * 10) / 10, elev, Math.round(wz * 10) / 10];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. GERAÇÃO COMPLETA DA CAMADA DE TERRENO 64x64 (4.096 TILES SEM FALHAS)
// ─────────────────────────────────────────────────────────────────────────────
const terrainGrid = [];

for (let x = 0; x < GRID_SIZE; x++) {
  const col = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    let t = 'asfalto'; // Padrão urbano básico
    let elev = 0;

    // A. CANAL / RIO AO NORTE (Curva de água escura do Rio, entrando a oeste em Y=26, curvando a Y=7 e saindo a leste em Y=14)
    // Equação de curva suave bezier/senoide baseada na imagem de referência
    const riverY = Math.round(8 + Math.sin((x / GRID_SIZE) * Math.PI * 1.6 - 0.4) * 6 - (x < 12 ? (12 - x) * 1.3 : 0));
    const distRiver = y - riverY;

    if (distRiver >= -1 && distRiver <= 1 && x >= 0 && x <= 63 && !(x < 10 && y < 14)) {
      t = 'oleo'; // Água negra/química do canal
    } else if (Math.abs(distRiver) === 2 && x >= 0 && x <= 63) {
      t = 'calcada'; // Margem de contenção de pedra do canal
    }

    // B. PARQUES E ÁREAS VERDES (Grama vibrante e grama de praça conforme a referência)
    // 1. Grande Parque Nordeste (Entre a curva do rio e a avenida diagonal)
    else if (x >= 34 && x <= 56 && y >= 4 && y <= 16 && !(distRiver >= -2 && distRiver <= 2)) {
      t = 'grama_parque';
    }
    // 2. Parque Noroeste (Margem norte do rio, canto superior esquerdo)
    else if (x >= 4 && x <= 14 && y >= 2 && y <= 10) {
      t = 'grama_parque';
    }
    // 3. Área Verde Central-Oeste (Área em formato oval/rim no miolo residencial)
    else if (x >= 18 && x <= 25 && y >= 29 && y <= 33) {
      t = 'grama';
    }
    // 4. Parque / Bosque Sudoeste (Canto inferior esquerdo)
    else if (x >= 0 && x <= 13 && y >= 46 && y <= 60) {
      t = 'grama_parque';
    }
    // 5. Canteiro Verde Triangular no cruzamento central
    else if (x >= 28 && x <= 34 && y >= 17 && y <= 20) {
      t = 'grama';
    }

    // C. PÁTIO LOGÍSTICO & INDUSTRIAL SUL (A grande área cinza industrial da referência: Y=50..58, X=12..54)
    else if (y >= 50 && y <= 58 && x >= 12 && x <= 55) {
      t = 'concreto_interno';
    }

    // D. LINHA FÉRREA / TRILHOS NO EXTREMO SUL (Y=60..63)
    else if (y >= 61 && y <= 63) {
      t = (y === 62 && x % 2 === 0) ? 'faixa' : 'asfalto';
    }

    // E. REDE DE AVENIDAS ARTERIAIS (Linhas Amarelas da referência)
    // 1. Avenida Oeste Vertical (X=8..10, Y=12..48)
    const isAvenueWest = (x >= 8 && x <= 10 && y >= 12 && y <= 48);
    // 2. Avenida Diagonal Principal (Leva de X=10, Y=25 até X=54, Y=17)
    const diagAvenueY = Math.round(25 - ((x - 10) / 44) * 8);
    const isAvenueDiag = (x >= 10 && x <= 54 && Math.abs(y - diagAvenueY) <= 1);
    // 3. Avenida Leste Vertical (X=53..55, Y=16..60)
    const isAvenueEast = (x >= 53 && x <= 55 && y >= 16 && y <= 60);
    // 4. Avenida Transversal Sul (Y=44..46, X=8..55)
    const isAvenueSouth = (y >= 44 && y <= 46 && x >= 8 && x <= 55);

    if (isAvenueWest || isAvenueDiag || isAvenueEast || isAvenueSouth) {
      // Linha amarela contínua no centro da avenida
      const isCenterLine =
        (isAvenueWest && x === 9) ||
        (isAvenueDiag && y === diagAvenueY) ||
        (isAvenueEast && x === 54) ||
        (isAvenueSouth && y === 45);
      t = isCenterLine ? 'faixa' : 'asfalto';
    }

    // F. RUAS SECUNDÁRIAS (Linhas Brancas da referência)
    else {
      // Ruas horizontais secundárias
      const isStreetH1 = (y === 21 || y === 22) && (x >= 10 && x <= 32);
      const isStreetH2 = (y === 36 || y === 37) && (x >= 10 && x <= 53);
      // Ruas verticais secundárias cortando as quadras
      const isStreetV1 = (x === 20 || x === 21) && (y >= 14 && y <= 44);
      const isStreetV2 = (x === 32 || x === 33) && (y >= 22 && y <= 44);
      const isStreetV3 = (x === 42 || x === 43) && (y >= 20 && y <= 44);

      if (isStreetH1 || isStreetH2 || isStreetV1 || isStreetV2 || isStreetV3) {
        t = 'asfalto';
      } else {
        // Miolos de quadras e calçadas periféricas:
        // Bordas de rua viram calçada; interior vira concreto ou canteiro
        const isNearRoad = (
          x === 7 || x === 11 || x === 19 || x === 22 || x === 31 || x === 34 || x === 41 || x === 44 || x === 52 || x === 56 ||
          y === 20 || y === 23 || y === 35 || y === 38 || y === 43 || y === 47 ||
          Math.abs(y - diagAvenueY) === 2
        );
        t = isNearRoad ? 'calcada' : 'concreto_interno';
      }
    }

    col.push({ terreno: t, elevacao: elev });
  }
  terrainGrid.push(col);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. NÓS ESTRUTURAIS: FACHADAS CONTÍNUAS, VEÍCULOS, BLOQUEIOS E LIXO
// ─────────────────────────────────────────────────────────────────────────────
const nodes = [];

function addNode(instanceId, modelId, name, category, subpack, footprint, gx, gy, rotYDeg = 0, extra = {}) {
  const [wx, wy, wz] = gridToWorld(gx, gy, extra.elev || 0);
  const rotYRad = Math.round((rotYDeg * Math.PI / 180) * 1000) / 1000;

  nodes.push({
    instanceId,
    modelId,
    name: name || instanceId,
    category,
    subpack,
    footprint,
    transform: {
      position: [wx, wy, wz],
      rotation: [0, rotYRad, 0],
      scale: extra.scale || [1, 1, 1]
    },
    gridCoords: { col: gx, row: gy },
    ...extra
  });
}

// ═════════════════════════════════════════════════════════════════════════════
// QUADRA 1: RESIDENCIAL NOROESTE (X: 12..18, Y: 13..19)
// ═════════════════════════════════════════════════════════════════════════════
addNode('res_nw_01', 'town_house_01', 'Casa Colonial Fachada Norte 01', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 15, 14, 0);
addNode('res_nw_02', 'town_house_02', 'Casa Suburbana Fachada Norte 02', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 15, 18, 180);

// ═════════════════════════════════════════════════════════════════════════════
// QUADRA 2: FACHADA DA AVENIDA DIAGONAL (X: 13..30, Y: 24..28)
// Linha contínua de sobrados e residências formando parede de rua
// ═════════════════════════════════════════════════════════════════════════════
addNode('res_diag_01', 'town_house_01', 'Casa Colonial Diagonal 01', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 14, 25, 90);
addNode('res_diag_02', 'town_house_03', 'Residência Ampla Diagonal 02', 'EDIFICACOES', 'CIDADE_MODULAR', '8x8', 15, 31, 0);
addNode('res_diag_03', 'town_house_02', 'Casa Suburbana Diagonal 03', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 24, 25, 180);
addNode('res_diag_04', 'town_house_01', 'Casa Colonial Diagonal 04', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 28, 25, 180);

// ═════════════════════════════════════════════════════════════════════════════
// QUADRA 3: MIOLO RESIDENCIAL CENTRAL (X: 23..30, Y: 38..42)
// Casas coladas lado a lado criando vielas estreitas
// ═════════════════════════════════════════════════════════════════════════════
addNode('res_cent_01', 'town_house_02', 'Casa Residencial Fachada Sul 01', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 16, 40, 180);
addNode('res_cent_02', 'town_house_01', 'Casa Residencial Fachada Sul 02', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 22, 40, 180);
addNode('res_cent_03', 'town_house_03', 'Residência Quarentena Bloco Central', 'EDIFICACOES', 'CIDADE_MODULAR', '8x8', 27, 33, 90);
addNode('res_cent_04', 'town_house_02', 'Casa Geminada Central 04', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 28, 40, 180);

// ═════════════════════════════════════════════════════════════════════════════
// QUADRA 4: SETOR HOSPITALAR E COMERCIAL LESTE (X: 35..50, Y: 24..34)
// Barracões militares, triagem e isolamento
// ═════════════════════════════════════════════════════════════════════════════
addNode('hosp_barrack_01', 'town_barrack_01', 'Barracão Médico Principal', 'EDIFICACOES', 'CIDADE_MODULAR', '8x4', 37, 26, 0);
addNode('hosp_barrack_02', 'town_barrack_04', 'Posto Avançado Quarentena', 'EDIFICACOES', 'CIDADE_MODULAR', '8x4', 47, 26, 0);
addNode('hosp_barrack_03', 'town_barrack_02', 'Alojamento de Socorristas', 'EDIFICACOES', 'CIDADE_MODULAR', '8x4', 37, 31, 0);
addNode('hosp_barrack_04', 'town_barrack_03', 'Triagem de Sintomáticos', 'EDIFICACOES', 'CIDADE_MODULAR', '8x4', 47, 31, 0);
addNode('res_leste_01', 'town_house_03', 'Residência Histórica Leste', 'EDIFICACOES', 'CIDADE_MODULAR', '8x8', 47, 39, 180);
addNode('res_leste_02', 'town_house_01', 'Casa Colonial Leste 02', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 38, 40, 180);

// ═════════════════════════════════════════════════════════════════════════════
// QUADRA 5: PÁTIO LOGÍSTICO & INDUSTRIAL SUL (X: 14..52, Y: 50..56)
// Grandes galpões, armazéns e reservatórios de carga
// ═════════════════════════════════════════════════════════════════════════════
addNode('ind_galpao_01', 'town_barn_01', 'Galpão Industrial de Carga Oeste', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 18, 53, 0);
addNode('ind_galpao_02', 'town_barn_02', 'Depósito Fabril Central', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 28, 53, 0);
addNode('ind_galpao_03', 'town_barn_01', 'Armazém de Quarentena', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 38, 53, 0);
addNode('ind_silo_04', 'town_barn_03', 'Silo de Grãos e Combustível Leste', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 48, 53, 0);

// Contêineres empilhados e geradores industriais no pátio
addNode('ind_conteiner_01', 'town_container_01', 'Contêiner Militar Verde A', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 23, 56, 90);
addNode('ind_conteiner_02', 'town_container_02', 'Contêiner Laranja B', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 25, 56, 90);
addNode('ind_conteiner_03', 'town_container_03', 'Contêiner Armamento C', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 33, 56, 90);
addNode('ind_watertank_01', 'town_watertank_01', 'Reservatório de Água Industrial', 'ADERECOS', 'CIDADE_MODULAR', '3x3', 43, 50, 0);
addNode('ind_generator_01', 'town_generator_01', 'Gerador Diesel Trifásico', 'ADERECOS', 'CIDADE_MODULAR', '2x2', 33, 50, 0);

// ═════════════════════════════════════════════════════════════════════════════
// BLOQUEIOS DE RUA: VEÍCULOS TRANCANDO VIAS, BARRICADAS E LIXO DE SOBREVIVÊNCIA
// ═════════════════════════════════════════════════════════════════════════════
// Bloqueio 1: Cruzamento da Avenida Oeste (Caminhão militar atravessado + sacos de areia)
addNode('bloq_caminhao_oeste', 'town_truck_01', 'Caminhão Militar Atravessado', 'VEICULOS', 'CIDADE_MODULAR', '5x3', 9, 29, 50);
addNode('bloq_sacos_oeste', 'dark_barricada_sacos_areia_2x1', 'Barricada de Sacos de Areia Oeste', 'INFRA', 'CIDADE_MODULAR', '2x1', 9, 32, 90);
addNode('bloq_lixeira_oeste', 'dark_lixeira_conteiner_2x1', 'Caçamba de Entulho Entupindo a Rua', 'ADERECOS', 'CIDADE_MODULAR', '2x1', 11, 28, 0);

// Bloqueio 2: Avenida Diagonal (Força desvio pelos becos residenciais)
addNode('bloq_trailer_diagonal', 'town_trailer_01', 'Reboque Militar Abandonado na Avenida', 'VEICULOS', 'CIDADE_MODULAR', '4x2', 22, 23, 20);
addNode('bloq_arame_diagonal', 'town_fence_01', 'Grade de Arame Farpado de Contenção', 'INFRA', 'CIDADE_MODULAR', '2x1', 24, 22, 105);
addNode('bloq_lixo_diagonal', 'dark_caixa_municao_militar_1x1', 'Caixote de Suprimentos Arrombado', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 23, 24, 15);

// Bloqueio 3: Esquina do Hospital de Triagem (Ambulância tombada e furgão)
addNode('bloq_ambulancia_hosp', 'town_van_ambulance', 'Ambulância de Triagem Tombada', 'VEICULOS', 'CIDADE_MODULAR', '3x2', 43, 34, 35);
addNode('bloq_furgao_hosp', 'town_van_cargo', 'Furgão de Carga Bloqueando Travessa', 'VEICULOS', 'CIDADE_MODULAR', '3x2', 42, 37, 85);
addNode('bloq_sacos_hosp', 'dark_barricada_sacos_areia_2x1', 'Barricada Médica com Sacos de Areia', 'INFRA', 'CIDADE_MODULAR', '2x1', 44, 36, 0);

// Bloqueio 4: Avenida Transversal Sul (Caminhão de carga e contêiner atravessado)
addNode('bloq_truck_sul', 'town_truck_01', 'Caminhão de Evacuação Interrompido', 'VEICULOS', 'CIDADE_MODULAR', '5x3', 35, 45, 95);
addNode('bloq_conteiner_sul', 'town_container_01', 'Contêiner de Bloqueio da Pista Sul', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 38, 45, 10);
addNode('bloq_lixeira_sul', 'dark_lixeira_conteiner_2x1', 'Caçamba de Lixo com Entulho', 'ADERECOS', 'CIDADE_MODULAR', '2x1', 32, 45, 0);

// Veículos abandonados em esquinas secundárias
addNode('veiculo_furgao_nw', 'town_van_cargo', 'Furgão Abandonado na Praça Noroeste', 'VEICULOS', 'CIDADE_MODULAR', '3x2', 10, 16, -20);
addNode('veiculo_van_leste', 'town_van_ambulance', 'Van de Resgate Danificada na Avenida Leste', 'VEICULOS', 'CIDADE_MODULAR', '3x2', 54, 38, 10);

// ═════════════════════════════════════════════════════════════════════════════
// PARQUES URBANOS: ÁRVORES, BANCOS E CERCAS
// ═════════════════════════════════════════════════════════════════════════════
// Parque Nordeste
addNode('arv_ne_01', 'town_tree_01', 'Árvore Urbana do Parque 01', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 38, 7, 0);
addNode('arv_ne_02', 'town_tree_02', 'Árvore Urbana do Parque 02', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 44, 9, 45);
addNode('arv_ne_03', 'town_tree_01', 'Árvore Urbana do Parque 03', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 50, 7, 90);
addNode('arv_ne_04', 'town_tree_02', 'Árvore Urbana do Parque 04', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 46, 14, 180);
addNode('banco_ne_01', 'town_bench_01', 'Banco de Madeira da Praça NE', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 41, 10, 90);
addNode('banco_ne_02', 'town_bench_01', 'Banco de Madeira da Praça NE 02', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 48, 10, -90);

// Parque Noroeste
addNode('arv_nw_01', 'town_tree_01', 'Árvore da Praça Noroeste 01', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 7, 5, 15);
addNode('arv_nw_02', 'town_tree_02', 'Árvore da Praça Noroeste 02', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 11, 7, 60);

// Bosque Sudoeste
addNode('arv_sw_01', 'town_tree_01', 'Árvore do Bosque Sudoeste 01', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 4, 50, 30);
addNode('arv_sw_02', 'town_tree_02', 'Árvore do Bosque Sudoeste 02', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 8, 54, 75);
addNode('arv_sw_03', 'town_tree_01', 'Árvore do Bosque Sudoeste 03', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 5, 57, 120);

// Área Verde Central
addNode('arv_cent_01', 'town_tree_02', 'Árvore da Viela Residencial', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 21, 31, 0);

// ═════════════════════════════════════════════════════════════════════════════
// ILUMINAÇÃO CÊNICA PBR: POSTES DE VAPOR DE SÓDIO E TAMBORES EM CHAMAS
// ═════════════════════════════════════════════════════════════════════════════
const postLights = [
  { id: 'poste_luz_avenida_nw', gx: 8, gy: 14 },
  { id: 'poste_luz_cruzamento_oeste', gx: 8, gy: 26 },
  { id: 'poste_luz_diagonal_central', gx: 21, gy: 21 },
  { id: 'poste_luz_diagonal_leste', gx: 34, gy: 19 },
  { id: 'poste_luz_hospital_triagem', gx: 43, gy: 23 },
  { id: 'poste_luz_esquina_hosp_leste', gx: 53, gy: 21 },
  { id: 'poste_luz_avenida_leste_sul', gx: 53, gy: 36 },
  { id: 'poste_luz_cruzamento_sul_leste', gx: 53, gy: 47 },
  { id: 'poste_luz_cruzamento_sul_oeste', gx: 8, gy: 44 },
  { id: 'poste_luz_patio_sul_central', gx: 32, gy: 47 }
];

postLights.forEach(p => {
  addNode(p.id, 'dark_poste_vapor_sodio_1x1', 'Poste de Vapor de Sódio', 'INFRA', 'CIDADE_MODULAR', '1x1', p.gx, p.gy, 0, {
    luzes: [
      {
        tipo: 'SpotLight3D',
        cor: '#f59e0b',
        energia: 4.8,
        alcance: 16.0,
        spotAngle: 55,
        offset: [0, 4.2, 0],
        sombras: false
      }
    ]
  });
});

// Tambores de óleo em chamas nos becos escuros (luz vermelha/alaranjada pulsante)
const burningDrums = [
  { id: 'tambor_fogo_beco_oeste', gx: 11, gy: 33 },
  { id: 'tambor_fogo_miolo_residencial', gx: 25, gy: 37 },
  { id: 'tambor_fogo_triagem_leste', gx: 45, gy: 35 },
  { id: 'tambor_fogo_patio_industrial', gx: 25, gy: 51 }
];

burningDrums.forEach(d => {
  addNode(d.id, 'dark_tambor_combustao_1x1', 'Tambor de Queima de Resíduos', 'HAZARD', 'CIDADE_MODULAR', '1x1', d.gx, d.gy, 0, {
    luzes: [
      {
        tipo: 'OmniLight3D',
        cor: '#ef4444',
        energia: 3.5,
        alcance: 11.0,
        offset: [0, 1.2, 0],
        sombras: false
      }
    ]
  });
});

// Detalhes de sobrevivência: Cadáveres com loot, munições e placas de contaminação
addNode('cadaver_militar_cruzamento', 'dark_cadaver_soldado_1x1', 'Cadáver Militar na Barricada', 'LOOT_BODY', 'CIDADE_MODULAR', '1x1', 10, 30, 25);
addNode('cadaver_socorrista_hosp', 'dark_cadaver_soldado_1x1', 'Cadáver de Socorrista Hospitalar', 'LOOT_BODY', 'CIDADE_MODULAR', '1x1', 45, 34, 110);
addNode('caixa_municao_posto', 'dark_caixa_municao_militar_1x1', 'Caixote de Munição 9mm', 'LOOT_AMMO', 'CIDADE_MODULAR', '1x1', 42, 28, 0);
addNode('caixa_municao_industrial', 'dark_caixa_municao_militar_1x1', 'Caixa de Suprimentos Táticos', 'LOOT_AMMO', 'CIDADE_MODULAR', '1x1', 22, 57, 90);
addNode('placa_quarentena_rua', 'town_sign_01', 'Placa de Aviso: QUARENTENA BIOLÓGICA', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 8, 23, 90);
addNode('placa_quarentena_leste', 'town_sign_01', 'Placa: ACESSO RESTRITO ZONA VERMELHA', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 54, 25, 180);

// ─────────────────────────────────────────────────────────────────────────────
// 3. MONTAGEM DO CONTRATO JSON FINAL
// ─────────────────────────────────────────────────────────────────────────────
const sector01Map = {
  schemaVersion: "3.4.0-clean-architecture",
  projectId: "dark",
  projectName: "Cólera / Malice · Survival Horror",
  sceneId: "setor_01_quarentena",
  sceneName: "Setor 01: Zona de Quarentena (Noir)",
  godotScenePath: "res://scenes/sector_01_quarantine.tscn",
  generatorMeta: {
    seed: "quarantine_blueprint_64x64_v2",
    generatedAt: new Date().toISOString(),
    gridSize: GRID_SIZE,
    referenceMap: "urban_arterial_blueprint",
    features: [
      "dense_continuous_facades",
      "chokepoints_and_traffic_jams",
      "paved_ground_100_percent",
      "urban_parks_green_grass",
      "industrial_logistic_complex"
    ]
  },
  gridSpecs: {
    proporcao: "2:1",
    tile_dimensao_m: [TILE_SIZE, TILE_SIZE],
    grid_size: GRID_SIZE,
    tile_bone_m: TILE_SIZE,
    snap_nodes: false,
    terreno_padrao: "asfalto"
  },
  playerConfig: {
    name: "Dr_Plague",
    speed: 6.5,
    // Spawn seguro: Viela residencial ao noroeste, saindo do beco para a avenida
    position: gridToWorld(10, 18, 0),
    model: {
      file: "dr_plague.glb",
      format: "glb"
    },
    light: {
      range: 38,
      energy: 14,
      color: "#fff8ee",
      shadow: true
    }
  },
  nodes: nodes,
  terrainGrid: terrainGrid,
  nodeCount: nodes.length
};

fs.writeFileSync('./apps/dark/data/maps/sector_01_quarantine.json', JSON.stringify(sector01Map, null, 2));
fs.writeFileSync('./apps/dark/dist/data/maps/sector_01_quarantine.json', JSON.stringify(sector01Map, null, 2));

console.log(`✅ [Sector 01] Mapa 64x64 gerado com sucesso!`);
console.log(`  Tiles: ${GRID_SIZE}x${GRID_SIZE} = ${GRID_SIZE * GRID_SIZE} tiles (${GRID_SIZE * TILE_SIZE}m x ${GRID_SIZE * TILE_SIZE}m)`);
console.log(`  Nós posicionados: ${nodes.length} estruturas (casas contínuas, veículos trancando vias, lixo, iluminação e parques).`);
