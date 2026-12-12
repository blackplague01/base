// =============================================================================
// 🩸 MALICE STUDIO · Godot 4 .tres Parser, Surgical Patcher & Template Builder
// Zero-dependency ESM module shared by the Node bridge and QA tests.
// =============================================================================

import {
  SCHEMA_TYPES,
  ENEMY_ARCHETYPE_PRESETS,
  NPC_ARCHETYPE_PRESETS
} from './tresSchemas.js';

export { SCHEMA_TYPES };

function unescapeGodotString(inner) {
  try {
    return JSON.parse(`"${inner}"`);
  } catch {
    return inner
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\r/g, '\r')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
}

function parseBracketAttributes(line) {
  const attrs = {};
  const regex = /(\w+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^\s\]]+))/g;
  let match;
  while ((match = regex.exec(line)) !== null) {
    const key = match[1];
    if (match[2] !== undefined) {
      attrs[key] = unescapeGodotString(match[2]);
    } else {
      const raw = match[3];
      attrs[key] = /^-?\d+$/.test(raw) ? parseInt(raw, 10) : raw;
    }
  }
  return attrs;
}

function splitTopLevelItems(content) {
  const items = [];
  let current = '';
  let inString = false;
  let escaped = false;
  let depth = 0;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (inString) {
      current += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      current += ch;
    } else if (ch === '[' || ch === '{' || ch === '(') {
      depth++;
      current += ch;
    } else if (ch === ']' || ch === '}' || ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === ',' && depth === 0) {
      if (current.trim().length > 0) items.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) items.push(current.trim());
  return items;
}

function computeNestingDelta(text) {
  let inString = false;
  let escaped = false;
  let delta = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '[' || ch === '{' || ch === '(') delta++;
    else if (ch === ']' || ch === '}' || ch === ')') delta--;
  }
  return delta;
}

export function parseGodotValue(rawValue) {
  const s = rawValue.trim();

  if (s === 'true') return { value: true, type: 'bool' };
  if (s === 'false') return { value: false, type: 'bool' };
  if (s === 'null') return { value: null, type: 'null' };

  if (s.startsWith('&"') && s.endsWith('"') && s.length >= 3) {
    return { value: unescapeGodotString(s.slice(2, -1)), type: 'StringName' };
  }
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    return { value: unescapeGodotString(s.slice(1, -1)), type: 'String' };
  }

  const extMatch = /^ExtResource\(\s*"((?:[^"\\]|\\.)*)"\s*\)$/.exec(s);
  if (extMatch) {
    return { value: s, type: 'ExtResource', extId: unescapeGodotString(extMatch[1]) };
  }

  const typedArrMatch = /^Array\[([^\]]+)\]\(\s*\[([\s\S]*)\]\s*\)$/.exec(s);
  if (typedArrMatch) {
    const innerItems = splitTopLevelItems(typedArrMatch[2]).map((item) => parseGodotValue(item).value);
    return { value: innerItems, type: `Array[${typedArrMatch[1].trim()}]` };
  }

  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return { value: [], type: 'Array[String]' };
    const parsedItems = splitTopLevelItems(inner).map((item) => parseGodotValue(item));
    const allStrings = parsedItems.every((p) => p.type === 'String' || p.type === 'StringName');
    return {
      value: parsedItems.map((p) => p.value),
      type: allStrings ? 'Array[String]' : 'Array'
    };
  }

  if (s.startsWith('{') && s.endsWith('}')) {
    try {
      return { value: JSON.parse(s), type: 'Dictionary' };
    } catch {
      return { value: s, type: 'Dictionary' };
    }
  }

  if (/^-?\d+$/.test(s)) return { value: parseInt(s, 10), type: 'int' };
  if (/^-?\d+\.\d+(?:[eE][+-]?\d+)?$/.test(s)) return { value: parseFloat(s), type: 'float' };
  return { value: s, type: 'Raw' };
}

