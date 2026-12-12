// =============================================================================
// 🩸 MALICE STUDIO · Local Bridge Middleware (REST API + /malice-assets Stream)
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import {
  ASSET_MIME_TYPES,
  BridgeHttpError,
  DEFAULT_MALICE_ROOT,
  assertWritablePath,
  getMaliceRoot,
  listFilesByExt,
  readJsonBody,
  resolveSafePath,
  sendJson,
  setCorsHeaders,
  writeFileAtomic
} from './bridgeFs.js';
import {
  DEFAULT_CAMPAIGN_TEMPLATE,
  SCHEMA_TYPES,
  resolveActorModelPath
} from './tresSchemas.js';
import { createTresFromTemplate, parseTres, patchTres } from './tresParser.js';

export {
  BridgeHttpError,
  DEFAULT_CAMPAIGN_TEMPLATE,
  DEFAULT_MALICE_ROOT,
  assertWritablePath,
  getMaliceRoot,
  resolveActorModelPath,
  resolveSafePath,
  writeFileAtomic
};

function buildActorEntry(root, kind, relPath, fileName, parsed) {
  const fields = parsed.fields || {};
  const modelPath = resolveActorModelPath(kind, fields);
  const modelAbs = path.join(root, modelPath);
  const modelUrl = `/malice-assets/${modelPath.replace(/^assets\//, '')}`;
  const id =
    kind === 'enemy'
      ? fields.enemy_id || path.basename(fileName, '.tres')
      : fields.npc_id || path.basename(fileName, '.tres');
  const name =
    kind === 'enemy'
      ? fields.enemy_name || id
      : fields.display_name || fields.speaker_name || id;

  return {
    kind,
    id,
    name,
    path: relPath,
    fileName,
    scriptClass: parsed.scriptClass,
    modelPath,
    modelUrl,
    modelExists: fs.existsSync(modelAbs),
    header: parsed.header,
    extResources: parsed.extResources,
    fields,
    fieldTypes: parsed.fieldTypes
  };
}

function handleGetStatus(root, res) {
  const accessible = fs.existsSync(root) && fs.statSync(root).isDirectory();
  const enemies = listFilesByExt(path.join(root, 'data', 'enemies'), '.tres');
  const npcs = listFilesByExt(path.join(root, 'data', 'npcs'), '.tres');
  const narratives = listFilesByExt(path.join(root, 'data', 'narrative'), '.json');
  const items = listFilesByExt(path.join(root, 'data', 'items'), '.tres');
  const campaigns = listFilesByExt(path.join(root, 'data', 'campaign'), '.json');
  const campaignFile = path.join(root, 'data', 'campaign', 'campaign_director.json');

  return sendJson(res, 200, {
    ok: accessible,
    accessible,
    maliceRoot: root,
    hasProjectGodot: accessible && fs.existsSync(path.join(root, 'project.godot')),
    campaignExists: fs.existsSync(campaignFile),
    counts: {
      enemies: enemies.length,
      npcs: npcs.length,
      narratives: narratives.length,
      items: items.length,
      campaigns: campaigns.length
    }
  });
}

function handleGetActors(root, res) {
  const enemies = listFilesByExt(path.join(root, 'data', 'enemies'), '.tres').map((fileName) => {
    const relPath = `data/enemies/${fileName}`;
    const raw = fs.readFileSync(path.join(root, relPath), 'utf8');
    return buildActorEntry(root, 'enemy', relPath, fileName, parseTres(raw));
  });

  const npcs = listFilesByExt(path.join(root, 'data', 'npcs'), '.tres').map((fileName) => {
    const relPath = `data/npcs/${fileName}`;
    const raw = fs.readFileSync(path.join(root, relPath), 'utf8');
    return buildActorEntry(root, 'npc', relPath, fileName, parseTres(raw));
  });

  return sendJson(res, 200, {
    actors: [...enemies, ...npcs],
    enemies,
    npcs
  });
}

