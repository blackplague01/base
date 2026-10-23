// ───────────────────────────────────────────────────────────────────────────
//  WIDGETS BIOCOGNITIVOS — Tríade de Diagnóstico Visual (Cyber-Gótico)
//
//  Espelha a referência do design:
//  1. Osciloscópio Duplo (Ondas senoidais de modulação vocal e harmonia do Vazio)
//  2. Radar / Biometria Pentagonal (Análise de Sanidade, Desejo, Lucidez, Afinidade, Postura)
//  3. Grafo Neural & Indicador Circular de Convergência (Percentual cognitivo)
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react"
import { AudioRaven } from "../canais/audio"
import { lerGrafo, type Grafo, type GrafoNo } from "../canais/hub"
import { usarLoja } from "../estado/loja"
import { documentoVisivel } from "../lib/visibilidade"

export function WidgetsBiocognitivos() {
  const pulso = usarLoja((s) => s.pulso)
  const visivel = usarLoja((s) => s.telemetriaVisivel)
  const definirVisivel = usarLoja((s) => s.definirTelemetriaVisivel)

  return (
    <div className={"widgets-biocognitivos-container " + (visivel ? "aberto" : "fechado")}>
      {/* Barra de controle tática de colapso */}
      <div className="barra-controle-telemetria">
        <span className="telemetria-titulo">
          <span className="ponto-status-telemetria" />
          TELEMETRIA BIOCOGNITIVA
        </span>
        <button
          type="button"
          className="btn-toggle-telemetria"
          onClick={() => definirVisivel(!visivel)}
          title={visivel ? "Ocultar painel de gráficos inferiores" : "Exibir painel de gráficos inferiores"}
        >
          {visivel ? "▾ OCULTAR GRÁFICOS" : "▴ EXIBIR GRÁFICOS"}
        </button>
      </div>

      {visivel && (
        <div className="widgets-biocognitivos-grade">
          {/* 1. Osciloscópio Duplo */}
          <WidgetOsciloscopio />

          {/* 2. Radar Pentagonal Biométrico */}
          <WidgetRadar pulso={pulso} />

          {/* 3. Constelação Neural & Gauge Circular */}
          <WidgetConstelacao />
        </div>
      )}
    </div>
  )
}

