import { useCallback, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../../lib/api'
import {
  aplicarTema,
  guardarAparencia,
  type ConfiguracaoAparencia,
} from '../../lib/tema'

export type BlocoHojeId =
  | 'urgencias'
  | 'publicacoes'
  | 'atividades'
  | 'falar'
  | 'lembretes'
  | 'sessoes'
  | 'agendar'
  | 'palacio'
  | 'atrasados'
  | 'mercurio'
  | 'financeiro'
  | 'retoques'

export type ColunaBloco = 'esquerda' | 'direita'

export interface PreferenciasHoje {
  layout: 'colunas' | 'focado'
  densidade: 'confortavel' | 'compacta'
  meta_contatos_dia: number
  dias_adiar_padrao: number
  ocultar_vazios: boolean
  recolher_atrasados_apos: number
  sidebar_ipad: 'compacta' | 'expandida'
  ordem_blocos: BlocoHojeId[]
  ordem_versao?: number
  ocultos: BlocoHojeId[]
  colunas: Partial<Record<BlocoHojeId, ColunaBloco>>
}

export interface PreferenciasPainelRemoto {
  versao: number
  hoje: PreferenciasHoje
  aparencia: ConfiguracaoAparencia | null
  atualizado_em?: string
}

export const CHAVE_PREFS_HOJE = 'raven.hoje.preferencias'
const EVENTO_PREFS = 'raven:preferencias-hoje'

export const ORDEM_BLOCOS_PADRAO: BlocoHojeId[] = [
  'urgencias',
  'publicacoes',
  'falar',
  'lembretes',
  'sessoes',
  'agendar',
  'financeiro',
  'palacio',
  'atividades',
  'atrasados',
  'mercurio',
  'retoques',
]

export const ROTULOS_BLOCOS: Record<BlocoHojeId, string> = {
  urgencias: 'Radar de urgências',
  publicacoes: 'Publicações de hoje (Post & Promoção)',
  atividades: 'Atividades de hoje (Mercúrio × Raven)',
  falar: 'Para falar',
  lembretes: 'Confirmar sessões (48h / 24h)',
  sessoes: 'Sessões de hoje',
  agendar: 'Pagou e não tem data',
  palacio: 'Palácio de hoje',
  atrasados: 'Palácio atrasado',
  mercurio: 'Pulso Mercúrio & Pauta',
  financeiro: 'Resumo financeiro',
  retoques: 'Retoques vencidos',
}

export const PREFERENCIAS_HOJE_PADRAO: PreferenciasHoje = {
  layout: 'colunas',
  densidade: 'confortavel',
  meta_contatos_dia: 5,
  dias_adiar_padrao: 2,
  ocultar_vazios: true,
  recolher_atrasados_apos: 3,
  sidebar_ipad: 'compacta',
  ordem_blocos: [...ORDEM_BLOCOS_PADRAO],
  ordem_versao: 2,
  ocultos: [],
  colunas: {},
}

function normalizarOrdem(bruto: unknown): BlocoHojeId[] {
  const validos = new Set<BlocoHojeId>(ORDEM_BLOCOS_PADRAO)
  const lista = Array.isArray(bruto)
    ? bruto.filter((x): x is BlocoHojeId => typeof x === 'string' && validos.has(x as BlocoHojeId))
    : []
  for (const padrao of ORDEM_BLOCOS_PADRAO) {
    if (!lista.includes(padrao)) lista.push(padrao)
  }
  return lista
}

export function normalizarPreferenciasHoje(bruto: unknown): PreferenciasHoje {
  const src = bruto && typeof bruto === 'object' ? (bruto as Partial<PreferenciasHoje>) : {}
  const meta = Number(src.meta_contatos_dia)
  const adiar = Number(src.dias_adiar_padrao)
  const recolher = Number(src.recolher_atrasados_apos)
  const validos = new Set<BlocoHojeId>(ORDEM_BLOCOS_PADRAO)
  const ordemVersao = Number(src.ordem_versao)
  let ordem = normalizarOrdem(src.ordem_blocos)
  if (!Number.isFinite(ordemVersao) || ordemVersao < 2) {
    ordem = ordem.filter((id) => id !== 'palacio')
    const idxAtividades = ordem.indexOf('atividades')
    if (idxAtividades >= 0) ordem.splice(idxAtividades, 0, 'palacio')
    else ordem.push('palacio')
  }
  return {
    layout: src.layout === 'focado' ? 'focado' : 'colunas',
    densidade: src.densidade === 'compacta' ? 'compacta' : 'confortavel',
    meta_contatos_dia: Number.isFinite(meta) && meta >= 1 && meta <= 50 ? Math.round(meta) : 5,
    dias_adiar_padrao: Number.isFinite(adiar) && adiar >= 1 && adiar <= 30 ? Math.round(adiar) : 2,
    ocultar_vazios: typeof src.ocultar_vazios === 'boolean' ? src.ocultar_vazios : true,
    recolher_atrasados_apos:
      Number.isFinite(recolher) && recolher >= 0 && recolher <= 20 ? Math.round(recolher) : 3,
    sidebar_ipad: src.sidebar_ipad === 'expandida' ? 'expandida' : 'compacta',
    ordem_blocos: ordem,
    ordem_versao: 2,
    ocultos: Array.isArray(src.ocultos)
      ? src.ocultos.filter((x): x is BlocoHojeId => typeof x === 'string' && validos.has(x as BlocoHojeId))
      : [],
    colunas: (() => {
      const bruto = (src as any).colunas
      if (!bruto || typeof bruto !== 'object') return {}
      const out: Partial<Record<BlocoHojeId, ColunaBloco>> = {}
      for (const id of ORDEM_BLOCOS_PADRAO) {
        const v = bruto[id]
        if (v === 'esquerda' || v === 'direita') out[id] = v
      }
      return out
    })(),
  }
}

export function carregarPreferenciasHojeLocal(): PreferenciasHoje {
  try {
    const raw = localStorage.getItem(CHAVE_PREFS_HOJE)
    if (!raw) return { ...PREFERENCIAS_HOJE_PADRAO }
    return normalizarPreferenciasHoje(JSON.parse(raw))
  } catch {
    return { ...PREFERENCIAS_HOJE_PADRAO }
  }
}

export function guardarPreferenciasHojeLocal(prefs: PreferenciasHoje): void {
  try {
    localStorage.setItem(CHAVE_PREFS_HOJE, JSON.stringify(prefs))
    window.dispatchEvent(new CustomEvent(EVENTO_PREFS, { detail: prefs }))
  } catch {
    /* modo privado: segue sem persistir */
  }
}

export function detectarPerfilTela(): 'pc' | 'ipad' | 'mobile' {
  if (typeof window === 'undefined') return 'pc'
  const w = window.innerWidth
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const toque = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && toque > 1)) return 'ipad'
  if (w < 768) return 'mobile'
  if (w < 1024 && toque > 0) return 'ipad'
  return 'pc'
}

