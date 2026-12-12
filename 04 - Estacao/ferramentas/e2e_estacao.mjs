#!/usr/bin/env node
// e2e_estacao.mjs — Teste E2E unificado da Estacao Raven:
//   1. Mercurio (/muse local, Funnel HTTPS, Hub/CRM :8770, Painel :8776, Drive)
//   2. Gaveta & Forja (macbunto LAN/Tailnet, Funnel /gaveta, ciclo /entrada + limpeza, /apps/_arquivos)
//   3. Acesso MCP (mcp_raven P0 via Streamable HTTP + Tailnet, e sala stdio)
//
// Uso: node "04 - Estacao/ferramentas/e2e_estacao.mjs"
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

import { Client } from '../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { StdioClientTransport } from '../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/client/stdio.js';
import { StreamableHTTPClientTransport } from '../arcade/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js';

const DIR_FERR = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(DIR_FERR, '..', '..');
const VISOR = path.join(RAIZ, '04 - Estacao', 'visor');

let passou = 0;
let falhou = 0;

function check(nome, cond, detalhe = '') {
  if (cond) {
    passou++;
    console.log(`  ✅ [PASS] ${nome}${detalhe ? ` — ${detalhe}` : ''}`);
  } else {
    falhou++;
    console.error(`  ❌ [FAIL] ${nome}${detalhe ? ` — ${detalhe}` : ''}`);
  }
}

function lerArquivoTrim(p) {
  try {
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim() : '';
  } catch {
    return '';
  }
}

function lerJson(p) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

// Gera um PNG 1x1 RGBA valido (>= 67 bytes) em memoria para prova real da Gaveta.
function gerarPng1x1() {
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (tipo, dados) => {
    const t = Buffer.from(tipo, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(dados.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, dados])), 0);
    return Buffer.concat([len, t, dados, crc]);
  };
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0); // w
  ihdr.writeUInt32BE(1, 4); // h
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.from([0, 120, 10, 20, 255]);
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function detectarIpTailnetLocal() {
  for (const lista of Object.values(os.networkInterfaces())) {
    for (const iface of lista || []) {
      if (iface.family === 'IPv4' && !iface.internal && iface.address.startsWith('100.')) {
        return iface.address;
      }
    }
  }
  return '';
}

