/**
 * PROVA E2E · PLANO MASTER DA FORJA 3D (FASES I E IV + DOGMA DE MEDIÇÃO E SINCRONIA)
 * Valida rigorosamente:
 * 1. Fase I.A — FootprintValidator & DOGMA_MEDICAO: cálculo de footprints isométricos 2:1 (1x1, 2x1, 2x2, 4x4),
 *    ancoragem vertical (Y=0), desvio de centro XZ, validação contra declarados e sincronia com ThreeMapEngine (TILE_SIZE=20).
 * 2. Fase I.B & I.C — Expansão do DICIONARIO_CANONICO com autolinks de blueprints
 *    (nexus_blueprint, talho_blueprint, cripta_blueprint, sawmill_blueprint, BP_Sanctuary),
 *    auditoria das 4 Verticais de Conquistas (auditAchievementsAndBiomes) e sincronia física de manifesto_necro_void.json.
 * 3. Fase IV.A — DioramaComposer: montagem de diorama multi-peças (Cabana + Poste + Cerca),
 *    isolamento de materiais, ancoragem automática em Y=0, centralização XZ,
 *    cálculo de footprint combinado e exportação de Blueprint JSON + grupo 3D.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../../04 - Estacao/consola/node_modules/three/build/three.module.js';
import { FootprintValidator, GRID_UNIT, DOGMA_MEDICAO, TOWN_BUILDER_TILE_SIZE_3D } from '../js/core/FootprintValidator.js';
import { AssetCatalog, DICIONARIO_CANONICO, VERTICAIS_CONQUISTAS } from '../js/core/AssetCatalog.js';
import { DioramaComposer } from '../js/engine/DioramaComposer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('\n==================================================================');
console.log('🌑 PROVA E2E: PLANO MASTER DA FORJA 3D (FASES I E IV + DOGMA)');
console.log('==================================================================\n');

// -------------------------------------------------------------------------
// 1. FASE I.A — VALIDADOR AUTOMÁTICO DE FOOTPRINT 2:1 & DOGMA DE MEDIÇÃO
// -------------------------------------------------------------------------
console.log('→ [Fase I.A] Testando DOGMA_MEDICAO e FootprintValidator com malhas 3D...');

assert.equal(DOGMA_MEDICAO.forgeGridUnit, 2.0, 'DOGMA_MEDICAO.forgeGridUnit deve ser 2.0m');
assert.equal(DOGMA_MEDICAO.townBuilderTileSize3D, 20, 'DOGMA_MEDICAO.townBuilderTileSize3D deve ser 20 unidades ThreeMapEngine');
assert.equal(DOGMA_MEDICAO.scaleRatioForgeToTown, 10, 'DOGMA_MEDICAO.scaleRatioForgeToTown deve ser 10 (20 / 2.0)');
assert.equal(DOGMA_MEDICAO.isoTileW2D, 64, 'DOGMA_MEDICAO.isoTileW2D deve ser 64px');
assert.equal(DOGMA_MEDICAO.isoTileH2D, 32, 'DOGMA_MEDICAO.isoTileH2D deve ser 32px');
assert.equal(DOGMA_MEDICAO.isoRatio, '2:1', 'DOGMA_MEDICAO.isoRatio deve ser "2:1"');
assert.equal(TOWN_BUILDER_TILE_SIZE_3D, 20, 'Constante TOWN_BUILDER_TILE_SIZE_3D deve ser 20');

// 1.1 Malha 1x1 perfeitamente ancorada em Y=0 (cubo 1.6m x 2.0m x 1.6m elevado em +1.0m)
const geo1x1 = new THREE.BoxGeometry(1.6, 2.0, 1.6);
const mesh1x1 = new THREE.Mesh(geo1x1, new THREE.MeshStandardMaterial({ color: 0xffffff }));
mesh1x1.position.set(0, 1.0, 0);
mesh1x1.updateMatrixWorld(true);

const metrics1x1 = FootprintValidator.analyzeObject3D(mesh1x1);
assert.equal(metrics1x1.recommendedFootprint, '1x1', 'Malha de 1.6m x 1.6m deve recomendar footprint 1x1');
assert.equal(metrics1x1.isGrounded, true, 'Malha com base em Y=0.0m deve ser diagnosticada como isGrounded=true');
assert.equal(metrics1x1.isCenteredXZ, true, 'Malha na origem deve estar centralizada em XZ');
assert.equal(metrics1x1.townBuilderTargetSpan3D, 17.6, 'Malha 1x1 no Town-Builder deve ter targetSpan3D = 1 * 20 * 0.88 = 17.6');
assert.equal(metrics1x1.townBuilderScaleFactor, 11, 'Malha 1.6m escalada para 17.6 deve ter townBuilderScaleFactor = 11');
assert.deepEqual(metrics1x1.dogma, DOGMA_MEDICAO, 'Métricas devem incluir referência ao DOGMA_MEDICAO');

const val1x1 = FootprintValidator.validateAgainstDeclared(metrics1x1, '1x1');
assert.equal(val1x1.valid, true, 'Validação 1x1 contra 1x1 ancorado deve ser 100% válida');
assert.equal(val1x1.warnings.length, 0, 'Não deve haver avisos para malha 1x1 íntegra');
console.log(`  ✓ Malha 1x1 validada: footprint=${metrics1x1.recommendedFootprint}, targetSpan3D=${metrics1x1.townBuilderTargetSpan3D}, scaleFactor=${metrics1x1.townBuilderScaleFactor}`);

// 1.2 Malha 2x2 desalinhada em Y (flutuando em minY = +0.8m)
const geo2x2 = new THREE.BoxGeometry(3.6, 3.0, 3.6);
const mesh2x2 = new THREE.Mesh(geo2x2, new THREE.MeshStandardMaterial({ color: 0xc9a227 }));
mesh2x2.position.set(0, 2.3, 0); // minY = 2.3 - 1.5 = +0.8m
mesh2x2.updateMatrixWorld(true);

const metrics2x2 = FootprintValidator.analyze(mesh2x2);
assert.equal(metrics2x2.recommendedFootprint, '2x2', 'Malha de 3.6m x 3.6m deve recomendar footprint 2x2');
assert.equal(metrics2x2.townBuilderTargetSpan3D, 36, 'Malha 2x2 no Town-Builder deve ter targetSpan3D = 2 * 20 * 0.90 = 36');
assert.equal(metrics2x2.townBuilderScaleFactor, 10, 'Malha 3.6m escalada para 36 deve ter townBuilderScaleFactor = 10');
assert.equal(metrics2x2.isGrounded, false, 'Malha com minY=+0.8m deve acusar desalinhamento vertical (isGrounded=false)');
assert.ok(Math.abs(metrics2x2.groundingDelta - (-0.8)) < 0.01, 'groundingDelta deve indicar -0.8m para assentar no solo');

const val2x2Mismatch = FootprintValidator.validateAgainstDeclared(metrics2x2, '1x1');
assert.equal(val2x2Mismatch.valid, false, 'Validação de malha 2x2 flutuante contra declarado 1x1 deve reprovar');
assert.ok(val2x2Mismatch.warnings.length >= 2, 'Deve emitir avisos de flutuação em Y e divergência de footprint');
console.log(`  ✓ Malha 2x2 flutuante detectada: minY=${metrics2x2.minY}m, targetSpan3D=${metrics2x2.townBuilderTargetSpan3D}`);

// 1.3 Malha 4x4 Colossal (Carvalho Ancestral / Nexus 7.2m x 7.2m)
const geo4x4 = new THREE.BoxGeometry(7.2, 8.0, 7.2);
const mesh4x4 = new THREE.Mesh(geo4x4, new THREE.MeshStandardMaterial({ color: 0x22d3ee }));
mesh4x4.position.set(0, 4.0, 0);
mesh4x4.updateMatrixWorld(true);

const metrics4x4 = FootprintValidator.analyze(mesh4x4);
assert.equal(metrics4x4.recommendedFootprint, '4x4', 'Malha de 7.2m x 7.2m deve recomendar footprint 4x4');
assert.equal(metrics4x4.tileCount, 16, 'Footprint 4x4 deve conter 16 tiles (64m²)');
assert.equal(metrics4x4.townBuilderTargetSpan3D, 72, 'Malha 4x4 no Town-Builder deve ter targetSpan3D = 4 * 20 * 0.90 = 72');
assert.equal(metrics4x4.townBuilderScaleFactor, 10, 'Malha 7.2m escalada para 72 deve ter townBuilderScaleFactor = 10');
console.log(`  ✓ Malha 4x4 Colossal validada: footprint=${metrics4x4.recommendedFootprint}, targetSpan3D=${metrics4x4.townBuilderTargetSpan3D}, area=${metrics4x4.areaM2}m²`);

// 1.4 Assadura e Normalização de Escala (bakeFootprintScale)
const rawGeo = new THREE.BoxGeometry(10.0, 15.0, 10.0);
const rawMesh = new THREE.Mesh(rawGeo, new THREE.MeshStandardMaterial({ color: 0x9333ea }));
rawMesh.position.set(5.0, 12.0, -3.0);
rawMesh.updateMatrixWorld(true);

const baked = FootprintValidator.bakeFootprintScale(rawMesh, '2x2');
assert.ok(baked, 'bakeFootprintScale deve retornar resultado válido');
assert.equal(baked.object3D.scale.x, 1, 'Escala do nó após assadura deve ser congelada em 1.0');
assert.ok(baked.metrics.isGrounded, `Base deve assentar em Y=0 (minY=${baked.metrics.minY})`);
assert.ok(baked.metrics.isCenteredXZ, `Centro XZ deve ser alinhado na origem (dX=${baked.metrics.centerOffsetX}, dZ=${baked.metrics.centerOffsetZ})`);
assert.ok(Math.abs(Math.max(baked.metrics.width, baked.metrics.depth) - 3.6) < 0.05, `Extensão máxima deve ser ~3.6m para 2x2 (obtido: ${Math.max(baked.metrics.width, baked.metrics.depth)})`);
console.log(`  ✓ Assadura de Escala (Bake Scale) validada: span 2x2 = ${Math.max(baked.metrics.width, baked.metrics.depth)}m, minY = ${baked.metrics.minY}m`);

// -------------------------------------------------------------------------
// 2. FASE I.B & I.C — DICIONÁRIO CANÔNICO DO ATO I, SLOTS & MANIFESTO EM DISCO
// -------------------------------------------------------------------------
console.log('\n→ [Fase I.B & I.C] Verificando DICIONARIO_CANONICO do Ato I, Slots e Sincronia em Disco...');

// Verifica presença dos itens do Ato I e seus autolinkBlueprint
assert.ok(DICIONARIO_CANONICO.cabana_pioneira_floresta, 'cabana_pioneira_floresta deve existir no DICIONARIO_CANONICO');
assert.equal(DICIONARIO_CANONICO.cabana_pioneira_floresta.autolinkBlueprint, 'cabana_blueprint');

assert.ok(DICIONARIO_CANONICO.casa_enxaimel_floresta, 'casa_enxaimel_floresta deve existir no DICIONARIO_CANONICO');
assert.equal(DICIONARIO_CANONICO.casa_enxaimel_floresta.autolinkBlueprint, 'casa_enxaimel_blueprint');

assert.ok(DICIONARIO_CANONICO.celeiro_graos_floresta, 'celeiro_graos_floresta deve existir no DICIONARIO_CANONICO');
assert.equal(DICIONARIO_CANONICO.celeiro_graos_floresta.autolinkBlueprint, 'granary_blueprint');

assert.ok(DICIONARIO_CANONICO.sawmill, 'sawmill deve existir no DICIONARIO_CANONICO');
assert.equal(DICIONARIO_CANONICO.sawmill.autolinkBlueprint, 'sawmill_blueprint');

assert.ok(DICIONARIO_CANONICO.sanctuary, 'sanctuary deve existir no DICIONARIO_CANONICO');
assert.equal(DICIONARIO_CANONICO.sanctuary.autolinkBlueprint, 'BP_Sanctuary');

assert.ok(DICIONARIO_CANONICO.torre_vigia_floresta, 'torre_vigia_floresta deve existir no DICIONARIO_CANONICO');
assert.equal(DICIONARIO_CANONICO.torre_vigia_floresta.autolinkBlueprint, 'tower_blueprint');

assert.ok(DICIONARIO_CANONICO.arvore_floresta_01, 'arvore_floresta_01 deve existir no DICIONARIO_CANONICO');
assert.ok(DICIONARIO_CANONICO.tier1_arrastador_mordecai, 'tier1_arrastador_mordecai deve existir no DICIONARIO_CANONICO');
assert.ok(DICIONARIO_CANONICO.tier1_cria_cadaverica, 'tier1_cria_cadaverica deve existir no DICIONARIO_CANONICO');

console.log('  ✓ Autolinks de Blueprints do Ato I (cabana, casa_enxaimel, granary, sawmill, BP_Sanctuary, tower) confirmados.');

// Inicializa catálogo e audita as Verticais e o Gatekeeper de Pré-Voo
const catalog = new AssetCatalog();
await catalog.loadVoidDomainPreset();

const ato1Items = catalog.items.filter(i => i.act === 'ATO_I');
const ato2Items = catalog.items.filter(i => i.act === 'ATO_II');
assert.equal(ato1Items.length, 27, 'Catálogo do Bone Studio deve conter exatamente os 27 itens do Ato I (23 estruturas/flora/vias + 4 tiles de terreno base)');
assert.equal(ato2Items.length, 16, 'Catálogo do Bone Studio deve conter os 16 itens oficiais do Ato II');
assert.equal(catalog.items.length, 43, 'Catálogo do Bone Studio consolidado com 43 itens totais (Atos I e II)');

assert.ok(VERTICAIS_CONQUISTAS.VERTICAL_I, 'Vertical I (O Arquiteto da Matéria) deve existir');
assert.ok(VERTICAIS_CONQUISTAS.VERTICAL_III, 'Vertical III (A Soberania da Legião) deve existir');
assert.ok(VERTICAIS_CONQUISTAS.VERTICAL_IV, 'Vertical IV (As Infrações do Vazio) deve existir');

const auditReport = catalog.auditAchievementsAndBiomes('ATO_I');
assert.equal(auditReport.allVerticalsHealthy, true, 'Todas as Verticais de Conquistas do Ato I devem estar 100% cobertas pelo catálogo');
assert.equal(auditReport.coverageRatio, 1.0, 'Taxa de cobertura de conquistas deve ser 1.0 (100%)');
assert.ok(auditReport.blueprintsLinked.includes('cabana_blueprint'), 'Relatório deve listar cabana_blueprint vinculado');
assert.ok(auditReport.blueprintsLinked.includes('sawmill_blueprint'), 'Relatório deve listar sawmill_blueprint vinculado');
assert.ok(auditReport.blueprintsLinked.includes('BP_Sanctuary'), 'Relatório deve listar BP_Sanctuary vinculado');

const biomeAudit = catalog.auditBiomeIntegrity('ATO_I');
assert.equal(biomeAudit.slotsGatekeeper.aprovado, true, 'Gatekeeper de Pré-Voo deve aprovar 27/27 slots do Ato I');
assert.equal(biomeAudit.slotsGatekeeper.validos, 27);

console.log(`  ✓ Auditoria do Ato I e Gatekeeper de Pré-Voo: 27/27 slots homologados (100%).`);

// Verifica sincronia física do manifesto_necro_void.json em disco (fbx-forge/data e town-builder/js/data)
const forgeManifestPath = path.resolve(__dirname, '../data/manifesto_necro_void.json');
const townManifestPath = path.resolve(__dirname, '../../town-builder/js/data/manifesto_necro_void.json');

assert.equal(fs.existsSync(forgeManifestPath), true, 'data/manifesto_necro_void.json deve existir fisicamente em fbx-forge');
assert.equal(fs.existsSync(townManifestPath), true, 'js/data/manifesto_necro_void.json deve existir fisicamente em town-builder');

const forgeManifestRaw = fs.readFileSync(forgeManifestPath, 'utf8');
const townManifestRaw = fs.readFileSync(townManifestPath, 'utf8');
assert.equal(forgeManifestRaw, townManifestRaw, 'Os manifestos de fbx-forge e town-builder devem ser idênticos byte a byte');

const diskManifest = JSON.parse(forgeManifestRaw);
assert.ok(diskManifest.dogmaMedicao, 'Manifesto em disco deve conter o bloco dogmaMedicao');
assert.equal(diskManifest.dogmaMedicao.townBuilderTileSize3D, 20, 'Manifesto em disco deve registrar townBuilderTileSize3D === 20');
assert.equal(diskManifest.dogmaMedicao.isoRatio, '2:1', 'Manifesto em disco deve registrar isoRatio === "2:1"');
assert.ok(diskManifest.verticaisConquistas, 'Manifesto em disco deve conter verticaisConquistas');
assert.ok(diskManifest.biomas_e_atos.ato_1.subpacks.INFRA.some(i => i.id === 'cabana_pioneira_floresta' && i.autolink_blueprint === 'cabana_blueprint'), 'Manifesto deve conter cabana_pioneira_floresta com autolink_blueprint');
assert.ok(diskManifest.biomas_e_atos.ato_1.subpacks.INFRA.some(i => i.id === 'sawmill' && i.autolink_blueprint === 'sawmill_blueprint'), 'Manifesto deve conter sawmill com autolink_blueprint');
assert.ok(diskManifest.biomas_e_atos.ato_1.subpacks.CONQUISTA.some(i => i.id === 'sanctuary' && i.autolink_blueprint === 'BP_Sanctuary'), 'Manifesto deve conter sanctuary com autolink_blueprint');

console.log('  ✓ Sincronia física de manifesto_necro_void.json confirmada entre fbx-forge e town-builder (23 itens canônicos do Ato I).');

// -------------------------------------------------------------------------
// 3. FASE IV.A — COMPOSITOR DE DIORAMAS MULTI-PROPS (DioramaComposer)
// -------------------------------------------------------------------------
console.log('\n→ [Fase IV.A] Testando DioramaComposer (Cabana + Poste + Cerca)...');

const composer = new DioramaComposer();

// Peça 1: Cabana (2.0m x 2.4m x 2.0m) posicionada com base em Y = 0.5m (totalmente flutuante antes da montagem)
const cabanaMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, name: 'mat_cabana' });
const cabanaMesh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 2.0), cabanaMat);
cabanaMesh.name = 'cabana_pioneira_floresta';

// Peça 2: Poste de Luz (0.3m x 2.2m x 0.3m)
const posteMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, name: 'mat_poste' });
const posteMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), posteMat);
posteMesh.name = 'post_lantern';

// Peça 3: Cerca (1.8m x 1.0m x 0.2m)
const cercaMat = new THREE.MeshStandardMaterial({ color: 0x475569, name: 'mat_cerca' });
const cercaMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.2), cercaMat);
cercaMesh.name = 'fence';

composer.addPiece('cabana_principal', cabanaMesh, {
  dx: 1.0,
  dy: 1.7, // minY = 1.7 - 1.2 = +0.5m
  dz: 1.0,
  rotY: 0,
  scale: 1.0,
  propId: 'cabana_pioneira_floresta',
  category: 'ARCHITECTURE'
});

composer.addPiece('poste_vigia', posteMesh, {
  dx: 2.6,
  dy: 1.6, // minY = 1.6 - 1.1 = +0.5m
  dz: 2.2,
  rotY: Math.PI / 4,
  scale: 1.0,
  propId: 'post_lantern',
  category: 'AMBIENCE'
});

composer.addPiece('cerca_frontal', cercaMesh, {
  dx: 1.0,
  dy: 1.0, // minY = 1.0 - 0.5 = +0.5m
  dz: 2.5,
  rotY: 0,
  scale: 1.0,
  propId: 'fence',
  category: 'ARCHITECTURE'
});

assert.equal(composer.listPieces().length, 3, 'DioramaComposer deve listar exatamente as 3 peças inseridas');

const dioramaGroup = composer.assembleDioramaGroup('diorama_bastião_pioneiro');
assert.equal(dioramaGroup.children.length, 3, 'Grupo 3D montado deve conter os 3 clones');

// Verifica isolamento de materiais (alterar cor no diorama não contamina a malha original)
dioramaGroup.children[0].material.color.setHex(0xff0000);
assert.equal('#' + cabanaMat.color.getHexString(), '#8b5a2b', 'Material original da Cabana não deve ser contaminado pelo clone do Diorama');

// Verifica ancoragem automática em Y = 0 e centralização no plano XZ
const dioramaMetrics = FootprintValidator.analyze(dioramaGroup);
assert.ok(Math.abs(dioramaMetrics.minY) < 0.001, `Diorama montado deve estar perfeitamente ancorado em Y=0 (atual: ${dioramaMetrics.minY})`);
assert.ok(Math.abs(dioramaMetrics.centerOffsetX) < 0.001, `Diorama montado deve estar centralizado em X=0 (atual: ${dioramaMetrics.centerOffsetX})`);
assert.ok(Math.abs(dioramaMetrics.centerOffsetZ) < 0.001, `Diorama montado deve estar centralizado em Z=0 (atual: ${dioramaMetrics.centerOffsetZ})`);
assert.equal(dioramaMetrics.isGrounded, true, 'Diorama deve reportar isGrounded = true');

// Exportação de Blueprint JSON compatível com DataExporter
const blueprint = composer.computeDioramaBlueprint('diorama_bastiao_pioneiro');
assert.equal(blueprint.pieceCount, 3, 'Blueprint deve conter 3 props');
assert.equal(blueprint.footprint, '2x2', 'Footprint combinado de Cabana + Poste + Cerca (~2.75m x 2.6m) deve ser 2x2');
assert.equal(blueprint.grounding.isGrounded, true, 'Blueprint deve certificar ancoragem Y=0');
assert.ok(Array.isArray(blueprint.props), 'Blueprint deve possuir array de props compatível com DataExporter');
assert.equal(blueprint.props[0].id, 'cabana_pioneira_floresta', 'Primeiro prop deve preservar o propId canônico');
assert.ok(typeof blueprint.props[0].rx === 'number' && typeof blueprint.props[0].ry === 'number', 'Props devem conter coordenadas relativas de tile (rx, ry)');
assert.ok(blueprint.props[0].visualOffset && typeof blueprint.props[0].visualOffset.x === 'number', 'Props devem incluir visualOffset isométrico');

console.log(`  ✓ Diorama '${blueprint.blueprintId}' montado: ${blueprint.pieceCount} peças | Footprint: ${blueprint.footprint} | Y_min: ${blueprint.grounding.minY}m`);

console.log('\n==================================================================');
console.log('🔥 PROVA E2E DO PLANO MASTER CONCLUÍDA COM 100% DE SUCESSO!');
console.log('==================================================================\n');
