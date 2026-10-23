/**
 * Barra superior: so estado global. Nada de navegacao aqui.
 *
 * A fila do atendimento -- abertos, vencidos, sessoes de hoje, tray e
 * retoques -- e o que muda sozinho e precisa estar visivel o tempo todo.
 */

import {
  AlertTriangle,
  CalendarDays,
  Clock,
  RefreshCw,
  RotateCcw,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { AtendimentoStatus } from '../types/api'

export function Topbar({
  status,
  carregando,
  aoRecarregar,
}: {
  status?: AtendimentoStatus
  carregando: boolean
  aoRecarregar: () => void
}) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
      <span className="shrink-0 text-[12px] font-semibold">Atendimento</span>

      <div className="flex min-w-0 items-center gap-3 overflow-x-auto">
        <Indicador
          icone={<Users size={13} />}
          valor={status?.abertos ?? 0}
          rotulo="em aberto"
        />
        <Indicador
          icone={<AlertTriangle size={13} />}
          valor={status?.vencidos ?? 0}
          rotulo="a falar"
          alerta={(status?.vencidos ?? 0) > 0}
        />
        <Indicador
          icone={<CalendarDays size={13} />}
          valor={status?.sessoes_hoje ?? 0}
          rotulo="hoje"
        />
        <Indicador
          icone={<Clock size={13} />}
          valor={status?.a_agendar ?? 0}
          rotulo="a agendar"
          alerta={(status?.a_agendar ?? 0) > 0}
        />
        <Indicador
          icone={<RotateCcw size={13} />}
          valor={status?.retoques ?? 0}
          rotulo="retoques"
          alerta={(status?.retoques ?? 0) > 0}
        />
        <Indicador
          icone={<AlertTriangle size={13} />}
          valor={status?.palacio_atrasados ?? 0}
          rotulo="palácio atrasado"
          alerta={(status?.palacio_atrasados ?? 0) > 0}
        />
        <span className="shrink-0 whitespace-nowrap text-[11px] text-muted">
          {status?.horas_por_dia ?? 0}h/dia
        </span>
      </div>

      <button
        type="button"
        onClick={aoRecarregar}
        className="ml-auto shrink-0 rounded-[8px] border border-line bg-panel px-2 py-1.5 text-muted hover:text-txt"
        title="Recarregar"
        aria-label="Recarregar"
      >
        <RefreshCw size={13} className={carregando ? 'animate-spin' : ''} />
      </button>
    </header>
  )
}

function Indicador({
  icone,
  valor,
  rotulo,
  alerta,
}: {
  icone: ReactNode
  valor: number
  rotulo: string
  alerta?: boolean
}) {
  return (
    <span className="flex shrink-0 items-baseline gap-1 text-[12px]">
      <span className={alerta ? 'text-warn' : 'text-muted'}>{icone}</span>
      <b className={`tabular-nums ${alerta ? 'text-warn' : 'text-txt'}`}>{valor}</b>
      <span className="whitespace-nowrap text-[11px] text-muted">{rotulo}</span>
    </span>
  )
}
