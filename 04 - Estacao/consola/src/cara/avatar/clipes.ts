// ───────────────────────────────────────────────────────────────────────────
//  CLIPES — o catálogo de animações do corpo da Raven
//
//  Onde corre a animação (o que o three-vrm faz por nós):
//
//    rig normalizado  "Normalized_<osso>"  ← o mixer escreve AQUI
//          │  (VRMHumanoid.update, a cada frame)
//          ▼
//    rig cru          "J_Bip_C_Hips"…       ← o corpo real
//          │
//          ▼
//    spring bones     cabelo, saia, mangas    ← simulados pelo three-vrm
//
//  O rig normalizado é um HUMANOIDE PADRÃO em T-pose: `hips`, `spine`, `chest`,
//  `neck`, `head`, `leftUpperArm`… É por isso que uma animação feita num corpo
//  serve noutro corpo: é o mesmo esqueleto lógico.
//
//  Duas fontes de clip:
//   · `vrma`   — o formato oficial (VRMC_vrm_animation). Traz ossos +
//                 expressões + lookAt num só ficheiro.
//   · `gerado` — clip criado em código (o idle de teste). Serve para provar a
//                 máquina sem depender de ficheiros externos.
//
//  As tags `anim` que a Raven escreve nas frases (`[ANIM:pose_raven]`) entram
//  por `ANIM_PARA_CLIPE`.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRMCore, VRMHumanBoneName } from "@pixiv/three-vrm"
import type { EixosBraco } from "./contrato.ts"
import { espelhoDoRig } from "./contrato.ts"
import type { PresetMao } from "./maos"

export type FonteClip = "vrma" | "gerado"

export type ClipRaven = {
  /** Tag que a Raven escreve (`[ANIM:olhar]` → `olhar`). */
  anim: string
  /** Como se obtém o clip. */
  fonte: FonteClip
  /** Ficheiro `.vrma` (quando `fonte: "vrma"`). */
  url?: string
  /** O clip repete? */
  loop?: boolean
  /** Duração em segundos (para os gerados). */
  duracao?: number
  /** Peso na mistura (0..1). */
  peso?: number
  /** Quanto tempo a pose fica segurada depois de acabar (s). */
  hold?: number
  /** Forma da mão durante o gesto (preset). */
  mao?: PresetMao
}

/** O catálogo: `anim` → clip. */
export const CLIPES: Record<string, ClipRaven> = {
  idle: { anim: "idle", fonte: "gerado", loop: true, duracao: 6.4, peso: 1 },
  respirar: { anim: "respirar", fonte: "gerado", loop: true, duracao: 3.2, peso: 1 },
  olhar: { anim: "olhar", fonte: "gerado", loop: false, duracao: 3, peso: 1 },
  pose_raven: { anim: "pose_raven", fonte: "vrma", url: "/assets/anims/pose_raven.vrma", loop: false, duracao: 1, hold: 3, peso: 1 },
  bracos_cruzados: { anim: "bracos_cruzados", fonte: "vrma", url: "/assets/anims/pose_bracos_cruzados.vrma", loop: false, duracao: 1, hold: 3, peso: 1 },
}

/** As tags `anim` que a Raven pode usar e o clip que cada uma pede. */
export const ANIM_PARA_CLIPE: Record<string, string> = {
  idle: "idle",
  respirar: "respirar",
  olhar: "olhar",
  pose_raven: "pose_raven",
  bracos_cruzados: "bracos_cruzados",
}

/** O clip pedido por uma tag `anim` (ou null se não houver). */
export function clipParaAnim(anim: string): ClipRaven | null {
  const chave = ANIM_PARA_CLIPE[(anim || "").trim().toLowerCase()]
  if (!chave) return null
  return CLIPES[chave] ?? null
}

