// ───────────────────────────────────────────────────────────────────────────
//  CLIENTE SOBERANO DO MACBUNTO (:8080)
//
//  Comunicação direta com o segundo corpo da Raven (Macbunto).
//  Controla a Gaveta/Cofre (fotos, capturas e notas) e o Catálogo de Builds
//  da Forja de Micro-Aplicações (/apps/api).
// ───────────────────────────────────────────────────────────────────────────

export const CHAVE_STORAGE_TOKEN = "raven.macbunto.token"
export const TOKEN_PADRAO = "pBQe2mKD9nypF0z8epO3wap0TwsjY2bG"

export const ENDERECOS_MACBUNTO = [
  "http://192.168.15.42:8080",
  "http://100.81.143.32:8080",
]

export type AnexoGaveta = {
  nome: string
  mime: string
  bytes: number
}

export type ItemGaveta = {
  id: string
  ts: string
  tipo: "foto" | "nota" | "link" | string
  texto?: string
  url?: string
  anexo?: string | AnexoGaveta
  estado: "novo" | "lido" | string
}

export type ResultadoGaveta = {
  ok: boolean
  total: number
  itens: ItemGaveta[]
  erro?: string
}

export type AppBuild = {
  id: string
  nome: string
  descricao: string
  versao?: string
  atualizado_em?: string
  url?: string
  icone?: string
  tags?: string[]
}

export type ResultadoApps = {
  ok: boolean
  apps: AppBuild[]
  atualizado_em?: string
  erro?: string
}

export type EstadoMacbunto = {
  host: string
  uptime_s: number
  ram: { total_gb: number; livre_gb: number }
  disco: { total_gb: number; livre_gb: number; usado_pct?: number }
  tailscale_ip: string
  gaveta: {
    pendentes: number
    ultimo_ts: string | null
    ultimo_tipo: string | null
  }
}

let _baseUrlAtiva: string | null = null
let _ultimoSucessoTs = 0
const TTL_CACHE_URL_MS = 15000

export async function obterStatusMacbunto(): Promise<EstadoMacbunto | null> {
  const base = await resolverBaseMacbunto()
  if (!base) return null
  try {
    const resp = await fetch(`${base}/status`, { signal: AbortSignal.timeout(3000) })
    if (!resp.ok) return null
    return (await resp.json()) as EstadoMacbunto
  } catch {
    return null
  }
}

export function obterTokenMacbunto(): string {
  if (typeof window === "undefined" || !window.localStorage) {
    return TOKEN_PADRAO
  }
  const salvo =
    localStorage.getItem(CHAVE_STORAGE_TOKEN) ||
    localStorage.getItem("raven_macbunto_token")

  // Se o token salvo estiver vazio ou for o antigo placeholder de teste, atualiza para o verdadeiro
  if (!salvo || salvo === "x127bcf874744ab6ba2bb4936dca7b6c5") {
    localStorage.setItem(CHAVE_STORAGE_TOKEN, TOKEN_PADRAO)
    return TOKEN_PADRAO
  }
  return salvo
}

export function salvarTokenMacbunto(token: string): void {
  if (typeof window !== "undefined" && window.localStorage) {
    localStorage.setItem(CHAVE_STORAGE_TOKEN, token.trim())
  }
}

/** Descobre o endereço vivo do Macbunto (LAN local ou rede Tailscale). */
export async function resolverBaseMacbunto(forcar = false): Promise<string | null> {
  const agora = Date.now()
  if (!forcar && _baseUrlAtiva && agora - _ultimoSucessoTs < TTL_CACHE_URL_MS) {
    return _baseUrlAtiva
  }

  for (const base of ENDERECOS_MACBUNTO) {
    try {
      const resp = await fetch(`${base}/status`, {
        method: "GET",
        signal: AbortSignal.timeout(2500),
      })
      if (resp.ok) {
        _baseUrlAtiva = base
        _ultimoSucessoTs = agora
        return base
      }
    } catch {
      // Tenta próximo nó da lista
    }
  }

  // Se ambos falharem mas tivermos um em cache recente, mantém como esperança
  return _baseUrlAtiva
}

