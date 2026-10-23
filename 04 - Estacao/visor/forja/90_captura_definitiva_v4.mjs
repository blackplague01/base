import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

async function capturar() {
  const pastaRetratos = 'C:/Users/marcu/Raven/04 - Estacao/visor/forja/retratos';
  fs.mkdirSync(pastaRetratos, { recursive: true });

  console.log('Iniciando Puppeteer para capturas da Raven V4...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('console', msg => console.log(`[PAGINA ${msg.type()}]`, msg.text()));

  console.log('Navegando para http://localhost:8770/?captura=1 ...');
  await page.goto('http://localhost:8770/?captura=1', { waitUntil: 'domcontentloaded' });

  console.log('Aguardando 10 segundos para carga completa do GLB V4 (17 MB)...');
  await new Promise(r => setTimeout(r, 10000));

  const estado = await page.evaluate(() => window.__VISOR__);
  console.log('Estado do Visor:', estado);

  if (!estado || !estado.glb) {
    throw new Error('GLB não carregou após 10s: ' + JSON.stringify(estado));
  }

  // 1. Busto com Roupa
  const p1 = path.join(pastaRetratos, 'raven_v4_01_busto_vestida.png');
  await page.screenshot({ path: p1 });
  console.log('Foto 1 salva:', p1, fs.statSync(p1).size, 'bytes');

  // 2. Câmera Webcam (Meio-Corpo)
  console.log('Alternando para câmera WEBCAM...');
  await page.evaluate(() => window.__SET_CAMERA_MODO__('webcam'));
  await new Promise(r => setTimeout(r, 2000));
  const p2 = path.join(pastaRetratos, 'raven_v4_02_webcam_vestida.png');
  await page.screenshot({ path: p2 });
  console.log('Foto 2 salva:', p2, fs.statSync(p2).size, 'bytes');

  // 3. Remover Roupa
  console.log('Despindo roupas (Roupa: OFF)...');
  await page.evaluate(() => window.__SET_ROUPA__(false));
  await new Promise(r => setTimeout(r, 2000));
  const p3 = path.join(pastaRetratos, 'raven_v4_03_webcam_despida.png');
  await page.screenshot({ path: p3 });
  console.log('Foto 3 salva:', p3, fs.statSync(p3).size, 'bytes');

  // 4. Close Facial sem Roupa
  console.log('Alternando para câmera CLOSE...');
  await page.evaluate(() => window.__SET_CAMERA_MODO__('close'));
  await new Promise(r => setTimeout(r, 2000));
  const p4 = path.join(pastaRetratos, 'raven_v4_04_close_despida.png');
  await page.screenshot({ path: p4 });
  console.log('Foto 4 salva:', p4, fs.statSync(p4).size, 'bytes');

  // Restaurar padrão
  await page.evaluate(() => {
    window.__SET_ROUPA__(true);
    window.__SET_CAMERA_MODO__('busto');
  });

  await browser.close();
  console.log('\n[SUCESSO ABSOLUTO] Todas as 4 capturas foram salvas no disco!');
}

capturar().catch(err => {
  console.error('ERRO FATAL:', err);
  process.exit(1);
});
