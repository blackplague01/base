import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tokenDoPainel } from '../../lib/api'

export type PrioridadeChamado = 'urgente' | 'alta' | 'normal' | 'baixa'
export type CategoriaChamado =
  | 'incidente'
  | 'lead_quente'
  | 'aprovacao'
  | 'campanha'
  | 'post'
  | 'promocao'
  | 'sistema'
  | 'geral'

export interface PublicacaoHojeItem {
  id: string
  palacio_id?: number
  chamado_id?: string
  fonte: 'palacio' | 'chamado' | string
  categoria: 'post' | 'promocao' | 'campanha' | string
  pilar?: string
  formato: 'feed' | 'story' | 'reels' | 'carrossel' | string
  titulo: string
  arte: string
  legenda: string
  hora?: string
  dia?: string
  materia?: string
  horario: string
  estado: string
  link_publicado: string
  foto: string
  fotos?: string[]
  feito: boolean
  campanha_id?: number | null
  campanha_nome?: string
  post_ref?: string
  cartas_total?: number
}

export interface CampanhaPalcoItem {
  id: number
  titulo: string
  dia: string
  prazo: string
  estado: 'em_andamento' | 'planejada' | 'concluida' | 'arquivada' | string
  atrasada: boolean
  total_ativas: number
  publicadas: number
  agendadas: number
  finalizadas: number
  planejadas: number
  ideias: number
  nao_validadas: number
  divergentes: number
  arquivadas: number
  sem_foto: number
  sem_link: number
  por_formato: {
    feed: number
    carrossel: number
    story: number
    reels: number
  }
}

export interface AtividadeHojeItem {
  id: string
  titulo: string
  hora?: string
  dia?: string
  materia?: string
  horario: string
  estado: 'feito' | 'fazendo' | 'aguardando' | string
  tipo: string
}

export interface MensagemPonte {
  id: string
  quando: string
  de: 'Raven' | 'Mercurio' | string
  para: string
  em_resposta_a?: string
  prioridade?: PrioridadeChamado
  categoria?: CategoriaChamado | string
  acao_requerida?: string
  prazo_em?: string
  expira_em?: string
  foto?: string
  fotos?: string[]
  tipo_midia?: string
  cliente_id?: number | null
  cliente_nome?: string
  assunto: string
  mensagem: string
  lido_por_mercurio?: boolean
  lido_em?: string
  visto_por?: Record<string, string>
  ultimo_visto_por?: string
  ultimo_visto_em?: string
  modo?: string
  resolvido?: boolean
  resolvido_em?: string
  resolvido_por?: string
  estrela_fecho?: boolean
  estrela_prova?: string
  xp_bonus?: number
  xp_ganho?: number
  xp_por?: string
  pausas?: Array<{ de: string; ate: string | null; por?: string }>
  _thread_prio_aberta?: PrioridadeChamado | string
  _thread_msgs?: number
  _thread_abertos?: number
  _thread_resolvidos?: number
  de_efetivo?: string
  para_efetivo?: string
  estado_mesa?: 'aberto' | 'reaberto' | 'em_execucao' | 'aguardando' | 'fechado'
  executando_por?: string
  executando_desde?: string
  executando_min?: number
  aguardando_quem?: string
  fechado_por?: string
  tipo_mesa?: 'projeto' | 'ajuste' | 'post' | 'campanha' | 'geral' | 'sistema' | 'sala_comum' | 'lora'
  fixo?: boolean
  sino_visto_em?: string
  sino_modo?: 'acompanhando' | 'visto' | ''
  codigo_curto?: string
  responsavel?: string
  palacio_id?: number | null
  _thread_pecas?: MensagemPonte[]
}

export interface EventoAuditoria {
  quando: string
  metodo: string
  rota: string
  status: number
  ip: string
  detalhe: string
}

export interface MesaHistoricoItem {
  arquivo: string
  atualizado_em: string
  resumo: string
  tamanho_bytes: number
}

export interface MesaDebateDados {
  ok: boolean
  origem: string
  drive_sincronizado: boolean
  atualizado_em: string
  conteudo: string
  historico_total?: number
  historico?: MesaHistoricoItem[]
}

export interface DmListaItem {
  id: number
  cliente_id: number
  nome?: string
  instagram?: string
  quando: string
  texto?: string
}

export interface PautaAgendaDados {
  ok: boolean
  semana_inicio: string
  semana_fim: string
  modo: 'agenda_vazia' | 'agenda_ativa' | string
  diretriz: string
  sessoes_semana: number
  horas_semana: number
  funil: {
    aguardando_ato1: number
    mostrei_ato2: number
    respondeu: number
    vencidos: number
  }
  arquivo_vivo_consentidos_total: number
  total_entregas_manifesto: number
  temporada?: {
    curitiba_ate: string
    tribo_do_sol_sc_inicio: string
    tribo_do_sol_sc_fim: string
    estendida_ate?: string
    resumo: string
  }
  dms_hoje?: number
  dms_pendentes?: number
  teto_dms?: number
  dms_enviadas_hoje?: DmListaItem[]
  dms_pendentes_lista?: DmListaItem[]
}

