import { useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Lock,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { hoje } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import type { PalacioDia, PalacioItem } from '../../types/api'
import {
  useAddPalacio,
  useFecharPalacio,
  useFeitoPalacio,
  useReabrirPalacio,
  useUpdatePalacio,
} from '../agenda/usePalacio'

function somarDias(baseIso: string, dias: number): string {
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, (d || 1) + dias)
  const ano = dt.getFullYear()
  const mes = String(dt.getMonth() + 1).padStart(2, '0')
  const dia = String(dt.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function PalacioHojeCard({
  dia,
  obrigacoes,
  tarefas,
  compacto,
}: {
  dia?: PalacioDia
  obrigacoes: PalacioItem[]
  tarefas: PalacioItem[]
  compacto?: boolean
}) {
  const marcarFeito = useFeitoPalacio()
  const atualizar = useUpdatePalacio()
  const adicionar = useAddPalacio()
  const fecharDia = useFecharPalacio()
  const reabrirDia = useReabrirPalacio()

  const [novoTexto, setNovoTexto] = useState('')
  const [novaHora, setNovaHora] = useState('')
  const [mostraForm, setMostraForm] = useState(false)
  const [mostraFeitos, setMostraFeitos] = useState(false)
  const [notaFecho, setNotaFecho] = useState('')
  const [confirmarFecho, setConfirmarFecho] = useState(false)
  const [subDraft, setSubDraft] = useState<Record<number, string>>({})
  const [subAberta, setSubAberta] = useState<number | null>(null)

  const diaAtual = dia?.dia || hoje()
  const fechados = (dia?.itens ?? []).filter((i) => i.feito && i.tipo !== 'publicacao')
  const amanha = somarDias(diaAtual, 1)
  const todosHoje = [...obrigacoes, ...tarefas, ...fechados]
  const filhosDe = (paiId: number) => todosHoje.filter((i) => i.subtarefa_de === paiId)
  const idsVisiveis = new Set([...obrigacoes, ...tarefas].map((i) => i.id))
  const progressoDe = (item: PalacioItem) => {
    const f = filhosDe(item.id)
    return f.length ? `${f.filter((x) => x.feito).length}/${f.length} subtarefas` : ''
  }

  const criarRapido = (ev: React.FormEvent) => {
    ev.preventDefault()
    const limpo = novoTexto.trim()
    if (!limpo) return
    adicionar.mutate(
      {
        dia: diaAtual,
        tipo: novaHora ? 'obrigacao' : 'tarefa',
        texto: limpo,
        hora: novaHora.trim() || undefined,
        prioridade: 'media',
      },
      {
        onSuccess: () => {
          setNovoTexto('')
          setNovaHora('')
          setMostraForm(false)
        },
      },
    )
  }

  const criarSub = (ev: React.FormEvent, pai: PalacioItem) => {
    ev.preventDefault()
    const limpo = (subDraft[pai.id] || '').trim()
    if (!limpo) return
    adicionar.mutate(
      {
        dia: pai.dia,
        tipo: pai.tipo,
        texto: limpo,
        prioridade: pai.prioridade,
        subtarefa_de: pai.id,
      },
      {
        onSuccess: () => setSubDraft((d) => ({ ...d, [pai.id]: '' })),
      },
    )
  }

  const blocoSubs = (pai: PalacioItem) => {
    const filhos = filhosDe(pai.id)
    return (
      <div className="border-t border-line/40 bg-panel2/30 py-1 pl-10 pr-3.5">
        {filhos.map((f) =>
          f.feito ? (
            <button
              key={f.id}
              type="button"
              onClick={() => marcarFeito.mutate({ id: f.id, feito: false })}
              className="flex items-center gap-2 py-1 text-left text-[11px] text-muted line-through hover:text-txt"
              title="Clique para reabrir"
            >
              <Check size={11} className="shrink-0 text-ok" />
              <span className="truncar">{f.texto}</span>
            </button>
          ) : (
            <LinhaPalacio
              key={f.id}
              item={f}
              etiqueta={`${f.prioridade} · sub de #${pai.id}`}
              compacto
              aoConcluir={() => marcarFeito.mutate({ id: f.id, feito: true })}
              aoAdiar={() =>
                atualizar.mutate({ id: f.id, dados: { dia: amanha, prazo: amanha } })
              }
            />
          ),
        )}
        {subAberta === pai.id ? (
          <form onSubmit={(e) => criarSub(e, pai)} className="mt-1 flex items-center gap-1.5 py-1">
            <input
              type="text"
              value={subDraft[pai.id] ?? ''}
              onChange={(e) => setSubDraft((d) => ({ ...d, [pai.id]: e.target.value }))}
              placeholder="Nova subtarefa..."
              className="input min-w-[160px] flex-1"
              autoFocus
            />
            <button
              type="submit"
              disabled={adicionar.isPending || !(subDraft[pai.id] || '').trim()}
              className="touch-alvo rounded-[8px] bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg disabled:opacity-50"
            >
              Adicionar
            </button>
            <button
              type="button"
              onClick={() => setSubAberta(null)}
              className="touch-alvo rounded-[7px] border border-line bg-panel px-2 py-1 text-[11px] text-muted hover:text-txt"
            >
              Fechar
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setSubAberta(pai.id)}
            className="flex items-center gap-1 py-1 text-[11px] text-muted hover:text-accent"
          >
            <Plus size={11} /> Subtarefa
          </button>
        )}
      </div>
    )
  }

  return (
    <section
      id="hoje-bloco-palacio"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <span className="text-cat-teal">
          <Check size={14} />
        </span>
        <span className="font-semibold">Palácio de hoje</span>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
          {obrigacoes.length + tarefas.length} abertas
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMostraForm((v) => !v)}
            className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-txt hover:border-accent"
          >
            <Plus size={12} />
            <span>Nova</span>
          </button>
          <button
            type="button"
            onClick={() => navegar('agenda')}
            className="text-[11px] text-muted hover:text-txt"
          >
            agenda
          </button>
        </div>
      </header>

      {mostraForm && (
        <form
          onSubmit={criarRapido}
          className="flex flex-wrap items-center gap-1.5 border-b border-line bg-panel2/50 px-3.5 py-2"
        >
          <input
            type="text"
            value={novoTexto}
            onChange={(e) => setNovoTexto(e.target.value)}
            placeholder="Nova tarefa ou obrigação para hoje..."
            className="input min-w-[180px] flex-1"
            autoFocus
          />
          <input
            type="time"
            value={novaHora}
            onChange={(e) => setNovaHora(e.target.value)}
            className="input w-[104px]"
            title="Hora opcional (vira obrigação)"
          />
          <button
            type="submit"
            disabled={adicionar.isPending || !novoTexto.trim()}
            className="touch-alvo rounded-[8px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-bg disabled:opacity-50"
          >
            Adicionar
          </button>
        </form>
      )}

      <div className="flex flex-col divide-y divide-line/60">
        {obrigacoes.length === 0 && tarefas.length === 0 ? (
          <p className="px-3.5 py-3 text-[12px] text-muted">
            sem tarefas pendentes do Palácio hoje.
          </p>
        ) : (
          <>
            {obrigacoes
              .filter((o) => !o.subtarefa_de || !idsVisiveis.has(o.subtarefa_de))
              .map((o) => (
                <div key={`o${o.id}`}>
                  <LinhaPalacio
                    item={o}
                    etiqueta={`${o.subtarefa_de && !idsVisiveis.has(o.subtarefa_de) ? `↳ sub de #${o.subtarefa_de} · ` : ''}${o.hora || '--:--'} · obrigação${progressoDe(o) ? ` · ${progressoDe(o)}` : ''}`}
                    destaque
                    compacto={compacto}
                    aoConcluir={() => marcarFeito.mutate({ id: o.id, feito: true })}
                    aoAdiar={() => atualizar.mutate({ id: o.id, dados: { dia: amanha, prazo: amanha } })}
                  />
                  {blocoSubs(o)}
                </div>
              ))}
            {tarefas
              .filter((t) => !t.subtarefa_de || !idsVisiveis.has(t.subtarefa_de))
              .map((t) => (
                <div key={`t${t.id}`}>
                  <LinhaPalacio
                    item={t}
                    etiqueta={`${t.subtarefa_de && !idsVisiveis.has(t.subtarefa_de) ? `↳ sub de #${t.subtarefa_de} · ` : ''}${t.prioridade}${t.materia ? ` · ${t.materia}` : ''}${progressoDe(t) ? ` · ${progressoDe(t)}` : ''}`}
                    compacto={compacto}
                    aoConcluir={() => marcarFeito.mutate({ id: t.id, feito: true })}
                    aoAdiar={() => atualizar.mutate({ id: t.id, dados: { dia: amanha, prazo: amanha } })}
                  />
                  {blocoSubs(t)}
                </div>
              ))}
          </>
        )}
      </div>

      {fechados.length > 0 && (
        <div className="border-t border-line/70 px-3.5 py-2">
          <button
            type="button"
            onClick={() => setMostraFeitos((v) => !v)}
            className="flex items-center gap-1 text-[11px] text-muted hover:text-txt"
          >
            {mostraFeitos ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span>{fechados.length} concluída(s) hoje</span>
          </button>
          {mostraFeitos && (
            <div className="mt-1.5 flex flex-col gap-1">
              {fechados.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => marcarFeito.mutate({ id: f.id, feito: false })}
                  className="flex items-center gap-2 text-left text-[11px] text-muted line-through hover:text-txt"
                  title="Clique para reabrir"
                >
                  <Check size={11} className="text-ok" />
                  <span className="truncar">{f.texto}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Encerramento do dia */}
      <footer className="border-t border-line bg-panel2/40 px-3.5 py-2">
        {dia?.fechado ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-ok">
              <Lock size={12} />
              Dia encerrado ({fechados.length} concluída(s))
            </span>
            <button
              type="button"
              onClick={() => reabrirDia.mutate(diaAtual)}
              className="inline-flex items-center gap-1 rounded border border-line px-2 py-0.5 text-muted hover:text-txt"
            >
              <RotateCcw size={11} />
              <span>Reabrir dia</span>
            </button>
          </div>
        ) : confirmarFecho ? (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={notaFecho}
              onChange={(e) => setNotaFecho(e.target.value)}
              placeholder="Conclusão breve do dia (opcional)..."
              className="input"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmarFecho(false)}
                className="rounded border border-line px-2.5 py-1 text-[11px] text-muted hover:text-txt"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={fecharDia.isPending}
                onClick={() =>
                  fecharDia.mutate(
                    {
                      dia: diaAtual,
                      conclusoes: notaFecho.trim() ? [notaFecho.trim()] : [],
                    },
                    {
                      onSuccess: () => {
                        setNotaFecho('')
                        setConfirmarFecho(false)
                      },
                    },
                  )
                }
                className="rounded bg-accent px-2.5 py-1 text-[11px] font-semibold text-bg"
              >
                Confirmar encerramento
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Fechamento diário do Palácio</span>
            <button
              type="button"
              onClick={() => setConfirmarFecho(true)}
              className="inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-txt hover:border-accent"
            >
              <Lock size={11} />
              <span>Encerrar o dia</span>
            </button>
          </div>
        )}
      </footer>
    </section>
  )
}

export function PalacioAtrasadosCard({
  atrasados,
  recolherApos,
  compacto,
}: {
  atrasados: PalacioItem[]
  recolherApos: number
  compacto?: boolean
}) {
  const marcarFeito = useFeitoPalacio()
  const atualizar = useUpdatePalacio()
  const [aberto, setAberto] = useState(() => atrasados.length <= recolherApos)
  const [processandoLote, setProcessandoLote] = useState(false)
  const [confirmarLote, setConfirmarLote] = useState<'hoje' | 'feito' | null>(null)

  if (atrasados.length === 0) return null

  const diaHoje = hoje()

  const executarLote = async (acao: 'hoje' | 'feito') => {
    setProcessandoLote(true)
    try {
      for (const item of atrasados) {
        if (acao === 'feito') {
          await marcarFeito.mutateAsync({ id: item.id, feito: true })
        } else {
          await atualizar.mutateAsync({
            id: item.id,
            dados: { dia: diaHoje, prazo: diaHoje },
          })
        }
      }
      setConfirmarLote(null)
    } finally {
      setProcessandoLote(false)
    }
  }

  return (
    <section
      id="hoje-bloco-atrasados"
      className="rounded-[12px] border border-err/35 bg-panel"
    >
      <header className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="text-err">
            <AlertTriangle size={14} />
          </span>
          <span className="font-semibold text-txt">Palácio atrasado</span>
          <span className="rounded-full bg-err/15 px-2 py-0.5 text-[11px] tabular-nums text-err">
            {atrasados.length}
          </span>
          <span className="ml-1 text-[11px] text-muted">
            {aberto ? 'recolher' : 'toque para expandir'}
          </span>
          <span className="ml-auto text-muted">
            {aberto ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
        </button>
      </header>

      {aberto && (
        <div className="border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 bg-panel2/50 px-3.5 py-2 text-[11px]">
            <span className="text-muted">Ação em lote para {atrasados.length} item(ns):</span>
            {confirmarLote ? (
              <div className="flex items-center gap-1.5">
                <span className="text-warn">
                  {confirmarLote === 'feito' ? 'Concluir todos?' : 'Trazer todos para hoje?'}
                </span>
                <button
                  type="button"
                  disabled={processandoLote}
                  onClick={() => void executarLote(confirmarLote)}
                  className="rounded bg-err px-2 py-0.5 font-semibold text-white disabled:opacity-50"
                >
                  {processandoLote ? 'Aplicando...' : 'Confirmar'}
                </button>
                <button
                  type="button"
                  disabled={processandoLote}
                  onClick={() => setConfirmarLote(null)}
                  className="rounded border border-line px-2 py-0.5 text-muted"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmarLote('hoje')}
                  className="touch-alvo rounded-[7px] border border-line bg-panel px-2 py-1 text-[11px] text-txt hover:border-accent"
                >
                  Mover lote p/ hoje
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmarLote('feito')}
                  className="touch-alvo rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] text-ok hover:bg-ok/20"
                >
                  Concluir lote
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col divide-y divide-line/60">
            {atrasados.map((item) => (
              <LinhaPalacio
                key={item.id}
                item={item}
                etiqueta={`prazo ${item.prazo} · ${item.dias_atraso}d atrás`}
                destaque
                compacto={compacto}
                rotuloAdiar="Hoje"
                aoConcluir={() => marcarFeito.mutate({ id: item.id, feito: true })}
                aoAdiar={() =>
                  atualizar.mutate({ id: item.id, dados: { dia: diaHoje, prazo: diaHoje } })
                }
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function LinhaPalacio({
  item,
  etiqueta,
  destaque,
  compacto,
  rotuloAdiar = '+1d',
  aoConcluir,
  aoAdiar,
}: {
  item: PalacioItem
  etiqueta: string
  destaque?: boolean
  compacto?: boolean
  rotuloAdiar?: string
  aoConcluir: () => void
  aoAdiar: () => void
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3.5 ${
        compacto ? 'py-2' : 'py-2.5'
      }`}
    >
      <button
        type="button"
        onClick={aoConcluir}
        className="flex min-w-0 flex-1 items-start gap-2.5 text-left hover:opacity-85"
        title="Marcar como concluída"
      >
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-line text-transparent hover:border-ok hover:text-ok">
          <Check size={11} />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-txt" title={item.texto}>
            {item.texto}
          </span>
          <span className={`block text-[11px] ${destaque ? 'text-warn' : 'text-muted'}`}>
            {etiqueta}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={aoAdiar}
          className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-muted hover:border-accent hover:text-txt"
        >
          <CalendarClock size={11} />
          <span>{rotuloAdiar}</span>
        </button>
        <button
          type="button"
          onClick={aoConcluir}
          className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] text-ok hover:bg-ok/20"
        >
          <Check size={11} />
          <span>Feito</span>
        </button>
      </div>
    </div>
  )
}
