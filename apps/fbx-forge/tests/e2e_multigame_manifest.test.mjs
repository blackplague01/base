import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProceduralActGenerator } from '../js/engine/ProceduralActGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('\n==================================================================');
console.log('🌑 PROVA E2E: GOVERNANÇA MULTI-JOGO & FICHA CANÔNICA DE BONES');
console.log('==================================================================\n');

// 1. Validar integridade física do manifesto em disco
const manifestPath = path.resolve(__dirname, '../data/manifesto_necro_void.json');
assert.ok(fs.existsSync(manifestPath), 'manifesto_necro_void.json deve existir fisicamente');

const raw = fs.readFileSync(manifestPath, 'utf8');
const manifest = JSON.parse(raw);

console.log('→ [Fase 1] Verificando integridade da raiz e namespace de jogos...');
assert.equal(manifest.versao, '3.0.0-multigame', 'Versão do manifesto deve ser 3.0.0-multigame');
assert.ok(manifest.jogos, 'Manifesto deve conter a chave "jogos"');
assert.ok(manifest.jogos.necro, 'Manifesto deve conter a instância do jogo "necro"');
assert.ok(manifest.jogos.dungeon, 'Manifesto deve conter a instância do jogo "dungeon"');

console.log('  ✓ Jogos detectados no manifesto: ' + Object.keys(manifest.jogos).join(', '));

// 2. Validar instância "necro" (Tycoon / Domínios do Vazio)
console.log('\n→ [Fase 2] Validando instância "necro" (Atos e Regência)...');
const necro = manifest.jogos.necro;
assert.ok(necro.biomas_e_atos.ato_1, 'necro deve conter ato_1 (Floresta Negra)');
assert.ok(necro.biomas_e_atos.ato_2, 'necro deve conter ato_2 (Distrito do Talho)');
assert.ok(necro.triade_criaturas_soberanas.length >= 2, 'necro deve conter as criaturas soberanas');
console.log('  ✓ Instância "necro" validada: Ato 1 (23 slots) e Ato 2 preservados.');

// 3. Validar instância "dungeon" e a Ficha Canônica dos Bones
console.log('\n→ [Fase 3] Validando instância "dungeon" e anatomia dos 16 Bones do Ato II...');
const dungeon = manifest.jogos.dungeon;
assert.equal(dungeon.paradigma.genero, 'Dungeon Crawler & Map Builder Isométrico 2:1');
assert.ok(dungeon.biomas_e_atos.ato_2_talho_interiores, 'dungeon deve conter o bioma ato_2_talho_interiores');

const subpacksDungeon = dungeon.biomas_e_atos.ato_2_talho_interiores.subpacks;
assert.ok(subpacksDungeon, 'dungeon deve conter subpacks');

let totalBonesDungeon = 0;
let cantosEncontrados = 0;
let paredesRetas = 0;

for (const [subpack, items] of Object.entries(subpacksDungeon)) {
  for (const item of items) {
    totalBonesDungeon++;
    assert.ok(item.bone, `Item ${item.id} deve conter a ficha canônica "bone"`);
    assert.ok(item.bone.footprint, `Bone ${item.id} deve ter footprint`);
    assert.ok(Array.isArray(item.bone.colisor_grid), `Bone ${item.id} deve ter colisor_grid`);
    assert.equal(item.bone.ancoragem_y, 0.0, `Bone ${item.id} deve ter ancoragem_y === 0.0`);
    assert.ok(item.bone.papel_ontologico, `Bone ${item.id} deve ter papel_ontologico`);

    if (item.bone.is_corner) {
      cantosEncontrados++;
      assert.equal(item.bone.rotacao_padrao, 90, 'Canto deve ter rotação padrão de 90°');
      assert.equal(item.bone.offset_coplanar, 7.625, 'Canto deve registrar offset coplanar 7.625');
    }
    if (item.id === 'talho_int_parede_reta_1x1') {
      paredesRetas++;
      assert.ok(item.bone.sockets, 'Parede reta deve ter sockets de conexão');
      assert.equal(item.bone.sockets.norte, 'wall_joint');
      assert.equal(item.bone.sockets.sul, 'wall_joint');
    }
  }
}

