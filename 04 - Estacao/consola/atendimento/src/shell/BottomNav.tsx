/**
 * Moldura de celular: a MESMA arquitetura de casas, chrome adaptado ao polegar.
 *
 * Mantem 5 botoes diretos (Hoje + as 4 Casas: Clientes, Palco, Mesa, Dia).
 * O acesso a Sistema fica no icone de engrenagem da Topbar no mobile.
 */

import {
  CalendarCheck2,
  MessageSquareText,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { navegar, useRota } from './useRota'
import type { Badges } from './Sidebar'

export function BottomNav({ badges }: { badges: Badges }) {
  const rota = useRota()

  const itens: { area: string; vista?: string; rotulo: string; icone: ReactNode; badge?: number }[] = [
    { area: 'hoje', rotulo: 'Hoje', icone: <Sun size={18} />, badge: badges.hoje },
    { area: 'clientes', vista: 'lista', rotulo: 'Clientes', icone: <Users size={18} />, badge: badges.clientes },
    { area: 'palco', rotulo: 'Palco', icone: <Sparkles size={18} /> },
    { area: 'mesa', rotulo: 'Mesa', icone: <MessageSquareText size={18} />, badge: badges.mercurio },
    { area: 'dia', rotulo: 'Dia', icone: <CalendarCheck2 size={18} />, badge: badges.palacio },
  ]

  return (
    <nav className="safe-area-bottom relative flex shrink-0 border-t border-line bg-panel md:hidden">
      {itens.map((item) => {
        const ligado = rota.area === item.area
        return (
          <button
            key={item.area}
            type="button"
            onClick={() => navegar(item.area, item.vista)}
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
