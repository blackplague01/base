// SONDA DO CURADOR (P4) — abre #/palacio, le o bloco e CLICA nos filtros.
// ==Prova que o numero e o filtro concordam: se diz 1 ilha, a lista tem 1.==
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA = 9347;
const PRINT = join(import.meta.dirname, '..', 'imagens', 'palacio-curador.png').replace(/\\/g, '/');
const EXES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

let proc = null;
for (const exe of EXES) {
  try {
    const perfil = mkdtempSync(join(tmpdir(), 'curador-'));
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
  else if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.text);
});
const enviar = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); rej('timeout ' + method); } }, 30000); });
const rt = (e) => enviar('Runtime.evaluate', { expression: e, returnByValue: true });

await enviar('Runtime.enable'); await enviar('Page.enable'); await enviar('Log.enable');
await enviar('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await enviar('Page.navigate', { url: 'http://127.0.0.1:5173/#/palacio' });

let pronto = false;
for (let i = 0; i < 60; i++) {
  await dormir(400);
  const r = await rt(`!!document.querySelector('.palacio-curador') && document.querySelectorAll('.palacio-no').length > 50`);
  if (r.result.value) { pronto = true; break; }
}
await dormir(600);

const antes = await rt(`JSON.stringify({
  contagens: [...document.querySelectorAll('.palacio-chip-filtro')].map(b => b.textContent.trim()),
  itens: document.querySelectorAll('.palacio-curador-lista button').length,
  nota: (document.querySelector('.palacio-curador-nota')||{}).textContent||''
})`);

// clica em "ilhas" e conta a lista depois
await rt(`(function(){ var b=[...document.querySelectorAll('.palacio-chip-filtro')].find(x=>x.textContent.includes('ilhas')); if(b) b.click(); })()`);
await dormir(500);
const depois = await rt(`JSON.stringify({
  ativo: [...document.querySelectorAll('.palacio-chip-filtro.ativo')].map(b => b.textContent.trim()),
  itens: document.querySelectorAll('.palacio-curador-lista button').length,
  primeiro: ((document.querySelector('.palacio-curador-lista button')||{}).textContent||'').trim()
})`);

// rola ate' ao bloco do curador (o registo tem de o MOSTRAR, nao so' medi-lo)
await rt(`(function(){ var e=document.querySelector('.palacio-curador'); if(e) e.scrollIntoView({block:'center'}); })()`);
await dormir(600);
const shot = await enviar('Page.captureScreenshot', { format: 'png' });
writeFileSync(PRINT, Buffer.from(shot.data, 'base64'));

console.log(JSON.stringify({ pronto, antes: JSON.parse(antes.result.value), depois: JSON.parse(depois.result.value), erros, print: PRINT }, null, 2));
if (proc) proc.kill();
