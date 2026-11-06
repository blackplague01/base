/**
 * Teste headless do terreno instanciado, do diff do syncGrid e do render sob demanda.
 * Usa um THREE mínimo simulado: valida a lógica de slots, sem GPU.
 * Execução: node tests/engine_instancing.test.mjs  (a partir de apps/town-builder)
 */
import assert from "node:assert/strict";

class Vec3 { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Matrix4 {
  constructor() { this.e = [0, 0, 0]; }
  copyFrom(o) { this.e = o.e.slice(); }
}
class Object3D {
  constructor() { this.position = new Vec3(); this.scale = new Vec3(); this.rotation = { x: 0, y: 0, z: 0 }; this.matrix = new Matrix4(); this.children = []; this.userData = {}; this.visible = true; }
  updateMatrix() { this.matrix.e = [this.position.x, this.position.y, this.position.z]; }
  add(c) { this.children.push(c); return this; }
  remove(c) { this.children = this.children.filter((x) => x !== c); }
  traverse(fn) { fn(this); this.children.forEach((c) => c.traverse && c.traverse(fn)); }
  clone() { return new Object3D(); }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true; } }
class InstancedMesh extends Mesh {
  constructor(g, m, cap) {
    super(g, m);
    this.cap = cap;
    this.count = cap;
    this.instanceMatrix = { needsUpdate: false };
    this.mats = Array.from({ length: cap }, () => new Matrix4());
  }
  setMatrixAt(i, m) { assert.ok(i < this.cap && i >= 0, "slot fora da capacidade"); this.mats[i].copyFrom(m); }
  getMatrixAt(i, out) { out.copyFrom(this.mats[i]); }
}
class Color { constructor(c) { this.c = c; } clone() { return new Color(this.c); } setHex(h) { this.c = h; } }
const mk = () => class { constructor() {} };
class LightStub extends Object3D {
  constructor(cor, int) {
    super();
    this.color = new Color(cor);
    this.groundColor = new Color(0);
    this.intensity = int || 0;
    this.castShadow = false;
    this.shadow = { mapSize: { width: 0, height: 0 }, camera: {}, bias: 0, normalBias: 0 };
  }
}

globalThis.THREE = {
  Matrix4, Object3D, Group, Mesh, InstancedMesh, Color,
  AmbientLight: LightStub,
  HemisphereLight: LightStub,
  DirectionalLight: LightStub,
  PointLight: LightStub,
  BoxGeometry: mk(), CylinderGeometry: mk(), SphereGeometry: mk(), OctahedronGeometry: mk(), RingGeometry: mk(),
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); this.emissive = null; } },
  MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); } },
  DoubleSide: 2
};
globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = { createElement: () => ({ getContext: () => null }) };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };

const { ThreeMapEngineClass } = await import("../js/engine/ThreeMapEngine.js");
const { GRID_SIZE } = await import("../js/engine/WorldSystem.js");

function criarEngine() {
  const e = new ThreeMapEngineClass();
  e.terrenoGroup = new Group();
  e.edificiosGroup = new Group();
  e.criaturasGroup = new Group();
  e._tmpMatriz = new Matrix4();
  e._dummy = new Object3D();
  e._initMaterials();
  e._initTerrainInstances();
  e.isInitialized = true;
  // Evita dependência do FBXModelManager real: sem objetos no grid, updateBuildingTile só limpa.
  return e;
}

function criarGrid(terreno) {
  const g = [];
  for (let x = 0; x < GRID_SIZE; x++) {
    g[x] = [];
    for (let y = 0; y < GRID_SIZE; y++) g[x][y] = { terreno, objeto: null, elevacao: 0, nivel: 1 };
  }
  return g;
}

function totalInstancias(e) {
  let t = 0;
  e.terrenoInst.forEach((i) => { t += i.count; assert.equal(i.mesh.count, i.count); });
  return t;
}

// 1. Sincronização inicial: todas as instâncias no tipo certo
{
  const e = criarEngine();
  const g = criarGrid("grass");
  e.syncGrid(g);
  assert.equal(e.terrenoInst.get("grass").count, GRID_SIZE * GRID_SIZE);
  assert.equal(totalInstancias(e), GRID_SIZE * GRID_SIZE);
  assert.equal(e.terrenoGroup.children.length, e.terrenoInst.size, "uma malha por tipo, não por tile");
}

