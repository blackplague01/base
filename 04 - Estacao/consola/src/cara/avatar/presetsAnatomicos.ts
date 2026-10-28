// ───────────────────────────────────────────────────────────────────────────
//  PRESETS ANATÔMICOS & SOLUCIONADOR IK (IMAGETOVRMPOSE v1.5.1 CANÔNICO)
//
//  Transposição integral e fidedigna da cinemática analítica do ImageToVRMPose:
//  - Hierarquia esquelética e repouso anatômico com cálculo de escala (RigInfo);
//  - Cinemática direta (Forward Kinematics) no grafo de ossos normalizados;
//  - Solucionador IK analítico de dois ossos (Two-Bone Analytical IK com pole vector);
//  - Presets de forma de mão (Ug) com abertura, flexão e rotação tridimensional do polegar (H1);
//  - Presets de ancoragem de membros superiores (iy: chinRest, faceSide, handOnHip, handOnChest);
//  - Presets anatômicos de cabeça, tronco, ombros e membros inferiores (ny).
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm"

export interface RigInfo {
  vrm: VRM
  present: Set<string>
  rest: Record<string, THREE.Vector3>
  parent: Record<string, string | null>
  order: string[]
  nodes: Record<string, THREE.Object3D>
  isVRM0: boolean
  scale: number
}

const OSSOS_CORPO = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightShoulder",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
] as const

const DEDOS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const

function nomesOssosDedo(lado: "left" | "right", dedo: (typeof DEDOS)[number]): string[] {
  const segmentos = dedo === "Thumb"
    ? ["Metacarpal", "Proximal", "Distal"]
    : ["Proximal", "Intermediate", "Distal"]
  return segmentos.map((seg) => `${lado}${dedo}${seg}`)
}

export const TODOS_OSSOS_VRM: string[] = [...OSSOS_CORPO]
for (const lado of ["left", "right"] as const) {
  for (const dedo of DEDOS) {
    TODOS_OSSOS_VRM.push(...nomesOssosDedo(lado, dedo))
  }
}

/** Extrai a estrutura esquelética e repouso anatômico do modelo VRM. */
export function extrairRigInfo(vrm: VRM): RigInfo {
  const humanoid = vrm.humanoid
  const rotacoesSalvas = new Map<string, THREE.Quaternion>()

  // Guarda rotações atuais
  for (const nome of TODOS_OSSOS_VRM) {
    const no = humanoid.getNormalizedBoneNode(nome as VRMHumanBoneName)
    if (no) rotacoesSalvas.set(nome, no.quaternion.clone())
  }

  // Reseta temporariamente para obter o repouso absoluto
  humanoid.resetNormalizedPose()
  vrm.scene.updateMatrixWorld(true)

  const rest: Record<string, THREE.Vector3> = {}
  const parent: Record<string, string | null> = {}
  const nodes: Record<string, THREE.Object3D> = {}
  const presentList = TODOS_OSSOS_VRM.filter((b) => humanoid.getNormalizedBoneNode(b as VRMHumanBoneName))
  const nodeToName = new Map<THREE.Object3D, string>()

  for (const nome of presentList) {
    const no = humanoid.getNormalizedBoneNode(nome as VRMHumanBoneName)!
    nodes[nome] = no
    nodeToName.set(no, nome)
  }

  const invWorld = new THREE.Matrix4().copy(vrm.scene.matrixWorld).invert()
  const isVRM0 = vrm.meta?.metaVersion === "0"

  for (const nome of presentList) {
    const no = nodes[nome]
    rest[nome] = no.getWorldPosition(new THREE.Vector3()).applyMatrix4(invWorld)
    if (isVRM0) {
      rest[nome].set(-rest[nome].x, rest[nome].y, -rest[nome].z)
    }

    let p: THREE.Object3D | null = no.parent
    while (p && !nodeToName.has(p)) {
      p = p.parent
    }
    parent[nome] = p ? nodeToName.get(p)! : null
  }

  const order: string[] = []
  const visitados = new Set<string>()
  const visitar = (b: string) => {
    if (!visitados.has(b)) {
      if (parent[b]) visitar(parent[b]!)
      visitados.add(b)
      order.push(b)
    }
  }
  presentList.forEach(visitar)

  // Restaura as rotações anteriores do humanoid
  for (const [nome, quat] of rotacoesSalvas.entries()) {
    const no = nodes[nome]
    if (no) no.quaternion.copy(quat)
  }
  vrm.scene.updateMatrixWorld(true)

  const escalaCabeca = rest["head"] ? rest["head"].y : 1.4
  const scale = escalaCabeca / 1.45

  return {
    vrm,
    present: new Set(presentList),
    rest,
    parent,
    order,
    nodes,
    isVRM0,
    scale,
  }
}

