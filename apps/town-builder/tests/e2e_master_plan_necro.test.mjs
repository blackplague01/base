/**
 * TESTE E2E SOBERANO — PLANO MASTER NECRO (FASES II, III e IV)
 * Valida em Node.js puro:
 * 1. Fase II.A: InfluenceSphereSystem (Globo Auxiliar de Influência Contínua, upgrades Nv 1..3, bônus em servos)
 * 2. Fase II.B & II.C: ForegroundLayerSystem (Oclusão Dinâmica 0.35 / 1.0, Triggers Atmosféricos e Tween de Câmera easeInOutCubic)
 * 3. Fase III: AbyssalVeinsGenerator (Geração orgânica de clareiras, vias sinuosas e expansão de bioma Ato I, II e III)
 * 4. Fase IV.B: InteriorSubmapSystem (Autolink de estruturas core, enterInterior, blueprint interno, exitToOverworld e UI de Inspeção)
 * Protocolo do Arquiteto do Vazio · VOID_OS Engine Suite.
 */

import assert from "node:assert/strict";
import { EngineRegistry } from "../js/core/EngineRegistry.js";
import { GameState, TIERS_EVOLUCAO } from "../js/core/GameState.js";
import { WorldSystem, criarGridVazio, ehCelulaCaminhavel, ehViaPreferencial, gridTemObjeto } from "../js/engine/WorldSystem.js";
import { InfluenceSphereSystem } from "../js/engine/InfluenceSphereSystem.js";
import { ForegroundLayerSystem, easeInOutCubic } from "../js/engine/ForegroundLayerSystem.js";
import { AbyssalVeinsGenerator } from "../js/engine/AbyssalVeinsGenerator.js";
import { InteriorSubmapSystem } from "../js/engine/InteriorSubmapSystem.js";
import { AgentSystem, atualizarAgentes } from "../js/engine/AgentSystem.js";
import { abrirInspecaoCultural, fecharInspecaoCultural, switchInspecaoTab, getCelulaInspecionada, getAbaInspecaoAtiva } from "../js/ui/InspecaoModal.js";
import { aplicarPincel, resolveRootCell, classifyGridTap } from "../js/input/TouchHandler.js";
import { RadialTouchMenu } from "../js/ui/RadialTouchMenu.js";
import { aplicarPreset } from "../js/ui/PresetSystem.js";
import { ThreeMapEngine } from "../js/engine/ThreeMapEngine.js";
import { CATALOGO } from "../js/data/DB_Catalogo.js";
import { ORDENS } from "../js/data/DB_Ordens.js";
import { LORE_CULTURAL } from "../js/data/DB_Lore.js";

console.log("=== INICIANDO TESTE E2E: PLANO MASTER NECRO (FASES II, III e IV) ===");

// 0. Validação de Registro no EngineRegistry
{
  assert.equal(EngineRegistry.get("InfluenceSphere"), InfluenceSphereSystem, "InfluenceSphere deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("influenceSphere"), InfluenceSphereSystem, "influenceSphere deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("ForegroundLayer"), ForegroundLayerSystem, "ForegroundLayer deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("foregroundLayer"), ForegroundLayerSystem, "foregroundLayer deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("AbyssalVeins"), AbyssalVeinsGenerator, "AbyssalVeins deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("abyssalVeins"), AbyssalVeinsGenerator, "abyssalVeins deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("InteriorSubmap"), InteriorSubmapSystem, "InteriorSubmap deve estar registrado no EngineRegistry");
  assert.equal(EngineRegistry.get("interiorSubmap"), InteriorSubmapSystem, "interiorSubmap deve estar registrado no EngineRegistry");
  console.log("✔ [EngineRegistry] Todos os 4 subsistemas registrados com chaves PascalCase e camelCase.");
}

