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
  await new Promise(r => setTimeout(r, 3000));

  console.log('Instanciando Nexus, Tower, Sawmill e Iron Gate no mapa...');
  const res = await page.evaluate(async () => {
    const tEngine = window.ThreeMapEngine;
    // Coloca os itens no grid no centro da tela
    if (window.grid) {
      window.grid[10][10].objeto = 'nexus';
      window.grid[10][12].objeto = 'tower';
      window.grid[12][10].objeto = 'sawmill';
      window.grid[12][12].objeto = 'iron_gate';
      tEngine.syncGrid(window.grid);
      tEngine.markDirty(3000);
    }
    await new Promise(r => setTimeout(r, 2000));

    // Verifica se os objetos 3D foram criados no edificiosGroup
    const edificios = [];
    tEngine.edificiosGroup.traverse(child => {
      if (child.isMesh && child.userData && child.userData.objetoId) {
        edificios.push({
          id: child.userData.objetoId,
          gx: child.userData.gx,
          gy: child.userData.gy,
          castShadow: child.castShadow,
          visible: child.visible,
          polys: child.geometry?.index ? child.geometry.index.count / 3 : 0
        });
      }
    });

    return {
      totalEdificiosMeshes: edificios.length,
      edificios: edificios.slice(0, 10),
      calls: tEngine.renderer.info.render.calls,
      triangles: tEngine.renderer.info.render.triangles
    };
  });

  console.log('Resultado da instanciação no mapa:', JSON.stringify(res, null, 2));

  await page.screenshot({ path: 'apps/town-builder/tests/prova_nexus_no_mapa.png' });
  console.log('Screenshot salva em apps/town-builder/tests/prova_nexus_no_mapa.png');

  await browser.close();
})();
