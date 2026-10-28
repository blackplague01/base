// Testes do Filtro One-Euro (estabilização adaptativa de MoCap).
import { test } from "node:test"
import assert from "node:assert/strict"
import { OneEuroFilter, OneEuroFilter3D } from "./oneEuroFilter.ts"

test("OneEuroFilter — suprime ruído em sinal estacionário", () => {
  const f = new OneEuroFilter({ minCutoff: 1.0, beta: 0.007 })
  let t = 0
  const ruido = [0.01, -0.01, 0.02, -0.02, 0.01, -0.015, 0.012]
  const saidas: number[] = []

  for (const r of ruido) {
    const valorComRuido = 1.0 + r
    const filtrado = f.filter(valorComRuido, t)
    saidas.push(filtrado)
    t += 16.67 // ~60 FPS (16.67 ms)
  }

  // A amplitude do sinal filtrado deve ser sensivelmente menor que o ruído bruto
  const desvioBruto = Math.max(...ruido) - Math.min(...ruido)
  const desvioFiltrado = Math.max(...saidas) - Math.min(...saidas)
  assert.ok(
    desvioFiltrado < desvioBruto,
    `desvio filtrado (${desvioFiltrado}) deve ser menor que o ruído bruto (${desvioBruto})`,
  )
})

test("OneEuroFilter — responde rapidamente a degrau de alta velocidade", () => {
  const f = new OneEuroFilter({ minCutoff: 1.0, beta: 0.05 })
  let t = 0
  // Repouso em 0
  f.filter(0, t)
  t += 16.67
  f.filter(0, t)
  t += 16.67

  // Salto abrupto para 10.0 (alta velocidade)
  const passo1 = f.filter(10.0, t)
  t += 16.67
  const passo2 = f.filter(10.0, t)
  t += 16.67
  const passo3 = f.filter(10.0, t)

  // Devido ao beta adaptativo, a frequência de corte sobe e o valor acompanha o degrau rapidamente
  assert.ok(passo1 > 2.0, `passo1 (${passo1}) deve responder imediatamente ao degrau`)
  assert.ok(passo2 > 4.5, `passo2 (${passo2}) deve convergir rapidamente para o alvo`)
  assert.ok(passo3 > 6.0, `passo3 (${passo3}) deve convergir para o valor de degrau`)
})

test("OneEuroFilter3D — filtra independentemente e suporta reset", () => {
  const f3d = new OneEuroFilter3D()
  const p1 = f3d.filter(1, 2, 3, 0)
  assert.deepEqual(p1, [1, 2, 3])

  const p2 = f3d.filter(1.05, 2.05, 3.05, 33)
  assert.ok(Math.abs(p2[0] - 1.05) < 0.05)

  f3d.reset()
  const pAposReset = f3d.filter(10, 20, 30, 100)
  assert.deepEqual(pAposReset, [10, 20, 30], "após reset deve inicializar diretamente no novo valor")
})