// 1. Fase II.A — Globo Auxiliar de Influência Contínua (InfluenceSphereSystem)
{
  const grid = criarGridVazio(24);
  grid[5][5].objeto = "worship_totem";
  grid[5][5].nivel = 1; // R = 3.5

  grid[12][12].objeto = "butcher_table";
  grid[12][12].nivel = 1; // R = 4.0

  grid[18][18].objeto = "tower";
  grid[18][18].nivel = 2; // R = 6.0 * 1.15 = 6.9

  grid[2][18].objeto = "nexus";
  grid[2][18].nivel = 3; // R = 5.0 * 1.30 = 6.5

  const spheres = InfluenceSphereSystem.rebuildSpheresFromWorld(grid);
  assert.equal(spheres.length, 4, "Deve indexar exatamente os 4 emissores ativos na grade");

  const totemSphere = spheres.find(s => s.objectId === "worship_totem");
  const butcherSphere = spheres.find(s => s.objectId === "butcher_table");
  const towerSphere = spheres.find(s => s.objectId === "tower");
  const nexusSphere = spheres.find(s => s.objectId === "nexus");

  assert.equal(totemSphere.radius, 3.5, "Totem Nv.1 deve ter raio 3.5 tiles");
  assert.equal(butcherSphere.radius, 4.0, "Mesa do Talho Nv.1 deve ter raio 4.0 tiles");
  assert.equal(towerSphere.radius, 6.9, "Torre Nv.2 deve expandir raio base 6.0 em +15% (6.9)");
  assert.equal(nexusSphere.radius, 6.5, "Nexus Nv.3 deve expandir raio base 5.0 em +30% (6.5)");

  // Influência no centro da Mesa do Talho (12, 12)
  const infCentroTalho = InfluenceSphereSystem.getInfluenceAt(12, 12);
  assert.equal(infCentroTalho.hasButcherAura, true, "Centro do Talho deve ativar aura da Missa do Talho");
  assert.equal(infCentroTalho.weight, 1.0, "Peso no centro exato deve ser 1.0");
  assert.equal(infCentroTalho.speedMultiplier, 1.5, "No centro do Talho o bônus de velocidade deve ser +50% (1.5x)");

  // Influência na metade do raio da Mesa do Talho (14, 12) -> dist = 2.0, R = 4.0 -> rawWeight = 0.5 -> smoothstep = 0.5
  const infMeioTalho = InfluenceSphereSystem.getInfluenceAt(14, 12);
  assert.equal(infMeioTalho.weight, 0.5, "Peso na metade do raio com smoothstep deve ser 0.5");
  assert.ok(
    infMeioTalho.speedMultiplier >= 1.25 && infMeioTalho.speedMultiplier <= 1.5,
    `Bônus de velocidade dentro do raio do Talho deve estar entre 1.25 e 1.50 (obtido: ${infMeioTalho.speedMultiplier})`
  );

  // Influência fora de qualquer esfera (0, 0)
  const infFora = InfluenceSphereSystem.getInfluenceAt(0, 0);
  assert.equal(infFora.weight, 0, "Fora do raio o peso deve ser 0");
  assert.equal(infFora.speedMultiplier, 1.0, "Fora do raio o multiplicador deve ser 1.0");

  // Teste de renderInfluenceOverlay em contexto 2D simulado
  let ellipsesDrawn = 0;
  const mockCtx = {
    save() {},
    restore() {},
    beginPath() {},
    ellipse() { ellipsesDrawn++; },
    fill() {},
    stroke() {},
    setLineDash() {}
  };
  const countDrawn = InfluenceSphereSystem.renderInfluenceOverlay(mockCtx, WorldSystem.gxToIso, { x: 0, y: 0, zoom: 1 }, { x: 12, y: 12 });
  assert.equal(countDrawn, 1, "Deve desenhar o anel rúnico para a célula emissora inspecionada (12, 12)");
  assert.ok(ellipsesDrawn >= 2, "Deve projetar elipses isométricas 2:1 no Canvas");

  // Integração real com AgentSystem: servo dentro da aura do Talho se move mais rápido que servo fora
  const servoComAura = {
    id: "servo_aura",
    nome: "Esfolador #1",
    tier: 2,
    x: 12,
    y: 12,
    tx: 15,
    ty: 12,
    homeX: 12,
    homeY: 12,
    vel: 1.0,
    estado: "ordem_mover",
    orderQueue: []
  };
  const servoSemAura = {
    id: "servo_normal",
    nome: "Esfolador #2",
    tier: 2,
    x: 0,
    y: 0,
    tx: 3,
    ty: 0,
    homeX: 0,
    homeY: 0,
    vel: 1.0,
    estado: "ordem_mover",
    orderQueue: []
  };
  const listaServos = [servoComAura, servoSemAura];
  atualizarAgentes(
    0.5,
    true,
    grid,
    listaServos,
    GameState,
    TIERS_EVOLUCAO,
    null,
    WorldSystem.isoX,
    WorldSystem.isoY,
    (id, g) => gridTemObjeto(id, g),
    (x, y, g) => ehCelulaCaminhavel(x, y, g),
    (x, y, g) => ehViaPreferencial(x, y, g)
  );
  const avancoComAura = servoComAura.x - 12;
  const avancoSemAura = servoSemAura.x - 0;
  assert.ok(avancoComAura > avancoSemAura * 1.35, `Servo sob aura do Talho deve avançar mais rápido (${avancoComAura} vs ${avancoSemAura})`);
  console.log("✔ [Fase II.A · InfluenceSphereSystem] Esferas radiais, smoothstep, overlay 2:1 e bônus real em servos validados.");
}

