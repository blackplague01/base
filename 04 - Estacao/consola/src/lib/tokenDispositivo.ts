/**
 * O TOKEN DO DISPOSITIVO (o iPad).
 *
 * O hub já não confia em qualquer pedido que venha do proxy do Vite: ou é o PC
 * (local), ou é um dispositivo que **prova quem é**. O pareamento faz-se UMA
 * vez: o PC mostra um link `?token=…`; o iPad abre-o, guarda o token e passa a
 * mandá-lo num cookie em todos os pedidos (fetch e SSE, automaticamente).
 *
 * ==O iPad nunca leva a chave que manda no hub — leva a chave DELE.==
 */
const CHAVE = "raven_dispositivo"
const COOKIE = "raven_dispositivo"

function guardar(t: string): void {
  try {
    localStorage.setItem(CHAVE, t)
  } catch {
    /* sem storage: o cookie ainda pode funcionar nesta sessão */
  }
  const maxAge = 60 * 60 * 24 * 365
  document.cookie = `${COOKIE}=${encodeURIComponent(t)}; path=/; max-age=${maxAge}; SameSite=Lax`
}

/** Chamado UMA vez no arranque: lê `?token=`, guarda-o e limpa o URL. */
export function inicializarTokenDispositivo(): void {
  try {
    const url = new URL(window.location.href)
    const daUrl = url.searchParams.get("token")
    if (daUrl) {
      guardar(daUrl)
      url.searchParams.delete("token")
      window.history.replaceState({}, "", url.pathname + url.search + url.hash)
      return
    }
    const guardado = localStorage.getItem(CHAVE)
    if (guardado) guardar(guardado)
  } catch {
    /* nunca impede a consola de arrancar */
  }
}
