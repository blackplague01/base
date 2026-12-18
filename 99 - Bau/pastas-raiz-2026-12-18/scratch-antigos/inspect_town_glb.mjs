import fs from 'fs';

const buf = fs.readFileSync('./apps/fbx-forge/data/low_poly_small_town.glb');
// GLB header: magic (4), version (4), length (4)
// Chunk 0: chunkLength (4), chunkType (4), chunkData
const jsonLength = buf.readUInt32LE(12);
const jsonType = buf.toString('ascii', 16, 20);
console.log('GLB jsonType:', jsonType, 'jsonLength:', jsonLength);

const jsonStr = buf.toString('utf8', 20, 20 + jsonLength);
const gltf = JSON.parse(jsonStr);

console.log('Nodes count:', gltf.nodes?.length);
console.log('Meshes count:', gltf.meshes?.length);

const nodesByName = {};
gltf.nodes.forEach((n, idx) => {
  if (n.name) nodesByName[n.name] = { idx, mesh: n.mesh, children: n.children };
});

console.log('Named nodes (sample 60):', Object.keys(nodesByName).slice(0, 60));
fs.writeFileSync('./scratch/town_nodes.json', JSON.stringify(nodesByName, null, 2));
console.log('Saved to ./scratch/town_nodes.json');
