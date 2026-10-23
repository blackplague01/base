/**
 * O CADEADO DA DASHBOARD (F4).
 *
 * O hub decide: o PC local está sempre aberto; um dispositivo remoto só entra
 * depois de mostrar o rosto. Trancado, a LAN só pode ver o estado e reconhecer
 * — ==o conteúdo não sai de uma porta trancada.==
 */
export async function estadoBloqueio(): Promise<boolean> {
  try {
    const r = await fetch("/api/bloqueio/estado")
    if (!r.ok) return true
    const d = (await r.json()) as { bloqueado?: boolean }
    return d.bloqueado !== false
  } catch {
    return true
  }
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
