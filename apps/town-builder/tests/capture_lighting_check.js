import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-web-security']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  console.log('1. Conectando ao Macbunto...');
  await page.goto('http://192.168.15.42:8080/apps/town-builder/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 35000 });

  console.log('2. Aguardando menu principal...');
  await page.waitForFunction(() => {
    const el = document.getElementById('menuPrincipalVazio');
    return el && el.classList.contains('ativo');
  }, { timeout: 60000 });

  console.log('3. Adentrando domínio...');
  await page.click('#btnMenuRetomarDominio');
  await new Promise(r => setTimeout(r, 800));
  await page.click('#btnAdentrarDominioFinal');

  console.log('4. Aguardando cena 3D inicializar...');
  await page.waitForFunction(() => {
    return typeof window.isJogoIniciado === 'function' && window.isJogoIniciado() === true;
  }, { timeout: 20000 });

  // Aguarda drenagem total do sangue e estabilização de FPS do ThreeMapEngine
  await new Promise(r => setTimeout(r, 3500));

  console.log('5. Capturando screenshot da iluminação calibrada...');
  await page.screenshot({ path: 'apps/town-builder/tests/prova_iluminacao_calibrada.png' });
  console.log('✓ Screenshot salva em apps/town-builder/tests/prova_iluminacao_calibrada.png');

  await browser.close();
  process.exit(0);
})().catch(err => {
  console.error('Falha na captura:', err);
  process.exit(1);
});
