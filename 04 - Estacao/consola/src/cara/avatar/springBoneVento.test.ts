// Testes do Sistema de Vento do Vazio e Congelamento de SpringBones.
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import {
  calcularVetorDirecaoVento,
  calcularForcaVento,
  aplicarVentoAosSpringBones,
  congelarFisicaSpringBones,
  aplicarRotacoesCongeladas,
  PRESETS_VENTO,
} from "./springBoneVento.ts"

test("calcularVetorDirecaoVento — converte ângulos polares em vetores normalizados", () => {
  const vFrente = calcularVetorDirecaoVento(0, 0)
  assert.ok(Math.abs(vFrente.z - 1.0) < 0.001)

  const vCima = calcularVetorDirecaoVento(0, 90)
  assert.ok(Math.abs(vCima.y - 1.0) < 0.001)

  const vDireita = calcularVetorDirecaoVento(90, 0)
  assert.ok(Math.abs(vDireita.x - 1.0) < 0.001)
})

test("calcularForcaVento — oscila com turbulência e não gera valores negativos", () => {
  assert.equal(calcularForcaVento(0, 0.5, 1.0), 0.0)

  const f1 = calcularForcaVento(2.0, 0.5, 0.0)
  const f2 = calcularForcaVento(2.0, 0.5, 1.5)
  assert.ok(f1 > 0 && f2 > 0)
  assert.notEqual(f1, f2, "a turbulência deve variar temporalmente")
})

test("aplicarVentoAosSpringBones — modula gravityDir e gravityPower nos joints", () => {
  const bone1 = new THREE.Object3D()
  bone1.name = "Hair_Front_01"
  const jointMock = {
    bone: bone1,
    settings: {
      gravityDir: new THREE.Vector3(0, -1, 0),
      gravityPower: 1.0,
      hitRadius: 0.05,
      stiffness: 1.0,
      dragForce: 0.4,
    },
  }

  const vrmMock = {
    springBoneManager: {
      joints: new Set([jointMock]),
    },
  }

  // Aplica vento frontal
  aplicarVentoAosSpringBones(vrmMock as never, PRESETS_VENTO.frontal, 0.0)

  // Com vento frontal, a direção de aceleração efetiva deve ter componente Z negativo (sopra para trás)
  assert.ok(jointMock.settings.gravityDir.z < -0.1, "vento frontal deve empurrar os cabelos para trás")
  assert.ok(jointMock.settings.gravityPower > 1.0, "potência do campo deve crescer com a intensidade")
})

test("congelarFisicaSpringBones & aplicarRotacoesCongeladas — armazena e restaura quaternions", () => {
  const boneA = new THREE.Object3D()
  boneA.name = "Hair_Braid_L"
  boneA.quaternion.set(0.1, 0.2, 0.3, 0.9).normalize()

  const jointA = {
    bone: boneA,
    settings: {
      gravityDir: new THREE.Vector3(),
      gravityPower: 1,
      hitRadius: 0.1,
      stiffness: 1,
      dragForce: 1,
    },
  }

  const vrmMock = {
    springBoneManager: {
      joints: new Set([jointA]),
    },
  }

  const congelados = congelarFisicaSpringBones(vrmMock as never)
  assert.ok(congelados.has("Hair_Braid_L"))

  // Altera o osso
  boneA.quaternion.identity()
  assert.equal(boneA.quaternion.x, 0)

  // Restaura rotações congeladas
  aplicarRotacoesCongeladas(vrmMock as never, congelados)
  assert.ok(Math.abs(boneA.quaternion.x - congelados.get("Hair_Braid_L")!.x) < 0.0001)
})

test("restaurarGravidadeOriginal — desligar o vento devolve a gravidade de nascença", async () => {
  const { restaurarGravidadeOriginal } = await import("./springBoneVento.ts")
  const jointR = {
    bone: new THREE.Object3D(),
    settings: {
      gravityDir: new THREE.Vector3(0, -1, 0),
      gravityPower: 0.3,
      hitRadius: 0.05,
      stiffness: 1.0,
      dragForce: 0.4,
    },
  }
  const vrmMock = { springBoneManager: { joints: new Set([jointR]) } }

  aplicarVentoAosSpringBones(vrmMock as never, PRESETS_VENTO.tempestade, 0.7)
  assert.notEqual(jointR.settings.gravityPower, 0.3, "o vento tem de alterar a junta")

  restaurarGravidadeOriginal(vrmMock as never)
  assert.equal(jointR.settings.gravityPower, 0.3)
  assert.ok(Math.abs(jointR.settings.gravityDir.y + 1) < 1e-9, "direção volta a -Y")
})
