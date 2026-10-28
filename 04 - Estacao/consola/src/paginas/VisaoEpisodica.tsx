// ───────────────────────────────────────────────────────────────────────────
//  A VISÃO EPISÓDICA — o botão «lembrar este momento» (2026-10-27)
//
//  A câmara vê agora; sem isto, o que ela viu morria no fotograma. Aqui o
//  Criador (ou a Raven) escolhe UM momento: uma linha escrita + um quadro (se a
//  câmara estiver viva). O hub grava no livro e regenera o módulo do Palácio.
//
//  ==O que não for escolhido não existe: não é vigilância, é memória.==
// ───────────────────────────────────────────────────────────────────────────

import { useState } from "react"

import { VisaoRaven } from "../canais/visao"

export function VisaoEpisodica() {
  const [texto, setTexto] = useState("")
  const [estado, setEstado] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function lembrar() {
    const limpo = texto.trim()
    if (!limpo) {
      setEstado("escreve uma linha antes de lembrar.")
      return
    }
    setEnviando(true)
    setEstado("")
    try {
      const imagem = VisaoRaven.ativo ? VisaoRaven.capturarMomento() : ""
      const r = await fetch("/api/visao/lembrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: limpo, imagem }),
      })
      const dados = (await r.json()) as {
        ok?: boolean
        error?: string
        total?: number
        url?: string
      }
      if (!r.ok || !dados.ok) {
        setEstado(`não gravou: ${dados.error || r.status}`)
        return
      }
      setTexto("")
      setEstado(
        `lembrado (${dados.total ?? "?"} entradas). ${dados.url ? "com quadro." : "só a linha."}`,
      )
    } catch {
      setEstado("o hub não respondeu.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div
      style={{
        marginTop: "18px",
        padding: "14px 16px",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: "10px",
        background: "rgba(12,11,9,0.55)",
      }}
    >
      <p
        className="admin-vazio"
        style={{ marginTop: 0, marginBottom: "8px" }}
        title="Uma entrada por momento escolhido; o resto não fica"
      >
        <b>Lembrar este momento</b> — a câmara vê agora; o que não for escolhido não existe.
      </p>
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void lembrar()
          }}
          maxLength={500}
          placeholder="o que importou neste momento…"
          style={{
            flex: "1 1 320px",
            minWidth: "240px",
            padding: "8px 10px",
            borderRadius: "8px",
            border: "1px solid rgba(255,255,255,0.16)",
            background: "#0c0b09",
            color: "inherit",
            font: "inherit",
          }}
        />
        <button
          type="button"
          className="admin-acao-disparar"
          onClick={() => void lembrar()}
          disabled={enviando}
          title="Grava a linha (e o quadro, se a câmara estiver viva) no Palácio"
        >
          {enviando ? "a lembrar…" : "lembrar"}
        </button>
      </div>
      <p className="admin-vazio" style={{ margin: "6px 0 0" }}>
        {estado || (VisaoRaven.ativo ? "câmara viva — o quadro entra." : "câmara desligada — fica só a linha.")}
      </p>
    </div>
  )
}
