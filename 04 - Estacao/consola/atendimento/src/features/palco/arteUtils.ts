import type { DebugArteItem } from '../mercurio/ponteMercurio'

export interface CamadaDraft {
  tipo: 'imagem' | 'texto'
  nome?: string
  grupo?: string
  texto?: string
  x: number
  y: number
  largura?: number
  opacidade?: number
  tamanho?: number
  cor?: string
}

export interface VersaoCamadaItem {
  id: number
  arquivo: string
  palacio_id: number | null
  autor: string
  criado_em: string
}

export interface PilhaView {
  chave: string
  rotulo: string
  tipo: string
  campanha_id: number | null
  pais: string[]
  palacio_ids: number[]
  posts?: number
  stories?: number
  cartas?: number
  itens: DebugArteItem[]
  postados: number
}

export function urlArte(rel: string): string {
  if (typeof window === 'undefined') return rel
  const { hostname, port } = window.location
  if ((hostname === '127.0.0.1' || hostname === 'localhost') && port === '8770') {
    return `http://127.0.0.1:8778${rel}`
  }
  return rel
}

export function chaveItem(it: DebugArteItem): string {
  return `${it.grupo}:${it.nome}`
}

export function pluralCartas(n: number): string {
  return n === 1 ? '1 carta' : `${n} cartas`
}

export function tipoDaPilha(p: { chave: string; tipo?: string }): string {
  if (p.tipo) return p.tipo
  if (p.chave.startsWith('story-')) return 'story'
  if (p.chave.startsWith('campanha-')) return 'campanha'
  if (p.chave.startsWith('minha:') || p.chave.startsWith('pilha-')) return 'minha'
  return 'post'
}

export function rotuloTipoPilha(tipo: string): string {
  if (tipo === 'campanha') return 'CAMPANHA'
  if (tipo === 'story') return 'STORY'
  if (tipo === 'minha') return 'SUA PILHA'
  if (tipo === 'colecao') return 'ORIGEM'
  return 'POST'
}

export function secaoDePilha(tipo: string): string {
  if (tipo === 'campanha') return 'Campanhas'
  if (tipo === 'minha') return 'Suas pilhas'
  if (tipo === 'colecao') return 'Coleções de origem'
  return 'Posts, stories e reels'
}

export function ordemSecaoPilha(tipo: string): number {
  if (tipo === 'campanha') return 0
  if (tipo === 'story' || tipo === 'post') return 1
  if (tipo === 'minha') return 2
  return 3
}

export function classeTipoPilha(tipo: string): string {
  if (tipo === 'campanha') return 'border-amber-300/70 bg-[#3a2a0a] ring-1 ring-amber-300/50'
  if (tipo === 'story') return 'border-fuchsia-300/60 bg-[#2b0f30] ring-1 ring-fuchsia-300/40'
  if (tipo === 'colecao') return 'border-dashed border-white/25 bg-[#171a22]'
  if (tipo === 'minha') return 'border-dashed border-white/50 bg-[#7a1414]'
  return 'border-sky-300/60 bg-[#0f2438] ring-1 ring-sky-300/40'
}

export function estadoArteDe(it: DebugArteItem): string {
  if (it.estado_arte === 'final') return 'final'
  if (it.estado_arte === 'matriz' && (it.palacio_id != null || (it.publicacoes?.length ?? 0) > 0)) {
    return 'formacao'
  }
  return 'matriz'
}

export function rotuloEstadoArte(estado: string): string {
  if (estado === 'final') return 'FINAL'
  if (estado === 'formacao') return 'EM FORMAÇÃO'
  return 'MATRIZ'
}

export function rotuloEstadoPost(
  v?: { estado_post?: string; feito?: boolean } | null,
  postado?: boolean,
): string {
  if (postado || v?.feito || v?.estado_post === 'publicado') return 'Postado'
  if (v?.estado_post === 'agendado') return 'Agendado'
  if (v?.estado_post === 'nao_publicado') return 'Não publicado'
  if (v?.estado_post === 'ideia') return 'Ideia'
  return v ? 'Planejado' : ''
}

export const ORDEM_ESTADO_ARTE: Record<string, number> = { matriz: 0, formacao: 1, final: 2 }

export const CABECALHO_LINHA_AVULSA: Record<string, { rotulo: string; detalhe: string }> = {
  matriz: {
    rotulo: 'Matrizes transparentes',
    detalhe: 'PNG transparente, sem moldura — arrasta sobre um fundo para compor ou junta duas cartas',
  },
  formacao: {
    rotulo: 'Em formação',
    detalhe: 'matriz já ligada a uma publicação, ainda sem fundo',
  },
  final: {
    rotulo: 'Finais e fundos',
    detalhe: 'fundos, texturas e composições finais prontos a usar ou associar',
  },
}

export function fundoArte(it: DebugArteItem): string {
  // Vermelho = transparente sem moldura; escuro proprio = moldura ja incluida.
  return estadoArteDe(it) === 'final' ? 'bg-[#0c0d13]' : 'bg-[#7a1414]'
}

export function ehFundoOuTextura(it: DebugArteItem): boolean {
  return it.grupo === 'fundos' || it.finalidade === 'fundo' || it.finalidade === 'textura'
}
