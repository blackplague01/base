/**
 * Moldura de celular: a MESMA IA, chrome diferente.
 *
 * A barra lateral nao cabe em polegar; desce para uma barra inferior. As
 * areas sao as mesmas -- se a IA divergir entre desktop e app, viram dois
 * produtos para manter para sempre.
 */

import { CalendarDays, Radio, Settings, Sun, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { navegar, useRota } from './useRota'
import type { Badges } from './Sidebar'

export function BottomNav({ badges }: { badges: Badges }) {
  const rota = useRota()

  const itens: { area: string; rotulo: string; icone: ReactNode; badge?: number }[] = [
    { area: 'hoje', rotulo: 'Hoje', icone: <Sun size={18} />, badge: badges.hoje },
    { area: 'agenda', rotulo: 'Agenda', icone: <CalendarDays size={18} /> },
    { area: 'clientes', rotulo: 'Clientes', icone: <Users size={18} />, badge: badges.clientes },
    { area: 'mercurio', rotulo: 'Mercúrio', icone: <Radio size={18} />, badge: badges.mercurio },
    { area: 'ajustes', rotulo: 'Ajustes', icone: <Settings size={18} /> },
  ]

  return (
    <nav className="safe-area-bottom flex shrink-0 border-t border-line bg-panel md:hidden">
      {itens.map((item) => {
        const ligado = rota.area === item.area
        return (
          <button
            key={item.area}
            type="button"
            onClick={() => navegar(item.area)}
            className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 py-2 ${
              ligado ? 'text-accent' : 'text-muted'
            }`}
          >
            {item.icone}
            <span className="text-[10px]">{item.rotulo}</span>
            {!!item.badge && (
              <span className="absolute right-[20%] top-1 rounded-full bg-warn/25 px-1 text-[9px] tabular-nums text-warn">
                {item.badge}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
