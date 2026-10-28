// ───────────────────────────────────────────────────────────────────────────
//  CONTRATO DO MODELO — o que muda de um VRM para outro
//
//  O VRM garante os OSSOS (humanoid) e as rotações dos clips. Não garante as
//  PROPORÇÕES. Um braço de 40 cm e um de 55 cm aceitam o mesmo clip, mas a mão
//  cai em sítios diferentes — e o ângulo que põe a mão "ao lado do corpo" num
//  modelo mete-a dentro da coxa noutro.
//
//  Por isso: nada de ângulos mágicos. Mede-se o corpo carregado e DERIVA-SE:
//
//    · a abertura dos braços (para a mão passar a coxa);
//    · a inclinação base do braço (T-pose vs A-pose);
//    · a altura do alvo do olhar (os olhos);
//    · o enquadramento das três câmaras (altura e distância).
//
//  Tudo é lido do rig NORMALIZADO, que nasce em identidade: as posições são os
//  offsets do repouso e a soma delas ao longo da cadeia dá a posição mundial
//  sem precisar de matrizes.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMCore, VRMHumanBoneName } from "@pixiv/three-vrm"

/**
 * O eixo de cada braço no repouso (ombro → cotovelo), normalizado.
 *
 * É o que diz em que lado do corpo o modelo põe o braço: um VRM 1.0 olha para +Z
 * e tem o esquerdo em **+X**; um VRM 0.x olha para −Z e tem-no em **−X**. A mesma
 * rotação que desce o braço num levanta-o no outro — por isso a rotação do
 * repouso deriva daqui e não de um ângulo com sinal fixo.
 */
export type EixosBraco = {
  left: [number, number, number]
  right: [number, number, number]
}

export type Medidas = {
  /** Y do ponto mais baixo do corpo. */
  base: number
  /** Y do ponto mais alto (cabelo incluído). */
  topo: number
  /** topo − base. */
  altura: number
  /** |X| da junta do ombro. */
  ombroX: number
  /** |X| da borda da coxa (estimada a partir da junta). */
  coxaX: number
  /** Comprimento ombro → mão. */
  braco: number
  /** Y dos olhos (alvo do lookAt). */
  olhoY: number
  /** Inclinação nativa do braço no rig bind-pose (rad). 0 para T-pose; ~0.8 para A-pose (Daz). */
  inclinacaoBraco: number
  /** O eixo real de cada braço. Opcional: sem ele assume-se a convenção VRM 1.0. */
  eixosBraco?: EixosBraco
}

export type Moldura = { base: number; topo: number; altura: number }

/**
 * A moldura do rig: `+1` se o braço esquerdo está em **+X** (VRM 1.0, que olha
 * para +Z); `−1` se está em **−X** (VRM 0.x, que olha para −Z).
 *
 * Numa moldura espelhada, uma rotação em X ou Z leva o membro para o lado
 * oposto da mesma rotação num VRM 1.0 — as duas componentes têm de ser
 * conjugadas (o Y não). O oficial é +1, por isso os ângulos medidos no v1.1
 * continuam exactamente iguais.
 */
