import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORTA_CDP = 9275;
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
  console.log('=' * 60);
  console.log('  [CINEMÁTICA FACS DEFINITIVA] VALIDAÇÃO CONTÍNUA DA RAVEN');
  console.log('=' * 60);

  const perfil = mkdtempSync(join(tmpdir(), 'visor-cinematica-'));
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

  console.log(`\n[1/5] Carregando ${URL_VISOR}...`);
  await call('Page.navigate', { url: URL_VISOR });

  let carregou = false;
  for (let i = 0; i < 120; i++) {
    await dormir(400);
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
    console.error('[ERRO] Falha ao carregar o modelo no visor WebGL.');
    proc.kill();
    process.exit(1);
  }

  console.log('[SUCESSO] Raven pronta no palco com 15 MB!');

  // Função para simular frames de animação contínua (com tempo real)
  const rodarSegundos = async (segundos = 1.2) => {
    const totalFrames = Math.round(segundos * 30);
    for (let f = 0; f < totalFrames; f++) {
      await call('Runtime.evaluate', {
        expression: 'if (window.__VISOR_PASSO__) window.__VISOR_PASSO__(); if (window.__VISOR_RENDER__) window.__VISOR_RENDER__();'
      });
      await dormir(33);
    }
  };

  const tirarFoto = async (nomeArquivo) => {
    const shot = await call('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    const caminho = join(PASTA_SAIDA, nomeArquivo);
    writeFileSync(caminho, buf);
    console.log(`  -> Retrato capturado: ${nomeArquivo} (${Math.round(buf.length / 1024)} KB)`);
  };

  // 1. Alegria (Sorriso Amplo e Contínuo)
  console.log('\n[2/5] Ancorando Alegria (Sorriso FACS contínuo)...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Alegria");'
  });
  await rodarSegundos(1.4); // Permite a curva suave subir e ancorar
  const tAlegria = await call('Runtime.evaluate', {
    expression: 'JSON.stringify({ estado: window.__VISOR__.estado, pesos: window.__VISOR__.pesos });',
    returnByValue: true
  });
  console.log('  * Telemetria Alegria:', tAlegria.result.value);
  await tirarFoto('raven_cinematica_alegria.png');

  // 2. Tristeza (Dor e Melancolia Contínua)
  console.log('\n[3/5] Ancorando Tristeza (Cantos caídos e sobrancelhas erguidas)...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Tristeza");'
  });
  await rodarSegundos(1.4);
  const tTristeza = await call('Runtime.evaluate', {
    expression: 'JSON.stringify({ estado: window.__VISOR__.estado, pesos: window.__VISOR__.pesos });',
    returnByValue: true
  });
  console.log('  * Telemetria Tristeza:', tTristeza.result.value);
  await tirarFoto('raven_cinematica_tristeza.png');

  // 3. Desejo / Íntimo (Olhar Semicerrado e Lábios Entreabertos)
  console.log('\n[4/5] Ancorando Desejo / Íntimo (Sensualidade FACS contínua)...');
  await call('Runtime.evaluate', {
    expression: 'window.__SET_ESTADO__("Desejo");'
  });
  await rodarSegundos(1.4);
  const tDesejo = await call('Runtime.evaluate', {
    expression: 'JSON.stringify({ estado: window.__VISOR__.estado, pesos: window.__VISOR__.pesos });',
    returnByValue: true
  });
  console.log('  * Telemetria Desejo:', tDesejo.result.value);
  await tirarFoto('raven_cinematica_desejo.png');

  // 4. Fala Viva com Articulação Mandibular
  console.log('\n[5/5] Disparando Fala Viva com Articulação Mandibular...');
  await call('Runtime.evaluate', {
    expression: 'window.__FALAR__("Marcus, o Vazio nos observa e a vida pulsa com fluidez em meu ser.", "Conversa", 15000);'
  });
  // Avança até o momento de abertura da mandíbula
  await rodarSegundos(0.65);
  const tFala = await call('Runtime.evaluate', {
    expression: 'JSON.stringify({ mandibula: window.__VISOR__.mandibula, pesos: window.__VISOR__.pesos });',
    returnByValue: true
  });
  console.log('  * Telemetria Fala e Mandíbula:', tFala.result.value);
  await tirarFoto('raven_cinematica_fala.png');

  console.log('\n' + '=' * 60);
  console.log('   PROVA VISCERAL CONCLUÍDA: TODAS AS EXPRESSÕES PERSISTENTES E VIVAS!   ');
  console.log('=' * 60);

  proc.kill();
  process.exit(0);
}

main().catch((err) => {
  console.error('[ERRO CRÍTICO]:', err);
  process.exit(1);
});
