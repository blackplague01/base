// ───────────────────────────────────────────────────────────────────────────
//  VRMA EXPORT — escrever um `.vrma` a partir da pose que está em cena
//
//  Formato (público): glTF 2.0 (GLB) + `VRMC_vrm_animation` 1.0.
//  Um nó por osso do humanoid (nome do osso), no repouso; uma animação
//  com trilhas de quaternions por osso + translação das ancas.
//
//  Suporta pose estática (chaves duplicadas em t=0 e t=1) ou micro-animações
//  multiquadro com N keyframes e tempos arbitrários.
//
//  ==O QUE SE GUARDA SÃO AS ROTAÇÕES DO RIG NORMALIZADO== — as mesmas que o
//  `VRMAnimationLoaderPlugin` lê. A translação das ancas vai no formato do
//  exportador de referência (posição de repouso), e o nosso carregador corta-a.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm"

type Osso = { nome: VRMHumanBoneName; no: THREE.Object3D; pai: VRMHumanBoneName | null }

export type KeyframeAnim = {
  tempo: number // segundos, ex: 0.0, 0.5, 2.0
  rotacoes?: Map<string, THREE.Quaternion>
  posicaoHips?: THREE.Vector3
}

/** A posição de repouso de um osso no espaço do rig (soma das translações). */
function repouso(no: THREE.Object3D): THREE.Vector3 {
  const p = new THREE.Vector3()
  let atual: THREE.Object3D | null = no
  while (atual) {
    p.add(atual.position)
    atual = atual.parent
    if (atual && !atual.name.startsWith("Normalized_")) break
  }
  return p
}

/**
 * Exporta a pose dada (ou animação multiquadro se `keyframesAnim` fornecido) como `.vrma`.
 * Devolve os bytes do GLB, ou null se o corpo não tiver humanoid.
 */
