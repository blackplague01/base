import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

async function investigarOlhos() {
  // ==O CAMINHO VEM DO SCRIPT, NAO DO CWD.== Com `path.resolve('docs/...')` o
  // destino dependia de onde o node fosse chamado: corrido de `consola/`, criou
  // `04 - Estacao/visor/forja/retratos` — o mesmo caminho, um nivel
  // abaixo. Os retratos existiam; so' estavam no sitio errado.
  const pastaSaida = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'visor', 'forja', 'retratos');
  fs.mkdirSync(pastaSaida, { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await page.goto('http://127.0.0.1:5173/?captura', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 2000));

  // Abrir menu e ativar corpo se não estiver ativo
  await page.evaluate(() => {
    const btnMais = document.querySelector('.btn-mais');
    if (btnMais) btnMais.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.cabecalho-mais-pop button'));
    const btnCorpo = btns.find(b => b.textContent && b.textContent.includes('Mostrar corpo'));
    if (btnCorpo) btnCorpo.click();
  });
  console.log('Aguardando 8s para renderização do Avatar...');
  await new Promise(r => setTimeout(r, 8000));

  // Captura geral da tela
  await page.screenshot({ path: path.join(pastaSaida, 'olhos_01_consola_geral.png') });
  console.log('Capturado: olhos_01_consola_geral.png');

  // Captura focada na área do avatar
  const avatarEl = await page.$('.avatar');
  if (avatarEl) {
    await avatarEl.screenshot({ path: path.join(pastaSaida, 'olhos_02_avatar_box.png') });
    console.log('Capturado: olhos_02_avatar_box.png');
  }

  // Interrogar a cena WebGL sobre os materiais dos olhos e rotações dos ossos
  const dadosCena = await page.evaluate(() => {
    // Busca informações de diagnóstico se existirem no DOM ou no canvas
    const canvas = document.querySelector('canvas');
    return {
      canvasWidth: canvas?.width,
      canvasHeight: canvas?.height
    };
  });
  console.log('Dados canvas:', dadosCena);

  await browser.close();
}

investigarOlhos().catch(console.error);
