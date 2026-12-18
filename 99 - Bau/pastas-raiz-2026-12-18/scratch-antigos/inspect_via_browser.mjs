import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'networkidle2' });

  const result = await page.evaluate(async () => {
    const fbxLoader = new THREE.FBXLoader();

    const loadAndInspect = (url) => {
      return new Promise((resolve) => {
        fbxLoader.load(url, (group) => {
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
            tracksCount: a.tracks.length
          }));

          resolve({
            url,
            meshesCount: meshes.length,
            meshes,
            skinnedMeshesCount: skinnedMeshes.length,
            skinnedMeshes,
            hasSkinMesh: meshes.length > 0 || skinnedMeshes.length > 0,
            bonesCount: bones.length,
            sampleBones: bones.slice(0, 5),
            animations: anims
          });
        }, undefined, (err) => {
          resolve({ url, error: String(err) });
        });
      });
    };

    const files = [
      './assets/characters/animations/anim_walk.fbx',
      './assets/characters/animations/anim_idle.fbx',
      './assets/characters/animations/anim_attack.fbx',
      './assets/characters/animations/anim_work.fbx',
      './assets/characters/animations/anim_death.fbx',
      './assets/characters/animations/candidates/Walking.fbx'
    ];

    const results = [];
    for (const f of files) {
      results.push(await loadAndInspect(f));
    }
    return results;
  });

  console.log(JSON.stringify(result, null, 2));
  await browser.close();
})();
