// Espelha o JSON do pacote atendimento do hub.
//
// Regra desta pasta: nada de `any`. O backend ja devolve valor_total como
// texto ("1.200", "2x350", "a combinar") e total_num como numero quando
// deu para interpretar. Tipar isso errado aqui e a forma rapida de somar
// dinheiro errado na tela.

/** Etapas do relacionamento, na ordem em que a ficha percorre. */
export type Etapa = 'conversa' | 'agenda' | 'pos'

export type Situacao =
  | 'nao_contatado'
  | 'aguardando'
  | 'respondeu'
  | 'sem_interesse'
  | 'mostrei'
  | 'sem_grana'
  | 'combinado'
  | 'pago'
  | 'agendado'
  | 'tatuei'
  | 'fechado'
  | 'perdido'
  | 'bloqueado'

export interface Categoria {
  id: string
  rotulo: string
  curta: string
  mensagem: string
}

export interface SituacaoInfo {
  id: Situacao
  rotulo: string
  /** "o que fazer agora", em uma linha. E o texto que orienta o trabalho. */
  curta: string
  /** '1' quando a ficha sai da contagem de abertos. */
  fechado: string
  etapa: Etapa
}

export interface GrupoEtapa {
  id: Etapa
  rotulo: string
  situacoes: SituacaoInfo[]
}

export interface Cliente {
  id: number
  nome: string
  categoria: string
  situacao: Situacao
  situacao_fechada: boolean
  /** 'mensagem' | 'orcamento' | 'esboco' | 'agendar' | 'cobrar' | ''. */
  proxima_acao: string
  /** ISO. Vazio = nao marcada. E o que ordena a lista e alimenta o Hoje. */
  proxima_acao_em: string
  proxima_vencida: boolean
  /** Autorizacao de uso de imagem registada na ficha. */
  consentimento: boolean
  consentimento_em: string
  atualizado_em: string
  /** Ultimo toque + total, calculado em bloco pelo backend. */
  interacoes: ResumoInteracoes
  instagram: string
  whats: string
  ultima_tatuagem: string
  ideia: string
  observacao: string
  /** Texto livre: "R$ 1.200", "2x350", "a combinar". */
  valor_total: string
  valor_pago: string
  /** Numero so quando o texto acima deu para interpretar. */
  total_num: number | null
  pago_num: number | null
  saldo_num: number | null
  /** saldo zerado (ou sem valor). Verdadeiro = nada a receber. */
  quitar: boolean
  etapa: Etapa
  /** Texto curto quando situacao e dinheiro nao batem. null se tudo certo. */
  aviso_valor: string | null
  criado_em: string
  primeiro_nome: string
  perfil: string
  link: string
  mensagem: string
  mensagem_projetos?: string
  // Plano 0 (inicio / Ato 1)
  tema: string
  regiao_corpo: string
  tamanho_aproximado: string
  foto_regiao: string
  referencias: string
  serie: string
  origem: string
  data_origem: string
  grupo_campanha?: string
}

export interface ResumoInteracoes {
  total: number
  ultima: string
  ultimo_tipo: string
  ultimo_canal: string
}

export type Canal = 'whatsapp' | 'instagram' | 'presencial' | 'telefone'
export type Direcao = 'saiu' | 'chegou'
export type TipoInteracao =
  | 'mensagem'
  | 'orcamento'
  | 'esboco'
  | 'sessao'
  | 'retoque'
  | 'pagamento'
  | 'nota'
  | 'mudanca'

export interface Interacao {
  id: number
  cliente_id: number
  quando: string
  canal: string
  direcao: string
  tipo: string
  texto: string
  situacao_antes: string
  situacao_depois: string
}

export interface Pendente {
  id: number
  nome: string
  situacao?: Situacao
  saldo: number
  total: number
  pago: number
  proxima_acao_em?: string
  vencida?: boolean
}

export interface ResumoSemanaFinanceiro {
  inicio: string
  fim: string
  sessoes: number
  contratado: number
  entrou: number
  a_receber: number
  vencido: number
  vencido_count: number
}

export interface FichaAgenda {
  id: number
  nome: string
  situacao: Situacao
  data: string
  saldo: number
}

