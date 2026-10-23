// ───────────────────────────────────────────────────────────────────────────
//  MÓDULOS — a tabela honesta de estado + latência.
//
//  Mostra SEMPRE os três módulos (Visão, Áudio TTS, Lip-Sync). Enquanto um não
//  reportar, mostra «—» — nunca um número inventado. A latência é a MÉDIA da
//  janela deslizante, com a MEDIANA ao lado (porque uma leitura só mente).
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useState, type CSSProperties } from "react"
import { Metricas, type ResumoModulo } from "../canais/metricas"

const CONHECIDOS = ["Visão", "Áudio TTS", "Lip-Sync"]

const est: Record<string, CSSProperties> = {
  caixa: {
    background: "var(--fundo2)",
    borderTop: "1px solid var(--borda)",
    padding: "10px 14px",
    fontSize: 12,
  },
  titulo: {
    color: "var(--ouro)",
    fontSize: 11,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  tabela: { borderCollapse: "collapse", width: "100%", marginTop: 6 },
  th: {
    color: "var(--fraco)",
    fontWeight: 500,
    textAlign: "left",
    padding: "2px 12px",
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    borderBottom: "1px solid var(--borda)",
  },
  td: {
    color: "var(--texto)",
    padding: "4px 12px",
    borderBottom: "1px solid var(--borda)",
    fontVariantNumeric: "tabular-nums",
  },
  semAmostra: { color: "var(--fraco)" },
  mediana: { color: "var(--fraco)", fontSize: 11, marginLeft: 6 },
}

export function ModulosStatus() {
  const [resumo, setResumo] = useState<ResumoModulo[]>([])

  useEffect(() => {
    const ler = () => setResumo(Metricas.resumo())
    ler()
    const t = setInterval(ler, 1000)
    return () => clearInterval(t)
  }, [])

  const linhas = CONHECIDOS.map(
    (modulo) =>
      resumo.find((r) => r.modulo === modulo) ?? {
        modulo,
        estado: "—",
        n: 0,
        media: 0,
        mediana: 0,
      },
  )

  return (
    <div style={est.caixa}>
      <span style={est.titulo}>Módulos</span>
      <table style={est.tabela}>
        <thead>
          <tr>
            <th style={est.th}>Módulo</th>
            <th style={est.th}>Estado</th>
            <th style={est.th}>Latência</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.modulo}>
              <td style={est.td}>{l.modulo}</td>
              <td style={est.td}>{l.estado || "—"}</td>
              <td style={est.td}>
                {l.n > 0 ? (
                  <>
                    {l.media.toFixed(1)} ms
                    <span style={est.mediana}>med {l.mediana.toFixed(1)}</span>
                  </>
                ) : (
                  <span style={est.semAmostra}>—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
