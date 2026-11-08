/**
 * DUNGEON STUDIO MODULE & TOOL TEST · O ARQUITETO DO VAZIO
 * Validação rigorosa dos mecanismos de montagem, rotação euclidiana,
 * auto-tiling, seleção de bones e integridade de exportação/importação de Blueprints.
 */

import { DungeonStudioModule, STUDIO_PALETTE } from "../js/engine/DungeonStudioModule.js";
import { DungeonBuilderTool, DUNGEON_PIECES, DUNGEON_ROTATIONS } from "../js/engine/DungeonBuilderTool.js";

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FALHA: ${message}`);
    process.exit(1);
  } else {
    console.log(`✔ [ASSERT OK] ${message}`);
  }
}

console.log("=== INICIANDO BATERIA DE TESTES: ESTÚDIO DO ARQUITETO (ATO II) ===");

// 1. Validação da Paleta de Bones
assert(Array.isArray(STUDIO_PALETTE) && STUDIO_PALETTE.length === 4, "Paleta do estúdio possui 4 categorias canônicas.");
const totalPecas = STUDIO_PALETTE.reduce((acc, cat) => acc + cat.itens.length, 0);
assert(totalPecas >= 15, `Paleta disponibiliza ${totalPecas} itens/bones para construção.`);

// 2. Mock de Grade e Motor
const GRID_SIZE = 24;
const mockGrid = [];
for (let x = 0; x < GRID_SIZE; x++) {
  mockGrid[x] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    mockGrid[x][y] = {
      terreno: "dungeon_stone",
      objeto: null,
      rotacao: 0,
      nivel: 1
    };
  }
}

let syncCount = 0;
const mockThreeEngine = {
  TILE_SIZE: 20,
  fbxCache: {},
  gridToWorld: (gx, gy, elev = 0) => ({ x: gx * 20, y: elev * 6, z: gy * 20 }),
  syncGrid: () => { syncCount++; }
};

// 3. Inicialização do DungeonStudioModule
DungeonStudioModule.init(mockThreeEngine, mockGrid, {}, () => { syncCount++; });
assert(DungeonStudioModule.ativo === false, "Estúdio inicia adormecido (inativo).");

// 4. Ciclo de Ativação / Abertura / Fechamento
DungeonStudioModule.abrir();
assert(DungeonStudioModule.ativo === true, "Estúdio ativado com sucesso via abrir().");
DungeonStudioModule.fechar();
assert(DungeonStudioModule.ativo === false, "Estúdio desativado via fechar().");
DungeonStudioModule.toggle();
assert(DungeonStudioModule.ativo === true, "Estúdio alternado (toggle) para ativo.");

// 5. Rotações Euclidianas (90°, 180°, 270°, 0°)
DungeonStudioModule.rotacaoAtual = 0;
DungeonStudioModule.rotacionar(90);
assert(DungeonStudioModule.rotacaoAtual === 90, "Rotação avança para 90°.");
DungeonStudioModule.rotacionar(90);
assert(DungeonStudioModule.rotacaoAtual === 180, "Rotação avança para 180°.");
DungeonStudioModule.rotacionar(90);
assert(DungeonStudioModule.rotacaoAtual === 270, "Rotação avança para 270°.");
DungeonStudioModule.rotacionar(90);
assert(DungeonStudioModule.rotacaoAtual === 0, "Rotação fecha o ciclo em 0°.");
DungeonStudioModule.rotacionar(-90);
assert(DungeonStudioModule.rotacaoAtual === 270, "Rotação negativa volta para 270°.");

// 6. Colocação de Pincel Unitário
DungeonStudioModule.selecionarFerramenta("tile");
DungeonStudioModule.selecionarBone("talho_int_parede_reta_1x1");
DungeonStudioModule.rotacaoAtual = 90;

const handledClick = DungeonStudioModule.handleTileClick(5, 5, {});
assert(handledClick === true, "Clique unitário processado com sucesso.");
assert(mockGrid[5][5].objeto === "talho_int_parede_reta_1x1", "Objeto inserido na coordenada (5, 5).");
assert(mockGrid[5][5].rotacao === 90, "Rotação de 90° aplicada à célula.");

// 7. Borracha / Demolir
DungeonStudioModule.selecionarFerramenta("eraser");
DungeonStudioModule.handleTileClick(5, 5, {});
assert(mockGrid[5][5].objeto === null, "Borracha eviscerou o objeto da coordenada (5, 5).");

// 8. Construção de Sala Retangular (Box Drag)
DungeonStudioModule.selecionarFerramenta("box");
DungeonStudioModule.handleTileClick(2, 2, {}); // Primeiro clique (início)
assert(DungeonStudioModule.dragStart !== null, "Ponto inicial do box registrado.");
DungeonStudioModule.handleTileClick(6, 6, {}); // Segundo clique (término: sala 5x5)
assert(DungeonStudioModule.dragStart === null, "Box finalizado e ponteiro liberado.");

// Verifica cantos da sala
assert(mockGrid[2][2].objeto === DUNGEON_PIECES.WALL_CORNER && mockGrid[2][2].rotacao === DUNGEON_ROTATIONS.CORNER_NW, "Canto NW configurado em 90°.");
assert(mockGrid[6][2].objeto === DUNGEON_PIECES.WALL_CORNER && mockGrid[6][2].rotacao === DUNGEON_ROTATIONS.CORNER_NE, "Canto NE configurado em 0°.");
assert(mockGrid[6][6].objeto === DUNGEON_PIECES.WALL_CORNER && mockGrid[6][6].rotacao === DUNGEON_ROTATIONS.CORNER_SE, "Canto SE configurado em 270°.");
assert(mockGrid[2][6].objeto === DUNGEON_PIECES.WALL_CORNER && mockGrid[2][6].rotacao === DUNGEON_ROTATIONS.CORNER_SW, "Canto SW configurado em 180°.");

// 9. Roundtrip de Exportação / Importação de Blueprint
const blueprintExportado = DungeonBuilderTool.exportBlueprint(mockGrid, "teste_studio_necro");
assert(blueprintExportado.pecas.length > 0, "Blueprint serializado com dados estruturados.");

// Limpa o mapa
DungeonBuilderTool.clearGrid(mockGrid, "dungeon_stone");
assert(mockGrid[2][2].objeto === null, "Grade purificada com sucesso.");

// Reimporta o blueprint
const importOk = DungeonBuilderTool.importBlueprint(blueprintExportado, mockGrid);
assert(importOk === true, "Importação de blueprint concluída.");
assert(mockGrid[2][2].objeto === DUNGEON_PIECES.WALL_CORNER && mockGrid[2][2].rotacao === DUNGEON_ROTATIONS.CORNER_NW, "Integridade da câmara e cantos restaurada com perfeição após roundtrip.");

console.log("=== TODOS OS TESTES DO ESTÚDIO DO ARQUITETO PASSARAM COM LOUVOR! ===");
