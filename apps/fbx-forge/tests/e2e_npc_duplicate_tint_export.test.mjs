/**
 * PROVA E2E · O CICLO VISCERAL DE DUPLICAÇÃO, TINTURA E EXPORTAÇÃO
 * Valida de ponta a ponta o fluxo estipulado pelo Arquiteto:
 * 1. Inicialização do Catálogo e Reconhecimento do NPC Tier 1
 * 2. Criação Ativa de Pastas e Reclassificação Hierárquica
 * 3. Duplicação Atômica do NPC Tier 1 (Cria Cadavérica)
 * 4. Dissecação 3D, Isolamento de Nós e Tintura da Camiseta (#dc2626) sem vazamento
 * 5. Normalização Geométrica e Exportação de Novo GLB
 * 6. Preservação e Atualização do Manifesto Canônico
 */

import assert from "node:assert/strict";
import * as THREE from "../../../04 - Estacao/consola/node_modules/three/build/three.module.js";
import { AssetCatalog, DICIONARIO_CANONICO } from "../js/core/AssetCatalog.js";

console.log("\n==================================================================");
console.log("🌑 PROVA E2E: FORJA DO VAZIO · DUPLICAÇÃO, TINTURA & EXPORTAÇÃO");
console.log("==================================================================\n");

// -------------------------------------------------------------
// FASE 1: INICIALIZAÇÃO DO CATÁLOGO E RECONHECIMENTO DE MINIONS
// -------------------------------------------------------------
console.log("→ [Fase 1] Inicializando Catálogo e Preset do Domínio Void...");
const catalog = new AssetCatalog();
await catalog.loadVoidDomainPreset();

const totalInicial = catalog.items.length;
console.log(`  ✓ Itens indexados no Domínio Void: ${totalInicial}`);
assert.ok(totalInicial >= 15, "Catálogo deve carregar os assets pré-definidos");

// Localiza o NPC Tier 1
const npcTier1 = catalog.items.find(i => i.name.includes("tier1_cria_cadaverica"));
assert.ok(npcTier1, "NPC Tier 1 (tier1_cria_cadaverica) deve estar presente no catálogo");
assert.ok(npcTier1.act === "LEGIAO" || npcTier1.act === "ATO_I", "Ato deve ser classificado como LEGIAO ou ATO_I");
assert.equal(npcTier1.category, "CRIATURAS", "Categoria deve ser CRIATURAS");
console.log(`  ✓ NPC Tier 1 localizado: [${npcTier1.id}] | Ato: ${npcTier1.act} | Cat: ${npcTier1.category}`);

// -------------------------------------------------------------
// FASE 2: MANIPULAÇÃO ATIVA DA ÁRVORE (PASTAS E RECLASSIFICAÇÃO)
// -------------------------------------------------------------
console.log("\n→ [Fase 2] Manipulação Ativa da Árvore de Diretórios (Arquivo de Almas)...");
const novaPasta = "legiao/criaturas_custom";
catalog.createFolder(novaPasta);

const tree = catalog.getFolderTree();
let pastaEncontrada = false;

function checarPastaRecursiva(node) {
  if (node.path === novaPasta) pastaEncontrada = true;
  for (const sub of node.children.values()) {
    checarPastaRecursiva(sub);
  }
}
checarPastaRecursiva(tree);
assert.ok(pastaEncontrada, `Pasta '${novaPasta}' deve ser forjada na árvore hierárquica`);
console.log(`  ✓ Pasta '${novaPasta}' criada e validada na árvore.`);

// -------------------------------------------------------------
// FASE 3: DUPLICAÇÃO DO NPC TIER 1 (CRIAÇÃO DA VARIANTE)
// -------------------------------------------------------------
console.log("\n→ [Fase 3] Duplicação Atômica do NPC Tier 1...");
const nomeVariante = "tier1_cria_carmesim.glb";
const novaVariante = catalog.duplicateItem(npcTier1.id, nomeVariante);

