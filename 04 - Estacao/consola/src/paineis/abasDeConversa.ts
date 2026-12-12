// ───────────────────────────────────────────────────────────────────────────
//  ABAS DE CONVERSA — as seis que importam, no topo do chat
//
//  O problema (02/11): a única porta para trocar de conversa era a árvore, e a
//  árvore desaparece quando o corpo está de pé (`corpoAtivo ? <Avatar/> :
//  <ListaConversas/>`). Quem está a falar com o busto à frente não consegue
//  saltar de conversa sem a esconder.
//
//  A regra que o Criador fixou: ==3 fixadas + 2 mais recentes + a viva = 6==.
//  E cinco decisões que evitam que isto vire uma barra de abas de browser:
//   · a viva quase sempre já está entre as recentes — o lugar que sobra é
//     preenchido com a próxima recente, para nunca ficarem menos de 6;
//   · mais de 3 fixadas: só as 3 usadas por último (o resto vive na árvore);
//   · arquivadas nunca entram;
//   · a viva muda **sem mexer nas abas** — só o ponto acende (ver `viva` no
//     resultado; a ordem não depende dela);
//   · a conversa que estás a ler entra sempre, mesmo fora da seleção.
//
//  Função pura: entra lista, sai lista. Sem React.
// ───────────────────────────────────────────────────────────────────────────

export const MAX_ABAS = 6
export const MAX_FIXADAS = 3
export const MAX_RECENTES = 2

export type SessaoAba = {
  id?: string
  titulo?: string
  tocada?: number
  arquivada?: number
}

export type AbaConversa = {
  id: string
  titulo: string
  viva: boolean
  fixada: boolean
}

/**
 * As abas do topo do chat.
 *
 * @param sessoes   o registo do hub (`reg.sessoes`)
 * @param fixadas   os pins da consola (`fixadas[ses] = true`)
 * @param vivaId    a sessão que está a trabalhar agora
 * @param ativaId   a conversa aberta no chat (entra mesmo fora da seleção)
 */
export function abasDeConversa(
  sessoes: SessaoAba[] | null | undefined,
  fixadas: Record<string, boolean> | null | undefined,
  vivaId: string,
  ativaId = "",
  max = MAX_ABAS,
): AbaConversa[] {
  const pins = fixadas ?? {}
  const ordenadas = (Array.isArray(sessoes) ? sessoes : [])
    .filter((s): s is SessaoAba & { id: string } => Boolean(s?.id))
    .filter((s) => !s.arquivada)
    .sort((a, b) => (b.tocada ?? 0) - (a.tocada ?? 0))

  const escolhidas: string[] = []
  const entra = (id: string) => {
    if (!id || escolhidas.includes(id) || escolhidas.length >= max) return
    escolhidas.push(id)
  }

  const tituloDe = (id: string) => (ordenadas.find((s) => s.id === id)?.titulo ?? "").trim()

  // 1. As três fixadas mais recentemente usadas.
  for (const s of ordenadas) {
    if (escolhidas.length >= Math.min(MAX_FIXADAS, max)) break
    if (pins[s.id]) entra(s.id)
  }

  // 2. As duas mais recentes que não sejam já pins.
  let recentes = 0
  for (const s of ordenadas) {
    if (recentes >= MAX_RECENTES || escolhidas.length >= max) break
    if (escolhidas.includes(s.id)) continue
    escolhidas.push(s.id)
    recentes++
  }

  // 3. A viva, se ainda não estiver (mesmo que o hub ainda não a liste).
  entra(vivaId)

  // 4. A conversa que está aberta — nunca esconder a que se está a ler.
  entra(ativaId)

  // 5. Completar até `max` com as próximas recentes (o lugar que a viva
  //    deixou livre quando já estava entre as duas primeiras).
  for (const s of ordenadas) {
    if (escolhidas.length >= max) break
    entra(s.id)
  }

  return escolhidas.map((id) => ({
    id,
    titulo: tituloDe(id) || id.slice(0, 11),
    viva: id === vivaId,
    fixada: Boolean(pins[id]),
  }))
}
