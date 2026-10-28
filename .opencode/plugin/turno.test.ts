// turno.test.ts — a Fase 4b provada sem opencode e sem browser (2026-10-28).
//   node --test ".opencode/plugin/turno.test.ts"
//
// O que se prova aqui:
// 1. A mediana é uma mediana (par, ímpar, vazia, com lixo).
// 2. Uma amostra impossível (fim antes do início) NÃO entra no canal.
// 3. O tamanho acompanha o tempo: ms/100 chars é `null` quando não há caracteres.
// 4. A mesma mensagem substitui-se em vez de duplicar; o teto de 30 corta os velhos.
// 5. Um `canal_turnos.json` torto não derruba quem o lê.
import { test } from "node:test"
import assert from "node:assert/strict"

import {
  LIMITE_AMOSTRAS,
  calcular,
  juntarAmostra,
  lerCanal,
  mediana,
  resumir,
  type AmostraTurno,
} from "./turno.ts"

const amostra = (mensagem: string, total: number, extra: Partial<AmostraTurno> = {}): AmostraTurno => ({
  ts: "2026-10-28T17:00:00.000Z",
  sessao: "ses_1",
  mensagem,
  total_ms: total,
  chars: 100,
  ms_por_100_chars: total,
  ...extra,
})

test("a mediana é uma mediana", () => {
  assert.equal(mediana([]), null)
  assert.equal(mediana([5]), 5)
  assert.equal(mediana([3, 1, 2]), 2)
  assert.equal(mediana([1, 2, 3, 4]), 2.5)
  assert.equal(mediana([10, Number.NaN, 20]), 15)
})

test("uma amostra impossível não entra no canal", () => {
  assert.equal(calcular("m1", "s", 2000, 1000, 50), null)
  assert.equal(calcular("", "s", 1000, 2000, 50), null)
  assert.equal(calcular("m1", "s", Number.NaN, 2000, 50), null)
})

test("o tamanho acompanha o tempo", () => {
  const a = calcular("m1", "s", 1000, 3000, 400)
  assert.ok(a)
  assert.equal(a.total_ms, 2000)
  assert.equal(a.chars, 400)
  assert.equal(a.ms_por_100_chars, 500)

  const semChars = calcular("m2", "s", 1000, 3000, 0)
  assert.ok(semChars)
  assert.equal(semChars.chars, 0)
  assert.equal(semChars.ms_por_100_chars, null)
})

test("a mesma mensagem substitui-se; o teto corta os velhos", () => {
  let canal: AmostraTurno[] = []
  canal = juntarAmostra(canal, amostra("m1", 1000))
  canal = juntarAmostra(canal, amostra("m2", 2000))
  canal = juntarAmostra(canal, amostra("m1", 3000))
  assert.equal(canal.length, 2)
  assert.equal(canal.find((a) => a.mensagem === "m1")?.total_ms, 3000)

  let cheio: AmostraTurno[] = []
  for (let i = 0; i < LIMITE_AMOSTRAS + 5; i += 1) cheio = juntarAmostra(cheio, amostra(`m${i}`, i))
  assert.equal(cheio.length, LIMITE_AMOSTRAS)
  assert.equal(cheio[0].mensagem, "m5")
  assert.equal(cheio[cheio.length - 1].mensagem, `m${LIMITE_AMOSTRAS + 4}`)
})

test("uma amostra vazia não entra", () => {
  const canal = juntarAmostra([amostra("m1", 1000)], amostra("", 500))
  assert.equal(canal.length, 1)
})

test("o resumo de um canal vazio não inventa zeros", () => {
  const r = resumir([])
  assert.equal(r.n, 0)
  assert.equal(r.mediana_ms, null)
  assert.equal(r.melhor_ms, null)
  assert.equal(r.ultima, null)
})

test("o resumo mede o que existe", () => {
  const r = resumir([amostra("m1", 1000), amostra("m2", 3000), amostra("m3", 2000)])
  assert.equal(r.n, 3)
  assert.equal(r.mediana_ms, 2000)
  assert.equal(r.melhor_ms, 1000)
  assert.equal(r.pior_ms, 3000)
  assert.equal(r.ultima?.mensagem, "m3")
})

test("um canal torto não derruba quem o lê", () => {
  assert.deepEqual(lerCanal(null), [])
  assert.deepEqual(lerCanal("lixo"), [])
  assert.deepEqual(lerCanal({ amostras: "não é lista" }), [])
  const lido = lerCanal({
    amostras: [amostra("m1", 1000), { sem: "mensagem" }, null, { mensagem: "m2", total_ms: "x" }],
  })
  assert.equal(lido.length, 1)
  assert.equal(lido[0].mensagem, "m1")
})
