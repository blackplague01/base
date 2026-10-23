// ───────────────────────────────────────────────────────────────────────────
//  CARA 2D DA RAVEN — Rosto Arcano Procedural em Canvas 2D
//
//  Portado fielmente de `visor/rosto.js`:
//  - Sigilo arcano na testa pulsando com aura
//  - Olhos geométricos com esclera, íris e sacadas
//  - Boca expressiva sincronizada com o ritmo fonético
//  - Cores dinâmicas correspondentes aos 21 estados
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useRef } from "react"
import { AudioRaven } from "../canais/audio"
import { documentoVisivel } from "../lib/visibilidade"

type Expressao2D = {
  cor: string
  olho: number
  sob: number
  boca: number
  abre: number
  pup: number
  aura: number
}

const EXPRESSOES_2D: Record<string, Expressao2D> = {
  Foco: { cor: "#6fe3ff", olho: 1.0, sob: -0.02, boca: 0.05, abre: 0.1, pup: 1.0, aura: 0.5 },
  Conversa: { cor: "#7fe3ff", olho: 0.95, sob: 0.08, boca: 0.25, abre: 0.22, pup: 1.05, aura: 0.65 },
  Alegria: { cor: "#ffd66b", olho: 0.72, sob: 0.18, boca: 0.9, abre: 0.3, pup: 1.1, aura: 0.85 },
  Duvida: { cor: "#b98bff", olho: 0.85, sob: 0.12, boca: -0.18, abre: 0.1, pup: 1.0, aura: 0.6 },
  Surpresa: { cor: "#ff9d5c", olho: 1.35, sob: 0.42, boca: 0.1, abre: 0.5, pup: 0.7, aura: 0.9 },
  Tristeza: { cor: "#6b8cff", olho: 0.68, sob: -0.38, boca: -0.85, abre: 0.12, pup: 1.2, aura: 0.4 },
  Frustracao: { cor: "#c07a5a", olho: 0.8, sob: -0.3, boca: -0.45, abre: 0.15, pup: 0.95, aura: 0.5 },
  Concordancia: { cor: "#7CFFB2", olho: 0.85, sob: 0.1, boca: 0.45, abre: 0.1, pup: 1.0, aura: 0.5 },
  Corvo: { cor: "#8fa3b8", olho: 0.95, sob: 0.0, boca: 0.0, abre: 0.05, pup: 0.85, aura: 0.6 },
  Coleta: { cor: "#9ad0c2", olho: 0.9, sob: 0.05, boca: -0.05, abre: 0.08, pup: 0.95, aura: 0.4 },
  Negacao: { cor: "#ff8f6b", olho: 0.75, sob: -0.15, boca: -0.55, abre: 0.15, pup: 1.0, aura: 0.5 },
  Curiosidade: { cor: "#7fd6ff", olho: 1.1, sob: 0.2, boca: 0.15, abre: 0.2, pup: 1.15, aura: 0.6 },
  Dor: { cor: "#ff5c7a", olho: 0.35, sob: -0.45, boca: -0.7, abre: 0.25, pup: 1.15, aura: 0.7 },
  Raiva: { cor: "#ff4d4d", olho: 0.82, sob: -0.55, boca: -0.5, abre: 0.2, pup: 0.8, aura: 0.9 },
  Medo: { cor: "#ff6b6b", olho: 1.42, sob: 0.5, boca: -0.25, abre: 0.28, pup: 0.6, aura: 0.8 },
  Alivio: { cor: "#8fe3c8", olho: 0.45, sob: 0.05, boca: 0.35, abre: 0.1, pup: 1.0, aura: 0.4 },
  Sussurro: { cor: "#a9b7ff", olho: 0.6, sob: 0.0, boca: -0.1, abre: 0.28, pup: 1.05, aura: 0.3 },
  Divertida: { cor: "#ffe066", olho: 0.7, sob: 0.22, boca: 0.75, abre: 0.28, pup: 1.1, aura: 0.8 },
  Contemplacao: { cor: "#8ab4ff", olho: 0.58, sob: -0.05, boca: -0.05, abre: 0.06, pup: 1.0, aura: 0.5 },
  Afeto: { cor: "#ff8fbf", olho: 0.62, sob: 0.12, boca: 0.65, abre: 0.16, pup: 1.15, aura: 0.7 },
  Intimo: { cor: "#ff6fa8", olho: 0.5, sob: 0.05, boca: 0.4, abre: 0.18, pup: 1.2, aura: 0.7 },
  Vigilia: { cor: "#5f7fa8", olho: 0.42, sob: -0.1, boca: -0.15, abre: 0.08, pup: 0.95, aura: 0.4 },
  BocaAberta: { cor: "#6fe3ff", olho: 1.0, sob: 0.05, boca: 0.1, abre: 0.85, pup: 1.0, aura: 0.55 },
}

