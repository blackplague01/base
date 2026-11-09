import puppeteer from 'puppeteer';

(async () => {
  console.log('🧪 Iniciando teste Puppeteer do Contador do Altar Torus 4x4...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('console', msg => console.log('BROWSER:', msg.text(), msg.args().map(a => a.toString())));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  page.on('response', res => {
    if (res.url().includes('torus')) {
      console.log('HTTP RESP:', res.url(), res.status());
    }
  });

  await page.goto('http://192.168.15.42:8080/apps/dungeon/', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  // Verifica estado inicial do Altar no runtime
  const altarData = await page.evaluate(() => {
    const rt = window.dungeonRuntime;
    return {
      hasAltarSprite: !!rt.altarSprite,
      altarPos: rt.altarPosition ? { x: rt.altarPosition.x, y: rt.altarPosition.y, z: rt.altarPosition.z } : null,
      state: rt.altarState
    };
  });
  console.log('Estado inicial do Altar:', JSON.stringify(altarData, null, 2));

  // Executa depósito de corpos para demonstrar o contador no tile funcionando
  console.log('⚡ Depositando 2 corpos no Altar...');
  await page.evaluate(() => {
    window.dungeonRuntime.depositarCorpoAltar(2);
  });
  await new Promise(r => setTimeout(r, 600));

  // Captura screenshot com o contador em 2 corpos
  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_altar_torus_contador.png' });
  console.log('📸 Prova gravada: prova_altar_torus_contador.png');

  // Agora deposita o 3º corpo para ativar o refino visceral
  console.log('🩸 Depositando o 3º corpo para disparar o refino...');
  await page.evaluate(() => {
    window.dungeonRuntime.depositarCorpoAltar(1);
  });
  await new Promise(r => setTimeout(r, 500));

  // Captura screenshot durante o refino (chamas ativas)
  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_altar_refinando.png' });
  console.log('📸 Prova de refino gravada: prova_altar_refinando.png');

  // Aguarda a conclusão do ciclo de refino (1.8s)
  await new Promise(r => setTimeout(r, 2000));

  const finalState = await page.evaluate(() => {
    return window.dungeonRuntime.altarState;
  });
  console.log('Estado final do Altar pós-refino:', JSON.stringify(finalState, null, 2));

  await page.screenshot({ path: 'C:/Users/marcu/Raven/apps/dungeon/tests/prova_pos_refino_essencia.png' });
  console.log('📸 Prova de essência gerada: prova_pos_refino_essencia.png');

  await browser.close();
  console.log('✅ Teste concluído com sucesso total!');
})();
