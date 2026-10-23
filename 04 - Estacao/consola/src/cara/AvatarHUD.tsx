// ───────────────────────────────────────────────────────────────────────────
//  AVATAR TACTICAL HUD — Sobreposição Cyber-Gótica para o Busto da Raven
//
//  Espelha a referência visual:
//  - Retículos táticos e colimações nos 4 cantos
//  - "TARGET ACQUIRED" com gráfico senoidal/frequencímetro lateral
//  - Onda de varredura biométrica sobre o busto
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useRef } from "react"
import { AudioRaven } from "../canais/audio"
import { documentoVisivel } from "../lib/visibilidade"

export function AvatarHUD() {
  const canvasWaveRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasWaveRef.current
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
      const amp = falando ? Math.max(0.2, AudioRaven.obterAmplitudeInstantanea() * 2.2) : 0.08

      // Desenha pequenas barras ou onda de áudio lateral
      ctx.lineWidth = 1.2
      ctx.strokeStyle = "rgba(95, 211, 211, 0.75)"
      ctx.beginPath()

      for (let x = 0; x < w; x += 3) {
        const freq = (x / w) * 12 + t * 0.005
        const y = h / 2 + Math.sin(freq) * (h * 0.38 * amp) * Math.sin((x / w) * Math.PI)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      animId = requestAnimationFrame(desenhar)
    }

    animId = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(animId)
  }, [])

  return (
    <div className="avatar-hud-overlay">
      {/* Colimações nos 4 cantos */}
      <div className="hud-corner top-left" />
      <div className="hud-corner top-right" />
      <div className="hud-corner bottom-left" />
      <div className="hud-corner bottom-right" />

      {/* A onda da voz — o respirar do instrumento, sem mira nem rotulo.
          ==Uma casa pode ter molduras. Nao pode ter miras.== */}
      <div className="hud-onda">
        <canvas ref={canvasWaveRef} width={80} height={28} className="onda-voz" aria-hidden="true" />
      </div>

      {/* Linha de Frequência Sutil Inferior */}
      <div className="hud-scanline-bottom" />
    </div>
  )
}