/** Formata URL do anexo físico da Gaveta com passagem segura de token. */
export function formatarUrlAnexo(
  base: string,
  itemId: string,
  download = false,
): string {
  const token = obterTokenMacbunto()
  const sep = download ? "?download=1&token=" : "?token="
  return `${base}/entrada/${encodeURIComponent(itemId)}/anexo${sep}${encodeURIComponent(token)}`
}

/** Lista todos os itens do cofre / gaveta do Macbunto. */
export async function listarItensGaveta(estado?: string): Promise<ResultadoGaveta> {
  const base = await resolverBaseMacbunto()
  if (!base) {
    return { ok: false, total: 0, itens: [], erro: "Macbunto inacessível na LAN e Tailnet" }
  }

  const token = obterTokenMacbunto()
  const url = new URL(`${base}/entrada`)
  if (estado) url.searchParams.set("estado", estado)

  try {
    const resp = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "x-raven-token": token,
      },
      signal: AbortSignal.timeout(6000),
    })

    if (!resp.ok) {
      if (resp.status === 403) {
        return { ok: false, total: 0, itens: [], erro: "Token inválido (403 Proibido)" }
      }
      return { ok: false, total: 0, itens: [], erro: `HTTP ${resp.status}: Falha ao ler itens` }
    }

    const dados = await resp.json()
    return {
      ok: true,
      total: dados.total ?? (Array.isArray(dados.itens) ? dados.itens.length : 0),
      itens: Array.isArray(dados.itens) ? dados.itens : [],
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, total: 0, itens: [], erro: `Erro de rede: ${msg}` }
  }
}

/** Exclui um item da Gaveta permanentemente do SSD. */
export async function eliminarItemGaveta(id: string): Promise<boolean> {
  const base = await resolverBaseMacbunto()
  if (!base) return false

  const token = obterTokenMacbunto()
  try {
    const resp = await fetch(`${base}/entrada/eliminar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-raven-token": token,
      },
      body: JSON.stringify({ id }),
      signal: AbortSignal.timeout(5000),
    })

    if (resp.ok) return true

    // Fallback para rota DELETE REST direta
    const respDel = await fetch(`${base}/entrada/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: {
        "x-raven-token": token,
      },
      signal: AbortSignal.timeout(5000),
    })
    return respDel.ok
  } catch {
    return false
  }
}

/** Envia novo conteúdo, nota ou foto para a Gaveta. */
export async function enviarParaGaveta(payload: {
  tipo: string
  texto?: string
  url?: string
  anexo?: { nome: string; mime: string; base64?: string; dados?: string }
}): Promise<{ ok: boolean; id?: string; erro?: string }> {
  const base = await resolverBaseMacbunto()
  if (!base) return { ok: false, erro: "Macbunto inacessível na LAN e Tailnet" }

  const token = obterTokenMacbunto()
  const corpoParaEnviar: Record<string, unknown> = {
    tipo: payload.tipo,
    texto: payload.texto,
    url: payload.url,
  }

  if (payload.anexo) {
    const b64 = payload.anexo.dados || payload.anexo.base64 || ""
    corpoParaEnviar.anexo = {
      nome: payload.anexo.nome,
      mime: payload.anexo.mime,
      dados: b64,
      base64: b64,
    }
  }

  try {
    const resp = await fetch(`${base}/entrada`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-raven-token": token,
      },
      body: JSON.stringify(corpoParaEnviar),
      signal: AbortSignal.timeout(30000), // Fotos grandes podem levar alguns segundos
    })

    if (!resp.ok) {
      let msg = `HTTP ${resp.status}`
      try {
        const j = await resp.json()
        if (j.erro) msg = j.erro
      } catch {
        /* ignora falha de parse */
      }
      return { ok: false, erro: msg }
    }

    const resJson = await resp.json()
    return { ok: true, id: resJson.id }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, erro: msg }
  }
}

