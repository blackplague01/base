// ───────────────────────────────────────────────────────────────────────────
//  VRMA EXPORT — escrever um `.vrma` a partir da pose que está em cena
//
//  Formato (público): glTF 2.0 (GLB) + `VRMC_vrm_animation` 1.0.
//  Um nó por osso do humanoid (nome do osso), no repouso; uma animação "pose"
//  com DUAS chaves iguais (t=0 e t=1) por osso + a translação das ancas.
//
//  ==O QUE SE GUARDA SÃO AS ROTAÇÕES DO RIG NORMALIZADO== — as mesmas que o
//  `VRMAnimationLoaderPlugin` lê. A translação das ancas vai no formato do
//  exportador de referência (posição de repouso), e o nosso carregador corta-a.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm"

type Osso = { nome: VRMHumanBoneName; no: THREE.Object3D; pai: VRMHumanBoneName | null }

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
 * Exporta a pose dada (ou a pose atual, se `pose` for null) como `.vrma`.
 * Devolve os bytes do GLB, ou null se o corpo não tiver humanoid.
 */
export function exportarVrma(
  vrm: VRM,
  pose: Map<string, THREE.Quaternion> | null,
  nome = "pose",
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

  // ── binário: tempos [0,1] + rotações + translação das ancas ───────────────
  const blocos: Float32Array[] = []
  const views: Array<{ buffer: number; byteOffset: number; byteLength: number }> = []
  const acessores: Array<Record<string, unknown>> = []
  let deslocamento = 0
  const adicionar = (arr: Float32Array, tipo: string, count: number, minMax?: boolean) => {
    blocos.push(arr)
    views.push({ buffer: 0, byteOffset: deslocamento, byteLength: arr.byteLength })
    deslocamento += arr.byteLength
    const acc: Record<string, unknown> = {
      bufferView: views.length - 1,
      componentType: 5126,
      count,
      type: tipo,
    }
    if (minMax) {
      acc.min = [0]
      acc.max = [1]
    }
    acessores.push(acc)
    return acessores.length - 1
  }

  const tempos = adicionar(new Float32Array([0, 1]), "SCALAR", 2, true)
  const canais: Array<Record<string, unknown>> = []
  const samplers: Array<Record<string, unknown>> = []
  for (const n of nodes) {
    const q = n._rot
    const acc = adicionar(new Float32Array([q.x, q.y, q.z, q.w, q.x, q.y, q.z, q.w]), "VEC4", 2)
    samplers.push({ input: tempos, output: acc, interpolation: "LINEAR" })
    canais.push({ sampler: samplers.length - 1, target: { node: indice.get(n.name as VRMHumanBoneName)!, path: "rotation" } })
  }
  // Translação das ancas (repouso).
  const anca = lista.find((o) => o.nome === "hips")
  if (anca) {
    const r = repouso(anca.no)
    const acc = adicionar(new Float32Array([r.x, r.y, r.z, r.x, r.y, r.z]), "VEC3", 2)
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
