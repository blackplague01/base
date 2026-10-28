// Mapa dos 24 estados canônicos da Raven para os morphs faciais do VRM.
//
// O modelo de teste (VRoid Studio) não declara custom expressions, mas expõe
// 57 morphs `Fcl_*` na malha Face. O driver registra, em runtime, uma expressão
// composta por estado — `Raven_<Estado>` — com binds nesses morphs.
//
// Regras:
// - Usar apenas morphs finos (BRW/EYE/MTH). Os compostos `Fcl_ALL_*` e os
//   visemas `Fcl_MTH_A/I/U/E/O` são reservados aos presets do VRM.
// - A tabela é uma tradução de intenção, não uma cópia dos pesos ARKit de
//   `estados.ts`; os nomes de origem não existem neste modelo.

export type PesosVrm = Record<string, number>

export const ESTADOS_VRM: Record<string, PesosVrm> = {
  Foco: {
    Fcl_EYE_Natural: 0.25,
  },
  BocaAberta: {
    Fcl_MTH_A: 0.65,
    Fcl_BRW_Joy: 0.15,
  },
  Conversa: {
    Fcl_MTH_Fun: 0.25,
    Fcl_BRW_Joy: 0.20,
    Fcl_EYE_Joy: 0.15,
  },
  Alegria: {
    Fcl_MTH_Joy: 0.55,
    Fcl_BRW_Joy: 0.35,
    Fcl_EYE_Joy: 0.25,
  },
  Divertida: {
    Fcl_MTH_Joy: 0.50,
    Fcl_BRW_Joy: 0.35,
    Fcl_EYE_Joy_L: 0.30,
    Fcl_EYE_Joy_R: 0.20,
    Fcl_EYE_Spread: 0.10,
  },
  Tristeza: {
    Fcl_MTH_Down: 0.45,
    Fcl_BRW_Sorrow: 0.40,
    Fcl_EYE_Sorrow: 0.30,
  },
  Dor: {
    Fcl_MTH_Down: 0.45,
    Fcl_BRW_Sorrow: 0.40,
    Fcl_EYE_Sorrow: 0.35,
    Fcl_EYE_Close_L: 0.15,
    Fcl_EYE_Close_R: 0.15,
  },
  Desejo: {
    Fcl_MTH_Close: 0.30,
    Fcl_MTH_Fun: 0.25,
    Fcl_EYE_Joy: 0.20,
    Fcl_BRW_Joy: 0.20,
  },
  Intimo: {
    Fcl_MTH_Close: 0.25,
    Fcl_MTH_Fun: 0.20,
    Fcl_EYE_Joy: 0.20,
    Fcl_BRW_Joy: 0.15,
  },
  Afeto: {
    Fcl_MTH_Joy: 0.45,
    Fcl_BRW_Joy: 0.30,
    Fcl_EYE_Joy: 0.20,
  },
  Surpresa: {
    Fcl_BRW_Surprised: 0.40,
    Fcl_EYE_Surprised: 0.35,
    Fcl_MTH_Large: 0.30,
    Fcl_EYE_Spread: 0.15,
  },
  Raiva: {
    Fcl_BRW_Angry: 0.45,
    Fcl_EYE_Angry: 0.35,
    Fcl_MTH_Angry: 0.35,
  },
  Medo: {
    Fcl_BRW_Surprised: 0.35,
    Fcl_EYE_Surprised: 0.30,
    Fcl_MTH_Sorrow: 0.25,
    Fcl_EYE_Spread: 0.15,
  },
  Duvida: {
    Fcl_BRW_Fun: 0.40,
    Fcl_MTH_Down: 0.30,
    Fcl_EYE_Natural: 0.20,
  },
  Curiosidade: {
    Fcl_BRW_Fun: 0.45,
    Fcl_EYE_Surprised: 0.30,
    Fcl_MTH_Fun: 0.20,
  },
  Sussurro: {
    Fcl_MTH_Close: 0.40,
    Fcl_MTH_Small: 0.20,
    Fcl_EYE_Joy: 0.20,
    Fcl_BRW_Joy: 0.20,
  },
  Contemplacao: {
    Fcl_BRW_Fun: 0.35,
    Fcl_EYE_Natural: 0.30,
    Fcl_MTH_Close: 0.15,
  },
  Vigilia: {
    Fcl_BRW_Angry: 0.35,
    Fcl_EYE_Surprised: 0.25,
    Fcl_EYE_Spread: 0.15,
  },
  Concordancia: {
    Fcl_MTH_Joy: 0.40,
    Fcl_BRW_Joy: 0.25,
  },
  Alivio: {
    Fcl_MTH_Joy: 0.45,
    Fcl_BRW_Joy: 0.30,
    Fcl_EYE_Joy: 0.25,
  },
  Frustracao: {
    Fcl_BRW_Angry: 0.50,
    Fcl_MTH_Angry: 0.35,
    Fcl_MTH_Down: 0.25,
    Fcl_EYE_Angry: 0.25,
  },
  Negacao: {
    Fcl_BRW_Angry: 0.35,
    Fcl_MTH_Close: 0.35,
    Fcl_MTH_Down: 0.25,
  },
  Coleta: {
    Fcl_MTH_Joy: 0.30,
    Fcl_EYE_Joy: 0.20,
    Fcl_BRW_Joy: 0.20,
  },
  Corvo: {
    Fcl_BRW_Surprised: 0.25,
    Fcl_EYE_Surprised: 0.25,
    Fcl_MTH_Small: 0.15,
  },
}

