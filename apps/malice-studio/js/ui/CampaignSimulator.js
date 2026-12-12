// =============================================================================
// 🩸 MALICE STUDIO · CampaignSimulator (Pure Deterministic Incursion Engine)
// Evaluates Campaign Director events + Campo Paramétrico vector (Browser & Node).
// =============================================================================

export const HERD_BEHAVIORS = Object.freeze(['SHELTER_HIDE', 'WATCH_DOOR', 'SCAVENGE', 'TRANCE_JACOBS_LADDER']);
export const ATMOSPHERE_PRESETS = Object.freeze(['sodio_denso', 'cinza_exaustao', 'febre_carmesim', 'nevoa_abissal']);

export const PARAMETRIC_AXES = Object.freeze([
  { key: 'paranoia', label: 'Paranoia', min: 0, max: 1, step: 0.01, defaultValue: 0.35, integer: false },
  { key: 'escassez', label: 'Escassez', min: 0, max: 1, step: 0.01, defaultValue: 0.5, integer: false },
  { key: 'estranheza', label: 'Estranheza', min: 0, max: 1, step: 0.01, defaultValue: 0.25, integer: false },
  { key: 'pressao_acustica', label: 'Pressão Acústica', min: 0, max: 1, step: 0.01, defaultValue: 0.4, integer: false },
  { key: 'profundidade_poco', label: 'Profundidade do Poço', min: 0, max: 12, step: 1, defaultValue: 1, integer: true }
]);

export const DEFAULT_SECTORS = Object.freeze([
  { id: 'local_00_refugio', nome: 'Local 00 — Refúgio', scene: 'res://scenes/interiores/casa_refugio_interior.tscn' },
  { id: 'setor_01_cidade', nome: 'Setor 01 — Cidade Urbana', scene: 'res://scenes/setores/setor_01_cidade.tscn' },
  { id: 'setor_02_distrito', nome: 'Setor 02 — Distrito', scene: 'res://scenes/setores/setor_02_distrito.tscn' }
]);

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const numOr = (v, fb) => (Number.isFinite(Number(v)) ? Number(v) : fb);

