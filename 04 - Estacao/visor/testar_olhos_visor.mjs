import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

async function testarOlhosVisor() {
  const pastaSaida = path.resolve(import.meta.dirname, 'forja/retratos');
  fs.mkdirSync(pastaSaida, { recursive: true });

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 1200 });

  await page.goto('http://127.0.0.1:8770/?captura', { waitUntil: 'load', timeout: 30000 });
  console.log('Aguardando carregamento da cena no Visor...');
  await new Promise(r => setTimeout(r, 6000));

  // Diagnóstico e Macro-Câmera nos Olhos
  const diag = await page.evaluate(() => {
    const cena = window.__cena;
    const camera = window.__camera;
    if (!cena || !camera) return { erro: 'sem cena/camera' };

    const info = {
      meshes: [],
      bones: []
    };

    cena.traverse(o => {
      if (o.isMesh && (o.name.toLowerCase().includes('eye') || o.name.toLowerCase().includes('tear'))) {
        const mats = (Array.isArray(o.material) ? o.material : [o.material]).map(m => ({
          name: m.name,
          type: m.type,
          roughness: m.roughness,
          metalness: m.metalness,
          transmission: m.transmission,
          clearcoat: m.clearcoat,
          ior: m.ior,
          envMapIntensity: m.envMapIntensity,
          transparent: m.transparent,
          opacity: m.opacity,
          depthWrite: m.depthWrite,
          map: !!m.map,
          normalMap: !!m.normalMap
        }));
        info.meshes.push({ name: o.name, visible: o.visible, mats });
      }
      if (o.isBone && o.name.toLowerCase().includes('eye')) {
        info.bones.push({
          name: o.name,
          pos: [o.position.x, o.position.y, o.position.z],
          rot: [o.rotation.x, o.rotation.y, o.rotation.z],
          quat: [o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w]
        });
      }
    });

    // Macro Close-up nos olhos
    camera.position.set(0, 1.575, 0.28);
    camera.lookAt(0, 1.575, 0);
    camera.fov = 22;
    camera.updateProjectionMatrix();

    return info;
  });

  console.log('Diagnóstico Olhos:', JSON.stringify(diag, null, 2));

  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(pastaSaida, 'visor_macro_olhos_01_original.png') });
  console.log('Salvo: visor_macro_olhos_01_original.png');

  // Teste 1: Ocultar Tear e ver se a aberração some
  await page.evaluate(() => {
    const cena = window.__cena;
    cena.traverse(o => {
      if (o.isMesh && o.name.toLowerCase().includes('tear')) {
        o.visible = false;
      }
    });
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(pastaSaida, 'visor_macro_olhos_02_sem_tear.png') });
  console.log('Salvo: visor_macro_olhos_02_sem_tear.png');

  // Teste 2: Modificar Eye Left material (roughness e envMapIntensity)
  await page.evaluate(() => {
    const cena = window.__cena;
    cena.traverse(o => {
      if (o.isMesh && o.name.toLowerCase().includes('eye') && !o.name.toLowerCase().includes('brow') && !o.name.toLowerCase().includes('lash')) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          m.roughness = 0.2;
          m.metalness = 0.0;
          m.envMapIntensity = 0.2;
          m.needsUpdate = true;
        }
      }
    });
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(pastaSaida, 'visor_macro_olhos_03_mat_ajustado.png') });
  console.log('Salvo: visor_macro_olhos_03_mat_ajustado.png');

  // Teste 3: Ajustar rotação dos ossos dos olhos para olhar para frente
  await page.evaluate(() => {
    const cena = window.__cena;
    cena.traverse(o => {
      if (o.isBone) {
        const n = o.name.toLowerCase().replace(/[:_.-]/g, '');
        if (n === 'eyel') {
          o.rotation.x += 0.20; // Eleva o pitch
        } else if (n === 'eyer') {
          o.rotation.x += 0.20;
        }
      }
    });
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(pastaSaida, 'visor_macro_olhos_04_pitch_elevado.png') });
  console.log('Salvo: visor_macro_olhos_04_pitch_elevado.png');

  await browser.close();
}

testarOlhosVisor().catch(console.error);