export function formatGodotValue(value, typeHint, existingRawValue) {
  let effectiveType = typeHint;

  if (!effectiveType && existingRawValue !== undefined) {
    const parsedExisting = parseGodotValue(existingRawValue);
    if (parsedExisting.type && parsedExisting.type !== 'null' && parsedExisting.type !== 'Raw') {
      effectiveType = parsedExisting.type;
    }
  }

  if (!effectiveType) {
    if (typeof value === 'boolean') effectiveType = 'bool';
    else if (Array.isArray(value)) effectiveType = 'Array[String]';
    else if (typeof value === 'number') effectiveType = Number.isInteger(value) ? 'int' : 'float';
    else if (value === null || value === undefined) effectiveType = 'null';
    else if (typeof value === 'object' && value.$extResource) effectiveType = 'ExtResource';
    else if (typeof value === 'string' && /^ExtResource\(.+\)$/.test(value.trim())) effectiveType = 'ExtResource';
    else effectiveType = 'String';
  }

  switch (effectiveType) {
    case 'StringName':
      return `&${JSON.stringify(String(value ?? ''))}`;
    case 'String':
      return JSON.stringify(String(value ?? ''));
    case 'int': {
      const n = Number(value);
      if (!Number.isFinite(n)) throw new Error(`Invalid int value: ${value}`);
      return String(Math.trunc(n));
    }
    case 'float': {
      const n = Number(value);
      if (!Number.isFinite(n)) throw new Error(`Invalid float value: ${value}`);
      if (Object.is(n, -0)) return '0.0';
      return Number.isInteger(n) ? `${n}.0` : String(n);
    }
    case 'bool':
      return value ? 'true' : 'false';
    case 'Array[String]':
    case 'Array': {
      const arr = Array.isArray(value) ? value : [];
      if (arr.length === 0) return '[]';
      const formattedItems = arr.map((item) =>
        effectiveType === 'Array[String]' || typeof item === 'string'
          ? JSON.stringify(String(item))
          : formatGodotValue(item)
      );
      return `[${formattedItems.join(', ')}]`;
    }
    case 'ExtResource': {
      if (value === null || value === undefined || value === '') return 'null';
      if (typeof value === 'object' && value.$extResource) {
        return `ExtResource(${JSON.stringify(String(value.$extResource))})`;
      }
      const trimmed = String(value).trim();
      return /^ExtResource\(.+\)$/.test(trimmed) ? trimmed : `ExtResource(${JSON.stringify(trimmed)})`;
    }
    case 'null':
      return 'null';
    default:
      return String(value);
  }
}

function scanResourceSection(lines) {
  let resourceHeaderIdx = -1;
  let resourceEndIdx = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (resourceHeaderIdx === -1) {
      if (trimmed === '[resource]') resourceHeaderIdx = i;
    } else if (/^\[(?!resource\])[^\]]+\]$/.test(trimmed)) {
      resourceEndIdx = i;
      break;
    }
  }

  const entries = [];
  if (resourceHeaderIdx === -1) return { resourceHeaderIdx, resourceEndIdx, entries };

  let i = resourceHeaderIdx + 1;
  while (i < resourceEndIdx) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) {
      i++;
      continue;
    }
    const eqMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!eqMatch) {
      i++;
      continue;
    }
    const key = eqMatch[1];
    let rawValue = eqMatch[2];
    const startLine = i;
    let endLine = i;
    let depth = computeNestingDelta(rawValue);
    while (depth > 0 && endLine + 1 < resourceEndIdx) {
      endLine++;
      rawValue += '\n' + lines[endLine];
      depth += computeNestingDelta(lines[endLine]);
    }
    entries.push({ key, rawValue: rawValue.trim(), startLine, endLine });
    i = endLine + 1;
  }

  return { resourceHeaderIdx, resourceEndIdx, entries };
}

export function parseTres(rawText) {
  const text = String(rawText ?? '');
  const lines = text.split(/\r?\n/);

  let header = { raw: '', type: null, script_class: null, load_steps: null, format: null, uid: null };
  const extResources = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('[gd_resource')) {
      const attrs = parseBracketAttributes(trimmed);
      header = {
        raw: lines[i],
        type: attrs.type ?? null,
        script_class: attrs.script_class ?? null,
        load_steps: attrs.load_steps ?? null,
        format: attrs.format ?? null,
        uid: attrs.uid ?? null,
        attributes: attrs
      };
    } else if (trimmed.startsWith('[ext_resource')) {
      const attrs = parseBracketAttributes(trimmed);
      extResources.push({
        raw: lines[i],
        type: attrs.type ?? null,
        uid: attrs.uid ?? null,
        path: attrs.path ?? null,
        id: attrs.id ?? null
      });
    } else if (trimmed === '[resource]') {
      break;
    }
  }

  const { entries } = scanResourceSection(lines);
  const fields = {};
  const fieldTypes = {};
  for (const entry of entries) {
    const parsed = parseGodotValue(entry.rawValue);
    fields[entry.key] = parsed.value;
    fieldTypes[entry.key] = parsed.type;
  }

  return {
    raw: text,
    header,
    extResources,
    fields,
    fieldTypes,
    scriptClass: header.script_class || null
  };
}

