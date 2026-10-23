import { readFileSync } from 'node:fs';

const caminho = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\assets\\raven_v3.glb';
const buf = readFileSync(caminho);

console.log('=== TESTE DE MORPH TARGETS NO GLB ===');
console.log('Tamanho do GLB em disco:', (buf.length / (1024 * 1024)).toFixed(2), 'MB');

// Ler cabeçalho
const magic = buf.toString('utf8', 0, 4);
const version = buf.readUInt32LE(4);
const length = buf.readUInt32LE(8);
const jsonLen = buf.readUInt32LE(12);
const jsonType = buf.toString('utf8', 16, 20);
const jsonStr = buf.toString('utf8', 20, 20 + jsonLen);
const gltf = JSON.parse(jsonStr);

console.log('GLTF JSON carregado. Versão:', version);
for (const m of gltf.meshes || []) {
  console.log(`\nMesh: ${m.name}`);
  const extras = m.extras || {};
  const tns = extras.targetNames || [];
  console.log(`  TargetNames count: ${tns.length}`);
  if (tns.length > 0) {
    console.log(`  Amostra:`, tns.slice(0, 15));
  }
}
