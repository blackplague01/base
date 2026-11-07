import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  await page.goto('http://192.168.15.42:8080/apps/town-builder/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));

  console.log('Avançando pelo menu inicial do Trono...');
  await page.evaluate(() => {
    const btnRetomar = document.getElementById('btnMenuRetomarDominio');
    if (btnRetomar) btnRetomar.click();
    const btnAdentrar = document.getElementById('btnAdentrarDominioFinal');
    if (btnAdentrar) btnAdentrar.click();
    const loading = document.getElementById('telaCarregamentoVazio');
    if (loading) loading.style.display = 'none';
    const menu = document.getElementById('menuPrincipalVazio');
    if (menu) menu.style.display = 'none';
  });

  await new Promise(r => setTimeout(r, 4000));

  console.log('Instanciando Nexus, Tower, Sawmill e Iron Gate no mapa...');
  const res = await page.evaluate(async () => {
    const tEngine = window.ThreeMapEngine;
    if (!tEngine) return { erro: 'Sem ThreeMapEngine' };

    // Insere no grid
    if (window.grid) {
      window.grid[10][10].objeto = 'nexus';
      window.grid[10][12].objeto = 'tower';
      window.grid[12][10].objeto = 'sawmill';
      window.grid[12][12].objeto = 'iron_gate';
      tEngine.syncGrid(window.grid);
      tEngine.markDirty(3000);
    }

    await new Promise(r => setTimeout(r, 2500));

    // Contagem de edifícios na cena Three.js
    const edificios = [];
    tEngine.edificiosGroup.traverse(child => {
      if (child.isMesh) {
        edificios.push({
          nome: child.name,
          objetoId: child.userData?.objetoId || child.parent?.userData?.objetoId,
          polys: child.geometry?.index ? child.geometry.index.count / 3 : (child.geometry?.attributes?.position?.count || 0) / 3,
          castShadow: child.castShadow,
          receiveShadow: child.receiveShadow
        });
      }
    });

    return {
      totalMeshesEdificios: edificios.length,
      edificios: edificios.slice(0, 15),
      infoCalls: tEngine.renderer.info.render.calls,
      infoTriangles: tEngine.renderer.info.render.triangles
    };
  });

  console.log('Resultado no mapa:', JSON.stringify(res, null, 2));

  await page.screenshot({ path: 'apps/town-builder/tests/prova_jogo_com_nexus.png' });
  console.log('Screenshot salva em apps/town-builder/tests/prova_jogo_com_nexus.png');

  await browser.close();
})();