export const NOMES_ESTADO_VRM = Object.keys(ESTADOS_VRM)

// ───────────────────────────────────────────────────────────────────────────
//  A CARA SEGUE O VROID (2026-10-27) — decisão do Criador: fidelidade total.
//
//  O Expression Editor do VRoid exporta cada preset como UM bind ao composto
//  (`sad` → `Fcl_ALL_Sorrow` = 1.0): os sliders por grupo não sobrevivem ao
//  export VRM. Portanto a única forma de a Raven partilhar o rosto que o
//  Criador desenha é tocar os PRESETS — não os morphs finos.
//
//  Consequência aceite: os 24 estados emocionais passam a ser uma tradução
//  para os seis presets do VRM. `ESTADOS_VRM` fica como está para o Pose
//  Studio (ensaio fino) e para a síntese motora; a cara usa este mapa.
// ───────────────────────────────────────────────────────────────────────────

export type PresetVrm = "neutral" | "happy" | "sad" | "angry" | "surprised" | "relaxed"

/** Os seis presets emocionais do VRM 1.0 que o VRoid exporta. */
export const PRESETS_EMOCIONAIS: PresetVrm[] = [
  "neutral",
  "happy",
  "sad",
  "angry",
  "surprised",
  "relaxed",
]

/** O repouso é o NEUTRAL do VRoid — que NÃO é "todos os sliders a zero". */
export const PRESET_REPOUSO: PresetVrm = "neutral"

/**
 * Estado emocional → preset do VRM.
 *
 * Notas de tradução:
 * - `relaxed` é o "Smiling" do VRoid (Fcl_ALL_Fun): sorriso suave, boca
 *   fechada — por isso serve Conversa, Desejo, Intimo, Duvida, Contemplacao.
 * - `happy` é o "Happy" (Fcl_ALL_Joy): alegria aberta.
 * - BocaAberta não é emoção: a abertura pertence ao visema `aa`; o rosto fica
 *   em neutral.
 */
export const PRESET_DO_ESTADO: Record<string, PresetVrm> = {
  Foco: "neutral",
  BocaAberta: "neutral",
  Conversa: "relaxed",
  Alegria: "happy",
  Divertida: "happy",
  Tristeza: "sad",
  Dor: "sad",
  Desejo: "relaxed",
  Intimo: "relaxed",
  Afeto: "happy",
  Surpresa: "surprised",
  Raiva: "angry",
  Medo: "surprised",
  Duvida: "relaxed",
  Curiosidade: "surprised",
  Sussurro: "neutral",
  Contemplacao: "relaxed",
  Vigilia: "neutral",
  Concordancia: "happy",
  Alivio: "relaxed",
  Frustracao: "angry",
  Negacao: "angry",
  Coleta: "happy",
  Corvo: "surprised",
}

/** O preset do estado; um estado desconhecido cai no repouso, nunca no vazio. */
export function presetDoEstado(estado: string): PresetVrm {
  return PRESET_DO_ESTADO[estado] ?? PRESET_REPOUSO
}

/**
 * O rótulo de cada estado — ==a mesma língua no estúdio e na gaveta "ensaio"
 * da consola.== O id manda na cara; o rótulo é para os olhos. Antes o estúdio
 * dizia "Afeto Gótico" e a consola dizia "Desejo": o mesmo estado com dois
 * nomes, e parecia que faltavam itens.
 */
export const ROTULOS_ESTADO: Record<string, { rotulo: string; icone: string }> = {
  Foco: { rotulo: "Foco Arcano", icone: "👁" },
  BocaAberta: { rotulo: "Boca Aberta", icone: "😮" },
  Conversa: { rotulo: "Conversa", icone: "🗣" },
  Alegria: { rotulo: "Alegria", icone: "😊" },
  Divertida: { rotulo: "Divertida", icone: "😄" },
  Tristeza: { rotulo: "Melancolia", icone: "🥀" },
  Dor: { rotulo: "Dor", icone: "😖" },
  Desejo: { rotulo: "Afeto Gótico", icone: "🍷" },
  Intimo: { rotulo: "Íntimo", icone: "🖤" },
  Afeto: { rotulo: "Afeto", icone: "💜" },
  Surpresa: { rotulo: "Espanto", icone: "❗" },
  Raiva: { rotulo: "Cólera", icone: "⚡" },
  Medo: { rotulo: "Medo", icone: "😨" },
  Duvida: { rotulo: "Dúvida", icone: "❓" },
  Curiosidade: { rotulo: "Curiosidade", icone: "🔍" },
  Sussurro: { rotulo: "Sussurro", icone: "🌙" },
  Contemplacao: { rotulo: "Contemplação", icone: "🕯" },
  Vigilia: { rotulo: "Vigília", icone: "🛡" },
  Concordancia: { rotulo: "Concordância", icone: "✅" },
  Alivio: { rotulo: "Alívio", icone: "😌" },
  Frustracao: { rotulo: "Frustração", icone: "💢" },
  Negacao: { rotulo: "Negação", icone: "🚫" },
  Coleta: { rotulo: "Coleta", icone: "🗝" },
  Corvo: { rotulo: "Presságio", icone: "🪶" },
}

