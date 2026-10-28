import { useCallback, useEffect, useState } from "react"

import { usarLoja } from "../estado/loja"
import { documentoVisivel } from "../lib/visibilidade"
import {
  analisarCache,
  diagnosticar,
  estadoGeral,
  type EstadoSinal,
  type Linha,
  type Sinais,
} from "./diagnostico"

/**
 * O DIAGNÓSTICO DA CASA — Fase 3 da R2 (2026-10-28), terceira aba de `#/raven`.
 *
 * A referência do `colibri`: uma tabela «o que vês → o que fazes» com o comando
 * exacto. Aqui mede-se o que existe — `/health`, `/api/sistema`, `/api/voz`,
 * `/api/evolucao`, `/api/gesto/listar` — e cruza-se com o que a loja sabe
 * (`manifestoCarregado`, `clipsFalhados`, `recusasCorpo`).
 *
 * ==Só se lê: nenhuma linha daqui corrige nada.== O botão «medir agora» volta a
 * perguntar, não a reparar.
 */

const COR: Record<EstadoSinal, string> = {
  ok: "#3fbf7f",
  aviso: "#c9a227",
  falha: "#d9534f",
  desconhecido: "#6b7280",
}

const GLIFO: Record<EstadoSinal, string> = {
  ok: "●",
  aviso: "▲",
  falha: "✕",
  desconhecido: "?",
}

async function lerJson(url: string): Promise<unknown> {
  try {
    const r = await fetch(url, { cache: "no-store" })
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

export function AdminDiagnostico() {
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [aMedir, setAMedir] = useState(false)
  const manifestoCarregado = usarLoja((s) => s.manifestoCarregado)
  const clipsFalhados = usarLoja((s) => s.clipsFalhados)
  const recusas = usarLoja((s) => s.recusasCorpo)
  // A cache do chat lê-se da própria loja: é o único sítio que a vê (28/10).
  const falas = usarLoja((s) => s.falas)

  const medir = useCallback(async () => {
    setAMedir(true)
    try {
      let hub = false
      try {
        const r = await fetch("/health", { cache: "no-store" })
        hub = r.ok
      } catch {
        hub = false
      }
      const [sistema, voz, evolucao, catalogoR] = await Promise.all([
        hub ? lerJson("/api/sistema") : Promise.resolve(null),
        hub ? lerJson("/api/voz") : Promise.resolve(null),
        hub ? lerJson("/api/evolucao") : Promise.resolve(null),
        hub ? lerJson("/api/gesto/listar") : Promise.resolve(null),
      ])
      const sinais: Sinais = {
        hub,
        sistema: (sistema as Sinais["sistema"]) ?? null,
        voz: (voz as Sinais["voz"]) ?? null,
        evolucao: (evolucao as Sinais["evolucao"]) ?? null,
        catalogo:
          ((catalogoR as { catalogo?: Record<string, unknown> } | null)?.catalogo as Record<
            string,
            unknown
          >) ?? null,
        manifestoCarregado,
        clipsFalhados,
        recusas: recusas.length,
        cache: analisarCache(falas),
      }
      setLinhas(diagnosticar(sinais))
    } finally {
      setAMedir(false)
    }
  }, [manifestoCarregado, clipsFalhados, recusas.length, falas])

  useEffect(() => {
    if (!documentoVisivel()) return
    void medir()
  }, [medir])

  const geral = linhas.length > 0 ? estadoGeral(linhas) : "desconhecido"
  const contar = (e: EstadoSinal) => linhas.filter((l) => l.estado === e).length

  return (
    <div>
      <div className="admin-rede-resumo" style={{ flexWrap: "wrap", gap: "10px" }}>
        <span style={{ color: COR[geral] }}>
          {GLIFO[geral]} <b>{geral}</b>
        </span>
        <span>
          <b>{linhas.length}</b> sinais · <b style={{ color: COR.ok }}>{contar("ok")}</b> ok ·{" "}
          <b style={{ color: COR.aviso }}>{contar("aviso")}</b> avisos ·{" "}
          <b style={{ color: COR.falha }}>{contar("falha")}</b> falhas ·{" "}
          <b style={{ color: COR.desconhecido }}>{contar("desconhecido")}</b> sem medida
        </span>
        <button
          type="button"
          className="admin-acao-disparar"
          onClick={() => void medir()}
          disabled={aMedir}
          title="volta a medir tudo — não repara nada"
        >
          {aMedir ? "a medir…" : "↻ medir agora"}
        </button>
      </div>

      <div style={{ display: "grid", gap: "8px", marginTop: "12px" }}>
        {linhas.map((l) => (
          <div
            key={l.id}
            style={{
              display: "grid",
              gridTemplateColumns: "18px 1fr",
              gap: "8px",
              alignItems: "baseline",
              padding: "6px 8px",
              borderLeft: `2px solid ${COR[l.estado]}`,
              background: "rgba(255,255,255,0.02)",
            }}
          >
            <span style={{ color: COR[l.estado] }} title={l.estado}>
              {GLIFO[l.estado]}
            </span>
            <div>
              <div style={{ fontSize: "13px" }}>{l.sintoma}</div>
              <div className="txt-fraco" style={{ fontSize: "11px" }}>
                <code>{l.verificacao}</code> · {l.detalhe}
              </div>
              {l.estado !== "ok" && l.acao ? (
                <div style={{ fontSize: "12px", marginTop: "2px", color: COR[l.estado] }}>
                  → {l.acao}
                </div>
              ) : null}
            </div>
          </div>
        ))}
        {linhas.length === 0 ? (
          <div className="txt-fraco" style={{ fontSize: "12px" }}>
            ainda sem medida — carrega em «medir agora».
          </div>
        ) : null}
      </div>
    </div>
  )
}