// 2. Mudança de tipo: compactação por troca e consistência de slots
{
  const e = criarEngine();
  const g = criarGrid("grass");
  e.syncGrid(g);
  g[0][0].terreno = "sand";
  g[3][5].terreno = "sand";
  g[GRID_SIZE - 1][GRID_SIZE - 1].terreno = "rock";
  e.syncGrid(g);
  assert.equal(e.terrenoInst.get("sand").count, 2);
  assert.equal(e.terrenoInst.get("rock").count, 1);
  assert.equal(e.terrenoInst.get("grass").count, GRID_SIZE * GRID_SIZE - 3);
  assert.equal(totalInstancias(e), GRID_SIZE * GRID_SIZE);

  // Cada tile aponta para um slot que, por sua vez, aponta de volta para o tile
  for (let idx = 0; idx < GRID_SIZE * GRID_SIZE; idx++) {
    const info = e.tileInfo[idx];
    assert.ok(info, "tile sem info");
    assert.equal(e.terrenoInst.get(info.tipo).tiles[info.slot], idx, "slot inconsistente no tile " + idx);
  }

  // A matriz de um tile movido pela compactação deve continuar na posição do próprio tile
  const offset = (GRID_SIZE - 1) / 2;
  for (const [x, y] of [[1, 1], [GRID_SIZE - 2, 4], [10, 10], [0, 0]]) {
    const info = e.tileInfo[x * GRID_SIZE + y];
    const m = e.terrenoInst.get(info.tipo).mesh.mats[info.slot].e;
    assert.equal(m[0], (x - offset) * e.TILE_SIZE);
    assert.equal(m[2], (y - offset) * e.TILE_SIZE);
  }
}

// 3. Diff: sem mudanças, nenhuma instância é tocada; com mudança, só aquela
{
  const e = criarEngine();
  const g = criarGrid("dirt");
  e.syncGrid(g);
  let chamadas = 0;
  const original = e._definirTileTerreno.bind(e);
  e._definirTileTerreno = (...a) => { chamadas++; return original(...a); };
  e.syncGrid(g);
  assert.equal(chamadas, 0, "syncGrid sem mudança não deve reprocessar tiles");
  g[7][7].elevacao = 2;
  e.syncGrid(g);
  assert.equal(chamadas, 1, "somente o tile alterado deve ser reprocessado");
  const info = e.tileInfo[7 * GRID_SIZE + 7];
  assert.equal(e.terrenoInst.get("dirt").mesh.mats[info.slot].e[1], 2 * 6 - 5);
}

// 4. Tipo de solo desconhecido cai para dark_grass sem estourar
{
  const e = criarEngine();
  const g = criarGrid("tipo_inexistente");
  e.syncGrid(g);
  assert.equal(e.terrenoInst.get("dark_grass").count, GRID_SIZE * GRID_SIZE);
}

// 5. Criaturas: reutiliza recursos, move, evolui e remove sem vazar
{
  const e = criarEngine();
  const lista = [{ id: 1, x: 2, y: 3, tier: 1 }, { id: 2, x: 4, y: 4, tier: 1 }];
  e.syncCreatures(lista);
  assert.equal(e.criaturaMeshes.size, 2);
  const a = e.criaturaMeshes.get(1);
  const b = e.criaturaMeshes.get(2);
  assert.equal(a.children[0].geometry, b.children[0].geometry, "geometria do corpo compartilhada");
  assert.equal(a.children[1].material, b.children[1].material, "material da cabeça compartilhado por tier");

  lista[0].tier = 2;
  e.syncCreatures(lista);
  assert.notEqual(a.children[1].material, b.children[1].material, "evolução troca o material da cabeça");

  // Remove uma e adiciona outra no mesmo frame: o tamanho do Map não pode mascarar a órfã
  lista.splice(1, 1, { id: 3, x: 1, y: 1, tier: 1 });
  e.syncCreatures(lista);
  assert.equal(e.criaturaMeshes.size, 2);
  assert.ok(!e.criaturaMeshes.has(2), "criatura removida deve sair");
  assert.ok(e.criaturaMeshes.has(3));
  assert.equal(e.criaturasGroup.children.length, 2);
}

