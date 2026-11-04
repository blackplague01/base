/**
 * VOID_OS · FATIADOR DE ASSETS & BIOMAS (O ARQUITETO DO VAZIO)
 * Ferramenta automatizada de dissecção de GLB multi-mesh para extração,
 * recentralização de pivô no solo (Y=0), calibração por padrão de referência (Torre)
 * e emissão de catálogos independentes por bioma.
 *
 * Uso:
 *   node tools/fatiador_biomas.mjs --input "<caminho_glb>" --bioma "ato1_floresta"
 */

import fs from "node:fs";
import path from "node:path";

// 1. Parse de Argumentos CLI
const args = process.argv.slice(2);
function getArg(name, def = null) {
  const idx = args.indexOf(`--${name}`);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return def;
}

const inputPath = getArg("input", "C:\\Users\\marcu\\Downloads\\medieval_modular_assets.glb");
const biomaId = getArg("bioma", "ato1_floresta");
const outputBaseDir = getArg("out", "apps/town-builder/assets/packs");
const targetTileSize = parseFloat(getArg("tileSize", "20.0")); // Grade 20x20

console.log("==================================================================");
console.log("🏛️  A FORJA DO VAZIO: FATIADOR DE ASSETS & CATÁLOGOS POR BIOMA");
console.log("==================================================================");
console.log(`• Entrada: ${inputPath}`);
console.log(`• Bioma:   ${biomaId}`);
console.log(`• Saída:   ${outputBaseDir}/${biomaId}`);
console.log(`• Grade:   ${targetTileSize}x${targetTileSize}`);

if (!fs.existsSync(inputPath)) {
  console.error(`ERRO: Arquivo de entrada não encontrado: ${inputPath}`);
  process.exit(1);
}

// 2. Leitura Binária do GLB
const srcBuf = fs.readFileSync(inputPath);
const jsonLen = srcBuf.readUInt32LE(12);
const srcGltf = JSON.parse(srcBuf.subarray(20, 20 + jsonLen).toString("utf8"));
const binOffset = 20 + jsonLen;
const binLen = srcBuf.readUInt32LE(binOffset);
const srcBin = srcBuf.subarray(binOffset + 8, binOffset + 8 + binLen);

console.log(`✓ GLB Carregado: ${srcGltf.meshes.length} malhas, ${srcGltf.materials.length} materiais, ${binLen} bytes BIN`);

