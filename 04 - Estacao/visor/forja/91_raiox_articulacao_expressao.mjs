import puppeteer from 'puppeteer';
import fs from 'fs';

async function auditarArticulacao() {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const logsConsole = [];
  page.on('console', msg => logsConsole.push({ tipo: msg.type(), texto: msg.text() }));
  page.on('pageerror', err => logsConsole.push({ tipo: 'erro_pagina', texto: err.message }));

  console.log('Navegando para o visor ativo em http://localhost:8770/ ...');
  await page.goto('http://localhost:8770/', { waitUntil: 'domcontentloaded' });

  // Aguardar montagem do modelo
  await new Promise(r => setTimeout(r, 6000));

  console.log('Extraindo raio-X completo da mecânica facial e óssea...');

  const raioX = await page.evaluate(() => {
    // 1. Diagnóstico do Visor
    const diag = window.__VISOR__ || {};

    // 2. Ossos encontrados e reconhecidos
    const bones = window.__BONES__ || {};
    const infoBones = {};
    for (const [k, b] of Object.entries(bones)) {
      if (b) {
        infoBones[k] = {
          nome: b.name,
          tipo: b.type,
          posicao: { x: b.position.x, y: b.position.y, z: b.position.z },
          rotacao: { x: b.rotation.x, y: b.rotation.y, z: b.rotation.z }
        };
      } else {
        infoBones[k] = null;
      }
    }

    // 3. Morphs targets presentes na malha da face (Serena Mesh)
    let morphsFace = {};
    let malhaFaceNome = '';
    // Procurar a malha principal que tem morph targets
    const cena = window.__THREE_SCENE__; // se existir, ou inspecionar via diag
    
    // Inspecionar todos os morphs registrados em alvos
    // alvos é Map interno, mas podemos pegar pelos pesos ativos ou telemetria
    return {
      telemetria: diag,
      ossosReconhecidos: infoBones,
      controlesGlobais: {
        falar: typeof window.__FALAR__ === 'function',
        setEstado: typeof window.__SET_ESTADO__ === 'function',
        setMorph: typeof window.__SET_MORPH__ === 'function',
        setRoupa: typeof window.__SET_ROUPA__ === 'function',
        setCamera: typeof window.__SET_CAMERA_MODO__ === 'function',
        cameraModo: window.__GET_CAMERA_MODO__ ? window.__GET_CAMERA_MODO__() : null,
        roupaAtiva: window.__GET_ROUPA_ESTADO__ ? window.__GET_ROUPA_ESTADO__() : null
      }
    };
  });

  // Testar uma articulação de fala e capturar comportamento da mandíbula
  console.log('Testando articulação de fala ("A verdade do Vazio ressoa...")');
  await page.evaluate(() => {
    if (window.__FALAR__) {
      window.__FALAR__('A verdade do Vazio ressoa em cada fibra do código.', 'Conversa', 3000);
    }
  });

  // Aguardar 500ms no meio da fala
  await new Promise(r => setTimeout(r, 600));

  const telemetriaFalando = await page.evaluate(() => window.__VISOR__);

  // Testar uma expressão emocional: Alegria
  await page.evaluate(() => {
    if (window.__SET_ESTADO__) {
      window.__SET_ESTADO__('Alegria');
    }
  });
  await new Promise(r => setTimeout(r, 600));
  const telemetriaAlegria = await page.evaluate(() => window.__VISOR__);

  const relatorio = {
    timestamp: new Date().toISOString(),
    logsConsole,
    raioX,
    telemetriaFalando,
    telemetriaAlegria
  };

  fs.writeFileSync(
    'C:/Users/marcu/Raven/04 - Estacao/visor/forja/relatorio_articulacao_facial.json',
    JSON.stringify(relatorio, null, 2)
  );

  console.log('Relatório de articulação gravado com sucesso!');
  await browser.close();
}

auditarArticulacao().catch(err => {
  console.error('Falha na auditoria:', err);
  process.exit(1);
});