export function usePreferenciasPainel() {
  const qc = useQueryClient()
  const [local, setLocal] = useState<PreferenciasHoje>(() => carregarPreferenciasHojeLocal())

  useEffect(() => {
    const aoMudar = (ev: Event) => {
      const detail = (ev as CustomEvent<PreferenciasHoje>).detail
      setLocal(detail ? normalizarPreferenciasHoje(detail) : carregarPreferenciasHojeLocal())
    }
    window.addEventListener(EVENTO_PREFS, aoMudar)
    return () => window.removeEventListener(EVENTO_PREFS, aoMudar)
  }, [])

  const remota = useQuery({
    queryKey: ['preferencias'],
    queryFn: () => get<{ ok: boolean; preferencias: PreferenciasPainelRemoto }>('/preferencias'),
    staleTime: 30_000,
  })

  useEffect(() => {
    const p = remota.data?.preferencias
    if (!p) return
    if (p.hoje) {
      const norm = normalizarPreferenciasHoje(p.hoje)
      guardarPreferenciasHojeLocal(norm)
    }
    if (p.aparencia) {
      guardarAparencia(p.aparencia)
      aplicarTema(p.aparencia)
    }
  }, [remota.data])

  const salvarMut = useMutation({
    mutationFn: (payload: { hoje?: PreferenciasHoje; aparencia?: ConfiguracaoAparencia }) =>
      post<{ ok: boolean; preferencias: PreferenciasPainelRemoto }>('/preferencias', payload),
    onSuccess: (res) => {
      qc.setQueryData(['preferencias'], res)
    },
  })

  const atualizarHoje = useCallback(
    (proxima: Partial<PreferenciasHoje> | ((atual: PreferenciasHoje) => PreferenciasHoje)) => {
      const base = carregarPreferenciasHojeLocal()
      const bruto = typeof proxima === 'function' ? proxima(base) : { ...base, ...proxima }
      const norm = normalizarPreferenciasHoje(bruto)
      guardarPreferenciasHojeLocal(norm)
      salvarMut.mutate({ hoje: norm })
    },
    [salvarMut],
  )

  const restaurarPadrao = useCallback(() => {
    const padrao = { ...PREFERENCIAS_HOJE_PADRAO, ordem_blocos: [...ORDEM_BLOCOS_PADRAO] }
    guardarPreferenciasHojeLocal(padrao)
    salvarMut.mutate({ hoje: padrao })
  }, [salvarMut])

  return {
    prefs: local,
    sincronizando: remota.isFetching || salvarMut.isPending,
    atualizadoEm: remota.data?.preferencias?.atualizado_em || '',
    atualizarHoje,
    restaurarPadrao,
  }
}

export async function sincronizarAparenciaRemota(config: ConfiguracaoAparencia): Promise<void> {
  try {
    await post('/preferencias', { aparencia: config })
  } catch {
    /* fallback silencioso caso sem token antes de autenticar */
  }
}
