// ───────────────────────────────────────────────────────────────────────────
//  O PALÁCIO — a memória visível (rota #/palacio).
//
//  O grafo deixa de ser um desenho: clica-se num nó, lê-se a nota, e vêem-se os
//  axónios que a ligam ao resto. A fonte é o hub, sempre em leitura passiva:
//    GET /api/grafo                → notas + axónios + mtime/bytes
//    GET /api/memoria/nota?id=…    → o texto de UMA nota (id = stem, nunca caminho)
//
//  Regra da casa: ==a consola nunca escreve no Palácio.== Aqui só se lê.
// ───────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"
import { lerContextos, lerGrafo, lerNota, lerResumo, type Contextos, type Grafo, type GrafoNo, type Nota, type Resumo } from "../canais/hub"
import { documentoVisivel } from "../lib/visibilidade"

const CENTRO = 60
const COR: Record<string, string> = {
  memoria: "#a388e6",
  contextos_diversos: "#5fd3d3",
  npcs: "#c9a227",
  agentes: "#38ef7d",
  "01 - Raven": "#8b8f9e",
}
const corDe = (pasta: string) => COR[pasta] ?? "#8b8f9e"

function idade(ts?: number): string {
  if (!ts) return "—"
  const s = Math.max(0, Math.floor(Date.now() / 1000 - ts))
  if (s < 60) return `há ${s}s`
  if (s < 3600) return `há ${Math.floor(s / 60)} min`
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`
  return `há ${Math.floor(s / 86400)} d`
}

function tamanho(b?: number): string {
  if (b == null) return "—"
  return b >= 1024 ? `${(b / 1024).toFixed(1)} KB` : `${b} B`
}

/** Posições determinísticas: a raiz ao centro e uma espiral por pastas.
 *
 *  Porque espiral e não anéis: com 56 notas em `memoria/` e 4 na raiz, os anéis
 *  deixavam um vazio no meio e amontoavam tudo à mesma volta. A espiral enche o
 *  disco, e cada pasta fica num arco contíguo (dá para ver os grupos pela cor).
 */
function posicoes(g: Grafo): Map<string, { x: number; y: number }> {
  const ordem = ["memoria", "contextos_diversos", "npcs", "agentes", "01 - Raven"]
  const pastas = [...new Set(g.nos.map((n) => n.pasta))].sort((a, b) => {
    const ia = ordem.indexOf(a)
    const ib = ordem.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b)
  })
  const fila = pastas.flatMap((pasta) =>
    g.nos
      .filter((n) => n.pasta === pasta && n.id !== g.raiz)
      .sort((a, b) => a.id.localeCompare(b.id)),
  )
  const pos = new Map<string, { x: number; y: number }>()
  pos.set(g.raiz, { x: CENTRO, y: CENTRO })
  fila.forEach((n, i) => {
    const t = i + 1
    const raio = 5.5 + 4 * Math.sqrt(t)
    const ang = t * 2.39996
    pos.set(n.id, { x: CENTRO + raio * Math.cos(ang), y: CENTRO + raio * Math.sin(ang) })
  })
  return pos
}

export default function Palacio() {
  const [grafo, setGrafo] = useState<Grafo | null>(null)
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [curador, setCurador] = useState<Contextos | null>(null)
  // O FILTRO do curador: null = mostra os mais frios; senao filtra por um dos sinais.
  const [filtroCurador, setFiltroCurador] = useState<"frios" | "grandes" | "ilhas" | null>(null)
  const [nota, setNota] = useState<Nota | null>(null)
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [busca, setBusca] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  // O NO' ACESO (P2): o id que acabou de ser escrito no Palacio — fica em ouro ~2,5 s.
  const [aceso, setAceso] = useState<string | null>(null)
  const notaRef = useRef<HTMLDivElement | null>(null)
  const selecionadoRef = useRef<string | null>(null)

  // O grafo e o resumo: uma leitura ao abrir, outra a cada 30 s, e outra sempre que
  // o plugin publicar uma escrita (o SSE do P2).
  const carregar = useCallback(async () => {
    if (!documentoVisivel()) return
    const [g, r, c] = await Promise.all([lerGrafo(), lerResumo(), lerContextos()])
    if (!g) {
      setErro("o hub não respondeu — o Palácio está ilegível por agora")
      return
    }
    setErro(null)
    setGrafo(g)
    setResumo(r)
    setCurador(c)
  }, [])

  useEffect(() => {
    void carregar()
    const t = setInterval(() => void carregar(), 30000)
    return () => clearInterval(t)
  }, [carregar])

  // Abre a raiz quando o grafo chega (o primeiro fio, como ao acordar).
  useEffect(() => {
    if (grafo && !selecionado) void abrir(grafo.raiz)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grafo])

  const abrir = useCallback(async (id: string) => {
    setSelecionado(id)
    setNota(null)
    const n = await lerNota(id)
    setNota(n)
    if (documentoVisivel()) notaRef.current?.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    selecionadoRef.current = selecionado
  }, [selecionado])

  // A MEMORIA VIVA (P2): o plugin publica cada escrita no Palacio e o hub passa-a
  // por SSE. ==O no' acende e a fronteira do dia refresca — sem recarregar a pagina.==
  useEffect(() => {
    const es = new EventSource("/eventos")
    es.onmessage = (ev) => {
      let d: { tipo?: string; id?: string; caminho?: string; movimento?: string }
      try {
        d = JSON.parse(ev.data)
      } catch {
        return
      }
      if (d.tipo !== "memoria" || !d.caminho) return
      if (d.id) {
        setAceso(d.id)
        window.setTimeout(() => setAceso((atual) => (atual === d.id ? null : atual)), 2500)
      }
      void carregar()
      if (d.id && d.id === selecionadoRef.current) void abrir(d.id)
    }
    return () => es.close()
  }, [carregar, abrir])

  const pos = useMemo(() => (grafo ? posicoes(grafo) : new Map()), [grafo])

  const vizinhos = useMemo(() => {
    const s = new Set<string>()
    if (!grafo || !selecionado) return s
    for (const a of grafo.arestas) {
      if (a.de === selecionado) s.add(a.para)
      if (a.para === selecionado) s.add(a.de)
    }
    return s
  }, [grafo, selecionado])

  const porId = useMemo(() => new Map((grafo?.nos ?? []).map((n) => [n.id, n])), [grafo])

  const filtro = busca.trim().toLowerCase()
  const casa = (n: GrafoNo) =>
    !filtro || n.id.toLowerCase().includes(filtro) || n.titulo.toLowerCase().includes(filtro)

  const totalBytes = (grafo?.nos ?? []).reduce((s, n) => s + (n.bytes ?? 0), 0)

  return (
    <div className="admin moldura-gotica palacio">
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      <header className="admin-cabecalho painel">
        <div className="admin-identidade">
          <span className="marca admin-marca">RAVEN</span>
          <span className="admin-divisor-v" aria-hidden="true" />
          <div className="admin-status-bloco">
            <div className="admin-status-topo">PALÁCIO DE MEMÓRIAS</div>
            <div className="admin-status-sub">
              <span className={"ponto " + (grafo ? "on" : "off")} />
              <span className={grafo ? "txt-esmeralda" : "txt-fraco"}>
                {grafo
                  ? `${grafo.nos.length} notas · ${grafo.arestas.length} axónios · ${tamanho(totalBytes)}`
                  : erro ?? "à espera do grafo…"}
              </span>
            </div>
          </div>
        </div>
        <div className="admin-cabecalho-acoes">
          <a className="admin-voltar" href="#/raven" title="voltar ao santuário da Raven">
            ← SANTUÁRIO
          </a>
          <a className="admin-voltar" href="#/" title="voltar à consola">
            ← CONSOLA
          </a>
        </div>
      </header>

      <main className="palacio-corpo">
        <section className="palacio-mapa card-painel">
          <div className="palacio-mapa-topo">
            <input
              className="palacio-busca"
              type="search"
              placeholder="procurar uma nota…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <span className="palacio-legenda">
              {Object.entries(COR).map(([pasta, cor]) => (
                <span key={pasta} className="palacio-legenda-item">
                  <i style={{ background: cor }} /> {pasta}
                </span>
              ))}
            </span>
          </div>

          <svg className="palacio-grafo" viewBox="0 0 120 120" role="img" aria-label="grafo do Palácio">
            {grafo?.arestas.map((a, i) => {
              const p1 = pos.get(a.de)
              const p2 = pos.get(a.para)
              if (!p1 || !p2) return null
              const ativo = selecionado != null && (a.de === selecionado || a.para === selecionado)
              return (
                <line
                  key={i}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={ativo ? "#c9a227" : "#3a3d4d"}
                  strokeWidth={ativo ? 0.35 : 0.12}
                  opacity={ativo ? 0.85 : filtro ? 0.08 : 0.3}
                />
              )
            })}

            {grafo?.nos.map((n) => {
              const p = pos.get(n.id)
              if (!p) return null
              const raiz = n.id === grafo.raiz
              const ativo = n.id === selecionado
              const viz = vizinhos.has(n.id)
              const visivel = casa(n)
              return (
                <g key={n.id} className="palacio-no" onClick={() => void abrir(n.id)}>
                  <title>{`${n.titulo} — ${n.pasta} · ${tamanho(n.bytes)} · ${idade(n.mtime)}`}</title>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={2.6}
                    fill="transparent"
                    style={{ cursor: "pointer" }}
                  />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={raiz ? 2.1 : ativo ? 1.9 : viz ? 1.5 : 1.1}
                    fill={corDe(n.pasta)}
                    opacity={visivel ? (raiz || ativo || viz ? 1 : 0.75) : 0.12}
                    stroke={ativo ? "#f2e3ab" : "none"}
                    strokeWidth={ativo ? 0.4 : 0}
                  />
                  {aceso === n.id && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={3.8}
                      fill="none"
                      stroke="#f2e3ab"
                      strokeWidth={0.35}
                      className="palacio-aceso"
                    />
                  )}
                  {(ativo || (!!filtro && visivel)) && (
                    <text
                      x={p.x + 2.2}
                      y={p.y + 0.8}
                      fontSize="2.4"
                      fill={ativo ? "#f2e3ab" : "#9a9dab"}
                      className="palacio-rotulo"
                    >
                      {n.id}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>

          <div className="palacio-tempo">
            <div className="palacio-tempo-topo">
              <span>
                <b>{resumo?.fresco.total ?? "—"}</b> frescas (24h)
              </span>
              <span>
                <b>{resumo?.fronteira.total ?? "—"}</b> hoje
              </span>
              <span>
                <b>{tamanho(resumo?.total.bytes)}</b> no Palácio
              </span>
            </div>

            <div className="palacio-frescas">
              <span className="txt-fraco">fronteira de hoje:</span>
              {(resumo?.fronteira.notas ?? []).map((n) => (
                <button key={n.id} type="button" onClick={() => void abrir(n.id)} title={n.titulo}>
                  {n.id} <em>{idade(n.mtime)}</em>
                </button>
              ))}
              {resumo && resumo.fronteira.total === 0 && (
                <span className="txt-fraco">nada escrito hoje</span>
              )}
            </div>

            <div className="palacio-frescas">
              <span className="txt-fraco">mais pesadas:</span>
              {(resumo?.peso ?? []).map((n) => (
                <button key={n.id} type="button" onClick={() => void abrir(n.id)} title={n.titulo}>
                  {n.id} <em>{tamanho(n.bytes)}</em>
                </button>
              ))}
            </div>

            {curador?.disponivel && (
              <div className="palacio-curador">
                <div className="palacio-curador-topo">
                  <span className="txt-fraco">curador:</span>
                  <button
                    type="button"
                    className={"palacio-chip-filtro" + (filtroCurador === "frios" ? " ativo" : "")}
                    onClick={() => setFiltroCurador((f) => (f === "frios" ? null : "frios"))}
                    title="sem mudança há mais de 30 dias"
                  >
                    frios <b>{curador.contagens.frios}</b>
                  </button>
                  <button
                    type="button"
                    className={"palacio-chip-filtro" + (filtroCurador === "grandes" ? " ativo" : "")}
                    onClick={() => setFiltroCurador((f) => (f === "grandes" ? null : "grandes"))}
                    title="acima de 20 KB — o orçamento do digest por módulo"
                  >
                    grandes <b>{curador.contagens.grandes}</b>
                  </button>
                  <button
                    type="button"
                    className={"palacio-chip-filtro" + (filtroCurador === "ilhas" ? " ativo" : "")}
                    onClick={() => setFiltroCurador((f) => (f === "ilhas" ? null : "ilhas"))}
                    title="sem axónios — nunca serão evocados por associação"
                  >
                    ilhas <b>{curador.contagens.ilhas}</b>
                  </button>
                  <span className="txt-fraco">
                    {curador.contagens.notas} notas · {tamanho(curador.contagens.bytes)}
                  </span>
                </div>
                <div className="palacio-curador-lista">
                  {curador.itens
                    .filter((i) =>
                      filtroCurador === "frios"
                        ? i.frio
                        : filtroCurador === "grandes"
                          ? i.grande
                          : filtroCurador === "ilhas"
                            ? i.ilha
                            : true,
                    )
                    .slice(0, 8)
                    .map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        onClick={() => void abrir(i.id)}
                        title={`${i.caminho} · ${i.links} axónios · ${i.fonte_data}`}
                      >
                        {i.id} <em>{tamanho(i.bytes)}</em>
                        <em>{i.links} ax.</em>
                      </button>
                    ))}
                </div>
                <div className="palacio-curador-nota txt-fraco">
                  só leitura — a curadoria é do Criador
                </div>
              </div>
            )}

            {resumo?.evolucao.disponivel && (
              <div className="palacio-evolucao" title="telemetria de mérito — só leitura (DEZENO)">
                <span>
                  insight <b>{resumo.evolucao.insight_level}</b>
                </span>
                <span>
                  afinidade <b>{resumo.evolucao.affinity_points}</b>
                </span>
                <span>
                  turnos <b>{resumo.evolucao.total_llm_turns}</b>
                </span>
                <span>
                  pesquisas <b>{resumo.evolucao.total_researches_completed}</b>
                </span>
                <span>
                  auto-curas <b>{resumo.evolucao.total_self_healings}</b>
                </span>
                <span>
                  marcos <b>{resumo.evolucao.milestones}</b>
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="palacio-nota card-painel" ref={notaRef}>
          {!nota && <p className="txt-fraco">a abrir a nota…</p>}
          {nota && !nota.disponivel && (
            <p className="txt-fraco">não foi possível ler esta nota ({nota.erro ?? "sem motivo"}).</p>
          )}
          {nota?.disponivel && (
            <>
              <div className="palacio-nota-topo">
                <h2>{nota.titulo}</h2>
                <div className="palacio-nota-meta">
                  <span className="mono">{nota.caminho}</span>
                  <span>{nota.pasta}</span>
                  <span>{tamanho(nota.bytes)}</span>
                  <span>{idade(nota.mtime)}</span>
                </div>
                <div className="palacio-axonios">
                  {[...vizinhos].sort().map((id) => (
                    <button key={id} type="button" onClick={() => void abrir(id)} title={porId.get(id)?.titulo}>
                      {id}
                    </button>
                  ))}
                  {vizinhos.size === 0 && <span className="txt-fraco">sem axónios</span>}
                </div>
              </div>
              <div className="palacio-texto">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                  {nota.texto ?? ""}
                </ReactMarkdown>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
