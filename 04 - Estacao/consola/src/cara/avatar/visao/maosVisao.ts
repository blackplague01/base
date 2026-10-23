// ─────────────────────────────────────────────────────────────────────────────
//  VISÃO — as mãos de uma imagem (MediaPipe HandLandmarker, 100% no browser)
//
//  A pose do corpo dá as direções dos braços, mas os punhos chegavam ao modelo
//  com o preset "relaxed": a foto tinha os dedos abertos e o modelo fechava-os.
//  Este módulo lê os 21 landmarks de cada mão (imagem + mundo, em metros).
//
//  Carregado a pedido, como a pose: o modelo (~7,8 MB) só entra quando alguém
//  pede para aprender uma pose.
// ─────────────────────────────────────────────────────────────────────────────

import type { Landmark } from "./pose"
import { carregarImagem } from "./pose"

const MODELO = "/assets/visao/hand_landmarker.task"
const WASM = "/assets/visao/wasm"

export type MaoLida = {
  /** 21 landmarks normalizados (0..1) na imagem. */
  imagem: Landmark[]
  /** 21 landmarks de mundo (metros, na mão). */
  mundo: Landmark[]
}

type Detetor = {
  detect: (img: unknown) => { landmarks?: Landmark[][]; worldLandmarks?: Landmark[][] }
}

let detetor: Detetor | null = null
let aCarregar: Promise<Detetor> | null = null

async function obterDetetor(): Promise<Detetor> {
  if (detetor) return detetor
  if (aCarregar) return aCarregar
  aCarregar = (async () => {
    const visao = await import("@mediapipe/tasks-vision")
    const fileset = await visao.FilesetResolver.forVisionTasks(WASM)
    const criado = await visao.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODELO, delegate: "GPU" },
      runningMode: "IMAGE",
      numHands: 2,
    })
    detetor = criado as unknown as Detetor
    return detetor
  })()
  try {
    return await aCarregar
  } finally {
    aCarregar = null
  }
}

/**
 * Deteta as mãos (0 a 2). Devolve o que existir; `[]` se não houver mãos.
 * Nunca rebenta por não haver mão na imagem.
 */
export async function detetarMaos(
  origem: string | HTMLImageElement | ImageBitmap,
): Promise<MaoLida[]> {
  const d = await obterDetetor()
  const imagem = await carregarImagem(origem)
  const r = d.detect(imagem)
  const normais = r.landmarks ?? []
  const mundos = r.worldLandmarks ?? []
  const saida: MaoLida[] = []
  for (let i = 0; i < normais.length; i++) {
    if (!normais[i] || !mundos[i]) continue
    saida.push({ imagem: normais[i], mundo: mundos[i] })
  }
  return saida
}