// ───────────────────────────────────────────────────────────────────────────
//  O REPOUSO
//
//  O `VRMHumanoidRig` do three-vrm é um rig SINTÉTICO: nasce com todos os ossos
//  em rotação identidade (só as posições são copiadas do modelo). Por isso o
//  repouso não se LÊ do rig — define-se aqui.
//
//  E tem de ser ABSOLUTO (`copy`), nunca multiplicativo (`multiply`): um delta
//  aplicado duas vezes roda os braços a dobrar; aplicado com o sinal oposto
//  devolve-os à T-pose. Foi esse o bug: cada remontagem voltava a somar o delta.
// ───────────────────────────────────────────────────────────────────────────

/** Quaternion a partir de ângulos de Euler em RADIANOS (ordem YXZ). */
export function q(x = 0, y = 0, z = 0): [number, number, number, number] {
  return new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(x, y, z, "YXZ"))
    .toArray() as [number, number, number, number]
}

/** Abertura de reserva (quando não há medidas do corpo a respeitar). */
export const ABERTURA_PADRAO = 10

/** O ângulo (rad) que leva o braço da bind-pose (T-pose ou A-pose) à vertical ao corpo. */
function quedaDoBraco(aberturaGraus: number, inclinacaoBaseRad = 0): number {
  const alvoQueda = Math.PI / 2 - (aberturaGraus * Math.PI) / 180
  return Math.max(0, alvoQueda - inclinacaoBaseRad)
}

/**
 * A direção que o braço deve tomar no repouso: para baixo, aberto o suficiente
 * para a mão passar a coxa.
 *
 * O lado (esquerda/direita) vem do EIXO do corpo, não de uma constante: se o
 * braço está em +X, a abertura é para +X; se está em −X, é para −X. Assim a mão
 * nunca cruza a linha do corpo, seja qual for o modelo.
 */
function alvoDoBraco(aberturaGraus: number, eixo: THREE.Vector3): THREE.Vector3 {
  const a = (aberturaGraus * Math.PI) / 180
  const lado = eixo.x >= 0 ? 1 : -1
  return new THREE.Vector3(lado * Math.sin(a), -Math.cos(a), 0)
}

/** A rotação que leva o eixo real do braço até `alvoDoBraco` (padrão do studio: `An` + `setFromUnitVectors`). */
function rotacaoDoBraco(aberturaGraus: number, eixo: EixosBraco["left"]): [number, number, number, number] {
  const u = new THREE.Vector3(eixo[0], eixo[1], eixo[2])
  if (u.lengthSq() < 1e-8) u.set(1, 0, 0)
  u.normalize()
  return new THREE.Quaternion().setFromUnitVectors(u, alvoDoBraco(aberturaGraus, u)).toArray() as [
    number,
    number,
    number,
    number,
  ]
}

/**
 * O repouso para uma abertura (graus) e eixos medidos do corpo.
 *
 * Com `eixos` (o caminho vivo), a queda nasce da direção REAL do braço: nenhum
 * ângulo mágico e nenhuma suposição sobre o lado. Um VRM 1.0 tem o braço
 * esquerdo em +X e a rotação é a de sempre; um VRM 0.x (que olha para −Z)
 * tem-no em −X e a mesma conta desce-o em vez de o levantar.
 *
 * Sem `eixos` (rigs de teste) usa-se a fórmula angular, que é o caso particular
 * do VRM 1.0. Se o modelo já nasce em A-pose (inclinacaoBaseRad > 0.2 rad, como
 * no Daz G8), a queda é apenas a diferença e os antebraços não recebem rotação
 * forçada externa (evitando torção não-anatômica).
 */
