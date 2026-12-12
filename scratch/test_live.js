const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true }); // Typical mobile viewport

  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  page.on('pageerror', err => {
    errors.push(err.toString());
  });

  const url = 'http://192.168.15.42:8080/apps/town-builder/?t=' + Date.now();
  console.log('Navigating to', url);
  const resp = await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
  console.log('HTTP Status:', resp.status());

  await new Promise(r => setTimeout(r, 1500));

  const state = await page.evaluate(() => {
    const modal = document.getElementById('modalSnapshot');
    const modalDisplay = modal ? window.getComputedStyle(modal).display : 'not_found';
    const canvas = document.getElementById('isometricCanvas');
    const canvasW = canvas ? canvas.width : 0;
    const canvasH = canvas ? canvas.height : 0;
    const tickerM = document.getElementById('recursosMobileTopo');
    const tickerDisplay = tickerM ? window.getComputedStyle(tickerM).display : 'not_found';
    const fitaAcao = document.getElementById('fitaAcaoInferior');
    const fitaDisplay = fitaAcao ? window.getComputedStyle(fitaAcao).display : 'not_found';
    const curTomo = document.getElementById('mCurTomo')?.textContent;
    const criaturas = document.getElementById('mCriaturas')?.textContent;

    return {
      modalDisplay,
      canvasW,
      canvasH,
      tickerDisplay,
      fitaDisplay,
      curTomo,
      criaturas
    };
  });

  console.log('Page state:', JSON.stringify(state, null, 2));
  console.log('Console Errors (' + errors.length + '):', errors);

  await page.screenshot({ path: 'scratch/screenshot_live.png' });
  console.log('Screenshot saved to scratch/screenshot_live.png');

  await browser.close();
  if (errors.length > 0 || state.modalDisplay !== 'none') {
    process.exit(1);
  }
})();
