// O GESTO É DA RESPOSTA, NÃO DA FRASE (2026-10-25).
//   node --test src/cara/avatar/gestoDaResposta.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. O gesto e a postura saem da RAIZ do evento (sem depender da frase/fila).
// 2. A chave da resposta é estável: `part_id` manda, `id` é reserva, vazio sem eles.
// 3. Campos ausentes, nulos ou de outro tipo nunca rebentam (devolvem "").
// 4. A mesma resposta nunca dispara duas vezes quando o hub reenvia o evento.
import { test } from "node:test"
import assert from "node:assert/strict"

import { chaveDaResposta, gestoDaResposta } from "./gestoDaResposta.ts"

test("o gesto e a postura vêm da raiz do evento", () => {
  const g = gestoDaResposta({ anim: "saudacao", postura: "braco_dir=cintura" })
  assert.deepEqual(g, { anim: "saudacao", postura: "braco_dir=cintura" })
  // O evento real do hub traz a tag na raiz: `anim` é dela que a consola vive.
})

test("sem gesto não há intenção (o corpo parado também fala)", () => {
  assert.deepEqual(gestoDaResposta({}), { anim: "", postura: "" })
  assert.deepEqual(gestoDaResposta({ anim: "", postura: "" }), { anim: "", postura: "" })
  assert.deepEqual(gestoDaResposta(null), { anim: "", postura: "" })
  assert.deepEqual(gestoDaResposta(undefined), { anim: "", postura: "" })
})

test("valores estranhos não rebentam nem inventam gesto", () => {
  assert.deepEqual(gestoDaResposta({ anim: 42, postura: { a: 1 } }), { anim: "", postura: "" })
  assert.deepEqual(gestoDaResposta({ anim: "  saudacao  " }), { anim: "saudacao", postura: "" })
})

test("a chave da resposta é o part_id, com o id por reserva", () => {
  assert.equal(chaveDaResposta({ part_id: "prt_1", id: "1792" }), "prt_1")
  assert.equal(chaveDaResposta({ id: "1792" }), "1792")
  assert.equal(chaveDaResposta({ part_id: "  ", id: "1792" }), "1792")
  assert.equal(chaveDaResposta({}), "")
  assert.equal(chaveDaResposta(null), "")
})

test("a mesma resposta só se executa uma vez", () => {
  const feitos = new Set<string>()
  const evento = { part_id: "prt_x", anim: "saudacao" }
  const chave = chaveDaResposta(evento)
  assert.ok(chave.length > 0)
  assert.equal(feitos.has(chave), false)
  feitos.add(chave) // o App marca ao disparar
  assert.equal(feitos.has(chaveDaResposta({ ...evento })), true)
  // Outra resposta (outro part_id) é um gesto novo.
  assert.equal(feitos.has(chaveDaResposta({ part_id: "prt_y", anim: "saudacao" })), false)
})