function WidgetOsciloscopio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId: number
    const w = canvas.width
    const h = canvas.height
    const meio1 = h * 0.28
    const meio2 = h * 0.72

    function desenhar(t: number) {
      if (!ctx) return
      if (!documentoVisivel()) {
        animId = requestAnimationFrame(desenhar)
        return
      }
      ctx.clearRect(0, 0, w, h)

      const amp = Math.max(0.08, AudioRaven.obterAmplitudeInstantanea() * 2.5)

      // Grade sutil de fundo
      ctx.lineWidth = 0.5
      ctx.strokeStyle = "rgba(163, 136, 230, 0.12)"
      ctx.beginPath()
      ctx.moveTo(0, meio1); ctx.lineTo(w, meio1)
      ctx.moveTo(0, meio2); ctx.lineTo(w, meio2)
      for (let x = 0; x < w; x += 20) {
        ctx.moveTo(x, 0); ctx.lineTo(x, h)
      }
      ctx.stroke()

      // Onda Superior (Ametista)
      ctx.lineWidth = 1.4
      ctx.strokeStyle = "rgba(163, 136, 230, 0.85)"
      ctx.beginPath()
      for (let x = 0; x < w; x += 2) {
        const freq = (x / w) * 8 + t * 0.004
        const y = meio1 + Math.sin(freq) * (14 * amp) * Math.cos((x / w) * Math.PI)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      // Onda Inferior (Ciano Neon)
      ctx.lineWidth = 1.4
      ctx.strokeStyle = "rgba(95, 211, 211, 0.85)"
      ctx.beginPath()
      for (let x = 0; x < w; x += 2) {
        const freq = (x / w) * 11 - t * 0.005
        const y = meio2 + Math.cos(freq) * (12 * amp) * Math.sin((x / w) * Math.PI)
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
    <div
      className="card-widget widget-scope"
      title="Osciloscópio Neural: Frequências instantâneas de áudio e modulação sináptica da fala da Raven e do ambiente."
    >
      <div className="widget-colchetes top-left" />
      <div className="widget-colchetes bottom-right" />
      <div className="widget-header-rotulo">
        <span className="widget-codigo">F-01</span>
        <span className="widget-titulo">OSCILOSCÓPIO NEURAL</span>
      </div>
      <canvas ref={canvasRef} width={210} height={70} aria-hidden="true" />
      <div className="widget-tooltip">
        <b>Osciloscópio Neural</b>
        <p>Monitora a amplitude espectral vocal e a ressonância harmônica em tempo real.</p>
      </div>
    </div>
  )
}

function WidgetRadar({ pulso }: { pulso: any }) {
  // SÓ o que o MOTOR publica — e só enquanto for VIVO. ==Um número velho mostrado
  // como vivo é a mentira.== Sem jogo, «sem sinal»; com dado frio, «frio» (a forma
  // não se desenha). A `postura` saiu: o motor publica-a como TEXTO, nunca número.
  const temDados = Boolean(pulso?.disponivel)
  const idadeS = typeof pulso?.idade_s === "number" ? pulso.idade_s : undefined
  const vivo = temDados && (idadeS === undefined || idadeS < 120)
  const nz = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : null

  const valores = vivo
    ? [nz(pulso?.sanidade), nz(pulso?.desejo), nz(pulso?.lucidez), nz(pulso?.afinidade)]
    : [null, null, null, null]
  const completo = valores.every((v) => v !== null)
  const n = valores.length

  const raioMax = 28
  const cx = 50
  const cy = 42

  // Coordenadas dos vértices (só usadas quando há medida completa)
  const pontos = valores
    .map((v, i) => {
      const angulo = (i * 2 * Math.PI) / n - Math.PI / 2
      const r = raioMax * Math.max(0.04, Math.min(1.0, v ?? 0))
      const x = cx + r * Math.cos(angulo)
      const y = cy + r * Math.sin(angulo)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  return (
    <div
      className="card-widget widget-radar"
      title="Radar Biométrico: os vetores psíquicos que o MOTOR publica (Sanidade, Desejo, Lucidez, Afinidade). Sem jogo, fica vazio."
    >
      <div className="widget-colchetes top-left" />
      <div className="widget-colchetes bottom-right" />
      <div className="widget-header-rotulo">
        <span className="widget-codigo">V-02</span>
        <span className="widget-titulo">RADAR BIOMÉTRICO</span>
      </div>
      <svg viewBox="0 0 100 84" className="radar-svg">
        {/* Círculos concêntricos de grade */}
        <circle cx={cx} cy={cy} r={raioMax * 0.33} fill="none" stroke="rgba(163, 136, 230, 0.15)" strokeWidth="0.8" />
        <circle cx={cx} cy={cy} r={raioMax * 0.66} fill="none" stroke="rgba(163, 136, 230, 0.15)" strokeWidth="0.8" />
        <circle cx={cx} cy={cy} r={raioMax} fill="none" stroke="rgba(163, 136, 230, 0.25)" strokeWidth="1" />

        {/* Eixos radiais — os 4 vetores reais */}
        {valores.map((_, i) => {
          const ang = (i * 2 * Math.PI) / n - Math.PI / 2
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={cx + raioMax * Math.cos(ang)}
              y2={cy + raioMax * Math.sin(ang)}
              stroke="rgba(163, 136, 230, 0.18)"
              strokeWidth="0.8"
            />
          )
        })}

        {/* O polígono SÓ com medida real e completa. Sem ela, diz-se. */}
        {completo ? (
          <polygon
            points={pontos}
            fill="rgba(163, 136, 230, 0.22)"
            stroke="#a388e6"
            strokeWidth="1.5"
          />
        ) : (
          <text
            x={cx}
            y={cy + 2}
            textAnchor="middle"
            fontSize="6"
            fill="rgba(163, 136, 230, 0.6)"
            style={{ letterSpacing: "0.5px" }}
          >
            {temDados ? "frio" : "sem sinal"}
          </text>
        )}
      </svg>
      <div className="widget-tooltip">
        <b>Radar Biométrico</b>
        <p>Os vetores psíquicos que o motor publica — Sanidade, Desejo, Lucidez e Afinidade. Sem jogo, o radar fica vazio.</p>
      </div>
    </div>
  )
}

// Palavras que não acendem sozinhas (genéricas demais).
const STOP = new Set([
  "raven", "nota", "notas", "de", "da", "do", "dos", "das", "o", "a", "os", "as",
  "e", "em", "no", "na", "um", "uma", "para", "com", "por", "que", "ao",
])

function normalizar(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

function tokensDe(no: GrafoNo): string[] {
  return [
    ...new Set(
      normalizar(`${no.id} ${no.titulo}`)
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 4 && !STOP.has(t)),
    ),
  ]
}

function anguloDe(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return ((h % 360) * Math.PI) / 180
}

function WidgetConstelacao() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const grafoRef = useRef<Grafo | null>(null)
  const chavesRef = useRef<Map<string, string[]>>(new Map())
  const acesosRef = useRef<Set<string>>(new Set())
  const [nNos, setNNos] = useState(0)
  const falas = usarLoja((s) => s.falas)

  // Le o PALACIO (o grafo real). Re-le de vez em quando — porque eu escrevo nele.
  useEffect(() => {
    let vivo = true
    const carregar = async () => {
      if (!documentoVisivel()) return
      const g = await lerGrafo()
      if (vivo && g) {
        grafoRef.current = g
        const mapa = new Map<string, string[]>()
        for (const no of g.nos) {
          for (const tok of tokensDe(no)) {
            const lista = mapa.get(tok) ?? []
            lista.push(no.id)
            mapa.set(tok, lista)
          }
        }
        chavesRef.current = mapa
        setNNos(g.nos.length)
      }
    }
    carregar()
    const t = setInterval(carregar, 30000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [])

  // ACENDE os nós evocados nas últimas falas. É o "aceso a respirar".
  useEffect(() => {
    const texto = normalizar(falas.slice(-10).map((f) => f.texto).join(" "))
    const acesos = new Set<string>()
    for (const [tok, ids] of chavesRef.current) {
      if (texto.includes(tok)) for (const id of ids) acesos.add(id)
    }
    acesosRef.current = acesos
  }, [falas, nNos])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId: number
    const w = canvas.width
    const h = canvas.height
    const cx = w / 2
    const cy = h / 2
    const raio1 = 19
    const raio2 = 30

    function desenhar(t: number) {
      if (!ctx) return
      if (!documentoVisivel()) {
        animId = requestAnimationFrame(desenhar)
        return
      }
      ctx.clearRect(0, 0, w, h)
      const g = grafoRef.current
      if (!g) {
        animId = requestAnimationFrame(desenhar)
        return
      }
      const acesos = acesosRef.current
      const porId = new Map(g.nos.map((n) => [n.id, n]))

      // Primeira órbita: os vizinhos da raiz
      const ids = new Set<string>()
      for (const a of g.arestas) {
        if (a.de === g.raiz) ids.add(a.para)
        if (a.para === g.raiz) ids.add(a.de)
      }
      const vizinhos = [...ids].map((id) => porId.get(id)).filter((n): n is GrafoNo => !!n)
      const n = Math.max(1, vizinhos.length)

      vizinhos.forEach((viz, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2
        const x = cx + raio1 * Math.cos(ang)
        const y = cy + raio1 * Math.sin(ang)
        const acesso = acesos.has(viz.id)
        ctx.lineWidth = acesso ? 1.4 : 0.7
        ctx.strokeStyle = acesso ? "rgba(201, 162, 39, 0.55)" : "rgba(163, 136, 230, 0.25)"
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(x, y)
        ctx.stroke()
        ctx.fillStyle = acesso ? "#c9a227" : "rgba(163, 136, 230, 0.55)"
        ctx.beginPath()
        ctx.arc(x, y, acesso ? 2.4 : 1.6, 0, Math.PI * 2)
        ctx.fill()
      })

      // Nós evocados FORA da primeira órbita — a segunda órbita, acesa
      const fora = [...acesos].filter((id) => !ids.has(id) && id !== g.raiz).slice(0, 14)
      for (const id of fora) {
        const ang = anguloDe(id)
        const x = cx + raio2 * Math.cos(ang)
        const y = cy + raio2 * Math.sin(ang)
        ctx.lineWidth = 0.9
        ctx.strokeStyle = "rgba(201, 162, 39, 0.30)"
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(x, y)
        ctx.stroke()
        ctx.fillStyle = "#e8c65a"
        ctx.beginPath()
        ctx.arc(x, y, 2, 0, Math.PI * 2)
        ctx.fill()
      }

      // A RAIZ — a Primeira Página, sempre acesa
      const pulso = 2.6 + 0.7 * Math.sin(t * 0.002)
      ctx.strokeStyle = "rgba(201, 162, 39, 0.45)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, pulso + 3, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = "#c9a227"
      ctx.beginPath()
      ctx.arc(cx, cy, pulso, 0, Math.PI * 2)
      ctx.fill()

      animId = requestAnimationFrame(desenhar)
    }

    animId = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(animId)
  }, [])

  return (
    <div
      className="card-widget widget-neural"
      title="Grafo Aceso: lê o Palácio e acende os nós evocados na conversa."
    >
      <div className="widget-colchetes top-left" />
      <div className="widget-colchetes bottom-right" />
      <div className="widget-header-rotulo">
        <span className="widget-codigo">S-03</span>
        <span className="widget-titulo">GRAFO ACESO</span>
      </div>
      <div className="neural-container">
        <canvas
          ref={canvasRef}
          width={74}
          height={68}
          className="constelacao-canvas"
          aria-hidden="true"
        />
        <div
          className="gauge-circulo-container"
          style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
        >
          <span className="gauge-texto">{nNos > 0 ? nNos : "—"}</span>
          <span style={{ fontSize: 8, color: "var(--fraco)", letterSpacing: 1 }}>NÓS</span>
        </div>
      </div>
      <div className="widget-tooltip">
        <b>Grafo Aceso</b>
        <p>Lê o Palácio: a Primeira Página no centro, e os nós que a conversa acende.</p>
      </div>
    </div>
  )
}