export interface ResumoAgenda {
  /** Quantidade por situacao dentro da trilha de negocio. */
  por_situacao: Record<string, number>
  /** Saldo devedor somado por situacao. */
  saldos: Record<string, number>
  /** Pagou e ainda nao tem data: a fila que dói. */
  sem_data: FichaAgenda[]
  total_agendado: number
}

export interface ResumoFinanceiro {
  total: number
  pago: number
  a_receber: number
  a_receber_count: number
  pendentes: Pendente[]
  fichas_com_valor: number
  quitadas: number
  /** Só depois da mudança da trilha de negócio. */
  agenda?: ResumoAgenda
  semana?: ResumoSemanaFinanceiro
}

export interface ClientesResponse {
  categorias: Categoria[]
  situacoes: SituacaoInfo[]
  /** Só depois da mudança da trilha de negócio. */
  etapas?: GrupoEtapa[]
  /** Contagem por categoria, não por aba. */
  contagens: Record<string, number>
  contagens_situacao: Record<string, number>
  /** Fichas em aberto: fora as marcadas como fechadas (Quitado / Não deu certo). */
  abertos: number
  clientes: Cliente[]
  /** ids com a proxima acao vencida -- a fila do "Hoje". */
  vencidos: number[]
  vencidos_total: number
  /** Nome do CSV de importação, exibido na dica da aba. */
  csv: string
  financeiro: ResumoFinanceiro
}

/** Payload de /api/atendimento/cliente/add e /cliente/update. */
export interface ClientePayload {
  nome: string
  categoria?: string
  situacao?: Situacao | ''
  instagram?: string
  whats?: string
  ultima_tatuagem?: string
  ideia?: string
  observacao?: string
  valor_total?: string
  valor_pago?: string
  proxima_acao?: string
  proxima_acao_em?: string
  consentimento?: boolean
  grupo_campanha?: string
}

export interface ClienteResponse {
  cliente: Cliente
}

// --- agenda -------------------------------------------------------------

export type StatusSessao =
  | 'planejada'
  | 'sinal_pago'
  | 'feita'
  | 'cancelada'
  | 'retoque'

export interface Sessao {
  id: number
  cliente_id: number
  /** 'YYYY-MM-DD'. O dia e a chave da agenda; a hora e livre. */
  dia: string
  ordem: number
  hora: string
  duracao_min: number
  horas: number
  valor_total: string
  valor_sinal: string
  status: StatusSessao
  descricao: string
  criado_em: string
}

export interface ResumoDia {
  dia: string
  sessoes: Sessao[]
  total: number
  minutos: number
  horas: number
  capacidade_min: number
  ocupacao: number
  lotado: boolean
  cheio: boolean
}

export interface Semana {
  inicio: string
  fim: string
  dias: ResumoDia[]
  horas_por_dia: number
}

export interface CelulaMes {
  dia: string
  total: number
  horas: number
  ocupacao: number
  lotado: boolean
}

export interface Mes {
  ano: number
  mes: number
  dias: CelulaMes[]
}

export interface ClienteAAgendar {
  cliente_id: number
  nome: string
  situacao: Situacao
  valor_total: string
  valor_pago: string
  instagram: string
  ideia: string
}

export interface Retoque {
  sessao_id: number
  cliente_id: number
  nome: string
  dia: string
  duracao_min: number
  descricao: string
  whats: string
  instagram: string
}

export interface LembreteSessao {
  sessao_id: number
  cliente_id: number
  nome: string
  dia: string
  hora: string
  duracao_min: number
  status: StatusSessao
  descricao: string
  janela: 'hoje' | '24h' | '48h' | string
  dias_faltando: number
  texto_rascunho: string
  url_whats: string
  url_instagram: string
}

export interface AgendaResponse {
  ok: boolean
  semana?: Semana
  mes?: Mes
  dia?: ResumoDia
  /** O tray: pagou e ainda nao tem data. */
  a_agendar: ClienteAAgendar[]
  retoques: Retoque[]
  lembretes?: LembreteSessao[]
  horas_por_dia: number
  fonte?: 'estudio' | 'palacio' | 'tudo'
  palacio?: PalacioDia | { dias: PalacioResumo[] }
}

// --- palacio ------------------------------------------------------------

export interface PublicacaoLigada {
  id: number
  cliente_id: number
  palacio_id: number
  papel: string
  estado: string
  criado_em: string
  dia: string
  hora: string
  texto: string
  tipo: string
  estado_post: string
}

