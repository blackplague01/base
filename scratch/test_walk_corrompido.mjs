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
    if (text.includes('Avatar Heroico') || text.includes('DungeonRuntime')) {
      console.log('[BROWSER]', text);
    }
  });

  console.log('Navegando para dungeon...');
  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.dungeonRuntime && window.dungeonRuntime.player && window.dungeonRuntime.player.visualModel);
  await new Promise(r => setTimeout(r, 1200));

  console.log('Selecionando Profanador...');
  await page.evaluate(async () => {
    await window.dungeonRuntime.selectHeroArchetypeDirectly('profanador');
  });
  await new Promise(r => setTimeout(r, 2000));

  console.log('Iniciando movimento (pressionando W)...');
  await page.keyboard.down('KeyW');
  await new Promise(r => setTimeout(r, 600));

  const walkState = await page.evaluate(() => {
    const p = window.dungeonRuntime.player;
    return {
      curAction: p.currentAction ? p.currentAction.getClip().name : 'none',
      isRunning: p.currentAction ? p.currentAction.isRunning() : false,
      clipDuration: p.currentAction ? p.currentAction.getClip().duration : 0,
      clipTracks: p.currentAction ? p.currentAction.getClip().tracks.length : 0,
      playerPos: { x: p.x, z: p.z }
    };
  });
  console.log('Estado da caminhada (corrompido_walk):', walkState);

  await page.screenshot({ path: 'scratch/screenshot_corrompido_walk_active.png' });
  await page.keyboard.up('KeyW');

  const brainDir = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';
  fs.copyFileSync('scratch/screenshot_corrompido_walk_active.png', path.join(brainDir, 'prova_corrompido_walk_active.png'));

  await browser.close();
  console.log('Teste de caminhada finalizado com sucesso!');
})();
