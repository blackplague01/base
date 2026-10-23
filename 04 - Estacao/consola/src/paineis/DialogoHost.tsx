import { useEffect, useRef, useState } from "react"
import { responder, useDialogo, type PedidoDialogo } from "../lib/dialogo"

/**
 * O anfitrião dos diálogos. Vive uma vez, fora das páginas, para a consola, o
 * Admin e a Agenda usarem o mesmo overlay. Sem `window.confirm`/`prompt`.
 */
export function DialogoHost() {
  const pedido = useDialogo()
  if (!pedido) return null
  return (
    <DialogoConteudo
      key={`${pedido.titulo}|${pedido.valor ?? ""}|${pedido.opcoes?.length ?? 0}`}
      pedido={pedido}
    />
  )
}

function DialogoConteudo({ pedido }: { pedido: PedidoDialogo }) {
  const [valor, setValor] = useState(pedido.valor ?? "")
  const valorRef = useRef(pedido.valor ?? "")
  const inputRef = useRef<HTMLInputElement | null>(null)
  const confirmarRef = useRef<HTMLButtonElement | null>(null)

  const definirValor = (v: string) => {
    valorRef.current = v
    setValor(v)
  }

  useEffect(() => {
    const t = setTimeout(() => {
      if (pedido.tipo === "perguntar") inputRef.current?.focus()
      else confirmarRef.current?.focus()
    }, 30)

    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault()
        responder(null)
      } else if (ev.key === "Enter" && !ev.shiftKey) {
        const alvo = ev.target as HTMLElement | null
        if (alvo?.tagName === "TEXTAREA") return
        ev.preventDefault()
        responder(pedido.tipo === "perguntar" ? valorRef.current : true)
      }
    }
    window.addEventListener("keydown", aoTeclar)
    return () => {
      clearTimeout(t)
      window.removeEventListener("keydown", aoTeclar)
    }
  }, [pedido])

  const cancelar = () => responder(null)
  const confirmar = () =>
    responder(pedido.tipo === "perguntar" ? valor : true)

  return (
    <div
      className="dialogo-overlay"
      role="presentation"
      onMouseDown={(ev) => {
        if (ev.target === ev.currentTarget) cancelar()
      }}
    >
      <div
        className={"dialogo" + (pedido.perigo ? " perigo" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogo-titulo"
      >
        <div className="dialogo-topo">
          <h2 id="dialogo-titulo" className="dialogo-titulo">
            {pedido.titulo}
          </h2>
          <button
            type="button"
            className="dialogo-fechar"
            onClick={cancelar}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        {pedido.mensagem ? (
          <p className="dialogo-mensagem">{pedido.mensagem}</p>
        ) : null}

        {pedido.tipo === "perguntar" ? (
          <>
            {pedido.opcoes && pedido.opcoes.length > 0 ? (
              <div className="dialogo-opcoes" role="listbox" aria-label="Opções">
                {pedido.opcoes.map((o) => (
                  <button
                    key={o.valor || "__sem"}
                    type="button"
                    role="option"
                    aria-selected={valor === o.valor}
                    className={
                      "dialogo-opcao" + (valor === o.valor ? " ativa" : "")
                    }
                    onClick={() => definirValor(o.valor)}
                  >
                    {o.rotulo}
                  </button>
                ))}
              </div>
            ) : null}
            <input
              ref={inputRef}
              className="dialogo-input"
              value={valor}
              placeholder={pedido.placeholder}
              onChange={(ev) => definirValor(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") {
                  ev.preventDefault()
                  responder(valor)
                }
              }}
            />
            {pedido.opcoes && pedido.opcoes.length > 0 ? (
              <p className="dialogo-dica">
                Escolhe uma pasta existente ou escreve um nome novo.
              </p>
            ) : null}
          </>
        ) : null}

        <div className="dialogo-acoes">
          <button type="button" className="dialogo-btn" onClick={cancelar}>
            {pedido.cancelar ?? "Cancelar"}
          </button>
          <button
            ref={confirmarRef}
            type="button"
            className={
              "dialogo-btn primario" + (pedido.perigo ? " perigo" : "")
            }
            onClick={confirmar}
          >
            {pedido.confirmar ?? "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  )
}
