/**
 * Agenda por DIA.
 *
 * A unidade e o dia, nao o horario: o cliente ouve "chega as 10h", mas quem
 * organiza a semana e o dia. Cada coluna carrega ordem, carga (contra o teto
 * de horas) e o estado do sinal -- porque nao se tatua quem nao pagou o
 * deposito.
 *
 * O tray "A AGENDAR" e o coracao: quem pagou e ainda nao tem data. Arrastar
 * um para uma coluna e o ato de agendar, e resolve os dois problemas de uma
 * vez (o dinheiro parado e a data vazia).
 */

import { useEffect, useState, type ReactNode } from 'react'
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  GripVertical,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react'
import { useAgenda, useRemoverSessao, useSalvarSessao, type VistaAgenda } from './useAgenda'
import {
  useAddPalacio,
  useDeletePalacio,
  useFecharPalacio,
  useFeitoPalacio,
  usePalacioDia,
  useReabrirPalacio,
  useUpdatePalacio,
} from './usePalacio'
import { useClientes } from '../clientes/useClientes'
import { navegar, useRota } from '../../shell/useRota'
import { PainelPostsTarefas } from './PainelPostsTarefas'
import { diaCurto, diaMes, hoje, isoDia, maisDias, segundaDe } from '../../lib/format'
import type {
  LembreteSessao,
  Mes,
  PalacioArquivo as PalacioDiaFechado,
  PalacioDia,
  PalacioItem,
  PalacioPrioridade,
  PalacioTipo,
  ResumoDia,
  Sessao,
} from '../../types/api'

type Fonte = 'estudio' | 'palacio' | 'tudo'

const ROTULO_FONTE: Record<Fonte, string> = {
  estudio: 'Estúdio',
  palacio: 'Palácio',
  tudo: 'Tudo',
}

