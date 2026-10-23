// ───────────────────────────────────────────────────────────────────────────
//  Sonda de navegador do Visor da Raven.
//
//  Abre a página em Chrome headless (WebGL por software), espera o GLB
//  carregar, LÊ `window.__VISOR__` (a telemetria real) e tira uma captura.
//  Sem dependências: usa o WebSocket que o Node já traz.
//
//  Uso:
//    node teste_navegador.mjs <url> <captura.png> [porta-cdp] [espera-ms]
// ───────────────────────────────────────────────────────────────────────────

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ALVO = process.argv[2] || 'http://127.0.0.1:8791/?modo=3d';
const CAPTURA = process.argv[3] || '';
const PORTA_CDP = Number(process.argv[4] || 9223);
const ESPERA_MS = Number(process.argv[5] || 7000);
const JANELA = process.argv[6] || '720,780';

const CAMINHOS = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function abrirNavegador() {
  const perfil = mkdtempSync(join(tmpdir(), 'visor-cdp-'));
  let ultimoErro = null;
  for (const exe of CAMINHOS) {
    try {
      const proc = spawn(exe, [
        '--headless=new',
        `--remote-debugging-port=${PORTA_CDP}`,
        `--user-data-dir=${perfil}`,
        '--enable-unsafe-swiftshader',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--hide-scrollbars',
        '--window-size=720,780',
        'about:blank',
      ], { stdio: 'ignore' });
      proc.on('error', (e) => { ultimoErro = e; });
      // espera o endpoint CDP responder
      for (let i = 0; i < 60; i++) {
        await dormir(250);
        try {
          const r = await fetch(`http://127.0.0.1:${PORTA_CDP}/json/version`);
          if (r.ok) return { proc, exe, versao: (await r.json())['Browser'] };
        } catch { /* ainda nao subiu */ }
      }
      proc.kill();
    } catch (e) { ultimoErro = e; }
  }
  throw new Error('nenhum navegador subiu: ' + (ultimoErro ? ultimoErro.message : '?'));
}

async function alvoPagina() {
  const r = await fetch(`http://127.0.0.1:${PORTA_CDP}/json/list`);
  const lista = await r.json();
  const alvo = lista.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!alvo) throw new Error('sem alvo de pagina');
  return alvo;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pendentes = new Map();
    this.eventos = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pendentes.has(m.id)) {
        const { resolve, reject } = this.pendentes.get(m.id);
        this.pendentes.delete(m.id);
        m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
      } else if (m.method === 'Page.screencastFrame') {
        // ACK obrigatorio: sem ele o Chrome para de mandar quadros e o laco
        // volta a morrer de fome.
        this.enviar('Page.screencastFrameAck', { sessionId: m.params.sessionId })
          .catch(() => {});
      } else if (m.method) {
        this.eventos.push(m);
      }
    });
  }
  enviar(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pendentes.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pendentes.has(id)) {
          this.pendentes.delete(id);
          reject(new Error(`timeout em ${method}`));
        }
      }, (method === 'Page.captureScreenshot' || method === 'Runtime.evaluate') ? 90000 : 30000);
    });
  }
}

function ligar(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.addEventListener('open', () => resolve(ws));
    ws.addEventListener('error', (e) => reject(new Error('ws: ' + (e.message || 'erro'))));
  });
}

const saida = {
  ok: false, navegador: null, titulo: null, diag: null, diagLinha: null,
  erros: [], avisos: [], captura: null, passos: [],
};

let nav = null;
try {
  nav = await abrirNavegador();
  saida.navegador = nav.versao;
  saida.passos.push('navegador: ' + nav.versao);

  const alvo = await alvoPagina();
  const cdp = new Cdp(await ligar(alvo.webSocketDebuggerUrl));
  saida.passos.push('cdp ligado');

  await cdp.enviar('Runtime.enable');
  await cdp.enviar('Page.enable');
  await cdp.enviar('Log.enable');

  // NOTA: um `Page.startScreencast` forcaria quadros e despertaria o
  // requestAnimationFrame, mas em WebGL por software satura o CPU e impede o
  // GLB de carregar. A pagina ja tem rede de seguranca por intervalo para o
  // laco; aqui basta navegar e esperar.

  await cdp.enviar('Page.navigate', { url: URL_ALVO });
  saida.passos.push('navegou: ' + URL_ALVO);

  await dormir(ESPERA_MS);

  const r = await cdp.enviar('Runtime.evaluate', {
    expression: `JSON.stringify({
      diag: window.__VISOR__ || null,
      titulo: document.title,
      linha: (document.getElementById('diag') || {}).textContent || null,
      temCanvas: !!document.getElementById('rosto3d'),
    })`,
    returnByValue: true,
  });
  const dados = JSON.parse(r.result.value);
  saida.diag = dados.diag;
  saida.titulo = dados.titulo;
  saida.diagLinha = dados.linha;
  saida.temCanvas = dados.temCanvas;
  saida.passos.push('leu __VISOR__');

  // erros de execucao e de log (rede incluida: um 404 do GLB aparece aqui)
  for (const ev of cdp.eventos) {
    if (ev.method === 'Runtime.exceptionThrown') {
      const d = ev.params.exceptionDetails;
      saida.erros.push((d.exception && d.exception.description) || d.text);
    } else if (ev.method === 'Log.entryAdded') {
      const e = ev.params.entry;
      if (e.level === 'error') saida.erros.push(`${e.source}: ${e.text}`);
      else if (e.level === 'warning') saida.avisos.push(`${e.source}: ${e.text}`);
    } else if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') {
      saida.erros.push('console: ' + ev.params.args.map((a) => a.value).join(' '));
    }
  }

  if (CAPTURA) {
    // Captura pelo proprio canvas: em WebGL por software o compositor nao
    // entrega um quadro a tempo do Page.captureScreenshot. A pagina so guarda
    // o buffer quando recebe `?captura=1`.
    try {
      const r2 = await cdp.enviar('Runtime.evaluate', {
        expression: `(function() {
          if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();
          const el = document.getElementById('rosto3d');
          return (el && el.toDataURL) ? el.toDataURL('image/png') : '';
        })()`,
        returnByValue: true,
      });
      const url = r2.result.value || '';
      if (url.startsWith('data:image/png;base64,')) {
        writeFileSync(CAPTURA, Buffer.from(url.split(',')[1], 'base64'));
        saida.captura = CAPTURA;
        saida.passos.push('captura do canvas: ' + CAPTURA);
      } else {
        saida.avisos.push('captura: o canvas nao devolveu imagem (falta ?captura=1?)');
      }
    } catch (e) {
      saida.avisos.push('captura falhou: ' + e.message);
    }
  }

  saida.ok = !!(saida.diag && saida.diag.glb && !saida.diag.erro && saida.erros.length === 0);
} catch (e) {
  saida.erros.push('sonda: ' + e.message);
} finally {
  if (nav && nav.proc) { try { nav.proc.kill(); } catch { /* ja morreu */ } }
}

console.log(JSON.stringify(saida, null, 1));
process.exit(saida.ok ? 0 : 1);
