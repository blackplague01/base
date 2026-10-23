import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

async function capturar() {
  const pastaSaida = path.resolve(import.meta.dirname, 'retratos');
  const pastaArtefatos = path.resolve('C:/Users/marcu/.gemini/antigravity/brain/41ccc54c-250b-4401-a98c-a8eadbcc8327');
  fs.mkdirSync(pastaSaida, { recursive: true });

  console.log('[PUPPETEER V5] Lançando navegador headless...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 960, deviceScaleFactor: 1 });

  console.log('[PUPPETEER V5] Navegando para http://127.0.0.1:8770/?captura=1...');
  await page.goto('http://127.0.0.1:8770/?captura=1', { waitUntil: 'domcontentloaded', timeout: 30000 });

  console.log('[PUPPETEER V5] Aguardando 7s para download e montagem do raven_v5.glb (24 MB)...');
  await new Promise((r) => setTimeout(r, 7000));

  // 1. Close - Vestida
  console.log('  * Capturando 1: Close facial...');
  await page.evaluate(() => {
    window.__SET_CAMERA_MODO__('close');
    window.__SET_ROUPA__(true);
  });
  await new Promise((r) => setTimeout(r, 1200));
  const f1 = path.join(pastaSaida, 'raven_v5_01_close.png');
  await page.screenshot({ path: f1 });
  fs.copyFileSync(f1, path.join(pastaArtefatos, 'raven_v5_01_close.png'));

  // 2. Torso - Vestida
  console.log('  * Capturando 2: Torso (antigo busto)...');
  await page.evaluate(() => {
    window.__SET_CAMERA_MODO__('torso');
    window.__SET_ROUPA__(true);
  });
  await new Promise((r) => setTimeout(r, 1200));
  const f2 = path.join(pastaSaida, 'raven_v5_02_torso.png');
  await page.screenshot({ path: f2 });
  fs.copyFileSync(f2, path.join(pastaArtefatos, 'raven_v5_02_torso.png'));

  // 3. Corpo Inteiro - Vestida
  console.log('  * Capturando 3: Corpo Inteiro com traje gótico e botas...');
  await page.evaluate(() => {
    window.__SET_CAMERA_MODO__('inteiro');
    window.__SET_ROUPA__(true);
  });
  await new Promise((r) => setTimeout(r, 1200));
  const f3 = path.join(pastaSaida, 'raven_v5_03_inteiro_vestida.png');
  await page.screenshot({ path: f3 });
  fs.copyFileSync(f3, path.join(pastaArtefatos, 'raven_v5_03_inteiro_vestida.png'));

  // 4. Corpo Inteiro - Pele Livre (Despida)
  console.log('  * Capturando 4: Corpo Inteiro pele livre (sem cortes)...');
  await page.evaluate(() => {
    window.__SET_CAMERA_MODO__('inteiro');
    window.__SET_ROUPA__(false);
  });
  await new Promise((r) => setTimeout(r, 1200));
  const f4 = path.join(pastaSaida, 'raven_v5_04_inteiro_despida.png');
  await page.screenshot({ path: f4 });
  fs.copyFileSync(f4, path.join(pastaArtefatos, 'raven_v5_04_inteiro_despida.png'));

  await browser.close();
  console.log('\n[PUPPETEER V5] Retratos capturados com sucesso!');
}

capturar().catch((e) => {
  console.error('[ERRO CAPTURA V5]', e);
  process.exit(1);
});