// 6. Render sob demanda: ocioso reduz chamadas de renderer.render
{
  const e = criarEngine();
  let desenhos = 0;
  e.renderer = { render: () => { desenhos++; } };
  e.scene = { fog: null };
  e.camera = { position: new Vec3(), lookAt() {} };
  e.luzSolar = { position: new Vec3(), intensity: 0 };
  e.luzAmbiente = { color: { setHex() {} }, intensity: 0 };
  e.pontoLuzMarcante = { intensity: 0 };
  e.beaconGroup = new Group();

  const relogio = { t: 1000 };
  globalThis.performance = { now: () => relogio.t };

  e.activeUntil = 0;
  e._ultimoRender = 0;
  e._ultimoModoNoite = false;
  // 60 quadros de 16 ms em modo ocioso
  for (let i = 0; i < 60; i++) { relogio.t += 16; e.render(0.016, false, 0); }
  const ocioso = desenhos;
  assert.ok(ocioso > 0 && ocioso < 40, "ocioso deve renderizar bem menos que 60 quadros, renderizou " + ocioso);

  desenhos = 0;
  e.markDirty(5000);
  for (let i = 0; i < 60; i++) { relogio.t += 16; e.render(0.016, false, 0); }
  assert.equal(desenhos, 60, "ativo deve renderizar todos os quadros");

  // Rotação do beacon proporcional ao tempo, não ao número de quadros
  const e2 = criarEngine();
  Object.assign(e2, { renderer: { render() {} }, scene: { fog: null }, camera: { position: new Vec3(), lookAt() {} }, luzSolar: e.luzSolar, luzAmbiente: e.luzAmbiente, pontoLuzMarcante: { intensity: 0 }, beaconGroup: new Group() });
  e2.markDirty(60000);
  e2._ultimoModoNoite = false;
  relogio.t = 5000; e2._ultimoRender = 0;
  for (let i = 0; i < 60; i++) { relogio.t += 16; e2.render(0.016, false, 0); }
  const rotacao60fps = e2.beaconGroup.rotation.y;

  const e3 = criarEngine();
  Object.assign(e3, { renderer: { render() {} }, scene: { fog: null }, camera: { position: new Vec3(), lookAt() {} }, luzSolar: e.luzSolar, luzAmbiente: e.luzAmbiente, pontoLuzMarcante: { intensity: 0 }, beaconGroup: new Group() });
  e3.markDirty(60000);
  e3._ultimoModoNoite = false;
  relogio.t = 5000; e3._ultimoRender = 0;
  for (let i = 0; i < 30; i++) { relogio.t += 32; e3.render(0.032, false, 0); }
  const rotacao30fps = e3.beaconGroup.rotation.y;

  assert.ok(Math.abs(rotacao60fps - rotacao30fps) < 0.02, `rotação deve independer do FPS (${rotacao60fps} vs ${rotacao30fps})`);
}

