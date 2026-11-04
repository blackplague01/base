/**
 * VOID_OS Town Builder - Main Entrypoint
 * Orquestração dos Subsistemas Canônicos, Loop 60 FPS e Bootstrap da Aplicação.
 * Protocolo do Arquiteto do Vazio.
 */

import { EngineRegistry } from "./core/EngineRegistry.js";
import { SoundSystem } from "./core/SoundSystem.js";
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
  salvarEstadoJogo,
  carregarEstadoJogo
} from "./core/GameState.js";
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
import { DebugSystem } from "./engine/DebugSystem.js";
import { AtlasCache } from "./engine/AtlasCache.js";
import {
  desenharTileTerrenoVetorial,
  desenharTileTerreno,
  desenharObjetoVetorial,
  desenharObjetoPixelArt,
  desenharBordaAbismo,
  desenharReticulaCursor,
  renderizarIluminacaoNoite,
  atualizarFauna,
  renderizarFauna
} from "./engine/RenderSystem.js";
import {
  buscarRecursoParaTier,
  sincronizarAgentesComReino,
  evoluirCriatura,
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
  aplicarPincel
} from "./input/TouchHandler.js";
import {
  dispararSussurro,
  dispararSussurroAleatorio,
  atualizarHUDTotais,
  atualizarHud,
  atualizarBotoesHistorico,
  montarCatalogoUI,
  sincronizarAbasCategoria,
  atualizarBotoesFerramentas,
  alternarTamanhoPincel,
  renderizarPainelMutacao,
  renderizarPainelTomos,
  renderizarPainelTelemetria,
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
import { aplicarPreset } from "./ui/PresetSystem.js";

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

let ferramentaAtual = "pintar";
let tamanhoPincel = 1;
let tileSelecionado = "shack";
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
EngineRegistry.register("Touch", touchState);
EngineRegistry.register("Sound", SoundSystem);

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
  if (b1) { b1.classList.toggle("ativo", modoRaioX); b1.textContent = modoRaioX ? "💀 Raio-X: ON" : "💀 Raio-X: OFF"; }
  if (b2) { b2.classList.toggle("ativo", modoRaioX); b2.textContent = modoRaioX ? "💀 Raio-X: ON" : "💀 Raio-X: OFF"; }
  if (b3) { b3.classList.toggle("ativo", modoRaioX); }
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

  if (b1) { b1.classList.toggle("ativo", !mutado); b1.textContent = rotulo; }
  if (b2) { b2.classList.toggle("ativo", !mutado); b2.textContent = rotulo; }
  if (b3) { b3.classList.toggle("ativo", !mutado); b3.textContent = icone; }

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

function handleSelecionarTile(id) {
  SoundSystem.playClick();
  tileSelecionado = id;
  if (id) {
    FBXModelManager.loadModel(id);
  }
  const def = CATALOGO[id];
  if (def) {
    const ordemDef = ORDENS[def.cat];
    const ordemTexto = ordemDef ? `ORDEM: ${ordemDef.nome.toUpperCase()}` : "ORDEM";
    const ordemCor = ordemDef ? ordemDef.cor : "#f59e0b";

    // Desktop
    const dTop = document.getElementById("detalheNomeTopo"); if (dTop) dTop.textContent = def.nome;
    const dOrdem = document.getElementById("detalheOrdem"); if (dOrdem) { dOrdem.textContent = ordemTexto; dOrdem.style.color = ordemCor; }
    const dNome = document.getElementById("detalheNome"); if (dNome) dNome.textContent = def.nome.toUpperCase();
    const dDesc = document.getElementById("detalheDesc"); if (dDesc) dDesc.textContent = def.desc;

    // Mobile
    const mTop = document.getElementById("detalheNomeTopoMobile"); if (mTop) mTop.textContent = def.nome;
    const mOrdem = document.getElementById("detalheOrdemMobile"); if (mOrdem) { mOrdem.textContent = ordemTexto; mOrdem.style.color = ordemCor; }
    const mNome = document.getElementById("detalheNomeMobile"); if (mNome) mNome.textContent = def.nome.toUpperCase();
    const mDesc = document.getElementById("detalheDescMobile"); if (mDesc) mDesc.textContent = def.desc;
  }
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
    renderizarAltarBiomas();
  }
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
    renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura);
  } else {
    alert("Estoque insuficiente de Carne & Ossos para realizar esta mutação!");
  }
}

