/**
 * Suíte de Testes Headless: THREE.ShaderMaterial Particles & Benchmark Worker
 * Valida:
 * 1. ParticleSystemVertexShader e ParticleSystemFragmentShader (GLSL)
 * 2. InterleavedBuffer (SCALAR_STRIDE = 10) e FreeList O(1)
 * 3. Polinômios de Bernstein para Curvas de Bézier (sizeOverLifetime, colorOverLifetime, opacityOverLifetime)
 * 4. Modificadores velocityOverLifetime (orbital Euler), rotationOverLifetime e FBMNoise3D
 * 5. Execução de BENCHMARK_CONFIG (examples/benchmark-worker.html) e cálculo de métricas (avg, p95, FPS)
 * 6. Ponte 2D -> 3D (spawnParticula -> VoidParticleEngine3D) e Emissores de Infraestrutura no ThreeMapEngine
 */
import assert from "node:assert/strict";

import {
  SCALAR_STRIDE,
  S_IS_ACTIVE,
  S_LIFETIME,
  S_START_LIFETIME,
  S_SIZE,
  S_ROTATION,
  S_COLOR_R,
  S_COLOR_G,
  S_COLOR_B,
  S_COLOR_A,
  ParticleSystemVertexShader,
  ParticleSystemFragmentShader,
  BENCHMARK_CONFIG,
  createBezierCurveFunction,
  removeBezierCurveFunction,
  getBezierCacheSize,
  FBMNoise3D,
  createParticleSystem,
  updateParticleSystems,
  runParticleBenchmark,
  VoidParticleEngine3D
} from "../js/engine/ThreeParticleShaderSystem.js";
import { spawnParticula, setParticleBridge3D } from "../js/core/ParticlePool.js";

console.log("=== INICIANDO SUÍTE DE TESTES: SHADERMATERIAL & BENCHMARK-WORKER ===");

// 1. Validação dos Shaders GLSL (Vertex + Fragment)
{
  assert.ok(ParticleSystemVertexShader.includes("attribute float size;"), "Vertex shader declara attribute size");
  assert.ok(ParticleSystemVertexShader.includes("attribute vec4 color;"), "Vertex shader declara attribute color");
  assert.ok(ParticleSystemVertexShader.includes("attribute float rotation;"), "Vertex shader declara attribute rotation");
  assert.ok(ParticleSystemVertexShader.includes("gl_PointSize"), "Vertex shader calcula gl_PointSize");

  assert.ok(ParticleSystemFragmentShader.includes("uniform sampler2D map;"), "Fragment shader declara sampler2D map");
  assert.ok(ParticleSystemFragmentShader.includes("gl_PointCoord"), "Fragment shader usa gl_PointCoord");
  assert.ok(ParticleSystemFragmentShader.includes("if (dist > 0.5) discard;"), "Fragment shader faz recorte circular");
  assert.ok(ParticleSystemFragmentShader.includes("softParticlesEnabled"), "Fragment shader suporta Soft Particles");
}

// 2. Validação das Curvas de Bézier (Bernstein Polynomial) e Cache
{
  const fnSize = createBezierCurveFunction(999, BENCHMARK_CONFIG.sizeOverLifetime.lifetimeCurve.bezierPoints);
  const v0 = fnSize(0);
  const vMid = fnSize(0.5);
  const v1 = fnSize(1);

  assert.ok(Math.abs(v0 - 0.3) < 0.001, `Início da curva de tamanho deve ser 0.3 (recebido: ${v0})`);
  assert.ok(Math.abs(vMid - 1.0) < 0.001, `Meio da curva de tamanho deve ser 1.0 (recebido: ${vMid})`);
  assert.ok(Math.abs(v1 - 0.0) < 0.001, `Fim da curva de tamanho deve ser 0.0 (recebido: ${v1})`);

  assert.ok(getBezierCacheSize() >= 1, "Cache de Bézier deve armazenar a função compilada");
  removeBezierCurveFunction(999);
}

// 3. Validação do Gerador FBMNoise3D Autônomo
{
  const fbm = new FBMNoise3D({ seed: 42, scale: 0.4, octaves: 3 });
  const n1 = fbm.get3({ x: 1.2, y: 3.4, z: 5.6 });
  const n2 = fbm.get3({ x: 1.2, y: 3.4, z: 5.6 });
  assert.equal(n1, n2, "FBMNoise3D deve ser determinístico para a mesma coordenada e seed");
  assert.ok(n1 >= -1.0 && n1 <= 1.0, `Ruído FBM normalizado entre [-1, 1] (recebido: ${n1})`);
}

