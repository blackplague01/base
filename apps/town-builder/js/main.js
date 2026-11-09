/**
 * VOID_OS Town Builder - Main Entrypoint
 * Orquestração dos Subsistemas Canônicos, Loop 60 FPS e Bootstrap da Aplicação.
 * Protocolo do Arquiteto do Vazio.
 */

import { EngineRegistry } from "./core/EngineRegistry.js";
import { SoundSystem } from "./core/SoundSystem.js";
import { NotificationHub } from "./core/NotificationHub.js";
import { manifestService } from "./core/VoidManifestService.js";
import { CharacterSystem3D } from "./engine/CharacterSystem3D.js";
import {
  GameState,
  MAX_CRIATURAS,
  TIERS_EVOLUCAO,
  BIOMAS_INICIAIS,
  biomaInicialDesbloqueado,
  lerMetaConquistas,
  sincronizarMetaConquistas,
  resetarEstadoJogo,
  zerarEstado,
  salvarEstadoJogo,
  carregarEstadoJogo,
  carregarEstadoJogoAsync,
  forcarSalvarEstadoImediato
} from "./core/GameState.js";
import { VoidStorage } from "./core/VoidStorage.js";
import { PathfinderSystem } from "./engine/PathfinderSystem.js";
import { MAX_PARTICULAS, particlePool, spawnParticula, contarParticulasAtivas, atualizarParticulas, renderizarParticulas } from "./core/ParticlePool.js";
import { ORDENS } from "./data/DB_Ordens.js";
import { TOMOS } from "./data/DB_Tomos.js";
import { CATALOGO } from "./data/DB_Catalogo.js";
import { LORE_CULTURAL, SUSSURROS_CANONICOS } from "./data/DB_Lore.js";
import { WorldSystem,
  GRID_SIZE,
  TILE_W,
  TILE_H,
  STORAGE_KEY,
  isoX,
  isoY,
  screenToIso,
  ehCelulaCaminhavel,
  ehViaPreferencial,
  gridTemObjeto,
  salvarNoStorage,
  carregarDoStorage,
  atualizarRegeneracaoFlora
} from "./engine/WorldSystem.js";
import { FBXModelManager } from "./engine/FBXModelManager.js";
import { ThreeMapEngine } from "./engine/ThreeMapEngine.js";
import {
  VoidParticleEngine3D,
  createParticleSystem,
  updateParticleSystems,
  BENCHMARK_CONFIG,
  runParticleBenchmark
} from "./engine/ThreeParticleShaderSystem.js";
import { DebugSystem } from "./engine/DebugSystem.js";
import { DungeonStudioModule } from "./engine/DungeonStudioModule.js";
import { AtlasCache } from "./engine/AtlasCache.js";
import { BloodCupLoading } from "./ui/BloodCupLoading.js";
import {
  desenharTileTerrenoVetorial,
  desenharTileTerreno,
  desenharObjetoVetorial,
  desenharObjetoPixelArt,
  desenharBordaAbismo,
  desenharReticulaCursor,
  renderizarIluminacaoNoite,
  atualizarFauna,
  renderizarFauna,
  renderizarCamadasAvancadas
} from "./engine/RenderSystem.js";
import { InfluenceSphereSystem } from "./engine/InfluenceSphereSystem.js";
import { ForegroundLayerSystem } from "./engine/ForegroundLayerSystem.js";
import { AbyssalVeinsGenerator } from "./engine/AbyssalVeinsGenerator.js";
import { InteriorSubmapSystem } from "./engine/InteriorSubmapSystem.js";
import {
  buscarRecursoParaTier,
  sincronizarAgentesComReino,
  evoluirCriatura,
  recrutarCriatura,
  comprarCriatura,
  calcularCapacidadeHabitacional,
  atualizarAgentes,
  desenharAgenteColono
} from "./engine/AgentSystem.js";
import { JobBoard } from "./engine/JobBoard.js";
import {
  touchState,
  STICK_MAX_RADIUS,
  atualizarVirtualStickMovement,
  obterPosicaoRelativa,
  floodFillTerreno,
  aplicarPincel,
  normalizarFootprint,
  classifyGridTap
} from "./input/TouchHandler.js";
import { RadialTouchMenu } from "./ui/RadialTouchMenu.js";
import {
  dispararSussurro,
  dispararSussurroAleatorio,
  atualizarHUDTotais,
  atualizarHud,
  atualizarBotoesHistorico,
  montarCatalogoUI,
  sincronizarAbasCategoria,
  sincronizarAbasAtos,
  getFiltroAtoGlobal,
  setFiltroAtoGlobal,
  atualizarPainelDetalhesBloco,
  atualizarBotoesFerramentas,
  alternarTamanhoPincel,
  renderizarPainelMutacao,
  renderizarPainelTomos,
  renderizarPainelTelemetria,
  renderizarPainelObjetivos,
  consagrarTomo,
  abrirDrawer,
  fecharDrawer
} from "./ui/DrawerUI.js";
import {
  abrirInspecaoCultural,
  fecharInspecaoCultural,
  aprimorarEdificio,
  demolirTileInspecionado,
  getCelulaInspecionada,
  setCelulaInspecionada
} from "./ui/InspecaoModal.js";
import { aplicarPreset, aplicarMapaPersistenteNoGrid } from "./ui/PresetSystem.js";

// ESTADO GLOBAL DO AMBIENTE
const isMobile = typeof navigator !== "undefined" && (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (typeof window !== "undefined" && window.innerWidth < 840));

let grid = [];
let historico = [];
let historicoRefazer = [];
const MAX_HISTORICO = 30;

const camera = {
  x: 0,
  y: 0,
  zoom: isMobile ? 0.85 : 1.0,
  arrastando: false,
  inicioMouseX: 0,
  inicioMouseY: 0,
  cameraInicioX: 0,
  cameraInicioY: 0
};

let ferramentaAtual = "cursor";
let tamanhoPincel = 1;
let tileSelecionado = "shack";
let rotacaoConstrucao = 0; // Orientação Y da estrutura (0°, 90°, 180°, 270°)
let categoriaAtual = "infra";
let filtroCamada = "todas";
let animacoesAtivas = true;
let modoNoiteManual = null; // null = Ciclo Cósmico Auto, true = Noite forçada, false = Dia forçado
let modoNoite = false;
let opacidadeNoiteAtual = 0;
let modoRaioX = false;
let tempoGlobal = 0;
let fps = 60;
let ultimoTempoFps = typeof performance !== "undefined" ? performance.now() : 0;
let contagemQuadros = 0;
let ultimoTilesVisiveis = 576;
let mouseGridX = -1;
let mouseGridY = -1;
let clicando = false;
let tempoUltimoSussurro = 0;
const contadorIdRef = { val: 1 };

// ESTADO DO NEXUS DE PAUSA & ALÍVIO DE GPU
let jogoPausado = false;
let pausaPorPerdaFoco = false;
let despertou = false;
let jogoIniciado = false;
let carregamentoConcluido = false;
let emTransicaoMapa = false;

// REGISTRO DE SUBSISTEMAS NO ENGINEREGISTRY
EngineRegistry.register("World", WorldSystem);
if (typeof window !== "undefined") {
  window.GameState = GameState;
  window.CATALOGO = CATALOGO;
  window.EngineRegistry = EngineRegistry;
}
EngineRegistry.register("Atlas", AtlasCache);
EngineRegistry.register("GameState", GameState);
EngineRegistry.register("JobBoard", JobBoard);
EngineRegistry.register("ParticlePool", { pool: particlePool, spawn: spawnParticula, count: contarParticulasAtivas });
EngineRegistry.register("ShaderParticles", {
  engine: VoidParticleEngine3D,
  createParticleSystem,
  updateParticleSystems,
  BENCHMARK_CONFIG,
  runParticleBenchmark
});
if (typeof window !== "undefined") {
  window.VoidParticleEngine3D = VoidParticleEngine3D;
}
EngineRegistry.register("Touch", touchState);
EngineRegistry.register("Sound", SoundSystem);
EngineRegistry.register("NotificationHub", NotificationHub);
EngineRegistry.register("InfluenceSphere", InfluenceSphereSystem);
EngineRegistry.register("influenceSphere", InfluenceSphereSystem);
EngineRegistry.register("ForegroundLayer", ForegroundLayerSystem);
EngineRegistry.register("foregroundLayer", ForegroundLayerSystem);
EngineRegistry.register("AbyssalVeins", AbyssalVeinsGenerator);
EngineRegistry.register("abyssalVeins", AbyssalVeinsGenerator);
EngineRegistry.register("InteriorSubmap", InteriorSubmapSystem);
EngineRegistry.register("interiorSubmap", InteriorSubmapSystem);
EngineRegistry.register("PauseManager", {
  isPausado: () => jogoPausado || emTransicaoMapa || !despertou,
  isJogoPausado: () => jogoPausado,
  isEmTransicao: () => emTransicaoMapa,
  isDespertou: () => despertou
});

// SETUP DO CANVAS
const canvas = typeof document !== "undefined" ? document.getElementById("isometricCanvas") : null;
const ctx = null; // Canvas dedicado ao Trono 3D Isométrico Soberano do ThreeMapEngine
const embrulho = typeof document !== "undefined" ? document.getElementById("canvasEmbrulho") : null;
const stickContainer = typeof document !== "undefined" ? document.getElementById("touchStickContainer") : null;
const stickKnob = typeof document !== "undefined" ? document.getElementById("touchStickKnob") : null;

function ajustarTamanhoCanvas() {
  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.updateCameraProjection();
  }
}

function centralizarCamera(vibrar = false) {
  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.centerCamera();
  }
  camera.zoom = isMobile ? 0.85 : 1.0;
  atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
  if (vibrar && typeof navigator !== "undefined" && navigator.vibrate) {
    try { navigator.vibrate(15); } catch (e) {}
  }
}

function salvarHistorico() {
  if (historico.length >= MAX_HISTORICO) historico.shift();
  historico.push(JSON.stringify(grid));
  historicoRefazer = [];
  salvarNoStorage(grid, STORAGE_KEY);
  PathfinderSystem.sincronizarGrade(grid);
  sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE);
  atualizarBotoesHistorico(historico, historicoRefazer);
  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.syncGrid(grid);
  }
}

function desfazer() {
  if (historico.length > 1) {
    const atual = historico.pop();
    historicoRefazer.push(atual);
    const anterior = historico[historico.length - 1];
    grid = JSON.parse(anterior);
    salvarNoStorage(grid, STORAGE_KEY);
    PathfinderSystem.sincronizarGrade(grid);
    sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE);
    atualizarBotoesHistorico(historico, historicoRefazer);
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.syncGrid(grid);
    }
    dispararSussurro("A realidade recua sob a Vontade do Lorde.");
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
  }
}

function refazer() {
  if (historicoRefazer.length > 0) {
    const proximo = historicoRefazer.pop();
    historico.push(proximo);
    grid = JSON.parse(proximo);
    salvarNoStorage(grid, STORAGE_KEY);
    PathfinderSystem.sincronizarGrade(grid);
    sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE);
    atualizarBotoesHistorico(historico, historicoRefazer);
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.syncGrid(grid);
    }
    dispararSussurro("A Vontade avança: reconstrução consolidada.");
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
  }
}

function alternarModoRaioX() {
  modoRaioX = !modoRaioX;
  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.setXRayMode(modoRaioX);
  }
  const b1 = document.getElementById("btnRaioX");
  const b2 = document.getElementById("btnRaioXMobile");
  const b3 = document.getElementById("btnMapaRaioX");
  const b4 = document.getElementById("btnFerramentaRaioX");
  if (b1) { b1.classList.toggle("ativo", modoRaioX); b1.textContent = modoRaioX ? "💀 Raio-X: ON" : "💀 Raio-X: OFF"; }
  if (b2) { b2.classList.toggle("ativo", modoRaioX); b2.textContent = modoRaioX ? "💀 Raio-X: ON" : "💀 Raio-X: OFF"; }
  if (b3) { b3.classList.toggle("ativo", modoRaioX); }
  if (b4) { b4.classList.toggle("ativo", modoRaioX); b4.textContent = modoRaioX ? "💀 Visão Raio-X: ON" : "💀 Visão Raio-X: OFF"; }
  dispararSussurro(modoRaioX ? "Visão espectral ativada: estruturas se tornam etéreas." : "Visão corpórea restaurada.");
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
}

function alternarAudio() {
  SoundSystem.iniciar();
  const mutado = SoundSystem.toggleMute();
  const rotulo = mutado ? "🔇 Som: OFF" : "🔊 Som: ON";
  const icone = mutado ? "🔇" : "🔊";

  const b1 = document.getElementById("btnAudio");
  const b2 = document.getElementById("btnAudioMobile");
  const b3 = document.getElementById("btnMapaAudio");
  const bTopo = document.getElementById("btnAudioTopo");

  if (b1) { b1.classList.toggle("ativo", !mutado); b1.textContent = rotulo; }
  if (b2) { b2.classList.toggle("ativo", !mutado); b2.textContent = rotulo; }
  if (b3) { b3.classList.toggle("ativo", !mutado); b3.textContent = icone; }
  if (bTopo) { bTopo.classList.toggle("ativo", !mutado); bTopo.textContent = rotulo; }

  dispararSussurro(mutado ? "Silêncio do Vazio: ecos sonoros contidos." : "Sinfonia Arcana: sintetizador ativado.");
  if (!mutado) SoundSystem.playClick();
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
}

function alternarNoite() {
  SoundSystem.playClick();
  if (modoNoiteManual === null) {
    modoNoiteManual = true; // Força Noite
  } else if (modoNoiteManual === true) {
    modoNoiteManual = false; // Força Dia
  } else {
    modoNoiteManual = null; // Retorna para Ciclo Cósmico Auto
  }

  const b1 = document.getElementById("btnNoite");
  const b2 = document.getElementById("btnNoiteMobile");
  let label = "⏳ Ciclo: AUTO";
  let classeAtivo = false;

  if (modoNoiteManual === true) {
    label = "🌙 Noite: ON";
    classeAtivo = true;
    modoNoite = true;
    dispararSussurro("Ciclo Cósmico: Noite perpétua invocada.");
  } else if (modoNoiteManual === false) {
    label = "☀️ Dia: FIXO";
    classeAtivo = false;
    modoNoite = false;
    dispararSussurro("Ciclo Cósmico: Luz permanente fixada.");
  } else {
    label = "⏳ Ciclo: AUTO";
    classeAtivo = false;
    dispararSussurro("Ciclo Cósmico: Ritmo natural do Vazio restaurado.");
  }

  if (b1) { b1.classList.toggle("ativo", classeAtivo); b1.textContent = label; }
  if (b2) { b2.classList.toggle("ativo", classeAtivo); b2.textContent = label; }
}

