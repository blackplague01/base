// Testes da Cinemática Inversa Analítica para Pernas (Foot IK Two-Bone).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { resolverTwoBoneIK, medirPerna, aplicarFootIKNoVrm } from "./footIK.ts"

test("Two-Bone IK — perna estendida tem flexão de joelho próxima de zero", () => {
  const L1 = 0.45
  const L2 = 0.4
  const quadril = new THREE.Vector3(0.1, 0.85, 0)
  const pe = new THREE.Vector3(0.1, 0.0, 0) // Distância 0.85 = L1 + L2
  const vetorPolar = new THREE.Vector3(0, 0, 1)

  const solucao = resolverTwoBoneIK(quadril, pe, vetorPolar, L1, L2)

  // Com perna totalmente estendida, o ângulo de flexão deve ser nulo ou desprezível (< 7 graus = 0.12 rad)
  assert.ok(
    solucao.anguloFlexaoJoelho < 0.12,
    `flexão do joelho (${solucao.anguloFlexaoJoelho}) deve ser quase nula na extensão máxima`,
  )
  assert.ok(
    !Number.isNaN(solucao.rotCoxa.x) && !Number.isNaN(solucao.rotCanela.x),
    "quaternions não devem conter NaN",
  )
})

test("Two-Bone IK — agachamento dobra o joelho e orienta para a frente (+Z)", () => {
  const L1 = 0.45
  const L2 = 0.4
  // Quadril desceu para 0.5m (postura agachada)
  const quadril = new THREE.Vector3(0.1, 0.5, 0)
  const pe = new THREE.Vector3(0.1, 0.0, 0)
  const vetorPolar = new THREE.Vector3(0, 0, 1)

  const solucao = resolverTwoBoneIK(quadril, pe, vetorPolar, L1, L2)

  // Deve haver flexão pronunciada do joelho (> 60 graus = > 1.0 rad)
  assert.ok(
    solucao.anguloFlexaoJoelho > 1.0,
    `flexão do joelho (${solucao.anguloFlexaoJoelho} rad) deve ser expressiva no agachamento`,
  )
  assert.ok(
    solucao.rotCanela.x > 0.3,
    "canela deve rotacionar no eixo X local para acompanhar a dobra do joelho",
  )
})

test("Two-Bone IK — distância fora dos limites não gera singularidade ou NaN", () => {
  const L1 = 0.4
  const L2 = 0.4
  const quadril = new THREE.Vector3(0, 2.0, 0)
  const pe = new THREE.Vector3(0, 0, 0) // Distância 2.0 > L1 + L2 (0.8)
  const vetorPolar = new THREE.Vector3(0, 0, 1)

  const solucao = resolverTwoBoneIK(quadril, pe, vetorPolar, L1, L2)

  assert.ok(!Number.isNaN(solucao.rotCoxa.x), "não deve gerar NaN em hiperextensão")
  assert.ok(!Number.isNaN(solucao.rotCanela.w), "não deve gerar NaN em hiperextensão")
})

test("aplicarFootIKNoVrm — aplica rotações aos nós do rig normalizado", () => {
  const hips = new THREE.Object3D()
  hips.position.set(0, 0.9, 0)

  const leftUpperLeg = new THREE.Object3D()
  leftUpperLeg.position.set(0.1, 0, 0)
  const leftLowerLeg = new THREE.Object3D()
  leftLowerLeg.position.set(0, -0.42, 0)
  const leftFoot = new THREE.Object3D()
  leftFoot.position.set(0, -0.4, 0)

  hips.add(leftUpperLeg)
  leftUpperLeg.add(leftLowerLeg)
  leftLowerLeg.add(leftFoot)

  const nos: Record<string, THREE.Object3D> = {
    hips,
    leftUpperLeg,
    leftLowerLeg,
    leftFoot,
  }

  const vrmMock = {
    humanoid: {
      getNormalizedBoneNode: (nome: string) => nos[nome] ?? null,
    },
    update: () => {},
  }

  aplicarFootIKNoVrm(vrmMock as never, {
    alturaHipsOffset: -0.15, // Desce 15cm
    travarPeEsquerdo: true,
    travarPeDireito: false,
    nivelSoloY: 0.0,
  })

  assert.equal(hips.position.y, 0.75, "hips deve descer para 0.75m")
  assert.ok(leftLowerLeg.quaternion.x > 0, "o joelho esquerdo deve dobrar após o abaixamento dos hips")
})
