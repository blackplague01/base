import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../../lib/api'
import type {
  PalacioDia,
  PalacioItem,
  PalacioPrioridade,
  PalacioResponse,
  PalacioTipo,
} from '../../types/api'

export type PalacioPayload = {
  dia: string
  tipo: PalacioTipo
  texto: string
  prioridade?: PalacioPrioridade
  materia?: string
  alvo?: string
  hora?: string
  aviso?: string
  observacao?: string
  prazo?: string
  link_publicado?: string
  subtarefa_de?: number | null
}

const CHAVE = ['palacio'] as const

export function usePalacioDia(dia: string, enabled = true) {
  return useQuery({
    queryKey: [...CHAVE, dia],
    queryFn: () =>
      get<PalacioResponse>(`/agenda?fonte=palacio&dia=${encodeURIComponent(dia)}`),
    staleTime: 10_000,
    // Relogio do vigia: enquanto a aba estiver ativa, re-verifica de 30 em 30 s
    // (o QueryClient global tem refetchOnWindowFocus desligado). E isto que
    // faz o widget emitir o sinal sonoro quando surge uma urgencia nova.
    refetchInterval: 30_000,
    enabled,
  })
}

export function usePalacioArquivo() {
  return useQuery({
    queryKey: [...CHAVE, 'arquivo'],
    queryFn: () => get<PalacioResponse>('/agenda?fonte=palacio&arquivo=1'),
    staleTime: 30_000,
  })
}

function useInvalidar() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: CHAVE })
    qc.invalidateQueries({ queryKey: ['status'] })
  }
}

export function useAddPalacio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (dados: PalacioPayload) =>
      post<{ item: PalacioItem }>('/palacio/add', dados),
    onSuccess: invalidar,
  })
}

export function useUpdatePalacio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: Partial<PalacioPayload> }) =>
      post<{ item: PalacioItem }>('/palacio/update', { id, ...dados }),
    onSuccess: invalidar,
  })
}

export function useFeitoPalacio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, feito }: { id: number; feito: boolean }) =>
      post<{ item: PalacioItem }>('/palacio/feito', { id, feito }),
    onSuccess: invalidar,
  })
}

export function useDeletePalacio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => post<{ ok: boolean }>('/palacio/delete', { id }),
    onSuccess: invalidar,
  })
}

export function useFecharPalacio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ dia, conclusoes }: { dia: string; conclusoes?: string[] }) =>
      post<{ dia: PalacioDia }>('/palacio/fechar', { dia, conclusoes }),
    onSuccess: invalidar,
  })
}

export function useReabrirPalacio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (dia: string) => post<{ dia: PalacioDia }>('/palacio/reabrir', { dia }),
    onSuccess: invalidar,
  })
}
