import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Lock,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { get, post } from '../../lib/api'
import { assinarSomPainel, definirSomPainel, somPainelAtivo } from '../../lib/somPainel'
import type {
  ChamadoAbertoResumo,
  PalacioAuditoria,
  PalacioDia,
  PalacioItem,
} from '../../types/api'

interface TarefaTocaiaItem {
  id: number
  titulo: string
  estado: string
  dia: string
  prioridade?: string
}

interface PulsoDiaResp {
  batidas?: number
  diff?: string
  quando?: string
  tarefas_acompanhadas?: Record<string, TarefaTocaiaItem>
  tarefas_mudancas?: string[]
  frenesi_alerta?: { id?: string; frase?: string }
}

/**
 * Painel lateral dedicado da Vigília do Goblin na aba Dia (#/dia):
 * concentra avatar, status do pulso, bloco "Na tocaia", urgências e o fecho único do dia.
 */
export function GoblinVigiliaDiaCard({
  diaHoje,
  dia,
  auditoria,
  atrasadas,
  chamadosAbertos,
  fechandoDia,
  reabrindoDia,
  onFecharDia,
  onReabrirDia,
}: {
  diaHoje: string
  dia?: PalacioDia
  auditoria?: PalacioAuditoria
  atrasadas: PalacioItem[]
  chamadosAbertos?: ChamadoAbertoResumo[]
  fechandoDia: boolean
  reabrindoDia: boolean
  onFecharDia: (conclusao: string) => void
  onReabrirDia: () => void
}) {
  const qc = useQueryClient()
  const [somLigado, setSomLigado] = useState(() => somPainelAtivo())
  const [conclusao, setConclusao] = useState('')

  useEffect(() => assinarSomPainel(setSomLigado), [])

  const pulsoQ = useQuery({
    queryKey: ['auditor-pulso'],
    queryFn: () => get<PulsoDiaResp>('/auditor/pulso?forcar=1'),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })

  const listaTocaia = useMemo(() => {
    const mapa = pulsoQ.data?.tarefas_acompanhadas ?? {}
    return Object.values(mapa).sort(
      (a, b) => (a.dia || '').localeCompare(b.dia || '') || a.id - b.id,
    )
  }, [pulsoQ.data?.tarefas_acompanhadas])

  const removerTocaia = async (id: number) => {
    try {
      await post('/auditor/tarefa-tocaia', { id, ativo: false })
      void qc.invalidateQueries({ queryKey: ['auditor-pulso'] })
    } catch {
      /* silencioso */
    }
  }

  const horaPulso = pulsoQ.data?.quando
    ? new Date(pulsoQ.data.quando).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  const diaFechado = Boolean(dia?.fechado)
  const temFrenesi = Boolean(pulsoQ.data?.frenesi_alerta?.id)

  return (
    <aside className="flex flex-col gap-3">
      {/* 1. Cartão da Vigília do Goblin */}
      <section className="rounded-[12px] border border-line bg-panel p-3.5">
        <div className="flex items-start gap-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[12px] border border-accent/40 bg-[#0c0d13]">
            <img
              src="/atendimento/avatars/goblin.png"
              alt="Goblin Vigia"
              className="h-full w-full object-cover"
            />
            <span
              className={`absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full ring-2 ring-[#0c0d13] ${
                temFrenesi ? 'bg-err' : 'bg-ok'
              }`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[13.5px] font-semibold text-txt">Goblin · Vigília</span>
              <span
                className={`rounded-full border px-1.5 py-0.2 font-mono text-[9.5px] font-semibold uppercase ${
                  temFrenesi
                    ? 'border-err/50 bg-err/15 text-err'
                    : 'border-ok/45 bg-ok/15 text-ok'
                }`}
              >
                {temFrenesi ? 'frenesi' : 'online'}
              </span>
              <button
                type="button"
                onClick={() => definirSomPainel(!somLigado)}
                title={somLigado ? 'Silenciar alertas sonoros' : 'Ativar alertas sonoros'}
                className="ml-auto inline-flex items-center rounded-[6px] border border-line bg-panel2 p-1 text-muted hover:text-txt"
              >
                {somLigado ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
            </div>

            <p className="mt-1 text-[11px] leading-snug text-muted">
              Pulso #{pulsoQ.data?.batidas ?? '—'}
              {horaPulso ? ` · ${horaPulso}` : ''} — marca <strong className="text-txt">Visto</strong>{' '}
              em cada tarefa e vigia quem você colocar na tocaia.
            </p>
            {pulsoQ.data?.diff &&
              pulsoQ.data.diff !== 'sem mudancas face a batida anterior' && (
                <p
                  className="mt-1 line-clamp-2 rounded-[6px] border border-accent/25 bg-accent/10 px-2 py-1 text-[10.5px] text-accent"
                  title={pulsoQ.data.diff}
                >
                  {pulsoQ.data.diff}
                </p>
              )}
          </div>
        </div>

        {/* Bloco Na tocaia (tarefas com sino ativo) */}
        <div className="mt-3 rounded-[9px] border border-amber-400/35 bg-amber-400/8 p-2.5">
          <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-wide text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <Bell size={11} />
              Na tocaia ({listaTocaia.length})
            </span>
          </div>
          {listaTocaia.length === 0 ? (
            <p className="mt-1 text-[11px] text-muted">
              Clique em <strong className="text-txt">Acompanhar</strong> em qualquer tarefa ao lado
              para o Goblin vigiar mudanças e avisar com som.
            </p>
          ) : (
            <div className="mt-1.5 flex flex-col gap-1.5">
              {listaTocaia.map((t) => (
                <div
                  key={`vig-${t.id}`}
                  className="flex items-center gap-1.5 rounded-[6px] border border-line/60 bg-bg/70 px-2 py-1 text-[11px]"
                >
                  <span className="font-mono text-[10px] font-bold text-amber-200">#{t.id}</span>
                  <span className="min-w-0 flex-1 truncate text-txt" title={t.titulo}>
                    {t.titulo}
                  </span>
                  <span
                    className={`shrink-0 rounded-full border px-1.5 py-0.2 text-[9.5px] font-semibold ${
                      t.estado === 'feita'
                        ? 'border-ok/45 bg-ok/15 text-ok'
                        : t.estado === 'fazendo'
                          ? 'border-sky-400/45 bg-sky-400/15 text-sky-200'
                          : 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                    }`}
                  >
                    {t.estado}
                  </span>
                  <button
                    type="button"
                    onClick={() => void removerTocaia(t.id)}
                    title="Remover da tocaia"
                    className="shrink-0 px-1 text-[11px] text-muted hover:text-err"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Radar resumido de urgências e chamados */}
        {auditoria && (
          <div className="mt-3 border-t border-line/70 pt-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-warn">
              <AlertTriangle size={12} />
              <span>Radar do Palácio</span>
              <span className="ml-auto font-mono text-[10px] font-normal text-muted">
                {auditoria.postadas}/{auditoria.total} postadas
              </span>
            </div>

            {atrasadas.slice(0, 4).map((t) => (
              <div key={`at-${t.id}`} className="mt-1 truncate text-[11px] text-txt" title={t.texto}>
                <span className="font-mono font-bold text-err">#{t.id}</span> {t.dia.slice(5)} ·{' '}
                {t.texto}
              </div>
            ))}

            {(chamadosAbertos ?? []).slice(0, 4).map((c) => (
              <div key={`ch-${c.id}`} className="mt-1 truncate text-[11px] text-txt" title={c.assunto}>
                <span className="font-mono font-bold text-accent">#{c.id.slice(-6)}</span>{' '}
                {c.assunto}{' '}
                <span className="text-[10px] text-muted">({c.para})</span>
              </div>
            ))}

            <div className="mt-1.5 text-[10px] text-muted">
              {auditoria.futuras_sem_foto.length} futuras sem foto ·{' '}
              {auditoria.fora_campanha.length} fora da campanha
            </div>
          </div>
        )}
      </section>

      {/* 2. Fecho único do dia */}
      <section className="rounded-[12px] border border-line bg-panel p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-txt">
          {diaFechado ? (
            <CheckCircle2 size={14} className="text-ok" />
          ) : (
            <Lock size={13} className="text-muted" />
          )}
          <span>{diaFechado ? `Dia ${diaHoje} encerrado` : `Fechar dia ${diaHoje}`}</span>
        </div>

        {diaFechado ? (
          <div className="flex flex-col gap-2 text-[11.5px]">
            {dia?.conclusoes?.length ? (
              <p className="text-muted">{dia.conclusoes.join(' · ')}</p>
            ) : null}
            <button
              type="button"
              onClick={onReabrirDia}
              disabled={reabrindoDia}
              className="self-start rounded-[8px] border border-line px-2.5 py-1 text-[11.5px] text-muted hover:text-txt disabled:opacity-50"
            >
              {reabrindoDia ? 'Reabrindo...' : 'Reabrir dia'}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              onFecharDia(conclusao.trim())
              setConclusao('')
            }}
            className="flex flex-col gap-2"
          >
            <input
              type="text"
              value={conclusao}
              onChange={(e) => setConclusao(e.target.value)}
              placeholder="Conclusão do dia em uma linha (opcional)..."
              className="rounded-[8px] border border-line bg-bg px-3 py-1.5 text-[12px] text-txt outline-none focus:border-ok"
            />
            <button
              type="submit"
              disabled={fechandoDia}
              className="rounded-[8px] bg-ok px-3 py-1.5 text-[12px] font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {fechandoDia ? 'Fechando...' : 'Fechar dia'}
            </button>
          </form>
        )}
      </section>
    </aside>
  )
}