// ---------------------------------------------------------------------------
// 1. E2E MERCURIO (Ponte /muse + Funnel + Hub/CRM + Drive)
// ---------------------------------------------------------------------------
async function e2eMercurio() {
  console.log('\n☿️  1. E2E MERCURIO (Ponte :8776 + Funnel + Hub :8770 + Drive):');
  const museToken = lerArquivoTrim(path.join(VISOR, 'atendimento', 'muse_token.txt'));
  const rede = lerJson(path.join(VISOR, 'rede.json')) || {};
  const panelToken = rede.atendimento_token || '';

  check('Token do Mercurio (muse_token.txt) presente', Boolean(museToken));
  check('Token do Painel (rede.json -> atendimento_token) presente', Boolean(panelToken));

  const hdrMuse = { Authorization: `Bearer ${museToken}` };
  const hdrPainel = { 'X-Panel-Token': panelToken };

  // Local + Funnel
  const hLocal = await fetch('http://127.0.0.1:8776/muse/health', { signal: AbortSignal.timeout(5000) });
  check('Ponte local :8776/muse/health -> 200', hLocal.status === 200);

  const hFunnel = await fetch('https://blackplague.tail05a46b.ts.net/muse/health', { signal: AbortSignal.timeout(8000) });
  const hFunnelJson = await hFunnel.json().catch(() => null);
  check('Funnel publico /muse/health -> 200', hFunnel.status === 200 && hFunnelJson?.ok === true);

  // Seguranca: 401 sem token, 404 rota desconhecida, 403 DELETE
  const semAuth = await fetch('https://blackplague.tail05a46b.ts.net/muse/status', { signal: AbortSignal.timeout(8000) });
  check('Funnel /muse/status sem token -> 401', semAuth.status === 401);

  const rota404 = await fetch('http://127.0.0.1:8776/muse/rota_que_nao_existe', { signal: AbortSignal.timeout(5000) });
  check('Rota inventada /muse/rota_que_nao_existe -> 404 (antes da auth)', rota404.status === 404);

  const del403 = await fetch('http://127.0.0.1:8776/muse/cliente/1', { method: 'DELETE', headers: hdrMuse, signal: AbortSignal.timeout(5000) });
  check('DELETE /muse/cliente/1 -> 403 bloqueado por design', del403.status === 403);

  // Status + Index via Funnel
  const stFunnel = await fetch('https://blackplague.tail05a46b.ts.net/muse/status', { headers: hdrMuse, signal: AbortSignal.timeout(8000) });
  const stJson = await stFunnel.json().catch(() => null);
  check('Funnel /muse/status autenticado -> 200', stFunnel.status === 200 && stJson?.disponivel === true, `abertos=${stJson?.abertos}, drive=${stJson?.drive?.montado}`);

  const idxFunnel = await fetch('https://blackplague.tail05a46b.ts.net/muse/index', { headers: hdrMuse, signal: AbortSignal.timeout(8000) });
  const idxJson = await idxFunnel.json().catch(() => null);
  check('Funnel /muse/index -> 200 com divisao_obrigacoes', idxFunnel.status === 200 && Boolean(idxJson?.divisao_obrigacoes?.mercurio));

  // Hub (:8770) + Painel (:8776/ponte-admin/painel)
  const crmHtml = await fetch('http://127.0.0.1:8770/atendimento/', { signal: AbortSignal.timeout(5000) });
  check('CRM servido pelo Hub :8770/atendimento/ -> 200', crmHtml.status === 200);

  const hubStatus = await fetch('http://127.0.0.1:8770/api/atendimento/status', { headers: hdrPainel, signal: AbortSignal.timeout(5000) });
  const hubJson = await hubStatus.json().catch(() => null);
  check('Hub /api/atendimento/status bate com Ponte', hubStatus.status === 200 && hubJson?.abertos === stJson?.abertos, `hub=${hubJson?.abertos}, ponte=${stJson?.abertos}`);

  const painelAdmin = await fetch('http://127.0.0.1:8776/ponte-admin/painel', { headers: hdrPainel, signal: AbortSignal.timeout(5000) });
  const painelJson = await painelAdmin.json().catch(() => null);
  check('Painel admin /ponte-admin/painel -> 200', painelAdmin.status === 200 && painelJson?.ok === true, `mensagens=${painelJson?.mensagens?.length}`);

  // Tailscale Serve privado (:8443)
  const tsHtml = await fetch('https://blackplague.tail05a46b.ts.net:8443/atendimento/', { signal: AbortSignal.timeout(8000) });
  check('Tailscale Serve :8443/atendimento/ -> 200', tsHtml.status === 200);

  const tsSemTok = await fetch('https://blackplague.tail05a46b.ts.net:8443/api/atendimento/status', { signal: AbortSignal.timeout(8000) });
  check('Tailscale Serve :8443/api/atendimento/status sem token -> 401', tsSemTok.status === 401);

  const tsComTok = await fetch('https://blackplague.tail05a46b.ts.net:8443/api/atendimento/status', { headers: hdrPainel, signal: AbortSignal.timeout(8000) });
  const tsComTokJson = await tsComTok.json().catch(() => null);
  check('Tailscale Serve :8443/api/atendimento/status autenticado -> 200', tsComTok.status === 200 && tsComTokJson?.abertos === stJson?.abertos);

  const tsPainel = await fetch('https://blackplague.tail05a46b.ts.net:8443/ponte-admin/painel', { headers: hdrPainel, signal: AbortSignal.timeout(8000) });
  const tsPainelJson = await tsPainel.json().catch(() => null);
  check('Tailscale Serve :8443/ponte-admin/painel autenticado -> 200', tsPainel.status === 200 && tsPainelJson?.ok === true);

  // Drive I:\Meu Drive\mercurio
  const pastasDrive = ['00 - Ponte', '01 - Raven para Mercurio', '02 - Mercurio para Raven', '03 - Atendimento'];
  const driveOk = pastasDrive.every((p) => fs.existsSync(path.join('I:\\Meu Drive\\mercurio', p)));
  check('Google Drive I:\\Meu Drive\\mercurio montado com 4 subpastas', driveOk);
}

