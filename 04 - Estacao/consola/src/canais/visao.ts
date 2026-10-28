// ───────────────────────────────────────────────────────────────────────────
//  SUBSISTEMA DE VISÃO COMPUTACIONAL DA RAVEN (Córtex Visual Unificado)
//
//  - Captura vídeo localmente da webcam do utilizador
//  - Camada 1: MediaPipe FaceLandmarker 100% local (/assets/visao/wasm + face_landmarker.task)
//  - Camada 2: Processador Óptico Nativo (fallback caso WebGL/WASM indisponível)
//  - Extrai 52 blendshapes ARKit -> classifica expressão (sorrindo, focado, cansado, surpreso, neutro)
//  - Pulsa para o Hub (/api/visao/pulso) -> reconhece identidade via SFace (Marcus) e alimenta a Mente
// ───────────────────────────────────────────────────────────────────────────

import { Metricas } from "./metricas"
import { enviarPulsoVisao, type SinaisVisao } from "./hub"
import { documentoVisivel } from "../lib/visibilidade"
import { AudioRaven } from "./audio"
import { classificarGestoMao, type TipoGesto, type PontoLandmark } from "./gestos"
import {
  classificarExpressaoFacial,
  type ExpressaoUsuario,
} from "./expressao"

export { classificarExpressaoFacial, type ExpressaoUsuario, classificarGestoMao, type TipoGesto }

const MODELO_FACE = "/assets/visao/face_landmarker.task"
const MODELO_HAND = "/assets/visao/hand_landmarker.task"
const WASM_PATH = "/assets/visao/wasm"
export const CHAVE_VISAO_AUTO = "consola_visao_ativa"
export const CHAVE_VISAO_INVERTER_X = "consola_visao_inverter_x"

export type DadosVisao = {
  detectado: boolean
  gazeX: number
  gazeY: number
  headYaw: number
  headPitch: number
  headRoll: number
  blendshapes?: Record<string, number>
  expressao?: ExpressaoUsuario
  gesto?: TipoGesto
  maoLandmarks?: PontoLandmark[] | null
  inverterX?: boolean
  atencao?: boolean
  sinais?: SinaisVisao
  conhecido?: boolean
  nome?: string
  score?: number | null
}

class VisaoSubsystem {
  public ativo = false
  public carregando = false
  public modoIA = false
  public inverterX = true

  private video: HTMLVideoElement | null = null
  private stream: MediaStream | null = null
  private faceLandmarker: any = null
  private handLandmarker: any = null
  private animId: number | null = null

  public gazeX = 0
  public gazeY = 0
  public headYaw = 0
  public headPitch = 0
  public headRoll = 0
  public gestoAtual: TipoGesto = "nenhum"

  private ultimoRostoDetectado = 0
  private ultimoRastreioMaoMs = 0
  private pontosMaoAtuais: PontoLandmark[] | null = null
  private tempoUltimoQuadro = performance.now()

  private amostraCanvas: HTMLCanvasElement | null = null
  private amostraCtx: CanvasRenderingContext2D | null = null
  private capturaCanvas: HTMLCanvasElement | null = null
  private capturaCtx: CanvasRenderingContext2D | null = null

  // Estado biométrico sincronizado com o Hub
  private estavaPresente = false
  private ultimoPulsoMs = 0
  private ultimaFotoMs = 0
  private ultimaExpressaoPulso: ExpressaoUsuario = "neutro"
  private pulsoEmVoo = false
  public conhecido = false
  public nomeIdentificado = ""
  public scoreIdentificado: number | null = null
  public expressaoAtual: ExpressaoUsuario = "neutro"
  public atencaoAtual = false
  public sinaisAtuais: SinaisVisao = { sorriso: 0, foco: 0, fadiga: 0, surpresa: 0 }

  public onDados?: (dados: DadosVisao | null) => void
  public onPreviewCanvas?: (canvas: HTMLCanvasElement) => void
  public previewCanvas: HTMLCanvasElement | null = null
  private previewCtx: CanvasRenderingContext2D | null = null

  constructor() {
    if (typeof window !== "undefined") {
      try {
        const salvoInverter = localStorage.getItem(CHAVE_VISAO_INVERTER_X)
        this.inverterX = salvoInverter !== null ? salvoInverter === "1" : true
      } catch {
        this.inverterX = true
      }

      this.amostraCanvas = document.createElement("canvas")
      this.amostraCanvas.width = 64
      this.amostraCanvas.height = 48
      this.amostraCtx = this.amostraCanvas.getContext("2d", { willReadFrequently: true })

      this.capturaCanvas = document.createElement("canvas")
      this.capturaCanvas.width = 320
      this.capturaCanvas.height = 240
      this.capturaCtx = this.capturaCanvas.getContext("2d")
    }
  }

