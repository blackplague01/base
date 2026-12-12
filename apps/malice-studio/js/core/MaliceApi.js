// =============================================================================
// 🩸 MALICE STUDIO · MaliceApi (REST Client for Local Malice Bridge)
// Clean fetch wrappers for every /api/malice/* and /malice-assets/* endpoint.
// =============================================================================

export class MaliceApiError extends Error {
  constructor(message, status, payload = null) {
    super(message);
    this.name = 'MaliceApiError';
    this.status = status;
    this.payload = payload;
  }
}

async function requestJson(url, options = {}) {
  const fetchOptions = {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  };

  if (options.body !== undefined) {
    fetchOptions.body = JSON.stringify(options.body);
  }
  if (options.signal) {
    fetchOptions.signal = options.signal;
  }

  const response = await fetch(url, fetchOptions);
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && payload.error) ||
      `HTTP ${response.status} on ${fetchOptions.method} ${url}`;
    throw new MaliceApiError(message, response.status, payload);
  }

  return payload;
}

export const MaliceApi = {
  getStatus(signal) {
    return requestJson('/api/malice/status', { signal });
  },

  getActors(signal) {
    return requestJson('/api/malice/actors', { signal });
  },

  getResource(relPath, signal) {
    const qs = new URLSearchParams({ path: relPath }).toString();
    return requestJson(`/api/malice/resource?${qs}`, { signal });
  },

  updateResource(relPath, updates, schemaTypes = undefined, signal = undefined) {
    const body = { path: relPath, updates };
    if (schemaTypes) body.schemaTypes = schemaTypes;
    return requestJson('/api/malice/resource', {
      method: 'PUT',
      body,
      signal
    });
  },

  createResource({ kind, id, displayName, archetype }, signal) {
    return requestJson('/api/malice/resource/create', {
      method: 'POST',
      body: { kind, id, displayName, archetype },
      signal
    });
  },

  getItems(signal) {
    return requestJson('/api/malice/items', { signal });
  },

  getNarratives(signal) {
    return requestJson('/api/malice/narratives', { signal });
  },

  getNarrative(relPath, signal) {
    const qs = new URLSearchParams({ path: relPath }).toString();
    return requestJson(`/api/malice/narrative?${qs}`, { signal });
  },

  saveNarrative(relPath, data, signal) {
    return requestJson('/api/malice/narrative', {
      method: 'PUT',
      body: { path: relPath, data },
      signal
    });
  },

  getCampaign(signal) {
    return requestJson('/api/malice/campaign', { signal });
  },

  saveCampaign(data, signal) {
    return requestJson('/api/malice/campaign', {
      method: 'PUT',
      body: { data },
      signal
    });
  },

  getAssetUrl(assetRelPath) {
    const cleaned = String(assetRelPath || '')
      .replace(/^res:\/\//i, '')
      .replace(/^\/+/, '')
      .replace(/^assets\//i, '');
    const encoded = cleaned
      .split('/')
      .filter(Boolean)
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    return `/malice-assets/${encoded}`;
  }
};

export default MaliceApi;
