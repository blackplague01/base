import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  await page.goto('http://192.168.15.42:8080/apps/town-builder/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => !!window.ThreeMapEngine && !!window.FBXModelManager, { timeout: 15000 });

  console.log('Precarregando os modelos...');
  await page.evaluate(async () => {
    await Promise.all([
      window.FBXModelManager.loadModel('nexus'),
      window.FBXModelManager.loadModel('tower'),
      window.FBXModelManager.loadModel('sawmill'),
      window.FBXModelManager.loadModel('iron_gate')
    ]);
  });

  console.log('Instanciando no ThreeMapEngine via updateBuildingTile...');
  const res = await page.evaluate(async () => {
    const tEngine = window.ThreeMapEngine;
    tEngine.updateBuildingTile(10, 10, 'nexus', 1, 0);
    tEngine.updateBuildingTile(10, 13, 'tower', 1, 0);
    tEngine.updateBuildingTile(13, 10, 'sawmill', 1, 0);
    tEngine.updateBuildingTile(13, 13, 'iron_gate', 1, 0);
    tEngine.markDirty(3000);

    // Força 5 renders para medir
    for (let i = 0; i < 5; i++) {
      tEngine.render(0.016, false, 0);
      await new Promise(r => requestAnimationFrame(r));
    }

    const info = tEngine.renderer.info;
    const meshesNaCena = [];
    tEngine.edificiosGroup.traverse(c => {
      if (c.isMesh && c.userData && c.userData.objetoId) {
        meshesNaCena.push({
          nome: c.name,
          objetoId: c.userData.objetoId,
          gx: c.userData.gx,
          gy: c.userData.gy,
          polys: c.geometry?.index ? c.geometry.index.count / 3 : 0,
          castShadow: c.castShadow,
          receiveShadow: c.receiveShadow,
          visible: c.visible
        });
      }
    });

    return {
      totalMeshesEdificios: meshesNaCena.length,
      edificiosInstanciados: meshesNaCena,
      drawCalls: info.render.calls,
      triangles: info.render.triangles
    };
  });

  console.log('Resultado da instanciação direta:', JSON.stringify(res, null, 2));

  await page.screenshot({ path: 'apps/town-builder/tests/prova_instanciacao_direta.png' });
  console.log('Screenshot salva em apps/town-builder/tests/prova_instanciacao_direta.png');

  await browser.close();
})();
