// Testes do carregador de .vrma (formato + translação).
//   node --test src/cara/avatar/vrma.test.ts   (ou: npm run test)
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import * as THREE from "three"
import { ehAnimada, semTranslacao } from "./vrma.ts"

const FICHEIRO = new URL("../../../public/assets/anims/pose_raven.vrma", import.meta.url)
const EXISTE = existsSync(FICHEIRO)

type Json = {
  extensionsUsed?: string[]
  extensions?: { VRMC_vrm_animation?: { specVersion?: string; humanoid?: { humanBones?: Record<string, { node: number }> } } }
  accessors?: Array<{ bufferView: number; count: number; type: string; componentType: number; byteOffset?: number }>
  bufferViews?: Array<{ byteOffset?: number; byteLength: number }>
  animations?: Array<{ name: string; channels: Array<{ sampler: number; target: { node: number; path: string } }>; samplers: Array<{ input: number; output: number }> }>
  nodes?: Array<{ name?: string }>
}

function ler() {
  const bytes = readFileSync(FICHEIRO)
  const jlen = bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.subarray(20, 20 + jlen).toString("utf-8")) as Json
  const bin = 20 + jlen + 8
  const acessor = (i: number): number[] => {
    const a = json.accessors![i]
    const bv = json.bufferViews![a.bufferView]
    const off = bin + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0)
    const n = a.count * (a.type === "VEC4" ? 4 : a.type === "VEC3" ? 3 : 1)
    const out: number[] = []
    for (let k = 0; k < n; k++) out.push(bytes.readFloatLE(off + k * 4))
    return out
  }
  return { json, acessor }
}

test("o .vrma tem a extensão e a spec certas", { skip: !EXISTE }, () => {
  const { json } = ler()
  assert.ok(json.extensionsUsed?.includes("VRMC_vrm_animation"))
  assert.equal(json.extensions?.VRMC_vrm_animation?.specVersion, "1.0")
  const ossos = Object.keys(json.extensions?.VRMC_vrm_animation?.humanoid?.humanBones ?? {})
  assert.ok(ossos.length > 40, `ossos: ${ossos.length}`)
})

test("a pose é estática: 2 chaves iguais em [0, 1]", { skip: !EXISTE }, () => {
  const { json, acessor } = ler()
  const anim = json.animations![0]
  const rotacoes = anim.channels.filter((c) => c.target.path === "rotation")
  const translacoes = anim.channels.filter((c) => c.target.path === "translation")
  assert.equal(rotacoes.length, 52)
  assert.equal(translacoes.length, 1, "só as ancas têm translação")

  const s = anim.samplers[rotacoes[0].sampler]
  const tempos = acessor(s.input)
  assert.deepEqual(tempos, [0, 1])
  const valores = acessor(s.output)
  assert.equal(valores.length, 8, "2 chaves × 4 componentes")
  for (let k = 0; k < 4; k++) assert.ok(Math.abs(valores[k] - valores[k + 4]) < 1e-6, "as 2 chaves são iguais")
})

test("a translação das ancas é do modelo exportador (tem de ser cortada)", { skip: !EXISTE }, () => {
  const { json, acessor } = ler()
  const anim = json.animations![0]
  const t = anim.channels.find((c) => c.target.path === "translation")!
  const valores = acessor(anim.samplers[t.sampler].output)
  assert.ok(Math.abs(valores[1]) > 0.1, `hips.y = ${valores[1]} (posição do manequim, não nossa)`)
})

test("semTranslacao corta position e mantém quaternion", () => {
  const clip = new THREE.AnimationClip("x", 1, [
    new THREE.QuaternionKeyframeTrack("A.quaternion", [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]),
    new THREE.VectorKeyframeTrack("B.position", [0, 1], [0, 0, 0, 0, 0, 0]),
  ])
  const limpo = semTranslacao(clip)
  assert.equal(limpo.tracks.length, 1)
  assert.ok(limpo.tracks[0].name.endsWith(".quaternion"))
  assert.equal(limpo.duration, 1)
})

test("ehAnimada distingue pose de animação", () => {
  const pose = new THREE.AnimationClip("p", 1, [
    new THREE.QuaternionKeyframeTrack("A.quaternion", [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]),
  ])
  assert.equal(ehAnimada(pose), false)
  const anim = new THREE.AnimationClip("a", 3, [
    new THREE.QuaternionKeyframeTrack("A.quaternion", [0, 1, 2, 3], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
  ])
  assert.equal(ehAnimada(anim), true)
})

const ANIMACAO = new URL("../../../public/assets/anims/saudacao.vrma", import.meta.url)

test("uma animação longa (saudação) tem mais de 5 s", { skip: !existsSync(ANIMACAO) }, () => {
  const bytes = readFileSync(ANIMACAO)
  const jlen = bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.subarray(20, 20 + jlen).toString("utf-8")) as {
    animations?: Array<{ samplers: Array<{ input: number }> }>
    accessors?: Array<{ max?: number[] }>
  }
  const anim = json.animations![0]
  let dur = 0
  for (const s of anim.samplers) {
    const acc = json.accessors![s.input]
    if (acc.max) dur = Math.max(dur, acc.max[0])
  }
  assert.ok(dur > 5, `duração: ${dur.toFixed(1)} s`)
})
