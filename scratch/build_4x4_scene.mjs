import fs from 'node:fs';
import * as THREE from '../04 - Estacao/consola/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../04 - Estacao/consola/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from '../04 - Estacao/consola/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import { DioramaComposer } from '../apps/fbx-forge/js/engine/DioramaComposer.js';
import { FootprintValidator } from '../apps/fbx-forge/js/core/FootprintValidator.js';

// Polyfill FileReader
globalThis.FileReader = class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      if (typeof this.onload === 'function') this.onload({ target: this });
      if (typeof this.onloadend === 'function') this.onloadend({ target: this });
    }).catch(err => {
      if (typeof this.onerror === 'function') this.onerror(err);
      if (typeof this.onloadend === 'function') this.onloadend({ target: this });
    });
  }
};

async function execute() {
  console.log('[1/4] Lendo arquivo original arvore_floresta_02.glb...');
  const buf = fs.readFileSync('apps/town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_02.glb');
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(ab, '', resolve, reject);
  });

  let sourceMesh = null;
  gltf.scene.traverse((child) => {
    if (child.isMesh && !sourceMesh) {
      sourceMesh = child;
    }
  });

  if (!sourceMesh) throw new Error('Nenhuma malha encontrada em arvore_floresta_02.glb');

  console.log('[2/4] Normalizando geometria e assentando no solo Y=0...');
  const geom = sourceMesh.geometry.clone();
  geom.computeBoundingBox();
  const center = geom.boundingBox.getCenter(new THREE.Vector3());
  const minY = geom.boundingBox.min.y;
  geom.translate(-center.x, -minY, -center.z);
  geom.computeBoundingBox();

  const treeMesh = new THREE.Mesh(geom, sourceMesh.material.clone());
  treeMesh.name = 'tronco_folhas_freixo';

  console.log('[3/4] Compondo a Micro-Cena 4x4 no DioramaComposer...');
  const composer = new DioramaComposer();

  // 1. Árvore Central Majestosa
  composer.addPiece('freixo_ancestral_mestre', treeMesh, {
    dx: 0,
    dy: 0,
    dz: -0.5,
    rotY: 0,
    scale: 0.92,
    category: 'NATUREZA'
  });

  // 2. Árvore Satélite Esquerda
  composer.addPiece('freixo_satelite_esquerda', treeMesh, {
    dx: -2.1,
    dy: 0,
    dz: 1.3,
    rotY: 1.85,
    scale: 0.60,
    category: 'NATUREZA'
  });

  // 3. Árvore Jovem Direita
  composer.addPiece('freixo_jovem_direita', treeMesh, {
    dx: 1.9,
    dy: 0,
    dz: 0.9,
    rotY: 3.4,
    scale: 0.48,
    category: 'NATUREZA'
  });

  const dioramaGroup = composer.assembleDioramaGroup('arvore_floresta_02');
  const metrics = FootprintValidator.analyze(dioramaGroup);

  console.log('--- MÉTRICAS DA MICRO-CENA 4X4 ---');
  console.log(`• Peças: ${dioramaGroup.children.length}`);
  console.log(`• Dimensões: ${metrics.width.toFixed(2)}m (X) × ${metrics.height.toFixed(2)}m (Y) × ${metrics.depth.toFixed(2)}m (Z)`);
  console.log(`• minY: ${metrics.minY.toFixed(4)}m (Grounded: ${metrics.isGrounded})`);
  console.log(`• Footprint Recomendado: ${metrics.recommendedFootprint}`);

  console.log('[4/4] Exportando GLB binário...');
  const exporter = new GLTFExporter();
  
  // Usar exportação JSON / binária direta
  const glbResult = await new Promise((resolve, reject) => {
    try {
      exporter.parse(
        dioramaGroup,
        (res) => resolve(res),
        (err) => reject(err),
        { binary: true, embedImages: true }
      );
    } catch (e) {
      reject(e);
    }
  });

  const outBuf = Buffer.from(glbResult);
  fs.writeFileSync('apps/town-builder/assets/packs/ato1_floresta/natureza/arvore_floresta_02.glb', outBuf);
  console.log(`🔥 SUCESSO! arvore_floresta_02.glb gravado em disco (${outBuf.length} bytes).`);
}

execute().catch((err) => {
  console.error('❌ ERRO:', err);
  process.exit(1);
});
