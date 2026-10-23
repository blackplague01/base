// ───────────────────────────────────────────────────────────────────────────
//  VRMA — clips vindos de ficheiro
//
//  O `.vrma` é glTF + `VRMC_vrm_animation` (spec 1.0). O
//  `VRMAnimationLoaderPlugin` lê-o e o `createVRMAnimationClip` converte-o num
//  `AnimationClip` sobre o rig NORMALIZADO — o mesmo mixer dos gestos gerados.
//
//  ==DUAS DIFERENÇAS EM RELAÇÃO AOS GERADOS==:
//   1. a pose é ABSOLUTA (inclui os braços, não é delta sobre o repouso);
//   2. traz a TRANSLACÃO das ancas do modelo que a exportou — aplicada a outro
//      corpo, move-o. Por isso a translação é cortada; a rotação fica.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import type { VRM } from "@pixiv/three-vrm"
import {
  VRMAnimationLoaderPlugin,
  createVRMAnimationClip,
  type VRMAnimation,
} from "@pixiv/three-vrm-animation"

const cache = new Map<string, THREE.AnimationClip>()

/** Esquece os clips carregados (troca de modelo / hot reload). */
export function limparCacheVrma(): void {
  cache.clear()
}

/**
 * Corta a track de TRANSLACÃO.
 *
 * O `.vrma` guarda a posição das ancas do modelo que o exportou (ex.: 0,893 m
 * no manequim). Num corpo diferente, isso empurra o corpo para o chão. As
 * rotações são retargetáveis; as translações não.
 */
export function semTranslacao(clip: THREE.AnimationClip): THREE.AnimationClip {
  const tracks = clip.tracks.filter((t) => !t.name.endsWith(".position"))
  return new THREE.AnimationClip(clip.name, clip.duration, tracks)
}

/** Carrega um `.vrma` e devolve o clip (com cache por URL). */
export async function carregarVrma(url: string, vrm: VRM): Promise<THREE.AnimationClip | null> {
  const guardado = cache.get(url)
  if (guardado) return guardado

  const loader = new GLTFLoader()
  loader.register((parser) => new VRMAnimationLoaderPlugin(parser))
  const gltf = await loader.loadAsync(url)

  const animacoes = (gltf.userData as { vrmAnimations?: VRMAnimation[] }).vrmAnimations
  const animacao = animacoes?.[0]
  if (!animacao) return null

  const clip = semTranslacao(createVRMAnimationClip(animacao, vrm))
  cache.set(url, clip)
  return clip
}

/** Uma pose estática: osso (nome do nó normalizado) → quaternion. */
export type PoseVrma = {
  nome: string
  duracao: number
  ossos: Map<string, THREE.Quaternion>
}

/**
 * Carrega um `.vrma` como POSE (não como clip animado).
 *
 * O exportador do ImageToVRMPose escreve uma pose estática (2 chaves iguais).
 * Aplicá-la directamente — com fade — evita o mixer e dá controlo do `hold`.
 * Um `.vrma` com movimento verdadeiro (várias chaves) usaria o mixer.
 */
/** O clip tem movimento (mais de 2 chaves / dura mais de 2 s)? */
export function ehAnimada(clip: THREE.AnimationClip): boolean {
  if (clip.duration > 2) return true
  return clip.tracks.some((t) => t.times.length > 2)
}

/** Extrai a POSE (primeira chave de cada osso) de um clip estático. */
export function poseDoClip(clip: THREE.AnimationClip): Map<string, THREE.Quaternion> | null {
  const ossos = new Map<string, THREE.Quaternion>()
  for (const track of clip.tracks) {
    if (!track.name.endsWith(".quaternion")) continue
    const osso = track.name.slice(0, -".quaternion".length)
    const v = track.values
    ossos.set(osso, new THREE.Quaternion(v[0], v[1], v[2], v[3]))
  }
  return ossos.size > 0 ? ossos : null
}

export async function carregarPose(url: string, vrm: VRM): Promise<PoseVrma | null> {
  const clip = await carregarVrma(url, vrm)
  if (!clip) return null
  const ossos = new Map<string, THREE.Quaternion>()
  for (const track of clip.tracks) {
    if (!track.name.endsWith(".quaternion")) continue
    const osso = track.name.slice(0, -".quaternion".length)
    const v = track.values
    ossos.set(osso, new THREE.Quaternion(v[0], v[1], v[2], v[3]))
  }
  if (ossos.size === 0) return null
  return { nome: clip.name, duracao: clip.duration, ossos }
}