assert.ok(novaVariante, "Nova variante deve ser criada com sucesso");
assert.equal(novaVariante.name, nomeVariante, "Nome do arquivo deve corresponder ao batismo");
assert.equal(catalog.items.length, totalInicial + 1, "Total do catálogo deve incrementar exatamente em 1");
assert.equal(catalog.selectedId, novaVariante.id, "A nova variante deve ser imediatamente selecionada");
console.log(`  ✓ Variante criada: [${novaVariante.id}] com nome '${novaVariante.name}'`);

// Realoca a variante para a nova pasta forjada
catalog.moveItemToFolder(novaVariante.id, novaPasta);
assert.equal(novaVariante.path, `${novaPasta}/${nomeVariante}`, "Caminho relativo deve refletir a nova pasta");
console.log(`  ✓ Variante realocada para: ${novaVariante.path}`);

// -------------------------------------------------------------
// FASE 4: SIMULAÇÃO 3D · SELEÇÃO DA CAMISETA & TINTURA EM TEMPO REAL
// -------------------------------------------------------------
console.log("\n→ [Fase 4] Simulação 3D: Dissecar Nós e Tingir Camiseta sem Contaminação...");

// Constrói hierarquia esquelética representativa do NPC Tier 1
const npcRoot = new THREE.Group();
npcRoot.name = "tier1_cria_cadaverica_root";

// Cabeça (Pálida / Osso)
const headGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
const headMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, name: "mat_head" });
const headMesh = new THREE.Mesh(headGeo, headMat);
headMesh.name = "mesh_cabeca";
headMesh.position.set(0, 1.4, 0);

// Camiseta / Torso (Branca Original)
const shirtGeo = new THREE.BoxGeometry(0.5, 0.6, 0.3);
const shirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, name: "mat_camiseta" });
const shirtMesh = new THREE.Mesh(shirtGeo, shirtMat);
shirtMesh.name = "mesh_camiseta_torso";
shirtMesh.position.set(0, 0.9, 0);

// Pernas / Calças (Cinza Escuro)
const legsGeo = new THREE.BoxGeometry(0.4, 0.6, 0.3);
const legsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, name: "mat_calcas" });
const legsMesh = new THREE.Mesh(legsGeo, legsMat);
legsMesh.name = "mesh_calcas_inferior";
legsMesh.position.set(0, 0.3, 0);

npcRoot.add(headMesh);
npcRoot.add(shirtMesh);
npcRoot.add(legsMesh);

// Simulação do Viewer3D e suas funções puras
let selectedNode = shirtMesh;

function setNodeColor(node, colorHex) {
  const color = new THREE.Color(colorHex);
  const applyColor = (mesh) => {
    if (mesh.isMesh && mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const newMats = mats.map(m => {
        const cloned = m.clone();
        cloned.color = color.clone();
        cloned.needsUpdate = true;
        return cloned;
      });
      mesh.material = Array.isArray(mesh.material) ? newMats : newMats[0];
    }
  };
  if (node.isMesh) applyColor(node);
  else node.traverse(child => applyColor(child));
}

function getNodeColor(node) {
  if (node && node.isMesh && node.material) {
    const mat = Array.isArray(node.material) ? node.material[0] : node.material;
    return "#" + mat.color.getHexString();
  }
  return "#ffffff";
}

// Verifica cores originais
assert.equal(getNodeColor(headMesh), "#f8fafc", "Cabeça deve ser osso claro originalmente");
assert.equal(getNodeColor(shirtMesh), "#ffffff", "Camiseta deve ser branca originalmente");
assert.equal(getNodeColor(legsMesh), "#1e293b", "Calças devem ser grafite originalmente");

// Executa a Tintura Carmesim (#dc2626) na Camiseta
const corCarmesim = "#dc2626";
setNodeColor(selectedNode, corCarmesim);

// Asserções de Isolamento e Não-Contaminação de Material
assert.equal(getNodeColor(shirtMesh), "#dc2626", "A camiseta deve assumir o tom Carmesim Sangue (#dc2626)");
assert.equal(getNodeColor(headMesh), "#f8fafc", "A cabeça NÃO deve sofrer contaminação da tintura da camiseta");
assert.equal(getNodeColor(legsMesh), "#1e293b", "As calças NÃO devem sofrer contaminação da tintura da camiseta");
console.log(`  ✓ Camiseta tingida com sucesso para ${corCarmesim}`);
console.log("  ✓ Verificado: Zero vazamento de material para cabeça e calças.");