// 2. Fase II.B & II.C — Foreground Occlusion & Camera Cinematic Tweening (ForegroundLayerSystem)
{
  // 2.a Oclusão Dinâmica de Copas e Estruturas Altas
  AgentSystem.agents = [{ id: "cria_1", x: 10, y: 10, estado: "procurar" }];
  ForegroundLayerSystem.cursor = null;

  const alphaOcluidoArvore = ForegroundLayerSystem.getTileOcclusionAlpha(10, 10, "arvore_floresta_01");
  assert.equal(alphaOcluidoArvore, 0.35, "Árvore grande com servo sob a copa deve ter opacidade reduzida para 0.35");

  const alphaOcluidoTorre = ForegroundLayerSystem.getTileOcclusionAlpha(10, 10, "tower");
  assert.equal(alphaOcluidoTorre, 0.35, "Torre alta com servo sob seu perímetro deve ter opacidade 0.35");

  // Move o servo para longe (20, 20)
  AgentSystem.agents = [{ id: "cria_1", x: 20, y: 20, estado: "procurar" }];
  const alphaLivre = ForegroundLayerSystem.getTileOcclusionAlpha(10, 10, "arvore_floresta_01");
  assert.equal(alphaLivre, 1.0, "Árvore sem servos ou cursor próximos deve restaurar opacidade para 1.0");

  // Teste de transição parcial com lerpFactor
  AgentSystem.agents = [{ id: "cria_1", x: 10, y: 10, estado: "procurar" }];
  const alphaLerp = ForegroundLayerSystem.getTileOcclusionAlpha(10, 10, "arvore_floresta_01", { lerpFactor: 0.5 });
  assert.ok(alphaLerp > 0.35 && alphaLerp < 1.0, `Transição suave via lerp deve interpolar entre 1.0 e 0.35 (obtido: ${alphaLerp})`);

  // 2.b Gatilhos Atmosféricos de Foreground
  const triggers = ForegroundLayerSystem.initBiomeTriggers("dark_forest", 24);
  assert.equal(triggers.length, 4, "Deve inicializar 4 gatilhos atmosféricos nas bordas do bioma");
  const activeNearWest = ForegroundLayerSystem.updateTriggers(0.25, { x: 2, y: 12 });
  assert.ok(activeNearWest.length >= 1, "Deve ativar gatilho atmosférico quando ator se aproxima da borda oeste");

  // 2.c Camera Cinematic Tweening (easeInOutCubic)
  const cam = { x: 0, y: 0, zoom: 1.0 };
  ForegroundLayerSystem.tweenCameraTo(12, 6, 1.6, 1000, cam);

  // Avança 500ms (metade da duração -> easeInOutCubic(0.5) = 0.5)
  const midState = ForegroundLayerSystem.updateCameraTween(500, cam);
  assert.equal(midState.progress, 0.5, "Em 500ms de 1000ms o progresso deve ser 0.5");
  assert.equal(cam.zoom, 1.3, "Na metade do tween o zoom deve estar interpolado em 1.3");
  assert.equal(midState.active, true, "Tween ainda deve estar ativo em 50%");

  // Avança mais 500ms (1000ms -> completo)
  const endState = ForegroundLayerSystem.updateCameraTween(500, cam);
  assert.equal(endState.progress, 1.0, "Em 1000ms o progresso deve ser 1.0");
  assert.equal(cam.zoom, 1.6, "Ao final do tween o zoom deve atingir 1.6");
  assert.equal(endState.active, false, "Tween deve encerrar ao atingir 100%");
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(1), 1);

  console.log("✔ [Fase II.B & II.C · ForegroundLayerSystem] Oclusão dinâmica (0.35 / 1.0), triggers atmosféricos e tween de câmera validados.");
}

// 3. Fase III — Gerador Procedural Orgânico "Abyssal Veins" (AbyssalVeinsGenerator)
{
  const grid = criarGridVazio(24);

  // 3.a Expansão / Escultura do Ato I
  const resAto1 = AbyssalVeinsGenerator.carveBiomeExpansion("ATO_I", grid);
  assert.equal(resAto1.actId, "ATO_I");
  assert.ok(resAto1.clearings.length >= 4, "Deve esculpir clareira central, bordas e ramificações");
  assert.ok(resAto1.corridorsCarved >= 2, "Deve conectar as clareiras por corredores sinuosos");
  assert.ok(resAto1.veinsGrown > 0, "Deve propagar veias orgânicas pelo mapa");

  // 3.b Expansão para o Ato II (Distrito do Talho)
  const resAto2 = AbyssalVeinsGenerator.carveBiomeExpansion("ATO_II", grid);
  assert.equal(resAto2.actId, "ATO_II");
  assert.equal(gridTemObjeto("butcher_table", grid), true, "Expansão do Ato II deve manifestar a Mesa do Talho");
  assert.equal(gridTemObjeto("crypt", grid), true, "Expansão do Ato II deve manifestar Cripta");
  assert.equal(gridTemObjeto("sawmill", grid), true, "Expansão do Ato II deve manifestar Serraria/Câmara Rúnica");

  // 3.c Expansão para o Ato III (Fendas Astrais)
  const resAto3 = AbyssalVeinsGenerator.carveBiomeExpansion("ATO_III", grid);
  assert.equal(resAto3.actId, "ATO_III");
  assert.equal(gridTemObjeto("temple", grid), true, "Expansão do Ato III deve manifestar Templo Astral");
  assert.equal(gridTemObjeto("void_obelisk", grid), true, "Expansão do Ato III deve manifestar Obelisco do Vazio");
  assert.equal(gridTemObjeto("recurso_jazida_ouro_almas_1", grid), true, "Expansão do Ato III deve semear veias de essência");

  let countCorrupted = 0;
  for (let x = 0; x < 24; x++) {
    for (let y = 0; y < 24; y++) {
      if (grid[x][y].terreno === "corrupted_soil") countCorrupted++;
    }
  }
  assert.ok(countCorrupted > 30, "Expansão do Ato III deve esculpir solo corrompido nas fendas astrais");
  console.log("✔ [Fase III · AbyssalVeinsGenerator] Clareiras orgânicas, vias conectadas e expansões Ato I, II e III validadas.");
}

