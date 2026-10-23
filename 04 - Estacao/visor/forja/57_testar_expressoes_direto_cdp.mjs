import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA_CDP = 9270;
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
  console.log('[PROVA VISCERAL FACS] Iniciando Chrome Headless...');
  const perfil = mkdtempSync(join(tmpdir(), 'visor-facs-'));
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

  console.log(`[PROVA VISCERAL FACS] Abrindo ${URL_VISOR}...`);
  await call('Page.navigate', { url: URL_VISOR });

  let carregou = false;
  for (let i = 0; i < 120; i++) {
    await dormir(500);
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
    console.error('[ERRO] Timeout ao carregar GLB.');
    proc.kill();
    process.exit(1);
  }

  console.log('[SUCESSO] Raven V3 pronta no palco.');

  const animarPassos = async (passos = 15) => {
    for (let p = 0; p < passos; p++) {
      await call('Runtime.evaluate', {
        expression: 'if (window.__VISOR_PASSO__) window.__VISOR_PASSO__(); if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();'
      });
      await dormir(60);
    }
  };

  const tirarFoto = async (nomeArquivo) => {
    await animarPassos(10);
    const shot = await call('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    const caminho = join(PASTA_SAIDA, nomeArquivo);
    writeFileSync(caminho, buf);
    console.log(`[CAPTURA SALVA]: ${caminho} (${Math.round(buf.length / 1024)} KB)`);
  };

  // 1. Repouso (Foco)
  console.log('\n[1/3] Capturando Foco (Neutro)...');
  await call('Runtime.evaluate', {
    expression: 'window.__APLICAR_EVENTO__({ estado: "Foco", texto: "Olhar focado e sereno.", duracao_ms: 60000 });'
  });
  await tirarFoto('raven_v3_foco_puro.png');

  // 2. Alegria (Sorriso FACS)
  console.log('\n[2/3] Aplicando Alegria (Sorriso FACS)...');
  const resAlegria = await call('Runtime.evaluate', {
    expression: `(function() {
      window.__APLICAR_EVENTO__({ estado: "Alegria", texto: "Sorriso radiante da Raven.", duracao_ms: 60000 });
      return {
        estado: window.__VISOR__.estado,
        pesos: window.__VISOR__.pesos
      };
    })()`,
    returnByValue: true
  });
  console.log('  * Telemetria Alegria:', JSON.stringify(resAlegria.result.value));
  await tirarFoto('raven_v3_alegria_pura.png');

  // 3. Tristeza (FACS Frown & BrowUp)
  console.log('\n[3/3] Aplicando Tristeza (FACS)...');
  const resTristeza = await call('Runtime.evaluate', {
    expression: `(function() {
      window.__APLICAR_EVENTO__({ estado: "Tristeza", texto: "A dor do Vazio.", duracao_ms: 60000 });
      return {
        estado: window.__VISOR__.estado,
        pesos: window.__VISOR__.pesos
      };
    })()`,
    returnByValue: true
  });
  console.log('  * Telemetria Tristeza:', JSON.stringify(resTristeza.result.value));
  await tirarFoto('raven_v3_tristeza_pura.png');

  console.log('\n=======================================================');
  console.log('   PROVA VISCERAL FACS CONCLUÍDA COM TOTAL SUCESSO!   ');
  console.log('=======================================================');

  proc.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('[ERRO CRÍTICO]:', err);
  process.exit(1);
});
