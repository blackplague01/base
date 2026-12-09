import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Feather,
  FolderSync,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { navegar, useRota } from '../../shell/useRota'
import {
  CATEGORIAS_VITRINE,
  ChamadoFeedCard,
  ChamadoTecnicoCard,
} from './ChamadoCards'
import { MesaDebateCard } from './MesaDebateCard'
import { ModalFotoChamado } from './ModalFotoChamado'
import {
  pedirPonte,
  useEditarChamado,
  usePainelMercurio,
  useResolverChamado,
  type CategoriaChamado,
  type MensagemPonte,
  type PrioridadeChamado,
} from './ponteMercurio'
import { MesaIdeiasPublicacoesCard } from '../hoje/PublicacoesAtividadesHoje'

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

export function Mercurio({ aoAtualizarClientes }: { aoAtualizarClientes?: () => void }) {
  const qc = useQueryClient()
  const painel = usePainelMercurio()
  const [escopoChamado, setEscopoChamado] = useState<'todos' | 'vitrine' | 'tecnico'>('todos')
  const [filtroChamado, setFiltroChamado] = useState<'todos' | 'urgentes' | 'abertos' | 'resolvidos'>('todos')
  const [filtroCategoria, setFiltroCategoria] = useState<string>('todas')
  const [filtroAutor, setFiltroAutor] = useState<'todos' | 'Raven' | 'Mercurio'>('todos')
  const [buscaChamado, setBuscaChamado] = useState('')
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editAssunto, setEditAssunto] = useState('')
  const [editMensagem, setEditMensagem] = useState('')
  const [editPrioridade, setEditPrioridade] = useState<PrioridadeChamado>('normal')
  const [editCategoria, setEditCategoria] = useState<CategoriaChamado>('geral')
  const [editAcao, setEditAcao] = useState('')
  const [feedback, setFeedback] = useState('')
  const [textoMesa, setTextoMesa] = useState('')
  const [mesaEditada, setMesaEditada] = useState(false)
  const [feedbackMesa, setFeedbackMesa] = useState('')
  const [rascunhoPromptMesa, setRascunhoPromptMesa] = useState('')
  const [paginaChamados, setPaginaChamados] = useState(0)
  const [paginaAuditoria, setPaginaAuditoria] = useState(0)
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({})
  const [fotoModal, setFotoModal] = useState<{ id: string; foto?: string } | null>(null)
  const [editFoto, setEditFoto] = useState('')

  useEffect(() => {
    const remoto = painel.data?.mesa?.conteudo
    if (remoto !== undefined && !mesaEditada) {
      setTextoMesa(remoto)
    }
  }, [painel.data?.mesa?.conteudo, mesaEditada])

  const salvarMesa = useMutation({
    mutationFn: (conteudo: string) =>
      pedirPonte<{ ok: boolean; sincronizado_drive: boolean }>('/mesa', {
        method: 'POST',
        body: JSON.stringify({ autor: 'Marcus', conteudo }),
      }),
    onSuccess: (res) => {
      setMesaEditada(false)
      setFeedbackMesa(
        res.sincronizado_drive
          ? 'Salvo localmente e sincronizado em I:\\Meu Drive\\mercurio\\00 - Ponte\\MESA_DO_DEBATE.md.'
          : 'Salvo localmente (Drive desmontado no momento).',
      )
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
    },
    onError: (err: Error) => setFeedbackMesa(`Erro ao salvar Mesa: ${err.message}`),
  })

  const enviarChamado = useMutation({
    mutationFn: (dados: {
      assunto: string
      mensagem: string
      prioridade: PrioridadeChamado
      categoria: CategoriaChamado
      acao_requerida: string
    }) =>
      pedirPonte<{ ok: boolean }>('/chamado', {
        method: 'POST',
        body: JSON.stringify(dados),
      }),
    onSuccess: () => {
      setFeedback('Chamado gravado na API e espelhado em I:\\Meu Drive\\mercurio.')
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
    onError: (err: Error) => setFeedback(`Erro: ${err.message}`),
  })

  const editarChamado = useEditarChamado()

  const removerChamado = useMutation({
    mutationFn: (id: string) =>
      pedirPonte<{ ok: boolean }>('/chamado/remover', {
        method: 'POST',
        body: JSON.stringify({ id }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })

  const resolverChamado = useResolverChamado()

  const higienizarChamados = useMutation({
    mutationFn: () =>
      pedirPonte<{
        ok: boolean
        auto_fechados: number
        arquivados: number
        destino_macbunto: string
      }>('/chamados/higienizar', {
        method: 'POST',
        body: JSON.stringify({ manter_resolvidos: 12, forcar_observados: true }),
      }),
    onSuccess: (res) => {
      setFeedback(
        `Higienização: ${res.auto_fechados} observado(s)/expirado(s) fechados, ${res.arquivados} arquivado(s) (${res.destino_macbunto || 'local'}).`,
      )
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
    onError: (err: Error) => setFeedback(`Erro na higienização: ${err.message}`),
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
  const dados = painel.data

  const renderDebugTrafego = () => (
    <section className="rounded-[12px] border border-line bg-panel p-4">
      <h2 className="mb-1 font-semibold">Tráfego Tailscale Funnel (muse_auditoria.log)</h2>
      <p className="mb-2.5 text-[11.5px] text-muted">
        Registo determinístico de cada chamada recebida na porta :8775 (sem PII e sem expor tokens).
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

  if (rota.vista === 'debug') {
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
            <div className="font-mono font-semibold text-txt">{dados?.ok ? 'Online (:8775)' : 'Offline'}</div>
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

  if (rota.vista === 'raven') {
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
              {dados?.drive_conectado ? 'Drive conectado' : 'Drive local'} · Hub :8770 / Ponte :8775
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

  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-3 p-2.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-[17px] font-semibold">
            <Radio size={17} className="text-accent" />
            Ponte Mercúrio · Tailscale &amp; Drive
          </h1>
          <p className="text-[12px] text-muted">
            Canal vivo Raven ↔ Mercúrio (Meta Muse). Atualiza a cada 6s e espelha automaticamente no Google Drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => ingerirDrive.mutate()}
            disabled={ingerirDrive.isPending}
            className="flex items-center gap-1.5 rounded-[8px] border border-line bg-panel px-3 py-1.5 text-[12px] text-muted hover:text-txt"
          >
            <FolderSync size={13} />
            Checar Drive
          </button>
          <button
            type="button"
            onClick={() => painel.refetch()}
            className="flex items-center gap-1.5 rounded-[8px] border border-line bg-panel px-3 py-1.5 text-[12px] text-txt hover:bg-panel2"
          >
            <RefreshCw size={13} className={painel.isFetching ? 'animate-spin' : ''} />
            Atualizar
          </button>
        </div>
      </div>

      {painel.isError && (
        <div className="rounded-[10px] border border-warn/40 bg-warn/10 p-3 text-[12px] text-warn">
          Ponte local (:8775) inacessível no momento: {(painel.error as Error)?.message}
        </div>
      )}

      {/* Cartões de Telemetria */}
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
          <div className="truncar text-[10px] text-muted" title={dados?.ultimo_contato_externo ? `IP: ${dados.ultimo_contato_externo.ip}` : undefined}>
            {dados?.ultimo_contato_externo
              ? `último acesso: ${formatarHora(dados.ultimo_contato_externo.quando)}`
              : 'aguardando 1º POST'}
          </div>
        </div>
      </section>

      {/* Widgets de leitura rápida (Plano 2C/7) — topo, sem PII */}
      {dados && (
        <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[10px] border border-line bg-panel p-3">
            <div className="text-[11px] text-muted">Funil (ao vivo)</div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px]">
              <span className="text-muted">aguardando <b className="text-txt">{dados.pauta_agenda?.funil.aguardando_ato1 ?? 0}</b></span>
              <span className="text-muted">mostrei <b className="text-txt">{dados.pauta_agenda?.funil.mostrei_ato2 ?? 0}</b></span>
              <span className="text-muted">respondeu <b className="text-txt">{dados.pauta_agenda?.funil.respondeu ?? 0}</b></span>
            </div>
            <div className="mt-1 text-[10px] text-muted">Ato 1 / Ato 2 / resposta</div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3">
            <div className="text-[11px] text-muted">Agenda da semana</div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px]">
              <span className="text-muted">sessões <b className={(dados.pauta_agenda?.sessoes_semana ?? 0) === 0 ? 'text-warn' : 'text-txt'}>{dados.pauta_agenda?.sessoes_semana ?? 0}</b></span>
              <span className="text-muted">modo <b className="text-txt">{dados.pauta_agenda?.modo === 'agenda_vazia' ? 'vazia' : dados.pauta_agenda ? 'ativa' : '—'}</b></span>
            </div>
            <div className="mt-1 text-[10px] text-muted">{dados.pauta_agenda ? `Semana ${dados.pauta_agenda.semana_inicio} → ${dados.pauta_agenda.semana_fim}` : 'sem pauta'}</div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3">
            <div className="text-[11px] text-muted">Arquivo Vivo (consentidos)</div>
            <div className="mt-0.5 text-[17px] font-semibold tabular-nums text-accent">{dados.pauta_agenda?.arquivo_vivo_consentidos_total ?? 0}</div>
            <div className="text-[10px] text-muted">prontos para publicar com autorização</div>
          </div>
          <div className="rounded-[10px] border border-line bg-panel p-3">
            <div className="text-[11px] text-muted">Chamados urgentes / alta</div>
            <div className="mt-0.5 text-[17px] font-semibold tabular-nums text-warn">{dados.urgentes_abertos ?? 0}</div>
            <div className="mt-1 text-[10px] text-muted">
              {(dados.urgentes_lista?.length ?? 0) > 0
                ? (dados.urgentes_lista ?? []).slice(0, 2).map((c) => c.assunto).join(' · ')
                : 'nenhum urgente no momento'}
            </div>
          </div>
        </section>
      )}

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

      {/* Mesa do Debate · Console único de Prompt, Aprovações & Chamados */}
      <MesaDebateCard
        mesa={dados?.mesa}
        pauta={dados?.pauta_agenda}
        entregas={dados?.entregas}
        textoMesa={textoMesa}
        mesaEditada={mesaEditada}
        feedbackMesa={feedbackMesa}
        feedbackChamado={feedback}
        salvando={salvarMesa.isPending}
        enviandoChamado={enviarChamado.isPending}
        rascunhoPrompt={rascunhoPromptMesa}
        aoMudarRascunhoPrompt={setRascunhoPromptMesa}
        aoMudarTexto={(valor) => {
          setTextoMesa(valor)
          setMesaEditada(true)
        }}
        aoDescartar={() => {
          setMesaEditada(false)
          setTextoMesa(dados?.mesa?.conteudo ?? '')
        }}
        aoSalvarMesa={(conteudo) => salvarMesa.mutate(conteudo)}
        aoPublicarDebate={({
          novoConteudoMesa,
          assunto: assuntoDebate,
          mensagem: msgDebate,
          prioridade: prioDebate,
          categoria: catDebate,
          acao_requerida: acaoDebate,
          notificarChamado,
        }) => {
          const finalizar = () => {
            setRascunhoPromptMesa('')
            if (notificarChamado) {
              enviarChamado.mutate({
                assunto: assuntoDebate,
                mensagem: msgDebate,
                prioridade: prioDebate,
                categoria: catDebate,
                acao_requerida: acaoDebate,
              })
            }
          }
          if (novoConteudoMesa !== null) {
            setTextoMesa(novoConteudoMesa)
            salvarMesa.mutate(novoConteudoMesa, { onSuccess: finalizar })
          } else {
            finalizar()
          }
        }}
      />

      {/* Mesa de Ideias & Publicadas (Ideia / Publicado ficam aqui; Planejado / Agendado em Hoje) */}
      <MesaIdeiasPublicacoesCard mercurio={dados} />

      {/* Publicações com Agenda + Manifesto de Entregas */}
      {dados?.pauta_agenda && (
        <section className="rounded-[12px] border border-line bg-panel p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Publicações com Agenda &amp; Arquivo Vivo</h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                dados.pauta_agenda.modo === 'agenda_vazia'
                  ? 'bg-warn/15 text-warn'
                  : 'bg-accent/15 text-accent'
              }`}
            >
              {dados.pauta_agenda.modo === 'agenda_vazia' ? 'Agenda vazia · Foco Follow-up' : 'Agenda ativa'}
            </span>
          </div>
          <p className="text-[12.5px] text-txt">{dados.pauta_agenda.diretriz}</p>
          <div className="mt-2.5 flex flex-wrap gap-4 text-[11.5px] text-muted">
            <span>
              Sessões semana: <b className="text-txt">{dados.pauta_agenda.sessoes_semana}</b>
            </span>
            <span>
              Ato 1 (aguardando): <b className="text-txt">{dados.pauta_agenda.funil.aguardando_ato1}</b>
            </span>
            <span>
              Ato 2 (PDF): <b className="text-txt">{dados.pauta_agenda.funil.mostrei_ato2}</b>
            </span>
            <span>
              Consentidos p/ Arquivo Vivo:{' '}
              <b className="text-accent">{dados.pauta_agenda.arquivo_vivo_consentidos_total}</b>
            </span>
            <span>
              Manifesto de entregas: <b className="text-txt">{dados.pauta_agenda.total_entregas_manifesto}</b> itens
            </span>
          </div>
        </section>
      )}

      {/* Index Operacional: Divisão de Obrigações em Aberto */}
      {dados?.index_operacional && (
        <section className="rounded-[12px] border border-line bg-panel p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-txt">
              Index Operacional · Divisão de Obrigações (<code>/muse/index</code>)
            </h2>
            <span className="text-[11px] text-muted tabular-nums">
              {dados.index_operacional.chamados_abertos_total} chamado(s) aberto(s)
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[12px]">
            <button
              type="button"
              onClick={() => {
                setFiltroChamado('abertos')
                setFiltroAutor('Raven')
              }}
              className="rounded-[9px] border border-line bg-panel2/60 p-2.5 text-left hover:border-accent"
            >
              <div className="text-[11px] text-muted">Mercúrio (Instagram &amp; DMs)</div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <b className="text-[16px] text-accent tabular-nums">
                  {dados.index_operacional.divisao_obrigacoes.mercurio.pendencias_chamados}
                </b>
                <span className="text-[10.5px] text-muted">chamado(s) p/ ler/agir</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setFiltroChamado('abertos')
                setFiltroAutor('Mercurio')
              }}
              className="rounded-[9px] border border-line bg-panel2/60 p-2.5 text-left hover:border-accent"
            >
              <div className="text-[11px] text-muted">Raven (Código · DB · Painel)</div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <b className="text-[16px] text-txt tabular-nums">
                  {dados.index_operacional.divisao_obrigacoes.raven.pendencias_chamados}
                </b>
                <span className="text-[10.5px] text-muted">chamado(s) do Muse</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setFiltroChamado('abertos')
                setFiltroCategoria('aprovacao')
              }}
              className="rounded-[9px] border border-line bg-panel2/60 p-2.5 text-left hover:border-accent"
            >
              <div className="text-[11px] text-muted">Marcus (Aprovações &amp; Agenda)</div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <b className="text-[16px] text-warn tabular-nums">
                  {dados.index_operacional.divisao_obrigacoes.marcus.aprovacoes_pendentes}
                </b>
                <span className="text-[10.5px] text-muted">
                  a agendar: {dados.index_operacional.divisao_obrigacoes.marcus.a_agendar ?? 0}
                </span>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* Fio de Mensagens Raven <-> Mercúrio (Administração & Filtros) */}
      <section className="rounded-[12px] border border-line bg-panel p-4">
        <div className="mb-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">Quadro Vivo de Mensagens (Raven ↔ Mercúrio)</h2>
              {!!dados?.urgentes_abertos && (
                <span className="rounded-full bg-err/20 px-2 py-0.5 text-[11px] font-semibold text-err">
                  {dados.urgentes_abertos} prioritário(s) em aberto
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['todos', 'Todos', (dados?.mensagens ?? []).length],
                  [
                    'abertos',
                    'Em aberto',
                    (dados?.mensagens ?? []).filter((m) => !m.resolvido).length,
                  ],
                  [
                    'urgentes',
                    'Prioritários',
                    (dados?.mensagens ?? []).filter(
                      (m) => !m.resolvido && (m.prioridade === 'urgente' || m.prioridade === 'alta'),
                    ).length,
                  ],
                  [
                    'resolvidos',
                    'Concluídos',
                    dados?.resolvidos_total ?? (dados?.mensagens ?? []).filter((m) => !!m.resolvido).length,
                  ],
                ] as const
              ).map(([chave, rotulo, qtd]) => (
                <button
                  key={chave}
                  type="button"
                  onClick={() => setFiltroChamado(chave)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                    filtroChamado === chave
                      ? 'border-accent bg-accent/15 font-semibold text-txt'
                      : 'border-line text-muted hover:text-txt'
                  }`}
                >
                  {rotulo} ({qtd})
                </button>
              ))}
              <button
                type="button"
                disabled={higienizarChamados.isPending}
                onClick={() => higienizarChamados.mutate()}
                title="Fecha Observados antigos/expirados e arquiva concluídos no Macbunto (~/raven/estudio/historico_chamados/)"
                className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent transition hover:bg-accent/20 disabled:opacity-50"
              >
                {higienizarChamados.isPending ? 'Higienizando...' : 'Higienizar → Macbunto'}
              </button>
            </div>
          </div>

          {/* Separação organizada entre Vitrine/Posts e Técnico/Conectivo */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-line/60 pb-2 text-[11px]">
            {(
              [
                ['todos', 'Todos os chamados', (dados?.mensagens ?? []).length],
                [
                  'vitrine',
                  'Feed Vitrine & Posts',
                  (dados?.mensagens ?? []).filter((m) => CATEGORIAS_VITRINE.has(m.categoria ?? 'geral')).length,
                ],
                [
                  'tecnico',
                  'Fila Técnica & Conexões',
                  (dados?.mensagens ?? []).filter((m) => !CATEGORIAS_VITRINE.has(m.categoria ?? 'geral')).length,
                ],
              ] as const
            ).map(([k, rotulo, qtd]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setEscopoChamado(k)
                  setPaginaChamados(0)
                }}
                className={`rounded-[8px] border px-2.5 py-1 font-medium transition ${
                  escopoChamado === k
                    ? 'border-accent2 bg-accent2/15 text-accent2'
                    : 'border-line bg-panel2/60 text-muted hover:text-txt'
                }`}
              >
                {rotulo} <span className="tabular-nums opacity-80">({qtd})</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={buscaChamado}
              onChange={(e) => setBuscaChamado(e.target.value)}
              placeholder="Buscar no assunto, texto ou ação..."
              className="min-w-[180px] flex-1 rounded-[8px] border border-line bg-panel2 px-2.5 py-1 text-[12px] text-txt outline-none focus:border-accent"
            />
            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="rounded-[8px] border border-line bg-panel2 px-2.5 py-1 text-[12px] text-txt outline-none focus:border-accent"
              aria-label="Filtrar categoria"
            >
              <option value="todas">Todas categorias</option>
              <option value="campanha">Campanha</option>
              <option value="post">Post (com foto)</option>
              <option value="promocao">Promoção / Condição</option>
              <option value="aprovacao">Aprovação</option>
              <option value="lead_quente">Lead Quente</option>
              <option value="incidente">Incidente</option>
              <option value="sistema">Sistema</option>
              <option value="geral">Geral</option>
            </select>
            <select
              value={filtroAutor}
              onChange={(e) => setFiltroAutor(e.target.value as 'todos' | 'Raven' | 'Mercurio')}
              className="rounded-[8px] border border-line bg-panel2 px-2.5 py-1 text-[12px] text-txt outline-none focus:border-accent"
              aria-label="Filtrar autor"
            >
              <option value="todos">Todos autores</option>
              <option value="Mercurio">Só Mercúrio</option>
              <option value="Raven">Só Marcus / Raven</option>
            </select>
          </div>
        </div>

        {(() => {
          const q = buscaChamado.trim().toLowerCase()
          const listaFiltrada = (dados?.mensagens ?? []).filter((m) => {
            const cat = m.categoria ?? 'geral'
            const ehVitrine = CATEGORIAS_VITRINE.has(cat)
            if (escopoChamado === 'vitrine' && !ehVitrine) return false
            if (escopoChamado === 'tecnico' && ehVitrine) return false
            const prio = m.prioridade ?? 'normal'
            if (filtroChamado === 'urgentes' && (m.resolvido || (prio !== 'urgente' && prio !== 'alta'))) {
              return false
            }
            if (filtroChamado === 'abertos' && m.resolvido) return false
            if (filtroChamado === 'resolvidos' && !m.resolvido) return false
            if (filtroCategoria !== 'todas' && cat !== filtroCategoria) {
              return false
            }
            if (filtroAutor !== 'todos' && m.de !== filtroAutor) return false
            if (q) {
              const texto = `${m.assunto} ${m.mensagem} ${m.acao_requerida ?? ''} ${m.de}`.toLowerCase()
              if (!texto.includes(q)) return false
            }
            return true
          })
          if (!listaFiltrada.length) {
            return <p className="text-[12px] text-muted">Nenhum chamado neste filtro.</p>
          }
          const vitrineLista = listaFiltrada.filter((m) =>
            CATEGORIAS_VITRINE.has(m.categoria ?? 'geral'),
          )
          const tecnicoLista = listaFiltrada.filter(
            (m) => !CATEGORIAS_VITRINE.has(m.categoria ?? 'geral'),
          )

          const pagVitrineMax = escopoChamado === 'todos' ? 6 : 10
          const pagTecnicoMax = escopoChamado === 'todos' ? 8 : 10
          const totalPaginas =
            escopoChamado === 'vitrine'
              ? Math.max(1, Math.ceil(vitrineLista.length / pagVitrineMax))
              : escopoChamado === 'tecnico'
                ? Math.max(1, Math.ceil(tecnicoLista.length / pagTecnicoMax))
                : Math.max(
                    1,
                    Math.ceil(vitrineLista.length / pagVitrineMax),
                    Math.ceil(tecnicoLista.length / pagTecnicoMax),
                  )
          const pagAtual = Math.min(paginaChamados, totalPaginas - 1)
          const vitrinePagina = vitrineLista.slice(
            pagAtual * pagVitrineMax,
            (pagAtual + 1) * pagVitrineMax,
          )
          const tecnicoPagina = tecnicoLista.slice(
            pagAtual * pagTecnicoMax,
            (pagAtual + 1) * pagTecnicoMax,
          )

          const renderChamado = (m: MensagemPonte, ehVitrine: boolean) => {
            const observado = Boolean(
              dados?.mensagens.some((r) => r.de === 'Mercurio' && r.em_resposta_a === m.id),
            )
            const cardProps = {
              chamado: m,
              observadoPorMercurio: observado,
              formatarHora,
              expandido: Boolean(expandidos[m.id]),
              onToggleExpandir: () =>
                setExpandidos((prev) => ({ ...prev, [m.id]: !prev[m.id] })),
              editando: editandoId === m.id,
              editor: {
                assunto: editAssunto,
                setAssunto: setEditAssunto,
                mensagem: editMensagem,
                setMensagem: setEditMensagem,
                prioridade: editPrioridade,
                setPrioridade: setEditPrioridade,
                categoria: editCategoria,
                setCategoria: setEditCategoria,
                acao: editAcao,
                setAcao: setEditAcao,
                foto: editFoto,
                setFoto: setEditFoto,
                salvando: editarChamado.isPending,
                onCancelar: () => setEditandoId(null),
                onSalvar: () =>
                  editarChamado.mutate(
                    {
                      id: m.id,
                      assunto: editAssunto,
                      mensagem: editMensagem,
                      prioridade: editPrioridade,
                      categoria: editCategoria,
                      acao_requerida: editAcao,
                      foto: editFoto,
                    },
                    { onSuccess: () => setEditandoId(null) },
                  ),
              },
              onIniciarEdicao: () => {
                setEditandoId(m.id)
                setEditAssunto(m.assunto)
                setEditMensagem(m.mensagem)
                setEditPrioridade((m.prioridade as PrioridadeChamado) || 'normal')
                setEditCategoria((m.categoria as CategoriaChamado) || 'geral')
                setEditAcao(m.acao_requerida || '')
                setEditFoto(m.foto || '')
              },
              onAbrirFoto: (fotoAlvo?: string) => setFotoModal({ id: m.id, foto: fotoAlvo }),
              onMandarParaMesa: () => {
                setRascunhoPromptMesa(
                  `Sobre "${m.assunto}":\n${m.mensagem}\n\nPergunta / ideia: `,
                )
                document
                  .getElementById('mesa-debate-painel')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              },
              onToggleResolvido: () =>
                resolverChamado.mutate({ id: m.id, resolvido: !m.resolvido }),
              onRemover: () => {
                if (confirm(`Remover o chamado "${m.assunto}"?`)) {
                  removerChamado.mutate(m.id)
                }
              },
              resolvendoPending: resolverChamado.isPending,
              removendoPending: removerChamado.isPending,
            }
            return ehVitrine ? (
              <ChamadoFeedCard key={m.id} {...cardProps} />
            ) : (
              <ChamadoTecnicoCard key={m.id} {...cardProps} />
            )
          }

          return (
            <div className="flex flex-col">
              {vitrinePagina.length > 0 && escopoChamado !== 'tecnico' && (
                <section className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles size={14} className="text-accent" />
                      <h4 className="text-[12px] font-semibold uppercase tracking-wide text-accent">
                        Feed · Vitrine, Posts & Leads ({vitrineLista.length})
                      </h4>
                    </div>
                    <span className="text-[11px] text-muted">
                      Visual editorial para aprovação rápida de artes, copies e campanhas
                    </span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {vitrinePagina.map((m) => renderChamado(m, true))}
                  </div>
                </section>
              )}

              {tecnicoPagina.length > 0 && escopoChamado !== 'vitrine' && (
                <section
                  className={`flex flex-col gap-2.5 ${
                    vitrinePagina.length > 0 && escopoChamado === 'todos'
                      ? 'mt-7 border-t border-dashed border-line/80 pt-5'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Terminal size={13} className="text-muted" />
                      <h4 className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                        Fila Técnica · Lógica, Conexões & Documentos ({tecnicoLista.length})
                      </h4>
                    </div>
                    <span className="text-[11px] text-muted">
                      Padrão compacto para arquitetura, endpoints e manutenção
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {tecnicoPagina.map((m) => renderChamado(m, false))}
                  </div>
                </section>
              )}

              {totalPaginas > 1 && (
                <div className="mt-3 flex items-center justify-between border-t border-line/50 pt-2.5 text-[11.5px] text-muted">
                  <button
                    type="button"
                    disabled={pagAtual === 0}
                    onClick={() => setPaginaChamados((p) => Math.max(0, p - 1))}
                    className="rounded-[6px] border border-line bg-panel2 px-2.5 py-1 hover:border-accent hover:text-txt disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <span className="tabular-nums">
                    Página {pagAtual + 1} de {totalPaginas} ({listaFiltrada.length} chamados)
                  </span>
                  <button
                    type="button"
                    disabled={pagAtual >= totalPaginas - 1}
                    onClick={() => setPaginaChamados((p) => Math.min(totalPaginas - 1, p + 1))}
                    className="rounded-[6px] border border-line bg-panel2 px-2.5 py-1 hover:border-accent hover:text-txt disabled:opacity-40"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </div>
          )
        })()}
      </section>

      {(() => {
        const chamadoFoto = fotoModal
          ? (dados?.mensagens ?? []).find((c) => c.id === fotoModal.id)
          : undefined
        if (!chamadoFoto) return null
        return (
          <ModalFotoChamado
            chamado={chamadoFoto}
            fotoInicial={fotoModal?.foto}
            salvando={editarChamado.isPending}
            aoFechar={() => setFotoModal(null)}
            aoSalvarFoto={(payload) => editarChamado.mutateAsync(payload)}
          />
        )
      })()}
    </div>
  )
}
