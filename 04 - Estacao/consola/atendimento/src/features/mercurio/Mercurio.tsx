import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  CheckCircle2,
  CircleDot,
  Clock,
  Loader2,
  ChevronDown,
  ChevronUp,
  Crown,
  Feather,
  FileText,
  FolderSync,
  GitCommitHorizontal,
  MessageSquare,
  Pencil,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Terminal,
  Trophy,
} from 'lucide-react'
import { useState } from 'react'
import {
  tocarSomFechoComEstrela,
  tocarSomFechoSimples,
  tocarSomReaberto,
} from '../../lib/somPainel'
import { navegar, useRota } from '../../shell/useRota'
import { pedirPonte, usePainelMercurio } from './ponteMercurio'
import { MapaRegrasCard } from './MapaRegrasCard'

export * from './ponteMercurio'

function formatarHora(iso: string): string {
  if (!iso) return '--'
  try {
    const d = new Date(iso)
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return iso
  }
}

function formatarTamanho(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function AvatarAgente({ nome, pequeno }: { nome: string; pequeno?: boolean }) {
  const base = import.meta.env.BASE_URL || '/atendimento/'
  const dim = pequeno ? 'h-5 w-5' : 'h-8 w-8'
  const n = nome.toLowerCase()
  if (n.includes('raven')) {
    return (
      <img
        src={`${base}avatars/raven.jpg`}
        alt="Raven"
        title="Raven"
        className={`${dim} shrink-0 rounded-full border-2 border-accent2/75 object-cover`}
      />
    )
  }
  if (n.includes('merc')) {
    return (
      <img
        src={`${base}avatars/mercurio.jpg`}
        alt="Mercúrio"
        title="Mercúrio"
        className={`${dim} shrink-0 rounded-full border-2 border-accent/75 object-cover`}
      />
    )
  }
  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ok/75 bg-ok/15 font-bold text-ok ${pequeno ? 'text-[8px]' : 'text-[10px]'}`}
      title={nome}
    >
      MZ
    </span>
  )
}

export function Mercurio({
  aoAtualizarClientes,
  vistaForcada,
}: {
  aoAtualizarClientes?: () => void
  vistaForcada?: 'painel' | 'debug' | 'raven'
}) {
  const qc = useQueryClient()
  const painel = usePainelMercurio()
  const [feedback, setFeedback] = useState('')
  const [paginaAuditoria, setPaginaAuditoria] = useState(0)
  const [paginaDocs, setPaginaDocs] = useState(0)
  const [buscaDoc, setBuscaDoc] = useState('')
  const [mostrarConsultasMercurio, setMostrarConsultasMercurio] = useState(false)
  const [fiosExpandidos, setFiosExpandidos] = useState<Record<string, boolean>>({})
  const [menuSinoAberto, setMenuSinoAberto] = useState<string | null>(null)
  const marcarSinoGoblin = useMutation({
    mutationFn: ({ id, modo }: { id: string; modo: 'acompanhando' | 'visto' }) =>
      pedirPonte('/chamado/sino-goblin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, modo }),
      }),
    onSuccess: () => {
      setMenuSinoAberto(null)
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    },
    onError: () => {
      setFeedback('Sino do Goblin não respondeu — tenta de novo.')
    },
  })
  const [filtroMesa, setFiltroMesa] = useState<'aberto' | 'reaberto' | 'em_execucao' | 'aguardando' | 'fechado' | 'todos'>('aberto')
  const [agenteMesa, setAgenteMesa] = useState<'Todos' | 'Raven' | 'Mercurio' | 'Marcus' | 'Cão'>('Todos')
  const [tipoMesa, setTipoMesa] = useState<'todos' | 'projeto' | 'ajuste' | 'post' | 'campanha' | 'sistema' | 'geral'>('todos')
  const [goblinFiltro, setGoblinFiltro] = useState<'todos' | 'sino' | 'acompanhando' | 'visto' | 'reaberto' | 'fechado'>('todos')
  const [buscaMesa, setBuscaMesa] = useState('')
  const [acaoCard, setAcaoCard] = useState<{ id: string; modo: 'responder' | 'editar' | 'concluir' } | null>(null)
  const [draftResp, setDraftResp] = useState('')
  const [draftProvaFecho, setDraftProvaFecho] = useState('')
  const [draftEditAssunto, setDraftEditAssunto] = useState('')
  const [draftEditAcao, setDraftEditAcao] = useState('')
  const [draftEditPara, setDraftEditPara] = useState('Raven')
  const [draftEditPrio, setDraftEditPrio] = useState('normal')
  const [flashCard, setFlashCard] = useState<{ id: string; tipo: 'estrela' | 'simples' | 'reaberto' } | null>(null)

  const dispararFlash = (id: string, tipo: 'estrela' | 'simples' | 'reaberto') => {
    setFlashCard({ id, tipo })
    window.setTimeout(() => {
      setFlashCard((atual) => (atual?.id === id ? null : atual))
    }, 1800)
  }

  const responderFio = useMutation({
    mutationFn: ({ id, mensagem }: { id: string; mensagem: string }) =>
      pedirPonte<{ ok: boolean }>('/chamado/argumentar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ em_resposta_a: id, mensagem, autor: 'Marcus' }),
      }),
    onSuccess: () => {
      setDraftResp('')
      setAcaoCard(null)
      setFeedback('Resposta registrada no fio da Mesa.')
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    },
    onError: (err) => setFeedback(`Erro ao responder: ${err instanceof Error ? err.message : String(err)}`),
  })

  const editarFio = useMutation({
    mutationFn: (body: { id: string; assunto: string; acao_requerida: string; para: string; prioridade: string }) =>
      pedirPonte<{ ok: boolean }>('/chamado/editar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, autor: 'Marcus' }),
      }),
    onSuccess: () => {
      setAcaoCard(null)
      setFeedback('Chamado atualizado na Mesa.')
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    },
    onError: (err) => setFeedback(`Erro ao editar: ${err instanceof Error ? err.message : String(err)}`),
  })

  const fecharOuReabrirFio = useMutation({
    mutationFn: ({ id, resolvido, nota }: { id: string; resolvido: boolean; nota?: string }) =>
      pedirPonte<{ ok: boolean; chamado?: { estrela_fecho?: boolean } }>('/chamado/resolver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, resolvido, nota: nota || '', autor: 'Marcus' }),
      }),
    onSuccess: (res, vars) => {
      setAcaoCard(null)
      setDraftProvaFecho('')
      if (vars.resolvido) {
        if (res?.chamado?.estrela_fecho) {
          tocarSomFechoComEstrela()
          dispararFlash(vars.id, 'estrela')
          setFeedback('★ Chamado fechado com prova — estrela de Fecho concedida ao Goblin!')
        } else {
          tocarSomFechoSimples()
          dispararFlash(vars.id, 'simples')
          setFeedback('Chamado fechado sem prova registrada (0★ anti-teatro).')
        }
      } else {
        tocarSomReaberto()
        dispararFlash(vars.id, 'reaberto')
        setFeedback('Chamado reaberto — regressão sinalizada ao Goblin.')
      }
      void qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      void qc.invalidateQueries({ queryKey: ['auditor-pulso'] })
    },
    onError: (err) => setFeedback(`Erro ao atualizar estado: ${err instanceof Error ? err.message : String(err)}`),
  })

  const ingerirDrive = useMutation({
    mutationFn: () =>
      pedirPonte<{ ok: boolean; encontrado: boolean; recibo?: { criados: number; atualizados: number } }>(
        '/ingerir-drive',
        { method: 'POST', body: '{}' },
      ),
    onSuccess: (res) => {
      if (!res.encontrado) {
        setFeedback('Nenhum leads_entrada.json pendente em 03 - Atendimento.')
      } else {
        setFeedback(
          `Lote ingerido do Drive: ${res.recibo?.criados ?? 0} criado(s), ${res.recibo?.atualizados ?? 0} atualizado(s).`,
        )
        aoAtualizarClientes?.()
      }
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    },
    onError: (err: Error) => setFeedback(`Erro ao ingerir Drive: ${err.message}`),
  })

  const rota = useRota()
  const vistaAtual = vistaForcada ?? rota.vista
  const dados = painel.data

  const renderDebugTrafego = () => (
    <section className="rounded-[12px] border border-line bg-panel p-4">
      <h2 className="mb-1 font-semibold">Tráfego Tailscale Funnel (muse_auditoria.log)</h2>
      <p className="mb-2.5 text-[11.5px] text-muted">
        Registo determinístico de cada chamada recebida na porta :8778 (sem PII e sem expor tokens).
      </p>

      {!dados?.auditoria?.length ? (
        <p className="text-[12px] text-muted">Nenhum evento registado.</p>
      ) : (
        (() => {
          const eventos = dados.auditoria
          const POR_PAG_AUDIT = 10
          const totalPagAudit = Math.max(1, Math.ceil(eventos.length / POR_PAG_AUDIT))
          const pagAuditAtual = Math.min(paginaAuditoria, totalPagAudit - 1)
          const eventosPagina = eventos.slice(
            pagAuditAtual * POR_PAG_AUDIT,
            (pagAuditAtual + 1) * POR_PAG_AUDIT,
          )
          return (
            <div className="flex flex-col gap-2">
              <div className="overflow-x-auto rounded-[8px] border border-line bg-panel2">
                <table className="w-full text-left text-[11.5px]">
                  <thead className="border-b border-line text-[10.5px] uppercase text-muted">
                    <tr>
                      <th className="px-2.5 py-1.5">Horário</th>
                      <th className="px-2.5 py-1.5">Rota</th>
                      <th className="px-2.5 py-1.5">HTTP</th>
                      <th className="px-2.5 py-1.5">Origem</th>
                      <th className="px-2.5 py-1.5">Detalhe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60 font-mono">
                    {eventosPagina.map((ev, idx) => {
                      const erro = ev.status >= 400
                      const externo = !['127.0.0.1', '::1', 'local', '100.78.167.99'].includes(ev.ip)
                      return (
                        <tr key={`${ev.quando}-${idx}`} className={externo ? 'bg-accent/5' : ''}>
                          <td className="whitespace-nowrap px-2.5 py-1.5 text-muted">
                            {formatarHora(ev.quando)}
                          </td>
                          <td className="px-2.5 py-1.5 text-txt">
                            {ev.metodo} {ev.rota}
                          </td>
                          <td className={`px-2.5 py-1.5 font-semibold ${erro ? 'text-warn' : 'text-accent'}`}>
                            {erro && <ShieldAlert size={11} className="mr-1 inline" />}
                            {ev.status}
                          </td>
                          <td className={`px-2.5 py-1.5 ${externo ? 'font-semibold text-accent' : 'text-muted'}`}>
                            {externo ? 'externo' : 'local'}
                          </td>
                          <td className="px-2.5 py-1.5 text-muted">{ev.detalhe}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {totalPagAudit > 1 && (
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <button
                    type="button"
                    disabled={pagAuditAtual === 0}
                    onClick={() => setPaginaAuditoria((p) => Math.max(0, p - 1))}
                    className="rounded border border-line bg-panel2 px-2 py-0.5 hover:border-accent disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <span className="tabular-nums">
                    Página {pagAuditAtual + 1} de {totalPagAudit} ({eventos.length} eventos)
                  </span>
                  <button
                    type="button"
                    disabled={pagAuditAtual >= totalPagAudit - 1}
                    onClick={() => setPaginaAuditoria((p) => Math.min(totalPagAudit - 1, p + 1))}
                    className="rounded border border-line bg-panel2 px-2 py-0.5 hover:border-accent disabled:opacity-40"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </div>
          )
        })()
      )}
    </section>
  )

  if (vistaAtual === 'debug') {
    return (
      <div className="mx-auto flex max-w-[960px] flex-col gap-3 p-2.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-[17px] font-semibold">
              <Terminal size={17} className="text-warn" />
              Mercúrio · Debug &amp; Tráfego
            </h1>
            <p className="text-[12px] text-muted">
              Auditoria do Tailscale Funnel, telemetria da Ponte e manifesto de entregas.
            </p>
          </div>
          <div className="flex gap-1.5 text-[11.5px]">
            <button
              type="button"
              onClick={() => navegar('mercurio', 'painel')}
              className="rounded-[8px] border border-line bg-panel px-2.5 py-1 text-muted hover:text-txt"
            >
              Painel Mercúrio
            </button>
            <button
              type="button"
              onClick={() => navegar('mercurio', 'raven')}
              className="rounded-[8px] border border-line bg-panel px-2.5 py-1 text-accent2 hover:border-accent2"
            >
              Raven Debug
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
            <div className="text-muted">Ponte Funnel</div>
            <div className="font-mono font-semibold text-txt">{dados?.ok ? 'Online (:8778)' : 'Offline'}</div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
            <div className="text-muted">Último contato externo</div>
            <div className="font-mono font-semibold text-accent">
              {dados?.ultimo_contato_externo ? `${dados.ultimo_contato_externo.rota} (${dados.ultimo_contato_externo.status})` : '—'}
            </div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
            <div className="text-muted">Entregas no Manifesto</div>
            <div className="font-mono font-semibold text-ok">
              {dados?.entregas?.total_entregas ?? 0} arquivos
            </div>
          </div>
        </div>

        {renderDebugTrafego()}
      </div>
    )
  }

  if (vistaAtual === 'raven') {
    const r = dados?.placar_agentes?.raven
    const metaR = dados?.meta_do_turno?.raven
    const ativR = dados?.atividades_hoje?.raven ?? []
    return (
      <div className="mx-auto flex max-w-[960px] flex-col gap-3 p-2.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-[17px] font-semibold">
              <Feather size={17} className="text-accent2" />
              Raven · Debug &amp; Sistema
            </h1>
            <p className="text-[12px] text-muted">
              Estado local da Guardiã, SLA, Combo, Meta do Turno e saúde dos serviços.
            </p>
          </div>
          <div className="flex gap-1.5 text-[11.5px]">
            <button
              type="button"
              onClick={() => navegar('mercurio', 'painel')}
              className="rounded-[8px] border border-line bg-panel px-2.5 py-1 text-muted hover:text-txt"
            >
              Painel Mercúrio
            </button>
            <button
              type="button"
              onClick={() => navegar('mercurio', 'debug')}
              className="rounded-[8px] border border-line bg-panel px-2.5 py-1 text-warn hover:border-warn"
            >
              Mercúrio Debug
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-[10px] border border-accent2/40 bg-panel p-3 text-[11.5px]">
            <div className="text-muted">Patente &amp; XP</div>
            <div className="font-semibold text-accent2">
              {r ? `Nv.${r.nivel} ${r.titulo} · ${r.xp}/${r.proximo_xp} XP` : '—'}
            </div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
            <div className="text-muted">Combo &amp; SLA</div>
            <div className="font-mono font-semibold text-txt">
              {r ? `${r.combo ?? 1}x · ${r.sla?.no_prazo ?? 0} ok / ${r.sla?.estouradas ?? 0} atraso` : '—'}
            </div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
            <div className="text-muted">Drive &amp; Ponte</div>
            <div className="font-semibold text-ok">
              {dados?.drive_conectado ? 'Drive conectado' : 'Drive local'} · Hub :8770 / Ponte :8778
            </div>
          </div>
        </div>

        {metaR && (
          <div className="rounded-[10px] border border-accent2/35 bg-panel p-3 text-[12px]">
            <div className="font-semibold text-accent2">Meta do Turno (Raven)</div>
            <div className="mt-1 text-txt">{metaR.diretriz}</div>
          </div>
        )}

        <section className="rounded-[12px] border border-line bg-panel p-3.5">
          <h2 className="mb-2 text-[13px] font-semibold text-txt">
            Atividades da Raven Hoje ({ativR.length})
          </h2>
          {ativR.length === 0 ? (
            <p className="text-[12px] text-muted">Nenhuma atividade registrada hoje.</p>
          ) : (
            <div className="flex flex-col divide-y divide-line/60 text-[11.5px]">
              {ativR.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="truncate text-txt">{a.titulo}</span>
                  <span className="shrink-0 font-mono text-[10.5px] text-muted">{a.horario || a.estado}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    )
  }

  const m = dados?.placar_agentes?.mercurio
  const placarRaven = dados?.placar_agentes?.raven
  const metaM = dados?.meta_do_turno?.mercurio
  const ativM = dados?.atividades_hoje?.mercurio ?? []

  const todasMensagens = dados?.mensagens ?? []
  const mensagensPorId = new Map(todasMensagens.map((mm) => [mm.id, mm]))
  const hojeLocal = new Date().toDateString()
  const passesHoje = todasMensagens.filter((mm) => {
    const pai = mm.em_resposta_a ? mensagensPorId.get(mm.em_resposta_a) : undefined
    return (
      !!pai &&
      !!mm.acao_requerida?.trim() &&
      mm.de !== pai.de &&
      new Date(mm.quando).toDateString() === hojeLocal
    )
  }).length
  const respostasPorPai = new Map<string, typeof todasMensagens>()
  for (const mm of todasMensagens) {
    if (mm.em_resposta_a && mensagensPorId.has(mm.em_resposta_a)) {
      const lista = respostasPorPai.get(mm.em_resposta_a) ?? []
      lista.push(mm)
      respostasPorPai.set(mm.em_resposta_a, lista)
    }
  }
  for (const lista of respostasPorPai.values()) {
    lista.sort((a, b) => String(a.quando).localeCompare(String(b.quando)))
  }
  const raizesDialogo = todasMensagens
    .filter((mm) => !mm.em_resposta_a || !mensagensPorId.has(mm.em_resposta_a))
    .sort((a, b) => {
      const ultimaAtividade = (x: (typeof todasMensagens)[number]) => {
        const reps = respostasPorPai.get(x.id) ?? []
        const candidatos = [
          x.quando,
          reps.length ? reps[reps.length - 1].quando : '',
          x.resolvido_em || '',
        ].filter(Boolean)
        return candidatos.sort().at(-1) ?? x.quando
      }
      return String(ultimaAtividade(b)).localeCompare(String(ultimaAtividade(a)))
    })
  const estadoDe = (r: (typeof raizesDialogo)[number]): 'aberto' | 'reaberto' | 'em_execucao' | 'aguardando' | 'fechado' =>
    r.estado_mesa ?? (r.resolvido ? 'fechado' : r.modo === 'em_curso' ? 'em_execucao' : 'aberto')
  const tipoDe = (r: (typeof raizesDialogo)[number]): 'projeto' | 'ajuste' | 'post' | 'campanha' | 'sistema' | 'geral' =>
    r.tipo_mesa ?? (r.categoria === 'campanha' ? 'campanha' : r.categoria === 'post' ? 'post' : r.categoria === 'sistema' ? 'sistema' : 'geral')
  const donoDe = (r: (typeof raizesDialogo)[number]) => r.de_efetivo || r.de
  const paraDe = (r: (typeof raizesDialogo)[number]) => r.para_efetivo || r.para
  const participaMesa = (r: (typeof raizesDialogo)[number], nome: string) =>
    donoDe(r) === nome ||
    paraDe(r) === nome ||
    r.executando_por === nome ||
    (respostasPorPai.get(r.id) ?? []).some((x) => (x.de_efetivo || x.de) === nome)

  const basePorAgenteETipo = raizesDialogo.filter(
    (r) =>
      (agenteMesa === 'Todos' || participaMesa(r, agenteMesa)) &&
      (tipoMesa === 'todos' || tipoDe(r) === tipoMesa),
  )
  const nAbertoMesa = basePorAgenteETipo.filter((r) => estadoDe(r) === 'aberto').length
  const nReabertoMesa = basePorAgenteETipo.filter((r) => estadoDe(r) === 'reaberto').length
  const nExecMesa = basePorAgenteETipo.filter((r) => estadoDe(r) === 'em_execucao').length
  const nAguardMesa = basePorAgenteETipo.filter((r) => estadoDe(r) === 'aguardando').length
  const nFechadoMesa = basePorAgenteETipo.filter((r) => estadoDe(r) === 'fechado').length

  const statsAgenteMesa = (nome: string) => {
    const dele = raizesDialogo.filter((r) => participaMesa(r, nome))
    return {
      abertos: dele.filter((r) => estadoDe(r) !== 'fechado').length,
      fechados: dele.filter((r) => estadoDe(r) === 'fechado').length,
      emExec: dele.filter((r) => estadoDe(r) === 'em_execucao').length,
    }
  }

  const basePorAgenteEEstado = raizesDialogo.filter(
    (r) =>
      (agenteMesa === 'Todos' || participaMesa(r, agenteMesa)) &&
      (filtroMesa === 'todos' ? true : estadoDe(r) === filtroMesa),
  )
  const contaTipoMesa = (tp: string) =>
    tp === 'todos'
      ? basePorAgenteEEstado.length
      : basePorAgenteEEstado.filter((r) => tipoDe(r) === tp).length

  const comportamentoGoblinDe = (
    r: (typeof raizesDialogo)[number],
  ): 'reaberto' | 'fechado' | 'acompanhando' | 'visto' | 'sino' => {
    const est = estadoDe(r)
    if (est === 'reaberto') return 'reaberto'
    if (est === 'fechado') return 'fechado'
    const sinoEm = r.sino_visto_em || r.visto_por?.Goblin || ''
    const modo = r.sino_modo || (sinoEm ? 'visto' : '')
    if (modo === 'acompanhando') return 'acompanhando'
    if (modo === 'visto') return 'visto'
    return 'sino'
  }

  const qMesa = buscaMesa.trim().toLowerCase()
  const raizesVisiveis = raizesDialogo.filter((r) => {
    if (filtroMesa !== 'todos' && estadoDe(r) !== filtroMesa) return false
    if (agenteMesa !== 'Todos' && !participaMesa(r, agenteMesa)) return false
    if (tipoMesa !== 'todos' && tipoDe(r) !== tipoMesa) return false
    if (goblinFiltro !== 'todos' && comportamentoGoblinDe(r) !== goblinFiltro) return false
    if (qMesa) {
      const hay = `${r.codigo_curto || ''} ${r.id} ${r.assunto || ''} ${r.mensagem || ''} ${donoDe(r)}`.toLowerCase()
      if (!hay.includes(qMesa)) return false
    }
    return true
  })
  const temFiltroAtivoMesa =
    agenteMesa !== 'Todos' ||
    tipoMesa !== 'todos' ||
    goblinFiltro !== 'todos' ||
    buscaMesa.trim() !== ''
  const discordouTexto = (txt: string) => /discord|não concordo|nao concordo/i.test(txt)

  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-3 p-2.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-[17px] font-semibold">
            <Radio size={17} className="text-accent" />
            Mercúrio · Agente &amp; Ponte
          </h1>
          <p className="text-[12px] text-muted">
            Estado do Mensageiro (Meta Muse), XP/SLA, conexão Tailscale &amp; Drive e atividades de hoje.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <button
            type="button"
            onClick={() => ingerirDrive.mutate()}
            disabled={ingerirDrive.isPending}
            className="flex items-center gap-1.5 rounded-[8px] border border-line bg-panel px-2.5 py-1 text-muted hover:text-txt"
          >
            <FolderSync size={13} />
            Checar Drive
          </button>
          <button
            type="button"
            onClick={() => painel.refetch()}
            className="flex items-center gap-1.5 rounded-[8px] border border-line bg-panel px-2.5 py-1 text-txt hover:bg-panel2"
          >
            <RefreshCw size={13} className={painel.isFetching ? 'animate-spin' : ''} />
            Atualizar
          </button>
          <button
            type="button"
            onClick={() => navegar('mercurio', 'debug')}
            className="rounded-[8px] border border-line bg-panel px-2.5 py-1 text-warn hover:border-warn"
          >
            Mercúrio Debug
          </button>
          <button
            type="button"
            onClick={() => navegar('mercurio', 'raven')}
            className="rounded-[8px] border border-line bg-panel px-2.5 py-1 text-accent2 hover:border-accent2"
          >
            Raven Debug
          </button>
        </div>
      </div>

      {painel.isError && (
        <div className="rounded-[10px] border border-warn/40 bg-warn/10 p-3 text-[12px] text-warn">
          Ponte local (:8778) inacessível no momento: {(painel.error as Error)?.message}
        </div>
      )}

      {feedback && (
        <div className="rounded-[10px] border border-accent/30 bg-panel px-3 py-2 text-[12px] text-txt">
          {feedback}
        </div>
      )}

      {/* Gamificação visível + diálogo de chamados — acompanhamento dos três */}
      <section className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {([
          { nome: 'Raven', placar: placarRaven },
          { nome: 'Mercúrio', placar: m },
        ] as const).map(({ nome, placar }) => {
          const pct = placar?.proximo_xp
            ? Math.min(100, Math.round(((placar.xp ?? 0) / placar.proximo_xp) * 100))
            : 0
          const xpR = placarRaven?.xp ?? 0
          const xpM = m?.xp ?? 0
          const liderNome = xpR === xpM ? null : xpR > xpM ? 'Raven' : 'Mercúrio'
          const ehCampeao = liderNome === nome
          const insigniasAtivas = (placar?.insignias ?? []).filter((i) => i.desbloqueada)
          const det = placar?.xp_detalhe
          return (
            <div
              key={nome}
              className={`rounded-[10px] border p-3 text-[11.5px] ${
                ehCampeao ? 'border-warn/70 bg-warn/10' : 'border-line bg-panel'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`inline-flex shrink-0 ${ehCampeao ? 'scale-125' : ''}`}>
                  <AvatarAgente nome={nome} pequeno />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-txt">
                    <span>
                      {nome} · Nv.{placar?.nivel ?? '—'} {placar?.titulo ?? ''}
                    </span>
                    {ehCampeao && (
                      <span className="flex items-center gap-1 rounded-full border border-warn/70 bg-warn/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-warn">
                        <Crown size={11} /> Campeão
                      </span>
                    )}
                    {liderNome && (
                      <span className="rounded bg-panel px-1 py-0.5 text-[9px] font-bold text-muted">
                        #{ehCampeao ? 1 : 2}
                      </span>
                    )}
                  </div>
                  <div className="text-muted tabular-nums">
                    {placar?.xp ?? 0}/{placar?.proximo_xp ?? '—'} XP · combo {placar?.combo ?? 1}x
                  </div>
                </div>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-bg">
                <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1 text-muted tabular-nums">
                {placar?.concluidas ?? 0} concluídas · {placar?.abertas ?? 0} abertas
              </div>
              {ehCampeao && (det || insigniasAtivas.length > 0) && (
                <div className="mt-1.5 space-y-0.5 text-[10px] text-muted">
                  {det && (
                    <div className="tabular-nums">
                      missões {det.missoes_xp} · campanhas {det.campanhas_xp} · correções{' '}
                      {det.correcoes_xp} · insígnias {det.insignias_xp} XP
                    </div>
                  )}
                  {insigniasAtivas.length > 0 && (
                    <div
                      className="truncar"
                      title={insigniasAtivas.map((i) => `${i.nome} (${i.criterio})`).join(' · ')}
                    >
                      {insigniasAtivas.slice(0, 3).map((i) => i.nome).join(' · ')}
                      {insigniasAtivas.length > 3 ? ` +${insigniasAtivas.length - 3}` : ''} (
                      {insigniasAtivas.length} insígnias)
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
        <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
          <div className="text-muted">Passes derivados hoje</div>
          <div className="font-mono text-[17px] font-semibold tabular-nums text-txt">
            {passesHoje} <span className="text-[11px] font-medium text-muted">(+0,25/passe no jogo)</span>
          </div>
          <div className="truncar mt-0.5 text-[10px] text-muted" title={dados?.meta_do_turno?.raven?.diretriz}>
            Meta Raven: {dados?.meta_do_turno?.raven?.diretriz ?? '—'}
          </div>
          <div className="truncar text-[10px] text-muted" title={metaM?.diretriz}>
            Meta Mercúrio: {metaM?.diretriz ?? '—'}
          </div>
        </div>
      </section>

      <section className="rounded-[12px] border border-line bg-panel p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-txt">Diálogo de chamados</h2>
          <span className="text-[11px] text-muted tabular-nums">
            {raizesVisiveis.length} exibido(s) · {raizesDialogo.length} na janela viva
          </span>
        </div>

        {/* Linha 1: Abas de Estado (foco primário: Aberto × Fechado × Ativos) */}
        <div className="mb-2 flex flex-wrap items-center gap-1 rounded-[10px] border border-line bg-bg/70 p-1">
          {(
            [
              ['aberto', 'Abertos', nAbertoMesa, 'bg-rose-400'],
              ['reaberto', 'Reabertos', nReabertoMesa, 'bg-red-500'],
              ['em_execucao', 'Executando', nExecMesa, 'bg-violet-400'],
              ['aguardando', 'Aguardando', nAguardMesa, 'bg-amber-400'],
              ['fechado', 'Fechados', nFechadoMesa, 'bg-emerald-400'],
              ['todos', 'Todos', basePorAgenteETipo.length, 'bg-muted'],
            ] as const
          ).map(([valor, rotulo, n, corPonto]) => (
            <button
              key={valor}
              type="button"
              onClick={() => setFiltroMesa(valor)}
              className={`inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-[11px] font-semibold transition ${
                filtroMesa === valor
                  ? 'bg-accent/20 text-accent shadow-sm ring-1 ring-accent/45'
                  : 'text-muted hover:bg-panel hover:text-txt'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${corPonto}`} />
              <span>{rotulo}</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">({n})</span>
            </button>
          ))}
        </div>

        {/* Linha 2: Ferramentas compactas (Busca + Dono + Tipo + Goblin) */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <input
            type="search"
            value={buscaMesa}
            onChange={(e) => setBuscaMesa(e.target.value)}
            placeholder="Buscar #código, assunto ou texto…"
            aria-label="Buscar chamados na Mesa"
            className="min-w-[180px] flex-1 rounded-[7px] border border-line bg-bg px-2.5 py-1 text-[11.5px] text-txt outline-none placeholder:text-muted focus:border-accent"
          />
          <select
            value={agenteMesa}
            onChange={(e) => setAgenteMesa(e.target.value as typeof agenteMesa)}
            aria-label="Filtrar por dono"
            className="rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
          >
            <option value="Todos">Dono: Todos ({raizesDialogo.length})</option>
            {(['Raven', 'Mercurio', 'Marcus', 'Cão'] as const).map((nome) => {
              const st = statsAgenteMesa(nome)
              return (
                <option key={nome} value={nome}>
                  {nome} ({st.abertos} ab · {st.fechados} fc)
                </option>
              )
            })}
          </select>
          <select
            value={tipoMesa}
            onChange={(e) => setTipoMesa(e.target.value as typeof tipoMesa)}
            aria-label="Filtrar por tipo"
            className="rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
          >
            <option value="todos">Tipo: Todos ({contaTipoMesa('todos')})</option>
            <option value="projeto">Projeto novo ({contaTipoMesa('projeto')})</option>
            <option value="ajuste">Ajuste ({contaTipoMesa('ajuste')})</option>
            <option value="post">Publicação/Post ({contaTipoMesa('post')})</option>
            <option value="campanha">Campanha ({contaTipoMesa('campanha')})</option>
            <option value="sistema">Sistema ({contaTipoMesa('sistema')})</option>
            <option value="geral">Geral ({contaTipoMesa('geral')})</option>
          </select>
          <select
            value={goblinFiltro}
            onChange={(e) => setGoblinFiltro(e.target.value as typeof goblinFiltro)}
            aria-label="Filtrar por comportamento do Goblin"
            className="rounded-[7px] border border-line bg-bg px-2 py-1 text-[11px] text-txt outline-none focus:border-accent"
          >
            <option value="todos">Goblin: Todos</option>
            <option value="sino">Sino frenético</option>
            <option value="acompanhando">Acompanhando p/ destilar</option>
            <option value="visto">Visto</option>
            <option value="reaberto">Reaberto (regressão)</option>
            <option value="fechado">Fechado no livrinho</option>
          </select>
          {temFiltroAtivoMesa && (
            <button
              type="button"
              onClick={() => {
                setAgenteMesa('Todos')
                setTipoMesa('todos')
                setGoblinFiltro('todos')
                setBuscaMesa('')
              }}
              className="rounded-[7px] border border-line bg-panel2 px-2 py-1 text-[11px] font-medium text-accent hover:border-accent"
            >
              Limpar
            </button>
          )}
        </div>
        {raizesVisiveis.length === 0 ? (
          <p className="text-[12px] text-muted">
            Nenhum chamado encontrado para esta combinação de filtros (dono={agenteMesa}, estado={filtroMesa}, tipo={tipoMesa}).
          </p>
        ) : (
          <div className="flex max-h-[520px] flex-col gap-2 overflow-y-auto pr-1">
            {raizesVisiveis.slice(0, 30).map((raiz) => {
              const reps = respostasPorPai.get(raiz.id) ?? []
              const ultima = reps[reps.length - 1]
              const eventos = [
                { quando: raiz.quando, quem: raiz.de, rotulo: 'abriu' },
                ...reps.map((r) => ({
                  quando: r.quando,
                  quem: r.de,
                  rotulo: discordouTexto(`${r.assunto} ${r.mensagem}`) ? 'discordou' : 'respondeu',
                })),
                ...(raiz.resolvido && raiz.resolvido_em
                  ? [{ quando: raiz.resolvido_em, quem: raiz.resolvido_por || '—', rotulo: 'fechou' }]
                  : []),
              ].sort((a, b) => String(a.quando).localeCompare(String(b.quando)))
              const ultimoMov = eventos[eventos.length - 1]
              const ultimoPorNome = (nome: string) => {
                const candidatas = eventos.filter((e) => e.quem === nome).map((e) => String(e.quando))
                return candidatas.length ? (candidatas.sort().at(-1) ?? '') : ''
              }
              const autores = [
                ...new Set([raiz.de, raiz.para, ...reps.map((r) => r.de)].filter(Boolean)),
              ].sort((a, b) => ultimoPorNome(a).localeCompare(ultimoPorNome(b)))
              const nPasses = reps.filter(
                (r) => r.modo === 'passar' || !!(r.acao_requerida || '').trim(),
              ).length
              const ultimoPasseMesa = [...reps]
                .reverse()
                .find((r) => r.modo === 'passar' || !!(r.acao_requerida || '').trim())
              const donoMesa =
                raiz.para ||
                (/marcus/i.test(`${raiz.assunto} ${raiz.acao_requerida || ''}`) ? 'Marcus' : 'Raven')
              const vezAtual = raiz.resolvido ? null : raiz.para || ultimoPasseMesa?.para || donoMesa
              const penMesa = (() => {
                const ini = new Date(raiz.quando).getTime()
                const pausaMsM = (raiz.pausas ?? []).reduce((soma, p) => {
                  const fimP = p.ate ? new Date(p.ate).getTime() : Date.now()
                  return (
                    soma +
                    Math.max(0, Math.min(fimP, Date.now()) - Math.max(new Date(p.de).getTime(), ini))
                  )
                }, 0)
                const esperaMinM = Math.max(0, Math.floor((Date.now() - ini - pausaMsM) / 60000))
                return Math.min(25, Math.floor(esperaMinM / 30))
              })()
              const pausasRaiz = raiz.pausas ?? []
              const estaPausadoMesa =
                !raiz.resolvido && !!pausasRaiz.length && !pausasRaiz[pausasRaiz.length - 1]?.ate
              const soObservacoes = !raiz.resolvido && reps.length > 0 && !ultimoPasseMesa
              const corVezMesa =
                vezAtual === 'Marcus'
                  ? 'border-ok/40 bg-ok/15 text-ok'
                  : String(vezAtual).toLowerCase().includes('merc')
                    ? 'border-accent/40 bg-accent/15 text-accent'
                    : 'border-accent2/40 bg-accent2/15 text-accent2'
              const vistoEm = (nome: string): string | null => {
                const candidatas = [
                  raiz.visto_por?.[nome],
                  ...reps.filter((r) => r.de === nome).map((r) => r.quando),
                  raiz.de === nome ? raiz.quando : undefined,
                  nome === 'Mercurio' ? raiz.lido_em : undefined,
                ].filter(Boolean) as string[]
                return candidatas.length ? (candidatas.sort().at(-1) ?? null) : null
              }
              const vistoRavenEm = vistoEm('Raven')
              const vistoMercurioEm = vistoEm('Mercurio')
              const xpGanho = raiz.xp_ganho ?? raiz.xp_bonus ?? ultima?.xp_ganho ?? ultima?.xp_bonus ?? 0
              const fioAberto = !!fiosExpandidos[raiz.id]
              const estRaiz = estadoDe(raiz)
              const tpRaiz = tipoDe(raiz)
              const sinoEmRaiz = raiz.sino_visto_em || raiz.visto_por?.Goblin || ''
              const modoSinoRaiz = raiz.sino_modo || (sinoEmRaiz ? 'visto' : '')
              const menuAbertoRaiz = menuSinoAberto === raiz.id
              const infoGoblinRaiz =
                estRaiz === 'reaberto'
                  ? {
                      arq: 'goblin-reaberto.mp4',
                      curto: 'Reaberto',
                      corChip: 'border-red-400/70 bg-red-950/60 text-red-200',
                      titulo: 'Reaberto — regressão',
                      desc: 'Fechado voltou a aberto — o Goblin reacende a vigia neste fio.',
                      borda: 'border-red-400/75 ring-red-400/35',
                    }
                  : estRaiz === 'fechado'
                    ? {
                        arq: 'goblin-fechado.mp4',
                        curto: 'Fechado',
                        corChip: 'border-emerald-500/55 bg-emerald-950/55 text-emerald-300',
                        titulo: 'Fechado no livrinho',
                        desc: `Encerrado por ${raiz.fechado_por || raiz.resolvido_por || 'agente'} — o Goblin riscou este chamado.`,
                        borda: 'border-emerald-500/65 ring-emerald-400/30',
                      }
                    : estRaiz === 'em_execucao'
                      ? {
                          arq: 'goblin-executando.mp4',
                          curto: 'Exec',
                          corChip: 'border-violet-400/65 bg-violet-950/55 text-violet-200',
                          titulo: 'Em execução',
                          desc: `${raiz.executando_por || 'Agente'} executando há ${raiz.executando_min ?? 0} min (lease ativo).`,
                          borda: 'border-violet-400/75 ring-violet-400/40',
                        }
                      : estRaiz === 'aguardando'
                        ? {
                            arq: 'goblin-aguardando.mp4',
                            curto: 'Espera',
                            corChip: 'border-amber-400/65 bg-amber-950/55 text-amber-200',
                            titulo: 'Aguardando na soleira',
                            desc: `${raiz.aguardando_quem || 'Aguardando aval'} — o Goblin espera decisão sem cobrar à toa.`,
                            borda: 'border-amber-400/75 ring-amber-400/35',
                          }
                        : modoSinoRaiz === 'acompanhando'
                          ? {
                              arq: 'goblin-curioso-acompanhando.mp4',
                              curto: 'Destilar',
                              corChip: 'border-sky-400/70 bg-sky-950/60 text-sky-200',
                              titulo: 'Acompanhando p/ destilar',
                              desc: `Contexto enviado à fila de destilação (${formatarHora(sinoEmRaiz)}) — Goblin estudando este fio.`,
                              borda: 'border-sky-400/80 ring-sky-400/40',
                            }
                          : modoSinoRaiz === 'visto'
                            ? {
                                arq: 'goblin-visto.mp4',
                                curto: 'Visto',
                                corChip: 'border-emerald-500/50 bg-emerald-950/45 text-emerald-200',
                                titulo: 'Visto pelo Goblin',
                                desc: `Ciência registrada no pulso (${formatarHora(sinoEmRaiz)}) — clique para enviar à destilação.`,
                                borda: 'border-emerald-500/55 ring-emerald-400/25',
                              }
                            : {
                                arq: 'goblin-sino-frenetico.mp4',
                                curto: 'Sino',
                                corChip: 'border-[#c9a227]/75 bg-[#c9a227]/15 text-[#c9a227]',
                                titulo: 'Sino frenético (sem triagem)',
                                desc: 'Clique para acompanhar p/ destilar (gera contexto sem PII) ou marcar só visto.',
                                borda: 'border-[#c9a227]/85 ring-[#c9a227]/45',
                              }
              const rotTpRaiz: Record<string, string> = {
                projeto: 'Projeto novo',
                ajuste: 'Ajuste',
                post: 'Post',
                campanha: 'Campanha',
                sistema: 'Sistema',
                geral: 'Geral',
              }
              const temProvaFecho =
                Boolean(raiz.estrela_fecho) ||
                (estRaiz === 'fechado' && (reps.length > 0 || xpGanho > 0))
              const feedbackEstrela =
                estRaiz === 'reaberto'
                  ? {
                      texto: '! Regressão',
                      classe: 'border-red-400/60 bg-red-950/60 text-red-200',
                      dica: 'Reaberto: regressão repetida decai estrela e vira lacuna nomeada do Goblin.',
                    }
                  : estRaiz === 'fechado'
                    ? temProvaFecho
                      ? {
                          texto: '★ Fecho',
                          classe: 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300',
                          dica: raiz.estrela_prova
                            ? `Estrela de Fecho provado para o Goblin: ${raiz.estrela_prova}`
                            : 'Chamado fechado com prova na trilha do Goblin.',
                        }
                      : {
                          texto: '☆ 0★ s/ prova',
                          classe: 'border-line bg-panel text-muted',
                          dica: 'Fechado sem prova registrada — 0 estrela (anti-teatro).',
                        }
                    : {
                        texto: '☆ +★ Fecho',
                        classe: 'border-[#c9a227]/45 bg-[#c9a227]/10 text-[#c9a227]',
                        dica: 'Completar este chamado com prova concede 1 estrela de Fecho ao Goblin (+ Vigia no sino).',
                      }
              const flashTipo = flashCard?.id === raiz.id ? flashCard.tipo : null
              const classeFlash =
                flashTipo === 'estrela'
                  ? 'border-emerald-400/90 ring-2 ring-emerald-400/50 bg-emerald-950/25 shadow-[0_0_24px_rgba(52,211,153,0.35)]'
                  : flashTipo === 'reaberto'
                    ? 'border-red-400/90 ring-2 ring-red-400/45 bg-red-950/20'
                    : flashTipo === 'simples'
                      ? 'border-accent/70 ring-1 ring-accent/40'
                      : 'border-line bg-panel2/50'
              return (
                <div key={raiz.id} className={`rounded-[10px] border p-2.5 transition-all duration-300 ${classeFlash}`}>
                  <div className="flex items-start gap-3">
                    {/* Coluna esquerda estilo Reddit: Rail dedicado do Goblin (avatar 80px nítido + estado + estrela) */}
                    <div className="group/goblin relative flex w-[96px] shrink-0 flex-col items-center border-r border-line/60 pr-2.5">
                      <button
                        type="button"
                        disabled={marcarSinoGoblin.isPending}
                        onClick={(e) => {
                          e.stopPropagation()
                          setMenuSinoAberto(menuAbertoRaiz ? null : raiz.id)
                        }}
                        aria-label={`${infoGoblinRaiz.titulo}: ${infoGoblinRaiz.desc}`}
                        className={`inline-flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border bg-[#0c0d13] ring-1 transition hover:scale-105 ${infoGoblinRaiz.borda} disabled:opacity-50`}
                      >
                        <video
                          key={infoGoblinRaiz.arq}
                          src={`${import.meta.env.BASE_URL}avatars/${infoGoblinRaiz.arq}`}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <span
                        className={`mt-1.5 inline-flex max-w-full items-center justify-center truncate rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${infoGoblinRaiz.corChip}`}
                      >
                        {infoGoblinRaiz.curto}
                      </span>
                      <span
                        title={feedbackEstrela.dica}
                        className={`mt-1 inline-flex max-w-full items-center justify-center truncate rounded-full border px-1.5 py-0.5 text-[9px] font-semibold leading-none ${feedbackEstrela.classe}`}
                      >
                        {feedbackEstrela.texto}
                      </span>
                      {menuAbertoRaiz ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-0 top-full z-40 mt-1.5 w-56 rounded-[8px] border border-[#c9a227]/70 bg-[#0c0d13]/98 p-2 shadow-2xl backdrop-blur"
                        >
                          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#c9a227]">
                            Ciclo do Goblin {raiz.codigo_curto || ''}
                          </div>
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              disabled={marcarSinoGoblin.isPending}
                              onClick={() =>
                                marcarSinoGoblin.mutate({ id: raiz.id, modo: 'acompanhando' })
                              }
                              className="rounded border border-sky-400/50 bg-sky-950/50 px-2 py-1 text-left text-[10.5px] font-semibold text-sky-200 hover:bg-sky-900/60"
                            >
                              Acompanhar p/ destilar
                              <span className="block text-[9.5px] font-normal text-sky-200/75">
                                Envia contexto sem PII à fila do Goblin
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={marcarSinoGoblin.isPending}
                              onClick={() => marcarSinoGoblin.mutate({ id: raiz.id, modo: 'visto' })}
                              className="rounded border border-emerald-500/40 bg-emerald-950/40 px-2 py-1 text-left text-[10.5px] font-semibold text-emerald-200 hover:bg-emerald-900/50"
                            >
                              Marcar só visto
                              <span className="block text-[9.5px] font-normal text-emerald-200/75">
                                Ciência no pulso sem gerar lacuna
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pointer-events-none absolute left-0 top-full z-30 mt-1.5 w-56 rounded-[8px] border border-[#c9a227]/60 bg-[#0c0d13]/95 px-2.5 py-1.5 text-left opacity-0 shadow-xl backdrop-blur transition-opacity duration-150 group-hover/goblin:opacity-100">
                          <div className="text-[10.5px] font-bold text-[#c9a227]">{infoGoblinRaiz.titulo}</div>
                          <div className="mt-0.5 text-[10px] leading-snug text-txt/90">{infoGoblinRaiz.desc}</div>
                        </div>
                      )}
                    </div>

                    {/* Coluna direita: Informações do chamado */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="flex shrink-0 items-center">
                          {autores.map((nome, idx) => (
                            <span key={nome} className={idx > 0 ? '-ml-2 relative z-10' : ''} title={nome}>
                              <AvatarAgente nome={nome} pequeno />
                            </span>
                          ))}
                        </span>
                        {raiz.codigo_curto && (
                          <span className="rounded bg-panel px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-accent">
                            {raiz.codigo_curto}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold ${
                            estRaiz === 'reaberto'
                              ? 'border-red-400/70 bg-red-950/50 text-red-200'
                              : estRaiz === 'fechado'
                                ? 'border-emerald-500/45 bg-emerald-950/45 text-emerald-300'
                                : estRaiz === 'em_execucao'
                                  ? 'border-violet-400/60 bg-violet-950/45 text-violet-200'
                                  : estRaiz === 'aguardando'
                                    ? 'border-amber-400/55 bg-amber-950/45 text-amber-200'
                                    : 'border-rose-400/45 bg-rose-950/35 text-rose-200'
                          }`}
                        >
                          {estRaiz === 'reaberto' ? (
                            <>
                              <RotateCcw size={11} className="shrink-0" />
                              Reaberto (regressão)
                            </>
                          ) : estRaiz === 'fechado' ? (
                            <>
                              <CheckCircle2 size={11} className="shrink-0" />
                              {`Fechado por ${raiz.fechado_por || raiz.resolvido_por || '—'}${raiz.resolvido_em ? ` · ${formatarHora(raiz.resolvido_em)}` : ''}`}
                            </>
                          ) : estRaiz === 'em_execucao' ? (
                            <>
                              <Loader2 size={11} className="shrink-0 animate-spin" />
                              {`${raiz.executando_por || 'Agente'} executando${raiz.executando_min != null ? ` há ${raiz.executando_min} min` : ''}`}
                            </>
                          ) : estRaiz === 'aguardando' ? (
                            <>
                              <Clock size={11} className="shrink-0" />
                              {raiz.aguardando_quem || 'aguardando'}
                            </>
                          ) : (
                            <>
                              <CircleDot size={11} className="shrink-0" />
                              {soObservacoes ? 'Aberto (com notas)' : 'Aberto'}
                            </>
                          )}
                        </span>
                        <span className="rounded bg-panel px-1.5 py-0.5 text-[9.5px] font-semibold text-muted">
                          {rotTpRaiz[tpRaiz] || tpRaiz}
                        </span>
                        {donoDe(raiz) === 'Cão' && (
                          <span className="rounded-full border border-accent/50 bg-accent/15 px-1.5 py-0.5 text-[9.5px] font-bold text-accent">
                            Cão
                          </span>
                        )}
                        {raiz.responsavel && (
                          <span className="rounded border border-line bg-panel px-1.5 py-0.5 text-[9.5px] font-semibold text-muted">
                            Resp: <b className="text-txt">{raiz.responsavel}</b>
                          </span>
                        )}
                        {raiz.prioridade && (
                          <span className="rounded bg-panel px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-muted">
                            {raiz.prioridade}
                          </span>
                        )}
                        {estaPausadoMesa ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/55 bg-sky-950/45 px-1.5 py-0.5 text-[9.5px] font-semibold text-sky-300">
                            ⏸ Pausado
                          </span>
                        ) : (
                          vezAtual && (
                            <span
                              className={`rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold ${corVezMesa}`}
                            >
                              Vez: {vezAtual}
                            </span>
                          )
                        )}
                      </div>
                      <div className="mt-1 text-[12.5px] font-semibold leading-snug text-txt">
                        {raiz.assunto}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-muted">
                        <b className="text-txt/90">{donoDe(raiz)}</b> → {paraDe(raiz)} · aberto em {formatarHora(raiz.quando)}
                        {raiz.palacio_id ? (
                          <span className="ml-1.5 rounded bg-accent/15 px-1 py-0.5 font-mono text-[9.5px] font-bold text-accent">
                            #{raiz.palacio_id}
                          </span>
                        ) : null}
                        {raiz.prazo_em ? ` · prazo ${formatarHora(raiz.prazo_em)}` : ''} · último movimento:{' '}
                        <b className="text-txt">{ultimoMov.quem === raiz.de ? donoDe(raiz) : ultimoMov.quem}</b>{' '}
                        {ultimoMov.rotulo} · {formatarHora(ultimoMov.quando)}
                        {!estaPausadoMesa && penMesa >= 25 ? ' · teto — concluir ou passar' : ''}
                        {reps.length > 0 ? ` · ${reps.length} resposta(s)` : ''}
                        {nPasses > 0 ? ` · ${nPasses} passe(s)` : ''} · Visto: Raven{' '}
                        {vistoRavenEm ? `${formatarHora(vistoRavenEm)} ✓` : '—'} · Mercúrio{' '}
                        {vistoMercurioEm ? `${formatarHora(vistoMercurioEm)} ✓` : '—'}
                      </div>
                      {raiz.mensagem && (
                        <p className="mt-1.5 line-clamp-2 whitespace-pre-wrap text-[11.5px] leading-snug text-txt/90">
                          {raiz.mensagem}
                        </p>
                      )}
                      {raiz.acao_requerida && !raiz.resolvido && (
                        <div className="mt-1 text-[10.5px] font-medium text-accent">
                          Próximo passo: <span className="text-txt/90">{raiz.acao_requerida}</span>
                        </div>
                      )}
                      <div
                        className={`mt-1.5 text-[11px] ${
                          ultima
                            ? 'rounded-r border-l-2 border-accent/55 bg-panel/60 py-1 pl-2 pr-2 text-txt/85'
                            : 'text-muted'
                        }`}
                      >
                        {ultima ? (
                          <div className="line-clamp-2">
                            <b className="text-txt">{donoDe(ultima)}</b>{' '}
                            <span className="text-[10px] text-muted">
                              ({discordouTexto(`${ultima.assunto} ${ultima.mensagem}`) ? 'discordou' : 'respondeu'} ·{' '}
                              {formatarHora(ultima.quando)}):
                            </span>{' '}
                            {ultima.mensagem}
                          </div>
                        ) : raiz.resolvido ? (
                          'Fechado sem respostas.'
                        ) : (
                          `Sem resposta ainda${vezAtual ? ` — vez de ${vezAtual}` : ''}`
                        )}
                      </div>
                      {fioAberto &&
                        reps.map((r) => (
                          <div key={r.id} className="mt-1.5 flex items-start gap-1.5 text-[11px] text-muted">
                            <span className="shrink-0 pt-0.5">
                              <AvatarAgente nome={r.de} pequeno />
                            </span>
                            <span className="min-w-0 flex-1 whitespace-pre-wrap">
                              <span className="inline-flex flex-wrap items-center gap-1.5">
                                <b className="text-txt">{r.de}</b>
                                <span>
                                  {discordouTexto(`${r.assunto} ${r.mensagem}`) ? 'discordou' : 'respondeu'} ·{' '}
                                  {formatarHora(r.quando)}
                                </span>
                                <span
                                  className={`rounded-full border px-1.5 py-0 text-[9px] font-semibold ${
                                    r.resolvido
                                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                                      : 'border-amber-400/45 bg-amber-950/35 text-amber-200'
                                  }`}
                                >
                                  {r.resolvido
                                    ? `✓ Resolvido${r.resolvido_em ? ` ${formatarHora(r.resolvido_em)}` : ''}`
                                    : `● Aberto${r.prioridade && r.prioridade !== 'normal' ? ` · ${r.prioridade}` : ''}`}
                                </span>
                              </span>
                              <span className="block">{r.mensagem}</span>
                            </span>
                          </div>
                        ))}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        {reps.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setFiosExpandidos((e) => ({ ...e, [raiz.id]: !e[raiz.id] }))
                            }
                            className="rounded-[6px] border border-line bg-panel px-2 py-0.5 text-accent hover:border-accent"
                          >
                            {fioAberto ? 'Recolher fio' : `Ver fio (${reps.length})`}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDraftResp('')
                            setAcaoCard(
                              acaoCard?.id === raiz.id && acaoCard.modo === 'responder'
                                ? null
                                : { id: raiz.id, modo: 'responder' },
                            )
                          }}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel px-2 py-0.5 text-muted hover:border-accent hover:text-txt"
                        >
                          <MessageSquare size={11} />
                          Responder
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (acaoCard?.id === raiz.id && acaoCard.modo === 'editar') {
                              setAcaoCard(null)
                              return
                            }
                            setDraftEditAssunto(raiz.assunto || '')
                            setDraftEditAcao(raiz.acao_requerida || '')
                            setDraftEditPara(raiz.para || 'Raven')
                            setDraftEditPrio(raiz.prioridade || 'normal')
                            setAcaoCard({ id: raiz.id, modo: 'editar' })
                          }}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-panel px-2 py-0.5 text-muted hover:border-accent hover:text-txt"
                        >
                          <Pencil size={11} />
                          Editar
                        </button>
                        {!raiz.resolvido ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDraftProvaFecho('')
                              setAcaoCard(
                                acaoCard?.id === raiz.id && acaoCard.modo === 'concluir'
                                  ? null
                                  : { id: raiz.id, modo: 'concluir' },
                              )
                            }}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-emerald-500/45 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <CheckCircle2 size={11} />
                            Concluir
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={fecharOuReabrirFio.isPending}
                            onClick={() =>
                              fecharOuReabrirFio.mutate({ id: raiz.id, resolvido: false })
                            }
                            className="inline-flex items-center gap-1 rounded-[6px] border border-amber-400/45 bg-amber-500/10 px-2 py-0.5 text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                          >
                            <RotateCcw size={11} />
                            Reabrir
                          </button>
                        )}
                      </div>

                      {acaoCard?.id === raiz.id && acaoCard.modo === 'responder' && (
                        <div className="mt-2 flex flex-col gap-1.5 rounded-[8px] border border-accent/40 bg-panel p-2">
                          <textarea
                            rows={2}
                            value={draftResp}
                            onChange={(e) => setDraftResp(e.target.value)}
                            placeholder="Escreva a resposta / decisão do Marcus neste fio…"
                            className="rounded-[6px] border border-line bg-bg px-2 py-1 text-[11.5px] text-txt outline-none focus:border-accent"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setAcaoCard(null)}
                              className="rounded-[6px] border border-line px-2 py-0.5 text-[10.5px] text-muted"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={!draftResp.trim() || responderFio.isPending}
                              onClick={() =>
                                responderFio.mutate({ id: raiz.id, mensagem: draftResp.trim() })
                              }
                              className="inline-flex items-center gap-1 rounded-[6px] bg-accent px-2.5 py-0.5 text-[10.5px] font-semibold text-black disabled:opacity-40"
                            >
                              <Send size={10} />
                              Enviar resposta
                            </button>
                          </div>
                        </div>
                      )}

                      {acaoCard?.id === raiz.id && acaoCard.modo === 'editar' && (
                        <div className="mt-2 flex flex-col gap-1.5 rounded-[8px] border border-accent/40 bg-panel p-2 text-[11px]">
                          <input
                            type="text"
                            value={draftEditAssunto}
                            onChange={(e) => setDraftEditAssunto(e.target.value)}
                            placeholder="Assunto do chamado"
                            className="rounded-[6px] border border-line bg-bg px-2 py-1 text-txt outline-none focus:border-accent"
                          />
                          <input
                            type="text"
                            value={draftEditAcao}
                            onChange={(e) => setDraftEditAcao(e.target.value)}
                            placeholder="Próximo passo (acao_requerida)"
                            className="rounded-[6px] border border-line bg-bg px-2 py-1 text-txt outline-none focus:border-accent"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              value={draftEditPara}
                              onChange={(e) => setDraftEditPara(e.target.value)}
                              className="rounded-[6px] border border-line bg-bg px-2 py-1 text-txt"
                            >
                              <option value="Raven">Para: Raven</option>
                              <option value="Mercurio">Para: Mercúrio</option>
                              <option value="Marcus">Para: Marcus</option>
                            </select>
                            <select
                              value={draftEditPrio}
                              onChange={(e) => setDraftEditPrio(e.target.value)}
                              className="rounded-[6px] border border-line bg-bg px-2 py-1 text-txt"
                            >
                              <option value="urgente">Prioridade: Urgente</option>
                              <option value="alta">Prioridade: Alta</option>
                              <option value="normal">Prioridade: Normal</option>
                              <option value="baixa">Prioridade: Baixa</option>
                            </select>
                            <div className="ml-auto flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => setAcaoCard(null)}
                                className="rounded-[6px] border border-line px-2 py-0.5 text-muted"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={!draftEditAssunto.trim() || editarFio.isPending}
                                onClick={() =>
                                  editarFio.mutate({
                                    id: raiz.id,
                                    assunto: draftEditAssunto.trim(),
                                    acao_requerida: draftEditAcao.trim(),
                                    para: draftEditPara,
                                    prioridade: draftEditPrio,
                                  })
                                }
                                className="rounded-[6px] bg-accent px-2.5 py-0.5 font-semibold text-black disabled:opacity-40"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {acaoCard?.id === raiz.id && acaoCard.modo === 'concluir' && (
                        <div className="mt-2 flex flex-col gap-1.5 rounded-[8px] border border-emerald-500/45 bg-emerald-950/20 p-2 text-[11px]">
                          <input
                            type="text"
                            value={draftProvaFecho}
                            onChange={(e) => setDraftProvaFecho(e.target.value)}
                            placeholder="Prova do fecho (commit, teste ou decisão ≥12 chars para ★ Fecho do Goblin)"
                            className="rounded-[6px] border border-line bg-bg px-2 py-1 text-txt outline-none focus:border-emerald-400"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-[10px] text-muted">
                              {draftProvaFecho.trim().length >= 12 || reps.length > 0
                                ? '★ Com prova: concede estrela de Fecho ao Goblin.'
                                : 'Sem prova: fecha com 0★ (anti-teatro).'}
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => setAcaoCard(null)}
                                className="rounded-[6px] border border-line px-2 py-0.5 text-muted"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={fecharOuReabrirFio.isPending}
                                onClick={() =>
                                  fecharOuReabrirFio.mutate({
                                    id: raiz.id,
                                    resolvido: true,
                                    nota: draftProvaFecho.trim(),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-[6px] bg-emerald-400 px-2.5 py-0.5 font-semibold text-black hover:bg-emerald-300 disabled:opacity-40"
                              >
                                <CheckCircle2 size={11} />
                                Confirmar fecho
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div
                      className="flex w-[68px] shrink-0 flex-col items-end gap-0.5 pt-0.5 text-right"
                      title={
                        raiz.resolvido
                          ? `Fechado por ${raiz.resolvido_por || '—'} · pontos registados: ${xpGanho} XP`
                          : 'Pontos registados ao fechar (xp_ganho)'
                      }
                    >
                      <span
                        className={`flex items-center gap-1 text-[11.5px] font-semibold tabular-nums ${
                          xpGanho > 0 ? 'text-accent' : 'text-muted/70'
                        }`}
                      >
                        <Trophy size={13} /> {xpGanho > 0 ? `+${xpGanho}` : '—'}
                      </span>
                      <span className="text-[9px] uppercase tracking-wide text-muted">
                        {raiz.resolvido ? 'fechado' : 'em aberto'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Consultas só do Mercúrio — bloco único com toggle (logs completos em Sistema → Debug Mercúrio) */}
      <section className="rounded-[12px] border border-line bg-panel p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold text-txt">Consultas do Mercúrio</h2>
            <p className="text-[11px] text-muted">
              Telemetria, patente/SLA, meta, atividades e biblioteca. Logs completos: Sistema → Debug Mercúrio.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMostrarConsultasMercurio((v) => !v)}
            aria-expanded={mostrarConsultasMercurio}
            className="inline-flex items-center gap-1 rounded-[7px] border border-line bg-panel px-2.5 py-1 text-[11px] text-muted hover:text-txt"
          >
            {mostrarConsultasMercurio ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {mostrarConsultasMercurio ? 'Ocultar consultas' : 'Mostrar consultas'}
          </button>
        </div>
        {mostrarConsultasMercurio && (
          <div className="mt-3 flex flex-col gap-3">

      {/* Identidade, Patente & SLA do Mercúrio */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-[10px] border border-accent/40 bg-panel p-3 text-[11.5px]">
          <div className="text-muted">Patente &amp; XP</div>
          <div className="font-semibold text-accent">
            {m ? `Nv.${m.nivel} ${m.titulo} · ${m.xp}/${m.proximo_xp} XP` : '—'}
          </div>
        </div>
        <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
          <div className="text-muted">Combo &amp; SLA</div>
          <div className="font-mono font-semibold text-txt">
            {m ? `${m.combo ?? 1}x · ${m.sla?.no_prazo ?? 0} ok / ${m.sla?.estouradas ?? 0} atraso` : '—'}
          </div>
        </div>
        <div className="rounded-[10px] border border-line bg-panel p-3 text-[11.5px]">
          <div className="text-muted">Concluídas &amp; Abertas</div>
          <div className="font-mono font-semibold text-txt">
            {m ? `${m.concluidas}✓ concluídas · ${m.abertas} abertas` : '—'}
          </div>
        </div>
      </div>

      {/* Telemetria do Agente & Ponte */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-[10px] border border-line bg-panel p-3">
          <div className="text-[11px] text-muted">Túnel Tailscale Funnel</div>
          <div className="mt-0.5 text-[13px] font-semibold text-accent">
            {dados?.ok ? 'ONLINE (/muse)' : 'VERIFICANDO'}
          </div>
          <div className="truncar mt-0.5 text-[10px] text-muted">{dados?.funnel_url ?? '--'}</div>
        </div>

        <div className="rounded-[10px] border border-line bg-panel p-3">
          <div className="text-[11px] text-muted">Google Drive (I:\)</div>
          <div className={`mt-0.5 text-[13px] font-semibold ${dados?.drive_conectado ? 'text-txt' : 'text-warn'}`}>
            {dados?.drive_conectado ? 'SINCRONIZADO' : 'DESMONTADO'}
          </div>
          <div className="mt-0.5 text-[10px] text-muted">00 - Ponte\QUADRO_VIVO</div>
        </div>

        <div className="rounded-[10px] border border-line bg-panel p-3">
          <div className="text-[11px] text-muted">Chamados pendentes</div>
          <div
            className={`mt-0.5 text-[17px] font-semibold tabular-nums ${
              (dados?.pendentes_mercurio ?? 0) > 0 ? 'text-warn' : 'text-txt'
            }`}
          >
            {dados?.pendentes_mercurio ?? 0}
          </div>
          <div className="text-[10px] text-muted">aguardando leitura do Muse</div>
        </div>

        <div className="rounded-[10px] border border-line bg-panel p-3">
          <div className="text-[11px] text-muted">Respostas do Mercúrio</div>
          <div className="mt-0.5 text-[17px] font-semibold tabular-nums text-txt">
            {dados?.respostas_mercurio ?? 0}
          </div>
          <div
            className="truncar text-[10px] text-muted"
            title={dados?.ultimo_contato_externo ? `IP: ${dados.ultimo_contato_externo.ip}` : undefined}
          >
            {dados?.ultimo_contato_externo
              ? `último acesso: ${formatarHora(dados.ultimo_contato_externo.quando)}`
              : 'aguardando 1º POST'}
          </div>
        </div>
      </section>

      {/* Alerta de lote offline pendente no Drive */}
      {dados?.leads_drive_pendentes && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-accent/40 bg-panel p-3">
          <div className="text-[12px]">
            <b className="text-accent">Lote detectado no Drive:</b>{' '}
            <code>03 - Atendimento\leads_entrada.json</code> pronto para ingestão com deduplicação.
          </div>
          <button
            type="button"
            disabled={ingerirDrive.isPending}
            onClick={() => ingerirDrive.mutate()}
            className="flex items-center gap-1.5 rounded-[7px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-black"
          >
            <FolderSync size={14} />
            Ingerir para o Atendimento
          </button>
        </div>
      )}

      {/* Meta do Turno (Mercúrio) */}
      {metaM && (
        <div className="rounded-[10px] border border-accent/35 bg-panel p-3 text-[12px]">
          <div className="font-semibold text-accent">Meta do Turno (Mercúrio)</div>
          <div className="mt-1 text-txt">{metaM.diretriz}</div>
        </div>
      )}
          </div>
        )}
      </section>

      {/* Cota de DMs do Instagram — acompanhamento dos três na Mesa */}
      {(() => {
        const pauta = dados?.pauta_agenda
        const enviadas = pauta?.dms_enviadas_hoje ?? []
        const pendentesDm = pauta?.dms_pendentes_lista ?? []
        const teto = pauta?.teto_dms ?? 25
        const hojeN = pauta?.dms_hoje ?? enviadas.length
        const corCota =
          hojeN >= teto ? 'text-err' : hojeN >= Math.ceil(teto * 0.8) ? 'text-warn' : 'text-txt'
        const renderItemDm = (it: { id: number; cliente_id: number; nome?: string; instagram?: string; quando: string; texto?: string }) => (
          <div key={it.id} className="flex items-baseline justify-between gap-2 py-1.5">
            <div className="min-w-0">
              <span className="font-medium text-txt">{it.nome || `ficha #${it.cliente_id}`}</span>
              {it.instagram && <span className="ml-1 text-[10.5px] text-muted">@{it.instagram}</span>}
              {it.texto && (
                <span className="block truncate text-[10.5px] text-muted" title={it.texto}>
                  {it.texto}
                </span>
              )}
            </div>
            <span className="shrink-0 font-mono text-[10.5px] text-muted">{formatarHora(it.quando)}</span>
          </div>
        )
        return (
          <section className="rounded-[12px] border border-line bg-panel p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[13px] font-semibold text-txt">Cota de DMs — enviadas hoje &amp; pendentes</h2>
              <span className={`text-[12px] font-semibold tabular-nums ${corCota}`}>
                DMs hoje: {hojeN}/{teto}
                <span className="ml-2 font-medium text-muted">pendentes: {pauta?.dms_pendentes ?? pendentesDm.length}</span>
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[9px] border border-line bg-panel2/50 p-2.5">
                <div className="mb-1 text-[11px] font-semibold text-accent">Enviadas hoje ({enviadas.length})</div>
                {enviadas.length === 0 ? (
                  <p className="py-1 text-[11.5px] text-muted">Nenhum envio registado hoje via Atendimento.</p>
                ) : (
                  <div className="max-h-[220px] divide-y divide-line/60 overflow-y-auto text-[11.5px]">
                    {enviadas.map(renderItemDm)}
                  </div>
                )}
              </div>
              <div className="rounded-[9px] border border-warn/40 bg-warn/5 p-2.5">
                <div className="mb-1 text-[11px] font-semibold text-warn">Pendentes (cota) ({pendentesDm.length})</div>
                {pendentesDm.length === 0 ? (
                  <p className="py-1 text-[11.5px] text-muted">Nenhuma DM pendente na fila.</p>
                ) : (
                  <div className="max-h-[220px] divide-y divide-warn/20 overflow-y-auto text-[11.5px]">
                    {pendentesDm.map(renderItemDm)}
                  </div>
                )}
              </div>
            </div>
            <p className="mt-2 text-[10.5px] text-muted">
              Acima do teto, o envio vira pendente para a manhã seguinte e aparece aqui e na fila do Hoje.
            </p>
          </section>
        )
      })()}

      {/* Atividades do Mercúrio Hoje — dentro das Consultas do Mercúrio */}
      {mostrarConsultasMercurio && (
      <section className="rounded-[12px] border border-line bg-panel p-3.5">
        <h2 className="mb-2 text-[13px] font-semibold text-txt">
          Atividades do Mercúrio Hoje ({ativM.length})
        </h2>
        {ativM.length === 0 ? (
          <p className="text-[12px] text-muted">Nenhuma atividade registrada hoje.</p>
        ) : (
          <div className="flex flex-col divide-y divide-line/60 text-[11.5px]">
            {ativM.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 py-1.5">
                <span className="truncate text-txt">{a.titulo}</span>
                <span className="shrink-0 font-mono text-[10.5px] text-muted">{a.horario || a.estado}</span>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Biblioteca, Repertório & Documentos do Mercúrio — dentro das Consultas do Mercúrio */}
      {mostrarConsultasMercurio && (() => {
        const docs = dados?.entregas?.entregas ?? []
        const termo = buscaDoc.trim().toLowerCase()
        const filtrados = termo
          ? docs.filter(
              (d) =>
                d.nome.toLowerCase().includes(termo) ||
                d.extensao.toLowerCase().includes(termo),
            )
          : docs
        const POR_PAG_DOCS = 8
        const totalPagDocs = Math.max(1, Math.ceil(filtrados.length / POR_PAG_DOCS))
        const pagDocAtual = Math.min(paginaDocs, totalPagDocs - 1)
        const docsPagina = filtrados.slice(
          pagDocAtual * POR_PAG_DOCS,
          (pagDocAtual + 1) * POR_PAG_DOCS,
        )

        return (
          <section className="rounded-[12px] border border-line bg-panel p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen size={15} className="text-accent" />
                <h2 className="text-[13px] font-semibold text-txt">
                  Biblioteca, Repertório &amp; Documentos do Mercúrio ({filtrados.length})
                </h2>
              </div>
              <input
                type="search"
                value={buscaDoc}
                onChange={(e) => {
                  setBuscaDoc(e.target.value)
                  setPaginaDocs(0)
                }}
                placeholder="Filtrar documento ou extensão..."
                className="w-full rounded-[7px] border border-line bg-bg px-2.5 py-1 text-[11.5px] text-txt outline-none focus:border-accent sm:w-56"
              />
            </div>

            {dados?.mesa && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-accent/25 bg-panel2/60 px-3 py-2 text-[11px]">
                <span className="flex items-center gap-1.5 font-medium text-accent">
                  <FileText size={13} />
                  MESA_DO_DEBATE.md (Salão de Síntese)
                </span>
                <span className="text-muted">
                  {dados.mesa.drive_sincronizado ? 'Drive sincronizado' : dados.mesa.origem || 'Ponte'}
                  {dados.mesa.atualizado_em ? ` · ${formatarHora(dados.mesa.atualizado_em)}` : ''}
                </span>
              </div>
            )}

            {docsPagina.length === 0 ? (
              <p className="text-[12px] text-muted">
                {termo
                  ? 'Nenhum documento encontrado para este filtro.'
                  : 'Nenhum documento listado no manifesto do Mercúrio.'}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-line/60 text-[11.5px]">
                {docsPagina.map((doc) => (
                  <div key={doc.nome} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="shrink-0 rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-accent">
                        {doc.extensao.replace(/^\./, '') || 'doc'}
                      </span>
                      <span className="truncar font-medium text-txt" title={doc.nome}>
                        {doc.nome}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-[10.5px] text-muted tabular-nums">
                      <span>{formatarTamanho(doc.tamanho_bytes)}</span>
                      <span>{formatarHora(doc.atualizado_em)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {totalPagDocs > 1 && (
              <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2 text-[11px] text-muted">
                <button
                  type="button"
                  disabled={pagDocAtual === 0}
                  onClick={() => setPaginaDocs((p) => Math.max(0, p - 1))}
                  className="rounded border border-line bg-panel2 px-2 py-0.5 hover:border-accent hover:text-txt disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="tabular-nums">
                  Página {pagDocAtual + 1} de {totalPagDocs} ({filtrados.length} documentos)
                </span>
                <button
                  type="button"
                  disabled={pagDocAtual >= totalPagDocs - 1}
                  onClick={() => setPaginaDocs((p) => Math.min(totalPagDocs - 1, p + 1))}
                  className="rounded border border-line bg-panel2 px-2 py-0.5 hover:border-accent hover:text-txt disabled:opacity-40"
                >
                  Próxima
                </button>
              </div>
            )}
          </section>
        )
      })()}

      {/* Últimos Commits — Quem Subiu o Quê */}
      {dados?.commits_recentes && (
        <section className="rounded-[12px] border border-line bg-panel p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCommitHorizontal size={15} className="text-accent2" />
              <h2 className="text-[13px] font-semibold text-txt">
                Últimos Commits · Quem Subiu o Quê ({dados.commits_recentes.itens.length})
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <span className="rounded-full border border-line bg-bg px-2 py-0.5 font-mono text-muted">
                branch: {dados.commits_recentes.branch}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 font-mono ${
                  dados.commits_recentes.remote_configurado
                    ? 'border-ok/40 bg-ok/10 text-ok'
                    : 'border-warn/40 bg-warn/10 text-warn'
                }`}
              >
                {dados.commits_recentes.remote_configurado
                  ? 'remote configurado'
                  : 'só local (sem remote neste clone)'}
              </span>
            </div>
          </div>
          {dados.commits_recentes.itens.length === 0 ? (
            <p className="text-[12px] text-muted">Nenhum commit recente encontrado.</p>
          ) : (
            <div className="flex flex-col divide-y divide-line/60 text-[11.5px]">
              {dados.commits_recentes.itens.map((c) => {
                const ehMerc = c.autor.toLowerCase().includes('merc')
                const ehRaven = c.autor.toLowerCase().includes('raven')
                const corAutor = ehMerc
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : ehRaven
                    ? 'border-accent2/40 bg-accent2/15 text-accent2'
                    : 'border-ok/40 bg-ok/15 text-ok'
                return (
                  <div key={c.hash} className="flex flex-col gap-1 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                        <span className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-[10.5px] text-txt">
                          {c.hash}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${corAutor}`}>
                          {c.autor}
                        </span>
                        <span className="truncate font-medium text-txt" title={c.assunto}>
                          {c.assunto}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10.5px] text-muted">
                        {formatarHora(c.quando)}
                      </span>
                    </div>
                    {c.arquivos.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-[10px] text-muted">
                        {c.arquivos.map((arq) => (
                          <span key={arq} className="rounded bg-panel2 px-1.5 py-0.5 font-mono">
                            {arq}
                          </span>
                        ))}
                        {c.total_arquivos > c.arquivos.length && (
                          <span>+{c.total_arquivos - c.arquivos.length} arquivo(s)</span>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      <MapaRegrasCard />
    </div>
  )
}
