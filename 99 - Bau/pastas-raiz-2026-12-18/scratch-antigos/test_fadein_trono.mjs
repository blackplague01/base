import puppeteer from 'puppeteer';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/marcu/.gemini/antigravity/brain/058fb8e1-e76a-4a01-b725-98b117406109';

(async () => {
  console.log('[Puppeteer] Iniciando verificação do Fade In do Trono...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Calice') || text.includes('VOID') || text.includes('Trono') || text.includes('BloodCup')) {
      console.log('  [Browser]', text);
    }
  });

  page.on('pageerror', err => {
    console.error('  [PageError]', err.toString());
  });

  console.log('[Puppeteer] Navegando para o Town Builder...');
  await page.goto('http://192.168.15.42:8080/apps/town-builder/?t=' + Date.now(), {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });

  console.log('[Puppeteer] Aguardando #menuPrincipalVazio.ativo...');
  await page.waitForSelector('#menuPrincipalVazio.ativo', { timeout: 45000 });

  console.log('[Puppeteer] Menu ativo detectado! Aguardando 1.2s para estabilização do fade in...');
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'menu_fadein_estabilizado.png') });

  // Inspeciona estilos computados do container de ações
  const estilo = await page.evaluate(() => {
    const el = document.querySelector('.menu-acoes-container');
    if (!el) return null;
    const computed = window.getComputedStyle(el);
    return {
      opacity: computed.opacity,
      transform: computed.transform,
      filter: computed.filter,
      animationName: computed.animationName,
      width: computed.width
    };
  });

  console.log('[Puppeteer] Estilos computados de .menu-acoes-container:', estilo);

  await browser.close();
  console.log('[Puppeteer] Concluído com louvor!');
})();