// 3. Função Canônica de Extração de Sub-GLB Isolado
function extractSubGLB(meshIndices, transform = { x: 0, y: 0, z: 0, scale: 1.0 }, assetNome = "asset") {
  const usedAccessors = new Set();
  const usedMaterials = new Set();

  meshIndices.forEach((mi) => {
    const m = srcGltf.meshes[mi];
    if (!m) return;
    m.primitives.forEach((p) => {
      Object.values(p.attributes).forEach((accId) => usedAccessors.add(accId));
      if (p.indices !== undefined) usedAccessors.add(p.indices);
      if (p.material !== undefined) usedMaterials.add(p.material);
    });
  });

  const usedBufferViews = new Set();
  usedAccessors.forEach((accId) => {
    const acc = srcGltf.accessors[accId];
    if (acc && acc.bufferView !== undefined) usedBufferViews.add(acc.bufferView);
  });

  const usedTextures = new Set();
  usedMaterials.forEach((matId) => {
    const mat = srcGltf.materials[matId];
    if (!mat) return;
    if (mat.pbrMetallicRoughness) {
      if (mat.pbrMetallicRoughness.baseColorTexture) usedTextures.add(mat.pbrMetallicRoughness.baseColorTexture.index);
      if (mat.pbrMetallicRoughness.metallicRoughnessTexture) usedTextures.add(mat.pbrMetallicRoughness.metallicRoughnessTexture.index);
    }
    if (mat.normalTexture) usedTextures.add(mat.normalTexture.index);
  });

  const usedImages = new Set();
  usedTextures.forEach((texId) => {
    const tex = srcGltf.textures[texId];
    if (tex && tex.source !== undefined) usedImages.add(tex.source);
  });

  usedImages.forEach((imgId) => {
    const img = srcGltf.images[imgId];
    if (img && img.bufferView !== undefined) usedBufferViews.add(img.bufferView);
  });

  // Re-mapeamento e empacotamento compacto de buffers
  const oldToNewBV = new Map();
  const newBufferViews = [];
  let currentOffset = 0;
  const chunkParts = [];

  Array.from(usedBufferViews).sort((a, b) => a - b).forEach((oldBvId) => {
    const bv = srcGltf.bufferViews[oldBvId];
    const data = srcBin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const pad = (4 - (data.byteLength % 4)) % 4;
    const paddedLen = data.byteLength + pad;
    const paddedBuf = Buffer.alloc(paddedLen);
    data.copy(paddedBuf, 0);

    oldToNewBV.set(oldBvId, newBufferViews.length);
    newBufferViews.push({
      buffer: 0,
      byteOffset: currentOffset,
      byteLength: data.byteLength,
      byteStride: bv.byteStride,
      target: bv.target
    });

    chunkParts.push(paddedBuf);
    currentOffset += paddedLen;
  });

  const newBin = Buffer.concat(chunkParts);

  const oldToNewAcc = new Map();
  const newAccessors = [];
  Array.from(usedAccessors).sort((a, b) => a - b).forEach((oldAccId) => {
    const acc = srcGltf.accessors[oldAccId];
    oldToNewAcc.set(oldAccId, newAccessors.length);
    newAccessors.push({
      bufferView: oldToNewBV.get(acc.bufferView),
      byteOffset: acc.byteOffset || 0,
      componentType: acc.componentType,
      count: acc.count,
      type: acc.type,
      max: acc.max ? [...acc.max] : undefined,
      min: acc.min ? [...acc.min] : undefined
    });
  });

  const oldToNewImg = new Map();
  const newImages = [];
  Array.from(usedImages).sort((a, b) => a - b).forEach((oldImgId) => {
    const img = srcGltf.images[oldImgId];
    oldToNewImg.set(oldImgId, newImages.length);
    newImages.push({
      name: img.name,
      mimeType: img.mimeType,
      bufferView: oldToNewBV.get(img.bufferView)
    });
  });

  const oldToNewTex = new Map();
  const newTextures = [];
  Array.from(usedTextures).sort((a, b) => a - b).forEach((oldTexId) => {
    const tex = srcGltf.textures[oldTexId];
    oldToNewTex.set(oldTexId, newTextures.length);
    newTextures.push({
      sampler: tex.sampler,
      source: oldToNewImg.get(tex.source)
    });
  });

  const oldToNewMat = new Map();
  const newMaterials = [];
  Array.from(usedMaterials).sort((a, b) => a - b).forEach((oldMatId) => {
    const mat = JSON.parse(JSON.stringify(srcGltf.materials[oldMatId]));
    oldToNewMat.set(oldMatId, newMaterials.length);
    if (mat.pbrMetallicRoughness) {
      if (mat.pbrMetallicRoughness.baseColorTexture) {
        mat.pbrMetallicRoughness.baseColorTexture.index = oldToNewTex.get(mat.pbrMetallicRoughness.baseColorTexture.index);
      }
      if (mat.pbrMetallicRoughness.metallicRoughnessTexture) {
        mat.pbrMetallicRoughness.metallicRoughnessTexture.index = oldToNewTex.get(mat.pbrMetallicRoughness.metallicRoughnessTexture.index);
      }
    }
    if (mat.normalTexture) {
      mat.normalTexture.index = oldToNewTex.get(mat.normalTexture.index);
    }
    newMaterials.push(mat);
  });

  const newMeshes = [];
  const nodeChildren = [];
  meshIndices.forEach((oldMeshId, idx) => {
    const m = srcGltf.meshes[oldMeshId];
    const newPrims = m.primitives.map((p) => {
      const newAttr = {};
      Object.entries(p.attributes).forEach(([k, v]) => {
        newAttr[k] = oldToNewAcc.get(v);
      });
      return {
        attributes: newAttr,
        indices: p.indices !== undefined ? oldToNewAcc.get(p.indices) : undefined,
        material: p.material !== undefined ? oldToNewMat.get(p.material) : undefined,
        mode: p.mode
      };
    });
    newMeshes.push({ name: m.name, primitives: newPrims });
    nodeChildren.push(idx + 1);
  });

  const rootNode = {
    name: assetNome,
    children: nodeChildren,
    translation: [transform.x, transform.y, transform.z],
    scale: [transform.scale, transform.scale, transform.scale]
  };

  const meshNodes = meshIndices.map((mi, idx) => ({
    name: `${assetNome}_part_${idx}`,
    mesh: idx
  }));

  const outGltf = {
    asset: { version: "2.0", generator: "VOID_OS Asset Slicer · O Arquiteto do Vazio" },
    scenes: [{ name: "Scene", nodes: [0] }],
    scene: 0,
    nodes: [rootNode, ...meshNodes],
    meshes: newMeshes,
    materials: newMaterials,
    textures: newTextures,
    images: newImages,
    accessors: newAccessors,
    bufferViews: newBufferViews,
    buffers: [{ byteLength: newBin.byteLength }]
  };

  const jsonStr = JSON.stringify(outGltf);
  const jsonPad = (4 - (Buffer.byteLength(jsonStr) % 4)) % 4;
  const jsonPadded = jsonStr + " ".repeat(jsonPad);
  const jsonBytes = Buffer.from(jsonPadded, "utf8");

  const glbLen = 12 + 8 + jsonBytes.length + 8 + newBin.length;
  const glbHeader = Buffer.alloc(12);
  glbHeader.write("glTF", 0, 4, "ascii");
  glbHeader.writeUInt32LE(2, 4);
  glbHeader.writeUInt32LE(glbLen, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBytes.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4);

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(newBin.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([glbHeader, jsonChunkHeader, jsonBytes, binChunkHeader, newBin]);
}

// 4. PADRÃO INICIAL DE CALIBRAÇÃO: A TORRE (TOWER)
console.log("\n--- [1] CALIBRAÇÃO DO PADRÃO ÂNCORA: A TORRE MEDIEVAL ---");
const towerIndices = [];
let tMin = [Infinity, Infinity, Infinity];
let tMax = [-Infinity, -Infinity, -Infinity];

srcGltf.meshes.forEach((m, idx) => {
  const prim = m.primitives[0];
  const acc = srcGltf.accessors[prim.attributes.POSITION];
  const cx = (acc.max[0] + acc.min[0]) / 2;
  const cz = (acc.max[2] + acc.min[2]) / 2;
  if (cx >= -27 && cx <= -13 && cz >= -25 && cz <= -11) {
    towerIndices.push(idx);
    for (let i = 0; i < 3; i++) {
      if (acc.min[i] < tMin[i]) tMin[i] = acc.min[i];
      if (acc.max[i] > tMax[i]) tMax[i] = acc.max[i];
    }
  }
});

const towerSpan = [tMax[0] - tMin[0], tMax[1] - tMin[1], tMax[2] - tMin[2]];
const towerCenter = [(tMax[0] + tMin[0]) / 2, (tMax[1] + tMin[1]) / 2, (tMax[2] + tMin[2]) / 2];

console.log(`• Malhas da Torre: ${towerIndices.length}`);
console.log(`• Dimensões Originais: W=${towerSpan[0].toFixed(1)}, H=${towerSpan[1].toFixed(1)}, D=${towerSpan[2].toFixed(1)}`);
console.log(`• Bounding Box Centro: [${towerCenter[0].toFixed(1)}, ${towerCenter[2].toFixed(1)}], Base Y=${tMin[1].toFixed(2)}`);

// Fator canônico: na grade de 20x20, a torre deve ocupar entre 16 e 17 unidades (80% da célula)
const targetTowerFootprint = 17.0;
const canonicalScale = +(targetTowerFootprint / Math.max(towerSpan[0], towerSpan[2])).toFixed(3);
console.log(`• Fator Canônico de Calibração: ${canonicalScale}x (Pegada Alvo: ${targetTowerFootprint} no tile de ${targetTileSize})`);

// 5. DEFINIÇÃO DAS ESTRUTURAS DO BIOMA
const definicoesPacks = [
  // A. ESTRUTURA ÂNCORA: TORRE DE VIGIA
  {
    id: "torre_vigia_floresta",
    nome: "Torre de Vigia Medieval",
    cat: "infra",
    tipo: "predio",
    tomo: 3,
    filtroMesh: (cx, cy, cz) => cx >= -27 && cx <= -13 && cz >= -25 && cz <= -11,
    desc: "Bastião fortificado de 3 andares em madeira e pedra. Visão de sentinela da Floresta Negra.",
    pop: 4,
    casta: "guardiao",
    corCasta: "#38bdf8",
    luz: [0, -18, 48, "#38bdf8"]
  },
  // B. CELEIRO / ARMAZÉM DE GRÃOS
  {
    id: "celeiro_graos_floresta",
    nome: "Celeiro Feudal de Provisões",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    filtroMesh: (cx, cy, cz) => cx >= 8 && cx <= 20 && cz >= -28 && cz <= -10,
    desc: "Armazém rústico de estocagem de madeira e provisões colhidas pelos servos.",
    pop: 2,
    casta: "colono",
    corCasta: "#fbbf24",
    luz: [0, -14, 32, "#fbbf24"]
  },
  // C. CASA ENXAIMEL / MORADIA DE COLONOS
  {
    id: "casa_enxaimel_floresta",
    nome: "Moradia Enxaimel da Floresta",
    cat: "infra",
    tipo: "predio",
    tomo: 2,
    filtroMesh: (cx, cy, cz) => cx >= -26 && cx <= -12 && cz >= 5 && cz <= 20,
    desc: "Habitação de dois pavimentos com telhado de telhas vermelhas e alpendre de carvalho.",
    pop: 3,
    casta: "colono",
    corCasta: "#10b981",
    luz: [0, -12, 28, "#f59e0b"]
  },
  // D. CABANA RÚSTICA / CELA SANTUÁRIO
  {
    id: "cabana_pioneira_floresta",
    nome: "Cabana Pioneira da Fronteira",
    cat: "infra",
    tipo: "predio",
    tomo: 1,
    filtroMesh: (cx, cy, cz) => cx >= -26 && cx <= -12 && cz >= -2 && cz <= 5,
    desc: "Cabana simples de madeira serrada com estacas de sustentação na borda da floresta.",
    pop: 1,
    casta: "colono",
    corCasta: "#10b981",
    luz: [0, -10, 22, "#f59e0b"]
  },
  // E. PISO MODULAR DE TÁBUAS
  {
    id: "piso_tabuas_floresta",
    nome: "Estrado de Tábuas de Madeira",
    cat: "aguas",
    tipo: "terreno",
    tomo: 1,
    filtroMesh: (cx, cy, cz, mat, mIdx) => mIdx === 9, // polySurface1604 (Laje pura 6x6)
    desc: "Pavimento modular de madeira tratada. Acelera os passos dos servos sobre o lodo.",
    ordemCusto: 120
  }
];

// 6. PROCESSAMENTO E EXPORTAÇÃO DOS ASSETS
console.log("\n--- [2] EXTRAÇÃO E RECENTRALIZAÇÃO DOS MODELOS (.GLB) ---");

const outPacksDir = path.resolve(outputBaseDir, biomaId);
fs.mkdirSync(path.join(outPacksDir, "infra"), { recursive: true });
fs.mkdirSync(path.join(outPacksDir, "natureza"), { recursive: true });
fs.mkdirSync(path.join(outPacksDir, "vias"), { recursive: true });

const catalogoBioma = {};

definicoesPacks.forEach((def) => {
  const meshIndices = [];
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];

  srcGltf.meshes.forEach((m, idx) => {
    const prim = m.primitives[0];
    const acc = srcGltf.accessors[prim.attributes.POSITION];
    const cx = (acc.max[0] + acc.min[0]) / 2;
    const cy = (acc.max[1] + acc.min[1]) / 2;
    const cz = (acc.max[2] + acc.min[2]) / 2;
    const mat = prim.material !== undefined ? srcGltf.materials[prim.material].name : "";

    if (def.filtroMesh(cx, cy, cz, mat, idx)) {
      meshIndices.push(idx);
      for (let i = 0; i < 3; i++) {
        if (acc.min[i] < min[i]) min[i] = acc.min[i];
        if (acc.max[i] > max[i]) max[i] = acc.max[i];
      }
    }
  });

  if (meshIndices.length === 0) {
    console.warn(`[!] Nenhuma malha correspondente para: ${def.id}`);
    return;
  }

  const sz = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const center = [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2];

  // Recentralização rigorosa: horizontal no centro (0,0) e vertical no piso absoluto (Y=0)
  const transform = {
    x: -center[0],
    y: -min[1],
    z: -center[2],
    scale: canonicalScale
  };

  const finalSize = [
    +(sz[0] * canonicalScale).toFixed(1),
    +(sz[1] * canonicalScale).toFixed(1),
    +(sz[2] * canonicalScale).toFixed(1)
  ];

  const subGlb = extractSubGLB(meshIndices, transform, def.id);
  const subFolder = def.cat === "infra" ? "infra" : (def.cat === "aguas" ? "vias" : "natureza");
  const fileName = `${def.id}.glb`;
  const relPath = `packs/${biomaId}/${subFolder}/${fileName}`;
  const outPath = path.join(outPacksDir, subFolder, fileName);

  fs.writeFileSync(outPath, subGlb);
  console.log(`✓ ${def.id.padEnd(26)} -> ${meshIndices.length.toString().padStart(2)} malhas | Dim: [${finalSize.join(" x ")}] | ${Math.round(subGlb.length / 1024)} KB`);

  // Registro no Catálogo do Bioma
  catalogoBioma[def.id] = {
    id: def.id,
    nome: def.nome,
    cat: def.cat,
    tipo: def.tipo,
    tomo: def.tomo,
    altura: Math.round(finalSize[1]),
    desc: def.desc,
    ato: "Ato I · Floresta Negra",
    glb: relPath,
    colisor: [finalSize[0], finalSize[1], finalSize[2]],
    ordemCusto: (def.tomo || 1) * 150
  };
  if (def.pop) catalogoBioma[def.id].pop = def.pop;
  if (def.casta) catalogoBioma[def.id].casta = def.casta;
  if (def.corCasta) catalogoBioma[def.id].corCasta = def.corCasta;
  if (def.luz) catalogoBioma[def.id].luz = def.luz;
});

