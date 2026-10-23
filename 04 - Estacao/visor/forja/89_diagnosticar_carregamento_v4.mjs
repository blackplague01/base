import puppeteer from 'puppeteer';

async function diagnosticar() {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  
  page.on('console', msg => console.log(`[CONSOLE ${msg.type()}]`, msg.text()));
  page.on('pageerror', err => console.log(`[ERRO PAGINA]`, err.message));
  page.on('requestfailed', req => console.log(`[REQ FALHA]`, req.url(), req.failure()?.errorText));

  console.log('Navegando...');
  await page.goto('http://localhost:8770/', { waitUntil: 'networkidle0', timeout: 30000 });

  await new Promise(r => setTimeout(r, 6000));

  const diag = await page.evaluate(() => window.__VISOR__);
  console.log('ESTADO VISOR:', diag);

  await browser.close();
}

diagnosticar();
