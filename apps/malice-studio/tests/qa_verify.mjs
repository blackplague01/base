// =============================================================================
// 🩸 MALICE STUDIO · DAG Node 5 QA Verification Suite (qa_verify.mjs)
// Verifies .tres roundtrip safety (READ-ONLY on real project), Bridge HTTP &
// security (read-only real + write sandbox in os.tmpdir()), Narrative/Campaign
// logic, Cross-Module contracts, Anti-Monolith limits, and zero mutation.
// =============================================================================

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseTres, patchTres, createTresFromTemplate } from '../bridge/tresParser.js';
import {
  DEFAULT_CAMPAIGN_TEMPLATE,
  DEFAULT_MALICE_ROOT,
  createMaliceBridgeMiddleware
} from '../bridge/maliceBridge.js';
import { cascadeRenameNode, validateNarrativeGraph } from '../js/ui/NarrativeValidator.js';
import {
  deriveAtmospherePreset,
  deriveHerdBehavior,
  evaluateCampaignIncursion,
  normalizeCampaignData
} from '../js/ui/CampaignSimulator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const REAL_MALICE_ROOT = path.resolve(process.env.MALICE_PROJECT_DIR || DEFAULT_MALICE_ROOT);
const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    results.push({ name, pass: false, error: err?.message || String(err) });
    console.error(`  [FAIL] ${name}\n         -> ${err?.message || err}`);
  }
}

function snapshotDir(dir) {
  const entries = [];
  const walk = (cur) => {
    if (!fs.existsSync(cur)) return;
    for (const item of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, item.name);
      const rel = path.relative(dir, full).split(path.sep).join('/');
      if (item.isDirectory()) { entries.push(`D:${rel}`); walk(full); }
      else { const st = fs.statSync(full); entries.push(`F:${rel}:${st.size}:${Math.trunc(st.mtimeMs)}`); }
    }
  };
  walk(dir);
  return entries.sort().join('\n');
}

function startBridgeServer(maliceRoot) {
  const mw = createMaliceBridgeMiddleware({ maliceRoot });
  const server = http.createServer((req, res) => {
    mw(req, res, () => {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Unhandled route' }));
    });
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({
      port: server.address().port,
      close: () => new Promise((r) => server.close(r))
    }));
  });
}

function rawHttpRequest(port, method, rawPath, bodyObj = undefined) {
  return new Promise((resolve, reject) => {
    const bodyStr = bodyObj !== undefined ? JSON.stringify(bodyObj) : undefined;
    const headers = bodyStr !== undefined
      ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) }
      : {};
    const req = http.request({ host: '127.0.0.1', port, method, path: rawPath, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const text = buf.toString('utf8');
        let json = null;
        try { json = text ? JSON.parse(text) : null; } catch { json = null; }
        resolve({ status: res.statusCode, headers: res.headers, buf, text, json });
      });
    });
    req.on('error', reject);
    if (bodyStr !== undefined) req.write(bodyStr);
    req.end();
  });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