// ---------------------------------------------------------------------------
// 2. E2E GAVETA + FORJA (macbunto :8080 + Funnel + ciclo /entrada + limpeza)
// ---------------------------------------------------------------------------
async function e2eGaveta() {
  console.log('\n🗄️  2. E2E GAVETA & FORJA (macbunto :8080 + Funnel + ciclo /entrada):');
  const tokenGaveta = lerArquivoTrim(path.join(os.homedir(), '.ssh', 'gaveta.token'))
    || lerArquivoTrim(path.join(DIR_FERR, 'gaveta.token'));
  check('Token da Gaveta (~/.ssh/gaveta.token) presente', Boolean(tokenGaveta));

  const hdrGaveta = { 'X-Raven-Token': tokenGaveta };

  // LAN + Tailnet /status
  const stLan = await fetch('http://192.168.15.42:8080/status', { signal: AbortSignal.timeout(4000) });
  const stLanJson = await stLan.json().catch(() => null);
  check('Macbunto LAN 192.168.15.42:8080/status -> 200', stLan.status === 200 && stLanJson?.ok === true, `host=${stLanJson?.host}`);

  const stTail = await fetch('http://100.81.143.32:8080/status', { signal: AbortSignal.timeout(4000) });
  const stTailJson = await stTail.json().catch(() => null);
  check('Macbunto Tailnet 100.81.143.32:8080/status -> 200', stTail.status === 200 && stTailJson?.host === stLanJson?.host);

  // Funnel seguranca + PWA
  const stFunnel = await fetch('https://macbunto.tail05a46b.ts.net/status', { signal: AbortSignal.timeout(6000) });
  check('Funnel /status bloqueado para internet (404)', stFunnel.status === 404);

  const gavSemTok = await fetch('https://macbunto.tail05a46b.ts.net/gaveta', { signal: AbortSignal.timeout(6000) });
  check('Funnel /gaveta sem token -> 403', gavSemTok.status === 403);

  const gavComTok = await fetch(`https://macbunto.tail05a46b.ts.net/gaveta?token=${encodeURIComponent(tokenGaveta)}`, { signal: AbortSignal.timeout(6000) });
  const setCookie = gavComTok.headers.get('set-cookie') || '';
  check('Funnel /gaveta?token=... -> 200 HTML + cookie raven_gaveta', gavComTok.status === 200 && setCookie.includes('raven_gaveta='));

  const manifest = await fetch('https://macbunto.tail05a46b.ts.net/manifest.webmanifest', { signal: AbortSignal.timeout(6000) });
  const sw = await fetch('https://macbunto.tail05a46b.ts.net/sw.js', { signal: AbortSignal.timeout(6000) });
  check('PWA manifest.webmanifest e sw.js respondem 200 pelo Funnel', manifest.status === 200 && sw.status === 200);

  // Ciclo E2E /entrada (rejeicao + criacao PNG + leitura + consumo + eliminacao)
  const entSemTok = await fetch('https://macbunto.tail05a46b.ts.net/entrada?estado=novo', { signal: AbortSignal.timeout(6000) });
  check('Funnel /entrada sem token -> 403', entSemTok.status === 403);

  const lixoRes = await fetch('https://macbunto.tail05a46b.ts.net/entrada', {
    method: 'POST',
    headers: { ...hdrGaveta, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tipo: 'foto',
      texto: 'e2e lixo invalido',
      anexo: { mime: 'image/png', dados: Buffer.from('lixo_curto').toString('base64') },
    }),
    signal: AbortSignal.timeout(6000),
  });
  check('POST /entrada com anexo truncado -> 422 recusado', lixoRes.status === 422);

  const pngBytes = gerarPng1x1();
  const postOk = await fetch('https://macbunto.tail05a46b.ts.net/entrada', {
    method: 'POST',
    headers: { ...hdrGaveta, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tipo: 'foto',
      texto: 'E2E_PROVA_TEMPORARIA',
      anexo: { mime: 'image/png', dados: pngBytes.toString('base64') },
    }),
    signal: AbortSignal.timeout(8000),
  });
  const postJson = await postOk.json().catch(() => null);
  const idCriado = postJson?.id || '';
  check('POST /entrada (nota + PNG 1x1 via Funnel) -> 200 com id', postOk.status === 200 && Boolean(idCriado), `id=${idCriado}`);

  if (idCriado) {
    try {
      const listaNovo = await fetch('http://100.81.143.32:8080/entrada?estado=novo', { headers: hdrGaveta, signal: AbortSignal.timeout(5000) });
      const listaJson = await listaNovo.json().catch(() => null);
      const achou = Array.isArray(listaJson?.itens) && listaJson.itens.some((i) => i.id === idCriado);
      check('GET /entrada?estado=novo via Tailnet lista item criado', listaNovo.status === 200 && achou);

      const anexoResp = await fetch(`https://macbunto.tail05a46b.ts.net/entrada/${idCriado}/anexo`, { headers: hdrGaveta, signal: AbortSignal.timeout(6000) });
      const anexoBuf = Buffer.from(await anexoResp.arrayBuffer());
      check('GET /entrada/<id>/anexo devolve bytes PNG identicos', anexoResp.status === 200 && anexoBuf.equals(pngBytes), `${anexoBuf.length} bytes`);

      const consResp = await fetch('http://100.81.143.32:8080/entrada/consumir', {
        method: 'POST',
        headers: { ...hdrGaveta, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [idCriado] }),
        signal: AbortSignal.timeout(5000),
      });
      const consJson = await consResp.json().catch(() => null);
      check('POST /entrada/consumir marca item como lido', consResp.status === 200 && consJson?.marcados === 1);
    } finally {
      const elimResp = await fetch('http://100.81.143.32:8080/entrada/eliminar', {
        method: 'POST',
        headers: { ...hdrGaveta, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [idCriado] }),
        signal: AbortSignal.timeout(5000),
      });
      const elimJson = await elimResp.json().catch(() => null);
      check('POST /entrada/eliminar limpa item temporario E2E', elimResp.status === 200 && elimJson?.apagados === 1);
    }
  }

  // Probe da Forja (validar_forja.mjs)
  const forjaProc = spawnSync(process.execPath, [path.join(DIR_FERR, 'validar_forja.mjs')], {
    cwd: RAIZ,
    encoding: 'utf8',
    timeout: 25000,
  });
  check('validar_forja.mjs (27/27 checks da Forja no macbunto)', forjaProc.status === 0);
}