export function repousoCom(
  aberturaGraus: number,
  inclinacaoBaseRad = 0,
  eixos?: EixosBraco,
): Record<string, [number, number, number, number]> {
  const queda = quedaDoBraco(aberturaGraus, inclinacaoBaseRad)
  const ehApose = inclinacaoBaseRad > 0.2
  const braco = (lado: "left" | "right") =>
    eixos ? rotacaoDoBraco(aberturaGraus, eixos[lado]) : lado === "left" ? q(0, 0, -queda) : q(0, 0, queda)
  return {
    leftUpperArm: braco("left"),
    rightUpperArm: braco("right"),
    leftLowerArm: ehApose ? q(0, 0, 0) : q(0, -0.12, -0.03),
    rightLowerArm: ehApose ? q(0, 0, 0) : q(0, 0.12, 0.03),
  }
}

/** O repouso de reserva (10°, medido no VRM de teste). */
export const REPOUSO = repousoCom(ABERTURA_PADRAO, 0)

/** Os ossos que a camada viva mexe (e que o repouso repõe a cada frame). */
export const OSSOS_VIVOS = [
  "hips",
  "spine",
  "chest",
  "neck",
  "head",
  ...Object.keys(REPOUSO),
  // As mãos podem ser animadas por um gesto (palma a balançar). Repô-las a cada
  // frame garante que um gesto interrompido a meio do fade não deixa a mão
  // torcida.
  "leftHand",
  "rightHand",
]

/** O repouso como mapa osso → quaternion (uma instância nova por montagem). */
export function reposeInicial(
  aberturaGraus = ABERTURA_PADRAO,
  inclinacaoBaseRad = 0,
  eixos?: EixosBraco,
): Map<string, THREE.Quaternion> {
  const mapa = new Map<string, THREE.Quaternion>()
  for (const [osso, rot] of Object.entries(repousoCom(aberturaGraus, inclinacaoBaseRad, eixos))) {
    mapa.set(osso, new THREE.Quaternion(rot[0], rot[1], rot[2], rot[3]))
  }
  return mapa
}

/** O mínimo que o repouso precisa do corpo (permite testar sem um VRM). */
export type RigComOssos = {
  humanoid: {
    getNormalizedBoneNode: (osso: string) => THREE.Object3D | null | undefined
  }
}

/**
 * Repõe o repouso de um osso — **em absoluto**.
 *
 * Ossos fora do mapa ficam em identidade (a pose de repouso do rig normalizado);
 * os braços ficam na rotação que os desce ao corpo. Repetir é inofensivo: o
 * resultado é sempre o mesmo, nunca a soma.
 */
export function reporRepouso(
  rig: RigComOssos,
  osso: string,
  repouso: Map<string, THREE.Quaternion>,
): void {
  const no = rig.humanoid.getNormalizedBoneNode(osso)
  if (!no) return
  const base = repouso.get(osso)
  if (base) no.quaternion.copy(base)
  else no.quaternion.identity()
}

// ───────────────────────────────────────────────────────────────────────────
//  Os clips GERADOS
//
//  São escritos sobre o rig NORMALIZADO (nomes `Normalized_<osso>`), que é o
//  que o mixer consome.
//
//  ==TUDO É DELTA EM RELAÇÃO À POSE DE REPOUSO==: o three-vrm constrói o rig
//  normalizado a partir da pose do modelo. No VRM de teste (VRoid) essa pose é a
//  T-pose (braços esticados) — o delta dos braços é que os desce.
//
//  O `repouso` é capturado no arranque (depois de aplicada a pose dos braços),
//  para o clip nascer sempre da MESMA base — e não da pose do instante.
// ───────────────────────────────────────────────────────────────────────────

/**
 * O nó normalizado de um osso do humanoid (null se o corpo não o tem).
 *
 * O three-vrm cria o rig normalizado com o nome `Normalized_<osso cru>`
 * (ex.: `Normalized_J_Bip_C_Hips`) e é aí que o mixer escreve. Por isso o
 * track tem de usar o nome TAL COMO ESTÁ — é o que o `createVRMAnimationClip`
 * faz pelos ficheiros `.vrma`.
 */
function noNormalizado(vrm: VRMCore, osso: VRMHumanBoneName): THREE.Object3D | null {
  return vrm.humanoid.getNormalizedBoneNode(osso)
}

