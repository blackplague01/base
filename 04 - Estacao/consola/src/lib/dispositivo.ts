/**
 * Descreve o aparelho que abre a consola, a partir do que o browser deixa ver.
 *
 * O iPadOS moderno pede o sítio de SECRETÁRIA e disfarça-se de «Macintosh; Intel
 * Mac OS X 10_15_7» — uma versão FALSA, que a Apple repete em todo o iPad. O
 * desempate honesto é o TOQUE: ==um iPad tem dedos; um Mac, zero.== E a versão
 * real não se lê dali; lê-se do Safari (`Version/x`), que a acompanha.
 */
export type DescricaoDispositivo = {
  nome: string
  dispositivo: string
  agente: string
  ecra: string
  idioma: string
}

function tamanhoEcra(): string {
  if (typeof window === "undefined" || !window.screen) return ""
  return `${window.screen.width}×${window.screen.height}`
}

export function descreverDispositivo(): DescricaoDispositivo {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : ""
  const toque = typeof navigator !== "undefined" ? navigator.maxTouchPoints || 0 : 0
  const idioma = typeof navigator !== "undefined" ? navigator.language || "" : ""
  const ecra = tamanhoEcra()
  const base = { agente: ua, ecra, idioma }

  // iPad — o disfarce: se diz "Macintosh" mas RESPONDE AO TOQUE, é iPad.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && toque > 1)) {
    const v = ua.match(/Version\/([0-9.]+)/)
    return { nome: "iPad", dispositivo: v ? `iPadOS ${v[1]}` : "iPad", ...base }
  }
  if (/iPhone/.test(ua)) {
    const v = ua.match(/CPU iPhone OS ([0-9_]+)/)
    return { nome: "iPhone", dispositivo: v ? `iOS ${v[1].replace(/_/g, ".")}` : "iPhone", ...base }
  }
  if (/Android/.test(ua)) {
    const v = ua.match(/Android ([0-9.]+)/)
    return { nome: "Android", dispositivo: v ? `Android ${v[1]}` : "Android", ...base }
  }
  if (/Windows/.test(ua)) {
    const v = ua.match(/Windows NT ([0-9.]+)/)
    return { nome: "Windows", dispositivo: v ? `Windows ${v[1]}` : "Windows", ...base }
  }
  if (/Macintosh/.test(ua)) {
    const v = ua.match(/Mac OS X ([0-9_]+)/)
    return { nome: "Mac", dispositivo: v ? `macOS ${v[1].replace(/_/g, ".")}` : "Mac", ...base }
  }
  if (/Linux/.test(ua)) return { nome: "Linux", dispositivo: "Linux", ...base }

  return { nome: "Desconhecido", dispositivo: "Desconhecido", ...base }
}

/**
 * A FICHA que o observador REPORTA ao hub — ==o que o browser expõe, sem
 * inventar.== Cada campo é "feature-detected": o Safari não dá uns que o Chrome
 * dá (RAM, bateria, GPU às vezes), e um campo ausente é a verdade, não um zero.
 *
 * É o inverso do `mostrar`: aqui o iPad **fala de si** e o Blackplague vê.
 */
export async function fichaDispositivo(): Promise<Record<string, unknown>> {
  const f: Record<string, unknown> = {}
  try {
    f.nucleos = navigator.hardwareConcurrency ?? null
    f.memoria_gb = (navigator as { deviceMemory?: number }).deviceMemory ?? null
    f.idioma = navigator.language || null
    f.idiomas = navigator.languages ? navigator.languages.join(", ") : null
    f.plataforma = navigator.platform || null
    f.toques = navigator.maxTouchPoints
    f.online = navigator.onLine
    f.ecra = `${screen.width}x${screen.height} @${devicePixelRatio}x · ${screen.colorDepth}bit`
    f.orientacao = screen.orientation ? screen.orientation.type : null
    f.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    f.contexto_seguro = window.isSecureContext
    f.pwa =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches
  } catch {
    /* o que não se pode ler, não se inventa */
  }
  try {
    const e = navigator.storage ? await navigator.storage.estimate() : null
    if (e) {
      f.storage = {
        quota_gb: +((e.quota || 0) / 1e9).toFixed(1),
        uso_mb: +((e.usage || 0) / 1e6).toFixed(1),
      }
    }
  } catch {
    /* */
  }
  try {
    const c = (navigator as { connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean } }).connection
    if (c) {
      f.ligacao = {
        tipo: c.effectiveType ?? null,
        down_mbps: c.downlink ?? null,
        rtt_ms: c.rtt ?? null,
        guardar_dados: c.saveData ?? null,
      }
    }
  } catch {
    /* */
  }
  try {
    const gl = document.createElement("canvas").getContext("webgl")
    const ext = gl ? gl.getExtension("WEBGL_debug_renderer_info") : null
    if (gl && ext) f.gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
  } catch {
    /* */
  }
  try {
    const ds = navigator.mediaDevices ? await navigator.mediaDevices.enumerateDevices() : null
    if (ds) {
      const porTipo: Record<string, number> = {}
      for (const d of ds) porTipo[d.kind] = (porTipo[d.kind] || 0) + 1
      f.dispositivos = porTipo
    }
  } catch {
    /* */
  }
  try {
    const b = await (navigator as { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery?.()
    if (b) f.bateria = { pct: Math.round(b.level * 100), a_carregar: b.charging }
  } catch {
    /* */
  }
  return f
}