async function runSuite() {
  console.log('=== MALICE STUDIO · QA VERIFICATION SUITE ===');
  const beforeSnapshot = snapshotDir(path.join(REAL_MALICE_ROOT, 'data'));

  // 1. .tres Roundtrip & Safety
  console.log('\n[1] .tres Parser, Surgical Patcher & Template Builder');
  const realFiles = [
    ...fs.readdirSync(path.join(REAL_MALICE_ROOT, 'data', 'enemies')).filter((f) => f.endsWith('.tres'))
      .map((f) => ({ kind: 'enemy', rel: `data/enemies/${f}`, abs: path.join(REAL_MALICE_ROOT, 'data', 'enemies', f) })),
    ...fs.readdirSync(path.join(REAL_MALICE_ROOT, 'data', 'npcs')).filter((f) => f.endsWith('.tres'))
      .map((f) => ({ kind: 'npc', rel: `data/npcs/${f}`, abs: path.join(REAL_MALICE_ROOT, 'data', 'npcs', f) }))
  ];

  await test('Found all 7 real .tres actor files (2 enemies + 5 NPCs)', () => {
    assert.equal(realFiles.length, 7);
    assert.equal(realFiles.filter((f) => f.kind === 'enemy').length, 2);
    assert.equal(realFiles.filter((f) => f.kind === 'npc').length, 5);
  });

  for (const file of realFiles) {
    await test(`Roundtrip verbatim safety on ${file.rel}`, () => {
      const raw = fs.readFileSync(file.abs, 'utf8');
      const before = parseTres(raw);
      const updates = file.kind === 'enemy'
        ? { enemy_id: `${before.fields.enemy_id}_qa`, max_hp: 150, speed: 4.0, allowed_animations: ['idle', 'walk', 'death'] }
        : { npc_id: `${before.fields.npc_id}_qa`, max_hp: 90, panic_duration: 0, allowed_animations: ['idle', 'walk'] };

      const patched = patchTres(raw, updates);
      const beforeLines = raw.split(/\r?\n/);
      const afterLines = patched.split(/\r?\n/);
      const touched = new Set(Object.keys(updates));

      assert.equal(afterLines[0], beforeLines[0], '[gd_resource] header mutated');
      for (const ext of before.extResources) assert.ok(afterLines.includes(ext.raw), `ext_resource mutated: ${ext.raw}`);
      for (const line of beforeLines) {
        const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line);
        if (m && !touched.has(m[1])) assert.ok(afterLines.includes(line), `Untouched line mutated: ${line}`);
      }

      if (file.kind === 'enemy') {
        assert.ok(afterLines.includes(`enemy_id = &"${updates.enemy_id}"`));
        assert.ok(afterLines.includes('max_hp = 150.0'));
        assert.ok(afterLines.includes('speed = 4.0'));
        assert.ok(afterLines.includes('allowed_animations = ["idle", "walk", "death"]'));
      } else {
        assert.ok(afterLines.includes(`npc_id = &"${updates.npc_id}"`));
        assert.ok(afterLines.includes('max_hp = 90.0'));
        assert.ok(afterLines.includes('panic_duration = 0.0'));
        assert.ok(afterLines.includes('allowed_animations = ["idle", "walk"]'));
      }
      const reparsed = parseTres(patched);
      assert.equal(reparsed.scriptClass, before.scriptClass);
      assert.equal(reparsed.fields.max_hp, updates.max_hp);
    });
  }

  await test('Preserves uid://, Color/Dict untouched fields, and injects ExtResource trade items cleanly', () => {
    const synthetic = [
      '[gd_resource type="Resource" script_class="DesgarradoData" load_steps=2 format=3 uid="uid://c9malice1234"]',
      '',
      '[ext_resource type="Script" uid="uid://b7script999" path="res://scripts/resources/desgarrado_data.gd" id="1_data"]',
      '',
      '[resource]',
      'script = ExtResource("1_data")',
      'npc_id = &"npc_teste"',
      'max_hp = 50.0',
      'custom_tint = Color(0.85, 0.22, 0.26, 1)',
      'custom_meta = {\n"zone": "torre"\n}',
      'allowed_animations = ["idle", "walk"]',
      ''
    ].join('\n');

    const patched = patchTres(synthetic, {
      max_hp: 80,
      trade_offered_item: 'res://data/items/bandagem_hemostatica.tres',
      trade_requested_item: 'res://data/items/sucata_metal.tres'
    });
    assert.ok(patched.includes('uid="uid://c9malice1234"'));
    assert.ok(patched.includes('load_steps=4'));
    assert.ok(patched.includes('uid="uid://b7script999"'));
    assert.ok(patched.includes('custom_tint = Color(0.85, 0.22, 0.26, 1)'));
    assert.ok(patched.includes('custom_meta = {\n"zone": "torre"\n}'));
    assert.ok(patched.includes('max_hp = 80.0'));
    const reparsed = parseTres(patched);
    assert.equal(reparsed.extResources.length, 3);
    assert.match(reparsed.fields.trade_offered_item, /^ExtResource\("2_res"\)$/);
    assert.match(reparsed.fields.trade_requested_item, /^ExtResource\("3_res"\)$/);
  });

  await test('createTresFromTemplate produces valid parseable EnemyData & DesgarradoData', () => {
    const enemyRaw = createTresFromTemplate({ kind: 'enemy', id: 'enemy_espreitador', displayName: 'O Espreitador', archetype: 1 });
    const eParsed = parseTres(enemyRaw);
    assert.equal(eParsed.scriptClass, 'EnemyData');
    assert.equal(eParsed.fields.enemy_id, 'enemy_espreitador');
    assert.ok(enemyRaw.includes('enemy_id = &"enemy_espreitador"') && enemyRaw.includes('max_hp = 70.0'));

    const npcRaw = createTresFromTemplate({ kind: 'npc', id: 'npc_vigia_norte', displayName: 'Vigia do Norte', archetype: 4 });
    const nParsed = parseTres(npcRaw);
    assert.equal(nParsed.scriptClass, 'DesgarradoData');
    assert.equal(nParsed.fields.npc_id, 'npc_vigia_norte');
    assert.equal(nParsed.fields.is_invulnerable, true);
    assert.ok(npcRaw.includes('npc_id = &"npc_vigia_norte"') && npcRaw.includes('max_hp = 100.0'));
  });

  // 2A. Bridge Read-Only against Real Malice Root
  console.log('\n[2A] Bridge HTTP Read-Only & Asset Security (Real Malice Root)');
  const realSrv = await startBridgeServer(REAL_MALICE_ROOT);
  try {
    await test('GET /api/malice/status reports real counts & accessible=true', async () => {
      const r = await rawHttpRequest(realSrv.port, 'GET', '/api/malice/status');
      assert.equal(r.status, 200);
      assert.equal(r.json.accessible, true);
      assert.equal(r.json.hasProjectGodot, true);
      assert.deepEqual({ e: r.json.counts.enemies, n: r.json.counts.npcs, i: r.json.counts.items, g: r.json.counts.narratives }, { e: 2, n: 5, i: 13, g: 2 });
    });

    await test('GET /api/malice/actors returns 7 actors with modelExists=true', async () => {
      const r = await rawHttpRequest(realSrv.port, 'GET', '/api/malice/actors');
      assert.equal(r.status, 200);
      assert.equal(r.json.actors.length, 7);
      assert.ok(r.json.actors.every((a) => a.modelExists === true && a.modelUrl.startsWith('/malice-assets/')));
    });

    await test('GET /api/malice/items (13) & /api/malice/narratives (2)', async () => {
      const items = await rawHttpRequest(realSrv.port, 'GET', '/api/malice/items');
      assert.equal(items.status, 200);
      assert.equal(items.json.items.length, 13);
      const navs = await rawHttpRequest(realSrv.port, 'GET', '/api/malice/narratives');
      assert.equal(navs.status, 200);
      assert.equal(navs.json.narratives.length, 2);
    });

    await test('GET /api/malice/campaign returns existsOnDisk:false WITHOUT creating data/campaign/', async () => {
      const campDir = path.join(REAL_MALICE_ROOT, 'data', 'campaign');
      const existed = fs.existsSync(campDir);
      const r = await rawHttpRequest(realSrv.port, 'GET', '/api/malice/campaign');
      assert.equal(r.status, 200);
      assert.equal(r.json.existsOnDisk, false);
      assert.equal(fs.existsSync(campDir), existed);
    });

    await test('HEAD & GET /malice-assets/characters/sombrio.glb return 200 + glTF binary header', async () => {
      const head = await rawHttpRequest(realSrv.port, 'HEAD', '/malice-assets/characters/sombrio.glb');
      assert.equal(head.status, 200);
      assert.equal(head.headers['content-type'], 'model/gltf-binary');
      assert.equal(head.headers['access-control-allow-origin'], '*');
      const get = await rawHttpRequest(realSrv.port, 'GET', '/malice-assets/characters/sombrio.glb');
      assert.equal(get.status, 200);
      assert.equal(get.buf.subarray(0, 4).toString('ascii'), 'glTF');
    });

    await test('Path traversal blocked (403) on /malice-assets & read endpoints', async () => {
      const urls = [
        '/malice-assets/../project.godot',
        '/malice-assets/%2e%2e/project.godot',
        '/malice-assets/..%5cproject.godot',
        '/api/malice/resource?path=../project.godot',
        '/api/malice/resource?path=%2e%2e/something.tres',
        '/api/malice/narrative?path=../data/narrative/homem_que_nao_dorme.json',
        '/api/malice/narrative?path=data/enemies/enemy_sombrio.tres'
      ];
      for (const u of urls) {
        const r = await rawHttpRequest(realSrv.port, 'GET', u);
        assert.equal(r.status, 403, `Expected 403 for ${u}, got ${r.status}`);
      }
    });
  } finally {
    await realSrv.close();
  }

  // 2B. Bridge Write/Create/Security against Temp Sandbox
  console.log('\n[2B] Bridge Write, Create, 409 & 403 Security (Temp Sandbox)');
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'malice-studio-qa-'));
  let sbSrv = null;
  try {
    fs.writeFileSync(path.join(sandbox, 'project.godot'), 'config_version=5\n', 'utf8');
    for (const sub of ['enemies', 'npcs', 'items', 'narrative']) {
      copyDir(path.join(REAL_MALICE_ROOT, 'data', sub), path.join(sandbox, 'data', sub));
    }
    sbSrv = await startBridgeServer(sandbox);

    await test('PUT /api/malice/resource patches sandbox .tres atomically', async () => {
      const before = fs.readFileSync(path.join(sandbox, 'data', 'enemies', 'enemy_sombrio.tres'), 'utf8');
      const r = await rawHttpRequest(sbSrv.port, 'PUT', '/api/malice/resource', {
        path: 'data/enemies/enemy_sombrio.tres',
        updates: { max_hp: 95, speed: 3.75 }
      });
      assert.equal(r.status, 200);
      const after = fs.readFileSync(path.join(sandbox, 'data', 'enemies', 'enemy_sombrio.tres'), 'utf8');
      assert.equal(after.split(/\r?\n/)[0], before.split(/\r?\n/)[0]);
      assert.ok(after.includes('max_hp = 95.0') && after.includes('speed = 3.75'));
    });

    await test('POST /api/malice/resource/create -> 201 and duplicate -> 409', async () => {
      const c1 = await rawHttpRequest(sbSrv.port, 'POST', '/api/malice/resource/create', {
        kind: 'enemy', id: 'enemy_qa_specter', displayName: 'Espectro QA', archetype: 0
      });
      assert.equal(c1.status, 201);
      const c2 = await rawHttpRequest(sbSrv.port, 'POST', '/api/malice/resource/create', {
        kind: 'enemy', id: 'enemy_qa_specter', displayName: 'Dup', archetype: 0
      });
      assert.equal(c2.status, 409);
    });

    await test('PUT /api/malice/narrative & PUT /api/malice/campaign persist cleanly', async () => {
      const nav = { id: 'qa_g', speakerName: 'QA', narrativeFlow: { startNode: 'a', entryPoints: [], nodes: { a: { type: 'dialogue', text: 'Ok', nextNode: 'END_EVENT' } } } };
      const np = await rawHttpRequest(sbSrv.port, 'PUT', '/api/malice/narrative', { path: 'data/narrative/qa_g.json', data: nav });
      assert.equal(np.status, 200);
      const ng = await rawHttpRequest(sbSrv.port, 'GET', '/api/malice/narrative?path=data/narrative/qa_g.json');
      assert.deepEqual(ng.json.data, nav);

      const camp = structuredClone(DEFAULT_CAMPAIGN_TEMPLATE);
      camp.parametricField.paranoia = 0.82;
      const cp = await rawHttpRequest(sbSrv.port, 'PUT', '/api/malice/campaign', { data: camp });
      assert.equal(cp.status, 200);
      assert.equal(cp.json.existsOnDisk, true);
      const cg = await rawHttpRequest(sbSrv.port, 'GET', '/api/malice/campaign');
      assert.equal(cg.json.existsOnDisk, true);
      assert.equal(cg.json.data.parametricField.paranoia, 0.82);
    });

    await test('Write security blocks traversal & unauthorized paths (scripts/, scenes/) with 403', async () => {
      for (const bad of ['../x.tres', 'data/enemies/../../scripts/foo.gd', 'scripts/foo.gd', 'scenes/foo.tscn', 'C:\\Windows\\win.ini']) {
        const r = await rawHttpRequest(sbSrv.port, 'PUT', '/api/malice/resource', { path: bad, updates: { max_hp: 1 } });
        assert.equal(r.status, 403, `Expected 403 for PUT /resource "${bad}", got ${r.status}`);
      }
      for (const bad of ['../evil.json', 'scripts/foo.gd', 'scenes/foo.tscn', 'data/enemies/enemy_sombrio.tres']) {
        const r = await rawHttpRequest(sbSrv.port, 'PUT', '/api/malice/narrative', { path: bad, data: { id: 'x', narrativeFlow: { startNode: '', entryPoints: [], nodes: {} } } });
        assert.equal(r.status, 403, `Expected 403 for PUT /narrative "${bad}", got ${r.status}`);
      }
    });
  } finally {
    if (sbSrv) await sbSrv.close();
    fs.rmSync(sandbox, { recursive: true, force: true });
  }

  // 3. NarrativeValidator & CampaignSimulator Logic
  console.log('\n[3] NarrativeValidator & CampaignSimulator Logic');
  await test('Real Malice narrative graphs validate with 0 errors and 0 orphans', () => {
    for (const file of ['homem_que_nao_dorme.json', 'pessoa_torre_agua.json']) {
      const doc = JSON.parse(fs.readFileSync(path.join(REAL_MALICE_ROOT, 'data', 'narrative', file), 'utf8'));
      const rep = validateNarrativeGraph(doc);
      assert.equal(rep.valid, true, `${file}: ${JSON.stringify(rep.errors)}`);
      assert.equal(rep.orphans.length, 0);
    }
  });

  await test('Validator catches broken refs/orphans & cascadeRenameNode updates all references', () => {
    const broken = { id: 'b', narrativeFlow: { startNode: 'nope', entryPoints: [{ node: 'n1' }], nodes: { n1: { type: 'choice', text: '?', options: [] }, n2: { type: 'dialogue', text: 'x', nextNode: 'bad' } } } };
    const r = validateNarrativeGraph(broken);
    const codes = new Set(r.errors.map((e) => e.code));
    assert.ok(codes.has('BROKEN_START') && codes.has('CHOICE_NO_OPTIONS') && codes.has('BROKEN_NEXT'));
    assert.deepEqual(r.orphans, ['n2']);

    const doc = { id: 'r', narrativeFlow: { startNode: 'old', entryPoints: [{ node: 'old' }], nodes: { old: { type: 'choice', text: 'a', options: [{ text: 'b', nextNode: 'old' }] }, c: { type: 'dialogue', text: 'd', nextNode: 'old' } } } };
    assert.equal(cascadeRenameNode(doc, 'old', 'fresh').ok, true);
    assert.equal(doc.narrativeFlow.startNode, 'fresh');
    assert.equal(doc.narrativeFlow.entryPoints[0].node, 'fresh');
    assert.equal(doc.narrativeFlow.nodes.fresh.options[0].nextNode, 'fresh');
    assert.equal(doc.narrativeFlow.nodes.c.nextNode, 'fresh');
  });

  await test('CampaignSimulator determinism, gating, herd/atmosphere presets & digest', () => {
    const camp = normalizeCampaignData(DEFAULT_CAMPAIGN_TEMPLATE);
    const a = evaluateCampaignIncursion({ campaign: camp, activeFlags: ['mote_ativo'], sectorId: 'setor_01_cidade', parametricField: camp.parametricField, seed: 'qa-seed' });
    const b = evaluateCampaignIncursion({ campaign: camp, activeFlags: ['mote_ativo'], sectorId: 'setor_01_cidade', parametricField: camp.parametricField, seed: 'qa-seed' });
    assert.deepEqual(a, b);
    assert.equal(a.selectedEvents[0]?.id, 'evt_vigilia_torre');
    assert.match(a.ephemeralDigest, /^zos:[0-9a-f]{8}:[0-9a-f]{8}$/);

    const blocked = evaluateCampaignIncursion({ campaign: camp, activeFlags: ['mote_ativo', 'homem_migrou_setor_2'], sectorId: 'setor_01_cidade', parametricField: camp.parametricField, seed: 'qa-seed' });
    assert.equal(blocked.eligibleEvents.length, 0);
    assert.equal(deriveHerdBehavior({ paranoia: 0.2, escassez: 0.3, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 1 }), 'WATCH_DOOR');
    assert.equal(deriveHerdBehavior({ paranoia: 0.3, escassez: 0.7, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 1 }), 'SCAVENGE');
    assert.equal(deriveHerdBehavior({ paranoia: 0.8, escassez: 0.3, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 1 }), 'SHELTER_HIDE');
    assert.equal(deriveHerdBehavior({ paranoia: 0.2, escassez: 0.3, estranheza: 0.8, pressao_acustica: 0.2, profundidade_poco: 1 }), 'TRANCE_JACOBS_LADDER');
    assert.equal(deriveAtmospherePreset({ paranoia: 0.2, escassez: 0.3, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 1 }), 'sodio_denso');
    assert.equal(deriveAtmospherePreset({ paranoia: 0.3, escassez: 0.75, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 1 }), 'cinza_exaustao');
    assert.equal(deriveAtmospherePreset({ paranoia: 0.75, escassez: 0.3, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 1 }), 'febre_carmesim');
    assert.equal(deriveAtmospherePreset({ paranoia: 0.2, escassez: 0.3, estranheza: 0.2, pressao_acustica: 0.2, profundidade_poco: 7 }), 'nevoa_abissal');
  });

  // 4. Cross-Module Integration Contracts
  console.log('\n[4] Cross-Module Integration Contracts (CSS & EventBus)');
  await test('All shared .studio-* CSS classes used by UIs exist in css/studio.css', () => {
    const css = fs.readFileSync(path.join(STUDIO_ROOT, 'css', 'studio.css'), 'utf8');
    const requiredClasses = [
      '.studio-panel', '.studio-btn', '.studio-btn--primary', '.studio-btn--danger',
      '.studio-badge', '.studio-field', '.studio-list', '.studio-status', '.studio-grid-3'
    ];
    const missing = requiredClasses.filter((cls) => !css.includes(cls));
    assert.deepEqual(missing, [], `Missing CSS classes in css/studio.css: ${missing.join(', ')}`);
  });

  await test('EventBus sync: ActorInspectorUI emits actors:changed/actors:updated for main.js & CampaignDirectorUI', () => {
    const actorUi = fs.readFileSync(path.join(STUDIO_ROOT, 'js', 'ui', 'ActorInspectorUI.js'), 'utf8');
    assert.ok(actorUi.includes('actors:changed') || actorUi.includes('actors:updated'), 'ActorInspectorUI does not emit actors:changed or actors:updated on save/create');
  });

  // 5. Anti-Monolith & Immutability
  console.log('\n[5] Anti-Monolith & Zero-Mutation Check');
  await test('All authored files are < 600 lines (and < 2,500 hard cap)', () => {
    const over = [];
    const scan = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', 'dist', 'vendor'].includes(e.name)) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) scan(full);
        else if (/\.(js|mjs|css|html)$/.test(e.name)) {
          const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/).length;
          if (lines >= 600) over.push(`${path.relative(STUDIO_ROOT, full)} (${lines})`);
        }
      }
    };
    scan(STUDIO_ROOT);
    assert.deepEqual(over, [], `Files >= 600 lines: ${over.join(', ')}`);
  });

  await test('ZERO files created or modified inside C:\\Users\\marcu\\Documents\\malice\\data', () => {
    assert.equal(snapshotDir(path.join(REAL_MALICE_ROOT, 'data')), beforeSnapshot);
    assert.equal(fs.existsSync(path.join(REAL_MALICE_ROOT, 'data', 'campaign')), false);
  });

  const failed = results.filter((r) => !r.pass);
  console.log(`\n=== SUMMARY: ${results.length - failed.length}/${results.length} PASSED ===`);
  if (failed.length > 0) process.exitCode = 1;
}

runSuite().catch((err) => { console.error('Fatal QA error:', err); process.exit(1); });