function ensureExtResourceForPath(lines, extResources, resPath) {
  const existing = extResources.find((ext) => ext.path === resPath);
  if (existing && existing.id) return existing.id;

  const usedIds = new Set(extResources.map((e) => e.id).filter(Boolean));
  let idx = extResources.length + 1;
  let newId = `${idx}_res`;
  while (usedIds.has(newId)) {
    idx++;
    newId = `${idx}_res`;
  }

  const newLine = `[ext_resource type="Resource" path=${JSON.stringify(resPath)} id=${JSON.stringify(newId)}]`;
  let insertAt = -1;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('[ext_resource')) insertAt = i + 1;
    else if (trimmed === '[resource]') break;
  }
  if (insertAt === -1) {
    const gdIdx = lines.findIndex((l) => l.trim().startsWith('[gd_resource'));
    insertAt = gdIdx >= 0 ? gdIdx + 1 : 0;
  }

  lines.splice(insertAt, 0, newLine);
  extResources.push({ raw: newLine, type: 'Resource', uid: null, path: resPath, id: newId });

  const gdIdx = lines.findIndex((l) => l.trim().startsWith('[gd_resource'));
  if (gdIdx >= 0 && /\bload_steps=\d+/.test(lines[gdIdx])) {
    lines[gdIdx] = lines[gdIdx].replace(/\bload_steps=\d+/, `load_steps=${extResources.length + 1}`);
  }
  return newId;
}

export function patchTres(rawText, updates = {}, schemaTypes = {}) {
  const text = String(rawText ?? '');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);

  const parsed = parseTres(text);
  const classSchema = parsed.scriptClass ? (SCHEMA_TYPES[parsed.scriptClass] || {}) : {};
  const mergedTypes = { ...classSchema, ...schemaTypes };
  const extResources = parsed.extResources.map((e) => ({ ...e }));

  const resolvedUpdates = {};
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) continue;
    if (mergedTypes[key] === 'ExtResource' && typeof value === 'string' && value.startsWith('res://')) {
      const extId = ensureExtResourceForPath(lines, extResources, value);
      resolvedUpdates[key] = `ExtResource(${JSON.stringify(extId)})`;
    } else {
      resolvedUpdates[key] = value;
    }
  }

  const { resourceHeaderIdx, resourceEndIdx, entries } = scanResourceSection(lines);
  if (resourceHeaderIdx === -1) throw new Error('Invalid .tres file: missing [resource] section');

  const entryByKey = new Map(entries.map((entry) => [entry.key, entry]));
  const replacements = [];
  const additions = [];

  for (const [key, value] of Object.entries(resolvedUpdates)) {
    const existing = entryByKey.get(key);
    const formatted = formatGodotValue(value, mergedTypes[key], existing?.rawValue);
    const lineText = `${key} = ${formatted}`;
    if (existing) replacements.push({ startLine: existing.startLine, endLine: existing.endLine, lineText });
    else additions.push(lineText);
  }

  replacements.sort((a, b) => b.startLine - a.startLine);
  let lineDelta = 0;
  for (const rep of replacements) {
    const span = rep.endLine - rep.startLine + 1;
    lines.splice(rep.startLine, span, rep.lineText);
    lineDelta += 1 - span;
  }

  if (additions.length > 0) {
    let insertIdx = resourceEndIdx + lineDelta;
    while (insertIdx > resourceHeaderIdx + 1 && lines[insertIdx - 1].trim() === '') insertIdx--;
    lines.splice(insertIdx, 0, ...additions);
  }

  return lines.join(eol);
}

