import { useMemo, useState } from 'react'
import { ChevronRight, AtSign, Ban, MessageCircle, Pencil, Trash2, Check, CheckCheck } from 'lucide-react'
import type { Cliente, GrupoEtapa, SituacaoInfo } from '../../types/api'
import { categoriaAccent, etapaAccent, etapaRotulo } from '../../constants/visual'
import { dataBr, dinheiroCurto, soDigitos } from '../../lib/format'
import { useSalvarCliente } from './useClientes'

/** Situações quePedem ação imediata, na ordem de urgência. */
const URGENTE = new Set(['pago', 'combinado', 'agendado', 'tatuei'])

interface Props {
  clientes: Cliente[]
  etapas: GrupoEtapa[]
  situacoes: SituacaoInfo[]
  onAbrir: (c: Cliente) => void
  onExcluir: (c: Cliente) => void
  apenasVencidos?: boolean
  filtroCenso?: 'todos' | 'sem_ig' | 'revisar'
  busca?: string
  filtroSerie?: string
  filtroOrigem?: string
  filtroIdeia?: 'todos' | 'com' | 'sem'
  filtroConsent?: 'todos' | 'sim' | 'nao'
  filtroGrupo?: string
  filtroAto?: string
}

/** Fase da jornada do cliente, derivada da situação real da ficha. */
const FASE: Record<string, { rotulo: string; cor: string }> = {
  nao_contatado: { rotulo: 'Sem contato', cor: 'text-muted' },
  aguardando: { rotulo: 'Ato 1', cor: 'text-txt' },
  respondeu: { rotulo: 'Respondeu', cor: 'text-ok' },
  mostrei: { rotulo: 'Ato 2 · PDF', cor: 'text-accent' },
  sem_interesse: { rotulo: 'Sem interesse', cor: 'text-muted' },
  sem_grana: { rotulo: 'Sem condição', cor: 'text-muted' },
  combinado: { rotulo: 'Combinado', cor: 'text-warn' },
  pago: { rotulo: 'Pago · Esboço', cor: 'text-ok' },
  agendado: { rotulo: 'Agendado', cor: 'text-accent' },
  tatuei: { rotulo: 'Tatuei · Pós', cor: 'text-ok' },
  fechado: { rotulo: 'Quitado', cor: 'text-muted' },
  perdido: { rotulo: 'Encerrado', cor: 'text-muted' },
  bloqueado: { rotulo: 'Bloqueado', cor: 'text-err' },
}

function faseCliente(c: Cliente): { id: string; rotulo: string; cor: string; ordem: number } | null {
  if (
    (c.situacao === 'aguardando' || c.situacao === 'mostrei') &&
    Boolean(c.grupo_campanha?.trim())
  ) {
    return { id: 'ato_3', rotulo: 'Ato 3 · Follow-up', cor: 'font-medium text-accent2', ordem: 6 }
  }
  const base = FASE[c.situacao]
  if (!base) return null
  const ordens: Record<string, number> = {
    tatuei: 1,
    agendado: 2,
    pago: 3,
    combinado: 4,
    respondeu: 5,
    mostrei: 7,
    aguardando: 8,
    nao_contatado: 9,
    sem_grana: 10,
    sem_interesse: 11,
    fechado: 12,
    perdido: 13,
  }
  const idsAto: Record<string, string> = {
    aguardando: 'ato_1',
    mostrei: 'ato_2',
    nao_contatado: 'sem_contato',
  }
  return {
    id: idsAto[c.situacao] ?? c.situacao,
    rotulo: base.rotulo,
    cor: base.cor,
    ordem: ordens[c.situacao] ?? 99,
  }
}

const OPCOES_GRUPO = [
  { id: '', rotulo: 'Sem grupo' },
  { id: 'bloco_01_30', rotulo: 'Bloco 1 · 30 (Follow-up)' },
  { id: 'bloco_01', rotulo: 'Bloco 1 · Já contatados' },
  { id: 'bloco_02_30', rotulo: 'Bloco 2 (30)' },
  { id: 'bloco_03_30', rotulo: 'Bloco 3 (30)' },
]

const ACAO_ROTULO: Record<string, string> = {
  mensagem: 'Mensagem',
  orcamento: 'Orçamento',
  esboco: 'Esboço',
  agendar: 'Agendar',
  cobrar: 'Cobrar',
}

/**
 * A lista é fatiada em três blocos pelas etapas do backend, em vez de uma
 * tabela única e misturada. Onze botões de filtro não são leitura; três
 * faixas são. "Na agenda" vem aberta porque é onde tem dinheiro em jogo.
 */