function definirFiltroCamada(camada) {
  filtroCamada = camada;
  document.querySelectorAll(".btn-camada-filtro").forEach((btn) => {
    btn.classList.toggle("ativa", btn.dataset.camada === camada);
  });
  const lbl = document.getElementById("filtroCamadaLabel");
  if (lbl) lbl.textContent = camada.toUpperCase();
  const titulos = { todas: "Todas as Camadas", terreno: "Apenas Terreno / Solo", objetos: "Apenas Estruturas / Prédios" };
  dispararSussurro(`Filtro de Edição ativo: ${titulos[camada] || camada}`);
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
}

function girarOrientacaoConstrucao() {
  rotacaoConstrucao = (rotacaoConstrucao + 90) % 360;
  if (ThreeMapEngine && ThreeMapEngine.isInitialized) {
    ThreeMapEngine.setCursorRotation(rotacaoConstrucao);
  }
  const el = document.getElementById("rotacaoGrausIndicador");
  if (el) el.textContent = `${rotacaoConstrucao}°`;
  SoundSystem.playClick();
  atualizarCursorTresD();
  dispararSussurro(`Orientação de construção ajustada: ${rotacaoConstrucao}°`);
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
}

function atualizarCursorTresD(gx = mouseGridX, gy = mouseGridY) {
  if (!ThreeMapEngine || !ThreeMapEngine.isInitialized) return;

  ThreeMapEngine.setCursorRotation(rotacaoConstrucao);

  if (ferramentaAtual !== "pintar") {
    ThreeMapEngine.setCursorFootprint(1, 1, 'valid');
    return;
  }

  const def = CATALOGO[tileSelecionado];
  if (!def || def.tipo === "terreno") {
    ThreeMapEngine.setCursorFootprint(1, 1, 'valid');
    return;
  }

  const fp = (window.VoidManifestService && window.VoidManifestService.getFootprint)
    ? window.VoidManifestService.getFootprint(tileSelecionado)
    : normalizarFootprint(def && def.footprint);
  const rawW = fp.w || 1;
  const rawH = fp.h || 1;
  const invertido = (rotacaoConstrucao === 90 || rotacaoConstrucao === 270);
  const fpW = invertido ? rawH : rawW;
  const fpH = invertido ? rawW : rawH;

  if (gx < 0 || gy < 0) {
    ThreeMapEngine.setCursorFootprint(fpW, fpH, 'valid');
    return;
  }

  if (gx + fpW > GRID_SIZE || gy + fpH > GRID_SIZE) {
    ThreeMapEngine.setCursorFootprint(fpW, fpH, 'invalid');
    return;
  }

  let obstruido = false;
  for (let fx = 0; fx < fpW; fx++) {
    for (let fy = 0; fy < fpH; fy++) {
      const c = grid[gx + fx] && grid[gx + fx][gy + fy];
      if (!c || c.terreno === "water" || c.objeto || c.bloqueado) {
        obstruido = true;
        break;
      }
    }
    if (obstruido) break;
  }

  ThreeMapEngine.setCursorFootprint(fpW, fpH, obstruido ? 'invalid' : 'valid');
}

function handleSelecionarTile(id) {
  SoundSystem.playClick();
  tileSelecionado = id;
  if (id) {
    FBXModelManager.loadModel(id);
  }
  const def = CATALOGO[id];
  if (def) {
    atualizarPainelDetalhesBloco(def, GameState, ORDENS, TOMOS);
    if (RadialTouchMenu && typeof RadialTouchMenu.recordAppliedSelector === "function") {
      RadialTouchMenu.recordAppliedSelector("pintar", id, def.nome || id);
    }
  }
  atualizarCursorTresD();
  montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
}

function handleConsagrarTomo(num) {
  const ok = consagrarTomo(num, TOMOS, GameState, {
    spawnParticula,
    isoX,
    isoY,
    dispararSussurro,
    salvarEstadoJogo,
    atualizarHUDTotaisRef: () => atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo),
    montarCatalogoUIRef: (cat) => montarCatalogoUI(cat, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial),
    categoriaAtual,
    gridSize: GRID_SIZE
  });
  if (ok) {
    SoundSystem.playTomo();
    sincronizarMetaConquistas(GameState);
    if (AbyssalVeinsGenerator && (num === 2 || num === 3)) {
      AbyssalVeinsGenerator.carveBiomeExpansion(num === 2 ? "ATO_II" : "ATO_III", grid);
      salvarHistorico();
    }
    if (ForegroundLayerSystem) {
      ForegroundLayerSystem.tweenCameraTo(Math.floor(GRID_SIZE / 2), Math.floor(GRID_SIZE / 2), 1.35, 1000, camera);
    }
    renderizarAltarBiomas();
  }
}

function atualizarEstoqueUI() {
  atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
}

function handleEvoluirCriatura(id) {
  const ok = evoluirCriatura(
    id,
    GameState.criaturas,
    GameState,
    TIERS_EVOLUCAO,
    spawnParticula,
    dispararSussurro,
    isoX,
    isoY,
    (idObj, g) => gridTemObjeto(idObj, g),
    grid
  );
  if (ok) {
    SoundSystem.playMutate();
    salvarEstadoJogo();
    atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
    renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
  } else {
    SoundSystem.playDenied();
    NotificationHub.erro("Requisitos de matéria orgânica ou estruturas não atendidos.", "⚠️ Transmutação Recusada");
  }
}

function handleComprarCriatura(tipoId) {
  const res = comprarCriatura(
    tipoId,
    grid,
    GameState.criaturas,
    CATALOGO,
    contadorIdRef,
    (x, y) => ehCelulaCaminhavel(x, y, grid),
    GameState,
    MAX_CRIATURAS,
    GRID_SIZE,
    spawnParticula,
    dispararSussurro,
    isoX,
    isoY
  );

  if (res && res.sucesso) {
    SoundSystem.playSummon();
    salvarEstadoJogo();
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.syncCreatures(GameState.criaturas);
    }
    atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
    renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
  } else if (res && !res.sucesso) {
    SoundSystem.playDenied();
    NotificationHub.erro(res.mensagem || "Recrutamento indisponível.", "⚠️ Vontade Impedida");
    NotificationHub.tremerElemento(`card-comprar-${tipoId}`);
  }
}

function handleRecrutarEsfolador() {
  handleComprarCriatura("esfolador");
}

function verificarVitoriaAto1() {
  if (GameState.atoAtual !== 1) return;

  // Verifica se o Talho dos Exumados foi consagrado na grade
  let temTalho = false;
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (grid[x] && grid[x][y] && grid[x][y].objeto === "butcher_table") {
        temTalho = true;
        break;
      }
    }
    if (temTalho) break;
  }
  if (!temTalho) return;

  if (!GameState.conquistasAtos) GameState.conquistasAtos = {};
  GameState.conquistasAtos.ato1Concluido = true;
  GameState.conquistasAtos.ato2Liberado = true;
  sincronizarMetaConquistas();
  salvarEstadoJogo();

  SoundSystem.playVictory();
  abrirModalVitoriaAto1();
}

function abrirModalVitoriaAto1() {
  const modal = document.getElementById("modalVitoriaAto1");
  if (!modal) return;
  const mMad = document.getElementById("vitMetricaMadeira");
  if (mMad) mMad.textContent = GameState.acumulado.madeira || 0;
  const mCor = document.getElementById("vitMetricaCorpos");
  if (mCor) mCor.textContent = GameState.acumulado.cadaveres || 0;
  const mEnt = document.getElementById("vitMetricaEntregas");
  if (mEnt) mEnt.textContent = GameState.telemetria.entregas || 0;

  modal.classList.add("aberto");
}

function fecharModalVitoriaAto1() {
  const modal = document.getElementById("modalVitoriaAto1");
  if (modal) modal.classList.remove("aberto");
}

function handleAprimorarEdificio(gx, gy) {
  const ok = aprimorarEdificio(gx, gy, grid, CATALOGO, GameState, {
    spawnParticula,
    isoX,
    isoY,
    dispararSussurro,
    salvarHistorico,
    salvarEstadoJogo,
    sincronizarAgentesComReino: () => sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE, JobBoard, GameState),
    atualizarHUDTotais: () => atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo),
    abrirInspecaoCulturalRef: (x, y) => abrirInspecaoCultural(x, y, grid, CATALOGO, ORDENS, LORE_CULTURAL, TIERS_EVOLUCAO, GameState, GameState.criaturas, {
      onEvoluirCriatura: handleEvoluirCriatura,
      onAprimorarEdificio: handleAprimorarEdificio,
      onDemolirTile: handleDemolirTile,
      gridSize: GRID_SIZE
    }),
    gridSize: GRID_SIZE
  });
  if (ok) SoundSystem.playUpgrade();
}

function handleDemolirTile(gx, gy) {
  SoundSystem.playDemolish();
  demolirTileInspecionado(gx, gy, grid, {
    salvarHistorico,
    sincronizarAgentesComReino: () => sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE, JobBoard, GameState),
    fecharInspecao: fecharInspecaoCultural,
    dispararSussurro,
    gridSize: GRID_SIZE
  });
}

function handleAplicarPincel(gx, gy) {
  const tapInfo = classifyGridTap(gx, gy, grid, CATALOGO, GameState.criaturas);
  const objAntes = grid[gx] && grid[gx][gy] ? grid[gx][gy].objeto : null;

  if (ferramentaAtual === "apagar") {
    SoundSystem.playDemolish();
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.spawnFloatingText("Dissolvido", gx, gy, "#ef4444");
    }
  } else if (ferramentaAtual === "pintar") {
    // Se clicou num item existente que vai abrir inspeção em vez de construir, toca som de inspeção
    if (tapInfo.isStructure && filtroCamada !== "terreno") {
      SoundSystem.playInspect();
    } else {
      const isWood = tileSelecionado.startsWith("shack") || tileSelecionado.startsWith("pine") || tileSelecionado.startsWith("oak") || tileSelecionado.startsWith("granary");
      SoundSystem.playBuild(isWood);
      if (ThreeMapEngine.isInitialized) {
        const def = CATALOGO[tileSelecionado];
        const rotulo = def ? def.nome.split(" ")[0] : "Assentado";
        ThreeMapEngine.spawnFloatingText(rotulo, gx, gy, isWood ? "#eab308" : "#4ade80");
      }
    }
  } else if (ferramentaAtual === "cursor" || ferramentaAtual === "zoom") {
    // Clique Vazio isolado: não emite som fantasma de inspeção ao tocar em solo vazio
    if (!tapInfo.isEmptyGround) {
      SoundSystem.playInspect();
    }
  } else {
    SoundSystem.playClick();
  }

  aplicarPincel(
    gx,
    gy,
    ferramentaAtual,
    tileSelecionado,
    tamanhoPincel,
    filtroCamada,
    grid,
    CATALOGO,
    {
      abrirInspecaoCultural: (x, y) => abrirInspecaoCultural(x, y, grid, CATALOGO, ORDENS, LORE_CULTURAL, TIERS_EVOLUCAO, GameState, GameState.criaturas, {
        onEvoluirCriatura: handleEvoluirCriatura,
        onAprimorarEdificio: handleAprimorarEdificio,
        onDemolirTile: handleDemolirTile,
        gridSize: GRID_SIZE
      }),
      fecharInspecaoCultural,
      threeMapEngine: ThreeMapEngine,
      selecionarTile: handleSelecionarTile,
      atualizarBotoesFerramentas: (novaFerramenta) => {
        ferramentaAtual = novaFerramenta;
        atualizarBotoesFerramentas(ferramentaAtual);
      },
      rotacao: rotacaoConstrucao,
      salvarHistorico,
      dispararSussurro,
      gridSize: GRID_SIZE
    }
  );

  const objDepois = grid[gx] && grid[gx][gy] ? grid[gx][gy].objeto : null;
  if (objAntes !== "butcher_table" && objDepois === "butcher_table") {
    verificarVitoriaAto1();
  }
}

