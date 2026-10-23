// ───────────────────────────────────────────────────────────────────────────
//  WAVEFORM HEADER — Visualizador de Áudio Senoidal em Tempo Real
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useRef } from "react"
import { AudioRaven } from "../canais/audio"
import { documentoVisivel } from "../lib/visibilidade"

export function WaveformHeader() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId: number
    const w = canvas.width
    const h = canvas.height

    function desenhar(t: number) {
      if (!ctx) return
      if (!documentoVisivel()) {
        animId = requestAnimationFrame(desenhar)
        return
      }
      ctx.clearRect(0, 0, w, h)

      const falando = performance.now() < AudioRaven.falandoAte
      const amp = falando ? Math.max(0.25, AudioRaven.obterAmplitudeInstantanea() * 3.0) : 0.08

      const barras = 24
      const larguraBarra = 2.5
      const espaco = (w - barras * larguraBarra) / (barras - 1)

      for (let i = 0; i < barras; i++) {
        const x = i * (larguraBarra + espaco)
        const rel = Math.sin((i / barras) * Math.PI)
        const osc = Math.sin(t * 0.008 + i * 0.45) * 0.5 + 0.5
        const alt = Math.max(3, h * 0.85 * amp * rel * osc)
        const y = (h - alt) / 2

        const grad = ctx.createLinearGradient(0, y, 0, y + alt)
        grad.addColorStop(0, "#e688b8")
        grad.addColorStop(0.5, "#a388e6")
        grad.addColorStop(1, "#5fd3d3")

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.roundRect(x, y, larguraBarra, alt, 1.2)
        ctx.fill()
      }

      animId = requestAnimationFrame(desenhar)
    }

    animId = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(animId)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={80}
      height={20}
      className="waveform-header-canvas"
      aria-hidden="true"
    />
  )
}