function fnv1a32(text) {
  let hash = 0x811c9dc5;
  const str = String(text);
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createMulberry32(seedInt) {
  let state = seedInt >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeParametricField(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const result = {};
  for (const axis of PARAMETRIC_AXES) {
    const raw = Number(src[axis.key]);
    const safe = Number.isFinite(raw) ? clamp(raw, axis.min, axis.max) : axis.defaultValue;
    result[axis.key] = axis.integer ? Math.round(safe) : Number(safe.toFixed(3));
  }
  return result;
}

export function deriveHerdBehavior(parametricField) {
  const f = normalizeParametricField(parametricField);
  if (f.estranheza >= 0.7 || (f.profundidade_poco >= 7 && f.estranheza >= 0.48)) return 'TRANCE_JACOBS_LADDER';
  if (f.paranoia >= 0.68 || f.pressao_acustica >= 0.74) return 'SHELTER_HIDE';
  if (f.escassez >= 0.58 && f.paranoia < 0.62) return 'SCAVENGE';
  return 'WATCH_DOOR';
}

export function deriveAtmospherePreset(parametricField) {
  const f = normalizeParametricField(parametricField);
  if (f.profundidade_poco >= 6 || f.estranheza >= 0.66) return 'nevoa_abissal';
  if (f.paranoia >= 0.66 || f.pressao_acustica >= 0.72) return 'febre_carmesim';
  if (f.escassez >= 0.64 && f.paranoia < 0.66) return 'cinza_exaustao';
  return 'sodio_denso';
}

function computeEffectiveWeight(event, f, herdBehavior, atmospherePreset) {
  const base = Math.max(0.01, numOr(event?.weight, 1.0));
  const fieldFactor = (
    5 + f.paranoia * 0.45 + f.escassez * 0.25 +
    f.estranheza * (event?.ephemeral ? 0.65 : 0.25) +
    f.pressao_acustica * 0.3 + (f.profundidade_poco / 12) * 0.4
  ) / 5;
  const resonance = 1 +
    (event?.effects?.herdBehavior === herdBehavior ? 0.2 : 0) +
    (event?.effects?.atmospherePreset === atmospherePreset ? 0.15 : 0);
  return Number((base * fieldFactor * resonance).toFixed(3));
}

function checkEventEligibility(event, sectorId, activeFlagSet, f) {
  const reasons = [];
  const c = event?.conditions && typeof event.conditions === 'object' ? event.conditions : {};
  if (event?.sector && event.sector !== '*' && sectorId && event.sector !== sectorId) {
    reasons.push(`Setor incompatível (esperado: ${event.sector})`);
  }
  const missing = (Array.isArray(c.requiresFlags) ? c.requiresFlags : []).filter((fl) => fl && !activeFlagSet.has(fl));
  if (missing.length > 0) reasons.push(`Flags ausentes: ${missing.join(', ')}`);

  const blocking = (Array.isArray(c.forbidsFlags) ? c.forbidsFlags : []).filter((fl) => fl && activeFlagSet.has(fl));
  if (blocking.length > 0) reasons.push(`Flags proibidas ativas: ${blocking.join(', ')}`);

  const minP = numOr(c.minParanoia, 0);
  const maxP = numOr(c.maxParanoia, 1);
  if (f.paranoia < minP) reasons.push(`Paranoia insuficiente (${f.paranoia.toFixed(2)} < ${minP.toFixed(2)})`);
  if (f.paranoia > maxP) reasons.push(`Paranoia excedida (${f.paranoia.toFixed(2)} > ${maxP.toFixed(2)})`);

  const minE = numOr(c.minEstranheza, 0);
  if (f.estranheza < minE) reasons.push(`Estranheza insuficiente (${f.estranheza.toFixed(2)} < ${minE.toFixed(2)})`);

  const minD = numOr(c.minProfundidade, 0);
  if (f.profundidade_poco < minD) reasons.push(`Profundidade insuficiente (${f.profundidade_poco} < ${minD})`);
  return reasons;
}

function selectWeightedEvents(eligibleEvents, rng, f) {
  if (eligibleEvents.length === 0) return [];
  const tension = (f.paranoia + f.estranheza + f.pressao_acustica) / 3;
  const maxSlots = Math.min(eligibleEvents.length, tension >= 0.65 || f.profundidade_poco >= 6 ? 3 : 2);
  const pool = [...eligibleEvents];
  const selected = [];

  for (let slot = 0; slot < maxSlots && pool.length > 0; slot += 1) {
    const totalWeight = pool.reduce((sum, item) => sum + item.effectiveWeight, 0);
    if (totalWeight <= 0) break;
    if (slot > 0 && rng() > clamp(0.45 + tension * 0.45, 0.25, 0.92)) break;

    let roll = rng() * totalWeight;
    let picked = pool.length - 1;
    for (let i = 0; i < pool.length; i += 1) {
      roll -= pool[i].effectiveWeight;
      if (roll <= 0) { picked = i; break; }
    }
    selected.push(pool.splice(picked, 1)[0]);
  }
  return selected;
}

export function computeEphemeralDigest({ sectorId, seed, parametricField, activeFlags, selectedIds, herdBehavior, atmospherePreset }) {
  const flagsStr = Array.from(activeFlags).sort().join(',');
  const vecStr = PARAMETRIC_AXES.map((a) => `${a.key}=${parametricField[a.key]}`).join('|');
  const partA = fnv1a32(`${sectorId}::${seed}::${vecStr}::${flagsStr}`).toString(16).padStart(8, '0');
  const partB = fnv1a32(`${herdBehavior}::${atmospherePreset}::${selectedIds.join(',')}`).toString(16).padStart(8, '0');
  return `zos:${partA}:${partB}`;
}

export function evaluateCampaignIncursion({ campaign = {}, activeFlags = [], sectorId, parametricField, seed = 'incursion-0' } = {}) {
  const field = normalizeParametricField(parametricField ?? campaign?.parametricField);
  const resolvedSector = sectorId || campaign?.sectors?.[0]?.id || 'setor_01_cidade';
  const activeFlagSet = activeFlags instanceof Set ? activeFlags : new Set(Array.isArray(activeFlags) ? activeFlags : []);
  const events = Array.isArray(campaign?.events) ? campaign.events : [];

  const herdBehavior = deriveHerdBehavior(field);
  const atmospherePreset = deriveAtmospherePreset(field);
  const eligibleEvents = [];
  const blockedReasons = [];

  for (const event of events) {
    const reasons = checkEventEligibility(event, resolvedSector, activeFlagSet, field);
    if (reasons.length > 0) {
      blockedReasons.push({
        eventId: event?.id || 'evt_sem_id',
        titulo: event?.titulo || event?.id || 'Evento sem título',
        reasons,
        reason: reasons.join(' · ')
      });
    } else {
      eligibleEvents.push({ ...event, effectiveWeight: computeEffectiveWeight(event, field, herdBehavior, atmospherePreset) });
    }
  }

  eligibleEvents.sort((a, b) => b.effectiveWeight - a.effectiveWeight || String(a.id).localeCompare(String(b.id)));
  const seedKey = `${resolvedSector}|${seed}|${PARAMETRIC_AXES.map((a) => field[a.key]).join(',')}|${Array.from(activeFlagSet).sort().join(',')}`;
  const selectedEvents = selectWeightedEvents(eligibleEvents, createMulberry32(fnv1a32(seedKey)), field);
  const ephemeralDigest = computeEphemeralDigest({
    sectorId: resolvedSector, seed: String(seed), parametricField: field, activeFlags: activeFlagSet,
    selectedIds: selectedEvents.map((e) => e.id), herdBehavior, atmospherePreset
  });

  return {
    sectorId: resolvedSector, seed: String(seed), parametricField: field,
    eligibleEvents, selectedEvents, blockedReasons, herdBehavior, atmospherePreset, ephemeralDigest
  };
}

export function createBlankCampaignEvent(sectorId = 'setor_01_cidade', existingEvents = []) {
  const used = new Set((existingEvents || []).map((e) => e?.id));
  let idx = (existingEvents?.length || 0) + 1;
  while (used.has(`evt_incursao_${String(idx).padStart(2, '0')}`)) idx += 1;
  return {
    id: `evt_incursao_${String(idx).padStart(2, '0')}`,
    titulo: `Novo Evento ${idx}`,
    sector: sectorId,
    weight: 1.0,
    ephemeral: true,
    conditions: { requiresFlags: [], forbidsFlags: [], minParanoia: 0.0, maxParanoia: 1.0, minEstranheza: 0.0, minProfundidade: 0 },
    actors: [],
    effects: { herdBehavior: 'WATCH_DOOR', atmospherePreset: 'sodio_denso', grantFlagOnComplete: '' }
  };
}

export function normalizeCampaignData(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const sectors = Array.isArray(src.sectors) && src.sectors.length > 0
    ? src.sectors.map((s) => ({ ...s }))
    : DEFAULT_SECTORS.map((s) => ({ ...s }));
  const storyFlagsCatalog = Array.isArray(src.storyFlagsCatalog)
    ? Array.from(new Set(src.storyFlagsCatalog.filter((f) => typeof f === 'string' && f.trim())))
    : [];
  const events = Array.isArray(src.events)
    ? src.events.map((e) => ({
      id: String(e?.id || 'evt_sem_id'),
      titulo: String(e?.titulo || e?.id || 'Evento'),
      sector: String(e?.sector || sectors[0].id),
      weight: numOr(e?.weight, 1.0),
      ephemeral: e?.ephemeral !== false,
      conditions: {
        requiresFlags: Array.isArray(e?.conditions?.requiresFlags) ? [...e.conditions.requiresFlags] : [],
        forbidsFlags: Array.isArray(e?.conditions?.forbidsFlags) ? [...e.conditions.forbidsFlags] : [],
        minParanoia: numOr(e?.conditions?.minParanoia, 0.0),
        maxParanoia: numOr(e?.conditions?.maxParanoia, 1.0),
        minEstranheza: numOr(e?.conditions?.minEstranheza, 0.0),
        minProfundidade: numOr(e?.conditions?.minProfundidade, 0)
      },
      actors: Array.isArray(e?.actors) ? [...e.actors] : [],
      effects: {
        herdBehavior: String(e?.effects?.herdBehavior || ''),
        atmospherePreset: String(e?.effects?.atmospherePreset || ''),
        grantFlagOnComplete: String(e?.effects?.grantFlagOnComplete || '')
      }
    }))
    : [];
  return {
    schemaVersion: String(src.schemaVersion || '1.0.0'),
    project: String(src.project || 'malice'),
    storyFlagsCatalog,
    parametricField: normalizeParametricField(src.parametricField),
    sectors,
    events
  };
}
