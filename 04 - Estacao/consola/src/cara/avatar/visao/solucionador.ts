// ───────────────────────────────────────────────────────────────────────────
//  SOLUCIONADOR — dos 33 landmarks para o rig normalizado
//
//  Cada osso tem um EIXO de repouso no rig (o braço esquerdo aponta +X, o
//  direito −X, as pernas −Y, a coluna e a cabeça +Y). O solver roda esse eixo
//  até à direção medida nos landmarks, **de cima para baixo** (o pai primeiro),
//  porque a rotação de um osso é relativa ao pai.
//
//  A conversão MediaPipe → modelo é um mapa de sinais explícito (`EIXOS`):
//  o MediaPipe usa x para a direita, y para baixo e z para a câmara; o VRM usa
//  x para a esquerda, y para cima e z para a frente. O sinal de Z é o único
//  que só se confirma com uma imagem real.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM } from "@pixiv/three-vrm"
import type { Landmark } from "./pose"

// ==MEDIDO NA FOTO REAL (2026-10-22)==: o MediaPipe dá +x para a direita da
// IMAGEM (que é a esquerda do corpo, virado para nós), y para BAIXO e z com o
// valor MENOR para o que está mais perto da câmara. O VRM tem +X para a
// esquerda do corpo, +Y para cima e +Z para a frente.
const EIXOS = { x: 1, y: -1, z: -1 }

const P = (l: Landmark) => new THREE.Vector3(l.x * EIXOS.x, l.y * EIXOS.y, l.z * EIXOS.z)

type Alvo = {
  osso: string
  /** Eixo do osso no repouso (rig normalizado). */
  eixo: THREE.Vector3
  dir: THREE.Vector3
  pai: string
  /** Landmarks de que este osso depende (para o filtro de visibilidade). */
  vis: number[]
}

// ==FRAME DA PALMA NO REPOUSO (medido no raven.vrm, 2026-10-22)==: r = mão→
// meio da mão, o = indicador→mindinho. A palma aponta para −X nas duas mãos.
const PALMA_REST = {
  left: {
    r: new THREE.Vector3(0.235, -0.96, 0.155).normalize(),
    o: new THREE.Vector3(-0.007, 0.036, 0.999).normalize(),
  },
  right: {
    r: new THREE.Vector3(-0.239, -0.959, 0.155).normalize(),
    o: new THREE.Vector3(0.008, 0.036, 0.999).normalize(),
  },
}

/**
 * Rotação que leva o frame da palma de repouso ao frame da foto.
 * A normal da palma é `r x o` à esquerda e `o x r` à direita (mãos espelhadas,
 * como no ImageToVRMPose); a base é (normal, r, normal x r).
 */
function qDePalma(
  lado: "left" | "right",
  r0: THREE.Vector3,
  o0: THREE.Vector3,
  r1: THREE.Vector3,
  o1: THREE.Vector3,
): THREE.Quaternion {
  const normal = (r: THREE.Vector3, o: THREE.Vector3) =>
    (lado === "left" ? new THREE.Vector3().crossVectors(r, o) : new THREE.Vector3().crossVectors(o, r)).normalize()
  const base = (a: THREE.Vector3, r: THREE.Vector3) =>
    new THREE.Matrix4().makeBasis(a, r, new THREE.Vector3().crossVectors(a, r))
  const m = base(normal(r1, o1), r1).multiply(base(normal(r0, o0), r0).transpose())
  return new THREE.Quaternion().setFromRotationMatrix(m)
}

const IDENTIDADE = new THREE.Quaternion()
const EIXO_Z = new THREE.Vector3(0, 0, 1)

// ==LIMITES BIOMECÂNICOS (OpenSim CoordinateLimitForce, 2026-10-23)==:
// Teto fisiológico (em graus) de desvio angular a partir do eixo de repouso,
// impedindo torções aberrantes quando o MediaPipe recebe fotos com oclusão.
export const LIMITES_GRAUS: Record<string, number> = {
  chest: 45,
  leftLowerArm: 150,
  rightLowerArm: 150,
  leftUpperLeg: 135,
  rightUpperLeg: 135,
  leftLowerLeg: 150,
  rightLowerLeg: 150,
}

const MAX_CABECA_YAW = THREE.MathUtils.degToRad(75)
const MAX_CABECA_PITCH = THREE.MathUtils.degToRad(55)
const RITMO_ESCAPULAR = 0.25
const MAX_OMBRO_RAD = THREE.MathUtils.degToRad(18)

