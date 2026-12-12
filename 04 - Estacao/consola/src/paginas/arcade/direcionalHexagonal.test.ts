import test from "node:test"
import assert from "node:assert/strict"
import {
  calcularDirecoesHexagonais,
  calcularDiferencaDirecoes,
  obterRaioMortoPorSensibilidade,
  SETORES_8_DIRECOES,
} from "./direcionalHexagonal.ts"

test("direcionalHexagonal — dentro da zona morta retorna repouso", () => {
  const res = calcularDirecoesHexagonais(0, 0, 15)
  assert.deepEqual(res.direcoes, [])
  assert.equal(res.setorId, null)

  const leve = calcularDirecoesHexagonais(5, 5, 15)
  assert.deepEqual(leve.direcoes, [])
  assert.equal(leve.setorId, null)
})

test("direcionalHexagonal — reconhece direções cardinais principais", () => {
  // Direita (dx = 50, dy = 0)
  const dir = calcularDirecoesHexagonais(50, 0)
  assert.deepEqual(dir.direcoes, ["right"])
  assert.equal(dir.setorId, "right")

  // Baixo (dx = 0, dy = 50)
  const baixo = calcularDirecoesHexagonais(0, 50)
  assert.deepEqual(baixo.direcoes, ["down"])
  assert.equal(baixo.setorId, "down")

  // Esquerda (dx = -50, dy = 0)
  const esq = calcularDirecoesHexagonais(-50, 0)
  assert.deepEqual(esq.direcoes, ["left"])
  assert.equal(esq.setorId, "left")

  // Cima (dx = 0, dy = -50)
  const cima = calcularDirecoesHexagonais(0, -50)
  assert.deepEqual(cima.direcoes, ["up"])
  assert.equal(cima.setorId, "up")
})

test("direcionalHexagonal — reconhece as 4 diagonais combinadas", () => {
  // Baixo-Direita (dx = 40, dy = 40 -> ~45 deg)
  const baixoDir = calcularDirecoesHexagonais(40, 40)
  assert.deepEqual(baixoDir.direcoes, ["down", "right"])
  assert.equal(baixoDir.setorId, "down-right")

  // Baixo-Esquerda (dx = -40, dy = 40 -> ~135 deg)
  const baixoEsq = calcularDirecoesHexagonais(-40, 40)
  assert.deepEqual(baixoEsq.direcoes, ["down", "left"])
  assert.equal(baixoEsq.setorId, "down-left")

  // Cima-Esquerda (dx = -40, dy = -40 -> ~225 deg)
  const cimaEsq = calcularDirecoesHexagonais(-40, -40)
  assert.deepEqual(cimaEsq.direcoes, ["up", "left"])
  assert.equal(cimaEsq.setorId, "up-left")

  // Cima-Direita (dx = 40, dy = -40 -> ~315 deg)
  const cimaDir = calcularDirecoesHexagonais(40, -40)
  assert.deepEqual(cimaDir.direcoes, ["up", "right"])
  assert.equal(cimaDir.setorId, "up-right")
})

test("calcularDiferencaDirecoes — calcula transição entre cardinais e diagonais", () => {
  // Da Direita para Baixo-Direita
  const t1 = calcularDiferencaDirecoes(["right"], ["down", "right"])
  assert.deepEqual(t1.entrar, ["down"])
  assert.deepEqual(t1.sair, [])

  // De Baixo-Direita para Baixo
  const t2 = calcularDiferencaDirecoes(["down", "right"], ["down"])
  assert.deepEqual(t2.entrar, [])
  assert.deepEqual(t2.sair, ["right"])

  // De Baixo para Cima (inversão total)
  const t3 = calcularDiferencaDirecoes(["down"], ["up"])
  assert.deepEqual(t3.entrar, ["up"])
  assert.deepEqual(t3.sair, ["down"])

  // Soltar o polegar (todas saem)
  const t4 = calcularDiferencaDirecoes(["up", "left"], [])
  assert.deepEqual(t4.entrar, [])
  assert.deepEqual(t4.sair, ["up", "left"])
})

test("SETORES_8_DIRECOES — contém 8 facetas com glifos e direções válidas", () => {
  assert.equal(SETORES_8_DIRECOES.length, 8)
  for (const s of SETORES_8_DIRECOES) {
    assert.ok(s.id)
    assert.ok(s.nome)
    assert.ok(s.glifo)
    assert.ok(s.direcoes.length >= 1 && s.direcoes.length <= 2)
  }
})

test("obterRaioMortoPorSensibilidade — define zonas mortas de alta, normal e suave", () => {
  assert.equal(obterRaioMortoPorSensibilidade("alta"), 9)
  assert.equal(obterRaioMortoPorSensibilidade("normal"), 14)
  assert.equal(obterRaioMortoPorSensibilidade("suave"), 22)
})