// ---------------------------------------------------------------------------
// 3. E2E ACESSO MCP (mcp_raven P0 HTTP + Tailnet + sala stdio)
// ---------------------------------------------------------------------------
async function e2eMcp() {
  console.log('\n🔌 3. E2E ACESSO MCP (mcp_raven P0 + Tailnet + sala stdio):');
  const mcpDir = path.join(VISOR, 'mcp_raven');
  const mcpSrvPath = path.join(mcpDir, 'servidor_mcp.mjs');
  check('servidor_mcp.mjs existe em 04 - Estacao/visor/mcp_raven', fs.existsSync(mcpSrvPath));

  // Testa se :8790 ja esta vivo; se nao, sobe em memoria com bind loopback+tailnet para validar os dois IPs!
  let srvTemp = null;
  let porta = 8790;
  let vivo = false;
  try {
    const h = await fetch(`http://127.0.0.1:${porta}/health`, { signal: AbortSignal.timeout(1500) });
    vivo = h.ok;
  } catch { /* nao estava no ar */ }

  if (!vivo) {
    const mod = await import(pathToFileURL(mcpSrvPath).href);
    srvTemp = await mod.iniciarServidorMcp({ porta: 0, incluirTailnet: true });
    porta = srvTemp.porta;
  }

  try {
    const tokenMcp = lerArquivoTrim(path.join(mcpDir, 'mcp.token'));
    check('Token MCP (mcp_raven/mcp.token) presente', Boolean(tokenMcp));

    const ipTail = detectarIpTailnetLocal();
    const alvos = [`http://127.0.0.1:${porta}`];
    if (ipTail) alvos.push(`http://${ipTail}:${porta}`);

    for (const base of alvos) {
      const hr = await fetch(`${base}/health`, { signal: AbortSignal.timeout(3000) });
      check(`MCP GET ${base}/health -> 200`, hr.status === 200);

      const semAuth = await fetch(`${base}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
        signal: AbortSignal.timeout(3000),
      });
      check(`MCP POST ${base}/mcp sem token -> 401`, semAuth.status === 401);

      const trans = new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
        requestInit: { headers: { Authorization: `Bearer ${tokenMcp}` } },
      });
      const cli = new Client({ name: 'e2e-estacao', version: '0.1.0' });
      await cli.connect(trans);
      try {
        const tools = await cli.listTools();
        const nomes = tools.tools.map((t) => t.name);
        check(`MCP SDK ${base}/mcp tools/list -> ${nomes.length} ferramentas`, nomes.includes('atendimento_status') && nomes.includes('palacio_ler') && nomes.includes('assets_listar'));

        const assets = await cli.callTool({ name: 'assets_listar', arguments: {} });
        const assetsTxt = assets?.content?.find((c) => c.type === 'text')?.text || '{}';
        const assetsObj = JSON.parse(assetsTxt);
        check(`MCP ${base} assets_listar -> ${assetsObj.total_pasta} PNGs`, assetsObj.ok === true && assetsObj.total_pasta === 62);

        const st = await cli.callTool({ name: 'atendimento_status', arguments: {} });
        const stTxt = st?.content?.find((c) => c.type === 'text')?.text || '{}';
        const stObj = JSON.parse(stTxt);
        check(`MCP ${base} atendimento_status -> abertos=${stObj.abertos}`, stObj.disponivel === true);

        const bloq = await cli.callTool({ name: 'palacio_ler', arguments: { caminho: 'memoria/raven_diario.md' } });
        const bloqObj = JSON.parse(bloq?.content?.find((c) => c.type === 'text')?.text || '{}');
        check(`MCP ${base} bloqueia documento privado`, bloqObj.ok === false);
      } finally {
        await cli.close();
      }
    }
  } finally {
    if (srvTemp) await srvTemp.fechar();
  }

  // Verifica tambem o servidor MCP `sala` por stdio
  const arcadeDir = path.join(RAIZ, '04 - Estacao', 'arcade');
  const transSala = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(arcadeDir, 'mcp.mjs')],
    cwd: arcadeDir,
    stderr: 'pipe',
  });
  const cliSala = new Client({ name: 'e2e-sala', version: '0.1.0' });
  await cliSala.connect(transSala);
  try {
    const toolsSala = await cliSala.listTools();
    check('MCP stdio sala (04 - Estacao/arcade/mcp.mjs) responde tools/list', toolsSala.tools.length >= 9, `tools=${toolsSala.tools.length}`);
  } finally {
    await cliSala.close();
  }
}

try {
  await e2eMercurio();
  await e2eGaveta();
  await e2eMcp();
} catch (err) {
  falhou++;
  console.error(`\n💥 ERRO INESPERADO NO E2E: ${err.stack || err.message}`);
}

const total = passou + falhou;
console.log('\n─────────────────────────────────────────────────────────────');
console.log(`RESULTADO E2E ESTACAO: ${passou}/${total} checks passaram (${falhou} falhas)`);
console.log('─────────────────────────────────────────────────────────────');
process.exit(falhou === 0 ? 0 : 1);
