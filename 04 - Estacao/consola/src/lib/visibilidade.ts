/**
 * Visibilidade da janela. A consola faz polling e anima vários canvas; quando
 * a aba está escondida (outro separador, iPad bloqueado, janela minimizada)
 * não há razão para gastar CPU nem rede. Uma função só, para todos usarem a
 * mesma regra — e para o comportamento ser fácil de provar.
 */
export function documentoVisivel(): boolean {
  if (typeof document === "undefined") return true
  return !document.hidden
}