export type PalacioTipo = 'tarefa' | 'obrigacao' | 'publicacao' | 'criacao' | 'campanha'
export type PalacioPrioridade = 'alta' | 'media' | 'baixa'

export interface PalacioItem {
  id: number
  dia: string
  tipo: PalacioTipo
  texto: string
  materia: string
  alvo: string
  prioridade: PalacioPrioridade
  hora: string
  aviso: string
  observacao: string
  /** Prazo/data de termino (YYYY-MM-DD); vazio = sem prazo. */
  prazo: string
  link_publicado?: string
  formato?: string
  foto?: string
  estado_post?: string
  atrasado: boolean
  dias_atraso: number
  vence_hoje: boolean
  estado_prazo: 'feito' | 'sem_prazo' | 'atrasado' | 'vence_hoje' | 'futuro'
  status: string
  feito: boolean
  ordem: number
  criado_em: string
  feito_em: string
  origem: string
  dono_vez?: string
  subtarefa_de?: number | null
}

export interface PalacioContagens {
  tarefas: number
  obrigacoes: number
  abertas: number
  feitas: number
  atrasadas: number
  vencem_hoje: number
}

export interface PalacioDia {
  disponivel: boolean
  dia: string
  fechado: boolean
  fechado_em: string
  conclusoes: string[]
  itens: PalacioItem[]
  tarefas: PalacioItem[]
  obrigacoes: PalacioItem[]
  contagens: PalacioContagens
}

export interface PalacioResumo {
  dia: string
  tarefas: number
  obrigacoes: number
  feitas: number
}

export interface PalacioArquivo {
  dia: string
  fechado_em: string
}

export interface PalacioAuditoria {
  dia_referencia: string
  total: number
  postadas: number
  urgentes: PalacioItem[]
  vencidas: PalacioItem[]
  hoje_nao_postadas: PalacioItem[]
  futuras_sem_foto: number[]
  fora_campanha: number[]
  inconsistencias: string[]
}

export interface ChamadoAbertoResumo {
  id: string
  assunto: string
  ultimo_de: string
  ultimo_quando: string
  para: string
}

export interface PalacioChamados24h {
  abertos: number
  fechados_24h: number
  por_ultimo_autor: Record<string, number>
  parados_mais_2h: number
  mais_parado: { id: string; assunto: string; horas: number } | null
  thread_mais_longa: { id: string; msgs: number } | null
}

export interface PalacioEmergencia {
  kind: 'foto48' | 'sinal' | 'mesa' | string
  id: number | null
  texto: string
}

export interface PalacioResponse {
  ok: boolean
  fonte: 'palacio'
  dia: PalacioDia
  arquivo: PalacioArquivo[]
  atrasados?: PalacioItem[]
  recentes?: PalacioItem[]
  chamados_abertos?: ChamadoAbertoResumo[]
  governanca?: { Marcus: number; Raven: number; Mercurio: number }
  emergencias?: PalacioEmergencia[]
  chamados_24h?: PalacioChamados24h
  vencem_hoje?: PalacioItem[]
  auditoria?: PalacioAuditoria
}

// --- atendimento --------------------------------------------------------

export interface AcessoCelular {
  tailscale_url: string
  tailnet_http_url: string
  lan_url: string
  token_configurado: boolean
}

/** Estado resumido devolvido por GET /api/atendimento/status. */
export interface AtendimentoStatus {
  versao?: string
  abertos: number
  vencidos: number
  sessoes_hoje: number
  a_agendar: number
  retoques: number
  lembretes?: number
  horas_por_dia: number
  palacio_hoje?: PalacioContagens
  palacio_fechado?: boolean
  palacio_atrasados?: number
  palacio_vencem_hoje?: number
  mercurio_urgentes?: number
  dms_hoje?: number
  dms_pendentes?: number
  teto_dms?: number
  acesso_celular?: AcessoCelular
}

export type CanalMensagem = 'whatsapp' | 'instagram'
export type AtoMensagem = 'reabordagem' | 'projetos'

/** Resposta de POST /api/atendimento/mensagem. */
export interface MensagemResponse {
  ok: boolean
  texto: string
  url: string
  ato?: AtoMensagem
}