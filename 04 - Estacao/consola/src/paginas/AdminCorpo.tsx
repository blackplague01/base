// ───────────────────────────────────────────────────────────────────────────
//  A ADMINISTRAÇÃO DO CORPO — a gamificação cinestésica à vista
//
//  O HUD mostra as insígnias no menu de gestos; o Studio edita; este painel é o
//  lugar de LEITURA administrativa: inventário, usos, maestria e último uso.
//  ==O hub é o dono dos números== (manifesto em disco); aqui não se escreve
//  nada — a edição vive no Pose Studio, e a decisão de evocar é da Raven.
//
//  O JOGO (2026-10-26): a tabela deixou de ser um recenseamento e passou a ter
//  um alvo. Cada gesto mostra ==quanto falta para o próximo grau==, e o painel
//  responde às três perguntas que a maestria sozinha não responde: *que
//  repertório já tenho?*, *o que está a ser esquecido?* e *que insígnias já
//  conquistei?* — tudo derivado do manifesto, sem um segundo dono.
// ───────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react"

import { documentoVisivel } from "../lib/visibilidade"

type EntradaCorpo = {
  url?: string
  duracao?: number
  hold?: number
  intencao?: string
  gatilhos?: string
  usos?: number
  maestria?: number
  ultimo_uso?: string | null
}

const ICONES = ["", "🌱", "⚡", "🔥", "👑"]
const NIVEIS = ["", "hesitante", "praticado", "hábito", "assinatura"]

/** Os usos que abrem cada grau (1→2, 2→3, 3→4). O último teto é a assinatura. */
const LIMIARES = [4, 15, 35] as const
const ESQUECIDO_DIAS = 14

function nivel(maestria?: number): number {
  const n = Math.trunc(Number(maestria) || 1)
  return Math.min(4, Math.max(1, n))
}

function usosValidos(usos?: number): number {
  const n = Math.trunc(Number(usos) || 0)
  return n > 0 ? n : 0
}

/** `2026-10-24T18:56:36` → `24/10 18:56`; inválido → `nunca`. */
function quando(iso?: string | null): string {
  if (!iso) return "nunca"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function dataValida(iso?: string | null): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

/** O gesto foi evocado hoje? (o dia do Criador, não o dia UTC) */
function mesmoDia(iso?: string | null): boolean {
  const d = dataValida(iso)
  if (!d) return false
  const agora = new Date()
  return (
    d.getFullYear() === agora.getFullYear() &&
    d.getMonth() === agora.getMonth() &&
    d.getDate() === agora.getDate()
  )
}

function diasDesde(iso?: string | null): number {
  const d = dataValida(iso)
  if (!d) return Number.POSITIVE_INFINITY
  return Math.floor((Date.now() - d.getTime()) / 86_400_000)
}

/** O próximo limiar de usos — `null` quando o gesto já é assinatura. */
function proximoLimiar(usos: number): number | null {
  for (const limiar of LIMIARES) if (usos < limiar) return limiar
  return null
}

function Barra({ pct }: { pct: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 58,
        height: 5,
        background: "rgba(255,255,255,0.12)",
        borderRadius: 99,
        verticalAlign: "middle",
        marginRight: 7,
      }}
    >
      <span
        style={{
          display: "block",
          width: `${Math.max(0, Math.min(100, pct))}%`,
          height: "100%",
          background: "linear-gradient(90deg, #4d5c34, #c9a227)",
          borderRadius: 99,
        }}
      />
    </span>
  )
}

type Insignia = {
  id: string
  icone: string
  nome: string
  regra: string
  feito: boolean
  conta: string
}

