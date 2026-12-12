// ───────────────────────────────────────────────────────────────────────────
//  A SALA DAS MÁQUINAS — o fio da consola até ao relé (:7801).
//
//  O relé não emula: guarda o estado e leva ordens ao corpo (a página que
//  emula). Aqui só há duas coisas: ler o que a sala diz, e mandar uma ordem.
//  ==Nunca se inventa estado: se o relé não responder, a sala está fechada.==
//
//  Fala-se em absoluto (127.0.0.1:7801) porque o relé é um serviço à parte do
//  hub; em dev a consola está em :5173 e em produção no :8770 — os dois chegam
//  lá. O relé responde com CORS só a leitura.
// ───────────────────────────────────────────────────────────────────────────

/** Resolve dinamicamente o endereço do relé para funcionar no PC e na rede local (iPad/Observador). */
export function obterUrlSala(): string {
  if (typeof window !== "undefined" && window.location?.hostname) {
    const proto = window.location.protocol === "https:" ? "https:" : "http:"
    return `${proto}//${window.location.hostname}:7801`
  }
  return "http://127.0.0.1:7801"
}

export function obterWsSala(): string {
  if (typeof window !== "undefined" && window.location?.hostname) {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:"
    return `${proto}//${window.location.hostname}:7801/comando`
  }
  return "ws://127.0.0.1:7801/comando"
}

export const URL_SALA = obterUrlSala()
export const WS_SALA = obterWsSala()

export type MaquinaSala = "snes" | "gba" | "n64" | "ps1" | "nes"

export type EstadoSala = {
  ok: boolean
  versao?: string
  porta: number
  corpo: "aberto" | "fechado"
  dono: string | null
  espelhos: number
  maquina: MaquinaSala | null
  rom: string | null
  fps: number | null
  pausado: boolean | null
  ecra_em: string | null
  ultimo_corpo_em: string | null
  silencio_ms: number | null
  regra_do_silencio_ms: number
}

export type RomSala = {
  nome: string
  bytes: number
  modificado: string
  origem: string
}

export type RomsSala = {
  snes?: RomSala[]
  gba?: RomSala[]
  n64?: RomSala[]
  ps1?: RomSala[]
  nes?: RomSala[]
  [key: string]: RomSala[] | undefined
}

export type LinhaSala = { rotulo: string; valor: string }

const LIMITE_MS = 2500

async function comPrazo(url: string): Promise<Response> {
  const controlo = new AbortController()
  const t = setTimeout(() => controlo.abort(), LIMITE_MS)
  try {
    return await fetch(url, { signal: controlo.signal, cache: "no-store" })
  } finally {
    clearTimeout(t)
  }
}

/** Lê o estado da sala. Devolve null quando o relé não está à escuta. */
export async function lerSala(): Promise<EstadoSala | null> {
  try {
    const r = await comPrazo(`${obterUrlSala()}/health`)
    if (!r.ok) return null
    const dados = (await r.json()) as EstadoSala
    return dados && dados.ok ? dados : null
  } catch {
    return null
  }
}

/** Lê as ROMs do disco (pelo relé). Devolve null se não houver relé. */
export async function lerRomsSala(): Promise<RomsSala | null> {
  try {
    const r = await comPrazo(`${obterUrlSala()}/api/roms`)
    if (!r.ok) return null
    const dados = (await r.json()) as RomsSala
    return dados && typeof dados === "object" ? dados : null
  } catch {
    return null
  }
}

/**
 * Manda uma ordem ao relé (pausa, carregar…) e espera a resposta com o mesmo id.
 * Nunca lança: devolve sempre { ok, … } — a consola mostra o motivo, não um ecrã morto.
 */
export function comandoSala(
  tipo: string,
  campos: Record<string, unknown> = {},
  limiteMs = 8000,
): Promise<{ ok: boolean; erro?: string; [k: string]: unknown }> {
  const id = `consola-${Date.now()}-${Math.floor(Math.random() * 1e4)}`
  return new Promise((resolver) => {
    let ws: WebSocket
    try {
      ws = new WebSocket(obterWsSala())
    } catch (e) {
      resolver({ ok: false, erro: `não consegui abrir o canal: ${String(e)}` })
      return
    }
    const fim = (valor: { ok: boolean; erro?: string; [k: string]: unknown }) => {
      clearTimeout(t)
      try {
        ws.close()
      } catch {
        /* já fechado */
      }
      resolver(valor)
    }
    const t = setTimeout(() => fim({ ok: false, erro: "o relé não respondeu a tempo" }), limiteMs)
    ws.addEventListener("open", () => ws.send(JSON.stringify({ id, tipo, ...campos })))
    ws.addEventListener("message", (ev) => {
      try {
        const m = JSON.parse(String(ev.data))
        if (m?.id === id) fim(m)
      } catch {
        /* mensagem que não é nossa */
      }
    })
    ws.addEventListener("error", () =>
      fim({ ok: false, erro: "o relé não está à escuta — arranca-o com «npm run arrancar»" }),
    )
  })
}

/** «2,1 MB» — o que se lê de um tamanho. */
export function tamanhoLegivel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
}

/** O resumo de uma linha que vai no cabeçalho da secção. */
export function resumoSala(e: EstadoSala | null): {
  aceso: boolean
  titulo: string
  nota: string
} {
  if (!e) return { aceso: false, titulo: "RELÉ FECHADO", nota: "o serviço da sala não responde" }
  if (e.corpo !== "aberto") {
    return { aceso: false, titulo: "SALA FECHADA", nota: "sem corpo ligado — nada emula" }
  }
  const maquina = e.maquina ? e.maquina.toUpperCase() : "sem máquina"
  const rom = e.rom ?? "à espera do cartucho"
  const estadoPausa = e.pausado ? " · em pausa" : ""
  return { aceso: true, titulo: "SALA ABERTA", nota: `${maquina} · ${rom}${estadoPausa}` }
}

/** Os dados que se mostram na tabela, em português e sem lixo de motor. */
export function linhasSala(e: EstadoSala | null): LinhaSala[] {
  if (!e) return []
  return [
    { rotulo: "corpo", valor: e.corpo === "aberto" ? "ligado" : "fechado" },
    { rotulo: "quem emula", valor: e.dono ?? "—" },
    { rotulo: "espelhos", valor: e.espelhos === 0 ? "nenhum" : String(e.espelhos) },
    { rotulo: "máquina", valor: e.maquina ? e.maquina.toUpperCase() : "—" },
    { rotulo: "cartucho", valor: e.rom ?? "—" },
    { rotulo: "ritmo", valor: typeof e.fps === "number" ? `${e.fps} quadros/s` : "—" },
    { rotulo: "pausa", valor: e.pausado === null ? "—" : e.pausado ? "sim" : "não" },
    { rotulo: "último ecrã", valor: horaCurta(e.ecra_em) },
  ]
}

/** Hora HH:MM:SS de um instante ISO — ou «—». */
export function horaCurta(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

/** Quantas ROMs há em cada máquina. */
export function contagemRoms(r: RomsSala | null): {
  snes: number
  gba: number
  n64: number
  ps1: number
  nes: number
  total: number
} {
  const snes = r?.snes?.length ?? 0
  const gba = r?.gba?.length ?? 0
  const n64 = r?.n64?.length ?? 0
  const ps1 = r?.ps1?.length ?? 0
  const nes = r?.nes?.length ?? 0
  return { snes, gba, n64, ps1, nes, total: snes + gba + n64 + ps1 + nes }
}
