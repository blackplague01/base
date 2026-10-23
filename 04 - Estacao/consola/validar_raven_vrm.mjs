import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

async function validarRavenVRM() {
  // ==O CAMINHO VEM DO SCRIPT, NAO DO CWD.== Com `path.resolve('docs/...')` o
  // destino dependia de onde o node fosse chamado: corrido de `consola/`, criou
  // `04 - Estacao/visor/forja/retratos` — o mesmo caminho, um nivel
  // abaixo. Os retratos existiam; so' estavam no sitio errado.
  const pastaSaida = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'visor', 'forja', 'retratos');
  const pastaBrain = 'C:/Users/marcu/.gemini/antigravity/brain/41ccc54c-250b-4401-a98c-a8eadbcc8327';
  fs.mkdirSync(pastaSaida, { recursive: true });

  console.log('Iniciando Puppeteer para validação aprofundada do Raven VRM 1.0...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--no-sandbox',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('[VRM]') || txt.includes('[Raven]') || txt.includes('direcção') || txt.includes('Erro') || txt.includes('Warning')) {
      console.log('BROWSER LOG:', txt);
    }
  });

  console.log('Navegando para http://127.0.0.1:5173/?vrm=/assets/raven.vrm ...');
  await page.goto('http://127.0.0.1:5173/?vrm=/assets/raven.vrm', { waitUntil: 'domcontentloaded' });

  console.log('Aguardando montagem do VRM (timeout 90s)...');
  await page.waitForFunction(() => !!window.__RAVEN_VRM__, { timeout: 90000 });

  const telemetria = await page.evaluate(() => window.__RAVEN_VRM__);
  console.log('Telemetria VRM carregada:', telemetria);

  // Aguardar 3 segundos para estabilização do mixer e texturas
  await new Promise(r => setTimeout(r, 3000));

  // Inspeção profunda da cena WebGL: Malhas, Texturas, Materiais e Ossos
  const relatorioCena = await page.evaluate(() => {
    const vrm = window.__RAVEN_VRM_OBJ__;
    if (!vrm) return { erro: 'vrm não encontrado' };

    const malhas = [];
    const materiais = [];
    const texturas = [];

    vrm.scene.traverse((obj) => {
      if (obj.isMesh) {
        const matArray = Array.isArray(obj.material) ? obj.material : [obj.material];
        const matInfo = matArray.map(m => ({
          name: m?.name || 'sem-nome',
          type: m?.type,
          transparent: m?.transparent,
          opacity: m?.opacity,
          alphaTest: m?.alphaTest,
          depthWrite: m?.depthWrite,
          map: !!m?.map,
          roughness: m?.roughness,
          metalness: m?.metalness,
        }));

        malhas.push({
          name: obj.name,
          visible: obj.visible,
          vertices: obj.geometry?.attributes?.position?.count || 0,
          morphTargetsCount: Object.keys(obj.morphTargetDictionary || {}).length,
          morphKeys: Object.keys(obj.morphTargetDictionary || {}),
          materials: matInfo
        });
      }
    });

    // Medidas e ossos
    const ossosHumanos = {};
    if (vrm.humanoid?.humanBones) {
      for (const [k, v] of Object.entries(vrm.humanoid.humanBones)) {
        if (v && v.node) {
          ossosHumanos[k] = {
            nodeName: v.node.name,
            position: [v.node.position.x, v.node.position.y, v.node.position.z],
            rotation: [v.node.rotation.x, v.node.rotation.y, v.node.rotation.z],
          };
        }
      }
    }

    return {
      malhas,
      totalMalhas: malhas.length,
      ossosHumanosCount: Object.keys(ossosHumanos).length,
      ossosHumanos,
      expressoes: Object.keys(vrm.expressionManager?.expressions || {}),
    };
  });

  console.log(`Relatório da Cena: ${relatorioCena.totalMalhas} malhas, ${relatorioCena.ossosHumanosCount} ossos humanóides.`);
  fs.writeFileSync(path.join(pastaSaida, 'relatorio_cena_raven.json'), JSON.stringify(relatorioCena, null, 2));

  // Helper para salvar screenshot em ambas as pastas
  async function tirarFoto(nomeArquivo) {
    const caminhoLocal = path.join(pastaSaida, nomeArquivo);
    const caminhoBrain = path.join(pastaBrain, nomeArquivo);
    await page.screenshot({ path: caminhoLocal });
    try {
      fs.copyFileSync(caminhoLocal, caminhoBrain);
    } catch (e) {
      console.warn('Erro ao copiar para brain:', e.message);
    }
    console.log(`[CAPTURA OK] ${nomeArquivo}`);
  }

  // 1. Close-up Inicial (Neutro)
  console.log('Capturando: 01_close_neutro...');
  await page.evaluate(() => {
    window.__RAVEN_OVERRIDE_BLINK__ = 0.0;
    window.__RAVEN_OVERRIDE_EXPR__ = {};
  });
  await new Promise(r => setTimeout(r, 600));
  await tirarFoto('raven_vrm_01_close_neutro.png');

  // 2. Expressão: Alegria (Happy)
  console.log('Testando: Alegria (happy)...');
  await page.evaluate(() => {
    window.__RAVEN_OVERRIDE_BLINK__ = 0.0;
    window.__RAVEN_OVERRIDE_EXPR__ = { happy: 1.0, Raven_Alegria: 1.0 };
  });
  await new Promise(r => setTimeout(r, 800));
  await tirarFoto('raven_vrm_02_close_alegria.png');

  // 3. Expressão: Piscar (Blink) - sincronização pálpebra e pestana
  console.log('Testando: Piscar (blink)...');
  await page.evaluate(() => {
    window.__RAVEN_OVERRIDE_EXPR__ = {};
    window.__RAVEN_OVERRIDE_BLINK__ = 1.0;
  });
  await new Promise(r => setTimeout(r, 800));
  await tirarFoto('raven_vrm_03_close_blink.png');

  // 4. Expressão: Tristeza (Sad)
  console.log('Testando: Tristeza (sad)...');
  await page.evaluate(() => {
    window.__RAVEN_OVERRIDE_BLINK__ = 0.0;
    window.__RAVEN_OVERRIDE_EXPR__ = { sad: 1.0, Raven_Tristeza: 1.0 };
  });
  await new Promise(r => setTimeout(r, 800));
  await tirarFoto('raven_vrm_04_close_tristeza.png');

  // 5. Expressão: Falar / Boca Aberta (aa)
  console.log('Testando: Visema Boca Aberta (aa)...');
  await page.evaluate(() => {
    window.__RAVEN_OVERRIDE_BLINK__ = 0.0;
    window.__RAVEN_OVERRIDE_EXPR__ = { aa: 1.0 };
  });
  await new Promise(r => setTimeout(r, 800));
  await tirarFoto('raven_vrm_05_close_boca_aberta.png');

  // Reset de expressões
  await page.evaluate(() => {
    window.__RAVEN_OVERRIDE_BLINK__ = undefined;
    window.__RAVEN_OVERRIDE_EXPR__ = undefined;
  });
  await new Promise(r => setTimeout(r, 400));

  // 6. Câmera: Torso
  console.log('Ajustando Câmera: Torso...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnCam = btns.find(b => b.textContent && b.textContent.includes('📹'));
    if (btnCam) btnCam.click(); // close -> torso
  });
  await new Promise(r => setTimeout(r, 1500));
  await tirarFoto('raven_vrm_06_torso_vestida.png');

  // 7. Câmera: Inteiro (Corpo Inteiro Vestida)
  console.log('Ajustando Câmera: Inteiro...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnCam = btns.find(b => b.textContent && b.textContent.includes('📹'));
    if (btnCam) btnCam.click(); // torso -> inteiro
  });
  await new Promise(r => setTimeout(r, 1500));
  await tirarFoto('raven_vrm_07_inteiro_vestida.png');

  // 8. Traje Toggle: Despida (Corpo Inteiro Sem Roupas)
  console.log('Testando botão Traje (Remover Roupa)...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnRoupa = btns.find(b => b.textContent && (b.textContent.includes('Traje') || b.textContent.includes('Livre')));
    if (btnRoupa) btnRoupa.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await tirarFoto('raven_vrm_08_inteiro_despida.png');

  // 8b. Close-up da Pelve Despida (para auditar restauração da calcinha/anatomia em gen of elf.001)
  console.log('Capturando close-up da pelve despida...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnCam = btns.find(b => b.textContent && b.textContent.includes('📹'));
    if (btnCam) btnCam.click(); // inteiro -> close/torso
  });
  await new Promise(r => setTimeout(r, 1200));
  await tirarFoto('raven_vrm_08b_torso_despida.png');

  // 9. Traje Toggle: Re-vestida
  console.log('Testando botão Traje (Re-vestir)...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btnRoupa = btns.find(b => b.textContent && (b.textContent.includes('Traje') || b.textContent.includes('Livre')));
    if (btnRoupa) btnRoupa.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await tirarFoto('raven_vrm_09_inteiro_revestida.png');

  // 10. Teste de Animação/Gesto
  console.log('Testando disparador de gesto...');
  await page.evaluate(() => {
    if (window.avatarCtl && window.avatarCtl.tocar) {
      window.avatarCtl.tocar('acenar');
    }
  });
  await new Promise(r => setTimeout(r, 1000));
  await tirarFoto('raven_vrm_10_animacao_gesto.png');

  // 11. Teste de Gaze / Olhar e Rotação Ocular
  console.log('Testando Gaze e rotação ocular...');
  await page.evaluate(() => {
    const vrm = window.__RAVEN_VRM_OBJ__;
    if (vrm && vrm.lookAt && vrm.lookAt.target) {
      // Mover o lookTarget para a esquerda superior (X=0.4, Y=olhoY + 0.15)
      vrm.lookAt.target.position.set(0.45, 1.55, 1.2);
    }
  });
  await new Promise(r => setTimeout(r, 800));
  await tirarFoto('raven_vrm_11_gaze_olhar.png');

  console.log('=== TESTES E CAPTURAS CONCLUÍDOS COM SUCESSO! ===');
  await browser.close();
}

validarRavenVRM().catch(console.error);
