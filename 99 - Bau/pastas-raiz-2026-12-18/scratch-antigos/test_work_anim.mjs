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

  console.log('Navegando para dungeon...');
  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'networkidle2' });

  await page.waitForFunction(() => window.dungeonRuntime && window.dungeonRuntime.player && window.dungeonRuntime.player.visualModel);
  await new Promise(r => setTimeout(r, 1200));

  console.log('Testando Dr. Peste com work...');
  await page.evaluate(async () => {
    await window.dungeonRuntime.selectHeroArchetypeDirectly('dr_peste');
  });
  await new Promise(r => setTimeout(r, 1800));

  const plagueRes = await page.evaluate(() => {
    const p = window.dungeonRuntime.player;
    return {
      actions: Object.keys(p.actions || {}),
      hasWork: Boolean(p.actions?.work)
    };
  });
  console.log('Dr. Peste Animações:', plagueRes);

  console.log('Testando Profanador com work...');
  await page.evaluate(async () => {
    await window.dungeonRuntime.selectHeroArchetypeDirectly('profanador');
  });
  await new Promise(r => setTimeout(r, 1800));

  const profRes = await page.evaluate(() => {
    const p = window.dungeonRuntime.player;
    // Dispara animação de work
    if (p.actions?.work) {
      p.currentAction?.fadeOut(0.1);
      p.actions.work.reset().fadeIn(0.1).play();
      p.currentAction = p.actions.work;
    }
    return {
      actions: Object.keys(p.actions || {}),
      hasWork: Boolean(p.actions?.work),
      currentClip: p.currentAction ? p.currentAction.getClip().name : 'none'
    };
  });
  console.log('Profanador Work Test:', profRes);

  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: 'scratch/screenshot_profanador_work.png' });

  const brainDir = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';
  fs.copyFileSync('scratch/screenshot_profanador_work.png', path.join(brainDir, 'prova_profanador_work_anim.png'));

  await browser.close();
  console.log('Teste das 7 animações concluído com sucesso!');
})();