// ───────────────────────────────────────────────────────────────────────────
//  MATEMÁTICA ANATÔMICA CANÔNICA (ImageToVRMPose)
// ───────────────────────────────────────────────────────────────────────────

const degToRad = THREE.MathUtils.degToRad

export const B1 = (x: number, y: number, z: number): THREE.Quaternion =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(degToRad(x), degToRad(y), degToRad(z), "XYZ"))

export const espelharQuat = (q: THREE.Quaternion): THREE.Quaternion =>
  new THREE.Quaternion(q.x, -q.y, -q.z, q.w)

export const espelharNomeOsso = (nome: string): string =>
  nome.replace(/^left/, "__").replace(/^right/, "left").replace(/^__/, "right")

export function An(rig: RigInfo, ossoA: string, ossoB: string): THREE.Vector3 {
  if (!rig.rest[ossoA] || !rig.rest[ossoB]) return new THREE.Vector3(0, 1, 0)
  return new THREE.Vector3().subVectors(rig.rest[ossoB], rig.rest[ossoA]).normalize()
}

/** Calcula Forward Kinematics (rotações globais e posições no espaço do modelo). */
export function calcularFK(
  rig: RigInfo,
  rotacoesLocais: Record<string, THREE.Quaternion>,
  translacaoHips?: THREE.Vector3
): { wq: Record<string, THREE.Quaternion>; wp: Record<string, THREE.Vector3> } {
  const wq: Record<string, THREE.Quaternion> = {}
  const wp: Record<string, THREE.Vector3> = {}

  for (const osso of rig.order) {
    const qLocal = rotacoesLocais[osso] ? rotacoesLocais[osso].clone() : new THREE.Quaternion()
    const pai = rig.parent[osso]
    if (pai && wq[pai] && wp[pai]) {
      wq[osso] = wq[pai].clone().multiply(qLocal)
      wp[osso] = rig.rest[osso].clone().sub(rig.rest[pai]).applyQuaternion(wq[pai]).add(wp[pai])
    } else {
      wq[osso] = qLocal
      wp[osso] = rig.rest[osso].clone().add(translacaoHips || new THREE.Vector3())
    }
  }

  return { wq, wp }
}

function qc(s: THREE.Vector3, e: THREE.Vector3): THREE.Quaternion {
  const t = s.clone().normalize()
  const n = e.clone().sub(t.clone().multiplyScalar(e.dot(t))).normalize()
  const i = new THREE.Vector3().crossVectors(t, n)
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, n, i))
}

function rotEntreBases(s: THREE.Vector3, e: THREE.Vector3, t: THREE.Vector3, n: THREE.Vector3): THREE.Quaternion {
  return qc(t, n).multiply(qc(s, e).invert())
}

function suaveHermite(s: number, e: number, t: number): number {
  const n = Math.min(1, Math.max(0, (t - s) / (e - s)))
  return n * n * (3 - 2 * n)
}

function Wd(
  rig: RigInfo,
  ossoUpper: string,
  ossoLower: string,
  ossoHand: string,
  dirUpperDesejada: THREE.Vector3,
  dirLowerDesejada: THREE.Vector3,
  vetorPlanoRef: THREE.Vector3
): { qU: THREE.Quaternion; qL: THREE.Quaternion } {
  const a = An(rig, ossoUpper, ossoLower)
  const l = rig.present.has(ossoHand) ? An(rig, ossoLower, ossoHand) : a.clone()
  const c = new THREE.Vector3().crossVectors(a, vetorPlanoRef).normalize()

  const i = dirUpperDesejada.clone().normalize()
  const r = dirLowerDesejada.clone().normalize()
  const h = new THREE.Vector3().crossVectors(i, r)
  const u = h.length()

  const d = new THREE.Quaternion().setFromUnitVectors(a, i)
  const f = c.clone().applyQuaternion(d)
  const p = suaveHermite(0.12, 0.35, u)
  if (u > 1e-6) h.normalize()

  const _ = f.clone().multiplyScalar(1 - p).add(h.clone().multiplyScalar(p))
  _.sub(i.clone().multiplyScalar(_.dot(i)))
  if (_.lengthSq() < 1e-8) {
    _.copy(f.clone().sub(i.clone().multiplyScalar(f.dot(i))))
  }
  _.normalize()

  const g = rotEntreBases(a, c, i, _)
  const m = l.clone().applyQuaternion(g)
  const y = new THREE.Quaternion().setFromUnitVectors(m, r).multiply(g)

  return { qU: g, qL: y }
}

