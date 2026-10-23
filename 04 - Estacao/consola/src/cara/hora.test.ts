// Testes da hora da casa (contas puras, sem three, sem DOM).
//   node --test src/cara/hora.test.ts   (ou: npm run test)
//
// O que se prova aqui:
//   1. a hora do Criador escolhe o preset certo, sem buracos;
//   2. todos os presets vestem o fundo (as quatro variáveis CSS);
//   3. a casa ficou MAIS QUIETA do que era: a soma das luzes de cada preset
//      fica abaixo da soma antiga (2.6 + 1.1 + 2.4 + 0.65 + 0.5);
//   4. em todos os presets a chave é a luz mais forte — a sala não tem duas
//      vozes a mandar;
//   5. a exposição nunca sobe acima de 0.95 (o "lavado" não volta).
import { test } from "node:test"
import assert from "node:assert/strict"
import { PRESETS_HORA, presetDaHora, type CasaHora } from "./hora.ts"

const ANTIGA_SOMA = 2.6 + 1.1 + 2.4 + 0.65 + 0.5

const somaDasLuzes = (c: CasaHora) =>
  c.chave.forca +
  c.preenchimento.forca +
  c.contraluz.forca +
  c.acento.forca +
  c.hemisferica.forca

test("a hora escolhe o preset certo, sem buracos", () => {
  const casos: Array<[number, string]> = [
    [0, "madrugada"],
    [4, "madrugada"],
    [5, "amanhecer"],
    [7, "amanhecer"],
    [8, "dia"],
    [16, "dia"],
    [17, "noite"],
    [21, "noite"],
    [22, "madrugada"],
    [23, "madrugada"],
  ]
  for (const [h, nome] of casos) {
    assert.equal(presetDaHora(h).nome, nome, `${h}h devia ser ${nome}`)
  }
})

test("todas as 24 horas devolvem um preset conhecido", () => {
  for (let h = 0; h < 24; h++) {
    const casa = presetDaHora(h)
    assert.ok(Object.values(PRESETS_HORA).includes(casa), `${h}h sem preset`)
  }
})

test("todos os presets vestem o fundo (as quatro variáveis CSS)", () => {
  const chaves = ["--casa-topo", "--casa-base", "--casa-lampada", "--casa-parede"]
  for (const [nome, casa] of Object.entries(PRESETS_HORA)) {
    for (const chave of chaves) {
      assert.ok(casa.css[chave], `${nome} sem ${chave}`)
    }
  }
})

test("a casa ficou mais quieta do que era", () => {
  for (const [nome, casa] of Object.entries(PRESETS_HORA)) {
    assert.ok(
      somaDasLuzes(casa) < ANTIGA_SOMA,
      `${nome}: soma ${somaDasLuzes(casa).toFixed(2)} não é menor que ${ANTIGA_SOMA}`,
    )
  }
})

test("em todos os presets a chave é a luz mais forte", () => {
  for (const [nome, casa] of Object.entries(PRESETS_HORA)) {
    for (const papel of ["preenchimento", "contraluz", "acento", "hemisferica"] as const) {
      assert.ok(
        casa.chave.forca > casa[papel].forca,
        `${nome}: ${papel} (${casa[papel].forca}) vence a chave (${casa.chave.forca})`,
      )
    }
  }
})

test("a exposição nunca volta a lavar a cara", () => {
  for (const [nome, casa] of Object.entries(PRESETS_HORA)) {
    assert.ok(casa.exposicao >= 0.85 && casa.exposicao <= 0.95, `${nome}: exposição ${casa.exposicao}`)
  }
})
