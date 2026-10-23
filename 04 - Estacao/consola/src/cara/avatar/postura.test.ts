// Testes da gramática de postura (parser + alvos).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { alvosDaPostura, parsearPostura } from "./postura.ts"

test("lê a gramática e ignora o que não conhece", () => {
  const p = parsearPostura("braco_dir=cintura, cabeca=inclinada_dir, olhar=baixo")
  assert.deepEqual(p, { braco_dir: "cintura", cabeca: "inclinada_dir", olhar: "baixo" })
  const parcial = parsearPostura("braco_esq=peito, lixo=xyz, cabeca=inventada")
  assert.deepEqual(parcial, { braco_esq: "peito" })
  assert.equal(parsearPostura(""), null)
  assert.equal(parsearPostura("nada=disso"), null)
})

test("normaliza caixa, acentos e espaços", () => {
  const p = parsearPostura("Braco_Dir = CINTURA ; Cabeca=Inclinada_Dir")
  assert.deepEqual(p, { braco_dir: "cintura", cabeca: "inclinada_dir" })
})

test("os alvos partem do repouso e movem o braço certo", () => {
  const nomes = ["rightUpperArm", "rightLowerArm", "leftUpperArm", "leftLowerArm", "head"]
  const nos: Record<string, THREE.Object3D> = {}
  for (const n of nomes) {
    nos[n] = new THREE.Object3D()
    nos[n].name = `Normalized_${n}`
  }
  const vrm = { humanoid: { getNormalizedBoneNode: (n: string) => nos[n] ?? null } }
  const repouso = new Map<string, THREE.Quaternion>([
    ["rightUpperArm", new THREE.Quaternion(0, 0, 0.65, 0.76)],
    ["rightLowerArm", new THREE.Quaternion()],
    ["leftUpperArm", new THREE.Quaternion(0, 0, -0.65, 0.76)],
    ["leftLowerArm", new THREE.Quaternion()],
    ["head", new THREE.Quaternion()],
  ])

  const alvos = alvosDaPostura(vrm as never, { braco_dir: "cintura", cabeca: "inclinada_dir" }, repouso)
  assert.ok(alvos.has("Normalized_rightUpperArm"))
  assert.ok(alvos.has("Normalized_rightLowerArm"))
  assert.ok(alvos.has("Normalized_head"))
  assert.ok(!alvos.has("Normalized_leftUpperArm"), "o braço esquerdo não foi pedido")
  const dir = new THREE.Vector3(-1, 0, 0)
    .applyQuaternion(alvos.get("Normalized_rightUpperArm")!)
    .normalize()
  assert.ok(dir.y < -0.5, "o braço continua abaixo da horizontal")
})

test("o braço esquerdo espelha o direito", () => {
  const nos: Record<string, THREE.Object3D> = {}
  for (const n of ["rightUpperArm", "leftUpperArm"]) {
    nos[n] = new THREE.Object3D()
    nos[n].name = `Normalized_${n}`
  }
  const vrm = { humanoid: { getNormalizedBoneNode: (n: string) => nos[n] ?? null } }
  const repouso = new Map<string, THREE.Quaternion>([
    ["rightUpperArm", new THREE.Quaternion()],
    ["leftUpperArm", new THREE.Quaternion()],
  ])
  const alvos = alvosDaPostura(vrm as never, { braco_dir: "peito", braco_esq: "peito" }, repouso)
  const d = alvos.get("Normalized_rightUpperArm")!
  const e = alvos.get("Normalized_leftUpperArm")!
  assert.ok(Math.abs(d.y + e.y) < 1e-9, "Y espelhado")
  assert.ok(Math.abs(d.x - e.x) < 1e-9, "X igual")
})