function Xd(rig: RigInfo, lado: "left" | "right", dirFrente: THREE.Vector3, normalPalma: THREE.Vector3): THREE.Quaternion {
  const i = An(rig, `${lado}Hand`, `${lado}MiddleProximal`)
  const r = new THREE.Vector3().subVectors(rig.rest[`${lado}IndexProximal`], rig.rest[`${lado}LittleProximal`]).normalize()
  return rotEntreBases(i, r, dirFrente, normalPalma)
}

function amortecerTorcaoAntebraco(rig: RigInfo, lado: "left" | "right", rotacoes: Record<string, THREE.Quaternion>, fator: number): void {
  const ossoLower = `${lado}LowerArm`
  const ossoHand = `${lado}Hand`
  if (!rotacoes[ossoLower] || !rotacoes[ossoHand]) return

  const o = rotacoes[ossoLower].clone().invert().multiply(rotacoes[ossoHand])
  const a = An(rig, ossoLower, ossoHand)
  const l = a.clone().multiplyScalar(a.dot(new THREE.Vector3(o.x, o.y, o.z)))
  const c = new THREE.Quaternion(l.x, l.y, l.z, o.w)

  if (c.lengthSq() >= 1e-10) {
    c.normalize()
    rotacoes[ossoLower] = rotacoes[ossoLower].clone().multiply(new THREE.Quaternion().slerp(c, fator))
  }
}

// ───────────────────────────────────────────────────────────────────────────
//  PRESETS DE GESTO DAS MÃOS (Ug - ImageToVRMPose)
// ───────────────────────────────────────────────────────────────────────────

const vt = (s: number, e: number, t: number, n: number = 0): [number, number, number, number] => [s, e, t, n]

export const PRESETS_FORMA_MAO = {
  relaxed: {
    Index: vt(12, 18, 10, -3),
    Middle: vt(18, 24, 12, 0),
    Ring: vt(24, 28, 14, 3),
    Little: vt(30, 30, 16, 6),
    thumb: [[8, 12], [10], [12]] as [[number, number], [number], [number]],
  },
  fist: {
    Index: vt(85, 100, 55, 0),
    Middle: vt(88, 100, 55, 0),
    Ring: vt(90, 100, 55, 0),
    Little: vt(90, 100, 55, 0),
    thumb: [[25, 35], [30], [35]] as [[number, number], [number], [number]],
  },
  open: {
    Index: vt(0, 0, 0, -12),
    Middle: vt(0, 0, 0, -3),
    Ring: vt(0, 0, 0, 6),
    Little: vt(0, 0, 0, 14),
    thumb: [[-5, -8], [0], [0]] as [[number, number], [number], [number]],
  },
  peace: {
    Index: vt(0, 0, 0, -10),
    Middle: vt(0, 0, 0, 8),
    Ring: vt(88, 100, 55, 0),
    Little: vt(90, 100, 55, 0),
    thumb: [[25, 45], [35], [35]] as [[number, number], [number], [number]],
  },
  point: {
    Index: vt(0, 0, 0, -3),
    Middle: vt(88, 100, 55, 0),
    Ring: vt(90, 100, 55, 0),
    Little: vt(90, 100, 55, 0),
    thumb: [[25, 35], [30], [35]] as [[number, number], [number], [number]],
  },
  ok: {
    Index: vt(48, 60, 42, -4),
    Middle: vt(8, 10, 5, 2),
    Ring: vt(12, 12, 6, 7),
    Little: vt(18, 14, 8, 14),
    thumb: [[18, 30], [22], [20]] as [[number, number], [number], [number]],
  },
  catpaw: {
    Index: vt(25, 85, 55, -2),
    Middle: vt(25, 85, 55, 0),
    Ring: vt(28, 85, 55, 2),
    Little: vt(30, 85, 55, 4),
    thumb: [[15, 25], [20], [25]] as [[number, number], [number], [number]],
  },
  heart: {
    Index: vt(55, 45, 15, 0),
    Middle: vt(88, 100, 55, 0),
    Ring: vt(90, 100, 55, 0),
    Little: vt(90, 100, 55, 0),
    thumb: [[20, 20], [10], [0]] as [[number, number], [number], [number]],
  },
} as const

