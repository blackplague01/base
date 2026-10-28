// ───────────────────────────────────────────────────────────────────────────
//  WIDGETS BIOCOGNITIVOS — Tríade de Diagnóstico Visual (Cyber-Gótico)
//
//  Espelha a referência do design:
//  1. Osciloscópio Duplo (Ondas senoidais de modulação vocal e harmonia do Vazio)
//  2. Radar / Biometria Tetragonal (Vetores do Jogo ou da Evolução da Estação)
//  3. Grafo Neural & Indicador Circular de Convergência (Percentual cognitivo)
// ───────────────────────────────────────────────────────────────────────────

import { memo, useEffect, useRef, useState } from "react"
import { AudioRaven } from "../canais/audio"
import { lerGrafo, type Grafo, type GrafoNo, type ResumoEvolucaoEstacao } from "../canais/hub"
import { usarLoja, type Medida, type Pulso } from "../estado/loja"
import { documentoVisivel } from "../lib/visibilidade"

export const WidgetsBiocognitivos = memo(function WidgetsBiocognitivos() {
  const pulso = usarLoja((s) => s.pulso)
  const evolucao = usarLoja((s) => s.evolucaoEstacao)
  const medida = usarLoja((s) => s.medida)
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

          {/* 2. Radar Biométrico (Jogo ou Estação) */}
          <WidgetRadar pulso={pulso} evolucao={evolucao} medida={medida} />

          {/* 3. Constelação Neural & Gauge Circular */}
          <WidgetConstelacao />
        </div>
      )}
    </div>
  )
})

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

