import { useMemo, useState } from 'react'
import { Award, CheckCircle2, Clock, Coins, Flame, Layers, Lock, Sparkles, Trophy } from 'lucide-react'
import { navegar } from '../../shell/useRota'
import type {
  MetaDoTurnoAgente,
  PainelMercurioDados,
  PlacarAgente,
  PrioridadeChamado,
} from '../mercurio/ponteMercurio'
import { useEditarChamado, useResolverChamado } from '../mercurio/ponteMercurio'
import { PainelMissoesQuest } from './PainelMissoesQuest'

interface CirculoAgentesProps {
  mercurio?: PainelMercurioDados
  atualizadoEm?: string
}

function estadoDinamicoAgente(
  placar?: PlacarAgente,
  pendentesQuest = 0,
): { rotulo: string; classe: string } {
  const estouradas = placar?.sla?.estouradas ?? 0
  const abertas = placar?.abertas ?? 0
  if (estouradas > 0) {
    return {
      rotulo: `Atraso SLA (${estouradas})`,
      classe: 'border-err/45 bg-err/15 text-err',
    }
  }
  if (abertas >= 4 || pendentesQuest >= 10) {
    return {
      rotulo: `Carregado · ${abertas} abertas`,
      classe: 'border-accent/45 bg-accent/15 text-accent',
    }
  }
  if (abertas > 0) {
    return {
      rotulo: `Em missão · ${abertas} aberta${abertas > 1 ? 's' : ''}`,
      classe: 'border-accent2/45 bg-accent2/15 text-accent2',
    }
  }
  return {
    rotulo: 'Livre · fila zerada',
    classe: 'border-ok/45 bg-ok/15 text-ok',
  }
}

function resumoMetaTurno(meta?: MetaDoTurnoAgente | null): string {
  if (!meta) return 'Sem pendência imediata'
  const prazo = meta.prazo_em ? `até ${horaCurta(meta.prazo_em)}` : 'sem prazo'
  return `Meta: ${meta.assunto.slice(0, 26)} (+${meta.recompensa_xp} XP · ${prazo})`
}

function horaCurta(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso).slice(11, 16) || '—'
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** Mini gráfico de barras SVG para pulso de atividade da Raven. */
function PulsoBarrasSvg({ seed }: { seed: number }) {
  const alturas = [32, 48, 28, 64, 42, 76, 54, 92, 62, 84, 46, 98, 70, 56, 80, 44, 66, 88, 52, 60]
  return (
    <svg viewBox="0 0 200 26" className="h-6 w-full overflow-visible" aria-hidden="true">
      {alturas.map((h, idx) => {
        const mod = ((h + seed * (idx + 3)) % 72) + 24
        const y = 26 - (mod / 100) * 24
        return (
          <rect
            key={idx}
            x={idx * 10 + 2}
            y={y}
            width="4.5"
            height={26 - y}
            rx="1.5"
            className="fill-accent2/75"
          />
        )
      })}
    </svg>
  )
}

/** Mini gráfico de onda SVG para pulso de atividade do Mercúrio. */
function PulsoOndaSvg() {
  return (
    <svg viewBox="0 0 200 26" className="h-6 w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="ondaMerc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 20 Q 15 10, 30 16 T 60 12 T 90 18 T 120 9 T 150 15 T 180 7 L 200 13 L 200 26 L 0 26 Z"
        fill="url(#ondaMerc)"
        className="text-accent"
      />
      <path
        d="M0 20 Q 15 10, 30 16 T 60 12 T 90 18 T 120 9 T 150 15 T 180 7 L 200 13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="text-accent"
      />
    </svg>
  )
}

/**
 * Cartão Ponto em duelo VS (Raven ↔ Mercúrio) com gamificação ao vivo:
 * XP/nível, mini pulso visual, Bônus & Multiplicadores, Conquistas do Mês,
 * Turno de Bits/XP, Quest e Linha do Dia.
 */