// 7. Iluminação Botanics (HemisphereLight + RimLight + Pool sem sombras cubemap) e Catálogo Sanitizado
{
  const { CATALOGO } = await import("../js/data/DB_Catalogo.js");
  const e = criarEngine();
  e.luzesGroup = new Group();
  e._initLighting();

  assert.ok(e.luzHemisferio, "luzHemisferio (sky/ground bounce Botanics) deve ser inicializada");
  assert.ok(e.rimLight, "rimLight (contraluz botânica de silhueta) deve ser inicializada");
  assert.equal(e.pontoLuzMarcante.castShadow, false, "pontoLuzMarcante nunca deve ativar sombra cubemap");
  assert.equal(e.luzesEmanacaoPool.length, 4, "pool de 4 luzes de emanação local criado");
  for (const pt of e.luzesEmanacaoPool) {
    assert.equal(pt.castShadow, false, "nenhuma PointLight do pool deve ter castShadow");
  }

  // Verificar ordenação (mais baratos -> mais caros) e sanitização de pop no CATALOGO
  const entradas = Object.values(CATALOGO);
  assert.ok(entradas.length >= 170, "todos os IDs preservados para retrocompatibilidade");
  for (let i = 1; i < entradas.length; i++) {
    assert.ok(
      entradas[i].ordemCusto >= entradas[i - 1].ordemCusto,
      `Catálogo fora de ordem de custo em ${entradas[i - 1].id} -> ${entradas[i].id}`
    );
  }
  assert.equal(CATALOGO.granary.pop, undefined, "celeiro não deve inflar população");
  assert.equal(CATALOGO.comercio_bazar_escombros_era1_nv1.pop, undefined, "bazar não deve inflar população");
  assert.equal(CATALOGO.shack.pop, 3, "Cela Santuário concede +3 Pop (Regra Canônica: 3 cidadãos por casa)");
  assert.equal(CATALOGO.cottage.pop, 3, "Cottage concede +3 Pop (Regra Canônica: 3 cidadãos por casa)");

  // 8. Flora (wind sway list) + Modo Raio-X espectral + Presets dos 3 Atos
  const g = criarGrid("dark_grass");
  g[2][2].objeto = "pine";
  g[4][4].objeto = "shack";
  g[5][5].objeto = "lantern";
  e.syncGrid(g);
  assert.equal(e.floraMeshes.length, 1, "apenas o pinheiro entra na lista de wind sway botânico");
  assert.equal(e.floraMeshes[0].userData.isFlora, true);

  e.setXRayMode(true);
  assert.equal(e.modoRaioX, true);
  assert.equal(e.edificioMeshes.get("4,4").material, e._xrayMat, "Raio-X aplica material espectral");
  e.setXRayMode(false);
  assert.notEqual(e.edificioMeshes.get("4,4").material, e._xrayMat, "Raio-X desligado restaura material original");

  const { aplicarPreset } = await import("../js/ui/PresetSystem.js");
  for (const preset of ["dark_forest", "butcher_district", "swamp_pest", "wasteland_dead", "living_village"]) {
    const gp = criarGrid("dark_grass");
    aplicarPreset(preset, gp, GRID_SIZE);
    let popPreset = 2; // 2 servos base
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const obj = gp[x][y].objeto;
        if (obj) {
          assert.ok(CATALOGO[obj], `Preset ${preset} usa objeto inexistente: ${obj}`);
          if (CATALOGO[obj].pop) popPreset += CATALOGO[obj].pop;
        }
      }
    }
    assert.ok(popPreset <= 16, `Preset ${preset} respeita o teto de 16 NPCs (calculado: ${popPreset})`);
  }

  // 9. Height Fog (webgpu_fog_height) e Luzes Físicas Noturnas Diferenciadas (webgl_lights_physical)
  const matSolo = e.materiaisTerreno.get("dark_grass");
  assert.equal(matSolo.userData._hasHeightFog, true, "material de solo deve ter Height Fog injetado");
  assert.equal(typeof matSolo.onBeforeCompile, "function", "onBeforeCompile do Height Fog deve estar registrado");

  // Simula compilação do shader para verificar injeção de uniforms e código GLSL de altitude
  const mockShader = {
    uniforms: {},
    vertexShader: "#include <fog_pars_vertex>\nvoid main() {\n#include <fog_vertex>\n}",
    fragmentShader: "#include <fog_pars_fragment>\nvoid main() {\n#include <fog_fragment>\n}"
  };
  matSolo.onBeforeCompile(mockShader);
  assert.ok(mockShader.uniforms.uFogTime, "uniform uFogTime injetado no shader");
  assert.ok(mockShader.uniforms.uFogHeight, "uniform uFogHeight injetado no shader");
  assert.ok(mockShader.vertexShader.includes("vWorldFogPos"), "vertex shader calcula vWorldFogPos");
  assert.ok(mockShader.fragmentShader.includes("heightFog"), "fragment shader calcula decaimento por altitude Y");

  // Regra Canônica: shack residencial comum NÃO deve ter luz física noturna espúria
  assert.equal(e.infraLuzes.has("4,4"), false, "shack residencial comum não deve emitir luz noturna");

  // Luminária (lantern) em (5,5) DEVE ter luz física calibrada
  const luzLantern = e.infraLuzes.get("5,5");
  assert.ok(luzLantern, "luminária (lantern) deve registrar fonte de luz física em infraLuzes");
  assert.equal(luzLantern.tipoLuz, "luminaria", "tipoLuz registrado como luminaria");
  assert.ok(luzLantern.light, "PointLight física criada para a luminária");
  assert.ok(luzLantern.ember, "núcleo incandescente físico (ember) criado para a luminária");
  assert.equal(luzLantern.light.castShadow, false, "luz física local não usa shadow cubemap");

  e.renderer = { toneMappingExposure: 1.0, render() {} };
  e.scene = { fog: { color: new Color(0x06070a) } };
  e.camera = { position: new Vec3(), lookAt() {} };
  e.markDirty(5000);
  globalThis.performance = { now: () => 99999 };

  // De dia (modoNoite = false, opacidadeNoite = 0): luminária deve estar DESLIGADA
  e.render(0.016, false, 0);
  assert.equal(luzLantern.light.intensity, 0, "luminária pública fica apagada durante o dia");
  assert.equal(luzLantern.ember.visible, false, "ember da luminária invisível durante o dia");

  // À noite (modoNoite = true, opacidadeNoite = 0.56): luminária ACENDE a plena potência
  e.render(0.016, true, 0.56);
  assert.ok(e.renderer.toneMappingExposure > 1.15, "exposição ACES Filmic sobe suavemente à noite para destacar luzes físicas");
  assert.equal(e.fogUniforms.uFogNight.value, 1.0, "uFogNight sincronizado com opacidade noturna");
  assert.ok(luzLantern.light.intensity > 2.0, "intensidade da PointLight da luminária amplificada no ciclo noturno");
  assert.equal(luzLantern.ember.visible, true, "ember da luminária aceso e visível à noite");

  // Teste de Notificação Visual Espacial
  e.dispararNotificacaoVisual(5, 5, "ouro");
  assert.ok(luzLantern.notificacaoAte > 99999, "notificação efêmera ativada na luminária");
  assert.equal(luzLantern.notificacaoCor, 0xfbbf24, "cor ouro aplicada na notificação da luminária");
}

console.log("OK: terreno instanciado, diff do syncGrid, criaturas, render sob demanda, iluminação Botanics, Height Fog, Luzes Físicas Noturnas, Raio-X 3D e Presets dos Atos");
