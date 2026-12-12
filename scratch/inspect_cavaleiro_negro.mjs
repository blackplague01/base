import fs from 'fs';

const filePath = 'C:\\Users\\marcu\\Downloads\\cavaleiro_negro.glb';

try {
  const buffer = fs.readFileSync(filePath);
  console.log(`Tamanho do arquivo: ${(buffer.length / 1024 / 1024).toFixed(2)} MB (${buffer.length} bytes)`);

  const magic = buffer.toString('utf8', 0, 4);
  const version = buffer.readUInt32LE(4);
  const totalLength = buffer.readUInt32LE(8);

  console.log(`GLB Magic: ${magic}, Version: ${version}, Total Length: ${totalLength}`);

  const jsonChunkLength = buffer.readUInt32LE(12);
  const jsonChunkType = buffer.toString('utf8', 16, 20);

  const jsonString = buffer.toString('utf8', 20, 20 + jsonChunkLength);
  const gltf = JSON.parse(jsonString);

  console.log('\n--- 🧬 ESTRUTURA DO GLB (CAVALEIRO NEGRO) ---');
  console.log(`Gerador: ${gltf.asset?.generator || 'Desconhecido'}`);
  console.log(`Versão Asset: ${gltf.asset?.version || 'Desconhecida'}`);

  console.log(`\n🎭 ANIMAÇÕES (${gltf.animations?.length || 0}):`);
  if (gltf.animations && gltf.animations.length > 0) {
    gltf.animations.forEach((anim, i) => {
      console.log(`  [${i}] Nome: "${anim.name || 'sem_nome'}", Canais: ${anim.channels?.length || 0}, Samplers: ${anim.samplers?.length || 0}`);
    });
  } else {
    console.log('  ⚠️ NENHUMA ANIMAÇÃO EMBUTIDA ENCONTRADA!');
  }

  console.log(`\n🦴 ESQUELETOS / SKINS (${gltf.skins?.length || 0}):`);
  if (gltf.skins && gltf.skins.length > 0) {
    gltf.skins.forEach((skin, i) => {
      console.log(`  [${i}] Nome: "${skin.name || 'skin'}", Quantidade de Bones/Joints: ${skin.joints?.length || 0}`);
      if (skin.skeleton !== undefined) {
        console.log(`      Root Skeleton Node Index: ${skin.skeleton}`);
      }
    });
  }

  console.log(`\n📦 MALHAS / MESHES (${gltf.meshes?.length || 0}):`);
  if (gltf.meshes) {
    gltf.meshes.forEach((m, i) => {
      console.log(`  [${i}] "${m.name || 'mesh'}" - Primitivas: ${m.primitives?.length}`);
    });
  }

  console.log(`\n🎨 MATERIAIS (${gltf.materials?.length || 0}):`);
  if (gltf.materials) {
    gltf.materials.forEach((mat, i) => {
      console.log(`  [${i}] "${mat.name || 'mat'}"`);
    });
  }

  console.log(`\n🌳 NÓS (${gltf.nodes?.length || 0}):`);
  if (gltf.nodes) {
    gltf.nodes.slice(0, 10).forEach((n, i) => {
      console.log(`  Node [${i}]: "${n.name || 'unnamed'}" (mesh: ${n.mesh}, skin: ${n.skin})`);
    });
  }

} catch (err) {
  console.error('Erro ao ler GLB:', err);
}
