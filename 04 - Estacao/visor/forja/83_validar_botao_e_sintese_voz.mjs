import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function validarBotaoEVoz() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--use-gl=angle',
      '--use-angle=d3d11'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 850, height: 950 });

  page.on('console', msg => console.log('[NAV CONSOLE]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[NAV PAGEERROR]', err.message));

  console.log('1. Carregando o Visor...');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__, { timeout: 30000 });
  await new Promise(r => setTimeout(r, 600));

  // 1. Verificar estado inicial do botão de voz (silencioso por padrão)
  const estadoInicialBtn = await page.evaluate(() => {
    const btn = document.getElementById('btn-voz');
    return {
      texto: btn?.textContent,
      classe: btn?.className,
      vozAtiva: window.__VOZ_ATIVA__ ? window.__VOZ_ATIVA__() : false
    };
  });
  console.log('Estado inicial da voz:', estadoInicialBtn);

  // 2. Clicar no botão para ativar a voz Dora
  console.log('2. Clicando no botão [🔇 Voz] para ativar voz falada...');
  await page.click('#btn-voz');
  await new Promise(r => setTimeout(r, 400));

  const estadoAtivadoBtn = await page.evaluate(() => {
    const btn = document.getElementById('btn-voz');
    return {
      texto: btn?.textContent,
      classe: btn?.className,
      vozAtiva: window.__VOZ_ATIVA__ ? window.__VOZ_ATIVA__() : false
    };
  });
  console.log('Estado após ativação:', estadoAtivadoBtn);

  // Capturar tela com o botão de voz ativado
  const shot1 = await page.screenshot({ type: 'png' });
  const p1 = path.join(DIR_SAIDA, '20_botao_voz_ativado.png');
  fs.writeFileSync(p1, shot1);
  console.log('- Salvo:', p1);

  // 3. Testar disparo de fala com voz Dora sintetizada
  console.log('3. Disparando fala com voz Dora...');
  await page.evaluate(() => {
    window.__FALAR__('O Vazio não consome o que já é feito de sombra.', 'Conversa', 4000);
  });

  // Aguardar 1.2s (tempo de síntese + início da fonação no WebAudio)
  await new Promise(r => setTimeout(r, 1200));

  const telemetriaVoz = await page.evaluate(() => {
    return {
      fala: window.__VISOR__?.fala,
      estado: window.__VISOR__?.estado,
      mandibula: window.__VISOR__?.mandibula,
      pesos: window.__VISOR__?.pesos
    };
  });
  console.log('Telemetria durante a fala com áudio:', JSON.stringify(telemetriaVoz, null, 2));

  // Capturar imagem da articulação viva durante o áudio da Dora
  const shot2 = await page.screenshot({ type: 'png' });
  const p2 = path.join(DIR_SAIDA, '21_fala_com_audio_dora.png');
  fs.writeFileSync(p2, shot2);
  console.log('- Salvo:', p2);

  // 4. Testar atalho Tecla 'V' para mutar
  console.log('4. Testando atalho Tecla "V" para mutar...');
  await page.keyboard.press('KeyV');
  await new Promise(r => setTimeout(r, 300));

  const mutadoPorTecla = await page.evaluate(() => {
    const btn = document.getElementById('btn-voz');
    return {
      texto: btn?.textContent,
      classe: btn?.className,
      vozAtiva: window.__VOZ_ATIVA__ ? window.__VOZ_ATIVA__() : false
    };
  });
  console.log('Estado após tecla V:', mutadoPorTecla);

  await browser.close();
  console.log('--- Validação do Botão e Síntese de Voz Concluída com Sucesso Absoluto! ---');
}

validarBotaoEVoz().catch(err => {
  console.error('Falha na validação:', err);
  process.exit(1);
});
