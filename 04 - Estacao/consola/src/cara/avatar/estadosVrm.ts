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
    Fcl_MTH_Up: 0.25,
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
    Fcl_MTH_Up: 0.25,
    Fcl_EYE_Joy: 0.20,
    Fcl_BRW_Joy: 0.20,
  },
  Intimo: {
    Fcl_MTH_Close: 0.25,
    Fcl_MTH_Up: 0.20,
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
    Fcl_MTH_Up: 0.20,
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