// 4. Fase IV.B — Sistema de Sub-Masmorras e Interiores Autolink (InteriorSubmapSystem + InspecaoModal)
{
  const grid = criarGridVazio(24);
  grid[11][11].objeto = "nexus";
  grid[11][11].terreno = "cobblestone";
  grid[8][8].objeto = "butcher_table";
  grid[8][8].terreno = "dirt";
  grid[4][4].objeto = "pine"; // objeto customizado no mapa externo para provar restauração 100%

  const outerAgents = [
    { id: "ext_servo_1", nome: "Serviçal Exterior #1", tier: 1, x: 5, y: 5, estado: "procurar" },
    { id: "ext_servo_2", nome: "Esfolador Exterior #2", tier: 2, x: 8, y: 9, estado: "procurar" }
  ];
  GameState.criaturas = outerAgents;

  // 4.a Detecção de Autolink Core
  const linkNexus = InteriorSubmapSystem.getAutolinkAt(11, 11, grid);
  assert.ok(linkNexus, "Deve detectar autolink no Nexus em (11, 11)");
  assert.equal(linkNexus.target, "nexus_blueprint");

  const linkTalho = InteriorSubmapSystem.getAutolinkAt(8, 8, grid);
  assert.ok(linkTalho, "Deve detectar autolink na Mesa do Talho em (8, 8)");
  assert.equal(linkTalho.target, "talho_blueprint");

  // 4.b Entrada na sub-masmorra do Talho (enterInterior)
  const enterRes = InteriorSubmapSystem.enterInterior(8, 8, grid, GameState.criaturas);
  assert.equal(enterRes.success, true, "enterInterior deve ter sucesso");
  assert.equal(InteriorSubmapSystem.isInsideSubmap, true, "isInsideSubmap deve ser true dentro da masmorra");
  assert.equal(enterRes.blueprintId, "talho_blueprint");
  assert.ok(InteriorSubmapSystem.outerWorldSnapshot, "outerWorldSnapshot deve armazenar o estado exterior");

  // Verifica que o mapa ativo agora contém a estrutura da sub-masmorra (paredes de osso, altar de sangue e servos internos)
  assert.equal(grid[12][12].objeto, "butcher_table", "Centro da sub-masmorra do Talho deve conter a bancada central");
  assert.equal(gridTemObjeto("bone_wall", grid), true, "Sub-masmorra deve ser delimitada por paredes de osso (bone_wall)");
  assert.equal(gridTemObjeto("blood_altar", grid), true, "Sub-masmorra do Talho deve conter altar de sangue interno");
  assert.equal(grid[4][4].objeto, null, "Árvore do mundo exterior não deve existir dentro da sub-masmorra");
  assert.ok(GameState.criaturas.some(c => c.id === "int_esfolador_1"), "Servos internos da sub-masmorra devem estar ativos");

  // 4.c Retorno ao Mundo Exterior (exitToOverworld)
  const exitRes = InteriorSubmapSystem.exitToOverworld(grid, GameState.criaturas);
  assert.equal(exitRes.success, true, "exitToOverworld deve ter sucesso");
  assert.equal(InteriorSubmapSystem.isInsideSubmap, false, "isInsideSubmap deve voltar para false");
  assert.equal(grid[11][11].objeto, "nexus", "Nexus exterior deve ser restaurado em (11, 11)");
  assert.equal(grid[8][8].objeto, "butcher_table", "Mesa do Talho exterior deve ser restaurada em (8, 8)");
  assert.equal(grid[4][4].objeto, "pine", "Árvore exterior em (4, 4) deve ser 100% restaurada");
  assert.equal(GameState.criaturas.length, 2, "Os 2 servos originais do mundo exterior devem ser restaurados");
  assert.equal(GameState.criaturas[0].id, "ext_servo_1", "Identidade do servo exterior preservada");

  // 4.d Validação dos botões no InspecaoModal ([🗝️ Adentrar Interior] e [🚪 Retornar ao Exterior])
  const mockElements = new Map();
  const getOrCreateEl = (id) => {
    if (!mockElements.has(id)) {
      mockElements.set(id, { id, innerHTML: "", textContent: "", style: {}, onclick: null });
    }
    return mockElements.get(id);
  };
  globalThis.document = {
    getElementById: (id) => getOrCreateEl(id)
  };

  abrirInspecaoCultural(11, 11, grid, CATALOGO, ORDENS, LORE_CULTURAL, TIERS_EVOLUCAO, GameState, GameState.criaturas);
  const acoesExteriorHtml = getOrCreateEl("inspAcoes").innerHTML;
  assert.ok(acoesExteriorHtml.includes("[🗝️ Adentrar Interior]"), "InspecaoModal deve exibir o botão [🗝️ Adentrar Interior] para estruturas com autolink");

  // Aciona o clique do botão de entrar no interior
  const btnAdentrar = getOrCreateEl("btnInspAdentrarInterior");
  assert.equal(typeof btnAdentrar.onclick, "function", "Botão de adentrar interior deve possuir handler onclick");
  btnAdentrar.onclick();
  assert.equal(InteriorSubmapSystem.isInsideSubmap, true, "Clicar em [🗝️ Adentrar Interior] deve entrar na sub-masmorra do Nexus");

  // Inspeciona dentro da sub-masmorra para verificar o botão [🚪 Retornar ao Exterior]
  abrirInspecaoCultural(12, 12, grid, CATALOGO, ORDENS, LORE_CULTURAL, TIERS_EVOLUCAO, GameState, GameState.criaturas);
  const acoesInteriorHtml = getOrCreateEl("inspAcoes").innerHTML;
  assert.ok(acoesInteriorHtml.includes("[🚪 Retornar ao Exterior]"), "InspecaoModal deve exibir o botão [🚪 Retornar ao Exterior] dentro da sub-masmorra");

  const btnRetornar = getOrCreateEl("btnInspRetornarExterior");
  assert.equal(typeof btnRetornar.onclick, "function", "Botão de retornar ao exterior deve possuir handler onclick");
  btnRetornar.onclick();
  assert.equal(InteriorSubmapSystem.isInsideSubmap, false, "Clicar em [🚪 Retornar ao Exterior] deve restaurar o mundo exterior");

  fecharInspecaoCultural();
  delete globalThis.document;

  console.log("✔ [Fase IV.B · InteriorSubmapSystem & InspecaoModal] Autolink Core, snapshot atômico, sub-masmorra e retorno ao exterior validados.");
}