assert.equal(totalBonesDungeon, 16, 'Dungeon deve catalogar exatamente os 16 assets canônicos do Ato II');
assert.equal(cantosEncontrados, 1, 'Deve registrar o canto 90° com offset coplanar');
assert.equal(paredesRetas, 1, 'Deve registrar a parede reta com sockets de encaixe');
console.log(`  ✓ 16/16 Bones do jogo "dungeon" catalogados com ficha canônica, sockets e Y_min=0.`);

// 4. Testar AssetCatalog e seleção de jogos
console.log('\n→ [Fase 4] Testando AssetCatalog e alternância de jogo em memória...');
const { AssetCatalog } = await import('../js/core/AssetCatalog.js');
const catalog = new AssetCatalog();
await catalog.loadVoidDomainPreset();

assert.equal(catalog.currentGame, 'necro', 'Catálogo deve iniciar com jogo "necro"');
const gamesList = catalog.listGames();
assert.ok(gamesList.includes('necro') && gamesList.includes('dungeon'), 'listGames() deve retornar necro e dungeon');

// Alterna para o jogo dungeon
catalog.selectGame('dungeon');
assert.equal(catalog.currentGame, 'dungeon', 'Catálogo deve transitar para "dungeon"');
assert.ok(catalog.items.length >= 16, 'Catálogo do projeto "dungeon" deve conter os 16 bones de masmorra + criatura do estrato');
console.log(`  ✓ AssetCatalog transitou com sucesso para o jogo "dungeon" (${catalog.items.length} bones isolados).`);

// 5. Testar ProjectGovernanceManager (estilo project.godot)
console.log('\n→ [Fase 5] Testando ProjectGovernanceManager (Governança Estilo project.godot)...');
const { ProjectGovernanceManager } = await import('../js/core/ProjectGovernance.js');
const gov = new ProjectGovernanceManager();
gov.syncFromManifest(manifest);

const descDungeon = gov.selectProject('dungeon');
assert.equal(descDungeon.engine_governance.tipo_divisao, 'estratos', 'Dungeon deve usar divisão por estratos');
assert.equal(descDungeon.engine_governance.cena_principal, 'estrato_1_cripta', 'Cena principal de Dungeon deve ser estrato_1_cripta');
const activeScene = gov.getActiveSceneDescriptor();
assert.equal(activeScene.cena_godot, 'res://scenes/strata_01_crypt.tscn');
const layerInfo = gov.resolveCollisionLayer(catalog.items[0]);
assert.ok(layerInfo.layerId >= 1 && layerInfo.layerId <= 5, 'Deve resolver Collision Layer Godot válida');
console.log(`  ✓ ProjectGovernance validado: Main Scene = ${activeScene.id} (${activeScene.cena_godot}) | Layer = [${layerInfo.layerId}] ${layerInfo.layerName}`);

// 6. Testar MapSerializer (Persistência de Mapa Editável & Exportação Godot .tscn)
console.log('\n→ [Fase 6] Testando MapSerializer (Mapa Persistente & Exportação Godot 4.3+ .tscn)...');
const { MapSerializer } = await import('../js/core/MapSerializer.js');
const loadedMap = await MapSerializer.loadSavedMap('dungeon', 'estrato_1_cripta', activeScene.arquivo_mapa);
assert.ok(loadedMap && loadedMap.data, 'Deve carregar o mapa persistente strata_01_crypt.json do disco');
assert.ok(loadedMap.data.nodeCount >= 16, 'O mapa persistente do Estrato I deve conter a câmara gótica completa (>= 16 nós)');
assert.ok(Array.isArray(loadedMap.data.terrainGrid), 'O mapa persistente do Estrato I deve conter terrainGrid com recorte de bordas void');

const tscnOutput = MapSerializer.exportToGodotTscn(loadedMap.data);
assert.ok(tscnOutput.includes('[gd_scene load_steps='), 'Saída deve conter cabeçalho válido de PackedScene Godot 4');
assert.ok(tscnOutput.includes('[node name="DUNGEON_ESTRATO_1_CRIPTA" type="Node3D"]'), 'Saída deve conter nó raiz Node3D');
assert.ok(tscnOutput.includes('Transform3D('), 'Saída deve conter matrizes Transform3D dos bones');
console.log(`  ✓ MapSerializer (Dungeon) validado: ${loadedMap.data.nodeCount} nós carregados de '${activeScene.arquivo_mapa}' e compilados para .tscn (${tscnOutput.split('\n').length} linhas).`);

