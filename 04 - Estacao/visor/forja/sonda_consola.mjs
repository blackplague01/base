// ───────────────────────────────────────────────────────────────────────────
//  SONDA DA CONSOLA — tira um PRINT da consola e mede o chat.
//
//  Porquê: eu (a Raven) preciso de VER a consola, não só de afirmar que funciona.
//  Abre a consola em Chrome headless, espera a PRONTIDÃO (não um tempo fixo),
//  injeta uma fala com tabela + acende a barra de atividade, tira o print e lê o
//  DOM. O print fica em visor/imagens/ — e pode ser EMBEBIDO no chat («/img/…»).
//
//  Uso:
//    node "04 - Estacao/visor/forja/sonda_consola.mjs" [saida.png]
//
//  Requisitos: a consola (vite, 5173) e o hub (8770) de pé, e `/img` no proxy.
//  Porquê CDP e não Playwright: zero dependências — o Node já traz WebSocket.
// ───────────────────────────────────────────────────────────────────────────

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ALVO = process.env.CONSOLA_URL || 'http://127.0.0.1:5173/';
const HUB = process.env.HUB_URL || 'http://127.0.0.1:8770';
const VISOR = join(import.meta.dirname, '..').replace(/\\/g, '/');
const ATIV = VISOR + '/canal_atividade.json';
const PRINT = process.argv[2] || VISOR + '/imagens/consola.png';
const PORTA = 9340;
const EXES = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function abrir() {
  const perfil = mkdtempSync(join(tmpdir(), 'consola-'));
  for (const exe of EXES) {
    try {
      const p = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
        '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader',
        '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
        '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
      for (let i = 0; i < 80; i++) { await dormir(250); try { const r = await fetch(`http://127.0.0.1:${PORTA}/json/version`); if (r.ok) return p; } catch {} }
      p.kill();
    } catch { /* tenta o proximo */ }
  }
  throw new Error('nenhum navegador subiu');
}

class Cdp {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pend = new Map(); this.eventos = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pend.has(m.id)) {
        const { resolve, reject } = this.pend.get(m.id); this.pend.delete(m.id);
        m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
      } else if (m.method) this.eventos.push(m);
    });
  }
  enviar(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pend.set(id, { resolve: res, reject: rej });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => { if (this.pend.has(id)) { this.pend.delete(id); rej(new Error('timeout ' + method)); } }, 60000);
    });
  }
}
const ligar = (u) => new Promise((res, rej) => {
  const ws = new WebSocket(u);
  ws.addEventListener('open', () => res(ws));
  ws.addEventListener('error', () => rej(new Error('ws')));
});

const out = { ok: false, passos: [], erros: [] };
let proc = null;
try {
  proc = await abrir();
  const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
  const cdp = new Cdp(await ligar(lista.find((t) => t.type === 'page').webSocketDebuggerUrl));
  await cdp.enviar('Runtime.enable'); await cdp.enviar('Page.enable'); await cdp.enviar('Log.enable');
  await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp.enviar('Page.navigate', { url: URL_ALVO });

  // ESPERA POR PRONTIDÃO (não por tempo): até o chat existir.
  let pronto = false;
  for (let i = 0; i < 40; i++) {
    await dormir(500);
    const r = await cdp.enviar('Runtime.evaluate', { expression: `!!document.querySelector('.chat')`, returnByValue: true });
    if (r.result.value) { pronto = true; out.passos.push('pronta em ~' + ((i + 1) * 0.5) + 's'); break; }
  }
  if (!pronto) throw new Error('a consola nao montou');

  writeFileSync(ATIV, JSON.stringify({ ativo: true, o_que: 'bash', ts: '00:00:00' }));
  const tabela = 'Prova da consola:\n\n| Peca | Estado | Nota |\n|---|---|---|\n| Fases | OK | F0-F3 |\n| Voz | viva | dora |\n| Mordomo | ok | hub+voz |\n';
  await fetch(HUB + '/api/falar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: tabela, estado: 'Conversa' }) });

  // Espera a RENDERIZAÇÃO (não um tempo fixo): até a tabela existir no DOM. Sem
  // isto, o print saía cedo demais e contradizia o número — a lição de hoje.
  let rendeu = false;
  for (let i = 0; i < 20; i++) {
    await dormir(400);
    const r = await cdp.enviar('Runtime.evaluate', { expression: `document.querySelectorAll('.texto-markdown table').length`, returnByValue: true });
    if ((r.result.value || 0) >= 1) { rendeu = true; break; }
  }
  out.passos.push('tabela renderizada=' + rendeu);
  await dormir(500);

  const shot = await cdp.enviar('Page.captureScreenshot', { format: 'png' });
  writeFileSync(PRINT, Buffer.from(shot.data, 'base64'));
  out.print = PRINT;
  out.bytesPrint = Buffer.from(shot.data, 'base64').length;

  // O DOM lê-se DEPOIS do print — o número e a imagem não se contradizem.
  await dormir(300);
  const dom = await cdp.enviar('Runtime.evaluate', { expression: `JSON.stringify((function(){
    const t=document.querySelectorAll('.texto-markdown table');
    return { falas:document.querySelectorAll('.fala').length, tabelas:t.length,
      th:t.length?t[t.length-1].querySelectorAll('th').length:0,
      barra:!!document.querySelector('.processando'),
      textoBarra:(document.querySelector('.processando-texto')||{}).innerText||null };
  })())`, returnByValue: true });
  out.dom = JSON.parse(dom.result.value);
  out.ok = out.dom.tabelas >= 1 && out.dom.th >= 3;

  writeFileSync(ATIV, JSON.stringify({ ativo: false, o_que: '', ts: '00:00:01' }));
  for (const ev of cdp.eventos) {
    if (ev.method === 'Runtime.exceptionThrown') { const d = ev.params.exceptionDetails; out.erros.push((d.exception && d.exception.description) || d.text); }
  }
} catch (e) {
  out.erros.push('sonda: ' + e.message);
} finally {
  if (proc) { try { proc.kill(); } catch { /* ja morreu */ } }
}
console.log(JSON.stringify(out, null, 1));
process.exit(out.ok ? 0 : 1);