export function exportarVrma(
  vrm: VRM,
  pose: Map<string, THREE.Quaternion> | null,
  nome = "pose",
  keyframesAnim?: KeyframeAnim[],
): Uint8Array | null {
  const h = vrm.humanoid
  const cru = h.humanBones as unknown as Record<string, unknown>
  const lista: Osso[] = []

  const indiceDoNo = new Map<THREE.Object3D, VRMHumanBoneName>()
  for (const nomeOsso of Object.keys(cru) as VRMHumanBoneName[]) {
    const no = h.getNormalizedBoneNode(nomeOsso)
    if (no) indiceDoNo.set(no, nomeOsso)
  }

  for (const [nomeOsso, noCru] of Object.entries(cru)) {
    if (!noCru) continue
    const no = h.getNormalizedBoneNode(nomeOsso as VRMHumanBoneName)
    if (!no) continue
    // O pai é o osso normalizado mais próximo acima.
    let pai: VRMHumanBoneName | null = null
    let atual = no.parent
    while (atual) {
      const achado = indiceDoNo.get(atual)
      if (achado) {
        pai = achado
        break
      }
      atual = atual.parent
    }
    lista.push({ nome: nomeOsso as VRMHumanBoneName, no, pai })
  }
  if (lista.length === 0) return null

  const indice = new Map<VRMHumanBoneName, number>()
  lista.forEach((o, i) => indice.set(o.nome, i))

  const nodes = lista.map((o) => {
    const rot = pose?.get(o.no.name) ?? o.no.quaternion
    const t = o.no.position.toArray()
    return {
      name: o.nome,
      translation: t.map((v) => +v.toFixed(6)),
      rotation: [0, 0, 0, 1],
      _rot: rot.clone(),
    }
  })

  const filhos = new Map<number, number[]>()
  for (const o of lista) {
    if (o.pai == null) continue
    const i = indice.get(o.nome)!
    const p = indice.get(o.pai)!
    const arr = filhos.get(p) ?? []
    arr.push(i)
    filhos.set(p, arr)
  }
  const nodesGlb = nodes.map((n, i) => ({
    name: n.name,
    translation: n.translation,
    ...(filhos.has(i) ? { children: filhos.get(i) } : {}),
  }))

  const humanBones: Record<string, { node: number }> = {}
  for (const o of lista) humanBones[o.nome] = { node: indice.get(o.nome)! }

  // ── binário: tempos + rotações + translação das ancas ───────────────
  const blocos: Float32Array[] = []
  const views: Array<{ buffer: number; byteOffset: number; byteLength: number }> = []
  const acessores: Array<Record<string, unknown>> = []
  let deslocamento = 0
  const adicionar = (arr: Float32Array, tipo: string, count: number, min?: number[], max?: number[]) => {
    blocos.push(arr)
    views.push({ buffer: 0, byteOffset: deslocamento, byteLength: arr.byteLength })
    deslocamento += arr.byteLength
    const acc: Record<string, unknown> = {
      bufferView: views.length - 1,
      componentType: 5126,
      count,
      type: tipo,
    }
    if (min && max) {
      acc.min = min
      acc.max = max
    }
    acessores.push(acc)
    return acessores.length - 1
  }

  // Define se é multiquadro ou estático de 2 chaves
  const isMultitrack = Boolean(keyframesAnim && keyframesAnim.length >= 2)
  const frames: KeyframeAnim[] = isMultitrack
    ? [...keyframesAnim!].sort((a, b) => a.tempo - b.tempo)
    : [
        { tempo: 0, rotacoes: pose ?? undefined },
        { tempo: 1, rotacoes: pose ?? undefined },
      ]

  const numFrames = frames.length
  const temposArray = new Float32Array(numFrames)
  for (let i = 0; i < numFrames; i++) {
    temposArray[i] = frames[i].tempo
  }
  const tMin = temposArray[0]
  const tMax = temposArray[numFrames - 1]

  const tempos = adicionar(temposArray, "SCALAR", numFrames, [tMin], [tMax])
  const canais: Array<Record<string, unknown>> = []
  const samplers: Array<Record<string, unknown>> = []

  for (const n of nodes) {
    const qArray = new Float32Array(numFrames * 4)
    for (let i = 0; i < numFrames; i++) {
      const rot = frames[i].rotacoes?.get(n.name) ?? n._rot
      qArray[i * 4 + 0] = rot.x
      qArray[i * 4 + 1] = rot.y
      qArray[i * 4 + 2] = rot.z
      qArray[i * 4 + 3] = rot.w
    }
    const acc = adicionar(qArray, "VEC4", numFrames)
    samplers.push({ input: tempos, output: acc, interpolation: "LINEAR" })
    canais.push({ sampler: samplers.length - 1, target: { node: indice.get(n.name as VRMHumanBoneName)!, path: "rotation" } })
  }

  // Translação das ancas (repouso ou animada).
  const anca = lista.find((o) => o.nome === "hips")
  if (anca) {
    const rPadrao = repouso(anca.no)
    const posArray = new Float32Array(numFrames * 3)
    for (let i = 0; i < numFrames; i++) {
      const p = frames[i].posicaoHips ?? rPadrao
      posArray[i * 3 + 0] = p.x
      posArray[i * 3 + 1] = p.y
      posArray[i * 3 + 2] = p.z
    }
    const acc = adicionar(posArray, "VEC3", numFrames)
    samplers.push({ input: tempos, output: acc, interpolation: "LINEAR" })
    canais.push({ sampler: samplers.length - 1, target: { node: indice.get("hips")!, path: "translation" } })
  }

  const json = {
    asset: { version: "2.0", generator: "Raven Console" },
    extensionsUsed: ["VRMC_vrm_animation"],
    extensions: {
      VRMC_vrm_animation: {
        specVersion: "1.0",
        humanoid: { humanBones },
      },
    },
    scene: 0,
    scenes: [{ nodes: lista.filter((o) => o.pai == null).map((o) => indice.get(o.nome)!) }],
    nodes: nodesGlb,
    animations: [{ name: nome, channels: canais, samplers }],
    buffers: [{ byteLength: deslocamento }],
    bufferViews: views,
    accessors: acessores,
  }

  return glb(json, blocos, deslocamento)
}

/** Monta o GLB (JSON + BIN), com o alinhamento a 4 bytes. */
function glb(json: unknown, blocos: Float32Array[], tamanhoBin: number): Uint8Array {
  const texto = new TextEncoder().encode(JSON.stringify(json))
  const padJson = (4 - (texto.length % 4)) % 4
  const padBin = (4 - (tamanhoBin % 4)) % 4
  const total = 12 + 8 + texto.length + padJson + 8 + tamanhoBin + padBin
  const out = new Uint8Array(total)
  const dv = new DataView(out.buffer)
  dv.setUint32(0, 0x46546c67, true)
  dv.setUint32(4, 2, true)
  dv.setUint32(8, total, true)
  let off = 12
  dv.setUint32(off, texto.length + padJson, true)
  dv.setUint32(off + 4, 0x4e4f534a, true)
  off += 8
  out.set(texto, off)
  off += texto.length
  for (let i = 0; i < padJson; i++) out[off++] = 0x20
  dv.setUint32(off, tamanhoBin + padBin, true)
  dv.setUint32(off + 4, 0x004e4942, true)
  off += 8
  for (const bloco of blocos) {
    out.set(new Uint8Array(bloco.buffer, bloco.byteOffset, bloco.byteLength), off)
    off += bloco.byteLength
  }
  return out
}
