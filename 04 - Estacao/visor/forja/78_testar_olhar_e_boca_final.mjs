import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function testarOlharEMouse() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=d3d11']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 800 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__ && window.__BONES__.mandibula, { timeout: 30000 });

  // 1. Mouse no topo (olhar para CIMA)
  console.log('Movendo mouse para CIMA (y=50)...');
  await page.mouse.move(400, 50);
  await new Promise(r => setTimeout(r, 600));
  let shotUp = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'teste_olhar_mouse_CIMA.png'), shotUp);

  // 2. Mouse na base (olhar para BAIXO)
  console.log('Movendo mouse para BAIXO (y=750)...');
  await page.mouse.move(400, 750);
  await new Promise(r => setTimeout(r, 600));
  let shotDown = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'teste_olhar_mouse_BAIXO.png'), shotDown);

  // 3. Teste do botão Boca Aberta
  console.log('Clicando em Boca Aberta...');
  await page.click('button[data-estado="BocaAberta"]');
  await new Promise(r => setTimeout(r, 800));
  let shotMouth = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'teste_boca_aberta_corrigida.png'), shotMouth);

  await browser.close();
  console.log('Testes de olhar e boca concluídos com sucesso!');
}

testarOlharEMouse().catch(console.error);