export interface EntregasManifesto {
  ok: boolean
  total_entregas: number
  entregas: Array<{
    nome: string
    extensao: string
    tamanho_bytes: number
    atualizado_em: string
  }>
}

export interface ArtePublicacaoVinculo {
  palacio_id: number
  papel: string
  ordem: number
  dia?: string
  hora?: string
  formato?: string
  estado_post?: string
  feito?: boolean
  texto?: string
  observacao?: string
  materia?: string
  link_publicado?: string
  dono_vez?: string
}

export interface ArtePostRef {
  campanha_id: number
  campanha_nome: string
  posicao: number
  total: number
  rotulo: string
}

export interface DebugArteItem {
  numero?: number | null
  nome: string
  titulo?: string
  png?: string
  grupo: string
  pasta?: string
  serie?: string
  preco?: string
  dimensoes?: string
  proporcao?: string
  uso?: string
  observacao?: string
  postado?: boolean
  dia_palacio?: string
  formato?: string
  palacio_id?: number | null
  publicacoes?: ArtePublicacaoVinculo[]
  pub?: {
    palacio_id?: number
    dia?: string
    hora?: string
    formato?: string
    estado_post?: string
    feito?: boolean
    texto?: string
    observacao?: string
    materia?: string
    link_publicado?: string
    dono_vez?: string
  }
  arte_numero?: number | null
  valor?: number | null
  finalidade?: string
  campanha_id?: number | null
  agente?: string
  correcao?: string
  correcao_chamado_id?: string
  pausas?: Array<{ de: string; ate: string | null; por?: string }>
  post_ref?: ArtePostRef | null
  papel?: string
  estado_arte?: string
  transparente_pct?: number
  tamanho_bytes?: number
  thumb: string
  full: string
}

export interface DebugArtesGrupo {
  rotulo: string
  total: number
  itens: DebugArteItem[]
}

export interface DebugArtesPilha {
  chave: string
  rotulo: string
  tipo?: string
  campanha_id?: number | null
  pais?: string[]
  palacio_ids?: number[]
  posts?: number
  stories?: number
  cartas?: number
  itens: DebugArteItem[]
  postados?: number
}

export interface DebugArtesDados {
  ok: boolean
  drive_ok: boolean
  gerado_em?: string
  grupos: Record<string, DebugArtesGrupo>
  series?: string[]
  pilhas?: DebugArtesPilha[]
  subpilhas?: DebugArtesPilha[]
  avulsas?: DebugArteItem[]
  confirmados?: string[]
}

export interface InsigniaAgente {
  codigo: string
  nome: string
  xp: number
  desbloqueada: boolean
  criterio: string
}

export interface BuffAgente {
  codigo: string
  nome: string
  efeito: string
  ativo: boolean
}

export interface XpDetalheAgente {
  missoes_xp: number
  correcoes_xp: number
  insignias_xp: number
  bonus_marcus_xp?: number
  campanhas_xp: number
}

export interface PlacarAgente {
  concluidas: number
  abertas: number
  entregas_arte?: number
  cargo?: string
  combo?: number
  sla?: {
    no_prazo: number
    estouradas: number
    bonus_velocidade_xp: number
  }
  xp: number
  nivel: number
  titulo: string
  proximo_xp: number
  progresso_pct: number
  xp_detalhe?: XpDetalheAgente
  insignias?: InsigniaAgente[]
  buffs?: BuffAgente[]
}

export interface MetaDoTurnoAgente {
  id: string
  assunto: string
  prioridade: string
  prazo_em: string
  recompensa_xp: number
  combo_ativo: number
  diretriz: string
}

export interface RegraGamificacaoPilar {
  codigo: string
  peso: number
  titulo: string
  regra: string
}

export interface PainelMercurioDados {
  ok: boolean
  funnel_url: string
  drive_conectado: boolean
  leads_drive_pendentes: boolean
  pendentes_mercurio: number
  respostas_mercurio: number
  resolvidos_total?: number
  resolvidos_hoje?: number
  placar_agentes?: {
    raven: PlacarAgente
    mercurio: PlacarAgente
    regras_gamificacao?: {
      principio: string
      tabela_xp?: {
        missao_concluida: number
        campanha_publicada: number
        conquista_insignia: number
        correcao_divergencia: number
        xp_por_nivel: number
      }
      pilares: RegraGamificacaoPilar[]
    }
  }
  meta_do_turno?: {
    raven: MetaDoTurnoAgente | null
    mercurio: MetaDoTurnoAgente | null
  }
  urgentes_abertos?: number
  prioritarios_abertos?: number
  urgentes_lista?: MensagemPonte[]
  publicacoes_hoje?: PublicacaoHojeItem[]
  publicacoes_mercurio?: PublicacaoHojeItem[]
  publicacoes_arquivadas?: PublicacaoHojeItem[]
  campanhas_palco?: CampanhaPalcoItem[]
  atividades_hoje?: {
    mercurio: AtividadeHojeItem[]
    raven: AtividadeHojeItem[]
  }
  ultimo_contato_externo: EventoAuditoria | null
  mensagens: MensagemPonte[]
  auditoria: EventoAuditoria[]
  mesa?: MesaDebateDados
  pauta_agenda?: PautaAgendaDados
  entregas?: EntregasManifesto
  debug_artes?: DebugArtesDados
  commits_recentes?: {
    ok: boolean
    branch: string
    remote_configurado: boolean
    itens: Array<{
      hash: string
      autor: string
      autor_git: string
      quando: string
      assunto: string
      arquivos: string[]
      total_arquivos: number
    }>
  }
  index_operacional?: {
    ok: boolean
    chamados_abertos_total: number
    urgentes_abertos: number
    divisao_obrigacoes: {
      mercurio: { pendencias_chamados: number; modo_pauta?: string }
      raven: { pendencias_chamados: number; palacio_atrasados?: number }
      marcus: { aprovacoes_pendentes: number; vencidos?: number; a_agendar?: number }
    }
  }
}

