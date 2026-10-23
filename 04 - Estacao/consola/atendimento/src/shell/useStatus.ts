import { useQuery } from '@tanstack/react-query'
import { get } from '../lib/api'
import type { AtendimentoStatus } from '../types/api'

/**
 * Estado do atendimento: abertos, vencidos, sessoes de hoje, tray e retoques.
 * Alimenta o topo e a tela de Ajustes.
 */
export function useStatus() {
  return useQuery({
    queryKey: ['status'],
    queryFn: () => get<AtendimentoStatus>('/status'),
    staleTime: 10_000,
  })
}
