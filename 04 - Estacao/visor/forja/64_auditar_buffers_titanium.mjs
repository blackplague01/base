import fs from 'node:fs';

const buf = fs.readFileSync('C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\assets\\raven_v3.glb');
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));

console.log('BufferViews count:', gltf.bufferViews.length);
console.log('Images count:', (gltf.images || []).length);
let imgBytesTotal = 0;
for (const img of gltf.images || []) {
  const bv = gltf.bufferViews[img.bufferView];
  const kb = bv ? (bv.byteLength / 1024).toFixed(1) : '0';
  imgBytesTotal += bv ? bv.byteLength : 0;
  console.log(`  Img ${img.name || 'sem nome'} (${img.mimeType}): ${kb} KB`);
}
console.log('Total Imagens:', (imgBytesTotal / (1024 * 1024)).toFixed(2), 'MB');
console.log('Total Buffers:', (gltf.buffers[0].byteLength / (1024 * 1024)).toFixed(2), 'MB');
