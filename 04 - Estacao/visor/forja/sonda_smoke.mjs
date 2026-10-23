// ───────────────────────────────────────────────────────────────────────────
//  SONDA SMOKE DA CONSOLA — a prova de que a estação está inteira.
//
//  Abre a raiz (#/), espera a PRONTIDÃO (o chat montado, o fio com falas e o SSE
//  ligado) e mede o DOM. ==Não injeta nada: só olha e conta.==
//
//  Porque existe: depois de uma mudança estrutural (o rename de 2026-10-21), a
//  pergunta não é «abre?» — é «o fio carrega? o SSE liga? há erros?». E medir por
//  RELÓGIO mentiu-nos duas vezes: 0 falas e «hub offline» eram só pressa.
//
//  Uso:
//    node "04 - Estacao/visor/forja/sonda_smoke.mjs" [saida.png]
// ───────────────────────────────────────────────────────────────────────────

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CONSOLA = process.env.CONSOLA_URL || 'http://127.0.0.1:5173/';
const PRINT = process.argv[2] || join(import.meta.dirname, '..', 'imagens', 'consola-smoke.png').replace(/\\/g, '/');
const PORTA = 9344;
const EXES = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

let proc = null;
for (const exe of EXES) {
  try {
    const perfil = mkdtempSync(join(tmpdir(), 'smoke-'));
    proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
      '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader',
      '--no-first-run', '--hide-scrollbars', '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { await dormir(250); try { if ((await fetch(`http://127.0.0.1:${PORTA}/json/version`)).ok) break; } catch {} }
    if (proc) break;
  } catch {}
}
if (!proc) { console.log(JSON.stringify({ ok: false, erro: 'sem navegador' })); process.exit(1); }

const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pend = new Map();
const erros = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(m.error) : p.res(m.result); }
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(m.params.entry.text);
  else if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.text);
});
const enviar = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); rej('timeout ' + method); } }, 30000); });
const rt = (e) => enviar('Runtime.evaluate', { expression: e, returnByValue: true });

await enviar('Runtime.enable');
await enviar('Page.enable');
await enviar('Log.enable');
await enviar('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await enviar('Page.navigate', { url: CONSOLA });

const saida = { ok: false, passos: [], dom: null, erros: [] };

// PRONTIDÃO (não relógio): chat + fio com falas + SSE ligado.
let pronto = false;
for (let i = 0; i < 60; i++) {
  await dormir(400);
  const r = await rt(`(function(){
    var chat = !!document.querySelector('.chat');
    var falas = document.querySelectorAll('.fala').length;
    var on = !!document.querySelector('.ponto.on');
    return chat && falas > 0 && on;
  })()`);
  if (r.result.value) { pronto = true; saida.passos.push('pronta em ~' + ((i + 1) * 0.4).toFixed(1) + 's'); break; }
}
saida.ok = pronto;

const dom = await rt(`JSON.stringify({
  chat: !!document.querySelector('.chat'),
  falas: document.querySelectorAll('.fala').length,
  abas: document.querySelectorAll('[class*="aba"]').length,
  portas: [...document.querySelectorAll('.pill-admin')].map(a => a.getAttribute('href')),
  hubOn: !!document.querySelector('.ponto.on'),
  avatar: !!document.querySelector('canvas'),
  corpo: document.body.innerText.includes('RAVEN')
})`);
saida.dom = JSON.parse(dom.result.value);

const shot = await enviar('Page.captureScreenshot', { format: 'png' });
writeFileSync(PRINT, Buffer.from(shot.data, 'base64'));
saida.print = PRINT;
saida.erros = erros;

console.log(JSON.stringify(saida, null, 2));
if (proc) proc.kill();
process.exit(saida.ok && erros.length === 0 ? 0 : 1);
