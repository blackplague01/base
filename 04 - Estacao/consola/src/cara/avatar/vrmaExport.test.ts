// Testes do exporter .vrma (GLB + VRMC_vrm_animation).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { exportarVrma, type KeyframeAnim } from "./vrmaExport.ts"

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

test("exporta animação multiquadro com N keyframes e tempos arbitrários", () => {
  const { vrm } = corpoFalso()
  const keyframes: KeyframeAnim[] = [
    {
      tempo: 0.0,
      rotacoes: new Map([["Normalized_J_Bip_C_Head", new THREE.Quaternion(0, 0, 0, 1)]]),
      posicaoHips: new THREE.Vector3(0, 0.95, 0),
    },
    {
      tempo: 0.75,
      rotacoes: new Map([["Normalized_J_Bip_C_Head", new THREE.Quaternion(0, 0.3, 0, 0.95).normalize()]]),
      posicaoHips: new THREE.Vector3(0, 0.98, 0),
    },
    {
      tempo: 1.5,
      rotacoes: new Map([["Normalized_J_Bip_C_Head", new THREE.Quaternion(0, -0.3, 0, 0.95).normalize()]]),
      posicaoHips: new THREE.Vector3(0, 0.94, 0),
    },
  ]
  const bytes = exportarVrma(vrm as never, null, "multiquadro", keyframes)!
  assert.ok(bytes.length > 100)
  const jlen = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true)
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jlen)))
  const anim = json.animations[0]
  assert.equal(anim.name, "multiquadro")
  // 3 keyframes
  const timeAccessor = json.accessors[anim.samplers[0].input]
  assert.equal(timeAccessor.count, 3)
  assert.deepEqual(timeAccessor.min, [0.0])
  assert.deepEqual(timeAccessor.max, [1.5])
  const outputAccessor = json.accessors[anim.samplers[0].output]
  assert.equal(outputAccessor.count, 3)
})

test("sem humanoid não exporta", () => {
  const vrm = { humanoid: { humanBones: {}, getNormalizedBoneNode: () => null } }
  assert.equal(exportarVrma(vrm as never, null, "x"), null)
})