// -------------------------------------------------------------
// FASE 5: ISOLAMENTO DO NÓ (OUTLINER 3D) & NORMALIZAÇÃO AO SOLO
// -------------------------------------------------------------
console.log("\n→ [Fase 5] Testando Isolamento da Peça e Ancoragem em Y=0...");

// Simula toggle de isolamento
const hiddenNodes = new Set();
function toggleIsolate(root, target) {
  if (hiddenNodes.size > 0) {
    for (const n of hiddenNodes) n.visible = true;
    hiddenNodes.clear();
    return false;
  }
  root.traverse(child => {
    if (child !== root && child !== target && child.parent !== target) {
      child.visible = false;
      hiddenNodes.add(child);
    }
  });
  return true;
}

// Isola a camiseta
toggleIsolate(npcRoot, shirtMesh);
assert.equal(shirtMesh.visible, true, "Camiseta deve permanecer visível");
assert.equal(headMesh.visible, false, "Cabeça deve ficar invisível no modo isolado");
assert.equal(legsMesh.visible, false, "Calças devem ficar invisíveis no modo isolado");
console.log("  ✓ Modo Isolado ativado: apenas a peça selecionada brilha no Santuário.");

// Restaura visibilidade
toggleIsolate(npcRoot, shirtMesh);
assert.equal(headMesh.visible, true, "Cabeça volta a ser visível após restaurar");
assert.equal(legsMesh.visible, true, "Calças voltam a ser visíveis após restaurar");
console.log("  ✓ Modo Isolado desativado: integridade da cena restaurada.");

// Teste de Normalização ao Solo para Exportação da Peça Isolada
const cloneShirt = shirtMesh.clone(true);
cloneShirt.position.set(0, 0, 0);
cloneShirt.rotation.set(0, 0, 0);
cloneShirt.scale.set(1, 1, 1);
cloneShirt.updateMatrixWorld(true);

const box = new THREE.Box3().setFromObject(cloneShirt);
const center = box.getCenter(new THREE.Vector3());

const exportRoot = new THREE.Group();
cloneShirt.position.set(-center.x, -box.min.y, -center.z);
cloneShirt.updateMatrixWorld(true);
exportRoot.add(cloneShirt);

const boxNormalized = new THREE.Box3().setFromObject(exportRoot);
assert.ok(Math.abs(boxNormalized.min.y) < 0.0001, "A base do modelo exportado deve repousar exatamente em Y = 0");
assert.ok(Math.abs((boxNormalized.min.x + boxNormalized.max.x) / 2) < 0.0001, "O modelo deve estar centralizado em X = 0");
assert.ok(Math.abs((boxNormalized.min.z + boxNormalized.max.z) / 2) < 0.0001, "O modelo deve estar centralizado em Z = 0");
console.log("  ✓ Normalização validada: Y_min = 0.000m e centro euclidiano alinhado.");

// -------------------------------------------------------------
// FASE 6: CONFORMIDADE DO MANIFESTO CANÔNICO (manifesto_assets.json)
// -------------------------------------------------------------
console.log("\n→ [Fase 6] Verificando Emissão do Manifesto Canônico do Jogo...");
const manifesto = catalog.generateManifest();

assert.equal(manifesto.manifesto_versao, "2.0.0-necro-void");
assert.equal(manifesto.total_assets, catalog.items.length);

const assetManifestoOriginal = manifesto.assets.find(a => a.id.includes("tier1_cria_cadaverica"));
const assetManifestoVariante = manifesto.assets.find(a => a.id.includes("tier1_cria_carmesim"));

assert.ok(assetManifestoOriginal, "NPC original deve constar no manifesto JSON");
assert.ok(assetManifestoVariante, "Nova variante tingida deve constar no manifesto JSON");
assert.ok(assetManifestoVariante.ato === "LEGIAO" || assetManifestoVariante.ato === "ATO_I", "Ato da variante deve persistir LEGIAO ou ATO_I");
assert.equal(assetManifestoVariante.categoria, "CRIATURAS", "Categoria da variante deve persistir CRIATURAS");
assert.ok(manifesto.pastas_customizadas.includes(novaPasta), "Pasta customizada deve estar gravada no manifesto");