function handleGetResource(root, urlObj, res) {
  const reqPath = urlObj.searchParams.get('path');
  const safe = resolveSafePath(root, reqPath);
  if (!safe.relPath.toLowerCase().endsWith('.tres')) {
    throw new BridgeHttpError(400, 'Resource path must end with .tres');
  }
  if (!fs.existsSync(safe.absPath)) {
    throw new BridgeHttpError(404, 'Resource file not found', { path: safe.relPath });
  }
  const raw = fs.readFileSync(safe.absPath, 'utf8');
  return sendJson(res, 200, { path: safe.relPath, ...parseTres(raw) });
}

async function handlePutResource(root, req, res) {
  const body = await readJsonBody(req);
  const safe = assertWritablePath(root, body.path);

  if (!safe.relPath.startsWith('data/enemies/') && !safe.relPath.startsWith('data/npcs/')) {
    throw new BridgeHttpError(403, 'Resource updates allowed only in data/enemies/ or data/npcs/');
  }
  if (!safe.relPath.toLowerCase().endsWith('.tres')) {
    throw new BridgeHttpError(400, 'Target file must have .tres extension');
  }
  if (!fs.existsSync(safe.absPath)) {
    throw new BridgeHttpError(404, 'Resource file not found', { path: safe.relPath });
  }
  if (!body.updates || typeof body.updates !== 'object' || Array.isArray(body.updates)) {
    throw new BridgeHttpError(400, 'Missing or invalid updates object');
  }

  const raw = fs.readFileSync(safe.absPath, 'utf8');
  const existingParsed = parseTres(raw);
  const classTypes = existingParsed.scriptClass ? (SCHEMA_TYPES[existingParsed.scriptClass] || {}) : {};
  const patched = patchTres(raw, body.updates, { ...classTypes, ...(body.schemaTypes || {}) });

  writeFileAtomic(safe.absPath, patched);
  return sendJson(res, 200, { ok: true, path: safe.relPath, ...parseTres(patched) });
}

