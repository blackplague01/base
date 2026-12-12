// A SALA DAS MÁQUINAS — as decisões provadas sem relé e sem browser (2026-10-28).
//   node --test src/paginas/salaMaquinas.test.ts   (ou: npm test)
//
// O que se prova aqui: o resumo e a tabela dizem a VERDADE do que o relé
// respondeu — relé mudo, corpo ausente, máquina a correr, pausa — e nunca
// inventam estado nem escrevem «null» no ecrã.
import { test, describe } from "node:test"
import assert from "node:assert/strict"

import {
  contagemRoms,
  horaCurta,
  linhasSala,
  resumoSala,
  tamanhoLegivel,
  type EstadoSala,
  type RomsSala,
} from "./salaMaquinas.ts"

const BASE: EstadoSala = {
  ok: true,
  porta: 7801,
  corpo: "fechado",
  dono: null,
  espelhos: 0,
  maquina: null,
  rom: null,
  fps: null,
  pausado: null,
  ecra_em: null,
  ultimo_corpo_em: null,
  silencio_ms: null,
  regra_do_silencio_ms: 30_000,
}

describe("resumoSala", () => {
  test("sem relé, a sala diz-se fechada — nunca «a carregar»", () => {
    const r = resumoSala(null)
    assert.equal(r.aceso, false)
    assert.equal(r.titulo, "RELÉ FECHADO")
    assert.match(r.nota, /não responde/)
  })

  test("relé vivo mas sem corpo: sala fechada", () => {
    const r = resumoSala(BASE)
    assert.equal(r.aceso, false)
    assert.equal(r.titulo, "SALA FECHADA")
    assert.match(r.nota, /nada emula/)
  })

  test("corpo ligado mostra máquina e cartucho", () => {
    const r = resumoSala({
      ...BASE,
      corpo: "aberto",
      dono: "corpo-1",
      maquina: "nes",
      rom: "Beetlejuice (USA).nes",
    })
    assert.equal(r.aceso, true)
    assert.equal(r.titulo, "SALA ABERTA")
    assert.equal(r.nota, "NES · Beetlejuice (USA).nes")
  })

  test("em pausa, di-lo no resumo", () => {
    const r = resumoSala({ ...BASE, corpo: "aberto", maquina: "snes", rom: "x.sfc", pausado: true })
    assert.match(r.nota, /em pausa/)
  })
})

describe("linhasSala", () => {
  test("sem estado, sem linhas inventadas", () => {
    assert.deepEqual(linhasSala(null), [])
  })

  test("traduz o estado para português", () => {
    const l = linhasSala({
      ...BASE,
      corpo: "aberto",
      dono: "corpo-2",
      espelhos: 1,
      maquina: "nes",
      rom: "Conan (USA).nes",
      fps: 60,
      pausado: false,
      ecra_em: "2026-10-28T22:30:05.354Z",
    })
    const porRotulo = Object.fromEntries(l.map((x) => [x.rotulo, x.valor]))
    assert.equal(porRotulo.corpo, "ligado")
    assert.equal(porRotulo["quem emula"], "corpo-2")
    assert.equal(porRotulo.máquina, "NES")
    assert.equal(porRotulo.cartucho, "Conan (USA).nes")
    assert.equal(porRotulo.ritmo, "60 quadros/s")
    assert.equal(porRotulo.pausa, "não")
    assert.notEqual(porRotulo["último ecrã"], "—")
  })

  test("campos vazios ficam «—», não «null»", () => {
    const porRotulo = Object.fromEntries(linhasSala(BASE).map((x) => [x.rotulo, x.valor]))
    assert.equal(porRotulo.máquina, "—")
    assert.equal(porRotulo.cartucho, "—")
    assert.equal(porRotulo.espelhos, "nenhum")
    assert.equal(porRotulo.pausa, "—")
  })
})

describe("horaCurta", () => {
  test("sem data, um traço", () => {
    assert.equal(horaCurta(null), "—")
    assert.equal(horaCurta("amanhã"), "—")
  })
})

describe("tamanhoLegivel", () => {
  test("mede como se lê", () => {
    assert.equal(tamanhoLegivel(512), "512 B")
    assert.equal(tamanhoLegivel(131_088), "128 KB")
    assert.equal(tamanhoLegivel(4_194_304), "4,0 MB")
    assert.equal(tamanhoLegivel(0), "—")
  })
})

describe("contagemRoms", () => {
  test("soma as máquinas", () => {
    const r: RomsSala = {
      nes: [{ nome: "a.nes", bytes: 1, modificado: "", origem: "nes" }],
      snes: [
        { nome: "b.sfc", bytes: 2, modificado: "", origem: "snes" },
        { nome: "c.sfc", bytes: 3, modificado: "", origem: "snes" },
      ],
      gba: [{ nome: "d.gba", bytes: 4, modificado: "", origem: "gba" }],
      n64: [],
      ps1: [],
    }
    assert.deepEqual(contagemRoms(r), { snes: 2, gba: 1, n64: 0, ps1: 0, nes: 1, total: 4 })
    assert.deepEqual(contagemRoms(null), { snes: 0, gba: 0, n64: 0, ps1: 0, nes: 0, total: 0 })
  })
})
