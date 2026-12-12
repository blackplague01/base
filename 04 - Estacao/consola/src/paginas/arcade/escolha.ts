// ───────────────────────────────────────────────────────────────────────────
//  A ESCOLHA DA SALA — as regras puras de #/arcade (sem React, testáveis).
//
//  Três perguntas e nada mais: que cartuchos há nesta máquina, qual se leva ao
//  corpo, e se a sala pode agora aceitar uma ordem. ==A resposta nunca é
//  inventada: vem do /health e do /api/roms, e sem eles diz-se «fechada».==
// ───────────────────────────────────────────────────────────────────────────

import type { EstadoSala, MaquinaSala, RomSala, RomsSala } from "../salaMaquinas"

export const MAQUINAS: { id: MaquinaSala; nome: string }[] = [
  { id: "snes", nome: "SNES" },
  { id: "gba", nome: "GBA" },
  { id: "n64", nome: "N64" },
  { id: "ps1", nome: "PS1" },
]

/** Os cartuchos de uma máquina — nunca undefined, para a lista não rebentar. */
export function listaDaMaquina(roms: RomsSala | null, maquina: MaquinaSala): RomSala[] {
  if (!roms) return []
  const lista = roms[maquina]
  return Array.isArray(lista) ? lista : []
}

/**
 * Qual deve estar escolhida: a que já lá está (se existir nesta máquina), senão
 * a primeira. Devolve "" quando a pasta está vazia — e a consola diz «pastas
 * vazias» em vez de um selector sem opções.
 */
export function romEscolhida(lista: RomSala[], actual: string | null): string {
  if (!lista.length) return ""
  if (actual && lista.some((r) => r.nome === actual)) return actual
  return lista[0].nome
}

/**
 * A sala só aceita um cartucho quando há corpo ligado e ele já deu o gesto
 * («ligar»). Sem isso o relé responde com o motivo — mas é melhor saber-se
 * antes de carregar no botão.
 */
export function podeCarregar(sala: EstadoSala | null, maquina: MaquinaSala, rom: string): boolean {
  if (!sala || sala.corpo !== "aberto") return false
  if (!rom) return false
  if (sala.maquina !== maquina) return true
  return sala.rom !== rom // já está lá o mesmo cartucho: não se recarrega
}

/** O que o botão diz, para não haver dois botões iguais com nomes diferentes. */
export function fraseDePausa(sala: EstadoSala | null): string {
  return sala?.pausado ? "retomar" : "pausar"
}

/** Uma linha honesta sobre o estado da sala, em português de gente. */
export function recadoDaSala(sala: EstadoSala | null): { tom: "bom" | "mau"; texto: string } {
  if (!sala) {
    return {
      tom: "mau",
      texto:
        "o relé da sala não responde — arranca-o com «node arrancar.mjs» em 04 - Estacao/arcade",
    }
  }
  if (sala.corpo !== "aberto") {
    return {
      tom: "mau",
      texto: "esta janela é o corpo e ainda não falou com o relé — espera um instante ou recarrega",
    }
  }
  if (!sala.maquina) return { tom: "bom", texto: "corpo ligado, sem cartucho — escolhe um e carrega" }
  const pausa = sala.pausado ? " · em pausa" : ""
  return { tom: "bom", texto: `${sala.maquina.toUpperCase()} · ${sala.rom ?? "—"}${pausa}` }
}
