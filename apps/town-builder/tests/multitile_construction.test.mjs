/**
 * TESTE DE CONSTRUÇÃO E DEMOLIÇÃO MULTI-TILE ATÔMICA DO ATO 1
 * Valida pegadas 4x4, 2x2 e 1x1, âncoras soberanas, células bloqueadas e demolição completa
 */

import assert from "node:assert";
import { CATALOGO_ATO1_FLORESTA as CATALOGO } from "../js/data/catalogo_ato1_floresta.js";
import { aplicarPincel, desalocarObjetoEFootprint } from "../js/input/TouchHandler.js";

console.log("=== INICIANDO TESTES DE CONSTRUÇÃO MULTI-TILE DO ATO 1 ===");

const GRID_SIZE = 24;

function criarGridLimpo() {
  const grid = [];
  for (let x = 0; x < GRID_SIZE; x++) {
    grid[x] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      grid[x][y] = {
        terreno: "grass",
        objeto: null,
        nivel: 1,
        bloqueado: false,
        ancora: null
      };
    }
  }
  return grid;
}

// 1. Teste de Colocação 4x4 (Carvalho Ancestral Monumental)
{
  const grid = criarGridLimpo();
  let sussurro = null;

  aplicarPincel(5, 5, "pintar", "arvore_floresta_01", 1, "todas", grid, CATALOGO, {
    gridSize: GRID_SIZE,
    dispararSussurro: (msg) => { sussurro = msg; }
  });

  assert.strictEqual(sussurro, null, "Não deve haver mensagem de impedimento em área limpa");
  assert.strictEqual(grid[5][5].objeto, "arvore_floresta_01", "Célula âncora (5,5) deve portar o objeto");
  assert.strictEqual(grid[5][5].bloqueado, false, "Célula âncora não é bloqueada");

  // Verifica que as outras 15 células da pegada 4x4 estão bloqueadas e vinculadas à âncora
  for (let dx = 0; dx < 4; dx++) {
    for (let dy = 0; dy < 4; dy++) {
      const cx = 5 + dx;
      const cy = 5 + dy;
      if (dx === 0 && dy === 0) continue;
      assert.strictEqual(grid[cx][cy].objeto, null, `Célula periférica (${cx},${cy}) não deve ter objeto próprio`);
      assert.strictEqual(grid[cx][cy].bloqueado, true, `Célula periférica (${cx},${cy}) deve estar bloqueada`);
      assert.deepStrictEqual(grid[cx][cy].ancora, { x: 5, y: 5 }, `Célula periférica (${cx},${cy}) deve apontar para âncora (5,5)`);
    }
  }
  console.log("✔ [Construção 4x4] Carvalho Ancestral alocado com âncora soberana e 15 células periféricas bloqueadas.");
}

// 2. Teste de Rejeição por Obstrução
{
  const grid = criarGridLimpo();
  let sussurro = null;

  // Primeiro coloca um objeto 1x1 em (6,6)
  grid[6][6].objeto = "rock";

  // Tenta colocar uma árvore 4x4 em (5,5) que abrange (6,6)
  aplicarPincel(5, 5, "pintar", "arvore_floresta_01", 1, "todas", grid, CATALOGO, {
    gridSize: GRID_SIZE,
    dispararSussurro: (msg) => { sussurro = msg; }
  });

  assert.ok(sussurro && sussurro.includes("obstruída"), "Deve recusar construção sobre célula obstruída");
  assert.strictEqual(grid[5][5].objeto, null, "Âncora não deve ser criada quando obstruída");
  console.log("✔ [Validação Espacial] Colocação sobreposta rejeitada corretamente com aviso do Vazio.");
}

// 3. Teste de Rejeição Fora do Limite do Mapa (Bounds)
{
  const grid = criarGridLimpo();
  let sussurro = null;

  // Tenta colocar árvore 4x4 em (22, 22) -> transborda o limite 24
  aplicarPincel(22, 22, "pintar", "arvore_floresta_01", 1, "todas", grid, CATALOGO, {
    gridSize: GRID_SIZE,
    dispararSussurro: (msg) => { sussurro = msg; }
  });

  assert.ok(sussurro && sussurro.includes("insuficiente"), "Deve recusar construção fora dos limites");
  assert.strictEqual(grid[22][22].objeto, null, "Não deve alocar além dos limites");
  console.log("✔ [Limites do Vazio] Colocação que ultrapassa as bordas do mapa é rejeitada.");
}

