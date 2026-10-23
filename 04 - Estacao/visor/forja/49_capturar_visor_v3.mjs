import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA_CDP = 9260;
const URL_VISOR = 'http://127.0.0.1:8770/?modo=3d&captura=1';
const PASTA_SAIDA = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\forja\\retratos';
const CANAL_TUI = 'C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\canal_tui.json';

const CAMINHOS = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log('[AUDITORIA VISUAL V3] Conectando ao Chrome Headless...');
  const perfil = mkdtempSync(join(tmpdir(), 'visor-v3-cdp2-'));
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

  console.log(`[AUDITORIA VISUAL V3] Navegando para ${URL_VISOR}...`);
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
    console.error('[TIMEOUT] GLB não carregou.');
    proc.kill();
    process.exit(1);
  }

  console.log('[SUCESSO] Raven V3 pronta no palco WebGL.');

  const capturar = async (nomeArquivo) => {
    // Dar passos de física para animar
    for (let p = 0; p < 8; p++) {
      await call('Runtime.evaluate', {
        expression: 'if (window.__VISOR_PASSO__) window.__VISOR_PASSO__(); if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();'
      });
      await dormir(80);
    }

    const shot = await call('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    const caminho = join(PASTA_SAIDA, nomeArquivo);
    writeFileSync(caminho, buf);
    console.log(`[CAPTURA SALVA]: ${caminho} (${Math.round(buf.length / 1024)} KB)`);
  };

  // 1. Repouso (Foco)
  console.log('\n[1/4] Capturando Repouso (Foco)...');
  await capturar('raven_v3_repouso.png');

  // 2. Alegria via tag canônica [INTENCAO:alegria]
  console.log('\n[2/4] Disparando Alegria...');
  const agoraStr = new Date().toTimeString().slice(0, 8);
  writeFileSync(CANAL_TUI, JSON.stringify({
    id: `alegria_${Date.now()}`,
    ts: agoraStr,
    texto: '[INTENCAO:alegria] Que momento radiante! Meu visor despertou com beleza e sorriso verdadeiro!'
  }, null, 2), 'utf-8');

  await dormir(1200);
  await capturar('raven_v3_alegria.png');

  // 3. Tristeza via tag canônica [INTENCAO:tristeza]
  console.log('\n[3/4] Disparando Tristeza...');
  writeFileSync(CANAL_TUI, JSON.stringify({
    id: `tristeza_${Date.now()}`,
    ts: agoraStr,
    texto: '[INTENCAO:tristeza] A solidao do Vazio e uma ferida que nunca cicatriza.'
  }, null, 2), 'utf-8');

  await dormir(1200);
  await capturar('raven_v3_tristeza.png');

  // 4. Fala com abertura mandibular
  console.log('\n[4/4] Disparando Fala Viva...');
  writeFileSync(CANAL_TUI, JSON.stringify({
    id: `fala_${Date.now()}`,
    ts: agoraStr,
    texto: '[INTENCAO:conversar] Agora possuo expressividade, fonetica e presenca real no Visor.'
  }, null, 2), 'utf-8');

  await dormir(500);
  await capturar('raven_v3_fala.png');

  console.log('\n=======================================================');
  console.log('   AUDITORIA DAS 4 EXPRESSÕES CONCLUÍDA COM SUCESSO!   ');
  console.log('=======================================================');

  proc.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('[ERRO]:', err);
  process.exit(1);
});
