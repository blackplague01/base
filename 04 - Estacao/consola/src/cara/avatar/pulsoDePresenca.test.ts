import assert from "node:assert/strict"
import { test } from "node:test"

import {
  ECO_DA_FALA_MS,
  INTERVALO_MIN_MS,
  ROTACAO_SILENCIO,
  SILENCIO_LONGO_MS,
  proximoDaRotacao,
  pulsoDePresenca,
  type SinaisPresenca,
} from "./pulsoDePresenca.ts"

const base: SinaisPresenca = {
  ativo: true,
  oQue: "bash",
  temPensamento: true,
  msSemFala: 90_000,
  msDesdeUltimoPulso: 90_000,
  ultimoPulso: null,
  falando: false,
}

test("a fala manda: durante a resposta não há pulso", () => {
  assert.equal(pulsoDePresenca({ ...base, falando: true }), null)
})

test("sem trabalho não se prova vida: o repouso é o estado correcto", () => {
  assert.equal(pulsoDePresenca({ ...base, ativo: false }), null)
})

test("o corpo não é metrónomo: intervalo mínimo é respeitado", () => {
  assert.equal(pulsoDePresenca({ ...base, msDesdeUltimoPulso: INTERVALO_MIN_MS - 1 }), null)
})

test("o eco da fala segura o corpo nos primeiros segundos", () => {
  assert.equal(pulsoDePresenca({ ...base, msSemFala: ECO_DA_FALA_MS - 1 }), null)
})

test("esperar tem pose própria: paz", () => {
  assert.equal(pulsoDePresenca({ ...base, oQue: "esperar" }), "paz")
})

test("bash longo dá força uma vez, não em ciclo", () => {
  assert.equal(pulsoDePresenca({ ...base, oQue: "bash", ultimoPulso: null }), "forca")
  assert.notEqual(pulsoDePresenca({ ...base, oQue: "bash", ultimoPulso: "forca" }), "forca")
})

test("pensamento a crescer sem fala é dúvida produtiva", () => {
  assert.equal(
    pulsoDePresenca({ ...base, oQue: "read", temPensamento: true, ultimoPulso: null }),
    "muita_duvida",
  )
})

test("silêncio longo roda pelos três gestos de presença", () => {
  const s = { ...base, oQue: "read", temPensamento: false, msSemFala: SILENCIO_LONGO_MS + 30_000 }
  const vistos: string[] = []
  let ultimo: string | null = null
  for (let i = 0; i < 6; i++) {
    const g = pulsoDePresenca({ ...s, ultimoPulso: ultimo })
    assert.ok(g)
    vistos.push(g)
    ultimo = g
  }
  // Nunca repete o anterior, e cobre a rotação inteira.
  for (let i = 1; i < vistos.length; i++) assert.notEqual(vistos[i], vistos[i - 1])
  assert.deepEqual(new Set(vistos), new Set(ROTACAO_SILENCIO))
})

test("a rotação começa no primeiro clip e avança ciclicamente", () => {
  assert.equal(proximoDaRotacao(null), ROTACAO_SILENCIO[0])
  assert.equal(proximoDaRotacao(ROTACAO_SILENCIO[0]), ROTACAO_SILENCIO[1])
  assert.equal(
    proximoDaRotacao(ROTACAO_SILENCIO[ROTACAO_SILENCIO.length - 1]),
    ROTACAO_SILENCIO[0],
  )
  // Um clip que não pertence à rotação não a parte: recomeça no início.
  assert.equal(proximoDaRotacao("forca"), ROTACAO_SILENCIO[0])
})
