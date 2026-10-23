import { useMemo, useState } from 'react'
import { ChevronRight, AtSign, MessageCircle, Pencil, Trash2 } from 'lucide-react'
import type { Cliente, GrupoEtapa, SituacaoInfo } from '../../types/api'
import { categoriaAccent, etapaAccent, etapaRotulo } from '../../constants/visual'
import { dataBr, dinheiroCurto, soDigitos } from '../../lib/format'

/** Situações quePedem ação imediata, na ordem de urgência. */
const URGENTE = new Set(['pago', 'combinado', 'agendado', 'tatuei'])

interface Props {
  clientes: Cliente[]
  etapas: GrupoEtapa[]
  situacoes: SituacaoInfo[]
  onAbrir: (c: Cliente) => void
  onExcluir: (c: Cliente) => void
}

/**
 * A lista é fatiada em três blocos pelas etapas do backend, em vez de uma
 * tabela única e misturada. Onze botões de filtro não são leitura; três
 * faixas são. "Na agenda" vem aberta porque é onde tem dinheiro em jogo.
 */
export function TabelaClientes({ clientes, etapas, situacoes, onAbrir, onExcluir }: Props) {
  const [abertas, setAbertas] = useState<Record<string, boolean>>({
    agenda: true,
    conversa: true,
    pos: false,
  })

  const rotuloSituacao = useMemo(() => {
    const m = new Map<string, SituacaoInfo>()
    for (const s of situacoes) m.set(s.id, s)
    return (id: string) => m.get(id)
  }, [situacoes])

  const porEtapa = useMemo(() => {
    const m = new Map<string, Cliente[]>()
    for (const e of etapas) m.set(e.id, [])
    for (const c of clientes) {
      const lista = m.get(c.etapa)
      if (lista) lista.push(c)
    }
    // Dentro da faixa: o que tem saldo primeiro, depois quem ja pagou.
    // A ordem do banco e por nome; o dinheiro manda.
    for (const lista of m.values()) {
      lista.sort((a, b) => {
        const sa = a.saldo_num ?? -1
        const sb = b.saldo_num ?? -1
        if (sa !== sb) return sb - sa
        return a.nome.localeCompare(b.nome, 'pt-BR')
      })
    }
    return m
  }, [clientes, etapas])

  const alternar = (id: string) =>
    setAbertas((a) => ({ ...a, [id]: !a[id] }))

  return (
    <div className="flex flex-col gap-3">
      {etapas.map((etapa) => {
        const lista = porEtapa.get(etapa.id) ?? []
        if (lista.length === 0) return null
        const aberta = abertas[etapa.id] ?? false
        return (
          <section key={etapa.id} className={`rounded-[12px] border border-line bg-panel ${etapaAccent[etapa.id]}`}>
            <button
              type="button"
              onClick={() => alternar(etapa.id)}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left hover:bg-panel2"
              aria-expanded={aberta}
            >
              <ChevronRight
                size={14}
                className={`shrink-0 text-muted transition-transform ${aberta ? 'rotate-90' : ''}`}
                aria-hidden
              />
              <span className="font-semibold">{etapa.rotulo || etapaRotulo[etapa.id]}</span>
              <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
                {lista.length}
              </span>
              {etapa.id === 'agenda' && <span className="ml-auto text-[11px] text-muted">tem dinheiro em jogo</span>}
            </button>

            {aberta && (
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="text-left text-muted">
                      <Th>Cliente</Th>
                      <Th>Categoria</Th>
                      <Th>Situação</Th>
                      <Th className="text-right">Total</Th>
                      <Th className="text-right">Pago</Th>
                      <Th className="text-right">Saldo</Th>
                      <Th>Contato</Th>
                      <Th>Última tattoo</Th>
                      <Th aria-label="Ações" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {lista.map((c) => (
                      <Linha
                        key={c.id}
                        c={c}
                        info={rotuloSituacao(c.situacao)}
                        onAbrir={() => onAbrir(c)}
                        onExcluir={() => onExcluir(c)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

function Th({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return (
    <th className={`whitespace-nowrap px-3 py-2 text-[11px] font-medium uppercase tracking-wide ${className}`}>
      {children}
    </th>
  )
}

function Linha({
  c,
  info,
  onAbrir,
  onExcluir,
}: {
  c: Cliente
  info?: SituacaoInfo
  onAbrir: () => void
  onExcluir: () => void
}) {
  const saldo = c.saldo_num
  const cat = categoriaAccent[c.categoria] ?? 'accent-slate'
  return (
    <tr className="align-middle hover:bg-panel2">
      <td className="px-3 py-2.5">
        <button
          type="button"
          onClick={onAbrir}
          className="block max-w-[220px] truncar text-left font-medium hover:underline"
          title={c.nome}
        >
          {c.nome}
        </button>
        {c.aviso_valor && (
          <span className="mt-0.5 flex items-center gap-1 text-[11px] text-warn" title={c.aviso_valor}>
            <span aria-hidden>⚠</span>
            <span className="truncar">{c.aviso_valor}</span>
          </span>
        )}
      </td>

      <td className="px-3 py-2.5">
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-[11px] ${cat}`}
          style={{ color: 'var(--cat)', background: 'color-mix(in srgb, var(--cat) 14%, transparent)' }}
        >
          {c.categoria.replace(/_/g, ' ')}
        </span>
      </td>

      <td className="px-3 py-2.5">
        <span
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
          title={info?.curta}
        >
          {URGENTE.has(c.situacao) && (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
          )}
          {info?.rotulo ?? c.situacao}
        </span>
      </td>

      <td className="px-3 py-2.5 text-right tabular-nums">{dinheiroCurto(c.total_num)}</td>
      <td className="px-3 py-2.5 text-right tabular-nums text-ok">
        {dinheiroCurto(c.pago_num)}
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums">
        {c.total_num === null ? (
          <span className="text-muted">--</span>
        ) : saldo && saldo > 0 ? (
          <b className="text-warn">{dinheiroCurto(saldo)}</b>
        ) : (
          <span className="text-muted">0</span>
        )}
      </td>

      <td className="px-3 py-2.5">
        <span className="flex gap-1.5">
          {c.instagram && (
            <a
              href={c.link || `https://instagram.com/${c.perfil}`}
              target="_blank"
              rel="noreferrer noopener"
              className="text-muted hover:text-txt"
              title={`Instagram @${c.instagram}`}
              aria-label={`Instagram de ${c.nome}`}
            >
              <AtSign size={14} />
            </a>
          )}
          {c.whats && (
            <a
              href={`https://wa.me/${soDigitos(c.whats)}`}
              target="_blank"
              rel="noreferrer noopener"
              className="text-muted hover:text-txt"
              title={`WhatsApp ${c.whats}`}
              aria-label={`WhatsApp de ${c.nome}`}
            >
              <MessageCircle size={14} />
            </a>
          )}
          {!c.instagram && !c.whats && <span className="text-muted">--</span>}
        </span>
      </td>

      <td className="whitespace-nowrap px-3 py-2.5 text-muted">
        {dataBr(c.ultima_tatuagem) || '--'}
      </td>

      <td className="px-3 py-2.5">
        <span className="flex justify-end gap-1">
          <button
            type="button"
            onClick={onAbrir}
            className="text-muted hover:text-txt"
            title="Editar ficha"
            aria-label={`Editar ${c.nome}`}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={onExcluir}
            className="text-muted hover:text-err"
            title="Excluir ficha"
            aria-label={`Excluir ${c.nome}`}
          >
            <Trash2 size={14} />
          </button>
        </span>
      </td>
    </tr>
  )
}