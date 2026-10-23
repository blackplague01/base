// Testes do solucionador de landmarks (matemática pura, sem MediaPipe).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { dedosDaMao, limitarArticulacao, pesoVisibilidade, poseDosLandmarks } from "./solucionador.ts"

function rigFalso() {
  const nomes = [
    "hips",
    "spine",
    "chest",
    "neck",
    "head",
    "leftShoulder",
    "rightShoulder",
    "leftUpperArm",
    "leftLowerArm",
    "rightUpperArm",
    "rightLowerArm",
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
    "leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal",
    "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal",
    "leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal",
    "leftRingProximal", "leftRingIntermediate", "leftRingDistal",
    "leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal",
    "rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal",
    "rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal",
    "rightMiddleProximal", "rightMiddleIntermediate", "rightMiddleDistal",
    "rightRingProximal", "rightRingIntermediate", "rightRingDistal",
    "rightLittleProximal", "rightLittleIntermediate", "rightLittleDistal",
  ]
  const nos: Record<string, THREE.Object3D> = {}
  for (const n of nomes) {
    nos[n] = new THREE.Object3D()
    nos[n].name = `Normalized_${n}`
  }
  return {
    vrm: { humanoid: { getNormalizedBoneNode: (n: string) => nos[n] ?? null } },
    nos,
  }
}

/** 33 landmarks a zeros (MediaPipe: x direita, y baixo, z para a câmara). */
function landmarks(): Array<{ x: number; y: number; z: number; visibility?: number }> {
  return Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 }))
}

test("braço esquerdo a descer: +X roda para baixo (0,-1,0)", () => {
  const { vrm } = rigFalso()
  const l = landmarks()
  // Em MediaPipe o Y cresce para BAIXO: o cotovelo abaixo do ombro é y=+1.
  l[11] = { x: 0, y: 0, z: 0 }
  l[13] = { x: 0, y: 1, z: 0 }
  l[15] = { x: 0, y: 2, z: 0 }
  const pose = poseDosLandmarks(vrm as never, l)!
  const q = pose.get("Normalized_leftUpperArm")!
  const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize()
  assert.ok(dir.y < -0.99, `direção: ${dir.toArray().map((v) => v.toFixed(2))}`)
  assert.ok(Math.abs(dir.x) < 0.02)
})

test("braço esquerdo ao lado (abduzido): aponta para +X (x=1 em MediaPipe)", () => {
  const { vrm } = rigFalso()
  const l = landmarks()
  l[11] = { x: 0, y: 0, z: 0 }
  l[13] = { x: 1, y: 0, z: 0 } // em MediaPipe +x é a direita do corpo…
  const pose = poseDosLandmarks(vrm as never, l)!
  const q = pose.get("Normalized_leftUpperArm")!
  const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize()
  // +x MediaPipe = a esquerda do CORPO (a direita da imagem) = +X do modelo.
  assert.ok(dir.x > 0.99, `direção: ${dir.toArray().map((v) => v.toFixed(2))}`)
})

test("landmarks em falta devolvem null", () => {
  const { vrm } = rigFalso()
  assert.equal(poseDosLandmarks(vrm as never, []), null)
  assert.equal(poseDosLandmarks(vrm as never, landmarks().slice(0, 10)), null)
})

/** Mão sintética: 21 landmarks de mundo (MediaPipe, metros). */
function maoEsticada(): Array<{ x: number; y: number; z: number }> {
  const m = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }))
  m[0] = { x: 0, y: 0, z: 0 } // punho
  // Índice esticado ao longo de -Z (o comprimento não interessa, a direção sim).
  m[5] = { x: 0, y: 0, z: -0.05 }
  m[6] = { x: 0, y: 0, z: -0.10 }
  m[7] = { x: 0, y: 0, z: -0.15 }
  m[8] = { x: 0, y: 0, z: -0.20 }
  return m
}

test("dedos esticados: as juntas não rodam", () => {
  const { vrm } = rigFalso()
  const q = dedosDaMao(vrm as never, "right", maoEsticada())
  for (const n of ["rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal"]) {
    assert.ok(q.get(`Normalized_${n}`)!.angleTo(new THREE.Quaternion()) < 0.02, n)
  }
})

test("dedo dobrado: roda em Y, com sinal por lado", () => {
  const { vrm } = rigFalso()
  const m = maoEsticada()
  // A ponta do índice sai do eixo: flexão nas três juntas.
  m[6] = { x: 0, y: 0.04, z: -0.09 }
  m[7] = { x: 0, y: 0.07, z: -0.12 }
  m[8] = { x: 0, y: 0.09, z: -0.14 }
  const dir = dedosDaMao(vrm as never, "right", m)
  const q = dir.get("Normalized_rightIndexProximal")!
  const angulo = q.angleTo(new THREE.Quaternion())
  assert.ok(angulo > 0.5, `angulo: ${angulo.toFixed(2)}`)
  assert.ok(Math.abs(q.x) < 1e-6 && Math.abs(q.z) < 1e-6, "eixo tem de ser Y")
  assert.ok(q.y > 0, "direita: +Y")

  const esq = dedosDaMao(vrm as never, "left", m)
  const qe = esq.get("Normalized_leftIndexProximal")!
  assert.ok(qe.y < 0, "esquerda: -Y")
  assert.ok(Math.abs(qe.angleTo(new THREE.Quaternion()) - angulo) < 1e-6)
})

