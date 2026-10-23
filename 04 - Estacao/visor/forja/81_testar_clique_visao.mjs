import puppeteer from 'puppeteer-core';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/';

async function diagnosticarVisao() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ]
  });

  const page = await browser.newPage();
  
  page.on('console', msg => console.log('[NAV CONSOLE]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[NAV PAGEERROR]', err.message));
  page.on('requestfailed', req => console.log('[NAV REQ FAILED]', req.url(), req.failure()?.errorText));

  console.log('Carregando página...');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__, { timeout: 30000 });

  console.log('Clicando em [👁 Visão]...');
  await page.click('#btn-visao');

  // Aguardar 6 segundos para acompanhar carregamento do MediaPipe / Câmera
  for (let i = 0; i < 6; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const statusBtn = await page.evaluate(() => {
      const b = document.getElementById('btn-visao');
      return {
        texto: b?.textContent,
        classe: b?.className,
        visaoRaven: window.__VISAO_RAVEN__ ? {
          ativo: window.__VISAO_RAVEN__.ativo,
          carregando: window.__VISAO_RAVEN__.carregando,
          temFaceLandmarker: !!window.__VISAO_RAVEN__.faceLandmarker,
          temStream: !!window.__VISAO_RAVEN__.stream,
        } : null,
        telemetriaOlhos: window.__VISOR__?.olhos
      };
    });
    console.log(`[T+${i+1}s] Estado:`, JSON.stringify(statusBtn));
  }

  await browser.close();
}

diagnosticarVisao().catch(err => console.error('Erro geral:', err));
