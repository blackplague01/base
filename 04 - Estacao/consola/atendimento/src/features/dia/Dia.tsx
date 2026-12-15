import { useQuery } from '@tanstack/react-query'
import { Bell, CalendarCheck2, CheckCircle2, Clock, ExternalLink } from 'lucide-react'
import { get } from '../../lib/api'
import { hoje } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import {
  useFecharPalacio,
  usePalacioDia,
  useReabrirPalacio,
} from '../agenda/usePalacio'
import { PalacioAtrasadosCard, PalacioHojeCard } from '../hoje/PalacioHojeCard'
import { GoblinVigiliaDiaCard } from './GoblinVigiliaDiaCard'

interface SinoAcompItem {
  assunto?: string
  estado?: string
  dono?: string
  ultimo_de?: string
  ultimo_quando?: string
}

/**
 * Casa Dia (#/dia): layout estilo Hub em 2 colunas —
 * esquerda: execução (tarefas, obrigações, atrasadas e migalhas da Mesa acompanhadas pelo Goblin);
 * direita: Vigília dedicada do Goblin (avatar, Na tocaia, radar e fecho único do dia).
 */
export function Dia() {
  const diaHoje = hoje()
  const palacio = usePalacioDia(diaHoje)
  const fechar = useFecharPalacio()
  const reabrir = useReabrirPalacio()

  const pulsoQ = useQuery({
    queryKey: ['auditor-pulso'],
    queryFn: () =>
      get<{
        sino_acompanhados?: Record<string, SinoAcompItem>
        sino_mudancas?: string[]
      }>('/auditor/pulso?forcar=1'),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })

  const ehHistoricoChat = (texto?: string) =>
    (texto || '').trim().startsWith('Marcus → Auditor')

  const todasTarefasDia = (palacio.data?.dia?.tarefas ?? []).filter(
    (t) => t.tipo !== 'publicacao',
  )
  const tarefas = todasTarefasDia.filter((t) => !ehHistoricoChat(t.texto))
  const obrigacoes = (palacio.data?.dia?.obrigacoes ?? []).filter(
    (o) => o.tipo !== 'publicacao' && !ehHistoricoChat(o.texto),
  )
  const atrasados = (palacio.data?.atrasados ?? []).filter(
    (a) => a.tipo !== 'publicacao' && !ehHistoricoChat(a.texto),
  )

  const abertasHoje = [...obrigacoes, ...tarefas].filter(
    (i) => !i.feito && !i.atrasado,
  )
  const feitasHoje = [...obrigacoes, ...tarefas].filter((i) => i.feito)
  const diaFechado = Boolean(palacio.data?.dia?.fechado)

  const sinoAcomp = pulsoQ.data?.sino_acompanhados ?? {}
  const sinoMudancas = pulsoQ.data?.sino_mudancas ?? []
  const chamadosMesa = palacio.data?.chamados_abertos ?? []

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-3 p-3 sm:p-4">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-panel px-4 py-3">
        <div>
          <h1 className="flex items-center gap-2 text-[17px] font-semibold text-txt">
            <CalendarCheck2 size={17} className="text-ok" />
            Dia · Tarefas &amp; Vigília
          </h1>
          <p className="text-[12px] text-muted">
            Execução operacional de {diaHoje} com vigília do Goblin e fecho único na lateral.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <span className="rounded-full border border-line bg-bg px-2.5 py-1 text-txt tabular-nums">
            {abertasHoje.length} abertas hoje
          </span>
          <span className="rounded-full border border-ok/40 bg-ok/10 px-2.5 py-1 text-ok tabular-nums">
            {feitasHoje.length} feitas
          </span>
          {atrasados.length > 0 && (
            <span className="rounded-full border border-err/45 bg-err/10 px-2.5 py-1 text-err tabular-nums">
              {atrasados.length} atrasadas
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
              diaFechado
                ? 'border-ok/45 bg-ok/15 text-ok'
                : 'border-line bg-bg text-muted'
            }`}
          >
            {diaFechado ? <CheckCircle2 size={12} /> : <Clock size={12} />}
            {diaFechado ? 'Dia fechado' : 'Dia aberto'}
          </span>
        </div>
      </header>

      {palacio.isLoading ? (
        <div className="rounded-[12px] border border-line bg-panel p-6 text-[13px] text-muted">
          Carregando tarefas do dia...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          {/* Coluna principal: execução + atrasadas + migalhas da Mesa vigiadas pelo Goblin */}
          <div className="flex min-w-0 flex-col gap-3">
            <PalacioHojeCard
              dia={palacio.data?.dia}
              obrigacoes={obrigacoes.filter((o) => !o.feito && !o.atrasado)}
              tarefas={tarefas.filter((t) => !t.feito && !t.atrasado)}
              auditoria={palacio.data?.auditoria}
              atrasadas={atrasados}
              recentes={palacio.data?.recentes}
              chamadosAbertos={chamadosMesa}
              governanca={palacio.data?.governanca}
              emergencias={palacio.data?.emergencias}
              chamados24h={palacio.data?.chamados_24h}
              erroLigacao={palacio.isError}
              ocultarBannerGoblin
              ocultarFecho
            />

            <PalacioAtrasadosCard atrasados={atrasados} recolherApos={20} />

            {/* Migalhas da Mesa que o Goblin está acompanhando */}
            <section className="rounded-[12px] border border-line bg-panel">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Bell size={14} className="text-amber-300" />
                  <h2 className="text-[13px] font-semibold text-txt">
                    Migalhas da Mesa acompanhadas pelo Goblin
                  </h2>
                  <span className="rounded-full border border-line bg-bg px-2 py-0.2 font-mono text-[10.5px] text-muted tabular-nums">
                    {chamadosMesa.length} aberto(s)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navegar('mesa')}
                  className="inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2.5 py-1 text-[11px] text-accent hover:border-accent"
                >
                  <span>Abrir Mesa</span>
                  <ExternalLink size={11} />
                </button>
              </header>

              {chamadosMesa.length === 0 ? (
                <p className="px-4 py-3 text-[12px] text-muted">
                  Nenhum chamado aberto na Mesa sob vigília neste pulso.
                </p>
              ) : (
                <div className="divide-y divide-line/60">
                  {chamadosMesa.map((c) => {
                    const comSino = Boolean(sinoAcomp[c.id])
                    const horaCurta = c.ultimo_quando
                      ? new Date(c.ultimo_quando).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''
                    return (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-accent">
                              #{c.id.slice(-6)}
                            </span>
                            {comSino && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-1.5 py-0.2 text-[9.5px] font-semibold text-amber-200">
                                <Bell size={9} />
                                Sino ativo
                              </span>
                            )}
                            <span className="truncate font-medium text-txt" title={c.assunto}>
                              {c.assunto}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-muted">
                            último movimento: <strong className="text-txt/85">@{c.ultimo_de}</strong>
                            {horaCurta ? ` · ${horaCurta}` : ''} · vez de{' '}
                            <strong className="text-accent">{c.para}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navegar('mesa')}
                          className="shrink-0 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-muted hover:border-accent hover:text-txt"
                        >
                          Ver na Mesa
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {sinoMudancas.length > 0 && (
                <div className="border-t border-line/70 bg-bg/40 px-4 py-2 text-[11px] text-muted">
                  <span className="font-semibold text-amber-200">Últimas mudanças no sino: </span>
                  {sinoMudancas.slice(-3).join(' · ')}
                </div>
              )}
            </section>
          </div>

          {/* Coluna lateral dedicada: Vigília do Goblin + Na tocaia + Fecho único */}
          <GoblinVigiliaDiaCard
            diaHoje={diaHoje}
            dia={palacio.data?.dia}
            auditoria={palacio.data?.auditoria}
            atrasadas={atrasados}
            chamadosAbertos={chamadosMesa}
            fechandoDia={fechar.isPending}
            reabrindoDia={reabrir.isPending}
            onFecharDia={(linha) =>
              fechar.mutate({ dia: diaHoje, conclusoes: linha ? [linha] : [] })
            }
            onReabrirDia={() => reabrir.mutate(diaHoje)}
          />
        </div>
      )}
    </div>
  )
}
