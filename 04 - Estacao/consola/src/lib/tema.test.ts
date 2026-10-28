import { test } from "node:test"
import assert from "node:assert/strict"

import {
  ajustarBrilho,
  normalizarHex,
  PRESETS_DARK,
  CONFIGURACAO_PADRAO,
} from "./tema.ts"

test("ajustarBrilho — clampa entre 0 e 255 e preserva formato hex", () => {
  // preto puro para cinza
  assert.equal(ajustarBrilho("#000000", 10), "#1a1a1a")
  // branco com saturação máxima não ultrapassa #ffffff
  assert.equal(ajustarBrilho("#ffffff", 20), "#ffffff")
  // escurecer cor
  assert.equal(ajustarBrilho("#ffffff", -50), "#808080")
  // hex de 3 caracteres
  assert.equal(ajustarBrilho("#fff", -50), "#808080")
})

test("normalizarHex — valida hex de 3 e 6 dígitos com fallback", () => {
  assert.equal(normalizarHex("#101010", "#000000"), "#101010")
  assert.equal(normalizarHex("#fff", "#000000"), "#ffffff")
  assert.equal(normalizarHex("invalido", "#123456"), "#123456")
  assert.equal(normalizarHex("   #FFC799   ", "#000000"), "#ffc799")
})

test("PRESETS_DARK — todos os presets contêm fundo, texto e acento válidos", () => {
  const ids = Object.keys(PRESETS_DARK)
  assert.ok(ids.length >= 6)

  for (const id of ids) {
    const p = PRESETS_DARK[id as keyof typeof PRESETS_DARK]
    assert.ok(p.nome.length > 0)
    assert.ok(/^#[0-9a-fA-F]{6}$/.test(p.cores.fundo), `${id} tem fundo hex válido`)
    assert.ok(/^#[0-9a-fA-F]{6}$/.test(p.cores.texto), `${id} tem texto hex válido`)
    assert.ok(/^#[0-9a-fA-F]{6}$/.test(p.cores.acento), `${id} tem acento hex válido`)
  }
})

test("CONFIGURACAO_PADRAO — preset default-dark corresponde à imagem de referência", () => {
  assert.equal(CONFIGURACAO_PADRAO.preset, "default-dark")
  assert.equal(CONFIGURACAO_PADRAO.cores.fundo, "#101010")
  assert.equal(CONFIGURACAO_PADRAO.cores.texto, "#ffffff")
  assert.equal(CONFIGURACAO_PADRAO.cores.acento, "#ffc799")
})
