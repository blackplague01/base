/**
 * Controle global de som e síntese WebAudio discreta para o Atendimento (Mesa/Goblin).
 * Sem arquivos externos, sem memory leaks (reaproveita um único AudioContext) e
 * sincronizado entre abas/componentes via evento `atendimento-som-change`.
 */

const STORAGE_KEY = 'atendimento-som-v1'
const EVENTO = 'atendimento-som-change'

let ctxGlobal: AudioContext | null = null

export function somPainelAtivo(): boolean {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === null ? true : v === '1'
  } catch {
    return true
  }
}

export function definirSomPainel(ativo: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, ativo ? '1' : '0')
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
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctxGlobal) ctxGlobal = new Ctor()
  if (ctxGlobal.state === 'suspended') {
    void ctxGlobal.resume().catch(() => {})
  }
  return ctxGlobal
}

function tocarNotas(notas: Array<{ freq: number; ini: number; dur: number; ganho: number; tipo?: OscillatorType }>): void {
  if (!somPainelAtivo()) return
  const ctx = obterCtx()
  if (!ctx) return
  const agora = ctx.currentTime
  for (const n of notas) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = n.tipo ?? 'triangle'
    osc.frequency.setValueAtTime(n.freq, agora + n.ini)
    g.gain.setValueAtTime(0.0001, agora + n.ini)
    g.gain.exponentialRampToValueAtTime(n.ganho, agora + n.ini + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, agora + n.ini + n.dur)
    osc.connect(g)
    g.connect(ctx.destination)
    osc.start(agora + n.ini)
    osc.stop(agora + n.ini + n.dur + 0.02)
  }
}

/** Acorde curto ascendente para Fecho provado (★ Fecho). */
export function tocarSomFechoComEstrela(): void {
  tocarNotas([
    { freq: 523.25, ini: 0, dur: 0.14, ganho: 0.06, tipo: 'triangle' },
    { freq: 659.25, ini: 0.07, dur: 0.16, ganho: 0.065, tipo: 'triangle' },
    { freq: 783.99, ini: 0.14, dur: 0.24, ganho: 0.07, tipo: 'sine' },
  ])
}

/** Clique seco discreto para fecho sem estrela (anti-teatro). */
export function tocarSomFechoSimples(): void {
  tocarNotas([{ freq: 330, ini: 0, dur: 0.1, ganho: 0.045, tipo: 'sine' }])
}

/** Alerta curto descendente ao reabrir chamado (regressão). */
export function tocarSomReaberto(): void {
  tocarNotas([
    { freq: 440, ini: 0, dur: 0.12, ganho: 0.055, tipo: 'triangle' },
    { freq: 311.13, ini: 0.09, dur: 0.2, ganho: 0.06, tipo: 'triangle' },
  ])
}
