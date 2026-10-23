import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA_CDP = 9230;
const CAMINHOS = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const perfil = mkdtempSync(join(tmpdir(), 'visor-jaw-'));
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

  // Esperar carregamento do GLB
  for (let i = 0; i < 60; i++) {
    await dormir(400);
    const r = await call('Runtime.evaluate', {
      expression: '!!(window.__VISOR__ && window.__VISOR__.glb)',
      returnByValue: true
    });
    if (r.result && r.result.value) break;
  }

  // Medir comportamento da mandibula na Three.js
  const teste = await call('Runtime.evaluate', {
    expression: `(function() {
      // Localizar osso e malha de dentes
      let bone = null;
      let dentesMesh = null;
      scene = window.cena || null;
      
      // Achar mandibula no __VISOR__ ou na cena
      // Vamos inspecionar diretamente os objetos da cena
      const resultados = [];
      const mandibula = window.mandibula || null;
      
      return {
        has_mandibula: !!mandibula,
        diag: window.__VISOR__
      };
    })()`,
    returnByValue: true
  });

  proc.kill();
  console.log(JSON.stringify(teste.result.value, null, 2));
}

main().catch(console.error);
