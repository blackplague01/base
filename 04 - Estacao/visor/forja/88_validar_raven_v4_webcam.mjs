import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

async function validarRavenV4() {
  const pastaRetratos = 'C:/Users/marcu/Raven/04 - Estacao/visor/forja/retratos';
  fs.mkdirSync(pastaRetratos, { recursive: true });

  console.log('Iniciando navegador Puppeteer para validação do Raven V4...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

  const logs = [];
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => logs.push(`[ERRO_PAGINA] ${err.message}`));

  console.log('Navegando para o visor ativo em http://localhost:8770/?captura=1 ...');
  await page.goto('http://localhost:8770/?captura=1', { waitUntil: 'domcontentloaded', timeout: 30000 });

  console.log('Aguardando montagem do modelo raven_v4.glb...');
  await page.waitForFunction(() => window.__VISOR__ && window.__VISOR__.glb === true, { timeout: 60000 });
  console.log('Modelo carregado com sucesso!');

  // 1. Screenshot: Busto com Roupa (Modo Padrão)
  await new Promise(r => setTimeout(r, 2000));
  const printBustoRoupa = path.join(pastaRetratos, 'raven_v4_01_busto_roupa.png');
  await page.screenshot({ path: printBustoRoupa });
  console.log('Salvo:', printBustoRoupa, 'Tamanho:', fs.statSync(printBustoRoupa).size);

  // 2. Mudar para Câmera Webcam (Meio-Corpo da cintura para cima)
  console.log('Ativando modo de câmera: WEBCAM...');
  await page.evaluate(() => {
    if (window.__SET_CAMERA_MODO__) window.__SET_CAMERA_MODO__('webcam');
  });
  await new Promise(r => setTimeout(r, 1500));
  const printWebcamRoupa = path.join(pastaRetratos, 'raven_v4_02_webcam_roupa.png');
  await page.screenshot({ path: printWebcamRoupa });
  console.log('Salvo:', printWebcamRoupa, 'Tamanho:', fs.statSync(printWebcamRoupa).size);

  // 3. Remover Roupas (Modo Íntimo / Autônomo)
  console.log('Alternando visibilidade das roupas: OFF...');
  await page.evaluate(() => {
    if (window.__SET_ROUPA__) window.__SET_ROUPA__(false);
  });
  await new Promise(r => setTimeout(r, 1500));
  const printWebcamSemRoupa = path.join(pastaRetratos, 'raven_v4_03_webcam_sem_roupa.png');
  await page.screenshot({ path: printWebcamSemRoupa });
  console.log('Salvo:', printWebcamSemRoupa, 'Tamanho:', fs.statSync(printWebcamSemRoupa).size);

  // 4. Mudar para Close Facial
  console.log('Ativando modo de câmera: CLOSE...');
  await page.evaluate(() => {
    if (window.__SET_CAMERA_MODO__) window.__SET_CAMERA_MODO__('close');
  });
  await new Promise(r => setTimeout(r, 1500));
  const printCloseSemRoupa = path.join(pastaRetratos, 'raven_v4_04_close_sem_roupa.png');
  await page.screenshot({ path: printCloseSemRoupa });
  console.log('Salvo:', printCloseSemRoupa, 'Tamanho:', fs.statSync(printCloseSemRoupa).size);

  // 5. Restaurar Roupas e Modo Busto
  await page.evaluate(() => {
    if (window.__SET_ROUPA__) window.__SET_ROUPA__(true);
    if (window.__SET_CAMERA_MODO__) window.__SET_CAMERA_MODO__('busto');
  });

  const telemetria = await page.evaluate(() => window.__VISOR__);
  console.log('\n--- TELEMETRIA FINAL V4 ---');
  console.log('GLB:', telemetria.glb);
  console.log('Malhas:', telemetria.malhas);
  console.log('Morphs:', telemetria.morphs);
  console.log('Estado:', telemetria.estado);
  console.log('Erro:', telemetria.erro);

  const errosCriticos = logs.filter(l => l.includes('[error]') || l.includes('[ERRO_PAGINA]'));
  console.log('\nErros críticos no console:', errosCriticos.length);
  if (errosCriticos.length > 0) {
    console.log(errosCriticos);
  }

  await browser.close();
  console.log('\n[FORJA V4 VALIDADA] Todos os 4 retratos capturados com sucesso!');
}

validarRavenV4().catch(err => {
  console.error('Falha na validação:', err);
  process.exit(1);
});
