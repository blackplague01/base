// ───────────────────────────────────────────────────────────────────────────
//  AVATAR CTL — a ponte entre a fala e o corpo
//
//  O avatar vive dentro do Canvas do R3F; a fala vive fora. Este é o fio
//  entre os dois: quando uma frase traz `[ANIM:pose_raven]`, o `App` pede aqui
//  o gesto, e o `VRMBusto` (que vive dentro do Canvas) toca-o.
//
//  Sem isto, o `anim` das frases morreria no evento.
// ───────────────────────────────────────────────────────────────────────────

/** Os gestos que o corpo resolve em código (sem ficheiro .vrma). */
export const GESTOS_PROCEDURAIS = ["olhar"] as const

type PedidoClip = (nome: string) => void
type PedidoGuardar = (nome: string, intencao?: string, gatilhos?: string) => Promise<boolean>

let pedido: PedidoClip | null = null
let pedidoPostura: ((texto: string) => void) | null = null
let pedidoGuardar: PedidoGuardar | null = null
let pedidoAprender: ((file: File) => Promise<number | null>) | null = null
let pedidoCancelarPose: (() => void) | null = null
let pedidoIdle: (() => void) | null = null
let listenerGestoExecutado: ((nome: string) => void) | null = null

export const avatarCtl = {
  /** O avatar registou-se (está montado). */
  registar(
    tocar: PedidoClip,
    voltarAoIdle: () => void,
    postura?: (texto: string) => void,
    guardar?: PedidoGuardar,
    aprender?: (file: File) => Promise<number | null>,
    cancelar?: () => void,
  ) {
    pedido = tocar
    pedidoIdle = voltarAoIdle
    pedidoPostura = postura ?? null
    pedidoGuardar = guardar ?? null
    pedidoAprender = aprender ?? null
    pedidoCancelarPose = cancelar ?? null
  },
  /** O avatar desmontou-se. */
  soltar() {
    pedido = null
    pedidoIdle = null
    pedidoPostura = null
    pedidoGuardar = null
    pedidoAprender = null
    pedidoCancelarPose = null
    listenerGestoExecutado = null
  },
  /** Configura um ouvinte para quando qualquer gesto for executado. */
  definirAoExecutarGesto(cb: ((nome: string) => void) | null) {
    listenerGestoExecutado = cb
  },
  /** Toca um gesto pelo nome (`olhar`, `pose_raven`…). Sem clip, não faz nada. */
  tocar(nome: string) {
    if (!nome) return
    pedido?.(nome)
    listenerGestoExecutado?.(nome)
  },
  /** Sustenta uma postura (`braco_dir=cintura, cabeca=inclinada_dir`). */
  postura(texto: string) {
    pedidoPostura?.(texto ?? "")
  },
  /** Grava a pose que está em cena como gesto (`<nome>.vrma` + memória + semântica). */
  guardarGesto(nome: string, intencao?: string, gatilhos?: string): Promise<boolean> {
    if (!pedidoGuardar) return Promise.resolve(false)
    return pedidoGuardar(nome, intencao, gatilhos)
  },
  /** Cancela uma pose em prévia e retorna ao repouso normal. */
  cancelarPose() {
    pedidoCancelarPose?.()
    pedidoIdle?.()
  },
  /** Lê a pose de uma imagem e aplica-a (devolve o nº de ossos, ou null). */
  aprenderDeImagem(file: File): Promise<number | null> {
    if (!pedidoAprender) return Promise.resolve(null)
    return pedidoAprender(file)
  },
  /** Limpa a postura (volta ao repouso). */
  limparPostura() {
    pedidoPostura?.("")
  },
  /** Volta ao clip de base. */
  idle() {
    pedidoIdle?.()
  },
}

// (DEV) o controlador vivo, para disparar gestos nas sondagens do browser.
if (import.meta.env?.DEV) {
  ;(window as unknown as { __RAVEN_AVATARCTL__?: unknown }).__RAVEN_AVATARCTL__ = avatarCtl
}
