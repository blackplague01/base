import fs from 'fs';
import * as THREE from '../apps/dungeon/node_modules/three/build/three.module.js';
import { FBXLoader } from '../apps/dungeon/node_modules/three/examples/jsm/loaders/FBXLoader.js';

global.THREE = THREE;

function inspectFBX(filePath) {
  const buffer = fs.readFileSync(filePath);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);

  const loader = new FBXLoader();
  const group = loader.parse(arrayBuffer, '');

  let meshes = [];
  let skinnedMeshes = [];
  let bones = [];

  group.traverse((child) => {
    if (child.isSkinnedMesh) {
      skinnedMeshes.push({
        name: child.name,
        vertices: child.geometry.attributes.position ? child.geometry.attributes.position.count : 0
      });
    } else if (child.isMesh) {
      meshes.push({
        name: child.name,
        vertices: child.geometry.attributes.position ? child.geometry.attributes.position.count : 0
      });
    } else if (child.isBone) {
      bones.push(child.name);
    }
  });

  const anims = (group.animations || []).map(a => ({
    name: a.name,
    duration: a.duration,
    tracksCount: a.tracks.length
  }));

  return {
    filePath,
    sizeBytes: buffer.length,
    sizeKB: (buffer.length / 1024).toFixed(2),
    hasSkinMesh: skinnedMeshes.length > 0 || meshes.length > 0,
    meshes,
    skinnedMeshes,
    bonesCount: bones.length,
    sampleBones: bones.slice(0, 5),
    animations: anims
  };
}

console.log('--- Inspecionando anim_walk.fbx ---');
console.log(JSON.stringify(inspectFBX('apps/dungeon/assets/characters/animations/anim_walk.fbx'), null, 2));

console.log('\n--- Inspecionando corrompido_walk.fbx ---');
console.log(JSON.stringify(inspectFBX('C:/Users/marcu/Documents/novo-projeto-de-jogo/WHISPER-GODOT/npcs/animation/male/locomotion/corrompido_walk.fbx'), null, 2));

console.log('\n--- Inspecionando anim_attack.fbx ---');
console.log(JSON.stringify(inspectFBX('apps/dungeon/assets/characters/animations/anim_attack.fbx'), null, 2));
