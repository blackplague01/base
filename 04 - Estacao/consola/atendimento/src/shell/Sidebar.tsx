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
  ChevronLeft,
  ChevronRight,
  Feather,
  Layers,
  LayoutGrid,
  LayoutList,
  Radio,
  Settings,
  Sun,
  Terminal,
  Wallet,
} from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { navegar, useRota } from './useRota'
import { usePreferenciasPainel } from '../features/hoje/preferenciasHoje'

export interface Badges {
  hoje: number
  clientes: number
  palacio: number
  mercurio?: number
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
  const { prefs, atualizarHoje } = usePreferenciasPainel()
  const [compactoLocal, setCompactoLocal] = useState<boolean | null>(null)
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
  const compactoIpad =
    compactoLocal ?? (typeof window !== 'undefined' && window.innerWidth < 1024 && prefs.sidebar_ipad === 'compacta')

  const alternarCompacto = () => {
    const proximo = !compactoIpad
    setCompactoLocal(proximo)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      atualizarHoje({ sidebar_ipad: proximo ? 'compacta' : 'expandida' })
    }
  }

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
      itens: [
        {
          area: 'mercurio',
          rotulo: 'Agentes',
          icone: <Radio size={15} />,
          badge: badges.mercurio,
          alerta: (badges.mercurio ?? 0) > 0,
        },
        { area: 'ajustes', rotulo: 'Ajustes', icone: <Settings size={15} /> },
      ],
    },
  ]

  const ativo = (item: ItemNav) =>
    rota.area === item.area && (item.vista ? rota.vista === item.vista : true)

  return (
    <nav
      className={`relative z-30 flex shrink-0 flex-col gap-5 overflow-visible border-r border-line bg-panel py-3 transition-all ${
        compactoIpad ? 'w-[60px] items-center px-1.5' : 'w-[212px] px-2.5'
      }`}
    >
      <div
        className={`flex items-center pb-1 ${
          compactoIpad ? 'w-full justify-center' : 'justify-between px-2'
        }`}
      >
        {!compactoIpad && (
          <span className="text-[15px] font-semibold tracking-tight">atendimento</span>
        )}
        <button
          type="button"
          onClick={alternarCompacto}
          className="rounded-[6px] border border-line/70 p-1 text-muted hover:border-accent hover:text-txt"
          title={compactoIpad ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          aria-label={compactoIpad ? 'Expandir menu lateral' : 'Recolher menu lateral'}
        >
          {compactoIpad ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>
      </div>

      {grupos.map((grupo, i) => (
        <div key={grupo.titulo ?? i} className="flex w-full flex-col gap-0.5">
          {grupo.titulo && !compactoIpad && (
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
            if (item.area === 'agenda') {
              if (item.area === 'mercurio') {
              return (
                <div
                  key="agentes"
                  className="relative flex flex-col"
                  onMouseEnter={abrirCascataAgentes}
                  onMouseLeave={agendarFecharAgentes}
                >
                  {cascataAgentes && (
                    <div
                      onMouseEnter={abrirCascataAgentes}
                      onMouseLeave={agendarFecharAgentes}
                      className="absolute bottom-full left-0 z-50 w-full min-w-[205px] pb-1.5"
                    >
                      <div className="flex flex-col gap-1 rounded-[10px] border border-accent/40 bg-panel p-1.5 shadow-2xl">
                        <button
                          type="button"
                          onClick={() => fecharAgentesAoClicar('painel')}
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'mercurio' && rota.vista !== 'debug' && rota.vista !== 'raven'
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
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'mercurio' && rota.vista === 'debug'
                              ? 'bg-accent/15 font-semibold text-accent'
                              : 'text-txt hover:bg-panel2'
                          }`}
                        >
                          <Terminal size={13} className="text-warn" />
                          <span>Mercúrio · Debug &amp; Tráfego</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fecharAgentesAoClicar('raven')}
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'mercurio' && rota.vista === 'raven'
                              ? 'bg-accent2/15 font-semibold text-accent2'
                              : 'text-txt hover:bg-panel2'
                          }`}
                        >
                          <Feather size={13} className="text-accent2" />
                          <span>Raven · Debug &amp; Sistema</span>
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setCascataAgentes((v) => !v)}
                    title={compactoIpad ? item.rotulo : undefined}
                    className={`relative flex items-center rounded-[7px] text-left transition ${
                      compactoIpad
                        ? 'min-h-[38px] justify-center px-2 py-2'
                        : 'gap-2 px-2 py-[5px]'
                    } ${
                      ligado
                        ? 'bg-panel2 text-txt'
                        : 'text-muted hover:bg-panel2/60 hover:text-txt'
                    }`}
                  >
                    <span className={ligado ? 'text-accent' : ''}>{item.icone}</span>
                    {!compactoIpad && <span className="truncar flex-1">{item.rotulo}</span>}
                    {!!item.badge && !compactoIpad && (
                      <span
                        className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                          item.alerta ? 'bg-warn/20 text-warn' : 'bg-panel2 text-muted'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </div>
              )
            }
            return (
                <div
                  key="agenda"
                  className="relative flex flex-col"
                  onMouseEnter={abrirCascata}
                  onMouseLeave={agendarFecharCascata}
                >
                  {cascataAgenda && (
                    <div
                      onMouseEnter={abrirCascata}
                      onMouseLeave={agendarFecharCascata}
                      className="absolute bottom-full left-0 z-50 w-full min-w-[176px] pb-1.5"
                    >
                      <div className="flex flex-col gap-1 rounded-[10px] border border-accent/40 bg-panel p-1.5 shadow-2xl">
                        <button
                          type="button"
                          onClick={() => fecharAoClicar('posts')}
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'agenda' && rota.vista === 'posts'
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
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'agenda' && rota.vista !== 'posts'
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
                    title={compactoIpad ? item.rotulo : undefined}
                    className={`relative flex items-center rounded-[7px] text-left transition ${
                      compactoIpad
                        ? 'min-h-[38px] justify-center px-2 py-2'
                        : 'gap-2 px-2 py-[5px]'
                    } ${
                      ligado
                        ? 'bg-panel2 text-txt'
                        : 'text-muted hover:bg-panel2/60 hover:text-txt'
                    }`}
                  >
                    <span className={ligado ? 'text-accent' : ''}>{item.icone}</span>
                    {!compactoIpad && <span className="truncar flex-1">{item.rotulo}</span>}
                    {!!item.badge && !compactoIpad && (
                      <span className="rounded-full bg-warn/20 px-1.5 text-[11px] tabular-nums text-warn">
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
                  key="agentes"
                  className="relative flex flex-col"
                  onMouseEnter={abrirCascataAgentes}
                  onMouseLeave={agendarFecharAgentes}
                >
                  {cascataAgentes && (
                    <div
                      onMouseEnter={abrirCascataAgentes}
                      onMouseLeave={agendarFecharAgentes}
                      className="absolute bottom-full left-0 z-50 w-full min-w-[205px] pb-1.5"
                    >
                      <div className="flex flex-col gap-1 rounded-[10px] border border-accent/40 bg-panel p-1.5 shadow-2xl">
                        <button
                          type="button"
                          onClick={() => fecharAgentesAoClicar('painel')}
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'mercurio' && rota.vista !== 'debug' && rota.vista !== 'raven'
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
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'mercurio' && rota.vista === 'debug'
                              ? 'bg-accent/15 font-semibold text-accent'
                              : 'text-txt hover:bg-panel2'
                          }`}
                        >
                          <Terminal size={13} className="text-warn" />
                          <span>Mercúrio · Debug &amp; Tráfego</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fecharAgentesAoClicar('raven')}
                          className={`flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] transition ${
                            rota.area === 'mercurio' && rota.vista === 'raven'
                              ? 'bg-accent2/15 font-semibold text-accent2'
                              : 'text-txt hover:bg-panel2'
                          }`}
                        >
                          <Feather size={13} className="text-accent2" />
                          <span>Raven · Debug &amp; Sistema</span>
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setCascataAgentes((v) => !v)}
                    title={compactoIpad ? item.rotulo : undefined}
                    className={`relative flex items-center rounded-[7px] text-left transition ${
                      compactoIpad
                        ? 'min-h-[38px] justify-center px-2 py-2'
                        : 'gap-2 px-2 py-[5px]'
                    } ${
                      ligado
                        ? 'bg-panel2 text-txt'
                        : 'text-muted hover:bg-panel2/60 hover:text-txt'
                    }`}
                  >
                    <span className={ligado ? 'text-accent' : ''}>{item.icone}</span>
                    {!compactoIpad && <span className="truncar flex-1">{item.rotulo}</span>}
                    {!!item.badge && !compactoIpad && (
                      <span
                        className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                          item.alerta ? 'bg-warn/20 text-warn' : 'bg-panel2 text-muted'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </div>
              )
            }
            return (
              <button
                key={`${item.area}/${item.vista ?? ''}`}
                type="button"
                onClick={() => navegar(item.area, item.vista)}
                title={compactoIpad ? item.rotulo : undefined}
                className={`relative flex items-center rounded-[7px] text-left transition ${
                  compactoIpad
                    ? 'min-h-[38px] justify-center px-2 py-2'
                    : 'gap-2 px-2 py-[5px]'
                } ${
                  ligado
                    ? 'bg-panel2 text-txt'
                    : 'text-muted hover:bg-panel2/60 hover:text-txt'
                }`}
              >
                <span className={ligado ? 'text-accent' : ''}>{item.icone}</span>
                {!compactoIpad && <span className="truncar flex-1">{item.rotulo}</span>}
                {!!item.badge && !compactoIpad && (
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
                {!!item.badge && compactoIpad && (
                  <span
                    className={`absolute right-1 top-1 h-2 w-2 rounded-full ${
                      item.alerta ? 'bg-warn' : 'bg-accent'
                    }`}
                  />
                )}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
