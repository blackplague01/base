import { useCallback, useEffect, useRef, useState } from "react"
import { estadoBloqueio, type EstadoCadeado } from "../lib/bloqueio"

/**
 * O ECRÃ DA AUSÊNCIA (não do cadeado).
 *
 * O cadeado é uma decisão do hub; isto é a falta dele. ==São coisas diferentes
 * e agora dizem-se diferentes.== A consola não abre o conteúdo (a porta segue
 * fechada), mas também não pede o rosto para uma porta que não está lá: espera,
 * bate outra vez, e entra sozinha quando o hub voltar.
 */
export function SemHub({ onCadeado }: { onCadeado: (e: EstadoCadeado) => void }) {
  const [tentativa, setTentativa] = useState(0)
  const [aTentar, setATentar] = useState(false)
  const emCurso = useRef(false)
  const vivo = useRef(true)

  const tentar = useCallback(async () => {
    if (emCurso.current) return
    emCurso.current = true
    setATentar(true)
    const e = await estadoBloqueio()
    emCurso.current = false
    if (!vivo.current) return
    setATentar(false)
    setTentativa((n) => n + 1)
    if (e !== "sem-hub") onCadeado(e)
  }, [onCadeado])

  useEffect(() => {
    vivo.current = true
    const t = setInterval(() => void tentar(), 2500)
    return () => {
      vivo.current = false
      clearInterval(t)
    }
  }, [tentar])

  return (
    <div className="bloqueio">
      <div className="bloqueio-caixa">
        <div className="bloqueio-marca">RAVEN</div>
        <div className="bloqueio-titulo">HUB A RELIGAR</div>
        <p className="bloqueio-texto">O corpo está a acender — a consola espera por ele.</p>
        <button
          type="button"
          className="acao-pill ciano"
          disabled={aTentar}
          onClick={() => void tentar()}
        >
          {aTentar ? "A TENTAR…" : "TENTAR AGORA"}
        </button>
        <div className="bloqueio-msg">
          {tentativa > 0
            ? `${tentativa} ${tentativa === 1 ? "tentativa" : "tentativas"} — à espera do hub em 8770.`
            : "à espera do hub em 8770."}
        </div>
        <p className="bloqueio-nota">
          a porta continua fechada: nada do conteúdo sai enquanto o hub não responder.
        </p>
      </div>
    </div>
  )
}
