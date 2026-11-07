// raven-mao — o pulso, a forja de apps e a gaveta soberana do macbunto.
//   GET  /status              -> telemetria do nó (aberto, só leitura)
//   GET  /                    -> redireciona para /gaveta
//   GET  /gaveta              -> hub mobile completo (Apps, Galeria, Upload, Sistema)
//   GET  /apps/api            -> lista de apps do catálogo (Forja de Builds)
//   GET  /apps/<id>/*         -> ficheiros estáticos de cada micro-aplicação
//   POST /entrada             -> recebe nota/link/foto com token/cookie
//   GET  /entrada?estado=novo -> lista itens (token/cookie)
//   GET  /entrada/<id>        -> metadados do item (token/cookie)
//   GET  /entrada/<id>/anexo  -> bytes da foto (inline ou download com ?download=1)
//   POST /entrada/consumir    -> marca itens como lidos (token/cookie)

const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const PORTA = 8080;
const CASA = process.env.HOME || '/home/desktop';
const GAVETA = path.join(CASA, 'raven', 'gaveta');
const APPS_DIR = path.join(CASA, 'raven', 'apps');
const PUBLIC_DIR = path.join(CASA, 'raven', 'public');
const FICHEIRO_TOKEN = path.join(CASA, 'raven', 'gaveta.token');
const FICHEIRO_LOG = path.join(CASA, 'raven', 'gaveta.log');
const CATALOGO_APPS = path.join(APPS_DIR, 'catalogo.json');

// Limites generosos para fotos de alta resolução do iPhone (até 35 MB por foto)
const MAX_BYTES = 50 * 1024 * 1024;   // corpo total
const MAX_ANEXO = 35 * 1024 * 1024;   // foto descodificada
const MAX_PENDENTES = 300;

const MIMES = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heic',
  'text/html': 'html',
  'text/css': 'css',
  'application/javascript': 'js',
  'application/json': 'json',
  'image/svg+xml': 'svg',
  'application/wasm': 'wasm',
  'font/woff2': 'woff2',
};

const EXT_A_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.heic': 'image/heic',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};

// ---------------------------------------------------------------- utilidades

function sh(cmd, args) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', timeout: 3000 }).trim();
  } catch (e) {
    return '';
  }
}

// Defesa contra brute-force
const LIMITE_FALHAS = 20;
const JANELA_MS = 10 * 60 * 1000;
const falhasPorIp = new Map();

function ipDoPedido(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req.socket.remoteAddress || 'local';
}

function veioDoFunil(req) {
  return Boolean(req.headers['x-forwarded-for'] || req.headers['x-forwarded-proto']);
}

function estaBloqueado(ip) {
  const r = falhasPorIp.get(ip);
  if (!r) return false;
  if (Date.now() > r.ate) { falhasPorIp.delete(ip); return false; }
  return r.n >= LIMITE_FALHAS;
}

function falhou(ip) {
  const agora = Date.now();
  const r = falhasPorIp.get(ip);
  if (!r || agora > r.ate) { falhasPorIp.set(ip, { n: 1, ate: agora + JANELA_MS }); return; }
  r.n += 1;
}

function logGaveta(acao, detalhe) {
  const ts = new Date().toISOString();
  const linha = `[${ts}] ${acao.padEnd(8)} ${detalhe}\n`;
  try {
    fs.appendFileSync(FICHEIRO_LOG, linha, { mode: 0o600 });
  } catch (e) {
    console.error('erro ao registar gaveta.log:', e.message);
  }
}