function handleAprimorarEdificio(gx, gy) {
  const ok = aprimorarEdificio(gx, gy, grid, CATALOGO, GameState, {
    spawnParticula,
    isoX,
    isoY,
    dispararSussurro,
    salvarHistorico,
    salvarEstadoJogo,
    sincronizarAgentesComReino: () => sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE),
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
    sincronizarAgentesComReino: () => sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE),
    fecharInspecao: fecharInspecaoCultural,
    dispararSussurro,
    gridSize: GRID_SIZE
  });
}

function handleAplicarPincel(gx, gy) {
  if (ferramentaAtual === "apagar") {
    SoundSystem.playDemolish();
  } else if (ferramentaAtual === "pintar") {
    const isWood = tileSelecionado.startsWith("shack") || tileSelecionado.startsWith("pine") || tileSelecionado.startsWith("oak") || tileSelecionado.startsWith("granary");
    SoundSystem.playBuild(isWood);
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
      selecionarTile: handleSelecionarTile,
      atualizarBotoesFerramentas: (novaFerramenta) => {
        ferramentaAtual = novaFerramenta;
        atualizarBotoesFerramentas(ferramentaAtual);
      },
      salvarHistorico,
      dispararSussurro,
      gridSize: GRID_SIZE
    }
  );
}

