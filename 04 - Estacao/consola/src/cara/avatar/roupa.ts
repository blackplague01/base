// ────────────────────────────────────────────────────────────────────────────
//  ROUPA — o manifesto do modelo definitivo
//
//  O export do VRoid FUNDE as malhas: o corpo, o cabelo e a roupa ficam no
//  mesmo `Body (merged)`, com materiais separados. Esconder a malha esconderia
//  a pele também; por isso a roupa é identificada por MATERIAL.
//
//  NÃO há guarda-roupa (plano §9.2): um modelo só, o traje é parte do VRM.
//  A lista serve só para o toggle **Traje/Livre** da consola: esconder ou
//  mostrar a peça que o modelo já traz.
// ────────────────────────────────────────────────────────────────────────────

/** Nomes-base dos materiais de roupa (sem o sufixo " (Instance)" do three). */
export const MATERIAIS_ROUPA = [
  // Modelo raven v1.1 / raven_oficial (2026-10-22..27): traje íntimo, traje corpo inteiro e calçado.
  "N00_010_01_Onepiece_00_CLOTH",
  "N00_010_01_Onepiece_00_CLOTH_01",
  "N00_010_01_Onepiece_00_CLOTH_02",
  "N00_008_01_Shoes_01_CLOTH",
]

/** O three acrescenta " (Instance)" ao nome do material; o manifesto é o nome-base. */
export function normalizarMaterial(nome: string): string {
  return (nome || "")
    .replace(/\s*\(Instance\)/gi, "")
    .replace(/\s*\(Outline\)/gi, "")
    .trim()
}

/** Este material é roupa?
 * Reconhece tanto o manifesto explícito quanto qualquer peça padrão exportada pelo VRoid Studio
 * (*_CLOTH, *_Shoes, *_Accessory), garantindo que re-exportações com roupas diferentes funcionem sem quebrar.
 */
export function ehRoupa(nome: string): boolean {
  const norm = normalizarMaterial(nome)
  return (
    MATERIAIS_ROUPA.includes(norm) ||
    norm.includes("_CLOTH") ||
    norm.includes("_Shoes") ||
    norm.includes("_Accessory")
  )
}