// ALTAR DE ENTRADA DO DOMÍNIO (BIOMAS DESBLOQUEÁVEIS, CONTINUAR, RESET SAVE & CACHE)
function renderizarAltarBiomas() {
  if (typeof document === "undefined") return;

  // Analisa casas reais existentes na grade física
  let totalCasasGrid = 0;
  if (Array.isArray(grid)) {
    for (let x = 0; x < grid.length; x++) {
      if (!grid[x]) continue;
      for (let y = 0; y < grid[x].length; y++) {
        const obj = grid[x][y]?.objeto;
        if (obj === "shack" || obj === "cottage" || (typeof obj === "string" && (obj.includes("casa") || obj.includes("cabana")))) {
          totalCasasGrid++;
        }
      }
    }
  }

  // Avalia auto-desbloqueio do Ato II com base em Casas + Madeira acumulada ou Tomo
  const madeiraTotal = Math.max(GameState.estoque?.madeira || 0, GameState.acumulado?.madeira || 0);
  if (!GameState.conquistasAtos) {
    GameState.conquistasAtos = { ato1Concluido: false, ato2Liberado: false, debugLiberado: false };
  }
  if ((totalCasasGrid >= 3 && madeiraTotal >= 60) || GameState.tomoAtual >= 2) {
    GameState.conquistasAtos.ato1Concluido = true;
    GameState.conquistasAtos.ato2Liberado = true;
  }

  sincronizarMetaConquistas(GameState);
  const meta = lerMetaConquistas();
  const maxTomo = Math.max(GameState.tomoAtual || 1, meta.maxTomo || 1);
  const totalBits = new Set([...(GameState.bitsAtivos || []), ...(meta.bitsHistoricos || [])]).size;

  // Atualiza resumo do save atual no modal
  const boxSave = document.getElementById("altarResumoSaveBox");
  const txtSave = document.getElementById("altarResumoSaveTexto");
  const temSave = (typeof localStorage !== "undefined" && Boolean(localStorage.getItem(STORAGE_KEY))) || (totalCasasGrid > 0);
  if (boxSave && txtSave) {
    const popAtual = Array.isArray(GameState.criaturas) ? GameState.criaturas.length : 0;
    const est = GameState.estoque || { madeira: 0, carneOssos: 0, essencia: 0 };
    txtSave.textContent = `${temSave ? "Domínio Ativo" : "Novo Domínio"} · Ato ${GameState.atoAtual || 1} · Tomo ${GameState.tomoAtual || 1} · 🏚 ${totalCasasGrid} Casas (Cap. ${totalCasasGrid * 3}) · 👥 ${popAtual}/${MAX_CRIATURAS} Almas · 🪵 ${est.madeira || 0} 🦴 ${est.carneOssos || 0} ✨ ${est.essencia || 0} · ${totalBits}/6 Bits`;
  }

  // Atualiza select de presets na top-bar para refletir bloqueio de biomas
  const presetSelect = document.getElementById("presetSelect");
  if (presetSelect) {
    Array.from(presetSelect.options).forEach((opt) => {
      const bDef = BIOMAS_INICIAIS.find((b) => b.id === opt.value);
      if (bDef) {
        const liberado = biomaInicialDesbloqueado(bDef, GameState);
        opt.disabled = !liberado;
        opt.textContent = liberado
          ? `${bDef.icone} ${bDef.nome} (${bDef.ato})`
          : `🔒 ${bDef.nome} (${bDef.reqTexto})`;
      }
    });
  }

  const renderGridEm = (container, fecharAoEscolher) => {
    if (!container) return;
    container.innerHTML = "";
    for (const bioma of BIOMAS_INICIAIS) {
      const liberado = biomaInicialDesbloqueado(bioma, GameState);
      const isAtivo = (GameState.biomaAtivo === bioma.id);
      const card = document.createElement("div");
      card.className = `altar-bioma-card ${isAtivo ? "ativo" : (liberado ? "liberado" : "bloqueado")}`;

      const reqInfo = bioma.requisitoTexto || bioma.reqTexto || "Liberado desde a Origem";
      const subtituloInfo = bioma.subtitulo || bioma.ato || "Domínio do Vazio";
      const tipoTag = bioma.tipo || (bioma.id.includes("dungeon") ? "MASMORRA 3D" : "SUPERFÍCIE");

      card.innerHTML = `
        <div class="altar-bioma-topo">
          <div class="altar-bioma-titulo">
            <span class="altar-bioma-icone">${bioma.icone}</span>
            <div class="altar-bioma-header-text">
              <div class="altar-bioma-nome">${bioma.nome}</div>
              <div class="altar-bioma-ato">${subtituloInfo}</div>
            </div>
          </div>
          <div class="altar-bioma-badges">
            <span class="altar-bioma-tag ${tipoTag === 'MASMORRA 3D' ? 'tag-dungeon' : 'tag-surface'}">${tipoTag}</span>
            <span class="altar-bioma-status ${isAtivo ? "ativo" : (liberado ? "liberado" : "trancado")}">
              ${isAtivo ? "★ ATIVO" : (liberado ? "✓ DISPONÍVEL" : "🔒 BLOQUEADO")}
            </span>
          </div>
        </div>
        <div class="altar-bioma-desc">${bioma.desc}</div>
        <div class="altar-bioma-req">
          <span class="altar-bioma-req-text">📜 ${reqInfo}</span>
          <span class="altar-bioma-cta ${isAtivo ? "cta-ativo" : (liberado ? "cta-liberado" : "cta-trancado")}">
            ${isAtivo ? "★ No Mapa" : (liberado ? (tipoTag === 'MASMORRA 3D' ? "Adentrar Masmorra →" : "Viajar ao Domínio →") : "Conquista Pendente")}
          </span>
        </div>
      `;
      card.onclick = () => {
        if (!liberado) {
          dispararSussurro(`Bioma selado! Requisito: ${reqInfo}.`);
          return;
        }
        if (isAtivo) {
          dispararSussurro(`Você já está governando este domínio: ${bioma.nome}.`);
          if (fecharAoEscolher && typeof fecharDrawer === "function") fecharDrawer();
          return;
        }
        iniciarBiomaSelecionado(bioma.id, fecharAoEscolher);
      };
      container.appendChild(card);
    }
  };

  renderGridEm(document.getElementById("altarBiomasGrid"), true);
  renderGridEm(document.getElementById("painelBiomasDrawerContainer"), true);
}

function abrirAltarInicio() {
  // Obsoleto: Substituído com soberania pelo Menu do Trono, Cálice de Sangue e Tela de Expedição do Dexie
}

function fecharAltarInicio() {
  // Obsoleto
}

function iniciarBiomaSelecionado(biomaId, fecharModais = true) {
  const bDef = BIOMAS_INICIAIS.find((b) => b.id === biomaId);
  if (bDef && !biomaInicialDesbloqueado(bDef, GameState)) {
    dispararSussurro(`Este bioma ainda está selado (${bDef.reqTexto}).`);
    return;
  }

  // Se o jogo já despertou e está em gameplay ativo, faz a transição cerimonial com cortina e suspensão temporal
  if (despertou) {
    executarTransicaoBiomaComPausa(biomaId, bDef, fecharModais);
    return;
  }

  // Se ainda estiver no preloader / menu inicial (antes do despertar), aplica silenciosamente
  aplicarTrocaBiomaImediata(biomaId, bDef, fecharModais);
}

function aplicarTrocaBiomaImediata(biomaId, bDef = null, fecharModais = true) {
  SoundSystem.playTomo();
  GameState.biomaAtivo = biomaId;
  GameState.atoAtual = (biomaId === "butcher_district" || biomaId === "talho_dungeon") ? 2 : (biomaId === "swamp_pest" || biomaId === "wasteland_dead") ? 3 : 1;

  // Regra Soberana: Se entrar no Ato II, começa SEM NPCs! O jogador adquire Esfoladores quando disponível
  if (GameState.atoAtual === 2) {
    GameState.criaturas = [];
  }

  aplicarPreset(biomaId, grid, GRID_SIZE, {
    salvarHistorico,
    dispararSussurro,
    dispararSussurroAleatorio: () => dispararSussurroAleatorio(SUSSURROS_CANONICOS),
    onModoNoiteChange: (n) => {
      modoNoite = n;
      const b1 = document.getElementById("btnNoite"); if (b1) { b1.classList.toggle("ativo", n); b1.textContent = n ? "🌙 Noite: ON" : "🌙 Noite: OFF"; }
      const b2 = document.getElementById("btnNoiteMobile"); if (b2) { b2.classList.toggle("ativo", n); b2.textContent = n ? "🌙 Noite: ON" : "🌙 Noite: OFF"; }
    }
  });

  // Precarrega modelos FBX do novo bioma
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (grid[x] && grid[x][y] && grid[x][y].objeto) {
        FBXModelManager.loadModel(grid[x][y].objeto);
      }
    }
  }

  sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE, JobBoard, GameState);
  salvarEstadoJogo();
  atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
  renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
  renderizarPainelTelemetria(GameState);
  renderizarAltarBiomas();

  if (ThreeMapEngine.isInitialized) {
    if (CharacterSystem3D && typeof CharacterSystem3D.limpar === "function") {
      CharacterSystem3D.limpar();
    }
    ThreeMapEngine.syncGrid(grid);
    centralizarCamera(true);
  }

  if (fecharModais) {
    fecharAltarInicio();
    fecharDrawer();
  }
}

function executarTransicaoBiomaComPausa(biomaId, bDef = null, fecharModais = true) {
  // 1. SUSPENSÃO TEMPORAL IMEDIATA: A simulação congela neste exato milissegundo
  emTransicaoMapa = true;
  console.log(`[Transicao] Iniciando suspensão temporal para bioma: ${biomaId}`);

  if (fecharModais) {
    fecharAltarInicio();
    fecharDrawer();
  }

  const elCortina = document.getElementById("cortinaTransicaoDominio");
  const elTitulo = document.getElementById("cortinaTransicaoTitulo");
  const elSubtitulo = document.getElementById("cortinaTransicaoSubtitulo");
  const elBarra = document.getElementById("cortinaTransicaoBarra");
  const nomeBioma = bDef?.nome || biomaId;

  if (elTitulo) elTitulo.textContent = "TRANSMIGRAÇÃO DO VAZIO";
  if (elSubtitulo) elSubtitulo.textContent = `Consagrando o território: ${nomeBioma}...`;
  if (elBarra) {
    elBarra.style.transition = "none";
    elBarra.style.width = "0%";
  }

  if (elCortina) {
    elCortina.classList.remove("desvanecer");
    elCortina.style.display = "flex";
    void elCortina.offsetHeight; // Força reflow limpo
    elCortina.style.opacity = "1";
  }

  // Toca o eco cerimonial do tomo
  try {
    SoundSystem.playTomo();
  } catch (e) {}

  if (typeof navigator !== "undefined" && navigator.vibrate && SoundSystem.hapticAtivo !== false) {
    navigator.vibrate([30, 50, 90]);
  }

  // Passo A: Anima a barra de transição até 65%
  setTimeout(() => {
    console.log("[Transicao] Passo A: barra 65%");
    if (elBarra) {
      elBarra.style.transition = "width 0.25s ease";
      elBarra.style.width = "65%";
    }
  }, 40);

  // Passo B: Executa a troca de bioma sob o manto da cortina
  setTimeout(() => {
    console.log("[Transicao] Passo B: aplicando troca de bioma");
    try {
      aplicarTrocaBiomaImediata(biomaId, bDef, false);
    } catch (errTroca) {
      console.warn("[Transicao] Alerta ao aplicar troca de bioma:", errTroca);
    }

    if (elBarra) {
      elBarra.style.width = "100%";
    }

    // Passo C: Força o ThreeMapEngine a pré-renderizar a cena do novo bioma
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.markDirty(3000);
      try { ThreeMapEngine.render(0, modoNoite, opacidadeNoiteAtual); } catch (e) {}
    }

    // Passo D: Inicia o desvanecimento da cortina após os dados assentarem
    setTimeout(() => {
      console.log("[Transicao] Passo D: desvanecendo cortina");
      if (elCortina) {
        elCortina.classList.add("desvanecer");
      }

      // Passo E: Quando a cortina terminar de desvanecer por completo e o mapa estiver 100% visível
      setTimeout(() => {
        console.log("[Transicao] Passo E: cortina fechada e simulação despausada");
        if (elCortina) {
          elCortina.style.display = "none";
          elCortina.classList.remove("desvanecer");
        }
        // Zera o relógio para evitar salto de dt no despertar do novo mapa
        ultimoTempo = typeof performance !== "undefined" ? performance.now() : 0;
        emTransicaoMapa = false; // DESPAUSA A SIMULAÇÃO!
        dispararSussurro(`Domínio estabelecido: ${nomeBioma}`);
      }, 450); // coincide com a duração do transition CSS (0.45s)
    }, 200);
  }, 240);
}

if (typeof window !== "undefined") {
  window.iniciarBiomaSelecionado = iniciarBiomaSelecionado;
}

function apagarSaveReino(confirmar = true) {
  if (confirmar && typeof window !== "undefined" && typeof window.confirm === "function") {
    const ok = window.confirm(
      "Apagar o Save do Domínio atual e reiniciar recursos, criaturas e mapa?\n\n(Suas conquistas históricas de Biomas permanecerão desbloqueadas)."
    );
    if (!ok) return;
  }

  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (e) {}

  resetarEstadoJogo(GameState, false);
  contadorIdRef.val = 1;

  aplicarPreset("dark_forest", grid, GRID_SIZE, {
    salvarHistorico: () => {
      historico = [JSON.stringify(grid)];
      historicoRefazer = [];
      salvarNoStorage(grid, STORAGE_KEY);
    },
    dispararSussurro
  });

  sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE);
  salvarEstadoJogo();
  montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
  atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
  renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
  renderizarPainelTelemetria(GameState);
  renderizarAltarBiomas();

  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.syncGrid(grid);
    centralizarCamera(true);
  }

  dispararSussurro("Save purgado! Um novo Domínio desperta na Floresta Negra.");
}

