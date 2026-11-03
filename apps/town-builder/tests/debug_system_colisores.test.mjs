/**
 * Testes Unitários de Colisão e Métricas de Debug (VOID_OS)
 * Valida a matriz de caminhabilidade física, detecção de colisores e isolamento de estado.
 */

import assert from "node:assert/strict";
import { ehCelulaCaminhavel, ehViaPreferencial, GRID_SIZE } from "../js/engine/WorldSystem.js";
import { CATALOGO } from "../js/data/DB_Catalogo.js";

console.log("=== INICIANDO SUÍTE DE TESTES: COLISÕES E TELEMETRIA DEBUG ===");

// 1. Cria grade de teste 24x24
const mockGrid = [];
for (let x = 0; x < GRID_SIZE; x++) {
  mockGrid[x] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    mockGrid[x][y] = { terreno: "dark_grass", objeto: null, elevacao: 0, nivel: 1 };
  }
}

// 2. Teste de Célula Vazia e Caminhabilidade
assert.equal(ehCelulaCaminhavel(5, 5, mockGrid), true, "Célula vazia de grama deve ser caminhável");
assert.equal(ehViaPreferencial(5, 5, mockGrid), false, "Grama comum não é via preferencial");

// 3. Teste de Colisor Sólido (Edifício / Infra / Flora)
mockGrid[5][5].objeto = "shack";
assert.equal(ehCelulaCaminhavel(5, 5, mockGrid), false, "Cela Santuário (shack) deve bloquear passagem física");

mockGrid[6][6].objeto = "tree_pine";
assert.equal(ehCelulaCaminhavel(6, 6, mockGrid), false, "Pinheiro Estígio (tree_pine) deve ser obstáculo físico colidível");

// 4. Teste de Exceções Caminháveis (Pontes, Portais e Flores)
mockGrid[7][7].objeto = "wood_bridge";
assert.equal(ehCelulaCaminhavel(7, 7, mockGrid), true, "Ponte de Madeira (wood_bridge) deve ser transponível");
assert.equal(ehViaPreferencial(7, 7, mockGrid), true, "Ponte de Madeira é classificada como via rápida/preferencial");

mockGrid[8][8].objeto = "gate";
assert.equal(ehCelulaCaminhavel(8, 8, mockGrid), true, "Portal Gótico (gate) permite travessia");

mockGrid[9][9].objeto = "flowers";
assert.equal(ehCelulaCaminhavel(9, 9, mockGrid), true, "Flores e líquen não bloqueiam movimento");

// 5. Teste de Bioma Aquático / Abismo
mockGrid[10][10].terreno = "water_deep";
assert.equal(ehCelulaCaminhavel(10, 10, mockGrid), false, "Água profunda (water_deep) sem ponte deve ser intransponível");

// 6. Teste de Ponte sobre a Água
mockGrid[10][10].objeto = "wood_bridge";
assert.equal(ehCelulaCaminhavel(10, 10, mockGrid), true, "Ponte sobre a água restaura caminhabilidade");

// 7. Teste de Contagem Global de Métricas de Debug
let totalBloqueados = 0;
let totalLivres = 0;
let totalVias = 0;

for (let x = 0; x < GRID_SIZE; x++) {
  for (let y = 0; y < GRID_SIZE; y++) {
    if (!ehCelulaCaminhavel(x, y, mockGrid)) totalBloqueados++;
    else totalLivres++;
    if (ehViaPreferencial(x, y, mockGrid)) totalVias++;
  }
}

assert.equal(totalBloqueados, 2, "Devem existir exatamente 2 células bloqueadas (shack, tree_pine)");
assert.equal(totalLivres, GRID_SIZE * GRID_SIZE - 2, "As demais células devem estar livres");
assert.equal(totalVias, 3, "Devem existir 3 vias registradas (pontes em 7,7 e 10,10, e portal em 8,8)");

// 8. Teste de Propriedades do Catálogo FBX para Inspeção de Luz
assert.ok(CATALOGO["lantern"] && CATALOGO["lantern"].luz, "Poste com Fogo (lantern) deve emitir luz no catálogo");
assert.equal(CATALOGO["lantern"].fbx, "prop_monolito_rocha_negra.fbx", "Luminária deve mapear para malha FBX");
assert.ok(CATALOGO["poi_nucleo_senhorial_era1_nv1"] && CATALOGO["poi_nucleo_senhorial_era1_nv1"].luz, "Núcleo Pioneiro deve possuir luz senhorial");

console.log("PASS: Todos os 8 testes de colisão física, rotas e inspeção foram aprovados com louvor.");