// ALTAR DE ENTRADA DO DOMÍNIO (BIOMAS DESBLOQUEÁVEIS, CONTINUAR, RESET SAVE & CACHE)
function renderizarAltarBiomas() {
  if (typeof document === "undefined") return;
  sincronizarMetaConquistas(GameState);
  const meta = lerMetaConquistas();
  const maxTomo = Math.max(GameState.tomoAtual || 1, meta.maxTomo || 1);
  const totalBits = new Set([...(GameState.bitsAtivos || []), ...(meta.bitsHistoricos || [])]).size;

  // Atualiza resumo do save atual no modal
  const boxSave = document.getElementById("altarResumoSaveBox");
  const txtSave = document.getElementById("altarResumoSaveTexto");
  const temSave = typeof localStorage !== "undefined" && Boolean(localStorage.getItem(STORAGE_KEY));
  if (boxSave && txtSave) {
    const popAtual = Array.isArray(GameState.criaturas) ? GameState.criaturas.length : 0;
    const est = GameState.estoque || { madeira: 0, carneOssos: 0, essencia: 0 };
    txtSave.textContent = `${temSave ? "Domínio Ativo" : "Novo Domínio"} · Tomo ${GameState.tomoAtual || 1} (Máx Histórico: T${maxTomo}) · Pop ${popAtual}/${MAX_CRIATURAS} · 🪵${est.madeira || 0} 🦴${est.carneOssos || 0} ✨${est.essencia || 0} · ${totalBits}/6 Bits`;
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
      const card = document.createElement("div");
      card.className = `altar-bioma-card ${liberado ? "" : "bloqueado"}`;
      card.innerHTML = `
        <div class="altar-bioma-topo">
          <div class="altar-bioma-titulo">
            <span class="altar-bioma-icone">${bioma.icone}</span>
            <div>
              <div class="altar-bioma-nome">${bioma.nome}</div>
              <div class="altar-bioma-ato">${bioma.ato}</div>
            </div>
          </div>
          <span class="altar-bioma-status ${liberado ? "liberado" : "trancado"}">
            ${liberado ? "✓ LIBERADO" : "🔒 BLOQUEADO"}
          </span>
        </div>
        <div class="altar-bioma-desc">${bioma.desc}</div>
        <div class="altar-bioma-req">
          <span>📜 ${bioma.reqTexto}</span>
          <span>${liberado ? "Toque para Inovar →" : "Conquista Pendente"}</span>
        </div>
      `;
      card.onclick = () => {
        if (!liberado) {
          dispararSussurro(`Bioma selado! Requisito: ${bioma.reqTexto}.`);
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
  if (typeof document === "undefined") return;
  renderizarAltarBiomas();
  const modal = document.getElementById("modalAltarInicio");
  if (modal) modal.classList.add("aberto");
}

function fecharAltarInicio() {
  if (typeof document === "undefined") return;
  const modal = document.getElementById("modalAltarInicio");
  if (modal) modal.classList.remove("aberto");
}

function iniciarBiomaSelecionado(biomaId, fecharModais = true) {
  const bDef = BIOMAS_INICIAIS.find((b) => b.id === biomaId);
  if (bDef && !biomaInicialDesbloqueado(bDef, GameState)) {
    dispararSussurro(`Este bioma ainda está selado (${bDef.reqTexto}).`);
    return;
  }

  SoundSystem.playTomo();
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

  sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE);
  salvarEstadoJogo();
  atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
  renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura);
  renderizarPainelTelemetria(GameState);
  renderizarAltarBiomas();

  if (ThreeMapEngine.isInitialized) {
    ThreeMapEngine.syncGrid(grid);
    centralizarCamera(true);
  }

  if (fecharModais) {
    fecharAltarInicio();
    fecharDrawer();
  }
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
  renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura);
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

// SETUP DE EVENTOS DOM E TOUCH
function configurarEventosDOM() {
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
  if (btnGE) btnGE.onclick = () => ThreeMapEngine.rotateLeft();

  const btnGD = document.getElementById("btnGirarDir");
  if (btnGD) btnGD.onclick = () => ThreeMapEngine.rotateRight();

  const btnC = document.getElementById("btnCentralizar"); if (btnC) btnC.onclick = () => centralizarCamera(true);
  const btnCM = document.getElementById("btnCentralizarMobile"); if (btnCM) btnCM.onclick = () => centralizarCamera(true);
  const btnMapaC = document.getElementById("btnMapaCentralizar"); if (btnMapaC) btnMapaC.onclick = () => centralizarCamera(true);

  const btnN = document.getElementById("btnNoite"); if (btnN) btnN.onclick = alternarNoite;
  const btnNM = document.getElementById("btnNoiteMobile"); if (btnNM) btnNM.onclick = alternarNoite;

  const btnAud = document.getElementById("btnAudio"); if (btnAud) btnAud.onclick = alternarAudio;
  const btnAudM = document.getElementById("btnAudioMobile"); if (btnAudM) btnAudM.onclick = alternarAudio;
  const btnMapaAud = document.getElementById("btnMapaAudio"); if (btnMapaAud) btnMapaAud.onclick = alternarAudio;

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

  const btnFPincel = document.getElementById("btnFitaPincel");
  if (btnFPincel) {
    btnFPincel.onclick = () => {
      tamanhoPincel = alternarTamanhoPincel(tamanhoPincel);
    };
  }

  const btnFCursor = document.getElementById("btnFitaCursor");
  if (btnFCursor) {
    btnFCursor.onclick = () => {
      ferramentaAtual = "cursor";
      atualizarBotoesFerramentas(ferramentaAtual);
      dispararSussurro("Modo Cursor ativado: toque em qualquer bloco ou criatura para inspecionar.");
    };
  }

  const btnFPintar = document.getElementById("btnFitaPintar");
  if (btnFPintar) {
    btnFPintar.onclick = () => {
      ferramentaAtual = "pintar";
      atualizarBotoesFerramentas(ferramentaAtual);
    };
  }

  const btnFApagar = document.getElementById("btnFitaApagar");
  if (btnFApagar) {
    btnFApagar.onclick = () => {
      ferramentaAtual = "apagar";
      atualizarBotoesFerramentas(ferramentaAtual);
      dispararSussurro("Modo Demolição ativado: toque em qualquer elemento para removê-lo.");
    };
  }

  const btnFOrdens = document.getElementById("btnFitaOrdens") || document.getElementById("btnFitaGaveta");
  if (btnFOrdens) {
    btnFOrdens.onclick = () => {
      abrirDrawer("tab-blocos");
    };
  }

  const btnFMutacao = document.getElementById("btnFitaMutacao");
  if (btnFMutacao) {
    btnFMutacao.onclick = () => {
      abrirDrawer("tab-mutacao");
    };
  }

  const btnFTelemetria = document.getElementById("btnFitaTelemetria");
  if (btnFTelemetria) {
    btnFTelemetria.onclick = () => {
      renderizarPainelTelemetria(GameState);
      abrirDrawer("tab-telemetria");
    };
  }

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
      ferramentaAtual = btn.dataset.ferramenta;
      atualizarBotoesFerramentas(ferramentaAtual);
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
      const painelAlvo = document.getElementById(btn.dataset.dtab);
      if (painelAlvo) painelAlvo.classList.add("ativa");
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

  // SNAPSHOT PNG 2176 × 1216
  const btnSnapshot = document.getElementById("btnSnapshot");
  if (btnSnapshot) {
    btnSnapshot.onclick = () => {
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
  }

  // TOUCH & POINTER EVENTS
  let espacoPressionado = false;

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !espacoPressionado) {
      espacoPressionado = true;
      if (embrulho) embrulho.classList.add("arrastando");
    }
    if (e.ctrlKey && !e.shiftKey && (e.key === "z" || e.key === "Z")) { e.preventDefault(); desfazer(); }
    if (e.ctrlKey && (e.key === "y" || e.key === "Y" || (e.shiftKey && (e.key === "z" || e.key === "Z")))) { e.preventDefault(); refazer(); }
    if (!e.ctrlKey && !e.altKey && (e.key === "x" || e.key === "X")) { alternarModoRaioX(); }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      espacoPressionado = false;
      if (!camera.arrastando && embrulho) embrulho.classList.remove("arrastando");
    }
  });

  if (embrulho) {
    embrulho.addEventListener("pointerdown", (e) => {
      touchState.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (touchState.touches.size === 2) {
        touchState.pinchActive = true;
        touchState.stickActive = false;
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

      // Se for touch e no quadrante dedicado ao thumbstick
      if (e.pointerType === "touch" && relativeX < rect.width * 0.38 && (e.clientY - rect.top) > rect.height * 0.45 && !touchState.stickActive) {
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
        clicando = true;
        if (ThreeMapEngine.isInitialized) {
          // No ThreeMapEngine 3D, a detecção de clique físico em objetos, árvores e solo é orquestrada via Raycaster e onTileClick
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

        if (touchState.lastPinchDist && touchState.lastPinchDist > 0 && Math.abs(dist - touchState.lastPinchDist) > 1.0) {
          const ratio = dist / touchState.lastPinchDist;
          if (ThreeMapEngine.isInitialized) {
            ThreeMapEngine.zoomToCursor(midX, midY, ratio);
            camera.zoom = ThreeMapEngine.zoom;
          } else {
            const novoZoom = Math.min(Math.max(camera.zoom * ratio, 0.25), 3.0);
            camera.x = midX - (midX - camera.x) * (novoZoom / camera.zoom);
            camera.y = midY - (midY - camera.y) * (novoZoom / camera.zoom);
            camera.zoom = novoZoom;
          }
          touchState.lastPinchDist = dist;
          atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
        }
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
  const dt = Math.min((tempoAtual - ultimoTempo) / 1000, 0.1);
  ultimoTempo = tempoAtual;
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
  atualizarVirtualStickMovement(dt, camera, touchState, () => atualizarHud(mouseGridX, mouseGridY, camera, fps, ultimoTilesVisiveis, GRID_SIZE));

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
        renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura);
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
    ThreeMapEngine.syncCreatures(GameState.criaturas);
    ThreeMapEngine.render(dt, modoNoite, opacidadeNoiteAtual);
    DebugSystem.update(dt, grid, GameState.criaturas, CATALOGO, GameState);
  } else if (ctx && canvas && embrulho) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const viewW = embrulho.clientWidth;
    const viewH = embrulho.clientHeight;
    const frustumMinX = (-camera.x / camera.zoom) - TILE_W;
    const frustumMaxX = ((viewW - camera.x) / camera.zoom) + TILE_W;
    const frustumMinY = (-camera.y / camera.zoom) - TILE_H * 2;
    const frustumMaxY = ((viewH - camera.y) / camera.zoom) + TILE_H * 3.5;

    let visiveisCount = 0;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    const listaObjetos = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const px = isoX(x, y);
        const py = isoY(x, y);
        if (px >= frustumMinX && px <= frustumMaxX && py >= frustumMinY && py <= frustumMaxY) {
          visiveisCount++;
          const c = grid[x][y];
          desenharTileTerreno(ctx, px, py, c.terreno, tempoGlobal, AtlasCache, animacoesAtivas, TILE_W, TILE_H);
          if (x === GRID_SIZE - 1 || y === GRID_SIZE - 1) {
            desenharBordaAbismo(ctx, x, y, px, py, GRID_SIZE, TILE_W, TILE_H);
          }
          if (c.objeto) {
            listaObjetos.push({ tipoEntidade: "bloco", x, y, px, py, id: c.objeto, fase: c.faseAnim, z: x + y, nivel: c.nivel || 1 });
          }
        }
      }
    }
    ultimoTilesVisiveis = visiveisCount;

    for (const ag of GameState.criaturas) {
      const px = isoX(ag.x, ag.y);
      const py = isoY(ag.x, ag.y);
      if (px >= frustumMinX && px <= frustumMaxX && py >= frustumMinY && py <= frustumMaxY) {
        listaObjetos.push({ tipoEntidade: "agente", ag, px, py, z: ag.x + ag.y + 0.15 });
      }
    }

    listaObjetos.sort((a, b) => a.z - b.z);

    for (const item of listaObjetos) {
      if (item.tipoEntidade === "agente") {
        desenharAgenteColono(ctx, item.px, item.py, item.ag, tempoGlobal, TIERS_EVOLUCAO, TILE_H, modoNoite);
      } else {
        desenharObjetoPixelArt(ctx, item.px, item.py, item.id, tempoGlobal, item.fase, item.nivel || 1, modoRaioX, AtlasCache, animacoesAtivas, CATALOGO, TILE_H);
      }
    }

    renderizarParticulas(ctx);
    renderizarFauna(ctx);

    if (opacidadeNoiteAtual > 0.01) {
      ctx.fillStyle = `rgba(4, 6, 18, ${opacidadeNoiteAtual.toFixed(3)})`;
      ctx.fillRect(frustumMinX - 100, frustumMinY - 100, (frustumMaxX - frustumMinX) + 200, (frustumMaxY - frustumMinY) + 200);
      renderizarIluminacaoNoite(ctx, listaObjetos, CATALOGO, isoX, isoY, tempoGlobal, TILE_H);
    }

    const celInsp = getCelulaInspecionada();
    if (celInsp) {
      desenharReticulaCursor(ctx, celInsp.x, celInsp.y, tempoGlobal, isoX, isoY, TILE_W, TILE_H);
    }

    ctx.restore();
  }

  requestAnimationFrame(render);
}