  public alternarInversaoX(): boolean {
    this.inverterX = !this.inverterX
    try {
      localStorage.setItem(CHAVE_VISAO_INVERTER_X, this.inverterX ? "1" : "0")
    } catch {
      /* silêncio */
    }
    return this.inverterX
  }

  public setPreviewElement(canvas: HTMLCanvasElement | null) {
    this.previewCanvas = canvas
    this.previewCtx = canvas ? canvas.getContext("2d") : null
  }

  public async alternar(forcar?: boolean): Promise<boolean> {
    if (this.carregando) return this.ativo
    const novo = forcar !== undefined ? !!forcar : !this.ativo
    if (novo) {
      await this.iniciar()
    } else {
      this.parar()
    }
    try {
      localStorage.setItem(CHAVE_VISAO_AUTO, this.ativo ? "1" : "0")
    } catch {
      /* silêncio */
    }
    return this.ativo
  }

  public async iniciar(): Promise<boolean> {
    if (this.ativo) return true
    this.carregando = true
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Contexto sem suporte a getUserMedia.")
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      })

      if (!this.video) {
        this.video = document.createElement("video")
        this.video.setAttribute("playsinline", "")
        this.video.setAttribute("autoplay", "")
        this.video.muted = true
        this.video.style.display = "none"
        document.body.appendChild(this.video)
      }
      this.video.srcObject = this.stream
      await this.video.play()

      this.ativo = true

      // Carrega o MediaPipe 100% local (WASM + face_landmarker.task em /assets/visao/)
      const carregouIA = await this.carregarMediaPipeLocal(6000)
      this.modoIA = carregouIA
      this.carregando = false

      this.rastrearQuadro()
      return true
    } catch (err) {
      console.warn("[VISAO RAVEN] Falha ao iniciar webcam:", err)
      this.parar()
      this.carregando = false
      return false
    }
  }

  private async carregarMediaPipeLocal(timeoutMs: number): Promise<boolean> {
    if (this.faceLandmarker) return true
    try {
      const promessaIA = (async () => {
        const vision = await import("@mediapipe/tasks-vision")
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH)
        try {
          return await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: MODELO_FACE,
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
          })
        } catch {
          return await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: MODELO_FACE,
              delegate: "CPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
          })
        }
      })()

      const timeoutPromessa = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Timeout MediaPipe Local")), timeoutMs),
      )

      this.faceLandmarker = await Promise.race([promessaIA, timeoutPromessa])

      // Carrega o HandLandmarker local para gestos (Degrau II)
      try {
        const vision = await import("@mediapipe/tasks-vision")
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH)
        this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODELO_HAND, delegate: "GPU" },
          runningMode: "VIDEO",
          numHands: 1,
        })
      } catch {
        try {
          const vision = await import("@mediapipe/tasks-vision")
          const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH)
          this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODELO_HAND, delegate: "CPU" },
            runningMode: "VIDEO",
            numHands: 1,
          })
        } catch {
          this.handLandmarker = null
        }
      }

      return true
    } catch (err) {
      console.warn("[VISAO RAVEN] MediaPipe local falhou, usando óptica nativa:", err)
      this.faceLandmarker = null
      return false
    }
  }

  public parar(): void {
    const estavaAtivo = this.ativo
    this.ativo = false
    this.carregando = false
    this.modoIA = false
    this.estavaPresente = false
    this.conhecido = false
    this.nomeIdentificado = ""
    this.scoreIdentificado = null
    this.pontosMaoAtuais = null
    this.gestoAtual = "nenhum"
    if (this.animId) {
      cancelAnimationFrame(this.animId)
      this.animId = null
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop())
      this.stream = null
    }
    if (this.video) {
      this.video.srcObject = null
    }
    if (this.onDados) {
      this.onDados(null)
    }
    if (estavaAtivo) {
      void enviarPulsoVisao({ ativo: false, presente: false })
    }
  }

  /** Um quadro para a memória episódica (só quando a câmara está viva). */
  public capturarMomento(): string | undefined {
    if (!this.ativo) return undefined
    return this.capturarFrameJpeg()
  }

  private capturarFrameJpeg(): string | undefined {
    if (!this.capturaCtx || !this.capturaCanvas || !this.video) return undefined
    try {
      this.capturaCtx.drawImage(
        this.video,
        0,
        0,
        this.capturaCanvas.width,
        this.capturaCanvas.height,
      )
      return this.capturaCanvas.toDataURL("image/jpeg", 0.78)
    } catch {
      return undefined
    }
  }

  private sincronizarComHub(presente: boolean): void {
    if (this.pulsoEmVoo) return
    const agora = performance.now()

    if (!presente) {
      if (!this.estavaPresente) return
      this.estavaPresente = false
      this.conhecido = false
      this.nomeIdentificado = ""
      this.scoreIdentificado = null
      this.ultimoPulsoMs = agora
      this.pulsoEmVoo = true
      void enviarPulsoVisao({
        ativo: this.ativo,
        presente: false,
        expressao: "neutro",
        atencao: false,
      }).finally(() => {
        this.pulsoEmVoo = false
      })
      return
    }

    const entrouAgora = !this.estavaPresente
    const expirouTempo = agora - this.ultimoPulsoMs >= 15000
    const mudouExpressao =
      agora - this.ultimoPulsoMs >= 4000 && this.expressaoAtual !== this.ultimaExpressaoPulso
    const precisaFoto =
      entrouAgora || !this.conhecido || agora - this.ultimaFotoMs >= 30000

    if (!entrouAgora && !expirouTempo && !mudouExpressao) return

    this.estavaPresente = true
    this.ultimoPulsoMs = agora
    this.ultimaExpressaoPulso = this.expressaoAtual

    let imagem: string | undefined
    if (precisaFoto) {
      imagem = this.capturarFrameJpeg()
      if (imagem) this.ultimaFotoMs = agora
    }

    this.pulsoEmVoo = true
    void enviarPulsoVisao({
      ativo: this.ativo,
      presente: true,
      expressao: this.expressaoAtual,
      atencao: this.atencaoAtual,
      gesto: this.gestoAtual !== "nenhum" ? this.gestoAtual : undefined,
      sinais: this.sinaisAtuais,
      olhar: {
        x: Math.round(this.gazeX * 100) / 100,
        y: Math.round(this.gazeY * 100) / 100,
        yaw: Math.round(this.headYaw * 100) / 100,
        pitch: Math.round(this.headPitch * 100) / 100,
        roll: Math.round(this.headRoll * 100) / 100,
      },
      imagem,
    })
      .then((res) => {
        if (res && typeof res === "object") {
          if (typeof res.conhecido === "boolean") this.conhecido = res.conhecido
          if (typeof res.nome === "string") this.nomeIdentificado = res.nome
          if (res.score !== undefined) this.scoreIdentificado = res.score
        }
      })
      .finally(() => {
        this.pulsoEmVoo = false
      })
  }

  private rastrearQuadro(): void {
    if (!this.ativo || !this.video) return
    if (!documentoVisivel()) {
      this.animId = requestAnimationFrame(() => this.rastrearQuadro())
      return
    }

    const agora = performance.now()
    if (this.video.readyState >= 2) {
      const t0 = performance.now()
      if (this.modoIA && this.faceLandmarker) {
        this.processarComMediaPipe(agora)
      } else {
        this.processarOpticoNativo()
      }
      Metricas.registrar("Visão", performance.now() - t0, this.modoIA ? "IA" : "Óptica")
    }

    this.animId = requestAnimationFrame(() => this.rastrearQuadro())
  }

  private processarComMediaPipe(timestamp: number): void {
    try {
      const resultados = this.faceLandmarker.detectForVideo(this.video, timestamp)
      if (resultados && resultados.faceLandmarks && resultados.faceLandmarks.length > 0) {
        this.ultimoRostoDetectado = performance.now()
        const pontos = resultados.faceLandmarks[0]
        const nariz = pontos[1]
        const olhoEsq = pontos[33]
        const olhoDir = pontos[263]

        const centroOlhosX = (olhoDir.x + olhoEsq.x) / 2
        const deltaX = centroOlhosX - 0.5
        const deltaY = nariz.y - 0.5
        const inclinacaoZ = olhoDir.y - olhoEsq.y

        // Rotação real da cabeça: o nariz desvia em relação ao centro dos olhos
        const distanciaOlhos = Math.max(0.04, Math.abs(olhoDir.x - olhoEsq.x))
        const yawRelativo = (nariz.x - centroOlhosX) / (distanciaOlhos * 0.7)

        const fatorX = this.inverterX ? 1.0 : -1.0

        // Combinação orgânica: rotação da cabeça + posição lateral no enquadramento
        const rawYaw = (yawRelativo * 0.55 + deltaX * 1.1) * fatorX
        const rawPitch = -deltaY * 1.4
        const rawRoll = inclinacaoZ * 1.2 * fatorX

        const dt = Math.max(0.016, (performance.now() - this.tempoUltimoQuadro) / 1000)
        this.tempoUltimoQuadro = performance.now()
        const k = 1 - Math.exp(-dt / 0.15)

        this.headYaw += (rawYaw - this.headYaw) * k
        this.headPitch += (rawPitch - this.headPitch) * k
        this.headRoll += (rawRoll - this.headRoll) * k

        let gx = this.headYaw * 0.85
        let gy = this.headPitch * 0.85

        if (pontos.length > 473) {
          const pupilaEsq = pontos[468]
          const pupilaDir = pontos[473]
          const irisOffsetX =
            ((pupilaEsq.x + pupilaDir.x) / 2 - (olhoEsq.x + olhoDir.x) / 2) * 8.0
          const irisOffsetY =
            ((pupilaEsq.y + pupilaDir.y) / 2 - (olhoEsq.y + olhoDir.y) / 2) * 8.0
          gx += irisOffsetX * fatorX
          gy += -irisOffsetY
        }

        this.gazeX += (gx - this.gazeX) * k
        this.gazeY += (gy - this.gazeY) * k

        const blendshapes: Record<string, number> = {}
        if (resultados.faceBlendshapes && resultados.faceBlendshapes.length > 0) {
          for (const b of resultados.faceBlendshapes[0].categories) {
            blendshapes[b.categoryName] = b.score
          }
        }

        const avaliacao = classificarExpressaoFacial(
          blendshapes,
          this.gazeX,
          this.gazeY,
          this.headPitch,
        )
        this.expressaoAtual = avaliacao.expressao
        this.atencaoAtual = avaliacao.atencao
        this.sinaisAtuais = avaliacao.sinais

        this.sincronizarComHub(true)

        // ==DEGRAU II: RASTREIO DE MÃOS E BARGE-IN GESTUAL==
        const agoraMs = performance.now()
        if (agoraMs - this.ultimoRastreioMaoMs >= 120 && this.handLandmarker) {
          this.ultimoRastreioMaoMs = agoraMs
          try {
            const resMao = this.handLandmarker.detectForVideo(this.video, timestamp)
            if (resMao && resMao.landmarks && resMao.landmarks.length > 0) {
              this.pontosMaoAtuais = resMao.landmarks[0]
              const queixo = pontos[152] || { x: centroOlhosX, y: nariz.y + 0.12 }
              const centroRosto = { x: (centroOlhosX + queixo.x) / 2, y: (nariz.y + queixo.y) / 2 }
              const avalGesto = classificarGestoMao(this.pontosMaoAtuais, centroRosto)
              this.gestoAtual = avalGesto.gesto

              // Palma erguida interrompe imediatamente a fala vocal da Raven
              if (this.gestoAtual === "palma_erguida" && performance.now() < AudioRaven.falandoAte) {
                AudioRaven.interromper()
              }
            } else {
              this.pontosMaoAtuais = null
              this.gestoAtual = "nenhum"
            }
          } catch {
            /* silêncio */
          }
        }

        const dados: DadosVisao = {
          detectado: true,
          gazeX: Math.max(-0.9, Math.min(0.9, this.gazeX)),
          gazeY: Math.max(-0.9, Math.min(0.9, this.gazeY)),
          headYaw: Math.max(-0.4, Math.min(0.4, this.headYaw)),
          headPitch: Math.max(-0.3, Math.min(0.3, this.headPitch)),
          headRoll: Math.max(-0.25, Math.min(0.25, this.headRoll)),
          blendshapes,
          expressao: this.expressaoAtual,
          gesto: this.gestoAtual,
          maoLandmarks: this.pontosMaoAtuais,
          inverterX: this.inverterX,
          atencao: this.atencaoAtual,
          sinais: this.sinaisAtuais,
          conhecido: this.conhecido,
          nome: this.nomeIdentificado,
          score: this.scoreIdentificado,
        }

        if (this.onDados) this.onDados(dados)
        this.desenharPreview(pontos)
      } else {
        this.tratarRostoAusente()
      }
    } catch {
      /* silêncio */
    }
  }

  private processarOpticoNativo(): void {
    if (!this.amostraCtx || !this.amostraCanvas || !this.video) return
    const w = this.amostraCanvas.width
    const h = this.amostraCanvas.height
    this.amostraCtx.drawImage(this.video, 0, 0, w, h)
    const frame = this.amostraCtx.getImageData(0, 0, w, h)
    const data = frame.data

    let somaX = 0
    let somaY = 0
    let pesoTotal = 0

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const idx = (y * w + x) * 4
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        const lum = 0.299 * r + 0.587 * g + 0.114 * b

        if (r > 60 && g > 40 && b > 20 && r > b) {
          const peso = lum + (r - b)
          somaX += x * peso
          somaY += y * peso
          pesoTotal += peso
        }
      }
    }

    if (pesoTotal > 500) {
      this.ultimoRostoDetectado = performance.now()
      const centroX = somaX / pesoTotal / w
      const centroY = somaY / pesoTotal / h

      const rawGazeX = (centroX - 0.5) * 2.2 * (this.inverterX ? 1.0 : -1.0)
      const rawGazeY = (0.5 - centroY) * 1.8

      const dt = Math.max(0.016, (performance.now() - this.tempoUltimoQuadro) / 1000)
      this.tempoUltimoQuadro = performance.now()
      const k = 1 - Math.exp(-dt / 0.2)

      this.gazeX += (rawGazeX - this.gazeX) * k
      this.gazeY += (rawGazeY - this.gazeY) * k
      this.headYaw = this.gazeX * 0.45
      this.headPitch = this.gazeY * 0.35
      this.headRoll = 0

      this.expressaoAtual = "focado"
      this.atencaoAtual = Math.abs(this.gazeX) < 0.35 && Math.abs(this.gazeY) < 0.35
      this.sincronizarComHub(true)

      const dados: DadosVisao = {
        detectado: true,
        gazeX: Math.max(-0.9, Math.min(0.9, this.gazeX)),
        gazeY: Math.max(-0.9, Math.min(0.9, this.gazeY)),
        headYaw: Math.max(-0.4, Math.min(0.4, this.headYaw)),
        headPitch: Math.max(-0.3, Math.min(0.3, this.headPitch)),
        headRoll: 0,
        expressao: this.expressaoAtual,
        atencao: this.atencaoAtual,
        conhecido: this.conhecido,
        nome: this.nomeIdentificado,
        score: this.scoreIdentificado,
      }
      if (this.onDados) this.onDados(dados)
      this.desenharPreview()
    } else {
      this.tratarRostoAusente()
    }
  }

  private tratarRostoAusente(): void {
    const agora = performance.now()
    const decorrido = agora - this.ultimoRostoDetectado

    // O preview da câmara NUNCA congela: continua a desenhar o vídeo real a cada quadro
    this.desenharPreview()

    if (decorrido > 2500) {
      this.sincronizarComHub(false)
    }

    // Após 300ms de ausência, retorna suavemente o olhar e a rotação ao centro neutro
    if (decorrido > 300) {
      const dt = Math.max(0.016, (agora - this.tempoUltimoQuadro) / 1000)
      this.tempoUltimoQuadro = agora
      const k = 1 - Math.exp(-dt / 0.25)
      this.gazeX += (0 - this.gazeX) * k
      this.gazeY += (0 - this.gazeY) * k
      this.headYaw += (0 - this.headYaw) * k
      this.headPitch += (0 - this.headPitch) * k
      this.headRoll += (0 - this.headRoll) * k

      if (this.onDados) {
        this.onDados({
          detectado: false,
          gazeX: this.gazeX,
          gazeY: this.gazeY,
          headYaw: this.headYaw,
          headPitch: this.headPitch,
          headRoll: this.headRoll,
          expressao: "neutro",
          gesto: "nenhum",
          maoLandmarks: null,
          inverterX: this.inverterX,
          atencao: false,
          sinais: { sorriso: 0, foco: 0, fadiga: 0, surpresa: 0 },
        })
      }
    }
  }

  private desenharPreview(pontos?: any[]): void {
    if (!this.previewCtx || !this.previewCanvas || !this.video) return
    const ctx = this.previewCtx
    const w = this.previewCanvas.width
    const h = this.previewCanvas.height

    ctx.save()
    ctx.scale(-1, 1)
    ctx.drawImage(this.video, -w, 0, w, h)
    ctx.restore()

    if (pontos && pontos.length > 0) {
      ctx.fillStyle = "rgba(95, 211, 211, 0.7)"
      for (let i = 0; i < pontos.length; i += 12) {
        const p = pontos[i]
        const px = (1 - p.x) * w
        const py = p.y * h
        ctx.fillRect(px - 1, py - 1, 2, 2)
      }
    }

    if (this.pontosMaoAtuais && this.pontosMaoAtuais.length > 0) {
      ctx.fillStyle = "rgba(201, 162, 39, 0.85)"
      for (const p of this.pontosMaoAtuais) {
        const px = (1 - p.x) * w
        const py = p.y * h
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3)
      }
    }
  }
}

export const VisaoRaven = new VisaoSubsystem()