const PADRAO_2D = EXPRESSOES_2D.Foco

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mixCor(c1: string, c2: string, t: number): string {
  const a = hexRgb(c1)
  const b = hexRgb(c2)
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`
}

function rgba(hex: string, alfa: number): string {
  const [r, g, b] = hexRgb(hex)
  return `rgba(${r},${g},${b},${alfa})`
}

export function Cara2D({ estado = "Foco" }: { estado?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rawCtx = canvas.getContext("2d")
    if (!rawCtx) return
    const context: CanvasRenderingContext2D = rawCtx

    const W = canvas.width
    const H = canvas.height

    const CX = W / 2
    const CY_ROSTO = H * 0.525
    const RX_CABECA = W * 0.26
    const RY_CABECA = H * 0.325
    const OLHO_Y = H * 0.48
    const OLHO_DX = W * 0.108
    const OLHO_RX = W * 0.062
    const OLHO_RY = H * 0.043
    const SOB_Y = H * 0.39
    const BOCA_Y = H * 0.71
    const BOCA_L = W * 0.137

    let cur = { ...PADRAO_2D }
    let corAtual = PADRAO_2D.cor

    let piscarAtivo = false
    let piscarFase = 0
    let proxPiscar = 2500 + Math.random() * 3000

    let olharX = 0
    let olharY = 0
    let olharAlvoX = 0
    let olharAlvoY = 0
    let proxOlhar = 1500

    let ultTempo = performance.now()
    let animId: number

    function desenhar(ts: number) {
      if (!documentoVisivel()) {
        animId = requestAnimationFrame(desenhar)
        return
      }
      // O `ts` do requestAnimationFrame pode ser ANTERIOR ao `performance.now()`
      // do arranque (o quadro comeca antes de o callback ser posto na fila) — um
      // `dt` negativo tornava o `k` do lerp NEGATIVO, o rosto saltava para tras e
      // um raio saia negativo (IndexSizeError). ==Nunca deixar o tempo andar para
      // tras.==
      const dt = Math.max(0, ts - ultTempo)
      ultTempo = ts

      const alvoExp = EXPRESSOES_2D[estado] || PADRAO_2D
      const k = 1 - Math.pow(0.001, Math.min(dt, 100) / 1000)

      for (const kChave of ["olho", "sob", "boca", "abre", "pup", "aura"] as const) {
        cur[kChave] = lerp(cur[kChave], alvoExp[kChave], k)
      }
      corAtual = mixCor(corAtual, alvoExp.cor, k)

      // Piscar
      if (piscarAtivo) {
        piscarFase += dt / 150
        if (piscarFase >= 1) {
          piscarAtivo = false
          piscarFase = 0
        }
      } else {
        proxPiscar -= dt
        if (proxPiscar <= 0) {
          piscarAtivo = true
          piscarFase = 0
          proxPiscar = 2200 + Math.random() * 4200
        }
      }
      const fecha = piscarAtivo ? Math.sin(piscarFase * Math.PI) : 0

      // Olhar / Saccades
      proxOlhar -= dt
      if (proxOlhar <= 0) {
        olharAlvoX = (Math.random() - 0.5) * 8
        olharAlvoY = (Math.random() - 0.5) * 5
        proxOlhar = 1200 + Math.random() * 2600
      }
      olharX = lerp(olharX, olharAlvoX, k * 0.6)
      olharY = lerp(olharY, olharAlvoY, k * 0.6)

      // Fala e oscilação oral
      const falando = ts < AudioRaven.falandoAte
      let osc = 0
      if (falando) {
        const amp = AudioRaven.obterAmplitudeInstantanea()
        osc = amp > 0.02 ? amp * 1.5 : 0.55 + 0.45 * Math.abs(Math.sin(ts * 0.011))
      }

      const pulso = 0.85 + 0.15 * Math.sin(ts * 0.0016)

      // Limpar
      context.clearRect(0, 0, W, H)

      // Aura
      const aura = context.createRadialGradient(CX, CY_ROSTO - 20, 20, CX, CY_ROSTO, W * 0.6)
      aura.addColorStop(0, rgba(corAtual, 0.2 * cur.aura * pulso))
      aura.addColorStop(0.5, rgba(corAtual, 0.07 * cur.aura * pulso))
      aura.addColorStop(1, "rgba(0,0,0,0)")
      context.fillStyle = aura
      context.fillRect(0, 0, W, H)

      // Cabeça
      const pele = context.createRadialGradient(CX - 40, CY_ROSTO - 60, 30, CX, CY_ROSTO, RY_CABECA + 40)
      pele.addColorStop(0, "#1a2130")
      pele.addColorStop(1, "#080b12")
      context.beginPath()
      context.ellipse(CX, CY_ROSTO, RX_CABECA, RY_CABECA, 0, 0, Math.PI * 2)
      context.fillStyle = pele
      context.fill()
      context.lineWidth = 1.6
      context.strokeStyle = rgba(corAtual, 0.35)
      context.stroke()

      // Sigilo
      desenharSigilo(context, CX, H * 0.31, pulso, corAtual)

      // Olhos
      desenharOlho(context, CX - OLHO_DX, OLHO_Y, fecha, 1)
      desenharOlho(context, CX + OLHO_DX, OLHO_Y, fecha, -1)

      // Sobrancelhas
      desenharSobrancelha(context, CX - OLHO_DX, SOB_Y, 1)
      desenharSobrancelha(context, CX + OLHO_DX, SOB_Y, -1)

      // Boca
      desenharBoca(context, osc)

      animId = requestAnimationFrame(desenhar)
    }

    function desenharSigilo(context: CanvasRenderingContext2D, cx: number, y: number, pulso: number, cor: string) {
      const s = 9 + 2 * pulso
      context.save()
      context.translate(cx, y)
      context.beginPath()
      context.moveTo(0, -s)
      context.lineTo(s * 0.8, 0)
      context.lineTo(0, s)
      context.lineTo(-s * 0.8, 0)
      context.closePath()
      context.strokeStyle = rgba(cor, 0.55 + 0.35 * pulso)
      context.lineWidth = 1.4
      context.stroke()
      context.beginPath()
      context.arc(0, 0, 2.2, 0, Math.PI * 2)
      context.fillStyle = rgba(cor, 0.9)
      context.fill()
      context.restore()
    }

    function desenharOlho(context: CanvasRenderingContext2D, x: number, y: number, fecha: number, lado: number) {
      const ab = Math.max(0.04, cur.olho * (1 - fecha))
      const ry = OLHO_RY * ab
      const xo = x + olharX * lado * 0.3

      context.beginPath()
      context.ellipse(x, y, OLHO_RX + 3, OLHO_RY * Math.max(ab, 0.6) + 3, 0, 0, Math.PI * 2)
      context.fillStyle = "rgba(0,0,0,0.45)"
      context.fill()

      context.beginPath()
      context.ellipse(x, y, OLHO_RX, ry, 0, 0, Math.PI * 2)
      const esc = context.createLinearGradient(x, y - ry, x, y + ry)
      esc.addColorStop(0, "#c9d6e6")
      esc.addColorStop(1, "#8a99ad")
      context.fillStyle = esc
      context.fill()

      if (ab > 0.12) {
        const ir = OLHO_RX * 0.62
        context.beginPath()
        context.arc(xo, y + olharY, ir, 0, Math.PI * 2)
        context.fillStyle = rgba(corAtual, 0.95)
        context.fill()
        context.beginPath()
        context.arc(xo, y + olharY, ir * 0.5 * cur.pup, 0, Math.PI * 2)
        context.fillStyle = "#05070d"
        context.fill()
        context.beginPath()
        context.arc(xo - ir * 0.35, y + olharY - ir * 0.35, ir * 0.22, 0, Math.PI * 2)
        context.fillStyle = "rgba(255,255,255,0.85)"
        context.fill()
      }

      context.beginPath()
      context.ellipse(x, y - ry * 0.15, OLHO_RX, ry, 0, Math.PI, Math.PI * 2)
      context.lineWidth = 2.4
      context.strokeStyle = "#0a0e16"
      context.stroke()
    }

    function desenharSobrancelha(context: CanvasRenderingContext2D, x: number, y: number, _lado: number) {
      const rot = cur.sob * 26
      const meia = 34
      context.beginPath()
      context.moveTo(x - meia, y + rot)
      context.quadraticCurveTo(x, y - 6 + rot * 0.4, x + meia, y - rot)
      context.lineWidth = 5
      context.lineCap = "round"
      context.strokeStyle = "rgba(20,26,38,0.95)"
      context.stroke()
    }

    function desenharBoca(context: CanvasRenderingContext2D, osc: number) {
      const cantoY = BOCA_Y - cur.boca * 18
      const abre = clamp(cur.abre + osc * 0.9, 0, 1.4)
      const meioAlto = cantoY - 3 - abre * 30
      const meioBaixo = cantoY + 4 + abre * 34

      context.beginPath()
      context.moveTo(CX - BOCA_L, cantoY)
      context.quadraticCurveTo(CX, meioAlto, CX + BOCA_L, cantoY)
      context.quadraticCurveTo(CX, meioBaixo, CX - BOCA_L, cantoY)
      context.closePath()

      const inter = context.createLinearGradient(CX, meioAlto, CX, meioBaixo)
      inter.addColorStop(0, "#12060c")
      inter.addColorStop(1, "#2a0f18")
      context.fillStyle = inter
      context.fill()

      context.lineWidth = 1.8
      context.strokeStyle = rgba(corAtual, 0.7)
      context.stroke()
    }

    animId = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(animId)
  }, [estado])

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={480}
      role="img"
      aria-label="Rosto 2D da Raven"
      style={{ width: "100%", height: "100%", objectFit: "contain" }}
    />
  )
}