export type NomePresetFormaMao = keyof typeof PRESETS_FORMA_MAO

/** Gera os quaternions de rotação anatômica dos dedos (H1). */
export function calcularFormaMao(
  rig: RigInfo,
  presetNome: NomePresetFormaMao,
  lado: "left" | "right"
): Record<string, THREE.Quaternion> {
  const n: Record<string, THREE.Quaternion> = {}
  const i = (c: string) => rig.present.has(c)
  if (!i(`${lado}IndexProximal`) || !i(`${lado}LittleProximal`) || !i(`${lado}MiddleProximal`)) return n

  const r = An(rig, `${lado}Hand`, `${lado}MiddleProximal`)
  const o = new THREE.Vector3().subVectors(rig.rest[`${lado}IndexProximal`], rig.rest[`${lado}LittleProximal`]).normalize()
  const a = lado === "left"
    ? new THREE.Vector3().crossVectors(r, o)
    : new THREE.Vector3().crossVectors(o, r)
  a.normalize()

  const l = (c: THREE.Vector3, h: number) => {
    const len = c.length()
    if (len < 1e-6) return new THREE.Quaternion()
    return new THREE.Quaternion().setFromAxisAngle(c.clone().divideScalar(len), degToRad(h))
  }

  const cfg = PRESETS_FORMA_MAO[presetNome]

  for (const c of DEDOS) {
    const ossos = nomesOssosDedo(lado, c).filter(i)
    if (!ossos.length) continue

    const u = ossos.length > 1 ? An(rig, ossos[0], ossos[1]) : r.clone()
    const d = new THREE.Vector3().crossVectors(u, a).normalize()
    const f = new THREE.Vector3().crossVectors(u, o).dot(a) > 0 ? a.clone() : a.clone().negate()

    if (c === "Thumb") {
      const [[p, _], [g], [m]] = cfg.thumb
      const y = new THREE.Vector3().crossVectors(u, o.clone().negate()).normalize()
      const x = [l(y, _).multiply(l(d, p)), l(d, g), l(d, m)]
      nomesOssosDedo(lado, c).forEach((w, b) => {
        if (i(w) && x[b]) n[w] = x[b]
      })
    } else {
      const [p, _, g, m] = cfg[c]
      const y = [l(f, -m).multiply(l(d, p)), l(d, _), l(d, g)]
      nomesOssosDedo(lado, c).forEach((v, x) => {
        if (i(v) && y[x]) n[v] = y[x]
      })
    }
  }

  return n
}

// ───────────────────────────────────────────────────────────────────────────
//  PRESETS DE POSIÇÃO DOS BRAÇOS / ANCORAGEM (iy - ImageToVRMPose)
// ───────────────────────────────────────────────────────────────────────────

export interface PresetPosicaoBraco {
  ref: string
  pos: [number, number, number]
  fwd: [number, number, number]
  palm: [number, number, number]
  pole: [number, number, number]
  shape?: NomePresetFormaMao
}

export const PRESETS_POSICAO_BRACO: Record<string, PresetPosicaoBraco> = {
  chinRest: {
    ref: "head",
    pos: [0.03, -0.1, 0.1],
    fwd: [-0.35, 1, 0.15],
    palm: [-0.4, 0.1, -1],
    pole: [0.4, -1, 0.3],
    shape: "relaxed",
  },
  faceSide: {
    ref: "head",
    pos: [0.16, -0.03, 0.05],
    fwd: [0.15, 1, 0.1],
    palm: [0, 0, 1],
    pole: [1, -1, 0],
    shape: "peace",
  },
  handOnHip: {
    ref: "hips",
    pos: [0.17, 0.04, -0.01],
    fwd: [-0.2, -0.45, 1],
    palm: [-1, 0, 0],
    pole: [1, 0, -0.7],
    shape: "relaxed",
  },
  handOnChest: {
    ref: "chest",
    pos: [0.02, 0.08, 0.14],
    fwd: [-1, 0.35, 0],
    palm: [0, 0, -1],
    pole: [0.5, -1, 0],
    shape: "relaxed",
  },
}