function WidgetRadar({
  pulso,
  evolucao,
  medida,
}: {
  pulso: Pulso
  evolucao: ResumoEvolucaoEstacao | null
  medida: Medida
}) {
  // 1. Se o JOGO estiver vivo (< 120s), mostra os 4 vetores psíquicos do motor Godot.
  // 2. Se o jogo estiver em pousio, mas a ESTAÇÃO tiver evolução viva (`/api/evolucao`),
  //    mostra os 4 vetores reais da Estação (Lucidez, Afinidade, Marcos, Confiança).
  const temJogo = Boolean(pulso?.disponivel)
  const idadeS = typeof pulso?.idade_s === "number" ? pulso.idade_s : undefined
  const jogoVivo = temJogo && (idadeS === undefined || idadeS < 120)
  const nz = (v: unknown, escala = 100): number | null =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v / escala)) : null

  const valoresJogo = jogoVivo
    ? [nz(pulso?.sanidade), nz(pulso?.desejo), nz(pulso?.lucidez, 10), nz(pulso?.afinidade)]
    : [null, null, null, null]
  const jogoCompleto = valoresJogo.every((v) => v !== null)

  const estacaoViva = Boolean(evolucao?.disponivel)
  const valoresEstacao = estacaoViva
    ? [
        nz(evolucao!.lucidez, 10),
        nz(evolucao!.afinidade, 100),
        nz(Math.min(100, evolucao!.marcos * 8), 100),
        nz(Math.max(25, medida?.confianca ?? 50), 100),
      ]
    : [null, null, null, null]
  const estacaoCompleta = valoresEstacao.every((v) => v !== null)

  const valores = jogoCompleto ? valoresJogo : estacaoCompleta ? valoresEstacao : [null, null, null, null]
  const rotulos = jogoCompleto ? ["SAN", "DES", "LUC", "AFI"] : ["LUC", "AFI", "MRC", "CNF"]
  const completo = jogoCompleto || estacaoCompleta
  const fonteRadar = jogoCompleto ? "jogo" : estacaoCompleta ? "estação" : ""
  const n = valores.length

  const raioMax = 26
  const cx = 50
  const cy = 43

  const pontos = valores
    .map((v, i) => {
      const angulo = (i * 2 * Math.PI) / n - Math.PI / 2
      const r = raioMax * Math.max(0.08, Math.min(1.0, v ?? 0))
      const x = cx + r * Math.cos(angulo)
      const y = cy + r * Math.sin(angulo)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  return (
    <div
      className="card-widget widget-radar"
      title={
        jogoCompleto
          ? "Radar Biométrico (Jogo): Sanidade, Desejo, Lucidez e Afinidade."
          : estacaoCompleta
            ? `Radar Biométrico (Estação): Lucidez Nv.${evolucao!.lucidez} · Afinidade ${evolucao!.afinidade}/100 · ${evolucao!.marcos} Marcos · Confiança ${medida.confianca}%.`
            : "Radar Biométrico: à espera do hub."
      }
    >
      <div className="widget-colchetes top-left" />
      <div className="widget-colchetes bottom-right" />
      <div className="widget-header-rotulo">
        <span className="widget-codigo">V-02</span>
        <span className="widget-titulo">
          RADAR BIOMÉTRICO {fonteRadar ? `· ${fonteRadar.toUpperCase()}` : ""}
        </span>
      </div>
      <svg viewBox="0 0 100 84" className="radar-svg">
        {/* Círculos concêntricos de grade */}
        <circle cx={cx} cy={cy} r={raioMax * 0.33} fill="none" stroke="rgba(163, 136, 230, 0.15)" strokeWidth="0.8" />
        <circle cx={cx} cy={cy} r={raioMax * 0.66} fill="none" stroke="rgba(163, 136, 230, 0.15)" strokeWidth="0.8" />
        <circle cx={cx} cy={cy} r={raioMax} fill="none" stroke="rgba(163, 136, 230, 0.25)" strokeWidth="1" />

        {/* Eixos radiais e etiquetas dos 4 vetores */}
        {valores.map((_, i) => {
          const ang = (i * 2 * Math.PI) / n - Math.PI / 2
          const lx = cx + (raioMax + 8) * Math.cos(ang)
          const ly = cy + (raioMax + 7) * Math.sin(ang) + 1.8
          return (
            <g key={i}>
              <line
                x1={cx}
                y1={cy}
                x2={cx + raioMax * Math.cos(ang)}
                y2={cy + raioMax * Math.sin(ang)}
                stroke="rgba(163, 136, 230, 0.18)"
                strokeWidth="0.8"
              />
              {completo ? (
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize="4.6"
                  fill="rgba(201, 162, 39, 0.78)"
                  style={{ fontWeight: 600, letterSpacing: "0.4px" }}
                >
                  {rotulos[i]}
                </text>
              ) : null}
            </g>
          )
        })}

        {completo ? (
          <polygon
            points={pontos}
            fill={jogoCompleto ? "rgba(163, 136, 230, 0.22)" : "rgba(201, 162, 39, 0.20)"}
            stroke={jogoCompleto ? "#a388e6" : "#c9a227"}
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
            {temJogo ? "frio" : "sem sinal"}
          </text>
        )}
      </svg>
      <div className="widget-tooltip">
        <b>Radar Biométrico ({fonteRadar || "offline"})</b>
        <p>
          {estacaoCompleta && !jogoCompleto
            ? `Lucidez Nv.${evolucao!.lucidez} · Afinidade ${evolucao!.afinidade}/100 · ${evolucao!.marcos} marcos · ${evolucao!.turnos} turnos.`
            : "Vetores psíquicos reais da Raven medidos na Estação e no motor."}
        </p>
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
  const abaAtiva = usarLoja((s) => s.abaAtiva)
  const fiosPorAba = usarLoja((s) => s.fiosPorAba)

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

  // ACENDE os nós evocados nas últimas falas da conversa à vista (ou locais).
  useEffect(() => {
    const daAba = abaAtiva ? fiosPorAba[abaAtiva] : undefined
    const origem = daAba && daAba.length > 0 ? daAba : falas
    const texto = normalizar(origem.slice(-10).map((f) => f.texto).join(" "))
    const acesos = new Set<string>()
    for (const [tok, ids] of chavesRef.current) {
      if (texto.includes(tok)) for (const id of ids) acesos.add(id)
    }
    acesosRef.current = acesos
  }, [falas, abaAtiva, fiosPorAba, nNos])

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