// 7. EXTRAÇÃO DAS 10 ÁRVORES DA FLORESTA NEGRA (BARK_MAT)
console.log("\n--- [3] EXTRAÇÃO DAS 10 ÁRVORES DA FLORESTA NEGRA ---");
let treeCount = 0;
srcGltf.meshes.forEach((m, idx) => {
  const prim = m.primitives[0];
  if (prim.material !== undefined && srcGltf.materials[prim.material].name === "Bark_MAT") {
    treeCount++;
    const acc = srcGltf.accessors[prim.attributes.POSITION];
    const sz = [acc.max[0] - acc.min[0], acc.max[1] - acc.min[1], acc.max[2] - acc.min[2]];
    const center = [(acc.max[0] + acc.min[0]) / 2, (acc.max[1] + acc.min[1]) / 2, (acc.max[2] + acc.min[2]) / 2];

    const treeId = `arvore_floresta_${treeCount.toString().padStart(2, "0")}`;
    const transform = {
      x: -center[0],
      y: -acc.min[1],
      z: -center[2],
      scale: canonicalScale
    };

    const finalSize = [
      +(sz[0] * canonicalScale).toFixed(1),
      +(sz[1] * canonicalScale).toFixed(1),
      +(sz[2] * canonicalScale).toFixed(1)
    ];

    const treeGlb = extractSubGLB([idx], transform, treeId);
    const fileName = `${treeId}.glb`;
    const relPath = `packs/${biomaId}/natureza/${fileName}`;
    const outPath = path.join(outPacksDir, "natureza", fileName);

    fs.writeFileSync(outPath, treeGlb);
    console.log(`✓ ${treeId.padEnd(26)} -> Dim: [${finalSize.join(" x ")}] | ${Math.round(treeGlb.length / 1024)} KB`);

    catalogoBioma[treeId] = {
      id: treeId,
      nome: `Carvalho da Floresta #${treeCount}`,
      cat: "natureza",
      tipo: "objeto",
      tomo: 1,
      altura: Math.round(finalSize[1]),
      desc: "Árvore de madeira densa nativa do Ato I. Fonte contínua de provisões e lenha.",
      ato: "Ato I · Floresta Negra",
      glb: relPath,
      colisor: [finalSize[0], finalSize[1], finalSize[2]],
      recurso: "madeira",
      cargasFlora: 3,
      ordemCusto: 80
    };
  }
});