async function limparCacheAplicacao(recarregar = true) {
  dispararSussurro("Purgando Cache PWA e Service Workers...");
  try {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if (typeof window !== "undefined" && "caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch (e) {
    console.warn("[VOID_OS] Erro ao limpar cache:", e);
  }
  if (recarregar && typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.searchParams.delete("purgeCache");
    url.searchParams.delete("resetSave");
    url.searchParams.set("cb", String(Date.now()));
    window.location.replace(url.toString());
  }
}

// ══════════════════════════════════════════════════════════════════════
// DETERMINAÇÃO SOBERANA DE GAMEPLAY
// Retorna true APENAS quando o mundo 3D está 100% visível, sem preloader,
// sem menu de início, sem lore e sem cortina de transição de mapa.
// ══════════════════════════════════════════════════════════════════════
function estaEmGameplay() {
  // 1. Se a transição de mapa estiver em curso, NÃO é gameplay
  if (emTransicaoMapa) {
    return false;
  }
  const cortina = document.getElementById("cortinaTransicaoDominio");
  if (cortina && cortina.style.display !== "none" && !cortina.classList.contains("desvanecer")) {
    return false;
  }

  // 2. Se ainda não despertou do preloader/menu inicial, NÃO é gameplay
  if (!despertou) {
    return false;
  }

  // 3. Se a tela de carregamento estiver aberta, NÃO é gameplay
  const telaLoading = document.getElementById("telaCarregamentoVazio");
  if (telaLoading && telaLoading.style.display !== "none" && !telaLoading.classList.contains("ocultar")) {
    return false;
  }
  // 4. Se o Menu do Trono estiver visível com a classe ativo, NÃO é gameplay
  const menuPrincipal = document.getElementById("menuPrincipalVazio");
  if (menuPrincipal && menuPrincipal.style.display !== "none" && menuPrincipal.classList.contains("ativo")) {
    return false;
  }
  // 5. Se a tela de Campanha estiver visível, NÃO é gameplay
  const telaCamp = document.getElementById("telaDetalhesCampanha");
  if (telaCamp && telaCamp.style.display !== "none" && telaCamp.classList.contains("ativo")) {
    return false;
  }
  // 6. Se o modal de preferências de áudio estiver visível, NÃO é gameplay
  const modalAudio = document.getElementById("modalPreferenciasAudio");
  if (modalAudio && modalAudio.style.display !== "none" && modalAudio.classList.contains("ativo")) {
    return false;
  }
  // 7. Se o diálogo de Lore estiver visível, NÃO é gameplay
  const modalLore = document.getElementById("modalLoreNovoJogo");
  if (modalLore && modalLore.style.display !== "none" && modalLore.classList.contains("ativo")) {
    return false;
  }

  // 8. Se o carregamento terminou, o jogo despertou e o motor 3D está inicializado
  if (carregamentoConcluido && ThreeMapEngine.isInitialized) {
    jogoIniciado = true;
    return true;
  }
  return false;
}

// SETUP DE EVENTOS DOM E TOUCH
let eventosDOMConfigurados = false;
function configurarEventosDOM() {
  if (eventosDOMConfigurados) return;
  eventosDOMConfigurados = true;

  window.addEventListener("resize", ajustarTamanhoCanvas);

  const btnD = document.getElementById("btnDesfazer"); if (btnD) btnD.onclick = desfazer;
  const btnDM = document.getElementById("btnDesfazerMobile"); if (btnDM) btnDM.onclick = desfazer;
  const btnMapaD = document.getElementById("btnMapaDesfazer"); if (btnMapaD) btnMapaD.onclick = desfazer;

  const btnR = document.getElementById("btnRefazer"); if (btnR) btnR.onclick = refazer;
  const btnRM = document.getElementById("btnRefazerMobile"); if (btnRM) btnRM.onclick = refazer;

  const btnRX = document.getElementById("btnRaioX"); if (btnRX) btnRX.onclick = alternarModoRaioX;
  const btnRXM = document.getElementById("btnRaioXMobile"); if (btnRXM) btnRXM.onclick = alternarModoRaioX;
  const btnMapaRX = document.getElementById("btnMapaRaioX"); if (btnMapaRX) btnMapaRX.onclick = alternarModoRaioX;

  const btnGE = document.getElementById("btnGirarEsq");
  if (btnGE) {
    btnGE.onclick = () => {
      SoundSystem.playClick();
      ThreeMapEngine.rotateLeft();
    };
  }

  const btnGD = document.getElementById("btnGirarDir");
  if (btnGD) {
    btnGD.onclick = () => {
      SoundSystem.playClick();
      ThreeMapEngine.rotateRight();
    };
  }

  const btnC = document.getElementById("btnCentralizar"); if (btnC) btnC.onclick = () => centralizarCamera(true);
  const btnCM = document.getElementById("btnCentralizarMobile"); if (btnCM) btnCM.onclick = () => centralizarCamera(true);
  const btnMapaC = document.getElementById("btnMapaCentralizar"); if (btnMapaC) btnMapaC.onclick = () => centralizarCamera(true);

  const btnN = document.getElementById("btnNoite"); if (btnN) btnN.onclick = alternarNoite;
  const btnNM = document.getElementById("btnNoiteMobile"); if (btnNM) btnNM.onclick = alternarNoite;

  const btnAud = document.getElementById("btnAudio"); if (btnAud) btnAud.onclick = alternarAudio;
  const btnAudM = document.getElementById("btnAudioMobile"); if (btnAudM) btnAudM.onclick = alternarAudio;
  const btnMapaAud = document.getElementById("btnMapaAudio"); if (btnMapaAud) btnMapaAud.onclick = alternarAudio;
  const btnAudTopo = document.getElementById("btnAudioTopo"); if (btnAudTopo) btnAudTopo.onclick = alternarAudio;

  const btnTopoDebug = document.getElementById("btnTopoDebug");
  if (btnTopoDebug) btnTopoDebug.onclick = () => DebugSystem.toggle();

  const btnMapaDebug = document.getElementById("btnMapaDebug");
  if (btnMapaDebug) btnMapaDebug.onclick = () => DebugSystem.toggle();

  const btnA = document.getElementById("btnAnimar");
  if (btnA) {
    btnA.onclick = () => {
      animacoesAtivas = !animacoesAtivas;
      btnA.classList.toggle("ativo", animacoesAtivas);
      btnA.textContent = animacoesAtivas ? "▶ Vontade: ON" : "⏸ Vontade: PAUSA";
    };
  }

  document.querySelectorAll(".btn-camada-filtro").forEach((btn) => {
    btn.onclick = () => definirFiltroCamada(btn.dataset.camada);
  });

  const btnBSD = document.getElementById("btnBrushSizeDesktop");
  if (btnBSD) {
    btnBSD.onclick = () => {
      tamanhoPincel = alternarTamanhoPincel(tamanhoPincel);
    };
  }
  const btnBSM = document.getElementById("btnBrushSizeMobile");
  if (btnBSM) {
    btnBSM.onclick = () => {
      tamanhoPincel = alternarTamanhoPincel(tamanhoPincel);
    };
  }

  // ══════════════════════════════════════════════════════════════════════
  // ORBE MÓRFICO DE FERRAMENTAS & CÓDICES DO HUD
  // ══════════════════════════════════════════════════════════════════════
  const btnHudFerramentaToggle = document.getElementById("btnHudFerramentaToggle") || document.getElementById("btnHudFerramentas");
  if (btnHudFerramentaToggle) {
    btnHudFerramentaToggle.onclick = () => {
      SoundSystem.playToolSwitch();
      abrirDrawer("tab-ferramentas");
    };
  }

  // Seletor de Modo Operacional dentro da gaveta (Mão, Lupa, Pincel, Borracha)
  const aplicarModoFerramenta = (modo) => {
    SoundSystem.playToolSwitch();
    ferramentaAtual = modo;
    if (RadialTouchMenu && typeof RadialTouchMenu.recordAppliedSelector === "function") {
      const def = CATALOGO[tileSelecionado];
      RadialTouchMenu.recordAppliedSelector(modo, tileSelecionado, def ? def.nome : tileSelecionado);
    }
    atualizarBotoesFerramentas(ferramentaAtual);
    atualizarCursorTresD();

    const isLivre = (modo === "cursor" || modo === "zoom");
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.setModoCameraLivre(isLivre);
    }

    if (modo === "cursor") {
      dispararSussurro("Mão Soberana ativada: Câmera Livre para navegar, rotacionar e inspecionar.");
    } else if (modo === "zoom") {
      dispararSussurro("Lupa de Foco ativada: Toque, pinça ou arraste para examinar o reino.");
    } else if (modo === "pintar") {
      dispararSussurro("Pincel de Criação ativado: toque no chão para erguer a estrutura selecionada.");
    } else if (modo === "apagar") {
      dispararSussurro("Borracha de Dissolução ativada: toque para dissolver blocos ou estruturas.");
    }

    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
    if (window.innerWidth <= 1024) {
      fecharDrawer();
    }
  };

  // Inicializa o Disco Radial Glassmórfico Soberano (iPad, iPhone & Desktop Clean HUD)
  if (RadialTouchMenu && typeof RadialTouchMenu.init === "function") {
    RadialTouchMenu.init({
      onSelectPrimaryTool: (nextTool, lastTileId) => {
        if (lastTileId && nextTool === "pintar") {
          tileSelecionado = lastTileId;
        }
        aplicarModoFerramenta(nextTool);
      },
      onOpenFerramentas: () => {
        SoundSystem.playToolSwitch();
        abrirDrawer("tab-ferramentas");
      },
      onOpenOrdens: () => {
        SoundSystem.playClick();
        montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
        abrirDrawer("tab-blocos");
      },
      onOpenCriaturas: () => {
        SoundSystem.playClick();
        renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
        renderizarPainelTomos(TOMOS, GameState.tomoAtual, handleConsagrarTomo);
        abrirDrawer("tab-criaturas");
      },
      onOpenCoracao: () => {
        SoundSystem.playClick();
        renderizarPainelObjetivos(GameState, grid, CATALOGO);
        abrirDrawer("tab-objetivos");
      },
      onCenterCamera: (ctx) => {
        SoundSystem.playClick();
        if (ctx && ctx.hasScenarioItem && ctx.rootGx >= 0 && ctx.rootGy >= 0 && ThreeMapEngine.isInitialized) {
          ThreeMapEngine.tweenToGrid(ctx.rootGx, ctx.rootGy, 1.45, 550);
        } else {
          centralizarCamera(true);
        }
      },
      onRotateLeft: () => {
        SoundSystem.playClick();
        ThreeMapEngine.rotateLeft();
      },
      onRotateRight: () => {
        SoundSystem.playClick();
        ThreeMapEngine.rotateRight();
      }
    });
  }

  document.querySelectorAll(".btn-ferramenta-modo").forEach((btn) => {
    btn.onclick = () => {
      const modo = btn.dataset.ferramenta;
      if (modo) aplicarModoFerramenta(modo);
    };
  });

  const btnHudOrdens = document.getElementById("btnHudOrdens") || document.getElementById("btnFitaOrdens") || document.getElementById("btnFitaGaveta");
  if (btnHudOrdens) {
    btnHudOrdens.onclick = () => {
      montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
      abrirDrawer("tab-blocos");
    };
  }

  const btnHudCriaturas = document.getElementById("btnHudCriaturas") || document.getElementById("btnFitaCriaturas") || document.getElementById("btnFitaMutacao");
  if (btnHudCriaturas) {
    btnHudCriaturas.onclick = () => {
      renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
      renderizarPainelTomos(TOMOS, GameState.tomoAtual, handleConsagrarTomo);
      abrirDrawer("tab-criaturas");
    };
  }

  const btnHudObjetivos = document.getElementById("btnHudObjetivos") || document.getElementById("btnFitaObjetivos");
  if (btnHudObjetivos) {
    btnHudObjetivos.onclick = () => {
      renderizarPainelObjetivos(GameState, grid, CATALOGO);
      abrirDrawer("tab-objetivos");
    };
  }

  // Botões de Histórico dentro da aba de Ferramentas (Lado a Lado)
  const btnFD = document.getElementById("btnFerramentaDesfazer");
  if (btnFD) btnFD.onclick = desfazer;
  const btnFR = document.getElementById("btnFerramentaRefazer");
  if (btnFR) btnFR.onclick = refazer;
  const btnFRX = document.getElementById("btnFerramentaRaioX");
  if (btnFRX) btnFRX.onclick = alternarModoRaioX;

  // Botões de Tamanho do Pincel dentro da aba de Ferramentas (1x1, 2x2, 3x3)
  document.querySelectorAll(".btn-brush-choice").forEach((btn) => {
    btn.onclick = () => {
      const bSize = parseInt(btn.dataset.brush, 10) || 1;
      tamanhoPincel = bSize;
      document.querySelectorAll(".btn-brush-choice").forEach((b) => b.classList.toggle("ativa", b === btn));
      const lbl = document.getElementById("lblBrushSizeDrawer");
      if (lbl) lbl.textContent = `${bSize}×${bSize}`;
      const bD = document.getElementById("btnBrushSizeDesktop");
      if (bD) bD.textContent = `Pincel: ${bSize}×${bSize}`;
      const bM = document.getElementById("btnBrushSizeMobile");
      if (bM) bM.textContent = `📐 Pincel: ${bSize}×${bSize}`;
      if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
    };
  });

  const btnFAtos = document.getElementById("btnFitaAtos");
  if (btnFAtos) {
    btnFAtos.onclick = () => {
      renderizarAltarBiomas();
      abrirDrawer("tab-reino");
    };
  }

  const btnFDesfazer = document.getElementById("btnFitaDesfazer");
  if (btnFDesfazer) {
    btnFDesfazer.onclick = () => {
      desfazer();
    };
  }

  document.querySelectorAll(".btn-ferramenta").forEach((btn) => {
    btn.onclick = () => {
      if (btn.id === "btnGirarOrientacao") {
        girarOrientacaoConstrucao();
        return;
      }
      if (!btn.dataset.ferramenta) return;
      ferramentaAtual = btn.dataset.ferramenta;
      atualizarBotoesFerramentas(ferramentaAtual);
      atualizarCursorTresD();
      if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
    };
  });

  document.querySelectorAll(".aba-cat").forEach((aba) => {
    aba.onclick = () => {
      categoriaAtual = aba.dataset.cat;
      sincronizarAbasCategoria(categoriaAtual);
      montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
    };
  });

  // Eventos das Abas de Filtro de Atos & Desejos (Desktop & Mobile)
  document.querySelectorAll(".aba-ato").forEach((aba) => {
    aba.onclick = () => {
      const atoAlvo = aba.dataset.ato;
      setFiltroAtoGlobal(atoAlvo);
      sincronizarAbasAtos(atoAlvo);
      montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial, atoAlvo);
      if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(12);
    };
  });

  // Botões de Atalho para Objetivos do Domínio a partir do Card Bloqueado
  const wireBtnIrObjetivos = (btnId) => {
    const btn = document.getElementById(btnId);
    if (btn) {
      btn.onclick = () => {
        renderizarPainelObjetivos(GameState, grid, CATALOGO);
        abrirDrawer("tab-objetivos");
        if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(20);
      };
    }
  };
  wireBtnIrObjetivos("btnIrObjetivoDesktop");
  wireBtnIrObjetivos("btnIrObjetivoMobile");

  const presetSelect = document.getElementById("presetSelect");
  if (presetSelect) {
    presetSelect.onchange = (e) => {
      const val = e.target.value;
      const bDef = BIOMAS_INICIAIS.find((b) => b.id === val);
      if (bDef && !biomaInicialDesbloqueado(bDef, GameState)) {
        dispararSussurro(`Bioma selado! Requisito: ${bDef.reqTexto}.`);
        return;
      }
      iniciarBiomaSelecionado(val, false);
    };
  }

  const btnAbrirAltarInicio = document.getElementById("btnAbrirAltarInicio");
  if (btnAbrirAltarInicio) btnAbrirAltarInicio.onclick = abrirAltarInicio;

  const btnFecharAltarInicio = document.getElementById("btnFecharAltarInicio");
  if (btnFecharAltarInicio) btnFecharAltarInicio.onclick = fecharAltarInicio;

  const btnAltarContinuarRodape = document.getElementById("btnAltarContinuarRodape");
  if (btnAltarContinuarRodape) btnAltarContinuarRodape.onclick = fecharAltarInicio;

  const btnAltarContinuarSave = document.getElementById("btnAltarContinuarSave");
  if (btnAltarContinuarSave) btnAltarContinuarSave.onclick = fecharAltarInicio;

  const btnAltarApagarSave = document.getElementById("btnAltarApagarSave");
  if (btnAltarApagarSave) btnAltarApagarSave.onclick = () => apagarSaveReino(true);

  const btnAltarLimparCache = document.getElementById("btnAltarLimparCache");
  if (btnAltarLimparCache) btnAltarLimparCache.onclick = () => limparCacheAplicacao(true);

  const btnAltarDestravarDebug = document.getElementById("btnAltarDestravarDebug");
  if (btnAltarDestravarDebug) {
    btnAltarDestravarDebug.onclick = () => {
      if (!GameState.conquistasAtos) GameState.conquistasAtos = {};
      GameState.conquistasAtos.debugLiberado = !GameState.conquistasAtos.debugLiberado;
      btnAltarDestravarDebug.textContent = GameState.conquistasAtos.debugLiberado ? "🔒 Travar Atos" : "🔓 Destravar Atos (Debug)";
      renderizarAltarBiomas();
      dispararSussurro(
        GameState.conquistasAtos.debugLiberado
          ? "🔓 Modo Debug: Todos os Atos liberados para testes e inspeção de NPCs!"
          : "🔒 Modo Debug Desativado: Regras normais de progressão restauradas."
      );
    };
  }

  const btnVitoriaAvancarAto2 = document.getElementById("btnVitoriaAvancarAto2");
  if (btnVitoriaAvancarAto2) {
    btnVitoriaAvancarAto2.onclick = () => {
      fecharModalVitoriaAto1();
      iniciarBiomaSelecionado("butcher_district", true);
    };
  }

  const btnVitoriaFicarAto1 = document.getElementById("btnVitoriaFicarAto1");
  if (btnVitoriaFicarAto1) {
    btnVitoriaFicarAto1.onclick = () => {
      fecharModalVitoriaAto1();
      dispararSussurro("Permaneceu no Ato I. A Floresta Negra continua sob o seu domínio!");
    };
  }

  const btnDrawerAbrirAltar = document.getElementById("btnDrawerAbrirAltar");
  if (btnDrawerAbrirAltar) {
    btnDrawerAbrirAltar.onclick = () => {
      fecharDrawer();
      abrirAltarInicio();
    };
  }

  const btnDrawerResetSave = document.getElementById("btnDrawerResetSave");
  if (btnDrawerResetSave) btnDrawerResetSave.onclick = () => apagarSaveReino(true);

  const btnDrawerLimparCache = document.getElementById("btnDrawerLimparCache");
  if (btnDrawerLimparCache) btnDrawerLimparCache.onclick = () => limparCacheAplicacao(true);

  const btnDrawerCampoAberto = document.getElementById("btnDrawerCampoAberto");
  if (btnDrawerCampoAberto) {
    btnDrawerCampoAberto.onclick = () => {
      iniciarBiomaSelecionado("empty", true);
    };
  }

  const btnAbrirDrawer = document.getElementById("btnAbrirDrawer");
  if (btnAbrirDrawer) btnAbrirDrawer.onclick = abrirDrawer;

  const btnFecharDrawer = document.getElementById("btnFecharDrawer");
  if (btnFecharDrawer) btnFecharDrawer.onclick = fecharDrawer;

  const btnFecharDrawerX = document.getElementById("btnFecharDrawerX");
  if (btnFecharDrawerX) btnFecharDrawerX.onclick = fecharDrawer;

  const drawerBackdrop = document.getElementById("drawerBackdrop");
  if (drawerBackdrop) drawerBackdrop.onclick = fecharDrawer;

  document.querySelectorAll(".drawer-tab-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".drawer-tab-btn").forEach((b) => b.classList.remove("ativa"));
      document.querySelectorAll(".drawer-aba-painel").forEach((p) => p.classList.remove("ativa"));
      btn.classList.add("ativa");
      const dtab = btn.dataset.dtab;
      const painelAlvo = document.getElementById(dtab);
      if (painelAlvo) painelAlvo.classList.add("ativa");

      if (dtab === "tab-blocos") {
        montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
      } else if (dtab === "tab-objetivos") {
        renderizarPainelObjetivos(GameState, grid, CATALOGO);
      } else if (dtab === "tab-criaturas" || dtab === "tab-mutacao") {
        renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
        renderizarPainelTomos(TOMOS, GameState.tomoAtual, handleConsagrarTomo);
      } else if (dtab === "tab-telemetria") {
        renderizarPainelTelemetria(GameState);
      } else if (dtab === "tab-reino") {
        renderizarAltarBiomas();
      }
    };
  });

  const btnFecharInspecao = document.getElementById("btnFecharInspecao");
  if (btnFecharInspecao) btnFecharInspecao.onclick = fecharInspecaoCultural;

  const btnFecharModal = document.getElementById("btnFecharModal");
  if (btnFecharModal) {
    btnFecharModal.onclick = () => {
      const modal = document.getElementById("modalSnapshot");
      if (modal) modal.classList.remove("aberto");
    };
  }

  // SNAPSHOT PNG 2176 × 1216 (MOTOR SOBERANO)
  const dispararSnapshotHD = () => {
    const snapCanvas = document.createElement("canvas");
    snapCanvas.width = 2176;
    snapCanvas.height = 1216;
    const sCtx = snapCanvas.getContext("2d");
    sCtx.imageSmoothingEnabled = false;

    const grad = sCtx.createRadialGradient(1088, 608, 100, 1088, 608, 1200);
    grad.addColorStop(0, modoNoite ? "#0d1021" : "#191c2b");
    grad.addColorStop(1, "#050508");
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, snapCanvas.width, snapCanvas.height);

    sCtx.save();
    const centroIsoX = isoX(GRID_SIZE / 2, GRID_SIZE / 2);
    const centroIsoY = isoY(GRID_SIZE / 2, GRID_SIZE / 2);
    sCtx.translate(1088 - centroIsoX * 1.6, 608 - centroIsoY * 1.6);
    sCtx.scale(1.6, 1.6);

    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const c = grid[x][y];
        desenharTileTerreno(sCtx, isoX(x, y), isoY(x, y), c.terreno, tempoGlobal, AtlasCache, animacoesAtivas, TILE_W, TILE_H);
        if (x === GRID_SIZE - 1 || y === GRID_SIZE - 1) {
          desenharBordaAbismo(sCtx, x, y, isoX(x, y), isoY(x, y), GRID_SIZE, TILE_W, TILE_H);
        }
      }
    }

    const lista = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        if (grid[x][y].objeto) {
          lista.push({ tipoEntidade: "bloco", x, y, px: isoX(x, y), py: isoY(x, y), id: grid[x][y].objeto, fase: grid[x][y].faseAnim, z: x + y, nivel: grid[x][y].nivel || 1 });
        }
      }
    }
    for (const ag of GameState.criaturas) {
      lista.push({ tipoEntidade: "agente", ag, px: isoX(ag.x, ag.y), py: isoY(ag.x, ag.y), z: ag.x + ag.y + 0.15 });
    }
    lista.sort((a, b) => a.z - b.z);

    for (const item of lista) {
      if (item.tipoEntidade === "agente") {
        desenharAgenteColono(sCtx, item.px, item.py, item.ag, tempoGlobal, TIERS_EVOLUCAO, TILE_H, modoNoite);
      } else {
        desenharObjetoPixelArt(sCtx, item.px, item.py, item.id, tempoGlobal, item.fase, item.nivel || 1, false, AtlasCache, animacoesAtivas, CATALOGO, TILE_H);
      }
    }

    renderizarParticulas(sCtx);
    renderizarFauna(sCtx);
    if (modoNoite) renderizarIluminacaoNoite(sCtx, lista, CATALOGO, isoX, isoY, tempoGlobal, TILE_H);

    sCtx.restore();

    sCtx.font = "14px 'Cinzel', Georgia, serif";
    sCtx.fillStyle = "rgba(201, 162, 39, 0.75)";
    sCtx.fillText("RAVEN · NECRO DOMÍNIO ISOMÉTRICO · VOID_OS", 40, 1176);

    const urlData = snapCanvas.toDataURL("image/png");
    const preview = document.getElementById("snapshotImgPreview");
    const linkBaixar = document.getElementById("btnBaixarSnapshot");
    const modal = document.getElementById("modalSnapshot");
    if (preview) preview.src = urlData;
    if (linkBaixar) linkBaixar.href = urlData;
    if (modal) modal.classList.add("aberto");
  };

  const btnSnapshot = document.getElementById("btnSnapshot");
  if (btnSnapshot) {
    btnSnapshot.onclick = dispararSnapshotHD;
  }

  // ══════════════════════════════════════════════════════════════════════
  // SISTEMA DO NEXUS DE PAUSA (TECLA ESC / SUSPENSÃO DE FOCO)
  // ══════════════════════════════════════════════════════════════════════
  const abrirMenuPausa = (motivo = "manual") => {
    // SOBERANIA DE ESTADO: O Menu de Pausa só ocorre DEPOIS que clicamos em iniciar o jogo!
    // Não bloqueia nem pausa durante o carregamento nem nos menus pré-jogo.
    if (!estaEmGameplay()) {
      return;
    }
    jogoPausado = true;
    if (motivo === "perda_foco") {
      pausaPorPerdaFoco = true;
    }
    const modal = document.getElementById("modalPausaDominio");
    if (modal) {
      modal.style.display = "flex";
    }
    const elLegiao = document.getElementById("pausaNomeLegiaoSub");
    if (elLegiao) {
      elLegiao.textContent = `${(GameState.nomeLegiao || "Legião dos Sem Nome").toUpperCase()} · EM SUSPENSÃO TEMPORAL`;
    }
    try { SoundSystem.pausar(); } catch (e) {}
    try { SoundSystem.playClick(); } catch (e) {}
  };

  const fecharMenuPausa = () => {
    jogoPausado = false;
    pausaPorPerdaFoco = false;
    const modal = document.getElementById("modalPausaDominio");
    if (modal) {
      modal.style.display = "none";
    }
    const guia = document.getElementById("pausaGuiaControles");
    if (guia) {
      guia.style.display = "none";
    }
    ultimoTempoFps = performance.now();
    ultimoTempo = performance.now();
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.markDirty(1200);
    }
    try { SoundSystem.retomar(); } catch (e) {}
    try { SoundSystem.playClick(); } catch (e) {}
  };

  const toggleMenuPausa = () => {
    // Só alterna pausa se estiver em gameplay
    if (!estaEmGameplay()) {
      return;
    }
    if (jogoPausado) {
      fecharMenuPausa();
    } else {
      abrirMenuPausa("manual");
    }
  };

  if (typeof window !== "undefined") {
    window.isJogoPausado = () => jogoPausado;
    window.isPausaPorPerdaFoco = () => pausaPorPerdaFoco;
    window.isJogoIniciado = () => Boolean(estaEmGameplay());
    window.abrirMenuPausa = abrirMenuPausa;
    window.fecharMenuPausa = fecharMenuPausa;
    window.toggleMenuPausa = toggleMenuPausa;
  }

  const btnPausaTopo = document.getElementById("btnMenuPausaTopo");
  if (btnPausaTopo) {
    btnPausaTopo.onclick = (e) => {
      e.stopPropagation();
      if (!estaEmGameplay()) return;
      abrirMenuPausa("manual");
    };
  }

  const btnPausaContinuar = document.getElementById("btnPausaContinuar");
  if (btnPausaContinuar) {
    btnPausaContinuar.onclick = () => fecharMenuPausa();
  }

  const btnPausaAudio = document.getElementById("btnPausaAudio");
  if (btnPausaAudio) {
    btnPausaAudio.onclick = () => {
      if (BloodCupLoading && typeof BloodCupLoading.abrirPreferenciasAudio === "function") {
        BloodCupLoading.abrirPreferenciasAudio(SoundSystem);
      }
    };
  }

  const btnPausaSnapshot = document.getElementById("btnPausaSnapshot");
  if (btnPausaSnapshot) {
    btnPausaSnapshot.onclick = () => {
      fecharMenuPausa();
      setTimeout(() => {
        dispararSnapshotHD();
      }, 150);
    };
  }

  const btnPausaControles = document.getElementById("btnPausaControles");
  const painelGuia = document.getElementById("pausaGuiaControles");
  if (btnPausaControles && painelGuia) {
    btnPausaControles.onclick = () => {
      const aberto = painelGuia.style.display === "block";
      painelGuia.style.display = aberto ? "none" : "block";
    };
  }

  const btnPausaDebug = document.getElementById("btnPausaDebug");
  if (btnPausaDebug) {
    btnPausaDebug.onclick = () => {
      fecharMenuPausa();
      if (DebugSystem && typeof DebugSystem.toggle === "function") {
        DebugSystem.toggle();
      } else {
        const p = document.getElementById("painelDebugSoberano");
        if (p) p.style.display = p.style.display === "none" ? "flex" : "none";
      }
    };
  }

  const btnPausaArquiteto = document.getElementById("btnPausaArquiteto");
  if (btnPausaArquiteto) {
    btnPausaArquiteto.onclick = () => {
      fecharMenuPausa();
      if (DungeonStudioModule) {
        DungeonStudioModule.toggle();
      }
    };
  }

  const btnPausaMenuPrincipal = document.getElementById("btnPausaMenuPrincipal");
  if (btnPausaMenuPrincipal) {
    btnPausaMenuPrincipal.onclick = async () => {
      fecharMenuPausa();
      await VoidStorage.forcarSalvarGridImediato();
      await forcarSalvarEstadoImediato();
      window.location.reload();
    };
  }

  // ALÍVIO ATÔMICO DE GPU & SILÊNCIO DO VAZIO: SUSPENSÃO AO PERDER O FOCO DA JANELA OU MINIMIZAR
  // OCORRE EXCLUSIVAMENTE APÓS O MAPA SER CARREGADO E O JOGO INICIADO (NUNCA NO LOADING / PRÉ-JOGO)
  const suspenderPorFoco = () => {
    // Se o jogo ainda não foi iniciado (fase do loading / menu), NÃO BLOQUEIA NEM PAUSA!
    if (!estaEmGameplay()) {
      return;
    }
    try { SoundSystem.pausar(); } catch (e) {}
    if (!jogoPausado) {
      abrirMenuPausa("perda_foco");
    }
  };

  const restaurarPorFoco = () => {
    if (!estaEmGameplay()) {
      return;
    }
    if (!pausaPorPerdaFoco) {
      try { SoundSystem.retomar(); } catch (e) {}
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      suspenderPorFoco();
    } else {
      restaurarPorFoco();
    }
  });

  window.addEventListener("blur", () => {
    suspenderPorFoco();
  });

  window.addEventListener("focus", () => {
    restaurarPorFoco();
  });

  // TOUCH & POINTER EVENTS
  let espacoPressionado = false;

  // REDE DE SEGURANÇA: Se o usuário interagir com a tela e não houver menus iniciais abertos,
  // consagra formalmente o estado de gameplay ativo
  window.addEventListener("pointerdown", () => {
    if (carregamentoConcluido && !jogoIniciado) {
      const elMenu = document.getElementById("menuPrincipalVazio");
      const elCamp = document.getElementById("telaDetalhesCampanha");
      const elLore = document.getElementById("modalLoreNovoJogo");
      const menuAberto = elMenu && elMenu.style.display !== "none" && elMenu.classList.contains("ativo");
      const campAberta = elCamp && elCamp.style.display !== "none" && elCamp.classList.contains("ativo");
      const loreAberto = elLore && elLore.style.display !== "none" && elLore.classList.contains("ativo");
      if (!menuAberto && !campAberta && !loreAberto) {
        jogoIniciado = true;
        despertou = true;
      }
    }
  }, { passive: true });

  window.addEventListener("keydown", (e) => {
    // Tecla ESC ou Tecla P: Alternância do Menu de Pausa & Fechamento de Modais
    if (e.key === "Escape" || e.code === "KeyP") {
      const modalAudio = document.getElementById("modalPreferenciasAudio");
      const modalSnap = document.getElementById("modalSnapshot");
      const painelDbg = document.getElementById("painelDebugSoberano");
      const cardInsp = document.getElementById("cardInspecaoCultural");
      const modalLore = document.getElementById("modalLoreNovoJogo");
      const telaCamp = document.getElementById("telaDetalhesCampanha");

      if (modalAudio && modalAudio.style.display === "flex") {
        modalAudio.style.display = "none";
        return;
      }
      if (modalSnap && modalSnap.classList.contains("aberto")) {
        modalSnap.classList.remove("aberto");
        return;
      }
      if (painelDbg && painelDbg.style.display !== "none") {
        painelDbg.style.display = "none";
        return;
      }
      if (cardInsp && cardInsp.style.display !== "none") {
        fecharInspecao();
        return;
      }
      if (modalLore && (modalLore.classList.contains("ativo") || modalLore.style.display === "flex")) {
        if (BloodCupLoading && typeof BloodCupLoading.fecharDialogoLoreNovoJogo === "function") {
          BloodCupLoading.fecharDialogoLoreNovoJogo();
        } else {
          modalLore.style.display = "none";
        }
        return;
      }
      if (telaCamp && (telaCamp.classList.contains("ativo") || telaCamp.style.display === "flex")) {
        if (BloodCupLoading && typeof BloodCupLoading.fecharTelaCampanha === "function") {
          BloodCupLoading.fecharTelaCampanha();
        } else {
          telaCamp.style.display = "none";
        }
        return;
      }

      // SOBERANIA TEMPORAL: O Menu de Pausa SÓ abre se estiver em pleno gameplay!
      if (!estaEmGameplay()) {
        return;
      }

      // Se nenhum sub-modal estiver ativo, alterna o Menu de Pausa Universal!
      e.preventDefault();
      toggleMenuPausa();
      return;
    }

    if (e.code === "Space" && !espacoPressionado) {
      espacoPressionado = true;
      if (embrulho) embrulho.classList.add("arrastando");
    }
    if (e.ctrlKey && !e.shiftKey && (e.key === "z" || e.key === "Z")) { e.preventDefault(); desfazer(); }
    if (e.ctrlKey && (e.key === "y" || e.key === "Y" || (e.shiftKey && (e.key === "z" || e.key === "Z")))) { e.preventDefault(); refazer(); }
    if (!e.ctrlKey && !e.altKey && (e.key === "x" || e.key === "X")) { alternarModoRaioX(); }
    if (!e.ctrlKey && !e.altKey && (e.key === "r" || e.key === "R" || e.code === "KeyR")) {
      e.preventDefault();
      girarOrientacaoConstrucao();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      espacoPressionado = false;
      if (!camera.arrastando && embrulho) embrulho.classList.remove("arrastando");
    }
  });

  if (embrulho) {
    embrulho.addEventListener("pointerdown", (e) => {
      // Isola eventos que não partiram diretamente do canvas (impede vazamento de estado de botões/menus)
      if (e.target && e.target !== canvas) {
        clicando = false;
        return;
      }

      touchState.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (touchState.touches.size >= 2) {
        touchState.pinchActive = true;
        touchState.stickActive = false;
        clicando = false;
        if (stickContainer) stickContainer.style.display = "none";
        const pontos = Array.from(touchState.touches.values());
        touchState.initialPinchDist = Math.hypot(pontos[0].x - pontos[1].x, pontos[0].y - pontos[1].y);
        touchState.lastPinchDist = touchState.initialPinchDist;
        touchState.initialPinchZoom = ThreeMapEngine.isInitialized ? ThreeMapEngine.zoom : camera.zoom;
        return;
      }

      if (e.button === 1 || e.button === 2 || e.shiftKey || espacoPressionado) {
        e.preventDefault();
        camera.arrastando = true;
        camera.inicioMouseX = e.clientX;
        camera.inicioMouseY = e.clientY;
        camera.cameraInicioX = camera.x;
        camera.cameraInicioY = camera.y;
        embrulho.classList.add("arrastando");
        return;
      }

      const rect = embrulho.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;

      // Se for touch no motor 2D legado (apenas quando ThreeMapEngine 3D não estiver ativo)
      if (e.pointerType === "touch" && !ThreeMapEngine.isInitialized && relativeX < rect.width * 0.38 && (e.clientY - rect.top) > rect.height * 0.45 && !touchState.stickActive) {
        touchState.stickActive = true;
        touchState.stickId = e.pointerId;
        touchState.startX = e.clientX;
        touchState.startY = e.clientY;
        touchState.currentX = e.clientX;
        touchState.currentY = e.clientY;
        touchState.vx = 0;
        touchState.vy = 0;
        if (stickContainer) {
          stickContainer.style.left = `${relativeX}px`;
          stickContainer.style.top = `${e.clientY - rect.top}px`;
          stickContainer.style.display = "block";
        }
        if (stickKnob) stickKnob.style.transform = `translate(-50%, -50%)`;
        return;
      }

      if (e.button === 0 || e.pointerType === "touch") {
        clicando = e.pointerType !== "touch";
        if (ThreeMapEngine.isInitialized) {
          // No ThreeMapEngine 3D, a detecção de clique físico e Long-Press Radial é orquestrada de forma isolada
          return;
        }
        const { x, y } = obterPosicaoRelativa(e.clientX, e.clientY, canvas, camera, screenToIso);
        mouseGridX = x;
        mouseGridY = y;
        atualizarHud(x, y, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
        handleAplicarPincel(x, y);
      }
    });

    window.addEventListener("pointermove", (e) => {
      if (touchState.touches.has(e.pointerId)) {
        touchState.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (touchState.pinchActive && touchState.touches.size >= 2) {
        const pontos = Array.from(touchState.touches.values());
        const dist = Math.hypot(pontos[0].x - pontos[1].x, pontos[0].y - pontos[1].y);
        const midX = (pontos[0].x + pontos[1].x) / 2;
        const midY = (pontos[0].y + pontos[1].y) / 2;
        const anguloAtual = Math.atan2(pontos[1].y - pontos[0].y, pontos[1].x - pontos[0].x);

        if (touchState.lastPinchDist && touchState.lastPinchDist > 0 && Math.abs(dist - touchState.lastPinchDist) > 1.0) {
          const ratio = dist / touchState.lastPinchDist;
          if (ThreeMapEngine.isInitialized) {
            ThreeMapEngine.zoomToCursor(midX, midY, ratio);
            camera.zoom = ThreeMapEngine.zoom;
          } else {
            const novoZoom = Math.min(Math.max(camera.zoom * ratio, 0.3), 4.5);
            camera.x = midX - (midX - camera.x) * (novoZoom / camera.zoom);
            camera.y = midY - (midY - camera.y) * (novoZoom / camera.zoom);
            camera.zoom = novoZoom;
          }
          touchState.lastPinchDist = dist;
          atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
        }

        // Rotação livre contínua em 360° com gesto de pinça/twist (2 dedos mobile)
        if (touchState.lastPinchAngle !== undefined && touchState.lastPinchAngle !== null) {
          let deltaAngulo = anguloAtual - touchState.lastPinchAngle;
          if (deltaAngulo > Math.PI) deltaAngulo -= Math.PI * 2;
          if (deltaAngulo < -Math.PI) deltaAngulo += Math.PI * 2;
          if (Math.abs(deltaAngulo) > 0.015 && ThreeMapEngine.isInitialized) {
            ThreeMapEngine.targetYaw += deltaAngulo * 1.15;
            ThreeMapEngine.markDirty(300);
          }
        }
        touchState.lastPinchAngle = anguloAtual;
        return;
      }

      if (touchState.stickActive && e.pointerId === touchState.stickId) {
        touchState.currentX = e.clientX;
        touchState.currentY = e.clientY;
        const deltaX = touchState.currentX - touchState.startX;
        const deltaY = touchState.currentY - touchState.startY;
        const distancia = Math.hypot(deltaX, deltaY);
        const angulo = Math.atan2(deltaY, deltaX);
        const limitado = Math.min(distancia, STICK_MAX_RADIUS);
        const knobX = Math.cos(angulo) * limitado;
        const knobY = Math.sin(angulo) * limitado;
        if (stickKnob) {
          stickKnob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;
        }
        if (distancia > 8) {
          touchState.vx = knobX / STICK_MAX_RADIUS;
          touchState.vy = knobY / STICK_MAX_RADIUS;
        } else {
          touchState.vx = 0;
          touchState.vy = 0;
        }
        return;
      }

      if (camera.arrastando) {
        camera.x = camera.cameraInicioX + (e.clientX - camera.inicioMouseX);
        camera.y = camera.cameraInicioY + (e.clientY - camera.inicioMouseY);
        return;
      }

      if (ThreeMapEngine.isInitialized) {
        if (clicando && (ferramentaAtual === "pintar" || ferramentaAtual === "apagar")) {
          if (ThreeMapEngine.mouseGrid.x >= 0 && ThreeMapEngine.mouseGrid.y >= 0) {
            handleAplicarPincel(ThreeMapEngine.mouseGrid.x, ThreeMapEngine.mouseGrid.y);
            ThreeMapEngine.syncGrid(grid);
          }
        }
        return;
      }

      const { x, y } = obterPosicaoRelativa(e.clientX, e.clientY, canvas, camera, screenToIso);
      mouseGridX = x;
      mouseGridY = y;
      atualizarHud(x, y, camera, fps, ultimoTilesVisiveis, GRID_SIZE);

      if (clicando && (ferramentaAtual === "pintar" || ferramentaAtual === "apagar")) {
        handleAplicarPincel(x, y);
      }
    });

    const liberarToque = (e) => {
      touchState.touches.delete(e.pointerId);
      if (e.pointerId === touchState.stickId) {
        touchState.stickActive = false;
        touchState.stickId = null;
        touchState.vx = 0;
        touchState.vy = 0;
        if (stickContainer) stickContainer.style.display = "none";
      }
      if (touchState.touches.size < 2) {
        touchState.pinchActive = false;
        touchState.lastPinchDist = 0;
        touchState.lastPinchAngle = null;
      }
      clicando = false;
      if (camera.arrastando) {
        camera.arrastando = false;
        if (embrulho) embrulho.classList.remove("arrastando");
      }
    };

    window.addEventListener("pointerup", liberarToque);
    window.addEventListener("pointercancel", liberarToque);

    embrulho.addEventListener("wheel", (e) => {
      e.preventDefault();
      const fator = e.deltaY < 0 ? 1.14 : 0.88;
      if (ThreeMapEngine.isInitialized) {
        ThreeMapEngine.zoomToCursor(e.clientX, e.clientY, fator);
        camera.zoom = ThreeMapEngine.zoom;
        atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
        return;
      }
      const zoomAntigo = camera.zoom;
      const novoZoom = Math.min(Math.max(camera.zoom * fator, 0.25), 3.0);
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      camera.x = mouseX - (mouseX - camera.x) * (novoZoom / zoomAntigo);
      camera.y = mouseY - (mouseY - camera.y) * (novoZoom / zoomAntigo);
      camera.zoom = novoZoom;
      atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
    }, { passive: false });

    if (canvas) {
      canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }
}

// LOOP PRINCIPAL DE RENDERIZAÇÃO 60 FPS
let ultimoTempo = typeof performance !== "undefined" ? performance.now() : 0;

function render(tempoAtual) {
  // MODO DE REPOUSO / PAUSA: ALÍVIO ATÔMICO DE GPU (0% CONSUMO EM SEGUNDO PLANO)
  if (jogoPausado) {
    ultimoTempo = tempoAtual;
    ultimoTempoFps = tempoAtual;
    setTimeout(() => {
      requestAnimationFrame(render);
    }, 400);
    return;
  }

  const dt = Math.min((tempoAtual - ultimoTempo) / 1000, 0.1);
  ultimoTempo = tempoAtual;

  // VERIFICAÇÃO SOBERANA DE SUSPENSÃO TEMPORAL (LOADING OU MUDANÇA DE MAPA)
  // Se o jogo está no preloader/loading do cálice, no menu do trono, na tela de campanha ou em
  // transição cerimonial de mapa, a simulação do mundo fica rigorosamente congelada.
  const podeSimularMundo = despertou && carregamentoConcluido && !emTransicaoMapa && estaEmGameplay();

  if (!podeSimularMundo) {
    // Mantém o Three.js vivo e sincronizado, mas congelado (dt = 0) para que
    // shaders compilem e a cena permaneça estática sob a cortina sem avançar a vida do reino.
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.animacoesAtivas = animacoesAtivas;
      ThreeMapEngine.syncCreatures(GameState.criaturas);
      ThreeMapEngine.render(0, modoNoite, opacidadeNoiteAtual);
      if (ForegroundLayerSystem && typeof ForegroundLayerSystem.renderOverlayFrame === "function") {
        ForegroundLayerSystem.renderOverlayFrame(camera);
      }
      DebugSystem.update(0, grid, GameState.criaturas, CATALOGO, GameState);
    }
    requestAnimationFrame(render);
    return;
  }

  // A PARTIR DAQUI: GAMEPLAY ATIVO A 60 FPS COM O MAPA VISÍVEL AOS OLHOS DO JOGADOR
  tempoGlobal += dt;

  contagemQuadros++;
  if (tempoAtual - ultimoTempoFps >= 1000) {
    fps = contagemQuadros;
    contagemQuadros = 0;
    ultimoTempoFps = tempoAtual;
    const hudFps = document.getElementById("hudFps"); if (hudFps) hudFps.textContent = fps;
    const mFps = document.getElementById("mFps"); if (mFps) mFps.textContent = fps;
    const sFps = document.getElementById("statVitalsFps"); if (sFps) sFps.textContent = `${fps} Hz`;
    atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
    renderizarPainelTelemetria(GameState);
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.syncGrid(grid);
    }
  }

  // Atualizar simulação
  PathfinderSystem.processarCiclo();
  atualizarVirtualStickMovement(dt, camera, touchState, () => atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE));
  if (ForegroundLayerSystem) {
    ForegroundLayerSystem.cursor = (mouseGridX >= 0 && mouseGridY >= 0) ? { x: mouseGridX, y: mouseGridY } : null;
    ForegroundLayerSystem.updateCameraTween(dt * 1000, camera);
    ForegroundLayerSystem.updateTriggers(dt);
  }

  tempoUltimoSussurro += dt;
  if (tempoUltimoSussurro > 10.0) {
    tempoUltimoSussurro = 0;
    dispararSussurroAleatorio(SUSSURROS_CANONICOS);
  }

  if (!DebugSystem.npcAutomacaoPausada) {
    atualizarAgentes(
      dt,
      animacoesAtivas,
      grid,
      GameState.criaturas,
      GameState,
      TIERS_EVOLUCAO,
      spawnParticula,
      isoX,
      isoY,
      (idObj, g) => gridTemObjeto(idObj, g),
      (x, y, g) => ehCelulaCaminhavel(x, y, g),
      (x, y, g) => ehViaPreferencial(x, y, g),
      () => {
        salvarEstadoJogo();
        atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
        renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
      },
      {
        jobBoard: JobBoard,
        dispararSussurro,
        onBitUnlocked: () => {
          SoundSystem.playTomo();
          sincronizarMetaConquistas(GameState);
          renderizarAltarBiomas();
          montarCatalogoUI(
            categoriaAtual,
            CATALOGO,
            ORDENS,
            TOMOS,
            GameState,
            tileSelecionado,
            handleSelecionarTile,
            desenharTileTerrenoVetorial,
            desenharObjetoVetorial
          );
        }
      }
    );
  }

  // Ciclo Digestivo da Flora: germinação contínua de árvores e renovação de madeira
  if (animacoesAtivas) {
    atualizarRegeneracaoFlora(grid, dt, spawnParticula, isoX, isoY, GRID_SIZE);
  }

  atualizarParticulas(dt, animacoesAtivas, grid, CATALOGO, isoX, isoY, GRID_SIZE);
  atualizarFauna(dt, animacoesAtivas, isoX, isoY, GRID_SIZE);

  // Cálculo Dinâmico do Ciclo Cósmico Dia / Noite (Período: 180s)
  const periodoCiclo = 180;
  const faseCiclo = (tempoGlobal % periodoCiclo) / periodoCiclo;

  if (modoNoiteManual !== null) {
    opacidadeNoiteAtual = modoNoiteManual ? 0.56 : 0;
    modoNoite = modoNoiteManual;
  } else {
    if (faseCiclo >= 0.45 && faseCiclo < 0.55) {
      opacidadeNoiteAtual = ((faseCiclo - 0.45) / 0.10) * 0.56;
    } else if (faseCiclo >= 0.55 && faseCiclo < 0.90) {
      opacidadeNoiteAtual = 0.56;
    } else if (faseCiclo >= 0.90 && faseCiclo < 1.0) {
      opacidadeNoiteAtual = (1.0 - ((faseCiclo - 0.90) / 0.10)) * 0.56;
    } else {
      opacidadeNoiteAtual = 0;
    }
    modoNoite = opacidadeNoiteAtual > 0.1;
  }

  // RENDERIZAÇÃO SOBERANA NO TRONO 3D ISOMÉTRICO (ThreeMapEngine)
  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.animacoesAtivas = animacoesAtivas;
    ThreeMapEngine.syncCreatures(GameState.criaturas);
    ThreeMapEngine.render(dt, modoNoite, opacidadeNoiteAtual);
    if (ForegroundLayerSystem && typeof ForegroundLayerSystem.renderOverlayFrame === "function") {
      ForegroundLayerSystem.renderOverlayFrame(camera);
    }
    DebugSystem.update(dt, grid, GameState.criaturas, CATALOGO, GameState);
  }

  requestAnimationFrame(render);
}

