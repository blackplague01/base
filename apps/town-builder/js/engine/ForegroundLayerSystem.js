/**
 * VOID_OS ForegroundLayerSystem (Fases II.B & II.C)
 * Oclusão Dinâmica de Copas/Estruturas Altas, Gatilhos Atmosféricos de Foreground,
 * Camada 2D Sobreposta ao WebGL (ForegroundRenderLayer) e Interpolação Cinematográfica de Câmera (easeInOutCubic).
 * Inspirado em FXOcclusion.js, ForegroundRenderLayer.js, IMPLEMENTACAO_FOREGROUND_TRIGGERS.md e ANALISE_TRIGGERS_CAMERA.md.
 * Protocolo do Arquiteto do Vazio.
 */

import { EngineRegistry } from "../core/EngineRegistry.js";
import { GameState } from "../core/GameState.js";
import { GRID_SIZE, TILE_W, TILE_H, gxToIsoX, gxToIsoY } from "./WorldSystem.js";

/**
 * Conjunto de estruturas e árvores com copas/elevação que causam oclusão de primeiro plano
 */
export const OCCLUDING_TILE_IDS = new Set([
  "arvore_floresta_01",
  "arvore_floresta_02",
  "arvore_floresta_04",
  "arvore_floresta_06",
  "arvore_floresta_08",
  "arvore_floresta_10",
  "tree",
  "oak",
  "pine",
  "flora_carvalho_ancestral_1",
  "flora_pinheiro_sombrio",
  "flora_arvoredo_ancestral",
  "tree_dead_large",
  "tree_dead_medium",
  "tree_pine_orange_large",
  "tree_pine_yellow_large",
  "tower",
  "torre_vigia_floresta",
  "poi_torre_vigia_obsidiana_era1_nv1",
  "poi_torre_vigia_obsidiana_era1_nv2",
  "poi_torre_vigilante_espectro_era2_nv1",
  "nexus",
  "poi_nucleo_senhorial_era1_nv1",
  "poi_nexus_primordial_era2_nv1",
  "temple",
  "sanctuary",
  "magia_santuario_devocao_era1_nv1",
  "magia_templo_primordial_era2_nv1",
  "void_obelisk",
  "crypt",
  "sawmill",
  "cottage",
  "casa_enxaimel_floresta",
  "celeiro_graos_floresta",
  "granary",
  "blacksmith"
]);

export const MIN_OCCLUSION_ALPHA = 0.35;
export const MAX_OCCLUSION_ALPHA = 1.0;

/**
 * Curva cúbica suave easeInOutCubic para movimentos cinematográficos de câmera
 * @param {number} t Progresso normalizado [0, 1]
 * @returns {number}
 */
