// ───────────────────────────────────────────────────────────────────────────
//  CLASSIFICADOR DE EXPRESSÃO FACIAL DA RAVEN (Córtex Visual)
//
//  Função pura e determinística que traduz os 52 blendshapes ARKit
//  extraídos pelo MediaPipe e a pose da cabeça em sinais emocionais:
//  sorriso, foco, fadiga, surpresa e neutro.
// ───────────────────────────────────────────────────────────────────────────

export type ExpressaoUsuario = "neutro" | "focado" | "sorrindo" | "cansado" | "surpreso"

export type SinaisVisao = {
  sorriso: number
  foco: number
  fadiga: number
  surpresa?: number
}

/**
 * Classifica de forma determinística e honesta os sinais faciais do utilizador
 * a partir dos 52 blendshapes ARKit extraídos pelo MediaPipe FaceLandmarker.
 */
export function classificarExpressaoFacial(
  blendshapes: Record<string, number> | undefined,
  gazeX: number,
  gazeY: number,
  headPitch: number,
): { expressao: ExpressaoUsuario; atencao: boolean; sinais: SinaisVisao } {
  const atencao = Math.abs(gazeX) < 0.35 && Math.abs(gazeY) < 0.35
  if (!blendshapes) {
    return {
      expressao: atencao ? "focado" : "neutro",
      atencao,
      sinais: { sorriso: 0, foco: atencao ? 0.5 : 0, fadiga: 0, surpresa: 0 },
    }
  }

  const smileL = blendshapes.mouthSmileLeft ?? 0
  const smileR = blendshapes.mouthSmileRight ?? 0
  const cheekL = blendshapes.cheekSquintLeft ?? 0
  const cheekR = blendshapes.cheekSquintRight ?? 0
  const sorriso = Math.min(1, (smileL + smileR) * 0.5 + (cheekL + cheekR) * 0.15)

  const browDownL = blendshapes.browDownLeft ?? 0
  const browDownR = blendshapes.browDownRight ?? 0
  const squintL = blendshapes.eyeSquintLeft ?? 0
  const squintR = blendshapes.eyeSquintRight ?? 0
  const foco = Math.min(
    1,
    (browDownL + browDownR) * 0.35 + (squintL + squintR) * 0.25 + (atencao ? 0.25 : 0),
  )

  const blinkL = blendshapes.eyeBlinkLeft ?? 0
  const blinkR = blendshapes.eyeBlinkRight ?? 0
  const blinkMedia = (blinkL + blinkR) * 0.5
  const jawOpen = blendshapes.jawOpen ?? 0
  const quedaCabeca = headPitch < -0.12 ? Math.min(0.4, Math.abs(headPitch)) : 0
  const olhoSemiFechado = blinkMedia > 0.32 && blinkMedia < 0.82 ? blinkMedia * 0.75 : 0
  const fadiga = Math.min(1, olhoSemiFechado + quedaCabeca)

  const browUp = blendshapes.browInnerUp ?? 0
  const eyeWide = ((blendshapes.eyeWideLeft ?? 0) + (blendshapes.eyeWideRight ?? 0)) * 0.5
  const surpresa = Math.min(1, browUp * 0.45 + eyeWide * 0.35 + jawOpen * 0.3)

  const sinais: SinaisVisao = {
    sorriso: Math.round(sorriso * 100) / 100,
    foco: Math.round(foco * 100) / 100,
    fadiga: Math.round(fadiga * 100) / 100,
    surpresa: Math.round(surpresa * 100) / 100,
  }

  let expressao: ExpressaoUsuario = "neutro"
  if (sorriso >= 0.24) {
    expressao = "sorrindo"
  } else if (surpresa >= 0.42) {
    expressao = "surpreso"
  } else if (fadiga >= 0.45) {
    expressao = "cansado"
  } else if (foco >= 0.34 || atencao) {
    expressao = "focado"
  }

  return { expressao, atencao, sinais }
}
