import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function testarAngulosMandibula() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=d3d11']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 800 });

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__VISOR__ && window.__VISOR__.glb === true, { timeout: 30000 });

  // Pegar referências dos ossos
  const deltaAngles = [
    { label: 'dx_pos_0_10', dx: 0.10, dy: 0, dz: 0 },
    { label: 'dx_pos_0_20', dx: 0.20, dy: 0, dz: 0 },
    { label: 'dx_neg_0_10', dx: -0.10, dy: 0, dz: 0 },
    { label: 'dx_neg_0_20', dx: -0.20, dy: 0, dz: 0 },
    { label: 'dy_pos_0_15', dx: 0, dy: 0.15, dz: 0 },
    { label: 'dy_neg_0_15', dx: 0, dy: -0.15, dz: 0 },
    { label: 'dz_pos_0_15', dx: 0, dy: 0, dz: 0.15 },
    { label: 'dz_neg_0_15', dx: 0, dy: 0, dz: -0.15 },
  ];

  for (const test of deltaAngles) {
    await page.evaluate((t) => {
      // Aplicar teste
      window.__OVERRIDE_JAW__ = t;
    }, test);

    await new Promise(r => setTimeout(r, 400));

    let shot = await page.screenshot({ type: 'png' });
    const p = path.join(DIR_SAIDA, `teste_jaw_${test.label}.png`);
    fs.writeFileSync(p, shot);
    console.log(`Salvo: ${test.label}`);
  }

  await browser.close();
}

testarAngulosMandibula().catch(console.error);
