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
import { criarClipIdle, reposeInicial } from "./clipes.ts"
import { FACS_PARA_VROID } from "./estadosVrm.ts"
import { MATERIAIS_ROUPA, normalizarMaterial } from "./roupa.ts"
import { aberturaPara, medidasDoVrm, presetsDe, type Medidas } from "./contrato.ts"

const OFICIAL = new URL("../../../public/assets/raven.vrm", import.meta.url)
const TESTE = new URL("../../../public/assets/raven_teste.vrm", import.meta.url)
const EXISTE = existsSync(OFICIAL)
const EXISTE_TESTE = existsSync(TESTE)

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
    // VRM 1.0
    VRMC_vrm?: { humanoid?: { humanBones?: Record<string, { node: number }> } }
    // VRM 0.x (o VRoid também exporta assim): lista, não mapa.
    VRM?: { humanoid?: { humanBones?: Array<{ bone: string; node: number }> } }
  }
}

function lerGlb(ficheiro: URL = OFICIAL): Glb | null {
  if (!existsSync(ficheiro)) return null
  const b = readFileSync(ficheiro)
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

/** Os ossos do humanoid — nos dois formatos que o three-vrm aceita. */
function humanosDe(j: Glb): Record<string, { node: number }> {
  return (
    j.extensions?.VRMC_vrm?.humanoid?.humanBones ??
    Object.fromEntries((j.extensions?.VRM?.humanoid?.humanBones ?? []).map((h) => [h.bone, { node: h.node }]))
  )
}

/** A cadeia de ossos do ficheiro, com o pai de cada nó e o TRS local. */
function corpo(j: Glb) {
  const pai = new Map<number, number>()
  j.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => pai.set(c, i)))
  const humano = humanosDe(j)
  const noDe = (osso: string): number | null => humano[osso]?.node ?? null
  const localQ = (i: number) => {
    const r = j.nodes[i].rotation
    return r ? new THREE.Quaternion(r[0], r[1], r[2], r[3]) : new THREE.Quaternion()
  }
  const localT = (i: number) => {
    const t = j.nodes[i].translation
    return t ? new THREE.Vector3(t[0], t[1], t[2]) : new THREE.Vector3()
  }
  /** A cadeia do nó até à raiz (raiz primeiro). */
  const cadeiaDe = (i: number) => {
    const cadeia: number[] = []
    let atual: number | undefined = i
    while (atual !== undefined) {
      cadeia.unshift(atual)
      atual = pai.get(atual)
    }
    return cadeia
  }
  const mundoQ = (i: number) => {
    const q = new THREE.Quaternion()
    for (const idx of cadeiaDe(i)) q.multiply(localQ(idx))
    return q
  }
  /**
   * Posição de mundo em bind-pose. É a mesma que o rig normalizado guarda: a
   * soma das translações, cada uma rodada pelos ancestrais.
   */
  const mundoP = (i: number) => {
    const p = new THREE.Vector3()
    const acum = new THREE.Quaternion()
    for (const idx of cadeiaDe(i)) {
      p.add(localT(idx).applyQuaternion(acum))
      acum.multiply(localQ(idx))
    }
    return p
  }
  return { pai, humano, noDe, localQ, localT, mundoQ, mundoP }
}

/**
 * Um VRM MÍNIMO com o rig normalizado do ficheiro: cada osso é um `Object3D`
 * chamado `Normalized_<osso>`, com `position` = offset do ancestral humanoide
 * (exactamente o que o `VRMHumanoidRig` do three-vrm constrói).
 *
 * Serve para correr as funções reais (`medidasDoVrm` → `aberturaPara` →
 * `reposeInicial`) contra o ficheiro, sem browser.
 */
function rigNormalizado(j: Glb) {
  const { pai, noDe, mundoP } = corpo(j)
  const ossoDe = new Map<number, string>()
  for (const [osso, { node }] of Object.entries(humanosDe(j))) ossoDe.set(node, osso)

  const nos = new Map<string, THREE.Object3D>()
  const criar = (osso: string): THREE.Object3D => {
    const existente = nos.get(osso)
    if (existente) return existente
    const i = noDe(osso)!
    let ancestral: number | undefined = pai.get(i)
    while (ancestral !== undefined && !ossoDe.has(ancestral)) ancestral = pai.get(ancestral)
    const no = new THREE.Object3D()
    no.name = `Normalized_${osso}`
    no.position.copy(mundoP(i))
    if (ancestral !== undefined) {
      const mae = criar(ossoDe.get(ancestral)!)
      no.position.sub(mundoP(ancestral))
      mae.add(no)
    }
    nos.set(osso, no)
    return no
  }
  for (const osso of ossoDe.values()) criar(osso)

  return {
    nos,
    vrm: {
      humanoid: { getNormalizedBoneNode: (n: string) => nos.get(n) ?? null },
      scene: new THREE.Object3D(),
    },
  }
}

