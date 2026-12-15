import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  AtSign,
  CalendarDays,
  Check,
  Copy,
  MessageCircle,
  MessageSquarePlus,
  LoaderCircle,
  Pause,
  Radio,
  RotateCcw,
  Wallet,
} from 'lucide-react'
import { dataHora, diaCurto, dinheiro, hoje } from '../../lib/format'
import { navegar } from '../../shell/useRota'
import type {
  Cliente,
  ClienteAAgendar,
  LembreteSessao,
  ResumoFinanceiro,
  Retoque,
  Sessao,
} from '../../types/api'
import { useSalvarSessao } from '../agenda/useAgenda'
import { useArgumentarChamado, useEditarChamado, type PainelMercurioDados } from '../mercurio/ponteMercurio'
import { ChamadoFotoThumb, ModalFotoChamado } from '../mercurio/ModalFotoChamado'

export function RadarUrgenciasCard({
  mercurio,
  lembretesUrgentes,
  compacto,
}: {
  mercurio?: PainelMercurioDados
  lembretesUrgentes: LembreteSessao[]
  compacto?: boolean
}) {
  const base = import.meta.env.BASE_URL || '/atendimento/'
  const editar = useEditarChamado()
  const argumentar = useArgumentarChamado()
  const [argumentos, setArgumentos] = useState<Record<string, string>>({})
  const [pagina, setPagina] = useState(0)
  const [ordenaAntigas, setOrdenaAntigas] = useState(false)
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({})
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setAgora(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  const [compositoresAbertos, setCompositoresAbertos] = useState<Record<string, boolean>>({})
  const [fotoModalId, setFotoModalId] = useState<string | null>(null)
  const [idCopiado, setIdCopiado] = useState<string | null>(null)
  const pesoPrio = (p?: string) => (p === 'urgente' ? 0 : p === 'alta' ? 1 : 2)
  const prioEfetivaFio = (c: NonNullable<PainelMercurioDados['urgentes_lista']>[number]) =>
    c.resolvido ? String(c._thread_prio_aberta || c.prioridade || 'normal') : String(c.prioridade || 'normal')
  const chamados = [...(mercurio?.urgentes_lista ?? [])].sort(
    (a, b) => pesoPrio(prioEfetivaFio(a)) - pesoPrio(prioEfetivaFio(b)),
  )
  const totalAbertosPrioritarios =
    mercurio?.prioritarios_abertos ??
    chamados.reduce((acc, c) => acc + (c._thread_abertos ?? (c.resolvido ? 0 : 1)), 0)
  const nUrgentes =
    mercurio?.urgentes_abertos ??
    chamados.filter((c) => !c.resolvido && c.prioridade === 'urgente').length
  const nAltas = Math.max(0, totalAbertosPrioritarios - nUrgentes)
  const raizesResolvidasNoFio = chamados.filter((c) => !!c.resolvido).length
  const horaCurtaEstado = (iso?: string) => {
    if (!iso) return ''
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return String(iso).slice(11, 16)
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  }
  const autorCurto = (autor?: string) => (autor ? autor.split('(')[0].trim() : '')
  const esperaDe = (c: (typeof chamados)[number]) => {
    const ini = new Date(c.quando).getTime()
    const pausaMs = (c.pausas ?? []).reduce((soma, p) => {
      const fim = p.ate ? new Date(p.ate).getTime() : agora
      return soma + Math.max(0, Math.min(fim, agora) - Math.max(new Date(p.de).getTime(), ini))
    }, 0)
    return Math.max(0, agora - ini - pausaMs)
  }
  const chamadosOrdenados = ordenaAntigas
    ? [...chamados].sort((a, b) => esperaDe(b) - esperaDe(a))
    : chamados
  const chamadoFoto = fotoModalId ? chamados.find((c) => c.id === fotoModalId) : undefined

  if (chamados.length === 0 && lembretesUrgentes.length === 0) return null

  const porPagina = 5
  const totalPaginas = Math.max(1, Math.ceil(chamados.length / porPagina))
  const pagSegura = Math.min(pagina, totalPaginas - 1)
  const chamadosPaginados = chamadosOrdenados.slice(pagSegura * porPagina, (pagSegura + 1) * porPagina)

  const resolverDono = (ch: (typeof chamados)[number]) => {
    const assuntoUpper = (ch.assunto || '').toUpperCase()
    const acaoUpper = (ch.acao_requerida || '').toUpperCase()
    if (assuntoUpper.includes('MARCUS') || acaoUpper.includes('MARCUS')) return 'Marcus'
    return ch.para || 'Raven'
  }

  const renderAvatar = (nome: string, tamanho: 'lg' | 'sm' = 'lg') => {
    const n = nome.toLowerCase()
    const dim = tamanho === 'lg' ? 'h-10 w-10' : 'h-5 w-5'
    if (n.includes('raven')) {
      return (
        <img
          src={`${base}avatars/raven.jpg`}
          alt="Raven"
          className={`${dim} shrink-0 rounded-full border-2 border-accent2/75 object-cover shadow-sm`}
        />
      )
    }
    if (n.includes('merc')) {
      return (
        <img
          src={`${base}avatars/mercurio.jpg`}
          alt="Mercúrio"
          className={`${dim} shrink-0 rounded-full border-2 border-accent/75 object-cover shadow-sm`}
        />
      )
    }
    return (
      <span
        className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ok/75 bg-ok/15 font-bold text-ok ${
          tamanho === 'lg' ? 'text-[12px]' : 'text-[9px]'
        }`}
        title="Marcus"
      >
        MZ
      </span>
    )
  }

  // Destaque visual de @agente no texto (radar/conversa): so pinta, nunca
  // regista mencao nem gera pulso/son — o sino vive nos artefactos do hub.
  const destacarMencoes = (texto: string) => {
    const partes = texto.split(/(@raven|@mercurio|@mercúrio|@marcus)\b/gi)
    return partes.map((p, i) => {
      const pl = p.toLowerCase()
      if (pl === '@raven')
        return (
          <span key={i} className="rounded bg-accent2/20 px-0.5 font-bold text-accent2">
            {p}
          </span>
        )
      if (pl.startsWith('@merc'))
        return (
          <span key={i} className="rounded bg-accent/20 px-0.5 font-bold text-accent">
            {p}
          </span>
        )
      if (pl === '@marcus')
        return (
          <span key={i} className="rounded bg-ok/20 px-0.5 font-bold text-ok">
            {p}
          </span>
        )
      return <span key={i}>{p}</span>
    })
  }

  return (
    <section
      id="hoje-bloco-urgencias"
      className="rounded-[12px] border border-err/50 bg-err/5"
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-err/25 px-3.5 py-2.5">
        <AlertTriangle size={14} className="text-err" />
        <span className="font-semibold text-txt">Radar imediato</span>
        <span
          className="rounded-full bg-err px-2 py-0.5 text-[10px] font-bold text-white tabular-nums"
          title="Contagem honesta: soma apenas pendências prioritárias abertas (resolvidos ficam fora)"
        >
          {totalAbertosPrioritarios + lembretesUrgentes.length}
        </span>
        <span className="hidden text-[10.5px] text-muted sm:inline">
          {nUrgentes} urgente(s) · {nAltas} alta(s)
        </span>
        {raizesResolvidasNoFio > 0 && (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-950/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"
            title="Raiz já resolvida mantida no Radar como referência de resposta aberta no fio misto"
          >
            <Check size={10} />
            {raizesResolvidasNoFio} raiz(es) resolvida(s) no fio
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            setOrdenaAntigas((v) => !v)
            setPagina(0)
          }}
          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
            ordenaAntigas
              ? 'border-err/60 bg-err/15 text-err'
              : 'border-line bg-panel text-muted hover:text-txt'
          }`}
          title="Gestão: fios com mais espera acumulada primeiro"
        >
          Antigas primeiro
        </button>
        <div className="ml-auto flex items-center gap-2.5">
          {!!mercurio?.resolvidos_hoje && (
            <span className="hidden text-[10.5px] font-medium text-emerald-300/90 md:inline">
              {mercurio.resolvidos_hoje} resolvido(s) hoje
            </span>
          )}
          {!!mercurio?.resolvidos_total && (
            <button
              type="button"
              onClick={() => navegar('mesa')}
              className="text-[11px] text-emerald-300/85 hover:text-emerald-200"
              title="Ver chamados concluídos na Casa Mesa"
            >
              {mercurio.resolvidos_total} concluído(s)
            </button>
          )}
          <button
            type="button"
            onClick={() => navegar('mesa')}
            className="text-[11px] text-muted hover:text-txt"
          >
            abrir Mesa
          </button>
        </div>
      </header>

      <div className="flex flex-col divide-y divide-err/20">
        {chamadosPaginados.map((ch) => {
          const aberto = !!expandidos[ch.id]
          const textoLongo = (ch.acao_requerida || '').length > 90 || (ch.mensagem || '').length > 140
          const dono = resolverDono(ch)
          const respostas = (
            ch._thread_pecas && ch._thread_pecas.length > 0
              ? [...ch._thread_pecas]
              : [...(mercurio?.mensagens ?? [])].filter((m) => m.em_resposta_a === ch.id)
          ).sort((a, b) => String(a.quando).localeCompare(String(b.quando)))
          const pecasAbertasFio = respostas.filter((r) => !r.resolvido)
          const estaResolvido = !!ch.resolvido
          const horaResolvido = horaCurtaEstado(ch.resolvido_em)
          const autorResolvido = autorCurto(ch.resolvido_por)
          const ultimaResposta = respostas[respostas.length - 1]
          const discordou = (txt: string) => /discord|não concordo|nao concordo/i.test(txt)
          const autoresResposta = [
            ...new Set(respostas.map((r) => r.de).filter((d) => d !== 'Raven')),
            ...(respostas.some((r) => r.de === 'Raven') ? ['Raven'] : []),
          ]
          const ultimoVistoDe = (nome: string): string | null => {
            const candidatas = [
              ch.visto_por?.[nome],
              ...respostas.filter((r) => r.de === nome).map((r) => r.quando),
              ch.de === nome ? ch.quando : undefined,
              nome === 'Mercurio' ? ch.lido_em : undefined,
            ].filter(Boolean) as string[]
            return candidatas.length ? candidatas.sort().at(-1) ?? null : null
          }
          const ultimoPasse = [...respostas]
            .reverse()
            .find((r) => r.modo === 'passar' || !!(r.acao_requerida || '').trim())
          // Vez: passe explícito se houver; senão, quem respondeu por
          // último devolve a vez ao outro (a Raven responder volta ao
          // Mercúrio e vice-versa) — assim o radar identifica a volta.
          const vezAtual =
            ultimoPasse?.para ||
            (ultimaResposta
              ? ultimaResposta.de === 'Raven'
                ? 'Mercurio'
                : ultimaResposta.de === 'Mercurio'
                  ? 'Raven'
                  : dono
              : dono)
          const outroAgente = vezAtual === 'Mercurio' ? 'Raven' : 'Mercurio'
          const pausasFio = ch.pausas ?? []
          const estaPausado = !estaResolvido && !!pausasFio.length && !pausasFio[pausasFio.length - 1]?.ate
          const emCurso = !estaResolvido && !estaPausado && ch.modo === 'em_curso'
          const pausaMs = pausasFio.reduce((soma, p) => {
            const ini = new Date(p.de).getTime()
            const fim = p.ate ? new Date(p.ate).getTime() : agora
            return (
              soma +
              Math.max(0, Math.min(fim, agora) - Math.max(ini, new Date(ch.quando).getTime()))
            )
          }, 0)
          const esperaMs = Math.max(0, agora - new Date(ch.quando).getTime() - pausaMs)
          const esperaMin = Math.floor(esperaMs / 60000)
          const penalidadePts = Math.min(25, Math.floor(esperaMin / 30))
          const basePts =
            (ch.prioridade === 'urgente' || ch.prioridade === 'alta' ? 25 : 10) +
            Math.round(respostas.filter((r) => r.modo === 'passar').length * 0.25)
          const valorPts = Math.max(2, basePts - penalidadePts)
          const corGlow =
            penalidadePts >= 18 ? '239,68,68' : penalidadePts >= 8 ? '168,85,247' : '251,191,36'
          const classeCirculo = estaResolvido
            ? 'border-emerald-500/60 bg-emerald-950/55 text-emerald-300'
            : estaPausado
              ? 'border-sky-400/70 bg-sky-950/45 text-sky-300 shadow-[0_0_14px_rgba(56,189,248,0.35)]'
              : emCurso
                ? 'border-accent2/70 bg-accent2/15 text-accent2'
                : penalidadePts >= 18
                  ? 'border-err/70 bg-err/15 text-err animate-pulse'
                  : penalidadePts >= 8
                    ? 'border-purple-400/70 bg-purple-400/10 text-purple-200 animate-pulse'
                    : 'border-amber-300/70 bg-amber-300/10 text-amber-200 animate-pulse'
          const esperaTexto =
            esperaMin < 60
              ? `${esperaMin}m`
              : esperaMin < 60 * 48
                ? `${Math.floor(esperaMin / 60)}h ${String(esperaMin % 60).padStart(2, '0')}m`
                : `${Math.floor(esperaMin / 1440)}d ${Math.floor((esperaMin % 1440) / 60)}h`
          const corVez =
            vezAtual === 'Marcus'
              ? 'border-ok/40 bg-ok/15 text-ok'
              : vezAtual.toLowerCase().includes('merc')
                ? 'border-accent/40 bg-accent/15 text-accent'
                : 'border-accent2/40 bg-accent2/15 text-accent2'
          const vistoRavenEm = ultimoVistoDe('Raven')
          const vistoMercurioEm = ultimoVistoDe('Mercurio')
          const ultimoAgente =
            vistoRavenEm && vistoMercurioEm
              ? vistoRavenEm > vistoMercurioEm
                ? 'Raven'
                : 'Mercurio'
              : vistoRavenEm
                ? 'Raven'
                : vistoMercurioEm
                  ? 'Mercurio'
                  : null
          const enviarArgumento = (modo: 'comentar' | 'passar' | 'pausar' | 'retomar') => {
            const txt = (argumentos[ch.id] || '').trim()
            if (argumentar.isPending) return
            if (!txt && modo === 'comentar') return
            argumentar.mutate(
              { id: ch.id, mensagem: txt, modo, para: modo === 'passar' ? outroAgente : undefined },
              { onSuccess: () => setArgumentos((e) => ({ ...e, [ch.id]: '' })) },
            )
          }
          return (
            <div
              key={ch.id}
              data-estado-radar={estaResolvido ? 'resolvido' : estaPausado ? 'pausado' : emCurso ? 'em_curso' : 'aberto'}
              className={`flex flex-wrap items-center justify-between gap-3 px-3.5 ${
                compacto ? 'py-2.5' : 'py-3'
              } ${estaResolvido ? 'bg-emerald-950/10' : estaPausado ? 'bg-sky-950/10' : ''}`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="flex flex-col items-center gap-1 pt-0.5">
                  {/* Empilhado como nas respostas: o outro agente atras, quem
                      tem a vez na frente com anel — a volta da vez lê-se logo. */}
                  <div className={`flex items-center ${estaResolvido ? 'opacity-70' : ''}`} title={`Vez: ${vezAtual}`}>
                    <span className="opacity-75">{renderAvatar(outroAgente, 'lg')}</span>
                    <span
                      className={`-ml-3 relative z-10 rounded-full ring-2 ${
                        estaResolvido ? 'ring-emerald-500/60' : estaPausado ? 'ring-sky-400/70' : 'ring-accent'
                      }`}
                    >
                      {renderAvatar(vezAtual, 'lg')}
                    </span>
                  </div>
                  {ultimoPasse ? (
                    <span className="text-center text-[9px] leading-tight text-muted">
                      veio de {ultimoPasse.de}
                    </span>
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {estaResolvido ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 bg-emerald-950/50 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <Check size={11} />
                        Resolvido{horaResolvido ? ` ${horaResolvido}` : ''}
                        {autorResolvido ? ` · ${autorResolvido}` : ''}
                      </span>
                    ) : estaPausado ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/55 bg-sky-950/50 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                        <Pause size={11} />
                        Pausado
                      </span>
                    ) : emCurso ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-accent2/55 bg-accent2/15 px-2 py-0.5 text-[10px] font-semibold text-accent2">
                        <LoaderCircle size={11} />
                        Em curso
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-950/35 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                        <Radio size={11} />
                        Aberto
                      </span>
                    )}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        estaResolvido
                          ? 'border border-line bg-panel text-muted'
                          : ch.prioridade === 'alta'
                            ? 'border border-warn/70 bg-warn/15 text-warn'
                            : ch.prioridade === 'urgente'
                              ? 'bg-err text-white'
                              : 'border border-line bg-panel text-muted'
                      }`}
                    >
                      {ch.prioridade || 'normal'}
                    </span>
                    {estaResolvido && pecasAbertasFio.length > 0 ? (
                      <span className="rounded-full border border-warn/50 bg-warn/10 px-2 py-0.5 text-[10px] font-semibold text-warn">
                        Fio misto · {pecasAbertasFio.length} aberto(s) abaixo
                      </span>
                    ) : (
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${corVez}`}>
                        Vez: {vezAtual}
                      </span>
                    )}
                    <span className="text-[10.5px] text-muted">
                      de {ch.de} · {dataHora(ch.quando)}
                      {ch.prazo_em ? ` · prazo ${dataHora(ch.prazo_em)}` : ''}
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 text-[13px] font-semibold leading-snug ${
                      estaResolvido ? 'text-txt/75' : 'text-txt'
                    }`}
                  >
                    {destacarMencoes(ch.assunto || '')}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1">
                    <span className="font-mono text-[10px] text-muted">{ch.id}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(ch.id)
                        setIdCopiado(ch.id)
                        window.setTimeout(() => setIdCopiado((atual) => (atual === ch.id ? null : atual)), 1500)
                      }}
                      className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] text-muted hover:bg-panel hover:text-txt"
                      title="Copiar ID do chamado"
                    >
                      <Copy size={11} />
                      <span>{idCopiado === ch.id ? 'copiado!' : 'copiar ID'}</span>
                    </button>
                  </div>
                  {ch.acao_requerida && (
                    <p className={`mt-0.5 text-[11px] text-warn ${aberto ? '' : 'line-clamp-2'}`}>
                      Ação: {destacarMencoes(ch.acao_requerida)}
                    </p>
                  )}
                  {aberto && ch.mensagem && (
                    <p className="mt-1 whitespace-pre-wrap text-[11px] text-muted">{destacarMencoes(ch.mensagem)}</p>
                  )}
                  {ch.foto && (
                    <ChamadoFotoThumb
                      foto={ch.foto}
                      assunto={ch.assunto}
                      onClick={() => setFotoModalId(ch.id)}
                    />
                  )}
                  {!ch.foto && ch.categoria === 'post' && (
                    <button
                      type="button"
                      onClick={() => setFotoModalId(ch.id)}
                      className="mt-1.5 inline-flex items-center gap-1 rounded-[6px] border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10.5px] font-medium text-accent hover:bg-accent/20"
                    >
                      Anexar foto do post
                    </button>
                  )}
                  <div className="mt-1.5 flex items-center gap-1.5 rounded-[7px] border border-line/70 border-l-2 border-l-accent2/70 bg-panel/70 px-2 py-1">
                    <span className="flex shrink-0 items-center">
                      {(autoresResposta.length ? autoresResposta : [ch.de]).map((nome, idx) => (
                        <span
                          key={nome}
                          className={`inline-flex ${idx > 0 ? '-ml-2 relative z-10' : ''} ${
                            nome === ultimoAgente && respostas.length
                              ? 'rounded-full ring-2 ring-accent'
                              : ''
                          }`}
                          title={nome}
                        >
                          {renderAvatar(nome, 'sm')}
                        </span>
                      ))}
                    </span>
                    <span className="min-w-0 flex-1 text-[10.5px] leading-snug text-muted line-clamp-2">
                      {ultimaResposta ? (
                        <>
                          <b className="text-txt">{ultimaResposta.de}</b>{' '}
                          {discordou(`${ultimaResposta.assunto} ${ultimaResposta.mensagem}`)
                            ? 'discordou'
                            : 'respondeu'}
                          : {destacarMencoes(ultimaResposta.mensagem || '')}
                        </>
                      ) : (
                        'Aguardando resposta (sem argumento ainda)'
                      )}
                    </span>
                    <span className="shrink-0 text-[10px] text-muted">
                      Visto:{' '}
                      <span className={ultimoAgente === 'Raven' ? 'font-semibold text-txt' : undefined}>
                        Raven {vistoRavenEm ? `${dataHora(vistoRavenEm)} ✓` : '—'}
                      </span>{' '}
                      ·{' '}
                      <span className={ultimoAgente === 'Mercurio' ? 'font-semibold text-txt' : undefined}>
                        Mercúrio {vistoMercurioEm ? `${dataHora(vistoMercurioEm)} ✓` : '—'}
                      </span>
                      {ultimoAgente && (
                        <span className="ml-1 font-semibold text-accent">· último: {ultimoAgente}</span>
                      )}
                    </span>
                  </div>
                  {(aberto || (estaResolvido && pecasAbertasFio.length > 0)) &&
                    (aberto ? respostas : pecasAbertasFio).map((r) => {
                      const rPausado =
                        !r.resolvido && !!(r.pausas?.length && !r.pausas[r.pausas.length - 1]?.ate)
                      const rHoraFecho = horaCurtaEstado(r.resolvido_em)
                      return (
                        <div
                          key={r.id}
                          className={`mt-1.5 flex items-start gap-1.5 rounded-[7px] border px-2 py-1 text-[11px] ${
                            r.resolvido
                              ? 'border-emerald-500/25 bg-emerald-950/15 text-muted opacity-80'
                              : rPausado
                                ? 'border-sky-400/35 bg-sky-950/20 text-txt'
                                : r.prioridade === 'urgente'
                                  ? 'border-err/40 bg-err/10 text-txt'
                                  : 'border-warn/35 bg-warn/5 text-txt'
                          }`}
                        >
                          <span className="shrink-0 pt-0.5">{renderAvatar(r.de, 'sm')}</span>
                          <span className="min-w-0 flex-1 whitespace-pre-wrap">
                            <span className="inline-flex flex-wrap items-center gap-1.5">
                              <b className="text-txt">{r.de}</b>
                              <span className="text-[10px] text-muted">
                                → {r.para} · {dataHora(r.quando)}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[9.5px] font-semibold ${
                                  r.resolvido
                                    ? 'border-emerald-500/45 bg-emerald-950/45 text-emerald-300'
                                    : rPausado
                                      ? 'border-sky-400/55 bg-sky-950/45 text-sky-300'
                                      : r.prioridade === 'urgente'
                                        ? 'border-err/60 bg-err/20 text-err'
                                        : 'border-amber-400/45 bg-amber-950/35 text-amber-200'
                                }`}
                              >
                                {r.resolvido
                                  ? `✓ Resolvido${rHoraFecho ? ` ${rHoraFecho}` : ''}`
                                  : rPausado
                                    ? '⏸ Pausado'
                                    : `● Aberto${r.prioridade && r.prioridade !== 'normal' ? ` · ${r.prioridade.toUpperCase()}` : ''}`}
                              </span>
                              <span className="font-mono text-[9.5px] text-muted">{r.id}</span>
                            </span>
                            <span className="mt-0.5 block text-[11px] text-muted">
                              {destacarMencoes(r.assunto ? `${r.assunto} — ${r.mensagem || ''}` : r.mensagem || '')}
                            </span>
                          </span>
                        </div>
                      )
                    })}
                  <button
                    type="button"
                    onClick={() =>
                      setCompositoresAbertos((e) => ({ ...e, [ch.id]: !e[ch.id] }))
                    }
                    className="mt-1.5 inline-flex items-center gap-1 rounded-[7px] border border-accent/40 bg-accent/10 px-2 py-1 text-[10.5px] font-medium text-accent hover:bg-accent/20"
                  >
                    <MessageSquarePlus size={12} />
                    {compositoresAbertos[ch.id] ? 'Fechar argumento' : 'Argumentar'}
                  </button>
                  {compositoresAbertos[ch.id] && (
                    <>
                  <form
                    className="mt-1.5 flex flex-wrap items-center gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault()
                      enviarArgumento('comentar')
                    }}
                  >
                    <input
                      type="text"
                      value={argumentos[ch.id] || ''}
                      onChange={(e) => setArgumentos((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                      placeholder="Argumentar: responder ou discordar…"
                      className="min-w-[180px] flex-1 rounded-[7px] border border-line bg-panel px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
                    />
                    <button
                      type="submit"
                      disabled={argumentar.isPending || !(argumentos[ch.id] || '').trim()}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[10.5px] text-muted hover:text-txt disabled:opacity-50"
                      title="Comentar como observador — não transfere a obrigação"
                    >
                      Comentar (observador)
                    </button>
                    <button
                      type="button"
                      disabled={argumentar.isPending}
                      onClick={() => enviarArgumento('passar')}
                      className="rounded-[7px] border border-accent/40 bg-accent/10 px-2 py-1 text-[10.5px] font-semibold text-accent hover:bg-accent/20 disabled:opacity-50"
                      title="Passar a vez para o outro agente — transfere a obrigação (sem texto, usa a ação padrão)"
                    >
                      Passar para {outroAgente}
                    </button>
                    <button
                      type="button"
                      disabled={argumentar.isPending}
                      onClick={() => enviarArgumento(estaPausado ? 'retomar' : 'pausar')}
                      className="rounded-[7px] border border-line bg-panel px-2 py-1 text-[10.5px] text-muted hover:text-txt disabled:opacity-50"
                      title={
                        estaPausado
                          ? 'Retomar — o relógio volta a contar'
                          : 'Pausar — pára o relógio da penalidade'
                      }
                    >
                      {estaPausado ? 'Retomar' : 'Pausar'}
                    </button>
                  </form>
                  {argumentar.isError && argumentar.variables?.id === ch.id && (
                    <p className="text-[11px] text-err">{String(argumentar.error)}</p>
                  )}
                    </>
                  )}
                  {(textoLongo || respostas.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setExpandidos((e) => ({ ...e, [ch.id]: !aberto }))}
                      className="mt-1 ml-2 text-[10.5px] text-accent hover:underline"
                    >
                      {aberto
                        ? 'Recolher fio'
                        : respostas.length > 0
                          ? `Ver fio completo (${respostas.length} peça(s))`
                          : 'Ler mais'}
                    </button>
                  )}
                </div>
              </div>

              <div
                className={`flex shrink-0 flex-col items-center gap-1 rounded-[10px] border p-1.5 ${
                  estaResolvido
                    ? 'border-emerald-500/40 bg-emerald-950/25'
                    : estaPausado
                      ? 'border-sky-400/40 bg-sky-950/25'
                      : 'border-line/70 bg-panel/80'
                }`}
              >
                <div
                  role="status"
                  aria-label={
                    estaResolvido
                      ? `Resolvido${horaResolvido ? ` às ${horaResolvido}` : ''}`
                      : estaPausado
                        ? 'Pausado — relógio parado'
                        : 'À espera — a contar tempo de resolução'
                  }
                  className={`flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full border-2 ${classeCirculo}`}
                  style={
                    estaResolvido || estaPausado || emCurso
                      ? undefined
                      : {
                          boxShadow: `0 0 ${6 + Math.round(penalidadePts * 0.8)}px rgba(${corGlow}, ${(0.25 + penalidadePts * 0.02).toFixed(2)})`,
                        }
                  }
                  title={
                    estaResolvido
                      ? `Chamado raiz resolvido${horaResolvido ? ` às ${horaResolvido}` : ''}${autorResolvido ? ` por ${autorResolvido}` : ''} — mantido como referência histórica do fio`
                      : estaPausado
                        ? 'Pausado — o relógio parou; retoma para continuar a contagem'
                        : 'À espera — quem tem a vez finaliza ao responder/concluir; o resultado e a prova aparecem na Mesa'
                  }
                >
                  {estaResolvido ? (
                    <Check size={20} />
                  ) : estaPausado ? (
                    <LoaderCircle size={20} className="animate-spin" />
                  ) : (
                    <Pause size={20} />
                  )}
                  <span className="text-[10px] font-bold tabular-nums leading-none">
                    {estaResolvido ? horaResolvido || 'fechado' : esperaTexto}
                  </span>
                </div>
                <span
                  className={`text-center text-[9px] font-semibold leading-tight ${
                    estaResolvido
                      ? 'text-emerald-300'
                      : estaPausado
                        ? 'text-sky-300'
                        : penalidadePts >= 18
                          ? 'text-err'
                          : penalidadePts >= 8
                            ? 'text-purple-200'
                            : 'text-amber-200'
                  }`}
                >
                  {estaResolvido ? 'resolvido' : estaPausado ? 'pausado' : emCurso ? 'em curso' : 'à espera'}
                  <span className="block tabular-nums text-muted">
                    {estaResolvido
                      ? ch.xp_ganho
                        ? `+${ch.xp_ganho} XP`
                        : autorResolvido || 'fechado'
                      : estaPausado
                        ? 'relógio parado'
                        : `+${valorPts} pts${penalidadePts >= 25 ? ' · teto' : ''}`}
                  </span>
                </span>
              </div>
            </div>
          )
        })}

        {lembretesUrgentes.map((l) => (
          <div
            key={l.sessao_id}
            className={`flex flex-wrap items-center justify-between gap-2 px-3.5 ${
              compacto ? 'py-2' : 'py-2.5'
            }`}
          >
            <div className="min-w-0 flex-1">
              <span className="mr-2 rounded bg-warn/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-warn">
                {l.janela}
              </span>
              <span className="font-medium text-txt">{l.nome}</span>
              <span className="ml-2 text-[11px] text-muted">
                {diaCurto(l.dia)}
                {l.hora ? ` às ${l.hora}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {l.url_whats && (
                <a
                  href={l.url_whats}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] text-ok"
                >
                  <MessageCircle size={12} />
                  <span>Confirmar</span>
                </a>
              )}
              {l.url_instagram && (
                <a
                  href={l.url_instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-cat-rose/40 bg-cat-rose/10 px-2 py-1 text-[11px] text-cat-rose"
                >
                  <AtSign size={12} />
                  <span>IG</span>
                </a>
              )}
            </div>
          </div>
        ))}
        {totalPaginas > 1 && (
          <div className="flex items-center justify-between px-3.5 py-1.5 text-[11px] text-muted">
            <button
              type="button"
              disabled={pagSegura === 0}
              onClick={() => setPagina((p) => Math.max(0, p - 1))}
              className="rounded border border-line px-2 py-0.5 disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="tabular-nums">Página {pagSegura + 1} / {totalPaginas}</span>
            <button
              type="button"
              disabled={pagSegura >= totalPaginas - 1}
              onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
              className="rounded border border-line px-2 py-0.5 disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        )}
      </div>
      {chamadoFoto && (
        <ModalFotoChamado
          chamado={chamadoFoto}
          salvando={editar.isPending}
          aoFechar={() => setFotoModalId(null)}
          aoSalvarFoto={(payload) => editar.mutateAsync(payload)}
        />
      )}
    </section>
  )
}

export function LembretesHojeCard({
  lembretes,
  compacto,
}: {
  lembretes: LembreteSessao[]
  compacto?: boolean
}) {
  const [copiadoId, setCopiadoId] = useState<number | null>(null)

  const copiar = async (id: number, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiadoId(id)
      window.setTimeout(() => setCopiadoId(null), 1500)
    } catch {
      /* fallback silencioso */
    }
  }

  return (
    <section
      id="hoje-bloco-lembretes"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <MessageCircle size={14} className="text-accent" />
        <span className="font-semibold">Confirmar sessões (48h / 24h)</span>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
          {lembretes.length}
        </span>
        <button
          type="button"
          onClick={() => navegar('agenda')}
          className="ml-auto text-[11px] text-muted hover:text-txt"
        >
          abrir agenda
        </button>
      </header>

      {lembretes.length === 0 ? (
        <p className="px-3.5 py-3 text-[12px] text-muted">
          nenhuma sessão nas janelas de 48h ou 24h.
        </p>
      ) : (
        <div className="flex flex-col divide-y divide-line/60">
          {lembretes.map((l) => (
            <div
              key={l.sessao_id}
              className={`flex flex-col gap-1.5 px-3.5 ${compacto ? 'py-2' : 'py-2.5'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span
                    className={`mr-2 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      l.janela === '48h'
                        ? 'bg-accent/15 text-accent'
                        : 'bg-warn/20 text-warn'
                    }`}
                  >
                    {l.janela}
                  </span>
                  <span className="font-medium text-txt">{l.nome}</span>
                  <span className="ml-2 text-[11px] text-muted">
                    {diaCurto(l.dia)}
                    {l.hora ? ` às ${l.hora}` : ''}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {l.texto_rascunho && (
                    <button
                      type="button"
                      onClick={() => void copiar(l.sessao_id, l.texto_rascunho)}
                      className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] text-muted hover:text-txt"
                    >
                      <Copy size={11} />
                      <span>{copiadoId === l.sessao_id ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  )}
                  {l.url_whats && (
                    <a
                      href={l.url_whats}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-ok/40 bg-ok/10 px-2 py-1 text-[11px] text-ok"
                    >
                      <MessageCircle size={12} />
                      <span>Whats</span>
                    </a>
                  )}
                  {l.url_instagram && (
                    <a
                      href={l.url_instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-cat-rose/40 bg-cat-rose/10 px-2 py-1 text-[11px] text-cat-rose"
                    >
                      <AtSign size={12} />
                      <span>IG</span>
                    </a>
                  )}
                </div>
              </div>
              {l.texto_rascunho && (
                <p className="rounded bg-panel2/60 px-2.5 py-1.5 text-[11px] text-muted">
                  {l.texto_rascunho}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function SessoesHojeCard({
  sessoes,
  horasHoje,
  horasPorDia,
  porId,
  compacto,
  aoAbrirCliente,
}: {
  sessoes: Sessao[]
  horasHoje: number
  horasPorDia: number
  porId: Map<number, Cliente>
  compacto?: boolean
  aoAbrirCliente: (c: Cliente) => void
}) {
  const salvarSessao = useSalvarSessao()
  const [verTodas, setVerTodas] = useState(false)
  const pct = Math.min(100, Math.round((horasHoje / Math.max(1, horasPorDia)) * 100))
  const visiveis = verTodas ? sessoes : sessoes.slice(0, 3)

  return (
    <section
      id="hoje-bloco-sessoes"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <CalendarDays size={14} className="text-cat-violet" />
        <span className="font-semibold">Sessões de hoje</span>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
          {horasHoje}h / {horasPorDia}h
        </span>
        <button
          type="button"
          onClick={() => navegar('agenda')}
          className="ml-auto text-[11px] text-muted hover:text-txt"
        >
          abrir agenda
        </button>
      </header>

      <div className="h-1 bg-bg">
        <div className="h-full bg-cat-violet transition-all" style={{ width: `${pct}%` }} />
      </div>

      {sessoes.length === 0 ? (
        <p className="px-3.5 py-3 text-[12px] text-muted">
          nenhuma sessão marcada para hoje.
        </p>
      ) : (
        <div className="flex flex-col divide-y divide-line/60">
          {visiveis.map((s) => {
            const cli = porId.get(s.cliente_id)
            const feita = s.status === 'feita'
            return (
              <div
                key={s.id}
                className={`flex flex-wrap items-center justify-between gap-2 px-3.5 ${
                  compacto ? 'py-2' : 'py-2.5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => (cli ? aoAbrirCliente(cli) : navegar('agenda'))}
                  className="min-w-0 flex-1 text-left hover:opacity-85"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-txt">
                      {cli?.nome ?? `cliente #${s.cliente_id}`}
                    </span>
                    <span className="rounded bg-panel2 px-1.5 py-0.5 text-[10px] text-muted">
                      {s.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted">
                    {s.hora || `${s.ordem}º horário`} · {s.horas}h
                    {s.descricao ? ` · ${s.descricao}` : ''}
                    {s.valor_total ? ` · ${s.valor_total}` : ''}
                  </div>
                </button>

                {!feita && (
                  <button
                    type="button"
                    disabled={salvarSessao.isPending}
                    onClick={() => salvarSessao.mutate({ id: s.id, status: 'feita' })}
                    className="touch-alvo inline-flex items-center gap-1 rounded-[7px] border border-ok/40 bg-ok/10 px-2.5 py-1 text-[11px] text-ok hover:bg-ok/20"
                  >
                    <Check size={12} />
                    <span>Feita</span>
                  </button>
                )}
              </div>
            )
          })}
          {sessoes.length > 3 && (
            <button
              type="button"
              onClick={() => setVerTodas((v) => !v)}
              className="px-3.5 py-2 text-left text-[11px] font-medium text-accent hover:underline"
            >
              {verTodas ? 'Mostrar apenas 3' : `Ver mais (${sessoes.length - 3} restante(s))`}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export function AAgendarCard({
  itens,
  compacto,
}: {
  itens: ClienteAAgendar[]
  compacto?: boolean
}) {
  const salvarSessao = useSalvarSessao()
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [diaEscolhido, setDiaEscolhido] = useState(() => hoje())
  const [horaEscolhida, setHoraEscolhida] = useState('14:00')

  if (itens.length === 0) return null

  return (
    <section
      id="hoje-bloco-agendar"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <CalendarDays size={14} className="text-warn" />
        <span className="font-semibold">Pagou e não tem data</span>
        <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[11px] tabular-nums text-warn">
          {itens.length}
        </span>
      </header>

      <div className="flex flex-col divide-y divide-line/60">
        {itens.map((c) => {
          const aberto = editandoId === c.cliente_id
          return (
            <div
              key={c.cliente_id}
              className={`flex flex-col gap-2 px-3.5 ${compacto ? 'py-2' : 'py-2.5'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-txt">{c.nome}</div>
                  <div className="text-[11px] text-warn">
                    {c.situacao} · {c.valor_pago || c.valor_total || 'sinal anotado'}
                    {c.ideia ? ` · ${c.ideia}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditandoId(aberto ? null : c.cliente_id)}
                  className="touch-alvo rounded-[7px] border border-accent/40 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent/20"
                >
                  {aberto ? 'Fechar' : 'Marcar data'}
                </button>
              </div>

              {aberto && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-[8px] border border-line bg-panel2/60 p-2">
                  <input
                    type="date"
                    value={diaEscolhido}
                    onChange={(e) => setDiaEscolhido(e.target.value)}
                    className="input w-[142px]"
                  />
                  <input
                    type="time"
                    value={horaEscolhida}
                    onChange={(e) => setHoraEscolhida(e.target.value)}
                    className="input w-[104px]"
                  />
                  <button
                    type="button"
                    disabled={salvarSessao.isPending || !diaEscolhido}
                    onClick={() =>
                      salvarSessao.mutate(
                        {
                          cliente_id: c.cliente_id,
                          dia: diaEscolhido,
                          hora: horaEscolhida,
                          duracao_min: 180,
                          status: 'sinal_pago',
                          descricao: c.ideia || 'sessão agendada pelo Hoje',
                        },
                        { onSuccess: () => setEditandoId(null) },
                      )
                    }
                    className="touch-alvo rounded-[7px] bg-accent px-3 py-1.5 text-[11px] font-semibold text-bg disabled:opacity-50"
                  >
                    Salvar sessão
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function PulsoMercurioCard({ mercurio }: { mercurio?: PainelMercurioDados }) {
  const pauta = mercurio?.pauta_agenda
  const ultima = mercurio?.mensagens?.[0]

  return (
    <section
      id="hoje-bloco-mercurio"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <Radio size={14} className="text-accent" />
        <span className="font-semibold">Pulso Mercúrio & Pauta</span>
        <button
          type="button"
          onClick={() => navegar('mercurio')}
          className="ml-auto text-[11px] text-muted hover:text-txt"
        >
          abrir aba
        </button>
      </header>

      <div className="flex flex-col gap-2 px-3.5 py-2.5 text-[12px]">
        {pauta ? (
          <div className="rounded-[9px] border border-line bg-panel2/60 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-accent">
                {pauta.modo === 'agenda_vazia' ? 'Modo Agenda Vazia' : 'Modo Agenda Ativa'}
              </span>
              <span className="text-[11px] text-muted tabular-nums">
                {pauta.semana_inicio} → {pauta.semana_fim}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-txt">{pauta.diretriz}</p>
            {pauta.temporada?.resumo && (
              <p className="mt-1 text-[10.5px] text-accent">{pauta.temporada.resumo}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted tabular-nums">
              <span>Ato 1: {pauta.funil.aguardando_ato1}</span>
              <span>Ato 2: {pauta.funil.mostrei_ato2}</span>
              <span>Vencidos: {pauta.funil.vencidos}</span>
              <span>Entregas: {pauta.total_entregas_manifesto}</span>
              <span
                className={
                  (pauta.dms_hoje ?? 0) >= (pauta.teto_dms ?? 25)
                    ? 'font-semibold text-err'
                    : (pauta.dms_hoje ?? 0) >= Math.ceil((pauta.teto_dms ?? 25) * 0.8)
                      ? 'text-warn'
                      : undefined
                }
              >
                DMs hoje: {pauta.dms_hoje ?? 0}/{pauta.teto_dms ?? 25}
              </span>
              <span className={(pauta.dms_pendentes ?? 0) > 0 ? 'text-warn' : undefined}>
                DM pendente: {pauta.dms_pendentes ?? 0}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-muted">
            Conectando na Ponte Mercúrio...
          </p>
        )}

        {ultima && (
          <div className="rounded-[9px] border border-line/70 px-2.5 py-2">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>
                Último chamado: <b className="text-txt">{ultima.de}</b>
              </span>
              <span>{ultima.prioridade || 'normal'}</span>
            </div>
            <p className="truncar mt-0.5 text-[11px] text-txt" title={ultima.assunto}>
              {ultima.assunto}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

export function FinanceiroHojeCard({ financeiro }: { financeiro?: ResumoFinanceiro }) {
  if (!financeiro) return null
  const sem = financeiro.semana

  return (
    <section
      id="hoje-bloco-financeiro"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <Wallet size={14} className="text-ok" />
        <span className="font-semibold">Financeiro rápido</span>
        <button
          type="button"
          onClick={() => navegar('clientes', 'financeiro')}
          className="ml-auto text-[11px] text-muted hover:text-txt"
        >
          detalhar
        </button>
      </header>

      <div className="grid grid-cols-3 gap-2 px-3.5 py-2.5 text-[12px]">
        <div className="rounded-[8px] border border-line bg-panel2/50 px-2.5 py-1.5">
          <div className="text-[10px] text-muted">Combinado</div>
          <b className="tabular-nums text-txt">{dinheiro(financeiro.total)}</b>
        </div>
        <div className="rounded-[8px] border border-line bg-panel2/50 px-2.5 py-1.5">
          <div className="text-[10px] text-muted">Recebido</div>
          <b className="tabular-nums text-ok">{dinheiro(financeiro.pago)}</b>
        </div>
        <div className="rounded-[8px] border border-line bg-panel2/50 px-2.5 py-1.5">
          <div className="text-[10px] text-muted">A receber</div>
          <b className="tabular-nums text-warn">{dinheiro(financeiro.a_receber)}</b>
        </div>
      </div>

      {sem && (
        <div className="border-t border-line/70 px-3.5 py-2 text-[11px] text-muted">
          Semana ({sem.inicio} a {sem.fim}):{' '}
          <b className="text-txt tabular-nums">{sem.sessoes} sessão(ões)</b> · entrou{' '}
          <b className="text-ok tabular-nums">{dinheiro(sem.entrou)}</b> · a receber{' '}
          <b className="text-warn tabular-nums">{dinheiro(sem.a_receber)}</b>
        </div>
      )}
    </section>
  )
}

export function RetoquesHojeCard({ retoques }: { retoques: Retoque[] }) {
  if (retoques.length === 0) return null
  return (
    <section
      id="hoje-bloco-retoques"
      className="rounded-[12px] border border-line bg-panel"
    >
      <header className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <RotateCcw size={14} className="text-cat-teal" />
        <span className="font-semibold">Retoques vencidos</span>
        <span className="rounded-full bg-panel2 px-2 py-0.5 text-[11px] tabular-nums text-muted">
          {retoques.length}
        </span>
        <button
          type="button"
          onClick={() => navegar('agenda')}
          className="ml-auto text-[11px] text-muted hover:text-txt"
        >
          agenda
        </button>
      </header>
      <div className="flex flex-col divide-y divide-line/60">
        {retoques.map((r) => (
          <div
            key={r.sessao_id}
            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
          >
            <div className="min-w-0">
              <div className="font-medium text-txt">{r.nome}</div>
              <div className="text-[11px] text-muted">
                tatuou em {diaCurto(r.dia)} · retoque {Math.round(r.duracao_min / 60)}h
              </div>
            </div>
            <button
              type="button"
              onClick={() => navegar('agenda')}
              className="touch-alvo rounded-[7px] border border-line px-2 py-1 text-[11px] text-muted hover:border-accent hover:text-txt"
            >
              Ver agenda
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
