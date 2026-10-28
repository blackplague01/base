// ───────────────────────────────────────────────────────────────────────────
//  SÍNTESE MOTORA GENERATIVA — TEXT-TO-POSE DO VAZIO (FASE 7)
//
//  Converte intenções em linguagem natural (ex: "confiante de mãos na cintura",
//  "pensativa olhando o abismo", "guarda de combate em alerta") numa estrutura
//  completa de pose: Quaternions de ossos, Expressões FACS e Ancoragem de Solo.
// ───────────────────────────────────────────────────────────────────────────

import * as THREE from "three"
import type { VRM, VRMHumanBoneName } from "@pixiv/three-vrm"
import { BRACOS, CABECAS, parsearPostura } from "./postura.ts"

export interface ManifestacaoMotora {
  rotacoes: Record<string, [number, number, number, number]> // boneName -> quaternion [x, y, z, w]
  posicaoHips?: [number, number, number]
  expressao?: string
  morphs: Record<string, number>
  intencaoDetectada: string
  descricao: string
}

/** Auxiliar de criação de Quaternion por Euler (YXZ) */
function qEuler(xDeg = 0, yDeg = 0, zDeg = 0): [number, number, number, number] {
  const q = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      (xDeg * Math.PI) / 180,
      (yDeg * Math.PI) / 180,
      (zDeg * Math.PI) / 180,
      "YXZ"
    )
  )
  return [q.x, q.y, q.z, q.w]
}

/** Normalização de string para matching fonético / semântico */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}

/**
  Padrões semânticos arquetípicos do Vazio e de Cinestésica Corporal.
 */
interface RegraArquetipo {
  gatilhos: string[]
  executar: () => Partial<ManifestacaoMotora>
}