// 5. Auditoria 3D — Tween de Câmera 3D, Rotação Q/E Suave (rotateLeft/rotateRight) e tweenToGrid
{
  // Configura stub leve do THREE para validação determinística do ThreeMapEngine em Node.js
  class Object3DStub {
    constructor() {
      this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.rotation = { x: 0, y: 0, z: 0 };
      this.scale = { x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.children = [];
      this.userData = {};
    }
    add(c) { if (c) { c.parent = this; this.children.push(c); } }
    remove(c) { const idx = this.children.indexOf(c); if (idx !== -1) this.children.splice(idx, 1); }
  }
  class GroupStub extends Object3DStub {}
  class MeshStub extends Object3DStub {
    constructor(geom, mat) {
      super();
      this.geometry = geom || { dispose() {} };
      this.material = mat || { transparent: false, opacity: 1.0, dispose() {} };
      this.isMesh = true;
    }
  }
  class ColorStub {
    constructor(hex = 0xffffff) { this.hex = hex; }
    setHex(h) { this.hex = h; return this; }
    clone() { return new ColorStub(this.hex); }
  }

  globalThis.THREE = {
    Object3D: Object3DStub,
    Group: GroupStub,
    Mesh: MeshStub,
    Color: ColorStub,
    RingGeometry: class { constructor(inner, outer) { this.inner = inner; this.outer = outer; } dispose() {} },
    CircleGeometry: class { constructor(radius) { this.radius = radius; } dispose() {} },
    BoxGeometry: class { dispose() {} },
    CylinderGeometry: class { dispose() {} },
    SphereGeometry: class { dispose() {} },
    OctahedronGeometry: class { dispose() {} },
    PlaneGeometry: class { rotateX() {} dispose() {} },
    MeshBasicMaterial: class { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} },
    MeshStandardMaterial: class { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} },
    PointLight: class extends Object3DStub { constructor(c, i, d) { super(); this.color = new ColorStub(c); this.intensity = i; this.distance = d; } },
    DoubleSide: 2,
    AdditiveBlending: 2
  };

  ThreeMapEngine.scene = new GroupStub();
  ThreeMapEngine.edificiosGroup = new GroupStub();
  ThreeMapEngine.collidersGroup = new GroupStub();
  ThreeMapEngine.criaturasGroup = new GroupStub();
  ThreeMapEngine.influenceRingsGroup = new GroupStub();
  ThreeMapEngine.scene.add(ThreeMapEngine.influenceRingsGroup);
  ThreeMapEngine.isInitialized = true;

  const startYaw = ThreeMapEngine.targetYaw;
  ThreeMapEngine.rotateLeft();
  assert.equal(ThreeMapEngine.isTweeningRotation, true, "rotateLeft() deve ativar isTweeningRotation");
  assert.ok(Math.abs(ThreeMapEngine.targetYaw - (startYaw - Math.PI / 4)) < 1e-6, "rotateLeft() deve reduzir targetYaw em PI/4 (45 graus)");

  // Avança metade do tween de rotação (210ms de 420ms -> easeInOutCubic(0.5) = 0.5)
  ThreeMapEngine._updateCameraTween3D(210);
  const expectedMidYaw = startYaw - (Math.PI / 8);
  assert.ok(Math.abs(ThreeMapEngine.currentYaw - expectedMidYaw) < 1e-4, "Na metade do tween o currentYaw deve estar interpolado em 50%");

  // Conclui o tween de rotação
  ThreeMapEngine._updateCameraTween3D(210);
  assert.equal(ThreeMapEngine.isTweeningRotation, false, "Ao concluir o tween, isTweeningRotation deve voltar a false");
  assert.ok(Math.abs(ThreeMapEngine.currentYaw - (startYaw - Math.PI / 4)) < 1e-6, "currentYaw final deve atingir exatamente targetYaw");

  // Testa rotateRight() e tweenToGrid(11, 11)
  ThreeMapEngine.rotateRight();
  ThreeMapEngine._updateCameraTween3D(420);
  assert.ok(Math.abs(ThreeMapEngine.currentYaw - startYaw) < 1e-6, "rotateRight() deve restaurar o ângulo original após 420ms");

  ThreeMapEngine.targetCenter = { x: -120, y: 0, z: -120 };
  ThreeMapEngine.zoom = 1.0;
  ThreeMapEngine.tweenToGrid(11, 11, 1.4, 600);
  ThreeMapEngine._updateCameraTween3D(300);
  assert.ok(ThreeMapEngine.zoom > 1.15 && ThreeMapEngine.zoom < 1.25, "tweenToGrid deve interpolar zoom suavemente em 50%");
  ThreeMapEngine._updateCameraTween3D(300);
  const wpos11 = ThreeMapEngine.gridToWorld(11, 11, 0);
  assert.equal(ThreeMapEngine.targetCenter.x, wpos11.x, "tweenToGrid deve centralizar X em (11,11)");
  assert.equal(ThreeMapEngine.targetCenter.z, wpos11.z, "tweenToGrid deve centralizar Z em (11,11)");
  assert.equal(ThreeMapEngine.zoom, 1.4, "tweenToGrid deve atingir targetZoom 1.4");
  console.log("✔ [Auditoria 3D · Câmera & Rotação] rotateLeft, rotateRight e tweenToGrid com easeInOutCubic validados.");
}

