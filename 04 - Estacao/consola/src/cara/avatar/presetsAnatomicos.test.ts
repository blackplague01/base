import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import {
  B1,
  espelharQuat,
  espelharNomeOsso,
  PRESETS_FORMA_MAO,
  PRESETS_POSICAO_BRACO,
  PRESETS_CORPO,
  calcularFormaMao,
  resolverBracoIK,
  calcularPresetCorpo,
  TODOS_OSSOS_VRM,
  type RigInfo,
} from "./presetsAnatomicos.ts"

function criarRigMock(): RigInfo {
  const nodes: Record<string, THREE.Object3D> = {}
  const rest: Record<string, THREE.Vector3> = {}
  const parent: Record<string, string | null> = {}
  const order: string[] = []

  // Constrói esqueleto mínimo anatômico proporcional
  const alturasY: Record<string, number> = {
    hips: 0.8,
    spine: 0.9,
    chest: 1.1,
    upperChest: 1.25,
    neck: 1.35,
    head: 1.45,
    leftShoulder: 1.25,
    rightShoulder: 1.25,
    leftUpperArm: 1.25,
    rightUpperArm: 1.25,
    leftLowerArm: 1.0,
    rightLowerArm: 1.0,
    leftHand: 0.75,
    rightHand: 0.75,
    leftUpperLeg: 0.75,
    rightUpperLeg: 0.75,
    leftLowerLeg: 0.4,
    rightLowerLeg: 0.4,
    leftFoot: 0.08,
    rightFoot: 0.08,
    leftToes: 0.0,
    rightToes: 0.0,
  }

  const posX: Record<string, number> = {
    leftShoulder: 0.08,
    rightShoulder: -0.08,
    leftUpperArm: 0.18,
    rightUpperArm: -0.18,
    leftLowerArm: 0.35,
    rightLowerArm: -0.35,
    leftHand: 0.55,
    rightHand: -0.55,
    leftUpperLeg: 0.1,
    rightUpperLeg: -0.1,
    leftLowerLeg: 0.1,
    rightLowerLeg: -0.1,
    leftFoot: 0.1,
    rightFoot: -0.1,
  }

  const hierarquiaPai: Record<string, string | null> = {
    hips: null,
    spine: "hips",
    chest: "spine",
    upperChest: "chest",
    neck: "upperChest",
    head: "neck",
    leftShoulder: "upperChest",
    rightShoulder: "upperChest",
    leftUpperArm: "leftShoulder",
    rightUpperArm: "rightShoulder",
    leftLowerArm: "leftUpperArm",
    rightLowerArm: "rightUpperArm",
    leftHand: "leftLowerArm",
    rightHand: "rightLowerArm",
    leftUpperLeg: "hips",
    rightUpperLeg: "hips",
    leftLowerLeg: "leftUpperLeg",
    rightLowerLeg: "rightUpperLeg",
    leftFoot: "leftLowerLeg",
    rightFoot: "rightLowerLeg",
    leftToes: "leftFoot",
    rightToes: "rightFoot",
  }

  for (const b of TODOS_OSSOS_VRM) {
    nodes[b] = new THREE.Object3D()
    let py = alturasY[b] ?? (b.includes("Leg") || b.includes("Foot") ? 0.2 : 1.0)
    let px = posX[b] ?? (b.startsWith("left") ? 0.3 : b.startsWith("right") ? -0.3 : 0)
    let pz = 0

    // Ajusta posições realistas para dedos para evitar comprimentos nulos
    if (b.includes("Thumb")) {
      const idx = b.includes("Metacarpal") ? 0 : b.includes("Proximal") ? 1 : 2
      px += (b.startsWith("left") ? 0.05 : -0.05) + idx * (b.startsWith("left") ? 0.02 : -0.02)
      py += -0.05 - idx * 0.02
      pz += 0.05 + idx * 0.02
    } else if (b.includes("Index")) {
      const idx = b.includes("Proximal") ? 0 : b.includes("Intermediate") ? 1 : 2
      px += (b.startsWith("left") ? 0.08 : -0.08) + idx * (b.startsWith("left") ? 0.03 : -0.03)
      py += -0.02
      pz += 0.02
    } else if (b.includes("Middle")) {
      const idx = b.includes("Proximal") ? 0 : b.includes("Intermediate") ? 1 : 2
      px += (b.startsWith("left") ? 0.09 : -0.09) + idx * (b.startsWith("left") ? 0.03 : -0.03)
      py += -0.03
    } else if (b.includes("Ring")) {
      const idx = b.includes("Proximal") ? 0 : b.includes("Intermediate") ? 1 : 2
      px += (b.startsWith("left") ? 0.08 : -0.08) + idx * (b.startsWith("left") ? 0.03 : -0.03)
      py += -0.04
      pz += -0.01
    } else if (b.includes("Little")) {
      const idx = b.includes("Proximal") ? 0 : b.includes("Intermediate") ? 1 : 2
      px += (b.startsWith("left") ? 0.06 : -0.06) + idx * (b.startsWith("left") ? 0.03 : -0.03)
      py += -0.05
      pz += -0.02
    }

    rest[b] = new THREE.Vector3(px, py, pz)
    parent[b] = hierarquiaPai[b] ?? (b.includes("Hand") ? b.slice(0, 4) + "Hand" : "hips")
    order.push(b)
  }

  return {
    vrm: {
      humanoid: {
        getNormalizedBoneNode: (n: string) => nodes[n] ?? null,
        resetNormalizedPose: () => {},
      },
      scene: {
        matrixWorld: new THREE.Matrix4(),
        updateMatrixWorld: () => {},
      },
    } as never,
    present: new Set(TODOS_OSSOS_VRM),
    rest,
    parent,
    order,
    nodes,
    isVRM0: false,
    scale: 1.0,
  }
}