export function CirculoAgentes({ mercurio, atualizadoEm }: CirculoAgentesProps) {
  const base = import.meta.env.BASE_URL || '/atendimento/'
  const resolver = useResolverChamado()
  const editarChamado = useEditarChamado()
  const [abaAtiva, setAbaAtiva] = useState<'fechada' | 'missoes' | 'bits' | 'quest' | 'timeline'>('fechada')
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
    return dele.map((m) => `${horaCurta(m.quando)} ${m.assunto.split(':')[0].slice(0, 22)}`)
  }, [msgs])

  const checkinsRaven = useMemo(() => {
    const dela = msgs.filter((m) => m.de === 'Raven').slice(0, 2)
    if (dela.length > 0) {
      return dela.map((m) => `${horaCurta(m.quando)} ${m.assunto.split(':')[0].slice(0, 22)}`)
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
    return msgs.slice(0, 20).map((m) => ({
      id: `m-${m.id}`,
      hora: horaCurta(m.quando),
      quem: m.de,
      texto: m.assunto,
      resolvido: m.resolvido,
    }))
  }, [msgs])

  const insignias = placarRaven?.insignias ?? []
  const buffs = placarRaven?.buffs ?? []

  const questPecas = mercurio?.publicacoes_mercurio ?? []
  const questPendRaven = questPecas.filter(
    (p) => p.estado !== 'publicado' && !p.feito && Boolean(p.foto || p.fotos?.length),
  ).length
  const questPendMerc = questPecas.filter(
    (p) => p.estado !== 'publicado' && !p.feito && !p.foto && !(p.fotos && p.fotos.length > 0),
  ).length
  const estadoRaven = estadoDinamicoAgente(placarRaven, questPendRaven)
  const estadoMerc = estadoDinamicoAgente(placarMerc, questPendMerc)
  const metaRaven = mercurio?.meta_do_turno?.raven
  const metaMerc = mercurio?.meta_do_turno?.mercurio

  const alternarAba = (alvo: 'missoes' | 'bits' | 'quest' | 'timeline') => {
    setAbaAtiva((atual) => (atual === alvo ? 'fechada' : alvo))
  }

  return (
    <div data-testid="circulo-agentes" className="relative z-10 flex flex-col gap-2">
      {/* Faixa superior "EM COMPETIÇÃO · VS" */}
      <div className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">
        <span className="h-px flex-1 bg-line/70" />
        <span className="flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${urgentes > 0 ? 'bg-err' : online ? 'bg-ok' : 'bg-muted'}`} />
          EM COMPETIÇÃO
          <span className="rounded-full border border-line bg-panel px-1.5 py-0.5 text-[9px] tracking-normal text-txt">
            VS
          </span>
        </span>
        <span className="h-px flex-1 bg-line/70" />
      </div>

      {/* Duelo Raven ↔ Mercúrio */}
      <div className="relative grid min-w-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        {/* Card Raven */}
        <button
          type="button"
          onClick={() => alternarAba('bits')}
          className="flex min-w-0 w-full items-center gap-2.5 overflow-hidden rounded-[12px] border border-accent2/40 bg-gradient-to-br from-accent2/10 via-panel/95 to-panel px-3 py-2.5 text-left transition hover:border-accent2"
        >
          <img
            src={`${base}avatars/raven.jpg`}
            alt="Avatar da Raven"
            className="h-12 w-12 shrink-0 rounded-full border-2 border-accent2 object-cover object-top shadow-[0_0_16px_rgba(167,139,250,0.28)] xl:h-14 xl:w-14"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex min-w-0 items-center justify-between gap-1.5 text-[11px]">
              <span className="flex min-w-0 items-center gap-1.5 font-semibold text-accent2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-ok" />
                <span className="truncar">RAVEN · local</span>
              </span>
              <span className={`shrink-0 rounded-full border px-1.5 py-0.2 text-[9px] font-semibold ${estadoRaven.classe}`}>
                {estadoRaven.rotulo}
              </span>
            </div>
            <div className="flex min-w-0 items-center justify-between gap-1.5 text-[11px]">
              <span className="truncar font-semibold text-txt">
                {placarRaven ? `Nv.${placarRaven.nivel} ${placarRaven.titulo}` : 'Forjadora'}
                {placarRaven?.combo && placarRaven.combo > 1 && (
                  <span className="ml-1.5 rounded bg-accent2/20 px-1 py-0.2 font-mono text-[9.5px] text-accent2">
                    {placarRaven.combo}x
                  </span>
                )}
              </span>
              <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-accent2">
                {placarRaven ? `${placarRaven.xp} XP · ${placarRaven.concluidas}✓` : '—'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent2 transition-all"
                style={{ width: `${placarRaven?.progresso_pct ?? 0}%` }}
              />
            </div>
            <PulsoBarrasSvg seed={placarRaven?.concluidas ?? 3} />
            <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] text-muted">
              <span>
                SLA {placarRaven?.sla?.no_prazo ?? 0} ok / {placarRaven?.sla?.estouradas ?? 0} atraso · Quest {questPendRaven} pend.
              </span>
              <span className="tabular-nums">último {ultimoAcessoRaven}</span>
            </div>
            <div className="truncar text-[9.5px] text-accent2/90" title={metaRaven?.diretriz || checkinsRaven.join(' · ')}>
              {metaRaven ? resumoMetaTurno(metaRaven) : checkinsRaven.slice(0, 2).join(' · ')}
            </div>
          </div>
        </button>

        {/* Emblema central VS */}
        <div className="hidden items-center justify-center sm:flex">
          <button
            type="button"
            onClick={() => navegar('mercurio')}
            title="Abrir sala da Ponte Mercúrio"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg font-serif text-[12px] font-bold tracking-wider text-txt shadow-[0_0_14px_rgba(0,0,0,0.65)] transition hover:border-accent hover:text-accent"
          >
            VS
          </button>
        </div>

        {/* Card Mercúrio */}
        <button
          type="button"
          onClick={() => alternarAba('bits')}
          className="flex min-w-0 w-full items-center gap-2.5 overflow-hidden rounded-[12px] border border-accent/40 bg-gradient-to-bl from-accent/10 via-panel/95 to-panel px-3 py-2.5 text-left transition hover:border-accent"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex min-w-0 items-center justify-between gap-1.5 text-[11px]">
              <span className="flex min-w-0 items-center gap-1.5 font-semibold text-accent">
                <span className={`h-2 w-2 shrink-0 rounded-full ${online ? 'bg-ok' : 'bg-muted'}`} />
                <span className="truncar">MERCÚRIO · {driveOk ? 'Drive sync' : 'Ponte'}</span>
              </span>
              <span className={`shrink-0 rounded-full border px-1.5 py-0.2 text-[9px] font-semibold ${estadoMerc.classe}`}>
                {estadoMerc.rotulo}
              </span>
            </div>
            <div className="flex min-w-0 items-center justify-between gap-1.5 text-[11px]">
              <span className="truncar font-semibold text-txt">
                {placarMerc ? `Nv.${placarMerc.nivel} ${placarMerc.titulo}` : 'Mensageiro'}
                {placarMerc?.combo && placarMerc.combo > 1 && (
                  <span className="ml-1.5 rounded bg-accent/20 px-1 py-0.2 font-mono text-[9.5px] text-accent">
                    {placarMerc.combo}x
                  </span>
                )}
              </span>
              <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-accent">
                {placarMerc ? `${placarMerc.xp} XP · ${placarMerc.concluidas}✓` : '—'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${placarMerc?.progresso_pct ?? 0}%` }}
              />
            </div>
            <PulsoOndaSvg />
            <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] text-muted">
              <span>
                SLA {placarMerc?.sla?.no_prazo ?? 0} ok / {placarMerc?.sla?.estouradas ?? 0} atraso · Quest {questPendMerc} pend.
              </span>
              <span className="tabular-nums">último {ultimoAcessoMerc}</span>
            </div>
            <div
              className="truncar text-[9.5px] text-accent/90"
              title={metaMerc?.diretriz || checkinsMerc.join(' · ') || 'Aguardando check-in'}
            >
              {metaMerc
                ? resumoMetaTurno(metaMerc)
                : checkinsMerc.length > 0
                  ? checkinsMerc.join(' · ')
                  : pendentes > 0
                    ? `${pendentes} pendente(s)`
                    : 'sem check-ins recentes'}
            </div>
          </div>
          <img
            src={`${base}avatars/mercurio.jpg`}
            alt="Avatar do Mercúrio"
            className="h-12 w-12 shrink-0 rounded-full border-2 border-accent object-cover object-top shadow-[0_0_16px_rgba(201,162,39,0.28)] xl:h-14 xl:w-14"
          />
        </button>
      </div>

      {/* Faixa Bônus & Multiplicadores + Conquistas + Botões de Turno */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-panel/80 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="font-semibold tracking-wider text-muted uppercase">Bônus:</span>
          {buffs.filter((b) => b.ativo).map((b) => (
            <span
              key={b.codigo}
              title={b.efeito}
              className="inline-flex items-center gap-1 rounded-full border border-accent/35 bg-accent/10 px-2 py-0.5 text-accent"
            >
              <Flame size={10} />
              {b.nome}
            </span>
          ))}
          {insignias.map((ins) => (
            <span
              key={ins.codigo}
              title={`${ins.nome} (+${ins.xp} XP) — ${ins.criterio}`}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
                ins.desbloqueada
                  ? 'border-ok/35 bg-ok/10 text-ok'
                  : 'border-line bg-bg text-muted'
              }`}
            >
              {ins.desbloqueada ? <Award size={10} /> : <Lock size={9} />}
              {ins.nome}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => alternarAba('bits')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
              abaAtiva === 'bits'
                ? 'border-accent2 bg-accent2/15 font-semibold text-accent2'
                : 'border-line bg-bg text-muted hover:border-accent2 hover:text-txt'
            }`}
          >
            <Coins size={11} />
            <span>Bits / XP</span>
          </button>
          <button
            type="button"
            onClick={() => alternarAba('quest')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
              abaAtiva === 'quest'
                ? 'border-accent bg-accent/15 font-semibold text-accent'
                : 'border-line bg-bg text-muted hover:border-accent hover:text-txt'
            }`}
          >
            <Layers size={11} />
            <span>Quest ({mercurio?.publicacoes_mercurio?.length ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => alternarAba('missoes')}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
              abaAtiva === 'missoes'
                ? 'border-accent bg-accent/15 font-semibold text-accent'
                : 'border-line bg-bg text-muted hover:border-accent hover:text-txt'
            }`}
          >
            <Trophy size={11} />
            <span>Chamados ({missoesAbertas.length})</span>
          </button>
          {eventosDia.length > 0 && (
            <button
              type="button"
              onClick={() => alternarAba('timeline')}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
                abaAtiva === 'timeline'
                  ? 'border-accent bg-accent/15 font-semibold text-txt'
                  : 'border-line bg-bg text-muted hover:border-accent hover:text-txt'
              }`}
            >
              <Clock size={11} />
              <span>Linha do dia ({Math.min(4, eventosDia.length)})</span>
            </button>
          )}
        </div>
      </div>

      {/* Turno de Bits / XP e Bônus por Avatar */}
      {abaAtiva === 'bits' && (
        <div className="rounded-[10px] border border-accent2/35 bg-panel/95 p-3 text-[11px]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-1.5 text-[10.5px]">
            <span className="flex items-center gap-1.5 font-semibold text-txt">
              <Sparkles size={12} className="text-accent" />
              Turno de Bits / XP &amp; Bônus por Conclusão
            </span>
            <span className="text-muted">
              Missão +10 · Campanha +25 · Correção +15 · Insígnia +50 · Nível a cada 500 XP
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { nome: 'Raven', cor: 'text-accent2', p: placarRaven, meta: mercurio?.meta_do_turno?.raven },
              { nome: 'Mercúrio', cor: 'text-accent', p: placarMerc, meta: mercurio?.meta_do_turno?.mercurio },
            ].map(({ nome, cor, p, meta }) => (
              <div key={nome} className="rounded-[8px] border border-line bg-bg/80 p-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className={`font-semibold ${cor}`}>
                    {nome} · {p?.cargo ?? 'Agente'} (Nv.{p?.nivel ?? 1}) · Combo {p?.combo ?? 1}x
                  </span>
                  <span className="font-mono font-semibold text-txt">
                    {p?.xp ?? 0}/{p?.proximo_xp ?? 500} XP
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[10px] text-muted">
                  <span>Missões: <b className="text-txt">+{p?.xp_detalhe?.missoes_xp ?? 0}</b></span>
                  <span>Correções: <b className="text-txt">+{p?.xp_detalhe?.correcoes_xp ?? 0}</b></span>
                  <span>Insígnias: <b className="text-ok">+{p?.xp_detalhe?.insignias_xp ?? 0}</b></span>
                  <span>Bônus Marcus: <b className="text-accent">+{p?.xp_detalhe?.bonus_marcus_xp ?? 0}</b></span>
                  <span className="col-span-2">SLA prazo: <b className="text-accent">{p?.sla?.estouradas ? `${p.sla.estouradas} atraso` : `+${p?.sla?.bonus_velocidade_xp ?? 15} bônus`}</b></span>
                </div>
                {meta && (
                  <div className="mt-1.5 truncate border-t border-line/50 pt-1 text-[9.5px] text-accent">
                    Meta do turno: {meta.diretriz}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Infográfico de Missões & Quests (Fase 3 e 4) */}
      {abaAtiva === 'quest' && <PainelMissoesQuest mercurio={mercurio} />}

      {/* Painel rápido de conclusão de missões dos agentes */}
      {abaAtiva === 'missoes' && (
        <div className="rounded-[10px] border border-accent/30 bg-panel/95 px-3 py-2 text-[11px]">
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-muted">
            <span>
              Chamados abertos (concluir soma <b className="text-accent">+10 XP</b> · correção <b className="text-accent2">+15 XP</b>)
            </span>
            <button
              type="button"
              onClick={() => navegar('mercurio')}
              className="text-accent hover:underline"
            >
              abrir todas
            </button>
          </div>
          {missoesAbertas.length === 0 ? (
            <p className="py-1 text-ok">Todas as missões dos agentes estão concluídas.</p>
          ) : (
            <div className="flex flex-col divide-y divide-line/50">
              {missoesAbertas.slice(0, 5).map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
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
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    <select
                      value={m.para === 'Mercurio' ? 'Mercurio' : 'Raven'}
                      disabled={editarChamado.isPending}
                      onChange={(e) => editarChamado.mutate({ id: m.id, para: e.target.value })}
                      aria-label="Direcionar responsável"
                      className="rounded border border-line bg-bg px-1.5 py-0.5 text-txt outline-none focus:border-accent"
                    >
                      <option value="Raven">Raven</option>
                      <option value="Mercurio">Mercúrio</option>
                    </select>
                    <select
                      value={(m.prioridade || 'normal') as PrioridadeChamado}
                      disabled={editarChamado.isPending}
                      onChange={(e) =>
                        editarChamado.mutate({
                          id: m.id,
                          prioridade: e.target.value as PrioridadeChamado,
                        })
                      }
                      aria-label="Prioridade do chamado"
                      className="rounded border border-line bg-bg px-1.5 py-0.5 text-txt outline-none focus:border-accent"
                    >
                      <option value="urgente">Urgente</option>
                      <option value="alta">Alta</option>
                      <option value="normal">Normal</option>
                      <option value="baixa">Baixa</option>
                    </select>
                    <select
                      value={String(m.xp_bonus ?? 0)}
                      disabled={editarChamado.isPending}
                      onChange={(e) =>
                        editarChamado.mutate({ id: m.id, xp_bonus: Number(e.target.value) })
                      }
                      aria-label="Bônus de XP do Marcus"
                      className="rounded border border-accent/40 bg-bg px-1.5 py-0.5 font-mono text-accent outline-none focus:border-accent"
                    >
                      <option value="0">+0 XP</option>
                      <option value="15">+15 XP</option>
                      <option value="25">+25 XP</option>
                      <option value="50">+50 XP</option>
                    </select>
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
