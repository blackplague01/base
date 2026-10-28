/**
 * O GESTO É DA RESPOSTA, NÃO DA FRASE (2026-10-25)
 *
 * A tag `[ANIM:]` / `[POSTURA:]` chega na RAIZ do evento da fala (o hub já a
 * extrai com `parsear_fala`). A consola, até aqui, só a aplicava quando a frase
 * que a transportava começava a tocar — e a fila da voz é deitada fora a cada
 * resposta nova (`AudioRaven.pararVoz`) e a cada interrupção. Resultado medido:
 * todos os gestos com `usos: 0` no manifesto, porque a tag vive no FIM das
 * minhas respostas longas e o fim nunca chegava a tocar.
 *
 * A correção é de contrato, não de remendo: ==o corpo não depende da boca.==
 * Lê-se o gesto do evento, dispara-se UMA vez por resposta (a chave é o
 * `part_id`), antes e independentemente do áudio.
 *
 * Puro de propósito: sem React, sem áudio, sem rede — testável.
 */

export type GestoDaResposta = { anim: string; postura: string }

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : ""
}

/**
 * A identidade de UMA resposta: o `part_id` (a fala do assistente) manda; o `id`
 * do evento é a reserva. Sem nenhum, o chamador usa o seu próprio fallback.
 */
export function chaveDaResposta(
  evento: { part_id?: unknown; id?: unknown } | null | undefined,
): string {
  return texto(evento?.part_id) || texto(evento?.id)
}

/**
 * O que o corpo faz no início de uma resposta. Devolve vazio quando não há
 * intenção — e nesse caso o corpo fica parado, que também fala.
 *
 * ==UMA POR FALA:== gesto e postura podem coexistir (o gesto é um clip, a
 * postura é uma base sustentada), mas nunca dois gestos.
 */
export function gestoDaResposta(
  evento: { anim?: unknown; postura?: unknown } | null | undefined,
): GestoDaResposta {
  return { anim: texto(evento?.anim), postura: texto(evento?.postura) }
}
