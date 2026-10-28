// ─────────────────────────────────────────────────────────────────────────────
//  FOOT IK & FULL-BODY GROUNDING — Cinemática Inversa Analítica para Pernas
//  Elimina a flutuação dos pés e o afundamento no solo em posturas agachadas,
//  reverências e combate.
//
//  Algoritmo: Two-Bone IK analítico pela Lei dos Cossenos com Vetor Polar.
//  Zero iterações numéricas, zero custo de CPU, compatibilidade VRM 1.0.
// ─────────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm"

export type MedidasPerna = {
  comprimentoCoxa: number // L1 (m)
  comprimentoCanela: number // L2 (m)
  comprimentoTotal: number // L1 + L2 (m)
}

const EIXO_REPOUSO_PERNA = new THREE.Vector3(0, -1, 0)

/**
 * Mede as dimensões reais dos ossos da perna no rig do VRM.
 */
export function medirPerna(vrm: VRM, lado: "left" | "right"): MedidasPerna {
  const nomeCanela: VRMHumanBoneName = lado === "left" ? "leftLowerLeg" : "rightLowerLeg"
  const nomePe: VRMHumanBoneName = lado === "left" ? "leftFoot" : "rightFoot"

  const noCanela = vrm.humanoid.getNormalizedBoneNode(nomeCanela)
  const noPe = vrm.humanoid.getNormalizedBoneNode(nomePe)

  let L1 = 0.42
  let L2 = 0.4
  if (noCanela && noCanela.position.length() > 0.05) {
    L1 = noCanela.position.length()
  }
  if (noPe && noPe.position.length() > 0.05) {
    L2 = noPe.position.length()
  }

  return {
    comprimentoCoxa: L1,
    comprimentoCanela: L2,
    comprimentoTotal: L1 + L2,
  }
}

export interface SolucaoTwoBoneIK {
  rotCoxa: THREE.Quaternion
  rotCanela: THREE.Quaternion
  anguloFlexaoJoelho: number
}

/**
 * Resolve analiticamente a cinemática inversa de 2 ossos pela Lei dos Cossenos.
 *
 * @param posQuadril Posição de origem da coxa
 * @param posAlvoPe Posição desejada do tornozelo/pé
 * @param vetorPolar Direção para onde o joelho deve flexionar (frente: +Z)
 * @param L1 Comprimento da coxa
 * @param L2 Comprimento da canela
 */
export function resolverTwoBoneIK(
  posQuadril: THREE.Vector3,
  posAlvoPe: THREE.Vector3,
  vetorPolar: THREE.Vector3,
  L1: number,
  L2: number,
): SolucaoTwoBoneIK {
  const vecD = new THREE.Vector3().subVectors(posAlvoPe, posQuadril)
  let d = vecD.length()

  // Evita singularidades de colapso ou hiperextensão
  const dMin = Math.abs(L1 - L2) + 0.001
  const dMax = L1 + L2 - 0.001
  d = Math.max(dMin, Math.min(dMax, d))

  const dirD = vecD.clone().normalize()

  // Lei dos Cossenos para o ângulo da coxa em relação à reta quadril-alvo
  const cosAlpha = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)
  const alpha = Math.acos(Math.max(-1, Math.min(1, cosAlpha)))

  // Lei dos Cossenos para o ângulo interno do joelho
  const cosTheta = (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)
  const theta = Math.acos(Math.max(-1, Math.min(1, cosTheta)))
  // O ângulo de flexão é o desvio em relação à perna estendida (180° - theta)
  const flexaoJoelho = Math.PI - theta

  // Vetor normal do plano de flexão (dirD x vetorPolar)
  let normalPlano = new THREE.Vector3().crossVectors(dirD, vetorPolar).normalize()
  if (normalPlano.lengthSq() < 0.001) {
    normalPlano = new THREE.Vector3(1, 0, 0)
  }

  // Vetor de flexão perpendicular a dirD contido no plano
  const dirFlexao = new THREE.Vector3().crossVectors(normalPlano, dirD).normalize()

  // Direção final da coxa: gira dirD em direção a dirFlexao pelo ângulo alpha
  const dirCoxa = new THREE.Vector3()
    .addScaledVector(dirD, Math.cos(alpha))
    .addScaledVector(dirFlexao, Math.sin(alpha))
    .normalize()

  // Rotação da coxa: orienta o eixo nativo de repouso (0, -1, 0) para dirCoxa
  const rotCoxa = new THREE.Quaternion().setFromUnitVectors(EIXO_REPOUSO_PERNA, dirCoxa)

  // Rotação da canela no espaço do joelho: dobra em torno do eixo X local
  const rotCanela = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), flexaoJoelho)

  return {
    rotCoxa,
    rotCanela,
    anguloFlexaoJoelho: flexaoJoelho,
  }
}

