/**
 * Higieniza o nome para identificador técnico canônico [a-z0-9_].
 * Remove acentos, caracteres especiais, múltiplos underscores e espaços.
 */
export function higienizarNomeGesto(valor: string): string {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
}
