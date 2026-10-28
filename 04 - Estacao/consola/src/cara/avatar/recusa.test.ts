// A RECUSA EXPLICADA — Fase 2 da R1 provada sem browser (2026-10-28).
//   node --test src/cara/avatar/recusa.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. Um gesto que existe (ou é procedimental) NÃO é recusado.
// 2. As três razões são distintas e dizem-se em português: manifesto ausente,
//    desconhecido, clip que falhou.
// 3. A sugestão é uma pista, nunca uma substituição — e não aparece do nada.
// 4. Sem id não há recusa: o corpo parado também fala.
import { test } from "node:test"
import assert from "node:assert/strict"

import { explicarRecusa, normalizarId, sugerir } from "./recusa.ts"

const MANIFESTO = {
  manifestoCarregado: true,
  disponiveis: ["saudacao", "forca", "pose_raven", "festa", "muita_duvida"],
  procedurais: ["olhar"],
}

test("um gesto do manifesto toca: não há recusa", () => {
  assert.equal(explicarRecusa("saudacao", MANIFESTO), null)
  assert.equal(explicarRecusa("  SAUDACAO  ", MANIFESTO), null)
})

test("um gesto procedimental toca: não há recusa", () => {
  assert.equal(explicarRecusa("olhar", MANIFESTO), null)
})

test("sem id não há recusa (o corpo parado também fala)", () => {
  for (const entrada of ["", "   ", null, undefined, 42, {}]) {
    assert.equal(explicarRecusa(entrada, MANIFESTO), null)
  }
})

test("gesto desconhecido com manifesto carregado: diz-se e sugere-se", () => {
  const r = explicarRecusa("fest", MANIFESTO)
  assert.ok(r)
  assert.equal(r.motivo, "desconhecido")
  assert.equal(r.texto, "não está no manifesto do corpo")
  assert.equal(r.sugestao, "festa")
})

test("manifesto ausente é uma razão diferente de gesto desconhecido", () => {
  const r = explicarRecusa("saudacao", { manifestoCarregado: false, disponiveis: [] })
  assert.ok(r)
  assert.equal(r.motivo, "manifesto_ausente")
  assert.match(r.texto, /manifesto/)
  assert.equal(r.sugestao, null)
})

test("clip que falhou vence tudo: está no manifesto mas não carregou", () => {
  const r = explicarRecusa("forca", { ...MANIFESTO, falhados: ["forca"] })
  assert.ok(r)
  assert.equal(r.motivo, "clip_falhou")
  assert.match(r.texto, /clip/)
  assert.equal(r.sugestao, null)
})

test("a normalização aceita o que a boca escreve", () => {
  assert.equal(normalizarId("  Saudação "), "saudacao")
  assert.equal(normalizarId("Braços Cruzados"), "bracos_cruzados")
  assert.equal(normalizarId("muita  duvida"), "muita_duvida")
  assert.equal(normalizarId(undefined), "")
})

test("a sugestão por prefixo escolhe o mais curto", () => {
  assert.equal(sugerir("fest", ["festa", "festa_grande"]), "festa")
  assert.equal(sugerir("pose", ["pose_raven", "pose_apontando"]), "pose_raven")
})

test("a sugestão por distância apanha um erro de letra", () => {
  assert.equal(sugerir("saudasa", ["saudacao", "forca"]), "saudacao")
})

test("sem parecido não se inventa sugestão", () => {
  assert.equal(sugerir("guitarra", ["saudacao", "forca"]), null)
  assert.equal(sugerir("qualquer", []), null)
  assert.equal(sugerir("", ["festa"]), null)
})
