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

// Um VRM 0.x olha para −Z e tem o braço esquerdo em −X: a moldura do rig está
// rodada 180° em Y. O MESMO gesto tem de sair conjugado por essa rotação —
// senão o braço vai para o lado errado (era o caso da "mão no peito", que
// atravessava o corpo em vez de pousar nele).
test("numa moldura espelhada (VRM 0.x) o gesto é conjugado, não copiado", () => {
  const rig = (lado: number) => {
    const nos: Record<string, THREE.Object3D> = {}
    for (const n of ["rightUpperArm", "rightLowerArm", "leftUpperArm", "leftLowerArm"]) {
      nos[n] = new THREE.Object3D()
      nos[n].name = `Normalized_${n}`
    }
    // O eixo do braço é o offset do antebraço: +X num VRM 1.0, −X num VRM 0.x.
    nos.leftLowerArm.position.set(lado, 0, 0)
    nos.rightLowerArm.position.set(-lado, 0, 0)
    return { humanoid: { getNormalizedBoneNode: (n: string) => nos[n] ?? null } }
  }
  const repouso = new Map<string, THREE.Quaternion>([
    ["rightUpperArm", new THREE.Quaternion()],
    ["rightLowerArm", new THREE.Quaternion()],
  ])
  const normal = alvosDaPostura(rig(1) as never, { braco_dir: "peito" }, repouso)
  const espelhado = alvosDaPostura(rig(-1) as never, { braco_dir: "peito" }, repouso)

  // A conjugação por 180° em Y: (x, y, z, w) → (−x, y, −z, w).
  const rodar = new THREE.Quaternion(0, 1, 0, 0)
  for (const osso of ["Normalized_rightUpperArm", "Normalized_rightLowerArm"]) {
    const esperado = rodar.clone().multiply(normal.get(osso)!).multiply(rodar.clone().invert())
    const obtido = espelhado.get(osso)!
    assert.ok(obtido.angleTo(esperado) < 1e-9, `${osso}: não está conjugado`)
    assert.ok(obtido.angleTo(normal.get(osso)!) > 0.01, `${osso}: tem de ser diferente do original`)
  }
})
