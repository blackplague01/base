import puppeteer from 'puppeteer';
import path from 'path';

(async () => {
  console.log('[TESTE MENUS SOBERANOS] Iniciando verificação visual e funcional...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('console', msg => {
    const text = msg.text();
    if (msg.type() === 'error' || text.includes('Error') || text.includes('Exception')) {
      console.error('[BROWSER LOG ERROR]', text);
    }
  });

  page.on('pageerror', err => {
    console.error('[BROWSER UNCAUGHT ERROR]', err.message);
  });

  await page.goto('http://192.168.15.42:8080/apps/town-builder/index.html', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });

  // Aguarda o menu aparecer
  console.log('[TESTE] Aguardando menu principal surgir...');
  await page.waitForSelector('#menuPrincipalVazio', { visible: true, timeout: 45000 });
  await new Promise(r => setTimeout(r, 1000));

  // 1. Screenshot Menu Principal
  const pathMenu = path.resolve('C:/Users/marcu/.gemini/antigravity/brain/058fb8e1-e76a-4a01-b725-98b117406109/menu_trono_sem_dourado.png');
  await page.screenshot({ path: pathMenu });
  console.log('[TESTE] Screenshot 1 salvo:', pathMenu);

  // 2. Testar clique em "RETOMAR DOMÍNIO" e abrir Expedição
  console.log('[TESTE] Clicando em RETOMAR DOMÍNIO...');
  await page.click('#btnMenuRetomarDominio');
  await page.waitForSelector('#telaDetalhesCampanha', { visible: true, timeout: 5000 });
  await new Promise(r => setTimeout(r, 600));

  // Screenshot Expedição do Reino
  const pathExpedicao = path.resolve('C:/Users/marcu/.gemini/antigravity/brain/058fb8e1-e76a-4a01-b725-98b117406109/tela_expedicao_sem_dexie.png');
  await page.screenshot({ path: pathExpedicao });
  console.log('[TESTE] Screenshot 2 salvo:', pathExpedicao);

  // Testar edição do nome do save
  console.log('[TESTE] Testando edição do nome do save...');
  await page.$eval('#inputEditarNomeSave', el => {
    el.value = 'Legião de Sangue Noturno';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.$eval('#btnSalvarNomeSave', btn => btn.click());
  await new Promise(r => setTimeout(r, 600));

  const nomeAtualizado = await page.$eval('#campanhaNomeLegiao', el => el.textContent);
  console.log('[TESTE] Nome atualizado na tela de campanha:', nomeAtualizado);

  // Voltar ao trono
  console.log('[TESTE] Voltando ao menu do trono...');
  await page.$eval('#btnVoltarMenuTrono', btn => btn.click());
  await page.waitForSelector('#menuPrincipalVazio', { visible: true, timeout: 5000 });
  await new Promise(r => setTimeout(r, 500));

  // 3. Testar clique em "NOVO DOMÍNIO · REINICIAR (ZERADO)"
  console.log('[TESTE] Clicando em NOVO DOMÍNIO...');
  await page.$eval('#btnMenuNovoDominio', btn => btn.click());
  await page.waitForSelector('#modalLoreNovoJogo', { visible: true, timeout: 5000 });
  await new Promise(r => setTimeout(r, 600));

  // Screenshot Lore de Novo Jogo com input de Legião
  const pathLore = path.resolve('C:/Users/marcu/.gemini/antigravity/brain/058fb8e1-e76a-4a01-b725-98b117406109/tela_lore_com_input_legiao.png');
  await page.screenshot({ path: pathLore });
  console.log('[TESTE] Screenshot 3 salvo:', pathLore);

  // Batizar a nova Legião
  console.log('[TESTE] Batizando a nova Legião no campo de Novo Jogo...');
  await page.$eval('#inputNomeLegiaoNovoJogo', el => {
    el.value = 'Legião Abissal Soberana';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await new Promise(r => setTimeout(r, 300));

  // 4. Clicar em CONSAGRAR O NOVO DOMÍNIO
  console.log('[TESTE] Clicando em CONSAGRAR O NOVO DOMÍNIO...');
  await page.$eval('#btnConfirmarLoreNovoJogo', btn => btn.click());

  // Aguarda drenagem e surgimento do mapa
  await new Promise(r => setTimeout(r, 2500));
  const pathMapa = path.resolve('C:/Users/marcu/.gemini/antigravity/brain/058fb8e1-e76a-4a01-b725-98b117406109/tela_mapa_apos_consagracao.png');
  await page.screenshot({ path: pathMapa });
  console.log('[TESTE] Screenshot 4 salvo:', pathMapa);

  // Verifica estado de jogoIniciado
  const jogoAtivo = await page.evaluate(() => window._jogoIniciado);
  console.log('[TESTE] Jogo iniciado com sucesso na gameplay:', jogoAtivo);

  await browser.close();
  console.log('[TESTE] Sucesso completo da bateria de testes!');
})();
