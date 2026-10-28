// Testes do crossfade da expressão (2026-10-27).
//   node --test src/cara/avatar/estadosVrm.test.ts   (ou: npm test)
//
// O que se prova aqui: a emoção ENTRA depressa e SAI devagar. Era simétrico
// (0.18 s para os dois lados) e o fim de um gesto curto parecia um corte.
// ==A descida também é gesto.==

import { test } from "node:test"
import assert from "node:assert/strict"

import {
  COMPOSTO_DO_PRESET,
  MORPH_PARA_PRESET,
  NOMES_ESTADO_VRM,
  PRESETS_EMOCIONAIS,
  PRESET_DO_ESTADO,
  PRESET_REPOUSO,
  passoCrossfade,
  presetDoEstado,
  TAU_ENTRADA,
  TAU_SAIDA,
} from "./estadosVrm.ts"

test("a entrada é mais rápida do que a saída", () => {
  const dt = 0.05
  const entra = passoCrossfade(0, 1, dt)
  const sai = 1 - passoCrossfade(1, 0, dt)
  assert.ok(TAU_ENTRADA < TAU_SAIDA, `${TAU_ENTRADA} < ${TAU_SAIDA}`)
  assert.ok(entra > sai, `entrada ${entra} > saída ${sai}`)
})

test("converge para o alvo em ambos os sentidos", () => {
  let v = 0
  for (let i = 0; i < 120; i++) v = passoCrossfade(v, 1, 1 / 60)
  assert.ok(v > 0.99, `subiu até ${v}`)
  for (let i = 0; i < 120; i++) v = passoCrossfade(v, 0, 1 / 60)
  assert.ok(v < 0.01, `desceu até ${v}`)
})

test("um passo grande não salta para além do alvo", () => {
  const subiu = passoCrossfade(0, 1, 10)
  assert.ok(subiu > 0.5 && subiu < 1, `subiu ${subiu}`)
  assert.equal(passoCrossfade(1, 1, 0.016), 1)
  assert.equal(passoCrossfade(0, 0, 0.016), 0)
})

test("nunca sai de [0,1] e um dt inválido não rebenta", () => {
  assert.equal(passoCrossfade(-5, 2, 0.016) >= 0, true)
  assert.ok(passoCrossfade(-5, 2, 0.016) <= 1)
  assert.ok(Number.isFinite(passoCrossfade(Number.NaN, Number.NaN, Number.NaN)))
})

// ── A CARA SEGUE O VROID (2026-10-27) ──────────────────────────────────────
//  O Expression Editor exporta cada preset como um bind ao composto
//  (`sad` → `Fcl_ALL_Sorrow`); os sliders por grupo não sobrevivem ao export.
//  Para o Criador poder editar o rosto no VRoid e a Raven acompanhar, a cara
//  fala PRESETS — nunca expressões `Raven_*` construídas à mão.

test("todos os estados canónicos têm um preset do VRM", () => {
  assert.equal(NOMES_ESTADO_VRM.length, 24, "a tabela tem de cobrir os 24 estados")
  for (const estado of NOMES_ESTADO_VRM) {
    const preset = PRESET_DO_ESTADO[estado]
    assert.ok(
      PRESETS_EMOCIONAIS.includes(preset),
      `${estado} → ${preset} (fora dos seis presets do VRM)`,
    )
  }
})

test("o mapa não inventa estados que não existem", () => {
  assert.deepEqual(
    Object.keys(PRESET_DO_ESTADO).sort(),
    [...NOMES_ESTADO_VRM].sort(),
  )
})

test("o repouso é o NEUTRAL do VRoid — e um estado desconhecido cai nele", () => {
  assert.equal(PRESET_REPOUSO, "neutral")
  assert.equal(presetDoEstado("Foco"), "neutral")
  assert.equal(presetDoEstado("estado_que_nao_existe"), "neutral")
})

test("os seis presets exportados estão todos em uso", () => {
  const usados = new Set(Object.values(PRESET_DO_ESTADO))
  assert.deepEqual([...usados].sort(), [...PRESETS_EMOCIONAIS].sort())
})

test("cada preset tem o composto que o VRoid exporta", () => {
  assert.deepEqual(COMPOSTO_DO_PRESET, {
    neutral: "Fcl_ALL_Neutral",
    happy: "Fcl_ALL_Joy",
    sad: "Fcl_ALL_Sorrow",
    angry: "Fcl_ALL_Angry",
    surprised: "Fcl_ALL_Surprised",
    relaxed: "Fcl_ALL_Fun",
  })
  for (const composto of Object.values(COMPOSTO_DO_PRESET)) {
    assert.ok(composto.startsWith("Fcl_ALL_"), `${composto} não é um composto`)
  }
})

test("os visemas e o piscar dirigem-se pelo preset, não pela influência", () => {
  assert.equal(MORPH_PARA_PRESET.Fcl_MTH_A, "aa")
  assert.equal(MORPH_PARA_PRESET.Fcl_MTH_O, "oh")
  assert.equal(MORPH_PARA_PRESET.Fcl_EYE_Close, "blink")
})

test("a saída leva mais tempo do que a entrada no mesmo intervalo", () => {
  // O loop do corpo corta o dt a 0.1 s — é esse o passo máximo de um frame.
  const entrada = passoCrossfade(0, 1, 0.1)
  const saida = 1 - passoCrossfade(1, 0, 0.1)
  assert.ok(entrada > 0.5, `entrada ${entrada}`)
  assert.ok(saida < 0.35, `saída ${saida}`)
})
