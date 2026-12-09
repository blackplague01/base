import { Feather, Settings, Terminal } from 'lucide-react'
import { navegar } from '../../shell/useRota'
import type { AtendimentoStatus } from '../../types/api'
import { Ajustes } from '../ajustes/Ajustes'
import { Mercurio } from '../mercurio/Mercurio'

/**
 * Área Sistema (#/sistema, #/sistema/mercurio, #/sistema/raven):
 * reúne Ajustes e depuração da Ponte / Raven sem misturar com operação.
 */
export function Sistema({
  vista,
  status,
  aoAtualizarClientes,
}: {
  vista: string
  status?: AtendimentoStatus
  aoAtualizarClientes?: () => void
}) {
  const aba = vista === 'mercurio' || vista === 'raven' ? vista : 'ajustes'

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-panel px-4 py-2 text-[12px]">
        <button
          type="button"
          onClick={() => navegar('sistema')}
          className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 transition ${
            aba === 'ajustes'
              ? 'bg-panel2 font-semibold text-txt'
              : 'text-muted hover:text-txt'
          }`}
        >
          <Settings size={13} />
          Ajustes
        </button>
        <button
          type="button"
          onClick={() => navegar('sistema', 'mercurio')}
          className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 transition ${
            aba === 'mercurio'
              ? 'bg-panel2 font-semibold text-warn'
              : 'text-muted hover:text-txt'
          }`}
        >
          <Terminal size={13} />
          Debug Mercúrio
        </button>
        <button
          type="button"
          onClick={() => navegar('sistema', 'raven')}
          className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 transition ${
            aba === 'raven'
              ? 'bg-panel2 font-semibold text-accent2'
              : 'text-muted hover:text-txt'
          }`}
        >
          <Feather size={13} />
          Debug Raven
        </button>
      </div>

      {aba === 'ajustes' && <Ajustes status={status} />}
      {aba === 'mercurio' && (
        <Mercurio vistaForcada="debug" aoAtualizarClientes={aoAtualizarClientes} />
      )}
      {aba === 'raven' && (
        <Mercurio vistaForcada="raven" aoAtualizarClientes={aoAtualizarClientes} />
      )}
    </div>
  )
}
