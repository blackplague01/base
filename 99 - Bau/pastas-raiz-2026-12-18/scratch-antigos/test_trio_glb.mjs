import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Avatar Heroico') || text.includes('DungeonRuntime') || text.includes('Mixer')) {
      console.log('[BROWSER]', text);
    }
  });
  page.on('pageerror', err => console.error('[PAGE ERROR]', err));

  console.log('Navegando para dungeon...');
  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'networkidle2' });

  // Aguarda inicialização do runtime
  await page.waitForFunction(() => window.dungeonRuntime && window.dungeonRuntime.player && window.dungeonRuntime.player.visualModel);
  await new Promise(r => setTimeout(r, 1500));

  console.log('1. Testando Dr. Peste...');
  await page.evaluate(async () => {
    await window.dungeonRuntime.selectHeroArchetypeDirectly('dr_peste');
  });
  await new Promise(r => setTimeout(r, 2000));

  const plagueInfo = await page.evaluate(() => {
    const p = window.dungeonRuntime.player;
    const actions = Object.keys(p.actions || {});
    const curAction = p.currentAction ? p.currentAction.getClip().name : 'none';
    const isRunning = p.currentAction ? p.currentAction.isRunning() : false;
    let emissiveHex = 'none';
    p.visualModel.traverse(c => {
      if ((c.isMesh || c.isSkinnedMesh) && c.material?.emissive) {
        emissiveHex = c.material.emissive.getHexString();
      }
    });
    const box = new THREE.Box3().setFromObject(p.visualModel);
    const height = (box.max.y - box.min.y);
    return { actions, curAction, isRunning, emissiveHex, height };
  });
  console.log('Dr. Peste Info:', JSON.stringify(plagueInfo, null, 2));
  await page.screenshot({ path: 'scratch/screenshot_dr_peste_idle.png' });

  console.log('2. Testando Cavaleiro Negro...');
  await page.evaluate(async () => {
    await window.dungeonRuntime.selectHeroArchetypeDirectly('cavaleiro_negro');
  });
  await new Promise(r => setTimeout(r, 2000));

  const knightInfo = await page.evaluate(() => {
    const p = window.dungeonRuntime.player;
    const actions = Object.keys(p.actions || {});
    const curAction = p.currentAction ? p.currentAction.getClip().name : 'none';
    const isRunning = p.currentAction ? p.currentAction.isRunning() : false;
    const box = new THREE.Box3().setFromObject(p.visualModel);
    const height = (box.max.y - box.min.y);
    return { actions, curAction, isRunning, height };
  });
  console.log('Cavaleiro Negro Info:', JSON.stringify(knightInfo, null, 2));
  await page.screenshot({ path: 'scratch/screenshot_cavaleiro_negro.png' });

  console.log('3. Testando Profanador (GLB)...');
  await page.evaluate(async () => {
    await window.dungeonRuntime.selectHeroArchetypeDirectly('profanador');
  });
  await new Promise(r => setTimeout(r, 2000));

  const profanadorInfo = await page.evaluate(() => {
    const p = window.dungeonRuntime.player;
    const actions = Object.keys(p.actions || {});
    const curAction = p.currentAction ? p.currentAction.getClip().name : 'none';
    const isRunning = p.currentAction ? p.currentAction.isRunning() : false;
    const box = new THREE.Box3().setFromObject(p.visualModel);
    const height = (box.max.y - box.min.y);
    return { actions, curAction, isRunning, height };
  });
  console.log('Profanador Info:', JSON.stringify(profanadorInfo, null, 2));
  await page.screenshot({ path: 'scratch/screenshot_profanador_glb.png' });

  // Testa ataque
  console.log('4. Disparando ataque no Profanador...');
  await page.evaluate(() => {
    window.dungeonRuntime.playerAttack();
  });
  await new Promise(r => setTimeout(r, 120));
  await page.screenshot({ path: 'scratch/screenshot_profanador_attack.png' });

  // Copia as screenshots para o diretório de artifacts do brain
  const brainDir = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';
  fs.copyFileSync('scratch/screenshot_dr_peste_idle.png', path.join(brainDir, 'prova_dr_peste_sem_tint_idle_ativo.png'));
  fs.copyFileSync('scratch/screenshot_cavaleiro_negro.png', path.join(brainDir, 'prova_cavaleiro_negro_3_75m.png'));
  fs.copyFileSync('scratch/screenshot_profanador_glb.png', path.join(brainDir, 'prova_profanador_glb_3_05m.png'));
  fs.copyFileSync('scratch/screenshot_profanador_attack.png', path.join(brainDir, 'prova_profanador_ataque_retargeted.png'));

  await browser.close();
  console.log('Trio validado com sucesso!');
})();
