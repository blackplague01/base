import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://localhost:8770/?captura=1';
const DIR_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

async function validarEscutaHandsfree() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      '--use-gl=angle',
      '--use-angle=d3d11'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 850, height: 950 });

  page.on('console', msg => console.log('[NAV CONSOLE]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[NAV PAGEERROR]', err.message));

  console.log('1. Carregando o Visor com Escuta...');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__BONES__, { timeout: 30000 });
  await new Promise(r => setTimeout(r, 600));

  // 1. Validar presença do botão de escuta
  const estadoInicial = await page.evaluate(() => {
    const btn = document.getElementById('btn-escuta');
    return {
      texto: btn?.textContent,
      classe: btn?.className,
      ativo: window.__ESCUTA_RAVEN__?.ativo
    };
  });
  console.log('Estado inicial do botão de escuta:', estadoInicial);

  // 2. Ligar a voz Dora primeiro para o ciclo completo
  await page.click('#btn-voz');
  await new Promise(r => setTimeout(r, 300));

  // 3. Ligar a escuta (via clique no botão)
  console.log('2. Clicando no botão [🎙️ Escuta]...');
  await page.click('#btn-escuta');
  await new Promise(r => setTimeout(r, 500));

  const estadoAtivado = await page.evaluate(() => {
    const btn = document.getElementById('btn-escuta');
    return {
      texto: btn?.textContent,
      classe: btn?.className,
      ativo: window.__ESCUTA_RAVEN__?.ativo
    };
  });
  console.log('Estado da escuta após clique:', estadoAtivado);

  // Capturar tela com os botões multimodais (Visão, Voz, Escuta)
  const shot1 = await page.screenshot({ type: 'png' });
  const p1 = path.join(DIR_SAIDA, '30_botoes_multimodais_ativos.png');
  fs.writeFileSync(p1, shot1);
  console.log('- Salvo:', p1);

  // 4. Simular fala do usuário para a Raven: "Oi Raven, como você está?"
  console.log('3. Simulando fala do usuário (Hands-Free): "Oi Raven, como você está?"...');
  await page.evaluate(() => {
    window.__ESCUTA_RAVEN__.exibirFalaUsuario('Oi Raven, como você está?', true);
    window.__ESCUTA_RAVEN__.processarFalaUsuario('Oi Raven, como você está?');
  });

  // Aguardar 1.5s para a síntese da resposta da Raven e início da fala com voz Dora
  await new Promise(r => setTimeout(r, 1500));

  const telemetriaCiclo = await page.evaluate(() => {
    return {
      falaNaTela: document.getElementById('fala')?.textContent,
      estadoRaven: document.getElementById('estado')?.textContent,
      mandibula: window.__VISOR__?.mandibula,
      pesos: window.__VISOR__?.pesos
    };
  });
  console.log('Telemetria da resposta da Raven:', JSON.stringify(telemetriaCiclo, null, 2));

  // Capturar imagem da Raven respondendo vocalmente à pergunta do usuário
  const shot2 = await page.screenshot({ type: 'png' });
  const p2 = path.join(DIR_SAIDA, '31_resposta_handsfree_da_raven.png');
  fs.writeFileSync(p2, shot2);
  console.log('- Salvo:', p2);

  // 5. Testar tecla 'M' para alternar a escuta
  console.log('4. Testando atalho Tecla "M" para desativar a escuta...');
  await page.keyboard.press('KeyM');
  await new Promise(r => setTimeout(r, 300));

  const mutadoPorTeclaM = await page.evaluate(() => {
    const btn = document.getElementById('btn-escuta');
    return {
      texto: btn?.textContent,
      classe: btn?.className,
      ativo: window.__ESCUTA_RAVEN__?.ativo
    };
  });
  console.log('Estado após tecla M:', mutadoPorTeclaM);

  await browser.close();
  console.log('--- Validação da Audição Hands-Free Concluída com Sucesso! ---');
}

validarEscutaHandsfree().catch(err => {
  console.error('Falha no teste de escuta:', err);
  process.exit(1);
});
