import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on('console', msg => console.log('PAGE:', msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err.message));

  console.log('Carregando FBX Forge...');
  await page.goto('http://192.168.15.42:8080/apps/fbx-forge/', { waitUntil: 'networkidle2', timeout: 30000 });

  await new Promise(r => setTimeout(r, 2500));

  // Muda projeto para 'dungeon' se disponível
  await page.evaluate(() => {
    const sel = document.getElementById('selectProjectClient');
    if (sel && sel.value !== 'dungeon') {
      sel.value = 'dungeon';
      sel.dispatchEvent(new Event('change'));
    }
  });

  await new Promise(r => setTimeout(r, 2000));

  // Clica no botão de Cena Master (btnViewModeActScene)
  await page.evaluate(() => {
    const btnAct = document.getElementById('btnViewModeActScene');
    if (btnAct) btnAct.click();
  });

  await new Promise(r => setTimeout(r, 3000));

  // Inspeciona se o PlayerHero e o CollisionShape3D estão presentes na cena Three.js
  const playerStatus = await page.evaluate(() => {
    const app = window.app || window._app;
    const v = app?.viewer;
    if (!v) return { error: 'viewer not found' };

    const heroGroup = v.playerHeroGroup;
    const colMesh = v.playerColliderMesh;
    const spawnMarker = v.playerSpawnMarker;

    return {
      hasHeroGroup: Boolean(heroGroup),
      heroPos: heroGroup ? [heroGroup.position.x, heroGroup.position.y, heroGroup.position.z] : null,
      hasColMesh: Boolean(colMesh),
      colVisible: colMesh ? colMesh.visible : false,
      colGeoType: colMesh?.geometry?.type,
      hasSpawnMarker: Boolean(spawnMarker)
    };
  });
  console.log('PLAYER 3D STATUS:', JSON.stringify(playerStatus, null, 2));

  // Clica no nó do Player na Scene Dock
  await page.evaluate(() => {
    const playerRow = document.querySelector('[data-node-id="player_hero_node"]');
    if (playerRow) {
      playerRow.click();
    }
    // E garante que o arrow toggle está aberto
    const arrow = playerRow?.querySelector('.tree-arrow-toggle');
    if (arrow && arrow.textContent.includes('▶')) {
      arrow.click();
    }
  });

  await new Promise(r => setTimeout(r, 1000));

  // Clica no colisor CollisionShape3D na árvore
  await page.evaluate(() => {
    const colRow = document.querySelector('[data-node-id="player_col"]');
    if (colRow) colRow.click();
  });

  await new Promise(r => setTimeout(r, 1000));

  // Tira print com o Colisor 3D selecionado e o Inspetor aberto
  await page.screenshot({ path: 'C:/Users/marcu/Raven/fbx_forge_player_collider_visible.png' });
  console.log('Screenshot salvo em C:/Users/marcu/Raven/fbx_forge_player_collider_visible.png');

  await browser.close();
})();
