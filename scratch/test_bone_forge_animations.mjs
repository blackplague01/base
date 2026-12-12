import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('FBX') || text.includes('Viewer3D') || text.includes('Dungeon')) {
      console.log('[BONE BROWSER]', text);
    }
  });

  console.log('Navegando para fbx-forge...');
  await page.goto('http://192.168.15.42:8080/apps/fbx-forge/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.FBX_FORGE && window.FBX_FORGE.viewer);
  await new Promise(r => setTimeout(r, 1200));

  console.log('1. Alternando projeto para Dungeon (Masmorras & Talho)...');
  await page.evaluate(async () => {
    await window.FBX_FORGE.handleSwitchProject('dungeon');
  });
  await new Promise(r => setTimeout(r, 800));

  console.log('2. Verificando filtros e badges de Dungeon...');
  const catalogFilters = await page.evaluate(() => {
    const actLabel = document.querySelector('label[for="filterActSelect"]')?.textContent;
    const actOptions = Array.from(document.getElementById('filterActSelect')?.options || []).map(o => o.textContent);
    const badges = Array.from(document.querySelectorAll('.model-card-top-badges')).slice(0, 3).map(b => b.innerText.replace(/\n/g, ' | '));
    return { actLabel, actOptions, sampleBadges: badges };
  });
  console.log('Filtros e Badges em Dungeon:', JSON.stringify(catalogFilters, null, 2));

  await page.screenshot({ path: 'scratch/screenshot_bone_filtros_dungeon.png' });

  console.log('3. Carregando dr_plague.glb no Viewer via fetch buffer...');
  await page.evaluate(async () => {
    const res = await fetch('./data/dr_plague.glb');
    const buffer = await res.arrayBuffer();
    await window.FBX_FORGE.viewer.loadModelFromBuffer(buffer, 'dr_plague.glb');
  });
  await new Promise(r => setTimeout(r, 2000));

  console.log('4. Inspecionando dropdown de animações...');
  const animDropdown = await page.evaluate(() => {
    const sel = document.getElementById('animSelect');
    const isVisible = document.getElementById('animationBar')?.classList.contains('visible');
    const optgroups = Array.from(sel.querySelectorAll('optgroup')).map(og => ({
      label: og.label,
      options: Array.from(og.querySelectorAll('option')).map(o => ({ value: o.value, text: o.textContent }))
    }));
    return { isVisible, optgroups };
  });
  console.log('Dropdown de Animações no BONE:', JSON.stringify(animDropdown, null, 2));

  console.log('5. Executando animação [Dungeon] Walk no Dr. Peste...');
  await page.evaluate(async () => {
    const sel = document.getElementById('animSelect');
    sel.value = 'game_walk';
    sel.dispatchEvent(new Event('change'));
  });
  await new Promise(r => setTimeout(r, 1500));

  const animState = await page.evaluate(() => {
    const v = window.FBX_FORGE.viewer;
    return {
      isPlaying: v.isPlaying,
      clipName: v.currentAction ? v.currentAction.getClip().name : 'none',
      duration: v.currentAction ? v.currentAction.getClip().duration : 0,
      tracks: v.currentAction ? v.currentAction.getClip().tracks.length : 0
    };
  });
  console.log('Estado da Animação em Execução:', animState);

  await page.screenshot({ path: 'scratch/screenshot_bone_dr_plague_game_walk.png' });

  // Copia provas para o diretório de artifacts do brain
  const brainDir = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';
  fs.copyFileSync('scratch/screenshot_bone_filtros_dungeon.png', path.join(brainDir, 'prova_bone_filtros_dungeon_estratos.png'));
  fs.copyFileSync('scratch/screenshot_bone_dr_plague_game_walk.png', path.join(brainDir, 'prova_bone_dr_plague_game_walk.png'));

  await browser.close();
  console.log('Validação BONE Forge concluída com sucesso!');
})();
