import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ARTIFACT_DIR = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';

async function testEstrato3() {
  console.log('🚀 Iniciando verificação do Estrato III Catacumbas Multi-Salas...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('🏰') || text.includes('💀') || text.includes('🗝️') || text.includes('Error') || text.includes('erro')) {
      console.log(`[PUPPETEER CONSOLE] ${text}`);
    }
  });

  page.on('pageerror', err => {
    console.error(`[PAGE ERROR] ${err.message}`);
  });

  const url = 'http://192.168.15.42:8080/apps/dungeon/';
  console.log(`📡 Navegando para ${url}...`);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

  // 1. Aguarda carregamento inicial
  await page.waitForFunction(() => {
    const btn = document.getElementById('btnStartIncursion');
    return btn && !btn.classList.contains('hidden');
  }, { timeout: 25000 });

  console.log('⚔️ Clicando em Iniciar Incursão...');
  await page.click('#btnStartIncursion');
  await new Promise(r => setTimeout(r, 1200));

  // 2. Muda para Estrato III Catacumbas no seletor
  console.log('🏰 Carregando Estrato III Catacumbas Multi-Salas (44x44)...');
  await page.select('#selectDungeonStratum', 'estrato_3_catacumbas');

  // Aguarda carregamento do mapa e de todas as peças e baús
  await page.waitForFunction(() => {
    const r = window.dungeonRuntime;
    return r && r.currentStratumId === 'estrato_3_catacumbas' && r.terrainGrid && r.terrainGrid.length === 44 && r.chests && r.chests.length >= 3;
  }, { timeout: 30000 });

  console.log('✅ Estrato III carregado com grid 44x44 e 3 arcas!');
  await new Promise(r => setTimeout(r, 2000));

  // 3. Telemetria e Verificação de Estado
  const stratumState = await page.evaluate(() => {
    const r = window.dungeonRuntime;
    const badge = document.getElementById('hudChamberBadge')?.textContent;
    const totalMonsters = r.monsters.length;
    const dormantMonsters = r.monsters.filter(m => m.isDormant).length;
    const activeMonsters = r.monsters.filter(m => !m.isDormant && !m.isDead).length;
    const chestsCount = r.chests.length;
    const pPos = { x: r.player.x, z: r.player.z };

    return {
      gridSize: r.terrainGrid.length,
      chamberBadge: badge,
      totalMonsters,
      dormantMonsters,
      activeMonsters,
      chestsCount,
      playerPos: pPos,
      lastChamber: r.lastChamberId
    };
  });

  console.log('📊 Telemetria do Estrato III:', stratumState);

  // Captura Prova 1: Spawn no Átrio do Despertar e Badge
  const screenshotPath1 = path.join(ARTIFACT_DIR, 'prova_dungeon_estrato3_atrio.png');
  await page.screenshot({ path: screenshotPath1 });
  console.log(`📸 Prova 1 capturada: ${screenshotPath1}`);

  // 4. Teste de Interação de Baú: Teleporta até o Baú do Ossário e abre
  console.log('🗝️ Testando aproximação e abertura de Arca de Câmara...');
  const chestResult = await page.evaluate(async () => {
    const r = window.dungeonRuntime;
    const chest = r.chests.find(c => c.id === 'bau_ossario');
    if (!chest) return { success: false, reason: 'bau_ossario not found', available: r.chests.map(c => c.id) };

    // Move jogador até a arca (distância < 3.0m)
    const gridDim = r.terrainGrid.length;
    const halfGrid = (gridDim * 0.5) - 0.5;
    r.player.x = (chest.position.x / 4.0) + halfGrid + 0.6;
    r.player.z = (chest.position.z / 4.0) + halfGrid;
    r.updatePlayerVisualPosition();
    r.updateCurrentChamber();
    r.updateChestProximity();

    const bannerBefore = !document.getElementById('chestPromptBanner')?.classList.contains('hidden');
    const invBefore = r.inventory.length;

    // Aciona interação
    r.interactWithNearbyChest();

    return {
      success: true,
      bannerWasVisible: bannerBefore,
      invBefore,
      invAfter: r.inventory.length,
      chestOpened: chest.opened,
      lastLoot: r.inventory[r.inventory.length - 1],
      currentChamber: r.lastChamberId,
      chamberName: document.getElementById('hudChamberBadge')?.textContent
    };
  });

  console.log('🎁 Resultado da interação com o Baú do Ossário:', chestResult);
  await new Promise(r => setTimeout(r, 1200));

  // Abre a doca da Mochila para mostrar o item obtido
  await page.evaluate(() => {
    window.dungeonRuntime.toggleEconomyDock('character');
  });
  await new Promise(r => setTimeout(r, 600));

  const screenshotPath2 = path.join(ARTIFACT_DIR, 'prova_dungeon_estrato3_bau_mochila.png');
  await page.screenshot({ path: screenshotPath2 });
  console.log(`📸 Prova 2 capturada: ${screenshotPath2}`);

  await browser.close();
  console.log('🎉 Verificação concluída com sucesso!');
}

testEstrato3().catch(err => {
  console.error('❌ Falha no teste:', err);
  process.exit(1);
});
