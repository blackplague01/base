import { useEffect, useMemo, useState } from "react"

import { AdminCorpo } from "./AdminCorpo"
import { AdminDiagnostico } from "./AdminDiagnostico"
import { AdminEvolucao } from "./AdminEvolucao"
import { VisaoEpisodica } from "./VisaoEpisodica"
import { documentoVisivel } from "../lib/visibilidade"

/**
 * A RAVEN — o corpo e a caderneta numa só casa (2026-10-25, P4 do plano da evolução).
 *
 * Antes, a Administração tinha **duas** secções — CORPO e EVOLUÇÃO — que respondem à
 * mesma pergunta («como está ela?») e empurravam o resto da página para baixo. Aqui
 * ficam juntas: um **resumo** no topo e duas **abas**. Cada aba desenha só o que se
 * está a ver; o resumo lê os dois manifestos a cada 5 s, para não haver dois números
 * diferentes a contar a mesma história.
 */

type Aba = "corpo" | "evolucao" | "diagnostico"

type Resumo = {
  gestos: number
  execucoes: number
  lucidez: number
  derivada: number
  afinidade: number
  marcos: number
  idade: number | null
  integridade: number | null
  estadoVital: string
  iniciativasVivas: number
}

const VAZIO: Resumo = {
  gestos: 0,
  execucoes: 0,
  lucidez: 0,
  derivada: 0,
  afinidade: 0,
  marcos: 0,
  idade: null,
  integridade: null,
  estadoVital: "íntegra",
  iniciativasVivas: 0,
}

function numero(valor: unknown): number {
  const n = Number(valor)
  return Number.isFinite(n) ? n : 0
}

function frescura(idade: number | null): string {
  if (idade === null) return "idade desconhecida"
  if (idade < 1) return "atualizada hoje"
  return `parada há ${idade.toFixed(0)} dia(s)`
}

export function AdminRaven() {
  const [aba, setAba] = useState<Aba>("evolucao")
  const [resumo, setResumo] = useState<Resumo>(VAZIO)

  useEffect(() => {
    let vivo = true
    const ler = async () => {
      if (!documentoVisivel()) return
      try {
        const [corpoR, evoR] = await Promise.all([
          fetch("/api/gesto/listar", { cache: "no-store" }),
          fetch("/api/evolucao", { cache: "no-store" }),
        ])
        const corpo = corpoR.ok
          ? ((await corpoR.json()) as { catalogo?: Record<string, { usos?: number }> })
          : null
        const evo = evoR.ok ? ((await evoR.json()) as Record<string, unknown>) : null
        if (!vivo) return
        const catalogo = corpo?.catalogo ?? {}
        const usos = Object.values(catalogo).reduce((s, g) => s + numero(g?.usos), 0)
        const evolucao = (evo?.evolucao ?? {}) as Record<string, unknown>
        const evoReal = (evo?.evolucao_real ?? {}) as Record<string, unknown>
        const homeo = (evoReal.homeostase ?? {}) as Record<string, unknown>
        const von = (evoReal.vontade ?? {}) as { iniciativas?: Array<{ estado?: string }> }
        const vivas = Array.isArray(von.iniciativas)
          ? von.iniciativas.filter((i) => i?.estado === "viva" || i?.estado === "em_sandbox").length
          : 0
        setResumo({
          gestos: Object.keys(catalogo).length,
          execucoes: usos,
          lucidez: numero(evolucao.insight_level),
          derivada: numero(evo?.insight_derivado),
          afinidade: numero(evolucao.affinity_points),
          marcos: numero(evo?.marcos),
          idade: typeof evo?.idade_dias === "number" ? (evo.idade_dias as number) : null,
          integridade: typeof homeo.integridade === "number" ? (homeo.integridade as number) : null,
          estadoVital: typeof homeo.estado_vital === "string" ? homeo.estado_vital : "íntegra",
          iniciativasVivas: vivas,
        })
      } catch {
        /* o resumo é um luxo: falhar aqui não esconde as abas */
      }
    }
    void ler()
    const timer = window.setInterval(() => void ler(), 5000)
    return () => {
      vivo = false
      window.clearInterval(timer)
    }
  }, [])

  const parado = typeof resumo.idade === "number" && resumo.idade >= 7
  const abas = useMemo(
    () =>
      [
        {
          id: "evolucao" as Aba,
          rotulo: "Evolução Real & Vontade",
          titulo: "Os 6 Eixos, Inventário Inato, Fronteira, Homeostase e Sandbox",
        },
        {
          id: "corpo" as Aba,
          rotulo: "Corpo & Repertório",
          titulo: "Inventário de gestos .vrma, maestria, execuções e insígnias",
        },
        {
          id: "diagnostico" as Aba,
          rotulo: "Diagnóstico",
          titulo: "Sintoma → acção: o que a casa mede agora, e o que fazer quando falha",
        },
      ],
    [],
  )

  return (
    <div>
      <div className="admin-rede-resumo" style={{ flexWrap: "wrap", gap: "10px" }}>
        <span title="Os 6 Eixos de crescimento real + iniciativas de auto-crítica/vontade ativas">
          <b>6</b> eixos vivos · <b>{resumo.iniciativasVivas}</b> iniciativas ativas
        </span>
        {resumo.integridade !== null ? (
          <span title="Integridade homeostática (instinto de autopreservação da Raven)">
            homeostase <b>{resumo.integridade}%</b> ({resumo.estadoVital})
          </span>
        ) : null}
        <span title="Gestos no manifesto do corpo">
          <b>{resumo.gestos}</b> gestos · <b>{resumo.execucoes}</b> execuções
        </span>
        <span title="Lucidez derivada dos marcos com prova e afinidade com o Criador">
          lucidez <b>{resumo.lucidez}</b> · afinidade <b>{resumo.afinidade}</b>/100 ·{" "}
          <b>{resumo.marcos}</b> marcos
        </span>
        <span
          className={parado ? "chip-shell on" : undefined}
          title={parado ? "A caderneta não muda há mais de 7 dias" : "A caderneta está fresca"}
        >
          {frescura(resumo.idade)}
        </span>
      </div>

      <div style={{ display: "flex", gap: "6px", margin: "10px 0" }}>
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            className="admin-acao-disparar"
            onClick={() => setAba(a.id)}
            title={a.titulo}
            style={
              aba === a.id
                ? { borderColor: "var(--esmeralda)", color: "var(--esmeralda)" }
                : { opacity: 0.6 }
            }
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {/* Só se desenha a aba viva: o corpo tem uma tabela grande e a caderneta outra. */}
      {aba === "corpo" ? <AdminCorpo /> : aba === "diagnostico" ? <AdminDiagnostico /> : <AdminEvolucao />}
      {/* A memória episódica: o botão de escolher o que fica (2026-10-27). */}
      {aba === "evolucao" ? <VisaoEpisodica /> : null}
    </div>
  )
}
