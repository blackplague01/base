import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-web-security']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('console', msg => console.log('[BROWSER CONSOLE]', msg.type(), msg.text()));
  page.on('pageerror', err => console.error('[BROWSER ERROR]', err.message));

  await page.goto('http://192.168.15.42:8080/apps/town-builder/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const el = document.getElementById('menuPrincipalVazio');
    return el && el.classList.contains('ativo');
  }, { timeout: 60000 });

  await page.click('#btnMenuRetomarDominio');
  await new Promise(r => setTimeout(r, 800));
  await page.click('#btnAdentrarDominioFinal');

  await new Promise(r => setTimeout(r, 4000));

  const engineState = await page.evaluate(() => {
    const t = window.ThreeMapEngine;
    if (!t) return { erro: 'ThreeMapEngine inexistente' };
    return {
      isInitialized: t.isInitialized,
      hasLighting: !!t.lighting,
      lightingInit: t.lighting ? t.lighting.isInitialized : false,
      sceneChildren: t.scene ? t.scene.children.length : 0,
      cameraPos: t.camera ? { x: t.camera.position.x, y: t.camera.position.y, z: t.camera.position.z } : null,
      calls: t.renderer ? t.renderer.info.render.calls : 0
    };
  });
  console.log('ENGINE STATE:', JSON.stringify(engineState, null, 2));

  await page.screenshot({ path: 'apps/town-builder/tests/prova_debug.png' });

  await browser.close();
  process.exit(0);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
