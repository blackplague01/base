// mcp_raven_prova.mjs — Prova oficial da Fase P0 do servidor MCP da Raven via SDK.
// Executa em porta efemera isolada: valida 401 sem token, listTools, whitelist,
// bloqueio de notas privadas, integracao com /muse e auditoria sem PII.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { Client } from '../../../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { StreamableHTTPClientTransport } from '../../../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js';

const DIR_PROVA = path.dirname(fileURLToPath(import.meta.url));
const DIR_MCP = path.resolve(DIR_PROVA, '..');
const tmpAudit = path.join(os.tmpdir(), `mcp_raven_prova_${Date.now()}.jsonl`);
process.env.MCP_AUDITORIA_PATH = tmpAudit;

const { iniciarServidorMcp } = await import(pathToFileURL(path.join(DIR_MCP, 'servidor_mcp.mjs')).href);

let falhas = 0;
function ok(cond, desc, extra = '') {
  console.log(`  ${cond ? '✅ PASS' : '❌ FAIL'} · ${desc}${extra ? ` — ${extra}` : ''}`);
  if (!cond) falhas++;
}

const parseJsonTool = (r) => {
  try { return JSON.parse(r?.content?.find((c) => c.type === 'text')?.text ?? '{}'); } catch { return null; }
};

const srv = await iniciarServidorMcp({ porta: 0, incluirTailnet: false });
const token = fs.readFileSync(srv.tokenPath, 'utf8').trim();
const urlBase = `http://127.0.0.1:${srv.porta}`;

