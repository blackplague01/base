// ───────────────────────────────────────────────────────────────────────────
//  MÃOS — presets de forma (o "dedo duro" acaba aqui)
//
//  ==O EIXO FOI MEDIDO, NÃO ADIVINHADO==: no rig normalizado, o dedo dobra em
//  **Y** (X é a torção do próprio dedo; Z abre para o lado). Medido no modelo:
//  Y+30° no indicador aproxima a ponta do pulso em 4 cm; X+30° não faz nada.
//
//  O sinal espelha: direita +Y, esquerda −Y (como nos braços).
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm"

export type PresetMao = "relaxed" | "point" | "fist" | "open" | "cup" | "vitoria" | "positivo" | "coracao"

const DEDOS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const
const JUNTAS = ["Proximal", "Intermediate", "Distal"] as const

type Curl = Partial<Record<(typeof DEDOS)[number], [number, number, number]>>

/** Graus de flexão (eixo Y) por dedo e por junta. */
const CURL: Record<PresetMao, Curl> = {
  relaxed: {
    Thumb: [5, 10, 5],
    Index: [12, 18, 10],
    Middle: [14, 20, 12],
    Ring: [16, 22, 12],
    Little: [18, 24, 14],
  },
  point: {
    Thumb: [10, 15, 10],
    Index: [0, 0, 0],
    Middle: [55, 65, 35],
    Ring: [60, 70, 40],
    Little: [65, 75, 45],
  },
  fist: {
    Thumb: [30, 40, 30],
    Index: [70, 80, 45],
    Middle: [75, 85, 50],
    Ring: [78, 88, 50],
    Little: [80, 90, 55],
  },
  open: {
    Thumb: [0, 0, 0],
    Index: [0, 0, 0],
    Middle: [0, 0, 0],
    Ring: [0, 0, 0],
    Little: [0, 0, 0],
  },
  cup: {
    Thumb: [20, 20, 10],
    Index: [25, 30, 15],
    Middle: [28, 32, 18],
    Ring: [30, 34, 18],
    Little: [32, 36, 20],
  },
  vitoria: {
    Thumb: [25, 30, 20],
    Index: [0, 0, 0],
    Middle: [0, 0, 0],
    Ring: [70, 80, 45],
    Little: [75, 85, 50],
  },
  positivo: {
    Thumb: [0, 0, 0],
    Index: [70, 80, 45],
    Middle: [75, 85, 50],
    Ring: [78, 88, 50],
    Little: [80, 90, 55],
  },
  coracao: {
    Thumb: [15, 20, 10],
    Index: [25, 30, 20],
    Middle: [75, 85, 50],
    Ring: [78, 88, 50],
    Little: [80, 90, 55],
  },
}

const EIXO_Y = new THREE.Vector3(0, 1, 0)

/** Aplica um preset a uma mão (sobre o que estiver nos dedos). */
export function aplicarMao(vrm: VRM, lado: "left" | "right", preset: PresetMao): void {
  const sinal = lado === "right" ? 1 : -1
  for (const dedo of DEDOS) {
    const angulos = CURL[preset][dedo]
    if (!angulos) continue
    JUNTAS.forEach((junta, i) => {
      const nome = `${lado}${dedo}${junta}` as VRMHumanBoneName
      const no = vrm.humanoid.getNormalizedBoneNode(nome)
      if (!no) return
      no.quaternion.setFromAxisAngle(EIXO_Y, THREE.MathUtils.degToRad(angulos[i] * sinal))
    })
  }
}

/** Aplica às duas mãos. */
export function aplicarMaos(vrm: VRM, preset: PresetMao): void {
  aplicarMao(vrm, "left", preset)
  aplicarMao(vrm, "right", preset)
}