function quat(eixo: "x" | "y" | "z", grau: number): THREE.Quaternion {
  const rad = (grau * Math.PI) / 180
  if (eixo === "x") return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rad)
  if (eixo === "y") return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rad)
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rad)
}

/**
 * Um delta em graus, já conjugado com a moldura do corpo: numa moldura
 * espelhada (VRM 0.x) as componentes X e Z invertem-se, o Y não. Sem isto o
 * peito inspiraria para trás em vez de para a frente.
 */
function delta(eixo: "x" | "y" | "z", grau: number, espelho: 1 | -1): THREE.Quaternion {
  return quat(eixo, eixo === "y" ? grau : grau * espelho)
}

/**
 * Um clip gerado: uma onda suave num osso.
 * `caminho` = [tempo, eixo, graus] — o valor é um DELTA em relação à pose de
 * repouso do rig (que já é a pose do modelo).
 *
 * `repouso` é a pose capturada no arranque: sem ela, o clip nasceria da pose
 * do instante (meio de uma animação) e o gesto saltava.
 */
function clipGerado(
  vrm: VRMCore,
  nome: string,
  osso: VRMHumanBoneName,
  caminho: Array<[number, "x" | "y" | "z", number]>,
  duracao: number,
  repouso?: Map<string, THREE.Quaternion>,
): THREE.AnimationClip | null {
  const no = noNormalizado(vrm, osso)
  if (!no) return null
  const espelho = espelhoDoRig(vrm)
  // O repouso do rig normalizado é a IDENTIDADE (o three-vrm constrói-o assim);
  // os braços são a exceção e vêm no mapa. Nunca ler o quaternion do nó: no
  // momento em que o clip nasce ele pode já ter um gesto ou lixo de outra montagem.
  const base = repouso?.get(osso) ?? new THREE.Quaternion()
  const tempos = caminho.map((c) => c[0])
  const valores: number[] = []
  for (const c of caminho) {
    const q = base.clone().multiply(delta(c[1], c[2], espelho))
    valores.push(q.x, q.y, q.z, q.w)
  }
  const track = new THREE.QuaternionKeyframeTrack(`${no.name}.quaternion`, tempos, valores)
  return new THREE.AnimationClip(nome, duracao, [track])
}

/**
 * O IDLE: a Raven respira e pesa de um lado para o outro. É o clip de base —
 * corre sempre, em loop, e é o que o corpo faz quando não há gesto.
 */
export function criarClipIdle(
  vrm: VRMCore,
  repouso?: Map<string, THREE.Quaternion>,
): THREE.AnimationClip | null {
  // ==UMA SÓ DURAÇÃO PARA TODAS AS TRACKS==: o clip vale o tempo da track
  // mais longa. Se as tracks tiverem períodos diferentes, a mais longa é
  // cortada no fim do clip e salta no loop (o corpo dá um solavanco).
  const PERIODO = 6.4
  const clip = clipGerado(
    vrm,
    "idle",
    "chest",
    [
      [0, "x", -1.1],
      [1.6, "x", 1.1],
      [3.2, "x", -1.1],
      [4.8, "x", 1.1],
      [6.4, "x", -1.1],
    ],
    PERIODO,
    repouso,
  )
  if (!clip) return null
  // O peso do corpo: uma oscilação lenta da anca, em Z (inclinação lateral).
  const anca = clipGerado(
    vrm,
    "idle-anca",
    "hips",
    [
      [0, "z", 0.6],
      [3.2, "z", -0.6],
      [6.4, "z", 0.6],
    ],
    PERIODO,
    repouso,
  )
  if (anca) clip.tracks.push(...anca.tracks)
  return clip
}