// Validação por Magic Bytes com prioridade sobre headers do browser
function validarImagem(bytes, mimeInformado) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 64) {
    return { ok: false, erro: 'foto demasiado pequena ou truncada (minimo 64 bytes)' };
  }

  // 1. JPEG: FFD8FF
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
    return { ok: true, ext: 'jpg', mime: 'image/jpeg' };
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
      bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A) {
    return { ok: true, ext: 'png', mime: 'image/png' };
  }

  // 3. WEBP: RIFF....WEBP
  if (bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP') {
    return { ok: true, ext: 'webp', mime: 'image/webp' };
  }

  // 4. GIF: GIF87a ou GIF89a
  if (bytes.length >= 6) {
    const cab = bytes.toString('ascii', 0, 6);
    if (cab === 'GIF87a' || cab === 'GIF89a') {
      return { ok: true, ext: 'gif', mime: 'image/gif' };
    }
  }

  // 5. HEIC / HEIF (Apple iPhone container): ftypheic, ftypmif1, ftypmsf1
  if (bytes.length >= 12 && bytes.toString('ascii', 4, 8) === 'ftyp') {
    return { ok: true, ext: 'heic', mime: 'image/heic' };
  }

  // Fallback baseado no mime informado se começar com image/
  const mLow = String(mimeInformado || '').toLowerCase();
  if (mLow.startsWith('image/')) {
    const ext = MIMES[mLow] || mLow.split('/')[1].replace('jpeg', 'jpg');
    return { ok: true, ext, mime: mLow };
  }

  return { ok: false, erro: 'formato de imagem nao suportado (apenas JPEG, PNG, WEBP, GIF, HEIC)' };
}

function token() {
  try {
    const t = fs.readFileSync(FICHEIRO_TOKEN, 'utf8').trim();
    if (t) return t;
  } catch (e) { /* cria */ }
  const t = crypto.randomBytes(24).toString('base64url');
  fs.writeFileSync(FICHEIRO_TOKEN, t + '\n', { mode: 0o600 });
  return t;
}

const TOKEN = token();

// Service Worker para resiliência offline e PWA
const SW = `// Service worker da Raven Gaveta & Hub Mobile
const CACHE = 'raven-hub-v4';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/gaveta', '/manifest.webmanifest', '/icone-192.png']).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || (url.pathname !== '/gaveta' && url.pathname !== '/')) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      const copia = r.clone();
      caches.open(CACHE).then((c) => c.put(url.pathname, copia)).catch(() => {});
      return r;
    }).catch(() => caches.match('/gaveta'))
  );
});`;

function autorizado(req) {
  const cabecalho = req.headers['x-raven-token'];
  if (cabecalho && cabecalho === TOKEN) return true;
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/(?:^|;\s*)raven_gaveta=([^;]+)/);
  if (m) {
    try {
      if (decodeURIComponent(m[1]) === TOKEN) return true;
    } catch (e) {
      return false;
    }
  }
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    const qToken = u.searchParams.get('token');
    if (qToken && qToken === TOKEN) return true;
  } catch (e) {}
  return false;
}

function idNovo() {
  const d = new Date();
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const data = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const hora = pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  const rnd = crypto.randomBytes(2).toString('hex');
  return `${data}-${hora}-${rnd}`;
}

function disco() {
  const saida = sh('df', ['-B1', GAVETA]);
  const linhas = saida.split('\n');
  if (linhas.length < 2) return null;
  const partes = linhas[1].trim().split(/\s+/);
  if (partes.length < 5) return null;
  const total = parseInt(partes[1], 10);
  const livre = parseInt(partes[3], 10);
  return {
    total_gb: +(total / 1e9).toFixed(1),
    livre_gb: +(livre / 1e9).toFixed(1),
    usado_pct: parseInt(partes[4].replace('%', ''), 10),
  };
}