// 6. Auditoria de Clique em Estruturas Multi-Tile, Pulso Elástico 3D, Anel 3D e Visor de Essência (3 Abas)
{
  const grid = criarGridVazio(24);
  // Assenta uma estrutura emissora 2x2 ancorada em (9, 9) com células periféricas bloqueadas em (10, 9), (9, 10), (10, 10)
  grid[9][9].objeto = "butcher_table";
  grid[9][9].nivel = 1;
  grid[10][9] = { terreno: "cobblestone", objeto: null, bloqueado: true, ancora: { x: 9, y: 9 }, nivel: 1 };
  grid[9][10] = { terreno: "cobblestone", objeto: null, bloqueado: true, ancora: { x: 9, y: 9 }, nivel: 1 };
  grid[10][10] = { terreno: "cobblestone", objeto: null, bloqueado: true, ancora: { x: 9, y: 9 }, nivel: 1 };

  ThreeMapEngine.syncGrid(grid);

  const mockElements = new Map();
  const getOrCreateEl = (id) => {
    if (!mockElements.has(id)) {
      mockElements.set(id, {
        id,
        innerHTML: "",
        textContent: "",
        style: {},
        onclick: null,
        classList: {
          classes: new Set(),
          toggle(cls, force) {
            if (force) this.classes.add(cls);
            else this.classes.delete(cls);
          },
          contains(cls) { return this.classes.has(cls); }
        }
      });
    }
    return mockElements.get(id);
  };
  globalThis.document = {
    getElementById: (id) => getOrCreateEl(id)
  };

  // 6.a Clique na célula periférica (10, 10) com ferramenta "zoom" (Lupa/Mão) ou "pintar" deve resolver para a raiz (9, 9)
  const rootRes = resolveRootCell(10, 10, grid);
  assert.equal(rootRes.rootGx, 9, "resolveRootCell(10, 10) deve resolver X para a âncora 9");
  assert.equal(rootRes.rootGy, 9, "resolveRootCell(10, 10) deve resolver Y para a âncora 9");

  let inspecionadoEm = null;
  const resClickPintar = aplicarPincel(10, 10, "pintar", "shack", 1, "todas", grid, CATALOGO, {
    abrirInspecaoCultural: (rx, ry) => {
      inspecionadoEm = { x: rx, y: ry };
      abrirInspecaoCultural(rx, ry, grid, CATALOGO, ORDENS, LORE_CULTURAL, TIERS_EVOLUCAO, GameState, GameState.criaturas);
    },
    fecharInspecaoCultural,
    threeMapEngine: ThreeMapEngine
  });

  assert.equal(resClickPintar.action, "inspect", "Clicar em estrutura existente no modo 'pintar' deve inspecionar em vez de bloquear");
  assert.deepEqual(inspecionadoEm, { x: 9, y: 9 }, "Clique na periferia (10, 10) deve abrir inspeção na raiz (9, 9)");
  assert.deepEqual(getCelulaInspecionada(), { x: 9, y: 9 }, "celulaInspecionada deve apontar para (9, 9)");

  // 6.b Verifica Pulsação Elástica 3D (triggerBuildingPulse) e Anel 3D (setSelectedCell)
  assert.equal(ThreeMapEngine.activePulses.has("9,9"), true, "triggerBuildingPulse deve registrar pulso elástico 3D em (9, 9)");
  const meshTalho = ThreeMapEngine._obterEdificioMesh(9, 9);
  assert.ok(meshTalho, "Malha 3D do edifício em (9, 9) deve existir no ThreeMapEngine");
  ThreeMapEngine._atualizarPulsosEdificios3D(0.16); // metade de 320ms -> pico elástico 1.15x
  assert.ok(meshTalho.scale.x > 1.10, `Escala 3D durante o pulso deve expandir elasticamente (obtido: ${meshTalho.scale.x})`);
  ThreeMapEngine._atualizarPulsosEdificios3D(0.16); // fim de 320ms -> restaura 1.0x
  assert.ok(Math.abs(meshTalho.scale.x - 1.0) < 1e-4, "Escala 3D após 320ms deve retornar a 1.0");

  assert.ok(ThreeMapEngine.activeInfluenceRing, "setSelectedCell(9, 9) deve criar o Anel 3D de Esfera de Influência");
  assert.equal(ThreeMapEngine.activeInfluenceRing.position.y, 0.35, "Anel 3D deve flutuar em y = 0.35");
  assert.equal(ThreeMapEngine.activeInfluenceRing.userData.colorHex, 0xdc2626, "Mesa do Talho deve projetar anel carmesim (0xdc2626)");
  assert.equal(ThreeMapEngine.activeInfluenceRing.userData.radius, 4.0, "Raio do anel 3D do Talho deve ser 4.0 tiles");

  // 6.c Verifica as 3 Abas do Visor de Essência ([📡 SINAIS], [📜 REGISTRO], [⚔️ ORDENS]) e Aura Ativa
  const auraTxt = getOrCreateEl("inspAuraAtiva").textContent;
  assert.ok(auraTxt.includes("Aura: Frenesi Visceral +25% (Raio 4.0m)"), `Aba SINAIS deve exibir a Aura ativa formatada (obtido: ${auraTxt})`);
  assert.equal(getAbaInspecaoAtiva(), "sinais", "Aba padrão ao abrir deve ser 'sinais'");

  getOrCreateEl("btnInspTabRegistro").onclick();
  assert.equal(getAbaInspecaoAtiva(), "registro", "Clicar na aba REGISTRO deve alternar para 'registro'");
  assert.equal(getOrCreateEl("inspPaneRegistro").style.display, "block", "Painel REGISTRO deve ficar visível");

  getOrCreateEl("btnInspTabOrdens").onclick();
  assert.equal(getAbaInspecaoAtiva(), "ordens", "Clicar na aba ORDENS deve alternar para 'ordens'");
  assert.equal(getOrCreateEl("inspPaneOrdens").style.display, "block", "Painel ORDENS deve ficar visível");

  // 6.d Clique em chão vazio no modo "zoom" deve fechar a inspeção e remover o anel 3D
  const resClickVazio = aplicarPincel(2, 2, "zoom", "shack", 1, "todas", grid, CATALOGO, {
    abrirInspecaoCultural,
    fecharInspecaoCultural,
    threeMapEngine: ThreeMapEngine
  });
  assert.equal(resClickVazio.action, "deselect", "Clicar em chão vazio no modo 'zoom' deve desmarcar");
  assert.equal(ThreeMapEngine.activeInfluenceRing, null, "Anel 3D deve ser removido ao clicar no vazio");

  delete globalThis.document;
  console.log("✔ [Auditoria 3D · Seleção Multi-Tile, Pulso 3D, Anel 3D & Abas do Visor] Validados com precisão.");
}

