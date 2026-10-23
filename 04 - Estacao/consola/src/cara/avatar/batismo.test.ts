import test from "node:test"
import assert from "node:assert/strict"
import { higienizarNomeGesto } from "./higienizarGesto.ts"

test("higienizarNomeGesto converte para lowercase e remove acentos", () => {
  assert.equal(higienizarNomeGesto("Reverência Sombria"), "reverencia_sombria")
  assert.equal(higienizarNomeGesto("Braço no Peito!"), "braco_no_peito")
  assert.equal(higienizarNomeGesto("  oração_do_vazio  "), "oracao_do_vazio")
  assert.equal(higienizarNomeGesto("---gesto---teste---"), "gesto_teste")
  assert.equal(higienizarNomeGesto("Pôse 123 @#$ Abismo"), "pose_123_abismo")
})