const REGRAS_ARQUETIPICAS: RegraArquetipo[] = [
  // 1. Confiante / Soberana / Orgulho
  {
    gatilhos: ["confiante", "soberana", "cintura", "orgulho", "imperatriz", "poderosa", "firme"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      // Mãos na cintura: upperArm abre e lowerArm dobra para frente
      rot["leftUpperArm"] = qEuler(0, 5, 35)
      rot["leftLowerArm"] = qEuler(0, -45, -55)
      rot["rightUpperArm"] = qEuler(0, -5, -35)
      rot["rightLowerArm"] = qEuler(0, 45, 55)
      rot["chest"] = qEuler(-6, 0, 0)
      rot["head"] = qEuler(-8, 0, 0)
      return {
        rotacoes: rot,
        posicaoHips: [0, 0, 0],
        expressao: "confident",
        morphs: { Fcl_MTH_Joy: 0.35, Fcl_EYE_Natural: 0.25 },
        intencaoDetectada: "soberana_cintura",
        descricao: "Postura soberana com mãos firmes na cintura e queixo erguido.",
      }
    },
  },
  // 2. Pensativa / Reflexiva / Melancolia
  {
    gatilhos: ["pensativa", "reflexiva", "queixo", "duvida", "filosofica", "contemplando", "abismo"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      // Braço direito sobe até o queixo
      rot["rightUpperArm"] = qEuler(0, 30, -15)
      rot["rightLowerArm"] = qEuler(0, 95, 10)
      rot["leftUpperArm"] = qEuler(0, 0, 15)
      rot["head"] = qEuler(12, 10, -5)
      rot["chest"] = qEuler(4, 0, 0)
      return {
        rotacoes: rot,
        posicaoHips: [0, -0.02, 0],
        expressao: "thoughtful",
        morphs: { Fcl_EYE_Close: 0.3, Fcl_BRW_Sorrow: 0.2, Fcl_MTH_Small: 0.15 },
        intencaoDetectada: "reflexiva_queixo",
        descricao: "Raven contemplativa, mão direita junto ao queixo e cabeça inclinada.",
      }
    },
  },
  // 3. Reverência Cerimoniosa / Saudação Gótica
  {
    gatilhos: ["reverencia", "saudacao", "curvar", "cerimonia", "respeito", "honra", "vénia"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      // Tronco inclinado para a frente, braços estendidos ao lado
      rot["spine"] = qEuler(25, 0, 0)
      rot["chest"] = qEuler(15, 0, 0)
      rot["head"] = qEuler(20, 0, 0)
      rot["leftUpperArm"] = qEuler(10, 0, 20)
      rot["rightUpperArm"] = qEuler(10, 0, -20)
      return {
        rotacoes: rot,
        posicaoHips: [0, -0.06, -0.05],
        expressao: "solemn",
        morphs: { Fcl_EYE_Close: 0.5, Fcl_MTH_Neutral: 0.6 },
        intencaoDetectada: "reverencia_cerimoniosa",
        descricao: "Vénia cerimoniosa profunda perante a corte das cinzas.",
      }
    },
  },
  // 4. Guarda de Combate / Prontidão Tática
  {
    gatilhos: ["combate", "guarda", "luta", "prontidao", "defesa", "alerta", "postura de combate"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      // Braços em guarda média/alta, base rebaixada
      rot["leftUpperArm"] = qEuler(15, 20, 30)
      rot["leftLowerArm"] = qEuler(0, -70, -30)
      rot["rightUpperArm"] = qEuler(25, -25, -35)
      rot["rightLowerArm"] = qEuler(0, 85, 40)
      rot["spine"] = qEuler(8, -12, 0)
      rot["head"] = qEuler(-4, 12, 0)
      return {
        rotacoes: rot,
        posicaoHips: [0, -0.12, 0],
        expressao: "focused",
        morphs: { Fcl_BRW_Angry: 0.4, Fcl_EYE_Angry: 0.35 },
        intencaoDetectada: "guarda_combate",
        descricao: "Guarda tática em alerta, ancas flexionadas e punhos elevados.",
      }
    },
  },
  // 5. Apontar / Ordem / Comando Acusador
  {
    gatilhos: ["apontar", "ordem", "comando", "acusar", "ali", "olhe", "direcione"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      // Braço direito estendido horizontalmente
      rot["rightUpperArm"] = qEuler(0, 45, -20)
      rot["rightLowerArm"] = qEuler(0, 50, 0)
      rot["chest"] = qEuler(0, -10, 0)
      rot["head"] = qEuler(-5, 10, 0)
      return {
        rotacoes: rot,
        posicaoHips: [0, 0, 0],
        expressao: "authoritative",
        morphs: { Fcl_BRW_Angry: 0.3, Fcl_EYE_Surprised: 0.2 },
        intencaoDetectada: "comando_apontar",
        descricao: "Gesto diretivo imperioso apontando para o alvo designado.",
      }
    },
  },
  // 6. Aflição / Desespero Cósmico / Body Horror
  {
    gatilhos: ["aflicao", "desespero", "dor", "agonia", "horror", "loucura", "vazio"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      rot["chest"] = qEuler(-15, 0, 0)
      rot["head"] = qEuler(-20, 0, 5)
      rot["leftUpperArm"] = qEuler(30, 20, 60)
      rot["leftLowerArm"] = qEuler(0, -90, -40)
      rot["rightUpperArm"] = qEuler(35, -25, -65)
      rot["rightLowerArm"] = qEuler(0, 95, 45)
      return {
        rotacoes: rot,
        posicaoHips: [0, -0.05, 0],
        expressao: "horror",
        morphs: { Fcl_BRW_Sorrow: 0.8, Fcl_EYE_Surprised: 0.9, Fcl_MTH_O: 0.6 },
        intencaoDetectada: "horror_cosmico",
        descricao: "Expressão visceral de agonia e arrebatamento sob a gravidade do Vazio.",
      }
    },
  },
  // 7. Vitória / Triunfo / Paz
  {
    gatilhos: ["vitoria", "triunfo", "paz", "sucesso", "consegui", "celebrar"],
    executar: () => {
      const rot: Record<string, [number, number, number, number]> = {}
      rot["rightUpperArm"] = qEuler(0, 35, -30)
      rot["rightLowerArm"] = qEuler(0, 70, 0)
      rot["head"] = qEuler(-6, -8, 8)
      return {
        rotacoes: rot,
        posicaoHips: [0, 0, 0],
        expressao: "happy",
        morphs: { Fcl_MTH_Joy: 0.8, Fcl_EYE_Joy: 0.7 },
        intencaoDetectada: "vitoria_triunfo",
        descricao: "Sinal de vitória serena com sorriso radiante.",
      }
    },
  },
]

/**
 * Sintetizador Semântico Determinístico de Poses & Cinestésica.
 * Converte qualquer texto descritivo na manifestação motora correspondente.
 */
