/**
 * Acesso a API do atendimento. Um lugar so para o fetch, o tratamento de erro
 * e o formato do corpo -- antes disso cada feature repetia o mesmo bloco.
 *
 * O backend devolve erro como JSON {"error": "..."} (a API do CRM) ou
 * {"erro": "..."} (as guardas do hub) com status 4xx/5xx. Preservar a
 * mensagem importa: ela explica o motivo real (campo invalido,
 * consentimento faltando, dashboard trancada) em vez de um "Request failed".
 */

export class ApiError extends Error {
  status: number

  constructor(mensagem: string, status: number) {
    super(mensagem)
    this.status = status
  }
}

const BASE = '/api/atendimento'
const CHAVE_TOKEN = 'raven_atendimento_token'

/**
 * Token do painel de atendimento. So existe quando o acesso remoto esta
 * ligado (o celular nao e loopback, entao precisa de credencial). Fica no
 * localStorage porque o painel e local e o token e do dono da maquina.
 */
export function tokenDoPainel(): string {
  try {
    if (typeof window !== 'undefined' && window.location.search) {
      const qs = new URLSearchParams(window.location.search)
      const tokUrl = (qs.get('token') || '').trim()
      if (tokUrl) {
        localStorage.setItem(CHAVE_TOKEN, tokUrl)
        qs.delete('token')
        const novaQuery = qs.toString()
        const novaUrl = `${window.location.pathname}${novaQuery ? `?${novaQuery}` : ''}${window.location.hash}`
        window.history.replaceState(null, '', novaUrl)
        return tokUrl
      }
    }
    return localStorage.getItem(CHAVE_TOKEN) ?? ''
  } catch {
    return ''
  }
}

export function guardarToken(valor: string): void {
  try {
    if (valor) localStorage.setItem(CHAVE_TOKEN, valor)
    else localStorage.removeItem(CHAVE_TOKEN)
  } catch {
    /* modo privado: segue sem persistir */
  }
}

/** Todas as chamadas vivem sob /api/atendimento. */
function montarUrl(caminho: string): string {
  if (/^https?:\/\//.test(caminho)) return caminho
  const limpo = caminho.startsWith('/') ? caminho : `/${caminho}`
  return `${BASE}${limpo}`
}

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  const token = tokenDoPainel()
  const resp = await fetch(montarUrl(url), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Panel-Token': token } : {}),
      ...(init?.headers ?? {}),
    },
  })

  const texto = await resp.text()
  let corpo: unknown = null
  if (texto) {
    try {
      corpo = JSON.parse(texto)
    } catch {
      corpo = null
    }
  }

  if (resp.status === 401) {
    throw new ApiError('token do painel necessario', 401)
  }

  if (!resp.ok) {
    const detalhe = corpo as { error?: string; erro?: string } | null
    throw new ApiError(
      detalhe?.error ?? detalhe?.erro ?? `HTTP ${resp.status}`,
      resp.status,
    )
  }
  return corpo as T
}

export function get<T>(url: string): Promise<T> {
  return pedir<T>(url)
}

export function post<T>(url: string, body: unknown): Promise<T> {
  return pedir<T>(url, { method: 'POST', body: JSON.stringify(body) })
}
