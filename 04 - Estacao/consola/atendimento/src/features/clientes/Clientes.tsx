import { useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import type { Cliente, GrupoEtapa } from '../../types/api'
import { useClientes, useExcluirCliente } from './useClientes'
import { TabelaClientes } from './TabelaClientes'
import { QuadroClientes } from './QuadroClientes'
import { AlertaAgenda, FinanceiroResumo, PendentesAccordion } from './Financeiro'
import { ClienteModal } from './ClienteModal'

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
  const { data, isLoading, error, refetch, isFetching } = useClientes()
  const excluir = useExcluirCliente()
  const [editando, setEditando] = useState<Cliente | null>(null)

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
          <span className="rounded-full bg-warn/15 px-2.5 py-1 text-[12px] text-warn">
            {data.vencidos_total} para falar hoje
          </span>
        )}

        <span className="ml-auto flex items-center gap-2">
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
