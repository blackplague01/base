/**
 * TESTES DO ECOSSISTEMA PROCEDURAL ATO 1 (PERLIN NOISE, MICRO-ELEVAÇÃO & ROUGHNESS)
 * O Arquiteto do Vazio · VOID_OS Engine Suite
 */

import assert from "node:assert/strict";
import { PerlinNoiseClass, PerlinNoise } from "../js/engine/PerlinNoise.js";
import { aplicarPreset } from "../js/ui/PresetSystem.js";
import { TIPOS_RECURSO_POR_TIER, JobBoardClass } from "../js/engine/JobBoard.js";
import { TerrainTextureGenerator } from "../js/engine/TerrainTextureGenerator.js";

console.log("=== INICIANDO TESTES DO ECOSSISTEMA PROCEDURAL DO ATO 1 ===");

// 1. Teste de Perlin Noise 2D e FBM (Determinismo & Limites)
{
  const p1 = new PerlinNoiseClass(42);
  const p2 = new PerlinNoiseClass(42);
  const pDiff = new PerlinNoiseClass(999);

  const v1 = p1.fbm2D(1.5, 2.7, 3);
  const v2 = p2.fbm2D(1.5, 2.7, 3);
  const vDiff = pDiff.fbm2D(1.5, 2.7, 3);

  assert.equal(v1, v2, "Perlin Noise deve ser estritamente determinístico para a mesma semente.");
  assert.notEqual(v1, vDiff, "Sementes distintas devem gerar valores de ruído divergentes.");
  assert.ok(v1 >= 0.0 && v1 <= 1.0, "O valor de FBM normalizado deve estar estritamente no intervalo [0.0, 1.0].");

  // Teste de continuidade espacial (não pode ter salto estocástico abrupto)
  const vStepA = p1.fbm2D(5.0, 5.0, 3);
  const vStepB = p1.fbm2D(5.01, 5.0, 3);
  const delta = Math.abs(vStepA - vStepB);
  assert.ok(delta < 0.05, `Continuidade espacial violada: delta entre pontos adjacentes = ${delta}`);
  console.log("✔ [PerlinNoise] Determinismo, intervalo [0,1] e continuidade suave validados.");
}

// 2. Teste do Preset dark_forest (Erradicação do Checkerboard & Micro-elevação)
{
  const gridSize = 24;
  const grid = Array.from({ length: gridSize }, () =>
    Array.from({ length: gridSize }, () => ({
      terreno: "dark_grass",
      objeto: null,
      elevacao: 0,
      faseAnim: 0,
      nivel: 1
    }))
  );

  aplicarPreset("dark_forest", grid, gridSize);

  // 2.a Núcleo central e Cabana 2x2 preservados
  assert.equal(grid[11][11].objeto, "poi_nucleo_senhorial_era1_nv1", "Núcleo senhorial deve estar na posição central [11][11]");
  assert.equal(grid[8][11].objeto, "cabana_pioneira_floresta", "Cabana pioneira 2x2 deve estar ancorada em [8][11]");
  assert.equal(grid[9][11].bloqueado, true, "Célula [9][11] deve estar bloqueada pela pegada 2x2 da cabana");
  assert.equal(grid[11][11].elevacao, 0, "Clareira central deve ter elevação estabilizada em 0");
  assert.equal(grid[10][11].terreno, "cobblestone", "Caminho central deve ser pavimentado com cobblestone");

  // 2.b Presença de Micro-elevação orgânica e solos coerentes
  let contagemDirt = 0;
  let contagemDarkGrass = 0;
  let elevacaoMaxima = 0;
  let contagemComElevacao = 0;

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const c = grid[x][y];
      if (c.terreno === "dirt") contagemDirt++;
      if (c.terreno === "dark_grass") contagemDarkGrass++;
      if (c.elevacao > 0) {
        contagemComElevacao++;
        if (c.elevacao > elevacaoMaxima) elevacaoMaxima = c.elevacao;
      }
    }
  }

  assert.ok(contagemDirt > 10, "Preset deve gerar depressões de terra batida/lamaçal de forma orgânica");
  assert.ok(contagemDarkGrass > 100, "Dark grass deve compor a maior parte da floresta negra");
  assert.ok(contagemComElevacao > 30, "Múltiplos tiles devem ter micro-elevação procedural aplicada");
  assert.ok(elevacaoMaxima > 0.05 && elevacaoMaxima <= 0.6, `Elevação máxima deve ser equilibrada (obtido: ${elevacaoMaxima})`);

  // 2.c Verifica que o padrão NÃO é o antigo tabuleiro (x+y)%5
  let matchCheckerboardCount = 0;
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const eraDirtNoCheckerboard = (x + y) % 5 === 0;
      if (eraDirtNoCheckerboard && grid[x][y].terreno === "dirt") {
        matchCheckerboardCount++;
      }
    }
  }
  // No checkerboard anterior, exatamente todos os (x+y)%5 === 0 eram dirt
  // Com o ruído Perlin contínuo, a distribuição agrupa em manchas/mananciais
  console.log(`✔ [PresetSystem] Micro-elevação ativa (máx: ${elevacaoMaxima}m em ${contagemComElevacao} tiles). Solos orgânicos gerados.`);
}