export function sintetizarPoseSemantica(prompt: string): ManifestacaoMotora {
  const norm = normalizar(prompt)

  // 1. Tentar matching direto com a gramática de [POSTURA: ...] se estiver no texto
  let conteudoPostura = prompt
  const matchTag = prompt.match(/\[POSTURA:\s*([^\]]+)\]/i)
  if (matchTag) {
    conteudoPostura = matchTag[1]
  }

  if (conteudoPostura.includes("=") || conteudoPostura.includes("braco_") || conteudoPostura.includes("cabeca=")) {
    const p = parsearPostura(conteudoPostura)
    if (p) {
      const rot: Record<string, [number, number, number, number]> = {}
      if (p.braco_dir && p.braco_dir in BRACOS) {
        const [uaY, uaZ, fY, fZ] = BRACOS[p.braco_dir]
        rot["rightUpperArm"] = qEuler(0, uaY, uaZ)
        rot["rightLowerArm"] = qEuler(0, fY, fZ)
      }
      if (p.braco_esq && p.braco_esq in BRACOS) {
        const [uaY, uaZ, fY, fZ] = BRACOS[p.braco_esq]
        rot["leftUpperArm"] = qEuler(0, -uaY, -uaZ)
        rot["leftLowerArm"] = qEuler(0, -fY, -fZ)
      }
      if (p.cabeca && p.cabeca in CABECAS) {
        const c = CABECAS[p.cabeca]
        rot["head"] = qEuler(c[0], c[1], c[2])
      }
      return {
        rotacoes: rot,
        posicaoHips: [0, 0, 0],
        morphs: {},
        intencaoDetectada: "gramatica_postura",
        descricao: `Postura sintetizada diretamente a partir da gramática: ${prompt}`,
      }
    }
  }

  // 2. Busca pelo melhor arquétipo semântico por pontuação de termos
  let melhorRegra: RegraArquetipo | null = null
  let maxScore = 0

  for (const regra of REGRAS_ARQUETIPICAS) {
    let score = 0
    for (const g of regra.gatilhos) {
      if (norm.includes(g)) score += 2
    }
    if (score > maxScore) {
      maxScore = score
      melhorRegra = regra
    }
  }

  if (melhorRegra && maxScore > 0) {
    const parcial = melhorRegra.executar()
    return {
      rotacoes: parcial.rotacoes ?? {},
      posicaoHips: parcial.posicaoHips ?? [0, 0, 0],
      expressao: parcial.expressao ?? "neutral",
      morphs: parcial.morphs ?? {},
      intencaoDetectada: parcial.intencaoDetectada ?? "arquetipo_padrao",
      descricao: parcial.descricao ?? `Manifestação gerada por afinidade: ${prompt}`,
    }
  }

  // 3. Fallback: Postura de Repouso Consciente / Neutra do Vazio
  return {
    // Vazio de deltas = o repouso canonico puro (os bracos ja caem ao corpo).
    rotacoes: {},
    posicaoHips: [0, 0, 0],
    expressao: "neutral",
    morphs: {},
    intencaoDetectada: "neutro_consciente",
    descricao: `Postura neutra ancorada para a intenção: "${prompt}".`,
  }
}

/**
 * Aplica uma manifestação gerada a um VRM ativo na cena Three.js
 */
export function aplicarManifestacaoNoVrm(
  vrm: VRM,
  manifestacao: ManifestacaoMotora,
  repouso?: Map<string, THREE.Quaternion>,
  aplicarMorph?: (nome: string, peso: number) => void,
): void {
  // 1. Aplica rotações dos ossos normalizados
  for (const [nome, [x, y, z, w]] of Object.entries(manifestacao.rotacoes)) {
    const no = vrm.humanoid.getNormalizedBoneNode(nome as VRMHumanBoneName)
    if (no) {
      const qDelta = new THREE.Quaternion(x, y, z, w)
      if (repouso && repouso.has(nome)) {
        no.quaternion.copy(repouso.get(nome)!.clone().multiply(qDelta))
      } else {
        no.quaternion.copy(qDelta)
      }
    }
  }

  // 2. Aplica posição das ancas se presente
  if (manifestacao.posicaoHips) {
    const hips = vrm.humanoid.getNormalizedBoneNode("hips")
    if (hips) {
      hips.position.set(
        manifestacao.posicaoHips[0],
        manifestacao.posicaoHips[1],
        manifestacao.posicaoHips[2]
      )
    }
  }

  // 3. Aplica os Morphs Faciais. Os nomes são primitivas VRoid (`Fcl_*`), não
  //    presets do expressionManager — quem conhece o índice das malhas é o
  //    chamador, por isso o escritor de morphs é injetado.
  if (aplicarMorph) {
    for (const [morph, peso] of Object.entries(manifestacao.morphs)) {
      aplicarMorph(morph, peso)
    }
  }
}