/** RESPIRAR: só o peito, mais marcado (para fala). */
export function criarClipRespirar(
  vrm: VRMCore,
  repouso?: Map<string, THREE.Quaternion>,
): THREE.AnimationClip | null {
  return clipGerado(
    vrm,
    "respirar",
    "chest",
    [
      [0, "x", -2.2],
      [1.6, "x", 2.2],
      [3.2, "x", -2.2],
    ],
    3.2,
    repouso,
  )
}

// ───────────────────────────────────────────────────────────────────────────
//  OS GESTOS PROCEDURAIS (a tabela)
//
//  Um gesto é DADO, não código: uma lista de `[tempo, osso, {x?, y?, z?}]` em
//  graus, relativa ao repouso. Acrescentar um gesto = acrescentar uma entrada
//  aqui + uma linha no `CLIPES` (e a tag no `ANIM_PARA_CLIPE`, se a fala o pedir).
//
//  Isto é o "formato de clip procedural": o mesmo que um `.vrma` faz, mas em
//  vez de um ficheiro é uma tabela que eu posso escrever e medir.
// ───────────────────────────────────────────────────────────────────────────

export type AngulosGesto = { x?: number; y?: number; z?: number }

/** `[tempo (s), osso, ângulos em GRAUS]` — delta sobre o repouso. */
export type ChaveGesto = [number, VRMHumanBoneName, AngulosGesto]

export type Gesto = {
  duracao: number
  loop?: boolean
  chaves: ChaveGesto[]
}

const rad = (graus = 0) => (graus * Math.PI) / 180

export const GESTOS: Record<string, Gesto> = {
  // A cabeça vira para o lado e volta.
  olhar: {
    duracao: 3,
    chaves: [
      [0, "head", { y: 0 }],
      [1.2, "head", { y: 14 }],
      [2.4, "head", { y: -6 }],
      [3.0, "head", { y: 0 }],
    ],
  },
}

/**
 * Constrói o clip de um gesto: agrupa as chaves por osso e faz uma track por
 * osso (o mixer quer uma `QuaternionKeyframeTrack` por nó).
 */
export function criarClipDoGesto(
  vrm: VRMCore,
  nome: string,
  gesto: Gesto,
  repouso?: Map<string, THREE.Quaternion>,
): THREE.AnimationClip | null {
  const porOsso = new Map<string, { tempos: number[]; valores: number[] }>()
  const espelho = espelhoDoRig(vrm)
  for (const [tempo, osso, ang] of gesto.chaves) {
    const no = noNormalizado(vrm, osso)
    if (!no) continue
    const base = repouso?.get(osso) ?? new THREE.Quaternion()
    const alvo = base.clone().multiply(
      new THREE.Quaternion(...q(rad(ang.x) * espelho, rad(ang.y), rad(ang.z) * espelho)),
    )
    const acc = porOsso.get(no.name) ?? { tempos: [], valores: [] }
    acc.tempos.push(tempo)
    acc.valores.push(alvo.x, alvo.y, alvo.z, alvo.w)
    porOsso.set(no.name, acc)
  }
  if (porOsso.size === 0) return null
  const tracks = [...porOsso.entries()].map(
    ([osso, acc]) => new THREE.QuaternionKeyframeTrack(`${osso}.quaternion`, acc.tempos, acc.valores),
  )
  return new THREE.AnimationClip(nome, gesto.duracao, tracks)
}

/** Cria o clip correspondente a uma entrada do catálogo. */
export function criarClip(
  vrm: VRMCore,
  clip: ClipRaven,
  repouso?: Map<string, THREE.Quaternion>,
): THREE.AnimationClip | null {
  // Gestos: basta existirem na tabela. Nada de `case` por gesto novo.
  const gesto = GESTOS[clip.anim]
  if (gesto) return criarClipDoGesto(vrm, clip.anim, gesto, repouso)

  switch (clip.anim) {
    case "idle":
      return criarClipIdle(vrm, repouso)
    case "respirar":
      return criarClipRespirar(vrm, repouso)
    default:
      return null
  }
}
