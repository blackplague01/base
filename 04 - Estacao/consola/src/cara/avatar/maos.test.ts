// Testes dos presets de mão (eixo Y, espelho esquerda/direita).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { aplicarMao, aplicarMaos } from "./maos.ts"

function rigFalso() {
  const ossos: Record<string, THREE.Object3D> = {}
  for (const lado of ["left", "right"]) {
    for (const dedo of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
      for (const junta of ["Proximal", "Intermediate", "Distal"]) {
        ossos[`${lado}${dedo}${junta}`] = new THREE.Object3D()
      }
    }
  }
  return { ossos, vrm: { humanoid: { getNormalizedBoneNode: (n: string) => ossos[n] ?? null } } }
}

test("o punho dobra no eixo Y e espelha entre as mãos", () => {
  const { ossos, vrm } = rigFalso()
  aplicarMao(vrm as never, "right", "fist")
  aplicarMao(vrm as never, "left", "fist")
  const d = ossos.rightIndexProximal.quaternion
  const e = ossos.leftIndexProximal.quaternion
  assert.ok(d.y > 0.1, `direita: y=${d.y}`)
  assert.ok(e.y < -0.1, `esquerda: y=${e.y}`)
  assert.ok(Math.abs(d.y + e.y) < 1e-9, "sinais opostos")
  assert.ok(Math.abs(d.x) < 1e-9 && Math.abs(d.z) < 1e-9, "só Y")
})

test("open não dobra e fist dobra mais que relaxed", () => {
  const { ossos, vrm } = rigFalso()
  aplicarMaos(vrm as never, "open")
  assert.ok(ossos.rightIndexProximal.quaternion.angleTo(new THREE.Quaternion()) < 1e-6)
  aplicarMaos(vrm as never, "relaxed")
  const relaxed = ossos.rightIndexProximal.quaternion.angleTo(new THREE.Quaternion())
  aplicarMaos(vrm as never, "fist")
  const fist = ossos.rightIndexProximal.quaternion.angleTo(new THREE.Quaternion())
  assert.ok(fist > relaxed, `fist ${fist} > relaxed ${relaxed}`)
})

test("point deixa o indicador esticado e fecha o mindinho", () => {
  const { ossos, vrm } = rigFalso()
  aplicarMaos(vrm as never, "point")
  const indice = ossos.rightIndexProximal.quaternion.angleTo(new THREE.Quaternion())
  const mindinho = ossos.rightLittleProximal.quaternion.angleTo(new THREE.Quaternion())
  assert.ok(indice < 1e-6, "indicador esticado")
  assert.ok(mindinho > 0.5, "mindinho fechado")
})
