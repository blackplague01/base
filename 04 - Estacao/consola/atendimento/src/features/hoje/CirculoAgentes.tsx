import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Trophy } from 'lucide-react'
import { navegar } from '../../shell/useRota'
import { useResolverChamado, type PainelMercurioDados } from '../mercurio/ponteMercurio'

interface CirculoAgentesProps {
  mercurio?: PainelMercurioDados
  atualizadoEm?: string
}

function horaCurta(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso).slice(11, 16) || '—'
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Selo circular com avatares da Raven e do Mercúrio + Cartão Ponto com
 * gamificação real (XP, patente, progresso de missões concluídas) e
 * conclusão direta de tarefas dos agentes.
 */
export function CirculoAgentes({ mercurio, atualizadoEm }: CirculoAgentesProps) {
  const base = import.meta.env.BASE_URL || '/atendimento/'
  const resolver = useResolverChamado()
  const [abaAtiva, setAbaAtiva] = useState<'fechada' | 'missoes' | 'timeline'>('fechada')
  const [limiteEventos, setLimiteEventos] = useState(4)

  const driveOk = mercurio?.drive_conectado ?? false
  const urgentes = mercurio?.urgentes_abertos ?? 0
  const pendentes = mercurio?.pendentes_mercurio ?? 0
  const online = mercurio?.ok ?? false

  const placarRaven = mercurio?.placar_agentes?.raven
  const placarMerc = mercurio?.placar_agentes?.mercurio

  const msgs = mercurio?.mensagens ?? []
  const missoesAbertas = useMemo(
    () => msgs.filter((m) => !m.resolvido),
    [msgs],
  )

  const checkinsMerc = useMemo(() => {
    const dele = msgs.filter((m) => m.de === 'Mercurio').slice(0, 2)
    return dele.map((m) => `${horaCurta(m.quando)} ${m.assunto.split(':')[0].slice(0, 20)}`)
  }, [msgs])

  const checkinsRaven = useMemo(() => {
    const dela = msgs.filter((m) => m.de === 'Raven').slice(0, 2)
    if (dela.length > 0) {
      return dela.map((m) => `${horaCurta(m.quando)} ${m.assunto.split(':')[0].slice(0, 20)}`)
    }
    return [atualizadoEm ? `${horaCurta(atualizadoEm)} Palácio & CRM` : 'local ativo']
  }, [msgs, atualizadoEm])

  const ultimoAcessoMerc = horaCurta(
    mercurio?.ultimo_contato_externo?.quando ?? msgs.find((m) => m.de === 'Mercurio')?.quando,
  )
  const ultimoAcessoRaven = horaCurta(
    atualizadoEm || msgs.find((m) => m.de === 'Raven')?.quando,
  )

  const eventosDia = useMemo(() => {
    const lista: { id: string; hora: string; quem: string; texto: string; resolvido?: boolean }[] = []
    for (const m of msgs.slice(0, 20)) {
      lista.push({
        id: `m-${m.id}`,
        hora: horaCurta(m.quando),
        quem: m.de,
        texto: m.assunto,
        resolvido: m.resolvido,
      })
    }
    return lista
  }, [msgs])

  const alternarAba = (alvo: 'missoes' | 'timeline') => {
    setAbaAtiva((atual) => (atual === alvo ? 'fechada' : alvo))
  }

  return (
    <div data-testid="circulo-agentes" className="relative z-10 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {/* Círculo de avatares Raven & Mercúrio */}
        <button
          type="button"
          onClick={() => navegar('mercurio')}
          title="Raven & Mercúrio — abrir painel da Ponte"
          className="group relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border-2 border-accent/70 bg-bg shadow-[0_8px_24px_rgba(0,0,0,0.75)] ring-2 ring-accent2/35 transition hover:scale-105 hover:border-accent"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-full bg-gradient-to-br from-accent2/20 via-transparent to-accent/20"
          />
          <div className="relative flex h-full w-full items-center justify-center">
            <img
              src={`${base}avatars/raven.jpg`}
              alt="Avatar da Raven"
              className="h-[37px] w-[37px] -translate-x-2 -translate-y-1 rounded-full border-[1.5px] border-accent2 object-cover object-top shadow-md"
            />
            <img
              src={`${base}avatars/mercurio.jpg`}
              alt="Avatar do Mercúrio"
              className="h-[37px] w-[37px] translate-x-2 translate-y-1.5 rounded-full border-[1.5px] border-accent object-cover object-top shadow-md"
            />
          </div>
          <span
            className={`absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-bg ${
              urgentes > 0 ? 'bg-err' : online ? 'bg-ok' : 'bg-muted'
            }`}
          />
        </button>

        {/* Cartão Ponto duplo com gamificação real (XP, patente e missões concluídas) */}
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => alternarAba('missoes')}
            className="flex flex-col gap-1 rounded-[10px] border border-line bg-panel/95 px-3 py-2 text-left transition hover:border-accent2/60"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-accent2">
                <span className="h-2 w-2 rounded-full bg-ok" />
                RAVEN · local
              </span>
              <span className="text-[10px] tabular-nums text-muted">
                último {ultimoAcessoRaven}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-medium text-txt">
                {placarRaven ? `Nv.${placarRaven.nivel} ${placarRaven.titulo}` : 'Forjadora'}
              </span>
              <span className="tabular-nums text-accent2">
                {placarRaven ? `${placarRaven.xp} XP · ${placarRaven.concluidas}✓` : '—'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent2 transition-all"
                style={{ width: `${placarRaven?.progresso_pct ?? 0}%` }}
              />
            </div>
            <div className="truncar text-[10px] text-muted" title={checkinsRaven.join(' · ')}>
              {checkinsRaven.slice(0, 2).join(' · ')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => alternarAba('missoes')}
            className="flex flex-col gap-1 rounded-[10px] border border-line bg-panel/95 px-3 py-2 text-left transition hover:border-accent/60"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-accent">
                <span className={`h-2 w-2 rounded-full ${online ? 'bg-ok' : 'bg-muted'}`} />
                MERCÚRIO · {driveOk ? 'Drive sync' : 'Ponte'}
              </span>
              <span className="text-[10px] tabular-nums text-muted">
                último {ultimoAcessoMerc}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-medium text-txt">
                {placarMerc ? `Nv.${placarMerc.nivel} ${placarMerc.titulo}` : 'Mensageiro'}
              </span>
              <span className="tabular-nums text-accent">
                {placarMerc ? `${placarMerc.xp} XP · ${placarMerc.concluidas}✓` : '—'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${placarMerc?.progresso_pct ?? 0}%` }}
              />
            </div>
            <div
              className="truncar text-[10px] text-muted"
              title={checkinsMerc.join(' · ') || 'Aguardando check-in'}
            >
              {checkinsMerc.length > 0
                ? checkinsMerc.join(' · ')
                : pendentes > 0
                  ? `${pendentes} pendente(s)`
                  : 'sem check-ins recentes'}
            </div>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => alternarAba('missoes')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
              abaAtiva === 'missoes'
                ? 'border-accent bg-accent/15 font-semibold text-accent'
                : 'border-line bg-panel text-muted hover:border-accent hover:text-txt'
            }`}
          >
            <Trophy size={11} />
            <span>Missões ({missoesAbertas.length})</span>
          </button>
          {eventosDia.length > 0 && (
            <button
              type="button"
              onClick={() => alternarAba('timeline')}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
                abaAtiva === 'timeline'
                  ? 'border-accent bg-accent/15 font-semibold text-txt'
                  : 'border-line bg-panel text-muted hover:border-accent hover:text-txt'
              }`}
            >
              <Clock size={11} />
              <span>Linha do dia ({Math.min(4, eventosDia.length)})</span>
            </button>
          )}
        </div>
      </div>

      {/* Painel rápido de conclusão de missões dos agentes (gamificação ao vivo) */}
      {abaAtiva === 'missoes' && (
        <div className="rounded-[10px] border border-accent/30 bg-panel/95 px-3 py-2 text-[11px]">
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-muted">
            <span>
              Missões abertas dos agentes (concluir soma <b className="text-accent">+20 XP</b> · arte/post <b className="text-accent2">+15 XP</b>)
            </span>
            <button
              type="button"
              onClick={() => navegar('mercurio')}
              className="text-accent hover:underline"
            >
              abrir todas
            </button>
          </div>
          {mercurio?.placar_agentes?.regras_gamificacao?.pilares && (
            <div className="mb-2 flex flex-wrap gap-1.5 border-b border-line/50 pb-2 text-[10px]">
              {mercurio.placar_agentes.regras_gamificacao.pilares.map((pilar) => (
                <span
                  key={pilar.codigo}
                  title={pilar.regra}
                  className="rounded-full border border-accent/25 bg-bg/70 px-2 py-0.5 text-muted"
                >
                  <b className="text-accent">{pilar.peso}x</b> {pilar.titulo}
                </span>
              ))}
            </div>
          )}
          {missoesAbertas.length === 0 ? (
            <p className="py-1 text-ok">Todas as missões dos agentes estão concluídas.</p>
          ) : (
            <div className="flex flex-col divide-y divide-line/50">
              {missoesAbertas.slice(0, 5).map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 py-1.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.2 text-[9.5px] font-semibold ${
                          m.para === 'Mercurio'
                            ? 'bg-accent/15 text-accent'
                            : 'bg-accent2/15 text-accent2'
                        }`}
                      >
                        {m.para === 'Mercurio' ? 'Mercúrio' : 'Raven'}
                      </span>
                      <span className="truncar font-medium text-txt">{m.assunto}</span>
                    </div>
                    {m.acao_requerida && (
                      <div className="truncar text-[10px] text-muted">{m.acao_requerida}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={resolver.isPending}
                    onClick={() => resolver.mutate({ id: m.id, resolvido: true })}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-ok/40 bg-ok/15 px-2 py-0.5 text-[10.5px] font-medium text-ok hover:bg-ok/25 disabled:opacity-50"
                  >
                    <CheckCircle2 size={11} />
                    <span>Concluir</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Linha do dia (máximo 4 eventos + Ver mais) */}
      {abaAtiva === 'timeline' && eventosDia.length > 0 && (
        <div className="rounded-[10px] border border-line bg-panel/90 px-3 py-2 text-[11px]">
          <div className="flex flex-col divide-y divide-line/50">
            {eventosDia.slice(0, limiteEventos).map((ev) => (
              <div key={ev.id} className="flex items-center gap-2 py-1">
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted">
                  {ev.hora}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.2 text-[10px] font-medium ${
                    ev.quem === 'Mercurio'
                      ? 'bg-accent/15 text-accent'
                      : 'bg-accent2/15 text-accent2'
                  }`}
                >
                  {ev.quem}
                </span>
                <span className={`truncar ${ev.resolvido ? 'text-muted line-through' : 'text-txt'}`}>
                  {ev.texto}
                </span>
              </div>
            ))}
          </div>
          {eventosDia.length > limiteEventos && (
            <button
              type="button"
              onClick={() => setLimiteEventos((n) => n + 10)}
              className="mt-1.5 text-[10.5px] font-medium text-accent hover:underline"
            >
              Ver mais ({eventosDia.length - limiteEventos} restantes)
            </button>
          )}
        </div>
      )}
    </div>
  )
}
