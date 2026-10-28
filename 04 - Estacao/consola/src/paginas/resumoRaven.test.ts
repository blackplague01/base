// O RESUMO DO ALTAR provado sem browser (2026-10-28).
//   node --test src/paginas/resumoRaven.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. Antes de qualquer resposta do hub, o resumo é AUSÊNCIA — nunca zeros.
// 2. `mostrar`/`barra` traduzem ausência em «—» e barra vazia, não em 0%/100%.
// 3. Cada metade mede-se por si: manifesto caído não apaga a lucidez.
// 4. Números reais continuam a passar intactos (sem regressão do altar).
import { test } from "node:test"
import assert from "node:assert/strict"

import {
  SEM_MEDIDA,
  barra,
  frescura,
  mostrar,
  numero,
  resumoDe,
  temMedida,
  type Resumo,
} from "./resumoRaven.ts"

const CORPO = {
  catalogo: {
    saudacao: { usos: 8 },
    pose_raven: { usos: 3 },
    festa: { usos: 0 },
  },
}

const EVO = {
  evolucao: { insight_level: 5, affinity_points: 94 },
  insight_derivado: 5,
  marcos: 17,
  idade_dias: 0,
  evolucao_real: {
    homeostase: { integridade: 88, estado_vital: "integridade" },
    vontade: {
      iniciativas: [{ estado: "viva" }, { estado: "em_sandbox" }, { estado: "provada" }],
    },
  },
}

test("sem resposta do hub, o altar não tem medida nenhuma", () => {
  const r = resumoDe(null, null)
  assert.deepEqual(r, SEM_MEDIDA)
  assert.equal(temMedida(r), false)
})

test("sem medida, a tela mostra — e a barra não enche nada", () => {
  assert.equal(mostrar(null), "—")
  assert.equal(mostrar(0), "0")
  assert.equal(barra(null), 0)
  assert.equal(barra(94), 94)
  assert.equal(barra(140), 100)
  assert.equal(barra(1), 5)
})

test("o vazio não é zero: numero() devolve null", () => {
  assert.equal(numero(undefined), null)
  assert.equal(numero(null), null)
  assert.equal(numero(""), null)
  assert.equal(numero("abc"), null)
  assert.equal(numero(0), 0)
  assert.equal(numero("7"), 7)
})

test("as duas metades são medidas por si", () => {
  const soEvo = resumoDe(null, EVO)
  assert.equal(soEvo.gestos, null, "sem manifesto, os gestos não são medidos")
  assert.equal(soEvo.execucoes, null)
  assert.equal(soEvo.lucidez, 5, "a caderneta respondeu: a lucidez é verdadeira")
  assert.equal(soEvo.marcos, 17)
  assert.equal(temMedida(soEvo), true)

  const soCorpo = resumoDe(CORPO, null)
  assert.equal(soCorpo.gestos, 3)
  assert.equal(soCorpo.execucoes, 11)
  assert.equal(soCorpo.lucidez, null, "sem caderneta, o nível fica sem medida")
  assert.equal(soCorpo.afinidade, null)
})

test("com as duas metades, o altar fica completo", () => {
  const r: Resumo = resumoDe(CORPO, EVO)
  assert.equal(r.gestos, 3)
  assert.equal(r.execucoes, 11)
  assert.equal(r.lucidez, 5)
  assert.equal(r.derivada, 5)
  assert.equal(r.afinidade, 94)
  assert.equal(r.marcos, 17)
  assert.equal(r.idade, 0)
  assert.equal(r.integridade, 88)
  assert.equal(r.estadoVital, "integridade")
  assert.equal(r.iniciativasVivas, 2, "provada não é iniciativa viva")
})

test("homeostase ausente não se confunde com 100%", () => {
  const r = resumoDe(CORPO, { evolucao: { insight_level: 5 } })
  assert.equal(r.integridade, null)
  assert.equal(r.estadoVital, null)
  assert.equal(r.iniciativasVivas, null)
})

test("a frescura diz sem medida quando não sabe a idade", () => {
  assert.equal(frescura(null), "sem medida")
  assert.equal(frescura(0), "atualizada hoje")
  assert.equal(frescura(9), "parada há 9 dia(s)")
})