export function createTresFromTemplate({ kind, id, displayName, archetype }) {
  const normalizedKind = String(kind || '').toLowerCase();
  const cleanId = String(id || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  if (!cleanId) throw new Error('A valid non-empty id is required');
  const cleanName = String(displayName || cleanId).trim();

  if (normalizedKind === 'enemy' || normalizedKind === 'enemydata') {
    const archNum = Number.isInteger(Number(archetype)) ? Number(archetype) : 0;
    const p = ENEMY_ARCHETYPE_PRESETS[archNum] || ENEMY_ARCHETYPE_PRESETS[0];
    return [
      '[gd_resource type="Resource" script_class="EnemyData" load_steps=2 format=3]',
      '',
      '[ext_resource type="Script" path="res://scripts/resources/enemy_data.gd" id="1_data"]',
      '',
      '[resource]',
      'script = ExtResource("1_data")',
      `enemy_id = ${formatGodotValue(cleanId, 'StringName')}`,
      `enemy_name = ${formatGodotValue(cleanName, 'String')}`,
      `archetype = ${formatGodotValue(archNum, 'int')}`,
      `variant = ${formatGodotValue(0, 'int')}`,
      `weight_kg = ${formatGodotValue(p.weight_kg, 'float')}`,
      `max_hp = ${formatGodotValue(p.max_hp, 'float')}`,
      `speed = ${formatGodotValue(p.speed, 'float')}`,
      `attack_damage = ${formatGodotValue(p.attack_damage, 'float')}`,
      `attack_range = ${formatGodotValue(p.attack_range, 'float')}`,
      `attack_cooldown = ${formatGodotValue(p.attack_cooldown, 'float')}`,
      `sombrio_bpm_threshold = ${formatGodotValue(p.sombrio_bpm_threshold, 'float')}`,
      `stealth_detection_radius = ${formatGodotValue(p.stealth_detection_radius, 'float')}`,
      `hearing_sensitivity = ${formatGodotValue(p.hearing_sensitivity, 'float')}`,
      `flashlight_detection_range = ${formatGodotValue(p.flashlight_detection_range, 'float')}`,
      `taquicardia_hearing_radius = ${formatGodotValue(p.taquicardia_hearing_radius, 'float')}`,
      `allowed_animations = ${formatGodotValue(p.allowed_animations, 'Array[String]')}`
    ].join('\n') + '\n';
  }

  if (normalizedKind === 'npc' || normalizedKind === 'desgarradodata') {
    const num = Number(archetype);
    const archNum = Number.isInteger(num) && num >= 1 && num <= 4 ? num : 1;
    const p = NPC_ARCHETYPE_PRESETS[archNum] || NPC_ARCHETYPE_PRESETS[1];
    return [
      '[gd_resource type="Resource" script_class="DesgarradoData" load_steps=2 format=3]',
      '',
      '[ext_resource type="Script" path="res://scripts/resources/desgarrado_data.gd" id="1_data"]',
      '',
      '[resource]',
      'script = ExtResource("1_data")',
      `npc_id = ${formatGodotValue(cleanId, 'StringName')}`,
      `display_name = ${formatGodotValue(cleanName, 'String')}`,
      `visual_archetype = ${formatGodotValue(archNum, 'int')}`,
      `max_hp = ${formatGodotValue(p.max_hp, 'float')}`,
      `walk_speed = ${formatGodotValue(p.walk_speed, 'float')}`,
      `flee_speed = ${formatGodotValue(p.flee_speed, 'float')}`,
      `panic_duration = ${formatGodotValue(p.panic_duration, 'float')}`,
      `panic_contagion_radius = ${formatGodotValue(p.panic_contagion_radius, 'float')}`,
      `max_stamina = ${formatGodotValue(p.max_stamina, 'float')}`,
      `is_invulnerable = ${formatGodotValue(p.is_invulnerable, 'bool')}`,
      `is_talkable = ${formatGodotValue(p.is_talkable, 'bool')}`,
      `speaker_name = ${formatGodotValue(cleanName, 'String')}`,
      `narrative_flow_path = ${formatGodotValue('', 'String')}`,
      `dialogue_lines = ${formatGodotValue([], 'Array[String]')}`,
      `is_merchant = ${formatGodotValue(p.is_merchant, 'bool')}`,
      `allowed_animations = ${formatGodotValue(p.allowed_animations, 'Array[String]')}`
    ].join('\n') + '\n';
  }

  throw new Error(`Unsupported resource kind: ${kind}. Expected "enemy" or "npc".`);
}