export function AdminCorpo() {
  const [manifesto, setManifesto] = useState<Record<string, EntradaCorpo> | null>(null)
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(true)

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCarregando(true)
      setErro("")
    }
    try {
      const r = await fetch("/api/gesto/listar", { cache: "no-store" })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const dados = (await r.json()) as { catalogo?: Record<string, EntradaCorpo> }
      const catalogo = dados?.catalogo
      setManifesto(catalogo && typeof catalogo === "object" ? catalogo : {})
      setErro("")
    } catch {
      // ==Numa releitura silenciosa um soluço do hub não apaga o que já se viu.==
      if (!silencioso) {
        setErro("o hub não respondeu — a gamificação vive no manifesto em disco.")
        setManifesto(null)
      }
    } finally {
      if (!silencioso) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregar()
    // ==A TELEMETRIA NÃO É UMA FOTOGRAFIA (2026-10-25).== O painel lia o
    // manifesto UMA vez ao montar: um gesto executado noutra aba nunca aparecia
    // («não atualizou o admin»). Agora relê a cada 5 s, só com a página visível,
    // e sem piscar o «a carregar» nem apagar a tabela por um soluço.
    const timer = window.setInterval(() => {
      if (documentoVisivel()) void carregar(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [carregar])

  const entradas = Object.entries(manifesto ?? {}).map(([nome, info]) => ({
    nome,
    maestria: nivel(info?.maestria),
    usos: usosValidos(info?.usos),
    ultimo_uso: info?.ultimo_uso ?? null,
    intencao: String(info?.intencao ?? "").trim(),
    gatilhos: String(info?.gatilhos ?? "").trim(),
  }))
  entradas.sort(
    (a, b) => b.maestria - a.maestria || b.usos - a.usos || a.nome.localeCompare(b.nome),
  )

  const total = entradas.length
  const totalUsos = entradas.reduce((s, e) => s + e.usos, 0)
  const evocados = entradas.filter((e) => e.usos > 0).length
  const assinaturas = entradas.filter((e) => e.maestria === 4)
  const habitos = entradas.filter((e) => e.maestria === 3)
  const hoje = entradas.filter((e) => mesmoDia(e.ultimo_uso))
  const esquecidos = entradas.filter(
    (e) => e.usos > 0 && diasDesde(e.ultimo_uso) >= ESQUECIDO_DIAS,
  )
  const nunca = entradas.filter((e) => e.usos === 0).length
  const repertorio = total > 0 ? Math.round((evocados / total) * 100) : 0
  const proximo = entradas
    .filter((e) => e.usos < LIMIARES[LIMIARES.length - 1])
    .sort((a, b) => b.usos - a.usos)[0]
  const dancaTotal =
    (entradas.find((e) => e.nome === "festa")?.usos ?? 0) +
    (entradas.find((e) => e.nome === "muita_duvida")?.usos ?? 0)

  const insignias: Insignia[] = [
    {
      id: "primeiro",
      icone: "✦",
      nome: "primeiro movimento",
      regra: "uma execução real do corpo",
      feito: totalUsos >= 1,
      conta: `${Math.min(totalUsos, 1)}/1`,
    },
    {
      id: "metade",
      icone: "◐",
      nome: "meio repertório",
      regra: "metade dos gestos já evocada",
      feito: total > 0 && evocados / total >= 0.5,
      conta: `${Math.min(evocados, Math.ceil(total / 2))}/${Math.ceil(total / 2)}`,
    },
    {
      id: "repertorio",
      icone: "❖",
      nome: "repertório inteiro",
      regra: "todos os gestos evocados ao menos uma vez",
      feito: total > 0 && evocados === total,
      conta: `${evocados}/${total}`,
    },
    {
      id: "assinatura",
      icone: "♛",
      nome: "primeira assinatura",
      regra: "um gesto em 👑 (35 usos)",
      feito: assinaturas.length >= 1,
      conta: `${Math.min(assinaturas.length, 1)}/1`,
    },
    {
      id: "tres",
      icone: "♜",
      nome: "três assinaturas",
      regra: "três gestos em 👑",
      feito: assinaturas.length >= 3,
      conta: `${Math.min(assinaturas.length, 3)}/3`,
    },
    {
      id: "danca",
      icone: "♬",
      nome: "o corpo dança",
      regra: "festa ou muita_duvida com 5 usos",
      feito: dancaTotal >= 5,
      conta: `${Math.min(dancaTotal, 5)}/5`,
    },
    {
      id: "cronica",
      icone: "∞",
      nome: "crónica do corpo",
      regra: "cem execuções no total",
      feito: totalUsos >= 100,
      conta: `${Math.min(totalUsos, 100)}/100`,
    },
  ]
  const conquistadas = insignias.filter((i) => i.feito).length

  const porNivel = [0, 0, 0, 0, 0]
  for (const e of entradas) porNivel[e.maestria]++

  return (
    <div>
      {/* ==UM NÚMERO, UM LUGAR:== os totais de gestos e execuções vivem no resumo da
          página (`AdminRaven`); aqui fica só o que é desta tabela — e o que é do
          jogo: repertório, hoje, assinaturas e esquecidos. */}
      <div className="admin-rede-resumo" style={{ flexWrap: "wrap", gap: "10px" }}>
        <span title="Gestos com pelo menos uma execução, sobre o total do manifesto">
          repertório <b>{evocados}/{total}</b> <span style={{ opacity: 0.65 }}>({repertorio}%)</span>
        </span>
        <span title="Gestos evocados hoje">
          hoje <b>{hoje.length}</b>
        </span>
        <span title="Gestos no grau 👑 (35+ usos)">
          assinaturas <b>{assinaturas.length}</b>
        </span>
        <span
          className={esquecidos.length ? "chip-shell on" : undefined}
          title={`Gestos com uso, mas sem execução há ${ESQUECIDO_DIAS}+ dias`}
        >
          esquecidos <b>{esquecidos.length}</b>
        </span>
        <span title="Gestos sem nenhuma execução">
          <b>{nunca}</b> nunca evocados
        </span>
        {[4, 3, 2, 1]
          .filter((n) => porNivel[n] > 0)
          .map((n) => (
            <span key={n} className="chip-shell on" title={`Nível ${n} — ${NIVEIS[n]}`}>
              {ICONES[n]} {porNivel[n]} {NIVEIS[n]}
            </span>
          ))}
        <button
          type="button"
          className="admin-acao-disparar"
          onClick={() => void carregar()}
          disabled={carregando}
        >
          {carregando ? "a ler…" : "Recarregar"}
        </button>
      </div>

      {erro ? (
        <p className="admin-vazio">{erro}</p>
      ) : entradas.length === 0 && !carregando ? (
        <p className="admin-vazio">manifesto vazio — nenhum gesto batizado.</p>
      ) : (
        <>
          {/* ── o alvo: o que está mais perto, e o que o corpo esqueceu ── */}
          <p className="admin-vazio" style={{ marginTop: "10px" }}>
            {proximo ? (
              <>
                O mais perto de assinatura: <code>{proximo.nome}</code> — {proximo.usos}/
                {LIMIARES[LIMIARES.length - 1]} usos.
              </>
            ) : (
              <>Todos os gestos são assinatura. O repertório está fechado.</>
            )}
            {habitos.length ? (
              <span style={{ opacity: 0.75 }}>
                {" "}· no hábito (🔥): {habitos.map((e) => e.nome).join(", ")}.
              </span>
            ) : null}
          </p>
          {esquecidos.length ? (
            <p className="admin-vazio" style={{ marginTop: "2px" }}>
              Esquecidos há {ESQUECIDO_DIAS}+ dias:{" "}
              {esquecidos
                .map((e) => `${e.nome} (${diasDesde(e.ultimo_uso)} d)`)
                .join(", ")}
              .
            </p>
          ) : null}

          {/* ── as insígnias: o que já se conquistou e o que ainda falta ── */}
          <p
            className="admin-vazio"
            style={{ marginTop: "12px", marginBottom: "6px" }}
            title="Insígnias derivadas do manifesto — não se concedem à mão"
          >
            <b>Insígnias</b> — {conquistadas}/{insignias.length} conquistadas.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {insignias.map((i) => (
              <span
                key={i.id}
                className={i.feito ? "chip-shell on" : "chip-shell"}
                title={`${i.nome} — ${i.regra} · ${i.conta}${i.feito ? " (conquistada)" : ""}`}
                style={i.feito ? undefined : { opacity: 0.45 }}
              >
                <span style={{ opacity: 0.8 }}>{i.icone}</span> {i.nome}
                <span style={{ opacity: 0.6 }}> {i.conta}</span>
              </span>
            ))}
          </div>

          <div style={{ overflowX: "auto", marginTop: "12px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.86em" }}>
              <thead>
                <tr style={{ textAlign: "left", opacity: 0.75 }}>
                  <th style={{ padding: "6px 8px" }}>Gesto</th>
                  <th style={{ padding: "6px 8px" }}>Nível</th>
                  <th style={{ padding: "6px 8px" }}>Progresso</th>
                  <th style={{ padding: "6px 8px", textAlign: "right" }}>Usos</th>
                  <th style={{ padding: "6px 8px" }}>Último uso</th>
                  <th style={{ padding: "6px 8px" }}>Intenção / gatilhos</th>
                </tr>
              </thead>
              <tbody>
                {entradas.map((e) => {
                  const alvo = proximoLimiar(e.usos)
                  return (
                    <tr key={e.nome} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                        <code>{e.nome}</code>
                      </td>
                      <td
                        style={{ padding: "6px 8px", whiteSpace: "nowrap" }}
                        title={`Nível ${e.maestria} — ${NIVEIS[e.maestria]}`}
                      >
                        {ICONES[e.maestria]} {NIVEIS[e.maestria]}
                      </td>
                      <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                        {alvo === null ? (
                          <span style={{ color: "var(--ouro)" }}>assinatura</span>
                        ) : (
                          <>
                            <Barra pct={Math.round((e.usos / alvo) * 100)} />
                            <span style={{ opacity: 0.7 }}>faltam {alvo - e.usos}</span>
                          </>
                        )}
                      </td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{e.usos}</td>
                      <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                        {quando(e.ultimo_uso)}
                      </td>
                      <td style={{ padding: "6px 8px", opacity: 0.85 }}>
                        {e.intencao || "—"}
                        {e.gatilhos ? (
                          <span style={{ opacity: 0.65 }}> · {e.gatilhos}</span>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="admin-vazio" style={{ marginTop: "8px" }}>
        Leitura apenas. A edição vive no Pose Studio; a telemetria preserva-se na
        edição. A postura <b>não</b> conta maestria (decisão da Raven, 24/10) — o
        jogo mede o repertório de clips, não a base sustentada.
      </p>
    </div>
  )
}
