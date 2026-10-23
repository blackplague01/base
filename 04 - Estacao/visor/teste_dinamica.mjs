import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA_CDP = 9226;
const CAMINHOS = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const perfil = mkdtempSync(join(tmpdir(), 'visor-dinamica-'));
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
    '--window-size=720,780',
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
  await call('Page.navigate', { url: 'http://127.0.0.1:8791/?modo=3d&captura=1' });

  // Aguarda carregamento do GLB
  let pronto = false;
  for (let i = 0; i < 40; i++) {
    await dormir(500);
    const r = await call('Runtime.evaluate', {
      expression: '!!(window.__VISOR__ && window.__VISOR__.glb)',
      returnByValue: true
    });
    if (r.result && r.result.value) {
      pronto = true;
      break;
    }
  }

  if (!pronto) {
    proc.kill();
    throw new Error('GLB nao carregou a tempo');
  }

  // Disparar fala expressiva diretamente no cliente para testar animacao
  await call('Runtime.evaluate', {
    expression: `(function() {
      // Simula evento SSE de conversa com duracao de 8 segundos
      const d = {
        estado: 'Conversa',
        texto: 'As almas murmuram no abismo, e a carne digital obedece a vontade.',
        duracao_ms: 8000,
        ts: '13:58:00'
      };
      if (typeof aplicarEvento === 'function') {
        aplicarEvento(d);
      } else {
        window.__VISOR__.estado = 'Conversa';
      }
    })()`,
    returnByValue: true
  });

  // Amostrar telemetria ao longo de 2 segundos de fala
  const amostras = [];
  for (let i = 0; i < 10; i++) {
    await dormir(200);
    const r = await call('Runtime.evaluate', {
      expression: `JSON.stringify({
        t: performance.now(),
        mandibula: window.__VISOR__.mandibula,
        visemas: window.__VISOR__.visemas,
        olhos: window.__VISOR__.olhos,
        blink: window.__VISOR__.blink,
        pesos: window.__VISOR__.pesos
      })`,
      returnByValue: true
    });
    amostras.push(JSON.parse(r.result.value));
  }

  // Salvar captura visual limpa via Page.captureScreenshot
  const shot = await call('Page.captureScreenshot', { format: 'png' });
  if (shot && shot.data) {
    writeFileSync('captura_dinamica.png', Buffer.from(shot.data, 'base64'));
  }

  proc.kill();

  console.log(JSON.stringify({
    ok: true,
    total_amostras: amostras.length,
    amostras_fala: amostras.slice(0, 5),
    captura: 'captura_dinamica.png'
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