export function rotuloDoEstado(id: string): { rotulo: string; icone: string } {
  return ROTULOS_ESTADO[id] ?? { rotulo: id, icone: "•" }
}

/** Os seis presets que o VRoid exporta — a camada que se edita no VRoid. */
export const ROTULOS_PRESET: Record<string, { rotulo: string; icone: string }> = {
  neutral: { rotulo: "Neutro", icone: "◻" },
  relaxed: { rotulo: "Sorriso Suave", icone: "🙂" },
  happy: { rotulo: "Alegre", icone: "😊" },
  sad: { rotulo: "Triste", icone: "🥀" },
  angry: { rotulo: "Raivoso", icone: "⚡" },
  surprised: { rotulo: "Surpreso", icone: "❗" },
}

export function rotuloDoPreset(id: string): { rotulo: string; icone: string } {
  return ROTULOS_PRESET[id] ?? rotuloDoEstado(id)
}

/**
 * O composto que o VRoid exporta por preset. Serve o Pose Studio: escrever no
 * `expressionManager` é o único caminho que sobrevive ao `vrm.update()` (um
 * morph com bind de preset é reescrito a cada frame — era o "não faz nada").
 */
export const COMPOSTO_DO_PRESET: Record<PresetVrm, string> = {
  neutral: "Fcl_ALL_Neutral",
  happy: "Fcl_ALL_Joy",
  sad: "Fcl_ALL_Sorrow",
  angry: "Fcl_ALL_Angry",
  surprised: "Fcl_ALL_Surprised",
  relaxed: "Fcl_ALL_Fun",
}

/**
 * Morphs que têm bind de preset (visemas e piscar). Escrever diretamente nas
 * influências destes é inútil: o `expressionManager` repõe-nos. O estúdio tem
 * de os dirigir pelo preset.
 */
/** Visemas e piscar: presets procedurais que também precisam de ser limpos. */
export const PRESETS_PROCEDURAIS = [
  "aa",
  "ih",
  "ou",
  "ee",
  "oh",
  "blink",
  "blinkLeft",
  "blinkRight",
] as const

export const MORPH_PARA_PRESET: Record<string, string> = {
  Fcl_MTH_A: "aa",
  Fcl_MTH_I: "ih",
  Fcl_MTH_U: "ou",
  Fcl_MTH_E: "ee",
  Fcl_MTH_O: "oh",
  Fcl_EYE_Close: "blink",
  Fcl_EYE_Close_L: "blinkLeft",
  Fcl_EYE_Close_R: "blinkRight",
}

/**
 * Os sliders FACS do ensaio falam ARKit (`jawOpen`), mas o VRoid só tem os
 * morphs `Fcl_*`. Esta tabela traduz os dois mundos — sem ela, os sliders não
 * fazem nada no VRM (era o que acontecia).
 */
export const FACS_PARA_VROID: Record<string, string> = {
  jawOpen: "Fcl_MTH_A",
  mouthSmileLeft: "Fcl_MTH_Joy",
  mouthSmileRight: "Fcl_MTH_Joy",
  mouthFrownLeft: "Fcl_MTH_Down",
  mouthFrownRight: "Fcl_MTH_Down",
  mouthClose: "Fcl_MTH_Close",
  browInnerUp: "Fcl_BRW_Sorrow",
  eyeSquintLeft: "Fcl_EYE_Fun",
}

/**
 * O CROSSFADE DA EXPRESSÃO — assimétrico de propósito (2026-10-27).
 *
 * A emoção entra depressa (o rosto responde) e sai devagar (o corpo não desliga
 * o que sentiu como um interruptor). Era simétrico — 0.18 s para os dois lados —
 * e o fim de um gesto curto parecia um corte. ==A descida também é gesto.==
 *
 * `dt` em segundos; devolve o novo peso, sempre em [0, 1].
 */
export const TAU_ENTRADA = 0.12
export const TAU_SAIDA = 0.38

export function passoCrossfade(atual: number, alvo: number, dt: number): number {
  const a = Number.isFinite(atual) ? Math.min(1, Math.max(0, atual)) : 0
  const b = Number.isFinite(alvo) ? Math.min(1, Math.max(0, alvo)) : 0
  const passo = Number.isFinite(dt) ? Math.min(0.1, Math.max(0.001, dt)) : 0.016
  if (Math.abs(b - a) < 0.001) return b
  const entrando = Math.abs(b) > Math.abs(a)
  const tau = entrando ? TAU_ENTRADA : TAU_SAIDA
  const k = 1 - Math.exp(-passo / tau)
  return Math.min(1, Math.max(0, a + (b - a) * k))
}