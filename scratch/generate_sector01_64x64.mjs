import fs from 'fs';

// Configurações Globais do Grid 64x64 (128m x 128m no mundo 3D)
const GRID_SIZE = 64;
const TILE_SIZE = 2.0;
const HALF_GRID = (GRID_SIZE - 1) / 2; // 31.5

// Helper para converter coordenada de grid (0..63) para mundo 3D (metros euclidianos)
function gridToWorld(gx, gy, elev = 0) {
  const wx = (gx - HALF_GRID) * TILE_SIZE;
  const wz = (gy - HALF_GRID) * TILE_SIZE;
  return [Math.round(wx * 10) / 10, elev, Math.round(wz * 10) / 10];
}

// 1. GERAÇÃO DA CAMADA DE TERRENO 64x64
const terrainGrid = [];

for (let x = 0; x < GRID_SIZE; x++) {
  const col = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    // Por padrão: asfalto urbano
    let t = 'asfalto';
    let elev = 0;

    // A. CANAL / RIO AO NORTE (Curva do rio estilo mapa de referência: Y em torno de 5 a 11 com curva suave)
    const riverY = Math.round(7 + Math.sin(x * 0.12) * 3.5);
    if (Math.abs(y - riverY) <= 1) {
      t = 'oleo'; // Representa a água corrompida / escura do canal
    } else if (Math.abs(y - riverY) === 2) {
      t = 'calcada'; // Margem de contenção do canal
    }
    // B. PARQUE URBANO NOROESTE E NORDESTE (Áreas verdes da referência)
    else if ((x >= 2 && x <= 16 && y >= 12 && y <= 22) || (x >= 38 && x <= 56 && y >= 2 && y <= 12)) {
      t = 'calcada'; // Praça pavimentada com canteiros
    }
    // C. PÁTIO LOGÍSTICO / INDUSTRIAL SUL (A grande área cinza da referência: Y entre 48 e 58, X entre 12 e 54)
    else if (y >= 48 && y <= 58 && x >= 10 && x <= 56) {
      t = 'concreto_interno';
    }
    // D. LINHA FÉRREA / TRILHOS NO EXTREMO SUL (Y entre 60 e 62)
    else if (y >= 60 && y <= 62) {
      t = (y === 61 && x % 2 === 0) ? 'faixa' : 'asfalto';
    }
    // E. AVENIDAS ARTERIAIS (Linhas Amarelas da referência)
    // - Avenida Diagonal Principal: liga oeste (Y=24) a leste (Y=18)
    const diagY = Math.round(24 - (x / GRID_SIZE) * 7);
    const isDiagAvenue = Math.abs(y - diagY) <= 1;

    // - Avenida Periférica Leste (Vertical em X=52..54)
    const isEastAvenue = (x >= 52 && x <= 54 && y >= 14 && y <= 56);

    // - Avenida Oeste (Vertical em X=8..10)
    const isWestAvenue = (x >= 8 && x <= 10 && y >= 12 && y <= 46);

    // - Avenida Transversal Sul (Horizontal em Y=44..46)
    const isSouthAvenue = (y >= 44 && y <= 46 && x >= 8 && x <= 54);

    if (isDiagAvenue || isEastAvenue || isWestAvenue || isSouthAvenue) {
      const isCenter = (isDiagAvenue && y === diagY) || (isEastAvenue && x === 53) || (isWestAvenue && x === 9) || (isSouthAvenue && y === 45);
      t = isCenter ? 'faixa' : 'asfalto';
    }
    // F. RUAS SECUNDÁRIAS (Linhas Brancas da referência)
    else {
      const isSecondaryRoadH = (y === 34 || y === 35) && (x >= 10 && x <= 52);
      const isSecondaryRoadV1 = (x === 22 || x === 23) && (y >= 24 && y <= 44);
      const isSecondaryRoadV2 = (x === 36 || x === 37) && (y >= 22 && y <= 44);

      if (isSecondaryRoadH || isSecondaryRoadV1 || isSecondaryRoadV2) {
        t = 'asfalto';
      } else {
        // Miolos de quadras e calçadas
        const isSidewalkBorder = (
          x === 11 || x === 21 || x === 24 || x === 35 || x === 38 || x === 51 ||
          y === diagY + 2 || y === 33 || y === 36 || y === 43
        );
        t = isSidewalkBorder ? 'calcada' : 'concreto_interno';
      }
    }

    col.push({ terreno: t, elevacao: elev });
  }
  terrainGrid.push(col);
}

// 2. NÓS ESTRUTURAIS: EDIFÍCIOS EM FILEIRAS, BLOQUEIOS E ILUMINAÇÃO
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
      scale: [1, 1, 1]
    },
    gridCoords: { col: gx, row: gy },
    ...extra
  });
}

// ─── QUARTEIRÃO CENTRAL 1 (X: 12..20, Y: 26..32) · RESIDENCIAL OESTE ───
addNode('residencia_bloco_1a', 'town_house_01', 'Casa Colonial Fachada 01', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 15, 29, 0);
addNode('residencia_bloco_1b', 'town_house_02', 'Casa Suburbana Fachada 02', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 18, 29, 0);

