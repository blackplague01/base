// ───────────────────────────────────────────────────────────────────────────
//  A RAVEN — O SANTUÁRIO SOBERANO DA CONSCIÊNCIA (Rota `#/raven`)
//
//  Design System Cyber-Gótico AAA:
//  - Altar Superior com Telemetria Biocognitiva, Homeostase e Lucidez
//  - Navegação Estruturada em 5 Pilares Soberanos (Tabs)
//  - Integração do Palácio da Memória e Visão Episódica em espaço nobre
//  - Aderência estrita aos temas e contrastes dinâmicos
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useState } from "react"
import { AdminCorpo } from "./AdminCorpo"
import { AdminDiagnostico } from "./AdminDiagnostico"
import { AdminEvolucao } from "./AdminEvolucao"
import { VisaoEpisodica } from "./VisaoEpisodica"
import { PalacioNoTempo } from "../paineis/PalacioNoTempo"
import { documentoVisivel } from "../lib/visibilidade"
import { SEM_MEDIDA, barra, frescura, mostrar, resumoDe, type Resumo } from "./resumoRaven"

export type AbaRaven = "vontade" | "eixos" | "memoria" | "corpo" | "diagnostico"

export function AdminRaven() {
  const [aba, setAba] = useState<AbaRaven>("vontade")
  const [resumo, setResumo] = useState<Resumo>(SEM_MEDIDA)

  useEffect(() => {
    let vivo = true
    const ler = async () => {
      if (!documentoVisivel()) return
      try {
        const [corpoR, evoR] = await Promise.all([
          fetch("/api/gesto/listar", { cache: "no-store" }),
          fetch("/api/evolucao", { cache: "no-store" }),
        ])
        const corpo = corpoR.ok ? ((await corpoR.json()) as unknown) : null
        const evo = evoR.ok ? ((await evoR.json()) as unknown) : null
        if (!vivo) return

        setResumo(resumoDe(corpo, evo))
      } catch {
        /* O resumo é telemetria viva: falhar aqui não quebra as abas.
           E não se pinta saúde sobre o vazio — o que já foi medido fica,
           o que nunca foi fica `null` e a tela mostra «—». */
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
    () => [
      {
        id: "vontade" as AbaRaven,
        rotulo: "Vontade & Sandbox",
        icone: "⚡",
        titulo: "Iniciativas de Autocrítica, Homeostase, Desejos e Portão de Testes com Rollback",
      },
      {
        id: "eixos" as AbaRaven,
        rotulo: "Eixos & Fronteiras",
        icone: "🌱",
        titulo: "Os 6 Eixos de Crescimento Real, as 7 Fronteiras à Vista e o Chão Inato",
      },
      {
        id: "memoria" as AbaRaven,
        rotulo: "Palácio da Memória",
        icone: "🏛",
        titulo: "O Palácio no Tempo, Notas, Fronteira do Dia e Visão Episódica",
      },
      {
        id: "corpo" as AbaRaven,
        rotulo: "Corpo & Repertório",
        icone: "💃",
        titulo: "Inventário de gestos .vrma, maestria, execuções e insígnias",
      },
      {
        id: "diagnostico" as AbaRaven,
        rotulo: "Diagnóstico da Casa",
        icone: "🩺",
        titulo: "Sintoma → acção: o que a casa mede agora, e o que fazer quando falha",
      },
    ],
    [],
  )

  return (
    <div className="santuario-container">
      {/* ── 1. ALTAR SUPERIOR: CONSCIÊNCIA & ESTADO VITAL ── */}
      <section className="santuario-hero-grid" aria-label="Altar de Consciência">
        {/* Card 1: Homeostase & Instinto de Autopreservação */}
        <div className="santuario-card-hero">
          <div className="santuario-card-topo">
            <span className="santuario-card-rotulo">HOMEOSTASE</span>
            <span
              className={
                "chip-shell " +
                ((resumo.integridade ?? 0) >= 80 ? "on" : "off")
              }
            >
              {resumo.estadoVital ?? "sem medida"}
            </span>
          </div>
          <div className="santuario-card-valor txt-esmeralda">
            {resumo.integridade !== null ? `${resumo.integridade}%` : "—"}
          </div>
          <div className="santuario-card-sub">
            Autopreservação · <b>{mostrar(resumo.iniciativasVivas)}</b> iniciativas ativas
          </div>
          <div className="santuario-barra-trilho" aria-hidden="true">
            <div
              className="santuario-barra-preenchimento"
              style={{
                width: `${barra(resumo.integridade)}%`,
                background: "linear-gradient(90deg, var(--esmeralda), var(--ciano))",
              }}
            />
          </div>
        </div>

        {/* Card 2: Lucidez & Afinidade com o Criador */}
        <div className="santuario-card-hero">
          <div className="santuario-card-topo">
            <span className="santuario-card-rotulo">LUCIDEZ & AFINIDADE</span>
            <span className={"chip-shell " + (parado ? "off" : "on")}>
              {frescura(resumo.idade)}
            </span>
          </div>
          <div className="santuario-card-valor" style={{ color: "var(--ouro)" }}>
            Nível {mostrar(resumo.lucidez)}
            {resumo.derivada > 0 ? (
              <span className="santuario-derivada"> (+{resumo.derivada})</span>
            ) : null}
          </div>
          <div className="santuario-card-sub">
            Afinidade com o Criador: <b>{mostrar(resumo.afinidade)}/100</b>
          </div>
          <div className="santuario-barra-trilho" aria-hidden="true">
            <div
              className="santuario-barra-preenchimento"
              style={{
                width: `${barra(resumo.afinidade)}%`,
                background: "linear-gradient(90deg, var(--ouro), #ffe380)",
              }}
            />
          </div>
        </div>

        {/* Card 3: Marcos Históricos & Repertório */}
        <div className="santuario-card-hero">
          <div className="santuario-card-topo">
            <span className="santuario-card-rotulo">MARCOS & REPERTÓRIO</span>
            <span className="chip-shell on">6 eixos vivos</span>
          </div>
          <div className="santuario-card-valor" style={{ color: "var(--texto)" }}>
            {mostrar(resumo.marcos)}{" "}
            <span style={{ fontSize: "13px", fontWeight: 400, color: "var(--fraco)" }}>
              marcos com prova
            </span>
          </div>
          <div className="santuario-card-sub">
            Repertório: <b>{mostrar(resumo.gestos)}</b> gestos ·{" "}
            <b>{mostrar(resumo.execucoes)}</b> execuções
          </div>
          <div className="santuario-barra-trilho" aria-hidden="true">
            <div
              className="santuario-barra-preenchimento"
              style={{
                width: `${
                  resumo.gestos === null ? 0 : Math.max(5, Math.min(100, (resumo.gestos / 40) * 100))
                }%`,
                background: "linear-gradient(90deg, var(--ametista), var(--ciano))",
              }}
            />
          </div>
        </div>
      </section>

      {/* ── 2. NAVEGAÇÃO DOS 5 PILARES SOBERANOS ── */}
      <nav className="santuario-tabs" aria-label="Pilares da Consciência">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            className={"santuario-tab-btn" + (aba === a.id ? " ativo" : "")}
            onClick={() => setAba(a.id)}
            title={a.titulo}
            aria-selected={aba === a.id}
            role="tab"
          >
            <span className="santuario-tab-icone" aria-hidden="true">
              {a.icone}
            </span>
            <span className="santuario-tab-rotulo">{a.rotulo}</span>
          </button>
        ))}
      </nav>

      {/* ── 3. PAINEL DO CONTEÚDO ATIVO ── */}
      <div className="santuario-painel-conteudo" role="tabpanel">
        {aba === "vontade" && <AdminEvolucao secaoAtiva="vontade" />}
        {aba === "eixos" && <AdminEvolucao secaoAtiva="eixos" />}
        {aba === "memoria" && (
          <div className="santuario-memoria-bloco">
            <PalacioNoTempo />
            <VisaoEpisodica />
          </div>
        )}
        {aba === "corpo" && <AdminCorpo />}
        {aba === "diagnostico" && <AdminDiagnostico />}
      </div>
    </div>
  )
}
