import { test } from "node:test"
import assert from "node:assert/strict"
import { classificarExpressaoFacial } from "./expressao.ts"

test("Córtex Visual — classifica sorriso quando blendshapes indicam mouthSmile", () => {
  const blendshapes = {
    mouthSmileLeft: 0.65,
    mouthSmileRight: 0.70,
    cheekSquintLeft: 0.3,
    cheekSquintRight: 0.3,
  }
  const r = classificarExpressaoFacial(blendshapes, 0.05, -0.02, 0.01)
  assert.equal(r.expressao, "sorrindo")
  assert.equal(r.atencao, true)
  assert.ok(r.sinais.sorriso >= 0.6)
})

test("Córtex Visual — classifica surpresa quando sobrancelhas e olhos se abrem", () => {
  const blendshapes = {
    browInnerUp: 0.85,
    eyeWideLeft: 0.75,
    eyeWideRight: 0.75,
    jawOpen: 0.5,
  }
  const r = classificarExpressaoFacial(blendshapes, 0.0, 0.0, 0.0)
  assert.equal(r.expressao, "surpreso")
  assert.ok(r.sinais.surpresa >= 0.5)
})

test("Córtex Visual — classifica fadiga quando pálpebras estão caídas e cabeça inclinada para baixo", () => {
  const blendshapes = {
    eyeBlinkLeft: 0.65,
    eyeBlinkRight: 0.65,
  }
  const r = classificarExpressaoFacial(blendshapes, 0.0, 0.0, -0.22)
  assert.equal(r.expressao, "cansado")
  assert.ok(r.sinais.fadiga >= 0.45)
})

test("Córtex Visual — classifica foco quando a atenção está no ecrã e sobrancelhas tensas", () => {
  const blendshapes = {
    browDownLeft: 0.55,
    browDownRight: 0.55,
    eyeSquintLeft: 0.4,
    eyeSquintRight: 0.4,
  }
  const r = classificarExpressaoFacial(blendshapes, -0.05, 0.02, 0.0)
  assert.equal(r.expressao, "focado")
  assert.equal(r.atencao, true)
})

test("Córtex Visual — ausência de blendshapes cai com segurança em neutro ou focado", () => {
  const r1 = classificarExpressaoFacial(undefined, 0.0, 0.0, 0.0)
  assert.equal(r1.atencao, true)
  assert.equal(r1.expressao, "focado")

  const r2 = classificarExpressaoFacial(undefined, 0.6, 0.6, 0.0)
  assert.equal(r2.atencao, false)
  assert.equal(r2.expressao, "neutro")
})
