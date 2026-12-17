import assert from "node:assert/strict"
import { test } from "node:test"

import { MAX_ABAS, abasDeConversa, type SessaoAba } from "./abasDeConversa.ts"

const sess = (id: string, tocada: number, extra: Partial<SessaoAba> = {}): SessaoAba => ({
  id,
  titulo: `Conversa ${id}`,
  tocada,
  ...extra,
})

test("há sempre seis abas quando há conversas suficientes", () => {
  const sessoes = [sess("a", 1), sess("b", 2), sess("c", 3), sess("d", 4), sess("e", 5), sess("f", 6), sess("g", 7)]
  const abas = abasDeConversa(sessoes, {}, "g")
  assert.equal(abas.length, MAX_ABAS)
  // A viva já está entre as recentes e o lugar foi preenchido por outra.
  assert.equal(abas[0]?.id, "g")
  assert.deepEqual(
    abas.map((a) => a.id),
    ["g", "f", "e", "d", "c", "b"],
  )
})

test("as três fixadas entram primeiro, as mais recentes delas", () => {
  const sessoes = [sess("a", 10), sess("b", 20), sess("c", 30), sess("d", 40), sess("e", 50)]
  const abas = abasDeConversa(sessoes, { a: true, b: true, c: true, d: true }, "e")
  assert.deepEqual(
    abas.slice(0, 3).map((a) => a.id),
    ["d", "c", "b"],
  )
  assert.equal(abas.find((a) => a.id === "d")?.fixada, true)
})

test("só três pins ocupam a linha, mesmo havendo mais", () => {
  const sessoes = [sess("a", 10), sess("b", 20), sess("c", 30), sess("d", 40), sess("e", 50), sess("f", 60)]
  const pins = { a: true, b: true, c: true, d: true, e: true, f: true }
  const abas = abasDeConversa(sessoes, pins, "f")
  assert.equal(abas.length, MAX_ABAS)
  // A zona de pins (as três primeiras) são as mais recentes delas.
  assert.deepEqual(
    abas.slice(0, 3).map((a) => a.id),
    ["f", "e", "d"],
  )
  // `fixada` é o facto (é pin), não a zona: o resto completa por recência.
  assert.equal(abas.filter((a) => a.fixada).length, MAX_ABAS)
})

test("arquivadas nunca aparecem", () => {
  const sessoes = [sess("a", 10, { arquivada: 1 }), sess("b", 20), sess("c", 30)]
  const abas = abasDeConversa(sessoes, { a: true }, "c")
  assert.equal(abas.some((x) => x.id === "a"), false)
})

test("a conversa aberta entra mesmo fora da seleção", () => {
  const sessoes = [sess("a", 10), sess("b", 20), sess("c", 30), sess("d", 40), sess("e", 50), sess("f", 60)]
  const abas = abasDeConversa(sessoes, {}, "f", "a")
  assert.equal(abas.length, MAX_ABAS)
  assert.ok(abas.some((x) => x.id === "a"))
  assert.ok(abas.some((x) => x.id === "f"))
})

test("a viva muda sem mexer na ordem: só o ponto muda de sítio", () => {
  const sessoes = [sess("a", 10), sess("b", 20), sess("c", 30)]
  const antes = abasDeConversa(sessoes, {}, "c").map((x) => x.id)
  const depois = abasDeConversa(sessoes, {}, "b")
  assert.deepEqual(
    depois.map((x) => x.id),
    antes,
  )
  assert.equal(depois.find((x) => x.viva)?.id, "b")
})

test("sem sessões não inventa abas", () => {
  assert.deepEqual(abasDeConversa([], {}, ""), [])
  assert.deepEqual(abasDeConversa(null, null, ""), [])
})

test("a viva que o hub ainda não lista entra na mesma", () => {
  const sessoes = [sess("a", 10), sess("b", 20)]
  const abas = abasDeConversa(sessoes, {}, "ses_nova")
  assert.ok(abas.some((x) => x.id === "ses_nova"))
  assert.equal(abas.find((x) => x.id === "ses_nova")?.titulo, "ses_nova".slice(0, 11))
})

test("corridas automáticas do hub não entram nas abas", () => {
  // Perfil medido: título automático + vida curta (< 60 s).
  const corrida = sess("g1", 100_030, {
    titulo: "New session - 2026-12-17T17:58:37.614Z",
    criada: 100_000,
  })
  // Marca definitiva do plugin: o batismo «goblin: …».
  const batizada = sess("g2", 50, { titulo: "goblin: quais os chamados abertos?" })
  const abas = abasDeConversa([corrida, batizada, sess("a", 10)], {}, "a")
  assert.deepEqual(
    abas.map((x) => x.id),
    ["a"],
  )
})

test("uma conversa curta com título automático mas ainda viva mostra-se", () => {
  const viva = sess("v", 100_030, {
    titulo: "New session - 2026-12-17T17:58:37.614Z",
    criada: 100_000,
  })
  const abas = abasDeConversa([viva], {}, "v")
  assert.equal(abas[0]?.id, "v")
  assert.equal(abas[0]?.titulo, "New session - 2026-12-17T17:58:37.614Z")
})