// BOOTSTRAP GERAL
export async function inicializar() {
  const elLoading = document.getElementById("telaCarregamentoVazio");
  const elBarra = document.getElementById("loadingBarraProgresso");
  const elPasso = document.getElementById("loadingPassoTexto");
  const elPct = document.getElementById("loadingPctTexto");
  const elLore = document.getElementById("loadingLoreTexto");
  const elMenu = document.getElementById("menuPrincipalVazio");
  const elCamadaTextos = document.getElementById("loadingCamadaTextos");

  carregamentoConcluido = false;
  despertou = false;
  jogoIniciado = false;

  // INICIALIZA O MOTOR DO CÁLICE DE SANGUE VISCERAL E MENU DO TRONO
  try {
    BloodCupLoading.init({
      canvas: document.getElementById("bloodCupCanvas"),
      container: elLoading,
      elMenu: elMenu,
      elCamadaTextos: elCamadaTextos,
      elPctTexto: elPct,
      elPassoTexto: elPasso,
      elLoreTexto: elLore
    });
  } catch (errCalice) {
    console.warn("[VOID_OS] Alerta ao inicializar BloodCupLoading:", errCalice);
  }

  // ATIVAÇÃO IMEDIATA DO NEXUS DE EVENTOS (TECLADO ESC, FOCO E BLUR PRONTOS NO 1º INSTANTE)
  configurarEventosDOM();

  const atualizarLoading = (pct, texto, lore = null, itemNome = null, itemCategoria = null) => {
    if (elBarra) elBarra.style.width = `${pct}%`;
    if (elPct) elPct.textContent = `${pct}%`;
    if (elPasso) elPasso.textContent = texto;
    if (lore && elLore) elLore.textContent = `"${lore}"`;

    if (BloodCupLoading && typeof BloodCupLoading.setProgress === "function") {
      BloodCupLoading.setProgress(pct, texto, lore, itemNome, itemCategoria);
    }
  };

  const executarDespertarVisceral = (callbackAposDespertar = null) => {
    // SOBERANIA DE TRANSIÇÃO: A partir deste exato momento o jogo foi iniciado!
    // A tecla ESC e a perda de foco começam a bloquear/pausar a partir daqui.
    jogoIniciado = true;
    despertou = true;
    if (typeof window !== "undefined") {
      window._jogoIniciado = true;
    }

    // Expurga de imediato todos os overlays e libera 100% da GPU para o Three.js
    if (BloodCupLoading) {
      BloodCupLoading.ativo = false;
      if (typeof BloodCupLoading.destruir === "function") {
        try { BloodCupLoading.destruir(); } catch (e) {}
      }
    }
    const elLoading = document.getElementById("telaCarregamentoVazio");
    if (elLoading) {
      elLoading.style.display = "none";
      elLoading.classList.add("ocultar");
    }
    const elMenu = document.getElementById("menuPrincipalVazio");
    if (elMenu) { elMenu.style.display = "none"; elMenu.classList.remove("ativo"); }
    const elCamp = document.getElementById("telaDetalhesCampanha");
    if (elCamp) { elCamp.style.display = "none"; elCamp.classList.remove("ativo"); }
    const elLore = document.getElementById("modalLoreNovoJogo");
    if (elLore) { elLore.style.display = "none"; elLore.classList.remove("ativo"); }

    // Reseta o relógio para o tempo atual exato, evitando salto ou acúmulo de dt da fase de carregamento
    ultimoTempo = typeof performance !== "undefined" ? performance.now() : 0;
    ultimoTempoFps = ultimoTempo;

    // Dispara eco sonoro e tátil do despertar
    try {
      SoundSystem.iniciar();
      SoundSystem.playTomo();
    } catch (e) {}

    if (typeof navigator !== "undefined" && navigator.vibrate && SoundSystem.hapticAtivo !== false) {
      navigator.vibrate([40, 60, 80]);
    }

    if (typeof callbackAposDespertar === "function") {
      callbackAposDespertar();
    }

    // Marca a cena como viva para transição suave a 60 fps
    if (ThreeMapEngine.isInitialized) {
      ThreeMapEngine.markDirty(3000);
    }
  };

  // Vinculação de atalhos e botões do Menu do Trono com a Tela de Campanha do Dexie
  const vincularBotoesMenuTrono = (diagAtual = null) => {
    // BOTÃO 1: RETOMAR DOMÍNIO (MÍNIMO DE INFORMAÇÃO, ABRE A EXPEDIÇÃO DO REINO)
    const btnRetomar = document.getElementById("btnMenuRetomarDominio");
    if (btnRetomar) {
      btnRetomar.onclick = (e) => {
        e.stopPropagation();
        SoundSystem.iniciar();
        SoundSystem.playClick();
        if (BloodCupLoading && typeof BloodCupLoading.abrirTelaCampanha === "function") {
          BloodCupLoading.abrirTelaCampanha(diagAtual, (biomaEscolhido, atoEscolhido) => {
            if (biomaEscolhido && biomaEscolhido !== GameState.biomaAtivo) {
              iniciarBiomaSelecionado(biomaEscolhido, true);
            }
            executarDespertarVisceral();
          });
        } else {
          executarDespertarVisceral();
        }
      };
    }

    // BOTÃO 2: NOVO DOMÍNIO · REINICIAR (ZERADO NO DEXIE COM DIÁLOGO DE LORE E BATISMO DA LEGIÃO)
    const btnNovo = document.getElementById("btnMenuNovoDominio");
    if (btnNovo) {
      btnNovo.onclick = (e) => {
        e.stopPropagation();
        SoundSystem.iniciar();
        SoundSystem.playClick();

        const nomeLegiaoAtual = GameState.nomeLegiao || (diagAtual?.nomeLegiao) || "Legião dos Sem Nome";

        if (BloodCupLoading && typeof BloodCupLoading.abrirDialogoLoreNovoJogo === "function") {
          BloodCupLoading.abrirDialogoLoreNovoJogo(nomeLegiaoAtual, async (nomeConsagrado) => {
            const nomeFinal = (nomeConsagrado || nomeLegiaoAtual || "Legião dos Sem Nome").trim();

            // 1. Zera o DexieDB e consagra o novo nome da Legião
            await VoidStorage.zerarDominio(nomeFinal);
            await VoidStorage.salvarNomeLegiao(nomeFinal);

            // 2. Reseta o estado em memória com a nova Legião batizada
            zerarEstado(GameState, nomeFinal);
            GameState.nomeLegiao = nomeFinal;

            // 3. Reconstrói a grade virgem padrão do Ato I
            grid = [];
            for (let x = 0; x < GRID_SIZE; x++) {
              grid[x] = [];
              for (let y = 0; y < GRID_SIZE; y++) {
                grid[x][y] = { terreno: "dark_grass", objeto: null, elevacao: 0, faseAnim: Math.random() * Math.PI * 2, nivel: 1 };
              }
            }
            aplicarPreset("dark_forest", grid, GRID_SIZE, {
              salvarHistorico: () => {
                historico = [JSON.stringify(grid)];
                salvarNoStorage(grid, STORAGE_KEY);
              }
            });

            VoidStorage.salvarGrid(grid, true);
            PathfinderSystem.initEasyStar(grid);

            // 4. Sincroniza o Motor 3D Three.js e limpa avatares anteriores
            if (ThreeMapEngine.isInitialized) {
              ThreeMapEngine.syncGrid(grid);
              if (CharacterSystem3D && typeof CharacterSystem3D.limpar === "function") {
                CharacterSystem3D.limpar();
              }
              ThreeMapEngine.markDirty(3000);
            }

            // 5. Atualiza contadores visuais e acorda a cena
            atualizarEstoqueUI();
            executarDespertarVisceral();
          });
        } else {
          executarDespertarVisceral(() => {
            abrirAltarInicio();
          });
        }
      };
    }

    const btnForja = document.getElementById("btnMenuCentralForja");
    if (btnForja) {
      btnForja.onclick = (e) => {
        e.stopPropagation();
        window.location.hash = "#/forja";
      };
    }

    const btnAudio = document.getElementById("btnMenuPreferenciaAudio");
    const iconeAudio = document.getElementById("menuAudioIcone");
    if (btnAudio) {
      btnAudio.onclick = (e) => {
        e.stopPropagation();
        SoundSystem.iniciar();
        SoundSystem.playClick();
        if (BloodCupLoading && typeof BloodCupLoading.abrirPreferenciasAudio === "function") {
          BloodCupLoading.abrirPreferenciasAudio(SoundSystem);
        } else {
          const ativo = SoundSystem.toggleMute ? SoundSystem.toggleMute() : true;
          if (iconeAudio) {
            iconeAudio.textContent = ativo ? "🔊 SOM: ATIVO" : "🔇 SOM: MUTADO";
          }
        }
      };
    }
  };

  const onKeyDespertar = (e) => {
    if (carregamentoConcluido && !despertou) {
      if (e.key === "Enter" || e.key === " ") {
        executarDespertarVisceral();
        window.removeEventListener("keydown", onKeyDespertar);
      }
    }
  };
  window.addEventListener("keydown", onKeyDespertar);

  try {
    atualizarLoading(10, "Invocando Substrato Isométrico e Shaders Carmesins...", SUSSURROS_CANONICOS[0], "🌑 Shaders do Vazio", "Pipeline Isométrico PBR");

    // Inspeciona parâmetros enviados pela Central da Forja (#/forja) ou URL
    let abrirAltarAutomaticamente = false;
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get("purgeCache") === "1") {
          if ("serviceWorker" in navigator) {
            navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
          }
          if ("caches" in window) {
            window.caches.keys().then((keys) => keys.forEach((k) => window.caches.delete(k))).catch(() => {});
          }
        }
        if (params.get("resetSave") === "1") {
          if (typeof localStorage !== "undefined") {
            localStorage.removeItem(STORAGE_KEY);
          }
          resetarEstadoJogo(GameState, false);
          abrirAltarAutomaticamente = true;
        }
        if (params.get("altar") === "1") {
          abrirAltarAutomaticamente = true;
        }
      } catch (e) {}
    }

    await VoidStorage.init();
    if (typeof window !== "undefined" && !window._voidBeforeUnloadBound) {
      window._voidBeforeUnloadBound = true;
      window.addEventListener("beforeunload", () => {
        VoidStorage.forcarSalvarGridImediato();
        forcarSalvarEstadoImediato();
      });
    }

    // Carregamento Assíncrono Soberano do Dexie (IndexedDB)
    await carregarEstadoJogoAsync(GameState);

    FBXModelManager.init();
    await manifestService.init(true);  // forceReload: sempre buscar manifesto fresco (cache-bust)
    manifestService.rehydrateGameCatalog(CATALOGO, FBXModelManager);
    manifestService.setupLiveSync(
      CATALOGO,
      FBXModelManager,
      (syncPayload) => {
        if (syncPayload && Array.isArray(syncPayload.deletedModelIds) && syncPayload.deletedModelIds.length > 0) {
          const delSet = new Set(syncPayload.deletedModelIds.map(id => String(id).toLowerCase()));
          const anchorsRemoved = [];
          for (let x = 0; x < GRID_SIZE; x++) {
            for (let y = 0; y < GRID_SIZE; y++) {
              const obj = grid[x]?.[y]?.objeto;
              if (obj && delSet.has(String(obj).toLowerCase())) {
                grid[x][y].objeto = null;
                grid[x][y].bloqueado = false;
                grid[x][y].ancora = null;
                anchorsRemoved.push(`${x},${y}`);
              }
            }
          }
          if (anchorsRemoved.length > 0) {
            const anchorSet = new Set(anchorsRemoved);
            for (let x = 0; x < GRID_SIZE; x++) {
              for (let y = 0; y < GRID_SIZE; y++) {
                const anc = grid[x]?.[y]?.ancora;
                if (anc && anchorSet.has(`${anc.x},${anc.y}`)) {
                  grid[x][y].bloqueado = false;
                  grid[x][y].ancora = null;
                }
              }
            }
            salvarNoStorage(grid, STORAGE_KEY);
          }
        }
        montarCatalogoUI(categoriaAtual, CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
        if (ThreeMapEngine && typeof ThreeMapEngine.syncGrid === "function") {
          ThreeMapEngine.syncGrid(grid);
        }
      },
      (mapData) => {
        if (!mapData || !Array.isArray(mapData.nodes)) return;
        aplicarMapaPersistenteNoGrid(mapData, grid, GRID_SIZE);
        historico.push(JSON.stringify(grid));
        salvarNoStorage(grid, STORAGE_KEY);
        if (VoidStorage && typeof VoidStorage.salvarGrid === "function") {
          VoidStorage.salvarGrid(grid);
        }
        if (PathfinderSystem && typeof PathfinderSystem.initEasyStar === "function") {
          PathfinderSystem.initEasyStar(grid);
        }
        if (ThreeMapEngine && typeof ThreeMapEngine.syncGrid === "function") {
          ThreeMapEngine.syncGrid(grid);
        }
      }
    );
    window.VoidManifestService = manifestService;
    AtlasCache.init(CATALOGO, TILE_W, TILE_H, desenharTileTerrenoVetorial, desenharObjetoVetorial);
    ajustarTamanhoCanvas();

    atualizarLoading(25, "Estruturando Grade Cósmica 24x24 e Terrenos...", SUSSURROS_CANONICOS[1], "📐 Matriz Isométrica", "Substrato do Terreno");

    let savedGrid = carregarDoStorage(STORAGE_KEY, GRID_SIZE);
    if (!savedGrid) {
      savedGrid = await VoidStorage.carregarGrid(GRID_SIZE);
    }
    if (savedGrid) {
      grid = savedGrid;
      try {
        const forgeMapRaw = localStorage.getItem("fbx_forge_map_necro_ato_1_floresta");
        if (forgeMapRaw) {
          const forgeMap = JSON.parse(forgeMapRaw);
          if (forgeMap && Array.isArray(forgeMap.nodes) && forgeMap.nodes.length > 0) {
            aplicarMapaPersistenteNoGrid(forgeMap, grid, GRID_SIZE);
            salvarNoStorage(grid, STORAGE_KEY);
          }
        }
      } catch (e) {}
      historico = [JSON.stringify(grid)];
      historicoRefazer = [];
    } else {
      grid = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        grid[x] = [];
        for (let y = 0; y < GRID_SIZE; y++) {
          grid[x][y] = { terreno: "dark_grass", objeto: null, elevacao: 0, faseAnim: Math.random() * Math.PI * 2, nivel: 1 };
        }
      }
      let loadedPersistentAct1 = false;
      try {
        const cacheVer = (typeof localStorage !== "undefined" && localStorage.getItem("necro_map_version")) || "2.4.2";
        const respMap = await fetch(`./js/data/maps/act_01_floresta.json?v=${cacheVer}`, { cache: "no-cache" });
        if (respMap.ok) {
          const serverMap = await respMap.json();
          if (serverMap && Array.isArray(serverMap.nodes) && serverMap.nodes.length > 0) {
            loadedPersistentAct1 = aplicarMapaPersistenteNoGrid(serverMap, grid, GRID_SIZE);
            if (loadedPersistentAct1) {
              historico = [JSON.stringify(grid)];
              salvarNoStorage(grid, STORAGE_KEY);
            }
          }
        }
      } catch (e) {}

      if (!loadedPersistentAct1) {
        aplicarPreset("dark_forest", grid, GRID_SIZE, {
          salvarHistorico: () => {
            historico = [JSON.stringify(grid)];
            salvarNoStorage(grid, STORAGE_KEY);
          }
        });
      }
    }

    PathfinderSystem.initEasyStar(grid);
    carregarEstadoJogo();
    sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE, JobBoard, GameState);

    // INICIALIZA O MOTOR 3D ISOMÉTRICO (ThreeMapEngine)
    const canvas = document.getElementById("isometricCanvas");
    const embrulho = document.getElementById("canvasWrap");

    window.ThreeMapEngine = ThreeMapEngine;
    window.FBXModelManager = FBXModelManager;
    window.CharacterSystem3D = CharacterSystem3D;
    window.DebugSystem = DebugSystem;
    ThreeMapEngine.init(canvas, embrulho);
    if (ForegroundLayerSystem && typeof ForegroundLayerSystem.initOverlayCanvas === "function" && embrulho) {
      ForegroundLayerSystem.initOverlayCanvas(embrulho);
    }
    DebugSystem.init(ThreeMapEngine);

    atualizarLoading(45, "Materializando Estruturas e Árvores...", SUSSURROS_CANONICOS[2], "🌲 Floresta & Assentamento", "Malhas do Domínio");

    // Identifica todos os objetos reais presentes na grade atual
    const objetosNoGrid = new Set();
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        if (grid[x] && grid[x][y] && grid[x][y].objeto) {
          objetosNoGrid.add(grid[x][y].objeto);
        }
      }
    }
    // Adiciona estruturas iniciais essenciais para evitar qualquer fallback visual
    ["shack", "cottage", "granary", "stockpile", "stump", "flora_arvoredo_ancestral_degradado", "poi_nucleo_senhorial_era1_nv1", "flora_carvalho_ancestral_1", "flora_pinheiro_sombrio"].forEach(id => objetosNoGrid.add(id));

    // Carregamento REAL e rastreado dos modelos FBX com nomes do catálogo
    await FBXModelManager.preloadModelsList(Array.from(objetosNoGrid), (concluidos, total, idAtual) => {
      const pct = Math.min(75, 45 + Math.round((concluidos / total) * 30));
      const def = CATALOGO[idAtual];
      const itemNome = def ? `${def.icone || "🏛"} ${def.nome}` : idAtual;
      const itemCat = def ? (def.cat === "infra" ? "Habitação & Infraestrutura" : def.cat === "refino" ? "Órgão de Refino" : "Flora & Natureza") : "Malha Isométrica 3D";
      atualizarLoading(pct, `Forjando: ${itemNome} (${concluidos}/${total})...`, null, itemNome, itemCat);
    });

    atualizarLoading(78, "Animando Criaturas da Legião...", SUSSURROS_CANONICOS[5], "👥 Criaturas da Legião", "SkinnedMesh & Animações");

    // Carregamento REAL e rastreado dos Avatares 3D e Animações
    if (CharacterSystem3D && typeof CharacterSystem3D.preloadCharacters === "function") {
      await CharacterSystem3D.preloadCharacters((msg) => {
        atualizarLoading(88, msg, SUSSURROS_CANONICOS[3], "👥 Carniçal Arrastador", "Avatar Mixamo SkinnedMesh");
      });
    }

    atualizarLoading(92, "Ancorando Luzes Físicas e Câmera Isométrica...", SUSSURROS_CANONICOS[7], "☀️ Iluminação PBR", "Câmera e Sombras");

    ThreeMapEngine.onTileClick = (gx, gy, e) => {
      mouseGridX = gx;
      mouseGridY = gy;
      atualizarHud(gx, gy, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
      if (DungeonStudioModule && DungeonStudioModule.ativo) {
        const handled = DungeonStudioModule.handleTileClick(gx, gy, e);
        if (handled) return;
      }
      handleAplicarPincel(gx, gy);
      ThreeMapEngine.syncGrid(grid);
      atualizarCursorTresD(gx, gy);
    };
    ThreeMapEngine.onTileHold = (gx, gy, clientX, clientY) => {
      const tapInfo = classifyGridTap(gx, gy, grid, CATALOGO, GameState.criaturas);
      if (!tapInfo.hasScenarioItem) return false;
      SoundSystem.playToolSwitch();
      if (typeof ThreeMapEngine.triggerBuildingPulse === "function") {
        ThreeMapEngine.triggerBuildingPulse(tapInfo.rootGx, tapInfo.rootGy);
      }
      if (typeof ThreeMapEngine.setSelectedCell === "function") {
        ThreeMapEngine.setSelectedCell(tapInfo.rootGx, tapInfo.rootGy);
      }
      if (RadialTouchMenu && typeof RadialTouchMenu.openAt === "function") {
        RadialTouchMenu.openAt(clientX, clientY, tapInfo);
        return true;
      }
      return false;
    };
    ThreeMapEngine.onTileHover = (gx, gy) => {
      mouseGridX = gx;
      mouseGridY = gy;
      atualizarHud(gx, gy, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
      if (DungeonStudioModule && DungeonStudioModule.ativo) {
        DungeonStudioModule.handleTileHover(gx, gy);
      }
      atualizarCursorTresD(gx, gy);
    };

    // Sincroniza grade e criaturas com todos os modelos já em memória
    ThreeMapEngine.syncGrid(grid);
    ThreeMapEngine.syncCreatures(GameState.criaturas);

    DungeonStudioModule.init(ThreeMapEngine, grid, CATALOGO, () => {
      ThreeMapEngine.syncGrid(grid);
    });
    window.DungeonStudioModule = DungeonStudioModule;

    atualizarBotoesFerramentas(ferramentaAtual);
    montarCatalogoUI("infra", CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
    handleSelecionarTile("shack");
    atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
    renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura, handleComprarCriatura, grid, CATALOGO);
    centralizarCamera();

    // 100%: Realidade Consagrada! Shaders compilados e cena pré-aquecida
    atualizarLoading(100, "Realidade Consagrada: Cálice Cheio!", SUSSURROS_CANONICOS[7], "🌒 Reino Consagrado", "Pronto para Incursão");
    carregamentoConcluido = true;

    // Diagnóstico Soberano em Tempo Real do Dexie (IndexedDB)
    const diagFinal = await VoidStorage.obterDiagnosticoDominioCompleto();
    const tomoData = (Array.isArray(TOMOS) ? TOMOS.find(t => t.id === GameState.tomoAtual) : null) || (TOMOS && TOMOS[0]) || { nome: "O Despertar da Carne" };
    const biomaDef = (Array.isArray(BIOMAS_INICIAIS) ? BIOMAS_INICIAIS.find(b => b.id === GameState.biomaAtivo) : null) || { nome: "Floresta Negra", icone: "🌲" };

    diagFinal.tomoNome = tomoData ? tomoData.nome : `Tomo ${GameState.tomoAtual || 1}`;
    diagFinal.biomaNome = biomaDef.nome || "Floresta Negra";
    diagFinal.biomaIcone = biomaDef.icone || "🌲";

    vincularBotoesMenuTrono(diagFinal);

    if (BloodCupLoading && typeof BloodCupLoading.transicionarParaMenu === "function") {
      BloodCupLoading.transicionarParaMenu(diagFinal);
    }

  } catch (erroInit) {
    console.error("[VOID_OS] Alerta na inicialização:", erroInit);
    executarDespertarVisceral();
  }

  if (typeof document !== "undefined") {
    const desbloquearAudio = () => {
      SoundSystem.iniciar();
      document.removeEventListener("pointerdown", desbloquearAudio);
    };
    document.addEventListener("pointerdown", desbloquearAudio);
  }

  // Limpeza de Service Workers para assegurar execução de código fresco em tempo real
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister().catch(() => {}));
    }).catch(() => {});
  }

  requestAnimationFrame(render);
}

// Iniciar quando o DOM estiver pronto
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      inicializar().catch((e) => console.error("[VOID_OS] Erro fatal na inicialização:", e));
    });
  } else {
    inicializar().catch((e) => console.error("[VOID_OS] Erro fatal na inicialização:", e));
  }
}
