import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../../lib/api'
import type { AgendaResponse } from '../../types/api'

/**
 * A agenda tem tres consultas diferentes sobre a mesma tabela: a semana
 * (trabalhar), o mes (enxergar) e o dia (detalhar). Cada uma tem sua chave --
 * trocar de vista nao deve refazer a outra.
 */

export type VistaAgenda = 'semana' | 'mes' | 'dia'

export interface AlvoAgenda {
  vista: VistaAgenda
  /** 'YYYY-MM-DD' de referencia: segunda da semana, dia do mes, ou o dia. */
  referencia: string
}

function urlDe({ vista, referencia }: AlvoAgenda): string {
  if (vista === 'mes') {
    const [ano, mes] = referencia.split('-')
    return `/agenda?ano=${ano}&mes=${Number(mes)}`
  }
  if (vista === 'dia') return `/agenda?dia=${referencia}`
  return `/agenda?de=${referencia}`
}

export function useAgenda(alvo: AlvoAgenda) {
  return useQuery({
    queryKey: ['agenda', alvo.vista, alvo.referencia],
    queryFn: () => get<AgendaResponse>(urlDe(alvo)),
    staleTime: 10_000,
  })
}

function useInvalidarAgenda() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['agenda'] })
}

export function useSalvarSessao() {
  const invalidar = useInvalidarAgenda()
  return useMutation({
    mutationFn: (dados: {
      id?: number
      cliente_id?: number
      dia?: string
      ordem?: number
      hora?: string
      duracao_min?: number
      valor_total?: string
      valor_sinal?: string
      status?: string
      descricao?: string
    }) =>
      dados.id
        ? post('/sessao/update', dados)
        : post('/sessao/add', dados),
    onSuccess: invalidar,
  })
}

export function useRemoverSessao() {
  const invalidar = useInvalidarAgenda()
  return useMutation({
    mutationFn: (id: number) => post('/sessao/delete', { id }),
    onSuccess: invalidar,
  })
}
