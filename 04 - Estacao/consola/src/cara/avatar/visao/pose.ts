// ───────────────────────────────────────────────────────────────────────────
//  VISÃO — a pose de uma imagem ou vídeo (MediaPipe, 100% no browser)
//
//  Carregado a pedido (dynamic import): o pacote e o modelo (~5,5 MB + wasm)
//  só entram quando alguém pede para aprender uma pose ou ligar a webcam.
//
//  Saída: os 33 world landmarks (metros, origem nas ancas) + os normalizados.
// ───────────────────────────────────────────────────────────────────────────

export type Landmark = { x: number; y: number; z: number; visibility?: number }

export type PoseMediaPipe = {
  /** World landmarks (33), em metros. */
  mundo: Landmark[]
  /** Normalizados (0..1) na imagem. */
  imagem: Landmark[]
}

export type OrigemImagem = string | HTMLImageElement | ImageBitmap | HTMLCanvasElement | HTMLVideoElement

const MODELO = "/assets/visao/pose_landmarker_lite.task"
const WASM = "/assets/visao/wasm"

type Detetor = {
  detect: (img: unknown) => { landmarks?: Landmark[][]; worldLandmarks?: Landmark[][] }
}

let detetor: Detetor | null = null
let aCarregar: Promise<Detetor> | null = null

/** Cria (uma vez) o PoseLandmarker. */
async function obterDetetor(): Promise<Detetor> {
  if (detetor) return detetor
  if (aCarregar) return aCarregar
  aCarregar = (async () => {
    const visao = await import("@mediapipe/tasks-vision")
    const fileset = await visao.FilesetResolver.forVisionTasks(WASM)
    const criado = await visao.PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODELO, delegate: "GPU" },
      runningMode: "IMAGE",
      numPoses: 1,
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

/** Carrega a imagem uma vez (a pose e as mãos usam a mesma). */
export async function carregarImagem(
  origem: OrigemImagem,
): Promise<HTMLImageElement | ImageBitmap | HTMLCanvasElement | HTMLVideoElement> {
  if (typeof origem !== "string") return origem
  return new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => res(img)
    img.onerror = () => rej(new Error("imagem não carregou"))
    img.src = origem
  })
}

/** Deteta a pose numa imagem ou elemento de vídeo/canvas. */
export async function detetarPose(
  origem: OrigemImagem,
): Promise<PoseMediaPipe | null> {
  const d = await obterDetetor()
  const imagem = await carregarImagem(origem)
  const r = d.detect(imagem)
  const mundo = r.worldLandmarks?.[0]
  const normal = r.landmarks?.[0]
  if (!mundo || !normal) return null
  return { mundo, imagem: normal }
}
