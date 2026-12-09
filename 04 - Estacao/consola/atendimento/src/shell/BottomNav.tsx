/**
 * Moldura de celular: a MESMA IA, chrome diferente.
 *
 * A barra lateral nao cabe em polegar; desce para uma barra inferior. As
 * areas sao as mesmas -- se a IA divergir entre desktop e app, viram dois
 * produtos para manter para sempre.
 */

import { CalendarDays, Feather, Layers, Radio, Settings, Sun, Terminal, Users } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { navegar, useRota } from './useRota'
import type { Badges } from './Sidebar'

export function BottomNav({ badges }: { badges: Badges }) {
  const rota = useRota()
  const [cascataAgenda, setCascataAgenda] = useState(false)
  const [cascataAgentes, setCascataAgentes] = useState(false)
  const fecharTimer = useRef<number | null>(null)
  const fecharAgentesTimer = useRef<number | null>(null)
  const bloqueioReabrirAte = useRef<number>(0)
  const bloqueioAgentesAte = useRef<number>(0)

  const abrirCascata = () => {
    if (Date.now() < bloqueioReabrirAte.current) return
    if (fecharTimer.current) {
      window.clearTimeout(fecharTimer.current)
      fecharTimer.current = null
    }
    setCascataAgentes(false)
    setCascataAgenda(true)
  }

  const agendarFecharCascata = () => {
    if (fecharTimer.current) window.clearTimeout(fecharTimer.current)
    fecharTimer.current = window.setTimeout(() => setCascataAgenda(false), 240)
  }

  const fecharAoClicar = (destinoVista: 'posts' | 'sessoes') => {
    if (fecharTimer.current) {
      window.clearTimeout(fecharTimer.current)
      fecharTimer.current = null
    }
    bloqueioReabrirAte.current = Date.now() + 350
    setCascataAgenda(false)
    navegar('agenda', destinoVista)
  }

  const abrirCascataAgentes = () => {
    if (Date.now() < bloqueioAgentesAte.current) return
    if (fecharAgentesTimer.current) {
      window.clearTimeout(fecharAgentesTimer.current)
      fecharAgentesTimer.current = null
    }
    setCascataAgenda(false)
    setCascataAgentes(true)
  }

  const agendarFecharAgentes = () => {
    if (fecharAgentesTimer.current) window.clearTimeout(fecharAgentesTimer.current)
    fecharAgentesTimer.current = window.setTimeout(() => setCascataAgentes(false), 240)
  }

  const fecharAgentesAoClicar = (destinoVista: 'painel' | 'debug' | 'raven') => {
    if (fecharAgentesTimer.current) {
      window.clearTimeout(fecharAgentesTimer.current)
      fecharAgentesTimer.current = null
    }
    bloqueioAgentesAte.current = Date.now() + 350
    setCascataAgentes(false)
    navegar('mercurio', destinoVista)
  }

  const itens: { area: string; rotulo: string; icone: ReactNode; badge?: number }[] = [
    { area: 'hoje', rotulo: 'Hoje', icone: <Sun size={18} />, badge: badges.hoje },
    { area: 'agenda', rotulo: 'Agenda', icone: <CalendarDays size={18} />, badge: badges.palacio },
    { area: 'clientes', rotulo: 'Clientes', icone: <Users size={18} />, badge: badges.clientes },
    { area: 'mercurio', rotulo: 'Agentes', icone: <Radio size={18} />, badge: badges.mercurio },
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
              onMouseEnter={abrirCascata}
              onMouseLeave={agendarFecharCascata}
            >
              {cascataAgenda && (
                <div
                  onMouseEnter={abrirCascata}
                  onMouseLeave={agendarFecharCascata}
                  className="absolute bottom-full left-1/2 z-50 w-44 -translate-x-1/2 pb-1.5"
                >
                  <div className="flex flex-col gap-1 rounded-[10px] border border-accent/40 bg-panel p-1.5 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => fecharAoClicar('posts')}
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
                    onClick={() => fecharAoClicar('sessoes')}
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
        if (item.area === 'mercurio') {
          return (
            <div
              key={item.area}
              className="relative flex flex-1"
              onMouseEnter={abrirCascataAgentes}
              onMouseLeave={agendarFecharAgentes}
            >
              {cascataAgentes && (
                <div
                  onMouseEnter={abrirCascataAgentes}
                  onMouseLeave={agendarFecharAgentes}
                  className="absolute bottom-full right-0 z-50 w-48 pb-1.5"
                >
                  <div className="flex flex-col gap-1 rounded-[10px] border border-accent/40 bg-panel p-1.5 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => fecharAgentesAoClicar('painel')}
                      className={`flex items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[11.5px] transition ${
                        ligado && rota.vista !== 'debug' && rota.vista !== 'raven'
                          ? 'bg-accent/15 font-semibold text-accent'
                          : 'text-txt hover:bg-panel2'
                      }`}
                    >
                      <Radio size={13} className="text-accent" />
                      <span>Mercúrio · Painel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fecharAgentesAoClicar('debug')}
                      className={`flex items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[11.5px] transition ${
                        ligado && rota.vista === 'debug'
                          ? 'bg-accent/15 font-semibold text-accent'
                          : 'text-txt hover:bg-panel2'
                      }`}
                    >
                      <Terminal size={13} className="text-warn" />
                      <span>Mercúrio · Debug</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fecharAgentesAoClicar('raven')}
                      className={`flex items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[11.5px] transition ${
                        ligado && rota.vista === 'raven'
                          ? 'bg-accent2/15 font-semibold text-accent2'
                          : 'text-txt hover:bg-panel2'
                      }`}
                    >
                      <Feather size={13} className="text-accent2" />
                      <span>Raven · Debug</span>
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setCascataAgentes((v) => !v)}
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
              setCascataAgentes(false)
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
