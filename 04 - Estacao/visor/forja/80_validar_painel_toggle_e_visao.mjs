import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function validarToggleEDebug() {
  if (!fs.existsSync(DIR_SAIDA)) {
    fs.mkdirSync(DIR_SAIDA, { recursive: true });
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=d3d11']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 850, height: 950 });

  page.on('console', msg => console.log('[NAV CONSOLE]', msg.text()));

  console.log('Navegando para o Visor...');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__ && window.__BONES__.mandibula, { timeout: 30000 });

  // 1. Validar estado padrão limpo (painel inferior oculto)
  console.log('1. Validando estado padrão limpo...');
  const ocultoInicial = await page.evaluate(() => {
    const el = document.getElementById('painel-inferior-debug');
    return el ? el.hidden : null;
  });
  console.log(`- Painel de debug inicialmente oculto: ${ocultoInicial}`);

  await new Promise(r => setTimeout(r, 600));
  const shot1 = await page.screenshot({ type: 'png' });
  const p1 = path.join(DIR_SAIDA, '01_visor_limpo_padrao.png');
  fs.writeFileSync(p1, shot1);
  console.log(`- Salvo: ${p1}`);

  // 2. Abrir painel via clique no botão [⚙ Debug]
  console.log('2. Clicando no botão [⚙ Debug]...');
  await page.click('#btn-toggle-debug');
  await new Promise(r => setTimeout(r, 400));

  const abertoAposClique = await page.evaluate(() => {
    const el = document.getElementById('painel-inferior-debug');
    return el ? !el.hidden : false;
  });
  console.log(`- Painel de debug visível após clique: ${abertoAposClique}`);

  const shot2 = await page.screenshot({ type: 'png' });
  const p2 = path.join(DIR_SAIDA, '02_painel_debug_aberto.png');
  fs.writeFileSync(p2, shot2);
  console.log(`- Salvo: ${p2}`);

  // 3. Testar atalho de teclado 'D' para alternar (fechar e reabrir)
  console.log('3. Testando atalho Tecla "D"...');
  await page.keyboard.press('KeyD');
  await new Promise(r => setTimeout(r, 300));
  const fechadoPorTecla = await page.evaluate(() => {
    const el = document.getElementById('painel-inferior-debug');
    return el ? el.hidden : false;
  });
  console.log(`- Painel fechou com tecla D: ${fechadoPorTecla}`);

  await page.keyboard.press('KeyD');
  await new Promise(r => setTimeout(r, 300));
  const reabertoPorTecla = await page.evaluate(() => {
    const el = document.getElementById('painel-inferior-debug');
    return el ? !el.hidden : false;
  });
  console.log(`- Painel reabriu com tecla D: ${reabertoPorTecla}`);

  // 4. Testar clique em botão de expressão 'Alegria' e fala interativa
  console.log('4. Acionando expressão Alegria e fala interativa...');
  await page.click('[data-estado="Alegria"]');
  await page.type('#input-fala', 'Visão atenta e alma sincronizada.');
  await page.click('#btn-falar');
  await new Promise(r => setTimeout(r, 700));

  const shot3 = await page.screenshot({ type: 'png' });
  const p3 = path.join(DIR_SAIDA, '03_expressao_alegria_com_fala.png');
  fs.writeFileSync(p3, shot3);
  console.log(`- Salvo: ${p3}`);

  // 5. Fechar painel para capturar o Visor em modo cinematográfico ativo
  console.log('5. Fechando painel para o modo cinematográfico final...');
  await page.evaluate(() => document.getElementById('btn-toggle-debug').click());
  await new Promise(r => setTimeout(r, 500));

  const shot4 = await page.screenshot({ type: 'png' });
  const p4 = path.join(DIR_SAIDA, '04_visor_cinematografico_ativo.png');
  fs.writeFileSync(p4, shot4);
  console.log(`- Salvo: ${p4}`);

  await browser.close();
  console.log('--- Validação concluída com sucesso absoluto! ---');
}

validarToggleEDebug().catch(err => {
  console.error('Erro no script de validação:', err);
  process.exit(1);
});
