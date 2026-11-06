/**
 * THREE PARTICLE SHADER SYSTEM · O ARQUITETO DO VAZIO
 * Motor Soberano de Partículas 3D em GLSL (THREE.ShaderMaterial) baseado na arquitetura
 * @newkrok/three-particles e no protocolo de stress-test (examples/benchmark-worker.html).
 *
 * Recursos:
 * - ParticleSystemVertexShader & ParticleSystemFragmentShader (GLSL puro com rotação UV,
 *   sprite sheet tiles, circular discard, soft particles e adaptação Ortográfica/Perspectiva).
 * - Buffer Intercalado de Alta Performance (SCALAR_STRIDE = 10: isActive, lifetime,
 *   startLifetime, startFrame, size, rotation, color R/G/B/A) + FreeList O(1) sem GC spikes.
 * - Modificadores completos de ciclo de vida:
 *   - velocityOverLifetime (linear + orbital Euler 3D)
 *   - sizeOverLifetime (Curvas de Bézier Bernstein Polinomial)
 *   - colorOverLifetime (Curvas de Bézier R, G, B independentes)
 *   - opacityOverLifetime (Curvas de Bézier de transparência)
 *   - rotationOverLifetime (Velocidade angular por partícula)
 *   - noise (Turbulência FBM 3D sobre posição, rotação e tamanho)
 * - Integração direta com o Domínio 3D (ThreeMapEngine) e ponte 2D->3D para ParticlePool.
 * - Executor de Benchmark (WARMUP_FRAMES = 60, MEASURE_FRAMES = 300, avg, p95, FPS).
 */

import { GRID_SIZE, TILE_W, TILE_H } from "./WorldSystem.js";
import { CATALOGO } from "../data/DB_Catalogo.js";

// ═══════════════════════════════════════════════════════════════════════════
// 1. CONSTANTES DO BUFFER INTERCALADO (SCALAR_STRIDE = 10)
// ═══════════════════════════════════════════════════════════════════════════
export const SCALAR_STRIDE = 10;
export const S_IS_ACTIVE = 0;
export const S_LIFETIME = 1;
export const S_START_LIFETIME = 2;
export const S_START_FRAME = 3;
export const S_SIZE = 4;
export const S_ROTATION = 5;
export const S_COLOR_R = 6;
export const S_COLOR_G = 7;
export const S_COLOR_B = 8;
export const S_COLOR_A = 9;

export const WARMUP_FRAMES = 60;
export const MEASURE_FRAMES = 300;

// ═══════════════════════════════════════════════════════════════════════════
// 2. SHADERS GLSL CANÔNICOS (THREE.ShaderMaterial)
// ═══════════════════════════════════════════════════════════════════════════
export const ParticleSystemVertexShader = `
  attribute float isActive;
  attribute float size;
  attribute vec4 color;
  attribute float lifetime;
  attribute float startLifetime;
  attribute float rotation;
  attribute float startFrame;

  uniform float uOrthoScale;

  varying vec4 vColor;
  varying float vLifetime;
  varying float vStartLifetime;
  varying float vRotation;
  varying float vStartFrame;
  varying float vViewZ;

  #include <common>
  #include <logdepthbuf_pars_vertex>

  void main()
  {
    if (isActive < 0.5 || color.a <= 0.001 || size <= 0.001) {
      vColor = vec4(0.0);
      vLifetime = 0.0;
      vStartLifetime = 1.0;
      vRotation = 0.0;
      vStartFrame = 0.0;
      vViewZ = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }

    vColor = color;
    vLifetime = lifetime;
    vStartLifetime = max(startLifetime, 1.0);
    vRotation = rotation;
    vStartFrame = startFrame;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    bool isOrthographic = projectionMatrix[2][3] == 0.0;
    float distFactor = isOrthographic
      ? uOrthoScale
      : (100.0 / max(length(mvPosition.xyz), 0.1));

    gl_PointSize = clamp(size * distFactor, 1.0, 256.0);
    vViewZ = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;

    #include <logdepthbuf_vertex>
  }
`;

export const ParticleSystemFragmentShader = `
  uniform sampler2D map;
  uniform float elapsed;
  uniform float fps;
  uniform bool useFPSForFrameIndex;
  uniform vec2 tiles;
  uniform bool discardBackgroundColor;
  uniform vec3 backgroundColor;
  uniform float backgroundColorTolerance;
  uniform bool softParticlesEnabled;
  uniform float softParticlesIntensity;
  uniform sampler2D sceneDepthTexture;
  uniform vec2 cameraNearFar;

  varying vec4 vColor;
  varying float vLifetime;
  varying float vStartLifetime;
  varying float vRotation;
  varying float vStartFrame;
  varying float vViewZ;

  #include <common>
  #include <logdepthbuf_pars_fragment>

  float linearizeDepth(float depthSample, float near, float far) {
    float z_ndc = 2.0 * depthSample - 1.0;
    return 2.0 * near * far / (far + near - z_ndc * (far - near));
  }

  void main()
  {
    if (vColor.a <= 0.001) discard;
    gl_FragColor = vColor;

    float totalTiles = max(tiles.x * tiles.y, 1.0);
    float frameIndex = floor(vStartFrame + 0.5) + (
      useFPSForFrameIndex == true
        ? fps == 0.0
            ? 0.0
            : max((vLifetime / 1000.0) * fps, 0.0)
        : max(min(floor(min(vLifetime / max(vStartLifetime, 1.0), 1.0) * totalTiles), totalTiles - 1.0), 0.0)
    );

    float spriteXIndex = floor(mod(frameIndex, tiles.x));
    float spriteYIndex = floor(mod(frameIndex / tiles.x, tiles.y));

    vec2 center = vec2(0.5, 0.5);
    vec2 centeredPoint = gl_PointCoord - center;

    float c = cos(vRotation);
    float s = sin(vRotation);
    mat2 rotation = mat2(c, s, -s, c);

    centeredPoint = rotation * centeredPoint;
    vec2 centeredMiddlePoint = centeredPoint + center;

    float dist = distance(centeredMiddlePoint, center);
    if (dist > 0.5) discard;

    vec2 uvPoint = vec2(
      centeredMiddlePoint.x / tiles.x + spriteXIndex / tiles.x,
      centeredMiddlePoint.y / tiles.y + spriteYIndex / tiles.y
    );

    vec4 rotatedTexture = texture2D(map, uvPoint);
    gl_FragColor = gl_FragColor * rotatedTexture;

    if (discardBackgroundColor && abs(length(rotatedTexture.rgb - backgroundColor.rgb)) < backgroundColorTolerance) {
      discard;
    }

    if (softParticlesEnabled) {
      float sceneDepthSample = texture2D(sceneDepthTexture, vec2(0.5)).r;
      float sceneDepthLinear = linearizeDepth(sceneDepthSample, cameraNearFar.x, cameraNearFar.y);
      float depthDiff = sceneDepthLinear - vViewZ;
      float softFade = smoothstep(0.0, max(softParticlesIntensity, 0.001), depthDiff);
      gl_FragColor.a *= softFade;
    }

    if (gl_FragColor.a < 0.001) discard;

    #include <logdepthbuf_fragment>
  }
`;