// 7. Auditoria 3D — Oclusão Dinâmica 3D (_atualizarOclusao3D) nos Materiais das Malhas 3D
{
  const grid = criarGridVazio(24);
  grid[14][14].objeto = "arvore_floresta_01";
  ThreeMapEngine.syncGrid(grid);

  const meshArvore = ThreeMapEngine._obterEdificioMesh(14, 14);
  assert.ok(meshArvore, "Malha 3D da árvore em (14, 14) deve existir");

  // Posiciona um servo atrás/sob a árvore em (14, 14)
  GameState.criaturas = [{ id: "servo_oclusao", x: 14, y: 14, estado: "procurar" }];
  AgentSystem.agents = GameState.criaturas;
  ThreeMapEngine._atualizarOclusao3D();

  assert.equal(meshArvore.material.transparent, true, "Material 3D da árvore ocluída deve ativar transparent = true");
  assert.equal(meshArvore.material.opacity, 0.35, "Material 3D da árvore ocluída deve reduzir opacity para 0.35");

  // Move o servo para longe (2, 2) e verifica restauração para 1.0
  GameState.criaturas = [{ id: "servo_oclusao", x: 2, y: 2, estado: "procurar" }];
  AgentSystem.agents = GameState.criaturas;
  ThreeMapEngine.mouseGrid = { x: -1, y: -1 };
  ThreeMapEngine._atualizarOclusao3D();

  assert.equal(meshArvore.material.opacity, 1.0, "Material 3D da árvore livre deve restaurar opacity para 1.0");
  console.log("✔ [Auditoria 3D · Oclusão Dinâmica] Opacidade 0.35 e restauração 1.0 nas malhas 3D validadas.");
}

// 8. Auditoria de Presets Orgânicos (PresetSystem + AbyssalVeinsGenerator)
{
  const grid = criarGridVazio(24);
  aplicarPreset("dark_forest", grid, 24);

  assert.equal(grid[11][11].objeto, "poi_nucleo_senhorial_era1_nv1", "Núcleo Central preservado em [11,11]");
  assert.equal(grid[8][11].objeto, "cabana_pioneira_floresta", "Cabana Pioneira 2x2 preservada e ancorada em [8,11]");
  assert.equal(grid[9][11].bloqueado, true, "Célula [9,11] bloqueada pela pegada 2x2 da cabana");
  assert.equal(grid[13][11].objeto, "shrine", "Totem preservado em [13,11]");
  assert.equal(grid[3][3].objeto, "coffin", "Esquife de Transição preservado em [3,3]");

  // Verifica que o AbyssalVeinsGenerator esculpiu veias com metadado viaId conectando [3,3] a [9,11] e [13,11]
  let countViasEsculpidas = 0;
  for (let x = 0; x < 24; x++) {
    for (let y = 0; y < 24; y++) {
      if (grid[x][y].viaId) countViasEsculpidas++;
    }
  }
  assert.ok(countViasEsculpidas >= 12, `aplicarPreset('dark_forest') deve esculpir veias orgânicas via AbyssalVeinsGenerator (obtido: ${countViasEsculpidas} células)`);
  console.log("✔ [Auditoria Presets · Veias Abissais Orgânicas] Integração em aplicarPreset('dark_forest') validada.");
}

