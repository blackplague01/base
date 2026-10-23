import { useSyncExternalStore } from "react"

/**
 * Diálogos da consola. O browser tem `confirm`/`prompt`, mas o estilo nativo
 * quebra a estação e não deixa escolher uma pasta existente. Aqui o pedido é
 * um estado pequeno, com uma promessa: quem chama espera a resposta.
 *
 * O estado vive em `globalThis` para sobreviver ao HMR e a importações feitas
 * por módulos diferentes (App, Admin, DialogoHost) — todos falam com a mesma
 * fila. Em produção é um singleton normal; em desenvolvimento, não duplica.
 */

export type OpcaoDialogo = { valor: string; rotulo: string }

export type PedidoDialogo = {
  tipo: "confirmar" | "perguntar"
  titulo: string
  mensagem?: string
  valor?: string
  placeholder?: string
  confirmar?: string
  cancelar?: string
  perigo?: boolean
  opcoes?: OpcaoDialogo[]
}

type Resposta = boolean | string | null
type Estado = { pedido: PedidoDialogo | null }
type Loja = {
  estado: Estado
  resolver: ((r: Resposta) => void) | null
  ouvintes: Set<() => void>
}

const CHAVE_GLOBAL = "__raven_dialogo_v1"
const global = globalThis as typeof globalThis & { [CHAVE_GLOBAL]?: Loja }
const loja: Loja =
  global[CHAVE_GLOBAL] ??
  (global[CHAVE_GLOBAL] = {
    estado: { pedido: null },
    resolver: null,
    ouvintes: new Set(),
  })

function emitir() {
  for (const fn of loja.ouvintes) fn()
}

function assinar(fn: () => void) {
  loja.ouvintes.add(fn)
  return () => {
    loja.ouvintes.delete(fn)
  }
}

function snapshot(): Estado {
  return loja.estado
}

function abrir(pedido: PedidoDialogo): Promise<Resposta> {
  // Um pedido novo fecha o anterior como cancelado — nunca dois overlays.
  if (loja.resolver) {
    const anterior = loja.resolver
    loja.resolver = null
    anterior(null)
  }
  loja.estado = { pedido }
  emitir()
  return new Promise((resolve) => {
    loja.resolver = resolve
  })
}

/** Confirmação simples. Resolve `true` só se o utilizador confirmar. */
export function confirmar(opcoes: Omit<PedidoDialogo, "tipo">): Promise<boolean> {
  return abrir({ ...opcoes, tipo: "confirmar" }).then((r) => r === true)
}

/**
 * Pergunta com texto. Resolve `null` no cancelar e a string (mesmo vazia) no
 * confirmar — vazio é uma resposta válida (ex.: «sem pasta»).
 */
export function perguntar(opcoes: Omit<PedidoDialogo, "tipo">): Promise<string | null> {
  return abrir({ ...opcoes, tipo: "perguntar" }).then((r) =>
    typeof r === "string" ? r : null,
  )
}

export function responder(valor: Resposta) {
  const r = loja.resolver
  loja.resolver = null
  loja.estado = { pedido: null }
  emitir()
  r?.(valor)
}

export function useDialogo(): PedidoDialogo | null {
  return useSyncExternalStore(assinar, snapshot, snapshot).pedido
}