/** Restringe a rotação local de uma articulação ao seu limite anatómico. */
export function limitarArticulacao(osso: string, q: THREE.Quaternion): THREE.Quaternion {
  const limiteGraus = LIMITES_GRAUS[osso]
  if (!limiteGraus) return q
  const maxRad = THREE.MathUtils.degToRad(limiteGraus)
  const angulo = IDENTIDADE.angleTo(q)
  if (angulo <= maxRad || angulo < 1e-8) return q
  return IDENTIDADE.clone().slerp(q, maxRad / angulo)
}

/**
 * Ponderação contínua de confiança (OpenSim Weighted IK):
 * - Abaixo de 0.5: descartado (devolve 0 — evita membros inventados fora do quadro).
 * - Entre 0.5 e 0.85: interpola suavemente de 0.25 a 1.0.
 * - Acima de 0.85 (ou omitido = 1.0): peso total (1.0).
 */
export function pesoVisibilidade(mundo: Landmark[], indices: number[]): number {
  let minVis = 1
  for (const i of indices) {
    const v = mundo[i]?.visibility ?? 1
    if (v < 0.5) return 0
    if (v < minVis) minVis = v
  }
  if (minVis >= 0.85) return 1
  return THREE.MathUtils.clamp(0.25 + ((minVis - 0.5) / 0.35) * 0.75, 0.25, 1)
}

/**
 * Resolve a pose a partir dos world landmarks.
 * Devolve o mapa `nome do nó normalizado → quaternion` (ou null se faltarem
 * landmarks).
 */