try {
  // 1. Health & Auth 401
  const h = await fetch(`${urlBase}/health`);
  const hj = await h.json();
  ok(h.status === 200 && hj.ok === true, 'GET /health responde 200', `fase=${hj.fase}`);
  ok(Boolean(hj.token_expira_em) && hj.token_expirado === false, 'GET /health expoe expira_em ativo sem segredo', hj.token_expira_em);

  const semTok = await fetch(`${urlBase}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
  });
  ok(semTok.status === 401, 'POST /mcp sem Bearer devolve 401');

  const tokErrado = await fetch(`${urlBase}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token_invalido' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
  });
  ok(tokErrado.status === 401, 'POST /mcp com token invalido devolve 401');

  // 2. Conexao oficial via SDK StreamableHTTPClientTransport
  const transporte = new StreamableHTTPClientTransport(new URL(`${urlBase}/mcp`), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  const cliente = new Client({ name: 'prova-mcp-raven', version: '0.1.0' });
  await cliente.connect(transporte);

  try {
    const lista = await cliente.listTools();
    const nomes = lista.tools.map((t) => t.name).sort();
    for (const esperada of ['palacio_listar', 'palacio_ler', 'palacio_buscar', 'atendimento_status', 'chamados_ler', 'macbunto_status', 'assets_listar']) {
      ok(nomes.includes(esperada), `tools/list inclui ${esperada}`);
    }

    const dirAgentes = parseJsonTool(await cliente.callTool({ name: 'palacio_listar', arguments: { pasta: 'memoria/agentes' } }));
    ok(dirAgentes?.ok === true && dirAgentes.total >= 2, 'palacio_listar(memoria/agentes) retorna documentos', `total=${dirAgentes?.total}`);

    const merc = parseJsonTool(await cliente.callTool({ name: 'palacio_ler', arguments: { caminho: 'memoria/agentes/mercurio.md' } }));
    ok(merc?.ok === true && /Mercúrio/i.test(merc?.conteudo || ''), 'palacio_ler(mercurio.md) devolve conteudo');

    // Privados bloqueados
    const diario = parseJsonTool(await cliente.callTool({ name: 'palacio_ler', arguments: { caminho: 'memoria/raven_diario.md' } }));
    ok(diario?.ok === false && /privado|bloqueado/i.test(diario?.erro || ''), 'palacio_ler bloqueia raven_diario.md', diario?.erro);

    const entrada = parseJsonTool(await cliente.callTool({ name: 'palacio_listar', arguments: { pasta: 'memoria/entrada' } }));
    ok(entrada?.ok === false && /privado|bloqueado/i.test(entrada?.erro || ''), 'palacio_listar bloqueia memoria/entrada', entrada?.erro);

    const trav = parseJsonTool(await cliente.callTool({ name: 'palacio_ler', arguments: { caminho: '../04 - Estacao/visor/rede.json' } }));
    ok(trav?.ok === false, 'palacio_ler bloqueia travessia ..', trav?.erro);

    // Busca sem vazar termo no log
    const segredoTermo = 'TERMO_PROVA_NAO_LOGAR';
    const busca = parseJsonTool(await cliente.callTool({ name: 'palacio_buscar', arguments: { termo: segredoTermo, pasta: 'memoria/agentes' } }));
    ok(busca?.ok === true, 'palacio_buscar executa sem erro');

    const statusAtend = parseJsonTool(await cliente.callTool({ name: 'atendimento_status', arguments: {} }));
    ok(statusAtend?.disponivel === true, 'atendimento_status integra com ponte /muse/status', `abertos=${statusAtend?.abertos}`);

    const chamados = parseJsonTool(await cliente.callTool({ name: 'chamados_ler', arguments: {} }));
    ok(chamados?.ok === true && typeof chamados?.chamados_abertos_total === 'number', 'chamados_ler integra com /muse/index', `abertos=${chamados?.chamados_abertos_total}`);

    const mac = parseJsonTool(await cliente.callTool({ name: 'macbunto_status', arguments: {} }));
    ok(mac?.ok === true && !JSON.stringify(mac).includes('Heheh'), 'macbunto_status responde e omite textos privados da Gaveta', `host=${mac?.host}`);

    const assets = parseJsonTool(await cliente.callTool({ name: 'assets_listar', arguments: {} }));
    ok(assets?.ok === true && assets?.total_pasta === 62, 'assets_listar retorna os 62 PNGs transparentes', `total=${assets?.total_pasta}`);
  } finally {
    await cliente.close();
  }

  const auditRaw = fs.existsSync(tmpAudit) ? fs.readFileSync(tmpAudit, 'utf8') : '';
  ok(auditRaw.includes('palacio_buscar') && !auditRaw.includes('TERMO_PROVA_NAO_LOGAR'), 'auditoria.jsonl registra chave sem vazar valor da query');

  // 3. Expiracao automatica de token
  const srvExp = await iniciarServidorMcp({
    porta: 0,
    incluirTailnet: false,
    token: 'tok-expirado-teste',
    expiraEm: '2020-01-01T00:00:00.000Z',
  });
  const urlExp = `http://127.0.0.1:${srvExp.porta}`;
  try {
    const hExp = await (await fetch(`${urlExp}/health`)).json();
    ok(hExp.token_expirado === true && hExp.token_expira_em === '2020-01-01T00:00:00.000Z', 'GET /health sinaliza token_expirado=true');

    const resExp = await fetch(`${urlExp}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-expirado-teste' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
    });
    const bodyExp = await resExp.json();
    ok(resExp.status === 401 && /expirado/i.test(bodyExp?.erro || ''), 'POST /mcp rejeita token expirado com 401', bodyExp?.erro);

    const resErrExp = await fetch(`${urlExp}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token_errado' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
    });
    const bodyErrExp = await resErrExp.json();
    ok(resErrExp.status === 401 && bodyErrExp?.erro === 'nao autorizado', 'token errado nao revela expiracao');
  } finally {
    await srvExp.fechar();
  }

  const auditFinal = fs.existsSync(tmpAudit) ? fs.readFileSync(tmpAudit, 'utf8') : '';
  ok(auditFinal.includes('token_expirado'), 'auditoria.jsonl registra motivo token_expirado');
} finally {
  await srv.fechar();
  try { fs.unlinkSync(tmpAudit); } catch { /* ignora */ }
}

console.log(`\nResultado prova MCP Raven P0: ${falhas === 0 ? 'PASSOU' : `FALHOU (${falhas})`}`);
process.exit(falhas === 0 ? 0 : 1);