export interface OpcoesFootIK {
  alturaHipsOffset?: number // deslocamento Y do quadril em metros (ex: 0 = neutro, -0.25 = agachado)
  travarPeEsquerdo?: boolean
  travarPeDireito?: boolean
  nivelSoloY?: number // Y do solo (padrão: 0.0)
}

/**
 * Aplica Foot IK analítico diretamente no rig VRM normalizado.
 */
export function aplicarFootIKNoVrm(vrm: VRM, opcoes: OpcoesFootIK = {}): void {
  const {
    alturaHipsOffset = 0,
    travarPeEsquerdo = true,
    travarPeDireito = true,
    nivelSoloY = 0.0,
  } = opcoes

  const hipsNode = vrm.humanoid.getNormalizedBoneNode("hips")
  if (!hipsNode) return

  // 1. Ajusta altura de quadril se houver offset
  if (alturaHipsOffset !== 0) {
    hipsNode.position.y += alturaHipsOffset
  }

  const vetorPolar = new THREE.Vector3(0, 0, 1) // Joelhos apontam para frente (+Z)

  // 2. Resolve Perna Esquerda
  if (travarPeEsquerdo) {
    const coxaNo = vrm.humanoid.getNormalizedBoneNode("leftUpperLeg")
    const canelaNo = vrm.humanoid.getNormalizedBoneNode("leftLowerLeg")
    const peNo = vrm.humanoid.getNormalizedBoneNode("leftFoot")

    if (coxaNo && canelaNo && peNo) {
      const medidas = medirPerna(vrm, "left")
      // Posição de mundo da coxa
      const posQuadril = new THREE.Vector3()
      coxaNo.getWorldPosition(posQuadril)

      // Posição de mundo do pé travado no chão
      const posPe = new THREE.Vector3()
      peNo.getWorldPosition(posPe)
      posPe.y = nivelSoloY // Força ancoragem no chão

      const solucao = resolverTwoBoneIK(
        posQuadril,
        posPe,
        vetorPolar,
        medidas.comprimentoCoxa,
        medidas.comprimentoCanela,
      )

      coxaNo.quaternion.copy(solucao.rotCoxa)
      canelaNo.quaternion.copy(solucao.rotCanela)

      // Compensa o pé para permanecer nivelado com o chão
      peNo.quaternion.set(0, 0, 0, 1)
    }
  }

  // 3. Resolve Perna Direita
  if (travarPeDireito) {
    const coxaNo = vrm.humanoid.getNormalizedBoneNode("rightUpperLeg")
    const canelaNo = vrm.humanoid.getNormalizedBoneNode("rightLowerLeg")
    const peNo = vrm.humanoid.getNormalizedBoneNode("rightFoot")

    if (coxaNo && canelaNo && peNo) {
      const medidas = medirPerna(vrm, "right")
      const posQuadril = new THREE.Vector3()
      coxaNo.getWorldPosition(posQuadril)

      const posPe = new THREE.Vector3()
      peNo.getWorldPosition(posPe)
      posPe.y = nivelSoloY

      const solucao = resolverTwoBoneIK(
        posQuadril,
        posPe,
        vetorPolar,
        medidas.comprimentoCoxa,
        medidas.comprimentoCanela,
      )

      coxaNo.quaternion.copy(solucao.rotCoxa)
      canelaNo.quaternion.copy(solucao.rotCanela)
      peNo.quaternion.set(0, 0, 0, 1)
    }
  }

  vrm.update(0)
}