// 8. GRAVAÇÃO DO CATÁLOGO INDEPENDENTE DO BIOMA
const catJsPath = path.resolve("apps/town-builder/js/data", `catalogo_${biomaId}.js`);
const catJsonPath = path.resolve("apps/town-builder/js/data", `catalogo_${biomaId}.json`);

const exportJs = `/**
 * VOID_OS · CATÁLOGO INDEPENDENTE: ATO I (FLORESTA NEGRA)
 * Gerado automaticamente pela Forja de Assets (tools/fatiador_biomas.mjs).
 * Padrão Âncora: Torre Medieval calibrada para o grid de ${targetTileSize}x${targetTileSize}.
 */

export const CATALOGO_${biomaId.toUpperCase()} = ${JSON.stringify(catalogoBioma, null, 2)};
`;

fs.writeFileSync(catJsPath, exportJs, "utf8");
fs.writeFileSync(catJsonPath, JSON.stringify(catalogoBioma, null, 2), "utf8");

console.log("\n==================================================================");
console.log(`✓ FATIAMENTO CONCLUÍDO COM SUCESSO!`);
console.log(`• Total de Assets Gerados: ${Object.keys(catalogoBioma).length}`);
console.log(`• Catálogo JS:   ${catJsPath}`);
console.log(`• Catálogo JSON: ${catJsonPath}`);
console.log("==================================================================");
