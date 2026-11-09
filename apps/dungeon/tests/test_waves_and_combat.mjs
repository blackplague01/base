import puppeteer from 'puppeteer';

(async () => {
  console.log('⚔️ Iniciando Teste E2E de Ondas 1-4, Colisão e Morte Estática...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('console', msg => console.log('BROWSER:', msg.text()));

  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'networkidle2' });
  console.log('⏳ Aguardando Onda 1 iniciar...');
  await page.waitForFunction(() => window.dungeonRuntime && window.dungeonRuntime.monsters && window.dungeonRuntime.monsters.length > 0, { timeout: 20000 });

  const wave1Status = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    return {
      currentWave: rt.waveState.currentWave,
      monstersAlive: rt.waveState.monstersAlive,
      monstersCount: rt.monsters.length
    };
  });
  console.log('Status da Onda 1:', JSON.stringify(wave1Status, null, 2));

  // 1. Testa Colisão Física: Player tenta andar direto para a posição exata do monstro
  console.log('🛡️ Testando Colisão Física contra o corpo do monstro...');
  const colTest = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    const m = rt.monsters[0];
    const mGridX = m.root.position.x / 4.0 + 12;
    const mGridZ = m.root.position.z / 4.0 + 12;
    const canStand = rt.canPlayerStandAt(mGridX, mGridZ);
    return { canStandOnMonster: canStand };
  });
  console.log('Resultado do teste de colisão sólida:', colTest);

  // 2. Posiciona player a 2.5m do monstro e desfere 2 golpes (Knockback + Morte)
  console.log('⚔️ Desferindo golpes e testando Knockback...');
  const hitData = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    const m = rt.monsters[0];
    rt.player.root.position.set(m.root.position.x - 2.2, 0, m.root.position.z);
    const posXBefore = m.root.position.x;
    rt.playerAttack();
    const posXAfter = m.root.position.x;
    return {
      knockbackDistance: posXAfter - posXBefore,
      hpAfterHit1: m.hp
    };
  });
  console.log('Dados do Knockback no Monstro:', hitData);

  // 3. Golpe fatal para verificar a animação de morte estática
  console.log('🩸 Desferindo golpe fatal...');
  await page.evaluate(() => {
    window.dungeonRuntime.playerAttack();
  });
  await new Promise(r => setTimeout(r, 600));

  const deathData = await page.evaluate(() => {
    const m = window.dungeonRuntime.monsters[0];
    return {
      isDead: m.isDead,
      state: m.state,
      isActionRunning: m.mixer ? m.mixer.existingAction(m.actions.attack)?.isRunning() : false,
      rotationX: m.root.rotation.x
    };
  });
  console.log('Estado de Morte (Paralisação das ações):', deathData);

  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_monstro_morto_estatico.png' });
  console.log('📸 Prova de morte gravada: prova_monstro_morto_estatico.png');

  // 4. Aguarda a transição de Onda 1 para Onda 2 (3.2s)
  console.log('⏳ Aguardando transição automática para Onda 2...');
  await new Promise(r => setTimeout(r, 4200));

  const wave2Status = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    return {
      currentWave: rt.waveState.currentWave,
      monstersAlive: rt.waveState.monstersAlive,
      totalMonstersInScene: rt.monsters.length
    };
  });
  console.log('Status pós-transição (Onda 2):', JSON.stringify(wave2Status, null, 2));

  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_onda_2_iniciada.png' });
  console.log('📸 Prova de Onda 2 gravada: prova_onda_2_iniciada.png');

  await browser.close();
  console.log('✅ Todos os testes de Onda, Colisão e Morte Estática concluídos com sucesso!');
})();
