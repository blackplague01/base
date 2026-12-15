import { CalendarCheck2, CheckCircle2, ChevronDown, ChevronRight, Clock, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { hoje } from '../../lib/format'
import {
  useFecharPalacio,
  usePalacioDia,
  useReabrirPalacio,
} from '../agenda/usePalacio'
import { PalacioAtrasadosCard, PalacioHojeCard } from '../hoje/PalacioHojeCard'
import { GoblinVigiliaDiaCard } from './GoblinVigiliaDiaCard'

/**
 * Casa Dia (#/dia): layout estilo Hub em 2 colunas —
 * esquerda: execução (tarefas, obrigações, atrasadas e gaveta recolhida do chat);
 * direita: Vigília dedicada do Goblin (avatar, Na tocaia, radar e fecho único do dia).
 */
export function Dia() {
  const diaHoje = hoje()
  const palacio = usePalacioDia(diaHoje)
  const fechar = useFecharPalacio()
  const reabrir = useReabrirPalacio()
  const [chatAberto, setChatAberto] = useState(false)

  const ehHistoricoChat = (texto?: string) =>
    (texto || '').trim().startsWith('Marcus → Auditor')

  const todasTarefasDia = (palacio.data?.dia?.tarefas ?? []).filter(
    (t) => t.tipo !== 'publicacao',
  )
  const historicoChatDia = todasTarefasDia.filter((t) => ehHistoricoChat(t.texto))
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
          {/* Coluna principal (execução limpa, sem duplicar banner/fecho) */}
          <div className="flex min-w-0 flex-col gap-3">
            <PalacioHojeCard
              dia={palacio.data?.dia}
              obrigacoes={obrigacoes.filter((o) => !o.feito && !o.atrasado)}
              tarefas={tarefas.filter((t) => !t.feito && !t.atrasado)}
              auditoria={palacio.data?.auditoria}
              atrasadas={atrasados}
              recentes={palacio.data?.recentes}
              chamadosAbertos={palacio.data?.chamados_abertos}
              governanca={palacio.data?.governanca}
              emergencias={palacio.data?.emergencias}
              chamados24h={palacio.data?.chamados_24h}
              erroLigacao={palacio.isError}
              ocultarBannerGoblin
              ocultarFecho
            />

            <PalacioAtrasadosCard atrasados={atrasados} recolherApos={20} />

            {historicoChatDia.length > 0 && (
              <section className="rounded-[12px] border border-line/80 bg-panel/70">
                <button
                  type="button"
                  onClick={() => setChatAberto((v) => !v)}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[12px] text-muted hover:text-txt"
                >
                  {chatAberto ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <MessageSquare size={13} className="text-accent" />
                  <span className="font-medium">Histórico do chat com o Goblin</span>
                  <span className="ml-auto font-mono text-[11px] tabular-nums">
                    {historicoChatDia.length} registro(s) fora da fila de tarefas
                  </span>
                </button>
                {chatAberto && (
                  <div className="divide-y divide-line/50 border-t border-line/70 px-4 py-2 text-[11.5px] text-muted">
                    {historicoChatDia.map((h) => (
                      <div key={h.id} className="flex items-center justify-between gap-2 py-1.5">
                        <span className="truncate">{h.texto}</span>
                        <span className="shrink-0 font-mono text-[10px]">#{h.id}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Coluna lateral dedicada: Vigília do Goblin + Na tocaia + Fecho único */}
          <GoblinVigiliaDiaCard
            diaHoje={diaHoje}
            dia={palacio.data?.dia}
            auditoria={palacio.data?.auditoria}
            atrasadas={atrasados}
            chamadosAbertos={palacio.data?.chamados_abertos}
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
