/**
 * Suíte de Testes: PathfinderSystem (A* com Road Bias, EasyStar time-slicing & Desvio),
 * VoidStorage (Persistência, Debounce de Grade & Migração) e Telemetria Soberana.
 *
 * Execução: node apps/town-builder/tests/pathfinder_and_persistence.test.mjs
 */
import assert from "node:assert/strict";

import { PathfinderSystem, CUSTOS_TERRENO } from "../js/engine/PathfinderSystem.js";
import { VoidStorage } from "../js/core/VoidStorage.js";

function criarGridTeste(size = 10, terrenoPadrao = "dark_grass") {
  const g = [];
  for (let x = 0; x < size; x++) {
    g[x] = [];
    for (let y = 0; y < size; y++) {
      g[x][y] = { terreno: terrenoPadrao, objeto: null, elevacao: 0, nivel: 1 };
    }
  }
  return g;
}

console.log("Iniciando bateria de testes: Pathfinder, VoidStorage e Integridade...");

// 1. PATHFINDER: Caminho em linha aberta
{
  const grid = criarGridTeste(10);
  const rota = PathfinderSystem.encontrarCaminho(1, 1, 4, 1, grid);
  assert(rota.length > 0, "Deveria encontrar caminho reto em terreno aberto");
  const fim = rota[rota.length - 1];
  assert.equal(fim.x, 4);
  assert.equal(fim.y, 1);
  console.log("  [1/8] OK: Caminho em terreno aberto gerado com sucesso.");
}

// 2. PATHFINDER: Desvio de Parede de Obstáculos
{
  const grid = criarGridTeste(10);
  // Parede vertical de árvores em x = 3, de y = 0 até y = 7
  for (let y = 0; y <= 7; y++) {
    grid[3][y].objeto = "tree_pine";
  }

  PathfinderSystem.invalidarCache();
  // Indo de (1, 3) até (5, 3)
  const rota = PathfinderSystem.encontrarCaminho(1, 3, 5, 3, grid);
  assert(rota.length > 0, "Deveria encontrar caminho desviando da parede");

  // Nenhuma posição na rota deve ser uma árvore sólida
  for (const ponto of rota) {
    assert.notEqual(grid[ponto.x][ponto.y].objeto, "tree_pine", "Rota não pode atravessar árvore sólida");
  }

  const fim = rota[rota.length - 1];
  assert.equal(fim.x, 5);
  assert.equal(fim.y, 3);
  console.log("  [2/8] OK: Desvio cirúrgico de obstáculo sólido validado.");
}

// 3. PATHFINDER: Soberania das Estradas (Road Bias)
{
  const grid = criarGridTeste(10);
  // Cria uma estrada pavimentada (custo 1.0) em linha reta de y=1, x de 0 a 8
  for (let x = 0; x <= 8; x++) {
    grid[x][1].terreno = "cobblestone";
  }

  PathfinderSystem.invalidarCache();
  // Origem na estrada (0, 1), destino na estrada (8, 1)
  const rota = PathfinderSystem.encontrarCaminho(0, 1, 8, 1, grid);
  assert(rota.length > 0, "Deveria encontrar caminho via estrada");

  // Todos os nós intermediários devem estar na estrada (y = 1)
  for (const p of rota) {
    assert.equal(p.y, 1, "A* deve priorizar a estrada de custo menor");
    assert.equal(grid[p.x][p.y].terreno, "cobblestone");
  }
  console.log("  [3/8] OK: Soberania das Estradas consagrada (A* priorizou a via rápida).");
}

// 4. PATHFINDER: Alvo Ocupado (Colheita de Árvore / Construção Sólida)
{
  const grid = criarGridTeste(10);
  grid[6][6].objeto = "butcher_table"; // Estrutura sólida intransponível

  PathfinderSystem.invalidarCache();
  const rota = PathfinderSystem.encontrarCaminho(2, 2, 6, 6, grid);
  assert(rota.length > 0, "Deveria encontrar caminho até o perímetro do alvo");

  const destinoFinal = rota[rota.length - 1];
  // O destino alcançado não deve ser o próprio tile sólido da mesa, mas um adjacente
  assert.notEqual(grid[destinoFinal.x][destinoFinal.y].objeto, "butcher_table", "Deve parar no perímetro livre adjacente");
  const distAoAlvo = Math.abs(destinoFinal.x - 6) + Math.abs(destinoFinal.y - 6);
  assert.equal(distAoAlvo, 1, "Deve alcançar exatamente uma célula vizinha");
  console.log("  [4/8] OK: Aproximação de perímetro em alvos ocupados validada.");
}

// 5. VOID STORAGE: Operações de Fallback / Mock
{
  const metaMock = {
    tomoAtual: 2,
    estoque: { madeira: 80, carneOssos: 45, essencia: 10 },
    criaturas: [
      { id: 1, nome: "Servo Alpha", tier: 1, carga: 2, estado: "retornando", x: 10, y: 12 }
    ]
  };

  await VoidStorage.salvarMeta(metaMock);
  const carregado = await VoidStorage.carregarMeta();
  assert(carregado, "Deveria carregar meta persistido");
  assert.equal(carregado.tomoAtual, 2);
  assert.equal(carregado.estoque.madeira, 80);
  assert.equal(carregado.criaturas[0].carga, 2);
  console.log("  [5/8] OK: VoidStorage salvamento e reidratação de meta atômico aprovado.");
}

// 6. VOID STORAGE: Debounce e Persistência de Grade
{
  const gridMock = criarGridTeste(10);
  gridMock[4][4].terreno = "dirt";
  gridMock[4][4].objeto = "shack";

  // Chamada com debounce (não imediata)
  VoidStorage.salvarGrid(gridMock, false);
  // O cache em memória deve responder imediatamente
  const gridLidoMem = await VoidStorage.carregarGrid(10);
  assert(gridLidoMem, "Deveria ler matriz de grade da memória imediatamente");
  assert.equal(gridLidoMem[4][4].terreno, "dirt");
  assert.equal(gridLidoMem[4][4].objeto, "shack");

  // Forçar gravação imediata
  await VoidStorage.forcarSalvarGridImediato();
  const gridLidoFlush = await VoidStorage.carregarGrid(10);
  assert.equal(gridLidoFlush[4][4].objeto, "shack");
  console.log("  [6/8] OK: VoidStorage debounce e flush atômico de grade validados.");
}

// 7. PATHFINDER: Sincronização e Processamento de Ciclo
{
  const grid = criarGridTeste(10);
  PathfinderSystem.sincronizarGrade(grid);
  PathfinderSystem.processarCiclo(); // Execução sem exceções no loop 60 FPS
  console.log("  [7/8] OK: Sincronização de grade e processarCiclo() validados sem exceção.");
}

// 8. PATHFINDER: Telemetria Soberana
{
  const telemetria = PathfinderSystem.obterTelemetria();
  assert(telemetria, "Deveria retornar relatório de telemetria");
  assert(telemetria.motor, "Deveria identificar o motor de cálculo");
  assert(typeof telemetria.totalCalculos === "number");
  assert(typeof telemetria.itensEmCache === "number");
  console.log(`  [8/8] OK: Telemetria ativa (Motor: ${telemetria.motor}, Cálculos: ${telemetria.totalCalculos}, Cache: ${telemetria.itensEmCache}).`);
}

console.log("\nTODOS OS TESTES DE PERSISTÊNCIA E NAVEGAÇÃO PASSARAM COM SUCESSO! 🩸✨\n");