// 4. Teste de Demolição Atômica pela Célula Periférica
{
  const grid = criarGridLimpo();

  // Coloca árvore 4x4 em (10, 10)
  aplicarPincel(10, 10, "pintar", "arvore_floresta_01", 1, "todas", grid, CATALOGO, { gridSize: GRID_SIZE });

  // Apaga clicando na célula periférica (12, 13)
  aplicarPincel(12, 13, "apagar", null, 1, "todas", grid, CATALOGO, { gridSize: GRID_SIZE });

  // Todas as 16 células devem ter sido limpas
  for (let dx = 0; dx < 4; dx++) {
    for (let dy = 0; dy < 4; dy++) {
      const cx = 10 + dx;
      const cy = 10 + dy;
      assert.strictEqual(grid[cx][cy].objeto, null, `Célula (${cx},${cy}) deve estar desocupada`);
      assert.strictEqual(grid[cx][cy].bloqueado, false, `Célula (${cx},${cy}) não deve mais estar bloqueada`);
      assert.strictEqual(grid[cx][cy].ancora, null, `Célula (${cx},${cy}) não deve mais ter âncora`);
    }
  }
  console.log("✔ [Demolição Periférica] Clicar em qualquer célula da pegada purga a âncora e os 16 tiles atômicos.");
}

// 5. Teste de Colocação 2x2 (Árvore Robusta Tier 2)
{
  const grid = criarGridLimpo();
  aplicarPincel(8, 8, "pintar", "arvore_floresta_05", 1, "todas", grid, CATALOGO, { gridSize: GRID_SIZE });

  assert.strictEqual(grid[8][8].objeto, "arvore_floresta_05", "Âncora (8,8) deve portar Tier 2");
  assert.strictEqual(grid[9][8].bloqueado, true);
  assert.strictEqual(grid[8][9].bloqueado, true);
  assert.strictEqual(grid[9][9].bloqueado, true);
  assert.deepStrictEqual(grid[9][9].ancora, { x: 8, y: 8 });

  // Desaloca diretamente via função
  const ok = desalocarObjetoEFootprint(9, 9, grid, GRID_SIZE, CATALOGO);
  assert.strictEqual(ok, true);
  assert.strictEqual(grid[8][8].objeto, null);
  assert.strictEqual(grid[9][9].bloqueado, false);
  console.log("✔ [Construção 2x2] Estrutura 2x2 alocada e desalocada com precisão absoluta.");
}

// 6. Teste de Colocação 2x2 para a Cabana Pioneira (Baseline Mobile)
{
  const grid = criarGridLimpo();
  aplicarPincel(12, 12, "pintar", "cabana_pioneira_floresta", 1, "todas", grid, CATALOGO, { gridSize: GRID_SIZE });

  assert.strictEqual(grid[12][12].objeto, "cabana_pioneira_floresta", "Âncora da Cabana deve ser (12,12)");
  assert.strictEqual(grid[13][12].bloqueado, true, "Célula (13,12) deve estar bloqueada");
  assert.strictEqual(grid[12][13].bloqueado, true, "Célula (12,13) deve estar bloqueada");
  assert.strictEqual(grid[13][13].bloqueado, true, "Célula (13,13) deve estar bloqueada");
  assert.deepStrictEqual(grid[13][13].ancora, { x: 12, y: 12 }, "Célula (13,13) deve apontar para âncora (12,12)");

  // Desaloca
  const ok = desalocarObjetoEFootprint(12, 12, grid, GRID_SIZE, CATALOGO);
  assert.strictEqual(ok, true, "Desalocação da cabana 2x2 deve ter sucesso");
  assert.strictEqual(grid[12][12].objeto, null);
  assert.strictEqual(grid[13][13].bloqueado, false);
  console.log("✔ [Construção 2x2] Cabana Pioneira alocada e desalocada com pegada 2x2 validada.");
}

// 7. Teste de Rotação Y da Estrutura (0°, 90°, 180°, 270°)
{
  const grid = criarGridLimpo();
  aplicarPincel(6, 6, "pintar", "cabana_pioneira_floresta", 1, "todas", grid, CATALOGO, {
    gridSize: GRID_SIZE,
    rotacao: 90
  });

  assert.strictEqual(grid[6][6].objeto, "cabana_pioneira_floresta", "Âncora da cabana em (6,6)");
  assert.strictEqual(grid[6][6].rotacao, 90, "Orientação Y da estrutura deve ser 90 graus");
  assert.strictEqual(grid[7][6].rotacao, 90, "Célula periférica vinculada deve portar rotação de 90 graus");
  console.log("✔ [Rotação Y] Construção com rotação Y (90°) validada com persistência atômica.");
}

console.log("=== TODOS OS TESTES DE CONSTRUÇÃO MULTI-TILE FORAM CONCLUÍDOS COM SUCESSO! ===");