/** Resolve a cinemática de ancoragem de braço via 2-Bone IK analítico (k1). */
export function resolverBracoIK(
  rig: RigInfo,
  rotacoesLocais: Record<string, THREE.Quaternion>,
  translacaoHips: THREE.Vector3,
  preset: PresetPosicaoBraco,
  lado: "left" | "right",
  forca: number = 1.0
): Record<string, THREE.Quaternion> {
  const o = `${lado}UpperArm`
  const a = `${lado}LowerArm`
  const l = `${lado}Hand`
  const resultado: Record<string, THREE.Quaternion> = {}

  if (!rig.present.has(o) || !rig.present.has(a) || !rig.present.has(l)) return resultado

  const c = rig.present.has(preset.ref) ? preset.ref : "hips"
  const { wq: h, wp: u } = calcularFK(rig, rotacoesLocais, translacaoHips)
  const d = h[c]
  const f = rig.scale

  const qd = (v: [number, number, number]) => new THREE.Vector3(v[0], v[1], v[2])
  const Zd = (v: THREE.Vector3, side: string) => (side === "right" ? new THREE.Vector3(-v.x, v.y, v.z) : v)

  const p = Zd(qd(preset.pos), lado).multiplyScalar(f).applyQuaternion(d).add(u[c])
  const _ = u[o]
  const g = rig.rest[a].distanceTo(rig.rest[o])
  const m = rig.rest[l].distanceTo(rig.rest[a])
  const y = p.clone().sub(_)
  const v = THREE.MathUtils.clamp(y.length(), Math.abs(g - m) + 1e-4, g + m - 1e-4)
  const x = y.normalize()
  const w = Zd(qd(preset.pole), lado).applyQuaternion(d)
  w.sub(x.clone().multiplyScalar(w.dot(x))).normalize()

  const b = (g * g - m * m + v * v) / (2 * v)
  const A = Math.sqrt(Math.max(0, g * g - b * b))
  const C = _.clone().add(x.clone().multiplyScalar(b)).add(w.multiplyScalar(A))
  const S = _.clone().add(x.clone().multiplyScalar(v))

  const { qU: E, qL: P } = Wd(rig, o, a, l, C.clone().sub(_), S.clone().sub(C), new THREE.Vector3(0, 0, 1))

  const D = Zd(qd(preset.fwd), lado).normalize().applyQuaternion(d)
  const B = Zd(qd(preset.palm), lado).normalize().applyQuaternion(d)
  const W = lado === "left"
    ? new THREE.Vector3().crossVectors(B, D)
    : new THREE.Vector3().crossVectors(D, B)

  const z: Record<string, THREE.Quaternion> = { [a]: P, [l]: Xd(rig, lado, D, W) }
  amortecerTorcaoAntebraco(rig, lado, z, 0.7)

  const parentUpper = rig.parent[o]
  const G = parentUpper && h[parentUpper] ? h[parentUpper] : new THREE.Quaternion()
  const K: Record<string, THREE.Quaternion> = {
    [o]: G.clone().invert().multiply(E),
    [a]: E.clone().invert().multiply(z[a]),
    [l]: z[a].clone().invert().multiply(z[l]),
  }

  for (const bone of [o, a, l]) {
    const atual = rotacoesLocais[bone] || new THREE.Quaternion()
    resultado[bone] = atual.clone().slerp(K[bone], forca).normalize()
  }

  // Se o preset tiver formato de mão especificado, aplica
  if (preset.shape && PRESETS_FORMA_MAO[preset.shape]) {
    const maoRotacoes = calcularFormaMao(rig, preset.shape, lado)
    for (const [bone, quat] of Object.entries(maoRotacoes)) {
      if (rig.present.has(bone)) {
        const atual = rotacoesLocais[bone] || new THREE.Quaternion()
        resultado[bone] = atual.clone().slerp(quat, forca).normalize()
      }
    }
  }

  return resultado
}

// ───────────────────────────────────────────────────────────────────────────
//  PRESETS ANATÔMICOS DE CABEÇA, TRONCO & PERNAS (ny - ImageToVRMPose)
// ───────────────────────────────────────────────────────────────────────────

