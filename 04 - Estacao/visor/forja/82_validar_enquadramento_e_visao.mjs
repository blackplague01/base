import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function validarEnquadramentoEVisao() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--use-gl=angle',
      '--use-angle=d3d11'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 850, height: 950 });

  page.on('console', msg => console.log('[NAV CONSOLE]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[NAV PAGEERROR]', err.message));
  page.on('requestfailed', req => console.log('[NAV REQ FAILED]', req.url()));

  console.log('1. Carregando visor...');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__ && window.__BONES__.mandibula, { timeout: 30000 });
  await new Promise(r => setTimeout(r, 800));

  // 1. Capturar enquadramento do rosto completo
  console.log('2. Capturando retrato com novo enquadramento centralizado...');
  const shot1 = await page.screenshot({ type: 'png' });
  const p1 = path.join(DIR_SAIDA, '10_enquadramento_rosto_completo.png');
  fs.writeFileSync(p1, shot1);
  console.log('- Salvo:', p1);

  // 2. Testar clique em [👁 Visão]
  console.log('3. Clicando em [👁 Visão]...');
  await page.click('#btn-visao');
  
  // Aguardar 3.5 segundos para engajar visão (IA ou Óptica)
  await new Promise(r => setTimeout(r, 3500));

  const statusVisao = await page.evaluate(() => {
    const btn = document.getElementById('btn-visao');
    const v = window.__VISAO_RAVEN__;
    return {
      textoBotao: btn?.textContent,
      classeBotao: btn?.className,
      ativo: v?.ativo,
      modoIA: v?.modoIA,
      temFaceLandmarker: !!v?.faceLandmarker,
      previewVisivel: !document.getElementById('webcam-preview')?.hidden,
      olhosVisor: window.__VISOR__?.olhos
    };
  });
  console.log('Status da Visão:', JSON.stringify(statusVisao, null, 2));

  // Capturar tela com Visão Ativa
  const shot2 = await page.screenshot({ type: 'png' });
  const p2 = path.join(DIR_SAIDA, '11_visao_ativa.png');
  fs.writeFileSync(p2, shot2);
  console.log('- Salvo:', p2);

  await browser.close();
  console.log('--- Validação Concluída com Êxito! ---');
}

validarEnquadramentoEVisao().catch(err => {
  console.error('Falha no teste:', err);
  process.exit(1);
});
