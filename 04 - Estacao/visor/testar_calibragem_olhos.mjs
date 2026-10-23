import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

async function testarCalibragens() {
  const pastaSaida = path.resolve(import.meta.dirname, 'forja/retratos');
  fs.mkdirSync(pastaSaida, { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 900 });

  await page.goto('http://127.0.0.1:8770/?captura', { waitUntil: 'load', timeout: 30000 });
  await new Promise(r => setTimeout(r, 6000));

  // Testar 4 valores de pitch e capturar
  const pitches = [-0.15, -0.22, -0.28, -0.35];

  for (const p of pitches) {
    await page.evaluate((pitchVal) => {
      window.__eyeOffsetPitch = pitchVal;
    }, p);

    await new Promise(r => setTimeout(r, 1200));
    const nome = `calib_pitch_${Math.abs(Math.round(p * 100))}.png`;
    await page.screenshot({ path: path.join(pastaSaida, nome) });
    console.log(`Salvo: ${nome}`);
  }

  await browser.close();
}

testarCalibragens().catch(console.error);