// ═══════════════════════════════════════════════════════════════════════════
// 3. CONFIGURAÇÃO CANÔNICA DO BENCHMARK (examples/benchmark-worker.html)
// ═══════════════════════════════════════════════════════════════════════════
export const BENCHMARK_CONFIG = {
  duration: 10,
  looping: true,
  startLifetime: { min: 1.5, max: 3 },
  startSpeed: { min: 1, max: 3 },
  startSize: { min: 2, max: 8 },
  startOpacity: { min: 0.7, max: 1 },
  startRotation: { min: -180, max: 180 },
  startColor: {
    min: { r: 0.3, g: 0.5, b: 1 },
    max: { r: 1, g: 0.8, b: 0.4 }
  },
  gravity: 0.5,
  maxParticles: 5000,
  emission: { rateOverTime: 2000 },
  shape: { shape: "SPHERE", sphere: { radius: 0.5 } },
  renderer: { blending: "THREE.AdditiveBlending" },
  velocityOverLifetime: {
    isActive: true,
    orbital: {
      x: { min: -0.5, max: 0.5 },
      y: { min: -0.3, max: 0.3 },
      z: { min: -0.5, max: 0.5 }
    }
  },
  sizeOverLifetime: {
    isActive: true,
    lifetimeCurve: {
      bezierPoints: [
        { x: 0, y: 0.3, percentage: 0 },
        { x: 0.15, y: 0.7 },
        { x: 0.1, y: 0.9 },
        { x: 0.5, y: 1, percentage: 0.5 },
        { x: 0.8, y: 0.8 },
        { x: 0.9, y: 0.4 },
        { x: 1, y: 0, percentage: 1 }
      ]
    }
  },
  colorOverLifetime: {
    isActive: true,
    r: {
      bezierPoints: [
        { x: 0, y: 1, percentage: 0 },
        { x: 0.3, y: 0.8 },
        { x: 0.5, y: 0.6, percentage: 0.5 },
        { x: 0.7, y: 0.4 },
        { x: 1, y: 0.3, percentage: 1 }
      ]
    },
    g: {
      bezierPoints: [
        { x: 0, y: 0.8, percentage: 0 },
        { x: 0.3, y: 0.6 },
        { x: 0.5, y: 0.5, percentage: 0.5 },
        { x: 0.7, y: 0.4 },
        { x: 1, y: 0.3, percentage: 1 }
      ]
    },
    b: {
      bezierPoints: [
        { x: 0, y: 0.5, percentage: 0 },
        { x: 0.3, y: 0.7 },
        { x: 0.5, y: 0.9, percentage: 0.5 },
        { x: 0.7, y: 1 },
        { x: 1, y: 1, percentage: 1 }
      ]
    }
  },
  opacityOverLifetime: {
    isActive: true,
    lifetimeCurve: {
      bezierPoints: [
        { x: 0, y: 0, percentage: 0 },
        { x: 0.08, y: 0.8 },
        { x: 0.06, y: 1 },
        { x: 0.5, y: 0.95, percentage: 0.5 },
        { x: 0.85, y: 0.7 },
        { x: 0.92, y: 0.3 },
        { x: 1, y: 0, percentage: 1 }
      ]
    }
  },
  rotationOverLifetime: { isActive: true, min: -120, max: 120 },
  noise: {
    isActive: true,
    useRandomOffset: true,
    strength: 0.3,
    frequency: 0.4,
    positionAmount: 0.3,
    rotationAmount: 2,
    sizeAmount: 0.2
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// 4. CURVAS DE BÉZIER (POLINÔMIO DE BERNSTEIN · three-particles-bezier)
// ═══════════════════════════════════════════════════════════════════════════
const _bezierCache = [];

const nCr = (n, k) => {
  let z = 1;
  for (let i = 1; i <= k; i++) z *= (n + 1 - i) / i;
  return z;
};

export function createBezierCurveFunction(particleSystemId, bezierPoints) {
  if (!Array.isArray(bezierPoints) || bezierPoints.length === 0) {
    return () => 1;
  }

  const cacheEntry = _bezierCache.find((item) => item.bezierPoints === bezierPoints);
  if (cacheEntry) {
    if (!cacheEntry.referencedBy.includes(particleSystemId)) {
      cacheEntry.referencedBy.push(particleSystemId);
    }
    return cacheEntry.curveFunction;
  }

  const curveFunction = (percentage) => {
    if (percentage <= 0) return bezierPoints[0].y;
    if (percentage >= 1) return bezierPoints[bezierPoints.length - 1].y;

    let start = 0;
    let stop = bezierPoints.length - 1;

    bezierPoints.find((point, index) => {
      const result = percentage < (point.percentage ?? 0);
      if (result) stop = index;
      else if (point.percentage !== undefined) start = index;
      return result;
    });

    const n = stop - start;
    const startPct = bezierPoints[start].percentage ?? 0;
    const stopPct = bezierPoints[stop].percentage ?? 1;
    const denom = stopPct - startPct || 1;
    const calculatedPercentage = (percentage - startPct) / denom;

    let value = 0;
    for (let i = 0; i <= n; i++) {
      const p = bezierPoints[start + i];
      const c =
        nCr(n, i) *
        Math.pow(1 - calculatedPercentage, n - i) *
        Math.pow(calculatedPercentage, i);
      value += c * p.y;
    }
    return value;
  };

  _bezierCache.push({
    referencedBy: [particleSystemId],
    bezierPoints,
    curveFunction
  });
  return curveFunction;
}

export function removeBezierCurveFunction(particleSystemId) {
  for (let i = _bezierCache.length - 1; i >= 0; i--) {
    const entry = _bezierCache[i];
    entry.referencedBy = entry.referencedBy.filter((id) => id !== particleSystemId);
    if (entry.referencedBy.length === 0) {
      _bezierCache.splice(i, 1);
    }
  }
}

export function getBezierCacheSize() {
  return _bezierCache.length;
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. GERADOR FBM 3D AUTÔNOMO (TURBULÊNCIA DE PARTÍCULAS SEM DEPENDÊNCIA CDN)
// ═══════════════════════════════════════════════════════════════════════════
export class FBMNoise3D {
  constructor({ seed = Math.random(), scale = 0.4, octaves = 3 } = {}) {
    this.seed = seed * 1000;
    this.scale = scale;
    this.octaves = octaves;
  }

  _hash(x, y, z) {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + this.seed) * 43758.5453123;
    return (h - Math.floor(h)) * 2.0 - 1.0;
  }

  _noise3(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fy = y - iy;
    const fz = z - iz;
    const ux = fx * fx * (3.0 - 2.0 * fx);
    const uy = fy * fy * (3.0 - 2.0 * fy);
    const uz = fz * fz * (3.0 - 2.0 * fz);

    const n000 = this._hash(ix, iy, iz);
    const n100 = this._hash(ix + 1, iy, iz);
    const n010 = this._hash(ix, iy + 1, iz);
    const n110 = this._hash(ix + 1, iy + 1, iz);
    const n001 = this._hash(ix, iy, iz + 1);
    const n101 = this._hash(ix + 1, iy, iz + 1);
    const n011 = this._hash(ix, iy + 1, iz + 1);
    const n111 = this._hash(ix + 1, iy + 1, iz + 1);

    const nx00 = n000 + (n100 - n000) * ux;
    const nx10 = n010 + (n110 - n010) * ux;
    const nx01 = n001 + (n101 - n001) * ux;
    const nx11 = n011 + (n111 - n011) * ux;

    const nxy0 = nx00 + (nx10 - nx00) * uy;
    const nxy1 = nx01 + (nx11 - nx01) * uy;

    return nxy0 + (nxy1 - nxy0) * uz;
  }

  get3(vec) {
    let total = 0;
    let frequency = this.scale;
    let amplitude = 1;
    let maxValue = 0;

    for (let i = 0; i < this.octaves; i++) {
      total += this._noise3(vec.x * frequency, vec.y * frequency, vec.z * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= 0.5;
      frequency *= 2.0;
    }

    return maxValue > 0 ? total / maxValue : 0;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. UTILITÁRIOS DE COR, TEXTURA PROCEDURAL E AVALIAÇÃO DE VALORES
// ═══════════════════════════════════════════════════════════════════════════
export function sRGBToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function resolveBlending(blending) {
  const T = typeof THREE !== "undefined" ? THREE : null;
  if (typeof blending === "number") return blending;
  if (blending === "THREE.AdditiveBlending") return T && T.AdditiveBlending !== undefined ? T.AdditiveBlending : 2;
  return T && T.NormalBlending !== undefined ? T.NormalBlending : 1;
}

export function calculateValue(particleSystemId, value, percentage = 0) {
  if (value === undefined || value === null) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "function") return value(percentage);
  if (typeof value === "object") {
    if (Array.isArray(value.bezierPoints)) {
      const fn = createBezierCurveFunction(particleSystemId, value.bezierPoints);
      return fn(percentage);
    }
    if (value.lifetimeCurve && Array.isArray(value.lifetimeCurve.bezierPoints)) {
      const fn = createBezierCurveFunction(particleSystemId, value.lifetimeCurve.bezierPoints);
      return fn(percentage);
    }
    const min = value.min !== undefined ? value.min : 0;
    const max = value.max !== undefined ? value.max : min;
    if (min === max) return min;
    return min + Math.random() * (max - min);
  }
  return 0;
}

let _defaultParticleTexture = null;

export function createDefaultParticleTexture() {
  if (_defaultParticleTexture) return _defaultParticleTexture;
  if (typeof THREE === "undefined") return null;

  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
      grad.addColorStop(0.35, "rgba(255, 255, 255, 0.85)");
      grad.addColorStop(0.7, "rgba(255, 255, 255, 0.28)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      if (THREE.CanvasTexture) {
        _defaultParticleTexture = new THREE.CanvasTexture(canvas);
        _defaultParticleTexture.flipY = false;
        return _defaultParticleTexture;
      }
    }
  }

  // Fallback DataTexture para ambiente headless / testes
  if (THREE.DataTexture) {
    const data = new Uint8Array([255, 255, 255, 255]);
    _defaultParticleTexture = new THREE.DataTexture(data, 1, 1);
    _defaultParticleTexture.needsUpdate = true;
    return _defaultParticleTexture;
  }

  _defaultParticleTexture = { isTexture: true };
  return _defaultParticleTexture;
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. MOTOR DE SIMULAÇÃO E RENDERIZAÇÃO (createParticleSystem / updateParticleSystems)
// ═══════════════════════════════════════════════════════════════════════════
let _nextParticleSystemId = 1;
const _activeParticleSystems = [];

export function getActiveParticleSystems() {
  return _activeParticleSystems;
}

/**
 * Calcula posição inicial e vetor de velocidade conforme a forma do emissor (SPHERE, CONE, BOX)
 */
function calculatePositionAndVelocity(particleSystemId, shapeCfg, startSpeed, pct, outPos, outVel) {
  const speed = calculateValue(particleSystemId, startSpeed, pct);
  const shapeType = (shapeCfg && shapeCfg.shape) || "SPHERE";

  if (shapeType === "CONE") {
    const cone = (shapeCfg && shapeCfg.cone) || {};
    const radius = cone.radius !== undefined ? cone.radius : 0.5;
    const angleRad = ((cone.angle !== undefined ? cone.angle : 25) * Math.PI) / 180;
    const theta = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    outPos.x = Math.cos(theta) * r;
    outPos.y = 0;
    outPos.z = Math.sin(theta) * r;

    const spread = Math.tan(angleRad) * Math.random();
    const dx = Math.cos(theta) * spread;
    const dy = 1.0;
    const dz = Math.sin(theta) * spread;
    const len = Math.hypot(dx, dy, dz) || 1;
    outVel.x = (dx / len) * speed;
    outVel.y = (dy / len) * speed;
    outVel.z = (dz / len) * speed;
    return;
  }

  if (shapeType === "BOX") {
    const box = (shapeCfg && shapeCfg.box) || {};
    const sx = (box.scale && box.scale.x) || 1;
    const sy = (box.scale && box.scale.y) || 1;
    const sz = (box.scale && box.scale.z) || 1;
    outPos.x = (Math.random() - 0.5) * sx;
    outPos.y = (Math.random() - 0.5) * sy;
    outPos.z = (Math.random() - 0.5) * sz;
    outVel.x = (Math.random() - 0.5) * 0.3 * speed;
    outVel.y = speed;
    outVel.z = (Math.random() - 0.5) * 0.3 * speed;
    return;
  }

  // SPHERE (Padrão do BENCHMARK_CONFIG)
  const sphere = (shapeCfg && shapeCfg.sphere) || {};
  const radius = sphere.radius !== undefined ? sphere.radius : 0.5;
  const u = Math.random();
  const v = Math.random();
  const theta = u * 2.0 * Math.PI;
  const phi = Math.acos(2.0 * v - 1.0);
  const r = Math.cbrt(Math.random()) * radius;
  const sinPhi = Math.sin(phi);
  const dx = sinPhi * Math.cos(theta);
  const dy = sinPhi * Math.sin(theta);
  const dz = Math.cos(phi);

  outPos.x = dx * r;
  outPos.y = dy * r;
  outPos.z = dz * r;
  outVel.x = dx * speed;
  outVel.y = dy * speed;
  outVel.z = dz * speed;
}

/**
 * Rotaciona um vetor 3D por ângulos de Euler (X, Y, Z) sem alocar objetos no heap
 */
function applyEulerXYZ(v, rx, ry, rz) {
  // Rotação X
  if (rx !== 0) {
    const cy = Math.cos(rx);
    const sy = Math.sin(rx);
    const y1 = v.y * cy - v.z * sy;
    const z1 = v.y * sy + v.z * cy;
    v.y = y1;
    v.z = z1;
  }
  // Rotação Y
  if (ry !== 0) {
    const cx = Math.cos(ry);
    const sx = Math.sin(ry);
    const x1 = v.x * cx + v.z * sx;
    const z1 = -v.x * sx + v.z * cx;
    v.x = x1;
    v.z = z1;
  }
  // Rotação Z
  if (rz !== 0) {
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const x1 = v.x * cz - v.y * sz;
    const y1 = v.x * sz + v.y * cz;
    v.x = x1;
    v.y = y1;
  }
}

/**
 * Cria uma instância completa de Sistema de Partículas com THREE.ShaderMaterial
 */
export function createParticleSystem(rawConfig = {}, externalTexture = null) {
  const particleSystemId = _nextParticleSystemId++;
  const maxParticles = Math.max(1, rawConfig.maxParticles || 256);
  const duration = rawConfig.duration !== undefined ? rawConfig.duration : 5.0;
  const looping = rawConfig.looping !== undefined ? rawConfig.looping : true;
  const gravity = rawConfig.gravity !== undefined ? rawConfig.gravity : 0.0;
  const startLifetime = rawConfig.startLifetime !== undefined ? rawConfig.startLifetime : { min: 1.0, max: 2.0 };
  const startSpeed = rawConfig.startSpeed !== undefined ? rawConfig.startSpeed : { min: 1.0, max: 2.0 };
  const startSize = rawConfig.startSize !== undefined ? rawConfig.startSize : { min: 2.0, max: 5.0 };
  const startOpacity = rawConfig.startOpacity !== undefined ? rawConfig.startOpacity : { min: 0.8, max: 1.0 };
  const startRotation = rawConfig.startRotation !== undefined ? rawConfig.startRotation : { min: 0, max: 0 };
  const startColor = rawConfig.startColor || {
    min: { r: 1, g: 1, b: 1 },
    max: { r: 1, g: 1, b: 1 }
  };
  const emission = rawConfig.emission || { rateOverTime: 30 };
  const shape = rawConfig.shape || { shape: "SPHERE", sphere: { radius: 0.5 } };
  const rendererCfg = rawConfig.renderer || {};
  const blending = resolveBlending(rendererCfg.blending !== undefined ? rendererCfg.blending : "THREE.AdditiveBlending");
  const transparent = rendererCfg.transparent !== undefined ? rendererCfg.transparent : true;
  const depthTest = rendererCfg.depthTest !== undefined ? rendererCfg.depthTest : true;
  const depthWrite = rendererCfg.depthWrite !== undefined ? rendererCfg.depthWrite : false;
  const uOrthoScale = rawConfig.uOrthoScale !== undefined ? rawConfig.uOrthoScale : 2.4;

  const velocityOverLifetime = rawConfig.velocityOverLifetime || { isActive: false };
  const sizeOverLifetime = rawConfig.sizeOverLifetime || { isActive: false };
  const colorOverLifetime = rawConfig.colorOverLifetime || { isActive: false };
  const opacityOverLifetime = rawConfig.opacityOverLifetime || { isActive: false };
  const rotationOverLifetime = rawConfig.rotationOverLifetime || { isActive: false, min: 0, max: 0 };
  const noiseCfg = rawConfig.noise || { isActive: false };

  const mapTexture = rawConfig.map || externalTexture || createDefaultParticleTexture();

  // Pré-compila curvas de Bézier se ativas
  const sizeCurveFn = sizeOverLifetime.isActive && sizeOverLifetime.lifetimeCurve?.bezierPoints
    ? createBezierCurveFunction(particleSystemId, sizeOverLifetime.lifetimeCurve.bezierPoints)
    : null;

  const opacityCurveFn = opacityOverLifetime.isActive && opacityOverLifetime.lifetimeCurve?.bezierPoints
    ? createBezierCurveFunction(particleSystemId, opacityOverLifetime.lifetimeCurve.bezierPoints)
    : null;

  const colorCurveR = colorOverLifetime.isActive && colorOverLifetime.r?.bezierPoints
    ? createBezierCurveFunction(particleSystemId, colorOverLifetime.r.bezierPoints)
    : null;
  const colorCurveG = colorOverLifetime.isActive && colorOverLifetime.g?.bezierPoints
    ? createBezierCurveFunction(particleSystemId, colorOverLifetime.g.bezierPoints)
    : null;
  const colorCurveB = colorOverLifetime.isActive && colorOverLifetime.b?.bezierPoints
    ? createBezierCurveFunction(particleSystemId, colorOverLifetime.b.bezierPoints)
    : null;

  const noiseState = {
    isActive: !!noiseCfg.isActive,
    strength: noiseCfg.strength !== undefined ? noiseCfg.strength : 0.3,
    noisePower: 0.15 * (noiseCfg.strength !== undefined ? noiseCfg.strength : 0.3),
    frequency: noiseCfg.frequency !== undefined ? noiseCfg.frequency : 0.4,
    positionAmount: noiseCfg.positionAmount !== undefined ? noiseCfg.positionAmount : 0.3,
    rotationAmount: noiseCfg.rotationAmount !== undefined ? noiseCfg.rotationAmount : 0.0,
    sizeAmount: noiseCfg.sizeAmount !== undefined ? noiseCfg.sizeAmount : 0.0,
    sampler: noiseCfg.isActive
      ? new FBMNoise3D({ seed: Math.random(), scale: noiseCfg.frequency || 0.4, octaves: noiseCfg.octaves || 3 })
      : null,
    offsets: noiseCfg.isActive && noiseCfg.useRandomOffset
      ? Float32Array.from({ length: maxParticles }, () => Math.random() * 100)
      : null
  };

  // Uniforms do THREE.ShaderMaterial
  const T = typeof THREE !== "undefined" ? THREE : {};
  const Vec2 = T.Vector2 || class { constructor(x = 0, y = 0) { this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; } };
  const Col = T.Color || class { constructor() { this.r = 0; this.g = 0; this.b = 0; } };

  const sharedUniforms = {
    map: { value: mapTexture },
    elapsed: { value: 0.0 },
    fps: { value: 30.0 },
    useFPSForFrameIndex: { value: false },
    tiles: { value: new Vec2(1.0, 1.0) },
    discardBackgroundColor: { value: !!rendererCfg.discardBackgroundColor },
    backgroundColor: { value: new Col(0x000000) },
    backgroundColorTolerance: { value: rendererCfg.backgroundColorTolerance ?? 0.01 },
    softParticlesEnabled: { value: false },
    softParticlesIntensity: { value: 1.0 },
    sceneDepthTexture: { value: null },
    cameraNearFar: { value: new Vec2(0.1, 3000.0) },
    uOrthoScale: { value: uOrthoScale }
  };

  const ShaderMatClass = T.ShaderMaterial || class {
    constructor(opts) { Object.assign(this, opts); this.isShaderMaterial = true; }
    dispose() {}
  };

  const material = new ShaderMatClass({
    uniforms: sharedUniforms,
    vertexShader: ParticleSystemVertexShader,
    fragmentShader: ParticleSystemFragmentShader,
    transparent,
    blending,
    depthTest,
    depthWrite
  });

  // Buffers de Geometria e Atributos Intercalados
  const positionArray = new Float32Array(maxParticles * 3);
  const scalarArray = new Float32Array(maxParticles * SCALAR_STRIDE);

  const startSizeArr = new Float32Array(maxParticles);
  const startOpacityArr = new Float32Array(maxParticles);
  const startColorRArr = new Float32Array(maxParticles);
  const startColorGArr = new Float32Array(maxParticles);
  const startColorBArr = new Float32Array(maxParticles);
  const rotationSpeedArr = new Float32Array(maxParticles);
  const creationTimes = new Float64Array(maxParticles);

  const startPositions = Array.from({ length: maxParticles }, () => ({ x: 0, y: 0, z: 0 }));
  const velocities = Array.from({ length: maxParticles }, () => ({ x: 0, y: 0, z: 0 }));

  const hasLinearVel = !!(velocityOverLifetime.isActive && velocityOverLifetime.linear);
  const hasOrbitalVel = !!(velocityOverLifetime.isActive && velocityOverLifetime.orbital);

  const linearVelocityData = hasLinearVel
    ? Array.from({ length: maxParticles }, () => ({ speed: { x: 0, y: 0, z: 0 } }))
    : null;

  const orbitalVelocityData = hasOrbitalVel
    ? Array.from({ length: maxParticles }, () => ({
        speed: { x: 0, y: 0, z: 0 },
        positionOffset: { x: 0, y: 0, z: 0 }
      }))
    : null;

  // FreeList pré-populada (LIFO para O(1) de ativação/desativação)
  const freeList = [];
  for (let i = maxParticles - 1; i >= 0; i--) {
    freeList.push(i);
  }

  // Monta BufferGeometry e InterleavedBufferAttributes
  const GeomClass = T.BufferGeometry || class {
    constructor() { this.attributes = {}; }
    setAttribute(name, attr) { this.attributes[name] = attr; }
    dispose() {}
  };
  const AttrClass = T.BufferAttribute || class {
    constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.needsUpdate = false; }
  };

  const geometry = new GeomClass();
  const positionAttribute = new AttrClass(positionArray, 3);
  if (typeof positionAttribute.setUsage === "function" && T.DynamicDrawUsage) {
    positionAttribute.setUsage(T.DynamicDrawUsage);
  }
  geometry.setAttribute("position", positionAttribute);

  let scalarInterleavedBuffer = null;
  if (T.InterleavedBuffer && T.InterleavedBufferAttribute) {
    scalarInterleavedBuffer = new T.InterleavedBuffer(scalarArray, SCALAR_STRIDE);
    if (typeof scalarInterleavedBuffer.setUsage === "function" && T.DynamicDrawUsage) {
      scalarInterleavedBuffer.setUsage(T.DynamicDrawUsage);
    }
    geometry.setAttribute("isActive", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 1, S_IS_ACTIVE));
    geometry.setAttribute("lifetime", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 1, S_LIFETIME));
    geometry.setAttribute("startLifetime", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 1, S_START_LIFETIME));
    geometry.setAttribute("startFrame", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 1, S_START_FRAME));
    geometry.setAttribute("size", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 1, S_SIZE));
    geometry.setAttribute("rotation", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 1, S_ROTATION));
    geometry.setAttribute("color", new T.InterleavedBufferAttribute(scalarInterleavedBuffer, 4, S_COLOR_R));
  } else {
    scalarInterleavedBuffer = { array: scalarArray, stride: SCALAR_STRIDE, needsUpdate: false };
    geometry.setAttribute("isActive", new AttrClass(scalarArray, 1));
    geometry.setAttribute("lifetime", new AttrClass(scalarArray, 1));
    geometry.setAttribute("startLifetime", new AttrClass(scalarArray, 1));
    geometry.setAttribute("startFrame", new AttrClass(scalarArray, 1));
    geometry.setAttribute("size", new AttrClass(scalarArray, 1));
    geometry.setAttribute("rotation", new AttrClass(scalarArray, 1));
    geometry.setAttribute("color", new AttrClass(scalarArray, 4));
  }

  const PointsClass = T.Points || class {
    constructor(g, m) {
      this.geometry = g;
      this.material = m;
      this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.rotation = { x: 0, y: 0, z: 0 };
      this.scale = { x: 1, y: 1, z: 1 };
      this.visible = true;
      this.frustumCulled = false;
      this.userData = {};
    }
  };

  const pointsInstance = new PointsClass(geometry, material);
  pointsInstance.frustumCulled = false;
  if (rawConfig.transform && rawConfig.transform.position) {
    const tp = rawConfig.transform.position;
    pointsInstance.position.set(tp.x || 0, tp.y || 0, tp.z || 0);
  }

  const noiseVec = { x: 0, y: 0, z: 0 };

  const applyParticleModifiers = (particleIndex, lifePct, delta) => {
    const base = particleIndex * SCALAR_STRIDE;
    const posIdx = particleIndex * 3;

    if (linearVelocityData) {
      const spd = linearVelocityData[particleIndex].speed;
      positionArray[posIdx] += spd.x * delta;
      positionArray[posIdx + 1] += spd.y * delta;
      positionArray[posIdx + 2] += spd.z * delta;
      positionAttribute.needsUpdate = true;
    }

    if (orbitalVelocityData) {
      const { speed, positionOffset } = orbitalVelocityData[particleIndex];
      positionArray[posIdx] -= positionOffset.x;
      positionArray[posIdx + 1] -= positionOffset.y;
      positionArray[posIdx + 2] -= positionOffset.z;

      applyEulerXYZ(positionOffset, speed.x * delta, speed.z * delta, speed.y * delta);

      positionArray[posIdx] += positionOffset.x;
      positionArray[posIdx + 1] += positionOffset.y;
      positionArray[posIdx + 2] += positionOffset.z;
      positionAttribute.needsUpdate = true;
    }

    if (sizeCurveFn) {
      scalarArray[base + S_SIZE] = startSizeArr[particleIndex] * sizeCurveFn(lifePct);
    }

    if (opacityCurveFn) {
      scalarArray[base + S_COLOR_A] = startOpacityArr[particleIndex] * opacityCurveFn(lifePct);
    }

    if (colorOverLifetime.isActive) {
      const rMult = colorCurveR ? colorCurveR(lifePct) : 1.0;
      const gMult = colorCurveG ? colorCurveG(lifePct) : 1.0;
      const bMult = colorCurveB ? colorCurveB(lifePct) : 1.0;
      scalarArray[base + S_COLOR_R] = startColorRArr[particleIndex] * rMult;
      scalarArray[base + S_COLOR_G] = startColorGArr[particleIndex] * gMult;
      scalarArray[base + S_COLOR_B] = startColorBArr[particleIndex] * bMult;
    }

    if (rotationOverLifetime.isActive) {
      scalarArray[base + S_ROTATION] += rotationSpeedArr[particleIndex] * delta * 0.02;
    }

    if (noiseState.isActive && noiseState.sampler) {
      const offset = noiseState.offsets ? noiseState.offsets[particleIndex] : 0;
      const noisePos = (lifePct + offset) * 10.0 * noiseState.strength;
      const power = noiseState.noisePower;

      noiseVec.x = noisePos;
      noiseVec.y = 0;
      noiseVec.z = 0;
      let nVal = noiseState.sampler.get3(noiseVec);
      positionArray[posIdx] += nVal * power * noiseState.positionAmount;

      if (noiseState.rotationAmount !== 0) {
        scalarArray[base + S_ROTATION] += nVal * power * noiseState.rotationAmount;
      }
      if (noiseState.sizeAmount !== 0) {
        scalarArray[base + S_SIZE] = Math.max(0.1, scalarArray[base + S_SIZE] + nVal * power * noiseState.sizeAmount);
      }

      noiseVec.x = noisePos;
      noiseVec.y = noisePos;
      noiseVec.z = 0;
      nVal = noiseState.sampler.get3(noiseVec);
      positionArray[posIdx + 1] += nVal * power * noiseState.positionAmount;

      noiseVec.x = noisePos;
      noiseVec.y = noisePos;
      noiseVec.z = noisePos;
      nVal = noiseState.sampler.get3(noiseVec);
      positionArray[posIdx + 2] += nVal * power * noiseState.positionAmount;

      positionAttribute.needsUpdate = true;
    }
  };

  const deactivateParticle = (particleIndex) => {
    const base = particleIndex * SCALAR_STRIDE;
    scalarArray[base + S_IS_ACTIVE] = 0;
    scalarArray[base + S_COLOR_A] = 0;
    scalarArray[base + S_SIZE] = 0;
    scalarInterleavedBuffer.needsUpdate = true;
    freeList.push(particleIndex);
  };

  const activateParticle = (particleIndex, activationTime, customOrigin = null, customOverrides = null) => {
    const base = particleIndex * SCALAR_STRIDE;
    scalarArray[base + S_IS_ACTIVE] = 1;
    scalarArray[base + S_LIFETIME] = 0;
    creationTimes[particleIndex] = activationTime;

    if (noiseState.offsets) {
      noiseState.offsets[particleIndex] = Math.random() * 100;
    }

    const ratio = Math.random();
    const minC = (customOverrides && customOverrides.colorMin) || startColor.min || { r: 1, g: 1, b: 1 };
    const maxC = (customOverrides && customOverrides.colorMax) || startColor.max || minC;

    const rLin = sRGBToLinear(minC.r + ratio * (maxC.r - minC.r));
    const gLin = sRGBToLinear(minC.g + ratio * (maxC.g - minC.g));
    const bLin = sRGBToLinear(minC.b + ratio * (maxC.b - minC.b));

    scalarArray[base + S_COLOR_R] = rLin;
    scalarArray[base + S_COLOR_G] = gLin;
    scalarArray[base + S_COLOR_B] = bLin;
    startColorRArr[particleIndex] = rLin;
    startColorGArr[particleIndex] = gLin;
    startColorBArr[particleIndex] = bLin;

    scalarArray[base + S_START_FRAME] = 0;
    const lifeSec = customOverrides && customOverrides.lifetime
      ? customOverrides.lifetime
      : calculateValue(particleSystemId, startLifetime, 0);
    scalarArray[base + S_START_LIFETIME] = Math.max(0.05, lifeSec) * 1000;

    const sSize = customOverrides && customOverrides.size
      ? customOverrides.size
      : calculateValue(particleSystemId, startSize, 0);
    startSizeArr[particleIndex] = sSize;
    scalarArray[base + S_SIZE] = sSize;

    const sOpac = customOverrides && customOverrides.opacity !== undefined
      ? customOverrides.opacity
      : calculateValue(particleSystemId, startOpacity, 0);
    startOpacityArr[particleIndex] = sOpac;
    scalarArray[base + S_COLOR_A] = sOpac;

    const sRotDeg = calculateValue(particleSystemId, startRotation, 0);
    scalarArray[base + S_ROTATION] = (sRotDeg * Math.PI) / 180;

    if (rotationOverLifetime.isActive) {
      const rMin = rotationOverLifetime.min !== undefined ? rotationOverLifetime.min : 0;
      const rMax = rotationOverLifetime.max !== undefined ? rotationOverLifetime.max : rMin;
      rotationSpeedArr[particleIndex] = rMin + Math.random() * (rMax - rMin);
    }

    calculatePositionAndVelocity(
      particleSystemId,
      shape,
      startSpeed,
      0,
      startPositions[particleIndex],
      velocities[particleIndex]
    );

    if (customOverrides && customOverrides.velocity) {
      velocities[particleIndex].x = customOverrides.velocity.x;
      velocities[particleIndex].y = customOverrides.velocity.y;
      velocities[particleIndex].z = customOverrides.velocity.z;
    }

    const posIdx = particleIndex * 3;
    const ox = customOrigin ? customOrigin.x : 0;
    const oy = customOrigin ? customOrigin.y : 0;
    const oz = customOrigin ? customOrigin.z : 0;

    positionArray[posIdx] = ox + startPositions[particleIndex].x;
    positionArray[posIdx + 1] = oy + startPositions[particleIndex].y;
    positionArray[posIdx + 2] = oz + startPositions[particleIndex].z;
    positionAttribute.needsUpdate = true;

    if (linearVelocityData) {
      const lin = velocityOverLifetime.linear;
      linearVelocityData[particleIndex].speed.x = lin.x ? calculateValue(particleSystemId, lin.x, 0) : 0;
      linearVelocityData[particleIndex].speed.y = lin.y ? calculateValue(particleSystemId, lin.y, 0) : 0;
      linearVelocityData[particleIndex].speed.z = lin.z ? calculateValue(particleSystemId, lin.z, 0) : 0;
    }

    if (orbitalVelocityData) {
      const orb = velocityOverLifetime.orbital;
      orbitalVelocityData[particleIndex].speed.x = orb.x ? calculateValue(particleSystemId, orb.x, 0) : 0;
      orbitalVelocityData[particleIndex].speed.y = orb.y ? calculateValue(particleSystemId, orb.y, 0) : 0;
      orbitalVelocityData[particleIndex].speed.z = orb.z ? calculateValue(particleSystemId, orb.z, 0) : 0;
      orbitalVelocityData[particleIndex].positionOffset.x = startPositions[particleIndex].x;
      orbitalVelocityData[particleIndex].positionOffset.y = startPositions[particleIndex].y;
      orbitalVelocityData[particleIndex].positionOffset.z = startPositions[particleIndex].z;
    }

    scalarInterleavedBuffer.needsUpdate = true;
    applyParticleModifiers(particleIndex, 0, 0);
  };

  let isEnabled = true;
  let emissionAccumulator = 0;
  let lastNow = Date.now();
  let activeCount = 0;

  const emitBurst = (count = 1, customOrigin = null, customOverrides = null) => {
    const now = lastNow || Date.now();
    let spawned = 0;
    for (let i = 0; i < count; i++) {
      if (freeList.length === 0) break;
      const idx = freeList.pop();
      activateParticle(idx, now, customOrigin, customOverrides);
      spawned++;
    }
    return spawned;
  };

  const update = (cycleData) => {
    const now = cycleData && cycleData.now !== undefined ? cycleData.now : Date.now();
    const delta = cycleData && cycleData.delta !== undefined ? Math.min(cycleData.delta, 0.1) : 0.016;
    const elapsed = cycleData && cycleData.elapsed !== undefined ? cycleData.elapsed : 0;
    lastNow = now;
    sharedUniforms.elapsed.value = elapsed;

    // 1. Emissão contínua baseada em rateOverTime
    const rate = emission && emission.rateOverTime ? calculateValue(particleSystemId, emission.rateOverTime, 0) : 0;
    if (isEnabled && rate > 0 && (looping || elapsed < duration)) {
      emissionAccumulator += rate * delta;
      const toEmit = Math.floor(emissionAccumulator);
      if (toEmit > 0) {
        emissionAccumulator -= toEmit;
        for (let e = 0; e < toEmit; e++) {
          if (freeList.length === 0) break;
          const idx = freeList.pop();
          activateParticle(idx, now);
        }
      }
    }

    // 2. Atualização física e modificadores de cada partícula ativa
    let currentActive = 0;
    const deltaMs = delta * 1000;

    for (let i = 0; i < maxParticles; i++) {
      const base = i * SCALAR_STRIDE;
      if (scalarArray[base + S_IS_ACTIVE] < 0.5) continue;

      const newLifetime = scalarArray[base + S_LIFETIME] + deltaMs;
      const maxLifetime = scalarArray[base + S_START_LIFETIME];

      if (newLifetime >= maxLifetime) {
        deactivateParticle(i);
        continue;
      }

      currentActive++;
      scalarArray[base + S_LIFETIME] = newLifetime;
      const lifePct = Math.max(0, Math.min(1, newLifetime / maxLifetime));

      const posIdx = i * 3;
      const vel = velocities[i];

      // Gravidade (no three-particles, gravity move no eixo Y: -gravity * delta)
      if (gravity !== 0) {
        vel.y -= gravity * delta;
      }

      positionArray[posIdx] += vel.x * delta;
      positionArray[posIdx + 1] += vel.y * delta;
      positionArray[posIdx + 2] += vel.z * delta;

      applyParticleModifiers(i, lifePct, delta);
    }

    activeCount = currentActive;
    if (currentActive > 0) {
      positionAttribute.needsUpdate = true;
      scalarInterleavedBuffer.needsUpdate = true;
    }
  };

  const dispose = () => {
    removeBezierCurveFunction(particleSystemId);
    const idx = _activeParticleSystems.indexOf(systemObj);
    if (idx !== -1) _activeParticleSystems.splice(idx, 1);
    if (geometry && typeof geometry.dispose === "function") geometry.dispose();
    if (material && typeof material.dispose === "function") material.dispose();
  };

  const systemObj = {
    id: particleSystemId,
    instance: pointsInstance,
    material,
    geometry,
    scalarArray,
    positionArray,
    uniforms: sharedUniforms,
    maxParticles,
    getActiveCount: () => activeCount,
    emitBurst,
    resumeEmitter: () => { isEnabled = true; },
    pauseEmitter: () => { isEnabled = false; },
    update,
    dispose
  };

  _activeParticleSystems.push(systemObj);
  return systemObj;
}

