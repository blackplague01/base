import { useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import type { Cliente, GrupoEtapa } from '../../types/api'
import { useClientes, useExcluirCliente } from './useClientes'
import { TabelaClientes } from './TabelaClientes'
import { QuadroClientes } from './QuadroClientes'
import { AlertaAgenda, FinanceiroResumo, PendentesAccordion } from './Financeiro'
import { ClienteModal } from './ClienteModal'
import { Agenda } from '../agenda/Agenda'
import { WidgetsClientes } from './WidgetsClientes'

/**
 * Fallback para quando o backend ainda nao devolve `etapas` (painel antigo
 * no ar). Mantem a lista utilizavel em vez de quebrar a tela inteira.
 */
const ETAPAS_PADRAO: GrupoEtapa[] = [
  { id: 'conversa', rotulo: 'Antes de fechar', situacoes: [] },
  { id: 'agenda', rotulo: 'Na agenda', situacoes: [] },
  { id: 'pos', rotulo: 'Depois', situacoes: [] },
]

export function Clientes({ vista }: { vista: string }) {
  if (vista === 'sessoes') {
    return <Agenda />
  }
  const { data, isLoading, error, refetch, isFetching } = useClientes()
  const excluir = useExcluirCliente()
  const [editando, setEditando] = useState<Cliente | null>(null)
  const [soVencidos, setSoVencidos] = useState(false)
  const [filtroCenso, setFiltroCenso] = useState<'todos' | 'sem_ig' | 'revisar'>('todos')
  const [busca, setBusca] = useState('')
  const [filtroSerie, setFiltroSerie] = useState('')
  const [filtroOrigem, setFiltroOrigem] = useState('')
  const [filtroIdeia, setFiltroIdeia] = useState<'todos' | 'com' | 'sem'>('todos')
  const [filtroConsent, setFiltroConsent] = useState<'todos' | 'sim' | 'nao'>('todos')
  const [filtroGrupo, setFiltroGrupo] = useState('todos')
  const [filtroAto, setFiltroAto] = useState('todos')

  if (isLoading) return <div className="p-8 text-muted">Carregando…</div>
  if (error) {
    return (
      <div className="p-8">
        <b className="text-err">Não consegui falar com o painel.</b>
        <p className="mt-1 text-muted">{String(error)}</p>
        <p className="mt-3 text-[12px] text-muted">
          O hub precisa estar a correr em 127.0.0.1:8770 — abra a consola da
          Raven.
        </p>
      </div>
    )
  }
  if (!data) return null

  const etapas = data.etapas?.length ? data.etapas : ETAPAS_PADRAO
  const clientes = data.clientes ?? []
  const semIgTotal = clientes.filter((c) => !c.instagram.trim()).length
  const revisarTotal = clientes.filter((c) => c.observacao.includes('[revisar_censo]')).length
  const b1 = clientes.filter((c) => c.grupo_campanha === 'bloco_01_30').length
  const b1Resto = clientes.filter((c) => c.grupo_campanha === 'bloco_01').length
  const b2 = clientes.filter((c) => c.grupo_campanha === 'bloco_02_30').length
  const b3 = clientes.filter((c) => c.grupo_campanha === 'bloco_03_30').length
  const semGrupo = clientes.filter((c) => !c.grupo_campanha?.trim()).length

  const confirmarExclusao = (c: Cliente) => {
    if (confirm(`Excluir a ficha de ${c.nome}?`)) {
      excluir.mutate(c.id, { onSettled: () => setEditando(null) })
    }
  }

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-3 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-[17px] font-semibold">Clientes</h1>
        <span className="rounded-full bg-panel px-2.5 py-1 text-[12px] tabular-nums text-muted">
          {data.abertos} em aberto
        </span>
        {data.vencidos_total > 0 && (
          <button
            type="button"
            onClick={() => setSoVencidos((v) => !v)}
            className={`rounded-full px-2.5 py-1 text-[12px] transition ${
              soVencidos
                ? 'bg-warn font-semibold text-black'
                : 'bg-warn/15 text-warn hover:bg-warn/25'
            }`}
            title="Filtrar só quem está vencido"
          >
            {data.vencidos_total} para falar hoje{soVencidos ? ' · filtrando' : ''}
          </button>
        )}
        {semIgTotal > 0 && (
          <button
            type="button"
            onClick={() => setFiltroCenso((f) => (f === 'sem_ig' ? 'todos' : 'sem_ig'))}
            className={`rounded-full px-2.5 py-1 text-[12px] transition ${
              filtroCenso === 'sem_ig'
                ? 'bg-accent font-semibold text-bg'
                : 'bg-panel text-muted hover:text-txt'
            }`}
            title="Mostrar só fichas ainda sem @instagram"
          >
            Sem @ig ({semIgTotal})
          </button>
        )}
        {revisarTotal > 0 && (
          <button
            type="button"
            onClick={() => setFiltroCenso((f) => (f === 'revisar' ? 'todos' : 'revisar'))}
            className={`rounded-full px-2.5 py-1 text-[12px] transition ${
              filtroCenso === 'revisar'
                ? 'bg-err font-semibold text-white'
                : 'bg-err/15 text-err hover:bg-err/25'
            }`}
            title="Fichas marcadas com possível duplicata no censo"
          >
            Revisar ({revisarTotal})
          </button>
        )}

        <span className="ml-auto flex flex-wrap items-center gap-2">
          {vista === 'lista' && (
            <>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar nome, @ig ou ideia."
                className="w-[190px] rounded-[8px] border border-line bg-panel px-2.5 py-1 text-[12px] text-txt outline-none focus:border-accent"
              />
              <select value={filtroSerie} onChange={(e) => setFiltroSerie(e.target.value)} className="rounded-[8px] border border-line bg-panel px-2 py-1 text-[12px] text-txt">
                <option value="">Série (todas)</option>
                <option value="principal">Principal</option>
                <option value="especial">Especial</option>
                <option value="flash">Flash</option>
                <option value="duplas_pequenos">Duplas & Pequenos</option>
              </select>
              <input value={filtroOrigem} onChange={(e) => setFiltroOrigem(e.target.value)} placeholder="Origem…" className="w-[110px] rounded-[8px] border border-line bg-panel px-2 py-1 text-[12px] text-txt outline-none focus:border-accent" />
              <select value={filtroIdeia} onChange={(e) => setFiltroIdeia(e.target.value as 'todos' | 'com' | 'sem')} className="rounded-[8px] border border-line bg-panel px-2 py-1 text-[12px] text-txt">
                <option value="todos">Ideia (todas)</option>
                <option value="com">Com ideia</option>
                <option value="sem">Sem ideia</option>
              </select>
              <select value={filtroConsent} onChange={(e) => setFiltroConsent(e.target.value as 'todos' | 'sim' | 'nao')} className="rounded-[8px] border border-line bg-panel px-2 py-1 text-[12px] text-txt">
                <option value="todos">Consentimento</option>
                <option value="sim">Com consentimento</option>
                <option value="nao">Sem consentimento</option>
              </select>
              <select value={filtroAto} onChange={(e) => setFiltroAto(e.target.value)} className="rounded-[8px] border border-line bg-panel px-2 py-1 text-[12px] text-txt">
                <option value="todos">Ato / Fase (todos)</option>
                <option value="ato_3">Ato 3 · Follow-up</option>
                <option value="respondeu">Respondeu</option>
                <option value="ato_2">Ato 2 · PDF</option>
                <option value="ato_1">Ato 1</option>
                <option value="sem_contato">Sem contato</option>
              </select>
              <select value={filtroGrupo} onChange={(e) => setFiltroGrupo(e.target.value)} className="rounded-[8px] border border-line bg-panel px-2 py-1 text-[12px] text-txt">
                <option value="todos">Grupo (todos)</option>
                <option value="bloco_01_30">Bloco 1 · 30 Follow-up ({b1}/30)</option>
                <option value="bloco_01">Bloco 1 · Já contatados ({b1Resto})</option>
                <option value="bloco_02_30">Bloco 2 ({b2}/30)</option>
                <option value="bloco_03_30">Bloco 3 ({b3}/30)</option>
                <option value="sem_grupo">Sem grupo ({semGrupo})</option>
              </select>
            </>
          )}
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-[8px] border border-line bg-panel px-2.5 py-1.5 text-muted hover:text-txt"
            title="Recarregar"
            aria-label="Recarregar"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setEditando({ nome: '' } as Cliente)}
            className="flex items-center gap-1.5 rounded-[8px] bg-accent px-3 py-1.5 font-medium text-white"
          >
            <Plus size={14} /> Nova ficha
          </button>
        </span>
      </header>

      <WidgetsClientes
        clientes={clientes}
        onAbrir={setEditando}
        onFiltrarSemIdeia={() => setFiltroIdeia((v) => (v === 'sem' ? 'todos' : 'sem'))}
        onFiltrarSemIg={() => setFiltroCenso((f) => (f === 'sem_ig' ? 'todos' : 'sem_ig'))}
        onFiltrarConsentidos={() => setFiltroConsent((v) => (v === 'sim' ? 'todos' : 'sim'))}
      />

      {vista === 'financeiro' ? (
        <>
          <FinanceiroResumo f={data.financeiro} />
          {data.financeiro.agenda && <AlertaAgenda agenda={data.financeiro.agenda} />}
          <PendentesAccordion f={data.financeiro} />
        </>
      ) : vista === 'quadro' ? (
        <QuadroClientes
          clientes={clientes}
          etapas={etapas}
          situacoes={data.situacoes}
          onAbrir={setEditando}
        />
      ) : clientes.length === 0 ? (
        <p className="rounded-[12px] border border-line bg-panel p-8 text-center text-muted">
          Nenhuma ficha ainda. Crie a primeira ou importe o CSV.
        </p>
      ) : (
        <TabelaClientes
          clientes={clientes}
          etapas={etapas}
          situacoes={data.situacoes}
          onAbrir={setEditando}
          onExcluir={confirmarExclusao}
          apenasVencidos={soVencidos}
          filtroCenso={filtroCenso}
          busca={busca}
          filtroSerie={filtroSerie}
          filtroOrigem={filtroOrigem}
          filtroIdeia={filtroIdeia}
          filtroConsent={filtroConsent}
          filtroGrupo={filtroGrupo}
          filtroAto={filtroAto}
        />
      )}

      {editando && (
        <ClienteModal
          cliente={editando.id ? editando : null}
          categorias={data.categorias}
          etapas={data.etapas ?? ETAPAS_PADRAO}
          onFechar={() => setEditando(null)}
          onExcluir={editando.id ? () => confirmarExclusao(editando) : undefined}
        />
      )}
    </div>
  )
}