/** O repouso REAL de um ficheiro: mede o corpo e deriva a queda dos eixos medidos. */
function repousoDoGlb(j: Glb): {
  poses: Map<string, THREE.Quaternion>
  abertura: number
  eixos: { left: [number, number, number]; right: [number, number, number] }
} {
  const { vrm } = rigNormalizado(j)
  const medidas = medidasDoVrm(vrm as never)
  const abertura = aberturaPara(medidas)
  return {
    abertura,
    eixos: medidas.eixosBraco!,
    poses: reposeInicial(abertura, medidas.inclinacaoBraco, medidas.eixosBraco),
  }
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

test("com o repouso, o braço aponta para baixo e a mão fica FORA da coxa", { skip: !EXISTE }, () => {
  const j = lerGlb(OFICIAL)!
  const { abertura, poses } = repousoDoGlb(j)
  const osso = fk(j, poses)

  // A direcção do braço é o eixo local do UpperArm (−X à direita).
  const bracoUpper = osso("rightUpperArm")
  const dir = new THREE.Vector3(-1, 0, 0).applyQuaternion(bracoUpper.q)

  assert.ok(dir.y < -0.98, `o braço tem de apontar para baixo (y=${dir.y.toFixed(3)})`)

  const mao = osso("rightHand").p
  // O ombro está a 0,112 m do centro e a coxa chega a ~0,155 m.
  assert.ok(Math.abs(mao.x) > 0.175, `a mão tem de passar a coxa (x=${mao.x.toFixed(3)})`)
  assert.ok(Math.abs(mao.x) < 0.23, `e não pode ser A-pose (x=${mao.x.toFixed(3)})`)
  assert.ok(mao.y > 0.85 && mao.y < 0.95, `a mão cai à altura da anca (y=${mao.y.toFixed(3)})`)
  assert.ok(abertura > 4 && abertura < 14, `abertura derivada do corpo: ${abertura.toFixed(1)}°`)
})

test("o repouso não deixa os braços em T-pose nem em A-pose", { skip: !EXISTE }, () => {
  const j = lerGlb(OFICIAL)!
  const osso = fk(j, repousoDoGlb(j).poses)
  for (const [lado, sinal] of [["left", 1], ["right", -1]] as const) {
    const dir = new THREE.Vector3(sinal, 0, 0).applyQuaternion(osso(`${lado}UpperArm`).q)
    const foraDaVertical = THREE.MathUtils.radToDeg(Math.acos(-dir.y))
    assert.ok(foraDaVertical > 4 && foraDaVertical < 14, `${lado}: ${foraDaVertical.toFixed(1)}° de abertura`)
  }
})

// ── O OUTRO CORPO: um VRM 0.x ─────────────────────────────────────────────
// O VRM 0.x olha para −Z, logo o braço esquerdo vive em −X. A mesma rotação em
// Z que desce o braço no oficial levanta-o aqui. Estes testes fecham esse buraco:
// é o corpo que diz onde está o braço, não uma constante.

test("um VRM 0.x também tem os braços ao lado do corpo", { skip: !EXISTE_TESTE }, () => {
  const j = lerGlb(TESTE)!
  const { abertura, eixos, poses } = repousoDoGlb(j)
  const osso = fk(j, poses)

  for (const lado of ["left", "right"] as const) {
    // A direcção do braço é o EIXO MEDIDO rodado pelo repouso — não ±X, que só
    // vale para um VRM 1.0. Num VRM 0.x o braço esquerdo está em −X.
    const dir = new THREE.Vector3(...eixos[lado]).applyQuaternion(osso(`${lado}UpperArm`).q)
    const ombro = osso(`${lado}UpperArm`).p
    assert.ok(dir.y < -0.9, `${lado}: o braço tem de apontar para baixo (y=${dir.y.toFixed(3)})`)
    // A abertura é para FORA: o mesmo lado do ombro, nunca a cruzar o corpo.
    assert.equal(Math.sign(dir.x), Math.sign(ombro.x), `${lado}: a abertura tem de ser para fora`)
  }

  const ombro = osso("rightUpperArm").p
  const mao = osso("rightHand").p
  assert.ok(mao.y < ombro.y - 0.2, `a mão tem de descer do ombro (${mao.y.toFixed(3)} vs ${ombro.y.toFixed(3)})`)
  assert.equal(Math.sign(mao.x), Math.sign(ombro.x), "a mão fica do lado do ombro, não a cruzar o corpo")
  assert.ok(abertura > 0 && abertura <= 14, `abertura derivada: ${abertura.toFixed(1)}°`)
})

test("o repouso de um VRM 0.x passa a coxa (medido, não adivinhado)", { skip: !EXISTE_TESTE }, () => {
  const j = lerGlb(TESTE)!
  const { poses } = repousoDoGlb(j)
  const osso = fk(j, poses)
  const coxa = Math.abs(osso("rightUpperLeg").p.x)
  const mao = osso("rightHand").p
  assert.ok(Math.abs(mao.x) > coxa, `a mão (${mao.x.toFixed(3)}) tem de passar a coxa (${coxa.toFixed(3)})`)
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
  const j = lerGlb(OFICIAL)!
  const nomes = new Set<string>()
  for (const m of j.meshes ?? []) for (const n of m.extras?.targetNames ?? []) nomes.add(n)
  assert.ok(nomes.size > 0, "o modelo tem de expor targetNames")
  for (const [arkit, morph] of Object.entries(FACS_PARA_VROID)) {
    assert.ok(nomes.has(morph), `"${arkit}" aponta para "${morph}", que o modelo não tem`)
  }
})

test("os materiais de roupa do manifesto existem nos corpos suportados", { skip: !EXISTE }, () => {
  // O manifesto cobre o raven.vrm (v1.0) E o raven_oficial.vrm (v1.1): o
  // estúdio ainda pode carregar a base VRoid. Cada nome tem de existir num
  // deles — exigir todos no mesmo modelo era uma prova impossível.
  const modelos = [OFICIAL, TESTE]
    .filter((p) => existsSync(p))
    .map((p) => lerGlb(p))
    .filter((j): j is NonNullable<ReturnType<typeof lerGlb>> => Boolean(j))
  const nomes = new Set<string>()
  for (const j of modelos) {
    for (const m of j.materials ?? []) if (m.name) nomes.add(normalizarMaterial(m.name))
  }
  for (const mat of MATERIAIS_ROUPA) {
    assert.ok(nomes.has(mat), `material de roupa em falta nos corpos: "${mat}"`)
  }
})