async function handleCreateResource(root, req, res) {
  const body = await readJsonBody(req);
  const kindRaw = String(body.kind || '').toLowerCase();
  const kind =
    kindRaw === 'enemy' || kindRaw === 'enemydata'
      ? 'enemy'
      : kindRaw === 'npc' || kindRaw === 'desgarradodata'
        ? 'npc'
        : null;

  if (!kind) throw new BridgeHttpError(400, 'Invalid kind. Must be "enemy" or "npc"');

  const rawId = String(body.id || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  if (!rawId || !/^[a-z0-9][a-z0-9_]{0,63}$/.test(rawId)) {
    throw new BridgeHttpError(400, 'Invalid id. Use lowercase letters, numbers, and underscores.');
  }

  const displayName = String(body.displayName || rawId).trim();
  const folder = kind === 'enemy' ? 'data/enemies' : 'data/npcs';
  const safe = assertWritablePath(root, `${folder}/${rawId}.tres`);

  if (fs.existsSync(safe.absPath)) {
    throw new BridgeHttpError(409, 'Resource already exists', { path: safe.relPath });
  }

  const content = createTresFromTemplate({
    kind,
    id: rawId,
    displayName,
    archetype: body.archetype
  });

  writeFileAtomic(safe.absPath, content);
  const parsed = parseTres(content);
  const actor = buildActorEntry(root, kind, safe.relPath, `${rawId}.tres`, parsed);

  return sendJson(res, 201, { ok: true, actor, path: safe.relPath, ...parsed });
}

function handleGetItems(root, res) {
  const files = listFilesByExt(path.join(root, 'data', 'items'), '.tres');
  const items = files.map((fileName) => {
    const relPath = `data/items/${fileName}`;
    const parsed = parseTres(fs.readFileSync(path.join(root, relPath), 'utf8'));
    return {
      path: relPath,
      resPath: `res://${relPath}`,
      fileName,
      id: parsed.fields.id || path.basename(fileName, '.tres'),
      title: parsed.fields.title || fileName,
      description: parsed.fields.description || '',
      fields: parsed.fields
    };
  });
  return sendJson(res, 200, { items });
}

function handleGetNarratives(root, res) {
  const files = listFilesByExt(path.join(root, 'data', 'narrative'), '.json');
  const narratives = files.map((fileName) => {
    const relPath = `data/narrative/${fileName}`;
    let data = {};
    try {
      data = JSON.parse(fs.readFileSync(path.join(root, relPath), 'utf8'));
    } catch {
      data = {};
    }
    const flow = data.narrativeFlow || {};
    return {
      path: relPath,
      resPath: `res://${relPath}`,
      fileName,
      id: data.id || path.basename(fileName, '.json'),
      speakerName: data.speakerName || '',
      startNode: flow.startNode || '',
      nodeCount: flow.nodes ? Object.keys(flow.nodes).length : 0,
      entryPointCount: Array.isArray(flow.entryPoints) ? flow.entryPoints.length : 0
    };
  });
  return sendJson(res, 200, { narratives });
}

function handleGetNarrative(root, urlObj, res) {
  const reqPath = urlObj.searchParams.get('path');
  const safe = resolveSafePath(root, reqPath);
  if (!safe.relPath.startsWith('data/narrative/') || !safe.relPath.toLowerCase().endsWith('.json')) {
    throw new BridgeHttpError(403, 'Narrative reads restricted to data/narrative/*.json');
  }
  if (!fs.existsSync(safe.absPath)) {
    throw new BridgeHttpError(404, 'Narrative file not found', { path: safe.relPath });
  }
  const data = JSON.parse(fs.readFileSync(safe.absPath, 'utf8'));
  return sendJson(res, 200, { path: safe.relPath, data });
}

async function handlePutNarrative(root, req, res) {
  const body = await readJsonBody(req);
  const safe = assertWritablePath(root, body.path);
  if (!safe.relPath.startsWith('data/narrative/') || !safe.relPath.toLowerCase().endsWith('.json')) {
    throw new BridgeHttpError(403, 'Narrative writes restricted to data/narrative/*.json');
  }
  if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
    throw new BridgeHttpError(400, 'Missing or invalid narrative JSON data');
  }
  writeFileAtomic(safe.absPath, JSON.stringify(body.data, null, '\t') + '\n');
  return sendJson(res, 200, { ok: true, path: safe.relPath, data: body.data });
}

function handleGetCampaign(root, res) {
  const relPath = 'data/campaign/campaign_director.json';
  const safe = resolveSafePath(root, relPath);
  if (!fs.existsSync(safe.absPath)) {
    return sendJson(res, 200, {
      path: relPath,
      existsOnDisk: false,
      data: structuredClone(DEFAULT_CAMPAIGN_TEMPLATE)
    });
  }
  const data = JSON.parse(fs.readFileSync(safe.absPath, 'utf8'));
  return sendJson(res, 200, { path: relPath, existsOnDisk: true, data });
}

async function handlePutCampaign(root, req, res) {
  const body = await readJsonBody(req);
  const campaignData =
    body && typeof body.data === 'object' && body.data !== null && !Array.isArray(body.data)
      ? body.data
      : body;

  if (!campaignData || typeof campaignData !== 'object' || Array.isArray(campaignData)) {
    throw new BridgeHttpError(400, 'Missing or invalid campaign JSON payload');
  }

  const relPath = 'data/campaign/campaign_director.json';
  const safe = assertWritablePath(root, relPath);
  writeFileAtomic(safe.absPath, JSON.stringify(campaignData, null, 2) + '\n');
  return sendJson(res, 200, { ok: true, path: relPath, existsOnDisk: true, data: campaignData });
}