// BOOTSTRAP GERAL
export function inicializar() {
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

  FBXModelManager.init();
  FBXModelManager.preloadEssentialModels();

  AtlasCache.init(CATALOGO, TILE_W, TILE_H, desenharTileTerrenoVetorial, desenharObjetoVetorial);
  ajustarTamanhoCanvas();

  const savedGrid = carregarDoStorage(STORAGE_KEY, GRID_SIZE);
  if (savedGrid) {
    grid = savedGrid;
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
    aplicarPreset("dark_forest", grid, GRID_SIZE, {
      salvarHistorico: () => {
        historico = [JSON.stringify(grid)];
        salvarNoStorage(grid, STORAGE_KEY);
      }
    });
  }

  // Precarrega modelos FBX de todos os objetos presentes no mapa
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (grid[x] && grid[x][y] && grid[x][y].objeto) {
        FBXModelManager.loadModel(grid[x][y].objeto);
      }
    }
  }

  carregarEstadoJogo();
  sincronizarAgentesComReino(grid, GameState.criaturas, CATALOGO, contadorIdRef, (x, y) => ehCelulaCaminhavel(x, y, grid), MAX_CRIATURAS, GRID_SIZE);

  // INICIALIZA O MOTOR 3D ISOMÉTRICO (ThreeMapEngine)
  window.ThreeMapEngine = ThreeMapEngine;
  window.FBXModelManager = FBXModelManager;
  window.CharacterSystem3D = CharacterSystem3D;
  window.DebugSystem = DebugSystem;
  ThreeMapEngine.init(canvas, embrulho);
  DebugSystem.init(ThreeMapEngine);
  ThreeMapEngine.onTileClick = (gx, gy, e) => {
    mouseGridX = gx;
    mouseGridY = gy;
    atualizarHud(gx, gy, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
    handleAplicarPincel(gx, gy);
    ThreeMapEngine.syncGrid(grid);
  };
  ThreeMapEngine.onTileHover = (gx, gy) => {
    mouseGridX = gx;
    mouseGridY = gy;
    atualizarHud(gx, gy, camera, fps, ultimoTilesVisiveis, GRID_SIZE);
  };
  ThreeMapEngine.syncGrid(grid);

  configurarEventosDOM();
  montarCatalogoUI("infra", CATALOGO, ORDENS, TOMOS, GameState, tileSelecionado, handleSelecionarTile, desenharTileTerrenoVetorial, desenharObjetoVetorial);
  handleSelecionarTile("shack");
  atualizarHUDTotais(GameState.criaturas, MAX_CRIATURAS, GameState, TOMOS, handleConsagrarTomo);
  renderizarPainelMutacao(GameState.criaturas, GameState, TIERS_EVOLUCAO, handleEvoluirCriatura);
  renderizarAltarBiomas();
  if (abrirAltarAutomaticamente) {
    abrirAltarInicio();
  }
  centralizarCamera();

  if (typeof document !== "undefined") {
    const desbloquearAudio = () => {
      SoundSystem.iniciar();
      document.removeEventListener("pointerdown", desbloquearAudio);
    };
    document.addEventListener("pointerdown", desbloquearAudio);
  }

  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  requestAnimationFrame(render);
}

// Iniciar quando o DOM estiver pronto
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializar);
  } else {
    inicializar();
  }
}
