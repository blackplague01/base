import test from "node:test"
import assert from "node:assert/strict"
import { sintetizarPoseSemantica } from "./sinteseMotora.ts"

test("Sintese Motora — detecta postura soberana com maos na cintura", () => {
  const m = sintetizarPoseSemantica("Raven soberana com as maos na cintura e postura firme")
  assert.equal(m.intencaoDetectada, "soberana_cintura")
  assert.ok(m.rotacoes.leftUpperArm, "tem rotacao de braco esquerdo")
  assert.ok(m.rotacoes.rightUpperArm, "tem rotacao de braco direito")
  assert.equal(m.expressao, "confident")
  assert.ok(m.morphs.Fcl_MTH_Joy > 0)
})

test("Sintese Motora — detecta postura pensativa e reflexiva", () => {
  const m = sintetizarPoseSemantica("Quero uma pose pensativa com a mao no queixo contemplando o abismo")
  assert.equal(m.intencaoDetectada, "reflexiva_queixo")
  assert.ok(m.rotacoes.rightUpperArm, "braco direito elevado ate o queixo")
  assert.equal(m.expressao, "thoughtful")
})

test("Sintese Motora — detecta reverencia cerimoniosa", () => {
  const m = sintetizarPoseSemantica("Fazer uma reverencia respeitosa para a corte")
  assert.equal(m.intencaoDetectada, "reverencia_cerimoniosa")
  assert.ok(m.rotacoes.spine, "coluna inclinada")
  assert.ok(m.posicaoHips, "rebaixa as ancas")
})

test("Sintese Motora — detecta guarda de combate e alerta", () => {
  const m = sintetizarPoseSemantica("Entrar em guarda de combate para lutar contra as sombras")
  assert.equal(m.intencaoDetectada, "guarda_combate")
  assert.ok(m.posicaoHips && m.posicaoHips[1] < -0.05, "base rebaixada")
  assert.equal(m.expressao, "focused")
})

test("Sintese Motora — parseia gramatica explicita [POSTURA: ...]", () => {
  const m = sintetizarPoseSemantica("[POSTURA: braco_dir=apontar, cabeca=erguida]")
  assert.equal(m.intencaoDetectada, "gramatica_postura")
  assert.ok(m.rotacoes.rightUpperArm, "tem braco direito apontado")
  assert.ok(m.rotacoes.head, "tem cabeca erguida")
})

test("Sintese Motora — fallback seguro para texto generico desconhecido", () => {
  const m = sintetizarPoseSemantica("algo completamente aleatorio sem gatilho nenhum xyz123")
  assert.equal(m.intencaoDetectada, "neutro_consciente")
  assert.deepEqual(m.rotacoes, {}, "sem deltas: o repouso canonico puro")
})

// Primitivas faciais reais do raven.vrm (medidas no GLB). Um nome fora desta
// lista e um morph fantasma: o slider mexe, o rosto nao.
const MORPHS_REAIS = new Set([
  "Fcl_ALL_Neutral", "Fcl_ALL_Angry", "Fcl_ALL_Fun", "Fcl_ALL_Joy", "Fcl_ALL_Sorrow", "Fcl_ALL_Surprised",
  "Fcl_BRW_Angry", "Fcl_BRW_Fun", "Fcl_BRW_Joy", "Fcl_BRW_Sorrow", "Fcl_BRW_Surprised",
  "Fcl_EYE_Natural", "Fcl_EYE_Angry", "Fcl_EYE_Close", "Fcl_EYE_Close_R", "Fcl_EYE_Close_L", "Fcl_EYE_Fun",
  "Fcl_EYE_Joy", "Fcl_EYE_Joy_R", "Fcl_EYE_Joy_L", "Fcl_EYE_Sorrow", "Fcl_EYE_Surprised", "Fcl_EYE_Spread",
  "Fcl_MTH_Close", "Fcl_MTH_Up", "Fcl_MTH_Down", "Fcl_MTH_Angry", "Fcl_MTH_Small", "Fcl_MTH_Large",
  "Fcl_MTH_Neutral", "Fcl_MTH_Fun", "Fcl_MTH_Joy", "Fcl_MTH_Sorrow", "Fcl_MTH_Surprised",
  "Fcl_MTH_A", "Fcl_MTH_I", "Fcl_MTH_U", "Fcl_MTH_E", "Fcl_MTH_O",
])

test("Sintese Motora — todos os arquetipos usam morphs que o modelo tem", () => {
  const prompts = ["soberana cintura", "pensativa queixo", "reverencia", "guarda combate", "apontar ordem", "horror agonia", "vitoria paz"]
  for (const p of prompts) {
    const m = sintetizarPoseSemantica(p)
    for (const nome of Object.keys(m.morphs)) {
      assert.ok(MORPHS_REAIS.has(nome), `${m.intencaoDetectada}: morph fantasma ${nome}`)
    }
  }
})