export function TabelaClientes({
  clientes: todos,
  etapas,
  situacoes,
  onAbrir,
  onExcluir,
  apenasVencidos = false,
  filtroCenso = 'todos',
  busca = '',
  filtroSerie = '',
  filtroOrigem = '',
  filtroIdeia = 'todos',
  filtroConsent = 'todos',
  filtroGrupo = 'todos',
  filtroAto = 'todos',
}: Props) {
  const [ordemHierarquica, setOrdemHierarquica] = useState<'aproximacao' | 'padrao'>('padrao')
  const clientes = useMemo(() => {
    const q = busca.trim().toLocaleLowerCase()
    const o = filtroOrigem.trim().toLocaleLowerCase()
    return todos.filter((c) => {
      if (apenasVencidos && !c.proxima_vencida) return false
      if (filtroCenso === 'sem_ig' && c.instagram.trim()) return false
      if (filtroCenso === 'revisar' && !c.observacao.includes('[revisar_censo]')) return false
      if (filtroSerie && (c.serie || '') !== filtroSerie) return false
      if (o && !(c.origem || '').toLocaleLowerCase().includes(o)) return false
      if (filtroIdeia === 'com' && !c.ideia.trim()) return false
      if (filtroIdeia === 'sem' && c.ideia.trim()) return false
      if (filtroConsent === 'sim' && !c.consentimento) return false
      if (filtroConsent === 'nao' && c.consentimento) return false
      if (filtroGrupo === 'sem_grupo' && c.grupo_campanha?.trim()) return false
      if (filtroGrupo !== 'todos' && filtroGrupo !== 'sem_grupo' && (c.grupo_campanha || '') !== filtroGrupo) {
        return false
      }
      if (filtroAto !== 'todos') {
        const fase = faseCliente(c)
        if (!fase || fase.id !== filtroAto) return false
      }
      if (q) {
        const alvo = `${c.nome} ${c.instagram} ${c.whats} ${c.ideia} ${c.tema || ''} ${c.regiao_corpo || ''}`.toLocaleLowerCase()
        if (!alvo.includes(q)) return false
      }
      return true
    })
  }, [todos, apenasVencidos, filtroCenso, busca, filtroSerie, filtroOrigem, filtroIdeia, filtroConsent, filtroGrupo, filtroAto])
  const [abertas, setAbertas] = useState<Record<string, boolean>>({
    agenda: true,
    conversa: true,
    pos: false,
  })
  const [filtroPorEtapa, setFiltroPorEtapa] = useState<Record<string, string>>({})
  const [paginaPorEtapa, setPaginaPorEtapa] = useState<Record<string, number>>({})
  const POR_PAGINA = 20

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
        if (ordemHierarquica === 'aproximacao') {
          const fa = faseCliente(a)?.ordem ?? 99
          const fb = faseCliente(b)?.ordem ?? 99
          if (fa !== fb) return fa - fb
        }
        const sa = a.saldo_num ?? -1
        const sb = b.saldo_num ?? -1
        if (sa !== sb) return sb - sa
        return a.nome.localeCompare(b.nome, 'pt-BR')
      })
    }
    return m
  }, [clientes, etapas, ordemHierarquica])

  const alternar = (id: string) =>
    setAbertas((a) => ({ ...a, [id]: !a[id] }))

  const escolherFiltro = (etapaId: string, sitId: string) => {
    setFiltroPorEtapa((f) => ({ ...f, [etapaId]: f[etapaId] === sitId ? '' : sitId }))
    setPaginaPorEtapa((p) => ({ ...p, [etapaId]: 0 }))
  }

  return (
    <div className="flex flex-col gap-3">
      {etapas.map((etapa) => {
        const lista = porEtapa.get(etapa.id) ?? []
        if (lista.length === 0) return null
        const aberta = abertas[etapa.id] ?? false
        const filtroAtivo = filtroPorEtapa[etapa.id] ?? ''
        const contagensSit = new Map<string, number>()
        for (const c of lista) {
          contagensSit.set(c.situacao, (contagensSit.get(c.situacao) ?? 0) + 1)
        }
        const opcoesSit = (etapa.situacoes.length
          ? etapa.situacoes
          : situacoes.filter((s) => s.etapa === etapa.id)
        ).filter((s) => (contagensSit.get(s.id) ?? 0) > 0)
        const visiveis = filtroAtivo
          ? lista.filter((c) => c.situacao === filtroAtivo)
          : lista
        const totalPaginas = Math.max(1, Math.ceil(visiveis.length / POR_PAGINA))
        const pagAtual = Math.min(paginaPorEtapa[etapa.id] ?? 0, totalPaginas - 1)
        const fatia = visiveis.slice(pagAtual * POR_PAGINA, (pagAtual + 1) * POR_PAGINA)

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
                {filtroAtivo ? `${visiveis.length}/${lista.length}` : lista.length}
              </span>
              {etapa.id === 'agenda' && <span className="ml-auto text-[11px] text-muted">tem dinheiro em jogo</span>}
            </button>

            {aberta && (
              <div className="overflow-x-auto border-t border-line">
                {opcoesSit.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-panel2/40 px-4 py-2">
                    <button
                      type="button"
                      onClick={() => escolherFiltro(etapa.id, '')}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        !filtroAtivo
                          ? 'border-accent bg-accent/15 text-txt'
                          : 'border-line text-muted hover:text-txt'
                      }`}
                    >
                      Todas ({lista.length})
                    </button>
                    {opcoesSit.map((s) => {
                      const ativo = filtroAtivo === s.id
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => escolherFiltro(etapa.id, s.id)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                            ativo
                              ? 'border-accent bg-accent/15 text-txt'
                              : 'border-line text-muted hover:text-txt'
                          }`}
                        >
                          {s.rotulo} ({contagensSit.get(s.id) ?? 0})
                        </button>
                      )
                    })}
                  </div>
                )}
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="text-left text-muted">
                      <Th>Cliente</Th>
                      <Th>Categoria</Th>
                      <Th>Situação</Th>
                      <Th>
                        <button
                          type="button"
                          onClick={() =>
                            setOrdemHierarquica((o) =>
                              o === 'aproximacao' ? 'padrao' : 'aproximacao',
                            )
                          }
                          className={`inline-flex items-center gap-1 hover:text-txt ${
                            ordemHierarquica === 'aproximacao' ? 'font-bold text-accent' : ''
                          }`}
                          title="Alternar ordenação hierárquica por aproximação (Ato/Fase)"
                        >
                          Fase / Grupo {ordemHierarquica === 'aproximacao' ? '↓' : '↕'}
                        </button>
                      </Th>
                      <Th>Próxima ação</Th>
                      <Th className="text-right">Total</Th>
                      <Th className="text-right">Pago</Th>
                      <Th className="text-right">Saldo</Th>
                      <Th>Contato</Th>
                      <Th>Última tattoo</Th>
                      <Th aria-label="Ações" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {fatia.map((c) => (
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
                {totalPaginas > 1 && (
                  <div className="flex items-center justify-between border-t border-line bg-panel2/40 px-4 py-2 text-[11.5px] text-muted">
                    <button
                      type="button"
                      disabled={pagAtual === 0}
                      onClick={() =>
                        setPaginaPorEtapa((p) => ({ ...p, [etapa.id]: Math.max(0, pagAtual - 1) }))
                      }
                      className="rounded-[6px] border border-line bg-panel px-2.5 py-0.5 hover:border-accent hover:text-txt disabled:opacity-40"
                    >
                      Anterior
                    </button>
                    <span className="tabular-nums">
                      Mostrando {pagAtual * POR_PAGINA + 1}–{Math.min((pagAtual + 1) * POR_PAGINA, visiveis.length)} de {visiveis.length} (Página {pagAtual + 1}/{totalPaginas})
                    </span>
                    <button
                      type="button"
                      disabled={pagAtual >= totalPaginas - 1}
                      onClick={() =>
                        setPaginaPorEtapa((p) => ({
                          ...p,
                          [etapa.id]: Math.min(totalPaginas - 1, pagAtual + 1),
                        }))
                      }
                      className="rounded-[6px] border border-line bg-panel px-2.5 py-0.5 hover:border-accent hover:text-txt disabled:opacity-40"
                    >
                      Próxima
                    </button>
                  </div>
                )}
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
  const salvar = useSalvarCliente()
  const [editIg, setEditIg] = useState(false)
  const [igDraft, setIgDraft] = useState('')
  const revisarCenso = c.observacao.includes('[revisar_censo]')

  const gravarIgRapido = () => {
    const limpo = igDraft.trim().replace(/^@+/, '')
    if (!limpo) {
      setEditIg(false)
      return
    }
    salvar.mutate(
      { id: c.id, dados: { nome: c.nome, instagram: limpo } },
      { onSuccess: () => setEditIg(false) },
    )
  }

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
        {revisarCenso && (
          <span className="mt-0.5 inline-block rounded bg-err/15 px-1.5 py-0.5 text-[10px] font-medium text-err">
            revisar censo
          </span>
        )}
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
          {c.situacao === 'respondeu' ? (
            <CheckCheck size={13} className="shrink-0 text-warn" aria-label="Respondeu" />
          ) : c.situacao === 'aguardando' || c.situacao === 'mostrei' ? (
            <Check size={13} className="shrink-0 text-warn/80" aria-label="Enviado" />
          ) : URGENTE.has(c.situacao) ? (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
          ) : null}
          {info?.rotulo ?? c.situacao}
        </span>
      </td>

      <td className="whitespace-nowrap px-3 py-2.5 text-[12px]">
        {(() => {
          const fase = faseCliente(c)
          return (
            <div className="flex flex-col gap-1">
              {fase ? (
                <span className={fase.cor}>{fase.rotulo}</span>
              ) : (
                <span className="text-muted">--</span>
              )}
              <select
                value={c.grupo_campanha || ''}
                onChange={(e) =>
                  salvar.mutate({
                    id: c.id,
                    dados: { nome: c.nome, grupo_campanha: e.target.value },
                  })
                }
                disabled={salvar.isPending}
                aria-label={`Grupo de campanha de ${c.nome}`}
                className="w-fit rounded border border-line/80 bg-bg px-1.5 py-0.5 text-[10.5px] text-muted outline-none focus:border-accent focus:text-txt"
              >
                {OPCOES_GRUPO.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.rotulo}
                  </option>
                ))}
              </select>
            </div>
          )
        })()}
      </td>

      <td className="whitespace-nowrap px-3 py-2.5 text-[12px]">
        {c.proxima_acao_em ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
              c.proxima_vencida ? 'bg-warn/15 font-semibold text-warn' : 'bg-panel2 text-muted'
            }`}
            title={c.proxima_vencida ? 'Vencida — falar hoje' : 'Agendada'}
          >
            {ACAO_ROTULO[c.proxima_acao] ?? (c.proxima_acao || 'Ação')} · {dataBr(c.proxima_acao_em)}
          </span>
        ) : (
          <span className="text-muted">--</span>
        )}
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
          {!c.instagram && !editIg && (
            <button
              type="button"
              onClick={() => {
                setIgDraft('')
                setEditIg(true)
              }}
              className="rounded border border-line/70 px-1.5 py-0.5 text-[10px] text-muted hover:border-accent hover:text-txt"
              title="Preencher @instagram rápido"
            >
              + @ig
            </button>
          )}
          {editIg && (
            <span className="flex items-center gap-1">
              <input
                type="text"
                value={igDraft}
                onChange={(e) => setIgDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') gravarIgRapido()
                  if (e.key === 'Escape') setEditIg(false)
                }}
                placeholder="@handle"
                className="w-[104px] rounded border border-accent bg-bg px-1.5 py-0.5 text-[11px] text-txt outline-none"
                autoFocus
              />
              <button
                type="button"
                disabled={salvar.isPending}
                onClick={gravarIgRapido}
                className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-bg"
              >
                OK
              </button>
            </span>
          )}
        </span>
      </td>

      <td className="whitespace-nowrap px-3 py-2.5 text-muted">
        {dataBr(c.ultima_tatuagem) || '--'}
      </td>

      <td className="px-3 py-2.5">
        <span className="flex justify-end gap-1.5">
          <button
            type="button"
            onClick={onAbrir}
            className="text-muted hover:text-txt"
            title="Editar ficha"
            aria-label={`Editar ${c.nome}`}
          >
            <Pencil size={14} />
          </button>
          {c.situacao !== 'bloqueado' && (
            <button
              type="button"
              disabled={salvar.isPending}
              onClick={() => {
                if (
                  confirm(
                    `Bloquear ${c.nome}? O histórico é preservado e o Mercúrio não reimportará este contato.`,
                  )
                ) {
                  salvar.mutate({
                    id: c.id,
                    dados: { nome: c.nome, situacao: 'bloqueado' },
                  })
                }
              }}
              className="text-muted hover:text-warn"
              title="Bloquear contato (preserva histórico e impede reimportação)"
              aria-label={`Bloquear ${c.nome}`}
            >
              <Ban size={14} />
            </button>
          )}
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