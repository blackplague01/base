#!/usr/bin/env node
// servidor_mcp.mjs — Servidor MCP local da Raven (Fase P0: Streamable HTTP + Bearer + Leitura).
// Escuta estritamente em 127.0.0.1 e no IP da Tailnet (nunca 0.0.0.0).
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { McpServer } from '../../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js';
import { StreamableHTTPServerTransport } from '../../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/server/streamableHttp.js';
import { isInitializeRequest } from '../../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/types.js';
import { z } from '../../arcade/node_modules/zod/index.js';
import { palacioBuscar, palacioLer, palacioListar, PASTA_RAIZ_DEFAULT } from './palacio.mjs';

const PASTA_MCP = path.dirname(fileURLToPath(import.meta.url));
const PASTA_VISOR = path.resolve(PASTA_MCP, '..');
const TOKEN_PATH = process.env.MCP_TOKEN_PATH || path.join(PASTA_MCP, 'mcp.token');
const TOKEN_META_PATH = process.env.MCP_TOKEN_META_PATH || `${TOKEN_PATH}.meta.json`;
const AUDITORIA_PATH = process.env.MCP_AUDITORIA_PATH || path.join(PASTA_MCP, 'auditoria.jsonl');
const MUSE_TOKEN_PATH = path.join(PASTA_VISOR, 'atendimento', 'muse_token.txt');
const PONTE_BASE = process.env.PONTE_MUSE_URL || 'http://127.0.0.1:8776/muse';
const MACBUNTO_BASES = ['http://192.168.15.42:8080', 'http://100.81.143.32:8080'];
const PASTA_ASSETS_DESKTOP = process.env.MCP_ASSETS_DIR || path.join(os.homedir(), 'Desktop', 'todos_desenhos_transparentes');
const PORTA_DEFAULT = Number(process.env.MCP_PORT ?? 8790);
const TTL_HORAS_DEFAULT = Number(process.env.MCP_TOKEN_TTL_HORAS ?? 168);

function hashCurtoToken(token) {
  return crypto.createHash('sha256').update(String(token || ''), 'utf8').digest('hex').slice(0, 12);
}

function calcularExpiraEm(ttlHoras = TTL_HORAS_DEFAULT, agoraMs = Date.now()) {
  const horasValidas = Number.isFinite(ttlHoras) && ttlHoras > 0 ? ttlHoras : 168;
  return new Date(agoraMs + horasValidas * 3600_000).toISOString();
}

function tokenEstaExpirado(expiraEm, agoraMs = Date.now()) {
  if (!expiraEm) return false;
  const ts = Date.parse(expiraEm);
  if (Number.isNaN(ts)) return true;
  return agoraMs > ts;
}

function extrairTokenArquivo(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return { token: '', expiraEmArquivo: null };
  if (txt.startsWith('{')) {
    try {
      const obj = JSON.parse(txt);
      if (obj && typeof obj.token === 'string' && obj.token.trim()) {
        return { token: obj.token.trim(), expiraEmArquivo: obj.expira_em || null };
      }
    } catch { /* trata como texto simples */ }
  }
  return { token: txt, expiraEmArquivo: null };
}

