// PROVA DO P2 — fica à espreita do no' a acender enquanto o agente escreve.
// Abre #/palacio, espera o grafo, e vigia `.palacio-aceso` durante N segundos.
// Escreve o resultado num JSON (argv[1]) para outra sessao o ler.

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SAIDA = process.argv[2] || 'C:/Users/marcu/AppData/Local/Temp/opencode/p2_resultado.json';
const CANAL = join(import.meta.dirname, '..', 'canal_memoria.json').replace(/\\/g, '/');
const PORTA = 9345;
const EXES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

let proc = null;
for (const exe of EXES) {
  try {
    const perfil = mkdtempSync(join(tmpdir(), 'p2-'));
    proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
      '--enable-unsafe-swiftshader', '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { await dormir(250); try { if ((await fetch(`http://127.0.0.1:${PORTA}/json/version`)).ok) break; } catch {} }
    if (proc) break;
  } catch {}
}

const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pend = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(m.error) : p.res(m.result); }
});
const enviar = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); rej('timeout ' + method); } }, 30000); });
const rt = (e) => enviar('Runtime.evaluate', { expression: e, returnByValue: true });

await enviar('Runtime.enable');
await enviar('Page.enable');
await enviar('Page.navigate', { url: 'http://127.0.0.1:5173/#/palacio' });

const out = { grafo: false, aceso: 0, segundos: null, canal: null, fronteira: '' };

let pronto = false;
for (let i = 0; i < 60; i++) {
  await dormir(400);
  const r = await rt(`document.querySelectorAll('.palacio-no').length`);
  if ((r.result.value || 0) > 50) { pronto = true; break; }
}
out.grafo = pronto;
writeFileSync(SAIDA, JSON.stringify(out, null, 2) + '\n');

if (pronto) {
  const t0 = Date.now();
  for (let i = 0; i < 100; i++) {           // ate' 50 s
    await dormir(500);
    const r = await rt(`document.querySelectorAll('.palacio-aceso').length`);
    if ((r.result.value || 0) > 0) {
      out.aceso = r.result.value;
      out.segundos = ((Date.now() - t0) / 1000).toFixed(1);
      break;
    }
  }
  if (existsSync(CANAL)) {
    try { out.canal = JSON.parse(readFileSync(CANAL, 'utf8')); } catch { out.canal = 'ilegivel'; }
  }
  const f = await rt(`(document.querySelector('.palacio-tempo-topo')||{}).textContent||''`);
  out.fronteira = f.result.value;
  writeFileSync(SAIDA, JSON.stringify(out, null, 2) + '\n');
}

if (proc) proc.kill();
process.exit(out.aceso > 0 ? 0 : 1);
