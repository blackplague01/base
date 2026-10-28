// ───────────────────────────────────────────────────────────────────────────
//  CLASSIFICADOR DE GESTOS MANUAIS (Degrau II - Linguagem Corporal)
//
//  Função pura e determinística que analisa os 21 marcos MediaPipe da mão
//  e classifica gestos com significado operacional:
//  - "pare" / "palma_erguida": palma aberta erguida (aciona corte vocal / barge-in)
//  - "positivo" / "polegar_cima": polegar erguido, outros dedos fechados
//  - "vitoria" / "paz": indicador e médio abertos, anelar e mindinho fechados
//  - "aponto": indicador esticado apontando, outros dedos recolhidos
//  - "pensativo": mão encostada no queixo/rosto
// ───────────────────────────────────────────────────────────────────────────

export type TipoGesto =
  | "nenhum"
  | "palma_erguida"
  | "positivo"
  | "vitoria"
  | "aponto"
  | "pensativo"

export type PontoLandmark = {
  x: number
  y: number
  z?: number
  visibility?: number
}

export type ResultadoGesto = {
  gesto: TipoGesto
  confianca: number
  maoAberta: boolean
  dedosEstendidos: {
    polegar: boolean
    indicador: boolean
    medio: boolean
    anelar: boolean
    mindinho: boolean
  }
}

/**
 * Distância euclidiana 2D entre dois pontos normalizados.
 */
function dist2D(a: PontoLandmark, b: PontoLandmark): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * Classifica a postura dos dedos e o gesto comunicativo a partir dos 21 marcos.
 */
export function classificarGestoMao(
  pontos: PontoLandmark[] | null | undefined,
  centroRosto?: { x: number; y: number },
): ResultadoGesto {
  if (!pontos || pontos.length < 21) {
    return {
      gesto: "nenhum",
      confianca: 0,
      maoAberta: false,
      dedosEstendidos: {
        polegar: false,
        indicador: false,
        medio: false,
        anelar: false,
        mindinho: false,
      },
    }
  }

  const pulso = pontos[0]

  // Um dedo está estendido se a ponta (TIP) estiver mais distante do pulso
  // do que a junta proximal (MCP / PIP), com margem de segurança.
  // Índices MediaPipe:
  // Polegar: 1..4 (Tip: 4, IP: 3, MCP: 2)
  // Indicador: 5..8 (Tip: 8, PIP: 6, MCP: 5)
  // Médio: 9..12 (Tip: 12, PIP: 10, MCP: 9)
  // Anelar: 13..16 (Tip: 16, PIP: 14, MCP: 13)
  // Mindinho: 17..20 (Tip: 20, PIP: 18, MCP: 17)

  const escalaPalma = Math.max(0.05, dist2D(pontos[0], pontos[9])) // Distância pulso -> base do dedo médio

  const indicadorEstendido = dist2D(pulso, pontos[8]) > dist2D(pulso, pontos[6]) * 1.15
  const medioEstendido = dist2D(pulso, pontos[12]) > dist2D(pulso, pontos[10]) * 1.15
  const anelarEstendido = dist2D(pulso, pontos[16]) > dist2D(pulso, pontos[14]) * 1.15
  const mindinhoEstendido = dist2D(pulso, pontos[20]) > dist2D(pulso, pontos[18]) * 1.15

  // Polegar estendido: ponta do polegar afastada da base do mindinho e do indicador
  const polegarAfaste = dist2D(pontos[4], pontos[17]) > escalaPalma * 0.95
  const polegarParaCima = pontos[4].y < pontos[3].y && pontos[3].y < pontos[2].y

  const dedosEstendidos = {
    polegar: polegarAfaste || polegarParaCima,
    indicador: indicadorEstendido,
    medio: medioEstendido,
    anelar: anelarEstendido,
    mindinho: mindinhoEstendido,
  }

  const totalDedosAbertos =
    (indicadorEstendido ? 1 : 0) +
    (medioEstendido ? 1 : 0) +
    (anelarEstendido ? 1 : 0) +
    (mindinhoEstendido ? 1 : 0)

  const maoAberta = totalDedosAbertos >= 3

  // 1. Mão no Rosto / Queixo / Pensativo
  if (centroRosto) {
    const indicesMao = [0, 4, 8, 9, 12]
    let distFaceMin = 999
    for (const idx of indicesMao) {
      const d = dist2D(pontos[idx], centroRosto)
      if (d < distFaceMin) distFaceMin = d
    }
    if (distFaceMin < 0.22 && totalDedosAbertos <= 3) {
      return {
        gesto: "pensativo",
        confianca: Math.min(1, Math.max(0.5, 1 - distFaceMin / 0.22)),
        maoAberta: false,
        dedosEstendidos,
      }
    }
  }

  // 2. Palma Aberta / Pare (todos os 4 dedos estendidos e pontas acima do pulso)
  const dedosAcimaPulso =
    pontos[8].y < pulso.y &&
    pontos[12].y < pulso.y &&
    pontos[16].y < pulso.y &&
    pontos[20].y < pulso.y

  if (totalDedosAbertos === 4 && dedosAcimaPulso) {
    return {
      gesto: "palma_erguida",
      confianca: 0.95,
      maoAberta: true,
      dedosEstendidos,
    }
  }

  // 3. Polegar para Cima (Thumbs Up)
  if (
    polegarParaCima &&
    !indicadorEstendido &&
    !medioEstendido &&
    !anelarEstendido &&
    !mindinhoEstendido &&
    pontos[4].y < pulso.y
  ) {
    return {
      gesto: "positivo",
      confianca: 0.92,
      maoAberta: false,
      dedosEstendidos,
    }
  }

  // 4. Paz / Vitória (Indicador + Médio abertos, Anelar e Mindinho fechados)
  if (
    indicadorEstendido &&
    medioEstendido &&
    !anelarEstendido &&
    !mindinhoEstendido &&
    pontos[8].y < pulso.y &&
    pontos[12].y < pulso.y
  ) {
    return {
      gesto: "vitoria",
      confianca: 0.9,
      maoAberta: false,
      dedosEstendidos,
    }
  }

  // 5. Aponto (Indicador estendido apontando)
  if (
    indicadorEstendido &&
    !medioEstendido &&
    !anelarEstendido &&
    !mindinhoEstendido
  ) {
    return {
      gesto: "aponto",
      confianca: 0.85,
      maoAberta: false,
      dedosEstendidos,
    }
  }

  return {
    gesto: "nenhum",
    confianca: 0,
    maoAberta,
    dedosEstendidos,
  }
}