function carregarOuCriarTokenComMeta(opts = {}) {
  const caminho = opts.tokenPath || TOKEN_PATH;
  const metaPath = opts.tokenMetaPath || (opts.tokenPath ? `${opts.tokenPath}.meta.json` : TOKEN_META_PATH);
  const ttlHoras = opts.ttlHoras ?? TTL_HORAS_DEFAULT;
  const expiraOverride = opts.expiraEm ?? process.env.MCP_TOKEN_EXPIRA_EM ?? null;
  const agora = Date.now();

  let token = opts.token ? String(opts.token).trim() : '';
  let expiraEmArquivo = null;

  if (!token) {
    if (opts.renovar) {
      token = crypto.randomBytes(24).toString('base64url');
      fs.writeFileSync(caminho, token + '\n', { mode: 0o600 });
    } else {
      try {
        if (fs.existsSync(caminho)) {
          const parsed = extrairTokenArquivo(fs.readFileSync(caminho, 'utf8'));
          token = parsed.token;
          expiraEmArquivo = parsed.expiraEmArquivo;
        }
      } catch { /* gera novo abaixo */ }
      if (!token) {
        token = crypto.randomBytes(24).toString('base64url');
        fs.writeFileSync(caminho, token + '\n', { mode: 0o600 });
      }
    }
  }

  if (expiraOverride) {
    return { token, expiraEm: expiraOverride, tokenPath: caminho, metaPath };
  }
  if (expiraEmArquivo) {
    return { token, expiraEm: expiraEmArquivo, tokenPath: caminho, metaPath };
  }

  const hashPrefix = hashCurtoToken(token);
  if (!opts.renovar && !opts.token) {
    try {
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        if (meta?.expira_em && (!meta.token_sha256_prefix || meta.token_sha256_prefix === hashPrefix)) {
          return { token, expiraEm: meta.expira_em, tokenPath: caminho, metaPath };
        }
      }
    } catch { /* recria metadata abaixo */ }
  }

  const expiraEm = calcularExpiraEm(ttlHoras, agora);
  if (!opts.token) {
    const meta = {
      criado_em: new Date(agora).toISOString(),
      expira_em: expiraEm,
      ttl_horas: Number.isFinite(ttlHoras) && ttlHoras > 0 ? ttlHoras : 168,
      token_sha256_prefix: hashPrefix,
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', { mode: 0o600 });
  }
  return { token, expiraEm, tokenPath: caminho, metaPath };
}

