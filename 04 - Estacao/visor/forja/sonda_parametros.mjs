// SONDA DOS PARAMETROS — abre #/palacio, abre o painel e le os numeros.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA = 9348;
const PRINT = join(import.meta.dirname, '..', 'imagens', 'palacio-parametros.png').replace(/\\/g, '/');
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const EXES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
let proc = null;
for (const exe of EXES) {
  try {
    const perfil = mkdtempSync(join(tmpdir(), 'params-'));
    proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
      '--enable-unsafe-swiftshader', '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { await dormir(250); try { if ((await fetch(`http://127.0.0.1:${PORTA}/json/version`)).ok) break; } catch {} }
    if (proc) break;
  } catch {}
}
const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map(); const erros = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(m.error) : p.res(m.result); }
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(m.params.entry.text);
});
const enviar = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); rej('timeout ' + method); } }, 30000); });
const rt = (e) => enviar('Runtime.evaluate', { expression: e, returnByValue: true });

await enviar('Runtime.enable'); await enviar('Page.enable'); await enviar('Log.enable');
await enviar('Page.navigate', { url: 'http://127.0.0.1:5173/#/palacio' });

let pronto = false;
for (let i = 0; i < 60; i++) {
  await dormir(400);
  const r = await rt(`!!document.querySelector('.palacio-params')`);
  if (r.result.value) { pronto = true; break; }
}
await dormir(600);

// abre o painel e rola ate' ele
await rt(`(function(){ var b=document.querySelector('.palacio-params-toggle'); if(b) b.click(); })()`);
await dormir(500);
await rt(`(function(){ var e=document.querySelector('.palacio-params'); if(e) e.scrollIntoView({block:'center'}); })()`);
await dormir(500);

const r = await rt(`JSON.stringify({
  pares: [...document.querySelectorAll('.palacio-params-par')].map(e => e.textContent.replace(/\\s+/g,' ').trim()),
  quotas: document.querySelectorAll('.palacio-params-quota').length,
  prioridade: (document.querySelector('.palacio-params-prio')||{}).textContent||'',
  nota: (document.querySelector('.palacio-params-nota')||{}).textContent||''
})`);

const shot = await enviar('Page.captureScreenshot', { format: 'png' });
writeFileSync(PRINT, Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify({ pronto, ...JSON.parse(r.result.value), erros, print: PRINT }, null, 2));
if (proc) proc.kill();
