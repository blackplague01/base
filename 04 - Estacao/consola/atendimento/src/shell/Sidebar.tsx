/**
 * Barra lateral: navegacao constante, estado volatil.
 *
 * O topo antes tentava ser as duas coisas (abas + token + proximo post). Aqui
 * a navegacao tem lugar proprio e nunca some. As areas ficam em tres blocos
 * com cor e acao propria -- e o que diferencia os dominios em vez de serem
 * itens iguais numa lista.
 */

import {
  CalendarDays,
  LayoutGrid,
  LayoutList,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { navegar, useRota } from './useRota'

export interface Badges {
  hoje: number
  clientes: number
  palacio: number
}

interface ItemNav {
  area: string
  vista?: string
  rotulo: string
  icone: ReactNode
  badge?: number
  alerta?: boolean
}

interface GrupoNav {
  titulo?: string
  cor?: string
  itens: ItemNav[]
}

export function Sidebar({ badges }: { badges: Badges }) {
  const rota = useRota()

  const grupos: GrupoNav[] = [
    {
      itens: [
        {
          area: 'hoje',
          rotulo: 'Hoje',
          icone: <Sun size={15} />,
          badge: badges.hoje,
          alerta: true,
        },
        {
          area: 'agenda',
          rotulo: 'Agenda',
          icone: <CalendarDays size={15} />,
          badge: badges.palacio,
          alerta: true,
        },
      ],
    },
    {
      titulo: 'Clientes',
      cor: 'var(--color-cat-sky)',
      itens: [
        {
          area: 'clientes',
          vista: 'lista',
          rotulo: 'Lista',
          icone: <LayoutList size={15} />,
          badge: badges.clientes,
        },
        { area: 'clientes', vista: 'quadro', rotulo: 'Quadro', icone: <LayoutGrid size={15} /> },
        { area: 'clientes', vista: 'financeiro', rotulo: 'Financeiro', icone: <Wallet size={15} /> },
      ],
    },
    {
      titulo: 'Sistema',
      cor: 'var(--color-cat-slate)',
      itens: [{ area: 'ajustes', rotulo: 'Ajustes', icone: <Settings size={15} /> }],
    },
  ]

  const ativo = (item: ItemNav) =>
    rota.area === item.area && (item.vista ? rota.vista === item.vista : true)

  return (
    <nav className="flex w-[212px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-line bg-panel px-2.5 py-3">
      <div className="px-2 pb-1 text-[15px] font-semibold tracking-tight">
        atendimento
      </div>

      {grupos.map((grupo, i) => (
        <div key={grupo.titulo ?? i} className="flex flex-col gap-0.5">
          {grupo.titulo && (
            <div
              className="flex items-center gap-1.5 px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: grupo.cor ?? 'var(--color-muted)' }}
            >
              <span className="h-[3px] w-[3px] rounded-full" style={{ background: grupo.cor }} />
              {grupo.titulo}
            </div>
          )}

          {grupo.itens.map((item) => {
            const ligado = ativo(item)
            return (
              <button
                key={`${item.area}/${item.vista ?? ''}`}
                type="button"
                onClick={() => navegar(item.area, item.vista)}
                className={`flex items-center gap-2 rounded-[7px] px-2 py-[5px] text-left transition ${
                  ligado
                    ? 'bg-panel2 text-txt'
                    : 'text-muted hover:bg-panel2/60 hover:text-txt'
                }`}
              >
                <span className={ligado ? 'text-accent' : ''}>{item.icone}</span>
                <span className="truncar flex-1">{item.rotulo}</span>
                {!!item.badge && (
                  <span
                    className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                      item.alerta
                        ? 'bg-warn/20 text-warn'
                        : 'bg-panel2 text-muted'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