function tokenSeguroIgual(recebido, esperado) {
  const a = Buffer.from(String(recebido || ''), 'utf8');
  const b = Buffer.from(String(esperado || ''), 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function auditar(evento) {
  const linha = JSON.stringify({
    ts: new Date().toISOString(),
    ...evento,
  }) + '\n';
  try {
    fs.appendFileSync(AUDITORIA_PATH, linha, { mode: 0o600 });
  } catch { /* nao derruba atendimento */ }
}

function textoJson(obj, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

function lerTokenMuse() {
  try {
    return fs.readFileSync(MUSE_TOKEN_PATH, 'utf8').trim();
  } catch {
    return '';
  }
}

async function pedirPonteMuse(rota) {
  const tok = lerTokenMuse();
  if (!tok) return { ok: false, erro: 'muse_token.txt ausente localmente' };
  const resp = await fetch(`${PONTE_BASE}${rota}`, {
    headers: { Authorization: `Bearer ${tok}` },
    signal: AbortSignal.timeout(5000),
  });
  const dados = await resp.json().catch(() => null);
  if (!resp.ok || !dados) {
    return { ok: false, erro: `ponte respondeu HTTP ${resp.status}` };
  }
  return dados;
}

async function pedirMacbuntoStatus() {
  for (const base of MACBUNTO_BASES) {
    try {
      const resp = await fetch(`${base}/status`, { signal: AbortSignal.timeout(3000) });
      if (!resp.ok) continue;
      const d = await resp.json();
      // Remove textos livres de notas da Gaveta para não vazar notas privadas do Criador.
      return {
        ok: true,
        host: d.host,
        uptime_s: d.uptime_s,
        tailscale_ip: d.tailscale_ip,
        ram: d.ram,
        disco: d.disco,
        espelhos: d.espelhos,
        apps_ativas: d.apps_ativas,
        servicos: d.servicos,
        gaveta_resumo: d.gaveta
          ? { pendentes: d.gaveta.pendentes, ultimo_ts: d.gaveta.ultimo_ts, ultimo_tipo: d.gaveta.ultimo_tipo }
          : null,
      };
    } catch { /* tenta proximo endereco */ }
  }
  return { ok: false, erro: 'macbunto inacessivel em LAN e Tailnet' };
}

function criarMcpServer(vaultRaiz = PASTA_RAIZ_DEFAULT) {
  const server = new McpServer(
    { name: 'raven-mcp', version: '0.1.0-p0' },
    {
      instructions:
        'Servidor MCP local da Raven (Fase P0, apenas leitura). ' +
        'Permite consultar pastas permitidas do Palacio, estado do Atendimento (/muse) e telemetria do macbunto.',
    },
  );

  const registrar = (nome, config, chavesLog, handler) => {
    server.registerTool(nome, config, async (args) => {
      const t0 = Date.now();
      try {
        const res = await handler(args || {});
        const ok = res?.ok !== false;
        auditar({
          ferramenta: nome,
          chaves: chavesLog(args || {}),
          duracao_ms: Date.now() - t0,
          ok,
        });
        return textoJson(res, !ok);
      } catch (err) {
        auditar({
          ferramenta: nome,
          chaves: chavesLog(args || {}),
          duracao_ms: Date.now() - t0,
          ok: false,
          erro: err.message,
        });
        return textoJson({ ok: false, erro: err.message }, true);
      }
    });
  };

  registrar(
    'palacio_listar',
    {
      title: 'Listar documentos do Palacio',
      description: 'Lista ficheiros .md numa pasta permitida de 01 - Raven (memoria/ ou contextos_diversos/).',
      inputSchema: {
        pasta: z.string().optional().describe('Subpasta relativa (ex: memoria/agentes). Padrao: memoria'),
      },
    },
    (args) => Object.keys(args),
    async ({ pasta }) => palacioListar(pasta || 'memoria', vaultRaiz),
  );

  registrar(
    'palacio_ler',
    {
      title: 'Ler documento do Palacio',
      description: 'Le um .md dentro da lista branca do Palacio. Notas privadas do Criador sao recusadas.',
      inputSchema: {
        caminho: z.string().describe('Caminho relativo em 01 - Raven (ex: memoria/agentes/mercurio.md)'),
      },
    },
    (args) => Object.keys(args),
    async ({ caminho }) => palacioLer(caminho, vaultRaiz),
  );

  registrar(
    'palacio_buscar',
    {
      title: 'Buscar no Palacio',
      description: 'Busca termo literal nos documentos permitidos do Palacio.',
      inputSchema: {
        termo: z.string().min(2).describe('Termo literal a procurar'),
        pasta: z.string().optional().describe('Subpasta relativa permitida (padrao: memoria)'),
        limite: z.number().int().min(1).max(100).optional().describe('Maximo de ocorrencias (padrao: 25)'),
      },
    },
    (args) => Object.keys(args), // Nunca grava o valor do termo no log
    async ({ termo, pasta, limite }) => palacioBuscar(termo, pasta || 'memoria', limite ?? 25, vaultRaiz),
  );

  registrar(
    'atendimento_status',
    {
      title: 'Status do Atendimento',
      description: 'Le o resumo do funil, agenda e estado do Drive pela ponte /muse/status.',
      inputSchema: {},
    },
    () => [],
    async () => pedirPonteMuse('/status'),
  );

  registrar(
    'chamados_ler',
    {
      title: 'Indice de Chamados',
      description: 'Le o indice operacional de chamados e divisao de obrigacoes (/muse/index).',
      inputSchema: {},
    },
    () => [],
    async () => pedirPonteMuse('/index'),
  );

  registrar(
    'macbunto_status',
    {
      title: 'Status do Macbunto (Espelhos e Dungeon)',
      description: 'Telemetria do no macbunto, espelhos do Palacio e resumo da Gaveta sem texto privado.',
      inputSchema: {},
    },
    () => [],
    async () => pedirMacbuntoStatus(),
  );

  registrar(
    'assets_listar',
    {
      title: 'Listar PNGs de Arte do Desktop',
      description: 'Lista apenas leitura (nome, bytes, mtime) dos PNGs em Desktop\\todos_desenhos_transparentes.',
      inputSchema: {
        filtro: z.string().optional().describe('Substring opcional para filtrar pelo nome do ficheiro'),
        limite: z.number().int().min(1).max(200).optional().describe('Maximo de itens (padrao: 100)'),
      },
    },
    (args) => Object.keys(args),
    async ({ filtro, limite }) => {
      if (!fs.existsSync(PASTA_ASSETS_DESKTOP)) {
        return { ok: false, erro: 'pasta de assets nao encontrada no Desktop' };
      }
      const q = String(filtro || '').trim().toLowerCase();
      const max = Math.max(1, Math.min(Number(limite) || 100, 200));
      const todos = fs.readdirSync(PASTA_ASSETS_DESKTOP, { withFileTypes: true })
        .filter((d) => d.isFile() && d.name.toLowerCase().endsWith('.png'))
        .map((d) => {
          const st = fs.statSync(path.join(PASTA_ASSETS_DESKTOP, d.name));
          return { nome: d.name, bytes: st.size, mtime: st.mtime.toISOString() };
        })
        .sort((a, b) => a.nome.localeCompare(b.nome));
      const filtrados = q ? todos.filter((a) => a.nome.toLowerCase().includes(q)) : todos;
      return {
        ok: true,
        origem: 'Desktop\\todos_desenhos_transparentes',
        total_pasta: todos.length,
        total_filtrado: filtrados.length,
        itens: filtrados.slice(0, max),
      };
    },
  );

  return server;
}

function detectarIpTailnet() {
  if (process.env.MCP_TAILNET_IP) return process.env.MCP_TAILNET_IP.trim();
  const nets = os.networkInterfaces();
  for (const lista of Object.values(nets)) {
    for (const iface of lista || []) {
      if (iface.family === 'IPv4' && !iface.internal && iface.address.startsWith('100.')) {
        return iface.address;
      }
    }
  }
  return '';
}

function lerJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > 1024 * 1024) {
        reject(new Error('corpo excede 1 MB'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve(undefined);
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON invalido'));
      }
    });
    req.on('error', reject);
  });
}

