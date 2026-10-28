import { useEffect, useState } from "react"

import { documentoVisivel } from "../lib/visibilidade"
import { usarLoja } from "../estado/loja"
import {
  carregarPalacioNoTempo,
  formatarBytes,
  glifoMaestria,
  haQuanto,
  montarVista,
  type VistaPalacio,
} from "./palacioNoTempoDados"

/**
 * O PALÁCIO NO TEMPO — Fase 1 da R5 (2026-10-28).
 *
 * A referência do `colibri` mostra o **trabalho** e não o resultado (o atlas de
 * experts, o routing a acender). Aqui mostra-se o que a memória **é** e o que ela
 * **mexeu**: notas totais, o que mudou hoje, o que mudou nas últimas 24 h, os mais
 * pesados e a telemetria do corpo — ==tudo lido de endpoints que já existem==
 * (`/api/memoria/resumo`, `/api/gesto/listar`), sem uma linha de backend nova.
 *
 * Regra da casa: aqui só se **lê**. Nada escreve, nada decide.
 * Sem medida, não há número: a página diz «à espera do hub» em vez de um zero.
 */
export function PalacioNoTempo() {
  const [vista, setVista] = useState<VistaPalacio>(() => montarVista(null, null))
  // A recusa do corpo (Fase 2 da R1) vive na loja e mostra-se aqui: é o mesmo
  // princípio do colibri — ==o erro explica-se, não se esconde.==
  const recusas = usarLoja((s) => s.recusasCorpo)
  const ultimaRecusa = recusas.length > 0 ? recusas[recusas.length - 1] : null

  useEffect(() => {
    let vivo = true
    const ler = async () => {
      if (!documentoVisivel()) return
      const v = await carregarPalacioNoTempo()
      if (vivo) setVista(v)
    }
    void ler()
    const timer = window.setInterval(() => void ler(), 10_000)
    return () => {
      vivo = false
      window.clearInterval(timer)
    }
  }, [])

  const agora = Math.floor(Date.now() / 1000)

  return (
    <section className="card-painel" style={{ padding: "14px 16px", marginBottom: "12px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="marca" style={{ fontSize: "12px", letterSpacing: "0.18em" }}>
            O PALÁCIO NO TEMPO
          </span>
          <span className="txt-fraco" style={{ marginLeft: "10px", fontSize: "12px" }}>
            o que a memória é, e o que ela mexeu
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <span className={vista.disponivel ? "txt-esmeralda" : "txt-fraco"} style={{ fontSize: "12px" }}>
            <span className={"ponto " + (vista.disponivel ? "on" : "off")} />{" "}
            {vista.disponivel ? "a ler o Palácio" : vista.motivo}
          </span>
          <a
            href="#/palacio"
            className="palacio-portal-btn"
            title="Adentrar o Atlas Topológico, Grafo de Axónios e Leitor Integral de Memória"
          >
            <span>Adentrar Atlas & Grafo</span>
            <span style={{ fontSize: "13px", lineHeight: 1 }}>↗</span>
          </a>
        </div>
      </div>

      {vista.disponivel ? (
        <>
          <div className="admin-rede-resumo" style={{ flexWrap: "wrap", gap: "10px", marginTop: "10px" }}>
            <span title="Notas de memória no Palácio e o peso total em disco">
              <b>{vista.notas}</b> notas · <b>{formatarBytes(vista.bytes)}</b>
            </span>
            <span title="Notas que mudaram nas últimas 24 horas">
              <b>{vista.fresco.total}</b> {vista.fresco.total === 1 ? "fresca" : "frescas"} (24 h)
            </span>
            <span title="Notas que mudaram desde a meia-noite — a fronteira do dia">
              <b>{vista.fronteira.total}</b> na fronteira de hoje
            </span>
            <span title="Gestos no manifesto e execuções somadas">
              <b>{vista.gestos.total}</b> gestos · <b>{vista.gestos.execucoes}</b> execuções
            </span>
            {vista.gestos.semUso > 0 ? (
              <span title="Gestos no manifesto que ainda nunca tocaram">
                <b>{vista.gestos.semUso}</b> por estrear
              </span>
            ) : null}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "12px",
              marginTop: "12px",
            }}
          >
            <div>
              <div className="txt-fraco" style={{ fontSize: "11px", letterSpacing: "0.12em" }}>
                O QUE MEXEU HOJE
              </div>
              {vista.fronteira.notas.length === 0 ? (
                <div className="txt-fraco" style={{ fontSize: "12px", marginTop: "4px" }}>
                  nada mudou desde a meia-noite
                </div>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0", fontSize: "12px" }}>
                  {vista.fronteira.notas.slice(0, 6).map((n) => (
                    <li key={n.id} style={{ display: "flex", gap: "8px", padding: "2px 0" }}>
                      <span className="txt-fraco" style={{ minWidth: "68px" }}>
                        {haQuanto(n.mtime, agora)}
                      </span>
                      <span title={`${n.pasta}/${n.id}.md · ${formatarBytes(n.bytes)}`}>
                        {n.titulo}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="txt-fraco" style={{ fontSize: "11px", letterSpacing: "0.12em" }}>
                O CORPO MAIS USADO
              </div>
              {vista.gestos.maisUsados.length === 0 ? (
                <div className="txt-fraco" style={{ fontSize: "12px", marginTop: "4px" }}>
                  o manifesto ainda não chegou
                </div>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0", fontSize: "12px" }}>
                  {vista.gestos.maisUsados.map((g) => (
                    <li key={g.id} style={{ display: "flex", gap: "8px", padding: "2px 0" }}>
                      <span style={{ minWidth: "14px" }}>{glifoMaestria(g.maestria)}</span>
                      <span style={{ flex: 1 }}>{g.id}</span>
                      <span className="txt-fraco">{g.usos}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="txt-fraco" style={{ fontSize: "11px", letterSpacing: "0.12em" }}>
                ONDE VIVE O PESO
              </div>
              {vista.porPasta.length === 0 ? (
                <div className="txt-fraco" style={{ fontSize: "12px", marginTop: "4px" }}>
                  sem pastas medidas
                </div>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0", fontSize: "12px" }}>
                  {vista.porPasta.slice(0, 6).map((p) => (
                    <li key={p.pasta} style={{ display: "flex", gap: "8px", padding: "2px 0" }}>
                      <span style={{ flex: 1 }}>{p.pasta}</span>
                      <span className="txt-fraco">{p.notas}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {ultimaRecusa ? (
            <div className="txt-fraco" style={{ fontSize: "12px", marginTop: "10px" }}>
              ⚠ o corpo recusou <b>{ultimaRecusa.id}</b> — {ultimaRecusa.texto}
              {ultimaRecusa.sugestao ? ` · quiseste dizer ${ultimaRecusa.sugestao}?` : ""}
            </div>
          ) : null}
        </>
      ) : (
        <div className="txt-fraco" style={{ fontSize: "12px", marginTop: "10px" }}>
          A memória mede-se, não se adivinha — quando o hub responder, esta secção acende.
        </div>
      )}
    </section>
  )
}
