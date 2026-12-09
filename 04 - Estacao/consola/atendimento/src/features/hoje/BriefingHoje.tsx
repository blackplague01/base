import {
  AlertTriangle,
  CalendarDays,
  MessageCircle,
  Radio,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { dinheiro } from '../../lib/format'
import type { PreferenciasHoje } from './preferenciasHoje'

export type FiltroFocoHoje = 'tudo' | 'urgente' | 'estudio' | 'palacio' | 'mercurio'

interface BriefingProps {
  prefs: PreferenciasHoje
  filtro: FiltroFocoHoje
  aoMudarFiltro: (f: FiltroFocoHoje) => void
  vencidosCount: number
  toquesHoje: number
  sessoesHojeCount: number
  horasHoje: number
  horasPorDia: number
  aAgendarCount: number
  palacioAbertasCount: number
  palacioAtrasadasCount: number
  urgentesMercurio: number
  pendentesMercurio: number
  valorAReceber: number
  valorSemana: number
  aoPersonalizar: () => void
  aoAbrirBusca?: () => void
  aoIrParaBloco: (bloco: string) => void
}

function saudacaoPorHora(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia, Marcus'
  if (h < 18) return 'Boa tarde, Marcus'
  return 'Boa noite, Marcus'
}

export function BriefingHoje({
  prefs,
  filtro,
  aoMudarFiltro,
  vencidosCount,
  toquesHoje,
  sessoesHojeCount,
  horasHoje,
  horasPorDia,
  aAgendarCount,
  palacioAbertasCount,
  palacioAtrasadasCount,
  urgentesMercurio,
  pendentesMercurio,
  valorAReceber,
  valorSemana,
  aoPersonalizar,
  aoAbrirBusca,
  aoIrParaBloco,
}: BriefingProps) {
  const ehDiaDeTatuar = sessoesHojeCount > 0
  const metaPct = Math.min(100, Math.round((toquesHoje / Math.max(1, prefs.meta_contatos_dia)) * 100))
  const filtros: { id: FiltroFocoHoje; rotulo: string; badge?: number }[] = [
    { id: 'tudo', rotulo: 'Tudo' },
    { id: 'urgente', rotulo: 'Urgente', badge: urgentesMercurio + vencidosCount },
    { id: 'estudio', rotulo: 'Estúdio', badge: sessoesHojeCount + aAgendarCount },
    { id: 'palacio', rotulo: 'Palácio', badge: palacioAbertasCount },
    { id: 'mercurio', rotulo: 'Mercúrio', badge: pendentesMercurio + urgentesMercurio },
  ]

  return (
    <section className="rounded-[14px] border border-line bg-panel p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[18px] font-semibold tracking-tight text-txt">
              {saudacaoPorHora()}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                ehDiaDeTatuar
                  ? 'bg-cat-violet/15 text-cat-violet'
                  : 'bg-accent/15 text-accent'
              }`}
            >
              <Sparkles size={11} />
              {ehDiaDeTatuar ? 'Dia de Tatuar' : 'Dia de Captação & Forja'}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-muted">
            {new Date().toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: '2-digit',
              month: 'long',
            })}
            {ehDiaDeTatuar
              ? ` · ${sessoesHojeCount} sessão(ões) (${horasHoje}h / ${horasPorDia}h livres)`
              : ` · agenda de sessões livre hoje — foco em follow-up, pauta e caixa`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {aoAbrirBusca && (
            <button
              type="button"
              onClick={aoAbrirBusca}
              className="touch-alvo inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-panel2 px-2.5 py-1.5 text-[12px] text-muted hover:border-accent hover:text-txt"
              title="Busca rápida (Ctrl+K)"
            >
              <Search size={13} />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden rounded bg-panel px-1 text-[10px] text-muted md:inline">
                Ctrl+K
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={aoPersonalizar}
            className="touch-alvo inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-panel2 px-2.5 py-1.5 text-[12px] font-medium text-txt hover:border-accent"
          >
            <SlidersHorizontal size={13} className="text-accent" />
            <span>Personalizar</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs clicáveis */}
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => aoIrParaBloco('falar')}
          className="rounded-[10px] border border-line bg-panel2/80 p-2.5 text-left transition hover:border-warn/60"
        >
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Falar agora</span>
            <MessageCircle size={13} className={vencidosCount > 0 ? 'text-warn' : 'text-ok'} />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <b className={`text-[18px] tabular-nums ${vencidosCount > 0 ? 'text-warn' : 'text-txt'}`}>
              {vencidosCount}
            </b>
            <span className="text-[11px] text-muted tabular-nums">
              {toquesHoje}/{prefs.meta_contatos_dia} hoje
            </span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${metaPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => aoIrParaBloco(ehDiaDeTatuar ? 'sessoes' : 'agendar')}
          className="rounded-[10px] border border-line bg-panel2/80 p-2.5 text-left transition hover:border-accent/60"
        >
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Estúdio hoje</span>
            <CalendarDays size={13} className="text-cat-violet" />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <b className="text-[18px] tabular-nums text-txt">{sessoesHojeCount}</b>
            <span className="text-[11px] text-muted tabular-nums">
              {horasHoje}h/{horasPorDia}h · {aAgendarCount} p/ agendar
            </span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full rounded-full bg-cat-violet transition-all"
              style={{
                width: `${Math.min(100, Math.round((horasHoje / Math.max(1, horasPorDia)) * 100))}%`,
              }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => aoIrParaBloco('palacio')}
          className="rounded-[10px] border border-line bg-panel2/80 p-2.5 text-left transition hover:border-cat-teal/60"
        >
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Palácio</span>
            {palacioAtrasadasCount > 0 ? (
              <AlertTriangle size={13} className="text-err" />
            ) : (
              <Radio size={13} className="text-cat-teal" />
            )}
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <b className="text-[18px] tabular-nums text-txt">{palacioAbertasCount}</b>
            <span
              className={`text-[11px] tabular-nums ${
                palacioAtrasadasCount > 0 ? 'text-err' : 'text-muted'
              }`}
            >
              {palacioAtrasadasCount > 0
                ? `${palacioAtrasadasCount} atrasada(s)`
                : 'sem atraso'}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-muted">tarefas & obrigações hoje</div>
        </button>

        <button
          type="button"
          onClick={() => aoIrParaBloco('financeiro')}
          className="rounded-[10px] border border-line bg-panel2/80 p-2.5 text-left transition hover:border-ok/60"
        >
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Caixa & A receber</span>
            <Wallet size={13} className="text-ok" />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <b className="text-[16px] tabular-nums text-txt">{dinheiro(valorAReceber)}</b>
            <span className="text-[11px] text-muted tabular-nums">
              sem: {dinheiro(valorSemana)}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {urgentesMercurio > 0
              ? `${urgentesMercurio} chamado(s) urgente(s)`
              : 'fluxo financeiro'}
          </div>
        </button>
      </div>

      {/* Filtros de foco */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {filtros.map((f) => {
          const ativo = filtro === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => aoMudarFiltro(f.id)}
              className={`touch-alvo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] transition ${
                ativo
                  ? 'border-accent bg-accent/15 font-medium text-accent'
                  : 'border-line bg-bg/60 text-muted hover:text-txt'
              }`}
            >
              <span>{f.rotulo}</span>
              {f.badge !== undefined && f.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                    ativo ? 'bg-accent/25 text-accent' : 'bg-panel2 text-muted'
                  }`}
                >
                  {f.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