function enviarJson(res, status, obj) {
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': payload.length,
  });
  res.end(payload);
}

export async function iniciarServidorMcp(opts = {}) {
  const {
    token,
    expiraEm,
    tokenPath,
    metaPath: tokenMetaPath,
  } = carregarOuCriarTokenComMeta(opts);
  const porta = opts.porta ?? PORTA_DEFAULT;
  const vaultRaiz = opts.vaultRaiz || PASTA_RAIZ_DEFAULT;
  const incluirTailnet = opts.incluirTailnet ?? (process.env.MCP_LOOPBACK_ONLY !== '1');
  const transports = new Map();

  const handler = async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (req.method === 'GET' && url.pathname === '/health') {
      return enviarJson(res, 200, {
        ok: true,
        servico: 'mcp-raven',
        fase: 'P0',
        modo: 'leitura',
        ferramentas: 7,
        sessoes_ativas: transports.size,
        token_expira_em: expiraEm || null,
        token_expirado: tokenEstaExpirado(expiraEm),
      });
    }

    if (url.pathname !== '/mcp') {
      return enviarJson(res, 404, { ok: false, erro: 'rota desconhecida' });
    }

    const authHeader = String(req.headers.authorization || '');
    const m = authHeader.match(/^Bearer\s+(.+)$/i);
    const recebido = m ? m[1].trim() : '';
    if (!tokenSeguroIgual(recebido, token)) {
      auditar({ rota: '/mcp', metodo: req.method, status: 401, motivo: 'token_invalido', ip: req.socket.remoteAddress || '' });
      return enviarJson(res, 401, { ok: false, erro: 'nao autorizado' });
    }
    if (tokenEstaExpirado(expiraEm)) {
      auditar({ rota: '/mcp', metodo: req.method, status: 401, motivo: 'token_expirado', expira_em: expiraEm, ip: req.socket.remoteAddress || '' });
      return enviarJson(res, 401, { ok: false, erro: 'token expirado', expira_em: expiraEm });
    }

    const sid = req.headers['mcp-session-id'];

    if (req.method === 'POST') {
      let body;
      try {
        body = await lerJsonBody(req);
      } catch (e) {
        return enviarJson(res, 400, { ok: false, erro: e.message });
      }

      if (sid && typeof sid === 'string' && transports.has(sid)) {
        const transport = transports.get(sid);
        return transport.handleRequest(req, res, body);
      }

      if (!sid && isInitializeRequest(body)) {
        const server = criarMcpServer(vaultRaiz);
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => crypto.randomUUID(),
          onsessioninitialized: (novoSid) => {
            transports.set(novoSid, transport);
          },
        });
        transport.onclose = () => {
          if (transport.sessionId) transports.delete(transport.sessionId);
        };
        await server.connect(transport);
        return transport.handleRequest(req, res, body);
      }

      return enviarJson(res, 400, {
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Bad Request: sessao MCP ausente ou invalida' },
        id: null,
      });
    }

    if (req.method === 'GET' || req.method === 'DELETE') {
      if (!sid || typeof sid !== 'string' || !transports.has(sid)) {
        return enviarJson(res, 400, { ok: false, erro: 'sessao MCP invalida' });
      }
      const transport = transports.get(sid);
      return transport.handleRequest(req, res);
    }

    return enviarJson(res, 405, { ok: false, erro: 'metodo nao permitido' });
  };

  const servidores = [];
  const ouvirEm = (host, port) =>
    new Promise((resolve, reject) => {
      const srv = http.createServer((req, res) => {
        handler(req, res).catch((err) => {
          if (!res.headersSent) enviarJson(res, 500, { ok: false, erro: err.message });
        });
      });
      srv.once('error', reject);
      srv.listen(port, host, () => {
        servidores.push(srv);
        resolve(srv.address());
      });
    });

  const addrLoop = await ouvirEm('127.0.0.1', porta);
  const escutas = [`http://127.0.0.1:${addrLoop.port}/mcp`];

  if (incluirTailnet) {
    const ipTail = detectarIpTailnet();
    if (ipTail) {
      try {
        const addrTail = await ouvirEm(ipTail, addrLoop.port);
        escutas.push(`http://${ipTail}:${addrTail.port}/mcp`);
      } catch (e) {
        console.warn(`[mcp-raven] aviso ao escutar na Tailnet (${ipTail}): ${e.message}`);
      }
    }
  }

  return {
    porta: addrLoop.port,
    escutas,
    tokenPath,
    tokenMetaPath,
    expiraEm,
    auditoriaPath: AUDITORIA_PATH,
    fechar: async () => {
      for (const t of transports.values()) {
        try { await t.close(); } catch { /* ignora */ }
      }
      await Promise.all(servidores.map((s) => new Promise((r) => s.close(r))));
    },
  };
}

