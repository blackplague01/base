// ─────────────────────────────────────────────────────────────────────────────
//  FILTRO ONE-EURO (1€ FILTER) — Estabilização Adaptativa de Sinal para MoCap
//  Referência: Casiez, G., Roussel, N. and Vogel, F. (CHI 2012)
//  Elimina jitter e tremores em repouso sem introduzir atraso em movimentos rápidos.
// ─────────────────────────────────────────────────────────────────────────────

/** Filtro passa-baixa de primeira ordem (LowPassFilter). */
export class LowPassFilter {
  private alphaVal: number
  private y: number | null = null
  private s: number | null = null

  constructor(alphaVal: number = 0.5) {
    this.alphaVal = alphaVal
  }

  filter(value: number, alpha?: number): number {
    if (alpha !== undefined) this.alphaVal = alpha
    if (this.s === null) {
      this.s = value
    } else {
      this.s = this.alphaVal * value + (1.0 - this.alphaVal) * this.s
    }
    this.y = value
    return this.s
  }

  hasLastRawValue(): boolean {
    return this.y !== null
  }

  lastRawValue(): number {
    return this.y ?? 0
  }

  reset(): void {
    this.y = null
    this.s = null
  }
}

export interface OneEuroConfig {
  minCutoff?: number // Frequência de corte mínima (Hz), padrão 1.0
  beta?: number // Coeficiente de velocidade, padrão 0.007
  dCutoff?: number // Frequência de corte para derivada (Hz), padrão 1.0
}

/** Filtro One-Euro escalar para variáveis contínuas (ex: ângulo, peso FACS). */
export class OneEuroFilter {
  private minCutoff: number
  private beta: number
  private dCutoff: number
  private xFilter: LowPassFilter
  private dxFilter: LowPassFilter
  private lastTime: number | null = null

  constructor(config: OneEuroConfig = {}) {
    this.minCutoff = config.minCutoff ?? 1.0
    this.beta = config.beta ?? 0.007
    this.dCutoff = config.dCutoff ?? 1.0
    this.xFilter = new LowPassFilter(this.alpha(this.minCutoff, 1.0 / 60))
    this.dxFilter = new LowPassFilter(this.alpha(this.dCutoff, 1.0 / 60))
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff)
    return 1.0 / (1.0 + tau / dt)
  }

  filter(value: number, timestamp: number): number {
    if (this.lastTime === null) {
      this.lastTime = timestamp
      return this.xFilter.filter(value)
    }

    const dt = Math.max(0.0001, (timestamp - this.lastTime) / 1000.0)
    this.lastTime = timestamp

    // Estima a velocidade (derivada)
    const prevRaw = this.xFilter.hasLastRawValue() ? this.xFilter.lastRawValue() : value
    const dx = (value - prevRaw) / dt
    const edx = this.dxFilter.filter(dx, this.alpha(this.dCutoff, dt))

    // Calcula a frequência de corte adaptativa
    const cutoff = this.minCutoff + this.beta * Math.abs(edx)
    return this.xFilter.filter(value, this.alpha(cutoff, dt))
  }

  reset(): void {
    this.xFilter.reset()
    this.dxFilter.reset()
    this.lastTime = null
  }
}

/** Filtro One-Euro Tridimensional para pontos e landmarks (x, y, z). */
export class OneEuroFilter3D {
  private fx: OneEuroFilter
  private fy: OneEuroFilter
  private fz: OneEuroFilter

  constructor(config: OneEuroConfig = {}) {
    this.fx = new OneEuroFilter(config)
    this.fy = new OneEuroFilter(config)
    this.fz = new OneEuroFilter(config)
  }

  filter(x: number, y: number, z: number, timestamp: number): [number, number, number] {
    return [
      this.fx.filter(x, timestamp),
      this.fy.filter(y, timestamp),
      this.fz.filter(z, timestamp),
    ]
  }

  reset(): void {
    this.fx.reset()
    this.fy.reset()
    this.fz.reset()
  }
}
