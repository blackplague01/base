import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, post } from '../../lib/api'
import type {
  CanalMensagem,
  ClientePayload,
  ClienteResponse,
  ClientesResponse,
  Interacao,
  MensagemResponse,
} from '../../types/api'

/**
 * Uma chave so para a lista inteira. Mudar um cliente mexe no resumo
 * financeiro, nas contagens e na agenda ao mesmo tempo -- separando isso em
 * varias queries so criaria telas fora de sincronia.
 */
const CHAVE = ['clientes'] as const

export function useClientes() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: () => get<ClientesResponse>('/clientes'),
    // O painel e local e o dado muda quando alguem mexe; refazer de tempos
    // em tempos gastaria CPU sem trazer novidade.
    staleTime: 15_000,
  })
}

function useInvalidar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: CHAVE })
}

export function useSalvarCliente() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, dados }: { id?: number; dados: ClientePayload }) =>
      id === undefined
        ? post<ClienteResponse>('/cliente/add', dados)
        : post<ClienteResponse>('/cliente/update', { id, ...dados }),
    onSuccess: invalidar,
  })
}

export function useExcluirCliente() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => post<{ ok: boolean }>('/cliente/delete', { id }),
    onSuccess: invalidar,
  })
}

/**
 * Compõe a mensagem no backend, regista a interação e agenda o seguimento.
 * A UI só abre o link devolvido (WhatsApp com texto ou perfil do Instagram).
 */
export function useEnviarMensagem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ cliente_id, canal }: { cliente_id: number; canal: CanalMensagem }) =>
      post<MensagemResponse>('/mensagem', { cliente_id, canal }),
    onSuccess: (_r, v) => {
      qc.invalidateQueries({ queryKey: CHAVE })
      qc.invalidateQueries({ queryKey: ['interacoes', v.cliente_id] })
      qc.invalidateQueries({ queryKey: ['status'] })
    },
  })
}

// --- timeline -----------------------------------------------------------

export function useInteracoes(clienteId: number | null) {
  return useQuery({
    queryKey: ['interacoes', clienteId],
    queryFn: () => get<{ interacoes: Interacao[] }>(`/cliente/interacoes?id=${clienteId}`),
    enabled: !!clienteId,
    select: (d) => d.interacoes,
  })
}

export function useRegistrarInteracao() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dados: {
      cliente_id: number
      tipo: string
      canal?: string
      direcao?: string
      texto?: string
    }) => post<{ interacao: Interacao }>('/cliente/interacao', dados),
    onSuccess: (_r, v) => {
      qc.invalidateQueries({ queryKey: ['interacoes', v.cliente_id] })
      qc.invalidateQueries({ queryKey: CHAVE })
    },
  })
}
