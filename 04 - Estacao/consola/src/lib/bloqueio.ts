/**
 * O CADEADO DA DASHBOARD (F4).
 *
 * O hub decide: o PC local está sempre aberto; um dispositivo remoto só entra
 * depois de mostrar o rosto. Trancado, a LAN só pode ver o estado e reconhecer
 * — ==o conteúdo não sai de uma porta trancada.==
 *
 * TRÊS RESPOSTAS, NÃO DUAS (2026-10-23): «trancado» e «não sei» são coisas
 * diferentes. Quando o hub está a reiniciar (o mordomo mata e reacende), o
 * proxy devolve 502 e a consola ficava trancada para sempre num cadeado que
 * nenhum rosto abria. ==A porta continua fechada — mas agora sabe-se que é
 * ausência do hub, não uma tranca, e ela própria volta a bater à porta.==
 */
export type EstadoCadeado = "aberto" | "trancado" | "sem-hub"

const dormir = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

// As tentativas cabem dentro de um reinício do hub: 0 + 400 + 1000 + 2200 ms.
const ESPERAS_MS = [0, 400, 1000, 2200]

export async function estadoBloqueio(): Promise<EstadoCadeado> {
  for (const espera of ESPERAS_MS) {
    if (espera > 0) await dormir(espera)
    try {
      // O hub responde sempre 200 aqui — mesmo trancado (é a rota que a LAN
      // pode ver). Qualquer outra coisa é ausência dele, não tranca.
      const r = await fetch("/api/bloqueio/estado", { cache: "no-store" })
      if (!r.ok) continue
      const d = (await r.json()) as { bloqueado?: boolean }
      return d.bloqueado === false ? "aberto" : "trancado"
    } catch {
      /* rede em baixo (hub a reiniciar) — tenta outra vez */
    }
  }
  return "sem-hub"
}

export async function bloquearAgora(): Promise<boolean> {
  try {
    const r = await fetch("/api/bloqueio/bloquear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origem: "consola" }),
    })
    return r.ok
  } catch {
    return false
  }
}

/** A válvula do PC: liberta os dispositivos por 15 min, sem rosto. */
export async function liberarDispositivos(): Promise<boolean> {
  try {
    const r = await fetch("/api/bloqueio/liberar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origem: "consola" }),
    })
    return r.ok
  } catch {
    return false
  }
}
