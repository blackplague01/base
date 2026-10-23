// Testes do exporter .vrma (GLB + VRMC_vrm_animation).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { exportarVrma } from "./vrmaExport.ts"

function corpoFalso() {
  const hips = new THREE.Object3D()
  hips.name = "Normalized_J_Bip_C_Hips"
  hips.position.set(0, 0.95, 0)
  const chest = new THREE.Object3D()
  chest.name = "Normalized_J_Bip_C_Chest"
  chest.position.set(0, 0.1, 0)
  const head = new THREE.Object3D()
  head.name = "Normalized_J_Bip_C_Head"
  head.position.set(0, 0.15, 0)
  hips.add(chest)
  chest.add(head)
  const nos: Record<string, THREE.Object3D> = { hips, chest, head }
  const vrm = {
    humanoid: {
      humanBones: { hips: {}, chest: {}, head: {} },
      getNormalizedBoneNode: (n: string) => nos[n] ?? null,
    },
  }
  return { vrm, nos }
}

test("exporta um GLB com VRMC_vrm_animation 1.0", () => {
  const { vrm } = corpoFalso()
  const pose = new Map<string, THREE.Quaternion>([
    ["Normalized_J_Bip_C_Head", new THREE.Quaternion(0, 0.2, 0, 0.98).normalize()],
  ])
  const bytes = exportarVrma(vrm as never, pose, "teste")!
  assert.ok(bytes.length > 100)
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  assert.equal(dv.getUint32(0, true), 0x46546c67, "magic glTF")
  assert.equal(dv.getUint32(4, true), 2, "versão 2")
  assert.equal(dv.getUint32(8, true), bytes.length, "tamanho total")
  const jlen = dv.getUint32(12, true)
  assert.equal(dv.getUint32(16, true), 0x4e4f534a, "chunk JSON")
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jlen)))
  assert.ok(json.extensionsUsed.includes("VRMC_vrm_animation"))
  assert.equal(json.extensions.VRMC_vrm_animation.specVersion, "1.0")
  assert.deepEqual(Object.keys(json.extensions.VRMC_vrm_animation.humanoid.humanBones).sort(), [
    "chest",
    "head",
    "hips",
  ])
  const anim = json.animations[0]
  assert.equal(anim.name, "teste")
  assert.equal(anim.channels.length, 4, "3 rotações + translação das ancas")
  assert.equal(json.accessors[anim.samplers[0].input].count, 2)
  assert.equal(json.accessors[anim.samplers[0].output].count, 2)
  const canalCabeca = anim.channels.find((c: { target: { node: number; path: string } }) => c.target.node === 2)
  assert.ok(canalCabeca, "a cabeça tem canal")
})

test("sem humanoid não exporta", () => {
  const vrm = { humanoid: { humanBones: {}, getNormalizedBoneNode: () => null } }
  assert.equal(exportarVrma(vrm as never, null, "x"), null)
})