// ─── QUARTEIRÃO CENTRAL 2 (X: 25..34, Y: 24..32) · CORAÇÃO DA CIDADE ───
addNode('residencia_bloco_2a', 'town_house_03', 'Residência Ampla de Quarentena', 'EDIFICACOES', 'CIDADE_MODULAR', '8x8', 29, 28, 0);
addNode('residencia_bloco_2b', 'town_house_01', 'Casa Colonial Fachada Sul', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 26, 30, 180);
addNode('residencia_bloco_2c', 'town_house_02', 'Casa Suburbana Fachada Leste', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 32, 30, 90);

// ─── QUARTEIRÃO CENTRAL 3 (X: 39..50, Y: 22..32) · QUARTEIRÃO COMERCIAL/TRIAGEM ───
addNode('posto_triagem_central', 'town_barrack_01', 'Posto Avançado Militar 01', 'EDIFICACOES', 'CIDADE_MODULAR', '8x4', 44, 25, 0);
addNode('hospital_campanha_central', 'town_barrack_04', 'Barracão Médico de Triagem', 'EDIFICACOES', 'CIDADE_MODULAR', '8x4', 44, 30, 0);

// ─── QUARTEIRÃO SUL-CENTRAL (X: 14..34, Y: 38..42) · FILEIRA RESIDENCIAL CONTÍNUA ───
addNode('residencia_sul_01', 'town_house_01', 'Casa Fachada Sul 01', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 16, 40, 180);
addNode('residencia_sul_02', 'town_house_02', 'Casa Fachada Sul 02', 'EDIFICACOES', 'CIDADE_MODULAR', '6x6', 22, 40, 180);
addNode('residencia_sul_03', 'town_house_03', 'Casa Grande Fachada Sul 03', 'EDIFICACOES', 'CIDADE_MODULAR', '8x8', 29, 40, 180);

// ─── PÁTIO LOGÍSTICO & INDUSTRIAL SUL (A Grande Área Cinza da Referência: Y: 48..56) ───
addNode('galpao_logistica_master', 'town_barn_01', 'Galpão Industrial de Carga 01', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 22, 52, 0);
addNode('deposito_industrial_sul', 'town_barn_02', 'Depósito Fabril Abandonado', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 32, 52, 0);
addNode('silo_armazenamento_leste', 'town_barn_03', 'Silo de Abastecimento Rural', 'EDIFICACOES', 'CIDADE_MODULAR', '8x6', 42, 52, 0);

// ─── PÁTIO DE CONTÊINERES E BLOQUEIOS INDUSTRIAIS ───
addNode('terminal_conteiner_01', 'town_container_01', 'Contêiner Militar Verde A', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 15, 54, 90);
addNode('terminal_conteiner_02', 'town_container_02', 'Contêiner de Carga Laranja B', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 17, 54, 90);
addNode('terminal_conteiner_03', 'town_container_03', 'Contêiner de Armamento C', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 48, 54, 0);
addNode('gerador_industrial_sul', 'town_generator_01', 'Gerador Diesel de Alta Potência', 'ADERECOS', 'CIDADE_MODULAR', '2x2', 37, 50, 0);
addNode('tanque_combustivel_sul', 'town_watertank_01', 'Reservatório de Combustível/Água', 'ADERECOS', 'CIDADE_MODULAR', '3x3', 48, 50, 0);

// ─── BLOQUEIOS DE RUA (CHOKEPOINTS DE SURVIVAL HORROR) ───
// Bloqueio 1: Cruzamento Oeste (Avenida Oeste bloqueada por caminhão e barricada)
addNode('bloqueio_caminhao_oeste', 'town_truck_01', 'Caminhão Militar Atravessado', 'VEICULOS', 'CIDADE_MODULAR', '5x3', 9, 28, 45);
addNode('bloqueio_sacos_oeste', 'dark_barricada_sacos_areia_2x1', 'Barricada de Sacos de Areia', 'INFRA', 'CIDADE_MODULAR', '2x1', 9, 31, 90);

// Bloqueio 2: Avenida Diagonal Central bloqueada por contêineres e arame farpado (Força entrar na viela residencial)
addNode('bloqueio_conteiner_avenida', 'town_container_01', 'Contêiner de Bloqueio da Avenida', 'ADERECOS', 'CIDADE_MODULAR', '4x2', 23, 21, 15);
addNode('bloqueio_grade_arame_avenida', 'town_fence_01', 'Cerca Perimetral de Arame', 'INFRA', 'CIDADE_MODULAR', '2x1', 25, 22, 105);

// Bloqueio 3: Travessa Sul bloqueada por ambulância e furgão acidentados
addNode('ambulancia_hospital_bloqueio', 'town_van_ambulance', 'Ambulância de Triagem Tombada', 'VEICULOS', 'CIDADE_MODULAR', '3x2', 44, 34, 30);
addNode('furgao_tatica_bloqueio', 'town_van_cargo', 'Furgão de Carga Abandonado', 'VEICULOS', 'CIDADE_MODULAR', '3x2', 36, 38, 80);

