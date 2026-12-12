// node --test src/paginas/arcade/escolha.test.ts   (ou: npm test)
// A escolha da sala não toca em rede: são regras puras, e por isso se provam.
import { describe, test } from "node:test"
import assert from "node:assert/strict"

import {
  MAQUINAS,
  fraseDePausa,
  listaDaMaquina,
  podeCarregar,
  recadoDaSala,
  romEscolhida,
} from "./escolha.ts"
import type { EstadoSala, RomSala, RomsSala } from "../salaMaquinas.ts"

const rom = (nome: string): RomSala => ({
  nome,
  bytes: 1024,
  modificado: "2026-10-28T00:00:00.000Z",
  origem: "roms/nes",
})

const catalogo: RomsSala = {
  snes: [rom("c.sfc")],
  gba: [rom("a.gba"), rom("b.gba")],
  n64: [rom("d.z64")],
  ps1: [rom("e.chd")],
}

const sala = (campos: Partial<EstadoSala> = {}): EstadoSala => ({
  ok: true,
  porta: 7801,
  corpo: "aberto",
  dono: "corpo-1",
  espelhos: 0,
  maquina: null,
  rom: null,
  fps: null,
  pausado: null,
  ecra_em: null,
  ultimo_corpo_em: null,
  silencio_ms: null,
  regra_do_silencio_ms: 25_000,
  ...campos,
})

describe("a lista de cartuchos", () => {
  test("há quatro máquinas na sala", () => {
    assert.deepEqual(
      MAQUINAS.map((m) => m.id),
      ["snes", "gba", "n64", "ps1"],
    )
  })

  test("sem relé, a lista é vazia — nunca rebenta", () => {
    assert.deepEqual(listaDaMaquina(null, "snes"), [])
  })

  test("cada máquina vê os seus", () => {
    assert.equal(listaDaMaquina(catalogo, "gba").length, 2)
    assert.deepEqual(
      listaDaMaquina(catalogo, "snes").map((r) => r.nome),
      ["c.sfc"],
    )
  })
})

describe("qual fica escolhida", () => {
  test("o que já estava, se existir", () => {
    assert.equal(romEscolhida(listaDaMaquina(catalogo, "gba"), "b.gba"), "b.gba")
  })

  test("um cartucho de outra máquina não fica escolhido", () => {
    assert.equal(romEscolhida(listaDaMaquina(catalogo, "snes"), "a.gba"), "c.sfc")
  })

  test("pasta vazia dá escolha vazia", () => {
    assert.equal(romEscolhida([], "a.gba"), "")
  })
})

describe("quando é que a sala aceita um cartucho", () => {
  test("sem corpo ligado, não aceita", () => {
    assert.equal(podeCarregar(sala({ corpo: "fechado" }), "snes", "c.sfc"), false)
  })

  test("sem relé, não aceita", () => {
    assert.equal(podeCarregar(null, "snes", "c.sfc"), false)
  })

  test("sem cartucho escolhido, não aceita", () => {
    assert.equal(podeCarregar(sala(), "snes", ""), false)
  })

  test("página vazia com corpo ligado, aceita", () => {
    assert.equal(podeCarregar(sala(), "snes", "c.sfc"), true)
  })

  test("o mesmo cartucho já a correr não se recarrega", () => {
    assert.equal(podeCarregar(sala({ maquina: "snes", rom: "c.sfc" }), "snes", "c.sfc"), false)
  })

  test("outro cartucho da mesma máquina recarrega", () => {
    assert.equal(podeCarregar(sala({ maquina: "gba", rom: "a.gba" }), "gba", "b.gba"), true)
  })
})

describe("as palavras da sala", () => {
  test("o botão de pausa diz o que vai fazer", () => {
    assert.equal(fraseDePausa(sala()), "pausar")
    assert.equal(fraseDePausa(sala({ pausado: true })), "retomar")
  })

  test("sem relé, o recado manda arrancá-lo", () => {
    const r = recadoDaSala(null)
    assert.equal(r.tom, "mau")
    assert.match(r.texto, /arrancar\.mjs/)
  })

  test("corpo calado não finge sala aberta", () => {
    const r = recadoDaSala(sala({ corpo: "fechado" }))
    assert.equal(r.tom, "mau")
    assert.match(r.texto, /ainda não falou/)
  })

  test("sala aberta sem cartucho pede um", () => {
    assert.match(recadoDaSala(sala()).texto, /escolhe um/)
  })

  test("com jogo a correr, diz a máquina e o cartucho", () => {
    const r = recadoDaSala(sala({ maquina: "snes", rom: "c.sfc", pausado: true }))
    assert.equal(r.tom, "bom")
    assert.match(r.texto, /SNES · c\.sfc · em pausa/)
  })
})