export function easeInOutCubic(t) {
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

/**
 * Interpolação linear clássica
 * @param {number} start
 * @param {number} end
 * @param {number} t
 * @returns {number}
 */
export function lerp(start, end, t) {
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  return start + (end - start) * clamped;
}

export class ForegroundLayerSystemClass {
  constructor() {
    this._alphaState = new Map();
    this.triggers = [];
    this.agents = null;
    this.mordecai = null;
    this.cursor = null;
    this.cameraRef = null;
    this.cameraTween = null;
    this.overlayCanvas = null;
    this.overlayCtx = null;
    this.overlayContainer = null;
    this._resizeHandler = null;
  }

  /**
   * Cria ou recupera o canvas 2D sobreposto ao WebGL (`#foreground-render-layer`)
   * dentro de `#canvasEmbrulho` / `#embrulhoMapa` para desenhar silhuetas atmosféricas sobre o mapa 3D.
   * Inspirado em `necro/src/systems/renderer/ForegroundRenderLayer.js`.
   * @param {HTMLElement|null} container Elemento pai onde o canvas será ancorado
   * @returns {HTMLCanvasElement|null}
   */
  initOverlayCanvas(container = null) {
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return null;
    }

    const parent =
      container ||
      (typeof document.getElementById === "function"
        ? document.getElementById("canvasEmbrulho") ||
          document.getElementById("embrulhoMapa") ||
          document.getElementById("canvasWrap")
        : null);

    this.overlayContainer = parent;

    let canvas = typeof document.getElementById === "function"
      ? document.getElementById("foreground-render-layer")
      : null;

    if (!canvas) {
      canvas = document.createElement("canvas");
      if (!canvas) return null;
      canvas.id = "foreground-render-layer";
      if (!canvas.style) canvas.style = {};
      canvas.style.position = "absolute";
      canvas.style.inset = "0";
      canvas.style.top = "0";
      canvas.style.left = "0";
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.pointerEvents = "none";
      canvas.style.zIndex = "15";

      if (parent && typeof parent.appendChild === "function") {
        parent.appendChild(canvas);
      } else if (document.body && typeof document.body.appendChild === "function") {
        document.body.appendChild(canvas);
      }
    }

    const w = (parent && parent.clientWidth) || (typeof window !== "undefined" ? window.innerWidth : 1280) || 1280;
    const h = (parent && parent.clientHeight) || (typeof window !== "undefined" ? window.innerHeight : 720) || 720;
    canvas.width = w;
    canvas.height = h;

    this.overlayCanvas = canvas;
    this.overlayCtx = typeof canvas.getContext === "function"
      ? canvas.getContext("2d", { alpha: true })
      : null;

    if (typeof window !== "undefined" && typeof window.addEventListener === "function" && !this._resizeHandler) {
      this._resizeHandler = () => {
        if (!this.overlayCanvas) return;
        const pw = (this.overlayContainer && this.overlayContainer.clientWidth) || window.innerWidth || 1280;
        const ph = (this.overlayContainer && this.overlayContainer.clientHeight) || window.innerHeight || 720;
        this.overlayCanvas.width = pw;
        this.overlayCanvas.height = ph;
      };
      window.addEventListener("resize", this._resizeHandler);
    }

    if (this.triggers.length === 0) {
      this.initBiomeTriggers(GameState?.biomaAtivo || "dark_forest", GRID_SIZE);
    }

    return this.overlayCanvas;
  }

  /**
   * Renderiza um quadro completo da camada 2D de Foreground sobreposta ao WebGL
   * @param {object} cam Estado da câmera ({ x, y, zoom })
   */
  renderOverlayFrame(cam = { x: 0, y: 0, zoom: 1 }) {
    if (!this.overlayCtx || !this.overlayCanvas) return 0;
    const w = this.overlayCanvas.width || 1280;
    const h = this.overlayCanvas.height || 720;
    if (typeof this.overlayCtx.clearRect === "function") {
      this.overlayCtx.clearRect(0, 0, w, h);
    }
    return this.renderForegroundTriggers(this.overlayCtx, cam, { width: w, height: h });
  }

  /**
   * Verifica se um tileId corresponde a uma árvore grande ou estrutura alta oclusora
   * @param {string} tileId
   * @returns {boolean}
   */
  isOccludingTile(tileId) {
    if (!tileId || typeof tileId !== "string") return false;
    if (OCCLUDING_TILE_IDS.has(tileId)) return true;
    return (
      tileId.startsWith("arvore_floresta_") ||
      tileId.startsWith("poi_torre_") ||
      tileId.startsWith("poi_nexus_") ||
      tileId.startsWith("poi_nucleo_") ||
      tileId.startsWith("magia_templo_") ||
      tileId.startsWith("flora_carvalho_") ||
      tileId.startsWith("flora_pinheiro_")
    );
  }

  /**
   * Retorna o raio de cobertura da copa/estrutura em tiles para detecção de oclusão
   * @param {string} tileId
   * @returns {number}
   */
  getCanopyRadius(tileId) {
    if (!tileId) return 1.5;
    if (
      tileId === "arvore_floresta_01" ||
      tileId === "arvore_floresta_02" ||
      tileId === "arvore_floresta_03" ||
      tileId === "nexus" ||
      tileId === "poi_nucleo_senhorial_era1_nv1" ||
      tileId.startsWith("poi_nexus_")
    ) {
      return 2.6;
    }
    if (
      tileId.startsWith("arvore_floresta_0") ||
      tileId === "tower" ||
      tileId === "torre_vigia_floresta" ||
      tileId === "temple"
    ) {
      return 2.0;
    }
    return 1.65;
  }

  /**
   * Coleta todas as entidades ativas (servos do AgentSystem/GameState, Mordecai e Cursor)
   * @param {object} options
   * @returns {Array<{x: number, y: number}>}
   */
  _collectActiveActors(options = {}) {
    const actors = [];

    const agentList =
      options.agents ||
      this.agents ||
      EngineRegistry.get("Agent")?.agents ||
      (GameState && Array.isArray(GameState.criaturas) ? GameState.criaturas : []);

    if (Array.isArray(agentList)) {
      for (const ag of agentList) {
        if (!ag || ag.estado === "morte") continue;
        const ax = ag.x ?? ag.gx ?? ag.rx;
        const ay = ag.y ?? ag.gy ?? ag.ry;
        if (typeof ax === "number" && typeof ay === "number") {
          actors.push({ x: ax, y: ay, role: ag.papelEspecial || "servant" });
        }
      }
    }

    const mordecaiActor = options.mordecai || this.mordecai;
    if (mordecaiActor && typeof mordecaiActor.x === "number" && typeof mordecaiActor.y === "number") {
      actors.push({ x: mordecaiActor.x, y: mordecaiActor.y, role: "mordecai" });
    }

    const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
    const cursorActor = options.cursor || this.cursor || (threeMap && threeMap.mouseGrid ? threeMap.mouseGrid : null);
    if (cursorActor) {
      const cx = cursorActor.x ?? cursorActor.gx;
      const cy = cursorActor.y ?? cursorActor.gy;
      if (typeof cx === "number" && typeof cy === "number" && cx >= 0 && cy >= 0) {
        actors.push({ x: cx, y: cy, role: "cursor" });
      }
    }

    return actors;
  }

  /**
   * Calcula a opacidade de oclusão dinâmica para uma árvore grande ou estrutura alta em (gx, gy).
   * Retorna 0.35 quando há um servo, Mordecai ou cursor sob/atrás do perímetro da copa, e 1.0 quando livre.
   * Suporta tanto `options` como objeto quanto `currentYaw` numérico diretamente (padrão FXOcclusion 3D).
   * @param {number} gx Coordenada X da estrutura/árvore
   * @param {number} gy Coordenada Y da estrutura/árvore
   * @param {string} tileId ID do objeto na célula
   * @param {object|number} optionsOrYaw Opções adicionais ({ agents, mordecai, cursor, lerpFactor, yaw }) ou ângulo yaw
   * @returns {number} Opacidade entre 0.35 e 1.0
   */
  getTileOcclusionAlpha(gx, gy, tileId = "arvore_floresta_01", optionsOrYaw = {}) {
    if (!this.isOccludingTile(tileId)) {
      return MAX_OCCLUSION_ALPHA;
    }

    const options = typeof optionsOrYaw === "number"
      ? { yaw: optionsOrYaw }
      : (optionsOrYaw || {});

    const tx = Number(gx) || 0;
    const ty = Number(gy) || 0;
    const canopyRadius = this.getCanopyRadius(tileId);
    const actors = this._collectActiveActors(options);

    // Vetor da câmera para a cena baseado em yaw (default 45° isométrico = Math.PI / 4)
    const yaw = typeof options.yaw === "number" ? options.yaw : Math.PI / 4;
    const camDirX = Math.sin(yaw);
    const camDirY = Math.cos(yaw);

    let occluded = false;
    for (const actor of actors) {
      const dx = actor.x - tx;
      const dy = actor.y - ty;
      const dist = Math.hypot(dx, dy);

      if (actor.role === "cursor") {
        // O cursor só causa oclusão quando mira atrás da estrutura em relação à câmera,
        // permitindo enxergar o chão ou servo escondido sob/atrás da copa.
        // Ao passar o mouse diretamente na árvore (dist < 0.55), o jogador deseja inspecioná-la/selecioná-la,
        // portanto a árvore não deve sofrer oclusão espúria nem piscar.
        const dotCam = dx * camDirX + dy * camDirY;
        const isBehindCameraAngle = dotCam <= 0.25 && dist <= canopyRadius + 0.85 && dist >= 0.55;
        if (isBehindCameraAngle) {
          occluded = true;
          break;
        }
      } else {
        // Ator físico (servo, Mordecai, criatura):
        // 1. Ator sob o perímetro da copa/telhado
        const isUnderCanopy = dist <= canopyRadius;

        // 2. Ator atrás da estrutura em relação ao ângulo atual da câmera (projeção ao longo de -camDir)
        // Se o vetor Estrutura -> Ator aponta na direção oposta à câmera (dot <= 0.15) dentro do cone da copa
        const dotCam = dx * camDirX + dy * camDirY;
        const isBehindCameraAngle = dotCam <= 0.25 && dist <= canopyRadius + 0.85;

        if (isUnderCanopy || isBehindCameraAngle) {
          occluded = true;
          break;
        }
      }
    }

    const targetAlpha = occluded ? MIN_OCCLUSION_ALPHA : MAX_OCCLUSION_ALPHA;
    const key = `${tx}_${ty}`;
    const prevAlpha = this._alphaState.has(key) ? this._alphaState.get(key) : MAX_OCCLUSION_ALPHA;

    if (typeof options.lerpFactor === "number" && options.lerpFactor > 0 && options.lerpFactor < 1) {
      const interpolated = Number(lerp(prevAlpha, targetAlpha, options.lerpFactor).toFixed(4));
      this._alphaState.set(key, interpolated);
      return interpolated;
    }

    const smoothNext = Number(lerp(prevAlpha, targetAlpha, 0.35).toFixed(4));
    this._alphaState.set(key, smoothNext);
    return targetAlpha;
  }

  /**
   * Passo explícito de interpolação suave (lerp) da opacidade de oclusão ao longo do tempo
   */
  stepTileOcclusionLerp(gx, gy, tileId, lerpFactor = 0.25, options = {}) {
    return this.getTileOcclusionAlpha(gx, gy, tileId, { ...options, lerpFactor });
  }

  // =========================================================================
  // GATILHOS ATMOSFÉRICOS DE FOREGROUND (BRANCH, VINES, FOG, DUST, SHADOW)
  // =========================================================================

  /**
   * Inicializa gatilhos atmosféricos padrão nas bordas do bioma
   * @param {string} biomaId
   * @param {number} gridSize
   */
  initBiomeTriggers(biomaId = "dark_forest", gridSize = GRID_SIZE) {
    this.triggers = [];
    const mid = Math.floor(gridSize / 2);

    const defaults = [
      {
        id: "fg_branch_west",
        rx: 2,
        ry: mid,
        element: "branch",
        direction: "left-to-right",
        animation: "swing",
        maxOpacity: 0.85,
        transitionSpeed: 0.5,
        auxiliarySphere: { radius: 4.5, activationDistance: 3.0, interpolationCurve: "ease-in-out" }
      },
      {
        id: "fg_vines_north",
        rx: mid,
        ry: 2,
        element: "vines",
        direction: "top-to-bottom",
        animation: "slide",
        maxOpacity: 0.80,
        transitionSpeed: 0.6,
        auxiliarySphere: { radius: 4.5, activationDistance: 3.0, interpolationCurve: "ease-in-out" }
      },
      {
        id: "fg_fog_east",
        rx: gridSize - 3,
        ry: mid,
        element: biomaId === "butcher_district" ? "shadow" : "fog",
        direction: "right-to-left",
        animation: "float",
        maxOpacity: 0.75,
        transitionSpeed: 0.8,
        auxiliarySphere: { radius: 5.5, activationDistance: 3.5, interpolationCurve: "ease-in-out" }
      },
      {
        id: "fg_dust_south",
        rx: mid,
        ry: gridSize - 3,
        element: biomaId === "wasteland_dead" ? "shadow" : "dust",
        direction: "bottom-to-top",
        animation: "fade",
        maxOpacity: 0.70,
        transitionSpeed: 0.7,
        auxiliarySphere: { radius: 5.0, activationDistance: 3.0, interpolationCurve: "ease-out" }
      }
    ];

    for (const t of defaults) {
      this.addTrigger(t);
    }
    return this.triggers;
  }

  /**
   * Adiciona um gatilho de foreground ao sistema
   * @param {object} triggerConfig
   */
  addTrigger(triggerConfig) {
    if (!triggerConfig) return null;
    const data = triggerConfig.data || triggerConfig;
    const sphere = data.auxiliarySphere || triggerConfig.auxiliarySphere || {};

    const trigger = {
      id: triggerConfig.id || `fg_trigger_${this.triggers.length + 1}`,
      rx: Number(triggerConfig.rx ?? triggerConfig.gx ?? 0),
      ry: Number(triggerConfig.ry ?? triggerConfig.gy ?? 0),
      type: "foreground_trigger",
      element: data.element || "branch",
      direction: data.direction || "right-to-left",
      animation: data.animation || "slide",
      maxOpacity: Math.max(0.1, Math.min(1.0, Number(data.maxOpacity) || 0.85)),
      transitionSpeed: Math.max(0.1, Number(data.transitionSpeed) || 0.5),
      auxiliarySphere: {
        radius: Number(sphere.radius) || 4.0,
        activationDistance: Number(sphere.activationDistance) || 2.5,
        interpolationCurve: sphere.interpolationCurve || "ease-in-out",
        maxInfluence: Number(sphere.maxInfluence) || 1.0,
        trackingMode: sphere.trackingMode || "continuous"
      },
      _state: "inactive",
      _currentOpacity: 0,
      _animationTime: 0,
      _isInZone: false,
      _distanceToPlayer: Infinity
    };

    this.triggers.push(trigger);
    return trigger;
  }

  /**
   * Remove um gatilho pelo ID
   */
  removeTrigger(triggerId) {
    const idx = this.triggers.findIndex(t => t.id === triggerId);
    if (idx >= 0) {
      this.triggers.splice(idx, 1);
      return true;
    }
    return false;
  }

  getTriggers() {
    return this.triggers;
  }

  getActiveTriggers() {
    return this.triggers.filter(t => t._state !== "inactive" && t._currentOpacity > 0.01);
  }

  /**
   * Atualiza a máquina de estados dos gatilhos de foreground (inactive -> activating -> active -> deactivating)
   * @param {number} dt Delta time em segundos
   * @param {{x: number, y: number}} actorPos Posição de referência (cursor, câmera ou servo principal)
   */
  updateTriggers(dt = 1 / 60, actorPos = null) {
    let refPos = actorPos;
    if (!refPos) {
      const actors = this._collectActiveActors();
      refPos = actors.length > 0 ? actors[0] : { x: GRID_SIZE / 2, y: GRID_SIZE / 2 };
    }

    for (const t of this.triggers) {
      const dist = Math.hypot(refPos.x - t.rx, refPos.y - t.ry);
      t._distanceToPlayer = dist;
      const radius = t.auxiliarySphere.radius || 4.0;
      const inZone = dist <= radius;
      t._isInZone = inZone;
      t._animationTime += dt;

      const normalized = inZone ? Math.max(0, Math.min(1, 1 - dist / radius)) : 0;
      const targetOpacity = inZone ? t.maxOpacity * easeInOutCubic(normalized) : 0;
      const stepRate = Math.min(1, dt / Math.max(0.1, t.transitionSpeed));

      if (inZone) {
        if (t._state === "inactive" || t._state === "deactivating") {
          t._state = "activating";
        }
        t._currentOpacity = lerp(t._currentOpacity, targetOpacity, Math.max(0.2, stepRate));
        if (Math.abs(t._currentOpacity - targetOpacity) < 0.02) {
          t._state = "active";
          t._currentOpacity = targetOpacity;
        }
      } else {
        if (t._state === "active" || t._state === "activating") {
          t._state = "deactivating";
        }
        t._currentOpacity = lerp(t._currentOpacity, 0, Math.max(0.2, stepRate));
        if (t._currentOpacity <= 0.01) {
          t._currentOpacity = 0;
          t._state = "inactive";
        }
      }
    }

    return this.getActiveTriggers();
  }

  /**
   * Renderiza os elementos atmosféricos de Foreground ativos no Canvas 2D
   */
  renderForegroundTriggers(ctx, cam = { x: 0, y: 0, zoom: 1 }, viewport = { width: 1280, height: 720 }) {
    if (!ctx) return 0;
    const active = this.getActiveTriggers();
    let rendered = 0;

    for (const t of active) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, t._currentOpacity));

      const px = gxToIsoX(t.rx, t.ry);
      const py = gxToIsoY(t.rx, t.ry);

      let offsetX = 0;
      let offsetY = 0;
      let rotation = 0;

      if (t.animation === "slide") {
        const slideFactor = 1 - (t._currentOpacity / Math.max(0.1, t.maxOpacity));
        if (t.direction === "right-to-left") offsetX = slideFactor * 45;
        else if (t.direction === "left-to-right") offsetX = -slideFactor * 45;
        else if (t.direction === "top-to-bottom") offsetY = -slideFactor * 35;
        else if (t.direction === "bottom-to-top") offsetY = slideFactor * 35;
      } else if (t.animation === "swing") {
        rotation = Math.sin(t._animationTime * 2.5) * 0.12;
      } else if (t.animation === "float") {
        offsetY = Math.sin(t._animationTime * 1.8) * 6;
      }

      ctx.translate(px + offsetX, py + offsetY);
      if (rotation !== 0) ctx.rotate(rotation);

      switch (t.element) {
        case "branch":
          ctx.fillStyle = "#3e2723";
          ctx.fillRect(-28, -6, 56, 8);
          break;
        case "vines":
          ctx.fillStyle = "#14532d";
          ctx.fillRect(-4, -24, 8, 48);
          break;
        case "fog":
          ctx.fillStyle = "rgba(176, 196, 222, 0.45)";
          ctx.beginPath();
          ctx.arc(0, 0, 36, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "dust":
          ctx.fillStyle = "rgba(210, 180, 140, 0.50)";
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "shadow":
        default:
          ctx.fillStyle = "rgba(12, 13, 19, 0.65)";
          ctx.beginPath();
          ctx.arc(0, 0, 40, 0, Math.PI * 2);
          ctx.fill();
          break;
      }

      ctx.restore();
      rendered++;
    }

    return rendered;
  }

  // =========================================================================
  // CAMERA CINEMATIC TWEENING (EASE-IN-OUT CUBIC · 2D & 3D)
  // =========================================================================

  /**
   * Inicia uma interpolação cinematográfica de câmera até (targetGx, targetGy) e targetZoom
   * usando curva easeInOutCubic, sincronizando automaticamente com ThreeMapEngine.tweenToGrid!
   * @param {number} targetGx Coordenada X da grade alvo
   * @param {number} targetGy Coordenada Y da grade alvo
   * @param {number} targetZoom Zoom final desejado
   * @param {number} durationMs Duração total da transição em milissegundos
   * @param {object} camObj Objeto de câmera opcional ({ x, y, zoom })
   * @returns {object} Estado do tween criado
   */
  tweenCameraTo(targetGx, targetGy, targetZoom = 1.35, durationMs = 1000, camObj = null) {
    const cam = camObj || this.cameraRef || { x: 0, y: 0, zoom: 1.0 };
    this.cameraRef = cam;

    const startX = Number(cam.x) || 0;
    const startY = Number(cam.y) || 0;
    const startZoom = Number(cam.zoom) || 1.0;

    // Converte a célula alvo em coordenadas isométricas para centralização da câmera 2D
    const isoTargetX = -gxToIsoX(targetGx, targetGy);
    const isoTargetY = -gxToIsoY(targetGx, targetGy);
    const endZoom = Math.max(0.25, Math.min(4.5, Number(targetZoom) || 1.35));
    const safeDuration = Math.max(1, Number(durationMs) || 1000);

    this.cameraTween = {
      active: true,
      targetGx: Number(targetGx) || 0,
      targetGy: Number(targetGy) || 0,
      startX,
      startY,
      startZoom,
      targetX: isoTargetX,
      targetY: isoTargetY,
      targetZoom: endZoom,
      durationMs: safeDuration,
      elapsedMs: 0,
      progress: 0,
      easedProgress: 0,
      camRef: cam
    };

    // Sincroniza automaticamente com o motor 3D ativo (ThreeMapEngine)
    const threeMap = EngineRegistry.get("ThreeMap") || (typeof window !== "undefined" ? window.ThreeMapEngine : null);
    if (threeMap && typeof threeMap.tweenToGrid === "function") {
      threeMap.tweenToGrid(targetGx, targetGy, endZoom, safeDuration);
    }

    return this.cameraTween;
  }

  /**
   * Avança o tween de câmera em dtMs milissegundos, aplicando easeInOutCubic em cam.x, cam.y e cam.zoom
   * @param {number} dtMs Tempo decorrido em milissegundos
   * @param {object} camObj Referência opcional da câmera
   * @returns {object|null} Estado atualizado da câmera
   */
  updateCameraTween(dtMs = 16.67, camObj = null) {
    if (!this.cameraTween || !this.cameraTween.active) return null;

    const tw = this.cameraTween;
    const cam = camObj || tw.camRef || this.cameraRef;
    if (!cam) return null;

    tw.elapsedMs = Math.min(tw.durationMs, tw.elapsedMs + Math.max(0, Number(dtMs) || 0));
    tw.progress = tw.elapsedMs / tw.durationMs;
    tw.easedProgress = easeInOutCubic(tw.progress);

    cam.x = Number(lerp(tw.startX, tw.targetX, tw.easedProgress).toFixed(4));
    cam.y = Number(lerp(tw.startY, tw.targetY, tw.easedProgress).toFixed(4));
    cam.zoom = Number(lerp(tw.startZoom, tw.targetZoom, tw.easedProgress).toFixed(4));

    if (tw.progress >= 1.0) {
      tw.active = false;
    }

    return {
      x: cam.x,
      y: cam.y,
      zoom: cam.zoom,
      progress: tw.progress,
      easedProgress: tw.easedProgress,
      active: tw.active
    };
  }
}

export const ForegroundLayerSystem = new ForegroundLayerSystemClass();

EngineRegistry.register("ForegroundLayer", ForegroundLayerSystem);
EngineRegistry.register("foregroundLayer", ForegroundLayerSystem);