export function poseDosLandmarks(
  vrm: VRM,
  mundo: Landmark[],
  maos?: { left?: Landmark[]; right?: Landmark[] },
  maosRepouso?: { left?: THREE.Quaternion; right?: THREE.Quaternion },
): Map<string, THREE.Quaternion> | null {
  if (!mundo || mundo.length < 29) return null

  const ombroE = P(mundo[11])
  const ombroD = P(mundo[12])
  const cotoveloE = P(mundo[13])
  const cotoveloD = P(mundo[14])
  const punhoE = P(mundo[15])
  const punhoD = P(mundo[16])
  const ancaE = P(mundo[23])
  const ancaD = P(mundo[24])
  const joelhoE = P(mundo[25])
  const joelhoD = P(mundo[26])
  const tornozeloE = P(mundo[27])
  const tornozeloD = P(mundo[28])
  const nariz = P(mundo[0])

  const ombroMeio = ombroE.clone().add(ombroD).multiplyScalar(0.5)
  const ancaMeio = ancaE.clone().add(ancaD).multiplyScalar(0.5)

  // A ORDEM é a hierarquia: o pai tem de ser resolvido antes do filho.
  const alvos: Alvo[] = [
    { osso: "chest", eixo: new THREE.Vector3(0, 1, 0), dir: ombroMeio.clone().sub(ancaMeio), pai: "spine", vis: [11, 12, 23, 24] },
    { osso: "leftUpperArm", eixo: new THREE.Vector3(1, 0, 0), dir: cotoveloE.clone().sub(ombroE), pai: "chest", vis: [11, 13] },
    { osso: "leftLowerArm", eixo: new THREE.Vector3(1, 0, 0), dir: punhoE.clone().sub(cotoveloE), pai: "leftUpperArm", vis: [13, 15] },
    { osso: "rightUpperArm", eixo: new THREE.Vector3(-1, 0, 0), dir: cotoveloD.clone().sub(ombroD), pai: "chest", vis: [12, 14] },
    { osso: "rightLowerArm", eixo: new THREE.Vector3(-1, 0, 0), dir: punhoD.clone().sub(cotoveloD), pai: "rightUpperArm", vis: [14, 16] },
    { osso: "leftUpperLeg", eixo: new THREE.Vector3(0, -1, 0), dir: joelhoE.clone().sub(ancaE), pai: "hips", vis: [23, 25] },
    { osso: "leftLowerLeg", eixo: new THREE.Vector3(0, -1, 0), dir: tornozeloE.clone().sub(joelhoE), pai: "leftUpperLeg", vis: [25, 27] },
    { osso: "rightUpperLeg", eixo: new THREE.Vector3(0, -1, 0), dir: joelhoD.clone().sub(ancaD), pai: "hips", vis: [24, 26] },
    { osso: "rightLowerLeg", eixo: new THREE.Vector3(0, -1, 0), dir: tornozeloD.clone().sub(joelhoD), pai: "rightUpperLeg", vis: [26, 28] },
  ]

  const local = new Map<string, THREE.Quaternion>()
  const mundoQ = new Map<string, THREE.Quaternion>()
  const qDe = (osso: string) => mundoQ.get(osso) ?? IDENTIDADE

  // ==VISIBILIDADE & PESO CONTÍNUO (OpenSim Weighted IK)==:
  // Landmarks fora do quadro (vis < 0,5) são descartados (peso = 0).
  // Entre 0,5 e 0,85 o movimento é amortecido por slerp; >= 0,85 usa peso 1.
  for (const a of alvos) {
    if (a.dir.lengthSq() < 1e-8) continue
    const peso = pesoVisibilidade(mundo, a.vis)
    if (peso <= 0) continue
    const qPai = qDe(a.pai)
    // A direção no espaço do PAI (o osso roda no frame do pai).
    const alvoLocal = a.dir.clone().normalize().applyQuaternion(qPai.clone().invert())
    let q = new THREE.Quaternion().setFromUnitVectors(a.eixo, alvoLocal)
    q = limitarArticulacao(a.osso, q)
    if (peso < 1) q = IDENTIDADE.clone().slerp(q, peso)

    // ==ACOPLAMENTO ESCÁPULO-UMERAL (OpenSim Coupled Coordinates)==:
    // Quando o braço sobe acima da horizontal (alvoLocal.y > 0), a clavícula
    // acompanha 25% da elevação (teto 18°), aliviando a malha do ombro sem
    // alterar a direção global do úmero no mundo.
    if (
      (a.osso === "leftUpperArm" || a.osso === "rightUpperArm") &&
      alvoLocal.y > 0.05
    ) {
      const lado = a.osso === "leftUpperArm" ? "left" : "right"
      const ombroOsso = `${lado}Shoulder`
      if (vrm.humanoid.getNormalizedBoneNode(ombroOsso as never)) {
        const elevRad = Math.asin(THREE.MathUtils.clamp(alvoLocal.y, 0, 1))
        const ombroRad = Math.min(elevRad * RITMO_ESCAPULAR, MAX_OMBRO_RAD) * peso
        const qOmbro = new THREE.Quaternion().setFromAxisAngle(
          EIXO_Z,
          lado === "left" ? ombroRad : -ombroRad,
        )
        local.set(ombroOsso, qOmbro)
        mundoQ.set(ombroOsso, qPai.clone().multiply(qOmbro))
        local.set(a.osso, qOmbro.clone().invert().multiply(q))
        mundoQ.set(a.osso, qPai.clone().multiply(q))
        continue
      }
    }

    local.set(a.osso, q)
    mundoQ.set(a.osso, qPai.clone().multiply(q))
  }

  // ==A CABEÇA==: direção do rosto (nariz − meio das orelhas) decomposta em
  // yaw/pitch com limites cervicais anatómicos (±75° yaw, ±55° pitch).
  const pesoCabeca = pesoVisibilidade(mundo, [0, 7, 8])
  if (pesoCabeca > 0) {
    const orelhaMeio = P(mundo[7]).add(P(mundo[8])).multiplyScalar(0.5)
    const frente = nariz.clone().sub(orelhaMeio).normalize()
    const yaw = THREE.MathUtils.clamp(Math.atan2(frente.x, frente.z), -MAX_CABECA_YAW, MAX_CABECA_YAW)
    const pitch = THREE.MathUtils.clamp(
      -Math.asin(THREE.MathUtils.clamp(frente.y, -1, 1)),
      -MAX_CABECA_PITCH,
      MAX_CABECA_PITCH,
    )
    const qCabeca = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(pitch * pesoCabeca, yaw * pesoCabeca, 0, "YXZ"),
    )
    const qTronco = qDe("chest")
    local.set("head", qTronco.clone().invert().multiply(qCabeca))
    mundoQ.set("head", qCabeca)
  }

  // ==OS PUNHOS==: sem isto a mão fica no repouso e os dedos dobram para o lado
  // errado (a palma não acompanha a foto). O frame da palma vem dos landmarks:
  // r = pulso→meio da mão, o = indicador→mindinho.
  for (const lado of ["left", "right"] as const) {
    const mao = maos?.[lado]
    if (!mao) continue
    // As 21 landmarks da MÃO (não as do corpo): 0 pulso, 5 indicador,
    // 9 meio, 17 mindinho.
    const punho = P(mao[0])
    const r = P(mao[9]).sub(punho).normalize()
    const o = P(mao[5]).sub(P(mao[17])).normalize()
    if (r.lengthSq() < 1e-8 || o.lengthSq() < 1e-8) continue
    const qDelta = qDePalma(lado, PALMA_REST[lado].r, PALMA_REST[lado].o, r, o)
    const qRepouso = maosRepouso?.[lado]
    if (!qRepouso) continue
    // ==CONJUGAR PELO REPOUSO==: `qDelta` é uma rotação de MUNDO (do frame da
    // palma no repouso para o da foto). A local é `rest^-1 * delta * rest`.
    // Aplicar `delta` direto (ou `pai^-1 * delta`) torcia o punho para dentro.
    const base = qRepouso.clone().invert().multiply(qDelta).multiply(qRepouso)
    const qPai = qDe(lado === "left" ? "leftLowerArm" : "rightLowerArm")
    local.set(`${lado}Hand`, qPai.clone().invert().multiply(base))
    mundoQ.set(`${lado}Hand`, qDelta.clone().multiply(qRepouso))
  }

  const saida = new Map<string, THREE.Quaternion>()
  for (const [osso, q] of local) {
    const no = vrm.humanoid.getNormalizedBoneNode(osso as never)
    if (no) {
      saida.set(no.name, q)
      saida.set(osso, q)
    }
  }
  return saida
}

