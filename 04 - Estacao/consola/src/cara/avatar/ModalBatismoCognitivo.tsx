import { useEffect, useState } from "react"
import { higienizarNomeGesto } from "./higienizarGesto"

export interface DadosBatismo {
  nome: string
  intencao: string
  gatilhos: string
}

interface ModalBatismoCognitivoProps {
  ossos: number
  onConfirmar: (dados: DadosBatismo) => Promise<void>
  onDescartar: () => void
  salvando: boolean
}

export function ModalBatismoCognitivo({
  ossos,
  onConfirmar,
  onDescartar,
  salvando,
}: ModalBatismoCognitivoProps) {
  const [nomeCru, setNomeCru] = useState("")
  const [intencao, setIntencao] = useState("")
  const [gatilhos, setGatilhos] = useState("")
  const [erro, setErro] = useState<string | null>(null)

  const nomeId = higienizarNomeGesto(nomeCru)

  useEffect(() => {
    const lidarTeclado = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !salvando) {
        onDescartar()
      }
    }
    window.addEventListener("keydown", lidarTeclado)
    return () => {
      window.removeEventListener("keydown", lidarTeclado)
    }
  }, [onDescartar, salvando])

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nomeId) {
      setErro("Defina um identificador válido para o gesto.")
      return
    }
    setErro(null)
    await onConfirmar({
      nome: nomeId,
      intencao: intencao.trim(),
      gatilhos: gatilhos.trim(),
    })
  }

  return (
    <div
      className="modal-batismo-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !salvando) {
          onDescartar()
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-batismo-titulo"
    >
      <div className="modal-batismo-caixa">
        <header className="modal-batismo-topo">
          <h2 id="modal-batismo-titulo" className="modal-batismo-titulo">
            BATISMO COGNITIVO DA POSE
          </h2>
          <p className="modal-batismo-sub">
            {ossos} ossos mapeados · Pose em ensaio dinâmico no corpo da Raven
          </p>
        </header>

        <form onSubmit={submeter} className="modal-batismo-corpo">
          <div className="modal-batismo-campo">
            <label htmlFor="batismo-nome">
              Nome do Gesto (ID Técnico):
            </label>
            <input
              id="batismo-nome"
              type="text"
              autoFocus
              placeholder="ex.: reverencia_sombria"
              value={nomeCru}
              onChange={(e) => {
                setNomeCru(e.target.value)
                if (erro) setErro(null)
              }}
              disabled={salvando}
              required
            />
            <span className="modal-batismo-ajuda">
              Será invocado via tag:{" "}
              <code>{nomeId ? `[ANIM:${nomeId}]` : "[ANIM:<nome>]"}</code>
            </span>
          </div>

          <div className="modal-batismo-campo">
            <label htmlFor="batismo-intencao">
              Significado / Emoção (Alma do Gesto):
            </label>
            <textarea
              id="batismo-intencao"
              rows={3}
              placeholder="O que este gesto expressa? (ex.: Reverência solene e respeitosa ao receber o Criador)"
              value={intencao}
              onChange={(e) => setIntencao(e.target.value)}
              disabled={salvando}
            />
            <span className="modal-batismo-ajuda">
              Gravado na memória da Raven para orientar sua compreensão e intenção corporal.
            </span>
          </div>

          <div className="modal-batismo-campo">
            <label htmlFor="batismo-gatilhos">
              Gatilhos de Diálogo (Quando Usar):
            </label>
            <input
              id="batismo-gatilhos"
              type="text"
              placeholder="ex.: Ao recepcionar Elias, em juramentos ou diálogos formais"
              value={gatilhos}
              onChange={(e) => setGatilhos(e.target.value)}
              disabled={salvando}
            />
            <span className="modal-batismo-ajuda">
              Contextos de diálogo em que a LLM deve evocar este movimento.
            </span>
          </div>

          {erro ? <div className="modal-batismo-erro">{erro}</div> : null}

          <footer className="modal-batismo-acoes">
            <button
              type="button"
              className="modal-batismo-btn-cancelar"
              onClick={onDescartar}
              disabled={salvando}
            >
              Descartar
            </button>
            <button
              type="submit"
              className="modal-batismo-btn-salvar"
              disabled={salvando || !nomeId}
            >
              {salvando ? "A cristalizar…" : "Cristalizar no Palácio"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}
