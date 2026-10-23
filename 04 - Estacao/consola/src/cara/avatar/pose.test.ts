// Testes da POSE, contra o VRM de teste real (se existir).
//   node --test src/cara/avatar/pose.test.ts   (ou: npm run test)
//
// Isto é o oráculo da pose: reconstrói a cadeia de ossos do ficheiro e aplica
// a MESMA conta que o `VRMHumanoidRig` do three-vrm faz:
//
//     raw = inv(PW) · rig · PW · boneRot
//
// e depois mede onde a mão cai. Não olha para píxeis — mede metros.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import * as THREE from "three"
import { REPOUSO, criarClipIdle } from "./clipes.ts"
import { FACS_PARA_VROID } from "./estadosVrm.ts"
import { MATERIAIS_ROUPA, normalizarMaterial } from "./roupa.ts"
import { aberturaPara, presetsDe, type Medidas } from "./contrato.ts"

const FICHEIRO = new URL("../../../public/assets/raven.vrm", import.meta.url)
const EXISTE = existsSync(FICHEIRO)

type NoGlb = {
  name?: string
  translation?: number[]
  rotation?: number[]
  children?: number[]
}
type Glb = {
  nodes: NoGlb[]
  materials?: Array<{ name?: string }>
  meshes?: Array<{ extras?: { targetNames?: string[] } }>
  extensions?: {
    VRMC_vrm?: { humanoid?: { humanBones?: Record<string, { node: number }> } }
  }
}

function lerGlb(): Glb | null {
  if (!EXISTE) return null
  const b = readFileSync(FICHEIRO)
  const length = b.readUInt32LE(8)
  let off = 12
  while (off < length) {
    const clen = b.readUInt32LE(off)
    const ctype = b.readUInt32LE(off + 4)
    off += 8
    if (ctype === 0x4e4f534a) return JSON.parse(b.subarray(off, off + clen).toString("utf-8")) as Glb
    off += clen
  }
  return null
}

/** A cadeia de ossos do ficheiro, com o pai de cada nó e o TRS local. */
function corpo(j: Glb) {
  const pai = new Map<number, number>()
  j.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => pai.set(c, i)))
  const humano = j.extensions?.VRMC_vrm?.humanoid?.humanBones ?? {}
  const noDe = (osso: string): number | null => humano[osso]?.node ?? null
  const localQ = (i: number) => {
    const r = j.nodes[i].rotation
    return r ? new THREE.Quaternion(r[0], r[1], r[2], r[3]) : new THREE.Quaternion()
  }
  const localT = (i: number) => {
    const t = j.nodes[i].translation
    return t ? new THREE.Vector3(t[0], t[1], t[2]) : new THREE.Vector3()
  }
  const mundoQ = (i: number) => {
    const q = new THREE.Quaternion()
    let atual: number | undefined = i
    const cadeia: number[] = []
    while (atual !== undefined) {
      cadeia.unshift(atual)
      atual = pai.get(atual)
    }
    for (const idx of cadeia) q.multiply(localQ(idx))
    return q
  }
  return { pai, noDe, localQ, localT, mundoQ }
}

/**
 * Cinemática directa: aplica as rotações normalizadas (as de `REPOUSO`) aos
 * ossos crus, como o `humanoid.update()`, e devolve as posições de mundo.
 */
function fk(j: Glb, poses: Map<string, THREE.Quaternion>) {
  const { pai, noDe, localQ, localT, mundoQ } = corpo(j)
  const cacheQ = new Map<number, THREE.Quaternion>()
  const cacheP = new Map<number, THREE.Vector3>()

  const calcular = (i: number): void => {
    if (cacheQ.has(i)) return
    const p = pai.get(i)
    if (p !== undefined) calcular(p)
    const pq = p !== undefined ? cacheQ.get(p)! : new THREE.Quaternion()
    const pp = p !== undefined ? cacheP.get(p)! : new THREE.Vector3()

    let local = localQ(i)
    for (const [osso, rig] of poses) {
      const alvo = noDe(osso)
      if (alvo === null || alvo !== i) continue
      // Os mesmos valores que o VRMHumanoidRig guardou no arranque.
      const pw = mundoQ(pai.get(i)!)
      const boneRot = localQ(i)
      local = pw.clone().invert().multiply(rig).multiply(pw).multiply(boneRot)
      break
    }
    const desloc = localT(i).applyQuaternion(pq)
    cacheP.set(i, pp.clone().add(desloc))
    cacheQ.set(i, pq.clone().multiply(local))
  }

  const osso = (nome: string) => {
    const i = noDe(nome)
    if (i === null) throw new Error(`sem osso ${nome}`)
    calcular(i)
    return { p: cacheP.get(i)!, q: cacheQ.get(i)! }
  }
  return osso
}

const posesDoRepouso = (): Map<string, THREE.Quaternion> => {
  const m = new Map<string, THREE.Quaternion>()
  for (const [osso, r] of Object.entries(REPOUSO)) {
    m.set(osso, new THREE.Quaternion(r[0], r[1], r[2], r[3]))
  }
  return m
}

