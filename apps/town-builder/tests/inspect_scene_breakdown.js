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
  await new Promise(r => setTimeout(r, 4000));

  const relatorio = await page.evaluate(() => {
    const tEngine = window.ThreeMapEngine;
    if (!tEngine || !tEngine.scene) return { erro: 'Sem cena' };

    const contagemPorTipo = {};
    const detalhesMeshes = [];

    tEngine.scene.traverse((obj) => {
      if (obj.isMesh) {
        const poly = obj.geometry?.index ? obj.geometry.index.count / 3 : (obj.geometry?.attributes?.position?.count || 0) / 3;
        const mat = Array.isArray(obj.material) ? obj.material.map(m => m.name || m.type).join('+') : (obj.material?.name || obj.material?.type || 'sem_mat');
        const pai = obj.parent?.name || 'sem_pai';
        const idObj = obj.userData?.objetoId || obj.parent?.userData?.objetoId || 'sem_id';
        
        const chave = `${idObj} | ${obj.name} | ${pai}`;
        contagemPorTipo[chave] = (contagemPorTipo[chave] || 0) + 1;

        detalhesMeshes.push({
          idObj,
          nome: obj.name,
          parent: pai,
          material: mat,
          polys: Math.round(poly),
          castShadow: obj.castShadow,
          receiveShadow: obj.receiveShadow,
          visible: obj.visible
        });
      }
    });

    detalhesMeshes.sort((a, b) => b.polys - a.polys);

    // Agrupa por idObj
    const agrupadoId = {};
    for (const d of detalhesMeshes) {
      if (!agrupadoId[d.idObj]) agrupadoId[d.idObj] = { count: 0, totalPolys: 0, sampleName: d.nome, castShadowCount: 0 };
      agrupadoId[d.idObj].count++;
      agrupadoId[d.idObj].totalPolys += d.polys;
      if (d.castShadow) agrupadoId[d.idObj].castShadowCount++;
    }

    return {
      totalMeshes: detalhesMeshes.length,
      topMeshes: detalhesMeshes.slice(0, 15),
      agrupadoId
    };
  });

  console.log('--- RELATÓRIO DE CENA ---');
  console.log('Total de Meshes na cena:', relatorio.totalMeshes);
  console.log('Top 15 Meshes mais pesadas:', JSON.stringify(relatorio.topMeshes, null, 2));
  console.log('Agrupado por Objeto ID:', JSON.stringify(relatorio.agrupadoId, null, 2));

  await browser.close();
})();
