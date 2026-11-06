/**
 * PERLIN NOISE 2D & FRACTAL BROWNIAN MOTION (FBM)
 * Arquiteto do Vazio · Sistema Híbrido de Níveis (VOID_OS)
 *
 * Módulo matemático puro (Vanilla JS / ES6) para geração procedural:
 * - Algoritmo determinístico com suporte a Seed (Semente Cósmica).
 * - Interpolação quintic suave (Ken Perlin Improved Noise: 6t^5 - 15t^4 + 10t^3).
 * - Suporte a FBM (Fractal Brownian Motion / Oitavas) para terrenos e roughness.
 * - Amostragem de ruído normalizado [0.0, 1.0] e bipolar [-1.0, 1.0].
 */

export class PerlinNoiseClass {
  constructor(seed = 1337) {
    this.reseed(seed);
  }

  /**
   * Inicializa ou altera a semente da tabela de permutação pseudo-aleatória
   */
  reseed(seed = 1337) {
    this.seed = Number(seed) || 1337;
    this.perm = new Uint8Array(512);

    // Gerador LCG determinístico simples baseado na semente
    const source = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      source[i] = i;
    }

    let s = (this.seed ^ 0x6c62272e) >>> 0;
    for (let i = 255; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      const tmp = source[i];
      source[i] = source[j];
      source[j] = tmp;
    }

    for (let i = 0; i < 512; i++) {
      this.perm[i] = source[i & 255];
    }
  }

  /**
   * Curva de suavização quíntica de Ken Perlin: elimina descontinuidades de 2ª derivada
   */
  _fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  /**
   * Interpolação linear entre a e b
   */
  _lerp(t, a, b) {
    return a + t * (b - a);
  }

  /**
   * Produto escalar com os 8 vetores gradientes unitários em 2D
   */
  _grad(hash, x, y) {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  /**
   * Ruído de Perlin 2D bruto: retorna amplitude aproximada entre -1.0 e 1.0
   */
  noise2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;

    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = this._fade(xf);
    const v = this._fade(yf);

    const p = this.perm;
    const A = p[X] + Y;
    const B = p[X + 1] + Y;

    const g00 = this._grad(p[A], xf, yf);
    const g10 = this._grad(p[B], xf - 1, yf);
    const g01 = this._grad(p[A + 1], xf, yf - 1);
    const g11 = this._grad(p[B + 1], xf - 1, yf - 1);

    const x1 = this._lerp(u, g00, g10);
    const x2 = this._lerp(u, g01, g11);

    return this._lerp(v, x1, x2);
  }

  /**
   * Ruído 2D normalizado estritamente no intervalo [0.0, 1.0]
   */
  noise2DNormalized(x, y) {
    const val = this.noise2D(x, y);
    return Math.max(0, Math.min(1, (val + 1) * 0.5));
  }

  /**
   * Fractal Brownian Motion (FBM / Ruído por Oitavas):
   * Mescla frequências baixas (grandes relevos/zonas de bioma) com altas (microdetalhes táteis).
   *
   * @param {number} x
   * @param {number} y
   * @param {number} octaves Número de camadas de oitavas (default: 3)
   * @param {number} lacunarity Multiplicador de frequência por oitava (default: 2.0)
   * @param {number} gain Atenuação de amplitude por oitava (default: 0.5)
   * @returns {number} Valor no intervalo [0.0, 1.0]
   */
  fbm2D(x, y, octaves = 3, lacunarity = 2.0, gain = 0.5) {
    let total = 0;
    let amplitude = 1.0;
    let frequency = 1.0;
    let maxAmp = 0;

    for (let o = 0; o < octaves; o++) {
      total += this.noise2D(x * frequency, y * frequency) * amplitude;
      maxAmp += amplitude;
      frequency *= lacunarity;
      amplitude *= gain;
    }

    const norm = total / maxAmp;
    return Math.max(0, Math.min(1, (norm + 1) * 0.5));
  }
}

export const PerlinNoise = new PerlinNoiseClass(1337);
