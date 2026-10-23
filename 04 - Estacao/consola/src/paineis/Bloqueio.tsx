import { useRef, useState } from "react"
import { reconhecerRosto, type ResultadoRosto } from "../canais/hub"

function ficheiroBase64(f: File): Promise<string> {
  return new Promise((ok, err) => {
    const fr = new FileReader()
    fr.onload = () => ok(String(fr.result))
    fr.onerror = () => err(fr.error)
    fr.readAsDataURL(f)
  })
}

/**
 * O ECRÃ DE BLOQUEIO. A câmara é a NATIVA do iOS (`input capture`), por isso
 * funciona **sem HTTPS**. O rosto é comparado no PC; ==o hub é quem abre a
 * porta== — esconder a UI não bastava.
 */
export function Bloqueio({ onDesbloquear }: { onDesbloquear: () => void }) {
  const [estado, setEstado] = useState<"idle" | "a-analisar">("idle")
  const [msg, setMsg] = useState("")
  const [falhou, setFalhou] = useState(false)
  const input = useRef<HTMLInputElement | null>(null)

  const tentar = async (files: FileList | null) => {
    if (!files?.length) return
    setEstado("a-analisar")
    setMsg("")
    setFalhou(false)
    const b64 = await ficheiroBase64(files[0])
    const r: ResultadoRosto = await reconhecerRosto(b64)
    setEstado("idle")
    if (r.ok && r.conhecido) {
      setMsg(`Bem-vindo, ${r.nome}.`)
      onDesbloquear()
    } else {
      setFalhou(true)
      setMsg(
        r.ok
          ? r.motivo || `Rosto desconhecido (score ${r.score ?? "?"})`
          : r.erro || "falhou",
      )
    }
  }

  return (
    <div className="bloqueio">
      <div className="bloqueio-caixa">
        <div className="bloqueio-marca">RAVEN</div>
        <div className="bloqueio-titulo">DASHBOARD TRANCADA</div>
        <p className="bloqueio-texto">Mostra o teu rosto para abrir.</p>
        <button
          type="button"
          className="acao-pill ciano"
          disabled={estado === "a-analisar"}
          onClick={() => input.current?.click()}
        >
          {estado === "a-analisar" ? "A ANALISAR…" : "DESBLOQUEAR COM O ROSTO"}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          capture="user"
          style={{ display: "none" }}
          onChange={(e) => {
            void tentar(e.target.files)
            e.target.value = ""
          }}
        />
        {msg ? (
          <div className={"bloqueio-msg" + (falhou ? " erro" : "")}>{msg}</div>
        ) : null}
        <p className="bloqueio-nota">
          cadeado de conveniência — a prova contra uma foto impressa exige vídeo
          (HTTPS + liveness).
        </p>
      </div>
    </div>
  )
}
