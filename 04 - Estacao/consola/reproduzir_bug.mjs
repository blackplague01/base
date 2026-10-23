import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

async function reproduzirBug() {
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

  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 4000));

  // Ativar corpoAtivo e câmera inteiro
  await page.evaluate(() => {
    // Buscar botão de modelo no topo e clicar se estiver em pausa
    const btnModelo = document.querySelector('.btn-modelo');
    if (btnModelo && !btnModelo.classList.contains('ativo')) {
      btnModelo.click();
    }
  });

  await new Promise(r => setTimeout(r, 6000));

  // Ajustar câmera para modo inteiro
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnCam = btns.find(b => b.textContent && b.textContent.includes('📹'));
    if (btnCam) {
      btnCam.click(); // para torso
      btnCam.click(); // para inteiro
    }
  });

  await new Promise(r => setTimeout(r, 1200));

  // Capturar 1: Inicial vestida com corpo ativo
  await page.screenshot({ path: path.join(pastaSaida, 'consola_corpo_01_vestida.png') });
  console.log('Capturado: consola_corpo_01_vestida.png');

  // Alternar roupa 1a vez (remover roupa)
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnRoupa = btns.find(b => b.textContent && (b.textContent.includes('Traje') || b.textContent.includes('Livre')));
    if (btnRoupa) btnRoupa.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(pastaSaida, 'consola_corpo_02_despida_1x.png') });
  console.log('Capturado: consola_corpo_02_despida_1x.png');

  // Alternar roupa 2a vez (vestir de novo)
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnRoupa = btns.find(b => b.textContent && (b.textContent.includes('Traje') || b.textContent.includes('Livre')));
    if (btnRoupa) btnRoupa.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(pastaSaida, 'consola_corpo_03_vestida_2x.png') });
  console.log('Capturado: consola_corpo_03_vestida_2x.png');

  // Alternar roupa 3a vez (remover roupa novamente)
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnRoupa = btns.find(b => b.textContent && (b.textContent.includes('Traje') || b.textContent.includes('Livre')));
    if (btnRoupa) btnRoupa.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(pastaSaida, 'consola_corpo_04_despida_3x.png') });
  console.log('Capturado: consola_corpo_04_despida_3x.png');

  await browser.close();
}

reproduzirBug().catch(console.error);