/** Consulta o catálogo de micro-aplicações da Forja (/apps/api). */
export async function listarAppsForja(): Promise<ResultadoApps> {
  const base = await resolverBaseMacbunto()
  if (!base) {
    return { ok: false, apps: [], erro: "Macbunto inacessível" }
  }

  try {
    const resp = await fetch(`${base}/apps/api`, {
      method: "GET",
      signal: AbortSignal.timeout(4000),
    })

    if (!resp.ok) {
      return { ok: false, apps: [], erro: `HTTP ${resp.status}` }
    }

    const dados = await resp.json()
    const listaApps: AppBuild[] = (dados.apps || []).map((app: AppBuild) => ({
      ...app,
      url: `${base}/apps/${app.id}/`,
    }))

    return {
      ok: true,
      apps: listaApps,
      atualizado_em: dados.atualizado_em,
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, apps: [], erro: msg }
  }
}

/** Elimina uma micro-aplicação / protótipo do SSD da Macbunto e do catálogo. */
export async function eliminarAppForja(
  id: string,
): Promise<{ ok: boolean; erro?: string }> {
  const base = await resolverBaseMacbunto()
  if (!base) return { ok: false, erro: "Macbunto inacessível" }

  const token = obterTokenMacbunto()
  const headers = {
    "Content-Type": "application/json",
    "x-raven-token": token,
  }

  // Tenta primeiro via DELETE /apps/:id
  try {
    const resp = await fetch(`${base}/apps/${id}`, {
      method: "DELETE",
      headers,
      signal: AbortSignal.timeout(10000),
    })

    if (resp.ok) {
      const resJson = await resp.json()
      return { ok: Boolean(resJson.ok) }
    }
  } catch {
    /* fallback para POST /eliminar caso o método DELETE seja barrado */
  }

  // Fallback seguro via POST /apps/:id/eliminar
  try {
    const respPost = await fetch(`${base}/apps/${id}/eliminar`, {
      method: "POST",
      headers,
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(10000),
    })

    if (!respPost.ok) {
      let msg = `HTTP ${respPost.status}`
      try {
        const j = await respPost.json()
        if (j.erro) msg = j.erro
      } catch {}
      return { ok: false, erro: msg }
    }

    const jPost = await respPost.json()
    return { ok: Boolean(jPost.ok) }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, erro: msg }
  }
}

export type ItemArquivoApp = {
  nome: string
  caminho: string
  pasta: boolean
  tamanho?: number
  ext?: string
  modificado_em?: string
}

export type ResultadoArquivosApp = {
  ok: boolean
  id?: string
  total_bytes?: number
  total_arquivos?: number
  pastas?: number
  itens?: ItemArquivoApp[]
  erro?: string
}

/** Obtém a árvore real de ficheiros e estrutura de uma micro-aplicação (/apps/:id/_arquivos). */
export async function obterArquivosAppForja(
  id: string,
): Promise<ResultadoArquivosApp> {
  const base = await resolverBaseMacbunto()
  if (!base) return { ok: false, erro: "Macbunto inacessível" }

  try {
    const resp = await fetch(`${base}/apps/${encodeURIComponent(id)}/_arquivos?cb=${Date.now()}`, {
      method: "GET",
      signal: AbortSignal.timeout(8000),
    })

    if (!resp.ok) {
      return { ok: false, erro: `HTTP ${resp.status}` }
    }

    const j = await resp.json()
    return {
      ok: true,
      id: j.id,
      total_bytes: j.total_bytes,
      total_arquivos: j.total_arquivos,
      pastas: j.pastas,
      itens: j.itens || [],
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, erro: msg }
  }
}
