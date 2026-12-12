// =============================================================================
// 🩸 MALICE STUDIO · Bridge FS Security, Atomic Writes & HTTP Utilities
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_MALICE_ROOT = 'C:\\Users\\marcu\\Documents\\malice';

export const WRITABLE_PREFIXES = [
  'data/enemies/',
  'data/npcs/',
  'data/narrative/',
  'data/campaign/'
];

export const ASSET_MIME_TYPES = {
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.fbx': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg'
};

export class BridgeHttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'BridgeHttpError';
    this.status = status;
    this.details = details;
  }
}

export function getMaliceRoot(overrideRoot) {
  return path.resolve(overrideRoot || process.env.MALICE_PROJECT_DIR || DEFAULT_MALICE_ROOT);
}

export function resolveSafePath(root, relPath) {
  if (typeof relPath !== 'string' || relPath.trim() === '') {
    throw new BridgeHttpError(400, 'Missing or invalid relative path');
  }
  if (relPath.includes('\0')) {
    throw new BridgeHttpError(403, 'Null byte rejected in path');
  }

  const normalizedInput = relPath.replace(/\\/g, '/').trim();
  if (
    normalizedInput.startsWith('/') ||
    /^[a-zA-Z]:/.test(normalizedInput) ||
    normalizedInput.startsWith('//')
  ) {
    throw new BridgeHttpError(403, 'Absolute paths are forbidden');
  }

  const base = path.resolve(root);
  const resolved = path.resolve(base, normalizedInput);
  const rel = path.relative(base, resolved);

  const baseWithSep = base.endsWith(path.sep) ? base : base + path.sep;
  const isInside =
    rel !== '' &&
    !rel.startsWith('..') &&
    !path.isAbsolute(rel) &&
    resolved.toLowerCase().startsWith(baseWithSep.toLowerCase());

  if (!isInside) {
    throw new BridgeHttpError(403, 'Path traversal blocked', { path: relPath });
  }

  return {
    absPath: resolved,
    relPath: rel.split(path.sep).join('/')
  };
}

export function assertWritablePath(root, relPath) {
  const safe = resolveSafePath(root, relPath);
  const allowed = WRITABLE_PREFIXES.some((prefix) => safe.relPath.startsWith(prefix));
  if (!allowed) {
    throw new BridgeHttpError(
      403,
      'Write restricted strictly to data/enemies/, data/npcs/, data/narrative/, data/campaign/',
      { path: safe.relPath }
    );
  }
  return safe;
}

export function writeFileAtomic(absPath, content) {
  const dir = path.dirname(absPath);
  fs.mkdirSync(dir, { recursive: true });
  const suffix = `${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  const tmpPath = `${absPath}.${suffix}`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, absPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }
}

export function listFilesByExt(dirPath, ext) {
  if (!fs.existsSync(dirPath)) return [];
  try {
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(ext))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

export function readJsonBody(req, maxBytes = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new BridgeHttpError(413, 'Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new BridgeHttpError(400, 'Invalid JSON payload'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

export function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function sendJson(res, status, payload) {
  setCorsHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload, null, 2));
}