export function Agenda() {
  const rota = useRota()
  const modoPosts = rota.vista === 'posts'
  const [vista, setVista] = useState<VistaAgenda>('semana')
  const [fonte, setFonte] = useState<Fonte>(() => {
    const inicial = rota.fonte
    return inicial === 'palacio' || inicial === 'tudo' ? inicial : 'estudio'
  })

  useEffect(() => {
    if (rota.fonte === 'palacio' || rota.fonte === 'tudo' || rota.fonte === 'estudio') {
      setFonte(rota.fonte)
    }
  }, [rota.fonte])
  const [referencia, setReferencia] = useState(() => isoDia(segundaDe(new Date())))
  const [criando, setCriando] = useState<{ clienteId?: number; dia: string } | null>(null)

  const vistaEfetiva: VistaAgenda = fonte === 'estudio' ? vista : 'dia'
  const { data, isLoading, error } = useAgenda({ vista: vistaEfetiva, referencia })
  const palacio = usePalacioDia(referencia, fonte !== 'estudio')
  const clientes = useClientes()
  const salvar = useSalvarSessao()
  const remover = useRemoverSessao()

  const nomes = new Map((clientes.data?.clientes ?? []).map((c) => [c.id, c.nome]))
  const nomeDe = (id: number) => nomes.get(id) ?? `cliente #${id}`

  const mover = (passo: number) => {
    if (vistaEfetiva === 'mes') {
      const [a, m] = referencia.split('-').map(Number)
      setReferencia(isoDia(new Date(a, m - 1 + passo, 1)))
    } else if (vistaEfetiva === 'dia') {
      setReferencia(maisDias(referencia, passo))
    } else {
      setReferencia(maisDias(referencia, passo * 7))
    }
  }

  const trocarVista = (v: VistaAgenda) => {
    if (v === 'semana') {
      setReferencia(isoDia(segundaDe(new Date(`${referencia}T12:00:00`))))
    } else if (v === 'mes') {
      setReferencia(`${referencia.slice(0, 7)}-01`)
    }
    setVista(v)
  }

  const trocarFonte = (f: Fonte) => {
    if (f !== 'estudio' && vista !== 'dia') {
      setReferencia(hoje())
    }
    setFonte(f)
  }

  const agendar = (clienteId: number, dia: string) =>
    salvar.mutate({ cliente_id: clienteId, dia, duracao_min: 120 })

  if (modoPosts) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-y-auto">
        <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <h1 className="text-[17px] font-semibold">Agenda · Posts &amp; Tarefas</h1>
          <div className="ml-2 flex overflow-hidden rounded-[8px] border border-line">
            <button
              type="button"
              onClick={() => navegar('agenda', 'sessoes')}
              className="px-2.5 py-1 text-[12px] text-muted hover:text-txt"
            >
              Sessões
            </button>
            <button
              type="button"
              onClick={() => navegar('agenda', 'posts')}
              className="bg-panel2 px-2.5 py-1 text-[12px] font-medium text-accent"
            >
              Posts &amp; Tarefas
            </button>
          </div>
        </header>
        <PainelPostsTarefas />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
        <h1 className="text-[17px] font-semibold">Agenda</h1>

        <div className="ml-2 flex overflow-hidden rounded-[8px] border border-line">
          <button
            type="button"
            onClick={() => navegar('agenda', 'posts')}
            className="border-r border-line px-2.5 py-1 text-[12px] text-muted hover:text-txt"
          >
            Posts &amp; Tarefas
          </button>
          {(Object.keys(ROTULO_FONTE) as Fonte[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => trocarFonte(f)}
              className={`px-2.5 py-1 text-[12px] ${
                fonte === f ? 'bg-panel2 text-txt' : 'text-muted hover:text-txt'
              }`}
            >
              {ROTULO_FONTE[f]}
            </button>
          ))}
        </div>

        {fonte === 'estudio' && (
          <div className="flex overflow-hidden rounded-[8px] border border-line">
            {(['semana', 'mes', 'dia'] as VistaAgenda[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => trocarVista(v)}
                className={`px-2.5 py-1 text-[12px] capitalize ${
                  vista === v ? 'bg-panel2 text-txt' : 'text-muted hover:text-txt'
                }`}
              >
                {v === 'mes' ? 'mês' : v}
              </button>
            ))}
          </div>
        )}

        <span className="ml-2 flex items-center gap-1">
          <button type="button" onClick={() => mover(-1)} className="rounded-[7px] border border-line px-1.5 py-1 text-muted hover:text-txt" aria-label="Anterior">
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() =>
              setReferencia(
                isoDia(vistaEfetiva === 'semana' ? segundaDe(new Date()) : new Date()),
              )
            }
            className="rounded-[7px] border border-line px-2 py-1 text-[12px] text-muted hover:text-txt"
          >
            hoje
          </button>
          <button type="button" onClick={() => mover(1)} className="rounded-[7px] border border-line px-1.5 py-1 text-muted hover:text-txt" aria-label="Próximo">
            <ChevronRight size={14} />
          </button>
        </span>

        <span className="text-[12px] text-muted">
          {vistaEfetiva === 'mes'
            ? new Date(`${referencia}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
            : vistaEfetiva === 'dia'
              ? diaMes(referencia)
              : `${diaCurto(data?.semana?.inicio ?? referencia)} — ${diaCurto(data?.semana?.fim ?? '')}`}
        </span>

        {fonte === 'estudio' && (
          <button
            type="button"
            onClick={() => setCriando({ dia: vista === 'dia' ? referencia : hoje() })}
            className="ml-auto flex items-center gap-1.5 rounded-[8px] bg-accent px-3 py-1.5 font-medium text-white"
          >
            <Plus size={14} /> Nova sessão
          </button>
        )}
      </header>

      {isLoading && <div className="p-6 text-muted">Carregando…</div>}
      {error && <div className="p-6 text-err">{String(error)}</div>}

      {fonte === 'palacio' ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <PalacioPainel
            dia={referencia}
            data={palacio.data?.dia}
            atrasados={palacio.data?.atrasados ?? []}
            carregando={palacio.isLoading}
          />
          <PalacioArquivo dias={palacio.data?.arquivo ?? []} />
        </div>
      ) : (
        data && (
          <div
            className={`grid min-h-0 flex-1 gap-3 p-3 ${
              fonte === 'tudo' ? 'grid-cols-[1fr_340px]' : 'grid-cols-[1fr_240px]'
            }`}
          >
            <div className="min-h-0 overflow-auto">
              {vistaEfetiva === 'mes' && data.mes && (
                <GradeMes mes={data.mes} aoAbrirDia={(d) => { setReferencia(d); setVista('dia') }} />
              )}
              {vistaEfetiva === 'semana' && data.semana && (
                <Semana
                  dias={data.semana.dias}
                  nomeDe={nomeDe}
                  aoAgendar={agendar}
                  aoRemover={(id) => remover.mutate(id)}
                  aoCriar={(dia) => setCriando({ dia })}
                />
              )}
              {vistaEfetiva === 'dia' && data.dia && (
                <Dia
                  resumo={data.dia}
                  nomeDe={nomeDe}
                  aoRemover={(id) => remover.mutate(id)}
                />
              )}
            </div>

            <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto">
              {fonte === 'tudo' && (
                <PalacioPainel
                  dia={referencia}
                  data={palacio.data?.dia}
                  atrasados={palacio.data?.atrasados ?? []}
                  carregando={palacio.isLoading}
                  compact
                />
              )}
              <Tray itens={data.a_agendar} aoAgendar={agendar} />
              <LembretesSessao itens={data.lembretes ?? []} />
              <Retoques itens={data.retoques} />
            </aside>
          </div>
        )
      )}

      {criando && (
        <NovaSessao
          dia={criando.dia}
          clienteId={criando.clienteId}
          clientes={clientes.data?.clientes ?? []}
          onFechar={() => setCriando(null)}
          onSalvar={(dados) => salvar.mutate(dados, { onSuccess: () => setCriando(null) })}
        />
      )}
    </div>
  )
}

// --- semana -------------------------------------------------------------

function Semana({
  dias,
  nomeDe,
  aoAgendar,
  aoRemover,
  aoCriar,
}: {
  dias: ResumoDia[]
  nomeDe: (id: number) => string
  aoAgendar: (clienteId: number, dia: string) => void
  aoRemover: (id: number) => void
  aoCriar: (dia: string) => void
}) {
  return (
    <div className="grid grid-cols-7 gap-2">
      {dias.map((d) => (
        <div
          key={d.dia}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const id = Number(e.dataTransfer.getData('text/plain'))
            if (id) aoAgendar(id, d.dia)
          }}
          className={`flex flex-col gap-1.5 rounded-[10px] border bg-panel p-2 ${
            d.lotado ? 'border-err/50' : d.cheio ? 'border-warn/40' : 'border-line'
          }`}
        >
          <header className="flex items-baseline justify-between">
            <span className={`text-[12px] font-semibold ${d.dia === hoje() ? 'text-accent' : ''}`}>
              {diaCurto(d.dia)}
            </span>
            <button type="button" onClick={() => aoCriar(d.dia)} className="text-muted hover:text-txt" aria-label={`Nova sessão em ${d.dia}`}>
              <Plus size={12} />
            </button>
          </header>

          <BarraCarga ocupacao={d.ocupacao} horas={d.horas} />

          {d.sessoes.map((s) => (
            <CartaoSessao key={s.id} s={s} nome={nomeDe(s.cliente_id)} aoRemover={aoRemover} />
          ))}

          {d.total === 0 && <span className="py-2 text-center text-[11px] text-muted">livre</span>}
        </div>
      ))}
    </div>
  )
}

function BarraCarga({ ocupacao, horas }: { ocupacao: number; horas: number }) {
  const pct = Math.min(100, Math.round(ocupacao * 100))
  const cor = ocupacao > 1 ? 'var(--color-err)' : ocupacao >= 0.85 ? 'var(--color-warn)' : 'var(--color-ok)'
  return (
    <div className="flex items-center gap-1.5">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel2">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: cor }} />
      </div>
      <span className="text-[10px] tabular-nums text-muted">{horas}h</span>
    </div>
  )
}

function CartaoSessao({
  s,
  nome,
  aoRemover,
}: {
  s: Sessao
  nome: string
  aoRemover: (id: number) => void
}) {
  const cor =
    s.status === 'retoque'
      ? 'var(--color-cat-teal)'
      : s.status === 'feita'
        ? 'var(--color-muted)'
        : s.status === 'cancelada'
          ? 'var(--color-err)'
          : 'var(--color-cat-violet)'
  return (
    <div
      className="group flex flex-col gap-0.5 rounded-[7px] border border-line bg-panel2 px-1.5 py-1"
      style={{ borderLeft: `3px solid ${cor}` }}
      title={`${nome} · ${s.horas}h${s.descricao ? ` · ${s.descricao}` : ''}`}
    >
      <span className="flex items-baseline gap-1">
        <span className="text-[10px] tabular-nums text-muted">{s.ordem}</span>
        <span className="truncar flex-1 text-[12px] font-medium">{nome}</span>
        <button
          type="button"
          onClick={() => aoRemover(s.id)}
          className="text-muted opacity-0 hover:text-err group-hover:opacity-100"
          aria-label={`Remover sessão de ${nome}`}
        >
          <Trash2 size={11} />
        </button>
      </span>
      <span className="text-[10px] text-muted">
        {s.hora ? `${s.hora} · ` : ''}
        {s.horas}h
        {s.status === 'sinal_pago' ? ' · sinal ok' : s.status === 'retoque' ? ' · retoque' : ''}
      </span>
    </div>
  )
}

// --- mes ----------------------------------------------------------------

function GradeMes({
  mes,
  aoAbrirDia,
}: {
  mes: Mes
  aoAbrirDia: (dia: string) => void
}) {
  const primeiro = new Date(mes.ano, mes.mes - 1, 1)
  const vazios = (primeiro.getDay() + 6) % 7 // segunda = 0

  return (
    <div className="grid grid-cols-7 gap-1">
      {['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].map((d) => (
        <div key={d} className="px-1 pb-1 text-center text-[10px] uppercase text-muted">
          {d}
        </div>
      ))}
      {Array.from({ length: vazios }).map((_, i) => (
        <div key={`v${i}`} />
      ))}
      {mes.dias.map((c) => (
        <button
          key={c.dia}
          type="button"
          onClick={() => aoAbrirDia(c.dia)}
          className={`flex h-[62px] flex-col gap-1 rounded-[8px] border p-1.5 text-left ${
            c.lotado ? 'border-err/50' : c.total ? 'border-line' : 'border-line/50'
          } bg-panel hover:border-accent/50`}
        >
          <span className={`text-[11px] ${c.dia === hoje() ? 'font-semibold text-accent' : 'text-muted'}`}>
            {Number(c.dia.slice(8))}
          </span>
          {c.total > 0 && (
            <>
              <BarraCarga ocupacao={c.ocupacao} horas={c.horas} />
              <span className="text-[10px] text-muted">{c.total} sessão</span>
            </>
          )}
        </button>
      ))}
    </div>
  )
}

// --- dia ----------------------------------------------------------------

function Dia({
  resumo,
  nomeDe,
  aoRemover,
}: {
  resumo: ResumoDia
  nomeDe: (id: number) => string
  aoRemover: (id: number) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 rounded-[10px] border border-line bg-panel px-3 py-2">
        <span className="font-semibold">{diaCurto(resumo.dia)}</span>
        <BarraCarga ocupacao={resumo.ocupacao} horas={resumo.horas} />
        <span className="text-[12px] text-muted">
          {resumo.total} sessão(ões) · {resumo.horas}h de {Math.round(resumo.capacidade_min / 60)}h
        </span>
      </div>
      {resumo.sessoes.length === 0 && (
        <p className="rounded-[10px] border border-line bg-panel p-6 text-center text-muted">
          Dia livre.
        </p>
      )}
      {resumo.sessoes.map((s) => (
        <div key={s.id} className="flex items-center gap-3 rounded-[10px] border border-line bg-panel px-3 py-2.5">
          <span className="text-[12px] tabular-nums text-muted">{s.ordem}</span>
          <span className="font-medium">{nomeDe(s.cliente_id)}</span>
          <span className="text-[12px] text-muted">
            {s.hora ? `${s.hora} · ` : ''}
            {s.horas}h
            {s.descricao ? ` · ${s.descricao}` : ''}
          </span>
          <span className="ml-auto text-[12px] text-muted">{s.status.replace('_', ' ')}</span>
          <button type="button" onClick={() => aoRemover(s.id)} className="text-muted hover:text-err" aria-label="Remover sessão">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

// --- tray ---------------------------------------------------------------

function Tray({
  itens,
  aoAgendar,
}: {
  itens: { cliente_id: number; nome: string; situacao: string; valor_pago: string; valor_total: string }[]
  aoAgendar: (clienteId: number, dia: string) => void
}) {
  return (
    <section className="rounded-[10px] border border-warn/40 bg-panel">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2">
        <CalendarDays size={13} className="text-warn" />
        <span className="text-[12px] font-semibold">A agendar</span>
        <span className="ml-auto rounded-full bg-warn/15 px-2 text-[11px] tabular-nums text-warn">
          {itens.length}
        </span>
      </header>
      {itens.length === 0 ? (
        <p className="px-3 py-2.5 text-[11px] text-muted">ninguem pago esperando data</p>
      ) : (
        <ul className="flex flex-col">
          {itens.map((c) => (
            <li
              key={c.cliente_id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', String(c.cliente_id))}
              className="flex cursor-grab items-center gap-1.5 border-b border-line/60 px-3 py-2 last:border-b-0 active:cursor-grabbing"
              title="Arraste para um dia da semana"
            >
              <GripVertical size={12} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <span className="truncar block text-[12px] font-medium">{c.nome}</span>
                <span className="block text-[10px] text-muted">
                  {c.valor_pago || c.valor_total || 'sem valor anotado'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => aoAgendar(c.cliente_id, hoje())}
                className="shrink-0 rounded-[6px] border border-line px-1.5 py-0.5 text-[10px] text-muted hover:text-txt"
                title="Agendar para hoje"
              >
                hoje
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function LembretesSessao({ itens }: { itens: LembreteSessao[] }) {
  const [copiadoId, setCopiadoId] = useState<number | null>(null)
  if (itens.length === 0) return null
  return (
    <section className="rounded-[10px] border border-accent/40 bg-panel">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2">
        <MessageCircle size={13} className="text-accent" />
        <span className="text-[12px] font-semibold">Lembretes 48h / 24h</span>
        <span className="ml-auto rounded-full bg-accent/15 px-2 text-[11px] tabular-nums text-accent">
          {itens.length}
        </span>
      </header>
      <ul className="flex flex-col">
        {itens.map((l) => (
          <li key={l.sessao_id} className="flex flex-col gap-1 border-b border-line/60 px-3 py-2 last:border-b-0">
            <div className="flex items-center justify-between gap-2">
              <span className="truncar text-[12px] font-medium">{l.nome}</span>
              <span className="shrink-0 rounded bg-panel2 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                {l.janela}
              </span>
            </div>
            <span className="text-[10.5px] text-muted">
              {diaCurto(l.dia)}{l.hora ? ` · ${l.hora}` : ''}{l.descricao ? ` · ${l.descricao}` : ''}
            </span>
            <div className="mt-0.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(l.texto_rascunho).catch(() => {})
                  setCopiadoId(l.sessao_id)
                  setTimeout(() => setCopiadoId(null), 1500)
                }}
                className="flex items-center gap-1 rounded-[6px] border border-line px-1.5 py-0.5 text-[10px] text-muted hover:text-txt"
              >
                {copiadoId === l.sessao_id ? <Check size={10} /> : <Copy size={10} />}
                {copiadoId === l.sessao_id ? 'copiado' : 'copiar'}
              </button>
              {l.url_whats && (
                <a
                  href={l.url_whats}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="rounded-[6px] bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent hover:bg-accent/25"
                >
                  WhatsApp
                </a>
              )}
              {l.url_instagram && (
                <a
                  href={l.url_instagram}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => navigator.clipboard.writeText(l.texto_rascunho).catch(() => {})}
                  className="rounded-[6px] border border-line px-1.5 py-0.5 text-[10px] text-muted hover:text-txt"
                >
                  IG (copiar+abrir)
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Retoques({ itens }: { itens: { sessao_id: number; nome: string; dia: string; duracao_min: number }[] }) {
  if (itens.length === 0) return null
  return (
    <section className="rounded-[10px] border border-line bg-panel">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2">
        <RotateCcw size={13} className="text-cat-teal" />
        <span className="text-[12px] font-semibold">Retoques (30 dias)</span>
      </header>
      <ul className="flex flex-col">
        {itens.map((r) => (
          <li key={r.sessao_id} className="border-b border-line/60 px-3 py-2 last:border-b-0">
            <span className="truncar block text-[12px] font-medium">{r.nome}</span>
            <span className="block text-[10px] text-muted">
              tatuou em {diaCurto(r.dia)} · {Math.round(r.duracao_min / 60)}h
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

// --- nova sessao --------------------------------------------------------

function NovaSessao({
  dia,
  clienteId,
  clientes,
  onFechar,
  onSalvar,
}: {
  dia: string
  clienteId?: number
  clientes: { id: number; nome: string }[]
  onFechar: () => void
  onSalvar: (dados: Record<string, unknown>) => void
}) {
  const [alvo, setAlvo] = useState(clienteId ?? clientes[0]?.id ?? 0)
  const [quando, setQuando] = useState(dia)
  const [horas, setHoras] = useState(2)
  const [status, setStatus] = useState('planejada')
  const [descricao, setDescricao] = useState('')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onFechar}>
      <div
        className="w-full max-w-[420px] rounded-[12px] border border-line bg-panel p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-[15px] font-semibold">Nova sessão</h2>

        <label className="mb-2 flex flex-col gap-1">
          <span className="text-[11px] text-muted">Cliente</span>
          <select className="input" value={alvo} onChange={(e) => setAlvo(Number(e.target.value))}>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </label>

        <div className="mb-2 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-muted">Dia</span>
            <input type="date" className="input" value={quando} onChange={(e) => setQuando(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-muted">Duração (horas)</span>
            <input
              type="number"
              min={0}
              step={0.5}
              className="input"
              value={horas}
              onChange={(e) => setHoras(Number(e.target.value))}
            />
          </label>
        </div>

        <label className="mb-2 flex flex-col gap-1">
          <span className="text-[11px] text-muted">Situação da sessão</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="planejada">planejada</option>
            <option value="sinal_pago">sinal pago</option>
            <option value="retoque">retoque</option>
            <option value="feita">feita</option>
          </select>
        </label>

        <label className="mb-3 flex flex-col gap-1">
          <span className="text-[11px] text-muted">Descrição (opcional)</span>
          <input className="input" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="fechamento, braço…" />
        </label>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onFechar} className="rounded-[8px] border border-line px-3 py-1.5 text-muted hover:text-txt">
            Cancelar
          </button>
          <button
            type="button"
            disabled={!alvo || !quando}
            onClick={() =>
              onSalvar({
                cliente_id: alvo,
                dia: quando,
                duracao_min: Math.round(horas * 60),
                status,
                descricao,
              })
            }
            className="rounded-[8px] bg-accent px-3 py-1.5 font-medium text-white disabled:opacity-50"
          >
            Agendar
          </button>
        </div>
      </div>
    </div>
  )
}

// --- palacio ------------------------------------------------------------

function PalacioPainel({
  dia,
  data,
  atrasados = [],
  carregando,
  compact = false,
}: {
  dia: string
  data?: PalacioDia
  atrasados?: PalacioItem[]
  carregando?: boolean
  compact?: boolean
}) {
  const feito = useFeitoPalacio()
  const remover = useDeletePalacio()
  const fechar = useFecharPalacio()
  const reabrir = useReabrirPalacio()
  const [modal, setModal] = useState<{ item?: PalacioItem } | null>(null)

  const itens = (data?.itens ?? []).filter((i) => i.tipo !== 'publicacao')
  // As atrasadas vivem na faixa vermelha; nao se repetem nas listas do dia.
  const tarefas = (data?.tarefas ?? []).filter((i) => !i.atrasado && i.tipo !== 'publicacao')
  const obrigacoes = (data?.obrigacoes ?? []).filter((i) => !i.atrasado && i.tipo !== 'publicacao')
  const atrasadosVisiveis = atrasados.filter((i) => i.tipo !== 'publicacao')
  const abertas = itens.filter((i) => !i.feito).length
  const fechado = data?.fechado ?? false

  return (
    <section
      className={
        compact
          ? 'flex flex-col gap-2 rounded-[10px] border border-line bg-panel p-2.5'
          : 'flex flex-col gap-3 rounded-[12px] border border-line bg-panel p-3'
      }
    >
      <header className="flex flex-wrap items-center gap-2">
        <CalendarDays size={14} className="text-accent" />
        <h2 className={compact ? 'text-[13px] font-semibold' : 'font-semibold'}>Palácio</h2>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
          {abertas} em aberto
        </span>
        {fechado && (
          <span className="rounded-full bg-ok/15 px-2 py-0.5 text-[11px] text-ok">fechado</span>
        )}
        <span className="ml-auto flex gap-1.5">
          <button
            type="button"
            onClick={() => setModal({})}
            className="flex items-center gap-1 rounded-[6px] bg-accent px-2 py-0.5 text-[10px] font-medium text-white"
          >
            <Plus size={11} /> nova
          </button>
          {fechado ? (
            <button
              type="button"
              onClick={() => reabrir.mutate(dia)}
              className="rounded-[6px] border border-line px-1.5 py-0.5 text-[10px] text-muted hover:text-txt"
            >
              reabrir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Fechar o dia ${dia}?`)) fechar.mutate({ dia })
              }}
              className="rounded-[6px] border border-line px-1.5 py-0.5 text-[10px] text-muted hover:text-txt"
            >
              fechar dia
            </button>
          )}
        </span>
      </header>

      {carregando && <p className="text-[12px] text-muted">Carregando…</p>}
      {!carregando && itens.length === 0 && (
        <p className="text-[12px] text-muted">Nada para este dia.</p>
      )}

      {atrasadosVisiveis.length > 0 && (
        <div className="rounded-[8px] border border-err/40 bg-err/10 p-2">
          <h3 className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wide text-err">
            <AlertTriangle size={11} /> atrasadas ({atrasadosVisiveis.length})
          </h3>
          <ul className="flex flex-col gap-1">
            {atrasadosVisiveis.map((item) => (
              <PalacioLinha
                key={`atrasada-${item.id}`}
                item={item}
                aoFeito={() => feito.mutate({ id: item.id, feito: true })}
                aoEditar={() => setModal({ item })}
                aoRemover={() => remover.mutate(item.id)}
              />
            ))}
          </ul>
        </div>
      )}

      {obrigacoes.length > 0 && (
        <div>
          <h3 className="mb-1 text-[10px] uppercase tracking-wide text-muted">obrigações</h3>
          <ul className="flex flex-col gap-1">
            {obrigacoes.map((item) => (
              <PalacioLinha
                key={item.id}
                item={item}
                aoFeito={() => feito.mutate({ id: item.id, feito: !item.feito })}
                aoEditar={() => setModal({ item })}
                aoRemover={() => remover.mutate(item.id)}
              />
            ))}
          </ul>
        </div>
      )}

      {tarefas.length > 0 && (
        <div>
          <h3 className="mb-1 text-[10px] uppercase tracking-wide text-muted">tarefas</h3>
          <ul className="flex flex-col gap-1">
            {tarefas.map((item) => (
              <PalacioLinha
                key={item.id}
                item={item}
                aoFeito={() => feito.mutate({ id: item.id, feito: !item.feito })}
                aoEditar={() => setModal({ item })}
                aoRemover={() => remover.mutate(item.id)}
              />
            ))}
          </ul>
        </div>
      )}

      {data?.conclusoes.length ? (
        <div>
          <h3 className="mb-1 text-[10px] uppercase tracking-wide text-muted">conclusões</h3>
          <ul className="flex flex-col gap-0.5 text-[11px] text-muted">
            {data.conclusoes.map((c, i) => (
              <li key={i}>* {c}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {modal && (
        <PalacioItemModal
          dia={dia}
          item={modal.item}
          onFechar={() => setModal(null)}
        />
      )}
    </section>
  )
}

function PalacioLinha({
  item,
  aoFeito,
  aoEditar,
  aoRemover,
}: {
  item: PalacioItem
  aoFeito: () => void
  aoEditar: () => void
  aoRemover: () => void
}) {
  return (
    <li
      className={
        'flex items-center gap-1.5 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[12px] ' +
        (item.feito ? 'opacity-60' : '')
      }
    >
      <button
        type="button"
        onClick={aoFeito}
        className="shrink-0 text-muted hover:text-ok"
        aria-label={item.feito ? 'Reabrir' : 'Concluir'}
      >
        {item.feito ? (
          <Check size={12} className="text-ok" />
        ) : (
          <span className="block h-3 w-3 rounded-[3px] border border-line" />
        )}
      </button>
      <span className="min-w-0 flex-1">
        <span className="block truncar">{item.texto}</span>
        {item.observacao && (
          <span className="block truncar text-[10px] text-muted">{item.observacao}</span>
        )}
      </span>
      {item.prazo && (
        <span
          className={
            'flex shrink-0 items-center gap-0.5 text-[10px] tabular-nums ' +
            (item.atrasado
              ? 'text-err'
              : item.vence_hoje
                ? 'text-warn'
                : 'text-muted')
          }
          title={`Prazo: ${item.prazo}`}
        >
          <CalendarDays size={10} />
          {item.atrasado ? `atrasada ${item.dias_atraso}d` : item.vence_hoje ? 'vence hoje' : item.prazo.slice(5)}
        </span>
      )}
      {item.hora && (
        <span className="flex shrink-0 items-center gap-0.5 text-[10px] tabular-nums text-muted">
          <Clock size={10} /> {item.hora}
        </span>
      )}
      {item.tipo !== 'obrigacao' && (
        <span
          className={
            'shrink-0 text-[10px] uppercase ' +
            (item.prioridade === 'alta'
              ? 'text-err'
              : item.prioridade === 'media'
                ? 'text-warn'
                : 'text-muted')
          }
        >
          {item.prioridade}
        </span>
      )}
      {item.materia && (
        <span className="shrink-0 text-[10px] text-muted">{item.materia}</span>
      )}
      <button
        type="button"
        onClick={aoEditar}
        className="shrink-0 text-muted hover:text-txt"
        aria-label="Editar"
      >
        <Pencil size={11} />
      </button>
      <button
        type="button"
        onClick={aoRemover}
        className="shrink-0 text-muted hover:text-err"
        aria-label="Remover"
      >
        <Trash2 size={11} />
      </button>
    </li>
  )
}

function PalacioItemModal({
  dia,
  item,
  onFechar,
}: {
  dia: string
  item?: PalacioItem
  onFechar: () => void
}) {
  const add = useAddPalacio()
  const update = useUpdatePalacio()
  const editando = Boolean(item?.id)

  const [texto, setTexto] = useState(item?.texto ?? '')
  const [tipo, setTipo] = useState<PalacioTipo>(item?.tipo ?? 'tarefa')
  const [prioridade, setPrioridade] = useState<PalacioPrioridade>(
    item?.prioridade ?? 'media',
  )
  const [materia, setMateria] = useState(item?.materia ?? '')
  const [alvo, setAlvo] = useState(item?.alvo ?? '')
  const [hora, setHora] = useState(item?.hora ?? '')
  const [aviso, setAviso] = useState(item?.aviso ?? '')
  const [observacao, setObservacao] = useState(item?.observacao ?? '')
  const [prazo, setPrazo] = useState(item?.prazo ?? '')
  const [linkPublicado, setLinkPublicado] = useState(item?.link_publicado ?? '')
  const [erro, setErro] = useState('')

  const salvar = () => {
    const limpo = texto.trim()
    if (!limpo) return
    setErro('')
    const dados = {
      dia: item?.dia ?? dia,
      tipo,
      texto: limpo,
      prioridade,
      materia: materia.trim(),
      alvo: alvo.trim(),
      hora: tipo === 'obrigacao' ? hora : '',
      aviso: tipo === 'obrigacao' ? aviso : '',
      observacao: observacao.trim(),
      prazo,
      link_publicado: linkPublicado.trim(),
    }
    if (editando && item) {
      update.mutate(
        { id: item.id, dados },
        {
          onSuccess: onFechar,
          onError: (e) => setErro(String(e)),
        },
      )
    } else {
      add.mutate(dados, {
        onSuccess: onFechar,
        onError: (e) => setErro(String(e)),
      })
    }
  }

  const ocupado = add.isPending || update.isPending

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div className="mt-8 w-full max-w-[560px] rounded-[12px] border border-line bg-panel">
        <header className="flex items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="font-semibold">
            {editando ? 'Editar tarefa do Palácio' : 'Nova tarefa do Palácio'}
          </h2>
          <button
            type="button"
            onClick={onFechar}
            className="ml-auto text-muted hover:text-txt"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex flex-col gap-3 p-4">
          <PalacioCampo rotulo="O que anotar" obrigatorio>
            <input
              autoFocus
              className="input"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="ex.: estudar LDB art. 3"
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && salvar()}
            />
          </PalacioCampo>

          <div className="grid grid-cols-2 gap-3">
            <PalacioCampo rotulo="Tipo">
              <select
                className="input"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as PalacioTipo)}
              >
                <option value="tarefa">tarefa</option>
                <option value="obrigacao">obrigação</option>
                <option value="publicacao">publicaÇÃo</option>
                <option value="criacao">criaÇÃo</option>
              </select>
            </PalacioCampo>
            <PalacioCampo rotulo="Prioridade">
              <select
                className="input"
                value={prioridade}
                onChange={(e) => setPrioridade(e.target.value as PalacioPrioridade)}
              >
                <option value="alta">alta</option>
                <option value="media">média</option>
                <option value="baixa">baixa</option>
              </select>
            </PalacioCampo>
          </div>

          {tipo === 'obrigacao' && (
            <div className="grid grid-cols-2 gap-3">
              <PalacioCampo rotulo="Hora">
                <input
                  type="time"
                  className="input"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                />
              </PalacioCampo>
              <PalacioCampo rotulo="Aviso" dica="opcional">
                <input
                  type="time"
                  className="input"
                  value={aviso}
                  onChange={(e) => setAviso(e.target.value)}
                />
              </PalacioCampo>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <PalacioCampo rotulo="Matéria" dica="opcional">
              <input
                className="input"
                value={materia}
                onChange={(e) => setMateria(e.target.value)}
                placeholder="ex.: LDB"
              />
            </PalacioCampo>
            <PalacioCampo rotulo="Alvo" dica="opcional">
              <input
                className="input"
                value={alvo}
                onChange={(e) => setAlvo(e.target.value)}
                placeholder="ex.: concurso"
              />
            </PalacioCampo>
          </div>

          <PalacioCampo rotulo="Prazo / data de término" dica="opcional">
            <input
              type="date"
              className="input"
              value={prazo}
              onChange={(e) => setPrazo(e.target.value)}
            />
          </PalacioCampo>

          {(tipo === 'publicacao' || tipo === 'criacao' || linkPublicado) && (
            <PalacioCampo rotulo="Link do post / Reels publicado" dica="opcional">
              <input
                type="url"
                className="input"
                value={linkPublicado}
                onChange={(e) => setLinkPublicado(e.target.value)}
                placeholder="https://instagram.com/p/..."
              />
            </PalacioCampo>
          )}

          <PalacioCampo rotulo="Nota / mensagem" dica="opcional">
            <textarea
              className="input min-h-[72px] resize-y"
              rows={3}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="uma observação, uma mensagem para lembrar…"
            />
          </PalacioCampo>

          {erro && <p className="text-[12px] text-err">{erro}</p>}
        </div>

        <footer className="flex justify-end gap-2 border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={onFechar}
            className="rounded-[8px] border border-line px-3 py-1.5 text-muted hover:text-txt"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!texto.trim() || ocupado}
            onClick={salvar}
            className="rounded-[8px] bg-accent px-3 py-1.5 font-medium text-white disabled:opacity-50"
          >
            {ocupado ? 'Salvando…' : editando ? 'Salvar' : 'Adicionar'}
          </button>
        </footer>
      </div>
    </div>
  )
}

function PalacioCampo({
  rotulo,
  dica,
  obrigatorio,
  children,
}: {
  rotulo: string
  dica?: string
  obrigatorio?: boolean
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline gap-1.5 text-[12px] text-muted">
        {rotulo}
        {obrigatorio && <span className="text-warn">*</span>}
        {dica && <span className="text-[11px] opacity-70">{dica}</span>}
      </span>
      {children}
    </label>
  )
}

function PalacioArquivo({ dias }: { dias: PalacioDiaFechado[] }) {
  if (!dias.length) return null
  return (
    <section className="mt-3 rounded-[12px] border border-line bg-panel p-3">
      <h2 className="mb-1 text-[10px] uppercase tracking-wide text-muted">arquivo</h2>
      <ul className="flex flex-col gap-0.5 text-[12px]">
        {dias.map((d) => (
          <li key={d.dia} className="flex items-center gap-2">
            <span className="tabular-nums">{d.dia}</span>
            <span className="text-[10px] text-muted">fechado</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
