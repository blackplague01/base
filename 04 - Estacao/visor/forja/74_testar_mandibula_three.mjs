import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function testarThreeJaw() {
  if (!fs.existsSync(DIR_SAIDA)) fs.mkdirSync(DIR_SAIDA, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=d3d11']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 800 });

  console.log('Navegando para o Visor...');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });

  console.log('Aguardando GLB carregar...');
  await page.waitForFunction(() => window.__VISOR__ && window.__VISOR__.glb === true, { timeout: 30000 });
  console.log('GLB Carregado!');

  // Informações da mandíbula registradas
  const info = await page.evaluate(() => {
    return {
      mandibula: window.__VISOR__.mandibula,
      pesos: window.__VISOR__.pesos,
    };
  });
  console.log('Info Mandibula:', JSON.stringify(info.mandibula, null, 2));

  // Clicar no botão [Boca Aberta]
  console.log('Clicando no botão Boca Aberta...');
  await page.click('button[data-estado="BocaAberta"]');
  await new Promise(r => setTimeout(r, 1500));

  let shot = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(DIR_SAIDA, 'three_boca_aberta_atual.png'), shot);
  console.log('Salvo three_boca_aberta_atual.png');

  await browser.close();
  console.log('Fim do teste!');
}

testarThreeJaw().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
