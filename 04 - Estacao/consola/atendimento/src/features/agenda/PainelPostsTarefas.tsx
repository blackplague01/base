import { useMemo, useState } from 'react'
import { CalendarDays, CheckCircle2, RotateCcw, Terminal } from 'lucide-react'
import { navegar } from '../../shell/useRota'
import { MesaIdeiasPublicacoesCard } from '../hoje/PublicacoesAtividadesHoje'
import { usePainelMercurio, useEditarChamado, useResolverChamado, type PrioridadeChamado } from '../mercurio/ponteMercurio'

const POR_PAGINA_FILA = 8
const AGENTES_PONTE = ['Raven', 'Mercurio', 'Marcus'] as const

/**
 * Página dedicada de Posts & Tarefas dentro de Agenda (#/agenda/posts):
 * 1) Administração Completa · Posts & Peças (#ID) com categoria, estado e paginação;
 * 2) Fila Técnica · Lógica, Conexões & Documentos com autor, direcionamento,
 *    categoria, estado e paginação, ligada ao calendário da Agenda.
 */
export function PainelPostsTarefas() {
  const mercurio = usePainelMercurio()
  const resolver = useResolverChamado()
  const editar = useEditarChamado()

  const [catFiltro, setCatFiltro] = useState<string>('todas')
  const [estadoFiltro, setEstadoFiltro] = useState<'todos' | 'abertos' | 'resolvidos'>('todos')
  const [destinoFiltro, setDestinoFiltro] = useState<string>('todos')
  const [paginaFila, setPaginaFila] = useState(0)

  const filaTecnica = useMemo(() => {
    const msgs = mercurio.data?.mensagens ?? []
    return msgs.filter((m) => {
      const cat = (m.categoria || 'geral').toLowerCase()
      if (cat === 'post' || cat === 'promocao') return false
      if (catFiltro !== 'todas' && cat !== catFiltro) return false
      if (estadoFiltro === 'abertos' && m.resolvido) return false
      if (estadoFiltro === 'resolvidos' && !m.resolvido) return false
      if (destinoFiltro !== 'todos' && m.para !== destinoFiltro) return false
      return true
    })
  }, [mercurio.data?.mensagens, catFiltro, estadoFiltro, destinoFiltro])

  const totalPags = Math.max(1, Math.ceil(filaTecnica.length / POR_PAGINA_FILA))
  const pagAtual = Math.min(paginaFila, totalPags - 1)
  const itensPagina = filaTecnica.slice(pagAtual * POR_PAGINA_FILA, (pagAtual + 1) * POR_PAGINA_FILA)

  return (
    <div className="flex flex-col gap-4 p-3 sm:p-4">
      {/* 1. Administração Completa · Posts & Peças (#ID) */}
      <MesaIdeiasPublicacoesCard mercurio={mercurio.data} />

      {/* 2. Fila Técnica · Lógica, Conexões & Documentos */}
      <section className="rounded-[12px] border border-line bg-panel">
        <header className="flex flex-wrap items-center gap-2 border-b border-line px-3.5 py-2.5">
          <Terminal size={14} className="text-muted" />
          <span className="font-semibold text-txt">
            Fila Técnica · Lógica, Conexões &amp; Documentos ({filaTecnica.length})
          </span>

          <div className="ml-auto flex flex-wrap items-center gap-1.5 text-[10.5px]">
            <select
              value={catFiltro}
              onChange={(e) => {
                setCatFiltro(e.target.value)
                setPaginaFila(0)
              }}
              aria-label="Filtrar fila técnica por categoria"
              className="min-h-[30px] rounded-full border border-line bg-bg px-2.5 py-0.5 text-txt outline-none focus:border-accent"
            >
              <option value="todas">Categoria: Todas</option>
              <option value="sistema">Sistema</option>
              <option value="incidente">Incidente</option>
              <option value="aprovacao">Aprovação</option>
              <option value="campanha">Campanha</option>
              <option value="geral">Geral</option>
            </select>

            <select
              value={estadoFiltro}
              onChange={(e) => {
                setEstadoFiltro(e.target.value as 'todos' | 'abertos' | 'resolvidos')
                setPaginaFila(0)
              }}
              aria-label="Filtrar fila técnica por estado"
              className="min-h-[30px] rounded-full border border-line bg-bg px-2.5 py-0.5 text-txt outline-none focus:border-accent"
            >
              <option value="todos">Estado: Todos</option>
              <option value="abertos">Abertos</option>
              <option value="resolvidos">Resolvidos</option>
            </select>

            <select
              value={destinoFiltro}
              onChange={(e) => {
                setDestinoFiltro(e.target.value)
                setPaginaFila(0)
              }}
              aria-label="Filtrar fila técnica por agente direcionado"
              className="min-h-[30px] rounded-full border border-line bg-bg px-2.5 py-0.5 text-txt outline-none focus:border-accent"
            >
              <option value="todos">Para: Todos</option>
              <option value="Raven">Para: Raven</option>
              <option value="Mercurio">Para: Mercúrio</option>
              <option value="Marcus">Para: Marcus</option>
            </select>

            <button
              type="button"
              onClick={() => navegar('agenda', 'sessoes')}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-accent2/40 bg-accent2/10 px-2.5 py-0.5 text-accent2 hover:bg-accent2/20"
              title="Abrir calendário de Sessões da Agenda"
            >
              <CalendarDays size={11} />
              <span>Calendário</span>
            </button>
          </div>
        </header>

        {itensPagina.length === 0 ? (
          <p className="px-3.5 py-3 text-[12px] text-muted">
            Nenhum item técnico neste filtro.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-line">
            {itensPagina.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-[11.5px]">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.2 text-[9.5px] font-semibold ${
                        m.de === 'Mercurio' ? 'bg-accent/15 text-accent' : 'bg-accent2/15 text-accent2'
                      }`}
                    >
                      {m.de} → {m.para}
                    </span>
                    <span className="rounded border border-line bg-bg px-1.5 py-0.2 text-[9.5px] text-muted">
                      {m.categoria || 'geral'}
                    </span>
                    <span className={`font-medium ${m.resolvido ? 'text-muted line-through' : 'text-txt'}`}>
                      {m.assunto}
                    </span>
                  </div>
                  {m.acao_requerida && (
                    <div className="mt-0.5 truncate text-[10.5px] text-muted" title={m.acao_requerida}>
                      {m.acao_requerida}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 text-[10px] text-muted">
                    <span>De</span>
                    <select
                      value={m.de}
                      disabled={editar.isPending}
                      onChange={(e) => editar.mutate({ id: m.id, de: e.target.value })}
                      aria-label={`Autor de ${m.assunto}`}
                      className="rounded border border-line bg-bg px-1.5 py-0.5 text-[10.5px] font-medium text-txt outline-none focus:border-accent"
                    >
                      {AGENTES_PONTE.map((ag) => (
                        <option key={ag} value={ag}>
                          {ag === 'Mercurio' ? 'Mercúrio' : ag}
                        </option>
                      ))}
                      {!AGENTES_PONTE.includes(m.de as (typeof AGENTES_PONTE)[number]) && (
                        <option value={m.de}>{m.de}</option>
                      )}
                    </select>
                  </label>

                  <label className="inline-flex items-center gap-1 text-[10px] text-muted">
                    <span>→</span>
                    <select
                      value={m.para}
                      disabled={editar.isPending}
                      onChange={(e) => editar.mutate({ id: m.id, para: e.target.value })}
                      aria-label={`Direcionar ${m.assunto} para`}
                      className="rounded border border-accent/40 bg-bg px-1.5 py-0.5 text-[10.5px] font-medium text-accent outline-none focus:border-accent"
                    >
                      {AGENTES_PONTE.map((ag) => (
                        <option key={ag} value={ag}>
                          {ag === 'Mercurio' ? 'Mercúrio' : ag}
                        </option>
                      ))}
                      {!AGENTES_PONTE.includes(m.para as (typeof AGENTES_PONTE)[number]) && (
                        <option value={m.para}>{m.para}</option>
                      )}
                    </select>
                  </label>

                  <select
                    value={(m.prioridade || 'normal') as PrioridadeChamado}
                    disabled={editar.isPending}
                    onChange={(e) =>
                      editar.mutate({
                        id: m.id,
                        prioridade: e.target.value as PrioridadeChamado,
                      })
                    }
                    aria-label="Prioridade"
                    className="rounded border border-line bg-bg px-1.5 py-0.5 text-[10.5px] text-txt outline-none focus:border-accent"
                  >
                    <option value="urgente">Urgente</option>
                    <option value="alta">Alta</option>
                    <option value="normal">Normal</option>
                    <option value="baixa">Baixa</option>
                  </select>

                  <select
                    value={String(m.xp_bonus ?? 0)}
                    disabled={editar.isPending}
                    onChange={(e) => editar.mutate({ id: m.id, xp_bonus: Number(e.target.value) })}
                    aria-label="Bônus de XP do Marcus"
                    className="rounded border border-accent/40 bg-bg px-1.5 py-0.5 font-mono text-[10.5px] text-accent outline-none focus:border-accent"
                  >
                    <option value="0">+0 XP</option>
                    <option value="15">+15 XP</option>
                    <option value="25">+25 XP</option>
                    <option value="50">+50 XP</option>
                  </select>

                  <button
                    type="button"
                    disabled={resolver.isPending}
                    onClick={() => resolver.mutate({ id: m.id, resolvido: !m.resolvido })}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-1 text-[10.5px] font-medium transition disabled:opacity-50 ${
                      m.resolvido
                        ? 'border-line bg-bg text-muted hover:text-txt'
                        : 'border-ok/40 bg-ok/15 text-ok hover:bg-ok/25'
                    }`}
                  >
                    {m.resolvido ? <RotateCcw size={11} /> : <CheckCircle2 size={11} />}
                    <span>{m.resolvido ? 'Reabrir' : 'Concluir'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPags > 1 && (
          <div className="flex items-center justify-between border-t border-line px-3.5 py-2 text-[11px] text-muted">
            <button
              type="button"
              disabled={pagAtual === 0}
              onClick={() => setPaginaFila((n) => Math.max(0, n - 1))}
              className="rounded-[6px] border border-line bg-panel2 px-2.5 py-1 hover:border-accent hover:text-txt disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="tabular-nums">
              Página {pagAtual + 1} de {totalPags} ({filaTecnica.length} itens)
            </span>
            <button
              type="button"
              disabled={pagAtual >= totalPags - 1}
              onClick={() => setPaginaFila((n) => Math.min(totalPags - 1, n + 1))}
              className="rounded-[6px] border border-line bg-panel2 px-2.5 py-1 hover:border-accent hover:text-txt disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