test("dedos: mão sem landmarks não toca nada", () => {
  const { vrm } = rigFalso()
  assert.equal(dedosDaMao(vrm as never, "right", []).size, 0)
})

test("cabeça: nariz à frente fica de frente; desviado vira (yaw)", () => {
  const { vrm } = rigFalso()
  const base = () => {
    const l = landmarks()
    l[7] = { x: 0, y: 0, z: -1 }
    l[8] = { x: 0, y: 0, z: -1 }
    l[11] = { x: 0, y: 0, z: 0 }
    l[12] = { x: 0, y: 0, z: 0 }
    return l
  }
  const frente = (l: ReturnType<typeof base>) => {
    const q = poseDosLandmarks(vrm as never, l)!.get("Normalized_head")!
    return new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize()
  }
  const l1 = base()
  l1[0] = { x: 0, y: 0, z: -2 }
  const f1 = frente(l1)
  assert.ok(f1.z > 0.95, `de frente: ${f1.toArray().map((v) => v.toFixed(2))}`)

  const l2 = base()
  l2[0] = { x: 1, y: 0, z: -2 }
  const f2 = frente(l2)
  assert.ok(f2.x > 0.4, `virada: ${f2.toArray().map((v) => v.toFixed(2))}`)
  assert.ok(f2.z > 0.5)

  const l3 = base()
  l3[0] = { x: 0, y: -0.5, z: -2 } // nariz acima (MediaPipe y para baixo)
  const f3 = frente(l3)
  assert.ok(f3.y > 0.15, `para cima: ${f3.toArray().map((v) => v.toFixed(2))}`)
})

test("OpenSim CoordinateLimitForce: limita hiperflexão de cotovelo (150°) e tronco (45°)", () => {
  const qExcessivo = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    THREE.MathUtils.degToRad(175),
  )
  const qCotovelo = limitarArticulacao("leftLowerArm", qExcessivo)
  const grausCotovelo = THREE.MathUtils.radToDeg(new THREE.Quaternion().angleTo(qCotovelo))
  assert.ok(Math.abs(grausCotovelo - 150) < 0.1, `cotovelo limitado a 150°: ${grausCotovelo.toFixed(2)}°`)

  const qTronco = limitarArticulacao("chest", qExcessivo)
  const grausTronco = THREE.MathUtils.radToDeg(new THREE.Quaternion().angleTo(qTronco))
  assert.ok(Math.abs(grausTronco - 45) < 0.1, `tronco limitado a 45°: ${grausTronco.toFixed(2)}°`)
})

test("OpenSim Coupled Coordinates: braço erguido acopla a clavícula e preserva a direção de mundo", () => {
  const { vrm } = rigFalso()
  const l = landmarks()
  // Braço esquerdo erguido 60° acima da horizontal: em MediaPipe y negativo é para CIMA.
  l[11] = { x: 0, y: 0, z: 0 }
  l[13] = { x: 0.5, y: -Math.sqrt(3) / 2, z: 0 }
  const pose = poseDosLandmarks(vrm as never, l)!

  const qOmbro = pose.get("Normalized_leftShoulder")
  const qBraco = pose.get("Normalized_leftUpperArm")
  assert.ok(qOmbro, "leftShoulder deve ser ativado quando o braço ergue acima da horizontal")
  assert.ok(qBraco, "leftUpperArm deve existir")

  const grausOmbro = THREE.MathUtils.radToDeg(new THREE.Quaternion().angleTo(qOmbro!))
  assert.ok(grausOmbro > 14 && grausOmbro < 16, `ombro acompanha 25% de 60° (~15°): ${grausOmbro.toFixed(2)}°`)

  // A direção composta (ombro * braço) tem de apontar exatamente para (0.5, +0.866, 0).
  const qMundo = qOmbro!.clone().multiply(qBraco!)
  const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(qMundo).normalize()
  assert.ok(Math.abs(dir.x - 0.5) < 0.02, `dir.x=${dir.x.toFixed(3)}`)
  assert.ok(Math.abs(dir.y - Math.sqrt(3) / 2) < 0.02, `dir.y=${dir.y.toFixed(3)}`)
})

test("OpenSim Weighted IK: pondera visibilidade contínua entre 0.5 e 0.85", () => {
  const l = landmarks()
  l[11] = { x: 0, y: 0, z: 0, visibility: 0.45 }
  l[13] = { x: 0, y: 1, z: 0, visibility: 0.95 }
  assert.equal(pesoVisibilidade(l, [11, 13]), 0, "abaixo de 0.5 descarta")

  l[11].visibility = 0.675 // exatamente a meio entre 0.5 e 0.85
  const pesoMeio = pesoVisibilidade(l, [11, 13])
  assert.ok(Math.abs(pesoMeio - 0.625) < 0.01, `peso intermédio: ${pesoMeio.toFixed(3)}`)

  l[11].visibility = 0.9
  assert.equal(pesoVisibilidade(l, [11, 13]), 1, "acima de 0.85 usa peso 1.0")
})