// 7. Testar Mapa Persistente do Ato I de Necro / Tower Void (act_01_floresta.json)
const descNecro = gov.selectProject('necro');
const necroScene = gov.getActiveSceneDescriptor();
const loadedNecroMap = await MapSerializer.loadSavedMap('necro', 'ato_1_floresta', necroScene.arquivo_mapa);
assert.ok(loadedNecroMap && loadedNecroMap.data, 'Deve carregar o mapa persistente act_01_floresta.json do Ato I de Necro');
assert.ok(loadedNecroMap.data.nodeCount > 50, 'Mapa do Ato I deve conter a clareira senhorial e as árvores da Floresta Negra');
const necroTscn = MapSerializer.exportToGodotTscn(loadedNecroMap.data);
assert.ok(necroTscn.includes('[node name="NECRO_ATO_1_FLORESTA" type="Node3D"]'), 'Saída .tscn de Necro deve conter nó raiz NECRO_ATO_1_FLORESTA');
console.log(`  ✓ MapSerializer (Necro Ato I) validado: ${loadedNecroMap.data.nodeCount} bones da Floresta Negra carregados de '${necroScene.arquivo_mapa}' e compilados para .tscn.`);

// 8. Testar Comutação para Ato II de Necro (act_02_talho.json) e Classificação de Terrenos e Paredes
const necroScene2 = gov.selectScene('ato_2_talho');
assert.equal(necroScene2.id, 'ato_2_talho', 'Deve comutar para ato_2_talho em Necro');
const loadedNecroAct2 = await MapSerializer.loadSavedMap('necro', 'ato_2_talho', necroScene2.arquivo_mapa);
assert.ok(loadedNecroAct2 && loadedNecroAct2.data, 'Deve carregar o mapa persistente act_02_talho.json do Ato II de Necro');
assert.ok(loadedNecroAct2.data.nodeCount >= 30, 'Mapa do Ato II deve conter a Cripta/Distrito do Talho completa');
const necroAct2Tscn = MapSerializer.exportToGodotTscn(loadedNecroAct2.data);
assert.ok(necroAct2Tscn.includes('[node name="NECRO_ATO_2_TALHO" type="Node3D"]'), 'Saída .tscn do Ato II deve conter nó raiz NECRO_ATO_2_TALHO');
console.log(`  ✓ MapSerializer (Necro Ato II) validado: ${loadedNecroAct2.data.nodeCount} bones do Distrito do Talho carregados de '${necroScene2.arquivo_mapa}' e compilados para .tscn.`);

catalog.selectGame('necro');
const terrenoItem = catalog.items.find(i => i.modelId === 'terreno_dark_grass');
const pisoDungeonItem = catalog.items.find(i => i.modelId === 'talho_int_piso_pedra_1x1');
const paredeDungeonItem = catalog.items.find(i => i.modelId === 'talho_int_parede_reta_1x1');
assert.ok(terrenoItem && terrenoItem.ordem === 'terrenos', 'Tile terreno_dark_grass deve estar listado na ordem terrenos');
assert.ok(pisoDungeonItem && pisoDungeonItem.ordem === 'terrenos', 'Piso talho_int_piso_pedra_1x1 deve estar listado na ordem terrenos');
assert.ok(paredeDungeonItem && paredeDungeonItem.ordem === 'infra', 'Parede talho_int_parede_reta_1x1 deve estar listada na ordem infra');
console.log('  ✓ Terrenos e paredes de masmorra devidamente classificados na Árvore de Assets (terrenos & infra).');

// 7. Validação do Plugin ProceduralActGenerator (Perlin Seed & Bordas de Ato/Masmorra)
console.log('\n→ [Fase 7] Testando Plugin ProceduralActGenerator (Seed & Bordas de Ato)...');
const genDungeon = ProceduralActGenerator.generateMapData({
  seed: 777666,
  archetypeId: 'dungeon_crypt',
  borderMode: 'clausura_dungeon',
  density: 'balanced',
  catalog
});
assert.ok(genDungeon.nodes.length >= 60, 'Masmorra gerada deve conter paredes perimetrais, cantos, portais e mobiliário');
assert.strictEqual(genDungeon.terrainGrid[0][0].terreno, 'void', 'Exterior da câmara deve ser recortado como void na borda clausura_dungeon');
assert.strictEqual(genDungeon.terrainGrid[10][10].terreno, 'butcher_stone', 'Interior da câmara deve ter piso butcher_stone');