function handleAssetStream(root, pathname, method, res) {
  const encodedRel = pathname.slice('/malice-assets/'.length);
  let decodedRel;
  try {
    decodedRel = decodeURIComponent(encodedRel);
  } catch {
    throw new BridgeHttpError(400, 'Malformed asset URL encoding');
  }

  const assetsRoot = path.join(root, 'assets');
  const safe = resolveSafePath(assetsRoot, decodedRel);
  if (!fs.existsSync(safe.absPath) || !fs.statSync(safe.absPath).isFile()) {
    throw new BridgeHttpError(404, 'Asset not found', { path: `assets/${safe.relPath}` });
  }

  const ext = path.extname(safe.absPath).toLowerCase();
  const stat = fs.statSync(safe.absPath);
  setCorsHeaders(res);
  res.statusCode = 200;
  res.setHeader('Content-Type', ASSET_MIME_TYPES[ext] || 'application/octet-stream');
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Cache-Control', 'no-cache');

  if (method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(safe.absPath);
  stream.on('error', () => {
    if (!res.headersSent) sendJson(res, 500, { error: 'Failed to stream asset' });
    else res.end();
  });
  stream.pipe(res);
}

export function createMaliceBridgeMiddleware(options = {}) {
  return async function maliceBridgeMiddleware(req, res, next) {
    const rawUrl = req.url || '/';
    const qIdx = rawUrl.indexOf('?');
    const rawPathname = qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl;
    const urlObj = new URL(rawUrl, 'http://localhost');
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    const isApi = pathname.startsWith('/api/malice/');
    const isAsset = rawPathname.startsWith('/malice-assets/') || pathname.startsWith('/malice-assets/');
    if (!isApi && !isAsset) return next();

    if (method === 'OPTIONS') {
      setCorsHeaders(res);
      res.statusCode = 204;
      res.end();
      return;
    }

    const root = getMaliceRoot(options.maliceRoot);

    try {
      if (isAsset) {
        if (method !== 'GET' && method !== 'HEAD') {
          throw new BridgeHttpError(405, 'Method not allowed on /malice-assets');
        }
        return handleAssetStream(root, rawPathname, method, res);
      }

      if (pathname === '/api/malice/status' && method === 'GET') return handleGetStatus(root, res);
      if (pathname === '/api/malice/actors' && method === 'GET') return handleGetActors(root, res);
      if (pathname === '/api/malice/resource' && method === 'GET') return handleGetResource(root, urlObj, res);
      if (pathname === '/api/malice/resource' && method === 'PUT') return await handlePutResource(root, req, res);
      if (pathname === '/api/malice/resource/create' && method === 'POST') return await handleCreateResource(root, req, res);
      if (pathname === '/api/malice/items' && method === 'GET') return handleGetItems(root, res);
      if (pathname === '/api/malice/narratives' && method === 'GET') return handleGetNarratives(root, res);
      if (pathname === '/api/malice/narrative' && method === 'GET') return handleGetNarrative(root, urlObj, res);
      if (pathname === '/api/malice/narrative' && method === 'PUT') return await handlePutNarrative(root, req, res);
      if (pathname === '/api/malice/campaign' && method === 'GET') return handleGetCampaign(root, res);
      if (pathname === '/api/malice/campaign' && method === 'PUT') return await handlePutCampaign(root, req, res);

      throw new BridgeHttpError(404, `Unknown Malice Bridge route: ${method} ${pathname}`);
    } catch (err) {
      if (err instanceof BridgeHttpError) {
        return sendJson(res, err.status, {
          error: err.message,
          ...(err.details ? { details: err.details } : {})
        });
      }
      return sendJson(res, 500, { error: err?.message || 'Internal bridge error' });
    }
  };
}

export function maliceBridgePlugin(options = {}) {
  const middleware = createMaliceBridgeMiddleware(options);
  return {
    name: 'malice-bridge',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    }
  };
}
