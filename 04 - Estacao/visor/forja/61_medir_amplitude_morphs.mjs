import fs from 'node:fs';

const buf = fs.readFileSync('C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\assets\\raven_v3.glb');
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));

const meshGen9 = gltf.meshes.find(m => m.name === 'Genesis9');
const names = meshGen9.extras.targetNames;
const primFace = meshGen9.primitives[2];
console.log('Total targets na primitiva de rosto:', primFace.targets.length);
primFace.targets.forEach((t, i) => {
  const acc = gltf.accessors[t.POSITION];
  const maxAbs = Math.max(...acc.min.map(Math.abs), ...acc.max.map(Math.abs));
  console.log(`Target ${i.toString().padStart(2, ' ')} (${names[i]}): maxAbs = ${(maxAbs * 1000).toFixed(2)}mm`);
});