// ─────────────────────────────────────────────────────────────────────────────
//  OS DEDOS — das 21 landmarks da mão para as falanges
//
//  A mão do MediaPipe tem frame próprio (centrado na mão), mas o que interessa é
//  a FLEXÃO de cada junta — um ângulo, invariante ao frame. Aplica-se no eixo Y
//  local, o mesmo dos presets (`maos.ts`): direita +Y, esquerda −Y.
// ─────────────────────────────────────────────────────────────────────────────

const CADEIAS: { ossos: string[]; elos: number[] }[] = [
  { ossos: ["ThumbMetacarpal", "ThumbProximal", "ThumbDistal"], elos: [1, 2, 3, 4] },
  { ossos: ["IndexProximal", "IndexIntermediate", "IndexDistal"], elos: [5, 6, 7, 8] },
  { ossos: ["MiddleProximal", "MiddleIntermediate", "MiddleDistal"], elos: [9, 10, 11, 12] },
  { ossos: ["RingProximal", "RingIntermediate", "RingDistal"], elos: [13, 14, 15, 16] },
  { ossos: ["LittleProximal", "LittleIntermediate", "LittleDistal"], elos: [17, 18, 19, 20] },
]

const EIXO_Y = new THREE.Vector3(0, 1, 0)
const MAX_DEDO = 110

/** Resolve os dedos de uma mão (21 landmarks de mundo) para o rig. */
export function dedosDaMao(
  vrm: VRM,
  lado: "left" | "right",
  mundo: Landmark[],
): Map<string, THREE.Quaternion> {
  const saida = new Map<string, THREE.Quaternion>()
  if (!mundo || mundo.length < 21) return saida
  const sinal = lado === "right" ? 1 : -1
  const punho = P(mundo[0])

  for (const { ossos, elos } of CADEIAS) {
    for (let i = 0; i < ossos.length; i++) {
      const a = i === 0 ? punho : P(mundo[elos[i - 1]])
      const b = P(mundo[elos[i]])
      const c = P(mundo[elos[i + 1]])
      const vPrev = b.clone().sub(a)
      const vNext = c.clone().sub(b)
      if (vPrev.lengthSq() < 1e-10 || vNext.lengthSq() < 1e-10) continue
      const angulo = vPrev.angleTo(vNext)
      if (!Number.isFinite(angulo)) continue
      const graus = Math.min(THREE.MathUtils.radToDeg(angulo), MAX_DEDO)
      const q = new THREE.Quaternion().setFromAxisAngle(EIXO_Y, THREE.MathUtils.degToRad(graus) * sinal)
      const canonicalName = `${lado}${ossos[i]}`
      const no = vrm.humanoid.getNormalizedBoneNode(canonicalName as never)
      if (no) {
        saida.set(no.name, q)
        saida.set(canonicalName, q)
      }
    }
  }
  return saida
}
