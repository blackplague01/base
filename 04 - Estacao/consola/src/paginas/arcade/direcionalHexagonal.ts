// ───────────────────────────────────────────────────────────────────────────
//  DIRECIONAL HEXAGONAL / OCTOGONAL (8 DIREÇÕES COM RASTREAMENTO CONTÍNUO)
//  Matemática pura de conversão polar -> setores cardinais e diagonais.
//  Permite movimento suave, rolagens de polegar (thumb rolls) e meias-luas.
// ───────────────────────────────────────────────────────────────────────────

export type DirecaoCardeal = "up" | "down" | "left" | "right"

export interface SetorHexagonal {
  id: string
  nome: string
  glifo: string
  direcoes: DirecaoCardeal[]
  anguloCentralDeg: number
}

export const SETORES_8_DIRECOES: SetorHexagonal[] = [
  { id: "right", nome: "Direita", glifo: "▶", direcoes: ["right"], anguloCentralDeg: 0 },
  { id: "down-right", nome: "Baixo-Direita", glifo: "◢", direcoes: ["down", "right"], anguloCentralDeg: 45 },
  { id: "down", nome: "Baixo", glifo: "▼", direcoes: ["down"], anguloCentralDeg: 90 },
  { id: "down-left", nome: "Baixo-Esquerda", glifo: "◣", direcoes: ["down", "left"], anguloCentralDeg: 135 },
  { id: "left", nome: "Esquerda", glifo: "◀", direcoes: ["left"], anguloCentralDeg: 180 },
  { id: "up-left", nome: "Cima-Esquerda", glifo: "◤", direcoes: ["up", "left"], anguloCentralDeg: 225 },
  { id: "up", nome: "Cima", glifo: "▲", direcoes: ["up"], anguloCentralDeg: 270 },
  { id: "up-right", nome: "Cima-Direita", glifo: "◥", direcoes: ["up", "right"], anguloCentralDeg: 315 },
]

export const RAIO_MORTO_PADRAO_PX = 14

export type SensibilidadeDpad = "alta" | "normal" | "suave"

export function obterRaioMortoPorSensibilidade(sensibilidade: SensibilidadeDpad = "normal"): number {
  if (sensibilidade === "alta") return 9
  if (sensibilidade === "suave") return 22
  return 14
}

/**
 * Converte um deslocamento vetorial (dx, dy) em relação ao centro do direcional
 * num conjunto de direções cardinais ativas (1 para cardinais, 2 para diagonais).
 */
export function calcularDirecoesHexagonais(
  dx: number,
  dy: number,
  raioMorto: number = RAIO_MORTO_PADRAO_PX,
): { direcoes: DirecaoCardeal[]; setorId: string | null; dist: number; anguloDeg: number } {
  const dist = Math.hypot(dx, dy)
  if (dist < raioMorto) {
    return { direcoes: [], setorId: null, dist, anguloDeg: 0 }
  }

  // Ângulo em graus normalizado para [0, 360)
  const rad = Math.atan2(dy, dx)
  const deg = (rad * (180 / Math.PI) + 360) % 360

  if (deg >= 337.5 || deg < 22.5) {
    return { direcoes: ["right"], setorId: "right", dist, anguloDeg: deg }
  }
  if (deg >= 22.5 && deg < 67.5) {
    return { direcoes: ["down", "right"], setorId: "down-right", dist, anguloDeg: deg }
  }
  if (deg >= 67.5 && deg < 112.5) {
    return { direcoes: ["down"], setorId: "down", dist, anguloDeg: deg }
  }
  if (deg >= 112.5 && deg < 157.5) {
    return { direcoes: ["down", "left"], setorId: "down-left", dist, anguloDeg: deg }
  }
  if (deg >= 157.5 && deg < 202.5) {
    return { direcoes: ["left"], setorId: "left", dist, anguloDeg: deg }
  }
  if (deg >= 202.5 && deg < 247.5) {
    return { direcoes: ["up", "left"], setorId: "up-left", dist, anguloDeg: deg }
  }
  if (deg >= 247.5 && deg < 292.5) {
    return { direcoes: ["up"], setorId: "up", dist, anguloDeg: deg }
  }
  // 292.5 <= deg < 337.5
  return { direcoes: ["up", "right"], setorId: "up-right", dist, anguloDeg: deg }
}

/**
 * Calcula a diferença entre dois conjuntos de direções ativas para disparar
 * com precisão cirúrgica os eventos de 'premir' e 'largar'.
 */
export function calcularDiferencaDirecoes(
  atuais: DirecaoCardeal[],
  novas: DirecaoCardeal[],
): { entrar: DirecaoCardeal[]; sair: DirecaoCardeal[] } {
  const entrar = novas.filter((d) => !atuais.includes(d))
  const sair = atuais.filter((d) => !novas.includes(d))
  return { entrar, sair }
}
