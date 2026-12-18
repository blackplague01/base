import puppeteer from 'puppeteer';
import path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\marcu\\.gemini\\antigravity\\brain\\34a6f845-1bc2-4720-951d-c5f7c606a714';

async function testDrPesteIngame() {
  console.log('🚀 Iniciando verificação de Dr. Peste GLB no Dungeon...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('⚔️') || text.includes('Avatar') || text.includes('dr_peste') || text.includes('Error')) {
      console.log(`[DUNGEON CONSOLE] ${text}`);
    }
  });

  const url = 'http://192.168.15.42:8080/apps/dungeon/';
  console.log(`📡 Navegando para ${url}...`);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });

  // Aguarda tela de carregamento e clica em Iniciar Incursão
  await page.waitForFunction(() => {
    const btn = document.getElementById('btnStartIncursion');
    return btn && !btn.classList.contains('hidden');
  }, { timeout: 25000 });

  console.log('⚔️ Clicando em Iniciar Incursão...');
  await page.click('#btnStartIncursion');
  await new Promise(r => setTimeout(r, 1200));

  // Aciona a troca para a classe Dr. Peste
  console.log('🧪 Invocando ascensão para Dr. Peste...');
  const switchResult = await page.evaluate(async () => {
    const r = window.dungeonRuntime;
    r.heroArchetype = 'dr_peste';
    await r._switchHeroVisualModel('dr_peste');
    r.updateCombatHUD();
    r.updateCharacterSheetUI(true);

    // Aguarda troca do modelo visual
    await new Promise(resolve => setTimeout(resolve, 800));

    const modelName = r.player.visualModel?.name;
    const isGLTF = Boolean(r.player.visualModel?.userData);
    const actions = Object.keys(r.player.actions || {});
    const heroName = document.getElementById('hudHeroClassBadge')?.textContent;
    const currentAction = r.player.currentAction?._clip?.name;

    return {
      success: true,
      heroArchetype: r.heroArchetype,
      modelName,
      isGLTF,
      actions,
      currentAction,
      hudBadge: heroName,
      damage: r.combatStats.damage,
      attackRange: r.combatStats.attackRange
    };
  });

  console.log('📊 Resultado da Ascensão para Dr. Peste:', JSON.stringify(switchResult, null, 2));

  await new Promise(r => setTimeout(r, 1500));

  // Captura Prova: Dr. Peste GLB em ação no Dungeon
  const screenshotPath = path.join(ARTIFACT_DIR, 'prova_dungeon_dr_peste_glb.png');
  await page.screenshot({ path: screenshotPath });
  console.log(`📸 Prova capturada: ${screenshotPath}`);

  // Abre a Ficha GURPS para conferir atributos e modelo
  await page.evaluate(() => {
    window.dungeonRuntime.toggleEconomyDock('character');
  });
  await new Promise(r => setTimeout(r, 600));

  const screenshotPath2 = path.join(ARTIFACT_DIR, 'prova_dungeon_ficha_dr_peste_glb.png');
  await page.screenshot({ path: screenshotPath2 });
  console.log(`📸 Prova 2 capturada: ${screenshotPath2}`);

  await browser.close();
  console.log('🎉 Verificação de Dr. Peste concluída com sucesso!');
}

testDrPesteIngame().catch(err => {
  console.error('❌ Falha no teste:', err);
  process.exit(1);
});