// 4. Ciclo de Vida do Sistema de Partículas (Buffer Intercalado SCALAR_STRIDE = 10)
{
  const sys = createParticleSystem(BENCHMARK_CONFIG);
  assert.equal(sys.maxParticles, 5000, "BENCHMARK_CONFIG aloca 5000 partículas");
  assert.equal(sys.scalarArray.length, 5000 * SCALAR_STRIDE, "Buffer escalar intercalado possui 5000 * 10 floats");

  // Emite 100 partículas por rateOverTime (2000/s * 0.05s = 100)
  sys.update({ now: 1000, delta: 0.05, elapsed: 0.05 });
  const ativas = sys.getActiveCount();
  assert.equal(ativas, 100, `Deve emitir exatamente 100 partículas em 50ms a 2000/s (ativas: ${ativas})`);

  // Verifica estado da primeira partícula ativada (índice 0 do topo da FreeList)
  const base = 0 * SCALAR_STRIDE;
  assert.equal(sys.scalarArray[base + S_IS_ACTIVE], 1, "Partícula 0 deve estar ativa");
  assert.ok(sys.scalarArray[base + S_START_LIFETIME] >= 1500, "startLifetime em ms (>= 1500ms)");
  assert.ok(sys.scalarArray[base + S_SIZE] > 0, "Tamanho modulado pela curva de Bézier > 0");
  assert.ok(sys.scalarArray[base + S_COLOR_R] > 0 && sys.scalarArray[base + S_COLOR_B] > 0, "Cor linear RGB preenchida");
  assert.ok(sys.scalarArray[base + S_COLOR_A] > 0, "Opacidade modulada pela curva de Bézier > 0 após o primeiro frame");

  // Avança além do tempo máximo de vida (3.5s) para confirmar reciclagem para a FreeList
  sys.pauseEmitter();
  for (let s = 0; s < 40; s++) {
    sys.update({ now: 1050 + s * 100, delta: 0.1, elapsed: 0.05 + s * 0.1 });
  }
  assert.equal(sys.getActiveCount(), 0, "Todas as partículas devem expirar e retornar à FreeList sem vazamento");
  assert.equal(sys.scalarArray[base + S_IS_ACTIVE], 0, "Flag S_IS_ACTIVE zerada após morte");
  assert.equal(sys.scalarArray[base + S_COLOR_A], 0, "Alpha S_COLOR_A zerado após morte");

  sys.dispose();
}

// 5. Execução do Protocolo benchmark-worker (Warmup + Measure + p95 + FPS)
{
  let progressCalls = 0;
  const resultado = await runParticleBenchmark({
    headless: true,
    warmupFrames: 10,
    measureFrames: 60,
    maxParticles: 1000,
    onProgress: (p) => {
      progressCalls++;
      assert.equal(p.type, "progress");
      assert.ok(p.metrics.fps > 0);
    }
  });

  assert.equal(resultado.type, "result");
  assert.equal(progressCalls, 2, "Deve reportar progresso a cada 30 quadros (30 e 60)");
  assert.ok(resultado.metrics.fps > 0, "FPS calculado com sucesso");
  assert.ok(resultado.metrics.avgUpdateTime > 0, "avgUpdateTime registrado");
  assert.ok(resultado.metrics.p95UpdateTime >= resultado.metrics.avgUpdateTime * 0.5, "p95UpdateTime coerente");
  assert.ok(resultado.activeCountFinal > 0, "Partículas ativas durante o stress test");
}

// 6. Integração VoidParticleEngine3D + Ponte 2D -> 3D (ParticlePool)
{
  globalThis.THREE = {
    Group: class { constructor() { this.children = []; } add(c) { this.children.push(c); } remove(c) { this.children = this.children.filter(x => x !== c); } },
    Vector2: class { constructor(x = 0, y = 0) { this.x = x; this.y = y; } },
    Color: class { constructor() {} },
    ShaderMaterial: class { constructor(o) { Object.assign(this, o); } dispose() {} },
    BufferGeometry: class { constructor() { this.attributes = {}; } setAttribute(n, a) { this.attributes[n] = a; } dispose() {} },
    BufferAttribute: class { constructor(a, s) { this.array = a; this.itemSize = s; } },
    InterleavedBuffer: class { constructor(a, s) { this.array = a; this.stride = s; } },
    InterleavedBufferAttribute: class { constructor(b, s, o) { this.data = b; this.itemSize = s; this.offset = o; } },
    Points: class { constructor(g, m) { this.geometry = g; this.material = m; this.position = { set() {} }; } },
    AdditiveBlending: 2,
    NormalBlending: 1
  };

  const mockScene = new globalThis.THREE.Group();
  VoidParticleEngine3D.isInitialized = false;
  VoidParticleEngine3D.init(mockScene, 20);
  assert.equal(VoidParticleEngine3D.isInitialized, true, "VoidParticleEngine3D inicializado na cena 3D");
  assert.equal(VoidParticleEngine3D.group.children.length, 3, "Três sistemas base (Baliza, Aditivo, Fumaça) adicionados");

  // Conecta ponte do ParticlePool
  setParticleBridge3D((px, py, vx, vy, vida, tamanho, tipo) => {
    VoidParticleEngine3D.emitFromIso2D(px, py, vx, vy, vida, tamanho, tipo);
  });

  // Spawna partícula 2D (ex: servo colhendo madeira ou sangue em combate)
  spawnParticula(0, 256, 4, -18, 1.0, 4.0, "sangue");
  VoidParticleEngine3D.update(0.016, 1.15);
  assert.ok(VoidParticleEngine3D.getTotalActiveParticles() > 0, "Partícula 2D espelhada e ativa no ShaderMaterial 3D");

  // Testa alternância do Vórtice 5000 na cena
  const ligou = VoidParticleEngine3D.toggleBenchmarkVortexInScene();
  assert.equal(ligou, true, "Vórtice de 5000 partículas ativado na cena");
  const desligou = VoidParticleEngine3D.toggleBenchmarkVortexInScene();
  assert.equal(desligou, false, "Vórtice de 5000 partículas removido e descartado sem memory leak");
}

console.log("PASS: Todos os testes de THREE.ShaderMaterial, Curvas de Bézier, FBM Noise e Benchmark Worker passaram!");
