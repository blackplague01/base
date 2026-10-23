// Testes das contas puras da fala (sem DOM, sem áudio).
//   node --test src/canais/fala.test.ts   (ou: npm run test)
import { test } from "node:test"
import assert from "node:assert/strict"
import {
  dividirFrases,
  limparParaVoz,
  normalizarTexto,
  picarEmFrases,
} from "./fala.ts"

test("limparParaVoz remove as tags internas", () => {
  const limpo = limparParaVoz("[INTENCAO:afeto] Ola, Elias. [SOUND:laughter]")
  assert.equal(limpo, "Ola, Elias.")
})

test("limparParaVoz remove a marcação de prosa", () => {
  const limpo = limparParaVoz("**termo** ==frase== `código`")
  assert.equal(limpo, "termo frase código")
})

test("limparParaVoz resolve as ligações do Palácio", () => {
  assert.equal(limparParaVoz("[[ala|Elias]] disse"), "Elias disse")
  assert.equal(limparParaVoz("[[ala]] disse"), "ala disse")
})

test("limparParaVoz preserva a pontuação", () => {
  assert.equal(limparParaVoz("Ola, Elias. Tudo bem?"), "Ola, Elias. Tudo bem?")
})

test("dividirFrases separa as frases completas do resto", () => {
  const { completas, resto } = dividirFrases("Ola, Elias. Tudo bem? E depois")
  assert.deepEqual(completas, ["Ola, Elias.", "Tudo bem?"])
  assert.equal(resto, "E depois")
})

test("dividirFrases devolve o resto quando não há pontuação", () => {
  const { completas, resto } = dividirFrases("sem ponto final")
  assert.deepEqual(completas, [])
  assert.equal(resto, "sem ponto final")
})

test("dividirFrases trata a elipse como uma frase só", () => {
  const { completas } = dividirFrases("Espera... agora sim.")
  assert.deepEqual(completas, ["Espera...", "agora sim."])
})

test("picarEmFrases respeita o limite e nunca corta palavras", () => {
  const frases = picarEmFrases("a ".repeat(400), 50)
  assert.ok(frases.length > 1)
  for (const f of frases) assert.ok(f.length <= 50)
  // nada de palavras partidas
  for (const f of frases) assert.equal(f.trim(), f)
})

test("picarEmFrases reagrupa frases pequenas", () => {
  const frases = picarEmFrases("Ola. Tudo bem? Sim.", 380)
  assert.deepEqual(frases, ["Ola. Tudo bem? Sim."])
})

test("normalizarTexto compara textos com e sem pontuação", () => {
  assert.equal(
    normalizarTexto("Ola, Elias!"),
    normalizarTexto("ola elias"),
  )
  assert.notEqual(normalizarTexto("Ola"), normalizarTexto("Adeus"))
})
