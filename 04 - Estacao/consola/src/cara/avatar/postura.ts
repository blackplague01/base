// ───────────────────────────────────────────────────────────────────────────
//  POSTURA — a gramática do corpo para a LLM
//
//  A Raven escreve, numa frase:
//
//      [POSTURA: braco_dir=cintura, cabeca=inclinada_dir, olhar=baixo]
//
//  Isto NÃO é um gesto (one-shot): é uma POSTURA — sustenta-se até mudar ou
//  até o gesto acabar. Os ângulos são deltas sobre o repouso, medidos com a FK
//  do modelo (não adivinhados).
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM } from "@pixiv/three-vrm"
import { espelhoDoRig } from "./contrato.ts"

/** Quaternion a partir de Euler (radianos, YXZ) — local, para não depender de `clipes`. */
function q(x = 0, y = 0, z = 0): [number, number, number, number] {
  return new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(x, y, z, "YXZ"))
    .toArray() as [number, number, number, number]
}

export type Braco =
  | "baixo"
  | "cintura"
  | "peito"
  | "apontar"
  | "erguer_palma"
  | "positivo"
  | "vitoria"
  | "pensativo"
export type Cabeca = "erguida" | "baixa" | "inclinada_dir" | "inclinada_esq"
export type Olhar = "frente" | "baixo" | "cima"

export type Postura = {
  braco_dir?: Braco
  braco_esq?: Braco
  cabeca?: Cabeca
  olhar?: Olhar
}

/** Ângulos medidos (graus): [upperArm Y, upperArm Z, lowerArm Y, lowerArm Z]. */
export const BRACOS: Record<Braco, [number, number, number, number]> = {
  // [upperArm Y, upperArm Z, lowerArm Y, lowerArm Z] em graus — medidos no
  // modelo raven v1.1 com a FK: cintura põe a mão em (-0,20; 0,95; 0,03).
  baixo: [0, 0, 0, 0],
  cintura: [-5, -35, 45, 55],
  peito: [5, 20, 100, 30],
  apontar: [45, -20, 50, 0],
  erguer_palma: [40, -35, 75, 0],
  positivo: [35, -30, 75, 0],
  vitoria: [35, -30, 70, 0],
  pensativo: [30, -15, 95, 10],
}

export const CABECAS: Record<Cabeca, [number, number, number]> = {
  erguida: [-8, 0, 0],
  baixa: [12, 0, 0],
  inclinada_dir: [0, 0, -12],
  inclinada_esq: [0, 0, 12],
}

export const OLHARES: Record<Olhar, [number, number, number]> = {
  frente: [0, 0, 0],
  baixo: [8, 0, 0],
  cima: [-8, 0, 0],
}

/** Tira acentos e baixa a caixa ("Inclinada_Dir" → "inclinada_dir"). */
function normalizar(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
}

/**
 * Lê `braco_dir=cintura, cabeca=inclinada_dir`.
 * Chaves/valores desconhecidos são ignorados (nunca rebenta por causa de uma
 * tag). Devolve `null` se não sobrar nada.
 */
export function parsearPostura(texto: string): Postura | null {
  const p: Postura = {}
  for (const par of (texto || "").split(/[,;]/)) {
    const i = par.indexOf("=")
    if (i < 0) continue
    const chave = normalizar(par.slice(0, i))
    const valor = normalizar(par.slice(i + 1))
    if (chave === "braco_dir" && valor in BRACOS) p.braco_dir = valor as Braco
    else if (chave === "braco_esq" && valor in BRACOS) p.braco_esq = valor as Braco
    else if (chave === "cabeca" && valor in CABECAS) p.cabeca = valor as Cabeca
    else if (chave === "olhar" && valor in OLHARES) p.olhar = valor as Olhar
  }
  return Object.keys(p).length > 0 ? p : null
}

/**
 * Os quaternions-alvo da postura, por osso normalizado.
 * Parte do REPOUSO (braços ao corpo) — a postura é um delta sobre ele.
 */
export function alvosDaPostura(
  vrm: VRM,
  postura: Postura,
  repouso: Map<string, THREE.Quaternion>,
): Map<string, THREE.Quaternion> {
  const alvos = new Map<string, THREE.Quaternion>()
  const base = (osso: string) => repouso.get(osso) ?? new THREE.Quaternion()
  const espelho = espelhoDoRig(vrm)

  for (const lado of ["dir", "esq"] as const) {
    const braco = lado === "dir" ? postura.braco_dir : postura.braco_esq
    if (!braco) continue
    const [uaY, uaZ, fY, fZ] = BRACOS[braco]
    // O braço esquerdo espelha os três ângulos.
    const sinal = lado === "dir" ? 1 : -1
    const nomeUa = lado === "dir" ? "rightUpperArm" : "leftUpperArm"
    const nomeFa = lado === "dir" ? "rightLowerArm" : "leftLowerArm"
    const noUa = vrm.humanoid.getNormalizedBoneNode(nomeUa)
    const noFa = vrm.humanoid.getNormalizedBoneNode(nomeFa)
    if (noUa) {
      alvos.set(noUa.name, base(nomeUa).clone().multiply(new THREE.Quaternion(...q(0, (uaY * Math.PI * sinal) / 180, (uaZ * Math.PI * sinal * espelho) / 180))))
    }
    if (noFa) {
      alvos.set(
        noFa.name,
        base(nomeFa).clone().multiply(new THREE.Quaternion(...q(0, (fY * Math.PI * sinal) / 180, (fZ * Math.PI * sinal * espelho) / 180))),
      )
    }
  }

  const giro: [number, number, number] = [0, 0, 0]
  if (postura.cabeca) {
    const c = CABECAS[postura.cabeca]
    giro[0] += c[0]; giro[1] += c[1]; giro[2] += c[2]
  }
  if (postura.olhar) {
    const o = OLHARES[postura.olhar]
    giro[0] += o[0]; giro[1] += o[1]; giro[2] += o[2]
  }
  if (postura.cabeca || postura.olhar) {
    const no = vrm.humanoid.getNormalizedBoneNode("head")
    if (no) {
      alvos.set(no.name, base("head").clone().multiply(new THREE.Quaternion(...q(
        (giro[0] * Math.PI * espelho) / 180, (giro[1] * Math.PI) / 180, (giro[2] * Math.PI * espelho) / 180,
      ))))
    }
  }
  return alvos
}
