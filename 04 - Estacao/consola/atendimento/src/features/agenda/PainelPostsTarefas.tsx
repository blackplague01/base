import { useMemo, useState } from 'react'
import { CheckCircle2, Feather, Flame, Sparkles, UserCheck } from 'lucide-react'
import { MesaIdeiasPublicacoesCard } from '../hoje/PublicacoesAtividadesHoje'
import { usePainelMercurio, useResolverChamado } from '../mercurio/ponteMercurio'

type ResponsavelFiltro = 'todos' | 'Raven' | 'Mercurio' | 'Marcus'

interface TarefaSeparada {
  id: string
  chamadoId?: string
  dono: 'Raven' | 'Mercurio' | 'Marcus'
  titulo: string
  detalhe?: string
  horario?: string
  feito?: boolean
}

/**
 * Administração focada de Posts & Tarefas dentro da Agenda:
 * separa claramente o que é da Raven, do Mercúrio e do Marcus no dia,
 * e lista todos os posts (#ID) para edição direta.
 */
export function PainelPostsTarefas() {
  const mercurio = usePainelMercurio()
  const resolver = useResolverChamado()
  const [donoFiltro, setDonoFiltro] = useState<ResponsavelFiltro>('todos')

  const tarefasPorDono = useMemo(() => {
    const msgs = mercurio.data?.mensagens ?? []
    const atv = mercurio.data?.atividades_hoje
    const pecas = mercurio.data?.publicacoes_mercurio ?? []

    const lista: TarefaSeparada[] = []

    for (const a of atv?.raven ?? []) {
      lista.push({
        id: `atv-r-${a.id}`,
        dono: 'Raven',
        titulo: a.titulo,
        horario: a.horario,
        feito: a.estado === 'feito',
      })
    }
    for (const a of atv?.mercurio ?? []) {
      lista.push({
        id: `atv-m-${a.id}`,
        dono: 'Mercurio',
        titulo: a.titulo,
        horario: a.horario,
        feito: a.estado === 'feito',
      })
    }

    for (const m of msgs) {
      if (m.resolvido) continue
      const para = m.para === 'Mercurio' ? 'Mercurio' : m.para === 'Marcus' ? 'Marcus' : 'Raven'
      lista.push({
        id: `msg-${m.id}`,
        chamadoId: m.id,
        dono: para,
        titulo: m.assunto,
        detalhe: m.acao_requerida || undefined,
      })
    }

    // Aprovações / publicações reais pendentes do Marcus (peças finalizadas/agendadas aguardando link_publicado)
    for (const p of pecas) {
      if ((p.estado === 'finalizado' || p.estado === 'agendado') && !p.link_publicado) {
        lista.push({
          id: `pub-marcus-${p.id}`,
          dono: 'Marcus',
          titulo: `#${p.palacio_id ?? p.id} · ${p.titulo}`,
          detalhe: 'Aprovar/publicar no IG e registrar link_publicado',
          horario: p.horario,
        })
      }
    }

    return {
      Raven: lista.filter((t) => t.dono === 'Raven'),
      Mercurio: lista.filter((t) => t.dono === 'Mercurio'),
      Marcus: lista.filter((t) => t.dono === 'Marcus'),
    }
  }, [mercurio.data])

  const colunas: Array<{
    id: 'Raven' | 'Mercurio' | 'Marcus'
    rotulo: string
    cor: string
    icone: React.ReactNode
  }> = [
    { id: 'Raven', rotulo: 'Raven · Forja & Palácio', cor: 'text-accent2', icone: <Feather size={13} /> },
    { id: 'Mercurio', rotulo: 'Mercúrio · Pautas & Ponte', cor: 'text-accent', icone: <Sparkles size={13} /> },
    { id: 'Marcus', rotulo: 'Marcus · Aval & Publicação', cor: 'text-ok', icone: <UserCheck size={13} /> },
  ]

  const visiveis = colunas.filter((c) => donoFiltro === 'todos' || donoFiltro === c.id)

  return (
    <div className="flex flex-col gap-3 p-3 sm:p-4">
      {/* Filtro por responsável */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-panel px-3 py-2">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-txt">
          <Flame size={14} className="text-accent" />
          <span>Separação de Atividades do Dia &amp; Tarefas</span>
        </div>
        <div className="flex flex-wrap gap-1 text-[11px]">
          {(['todos', 'Raven', 'Mercurio', 'Marcus'] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => setDonoFiltro(op)}
              className={`rounded-full border px-2.5 py-0.5 transition ${
                donoFiltro === op
                  ? 'border-accent bg-accent/15 font-semibold text-accent'
                  : 'border-line bg-bg text-muted hover:text-txt'
              }`}
            >
              {op === 'todos' ? 'Todos' : op === 'Mercurio' ? 'Mercúrio' : op}
              {op !== 'todos' && ` (${tarefasPorDono[op].length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Colunas focadas por agente/dono */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          visiveis.length === 3 ? 'lg:grid-cols-3' : visiveis.length === 2 ? 'lg:grid-cols-2' : ''
        }`}
      >
        {visiveis.map((col) => {
          const itens = tarefasPorDono[col.id]
          return (
            <section
              key={col.id}
              className="flex flex-col gap-2 rounded-[12px] border border-line bg-panel p-3"
            >
              <header className="flex items-center justify-between border-b border-line/60 pb-1.5 text-[12px] font-semibold">
                <span className={`flex items-center gap-1.5 ${col.cor}`}>
                  {col.icone}
                  {col.rotulo}
                </span>
                <span className="rounded-full bg-bg px-2 py-0.5 text-[10.5px] tabular-nums text-muted">
                  {itens.length}
                </span>
              </header>
              {itens.length === 0 ? (
                <p className="py-2 text-[11px] text-ok">Sem pendências abertas para {col.id}.</p>
              ) : (
                <div className="flex max-h-[280px] flex-col divide-y divide-line/50 overflow-y-auto pr-1">
                  {itens.map((t) => (
                    <div key={t.id} className="flex items-start justify-between gap-2 py-1.5 text-[11px]">
                      <div className="min-w-0 flex-1">
                        <div className={`font-medium ${t.feito ? 'text-muted line-through' : 'text-txt'}`}>
                          {t.horario ? `${t.horario} · ` : ''}
                          {t.titulo}
                        </div>
                        {t.detalhe && (
                          <div className="truncate text-[10px] text-muted" title={t.detalhe}>
                            {t.detalhe}
                          </div>
                        )}
                      </div>
                      {t.chamadoId && (
                        <button
                          type="button"
                          disabled={resolver.isPending}
                          onClick={() => resolver.mutate({ id: t.chamadoId!, resolvido: true })}
                          className="inline-flex shrink-0 items-center gap-1 rounded border border-ok/40 bg-ok/15 px-1.5 py-0.5 text-[10px] text-ok hover:bg-ok/25"
                        >
                          <CheckCircle2 size={10} />
                          Feito
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>

      {/* Administração completa de todos os Posts (#IDs) */}
      <MesaIdeiasPublicacoesCard mercurio={mercurio.data} />
    </div>
  )
}