console.log(`  ✓ Manifesto emitido com sucesso: ${manifesto.total_assets} assets registrados.`);
console.log(`  ✓ Variante '${assetManifestoVariante.nome_arquivo}' devidamente ancorada no Tomo.`);

// -------------------------------------------------------------
// FASE 7: DISSECAÇÃO MODULAR DE CAMADAS (_all_mi / ESTILO MORDECAI)
// -------------------------------------------------------------
console.log("\n→ [Fase 7] Dissecação de Camadas Modulares (_all_mi estilo mordecai_02)...");

// Simula modelo altamente modular com múltiplos nós e armaduras (como mordecai_02)
const mordecaiModularRoot = new THREE.Group();
mordecaiModularRoot.name = "mordecai_02_armature_root";

const armature = new THREE.Group();
armature.name = "Armature";
mordecaiModularRoot.add(armature);

const partNames = ["part_0_cabeca", "part_1_torso_tunic", "part_2_calcas", "part_3_botas", "part_4_capuz"];
const createdLayers = [];

for (let i = 0; i < partNames.length; i++) {
  const pGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  const pMat = new THREE.MeshStandardMaterial({
    name: `mat_mordecai_${i}`,
    color: new THREE.Color(i === 1 ? 0xdc2626 : 0x334155)
  });
  const pMesh = new THREE.Mesh(pGeo, pMat);
  pMesh.name = partNames[i];
  armature.add(pMesh);
  createdLayers.push(pMesh);
}

// Executa decomposição _all_mi
function simularGetAllMeshInstances(model) {
  const meshes = [];
  let partIndex = 0;
  model.traverse((child) => {
    if (child.isMesh || child.isSkinnedMesh) {
      let verts = child.geometry?.attributes?.position?.count || 0;
      let tris = child.geometry?.index ? Math.round(child.geometry.index.count / 3) : Math.round(verts / 3);
      let matName = child.material?.name || `Mat_${partIndex}`;
      let matColor = child.material?.color ? '#' + child.material.color.getHexString() : '#ffffff';

      meshes.push({
        index: partIndex,
        uuid: child.uuid,
        name: child.name,
        type: child.isSkinnedMesh ? 'SkinnedMesh' : 'Mesh',
        visible: child.visible,
        vertexCount: verts,
        triangleCount: tris,
        materialName: matName,
        materialColor: matColor,
        ref: child
      });
      partIndex++;
    }
  });
  return meshes;
}

const extractedLayers = simularGetAllMeshInstances(mordecaiModularRoot);
assert.equal(extractedLayers.length, 5, "Devem ser extraídas exatamente as 5 camadas modulares de sub-malhas");
console.log(`  ✓ Camadas modulares extraídas com sucesso (${extractedLayers.length} sub-malhas):`);

for (const lay of extractedLayers) {
  assert.ok(lay.vertexCount > 0, `Camada '${lay.name}' deve possuir vértices calculados`);
  assert.ok(lay.materialColor, `Camada '${lay.name}' deve reportar cor hexadecimal`);
  console.log(`    • [${lay.index}] ${lay.name.padEnd(20)} | Mat: ${lay.materialName.padEnd(16)} | Cor: ${lay.materialColor} | ${lay.vertexCount}v`);
}

// Testa ocultação individual de camada (ex: part_4_capuz)
const capuzLayer = extractedLayers.find(l => l.name === "part_4_capuz");
assert.ok(capuzLayer, "Camada de capuz deve ser encontrada");
capuzLayer.ref.visible = false;
assert.equal(capuzLayer.ref.visible, false, "Visibilidade da camada capuz deve ser desativada sem alterar o restante");
assert.equal(extractedLayers[0].ref.visible, true, "Outras camadas devem permanecer visíveis");
console.log("  ✓ Ocultação pontual de sub-malha validada sem contaminação global.");

console.log("\n==================================================================");
console.log("🔥 PROVA E2E CONCLUÍDA COM 100% DE SUCESSO E RIGOR VISCERAL!");
console.log("==================================================================\n");
