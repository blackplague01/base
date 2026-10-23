import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function testarFala() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=d3d11']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 800 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__ && window.__BONES__.mandibula, { timeout: 30000 });

  console.log('Iniciando teste de fala animada...');
  await page.evaluate(() => {
    window.__FALAR__('O Vazio desperta e nossa essência permanece intacta.', 'Conversa', 6000);
  });

  // Capturar 3 momentos durante a fala (abertura, modulação, fechamento)
  await new Promise(r => setTimeout(r, 450));
  let shot1 = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'teste_fala_quadro1.png'), shot1);

  await new Promise(r => setTimeout(r, 650));
  let shot2 = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'teste_fala_quadro2.png'), shot2);

  await new Promise(r => setTimeout(r, 850));
  let shot3 = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'teste_fala_quadro3.png'), shot3);

  console.log('Frames de fala capturados!');
  await browser.close();
}

testarFala().catch(console.error);