/**
 * Atualiza todos os sistemas de partículas ativos registrados
 */
export function updateParticleSystems(cycleData) {
  for (let i = 0; i < _activeParticleSystems.length; i++) {
    _activeParticleSystems[i].update(cycleData);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 8. MÉTRICAS E EXECUTOR DE BENCHMARK (examples/benchmark-worker.html)
// ═══════════════════════════════════════════════════════════════════════════
export function avg(arr) {
  if (!arr || arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

export function p95(arr) {
  if (!arr || arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}

export function calcMetrics(updateTimes, renderTimes, frameTimes) {
  const avgFrameTime = Math.max(avg(frameTimes), 0.0001);
  return {
    fps: 1000 / avgFrameTime,
    avgFrameTime,
    avgUpdateTime: avg(updateTimes),
    avgRenderTime: avg(renderTimes),
    p95UpdateTime: p95(updateTimes),
    p95FrameTime: p95(frameTimes)
  };
}

/**
 * Executa o benchmark oficial de partículas (`BENCHMARK_CONFIG`) medindo:
 * - avgUpdateTime, p95UpdateTime, avgRenderTime, avgFrameTime, p95FrameTime, fps
 * Pode rodar em modo síncrono/headless (`headless: true`) ou em tempo real via rAF.
 */
export async function runParticleBenchmark(options = {}) {
  const warmupFrames = options.warmupFrames !== undefined ? options.warmupFrames : WARMUP_FRAMES;
  const measureFrames = options.measureFrames !== undefined ? options.measureFrames : MEASURE_FRAMES;
  const headless = !!options.headless || typeof requestAnimationFrame === "undefined";
  const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;
  const onResult = typeof options.onResult === "function" ? options.onResult : null;

  const config = JSON.parse(JSON.stringify(options.config || BENCHMARK_CONFIG));
  if (options.maxParticles) config.maxParticles = options.maxParticles;
  if (config.renderer?.blending) {
    config.renderer.blending = resolveBlending(config.renderer.blending);
  }

  const system = createParticleSystem(config);
  const updateTimes = [];
  const renderTimes = [];
  const frameTimes = [];

  let simulatedNow = 1000;
  let elapsed = 0;
  const fixedDelta = 1 / 60;

  const nowFn = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  if (headless) {
    let prevT = nowFn();
    for (let f = 1; f <= warmupFrames + measureFrames; f++) {
      const frameStart = nowFn();
      const dt = fixedDelta;
      simulatedNow += dt * 1000;
      elapsed += dt;

      const t0 = nowFn();
      system.update({ now: simulatedNow, delta: dt, elapsed });
      const t1 = nowFn();
      if (options.renderer && options.scene && options.camera) {
        options.renderer.render(options.scene, options.camera);
      }
      const t2 = nowFn();

      if (f > warmupFrames) {
        updateTimes.push(Math.max(0.001, t1 - t0));
        renderTimes.push(Math.max(0.0, t2 - t1));
        frameTimes.push(Math.max(0.1, t2 - prevT || dt * 1000));
        if (onProgress && updateTimes.length % 30 === 0) {
          onProgress({
            type: "progress",
            framesCompleted: updateTimes.length,
            totalFrames: measureFrames,
            metrics: calcMetrics(updateTimes, renderTimes, frameTimes)
          });
        }
      }
      prevT = frameStart;
    }

    const metrics = calcMetrics(updateTimes, renderTimes, frameTimes);
    const activeCountFinal = system.getActiveCount();
    system.dispose();
    const payload = { type: "result", metrics, activeCountFinal };
    if (onResult) onResult(payload);
    return payload;
  }

  // Modo Assíncrono (requestAnimationFrame idêntico ao benchmark-worker.html)
  return new Promise((resolve) => {
    let frameCount = 0;
    let lastClock = nowFn();

    if (options.scene && typeof options.scene.add === "function") {
      options.scene.add(system.instance);
    }

    function step() {
      const now = nowFn();
      const delta = Math.min(Math.max((now - lastClock) / 1000, 0.001), 0.1);
      lastClock = now;
      elapsed += delta;
      simulatedNow += delta * 1000;

      const t0 = nowFn();
      system.update({ now: simulatedNow, delta, elapsed });
      const t1 = nowFn();
      if (options.renderer && options.scene && options.camera) {
        options.renderer.render(options.scene, options.camera);
      }
      const t2 = nowFn();

      frameCount++;

      if (frameCount <= warmupFrames) {
        requestAnimationFrame(step);
        return;
      }

      updateTimes.push(t1 - t0);
      renderTimes.push(t2 - t1);
      frameTimes.push(delta * 1000);

      if (onProgress && updateTimes.length % 30 === 0) {
        onProgress({
          type: "progress",
          framesCompleted: updateTimes.length,
          totalFrames: measureFrames,
          metrics: calcMetrics(updateTimes, renderTimes, frameTimes)
        });
      }

      if (updateTimes.length >= measureFrames) {
        const metrics = calcMetrics(updateTimes, renderTimes, frameTimes);
        const activeCountFinal = system.getActiveCount();
        if (options.scene && typeof options.scene.remove === "function") {
          options.scene.remove(system.instance);
        }
        system.dispose();
        const payload = { type: "result", metrics, activeCountFinal };
        if (onResult) onResult(payload);
        resolve(payload);
        return;
      }

      requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 9. INTEGRAÇÃO VISCERAL COM O TRONO 3D (ThreeMapEngine · VoidParticleEngine3D)
// ═══════════════════════════════════════════════════════════════════════════
const TIPO_CORES_3D = {
  fumaca: { min: { r: 0.72, g: 0.76, b: 0.82 }, max: { r: 0.9, g: 0.92, b: 0.96 }, size: 6.5, life: 1.8 },
  faisca: { min: { r: 1.0, g: 0.45, b: 0.05 }, max: { r: 1.0, g: 0.88, b: 0.25 }, size: 4.5, life: 1.1 },
  fogo:   { min: { r: 1.0, g: 0.25, b: 0.02 }, max: { r: 1.0, g: 0.75, b: 0.15 }, size: 5.5, life: 1.2 },
  ouro:   { min: { r: 0.92, g: 0.7, b: 0.05 },  max: { r: 1.0, g: 0.92, b: 0.4 },  size: 5.0, life: 1.2 },
  madeira:{ min: { r: 0.65, g: 0.32, b: 0.06 }, max: { r: 0.85, g: 0.52, b: 0.15 }, size: 4.8, life: 1.0 },
  sangue: { min: { r: 0.75, g: 0.04, b: 0.08 }, max: { r: 0.98, g: 0.18, b: 0.22 }, size: 5.2, life: 1.3 },
  magia:  { min: { r: 0.62, g: 0.25, b: 0.98 }, max: { r: 0.92, g: 0.55, b: 1.0 },  size: 5.8, life: 1.5 }
};

class VoidParticleEngine3DClass {
  constructor() {
    this.group = null;
    this.beaconSystem = null;
    this.additiveBurstSystem = null;
    this.smokeSystem = null;
    this.benchmarkVortexSystem = null;
    this.infraEmitters = []; // [{ gx, gy, wx, wy, wz, tipo, rate, acc }]
    this.elapsed = 0;
    this.TILE_SIZE = 20;
    this.isInitialized = false;
    this.lastBenchmarkMetrics = null;
  }

  /**
   * Inicializa os sistemas de partículas ShaderMaterial dentro da cena do ThreeMapEngine
   */
  init(scene, tileSize = 20) {
    if (this.isInitialized || !scene || typeof THREE === "undefined") return;
    this.TILE_SIZE = tileSize;
    this.group = new THREE.Group();
    this.group.name = "VoidShaderParticlesGroup";
    scene.add(this.group);

    // 1. Vórtice Rúnico da Baliza Central (Derivado do BENCHMARK_CONFIG com Curvas de Bézier e Orbital)
    this.beaconSystem = createParticleSystem({
      duration: 10,
      looping: true,
      maxParticles: 180,
      uOrthoScale: 2.6,
      startLifetime: { min: 1.6, max: 3.0 },
      startSpeed: { min: 2.0, max: 6.0 },
      startSize: { min: 3.0, max: 7.5 },
      startOpacity: { min: 0.75, max: 1.0 },
      startRotation: { min: -180, max: 180 },
      startColor: {
        min: { r: 0.98, g: 0.72, b: 0.15 },
        max: { r: 0.75, g: 0.45, b: 1.0 }
      },
      gravity: -2.5, // Ascensão mística suave
      emission: { rateOverTime: 42 },
      shape: { shape: "SPHERE", sphere: { radius: 4.2 } },
      transform: { position: { x: 0, y: 28, z: 0 } },
      renderer: { blending: "THREE.AdditiveBlending", transparent: true, depthWrite: false },
      velocityOverLifetime: {
        isActive: true,
        orbital: {
          x: { min: -0.45, max: 0.45 },
          y: { min: -0.8, max: 0.8 },
          z: { min: -0.45, max: 0.45 }
        }
      },
      sizeOverLifetime: BENCHMARK_CONFIG.sizeOverLifetime,
      opacityOverLifetime: BENCHMARK_CONFIG.opacityOverLifetime,
      rotationOverLifetime: { isActive: true, min: -120, max: 120 },
      noise: {
        isActive: true,
        useRandomOffset: true,
        strength: 0.35,
        frequency: 0.4,
        positionAmount: 0.45,
        rotationAmount: 1.8,
        sizeAmount: 0.25
      }
    });
    this.group.add(this.beaconSystem.instance);

    // 2. Sistema Aditivo Global (Faíscas de Forja, Sangue, Ouro, Magia, Coleta dos Servos)
    this.additiveBurstSystem = createParticleSystem({
      duration: 10,
      looping: true,
      maxParticles: 640,
      uOrthoScale: 2.5,
      startLifetime: { min: 0.8, max: 1.8 },
      startSpeed: { min: 4.0, max: 12.0 },
      startSize: { min: 3.5, max: 7.0 },
      startOpacity: { min: 0.85, max: 1.0 },
      startRotation: { min: -180, max: 180 },
      startColor: {
        min: { r: 1.0, g: 0.65, b: 0.1 },
        max: { r: 1.0, g: 0.9, b: 0.4 }
      },
      gravity: -6.0,
      emission: { rateOverTime: 0 }, // Emissão sob demanda (bursts e infraestruturas)
      shape: { shape: "SPHERE", sphere: { radius: 1.6 } },
      renderer: { blending: "THREE.AdditiveBlending", transparent: true, depthWrite: false },
      sizeOverLifetime: BENCHMARK_CONFIG.sizeOverLifetime,
      opacityOverLifetime: BENCHMARK_CONFIG.opacityOverLifetime,
      rotationOverLifetime: { isActive: true, min: -90, max: 90 },
      noise: {
        isActive: true,
        useRandomOffset: true,
        strength: 0.3,
        frequency: 0.35,
        positionAmount: 0.35,
        rotationAmount: 1.2,
        sizeAmount: 0.15
      }
    });
    this.group.add(this.additiveBurstSystem.instance);

    // 3. Sistema de Fumaça Volumétrica (Chaminés, Forjas e Névoa de Destruição)
    this.smokeSystem = createParticleSystem({
      duration: 10,
      looping: true,
      maxParticles: 320,
      uOrthoScale: 2.8,
      startLifetime: { min: 1.8, max: 3.4 },
      startSpeed: { min: 2.5, max: 6.0 },
      startSize: { min: 4.5, max: 9.5 },
      startOpacity: { min: 0.38, max: 0.58 },
      startRotation: { min: -180, max: 180 },
      startColor: {
        min: { r: 0.68, g: 0.72, b: 0.78 },
        max: { r: 0.85, g: 0.88, b: 0.92 }
      },
      gravity: -8.5, // Sobe continuamente como fumaça térmica
      emission: { rateOverTime: 0 },
      shape: { shape: "CONE", cone: { radius: 1.2, angle: 18 } },
      renderer: { blending: "THREE.NormalBlending", transparent: true, depthWrite: false },
      sizeOverLifetime: {
        isActive: true,
        lifetimeCurve: {
          bezierPoints: [
            { x: 0, y: 0.35, percentage: 0 },
            { x: 0.5, y: 0.85, percentage: 0.5 },
            { x: 1, y: 1.35, percentage: 1 }
          ]
        }
      },
      opacityOverLifetime: BENCHMARK_CONFIG.opacityOverLifetime,
      rotationOverLifetime: { isActive: true, min: -60, max: 60 },
      noise: {
        isActive: true,
        useRandomOffset: true,
        strength: 0.4,
        frequency: 0.3,
        positionAmount: 0.55,
        rotationAmount: 1.0,
        sizeAmount: 0.25
      }
    });
    this.group.add(this.smokeSystem.instance);

    this.isInitialized = true;
  }

  /**
   * Sincroniza os pontos emissores 3D das construções da grade (chaminés, forjas, altares, santuários)
   */
  syncGridEmitters(grid) {
    if (!grid) return;
    this.infraEmitters.length = 0;
    const offset = (GRID_SIZE - 1) / 2;

    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const c = grid[x] && grid[x][y];
        if (!c || !c.objeto) continue;
        const def = CATALOGO ? CATALOGO[c.objeto] : null;
        if (!def) continue;

        const wx = (x - offset) * this.TILE_SIZE;
        const wz = (y - offset) * this.TILE_SIZE;
        const wy = (c.elevacao || 0) * 6;

        if (def.chamine) {
          this.infraEmitters.push({
            gx: x,
            gy: y,
            wx: wx + (def.chamine[0] || 0) * 0.25,
            wy: wy + Math.max(12, -(def.chamine[1] || -20) * 0.55),
            wz,
            tipo: "fumaca",
            rate: 4.5,
            acc: Math.random()
          });
        }

        if (def.faiscas) {
          this.infraEmitters.push({
            gx: x,
            gy: y,
            wx,
            wy: wy + 11,
            wz,
            tipo: "faisca",
            rate: 7.0,
            acc: Math.random()
          });
        }

        const idStr = String(c.objeto);
        if (
          idStr === "soul_well" ||
          idStr === "void_obelisk" ||
          idStr === "void_gate" ||
          idStr === "temple" ||
          idStr === "nexus" ||
          idStr.startsWith("magia_") ||
          idStr.startsWith("poi_nexus")
        ) {
          this.infraEmitters.push({
            gx: x,
            gy: y,
            wx,
            wy: wy + 14,
            wz,
            tipo: "magia",
            rate: 5.5,
            acc: Math.random()
          });
        } else if (idStr === "blood_altar" || idStr === "butcher_table") {
          this.infraEmitters.push({
            gx: x,
            gy: y,
            wx,
            wy: wy + 9,
            wz,
            tipo: "sangue",
            rate: 4.0,
            acc: Math.random()
          });
        }
      }
    }
  }

  /**
   * Converte uma emissão 2D isométrica (spawnParticula) para o espaço 3D do ThreeMapEngine
   */
  emitFromIso2D(px, py, vx = 0, vy = -15, vida = 1.0, tamanho = 4.0, tipo = "fumaca") {
    if (!this.isInitialized) return;

    const halfW = TILE_W / 2;
    const halfH = TILE_H / 2;
    const gx = (px / halfW + py / halfH) / 2;
    const gy = (py / halfH - px / halfW) / 2;

    if (isNaN(gx) || isNaN(gy)) return;

    const offset = (GRID_SIZE - 1) / 2;
    const wx = (gx - offset) * this.TILE_SIZE;
    const wz = (gy - offset) * this.TILE_SIZE;
    const wy = 6.0;

    this.emitBurst3D(wx, wy, wz, tipo, 1, {
      lifetime: Math.max(0.5, vida * 1.3),
      size: Math.max(3.0, tamanho * 1.45),
      velocity: {
        x: (vx || (Math.random() - 0.5) * 10) * 0.42,
        y: Math.max(3.5, -(vy || -14) * 0.55),
        z: ((Math.random() - 0.5) * 10) * 0.42
      }
    });
  }

  /**
   * Dispara partículas 3D diretamente nas coordenadas de mundo (wx, wy, wz)
   */
  emitBurst3D(wx, wy, wz, tipo = "faisca", count = 1, customOverrides = null) {
    if (!this.isInitialized) return 0;
    const preset = TIPO_CORES_3D[tipo] || TIPO_CORES_3D.faisca;
    const targetSys = tipo === "fumaca" ? this.smokeSystem : this.additiveBurstSystem;
    if (!targetSys) return 0;

    return targetSys.emitBurst(
      count,
      { x: wx, y: wy, z: wz },
      {
        colorMin: preset.min,
        colorMax: preset.max,
        size: (customOverrides && customOverrides.size) || preset.size,
        lifetime: (customOverrides && customOverrides.lifetime) || preset.life,
        velocity: customOverrides && customOverrides.velocity ? customOverrides.velocity : null
      }
    );
  }

  /**
   * Alterna um Vórtice de Stress-Test (5000 partículas do BENCHMARK_CONFIG) no centro do mapa 3D
   */
  toggleBenchmarkVortexInScene() {
    if (!this.isInitialized || !this.group) return false;
    if (this.benchmarkVortexSystem) {
      this.group.remove(this.benchmarkVortexSystem.instance);
      this.benchmarkVortexSystem.dispose();
      this.benchmarkVortexSystem = null;
      return false;
    }

    const cfg = JSON.parse(JSON.stringify(BENCHMARK_CONFIG));
    cfg.uOrthoScale = 2.6;
    cfg.shape = { shape: "SPHERE", sphere: { radius: 14.0 } };
    cfg.startSpeed = { min: 6, max: 18 };
    cfg.transform = { position: { x: 0, y: 26, z: 0 } };
    this.benchmarkVortexSystem = createParticleSystem(cfg);
    this.group.add(this.benchmarkVortexSystem.instance);
    return true;
  }

  /**
   * Atualiza todos os emissores 3D e sincroniza escala ortográfica com o zoom da câmera
   */
  update(dt, zoom = 1.15) {
    if (!this.isInitialized) return;
    this.elapsed += dt;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const orthoScale = Math.max(1.2, Math.min(6.0, zoom * 2.2));

    if (this.beaconSystem) this.beaconSystem.uniforms.uOrthoScale.value = orthoScale;
    if (this.additiveBurstSystem) this.additiveBurstSystem.uniforms.uOrthoScale.value = orthoScale;
    if (this.smokeSystem) this.smokeSystem.uniforms.uOrthoScale.value = orthoScale * 1.15;
    if (this.benchmarkVortexSystem) this.benchmarkVortexSystem.uniforms.uOrthoScale.value = orthoScale;

    // Emissão ambiental contínua das estruturas na grade
    for (let i = 0; i < this.infraEmitters.length; i++) {
      const em = this.infraEmitters[i];
      em.acc += em.rate * dt;
      if (em.acc >= 1.0) {
        const qtd = Math.floor(em.acc);
        em.acc -= qtd;
        this.emitBurst3D(
          em.wx + (Math.random() - 0.5) * 3.5,
          em.wy,
          em.wz + (Math.random() - 0.5) * 3.5,
          em.tipo,
          qtd
        );
      }
    }

    updateParticleSystems({ now, delta: dt, elapsed: this.elapsed });
  }

  /**
   * Retorna a contagem total de partículas ShaderMaterial ativas no momento
   */
  getTotalActiveParticles() {
    let total = 0;
    for (let i = 0; i < _activeParticleSystems.length; i++) {
      total += _activeParticleSystems[i].getActiveCount();
    }
    return total;
  }
}

export const VoidParticleEngine3D = new VoidParticleEngine3DClass();