const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehPrincipal) {
  const args = new Set(process.argv.slice(2));
  const portaFlag = process.argv.find((a) => a.startsWith('--port='));
  const ttlFlag = process.argv.find((a) => a.startsWith('--ttl-horas='));
  const expiraFlag = process.argv.find((a) => a.startsWith('--expira-em='));
  const porta = portaFlag ? Number(portaFlag.split('=')[1]) : PORTA_DEFAULT;
  const ttlHoras = ttlFlag ? Number(ttlFlag.split('=')[1]) : undefined;
  const expiraEmArg = expiraFlag ? expiraFlag.slice('--expira-em='.length) : undefined;
  const renovar = args.has('--renovar') || args.has('--renovar-apenas');

  if (args.has('--renovar-apenas')) {
    const res = carregarOuCriarTokenComMeta({ renovar: true, ttlHoras, expiraEm: expiraEmArg });
    console.log(`[mcp-raven] Token renovado em: ${res.tokenPath}`);
    console.log(`[mcp-raven] Expira em: ${res.expiraEm}`);
    process.exit(0);
  }

  const info = await iniciarServidorMcp({
    porta,
    incluirTailnet: !args.has('--loopback-only'),
    renovar,
    ttlHoras,
    expiraEm: expiraEmArg,
  });
  console.log(`[mcp-raven] P0 ativo em: ${info.escutas.join(' | ')}`);
  console.log(`[mcp-raven] Token em: ${info.tokenPath} (expira em: ${info.expiraEm || 'sem prazo'})`);
  const encerrar = async () => {
    await info.fechar();
    process.exit(0);
  };
  process.on('SIGINT', encerrar);
  process.on('SIGTERM', encerrar);
}
