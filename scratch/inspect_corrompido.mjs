import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof THREE !== 'undefined' && THREE.FBXLoader);

  const result = await page.evaluate(async () => {
    const fbxLoader = new THREE.FBXLoader();

    return new Promise((resolve) => {
      fbxLoader.load('./assets/characters/animations/candidates/corrompido_walk.fbx', (group) => {
        let meshes = [];
        let skinnedMeshes = [];
        let bones = [];

        group.traverse(child => {
          if (child.isSkinnedMesh) {
            skinnedMeshes.push({
              name: child.name,
              vertices: child.geometry?.attributes?.position?.count || 0
            });
          } else if (child.isMesh) {
            meshes.push({
              name: child.name,
              vertices: child.geometry?.attributes?.position?.count || 0
            });
          } else if (child.isBone) {
            bones.push(child.name);
          }
        });

        const anims = (group.animations || []).map(a => ({
          name: a.name,
          duration: a.duration.toFixed(2) + 's',
          tracksCount: a.tracks.length,
          sampleTracks: a.tracks.slice(0, 8).map(t => t.name)
        }));

        resolve({
          meshesCount: meshes.length,
          meshes,
          skinnedMeshesCount: skinnedMeshes.length,
          skinnedMeshes,
          hasSkinMesh: meshes.length > 0 || skinnedMeshes.length > 0,
          bonesCount: bones.length,
          sampleBones: bones.slice(0, 10),
          animations: anims
        });
      }, undefined, (err) => resolve({ error: String(err) }));
    });
  });

  console.log('--- Corrompido Walk Inspeção ---');
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
})();