function basePonteUrl(): string {
  if (typeof window === 'undefined') return '/ponte-admin'
  const { hostname, port } = window.location
  // Quando aberto direto no hub Python local (:8770), chama :8778 por CORS loopback.
  // No Vite (:5173/:5174) ou Tailscale Serve (:8443), /ponte-admin e roteado na mesma origem.
  if ((hostname === '127.0.0.1' || hostname === 'localhost') && port === '8770') {
    return 'http://127.0.0.1:8778/ponte-admin'
  }
  return '/ponte-admin'
}

export async function pedirPonte<T>(rota: string, init?: RequestInit): Promise<T> {
  const token = tokenDoPainel()
  const resp = await fetch(`${basePonteUrl()}${rota}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Panel-Token': token } : {}),
      ...(init?.headers ?? {}),
    },
  })
  const corpo = (await resp.json().catch(() => null)) as (T & { error?: string }) | null
  if (!resp.ok || !corpo) {
    throw new Error(corpo?.error ?? `HTTP ${resp.status}`)
  }
  return corpo
}

export function usePainelMercurio() {
  return useQuery({
    queryKey: ['ponte-mercurio'],
    queryFn: () => pedirPonte<PainelMercurioDados>('/painel'),
    // Com a Ponte de pe, 6s; caida, 30s. Insistir num servico morto enche a
    // consola de ERRO_CONNECTION_REFUSED e nao o ressuscita.
    refetchInterval: (consulta) => (consulta.state.status === 'error' ? 30_000 : 6_000),
    retry: 1,
  })
}

export function useDebugArtes(ativo: boolean) {
  return useQuery({
    queryKey: ['ponte-mercurio', 'artes'],
    queryFn: async () => {
      const resp = await pedirPonte<PainelMercurioDados>('/painel?artes=1')
      return resp.debug_artes
    },
    enabled: ativo,
    refetchInterval: (consulta) => (consulta.state.status === 'error' ? 30_000 : 15_000),
    retry: 1,
  })
}

export function useResolverChamado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dados: {
      id: string
      resolvido: boolean
      prioridade?: PrioridadeChamado
      para?: string
      xp_bonus?: number
    }) =>
      pedirPonte<{ ok: boolean }>('/chamado/resolver', {
        method: 'POST',
        body: JSON.stringify({ ...dados, autor: 'Marcus' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })
}

export interface EditarChamadoPayload {
  id: string
  de?: string
  para?: string
  assunto?: string
  mensagem?: string
  prioridade?: PrioridadeChamado
  categoria?: CategoriaChamado
  acao_requerida?: string
  xp_bonus?: number
  foto?: string
  foto_base64?: string
  foto_nome?: string
}

export function useEditarChamado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dados: EditarChamadoPayload) =>
      pedirPonte<{ ok: boolean; chamado: MensagemPonte }>('/chamado/editar', {
        method: 'POST',
        body: JSON.stringify({ ...dados, autor: 'Marcus' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })
}

export function useArgumentarChamado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dados: {
      id: string
      mensagem: string
      modo: 'comentar' | 'passar' | 'pausar' | 'retomar'
      para?: string
      acao_requerida?: string
    }) =>
      pedirPonte<{ ok: boolean }>('/chamado/argumentar', {
        method: 'POST',
        body: JSON.stringify({ ...dados, autor: 'Marcus' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })
}

export function useRemoverChamado() {
  const qc = useQueryClient()
  return useMutation({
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
}

export interface AbrirChamadaPalacioPayload {
  palacio_id: number
  assunto: string
  mensagem: string
  foto?: string
  categoria?: CategoriaChamado
  prioridade?: PrioridadeChamado
  tipo_midia?: string
  acao_requerida?: string
  em_resposta_a?: string
}

/**
 * Abre chamado da Mesa a partir do card de uma publicação no Palco, nascendo
 * como Raven (ramo `emitir_chamado_raven` da ponte) e com `palacio_id` ligado.
 */
export function useAbrirChamadaPalacio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dados: AbrirChamadaPalacioPayload) =>
      pedirPonte<{ ok: boolean; chamado: MensagemPonte }>('/chamado/abrir', {
        method: 'POST',
        body: JSON.stringify(dados),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ponte-mercurio'] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })
}