test("com o repouso, o braço aponta para baixo e a mão fica FORA da coxa", { skip: !EXISTE }, () => {
  const j = lerGlb()!
  const osso = fk(j, posesDoRepouso())

  // A direcção do braço é o eixo local do UpperArm (−X à direita).
  const braço = osso("rightUpperArm")
  const dir = new THREE.Vector3(-1, 0, 0).applyQuaternion(braço.q)

  assert.ok(dir.y < -0.98, `o braço tem de apontar para baixo (y=${dir.y.toFixed(3)})`)

  const mao = osso("rightHand").p
  // O ombro está a 0,112 m do centro e a coxa chega a ~0,155 m.
  assert.ok(Math.abs(mao.x) > 0.175, `a mão tem de passar a coxa (x=${mao.x.toFixed(3)})`)
  assert.ok(Math.abs(mao.x) < 0.23, `e não pode ser A-pose (x=${mao.x.toFixed(3)})`)
  assert.ok(mao.y > 0.85 && mao.y < 0.95, `a mão cai à altura da anca (y=${mao.y.toFixed(3)})`)
})

test("o repouso não deixa os braços em T-pose nem em A-pose", { skip: !EXISTE }, () => {
  const j = lerGlb()!
  const osso = fk(j, posesDoRepouso())
  for (const [lado, sinal] of [["left", 1], ["right", -1]] as const) {
    const dir = new THREE.Vector3(sinal, 0, 0).applyQuaternion(osso(`${lado}UpperArm`).q)
    const foraDaVertical = THREE.MathUtils.radToDeg(Math.acos(-dir.y))
    assert.ok(foraDaVertical > 4 && foraDaVertical < 14, `${lado}: ${foraDaVertical.toFixed(1)}° de abertura`)
  }
})

test("o clip idle tem a duração da sua track mais longa (sem salto no loop)", () => {
  // Um rig falso só com os ossos que o idle usa.
  const nos: Record<string, THREE.Object3D> = {
    chest: new THREE.Object3D(),
    hips: new THREE.Object3D(),
  }
  const vrmFalso = {
    humanoid: { getNormalizedBoneNode: (n: string) => nos[n] ?? null },
  } as unknown as Parameters<typeof criarClipIdle>[0]

  const clip = criarClipIdle(vrmFalso)!
  const fimDasTracks = Math.max(...clip.tracks.map((t) => t.times[t.times.length - 1]))
  assert.ok(
    clip.duration + 0.01 >= fimDasTracks,
    `duração ${clip.duration}s < track mais longa ${fimDasTracks}s (saltaria no loop)`,
  )
})

const MEDIDAS: Medidas = {
  base: 0,
  topo: 1.6585,
  altura: 1.6585,
  ombroX: 0.112,
  coxaX: 0.154,
  braco: 0.427,
  olhoY: 1.5,
}

test("a abertura deriva do corpo (a mão passa a coxa)", () => {
  const a = aberturaPara(MEDIDAS)
  assert.ok(a > 4 && a < 12, `abertura derivada: ${a.toFixed(1)}°`)
  const maoX = MEDIDAS.ombroX + MEDIDAS.braco * Math.sin((a * Math.PI) / 180)
  assert.ok(maoX > MEDIDAS.coxaX, `mão em ${maoX.toFixed(3)} tem de passar a coxa ${MEDIDAS.coxaX}`)
})

test("ombros largos não precisam de abertura", () => {
  assert.equal(aberturaPara({ ...MEDIDAS, ombroX: 0.3 }), 0)
})

test("as três câmaras cabem no corpo (nada cortado)", () => {
  const p = presetsDe({ base: MEDIDAS.base, topo: MEDIDAS.topo, altura: MEDIDAS.altura })
  for (const modo of ["close", "torso", "inteiro"] as const) {
    const c = p[modo]
    const meia = c.distancia * Math.tan((c.fov * Math.PI) / 360)
    assert.ok(c.alvoY + meia > MEDIDAS.topo, `${modo}: corta o topo (${(c.alvoY + meia).toFixed(3)})`)
  }
  const inteiro = p.inteiro
  const meia = inteiro.distancia * Math.tan((inteiro.fov * Math.PI) / 360)
  assert.ok(inteiro.alvoY - meia < MEDIDAS.base + 0.05, "inteiro: os pés têm de caber")
})

test("os sliders FACS apontam para morphs que o modelo tem", { skip: !EXISTE }, () => {
  const j = lerGlb()!
  const nomes = new Set<string>()
  for (const m of j.meshes ?? []) for (const n of m.extras?.targetNames ?? []) nomes.add(n)
  assert.ok(nomes.size > 0, "o modelo tem de expor targetNames")
  for (const [arkit, morph] of Object.entries(FACS_PARA_VROID)) {
    assert.ok(nomes.has(morph), `"${arkit}" aponta para "${morph}", que o modelo não tem`)
  }
})

test("os materiais de roupa do manifesto existem no modelo", { skip: !EXISTE }, () => {
  const j = lerGlb()!
  const nomes = new Set<string>()
  for (const m of j.materials ?? []) if (m.name) nomes.add(normalizarMaterial(m.name))
  for (const mat of MATERIAIS_ROUPA) {
    assert.ok(nomes.has(mat), `material de roupa em falta no modelo: "${mat}"`)
  }
})