// ─── PARQUE URBANO / BOSQUE AO NORTE (Próximo ao Canal) ───
addNode('arvore_parque_01', 'town_tree_01', 'Árvore Urbana Desfolhada A', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 6, 16, 0);
addNode('arvore_parque_02', 'town_tree_02', 'Árvore Urbana B', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 12, 18, 45);
addNode('arvore_parque_03', 'town_tree_01', 'Árvore Urbana C', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 42, 6, 90);
addNode('arvore_parque_04', 'town_tree_02', 'Árvore Urbana D', 'TERRENOS', 'CIDADE_MODULAR', '2x2', 50, 8, 180);
addNode('banco_praca_parque', 'town_bench_01', 'Banco de Madeira da Praça', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 8, 17, 90);

// ─── ILUMINAÇÃO PBR (POSTES DE SÓDIO E TAMBORES DE COMBUSTÃO) ───
const postLights = [
  { id: 'poste_luz_esquina_nw', gx: 8, gy: 20 },
  { id: 'poste_luz_cruzamento_diag', gx: 22, gy: 21 },
  { id: 'poste_luz_residencia_central', gx: 36, gy: 33 },
  { id: 'poste_luz_hospital_ne', gx: 52, gy: 22 },
  { id: 'poste_luz_patio_sul_1', gx: 18, gy: 47 },
  { id: 'poste_luz_patio_sul_2', gx: 36, gy: 47 },
  { id: 'poste_luz_patio_sul_3', gx: 52, gy: 47 }
];

postLights.forEach(p => {
  addNode(p.id, 'dark_poste_vapor_sodio_1x1', 'Poste de Vapor de Sódio', 'INFRA', 'CIDADE_MODULAR', '1x1', p.gx, p.gy, 0, {
    luzes: [
      {
        tipo: 'SpotLight3D',
        cor: '#f59e0b',
        energia: 4.5,
        alcance: 16.0,
        spotAngle: 55,
        offset: [0, 4.2, 0],
        sombras: true
      }
    ]
  });
});

// Tambores de fogo nos becos escuros
addNode('tambor_fogo_beco_oeste', 'dark_tambor_combustao_1x1', 'Tambor de Queima no Beco', 'HAZARD', 'CIDADE_MODULAR', '1x1', 11, 33, 0, {
  luzes: [{ tipo: 'OmniLight3D', cor: '#ef4444', energia: 3.2, alcance: 10.0, offset: [0, 1.2, 0], sombras: true }]
});
addNode('tambor_fogo_triagem_leste', 'dark_tambor_combustao_1x1', 'Tambor de Queima Triagem', 'HAZARD', 'CIDADE_MODULAR', '1x1', 47, 33, 0, {
  luzes: [{ tipo: 'OmniLight3D', cor: '#ef4444', energia: 3.2, alcance: 10.0, offset: [0, 1.2, 0], sombras: true }]
});

// ─── LOOT E DETALHES DE AMBIÊNCIA ───
addNode('cadaver_militar_cruzamento', 'dark_cadaver_soldado_1x1', 'Cadáver com Colete Tático', 'LOOT_BODY', 'CIDADE_MODULAR', '1x1', 10, 29, 30);
addNode('caixa_municao_posto', 'dark_caixa_municao_militar_1x1', 'Caixote de Munição 9mm', 'LOOT_AMMO', 'CIDADE_MODULAR', '1x1', 44, 27, 0);
addNode('lixeira_entulho_beco', 'dark_lixeira_conteiner_2x1', 'Caçamba de Entulho Hospitalar', 'LOOT_SCRAP', 'CIDADE_MODULAR', '2x1', 35, 33, 90);
addNode('placa_quarentena_rua', 'town_sign_01', 'Placa de Aviso de Contaminação', 'ADERECOS', 'CIDADE_MODULAR', '1x1', 8, 25, 90);

// 3. MONTAGEM DO CONTRATO JSON FINAL
const sector01Map = {
  schemaVersion: "2.4.0",
  projectId: "dark",
  projectName: "Cólera / Malice · Survival Horror",
  sceneId: "setor_01_quarentena",
  sceneName: "Setor 01: Zona de Quarentena (Noir)",
  godotScenePath: "res://scenes/sector_01_quarantine.tscn",
  generatorMeta: {
    seed: "quarantine_blueprint_64x64",
    generatedAt: new Date().toISOString(),
    gridSize: GRID_SIZE,
    referenceMap: "urban_arterial_blueprint"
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
    // Ponto de Spawn: Saída segura do beco residencial a oeste
    position: gridToWorld(10, 17, 0),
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
console.log(`✅ [Sector 01] Mapa 64x64 gerado com sucesso!`);
console.log(`  Tiles: ${GRID_SIZE}x${GRID_SIZE} = ${GRID_SIZE * GRID_SIZE} tiles (${GRID_SIZE * TILE_SIZE}m x ${GRID_SIZE * TILE_SIZE}m)`);
console.log(`  Nós posicionados: ${nodes.length} estruturas com colisão e iluminação.`);
