import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

async function testarAnimacaoVivaCompleta() {
  const pastaSaida = path.resolve(import.meta.dirname, 'retratos');
  const pastaArtefatos = path.resolve('C:/Users/marcu/.gemini/antigravity/brain/41ccc54c-250b-4401-a98c-a8eadbcc8327');
  fs.mkdirSync(pastaSaida, { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 960, deviceScaleFactor: 1 });

  await page.goto('http://127.0.0.1:8770/?captura=1', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 6500));

  // Aplicar os offsets anatômicos e balanço procedural
  await page.evaluate(() => {
    window.__SET_CAMERA_MODO__('inteiro');
    window.__SET_ROUPA__(true);

    let sample = window.__BONES__ && (window.__BONES__.mandibula || window.__BONES__.olhoEsquerdo);
    let root = sample;
    while (root && root.parent) root = root.parent;
    if (!root) return;

    window.__MAPA_OSSOS__ = {};
    window.__REST_OSSOS__ = {};

    root.traverse((o) => {
      if (o.isBone) {
        const limpo = o.name.toLowerCase().replace(/[:_.-]/g, '');
        window.__MAPA_OSSOS__[limpo] = o;
        window.__REST_OSSOS__[limpo] = {
          x: o.rotation.x,
          y: o.rotation.y,
          z: o.rotation.z
        };
      }
    });

    // Função de animação corpórea procedural
    const bArmL = window.__MAPA_OSSOS__['defupperarml'];
    const bArmR = window.__MAPA_OSSOS__['defupperarmr'];
    const bForeL = window.__MAPA_OSSOS__['defforearml'];
    const bForeR = window.__MAPA_OSSOS__['defforearmr'];
    const bShL = window.__MAPA_OSSOS__['defshoulderl'];
    const bShR = window.__MAPA_OSSOS__['defshoulderr'];
    const bSpine = window.__MAPA_OSSOS__['defspine'];
    const bSpine2 = window.__MAPA_OSSOS__['defspine002'];

    const rArmL = window.__REST_OSSOS__['defupperarml'];
    const rArmR = window.__REST_OSSOS__['defupperarmr'];
    const rForeL = window.__REST_OSSOS__['defforearml'];
    const rForeR = window.__REST_OSSOS__['defforearmr'];
    const rShL = window.__REST_OSSOS__['defshoulderl'];
    const rShR = window.__REST_OSSOS__['defshoulderr'];
    const rSpine = window.__REST_OSSOS__['defspine'];
    const rSpine2 = window.__REST_OSSOS__['defspine002'];

    if (bArmL && rArmL) {
      bArmL.rotation.x = rArmL.x + 0.04;
      bArmL.rotation.y = rArmL.y - 0.04;
      bArmL.rotation.z = rArmL.z - 0.65;
    }
    if (bArmR && rArmR) {
      bArmR.rotation.x = rArmR.x + 0.04;
      bArmR.rotation.y = rArmR.y + 0.04;
      bArmR.rotation.z = rArmR.z + 0.65;
    }
    if (bForeL && rForeL) {
      bForeL.rotation.x = rForeL.x + 0.08;
      bForeL.rotation.z = rForeL.z - 0.10;
    }
    if (bForeR && rForeR) {
      bForeR.rotation.x = rForeR.x + 0.08;
      bForeR.rotation.z = rForeR.z + 0.10;
    }
    if (bShL && rShL) {
      bShL.rotation.z = rShL.z - 0.04;
    }
    if (bShR && rShR) {
      bShR.rotation.z = rShR.z + 0.04;
    }

    if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();
  });

  await new Promise((r) => setTimeout(r, 600));

  // 1. Corpo Inteiro Vestida com Postura Natural
  const f1 = path.join(pastaSaida, 'raven_v5_postura_natural_vestida.png');
  await page.screenshot({ path: f1 });
  fs.copyFileSync(f1, path.join(pastaArtefatos, 'raven_v5_postura_natural_vestida.png'));
  console.log('Capturado: raven_v5_postura_natural_vestida.png');

  // 2. Corpo Inteiro Despida com Postura Natural
  await page.evaluate(() => {
    window.__SET_ROUPA__(false);
    if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();
  });
  await new Promise((r) => setTimeout(r, 600));
  const f2 = path.join(pastaSaida, 'raven_v5_postura_natural_despida.png');
  await page.screenshot({ path: f2 });
  fs.copyFileSync(f2, path.join(pastaArtefatos, 'raven_v5_postura_natural_despida.png'));
  console.log('Capturado: raven_v5_postura_natural_despida.png');

  // 3. Torso com Postura Natural
  await page.evaluate(() => {
    window.__SET_CAMERA_MODO__('torso');
    window.__SET_ROUPA__(true);
    if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();
  });
  await new Promise((r) => setTimeout(r, 600));
  const f3 = path.join(pastaSaida, 'raven_v5_postura_natural_torso.png');
  await page.screenshot({ path: f3 });
  fs.copyFileSync(f3, path.join(pastaArtefatos, 'raven_v5_postura_natural_torso.png'));
  console.log('Capturado: raven_v5_postura_natural_torso.png');

  await browser.close();
}

testarAnimacaoVivaCompleta().catch(console.error);
