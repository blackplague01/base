/**
 * Barra superior: so estado global. Nada de navegacao aqui.
 *
 * A fila do atendimento -- abertos, vencidos, sessoes de hoje, tray e
 * retoques -- e o que muda sozinho e precisa estar visivel o tempo todo.
 */

import { useState } from 'react'
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Smartphone,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { AtendimentoStatus } from '../types/api'
import { ModalAparencia } from '../lib/ModuloAparencia'
import { ModalAcessoCelular } from './AcessoCelular'
import { navegar } from './useRota'

export function Topbar({
  status,
  carregando,
  aoRecarregar,
  aoAbrirBusca,
  urgentes = 0,
}: {
  status?: AtendimentoStatus
  carregando: boolean
  aoRecarregar: () => void
  aoAbrirBusca?: () => void
  urgentes?: number
}) {
  const [modalAparencia, setModalAparencia] = useState(false)
  const [modalCelular, setModalCelular] = useState(false)

  return (
    <header className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-panel px-4 py-1">
      <span className="shrink-0 text-[12px] font-semibold">Atendimento</span>

      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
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
        {urgentes > 0 && (
          <button
            type="button"
            onClick={() => navegar('mercurio')}
            className="flex shrink-0 items-center gap-1 rounded-full bg-err/15 px-2 py-0.5 text-[11px] font-semibold text-err hover:bg-err/25"
            title="Chamados urgentes ou de prioridade em aberto na Ponte Mercúrio"
          >
            <AlertTriangle size={12} />
            <span>{urgentes} urgente{urgentes > 1 ? 's' : ''}</span>
          </button>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1.5 shrink-0">
        {aoAbrirBusca && (
          <button
            type="button"
            onClick={aoAbrirBusca}
            className="rounded-[8px] border border-line bg-panel px-2 py-1.5 text-muted hover:text-txt hover:border-accent transition-colors"
            title="Busca rápida (Ctrl+K)"
            aria-label="Busca rápida"
          >
            <Search size={13} />
          </button>
        )}

        <button
          type="button"
          onClick={() => setModalCelular(true)}
          className="inline-flex items-center gap-1 rounded-[8px] border border-line bg-panel px-2 py-1.5 text-[11px] text-muted hover:text-accent hover:border-accent transition-colors"
          title="Caminho para abrir o Atendimento no celular (Tailscale / Wi-Fi)"
          aria-label="Abrir Atendimento no celular"
        >
          <Smartphone size={13} />
          <span className="hidden sm:inline">Celular</span>
        </button>

        <button
          type="button"
          onClick={() => setModalAparencia(true)}
          className="rounded-[8px] border border-line bg-panel px-2 py-1.5 text-muted hover:text-accent hover:border-accent transition-colors"
          title="Personalizar Tema & Aparência"
          aria-label="Personalizar Tema & Aparência"
        >
          <Palette size={13} />
        </button>

        <button
          type="button"
          onClick={() => navegar('sistema')}
          className="rounded-[8px] border border-line bg-panel px-2 py-1.5 text-muted hover:text-txt hover:border-accent transition-colors md:hidden"
          title="Sistema & Ajustes"
          aria-label="Sistema e Ajustes"
        >
          <Settings size={13} />
        </button>

        <button
          type="button"
          onClick={aoRecarregar}
          className="rounded-[8px] border border-line bg-panel px-2 py-1.5 text-muted hover:text-txt transition-colors"
          title="Recarregar"
          aria-label="Recarregar"
        >
          <RefreshCw size={13} className={carregando ? 'animate-spin' : ''} />
        </button>
      </div>

      <ModalAparencia aberto={modalAparencia} aoFechar={() => setModalAparencia(false)} />
      <ModalAcessoCelular aberto={modalCelular} aoFechar={() => setModalCelular(false)} status={status} />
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