// 9. Auditoria Touch iPad/iPhone — Isolamento de Clique Vazio & Disco Radial Glassmórfico (RadialTouchMenu)
{
  assert.equal(EngineRegistry.get("RadialTouchMenu"), RadialTouchMenu, "RadialTouchMenu deve estar registrado no EngineRegistry");

  GameState.criaturas = [];
  const grid = criarGridVazio(24);
  // Assenta estrutura 2x2 em (8, 8) com periferia ancorada em (9, 9)
  grid[8][8].objeto = "butcher_table";
  grid[9][9].bloqueado = true;
  grid[9][9].ancora = { x: 8, y: 8 };

  // 9.a Classificação estrita: Clique Vazio (2, 2) vs Item do Cenário Periférico (9, 9)
  const tapVazio = classifyGridTap(2, 2, grid, CATALOGO, []);
  assert.equal(tapVazio.isEmptyGround, true, "Célula (2,2) deve ser classificada como Clique Vazio estrito");
  assert.equal(tapVazio.hasScenarioItem, false, "Célula (2,2) não deve possuir item de cenário");

  const tapEstrutura = classifyGridTap(9, 9, grid, CATALOGO, []);
  assert.equal(tapEstrutura.isEmptyGround, false, "Periferia ancorada (9,9) não é chão vazio");
  assert.equal(tapEstrutura.hasScenarioItem, true, "Periferia ancorada (9,9) deve resolver para item de cenário");
  assert.equal(tapEstrutura.rootGx, 8, "Periferia (9,9) deve resolver rootGx = 8");
  assert.equal(tapEstrutura.rootGy, 8, "Periferia (9,9) deve resolver rootGy = 8");
  assert.equal(tapEstrutura.objetoId, "butcher_table", "Deve identificar butcher_table na raiz");

  // 9.b Ciclo do Disco Radial: Long-Press / openAt, Orbe Maior (Mão ⇄ Último Seletor), Ordens, Criaturas, Coração e Centro
  const actionsTriggered = [];
  RadialTouchMenu.init({
    onSelectPrimaryTool: (tool, tileId) => actionsTriggered.push({ type: "primary", tool, tileId }),
    onOpenOrdens: (ctx) => actionsTriggered.push({ type: "ordens", rootGx: ctx.rootGx }),
    onOpenCriaturas: () => actionsTriggered.push({ type: "criaturas" }),
    onOpenCoracao: () => actionsTriggered.push({ type: "coracao" }),
    onCenterCamera: (ctx) => actionsTriggered.push({ type: "centro", rootGx: ctx.rootGx })
  });

  // Registra o último seletor aplicado (ex: pintar com 'butcher_table') e volta para Mão ('cursor')
  RadialTouchMenu.recordAppliedSelector("pintar", "butcher_table", "Mesa do Talho");
  RadialTouchMenu.syncToolDisplay("cursor");

  // Abre o Disco Radial segurando no item em (9, 9)
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  assert.equal(RadialTouchMenu.isOpen(), true, "Disco Radial deve estar aberto após openAt");

  // Clicar no Orbe Maior (Topo) deve alternar de Mão ('cursor') para o Último Seletor Aplicado ('pintar' + 'butcher_table') e fechar o disco
  RadialTouchMenu.executeAction("primary");
  assert.equal(RadialTouchMenu.isOpen(), false, "Disco Radial deve fechar após acionar o Orbe Maior");
  assert.equal(actionsTriggered[0].type, "primary");
  assert.equal(actionsTriggered[0].tool, "pintar", "Orbe Maior deve restaurar o último seletor ('pintar')");
  assert.equal(actionsTriggered[0].tileId, "butcher_table", "Orbe Maior deve preservar o último bloco ('butcher_table')");

  // Clicar novamente no Orbe Maior deve alternar de volta para a Mão Soberana ('cursor')
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  RadialTouchMenu.executeAction("primary");
  assert.equal(actionsTriggered[1].tool, "cursor", "Segundo toque no Orbe Maior deve retornar para a Mão Soberana ('cursor')");

  // Verifica Orbes: Ordens (Direita 1), Criaturas (Direita 2), Coração (Sul) e Centro (Meio)
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  RadialTouchMenu.executeAction("ordens");
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  RadialTouchMenu.executeAction("criaturas");
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  RadialTouchMenu.executeAction("coracao");
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  RadialTouchMenu.executeAction("centro");

  assert.deepEqual(
    actionsTriggered.slice(2).map(a => a.type),
    ["ordens", "criaturas", "coracao", "centro"],
    "Todos os orbes radiais (Ordens, Criaturas, Coração e Centro) devem disparar suas ações isoladas"
  );

  // 9.c Clique Vazio enquanto o Disco Radial está aberto deve fechá-lo sem vazar estado
  RadialTouchMenu.openAt(320, 400, tapEstrutura);
  assert.equal(RadialTouchMenu.isOpen(), true);
  const resIsolado = aplicarPincel(2, 2, "cursor", "shack", 1, "todas", grid, CATALOGO, {
    threeMapEngine: ThreeMapEngine
  });
  assert.equal(resIsolado.isEmptyGround, true, "Toque em chão vazio deve retornar isEmptyGround = true");
  assert.equal(RadialTouchMenu.isOpen(), false, "Toque em chão vazio deve recolher o Disco Radial automaticamente");

  console.log("✔ [Auditoria Touch iPad/iPhone · Isolamento de Clique Vazio & Disco Radial Glassmórfico] Validados com 100% de precisão.");
}

console.log("=== TODOS OS TESTES E2E DO PLANO MASTER NECRO PASSARAM COM 100% DE SUCESSO! ===");
