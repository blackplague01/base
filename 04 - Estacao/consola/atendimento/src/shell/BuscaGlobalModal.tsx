import { useMemo, useState } from 'react'
import { CalendarDays, Radio, Search, Users, X } from 'lucide-react'
import { hoje } from '../lib/format'
import { useAgenda } from '../features/agenda/useAgenda'
import { usePalacioDia } from '../features/agenda/usePalacio'
import { ClienteModal } from '../features/clientes/ClienteModal'
import { useClientes } from '../features/clientes/useClientes'
import { usePainelMercurio } from '../features/mercurio/ponteMercurio'
import { navegar } from './useRota'

export function BuscaGlobalModal({
  aberto,
  aoFechar,
}: {
  aberto: boolean
  aoFechar: () => void
}) {
  const [termo, setTermo] = useState('')
  const [clienteModalId, setClienteModalId] = useState<number | null>(null)
  const clientes = useClientes()
  const palacio = usePalacioDia(hoje(), aberto)
  const mercurio = usePainelMercurio()
  useAgenda({ vista: 'dia', referencia: hoje() })

  const q = termo.trim().toLowerCase()

  const clientesFiltrados = useMemo(() => {
    const lista = clientes.data?.clientes ?? []
    if (!q) return lista.slice(0, 6)
    return lista
      .filter(
        (c) =>
          c.nome.toLowerCase().includes(q) ||
          c.instagram.toLowerCase().includes(q) ||
          c.whats.toLowerCase().includes(q) ||
          c.situacao.toLowerCase().includes(q),
      )
      .slice(0, 8)
  }, [clientes.data?.clientes, q])

  const palacioFiltrado = useMemo(() => {
    const itens = [
      ...(palacio.data?.dia?.itens ?? []),
      ...(palacio.data?.atrasados ?? []),
    ]
    if (!q) return itens.slice(0, 4)
    return itens
      .filter(
        (i) =>
          i.texto.toLowerCase().includes(q) ||
          (i.materia || '').toLowerCase().includes(q),
      )
      .slice(0, 6)
  }, [palacio.data, q])

  const chamadosFiltrados = useMemo(() => {
    const msgs = mercurio.data?.mensagens ?? []
    if (!q) return msgs.slice(0, 4)
    return msgs
      .filter(
        (m) =>
          m.assunto.toLowerCase().includes(q) ||
          m.mensagem.toLowerCase().includes(q) ||
          m.de.toLowerCase().includes(q),
      )
      .slice(0, 6)
  }, [mercurio.data?.mensagens, q])

  const clienteSelecionado = useMemo(
    () =>
      clienteModalId !== null
        ? (clientes.data?.clientes ?? []).find((c) => c.id === clienteModalId) ?? null
        : null,
    [clienteModalId, clientes.data?.clientes],
  )

  if (!aberto && !clienteSelecionado) return null

  return (
    <>
      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-3 pt-12 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) aoFechar()
          }}
        >
          <div className="flex max-h-[80vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[14px] border border-line bg-panel shadow-2xl">
            <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
              <Search size={15} className="text-accent" />
              <input
                type="text"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder="Buscar cliente, @instagram, tarefa do Palácio ou chamado..."
                className="w-full bg-transparent text-[13px] text-txt outline-none placeholder:text-muted"
                autoFocus
              />
              <button
                type="button"
                onClick={aoFechar}
                className="rounded p-1 text-muted hover:text-txt"
                aria-label="Fechar busca"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex flex-col gap-3 overflow-y-auto p-3 text-[12px]">
              <div>
                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  <Users size={11} />
                  <span>Clientes ({clientesFiltrados.length})</span>
                </div>
                {clientesFiltrados.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setClienteModalId(c.id)
                      aoFechar()
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left hover:bg-panel2"
                  >
                    <span className="truncar font-medium text-txt">{c.nome}</span>
                    <span className="shrink-0 text-[11px] text-muted">
                      {c.situacao} {c.instagram ? `· @${c.instagram}` : ''}
                    </span>
                  </button>
                ))}
              </div>

              {palacioFiltrado.length > 0 && (
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    <CalendarDays size={11} />
                    <span>Palácio ({palacioFiltrado.length})</span>
                  </div>
                  {palacioFiltrado.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        navegar('agenda')
                        aoFechar()
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left hover:bg-panel2"
                    >
                      <span className="truncar text-txt">{p.texto}</span>
                      <span className="shrink-0 text-[11px] text-muted">
                        {p.atrasado ? `${p.dias_atraso}d atraso` : p.dia}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {chamadosFiltrados.length > 0 && (
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    <Radio size={11} />
                    <span>Chamados Mercúrio ({chamadosFiltrados.length})</span>
                  </div>
                  {chamadosFiltrados.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        navegar('mercurio')
                        aoFechar()
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left hover:bg-panel2"
                    >
                      <span className="truncar text-txt">
                        {m.de}: {m.assunto}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted">
                        {m.prioridade || 'normal'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {clienteSelecionado && (
        <ClienteModal
          cliente={clienteSelecionado}
          categorias={clientes.data?.categorias ?? []}
          etapas={clientes.data?.etapas ?? []}
          onFechar={() => setClienteModalId(null)}
        />
      )}
    </>
  )
}
