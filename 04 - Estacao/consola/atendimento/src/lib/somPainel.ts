/**
 * Núcleo unificado de som WebAudio do Atendimento (Topbar, Mesa, Palco e Goblin).
 *
 * - Um único interruptor mestre (`atendimento-som-v1`, sincronizado via evento customizado).
 * - Paleta sonora minimalista/gótica (filtro passa-baixa + harmônicos suaves, sem arquivos externos).
 * - Destrava o AudioContext automaticamente no primeiro gesto do usuário (sem erro de autoplay).
 */

const STORAGE_KEY = 'atendimento-som-v1'
const LEGACY_KEY = 'auditor-palacio-som'
const EVENTO = 'atendimento-som-change'

let ctxGlobal: AudioContext | null = null
let destraveRegistrado = false

export function somPainelAtivo(): boolean {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v !== null) return v === '1'
    const leg = localStorage.getItem(LEGACY_KEY)
    return leg === null ? true : leg === '1'
  } catch {
    return true
  }
}

export function definirSomPainel(ativo: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, ativo ? '1' : '0')
    localStorage.setItem(LEGACY_KEY, ativo ? '1' : '0')
  } catch {
    /* sem storage */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO, { detail: ativo }))
  }
}

export function assinarSomPainel(cb: (ativo: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onEvt = (e: Event) => {
    const det = (e as CustomEvent<boolean>).detail
    cb(typeof det === 'boolean' ? det : somPainelAtivo())
  }
  window.addEventListener(EVENTO, onEvt)
  return () => window.removeEventListener(EVENTO, onEvt)
}

function obterCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctxGlobal) ctxGlobal = new Ctor()
  if (ctxGlobal.state === 'suspended') {
    void ctxGlobal.resume().catch(() => {})
  }
  return ctxGlobal
}

export function garantirDestraveAudio(): () => void {
  if (typeof window === 'undefined' || destraveRegistrado) return () => {}
  destraveRegistrado = true
  const destravar = () => {
    const ctx = obterCtx()
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    window.removeEventListener('pointerdown', destravar)
    window.removeEventListener('keydown', destravar)
    destraveRegistrado = false
  }
  window.addEventListener('pointerdown', destravar, { passive: true })
  window.addEventListener('keydown', destravar, { passive: true })
  return () => {
    window.removeEventListener('pointerdown', destravar)
    window.removeEventListener('keydown', destravar)
    destraveRegistrado = false
  }
}

interface NotaConfig {
  freq: number
  ini: number
  dur: number
  ganho: number
  tipo?: OscillatorType
  corteHz?: number
}

function tocarNotas(notas: NotaConfig[]): void {
  if (!somPainelAtivo()) return
  const ctx = obterCtx()
  if (!ctx || ctx.state !== 'running') return
  const agora = ctx.currentTime
  for (const n of notas) {
    const osc = ctx.createOscillator()
    const filtro = ctx.createBiquadFilter()
    const g = ctx.createGain()
    osc.type = n.tipo ?? 'triangle'
    osc.frequency.setValueAtTime(n.freq, agora + n.ini)
    filtro.type = 'lowpass'
    filtro.frequency.setValueAtTime(n.corteHz ?? 2600, agora + n.ini)
    g.gain.setValueAtTime(0.0001, agora + n.ini)
    g.gain.exponentialRampToValueAtTime(n.ganho, agora + n.ini + 0.014)
    g.gain.exponentialRampToValueAtTime(0.0001, agora + n.ini + n.dur)
    osc.connect(filtro)
    filtro.connect(g)
    g.connect(ctx.destination)
    osc.start(agora + n.ini)
    osc.stop(agora + n.ini + n.dur + 0.03)
  }
}

/** Sino metálico gótico curto para @Marcus / urgência / alerta do Goblin (qualquer aba). */
export function tocarSomSinoGoblin(): void {
  tocarNotas([
    { freq: 587.33, ini: 0, dur: 0.42, ganho: 0.055, tipo: 'sine', corteHz: 3200 },
    { freq: 1174.66, ini: 0, dur: 0.28, ganho: 0.025, tipo: 'triangle', corteHz: 2800 },
    { freq: 1760, ini: 0.005, dur: 0.16, ganho: 0.012, tipo: 'sine', corteHz: 3000 },
    { freq: 880, ini: 0.14, dur: 0.34, ganho: 0.04, tipo: 'sine', corteHz: 2600 },
  ])
}

/** Acorde cristalino ascendente para Fecho provado (★ Fecho). */
export function tocarSomFechoComEstrela(): void {
  tocarNotas([
    { freq: 523.25, ini: 0, dur: 0.18, ganho: 0.055, tipo: 'triangle', corteHz: 2400 },
    { freq: 659.25, ini: 0.075, dur: 0.2, ganho: 0.06, tipo: 'triangle', corteHz: 2600 },
    { freq: 783.99, ini: 0.15, dur: 0.32, ganho: 0.065, tipo: 'sine', corteHz: 3000 },
    { freq: 1046.5, ini: 0.21, dur: 0.26, ganho: 0.03, tipo: 'sine', corteHz: 3200 },
  ])
}

/** Toque seco discreto para fecho sem estrela (0★ anti-teatro) ou confirmação leve. */
export function tocarSomFechoSimples(): void {
  tocarNotas([
    { freq: 349.23, ini: 0, dur: 0.11, ganho: 0.045, tipo: 'sine', corteHz: 1800 },
  ])
}

/** Alerta curto descendente ao reabrir chamado (regressão). */
export function tocarSomReaberto(): void {
  tocarNotas([
    { freq: 440, ini: 0, dur: 0.14, ganho: 0.055, tipo: 'triangle', corteHz: 2000 },
    { freq: 311.13, ini: 0.1, dur: 0.24, ganho: 0.06, tipo: 'triangle', corteHz: 1600 },
  ])
}

/** Duplo pulso suave de radar para chegada de novo chamado na Mesa. */
export function tocarSomNovoChamado(): void {
  tocarNotas([
    { freq: 440, ini: 0, dur: 0.12, ganho: 0.04, tipo: 'sine', corteHz: 2200 },
    { freq: 554.37, ini: 0.1, dur: 0.18, ganho: 0.045, tipo: 'sine', corteHz: 2400 },
  ])
}

/** Acorde quente curto para ações do Palco (nova publicação / arquivamento por fase). */
export function tocarSomPublicacao(): void {
  tocarNotas([
    { freq: 392, ini: 0, dur: 0.14, ganho: 0.045, tipo: 'triangle', corteHz: 2000 },
    { freq: 493.88, ini: 0.07, dur: 0.2, ganho: 0.05, tipo: 'sine', corteHz: 2400 },
  ])
}

/** Pulso grave abafado para erro de rede/provider. */
export function tocarSomErro(): void {
  tocarNotas([
    { freq: 196, ini: 0, dur: 0.22, ganho: 0.06, tipo: 'sawtooth', corteHz: 700 },
  ])
}