export function espelhoDoRig(vrm: VRMCore): 1 | -1 {
  const no = vrm.humanoid.getNormalizedBoneNode("leftLowerArm")
  return no && no.position.x < 0 ? -1 : 1
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

/**
 * Posição de um osso no espaço do rig normalizado.
 *
 * O rig nasce em identidade, por isso a posição é a soma das translações até à
 * raiz — é independente de qualquer rotação que já lhe tenhamos dado.
 */
function posicaoNoRig(vrm: VRM, osso: VRMHumanBoneName): THREE.Vector3 | null {
  const no = vrm.humanoid.getNormalizedBoneNode(osso)
  if (!no) return null
  const p = new THREE.Vector3()
  let atual: THREE.Object3D | null = no
  while (atual) {
    p.add(atual.position)
    atual = atual.parent
    if (atual && !atual.name.startsWith("Normalized_")) break
  }
  return p
}

/** Mede o corpo carregado. Chamar antes de posar o rig. */
export function medidasDoVrm(vrm: VRM): Medidas {
  const caixa = new THREE.Box3().setFromObject(vrm.scene)
  const base = Number.isFinite(caixa.min.y) ? caixa.min.y : 0
  const topo = Number.isFinite(caixa.max.y) ? caixa.max.y : 1.66
  const altura = Math.max(0.5, topo - base)

  const ombro = posicaoNoRig(vrm, "leftUpperArm")
  const cotovelo = posicaoNoRig(vrm, "leftLowerArm")
  const anca = posicaoNoRig(vrm, "leftUpperLeg")
  const olho = posicaoNoRig(vrm, "leftEye")
  const cabeca = posicaoNoRig(vrm, "head")

  // O comprimento do braço é a soma dos offsets (independe de rotações).
  const braco = Math.max(
    0.3,
    distanciaLocal(vrm, "leftUpperArm", "leftLowerArm") + distanciaLocal(vrm, "leftLowerArm", "leftHand"),
  )

  // A coxa: a junta está a |x| do centro e a malha ocupa ~1,05× isso. É a única
  // medida que a spec não dá (não há largura de perna no humanoid), por isso é
  // uma estimativa — mas escala com o corpo, ao contrário de um número fixo.
  const coxaX = anca ? Math.abs(anca.x) * 2.05 + 0.005 : 0.155

  // Detecta se o modelo nasce em A-pose (cotovelo abaixo do ombro) ou T-pose pura (Y alinhado)
  const inclinacaoBraco =
    ombro && cotovelo
      ? Math.atan2(Math.max(0, ombro.y - cotovelo.y), Math.max(0.01, Math.abs(cotovelo.x - ombro.x)))
      : 0

  return {
    base,
    topo,
    altura,
    ombroX: ombro ? Math.abs(ombro.x) : 0.112,
    coxaX,
    braco,
    olhoY: olho ? olho.y : (cabeca?.y ?? topo - 0.12) + 0.06,
    inclinacaoBraco,
    eixosBraco: { left: eixoDoBraco(vrm, "left"), right: eixoDoBraco(vrm, "right") },
  }
}

/**
 * O eixo do braço no repouso (ombro → cotovelo), normalizado.
 *
 * Lido do offset local do antebraço no rig normalizado — o mesmo dado que o
 * `An()` do studio usa. Devolve a convenção VRM 1.0 (+X à esquerda) quando o
 * corpo não tem o osso, para nunca rebentar por falta de um braço.
 */
function eixoDoBraco(vrm: VRM, lado: "left" | "right"): [number, number, number] {
  const no = vrm.humanoid.getNormalizedBoneNode(`${lado}LowerArm` as VRMHumanBoneName)
  const v = no?.position
  if (!v || v.lengthSq() < 1e-8) return lado === "left" ? [1, 0, 0] : [-1, 0, 0]
  const n = v.length()
  return [v.x / n, v.y / n, v.z / n]
}

/** Distância entre dois ossos vizinhos, a partir do offset local do filho. */
function distanciaLocal(vrm: VRM, pai: VRMHumanBoneName, filho: VRMHumanBoneName): number {
  const noPai = vrm.humanoid.getNormalizedBoneNode(pai)
  const noFilho = vrm.humanoid.getNormalizedBoneNode(filho)
  if (!noPai || !noFilho || noFilho.parent !== noPai) return 0.2
  return noFilho.position.length()
}

/**
 * Quantos graus o braço fica aberto para a mão passar a coxa.
 *
 * A mão cai a `ombroX + braco·sin(abertura)`. Queremos que chegue a `coxaX`
 * com uma margem. Ângulo negativo (ombros largos) fica em 0 — os braços caem
 * na vertical e já passam.
 */
export function aberturaPara(m: Medidas, margem = 0.02): number {
  const alvo = m.coxaX + margem
  const sen = (alvo - m.ombroX) / Math.max(0.1, m.braco)
  return clamp((Math.asin(clamp(sen, -1, 1)) * 180) / Math.PI, 0, 14)
}

export type ModoCamera = "close" | "torso" | "inteiro"

export type PresetCamera = {
  /** Altura do alvo (o ponto para onde a câmara olha). */
  alvoY: number
  fov: number
  /** Distância da câmara ao alvo. */
  distancia: number
}

/**
 * As três câmaras derivadas do corpo.
 *
 * `alturaDoQuadro` é quanto o corpo ocupa no eixo vertical; a distância sai da
 * tangente do meio-fov (three.js usa fov VERTICAL). Assim nenhum modelo fica
 * cortado nem perdido ao longe.
 */
export function presetsDe(m: Moldura): Record<ModoCamera, PresetCamera> {
  const altura = Math.max(0.5, m.altura)
  const quadro = (fracao: number, fov: number, alvoY: number): PresetCamera => {
    const alturaDoQuadro = altura * fracao
    const distancia = alturaDoQuadro / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2))
    return { alvoY, fov, distancia }
  }
  return {
    // O rosto: do queixo ao topo do cabelo, com folga.
    close: quadro(0.24, 32, m.topo - altura * 0.1),
    // Do braço à cabeça.
    torso: quadro(0.62, 36, m.base + altura * 0.72),
    // O corpo todo, com folga em cima e em baixo.
    inteiro: quadro(1.08, 38, m.base + altura * 0.5),
  }
}
