// ─────────────────────────────────────────────────────────────────────────────
//  SPRINGBONE DYNAMICS & VENTO DO VAZIO — Fisiologia de Tecidos e Cabelos
//
//  Modula os campos de aceleração elástica do VRMSpringBoneManager para simular
//  o Vento do Vazio e permite congelar (Bake Dynamics) deformações de cabelos
//  e saias em poses estáticas e micro-animações.
// ─────────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM } from "@pixiv/three-vrm"

export interface ConfigVentoVazio {
  ativo: boolean
  intensidade: number // 0.0 a 5.0 (m/s simulados)
  azimuteGraus: number // -180 a +180 graus no plano horizontal
  elevacaoGraus: number // -60 a +60 graus
  turbulencia: number // 0.0 a 1.0 (flutuação estocástica de rajadas)
  congelado: boolean // se verdadeiro, suprime física viva e trava poses deformadas
}

export type PresetVento = "calmaria" | "brisa" | "frontal" | "tempestade" | "ascensao"

export const PRESETS_VENTO: Record<PresetVento, ConfigVentoVazio> = {
  calmaria: {
    ativo: false,
    intensidade: 0.0,
    azimuteGraus: 0,
    elevacaoGraus: 0,
    turbulencia: 0.0,
    congelado: false,
  },
  brisa: {
    ativo: true,
    intensidade: 0.9,
    azimuteGraus: 45,
    elevacaoGraus: 5,
    turbulencia: 0.25,
    congelado: false,
  },
  frontal: {
    ativo: true,
    intensidade: 2.5,
    azimuteGraus: 180, // Sopra de frente para trás
    elevacaoGraus: 10,
    turbulencia: 0.45,
    congelado: false,
  },
  tempestade: {
    ativo: true,
    intensidade: 4.8,
    azimuteGraus: -60,
    elevacaoGraus: 20,
    turbulencia: 0.85,
    congelado: false,
  },
  ascensao: {
    ativo: true,
    intensidade: 3.2,
    azimuteGraus: 0,
    elevacaoGraus: 60, // Vento para cima (levitação)
    turbulencia: 0.35,
    congelado: false,
  },
}

/**
 * Converte azimute e elevação em vetor tridimensional normalizado.
 */
export function calcularVetorDirecaoVento(azimuteGraus: number, elevacaoGraus: number): THREE.Vector3 {
  const radAzim = THREE.MathUtils.degToRad(azimuteGraus)
  const radElev = THREE.MathUtils.degToRad(elevacaoGraus)

  const cosElev = Math.cos(radElev)
  const x = Math.sin(radAzim) * cosElev
  const y = Math.sin(radElev)
  const z = Math.cos(radAzim) * cosElev

  return new THREE.Vector3(x, y, z).normalize()
}

/**
 * Calcula a rajada turbulenta no instante t.
 */
export function calcularForcaVento(
  intensidade: number,
  turbulencia: number,
  tempoSegundos: number,
): number {
  if (intensidade <= 0.001) return 0.0
  const onda1 = Math.sin(tempoSegundos * 2.8) * 0.5
  const onda2 = Math.sin(tempoSegundos * 6.7 + 1.2) * 0.3
  const onda3 = Math.sin(tempoSegundos * 11.9 + 2.5) * 0.2
  const flutuacao = (onda1 + onda2 + onda3) * turbulencia
  return Math.max(0.0, intensidade * (1.0 + flutuacao))
}

/**
 * Gravidade original de cada junta, capturada no primeiro toque do vento.
 * WeakMap: quando o VRM é descartado, as entradas morrem com ele (sem podridão).
 */
const gravidadeOriginal = new WeakMap<object, { dir: THREE.Vector3; poder: number }>()

/**
 * Atualiza os SpringBones do VRM aplicando o Vento do Vazio.
 */
export function aplicarVentoAosSpringBones(
  vrm: VRM,
  config: ConfigVentoVazio,
  tempoSegundos: number,
): void {
  const manager = vrm.springBoneManager
  if (!manager) return

  const dirVento = calcularVetorDirecaoVento(config.azimuteGraus, config.elevacaoGraus)
  const forcaVento = config.ativo
    ? calcularForcaVento(config.intensidade, config.turbulencia, tempoSegundos)
    : 0.0

  // Vetor de gravidade natural (-Y) + componente do vento
  const gravidadeTerra = new THREE.Vector3(0, -9.8, 0)
  const forcaEfetiva = gravidadeTerra.clone().addScaledVector(dirVento, forcaVento * 9.8)

  const dirEfetiva = forcaEfetiva.clone().normalize()
  const poderEfetivo = Math.max(1.0, forcaEfetiva.length() * 0.1)

  for (const joint of manager.joints) {
    if (!gravidadeOriginal.has(joint)) {
      gravidadeOriginal.set(joint, {
        dir: joint.settings.gravityDir.clone(),
        poder: joint.settings.gravityPower,
      })
    }
    joint.settings.gravityDir.copy(dirEfetiva)
    joint.settings.gravityPower = poderEfetivo
  }
}

/**
 * Devolve a cada junta a gravidade com que o modelo nasceu.
 * Sem isto, desligar o vento deixava o cabelo preso à última rajada.
 */
export function restaurarGravidadeOriginal(vrm: VRM): void {
  const manager = vrm.springBoneManager
  if (!manager) return
  for (const joint of manager.joints) {
    const orig = gravidadeOriginal.get(joint)
    if (orig) {
      joint.settings.gravityDir.copy(orig.dir)
      joint.settings.gravityPower = orig.poder
    }
  }
}

/**
 * Captura e congela as rotações tridimensionais de todos os ossos de mola.
 */
export function congelarFisicaSpringBones(vrm: VRM): Map<string, THREE.Quaternion> {
  const mapa = new Map<string, THREE.Quaternion>()
  const manager = vrm.springBoneManager
  if (!manager) return mapa

  for (const joint of manager.joints) {
    if (joint.bone && joint.bone.name) {
      mapa.set(joint.bone.name, joint.bone.quaternion.clone())
    }
  }
  return mapa
}

/**
 * Restaura e mantém as rotações congeladas sobre os ossos de mola.
 */
export function aplicarRotacoesCongeladas(
  vrm: VRM,
  rotacoes: Map<string, THREE.Quaternion>,
): void {
  const manager = vrm.springBoneManager
  if (!manager) return

  for (const joint of manager.joints) {
    if (joint.bone && joint.bone.name) {
      const q = rotacoes.get(joint.bone.name)
      if (q) joint.bone.quaternion.copy(q)
    }
  }
}