test("Presets Anatômicos — B1 constrói quaternions XYZ e espelharQuat inverte Y e Z", () => {
  const q = B1(10, 20, 30)
  assert.ok(Math.abs(q.length() - 1.0) < 1e-6, "quaternion normalizado")

  const qEspelho = espelharQuat(q)
  assert.equal(qEspelho.x, q.x)
  assert.equal(qEspelho.y, -q.y)
  assert.equal(qEspelho.z, -q.z)
  assert.equal(qEspelho.w, q.w)

  assert.equal(espelharNomeOsso("leftUpperArm"), "rightUpperArm")
  assert.equal(espelharNomeOsso("rightHand"), "leftHand")
  assert.equal(espelharNomeOsso("spine"), "spine")
})

test("Presets Anatômicos — Presets de mão ImageToVRMPose calculam sem singularidades", () => {
  const rig = criarRigMock()
  const formas = Object.keys(PRESETS_FORMA_MAO) as Array<keyof typeof PRESETS_FORMA_MAO>

  for (const f of formas) {
    const resEsq = calcularFormaMao(rig, f, "left")
    const resDir = calcularFormaMao(rig, f, "right")

    assert.ok(Object.keys(resEsq).length > 0, `mão esquerda tem rotações para ${f}`)
    assert.ok(Object.keys(resDir).length > 0, `mão direita tem rotações para ${f}`)

    for (const [osso, quat] of Object.entries(resEsq)) {
      assert.ok(!Number.isNaN(quat.x) && !Number.isNaN(quat.y) && !Number.isNaN(quat.z) && !Number.isNaN(quat.w), `${osso} não tem NaN`)
      assert.ok(Math.abs(quat.length() - 1.0) < 1e-4, `${osso} normalizado`)
    }
  }
})

test("Presets Anatômicos — Solucionador IK de dois ossos (chinRest, faceSide, handOnHip, handOnChest)", () => {
  const rig = criarRigMock()
  const rotacoesIniciais: Record<string, THREE.Quaternion> = {}
  for (const b of TODOS_OSSOS_VRM) rotacoesIniciais[b] = new THREE.Quaternion()

  for (const [id, preset] of Object.entries(PRESETS_POSICAO_BRACO)) {
    const solDir = resolverBracoIK(rig, rotacoesIniciais, new THREE.Vector3(), preset, "right", 1.0)
    assert.ok(solDir["rightUpperArm"], `calculou rightUpperArm para ${id}`)
    assert.ok(solDir["rightLowerArm"], `calculou rightLowerArm para ${id}`)
    assert.ok(solDir["rightHand"], `calculou rightHand para ${id}`)

    for (const [osso, quat] of Object.entries(solDir)) {
      assert.ok(!Number.isNaN(quat.x) && !Number.isNaN(quat.w), `IK ${id} em ${osso} válido`)
      assert.ok(Math.abs(quat.length() - 1.0) < 1e-4, `IK ${id} em ${osso} normalizado`)
    }
  }
})

test("Presets Anatômicos — Presets corporais (shrug, hunch, chestOut, contrapposto, etc.)", () => {
  const rig = criarRigMock()
  const rotacoesIniciais: Record<string, THREE.Quaternion> = {}
  for (const b of TODOS_OSSOS_VRM) rotacoesIniciais[b] = new THREE.Quaternion()

  // Shrug deve rotacionar ombros em direções opostas
  const shrug = calcularPresetCorpo(rig, rotacoesIniciais, "shrug", "left", 1.0)
  assert.ok(shrug["leftShoulder"], "shrug afeta leftShoulder")
  assert.ok(shrug["rightShoulder"], "shrug afeta rightShoulder")
  assert.ok(shrug["leftUpperArm"], "shrug afeta leftUpperArm")

  // ChestOut afeta spine, chest e ombros
  const chestOut = calcularPresetCorpo(rig, rotacoesIniciais, "chestOut", "left", 1.0)
  assert.ok(chestOut["spine"], "chestOut afeta spine")
  assert.ok(chestOut["chest"], "chestOut afeta chest")
  assert.ok(chestOut["leftShoulder"], "chestOut afeta leftShoulder")

  // Contrapposto com lado esquerdo vs direito espelha ossos
  const cpEsq = calcularPresetCorpo(rig, rotacoesIniciais, "contrapposto", "left", 1.0)
  const cpDir = calcularPresetCorpo(rig, rotacoesIniciais, "contrapposto", "right", 1.0)
  assert.ok(cpEsq["leftUpperLeg"], "contrapposto esquerdo afeta leftUpperLeg")
  assert.ok(cpDir["rightUpperLeg"], "contrapposto direito afeta rightUpperLeg")
})
