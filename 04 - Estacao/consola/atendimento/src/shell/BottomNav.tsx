/**
 * Moldura de celular: a MESMA IA, chrome diferente.
 *
 * A barra lateral nao cabe em polegar; desce para uma barra inferior. As
 * areas sao as mesmas -- se a IA divergir entre desktop e app, viram dois
 * produtos para manter para sempre.
 */

import { CalendarDays, Layers, Radio, Settings, Sun, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { navegar, useRota } from './useRota'
import type { Badges } from './Sidebar'

export function BottomNav({ badges }: { badges: Badges }) {
  const rota = useRota()
  const [cascataAgenda, setCascataAgenda] = useState(false)

  const itens: { area: string; rotulo: string; icone: ReactNode; badge?: number }[] = [
    { area: 'hoje', rotulo: 'Hoje', icone: <Sun size={18} />, badge: badges.hoje },
    { area: 'agenda', rotulo: 'Agenda', icone: <CalendarDays size={18} />, badge: badges.palacio },
    { area: 'clientes', rotulo: 'Clientes', icone: <Users size={18} />, badge: badges.clientes },
    { area: 'mercurio', rotulo: 'Mercúrio', icone: <Radio size={18} />, badge: badges.mercurio },
    { area: 'ajustes', rotulo: 'Ajustes', icone: <Settings size={18} /> },
  ]

  return (
    <nav className="safe-area-bottom relative flex shrink-0 border-t border-line bg-panel md:hidden">
      {itens.map((item) => {
        const ligado = rota.area === item.area
        if (item.area === 'agenda') {
          return (
            <div
              key={item.area}
              className="relative flex flex-1"
              onMouseEnter={() => setCascataAgenda(true)}
              onMouseLeave={() => setCascataAgenda(false)}
            >
              {cascataAgenda && (
                <div className="absolute bottom-full left-1/2 z-50 mb-2 flex w-40 -translate-x-1/2 flex-col gap-1 rounded-[10px] border border-accent/40 bg-panel p-1.5 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      navegar('agenda', 'posts')
                      setCascataAgenda(false)
                    }}
                    className={`flex items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[11.5px] transition ${
                      ligado && rota.vista === 'posts'
                        ? 'bg-accent/15 font-semibold text-accent'
                        : 'text-txt hover:bg-panel2'
                    }`}
                  >
                    <Layers size={13} className="text-accent" />
                    <span>Posts &amp; Tarefas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navegar('agenda', 'sessoes')
                      setCascataAgenda(false)
                    }}
                    className={`flex items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[11.5px] transition ${
                      ligado && rota.vista !== 'posts'
                        ? 'bg-accent/15 font-semibold text-accent'
                        : 'text-txt hover:bg-panel2'
                    }`}
                  >
                    <CalendarDays size={13} className="text-accent2" />
                    <span>Sessões</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setCascataAgenda((v) => !v)}
                className={`relative flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 py-2 ${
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
            </div>
          )
        }
        return (
          <button
            key={item.area}
            type="button"
            onClick={() => {
              setCascataAgenda(false)
              navegar(item.area)
            }}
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