const wallPieceIds = new Set([
  'talho_int_parede_reta_1x1',
  'talho_int_parede_ruina_vazio_1x1',
  'talho_int_portal_arqueado_1x1',
  'talho_int_portas_duplas_madeira_ferro',
  'talho_int_parede_canto_1x1'
]);
const wallGrid = new Map();
for (const n of genDungeon.nodes) {
  if (wallPieceIds.has(n.modelId)) wallGrid.set(`${n.gridCoords.col},${n.gridCoords.row}`, n);
}
let horizWalls = 0, vertWalls = 0, lCorners = 0;
for (const [, n] of wallGrid.entries()) {
  const { col: x, row: y } = n.gridCoords;
  const deg = ((Math.round((n.transform.rotation[1] * 180) / Math.PI) % 360) + 360) % 360;
  const wW = wallGrid.has(`${x - 1},${y}`);
  const wE = wallGrid.has(`${x + 1},${y}`);
  const wN = wallGrid.has(`${x},${y - 1}`);
  const wS = wallGrid.has(`${x},${y + 1}`);
  if (wW && wE && !wN && !wS) {
    horizWalls++;
    assert.ok(deg === 90 || deg === 270, `Parede horizontal em (${x},${y}) deve ter rotação 90° ou 270°, mas recebeu ${deg}°`);
  } else if (wN && wS && !wW && !wE) {
    vertWalls++;
    assert.ok(deg === 0 || deg === 180, `Parede vertical em (${x},${y}) deve ter rotação 0° ou 180°, mas recebeu ${deg}°`);
  } else if (n.modelId === 'talho_int_parede_canto_1x1') {
    lCorners++;
    if (wE && wS) assert.strictEqual(deg, 90, `Quina NW (${x},${y}) deve ser 90°`);
    if (wW && wS) assert.strictEqual(deg, 0, `Quina NE (${x},${y}) deve ser 0°`);
    if (wW && wN) assert.strictEqual(deg, 270, `Quina SE (${x},${y}) deve ser 270°`);
    if (wE && wN) assert.strictEqual(deg, 180, `Quina SW (${x},${y}) deve ser 180°`);
  }
}
assert.strictEqual(lCorners, 8, 'Catedral + Átrio em L deve conter exatamente 8 quinas em L (6 convexas + 2 côncavas) alinhadas');
console.log(`  ✓ Plugin Procedural (Dungeon Clausura): ${genDungeon.nodes.length} bones gerados (${horizWalls} paredes H, ${vertWalls} paredes V, ${lCorners} quinas em L perfeitamente alinhadas).`);

const genForest = ProceduralActGenerator.generateMapData({
  seed: 420666,
  archetypeId: 'necro_dark_forest',
  borderMode: 'costa_abissal',
  density: 'balanced',
  catalog
});
assert.ok(genForest.nodes.length >= 40, 'Floresta gerada via Perlin Seed deve conter estruturas centrais, falésias e bosques');
assert.strictEqual(genForest.terrainGrid[0][0].terreno, 'void', 'Extremos da Costa Abissal devem cair no void');
assert.strictEqual(genForest.terrainGrid[11][11].terreno, 'cobblestone', 'Centro senhorial deve ser pavimentado com cobblestone');
const forgeRoot = path.resolve(__dirname, '..');
for (const n of genForest.nodes) {
  const cands = [
    path.resolve(forgeRoot, n.path),
    path.resolve(forgeRoot, '..', n.path.replace(/^\.\.\//, ''))
  ];
  assert.ok(cands.some(c => fs.existsSync(c)), `Caminho físico deve existir no disco para asset procedural '${n.modelId}': ${n.path}`);
}
console.log(`  ✓ Plugin Procedural (Floresta Costa Abissal): ${genForest.nodes.length} bones gerados com erosão costeira Perlin e 100% dos caminhos verificados em disco.`);

console.log('\n==================================================================');
console.log('🔥 PROVA E2E MULTI-JOGO & BONES CONCLUÍDA COM 100% DE SUCESSO!');
console.log('==================================================================\n');
