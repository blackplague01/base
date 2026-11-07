import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  const logs = [];
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => logs.push(`[PAGE_ERROR] ${err.message}`));

  console.log('Navegando para o Town Builder...');
  await page.goto('http://192.168.15.42:8080/apps/town-builder/', { waitUntil: 'domcontentloaded', timeout: 30000 });

  await page.waitForFunction(() => !!window.ThreeMapEngine && !!window.FBXModelManager, { timeout: 15000 });
  await new Promise(r => setTimeout(r, 4000));

  console.log('Testando carregamento do Nexus, Tower, Sawmill, Iron Gate no FBXModelManager...');
  const resultadosCarga = await page.evaluate(async () => {
    const ids = ['nexus', 'tower', 'sawmill', 'iron_gate'];
    const status = {};
    for (const id of ids) {
      try {
        const res = await window.FBXModelManager.loadModel(id);
        if (res && res.fbxObject) {
          let meshCount = 0;
          let polyCount = 0;
          res.fbxObject.traverse(c => {
            if (c.isMesh) {
              meshCount++;
              if (c.geometry && c.geometry.index) polyCount += c.geometry.index.count / 3;
              else if (c.geometry && c.geometry.attributes.position) polyCount += c.geometry.attributes.position.count / 3;
            }
          });
          status[id] = { sucesso: true, fileName: res.fileName, meshes: meshCount, polys: polyCount };
        } else {
          status[id] = { sucesso: false, erro: 'loadModel retornou null' };
        }
      } catch (e) {
        status[id] = { sucesso: false, erro: e.message };
      }
    }
    return status;
  });
  console.log('Status dos modelos novos:', JSON.stringify(resultadosCarga, null, 2));

  console.log('Medindo Performance de Renderização (Draw Calls, Triângulos, FPS)...');
  const metricas = await page.evaluate(async () => {
    const tEngine = window.ThreeMapEngine;
    if (!tEngine || !tEngine.renderer) return { erro: 'ThreeMapEngine ou renderer não encontrado' };
    
    // Deixa renderizar 60 frames medindo tempo
    const info = tEngine.renderer.info;
    const start = performance.now();
    let frames = 0;
    while (performance.now() - start < 2000) {
      frames++;
      await new Promise(r => requestAnimationFrame(r));
    }
    const elapsed = (performance.now() - start) / 1000;
    return {
      fps: (frames / elapsed).toFixed(1),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures
    };
  });
  console.log('Métricas de Performance:', JSON.stringify(metricas, null, 2));

  await page.screenshot({ path: 'apps/town-builder/tests/prova_nexus_fps.png' });
  console.log('Screenshot salva em apps/town-builder/tests/prova_nexus_fps.png');

  if (logs.some(l => l.includes('PAGE_ERROR') || l.includes('TypeError'))) {
    console.log('Erros detectados no console:');
    console.log(logs.filter(l => l.includes('PAGE_ERROR') || l.includes('error') || l.includes('TypeError')).slice(0, 10).join('\n'));
  }

  await browser.close();
})();