function listar(estado) {
  let pastas = [];
  try {
    pastas = fs.readdirSync(GAVETA, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
  } catch (e) {
    return [];
  }
  const itens = [];
  for (const nome of pastas) {
    try {
      const pastaItem = path.join(GAVETA, nome);
      const meta = JSON.parse(fs.readFileSync(path.join(pastaItem, 'meta.json'), 'utf8'));
      if (!estado || meta.estado === estado) {
        if (meta.anexo) {
          try {
            const st = fs.statSync(path.join(pastaItem, meta.anexo));
            meta.anexo_tamanho = st.size;
          } catch (e) {
            meta.anexo_tamanho = 0;
          }
        }
        itens.push(meta);
      }
    } catch (e) { /* ignora pasta torta */ }
  }
  return itens;
}

function pendentes() {
  return listar('novo').length;
}

function obterCatalogoApps() {
  try {
    if (fs.existsSync(CATALOGO_APPS)) {
      return JSON.parse(fs.readFileSync(CATALOGO_APPS, 'utf8'));
    }
  } catch (e) {}

  const base = {
    atualizado_em: new Date().toISOString(),
    apps: [
      {
        id: "combate-sandbox",
        nome: "Simulador de Combate Isométrico",
        descricao: "Calculadora de dano, alcance e resolução de turno do Whisper of Ink.",
        versao: "0.1.0-alpha",
        status: "sandbox",
        icone: "⚔️",
        autor: "Raven (Sandbox #01)",
        criado_em: new Date().toISOString(),
        rota: "/apps/combate-sandbox/",
        tags: ["Godot", "Whisper of Ink", "Fórmulas"]
      },
      {
        id: "caderno-act",
        nome: "Caderno Vivo ACT",
        descricao: "Módulo de estudo interativo e cartas reflexivas da Matriz Hexaflex.",
        versao: "1.0.0",
        status: "testado",
        icone: "📜",
        autor: "Raven & Marcus",
        criado_em: new Date().toISOString(),
        rota: "/apps/caderno-act/",
        tags: ["Estudo", "ACT", "Psicologia"]
      }
    ]
  };

  try {
    fs.mkdirSync(APPS_DIR, { recursive: true });
    fs.writeFileSync(CATALOGO_APPS, JSON.stringify(base, null, 2), { mode: 0o644 });
  } catch (e) {}

  return base;
}

function eliminarApp(appId, res, req) {
  if (!/^[a-zA-Z0-9_-]+$/.test(String(appId))) {
    return json(res, 400, { erro: 'id de aplicacao invalido' });
  }

  const pastaApp = path.join(APPS_DIR, appId);
  let apagouPasta = false;
  try {
    if (fs.existsSync(pastaApp)) {
      fs.rmSync(pastaApp, { recursive: true, force: true });
      apagouPasta = true;
    }
  } catch (e) {
    logGaveta('ERRO', `falha ao apagar app ${appId}: ${e.message}`);
  }

  // Atualizar catalogo.json
  try {
    let cat = { atualizado_em: new Date().toISOString(), apps: [] };
    if (fs.existsSync(CATALOGO_APPS)) {
      cat = JSON.parse(fs.readFileSync(CATALOGO_APPS, 'utf8'));
    }
    const antes = (cat.apps || []).length;
    cat.apps = (cat.apps || []).filter((a) => a.id !== appId);
    cat.atualizado_em = new Date().toISOString();
    fs.writeFileSync(CATALOGO_APPS, JSON.stringify(cat, null, 2), { mode: 0o644 });
    const ipReq = req.socket.remoteAddress || 'local';
    logGaveta('APP_ELIMINAR', `id=${appId} apagados=${antes - cat.apps.length} pasta=${apagouPasta} ip=${ipReq}`);
    return json(res, 200, { ok: true, id: appId, restante: cat.apps.length });
  } catch (e) {
    return json(res, 500, { erro: 'falha ao atualizar catalogo de apps' });
  }
}

function espelhos() {
  try {
    const dir = path.join(CASA, 'raven', 'espelhos');
    const f = fs.readdirSync(dir).filter((n) => n.endsWith('.tar.gz')).sort();
    return {
      total: f.length,
      mais_recente: f.length ? f[f.length - 1] : null,
    };
  } catch (e) {
    return { total: 0, mais_recente: null };
  }
}

function listarArquivosApp(appId) {
  const pastaApp = path.join(APPS_DIR, appId);
  if (!fs.existsSync(pastaApp)) return null;

  const resultado = {
    id: appId,
    caminho_absoluto: pastaApp,
    total_bytes: 0,
    total_arquivos: 0,
    pastas: 0,
    itens: [],
  };

  function varrer(dirAtual, rel = '') {
    let entries;
    try {
      entries = fs.readdirSync(dirAtual, { withFileTypes: true });
    } catch (e) {
      return;
    }

    entries.sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

    for (const ent of entries) {
      if (ent.name === '.git' || ent.name === 'node_modules') continue;
      const subRel = rel ? `${rel}/${ent.name}` : ent.name;
      const subAbs = path.join(dirAtual, ent.name);

      if (ent.isDirectory()) {
        resultado.pastas++;
        resultado.itens.push({
          nome: ent.name,
          caminho: subRel,
          pasta: true,
        });
        varrer(subAbs, subRel);
      } else if (ent.isFile()) {
        try {
          const st = fs.statSync(subAbs);
          resultado.total_bytes += st.size;
          resultado.total_arquivos++;
          resultado.itens.push({
            nome: ent.name,
            caminho: subRel,
            pasta: false,
            tamanho: st.size,
            ext: path.extname(ent.name).toLowerCase(),
            modificado_em: st.mtime.toISOString(),
          });
        } catch (e) {}
      }
    }
  }

  varrer(pastaApp, '');
  return resultado;
}

function obterTamanhosPastas() {
  try {
    const out = sh('du', ['-sm', APPS_DIR, GAVETA, path.join(CASA, 'raven', 'espelhos')]);
    const res = { apps_mb: 0, gaveta_mb: 0, espelhos_mb: 0 };
    for (const l of out.split('\n')) {
      const [mb, p] = l.trim().split(/\s+/);
      if (!mb || !p) continue;
      const val = parseInt(mb, 10);
      if (p.includes('/apps')) res.apps_mb = val;
      else if (p.includes('/gaveta')) res.gaveta_mb = val;
      else if (p.includes('/espelhos')) res.espelhos_mb = val;
    }
    return res;
  } catch (e) {
    return { apps_mb: 0, gaveta_mb: 0, espelhos_mb: 0 };
  }
}

function telemetriaCompleta() {
  const todos = listar();
  const novos = todos.filter((i) => i.estado === 'novo');
  const ultimo = todos.length ? todos[0] : null;
  let idadeH = null;
  if (ultimo && ultimo.ts) {
    idadeH = Math.round((Date.now() - new Date(ultimo.ts).getTime()) / 3600000);
  }
  const appsCat = obterCatalogoApps();

  return {
    ok: true,
    host: os.hostname(),
    uptime_s: Math.round(os.uptime()),
    ram: {
      total_gb: +(os.totalmem() / 1e9).toFixed(2),
      livre_gb: +(os.freemem() / 1e9).toFixed(2),
    },
    disco: disco(),
    ssh: sh('systemctl', ['is-active', 'ssh']) || 'desconhecido',
    tailscale_ip: sh('tailscale', ['ip', '-4']),
    espelhos: espelhos(),
    apps_ativas: (appsCat.apps || []).length,
    pastas: obterTamanhosPastas(),
    servicos: {
      ssh: sh('systemctl', ['is-active', 'ssh']) || 'inativo',
      vnc: sh('systemctl', ['is-active', 'x11vnc']) || 'inativo',
      novnc: sh('systemctl', ['is-active', 'novnc']) || 'inativo',
      samba: sh('systemctl', ['is-active', 'smbd']) || 'inativo',
    },
    logs_recentes: (() => {
      try {
        if (fs.existsSync(FICHEIRO_LOG)) {
          const c = fs.readFileSync(FICHEIRO_LOG, 'utf8');
          return c.trim().split('\n').slice(-15);
        }
      } catch (e) {}
      return [];
    })(),
    gaveta: {
      pendentes: novos.length,
      ultimo_ts: ultimo ? ultimo.ts : null,
      ultimo_tipo: ultimo ? ultimo.tipo : null,
      idade_horas: idadeH,
      recentes: todos.slice(0, 5).map((i) => ({
        id: i.id,
        ts: i.ts,
        tipo: i.tipo,
        texto: (i.texto || i.url || (i.anexo ? 'foto' : '')).slice(0, 60),
        estado: i.estado,
      })),
    },
    ts: new Date().toISOString(),
  };
}

function pagina(tokenInicial) {
  const fIndex = path.join(PUBLIC_DIR, 'index.html');
  try {
    if (fs.existsSync(fIndex)) {
      const conteudo = fs.readFileSync(fIndex, 'utf8');
      return conteudo.replace('__TOKEN__', tokenInicial || '');
    }
  } catch (e) {
    console.error('erro ao ler public/index.html:', e.message);
  }
  return `<!doctype html><html><body><h1>Bastião</h1><p>A carregar interface...</p></body></html>`;
}

// ------------------------------------------------------------------ SERVIDOR HTTP

function json(resposta, status, obj) {
  resposta.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Raven-Token, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Cache-Control': 'no-cache',
  });
  resposta.end(JSON.stringify(obj));
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const rota = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Raven-Token, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
    res.end();
    return;
  }

  const lerCorpo = () => new Promise((resolve, reject) => {
    let acc = '';
    req.on('data', (c) => {
      acc += c;
      if (acc.length > MAX_BYTES) {
        req.destroy();
        reject(new Error('corpo_demasiado_grande'));
      }
    });
    req.on('end', () => resolve(acc));
    req.on('error', reject);
  });

  // 1. Telemetria do Nó (Aberto para a Estação)
  if (req.method === 'GET' && rota === '/status') {
    if (veioDoFunil(req) && !autorizado(req)) return json(res, 404, { erro: 'rota desconhecida' });
    return json(res, 200, telemetriaCompleta());
  }

  // 2. Redirecionamento da raiz para o Hub
  if (req.method === 'GET' && rota === '/') {
    res.writeHead(302, { 'Location': '/gaveta' });
    return res.end();
  }

  // 3. O Hub Mobile Principal
  if (req.method === 'GET' && rota === '/gaveta') {
    const ipPed = ipDoPedido(req);
    if (estaBloqueado(ipPed)) return json(res, 429, { erro: 'demasiadas tentativas' });

    let t = '';
    const cabecalhoAuth = req.headers['x-raven-token'];
    if (cabecalhoAuth && cabecalhoAuth === TOKEN) {
      t = TOKEN;
    } else {
      const qToken = url.searchParams.get('token');
      if (qToken && qToken === TOKEN) {
        t = TOKEN;
      } else {
        const cookie = req.headers.cookie || '';
        const m = cookie.match(/(?:^|;\s*)raven_gaveta=([^;]+)/);
        if (m && decodeURIComponent(m[1]) === TOKEN) t = TOKEN;
      }
    }

    if (!t) {
      if (veioDoFunil(req)) {
        falhou(ipPed);
        logGaveta('403', `/gaveta ip=${ipPed} (funil sem token)`);
        return json(res, 403, { erro: 'sem permissao' });
      }
      t = TOKEN;
    }

    const cabecalhos = {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    };
    if (t) {
      cabecalhos['Set-Cookie'] = `raven_gaveta=${encodeURIComponent(t)}; Path=/; Max-Age=2592000; SameSite=Lax; HttpOnly`;
    }
    res.writeHead(200, cabecalhos);
    return res.end(pagina(t));
  }

  // 4. Manifest e Assets do PWA
  if (req.method === 'GET' && rota === '/manifest.webmanifest') {
    const manifest = {
      name: 'Raven Bastião Soberano',
      short_name: 'Bastião',
      description: 'Hub Soberano de Apps, Galeria e Gaveta do Macbunto',
      start_url: '/gaveta',
      display: 'standalone',
      background_color: '#0c0d13',
      theme_color: '#0c0d13',
      icons: [
        { src: '/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    };
    res.writeHead(200, {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    });
    return res.end(JSON.stringify(manifest, null, 2));
  }

  if (req.method === 'GET' && (rota === '/icone-192.png' || rota === '/icone-512.png' || rota === '/favicon.ico')) {
    const nomeIcone = rota === '/favicon.ico' ? 'icone-192.png' : rota.slice(1);
    const caminho = path.join(CASA, 'raven', nomeIcone);
    try {
      const bytes = fs.readFileSync(caminho);
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=604800',
        'Content-Length': bytes.length,
      });
      return res.end(bytes);
    } catch (e) {
      return json(res, 404, { erro: 'sem icone' });
    }
  }

  if (req.method === 'GET' && rota === '/sw.js') {
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
    return res.end(SW);
  }

  // 5. API da Forja de Apps
  if (req.method === 'GET' && rota === '/apps/api') {
    return json(res, 200, obterCatalogoApps());
  }

  // 5b. Eliminar Micro-Aplicação da Forja (/apps/<app-id> via DELETE ou POST /apps/<app-id>/eliminar)
  const matchAppEliminar = rota.match(/^\/apps\/([a-zA-Z0-9_-]+)(\/eliminar)?$/);
  if ((req.method === 'DELETE' && matchAppEliminar && !matchAppEliminar[2]) ||
      (req.method === 'POST' && matchAppEliminar && matchAppEliminar[2])) {
    if (!autorizado(req)) {
      const ipE = ipDoPedido(req);
      logGaveta('403', `${rota} ip=${ipE}`);
      return json(res, 403, { erro: 'sem token' });
    }
    return eliminarApp(matchAppEliminar[1], res, req);
  }

  // 5c. Gravar / Persistir Ficheiro ou Asset em Micro-Aplicação (/apps/<app-id>/* via PUT ou POST)
  const matchApp = rota.match(/^\/apps\/([a-zA-Z0-9_-]+)(\/.*)?$/);
  if ((req.method === 'PUT' || (req.method === 'POST' && !rota.endsWith('/eliminar'))) && matchApp) {
    const appId = matchApp[1];
    if (appId !== 'api') {
      const subCaminho = matchApp[2] || '';
      if (!subCaminho || subCaminho === '/') {
        return json(res, 400, { erro: 'caminho de ficheiro obrigatorio' });
      }

      const pastaApp = path.join(APPS_DIR, appId);
      const ficheiroDestino = path.resolve(pastaApp, '.' + subCaminho);

      // Defesa contra path traversal: garantir confinamento à pasta da app
      if (!ficheiroDestino.startsWith(pastaApp)) {
        return json(res, 403, { erro: 'acesso negado: fora do diretorio da aplicacao' });
      }

      const chunks = [];
      let totalBytes = 0;
      req.on('data', (c) => {
        chunks.push(c);
        totalBytes += c.length;
        if (totalBytes > MAX_BYTES) {
          req.destroy();
        }
      });

      req.on('end', () => {
        try {
          const buffer = Buffer.concat(chunks);
          fs.mkdirSync(path.dirname(ficheiroDestino), { recursive: true });
          fs.writeFileSync(ficheiroDestino, buffer);
          logGaveta('APP_SAVE', `${appId}${subCaminho} (${buffer.length} bytes gravados no disco)`);
          return json(res, 200, { ok: true, bytes: buffer.length, caminho: `${appId}${subCaminho}` });
        } catch (err) {
          logGaveta('ERR_SAVE', `${appId}${subCaminho}: ${err.message}`);
          return json(res, 500, { erro: err.message });
        }
      });
      return;
    }
  }

  // 5d. Dissecador de Arquivos (Web FTP) de Micro-Aplicação (/apps/<app-id>/_arquivos)
  const matchAppArquivos = rota.match(/^\/apps\/([a-zA-Z0-9_-]+)\/_arquivos$/);
  if (req.method === 'GET' && matchAppArquivos) {
    const appId = matchAppArquivos[1];
    const lista = listarArquivosApp(appId);
    if (!lista) return json(res, 404, { erro: 'aplicacao nao encontrada' });
    return json(res, 200, lista);
  }

  // 6. Servir Micro-Aplicações Estáticas (/apps/<app-id>/*)
  if ((req.method === 'GET' || req.method === 'HEAD') && matchApp) {
    const appId = matchApp[1];
    let subCaminho = matchApp[2] || '/index.html';
    if (subCaminho === '/') subCaminho = '/index.html';

    const pastaApp = path.join(APPS_DIR, appId);
    const ficheiroDestino = path.resolve(pastaApp, '.' + subCaminho);

    if (!ficheiroDestino.startsWith(pastaApp)) {
      return json(res, 403, { erro: 'acesso negado' });
    }

    try {
      if (fs.existsSync(ficheiroDestino) && fs.statSync(ficheiroDestino).isFile()) {
        const ext = path.extname(ficheiroDestino).toLowerCase();
        const tipoMime = EXT_A_MIME[ext] || 'application/octet-stream';
        const bytes = fs.readFileSync(ficheiroDestino);
        const isCode = ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.css' || ext === '.json';
        const headers = {
          'Content-Type': tipoMime,
          'Content-Length': bytes.length,
          'Cache-Control': isCode ? 'no-cache, no-store, must-revalidate, max-age=0' : 'no-cache',
          'Pragma': 'no-cache',
          'Expires': '0',
        };
        if (url.searchParams.get('download') === '1') {
          headers['Content-Disposition'] = 'attachment; filename="' + path.basename(ficheiroDestino) + '"';
        }
        res.writeHead(200, headers);
        if (req.method === 'HEAD') return res.end();
        return res.end(bytes);
      }
    } catch (e) {}

    return json(res, 404, { erro: 'ficheiro de aplicacao nao encontrado' });
  }

  // 7. Endpoints Seguros da Gaveta e Galeria (/entrada)
  if (rota.startsWith('/entrada')) {
    if (!autorizado(req)) {
      const ipE = ipDoPedido(req);
      if (estaBloqueado(ipE)) return json(res, 429, { erro: 'demasiadas tentativas' });
      falhou(ipE);
      logGaveta('403', `${rota} ip=${ipE}`);
      return json(res, 403, { erro: 'sem token' });
    }

    if (req.method === 'GET' && rota === '/entrada') {
      const estadoFiltro = url.searchParams.get('estado') || '';
      const itens = listar(estadoFiltro || null);
      return json(res, 200, { total: itens.length, itens: itens.slice(0, 100) });
    }

    if (req.method === 'POST' && rota === '/entrada') {
      let corpo;
      try {
        corpo = JSON.parse(await lerCorpo() || '{}');
      } catch (e) {
        logGaveta('ERRO', `JSON invalido no upload: ${e.message}`);
        return json(res, 400, { erro: 'json invalido' });
      }
      if (pendentes() >= MAX_PENDENTES) {
        return json(res, 429, { erro: 'gaveta cheia (' + MAX_PENDENTES + ' pendentes)' });
      }

      let bytesAnexo = null;
      let extAnexo = null;
      if (corpo.anexo) {
        const a = corpo.anexo;
        const dadosBase64 = a.dados || a.base64;
        if (!dadosBase64) {
          logGaveta('ERRO', `anexo sem dados`);
          return json(res, 422, { erro: 'anexo invalido: dados ausentes' });
        }
        let b;
        try {
          b = Buffer.from(String(dadosBase64), 'base64');
        } catch (e) {
          logGaveta('ERRO', `base64 corrompido: ${e.message}`);
          return json(res, 422, { erro: 'base64 corrompido' });
        }
        if (b.length > MAX_ANEXO) {
          logGaveta('ERRO', `anexo excede limite: ${b.length} > ${MAX_ANEXO}`);
          return json(res, 413, { erro: 'foto acima de 35 MB' });
        }
        const v = validarImagem(b, a.mime);
        if (!v.ok) {
          logGaveta('ERRO', `validacao de imagem falhou: ${v.erro} (mime declarado: ${a.mime})`);
          return json(res, 422, { erro: v.erro });
        }
        bytesAnexo = b;
        extAnexo = v.ext;
      }

      const id = idNovo();
      const pasta = path.join(GAVETA, id);
      const meta = {
        id,
        ts: new Date().toISOString(),
        tipo: bytesAnexo ? 'foto' : (corpo.tipo === 'link' ? 'link' : 'nota'),
        texto: String(corpo.texto || '').slice(0, 8000),
        url: String(corpo.url || '').slice(0, 2000),
        anexo: null,
        estado: 'novo',
        origem: 'telemovel',
      };

      try {
        fs.mkdirSync(pasta, { recursive: true });
        if (bytesAnexo && extAnexo) {
          const nome = 'anexo.' + extAnexo;
          fs.writeFileSync(path.join(pasta, nome), bytesAnexo, { mode: 0o600 });
          meta.anexo = nome;
        }
        fs.writeFileSync(path.join(pasta, 'meta.json'), JSON.stringify(meta, null, 2), { mode: 0o600 });
      } catch (e) {
        fs.rmSync(pasta, { recursive: true, force: true });
        logGaveta('ERRO', `falha ao gravar no disco: ${e.message}`);
        return json(res, 500, { erro: 'nao consegui gravar' });
      }

      const ipReq = req.socket.remoteAddress || 'local';
      logGaveta('ENTRADA', `id=${id} tipo=${meta.tipo} anexo=${meta.anexo || 'nenhum'} (${bytesAnexo ? bytesAnexo.length : 0}B) ip=${ipReq}`);
      return json(res, 200, { ok: true, id });
    }

    if (req.method === 'POST' && rota === '/entrada/consumir') {
      let dados;
      try {
        dados = JSON.parse(await lerCorpo() || '{}');
      } catch (e) {
        return json(res, 400, { erro: 'json invalido' });
      }
      const ids = Array.isArray(dados.ids) ? dados.ids : [];
      let marcados = 0;
      for (const id of ids) {
        if (!/^[0-9]{8}-[0-9]{6}-[0-9a-f]{4}$/.test(String(id))) continue;
        const f = path.join(GAVETA, String(id), 'meta.json');
        try {
          const m = JSON.parse(fs.readFileSync(f, 'utf8'));
          m.estado = 'lido';
          fs.writeFileSync(f, JSON.stringify(m, null, 2), { mode: 0o600 });
          marcados++;
        } catch (e) {}
      }
      const ipReq = req.socket.remoteAddress || 'local';
      logGaveta('CONSUMIR', `marcados=${marcados}/${ids.length} ids=${ids.join(',')} ip=${ipReq}`);
      return json(res, 200, { ok: true, marcados });
    }

    // Eliminar fotos / registros do SSD permanentemente
    if (req.method === 'POST' && rota === '/entrada/eliminar') {
      let dados;
      try {
        dados = JSON.parse(await lerCorpo() || '{}');
      } catch (e) {
        return json(res, 400, { erro: 'json invalido' });
      }
      const ids = Array.isArray(dados.ids) ? dados.ids : (dados.id ? [dados.id] : []);
      let apagados = 0;
      for (const id of ids) {
        if (!/^[0-9]{8}-[0-9]{6}-[0-9a-f]{4}$/.test(String(id))) continue;
        const pasta = path.join(GAVETA, String(id));
        try {
          if (fs.existsSync(pasta)) {
            fs.rmSync(pasta, { recursive: true, force: true });
            apagados++;
          }
        } catch (e) {
          logGaveta('ERRO', `falha ao apagar pasta ${pasta}: ${e.message}`);
        }
      }
      const ipReq = req.socket.remoteAddress || 'local';
      logGaveta('ELIMINAR', `apagados=${apagados}/${ids.length} ids=${ids.join(',')} ip=${ipReq}`);
      return json(res, 200, { ok: true, apagados });
    }

    const m = rota.match(/^\/entrada\/([0-9]{8}-[0-9]{6}-[0-9a-f]{4})(\/anexo)?$/);
    if (req.method === 'DELETE' && m && !m[2]) {
      const idAlvo = m[1];
      const pasta = path.join(GAVETA, idAlvo);
      if (!fs.existsSync(pasta)) {
        return json(res, 404, { erro: 'item nao encontrado' });
      }
      try {
        fs.rmSync(pasta, { recursive: true, force: true });
        const ipReq = req.socket.remoteAddress || 'local';
        logGaveta('ELIMINAR', `id=${idAlvo} ip=${ipReq}`);
        return json(res, 200, { ok: true, id: idAlvo });
      } catch (e) {
        logGaveta('ERRO', `falha ao apagar id=${idAlvo}: ${e.message}`);
        return json(res, 500, { erro: 'falha ao apagar item' });
      }
    }
    if (req.method === 'GET' && m) {
      const pasta = path.join(GAVETA, m[1]);
      if (m[2]) {
        let meta;
        try {
          meta = JSON.parse(fs.readFileSync(path.join(pasta, 'meta.json'), 'utf8'));
        } catch (e) {
          return json(res, 404, { erro: 'sem item' });
        }
        if (!meta.anexo) return json(res, 404, { erro: 'sem anexo' });
        const caminho = path.join(pasta, meta.anexo);
        const ext = path.extname(meta.anexo).slice(1);
        const tipo = Object.keys(MIMES).find((k) => MIMES[k] === ext) || 'application/octet-stream';
        const download = url.searchParams.get('download') === '1';

        res.writeHead(200, {
          'Content-Type': tipo,
          'Cache-Control': 'no-store',
          'Content-Length': fs.statSync(caminho).size,
          'Content-Disposition': download ? `attachment; filename="${meta.anexo}"` : 'inline',
        });
        fs.createReadStream(caminho).pipe(res);
        return;
      }
      try {
        return json(res, 200, JSON.parse(fs.readFileSync(path.join(pasta, 'meta.json'), 'utf8')));
      } catch (e) {
        return json(res, 404, { erro: 'sem item' });
      }
    }

    return json(res, 404, { erro: 'rota desconhecida' });
  }

  return json(res, 404, { erro: 'rota desconhecida' });
});

fs.mkdirSync(GAVETA, { recursive: true });
fs.mkdirSync(APPS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });
obterCatalogoApps();

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log('raven-mao e bastiao a escutar em :' + PORTA + ' (gaveta: ' + pendentes() + ' pendentes)');
});
