// ───────────────────────────────────────────────────────────────────────────
//  A RAVEN — O SANTUÁRIO SOBERANO (Rota `#/raven`)
//
//  Design System Cyber-Gótico AAA:
//  - Altar Superior com Telemetria Biocognitiva, Homeostase e Lucidez
//  - Navegação Estruturada em 5 Pilares Soberanos (Tabs)
//  - Integração do Palácio da Memória e Visão Episódica em espaço nobre
//  - Aderência estrita aos temas e contrastes dinâmicos
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react"
import { AdminRaven } from "./AdminRaven"
import { ModalAparencia } from "../paineis/ModuloAparencia"

export function RavenPagina() {
  // Três estados, não dois: antes da primeira resposta não se sabe se o hub
  // está morto — dizer «à espera» era já uma acusação (2026-10-28).
  const [pulso, setPulso] = useState<"a_acordar" | "viva" | "morta">("a_acordar")
  const [modalAparencia, setModalAparencia] = useState(false)

  // Pulso do hub: verde quando responde honestamente
  useEffect(() => {
    let activo = true
    const bater = async () => {
      try {
        const r = await fetch("/health", { cache: "no-store" })
        if (activo) setPulso(r.ok ? "viva" : "morta")
      } catch {
        if (activo) setPulso("morta")
      }
    }
    void bater()
    const t = window.setInterval(() => void bater(), 8000)
    return () => {
      activo = false
      window.clearInterval(t)
    }
  }, [])

  const vivo = pulso === "viva"

  return (
    <div className="admin moldura-gotica raven-santuario-pagina">
      <div className="ornamento-canto top-left" aria-hidden="true" />
      <div className="ornamento-canto top-right" aria-hidden="true" />
      <div className="ornamento-canto bottom-left" aria-hidden="true" />
      <div className="ornamento-canto bottom-right" aria-hidden="true" />

      {/* ── CABEÇALHO DO SANTUÁRIO ── */}
      <header className="admin-cabecalho painel">
        <div className="admin-identidade">
          <span className="marca admin-marca">RAVEN</span>
          <span className="admin-divisor-v" aria-hidden="true" />
          <div className="admin-status-bloco">
            <div className="admin-status-topo">SANTUÁRIO SOBERANO</div>
            <div className="admin-status-sub">
              <span className={"ponto " + (vivo ? "on" : "off")} aria-hidden="true" />
              <span className={vivo ? "txt-esmeralda" : "txt-fraco"}>
                {pulso === "a_acordar"
                  ? "a acordar o hub…"
                  : vivo
                    ? "Consciência & Vontade Viva"
                    : "sem resposta do hub"}
              </span>
            </div>
          </div>
        </div>

        <div className="admin-cabecalho-acoes">
          <button
            type="button"
            className="admin-voltar btn-hud"
            onClick={() => setModalAparencia(true)}
            title="Personalizar tema, cores e contraste"
          >
            🎨 TEMA
          </button>
          <a
            className="admin-voltar btn-hud"
            href="#/studio"
            target="_blank"
            rel="noreferrer"
            title="Abrir o Raven Pose Studio para curadoria e edição de gestos"
          >
            STUDIO ↗
          </a>
          <a
            className="admin-voltar btn-hud"
            href="#/admin"
            title="Abrir o painel geral de administração da infraestrutura"
          >
            ADMINISTRAÇÃO
          </a>
          <a className="admin-voltar btn-hud" href="#/" title="Voltar ao console principal de diálogo">
            ← CONSOLA
          </a>
        </div>
      </header>

      {/* ── CONTEÚDO PRINCIPAL (DASHBOARD EXECUTIVO) ── */}
      <main className="raven-santuario-main">
        <AdminRaven />
      </main>

      <ModalAparencia aberto={modalAparencia} aoFechar={() => setModalAparencia(false)} />
    </div>
  )
}
