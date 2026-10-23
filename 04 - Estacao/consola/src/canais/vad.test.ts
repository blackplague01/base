// Testes da decisão de barge-in (sem DOM, sem microfone).
//   node --test src/canais/vad.test.ts   (ou: npm run test)
import { test } from "node:test"
import assert from "node:assert/strict"
import { deveAceitarTranscricao } from "./vad.ts"

test("sem a Raven a falar, tudo se aceita", () => {
  assert.equal(deveAceitarTranscricao(false, false, false), true)
  assert.equal(deveAceitarTranscricao(false, true, false), true)
})

test("com a Raven a falar e sem VAD, ignora (comportamento antigo e seguro)", () => {
  assert.equal(deveAceitarTranscricao(true, false, false), false)
  assert.equal(deveAceitarTranscricao(true, false, true), false)
})

test("com a Raven a falar e o utilizador a falar, aceita (barge-in)", () => {
  assert.equal(deveAceitarTranscricao(true, true, true), true)
})

test("com a Raven a falar e o VAD em silêncio, ignora (é eco)", () => {
  assert.equal(deveAceitarTranscricao(true, true, false), false)
})