export interface PresetCorpoConfig {
  sided?: boolean
  bones: Record<string, [number, number, number]>
}

export const PRESETS_CORPO: Record<string, PresetCorpoConfig> = {
  headTilt: {
    sided: true,
    bones: {
      neck: [0, 0, -6],
      head: [0, 0, -11],
    },
  },
  headDown: {
    bones: {
      neck: [7, 0, 0],
      head: [11, 0, 0],
    },
  },
  headUp: {
    bones: {
      neck: [-7, 0, 0],
      head: [-11, 0, 0],
    },
  },
  lookBack: {
    sided: true,
    bones: {
      chest: [0, 8, 0],
      upperChest: [0, 6, 0],
      neck: [0, 14, 0],
      head: [0, 22, 0],
    },
  },
  shrug: {
    bones: {
      leftShoulder: [0, 0, 14],
      rightShoulder: [0, 0, -14],
      leftUpperArm: [0, 0, -12],
      rightUpperArm: [0, 0, 12],
    },
  },
  hunch: {
    bones: {
      spine: [5, 0, 0],
      chest: [7, 0, 0],
      upperChest: [4, 0, 0],
      leftShoulder: [0, -10, 0],
      rightShoulder: [0, 10, 0],
      head: [-8, 0, 0],
    },
  },
  chestOut: {
    bones: {
      spine: [-5, 0, 0],
      chest: [-7, 0, 0],
      leftShoulder: [0, 8, 0],
      rightShoulder: [0, -8, 0],
      head: [6, 0, 0],
    },
  },
  lean: {
    sided: true,
    bones: {
      spine: [0, 0, -5],
      chest: [0, 0, -5],
      upperChest: [0, 0, -3],
      neck: [0, 0, 6],
    },
  },
  contrapposto: {
    sided: true,
    bones: {
      hips: [0, 0, 6],
      spine: [0, 0, -4],
      chest: [0, 0, -3],
      leftUpperLeg: [0, 0, -6],
      rightUpperLeg: [-10, 0, -4],
      rightLowerLeg: [20, 0, 0],
      rightFoot: [-8, 0, 0],
    },
  },
  kneesIn: {
    bones: {
      leftUpperLeg: [-6, -10, -3],
      rightUpperLeg: [-6, 10, 3],
      leftLowerLeg: [14, 8, 0],
      rightLowerLeg: [14, -8, 0],
      leftFoot: [-6, 0, 0],
      rightFoot: [-6, 0, 0],
    },
  },
  kneeBend: {
    bones: {
      leftUpperLeg: [-12, 0, 0],
      rightUpperLeg: [-12, 0, 0],
      leftLowerLeg: [24, 0, 0],
      rightLowerLeg: [24, 0, 0],
      leftFoot: [-12, 0, 0],
      rightFoot: [-12, 0, 0],
    },
  },
  tiptoe: {
    bones: {
      leftFoot: [35, 0, 0],
      rightFoot: [35, 0, 0],
      leftToes: [-35, 0, 0],
      rightToes: [-35, 0, 0],
    },
  },
}

/** Aplica rotações aditivas aos ossos correspondentes de um preset corporal (ny). */
export function calcularPresetCorpo(
  rig: RigInfo,
  rotacoesLocais: Record<string, THREE.Quaternion>,
  presetNome: string,
  lado: "left" | "right" | "both" = "left",
  forca: number = 1.0
): Record<string, THREE.Quaternion> {
  const cfg = PRESETS_CORPO[presetNome]
  const resultado: Record<string, THREE.Quaternion> = {}
  if (!cfg) return resultado

  const ladosAlvo = cfg.sided ? (lado === "both" ? ["left", "right"] : [lado]) : ["left"]

  for (const l of ladosAlvo) {
    for (const [ossoNome, angulos] of Object.entries(cfg.bones)) {
      let q = B1(...angulos)
      let ossoEfetivo = ossoNome
      if (l === "right") {
        q = espelharQuat(q)
        ossoEfetivo = espelharNomeOsso(ossoNome)
      }
      if (rig.present.has(ossoEfetivo)) {
        const atual = rotacoesLocais[ossoEfetivo] || new THREE.Quaternion()
        resultado[ossoEfetivo] = atual.clone().multiply(new THREE.Quaternion().slerp(q, forca)).normalize()
      }
    }
  }

  return resultado
}
