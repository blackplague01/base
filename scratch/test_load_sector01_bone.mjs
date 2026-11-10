import puppeteer from 'puppeteer';

async function main() {
  console.log('🚀 Iniciando verificação de montagem da cena no BONE...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });

  const errors = [];
  const logs = [];

  page.on('console', msg => {
    const text = msg.text();
    logs.push(text);
    if (msg.type() === 'error' || text.toLowerCase().includes('erro')) {
      errors.push(text);
      console.log(`🔴 [CONSOLE ERROR] ${text}`);
    } else if (text.includes('Orquestração') || text.includes('Cena') || text.includes('GLB')) {
      console.log(`ℹ️ [CONSOLE] ${text}`);
    }
  });

  page.on('pageerror', err => {
    errors.push(err.message);
    console.log(`💥 [PAGE ERROR] ${err.message}`);
  });

  const url = 'http://192.168.15.42:8080/apps/fbx-forge/';
  console.log(`📡 Navegando para ${url}...`);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });

  await page.waitForFunction(() => window.FBX_FORGE && window.FBX_FORGE.viewer, { timeout: 20000 });
  console.log('✅ BONE carregado!');

  // Remove a splash screen do DOM
  await page.evaluate(() => {
    const el = document.getElementById('boneSplashScreenModal');
    if (el) el.remove();
    const forge = window.FBX_FORGE;
    if (forge && forge.splashScreenUI) forge.splashScreenUI.close();
  });

  // Troca para o projeto Malice (dark)
  const switchRes = await page.evaluate(async () => {
    const forge = window.FBX_FORGE;
    await forge.handleSwitchProject('dark');
    const el = document.getElementById('boneSplashScreenModal');
    if (el) el.remove();
    if (forge.splashScreenUI) forge.splashScreenUI.close();
    return {
      project: forge.projectGovernance.currentProjectId,
      catalogCount: forge.catalog.items.length
    };
  });
  console.log('🎮 Projeto alternado:', switchRes);

  await new Promise(r => setTimeout(r, 1000));

  // Aciona a montagem da cena do Setor 01
  console.log('🎬 Orquestrando cena do Setor 01...');
  const mountRes = await page.evaluate(async () => {
    const forge = window.FBX_FORGE;
    try {
      // Pass null para carregar do disco (sector_01_quarantine.json)
      const res = await forge.handleOrchestrateActScene(null);
      const el = document.getElementById('boneSplashScreenModal');
      if (el) el.remove();
      if (forge.splashScreenUI) forge.splashScreenUI.close();
      return { success: true, result: res };
    } catch (e) {
      return { success: false, error: e.message, stack: e.stack };
    }
  });

  console.log('Resultado da montagem:', mountRes);

  // Aguarda 6 segundos para montagem e extração modular dos modelos
  await new Promise(r => setTimeout(r, 6000));

  // Ativa colisores e ajusta câmera para visão isométrica ampla
  await page.evaluate(() => {
    const el = document.getElementById('boneSplashScreenModal');
    if (el) el.remove();
    const forge = window.FBX_FORGE;
    if (forge && forge.viewer) {
      forge.viewer.toggleSceneColliders(true);
      // Posição de câmera isométrica angular do alto do mapa cobrindo os 128m
      forge.viewer.camera.position.set(50, 75, 65);
      forge.viewer.controls.target.set(0, 0, 0);
      forge.viewer.controls.update();
    }
  });

  await new Promise(r => setTimeout(r, 1500));

  // Tira screenshot do viewport
  const screenshotPath = 'scratch/screenshot_bone_sector01_mounted.png';
  await page.screenshot({ path: screenshotPath });
  console.log(`📸 Screenshot salvo em: ${screenshotPath}`);

  // Inspeciona os nós na cena do Three.js
  const sceneStats = await page.evaluate(() => {
    const forge = window.FBX_FORGE;
    const scene = forge.viewer.scene;
    let meshCount = 0;
    let nodeNames = [];
    scene.traverse(obj => {
      if (obj.isMesh) meshCount++;
      if (obj.name && !obj.name.startsWith('_')) {
        nodeNames.push(obj.name);
      }
    });
    return {
      meshCount,
      uniqueNodes: Array.from(new Set(nodeNames)).slice(0, 30),
      totalNodes: nodeNames.length
    };
  });

  console.log('📊 Estatísticas da cena 3D:', sceneStats);
  console.log(`Erros encontrados: ${errors.length}`);

  await browser.close();
}

main().catch(err => {
  console.error('Falha no script:', err);
  process.exit(1);
});
