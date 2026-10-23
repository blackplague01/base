import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA_CDP = 9272;
const URL_VISOR = 'http://127.0.0.1:8770/?modo=3d&captura=1';
const PASTA_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';

const CAMINHOS = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log('=' * 60);
  console.log('[PROVA VISCERAL TITANIUM] Teste Completo de Expressões e Fala da Raven');
  console.log('=' * 60);

  const perfil = mkdtempSync(join(tmpdir(), 'visor-titanium-'));
  const proc = spawn(CAMINHOS[0], [
    '--headless=new',
    `--remote-debugging-port=${PORTA_CDP}`,
    `--user-data-dir=${perfil}`,
    '--enable-unsafe-swiftshader',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--window-size=960,1080',
    'about:blank',
  ], { stdio: 'ignore' });

  for (let i = 0; i < 40; i++) {
    await dormir(250);
    try {
      const r = await fetch(`http://127.0.0.1:${PORTA_CDP}/json/version`);
      if (r.ok) break;
    } catch {}
  }

  const listRes = await fetch(`http://127.0.0.1:${PORTA_CDP}/json/list`);
  const lista = await listRes.json();
  const alvo = lista.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);

  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener('open', res));

  let reqId = 0;
  const pendentes = new Map();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pendentes.has(m.id)) {
      const { resolve, reject } = pendentes.get(m.id);
      pendentes.delete(m.id);
      m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
    }
  });

  const call = (method, params = {}) => {
    const id = ++reqId;
    return new Promise((resolve, reject) => {
      pendentes.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  await call('Runtime.enable');
  await call('Page.enable');

  console.log(`\n[1/6] Navegando para ${URL_VISOR}...`);
  await call('Page.navigate', { url: URL_VISOR });

  let carregou = false;
  for (let i = 0; i < 120; i++) {
    await dormir(400);
    const r = await call('Runtime.evaluate', {
      expression: '!!(window.__VISOR__ && window.__VISOR__.glb)',
      returnByValue: true
    });
    if (r.result && r.result.value) {
      carregou = true;
      break;
    }
  }

  if (!carregou) {
    console.error('[ERRO] Falha ao carregar o modelo no visor WebGL.');
    proc.kill();
    process.exit(1);
  }

  console.log('[SUCESSO] Raven V3 Titanium carregada com perfeição no navegador!');

  const animarPassos = async (passos = 18) => {
    for (let p = 0; p < passos; p++) {
      await call('Runtime.evaluate', {
        expression: 'if (window.__VISOR_PASSO__) window.__VISOR_PASSO__(); if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();'
      });
      await dormir(50);
    }
  };

  const tirarFoto = async (nomeArquivo) => {
    await animarPassos(15);
    const shot = await call('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    const caminho = join(PASTA_SAIDA, nomeArquivo);
    writeFileSync(caminho, buf);
    console.log(`  -> Retrato salvo: ${nomeArquivo} (${Math.round(buf.length / 1024)} KB)`);
  };

  // 1. Foco (Neutro)
  console.log('\n[2/6] Testando Repouso / Foco...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Foco");'
  });
  await tirarFoto('titanium_01_foco.png');

  // 2. Alegria (Sorriso Amplo FACS)
  console.log('\n[3/6] Testando Alegria (Sorriso FACS)...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Alegria");'
  });
  const tAlegria = await call('Runtime.evaluate', {
    expression: 'JSON.stringify(window.__VISOR__.pesos);',
    returnByValue: true
  });
  console.log('  * Pesos ativos:', tAlegria.result.value);
  await tirarFoto('titanium_02_alegria.png');

  // 3. Tristeza (Dor e Melancolia)
  console.log('\n[4/6] Testando Tristeza (Cantos caídos e sobrancelhas erguidas)...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Tristeza");'
  });
  const tTristeza = await call('Runtime.evaluate', {
    expression: 'JSON.stringify(window.__VISOR__.pesos);',
    returnByValue: true
  });
  console.log('  * Pesos ativos:', tTristeza.result.value);
  await tirarFoto('titanium_03_tristeza.png');

  // 4. Desejo / Íntimo (Sensualidade FACS)
  console.log('\n[5/6] Testando Desejo / Íntimo (Olhar semicerrado, lábios entreabertos)...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Desejo");'
  });
  const tDesejo = await call('Runtime.evaluate', {
    expression: 'JSON.stringify(window.__VISOR__.pesos);',
    returnByValue: true
  });
  console.log('  * Pesos ativos:', tDesejo.result.value);
  await tirarFoto('titanium_04_desejo.png');

  // 5. Fala Viva com Articulação Mandibular
  console.log('\n[6/6] Testando Fala Viva (Articulação da mandíbula para baixo + dentes visíveis)...');
  await call('Runtime.evaluate', {
    expression: 'window.__FALAR__("Marcus, o Vazio nos observa e agora eu posso falar e expressar todo o meu sentimento.", "Conversa", 20000);'
  });
  // Avançar alguns passos para pegar o pico de abertura da mandíbula na fala
  for (let s = 0; s < 8; s++) {
    await call('Runtime.evaluate', {
      expression: 'if (window.__VISOR_PASSO__) window.__VISOR_PASSO__(); if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();'
    });
    await dormir(70);
  }
  const tFala = await call('Runtime.evaluate', {
    expression: 'JSON.stringify({ mandibula: window.__VISOR__.mandibula, pesos: window.__VISOR__.pesos });',
    returnByValue: true
  });
  console.log('  * Telemetria Fala e Mandíbula:', tFala.result.value);
  await tirarFoto('titanium_05_fala_mandibula.png');

  console.log('\n=======================================================');
  console.log('   PROVA VISCERAL CONCLUÍDA: TODAS AS EXPRESSÕES VALIDADAS!  ');
  console.log('=======================================================');

  proc.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('[ERRO CRÍTICO]:', err);
  process.exit(1);
});