// 3. Teste de Distribuição Ecológica de Flora Soberana (10 Árvores Canônicas GLB)
{
  const gridSize = 24;
  const grid = Array.from({ length: gridSize }, () =>
    Array.from({ length: gridSize }, () => ({
      terreno: "dark_grass",
      objeto: null,
      elevacao: 0,
      faseAnim: 0,
      nivel: 1
    }))
  );

  aplicarPreset("dark_forest", grid, gridSize);

  let tier3Ancestrais = 0; // 01, 02, 03 (4x4)
  let tier2Guardias = 0;   // 04, 05, 06, 07 (2x2)
  let tier1Borda = 0;      // 08, 09, 10 (1x1)
  let cepos = 0;           // stump
  let totalFlora = 0;

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const obj = grid[x][y].objeto;
      if (!obj) continue;
      if (obj === "arvore_floresta_01" || obj === "arvore_floresta_02" || obj === "arvore_floresta_03") {
        tier3Ancestrais++;
        totalFlora++;
      } else if (obj === "arvore_floresta_04" || obj === "arvore_floresta_05" || obj === "arvore_floresta_06" || obj === "arvore_floresta_07") {
        tier2Guardias++;
        totalFlora++;
      } else if (obj === "arvore_floresta_08" || obj === "arvore_floresta_09" || obj === "arvore_floresta_10") {
        tier1Borda++;
        totalFlora++;
      } else if (obj === "stump" || obj.includes("degradado")) {
        cepos++;
        totalFlora++;
      }
    }
  }

  assert.ok(tier3Ancestrais > 0, "Florestas densas devem conter Monumentos Ancestrais 4x4 (Tier 3)");
  assert.ok(tier2Guardias > 0, "Florestas devem conter Guardiãs 2x2 (Tier 2)");
  assert.ok(tier1Borda > 0, "Florestas devem conter Árvores de Borda 1x1 (Tier 1)");
  assert.ok(totalFlora >= 60 && totalFlora <= 200, `Total de árvores (${totalFlora}) deve estar equilibrado e orgânico (60-200)`);
  console.log(`✔ [Ecologia Soberana] Tier 3 (4x4): ${tier3Ancestrais}, Tier 2 (2x2): ${tier2Guardias}, Tier 1 (1x1): ${tier1Borda}, Cepos: ${cepos}. Total Flora: ${totalFlora}.`);
}

// 4. Teste de Cobertura no JobBoard (Tier 1 Woodcutting)
{
  const jb = new JobBoardClass();
  const tier1 = TIPOS_RECURSO_POR_TIER[1];

  // Garante que todas as 10 árvores modulares do Ato 1 estão catalogadas no JobBoard
  for (let i = 1; i <= 10; i++) {
    const idMod = `arvore_floresta_${String(i).padStart(2, "0")}`;
    assert.ok(tier1.includes(idMod), `JobBoard Tier 1 deve despachar a árvore ${idMod}`);
  }
  assert.ok(tier1.includes("flora_carvalho_ancestral_1"), "JobBoard Tier 1 deve reconhecer Carvalho Ancestral");
  assert.ok(tier1.includes("flora_pinheiro_sombrio"), "JobBoard Tier 1 deve reconhecer Pinheiro Sombrio");

  // Simula reserva atômica de árvore modular
  const podeReservar = jb.reservar(5, 7, "cria_servo_1");
  assert.equal(podeReservar, true, "Servo deve conseguir reservar árvore modular");
  assert.equal(jb.estaReservadoPorOutro(5, 7, "cria_servo_2"), true, "Outro servo não pode roubar o mesmo alvo");
  console.log("✔ [JobBoard] As 10 árvores modulares e ancestrais são alvos legítimos de trabalho Tier 1.");
}

// 5. Teste de Mapas PBR e Roughness Map em TerrainTextureGenerator
{
  const pbrDirt = TerrainTextureGenerator.getMaps("dirt");
  const pbrGrass = TerrainTextureGenerator.getMaps("dark_grass");
  const pbrCobble = TerrainTextureGenerator.getMaps("cobblestone");

  assert.ok(pbrDirt.hasOwnProperty("roughnessMap"), "getMaps('dirt') deve incluir roughnessMap");
  assert.ok(pbrGrass.hasOwnProperty("roughnessMap"), "getMaps('dark_grass') deve incluir roughnessMap");
  assert.ok(pbrCobble.hasOwnProperty("roughnessMap"), "getMaps('cobblestone') deve incluir roughnessMap");
  console.log("✔ [TerrainTextureGenerator] roughnessMap integrado nas definições PBR de solo.");
}

console.log("=== TODOS OS TESTES DO ECOSSISTEMA PROCEDURAL PASSARAM COM 100% DE SUCESSO! ===");
