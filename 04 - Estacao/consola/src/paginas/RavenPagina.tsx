import { useEffect, useState } from "react"

import { AdminRaven } from "./AdminRaven"
import { ModalAparencia } from "../paineis/ModuloAparencia"
import { PalacioNoTempo } from "../paineis/PalacioNoTempo"

/**
 * A RAVEN — a página própria (rota `#/raven`, 2026-10-25).
 *
 * Pedido do Criador: o corpo e a caderneta **não** são uma caixa dentro da
 * Administração; são um módulo. ==Uma coisa grande merece uma página==, como o
 * Palácio e o Pose Studio. Aqui vive o `AdminRaven` (resumo + abas Corpo/Evolução),
 * com o cabeçalho da casa e o caminho de volta à consola.
 *
 * Regra da casa: aqui só se **lê**. A edição dos gestos vive no Pose Studio e a
 * decisão é da Raven.
 */
export function RavenPagina() {
  const [vivo, setVivo] = useState(false)
  const [modalAparencia, setModalAparencia] = useState(false)

  // O pulso do hub: o mesmo sinal honesto das outras páginas (verde = responde).
  useEffect(() => {
    let activo = true
    const bater = async () => {
      try {
        const r = await fetch("/health", { cache: "no-store" })
        if (activo) setVivo(r.ok)
      } catch {
        if (activo) setVivo(false)
      }
    }
    void bater()
    const t = window.setInterval(() => void bater(), 8000)
    return () => {
      activo = false
      window.clearInterval(t)
    }
  }, [])

  return (
    <div className="admin moldura-gotica">
      <div className="ornamento-canto top-left" />
      <div className="ornamento-canto top-right" />
      <div className="ornamento-canto bottom-left" />
      <div className="ornamento-canto bottom-right" />

      <header className="admin-cabecalho painel">
        <div className="admin-identidade">
          <span className="marca admin-marca">RAVEN</span>
          <span className="admin-divisor-v" aria-hidden="true" />
          <div className="admin-status-bloco">
            <div className="admin-status-topo">A RAVEN</div>
            <div className="admin-status-sub">
              <span className={"ponto " + (vivo ? "on" : "off")} />
              <span className={vivo ? "txt-esmeralda" : "txt-fraco"}>
                {vivo ? "corpo e caderneta" : "à espera do hub…"}
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="admin-voltar"
            onClick={() => setModalAparencia(true)}
            title="personalizar tema, cores e contraste"
          >
            🎨 TEMA
          </button>
          <a className="admin-voltar" href="#/admin" title="abrir a administração">
            ADMINISTRAÇÃO
          </a>
          <a className="admin-voltar" href="#/" title="voltar à consola">
            ← CONSOLA
          </a>
        </div>
      </header>

      <main style={{ padding: "0 18px 48px" }}>
        {/* O Palácio no tempo (Fase 1 da R5, 2026-10-28): o que a memória é e o
            que mexeu — lido de `/api/memoria/resumo` e `/api/gesto/listar`. */}
        <PalacioNoTempo />

        <div className="card-painel" style={{ padding: "14px 16px" }}>
          <AdminRaven />
        </div>
      </main>

      <ModalAparencia aberto={modalAparencia} aoFechar={() => setModalAparencia(false)} />
    </div>
  )
}
