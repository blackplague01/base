import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function testarCombos() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=d3d11']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 800 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__ && window.__BONES__.mandibula, { timeout: 30000 });

  // Clicar em Boca Aberta para ativar shape keys de jawOpen
  await page.click('button[data-estado="BocaAberta"]');
  await new Promise(r => setTimeout(r, 600));

  const angulos = [0.04, 0.07, 0.10, 0.13, 0.16];

  for (const dx of angulos) {
    await page.evaluate((val) => {
      window.__OVERRIDE_JAW__ = { dx: val, dy: 0, dz: 0 };
    }, dx);

    await new Promise(r => setTimeout(r, 300));
    let shot = await page.screenshot({ type: 'png' });
    const p = path.join(DIR_SAIDA, `boca_aberta_dx_${dx.toFixed(2).replace('.', '_')}.png`);
    fs.writeFileSync(p, shot);
    console.log(`Salvo: boca_aberta_dx_${dx}`);
  }

  await browser.close();
  console.log('Combos finalizados!');
}

testarCombos().catch(console.error);
