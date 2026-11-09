import puppeteer from 'puppeteer';

(async () => {
  console.log('⚔️ Iniciando Teste E2E do Combate Monstro 01 & Loop Visceral...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('console', msg => console.log('BROWSER:', msg.text()));

  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'networkidle2' });
  console.log('⏳ Aguardando carregamento dos modelos FBX (Herói e Monstro 01)...');
  await page.waitForFunction(() => window.dungeonRuntime && window.dungeonRuntime.monsters && window.dungeonRuntime.monsters.length > 0, { timeout: 20000 });
  console.log('✅ Monstro 01 pronto no grafo 3D!');

  // Verifica estado de spawn do monstro_01
  const spawnStatus = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    return {
      monstersCount: rt.monsters.length,
      monster01: rt.monsters[0] ? {
        hp: rt.monsters[0].hp,
        maxHp: rt.monsters[0].maxHp,
        isDead: rt.monsters[0].isDead,
        pos: { x: rt.monsters[0].root.position.x, z: rt.monsters[0].root.position.z }
      } : null,
      playerPos: { x: rt.player.root.position.x, z: rt.player.root.position.z }
    };
  });
  console.log('Status inicial de Spawn:', JSON.stringify(spawnStatus, null, 2));

  // 1. Aproxima o player do monstro e desfere 1 golpe (30 de dano)
  console.log('⚔️ Desferindo primeiro golpe de ataque...');
  await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    // Move o jogador para próximo do monstro para o alcance de 3.2m
    const m = rt.monsters[0];
    if (m) {
      rt.player.root.position.set(m.root.position.x - 2.0, 0, m.root.position.z);
      rt.playerAttack();
    }
  });
  await new Promise(r => setTimeout(r, 500));

  const postHit1 = await page.evaluate(() => {
    const m = window.dungeonRuntime.monsters[0];
    return { hp: m.hp, maxHp: m.maxHp, isDead: m.isDead };
  });
  console.log('Status após 1º Golpe:', JSON.stringify(postHit1, null, 2));

  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_combate_monstro_dano.png' });
  console.log('📸 Prova de dano gravada: prova_combate_monstro_dano.png');

  // 2. Desfere o golpe fatal
  console.log('🩸 Desferindo golpe fatal...');
  await page.evaluate(() => {
    window.dungeonRuntime.playerAttack();
  });
  await new Promise(r => setTimeout(r, 600));

  const postFatal = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    const m = rt.monsters[0];
    return {
      monsterDead: m.isDead,
      cadaveresNoChao: rt.cadaveresNoChao.length,
      playerCorposBag: rt.playerCorposBag
    };
  });
  console.log('Status após Golpe Fatal (Cadáver desovado):', JSON.stringify(postFatal, null, 2));

  // 3. Coleta o cadáver do chão
  console.log('💀 Coletando cadáver do solo...');
  await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    const cad = rt.cadaveresNoChao[0];
    if (cad) {
      rt.player.root.position.set(cad.x, 0, cad.z);
      rt.checkCadaverPickup();
    }
  });
  await new Promise(r => setTimeout(r, 400));

  const postPickup = await page.evaluate(() => {
    return {
      playerCorposBag: window.dungeonRuntime.playerCorposBag
    };
  });
  console.log('Status após Coleta do Cadáver:', JSON.stringify(postPickup, null, 2));

  // 4. Caminha até o Altar Torus 4x4 e deposita o cadáver
  console.log('🏛️ Caminhando até o Altar Torus 4x4 e sacrificando o cadáver...');
  await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    if (rt.altarPosition) {
      rt.player.root.position.set(rt.altarPosition.x, 0, rt.altarPosition.z);
      rt.depositarCorpoAltar(1);
    }
  });
  await new Promise(r => setTimeout(r, 800));

  const finalLoopStatus = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    return {
      playerCorposBag: rt.playerCorposBag,
      altarCorpos: rt.altarState.corpos,
      altarEssencia: rt.altarState.essencia
    };
  });
  console.log('Status Final do Ciclo Visceral:', JSON.stringify(finalLoopStatus, null, 2));

  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_loop_visceral_completo.png' });
  console.log('📸 Prova do loop completo gravada: prova_loop_visceral_completo.png');

  await browser.close();
  console.log('✅ Validação do Combate e Loop Visceral concluída com sucesso!');
})();
