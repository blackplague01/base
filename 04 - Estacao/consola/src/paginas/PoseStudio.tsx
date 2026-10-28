// ───────────────────────────────────────────────────────────────────────────
//  RAVEN POSE STUDIO v1.5.1 — ESTÚDIO CINESTÉSICO & POSE CRAFTING NATIVO
//
//  Transposição soberana do ImageToVRMPose para a rota `#/studio` da Consola.
//  Concordância absoluta com o palco da Raven:
//  - Modelo oficial `raven.vrm` instanciado com o rig normalizado (VRM 1.0);
//  - Iluminação canônica da Casa da Raven e grade de piso tática;
//  - Manipulação direta via 3D Transform Gizmos nos eixos locais das juntas;
//  - Visualizador de esqueleto com nós esféricos e cápsulas em ciano neon;
//  - Ingestão de referência visual com segmentação de atores e espelhamento;
//  - Predefinições anatômicas de mãos, braços, cabeça e tronco;
//  - Ajuste milimétrico de juntas com Travas Anatômicas (Bone Locking);
//  - FASE 1: Córtex Expressivo & Morphs Faciais FACS integrados;
//  - Player de Animações integrado para reproduzir clipes multiquadro (.vrma);
//  - Batismo cognitivo em circuito fechado: grava `.vrma` no Hub e memória no Palácio.
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback, useMemo } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import {
  VRMExpression,
  VRMExpressionMorphTargetBind,
  VRMLoaderPlugin,
  VRMUtils,
  type VRM,
  type VRMHumanBoneName,
} from "@pixiv/three-vrm"

import "../cara/avatar/studio.css"
import { ModalAparencia } from "../paineis/ModuloAparencia"
import { useHoraDaCasa, useConfigFundoCasa, resolverCssFundoCasa } from "../cara/hora"
import {
  extrairRigInfo,
  calcularFormaMao,
  resolverBracoIK,
  calcularPresetCorpo,
  PRESETS_POSICAO_BRACO,
  PRESETS_CORPO,
  type NomePresetFormaMao,
} from "../cara/avatar/presetsAnatomicos"
import { carregarCatalogoAnims } from "../cara/avatar/vrmaCatalogo"
import { exportarVrma, type KeyframeAnim } from "../cara/avatar/vrmaExport"
import { aplicarFootIKNoVrm } from "../cara/avatar/footIK" 
import { carregarVrma, ehAnimada, poseDoClip } from "../cara/avatar/vrma"
import { CLIPES } from "../cara/avatar/clipes"
import { higienizarNomeGesto } from "../cara/avatar/higienizarGesto"
import { detetarPose } from "../cara/avatar/visao/pose"
import { OneEuroFilter3D } from "../cara/avatar/visao/oneEuroFilter" 
import { detetarMaos } from "../cara/avatar/visao/maosVisao"
import { poseDosLandmarks, dedosDaMao } from "../cara/avatar/visao/solucionador"
import { aberturaPara, medidasDoVrm } from "../cara/avatar/contrato"
import {
  COMPOSTO_DO_PRESET,
  MORPH_PARA_PRESET,
  NOMES_ESTADO_VRM,
  PRESETS_EMOCIONAIS,
  PRESETS_PROCEDURAIS,
  presetDoEstado,
  ROTULOS_PRESET,
  rotuloDoEstado,
} from "../cara/avatar/estadosVrm"
import { definirPresenca } from "../canais/hub"
import { AudioRaven } from "../canais/audio"
import {
  type ConfigVentoVazio,
  PRESETS_VENTO,
  aplicarVentoAosSpringBones,
  congelarFisicaSpringBones,
  aplicarRotacoesCongeladas,
  restaurarGravidadeOriginal,
} from "../cara/avatar/springBoneVento"
import {
  sintetizarPoseSemantica,
  aplicarManifestacaoNoVrm,
  type ManifestacaoMotora,
} from "../cara/avatar/sinteseMotora"
import { PainelAtelierVrm } from "../cara/avatar/PainelAtelierVrm"
import { PainelFundoCasa } from "../cara/avatar/PainelFundoCasa"

// Lista de juntas manipuláveis principais
interface InfoJunta {
  id: VRMHumanBoneName
  nomePt: string
  grupo: "cabeca" | "tronco" | "bracoEsq" | "bracoDir" | "pernaEsq" | "pernaDir"
}

interface ItemCatalogoInfo {
  url?: string
  intencao?: string
  gatilhos?: string
  duracao?: number
  hold?: number
  expressao?: string
  morphs?: Record<string, number>
}

// FASE 2: Estrutura canônica de keyframe da Linha do Tempo / Dope Sheet
export interface KeyframeStudio {
  id: string
  tempo: number // segundos (ex: 0.0, 0.75, 2.0)
  rotacoes: Record<string, [number, number, number, number]> // quaternion x,y,z,w por osso
  posicaoHips?: [number, number, number] // translação tridimensional das ancas
  morphs: Record<string, number> // pesos FACS capturados
}

const JUNTAS_STUDIO: InfoJunta[] = [
  { id: "head", nomePt: "Cabeça", grupo: "cabeca" },
  { id: "neck", nomePt: "Pescoço", grupo: "cabeca" },
  { id: "chest", nomePt: "Peito / Tórax", grupo: "tronco" },
  { id: "spine", nomePt: "Coluna / Espinha", grupo: "tronco" },
  { id: "hips", nomePt: "Pélvis / Quadril", grupo: "tronco" },
  { id: "leftUpperArm", nomePt: "Braço Esquerdo", grupo: "bracoEsq" },
  { id: "leftLowerArm", nomePt: "Antebraço Esquerdo", grupo: "bracoEsq" },
  { id: "leftHand", nomePt: "Pulso Esquerdo", grupo: "bracoEsq" },
  { id: "rightUpperArm", nomePt: "Braço Direito", grupo: "bracoDir" },
  { id: "rightLowerArm", nomePt: "Antebraço Direito", grupo: "bracoDir" },
  { id: "rightHand", nomePt: "Pulso Direito", grupo: "bracoDir" },
  { id: "leftUpperLeg", nomePt: "Coxa Esquerda", grupo: "pernaEsq" },
  { id: "leftLowerLeg", nomePt: "Canela Esquerda", grupo: "pernaEsq" },
  { id: "leftFoot", nomePt: "Pé Esquerdo", grupo: "pernaEsq" },
  { id: "rightUpperLeg", nomePt: "Coxa Direita", grupo: "pernaDir" },
  { id: "rightLowerLeg", nomePt: "Canela Direita", grupo: "pernaDir" },
  { id: "rightFoot", nomePt: "Pé Direito", grupo: "pernaDir" },
]

// Conexões ósseas para o esqueleto visualizador
const CONEXOES_ESQUELETO: Array<[VRMHumanBoneName, VRMHumanBoneName]> = [
  ["hips", "spine"],
  ["spine", "chest"],
  ["chest", "neck"],
  ["neck", "head"],
  ["chest", "leftShoulder"],
  ["leftShoulder", "leftUpperArm"],
  ["leftUpperArm", "leftLowerArm"],
  ["leftLowerArm", "leftHand"],
  ["chest", "rightShoulder"],
  ["rightShoulder", "rightUpperArm"],
  ["rightUpperArm", "rightLowerArm"],
  ["rightLowerArm", "rightHand"],
  ["hips", "leftUpperLeg"],
  ["leftUpperLeg", "leftLowerLeg"],
  ["leftLowerLeg", "leftFoot"],
  ["hips", "rightUpperLeg"],
  ["rightUpperLeg", "rightLowerLeg"],
  ["rightLowerLeg", "rightFoot"],
]

// Morphs faciais finos organizados por região anatômica
const MORPHS_FACS_FINOS = {
  sobrancelhas: [
    { id: "Fcl_BRW_Angry", rotulo: "Franzir / Tensão" },
    { id: "Fcl_BRW_Joy", rotulo: "Erguer / Alegria" },
    { id: "Fcl_BRW_Sorrow", rotulo: "Curvar / Melancolia" },
    { id: "Fcl_BRW_Surprised", rotulo: "Arqueada / Espanto" },
  ],
  olhos: [
    { id: "Fcl_EYE_Close", rotulo: "Fechar / Piscar" },
    { id: "Fcl_EYE_Joy", rotulo: "Sorrir com Olhos" },
    { id: "Fcl_EYE_Angry", rotulo: "Olhar Furioso" },
    { id: "Fcl_EYE_Surprised", rotulo: "Arregalar" },
    { id: "Fcl_EYE_Natural", rotulo: "Foco Natural" },
  ],
  boca: [
    // ==O VRoid tem dois sorrisos e eles não são iguais.== Fun é o sorriso
    // suave de boca fechada (Smiling); Joy é o sorriso aberto (Happy). O
    // estúdio chamava "Sutil" ao Joy — e o sorriso subtil abria a boca.
    { id: "Fcl_MTH_Fun", rotulo: "Sorriso Suave (fechado)" },
    { id: "Fcl_MTH_Joy", rotulo: "Sorriso Aberto" },
    { id: "Fcl_MTH_Up", rotulo: "Canto Levantado" },
    { id: "Fcl_MTH_Down", rotulo: "Canto Caído" },
    { id: "Fcl_MTH_Close", rotulo: "Lábios Cerrados" },
    { id: "Fcl_MTH_Small", rotulo: "Boca Pequena" },
    { id: "Fcl_MTH_Large", rotulo: "Boca Grande" },
    { id: "Fcl_MTH_Angry", rotulo: "Tensão / Rancor" },
    { id: "Fcl_MTH_A", rotulo: "A (aberta)" },
    { id: "Fcl_MTH_I", rotulo: "I" },
    { id: "Fcl_MTH_U", rotulo: "U" },
    { id: "Fcl_MTH_E", rotulo: "E" },
    { id: "Fcl_MTH_O", rotulo: "O" },
  ],
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = ""
  const len = bytes.byteLength
  const chunk = 0x8000
  for (let i = 0; i < len; i += chunk) {
    const sub = bytes.subarray(i, Math.min(i + chunk, len))
    binary += String.fromCharCode.apply(null, Array.from(sub))
  }
  return btoa(binary)
}

export default function PoseStudio() {
  const [modalAparencia, setModalAparencia] = useState(false)
  // Referências Three.js e DOM
  const container3dRef = useRef<HTMLDivElement>(null)
  const cenaRef = useRef<THREE.Scene | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const orbitRef = useRef<OrbitControls | null>(null)
  const transformRef = useRef<TransformControls | null>(null)
  const vrmRef = useRef<VRM | null>(null)
  const mixerRef = useRef<THREE.AnimationMixer | null>(null)
  const acaoAtivaRef = useRef<THREE.AnimationAction | null>(null)
  const animandoRef = useRef<boolean>(false)

  // Mapa de referências para malhas com morph targets faciais
  const alvosMorphsRef = useRef<Map<string, Array<{ malha: THREE.Mesh; indice: number }>>>(new Map())
  /** Expressões `Studio_<morph>`: o único caminho que sobrevive ao `vrm.update()`. */
  const expressoesStudioRef = useRef<Set<string>>(new Set())

  const esqueletoGroupRef = useRef<THREE.Group | null>(null)
  const boneSpheresMapRef = useRef<Map<string, THREE.Mesh>>(new Map())
  const skeletonLinesRef = useRef<THREE.LineSegments | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Estados de Interface e Catálogo
  const [posesCatalogo, setPosesCatalogo] = useState<string[]>([])
  const [catalogoInfo, setCatalogoInfo] = useState<Record<string, ItemCatalogoInfo>>({})
  const [poseSelecionada, setPoseSelecionada] = useState<string>("")
  const [abaAtiva, setAbaAtiva] = useState<"predefinicoes" | "juntas" | "expressoes" | "fisica" | "palco" | "exportar" | "curadoria" | "atelier" | "fundo">("predefinicoes")
  const [ladoSimetria, setLadoSimetria] = useState<"left" | "right" | "both">("both")
  const [exibirOssos, setExibirOssos] = useState<boolean>(true)
  const [espelharPose, setEspelharPose] = useState<boolean>(false)
  const [juntaSelecionada, setJuntaSelecionada] = useState<VRMHumanBoneName | null>("leftUpperArm")
  const [juntasTrancadas, setJuntasTrancadas] = useState<Record<string, boolean>>({})
  const [rotacoesJuntas, setRotacoesJuntas] = useState<Record<string, { x: number; y: number; z: number }>>({})

  // FASE 5: Fisiologia de Tecidos e Cabelos (SpringBones & Vento do Vazio)
  const [configVento, setConfigVento] = useState<ConfigVentoVazio>({
    ativo: false,
    intensidade: 1.2,
    azimuteGraus: 45,
    elevacaoGraus: 5,
    turbulencia: 0.3,
    congelado: false,
  })
  const [presetVentoEscolhido, setPresetVentoEscolhido] = useState<keyof typeof PRESETS_VENTO | "custom">("brisa")
  const [fisicaCongelada, setFisicaCongelada] = useState<boolean>(false)
  const configVentoRef = useRef<ConfigVentoVazio>(configVento)
  const fisicaCongeladaRef = useRef<boolean>(false)
  const rotacoesCongeladasRef = useRef<Map<string, THREE.Quaternion>>(new Map())

  // Cenário & Fundo da Casa da Raven no Viewport 3D
  const [cenarioCasaAtivo, setCenarioCasaAtivo] = useState<boolean>(() => {
    try {
      return localStorage.getItem("studio_cenario_casa") === "1"
    } catch {
      return true
    }
  })
  const casaStudio = useHoraDaCasa()
  const [configFundoStudio] = useConfigFundoCasa()
  const estiloFundoStudio = useMemo(
    () => resolverCssFundoCasa(casaStudio, "inteiro", configFundoStudio) as React.CSSProperties,
    [casaStudio, configFundoStudio],
  )

  useEffect(() => {
    try {
      localStorage.setItem("studio_cenario_casa", cenarioCasaAtivo ? "1" : "0")
    } catch {
      /* silêncio */
    }
    if (cenaRef.current) {
      cenaRef.current.background = cenarioCasaAtivo ? null : new THREE.Color(0x07080c)
    }
  }, [cenarioCasaAtivo])

  // FASE 6: Ensaio de Palco Vivo (TTS, Fala & Visemas ao Vivo)
  const [textoEnsaio, setTextoEnsaio] = useState<string>("[ANIM:saudacao] As sombras recuam perante a tua chegada, Arquiteto.")
  const [falandoAoVivo, setFalandoAoVivo] = useState<boolean>(false)
  const [visemasAtivos, setVisemasAtivos] = useState<boolean>(true)
  const visemasAtivosRef = useRef<boolean>(true)
  const aaAtualStudioRef = useRef<number>(0)
  // O medidor de voz é escrito direto no DOM pelo loop (60 Hz): passar por
  // useState re-renderizava 3 000 linhas de JSX a cada quadro.
  const medidorVozRef = useRef<HTMLDivElement>(null)
  const ventoEstavaAtivoRef = useRef<boolean>(false)

  // Recursos com vida própria que o desmontar tem de recolher
  const vrmBlobUrlRef = useRef<string | null>(null)
  const timerContagemRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Ponte para o loop Three.js: o efeito da cena monta UMA vez e lê sempre a
  // versão mais recente destes callbacks (sem re-montar renderer nem VRM).
  const loopFnsRef = useRef<{
    sincronizar: () => void
    atualizarEsqueleto: () => void
    selecionarJunta: (b: VRMHumanBoneName) => void
    avancarTimeline: (d: number) => void
    carregarModelo: (url: string, rotulo?: string) => void
  } | null>(null)

  // FASE 7: Síntese Motora Generativa (Text-to-Pose & Motor Semântico)
  const [promptSintese, setPromptSintese] = useState<string>("")
  const [sintetizando, setSintetizando] = useState<boolean>(false)
  const [ultimaManifestacao, setUltimaManifestacao] = useState<ManifestacaoMotora | null>(null)

  // FASE 1: Estados de Expressão Facial e FACS
  const [estadoFacialAtivo, setEstadoFacialAtivo] = useState<string | null>(null)
  const [valoresMorphs, setValoresMorphs] = useState<Record<string, number>>({})
  /** As expressões que o Criador cria no estúdio (nome → pesos). */
  const [expressoesCustom, setExpressoesCustom] = useState<
    Record<string, Record<string, number>>
  >(() => {
    try {
      const guardado = localStorage.getItem("raven_expressoes_custom")
      return guardado ? (JSON.parse(guardado) as Record<string, Record<string, number>>) : {}
    } catch {
      return {}
    }
  })
  const [nomeNovaExpressao, setNomeNovaExpressao] = useState("")
  /** Expressões `Raven_*` que o VRM traz e não são os 24 canónicos. */
  const [extrasVrm, setExtrasVrm] = useState<string[]>([])
  /** O último estado aplicado — sobrevive a mexer nos sliders. */
  const ultimoEstadoRef = useRef<string | null>(null)
  const [avisoExpressao, setAvisoExpressao] = useState("")

  // Seletor de Modelo VRM (Oficial vs Teste vs Custom)
  const [modeloVrmAtivo, setModeloVrmAtivo] = useState<string>("/assets/raven_oficial.vrm")
  const [carregandoModelo, setCarregandoModelo] = useState<boolean>(false)
  const vrmFileInputRef = useRef<HTMLInputElement>(null)
  const idCarregamentoAtivoRef = useRef<number>(0)

  // Espelhamento MoCap da Câmera para o Rig 3D
  const [conduzirAvatarComWebcam, setConduzirAvatarComWebcam] = useState<boolean>(true)
  const conduzirAvatarComWebcamRef = useRef<boolean>(true)
  useEffect(() => {
    conduzirAvatarComWebcamRef.current = conduzirAvatarComWebcam
  }, [conduzirAvatarComWebcam])

  // FASE 4: Estados e Refs de Ancoragem de Solo (Foot IK)
  const [footIKAtivo, setFootIKAtivo] = useState<boolean>(true)
  const [alturaHipsOffset, setAlturaHipsOffset] = useState<number>(0.0)
  const [travarPeEsq, setTravarPeEsq] = useState<boolean>(true)
  const [travarPeDir, setTravarPeDir] = useState<boolean>(true)
  const hipsRepousoYRef = useRef<number>(0.95)

  // FASE 3: Estados e Refs de Webcam & Live MoCap com Filtro One-Euro
  const videoWebcamRef = useRef<HTMLVideoElement>(null)
  const canvasWebcamRef = useRef<HTMLCanvasElement>(null)
  const webcamStreamRef = useRef<MediaStream | null>(null)
  const filtrosLandmarksRef = useRef<OneEuroFilter3D[]>(
    Array.from({ length: 33 }, () => new OneEuroFilter3D({ minCutoff: 1.0, beta: 0.007, dCutoff: 1.0 })),
  )
  const animMocapIdRef = useRef<number | null>(null)
  const processandoQuadroRef = useRef<boolean>(false)
  const gravandoMocapRef = useRef<boolean>(false)
  const bufferGravacaoRef = useRef<KeyframeStudio[]>([])
  const inicioGravacaoRef = useRef<number>(0)
  const ultimoFrameGravadoRef = useRef<number>(0)
  const fpsWebcamContadorRef = useRef<{ frames: number; ultimoTempo: number }>({ frames: 0, ultimoTempo: 0 })

  const [modoVisao, setModoVisao] = useState<"imagem" | "webcam">("imagem")
  const [webcamAtiva, setWebcamAtiva] = useState<boolean>(false)
  const [rastreandoMoCap, setRastreandoMoCap] = useState<boolean>(false)
  const [usarFiltroOneEuro, setUsarFiltroOneEuro] = useState<boolean>(true)
  const [espelharWebcam, setEspelharWebcam] = useState<boolean>(true)
  const [duracaoGravacaoMocap, setDuracaoGravacaoMocap] = useState<number>(3.0)
  const [gravandoMocap, setGravandoMocap] = useState<boolean>(false)
  const [contagemRegressiva, setContagemRegressiva] = useState<number | null>(null)
  const [tempoDecorridoGravacao, setTempoDecorridoGravacao] = useState<number>(0)
  const [fpsWebcam, setFpsWebcam] = useState<number>(0)

  // FASE 2: Estados da Linha do Tempo (Dope Sheet Tática) & Micro-Animações
  const [timelineAtiva, setTimelineAtiva] = useState<boolean>(true)
  const [duracaoTimeline, setDuracaoTimeline] = useState<number>(3.0)
  const [tempoAtualTimeline, setTempoAtualTimeline] = useState<number>(0.0)
  const [reproduzindoTimeline, setReproduzindoTimeline] = useState<boolean>(false)
  const [loopTimeline, setLoopTimeline] = useState<boolean>(true)
  const [keyframesTimeline, setKeyframesTimeline] = useState<KeyframeStudio[]>([])
  const [keyframeSelecionadoId, setKeyframeSelecionadoId] = useState<string | null>(null)

  const tempoTimelineRef = useRef<number>(0.0)
  const duracaoTimelineRef = useRef<number>(3.0)
  const reproduzindoTimelineRef = useRef<boolean>(false)
  const loopTimelineRef = useRef<boolean>(true)
  const keyframesTimelineRef = useRef<KeyframeStudio[]>([])
  const trackCaixaRef = useRef<HTMLDivElement>(null)

  // Estado de Reprodução de Animações
  const [animando, setAnimando] = useState<boolean>(false)
  const [clipCarregado, setClipCarregado] = useState<{ nome: string; duracao: number; animada: boolean } | null>(null)

  // Estados de Referência Visual & Segmentação
  const [imgRefUrl, setImgRefUrl] = useState<string | null>(null)
  const [detectando, setDetectando] = useState<boolean>(false)
  const [atores, setAtores] = useState<string[]>(["Pessoa 1"])
  const [atorAtivo, setAtorAtivo] = useState<string>("Pessoa 1")
  const [toleranciaCorte, setToleranciaCorte] = useState<number>(0.65)
  const [ferramentaMascara, setFerramentaMascara] = useState<"caixa" | "pincel" | "borracha">("caixa")

  // Estados de Exportação e Batismo
  const [nomeGesto, setNomeGesto] = useState<string>("")
  const [intencaoGesto, setIntencaoGesto] = useState<string>("")
  const [gatilhosGesto, setGatilhosGesto] = useState<string>("")
  const [salvando, setSalvando] = useState<boolean>(false)
  const [sucessoMsg, setSucessoMsg] = useState<string | null>(null)
  const [erroMsg, setErroMsg] = useState<string | null>(null)

  // CURADORIA (portada do estúdio estático, 2026-10-25): era o único sítio
  // onde se editava, renomeava e apagava um gesto. Passa a viver aqui — a
  // página antiga (`public/studio/index.html`) foi removida por redundância.
  const [filtroCuradoria, setFiltroCuradoria] = useState<string>("")
  const [gestoEmCuradoria, setGestoEmCuradoria] = useState<string>("")
  const [curNovoNome, setCurNovoNome] = useState<string>("")
  const [curIntencao, setCurIntencao] = useState<string>("")
  const [curGatilhos, setCurGatilhos] = useState<string>("")
  const [curDuracao, setCurDuracao] = useState<number>(1)
  const [curHold, setCurHold] = useState<number>(2)
  const [salvandoCuradoria, setSalvandoCuradoria] = useState<boolean>(false)
  const [feedbackCuradoria, setFeedbackCuradoria] = useState<string | null>(null)

  // Telemetria
  const [fps, setFps] = useState<number>(60)
  const [servidorOnline, setServidorOnline] = useState<boolean>(true)

  // Sincronização de refs da Timeline para acesso no loop Three.js a 60 FPS
  useEffect(() => {
    tempoTimelineRef.current = tempoAtualTimeline
  }, [tempoAtualTimeline])
  useEffect(() => {
    duracaoTimelineRef.current = duracaoTimeline
  }, [duracaoTimeline])
  useEffect(() => {
    reproduzindoTimelineRef.current = reproduzindoTimeline
  }, [reproduzindoTimeline])
  useEffect(() => {
    loopTimelineRef.current = loopTimeline
  }, [loopTimeline])
  useEffect(() => {
    keyframesTimelineRef.current = keyframesTimeline
  }, [keyframesTimeline])
  useEffect(() => {
    configVentoRef.current = configVento
  }, [configVento])
  useEffect(() => {
    fisicaCongeladaRef.current = fisicaCongelada
  }, [fisicaCongelada])
  useEffect(() => {
    visemasAtivosRef.current = visemasAtivos
  }, [visemasAtivos])

  // 3. ATUALIZA ROTAÇÕES NO ESTADO A PARTIR DO VRM
  const sincronizarRotacoesDoModelo = useCallback(() => {
    const vrm = vrmRef.current
    if (!vrm) return
    const novoMapa: Record<string, { x: number; y: number; z: number }> = {}
    for (const j of JUNTAS_STUDIO) {
      const no = vrm.humanoid.getNormalizedBoneNode(j.id)
      if (no) {
        const euler = new THREE.Euler().setFromQuaternion(no.quaternion, "YXZ")
        novoMapa[j.id] = {
          x: Math.round(THREE.MathUtils.radToDeg(euler.x)),
          y: Math.round(THREE.MathUtils.radToDeg(euler.y)),
          z: Math.round(THREE.MathUtils.radToDeg(euler.z)),
        }
      }
    }
    setRotacoesJuntas(novoMapa)
  }, [])

  // 4. ATUALIZAR ESQUELETO VISUAL (CYAN TUBES & SPHERES)
  const atualizarVisualizadorEsqueleto = useCallback(() => {
    const vrm = vrmRef.current
    const grupo = esqueletoGroupRef.current
    if (!vrm || !grupo) return

    grupo.visible = exibirOssos
    if (!exibirOssos) return

    // Atualiza esferas das juntas
    for (const [boneName, sphere] of boneSpheresMapRef.current.entries()) {
      const no = vrm.humanoid.getNormalizedBoneNode(boneName as VRMHumanBoneName)
      if (no) {
        const worldPos = new THREE.Vector3()
        no.getWorldPosition(worldPos)
        sphere.position.copy(worldPos)
        // Destaque se for a selecionada
        const mat = sphere.material as THREE.MeshBasicMaterial
        if (boneName === juntaSelecionada) {
          mat.color.setHex(0xc9a227)
          sphere.scale.setScalar(1.4)
        } else if (juntasTrancadas[boneName]) {
          mat.color.setHex(0xef4444)
          sphere.scale.setScalar(1.1)
        } else {
          mat.color.setHex(0x00f3ff)
          sphere.scale.setScalar(1.0)
        }
      }
    }

    // Atualiza linhas de conexão entre os nós
    const lines = skeletonLinesRef.current
    if (lines) {
      const posAttr = lines.geometry.attributes.position as THREE.BufferAttribute
      let idx = 0
      for (const [pName, cName] of CONEXOES_ESQUELETO) {
        const noP = vrm.humanoid.getNormalizedBoneNode(pName)
        const noC = vrm.humanoid.getNormalizedBoneNode(cName)
        if (noP && noC) {
          const vP = new THREE.Vector3()
          const vC = new THREE.Vector3()
          noP.getWorldPosition(vP)
          noC.getWorldPosition(vC)
          posAttr.setXYZ(idx++, vP.x, vP.y, vP.z)
          posAttr.setXYZ(idx++, vC.x, vC.y, vC.z)
        }
      }
      posAttr.needsUpdate = true
    }
  }, [exibirOssos, juntaSelecionada, juntasTrancadas])

  // ── CARREGAMENTO DINÂMICO DE MODELO VRM (OFICIAL / TESTE / CUSTOM) ──────
  const carregarModeloVRM = useCallback(
    (urlOuBlob: string, rotuloNome = "raven.vrm") => {
      const scene = cenaRef.current
      if (!scene) return

      const reqId = ++idCarregamentoAtivoRef.current
      setCarregandoModelo(true)
      setErroMsg(null)

      // Desanexa manipuladores e cessa o mixer
      if (transformRef.current) transformRef.current.detach()
      if (mixerRef.current) mixerRef.current.stopAllAction()

      // Remove instância VRM anterior da cena — e devolve à GPU o que era dela
      if (vrmRef.current) {
        scene.remove(vrmRef.current.scene)
        VRMUtils.deepDispose(vrmRef.current.scene)
        vrmRef.current = null
      }

      // Varredura profilática contra modelos fantasmas sobrepostos
      const paraRemover: THREE.Object3D[] = []
      scene.children.forEach((child) => {
        if (child.userData?.ehVrmStudio) {
          paraRemover.push(child)
        }
      })
      for (const obj of paraRemover) {
        scene.remove(obj)
        VRMUtils.deepDispose(obj)
      }

      // Rotações congeladas apontam para ossos do modelo antigo
      rotacoesCongeladasRef.current.clear()
      setFisicaCongelada(false)
      ventoEstavaAtivoRef.current = false

      const loader = new GLTFLoader()
      loader.register((parser) => new VRMLoaderPlugin(parser))
      loader.load(
        urlOuBlob,
        (gltf) => {
          // Se uma nova requisição foi feita enquanto este baixava, descarta e limpa
          if (reqId !== idCarregamentoAtivoRef.current) {
            VRMUtils.deepDispose(gltf.scene)
            return
          }

          const vrm = gltf.userData.vrm as VRM
          vrm.scene.userData.ehVrmStudio = true

          // Expulsa qualquer modelo que tenha chegado antes
          const restos: THREE.Object3D[] = []
          scene.children.forEach((child) => {
            if (child.userData?.ehVrmStudio) {
              restos.push(child)
            }
          })
          for (const obj of restos) {
            scene.remove(obj)
            VRMUtils.deepDispose(obj)
          }

          vrmRef.current = vrm
          // Só em desenvolvimento: deixa medir as expressões no browser sem
          // adivinhar (é o mesmo espelho do `__RAVEN_VRM_OBJ__` da consola).
          if (import.meta.env.DEV) {
            ;(window as unknown as { __RAVEN_STUDIO_VRM__?: unknown }).__RAVEN_STUDIO_VRM__ = vrm
          }
          VRMUtils.removeUnnecessaryVertices(gltf.scene)
          VRMUtils.removeUnnecessaryJoints(gltf.scene)
          vrm.scene.traverse((obj) => {
            obj.frustumCulled = false
          })
          scene.add(vrm.scene)

          // Novo AnimationMixer atrelado à cena
          mixerRef.current = new THREE.AnimationMixer(vrm.scene)

          // Indexação de morph targets faciais
          const alvosMorphs = new Map<string, Array<{ malha: THREE.Mesh; indice: number }>>()
          vrm.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh
            if (!mesh.isMesh || !mesh.morphTargetDictionary) return
            for (const [nome, idx] of Object.entries(mesh.morphTargetDictionary)) {
              if (!alvosMorphs.has(nome)) alvosMorphs.set(nome, [])
              alvosMorphs.get(nome)!.push({ malha: mesh, indice: idx })
            }
          })
          alvosMorphsRef.current = alvosMorphs

          // ==TODOS os morphs passam a ter uma expressão própria.== Escrever em
          // `morphTargetInfluences` era apagado pelo `vrm.update()` no frame
          // seguinte: só os visemas (que iam pelo expressionManager) mudavam.
          // `Studio_<morph>` dá a cada controlo o mesmo caminho dos visemas.
          const mgrStudio = vrm.expressionManager
          if (mgrStudio) {
            expressoesStudioRef.current.clear()
            for (const [nome, alvos] of alvosMorphs) {
              const id = `Studio_${nome}`
              let exp = mgrStudio.getExpression(id)
              if (!exp) {
                exp = new VRMExpression(id)
                for (const { malha, indice } of alvos) {
                  exp.addBind(
                    new VRMExpressionMorphTargetBind({
                      primitives: [malha],
                      index: indice,
                      weight: 1,
                    }),
                  )
                }
                mgrStudio.registerExpression(exp)
              }
              expressoesStudioRef.current.add(id)
            }

            // O que o VRM traz além dos 24: a gaveta "ensaio" da consola lista
            // isto; o estúdio também tem de o listar para ser o mesmo espelho.
            const nomes = (
              mgrStudio as unknown as { expressions?: Array<{ expressionName?: string }> }
            ).expressions
            const extras = (nomes ?? [])
              .map((e) => e.expressionName ?? "")
              .filter((n) => n.startsWith("Raven_"))
              .map((n) => n.slice("Raven_".length))
              .filter((n) => !NOMES_ESTADO_VRM.includes(n))
            setExtrasVrm(Array.from(new Set(extras)).sort())
          }

          // Repouso Canônico derivado das proporções reais
          const medidas = medidasDoVrm(vrm)
          const abertura = aberturaPara(medidas)
          const queda = Math.PI / 2 - (abertura * Math.PI) / 180
          const braEsq = vrm.humanoid.getNormalizedBoneNode("leftUpperArm")
          const braDir = vrm.humanoid.getNormalizedBoneNode("rightUpperArm")
          if (braEsq) braEsq.quaternion.setFromEuler(new THREE.Euler(0, 0, -queda, "YXZ"))
          if (braDir) braDir.quaternion.setFromEuler(new THREE.Euler(0, 0, queda, "YXZ"))

          const hipsNode = vrm.humanoid.getNormalizedBoneNode("hips")
          if (hipsNode) {
            hipsRepousoYRef.current = hipsNode.position.y || 0.95
          }

          vrm.update(0)
          sincronizarRotacoesDoModelo()
          atualizarVisualizadorEsqueleto()

          if (braEsq && transformRef.current) {
            transformRef.current.attach(braEsq)
          }

          setCarregandoModelo(false)
          setSucessoMsg(`✨ Modelo '${rotuloNome}' ativado com rig canônico!`)
        },
        undefined,
        (err) => {
          if (reqId !== idCarregamentoAtivoRef.current) return
          console.error(`Erro ao carregar modelo VRM (${rotuloNome}):`, err)
          setErroMsg(`Falha ao carregar modelo VRM: ${err instanceof Error ? err.message : String(err)}`)
          setCarregandoModelo(false)
        },
      )
    },
    [sincronizarRotacoesDoModelo, atualizarVisualizadorEsqueleto],
  )

  const aoTrocarModeloSelect = (valor: string) => {
    if (valor === "custom") {
      vrmFileInputRef.current?.click()
      return
    }
    setModeloVrmAtivo(valor)
    const ficheiro = valor.split("/").pop() || "raven_oficial.vrm"
    const rotulo = `Raven ${ficheiro.replace(".vrm", "")} (${ficheiro})`
    carregarModeloVRM(valor, rotulo)
  }

  const aoCarregarVrmLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    // Um só blob vivo por vez: o anterior é revogado antes de nascer o novo.
    if (vrmBlobUrlRef.current) URL.revokeObjectURL(vrmBlobUrlRef.current)
    const blobUrl = URL.createObjectURL(file)
    vrmBlobUrlRef.current = blobUrl
    setModeloVrmAtivo(file.name)
    carregarModeloVRM(blobUrl, file.name)
    // Permite voltar a escolher o MESMO ficheiro (o onChange não dispara sem isto)
    e.target.value = ""
  }

  // 1. ANÚNCIO DE PRESENÇA NO HUB E CHECAGEM DE SAÚDE
  useEffect(() => {
    void definirPresenca(true, "studio", "pose_studio")
    const checarServidor = async () => {
      try {
        const r = await fetch("/api/presenca")
        setServidorOnline(r.ok)
      } catch {
        setServidorOnline(false)
      }
    }
    void checarServidor()

    return () => {
      void definirPresenca(true, "vrm", "chat")
      if (webcamStreamRef.current) {
        webcamStreamRef.current.getTracks().forEach((t) => t.stop())
        webcamStreamRef.current = null
      }
      if (animMocapIdRef.current) {
        cancelAnimationFrame(animMocapIdRef.current)
        animMocapIdRef.current = null
      }
    }
  }, [])

  // 2. CARREGAR CATÁLOGO INICIAL (LÊ catalogo.json DIRETAMENTE)
  const atualizarCatalogo = useCallback(async () => {
    try {
      let mapaInfo: Record<string, ItemCatalogoInfo> = {}
      try {
        const r = await fetch("/assets/anims/catalogo.json", { cache: "no-store" })
        if (r.ok) {
          mapaInfo = (await r.json()) as Record<string, ItemCatalogoInfo>
          setCatalogoInfo(mapaInfo)
        }
      } catch (e) {
        console.warn("Falha ao ler catalogo.json:", e)
      }

      const nomes = await carregarCatalogoAnims()
      const todos = Array.from(new Set([...Object.keys(mapaInfo), ...nomes, ...Object.keys(CLIPES)]))
      setPosesCatalogo(todos.filter((n) => n && n !== "idle" && n !== "respirar"))
    } catch {
      setPosesCatalogo(Object.keys(CLIPES))
    }
  }, [])

  useEffect(() => {
    void atualizarCatalogo()
  }, [atualizarCatalogo])

  // ── CURADORIA: editar, renomear e apagar gestos já catalogados ──────────
  const abrirCuradoria = (nome: string) => {
    const info = catalogoInfo[nome]
    setGestoEmCuradoria(nome)
    setCurNovoNome(nome)
    setCurIntencao(info?.intencao ?? "")
    setCurGatilhos(info?.gatilhos ?? "")
    setCurDuracao(Number(info?.duracao ?? 1))
    setCurHold(Number(info?.hold ?? 2))
    setFeedbackCuradoria(null)
  }

  const guardarCuradoria = async () => {
    if (!gestoEmCuradoria) return
    const limpo = curNovoNome
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
    if (!limpo) {
      setFeedbackCuradoria("O identificador não pode ficar vazio (use a-z, 0-9 e _).")
      return
    }
    setSalvandoCuradoria(true)
    setFeedbackCuradoria(null)
    try {
      const r = await fetch("/api/gesto/editar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          antigoNome: gestoEmCuradoria,
          novoNome: limpo,
          intencao: curIntencao.trim(),
          gatilhos: curGatilhos.trim(),
          duracao: Number(curDuracao) || 1,
          hold: Number(curHold) || 0,
        }),
      })
      const dados = (await r.json().catch(() => null)) as { ok?: boolean; nome?: string } | null
      if (!r.ok || !dados?.ok) throw new Error(`HTTP ${r.status}`)
      await atualizarCatalogo()
      setGestoEmCuradoria(dados.nome ?? limpo)
      setCurNovoNome(dados.nome ?? limpo)
      setFeedbackCuradoria(
        `Gesto «${dados.nome ?? limpo}» actualizado. A telemetria (usos/maestria) foi preservada.`,
      )
    } catch {
      setFeedbackCuradoria("Falhou a edição — o hub não confirmou. Nada foi alterado.")
    } finally {
      setSalvandoCuradoria(false)
    }
  }

  const apagarCuradoria = async () => {
    if (!gestoEmCuradoria) return
    const confirmado = window.confirm(
      `Apagar o gesto «${gestoEmCuradoria}»?\nO .vrma e a ficha do Palácio saem com ele — e a telemetria perde-se.`,
    )
    if (!confirmado) return
    setSalvandoCuradoria(true)
    setFeedbackCuradoria(null)
    const alvo = gestoEmCuradoria
    try {
      const r = await fetch("/api/gesto/deletar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: alvo, excluirFicheiro: true }),
      })
      const dados = (await r.json().catch(() => null)) as { ok?: boolean } | null
      if (!r.ok || !dados?.ok) throw new Error(`HTTP ${r.status}`)
      await atualizarCatalogo()
      setGestoEmCuradoria("")
      setCurNovoNome("")
      setCurIntencao("")
      setCurGatilhos("")
      setFeedbackCuradoria(`Gesto «${alvo}» apagado do corpo e do Palácio.`)
    } catch {
      setFeedbackCuradoria("Falhou a remoção — o gesto continua no manifesto.")
    } finally {
      setSalvandoCuradoria(false)
    }
  }


  // A lista que a curadoria mostra: só o que está no manifesto (um gesto
  // procedural como `olhar` não tem entrada para editar) e filtrada pelo texto.
  const termoCuradoria = filtroCuradoria.trim().toLowerCase()
  const gestosCuradoria = Object.keys(catalogoInfo)
    .filter((nome) => {
      if (!termoCuradoria) return true
      const info = catalogoInfo[nome]
      return (
        nome.includes(termoCuradoria) ||
        String(info?.intencao ?? "").toLowerCase().includes(termoCuradoria) ||
        String(info?.gatilhos ?? "").toLowerCase().includes(termoCuradoria)
      )
    })
    .sort((a, b) => a.localeCompare(b))

  // 5. INICIALIZAÇÃO DA CENA THREE.JS
  useEffect(() => {
    const container = container3dRef.current
    if (!container) return

    const largura = container.clientWidth || 800
    const altura = container.clientHeight || 600

    // Cena & Renderer
    const scene = new THREE.Scene()
    cenaRef.current = scene
    scene.background = cenarioCasaAtivo ? null : new THREE.Color(0x07080c)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    rendererRef.current = renderer
    renderer.setSize(largura, altura)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    // Câmera
    const camera = new THREE.PerspectiveCamera(38, largura / altura, 0.1, 20)
    cameraRef.current = camera
    camera.position.set(0, 1.15, 2.35)

    // OrbitControls
    const orbit = new OrbitControls(camera, renderer.domElement)
    orbitRef.current = orbit
    orbit.target.set(0, 0.95, 0)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.08
    orbit.minDistance = 0.5
    orbit.maxDistance = 6.0
    orbit.update()

    // TransformControls para manipular rotações com gizmo
    const transform = new TransformControls(camera, renderer.domElement)
    transformRef.current = transform
    transform.setMode("rotate")
    transform.setSpace("local")
    transform.size = 0.85
    scene.add(transform.getHelper())

    transform.addEventListener("dragging-changed", (event) => {
      orbit.enabled = !event.value
    })

    transform.addEventListener("change", () => {
      loopFnsRef.current?.sincronizar()
      loopFnsRef.current?.atualizarEsqueleto()
    })

    // Iluminação da Casa da Raven
    const ambientLight = new THREE.HemisphereLight(0xdce5ff, 0x141724, 0.85)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.3)
    keyLight.position.set(1.5, 2.8, 2.0)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x7b5ea7, 0.9)
    rimLight.position.set(-1.8, 2.0, -1.8)
    scene.add(rimLight)

    // Grade Tática de Piso
    const gridHelper = new THREE.GridHelper(10, 20, 0x2b3046, 0x12141e)
    gridHelper.position.y = 0
    scene.add(gridHelper)

    // Grupo do Esqueleto Visualizador
    const esqueletoGrupo = new THREE.Group()
    esqueletoGroupRef.current = esqueletoGrupo
    scene.add(esqueletoGrupo)

    // Cria as esferas para cada junta
    const sphereGeo = new THREE.SphereGeometry(0.016, 12, 12)
    const boneMap = new Map<string, THREE.Mesh>()
    for (const junta of JUNTAS_STUDIO) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f3ff,
        transparent: true,
        opacity: 0.85,
        depthTest: false,
      })
      const mesh = new THREE.Mesh(sphereGeo, mat)
      mesh.userData = { boneName: junta.id }
      esqueletoGrupo.add(mesh)
      boneMap.set(junta.id, mesh)
    }
    boneSpheresMapRef.current = boneMap

    // Cria as linhas de conexão entre os nós do esqueleto
    const lineGeo = new THREE.BufferGeometry()
    const linePositions = new Float32Array(CONEXOES_ESQUELETO.length * 2 * 3)
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3))
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x00f3ff,
      transparent: true,
      opacity: 0.65,
      depthTest: false,
    })
    const lineMesh = new THREE.LineSegments(lineGeo, lineMat)
    esqueletoGrupo.add(lineMesh)
    skeletonLinesRef.current = lineMesh

    // Carrega o modelo VRM ativo inicial (o oficial já traz as 24 expressões).
    const ficheiroInicial = modeloVrmAtivo.split("/").pop() || "raven_oficial.vrm"
    loopFnsRef.current?.carregarModelo(
      modeloVrmAtivo,
      `Raven ${ficheiroInicial.replace(".vrm", "")} (${ficheiroInicial})`,
    )

    // Raycaster para clicar nos ossos no viewport 3D
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()

    const aoClicarCanvas = (e: MouseEvent) => {
      if (transform.dragging) return
      const rect = renderer.domElement.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(mouse, camera)

      const esferas = Array.from(boneSpheresMapRef.current.values())
      const hits = raycaster.intersectObjects(esferas, false)
      if (hits.length > 0) {
        const nome = hits[0].object.userData.boneName as VRMHumanBoneName
        if (nome) {
          loopFnsRef.current?.selecionarJunta(nome)
        }
      }
    }
    renderer.domElement.addEventListener("pointerdown", aoClicarCanvas)

    // Loop de Renderização
    let animId = 0
    let lastTime = performance.now()
    let frameCount = 0
    let lastFpsUpdate = performance.now()

    const animar = (time: number) => {
      animId = requestAnimationFrame(animar)
      const delta = (time - lastTime) / 1000
      lastTime = time

      // Medição de FPS
      frameCount++
      if (time - lastFpsUpdate >= 1000) {
        setFps(frameCount)
        frameCount = 0
        lastFpsUpdate = time
      }

      orbit.update()

      // Atualiza o AnimationMixer caso haja animação em execução
      if (mixerRef.current && animandoRef.current) {
        mixerRef.current.update(delta)
        loopFnsRef.current?.sincronizar()
      }

      // FASE 2: Interpolação contínua da Timeline de Micro-Animações
      if (reproduzindoTimelineRef.current) {
        loopFnsRef.current?.avancarTimeline(delta)
      }

      if (vrmRef.current) {
        // FASE 5: Vento do Vazio e Dinâmica de SpringBones
        if (fisicaCongeladaRef.current) {
          aplicarRotacoesCongeladas(vrmRef.current, rotacoesCongeladasRef.current)
        } else if (configVentoRef.current.ativo) {
          ventoEstavaAtivoRef.current = true
          aplicarVentoAosSpringBones(vrmRef.current, configVentoRef.current, time / 1000)
        } else if (ventoEstavaAtivoRef.current) {
          ventoEstavaAtivoRef.current = false
          restaurarGravidadeOriginal(vrmRef.current)
        }

        // FASE 6: Modulação de Visemas ao Vivo via FFT de Áudio da Raven
        if (visemasAtivosRef.current && vrmRef.current.expressionManager) {
          if (AudioRaven.estaFalando()) {
            const amp = AudioRaven.obterAmplitudeInstantanea()
            if (medidorVozRef.current) {
              medidorVozRef.current.style.width = `${Math.min(100, Math.round(amp * 100))}%`
            }
            const alvoAa = Math.min(1.0, amp * 1.8)
            aaAtualStudioRef.current += (alvoAa - aaAtualStudioRef.current) * 0.35
            try {
              vrmRef.current.expressionManager.setValue("aa", aaAtualStudioRef.current)
              vrmRef.current.expressionManager.setValue("oh", aaAtualStudioRef.current * 0.3)
            } catch {
              /* se o morph não existir nesta versão, silencia */
            }
          } else if (aaAtualStudioRef.current > 0.005) {
            aaAtualStudioRef.current *= 0.8
            if (aaAtualStudioRef.current < 0.005) aaAtualStudioRef.current = 0
            try {
              vrmRef.current.expressionManager.setValue("aa", aaAtualStudioRef.current)
              vrmRef.current.expressionManager.setValue("oh", 0)
            } catch {
              /* silêncio */
            }
            if (medidorVozRef.current) {
              medidorVozRef.current.style.width = "0%"
            }
          }
        }

        vrmRef.current.update(delta)
      }
      loopFnsRef.current?.atualizarEsqueleto()
      renderer.render(scene, camera)
    }
    animId = requestAnimationFrame(animar)

    // Resize Observer
    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(container)

    // Limpeza rigorosa contra podridão de memória (Mantra do Arquiteto)
    return () => {
      cancelAnimationFrame(animId)
      ro.disconnect()
      renderer.domElement.removeEventListener("pointerdown", aoClicarCanvas)
      transform.dispose()
      orbit.dispose()
      if (mixerRef.current) {
        mixerRef.current.stopAllAction()
      }
      if (vrmRef.current) {
        scene.remove(vrmRef.current.scene)
        VRMUtils.deepDispose(vrmRef.current.scene)
        vrmRef.current = null
      }
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      if (AudioRaven.estaFalando()) {
        AudioRaven.interromperFala()
      }
      if (webcamStreamRef.current) {
        webcamStreamRef.current.getTracks().forEach((t) => t.stop())
        webcamStreamRef.current = null
      }
      if (vrmBlobUrlRef.current) {
        URL.revokeObjectURL(vrmBlobUrlRef.current)
        vrmBlobUrlRef.current = null
      }
      if (timerContagemRef.current) {
        clearInterval(timerContagemRef.current)
        timerContagemRef.current = null
      }
    }
  }, [])

  // Interrompe qualquer animação em reprodução para manipulação manual
  const pararAnimacaoParaAjusteManual = useCallback(() => {
    if (mixerRef.current) {
      mixerRef.current.stopAllAction()
    }
    animandoRef.current = false
    setAnimando(false)
  }, [])

  // 6. SELECIONAR JUNTA (CONECTA O GIZMO 3D)
  const selecionarJunta = useCallback((boneId: VRMHumanBoneName) => {
    setJuntaSelecionada(boneId)
    const vrm = vrmRef.current
    const transform = transformRef.current
    if (!vrm || !transform) return
    const no = vrm.humanoid.getNormalizedBoneNode(boneId)
    if (no) {
      transform.attach(no)
    } else {
      transform.detach()
    }
  }, [])

  // 7. ALTERAR ROTAÇÃO VIA SLIDER MANUAL
  const aplicarRotacaoSlider = (boneId: VRMHumanBoneName, eixo: "x" | "y" | "z", valorGraus: number) => {
    pararAnimacaoParaAjusteManual()
    const vrm = vrmRef.current
    if (!vrm) return
    const no = vrm.humanoid.getNormalizedBoneNode(boneId)
    if (!no) return

    const atual = rotacoesJuntas[boneId] || { x: 0, y: 0, z: 0 }
    const novo = { ...atual, [eixo]: valorGraus }
    setRotacoesJuntas((prev) => ({ ...prev, [boneId]: novo }))

    const radX = THREE.MathUtils.degToRad(novo.x)
    const radY = THREE.MathUtils.degToRad(novo.y)
    const radZ = THREE.MathUtils.degToRad(novo.z)
    no.quaternion.setFromEuler(new THREE.Euler(radX, radY, radZ, "YXZ"))
    vrm.update(0)
    atualizarVisualizadorEsqueleto()
  }

  // 8. ALTERAR TRAVA ANATÔMICA (BONE LOCKING)
  const alternarTravaJunta = (boneId: string) => {
    setJuntasTrancadas((prev) => ({
      ...prev,
      [boneId]: !prev[boneId],
    }))
  }

  // 9. REPOUSO CANÔNICO (CANONICAL REST POSE)
  const aplicarRepousoCanonico = () => {
    pararAnimacaoParaAjusteManual()
    setClipCarregado(null)
    const vrm = vrmRef.current
    if (!vrm) return
    for (const j of JUNTAS_STUDIO) {
      const no = vrm.humanoid.getNormalizedBoneNode(j.id)
      if (no) no.quaternion.identity()
    }
    const medidas = medidasDoVrm(vrm)
    const abertura = aberturaPara(medidas)
    const queda = Math.PI / 2 - (abertura * Math.PI) / 180
    const braEsq = vrm.humanoid.getNormalizedBoneNode("leftUpperArm")
    const braDir = vrm.humanoid.getNormalizedBoneNode("rightUpperArm")
    if (braEsq) braEsq.quaternion.setFromEuler(new THREE.Euler(0, 0, -queda, "YXZ"))
    if (braDir) braDir.quaternion.setFromEuler(new THREE.Euler(0, 0, queda, "YXZ"))

    vrm.update(0)
    sincronizarRotacoesDoModelo()
    atualizarVisualizadorEsqueleto()
  }

  // ── FASE 4: ANCORAGEM DE SOLO & CONTROLE DE PÉ (FOOT IK) ───────────────
  const aplicarOffsetHips = (offset: number) => {
    pararAnimacaoParaAjusteManual()
    setAlturaHipsOffset(offset)
    const vrm = vrmRef.current
    if (!vrm) return

    const hips = vrm.humanoid.getNormalizedBoneNode("hips")
    if (hips) {
      if (!hipsRepousoYRef.current || hipsRepousoYRef.current < 0.5) {
        hipsRepousoYRef.current = 0.95
      }
      hips.position.y = hipsRepousoYRef.current + offset
    }

    if (footIKAtivo) {
      aplicarFootIKNoVrm(vrm, {
        alturaHipsOffset: 0,
        travarPeEsquerdo: travarPeEsq,
        travarPeDireito: travarPeDir,
        nivelSoloY: 0.0,
      })
    }

    vrm.update(0)
    sincronizarRotacoesDoModelo()
    atualizarVisualizadorEsqueleto()
  }

  // 10. PREDEFINIÇÕES DE MÃOS (ANATÔMICO IMAGETOVRMPOSE)
  const aplicarPresetMaoUI = (preset: NomePresetFormaMao) => {
    pararAnimacaoParaAjusteManual()
    const vrm = vrmRef.current
    if (!vrm) return
    const rig = extrairRigInfo(vrm)
    const lados: Array<"left" | "right"> = ladoSimetria === "both" ? ["left", "right"] : [ladoSimetria]
    for (const lado of lados) {
      const rotacoes = calcularFormaMao(rig, preset, lado)
      for (const [osso, quat] of Object.entries(rotacoes)) {
        if (juntasTrancadas[osso]) continue
        const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
        if (no) no.quaternion.copy(quat)
      }
    }
    vrm.update(0)
    sincronizarRotacoesDoModelo()
    atualizarVisualizadorEsqueleto()
  }

  // 11. PREDEFINIÇÕES DE BRAÇOS (TWO-BONE ANALYTICAL IK CANÔNICO)
  const aplicarPresetBracos = (tipo: string) => {
    pararAnimacaoParaAjusteManual()
    const vrm = vrmRef.current
    if (!vrm) return
    const rig = extrairRigInfo(vrm)

    const rotacoesLocais: Record<string, THREE.Quaternion> = {}
    for (const osso of rig.order) {
      const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
      rotacoesLocais[osso] = no ? no.quaternion.clone() : new THREE.Quaternion()
    }

    if (tipo in PRESETS_POSICAO_BRACO) {
      const preset = PRESETS_POSICAO_BRACO[tipo]
      const lados: Array<"left" | "right"> =
        ladoSimetria === "both"
          ? tipo === "handOnHip"
            ? ["left", "right"]
            : ["right"]
          : [ladoSimetria]

      for (const lado of lados) {
        const resultadoIK = resolverBracoIK(rig, rotacoesLocais, new THREE.Vector3(), preset, lado, 1.0)
        for (const [osso, quat] of Object.entries(resultadoIK)) {
          if (juntasTrancadas[osso]) continue
          const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
          if (no) no.quaternion.copy(quat)
        }
      }
    } else if (tipo === "cruzados") {
      const esqUpper = vrm.humanoid.getNormalizedBoneNode("leftUpperArm")
      const esqLower = vrm.humanoid.getNormalizedBoneNode("leftLowerArm")
      const dirUpper = vrm.humanoid.getNormalizedBoneNode("rightUpperArm")
      const dirLower = vrm.humanoid.getNormalizedBoneNode("rightLowerArm")
      if (esqUpper && !juntasTrancadas["leftUpperArm"]) {
        esqUpper.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(-25), THREE.MathUtils.degToRad(40), THREE.MathUtils.degToRad(-35), "XYZ"))
      }
      if (esqLower && !juntasTrancadas["leftLowerArm"]) {
        esqLower.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(100), 0, 0, "XYZ"))
      }
      if (dirUpper && !juntasTrancadas["rightUpperArm"]) {
        dirUpper.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(-25), THREE.MathUtils.degToRad(-40), THREE.MathUtils.degToRad(35), "XYZ"))
      }
      if (dirLower && !juntasTrancadas["rightLowerArm"]) {
        dirLower.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(100), 0, 0, "XYZ"))
      }
    } else if (tipo === "reverencia") {
      const spine = vrm.humanoid.getNormalizedBoneNode("spine")
      const chest = vrm.humanoid.getNormalizedBoneNode("chest")
      const head = vrm.humanoid.getNormalizedBoneNode("head")
      if (spine && !juntasTrancadas["spine"]) spine.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(25), 0, 0, "XYZ"))
      if (chest && !juntasTrancadas["chest"]) chest.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(20), 0, 0, "XYZ"))
      if (head && !juntasTrancadas["head"]) head.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(-25), 0, 0, "XYZ"))
    }

    vrm.update(0)
    sincronizarRotacoesDoModelo()
    atualizarVisualizadorEsqueleto()
  }

  // 12. PREDEFINIÇÕES DE CABEÇA & TRONCO (CANÔNICO ny)
  const aplicarPresetCabecaTronco = (tipo: string) => {
    pararAnimacaoParaAjusteManual()
    const vrm = vrmRef.current
    if (!vrm) return
    const rig = extrairRigInfo(vrm)

    const rotacoesLocais: Record<string, THREE.Quaternion> = {}
    for (const osso of rig.order) {
      const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
      rotacoesLocais[osso] = no ? no.quaternion.clone() : new THREE.Quaternion()
    }

    const mapaPresets: Record<string, string> = {
      headTilt: "headTilt",
      inclinar_esq: "headTilt",
      inclinar_dir: "headTilt",
      headDown: "headDown",
      olhar_baixo: "headDown",
      headUp: "headUp",
      olhar_cima: "headUp",
      lookBack: "lookBack",
      olhar_tras: "lookBack",
      shrug: "shrug",
      dar_ombros: "shrug",
      hunch: "hunch",
      curvar_ombros: "hunch",
      chestOut: "chestOut",
      estufar_peito: "chestOut",
      lean: "lean",
      inclinar_tronco: "lean",
    }

    const idPreset = mapaPresets[tipo] || tipo
    const lado: "left" | "right" | "both" =
      tipo === "inclinar_dir"
        ? "right"
        : tipo === "inclinar_esq"
        ? "left"
        : ladoSimetria

    if (idPreset in PRESETS_CORPO) {
      const res = calcularPresetCorpo(rig, rotacoesLocais, idPreset, lado, 1.0)
      for (const [osso, quat] of Object.entries(res)) {
        if (juntasTrancadas[osso]) continue
        const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
        if (no) no.quaternion.copy(quat)
      }
    }

    vrm.update(0)
    sincronizarRotacoesDoModelo()
    atualizarVisualizadorEsqueleto()
  }

  // 12b. PREDEFINIÇÕES DE QUADRIL & PERNAS (CANÔNICO ny)
  const aplicarPresetPernas = (tipo: string) => {
    pararAnimacaoParaAjusteManual()
    const vrm = vrmRef.current
    if (!vrm) return
    const rig = extrairRigInfo(vrm)

    const rotacoesLocais: Record<string, THREE.Quaternion> = {}
    for (const osso of rig.order) {
      const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
      rotacoesLocais[osso] = no ? no.quaternion.clone() : new THREE.Quaternion()
    }

    if (tipo in PRESETS_CORPO) {
      const res = calcularPresetCorpo(rig, rotacoesLocais, tipo, ladoSimetria, 1.0)
      for (const [osso, quat] of Object.entries(res)) {
        if (juntasTrancadas[osso]) continue
        const no = vrm.humanoid.getNormalizedBoneNode(osso as VRMHumanBoneName)
        if (no) no.quaternion.copy(quat)
      }
    }

    vrm.update(0)
    sincronizarRotacoesDoModelo()
    atualizarVisualizadorEsqueleto()
  }

  // 13. FASE 1: CONTROLES DE EXPRESSÕES FACIAIS & MORPHS FACS
  /**
   * Escreve um morph — pelo caminho que sobrevive ao `vrm.update()`.
   *
   * ==Escrever na influência direta era trabalho perdido: o update repunha-a
   * a zero no frame seguinte.== Cada morph tem agora a expressão
   * `Studio_<morph>` (bind de peso 1), e é ela que o expressionManager aplica.
   */
  const aplicarPesoMorph = (morphNome: string, valor: number) => {
    const mgr = vrmRef.current?.expressionManager
    const idStudio = `Studio_${morphNome}`
    if (mgr?.getExpression(idStudio)) {
      mgr.setValue(idStudio, valor)
      return
    }
    const presetVisema = MORPH_PARA_PRESET[morphNome]
    if (presetVisema && mgr) {
      mgr.setValue(presetVisema, valor)
      return
    }
    const lista = alvosMorphsRef.current.get(morphNome)
    if (lista) {
      for (const { malha, indice } of lista) {
        if (malha.morphTargetInfluences) {
          malha.morphTargetInfluences[indice] = valor
        }
      }
    }
  }

  /** Limpa os morphs finos que o estúdio dirige (as `Studio_*`). */
  const limparExpressoesStudio = (
    mgr?: { setValue: (nome: string, valor: number) => void } | null,
  ) => {
    if (!mgr) return
    for (const id of expressoesStudioRef.current) mgr.setValue(id, 0)
  }

  const aplicarMorphIndividual = (morphNome: string, valor: number) => {
    pararAnimacaoParaAjusteManual()
    aplicarPesoMorph(morphNome, valor)
    setValoresMorphs((prev) => ({ ...prev, [morphNome]: valor }))
    // O estado ativo fica: é ele que o "Guardar" usa como destino. Sem isto,
    // mexer num slider perdia o nome e não havia onde gravar a alteração.
  }

  /**
   * Lê os binds de uma expressão do VRM e devolve-os como `{morph: peso}`.
   *
   * ==Sem isto, os sliders ficavam a zero e não havia como corrigir uma
   * expressão que já carrega a boca aberta.== O estúdio tem de mostrar o que a
   * expressão define, não escondê-lo.
   */
  const bindsComoPesos = (nome: string): Record<string, number> => {
    const exp = vrmRef.current?.expressionManager?.getExpression(nome) as
      | { _binds?: Array<{ primitives?: THREE.Mesh[]; index: number; weight: number }> }
      | undefined
    const pesos: Record<string, number> = {}
    for (const bind of exp?._binds ?? []) {
      const malha = bind.primitives?.[0]
      const dic = malha?.morphTargetDictionary
      if (!dic) continue
      const morph = Object.keys(dic).find((k) => dic[k] === bind.index)
      if (morph) pesos[morph] = Math.max(pesos[morph] ?? 0, bind.weight)
    }
    return pesos
  }

  /** Aplica um dos seis presets do VRoid (o que o VRoid realmente tem). */
  const aplicarPresetDoVroid = (preset: (typeof PRESETS_EMOCIONAIS)[number]) => {
    pararAnimacaoParaAjusteManual()
    ultimoEstadoRef.current = preset
    for (const lista of alvosMorphsRef.current.values()) {
      for (const { malha, indice } of lista) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = 0
      }
    }
    const vrm = vrmRef.current
    const mgr = vrm?.expressionManager

    // Uma edição guardada sobre este preset também manda.
    const edicao = expressoesCustom[preset]
    if (edicao && Object.keys(edicao).length) {
      if (mgr) {
        limparExpressoesStudio(mgr)
        for (const p of PRESETS_EMOCIONAIS) mgr.setValue(p, 0)
        for (const p of PRESETS_PROCEDURAIS) mgr.setValue(p, 0)
        for (const [morph, peso] of Object.entries(edicao)) aplicarPesoMorph(morph, peso)
        vrm?.update(0)
      }
      setValoresMorphs({ ...edicao })
      setEstadoFacialAtivo(preset)
      return
    }

    if (mgr) {
      limparExpressoesStudio(mgr)
      for (const p of PRESETS_EMOCIONAIS) mgr.setValue(p, p === preset ? 1 : 0)
      for (const p of PRESETS_PROCEDURAIS) mgr.setValue(p, 0)
      vrm?.update(0)
    }
    setValoresMorphs({ [COMPOSTO_DO_PRESET[preset]]: 1 })
    setEstadoFacialAtivo(preset)
  }

  const aplicarEstadoFacial = (estadoNome: string) => {
    pararAnimacaoParaAjusteManual()
    ultimoEstadoRef.current = estadoNome
    const vrm = vrmRef.current
    const mgr = vrm?.expressionManager
    const preset = presetDoEstado(estadoNome)

    // Zera os morphs finos (os que não têm bind de preset).
    for (const lista of alvosMorphsRef.current.values()) {
      for (const { malha, indice } of lista) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = 0
      }
    }

    // Os visemas limpam-se primeiro: um `aa` esquecido abria a boca por cima
    // do estado (era o "sorriso subtil abre a boca"). As `Studio_*` também.
    if (mgr) {
      for (const p of PRESETS_PROCEDURAIS) mgr.setValue(p, 0)
      limparExpressoesStudio(mgr)
    }

    // ==A EDIÇÃO GUARDADA GANHA AO VRM.== Se já guardaste `Curiosidade` no
    // estúdio, reaplicá-la não pode voltar aos binds antigos — era isso que
    // fazia a edição "desaparecer" ao clicar de novo no cartão.
    const custom = `Raven_${estadoNome}`
    const pesosVrm = mgr?.getExpression(custom) ? bindsComoPesos(custom) : {}
    const pesosCustom = expressoesCustom[estadoNome] ?? pesosVrm
    if (Object.keys(pesosCustom).length) {
      // ==Nada de `neutral` por cima:== o composto `Fcl_ALL_Neutral` anula os
      // morphs finos (a cara fica neutra e os cartões parecem mortos). Os
      // finos são a expressão; os presets ficam todos a zero.
      for (const p of PRESETS_EMOCIONAIS) mgr?.setValue(p, 0)
      for (const [morph, peso] of Object.entries(pesosCustom)) {
        aplicarPesoMorph(morph, peso)
      }
      vrm?.update(0)
      setValoresMorphs({ ...pesosCustom })
      setEstadoFacialAtivo(estadoNome)
      return
    }

    // Sem custom, a emoção é o preset do VRoid — o que o Criador desenha no
    // Expression Editor.
    if (mgr) {
      limparExpressoesStudio(mgr)
      for (const p of PRESETS_EMOCIONAIS) mgr.setValue(p, p === preset ? 1 : 0)
      vrm?.update(0)
    }

    setValoresMorphs({ [COMPOSTO_DO_PRESET[preset]]: 1 })
    setEstadoFacialAtivo(estadoNome)
  }

  /**
   * Guarda a face atual. Com um nome escrito, cria uma expressão nova; sem
   * nome, guarda **sobre a expressão ativa** (ex.: editar `Intimo` e ficar
   * `Intimo`). O que fica aqui é o que o export leva e o injetor grava no VRM.
   */
  const guardarExpressaoAtual = async () => {
    const escrito = nomeNovaExpressao.trim().replace(/\s+/g, "_").replace(/[^\wÀ-ÿ-]/g, "")
    const ativo = ultimoEstadoRef.current || estadoFacialAtivo || ""
    const nome = escrito || (NOMES_ESTADO_VRM.includes(ativo) ? ativo : "")
    if (!nome) {
      setAvisoExpressao("dá um nome à expressão (ou aplica um estado) antes de guardar.")
      return
    }
    if (Object.keys(valoresMorphs).length === 0) {
      setAvisoExpressao("a face não tem alterações — mexe num controlo antes de guardar.")
      return
    }
    // Cache local imediato (o ensaio da consola apanha em ~1 s, sem esperar
    // pelo ficheiro). Depois o hub grava o banco e reescreve o VRM — a verdade.
    setExpressoesCustom((prev) => ({ ...prev, [nome]: { ...valoresMorphs } }))
    setNomeNovaExpressao("")
    setAvisoExpressao(`a gravar ${nome} no banco…`)
    try {
      const r = await fetch("/api/expressoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, morphs: valoresMorphs }),
      })
      const dados = (await r.json()) as { ok?: boolean; error?: string; total?: number }
      if (!r.ok || !dados.ok) throw new Error(dados.error || `HTTP ${r.status}`)
      setAvisoExpressao(
        `${nome} gravada no banco e no VRM (${dados.total ?? "?"} expressões). Recarrega a consola para o corpo novo.`,
      )
    } catch (e) {
      setAvisoExpressao(
        `${nome} ficou só no browser: o hub não respondeu (${e instanceof Error ? e.message : e}).`,
      )
    }
  }

  /** Aplica uma expressão criada no estúdio (morphs finos e/ou presets). */
  const aplicarExpressaoCustom = (nome: string, pesos: Record<string, number>) => {
    pararAnimacaoParaAjusteManual()
    ultimoEstadoRef.current = nome
    for (const lista of alvosMorphsRef.current.values()) {
      for (const { malha, indice } of lista) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = 0
      }
    }
    const mgr = vrmRef.current?.expressionManager
    if (mgr) {
      for (const p of [...PRESETS_EMOCIONAIS, ...PRESETS_PROCEDURAIS]) mgr.setValue(p, 0)
    }
    for (const [morph, peso] of Object.entries(pesos)) aplicarPesoMorph(morph, peso)
    setValoresMorphs({ ...pesos })
    setEstadoFacialAtivo(nome)
  }

  /**
   * O que o estúdio mostra vira um JSON injetável. O `injetor_expressoes.py`
   * funde-o com `--sobrepor` e grava a expressão dentro do VRM — ==o ensaio
   * passa a oficial sem se perder o resto.==
   */
  const exportarExpressoes = () => {
    const dados: Record<string, Record<string, number>> = { ...expressoesCustom }
    if (estadoFacialAtivo && Object.keys(valoresMorphs).length) {
      dados[estadoFacialAtivo] = { ...valoresMorphs }
    }
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "expressoes_raven.json"
    a.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    try {
      localStorage.setItem("raven_expressoes_custom", JSON.stringify(expressoesCustom))
    } catch {
      /* sem armazenamento: a sessão continua, só não persiste */
    }
  }, [expressoesCustom])

  const resetarFace = () => {
    pararAnimacaoParaAjusteManual()
    const alvos = alvosMorphsRef.current
    for (const lista of alvos.values()) {
      for (const { malha, indice } of lista) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = 0
      }
    }
    // "Face Neutra" = tudo a zero. O `neutral` do VRM é um composto e, se
    // ficar ativo, anula os morphs finos que o estúdio precisa de editar.
    const vrm = vrmRef.current
    const mgr = vrm?.expressionManager
    if (mgr) {
      for (const p of PRESETS_EMOCIONAIS) mgr.setValue(p, 0)
      for (const p of PRESETS_PROCEDURAIS) mgr.setValue(p, 0)
      limparExpressoesStudio(mgr)
      vrm?.update(0)
    }
    ultimoEstadoRef.current = null
    setValoresMorphs({})
    setEstadoFacialAtivo(null)
  }

  // ── FASE 3: O OLHO VIVO — LIVE MOCAP POR WEBCAM COM FILTRO ONE-EURO ─────
  const pararWebcam = useCallback(() => {
    if (animMocapIdRef.current) {
      cancelAnimationFrame(animMocapIdRef.current)
      animMocapIdRef.current = null
    }
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((t) => t.stop())
      webcamStreamRef.current = null
    }
    if (videoWebcamRef.current) {
      videoWebcamRef.current.srcObject = null
    }
    if (timerContagemRef.current) {
      clearInterval(timerContagemRef.current)
      timerContagemRef.current = null
      setContagemRegressiva(null)
    }
    setWebcamAtiva(false)
    setRastreandoMoCap(false)
    setGravandoMocap(false)
    gravandoMocapRef.current = false
    setContagemRegressiva(null)
  }, [])

  const desenharEsqueleto2D = (
    ctx: CanvasRenderingContext2D,
    landmarks: Array<{ x: number; y: number }>,
    w: number,
    h: number,
    espelhado: boolean,
  ) => {
    ctx.clearRect(0, 0, w, h)

    // Conexões canônicas MediaPipe Pose
    const conexoes: Array<[number, number]> = [
      [11, 12], // ombros
      [11, 13], [13, 15], // braço esquerdo
      [12, 14], [14, 16], // braço direito
      [11, 23], [12, 24], // tronco
      [23, 24], // quadris
      [23, 25], [25, 27], // perna esquerda
      [24, 26], [26, 28], // perna direita
    ]

    ctx.lineWidth = 2.5
    ctx.strokeStyle = "rgba(0, 243, 255, 0.85)"
    ctx.shadowColor = "#00f3ff"
    ctx.shadowBlur = 8

    for (const [i, j] of conexoes) {
      const p1 = landmarks[i]
      const p2 = landmarks[j]
      if (!p1 || !p2) continue
      const x1 = espelhado ? (1 - p1.x) * w : p1.x * w
      const y1 = p1.y * h
      const x2 = espelhado ? (1 - p2.x) * w : p2.x * w
      const y2 = p2.y * h
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    }

    // Pontos das juntas
    ctx.shadowBlur = 10
    ctx.shadowColor = "#facc15"
    ctx.fillStyle = "#facc15"
    for (let k = 11; k <= 28; k++) {
      const p = landmarks[k]
      if (!p) continue
      const x = espelhado ? (1 - p.x) * w : p.x * w
      const y = p.y * h
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const loopMoCapAoVivo = useCallback(async () => {
    const video = videoWebcamRef.current
    const canvas = canvasWebcamRef.current
    const vrm = vrmRef.current

    if (!video || !canvas || video.readyState < 2) {
      animMocapIdRef.current = requestAnimationFrame(loopMoCapAoVivo)
      return
    }

    // Medição de FPS da webcam
    const agora = performance.now()
    const fpsTracker = fpsWebcamContadorRef.current
    fpsTracker.frames++
    if (agora - fpsTracker.ultimoTempo >= 1000) {
      setFpsWebcam(fpsTracker.frames)
      fpsTracker.frames = 0
      fpsTracker.ultimoTempo = agora
    }

    if (!processandoQuadroRef.current) {
      processandoQuadroRef.current = true
      try {
        const pose = await detetarPose(video)
        if (pose?.mundo && vrm) {
          const timestamp = agora
          const filtros = filtrosLandmarksRef.current

          // 1. Filtragem adaptativa One-Euro para estabilidade e espelhamento
          const landmarksFinais = pose.mundo.map((l, i) => {
            const rawX = espelharWebcam ? -l.x : l.x
            if (!usarFiltroOneEuro) return { ...l, x: rawX }
            const [fx, fy, fz] = filtros[i].filter(rawX, l.y, l.z, timestamp)
            return { x: fx, y: fy, z: fz, visibility: l.visibility }
          })

          // 2. Solucionador OpenSim IK analítico
          const res = poseDosLandmarks(vrm, landmarksFinais)
          if (res && conduzirAvatarComWebcamRef.current) {
            for (const [boneName, rot] of res) {
              const no =
                vrm.humanoid.getNormalizedBoneNode(boneName as VRMHumanBoneName) ||
                vrm.humanoid.getNormalizedBoneNode(boneName.replace("Normalized_", "") as VRMHumanBoneName) ||
                vrm.scene.getObjectByName(boneName)
              if (no) no.quaternion.copy(rot)
            }
            vrm.update(0)
            sincronizarRotacoesDoModelo()
            atualizarVisualizadorEsqueleto()
          }

          // 3. Desenho de Overlay 2D no canvas de preview
          const ctx = canvas.getContext("2d")
          if (ctx && pose.imagem) {
            desenharEsqueleto2D(ctx, pose.imagem, canvas.width, canvas.height, espelharWebcam)
          }

          // 4. Gravação de buffer para a Linha do Tempo
          if (gravandoMocapRef.current) {
            const tRel = (agora - inicioGravacaoRef.current) / 1000.0
            setTempoDecorridoGravacao(tRel)

            // Amostra a cada ~66ms (~15 FPS) para densidade ideal
            if (agora - ultimoFrameGravadoRef.current >= 66) {
              ultimoFrameGravadoRef.current = agora
              const rotacoesSnap: Record<string, [number, number, number, number]> = {}
              for (const j of JUNTAS_STUDIO) {
                const no = vrm.humanoid.getNormalizedBoneNode(j.id)
                if (no) rotacoesSnap[j.id] = [no.quaternion.x, no.quaternion.y, no.quaternion.z, no.quaternion.w]
              }
              const noHips = vrm.humanoid.getNormalizedBoneNode("hips")
              const posHipsSnap: [number, number, number] | undefined = noHips
                ? [noHips.position.x, noHips.position.y, noHips.position.z]
                : undefined

              bufferGravacaoRef.current.push({
                id: `mocap_${Date.now()}_${bufferGravacaoRef.current.length}`,
                tempo: parseFloat(tRel.toFixed(2)),
                rotacoes: rotacoesSnap,
                posicaoHips: posHipsSnap,
                morphs: { ...valoresMorphs },
              })
            }

            // Checagem de término de gravação
            if (tRel >= duracaoGravacaoMocap) {
              finalizarGravacaoMocap()
            }
          }
        }
      } catch (err) {
        console.warn("Quadro MoCap ignorado:", err)
      } finally {
        processandoQuadroRef.current = false
      }
    }

    animMocapIdRef.current = requestAnimationFrame(loopMoCapAoVivo)
  }, [usarFiltroOneEuro, espelharWebcam, duracaoGravacaoMocap, valoresMorphs])

  const iniciarWebcam = async () => {
    try {
      setErroMsg(null)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
      })
      webcamStreamRef.current = stream
      if (videoWebcamRef.current) {
        videoWebcamRef.current.srcObject = stream
        await videoWebcamRef.current.play()
      }
      setWebcamAtiva(true)
      setRastreandoMoCap(true)
      for (const f of filtrosLandmarksRef.current) f.reset()
      animMocapIdRef.current = requestAnimationFrame(loopMoCapAoVivo)
    } catch (err) {
      console.error("Falha ao abrir webcam:", err)
      setErroMsg(`Não foi possível acessar a câmera: ${err instanceof Error ? err.message : String(err)}`)
      setWebcamAtiva(false)
    }
  }

  const dispararGravacaoMocap = () => {
    if (gravandoMocap || contagemRegressiva !== null) return
    setContagemRegressiva(3)
    let contador = 3
    const timer = setInterval(() => {
      contador--
      if (contador > 0) {
        setContagemRegressiva(contador)
      } else {
        clearInterval(timer)
        timerContagemRef.current = null
        setContagemRegressiva(null)
        bufferGravacaoRef.current = []
        inicioGravacaoRef.current = performance.now()
        ultimoFrameGravadoRef.current = 0
        gravandoMocapRef.current = true
        setGravandoMocap(true)
        setTempoDecorridoGravacao(0)
      }
    }, 800)
    timerContagemRef.current = timer
  }

  const finalizarGravacaoMocap = () => {
    gravandoMocapRef.current = false
    setGravandoMocap(false)
    const framesCapturados = [...bufferGravacaoRef.current]
    if (framesCapturados.length >= 2) {
      setKeyframesTimeline(framesCapturados)
      const dur = parseFloat(framesCapturados[framesCapturados.length - 1].tempo.toFixed(1))
      setDuracaoTimeline(Math.max(1.0, dur))
      setTempoAtualTimeline(0)
      tempoTimelineRef.current = 0
      setSucessoMsg(`✨ MoCap Concluído: ${framesCapturados.length} keyframes assentados na Dope Sheet!`)
    } else {
      setErroMsg("A gravação não coletou quadros suficientes. Tente novamente.")
    }
  }

  // ── FASE 2: MOTOR DE INTERPOLAÇÃO CINESTÉSICA (SLERP & LERP) ───────────
  const aplicarPesoMorphDireto = (morphNome: string, valor: number) => {
    aplicarPesoMorph(morphNome, valor)
  }

  const interpolarPoseNoTempo = useCallback((t: number) => {
    const vrm = vrmRef.current
    const kfs = keyframesTimelineRef.current
    if (!vrm || kfs.length === 0) return

    if (kfs.length === 1) {
      const kf = kfs[0]
      for (const [boneId, qArr] of Object.entries(kf.rotacoes)) {
        const no = vrm.humanoid.getNormalizedBoneNode(boneId as VRMHumanBoneName)
        if (no) no.quaternion.set(qArr[0], qArr[1], qArr[2], qArr[3])
      }
      if (kf.posicaoHips) {
        const hips = vrm.humanoid.getNormalizedBoneNode("hips")
        if (hips) hips.position.set(kf.posicaoHips[0], kf.posicaoHips[1], kf.posicaoHips[2])
      }
      for (const [mId, w] of Object.entries(kf.morphs)) {
        aplicarPesoMorphDireto(mId, w)
      }
      vrm.update(0)
      atualizarVisualizadorEsqueleto()
      return
    }

    // Acha os dois keyframes vizinhos para interpolação
    let kfAnt = kfs[0]
    let kfProx = kfs[kfs.length - 1]

    if (t <= kfs[0].tempo) {
      kfAnt = kfs[0]
      kfProx = kfs[0]
    } else if (t >= kfs[kfs.length - 1].tempo) {
      kfAnt = kfs[kfs.length - 1]
      kfProx = kfs[kfs.length - 1]
    } else {
      for (let i = 0; i < kfs.length - 1; i++) {
        if (kfs[i].tempo <= t && t <= kfs[i + 1].tempo) {
          kfAnt = kfs[i]
          kfProx = kfs[i + 1]
          break
        }
      }
    }

    const dt = kfProx.tempo - kfAnt.tempo
    const u = dt > 0.0001 ? Math.max(0, Math.min(1, (t - kfAnt.tempo) / dt)) : 0

    const qA = new THREE.Quaternion()
    const qB = new THREE.Quaternion()
    const todosOssos = new Set([...Object.keys(kfAnt.rotacoes), ...Object.keys(kfProx.rotacoes)])
    for (const boneId of todosOssos) {
      const no = vrm.humanoid.getNormalizedBoneNode(boneId as VRMHumanBoneName)
      if (!no) continue
      const arrA = kfAnt.rotacoes[boneId]
      const arrB = kfProx.rotacoes[boneId]
      if (arrA && arrB) {
        qA.set(arrA[0], arrA[1], arrA[2], arrA[3])
        qB.set(arrB[0], arrB[1], arrB[2], arrB[3])
        no.quaternion.slerpQuaternions(qA, qB, u)
      } else if (arrA) {
        no.quaternion.set(arrA[0], arrA[1], arrA[2], arrA[3])
      } else if (arrB) {
        no.quaternion.set(arrB[0], arrB[1], arrB[2], arrB[3])
      }
    }

    if (kfAnt.posicaoHips && kfProx.posicaoHips) {
      const hips = vrm.humanoid.getNormalizedBoneNode("hips")
      if (hips) {
        hips.position.set(
          THREE.MathUtils.lerp(kfAnt.posicaoHips[0], kfProx.posicaoHips[0], u),
          THREE.MathUtils.lerp(kfAnt.posicaoHips[1], kfProx.posicaoHips[1], u),
          THREE.MathUtils.lerp(kfAnt.posicaoHips[2], kfProx.posicaoHips[2], u)
        )
      }
    }

    const todosMorphs = new Set([...Object.keys(kfAnt.morphs), ...Object.keys(kfProx.morphs)])
    for (const mId of todosMorphs) {
      const wA = kfAnt.morphs[mId] ?? 0
      const wB = kfProx.morphs[mId] ?? 0
      const w = THREE.MathUtils.lerp(wA, wB, u)
      aplicarPesoMorphDireto(mId, w)
    }

    vrm.update(0)
    atualizarVisualizadorEsqueleto()
  }, [])

  const avancarTimeline = useCallback((delta: number) => {
    let t = tempoTimelineRef.current + delta
    const dur = duracaoTimelineRef.current
    if (t >= dur) {
      if (loopTimelineRef.current) {
        t = t % dur
      } else {
        t = dur
        reproduzindoTimelineRef.current = false
        setReproduzindoTimeline(false)
      }
    }
    tempoTimelineRef.current = t
    setTempoAtualTimeline(t)
    interpolarPoseNoTempo(t)
  }, [interpolarPoseNoTempo])

  // Capturar e Gravar Keyframe no tempo atual
  const gravarKeyframeNoTempoAtual = () => {
    const vrm = vrmRef.current
    if (!vrm) return

    pararAnimacaoParaAjusteManual()
    const rotacoes: Record<string, [number, number, number, number]> = {}
    for (const j of JUNTAS_STUDIO) {
      const no = vrm.humanoid.getNormalizedBoneNode(j.id)
      if (no) {
        rotacoes[j.id] = [no.quaternion.x, no.quaternion.y, no.quaternion.z, no.quaternion.w]
      }
    }
    const noHips = vrm.humanoid.getNormalizedBoneNode("hips")
    const posHips: [number, number, number] | undefined = noHips
      ? [noHips.position.x, noHips.position.y, noHips.position.z]
      : undefined

    const t = parseFloat(tempoAtualTimeline.toFixed(2))
    const novoKf: KeyframeStudio = {
      id: `kf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tempo: t,
      rotacoes,
      posicaoHips: posHips,
      morphs: { ...valoresMorphs },
    }

    setKeyframesTimeline((prev) => {
      // Substitui se estiver a menos de 0.05s de um frame existente
      const filtrado = prev.filter((k) => Math.abs(k.tempo - t) >= 0.05)
      const lista = [...filtrado, novoKf].sort((a, b) => a.tempo - b.tempo)
      return lista
    })
    setKeyframeSelecionadoId(novoKf.id)
    setSucessoMsg(`◆ Keyframe gravado em ${t.toFixed(2)}s!`)
  }

  const removerKeyframeSelecionado = () => {
    if (!keyframeSelecionadoId) return
    setKeyframesTimeline((prev) => prev.filter((k) => k.id !== keyframeSelecionadoId))
    setKeyframeSelecionadoId(null)
  }

  const limparTimeline = () => {
    setKeyframesTimeline([])
    setKeyframeSelecionadoId(null)
    setTempoAtualTimeline(0)
    tempoTimelineRef.current = 0
    setReproduzindoTimeline(false)
  }

  const selecionarKeyframe = (kf: KeyframeStudio) => {
    setReproduzindoTimeline(false)
    setKeyframeSelecionadoId(kf.id)
    setTempoAtualTimeline(kf.tempo)
    tempoTimelineRef.current = kf.tempo
    interpolarPoseNoTempo(kf.tempo)
    sincronizarRotacoesDoModelo()
    setValoresMorphs(kf.morphs)
  }

  const pularParaTempo = (t: number) => {
    const tempoClamped = Math.max(0, Math.min(duracaoTimeline, t))
    setTempoAtualTimeline(tempoClamped)
    tempoTimelineRef.current = tempoClamped
    interpolarPoseNoTempo(tempoClamped)
    sincronizarRotacoesDoModelo()
  }

  const pularParaKeyframeVizinho = (direcao: "anterior" | "proximo") => {
    const kfs = keyframesTimeline
    if (kfs.length === 0) return
    const t = tempoAtualTimeline
    if (direcao === "anterior") {
      const anteriores = kfs.filter((k) => k.tempo < t - 0.04)
      if (anteriores.length > 0) {
        selecionarKeyframe(anteriores[anteriores.length - 1])
      } else {
        selecionarKeyframe(kfs[0])
      }
    } else {
      const proximos = kfs.filter((k) => k.tempo > t + 0.04)
      if (proximos.length > 0) {
        selecionarKeyframe(proximos[0])
      } else {
        selecionarKeyframe(kfs[kfs.length - 1])
      }
    }
  }

  const alternarReproducaoTimeline = () => {
    if (reproduzindoTimeline) {
      setReproduzindoTimeline(false)
    } else {
      pararAnimacaoParaAjusteManual()
      if (tempoTimelineRef.current >= duracaoTimelineRef.current - 0.05) {
        tempoTimelineRef.current = 0
        setTempoAtualTimeline(0)
      }
      setReproduzindoTimeline(true)
    }
  }

  const aoClicarNaPistaTimeline = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = trackCaixaRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
    const pct = x / rect.width
    const t = pct * duracaoTimeline
    pularParaTempo(t)
  }

  // Mantém referências sempre frescas para o loop Three.js (sem re-montar a cena)
  loopFnsRef.current = {
    sincronizar: sincronizarRotacoesDoModelo,
    atualizarEsqueleto: atualizarVisualizadorEsqueleto,
    selecionarJunta,
    avancarTimeline,
    carregarModelo: carregarModeloVRM,
  }

  // Atalhos de Teclado (K para gravar keyframe, Espaço para play/pause)
  useEffect(() => {
    const aoPressionarTecla = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
      if (tag === "input" || tag === "textarea" || tag === "select") return
      if (e.key === "k" || e.key === "K") {
        e.preventDefault()
        gravarKeyframeNoTempoAtual()
      } else if (e.code === "Space") {
        e.preventDefault()
        alternarReproducaoTimeline()
      }
    }
    window.addEventListener("keydown", aoPressionarTecla)
    return () => window.removeEventListener("keydown", aoPressionarTecla)
  }, [tempoAtualTimeline, duracaoTimeline, reproduzindoTimeline, valoresMorphs])

  // 14. NAVEGAÇÃO RÁPIDA DE CÂMERA (CUBO 3D / PRESETS)
  const posicionarCamera = (pos: [number, number, number], target: [number, number, number]) => {
    const camera = cameraRef.current
    const orbit = orbitRef.current
    if (!camera || !orbit) return
    camera.position.set(...pos)
    orbit.target.set(...target)
    orbit.update()
  }

  // 15. INGESTÃO DE IMAGEM & DETECÇÃO MEDIAPIPE (COM BONE LOCKING)
  const desenharImagemNoCanvas = useCallback((url: string) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
    }
    img.src = url
  }, [])

  useEffect(() => {
    if (imgRefUrl) {
      desenharImagemNoCanvas(imgRefUrl)
    }
  }, [imgRefUrl, desenharImagemNoCanvas])

  const aoCarregarArquivoImagem = (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    if (imgRefUrl && imgRefUrl.startsWith("blob:")) {
      URL.revokeObjectURL(imgRefUrl)
    }
    const url = URL.createObjectURL(arquivo)
    setImgRefUrl(url)
    e.target.value = ""
  }

  const executarDetecaoPose = async () => {
    if (!imgRefUrl || !vrmRef.current) return
    pararAnimacaoParaAjusteManual()
    setDetectando(true)
    setErroMsg(null)

    try {
      const canvas = canvasRef.current
      let origem: string | ImageBitmap = imgRefUrl as string
      if (canvas && canvas.width > 0 && canvas.height > 0) {
        try {
          origem = await createImageBitmap(canvas)
        } catch {
          origem = imgRefUrl as string
        }
      }

      // 1. Deteta Corpo e Mãos via MediaPipe local
      const resPose = await detetarPose(origem)
      const resMaos = await detetarMaos(origem)

      if (!resPose || !resPose.mundo) {
        setErroMsg("Nenhum corpo identificado com nitidez na referência.")
        setDetectando(false)
        return
      }

      // Prepara marcos espelhados se necessário
      const mundoLandmarks = resPose.mundo.map((l) => ({
        ...l,
        x: espelharPose ? -l.x : l.x,
      }))

      // Mãos formatadas
      const maosFormatadas = {
        left: resMaos[0]?.mundo,
        right: resMaos[1]?.mundo,
      }

      // Resolve a pose anatômica respeitando OpenSim
      const poseCalculada = poseDosLandmarks(vrmRef.current, mundoLandmarks, maosFormatadas)
      if (poseCalculada) {
        // Aplica apenas nos ossos que NÃO ESTÃO TRANCADOS
        for (const [boneName, quat] of poseCalculada.entries()) {
          // Extrai o identificador humanoid se vier como Normalized_*
          const rawId = boneName.replace("Normalized_", "")
          if (juntasTrancadas[rawId] || juntasTrancadas[boneName]) {
            // Ignora: preserva a junta trancada pelo usuário!
            continue
          }
          const no =
            vrmRef.current.humanoid.getNormalizedBoneNode(rawId as VRMHumanBoneName) ||
            vrmRef.current.humanoid.getNormalizedBoneNode(boneName as VRMHumanBoneName) ||
            vrmRef.current.scene.getObjectByName(boneName)
          if (no) {
            no.quaternion.copy(quat)
          }
        }

        // Dedos das mãos
        if (maosFormatadas.left && !juntasTrancadas["leftHand"]) {
          const dedosEsq = dedosDaMao(vrmRef.current, "left", maosFormatadas.left)
          for (const [bone, q] of dedosEsq.entries()) {
            const rawId = bone.replace("Normalized_", "")
            const no =
              vrmRef.current.humanoid.getNormalizedBoneNode(rawId as VRMHumanBoneName) ||
              vrmRef.current.humanoid.getNormalizedBoneNode(bone as VRMHumanBoneName) ||
              vrmRef.current.scene.getObjectByName(bone)
            if (no) no.quaternion.copy(q)
          }
        }
        if (maosFormatadas.right && !juntasTrancadas["rightHand"]) {
          const dedosDir = dedosDaMao(vrmRef.current, "right", maosFormatadas.right)
          for (const [bone, q] of dedosDir.entries()) {
            const rawId = bone.replace("Normalized_", "")
            const no =
              vrmRef.current.humanoid.getNormalizedBoneNode(rawId as VRMHumanBoneName) ||
              vrmRef.current.humanoid.getNormalizedBoneNode(bone as VRMHumanBoneName) ||
              vrmRef.current.scene.getObjectByName(bone)
            if (no) no.quaternion.copy(q)
          }
        }

        vrmRef.current.update(0)
        sincronizarRotacoesDoModelo()
        atualizarVisualizadorEsqueleto()
      }
    } catch (err) {
      console.error("Falha ao detectar pose:", err)
      setErroMsg("Erro no pipeline MediaPipe. Verifique a imagem.")
    } finally {
      setDetectando(false)
    }
  }

  // 16. CARREGAR UMA POSE / ANIMAÇÃO EXISTENTE DO CATÁLOGO (RESOLUÇÃO REAL DE URL, MIXER & FACE)
  const carregarPoseDoCatalogo = async (nome: string) => {
    setPoseSelecionada(nome)
    const vrm = vrmRef.current
    if (!vrm || !nome) return

    setErroMsg(null)

    // Preenche automaticamente os metadados na aba Exportar
    const info = catalogoInfo[nome]
    setNomeGesto(nome)
    if (info?.intencao) setIntencaoGesto(info.intencao)
    if (info?.gatilhos) setGatilhosGesto(info.gatilhos)

    // FASE 1: Se houver expressão gravada no catálogo, restaura a face
    if (info?.expressao) {
      aplicarEstadoFacial(info.expressao)
    } else if (info?.morphs) {
      resetarFace()
      for (const [m, v] of Object.entries(info.morphs)) {
        aplicarMorphIndividual(m, v)
      }
    }

    try {
      // 1. Resolve a URL exata do catálogo ou da lista CLIPES
      const url = info?.url || CLIPES[nome]?.url || `/assets/anims/${nome}.vrma`

      const clip = await carregarVrma(url, vrm)
      if (!clip) {
        setErroMsg(`Não foi possível carregar os dados de animação para '${nome}'.`)
        return
      }

      const animada = ehAnimada(clip)

      if (animada) {
        // É uma ANIMAÇÃO MULTIQUADRO: inicia reprodução contínua no mixer
        let mixer = mixerRef.current
        if (!mixer) {
          mixer = new THREE.AnimationMixer(vrm.scene)
          mixerRef.current = mixer
        }
        mixer.stopAllAction()
        const acao = mixer.clipAction(clip)
        acao.reset().play()
        acaoAtivaRef.current = acao
        animandoRef.current = true
        setAnimando(true)
        setClipCarregado({ nome, duracao: clip.duration, animada: true })
      } else {
        // É uma POSE ESTÁTICA (2 chaves idênticas): para o mixer e assenta os quaternions
        if (mixerRef.current) {
          mixerRef.current.stopAllAction()
        }
        animandoRef.current = false
        setAnimando(false)
        setClipCarregado({ nome, duracao: clip.duration, animada: false })

        const mapa = poseDoClip(clip)
        if (mapa) {
          for (const [boneName, quat] of mapa.entries()) {
            const rawId = boneName.replace("Normalized_", "")
            const no =
              vrm.humanoid.getNormalizedBoneNode(rawId as VRMHumanBoneName) ||
              vrm.scene.getObjectByName(boneName) ||
              vrm.scene.getObjectByName(rawId)
            if (no) {
              no.quaternion.copy(quat)
            }
          }
          vrm.update(0)
          sincronizarRotacoesDoModelo()
          atualizarVisualizadorEsqueleto()
        }
      }
    } catch (err) {
      console.error("Erro ao carregar pose/animação do catálogo:", err)
      setErroMsg(`Erro ao carregar '${nome}': ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  // Controle de Play/Pause para animações carregadas
  const alternarReproducaoAnimacao = () => {
    const acao = acaoAtivaRef.current
    if (!acao) return
    if (animando) {
      acao.paused = true
      animandoRef.current = false
      setAnimando(false)
      sincronizarRotacoesDoModelo()
    } else {
      acao.paused = false
      animandoRef.current = true
      setAnimando(true)
    }
  }

  // 17. EXPORTAR / CRISTALIZAR NA RAVEN (CIRCUITO FECHADO COM METADADOS FACIAIS)
  const cristalizarNaRaven = async () => {
    const vrm = vrmRef.current
    if (!vrm) return

    const nomeId = higienizarNomeGesto(nomeGesto)
    if (!nomeId) {
      setErroMsg("Informe um nome técnico válido (ex: pose_reverencia).")
      return
    }

    setSalvando(true)
    setErroMsg(null)
    setSucessoMsg(null)

    try {
      // 1. Gera o binário .vrma (GLB) com suporte multiquadro se houver timeline
      let bytes: Uint8Array | null = null
      const kfs = keyframesTimeline
      if (kfs.length >= 2) {
        const animFrames: KeyframeAnim[] = kfs.map((kf) => {
          const rotMap = new Map<string, THREE.Quaternion>()
          for (const [boneId, q] of Object.entries(kf.rotacoes)) {
            const no = vrm.humanoid.getNormalizedBoneNode(boneId as VRMHumanBoneName)
            const nomeTrack = no?.name ?? boneId
            rotMap.set(nomeTrack, new THREE.Quaternion(q[0], q[1], q[2], q[3]))
          }
          return {
            tempo: kf.tempo,
            rotacoes: rotMap,
            posicaoHips: kf.posicaoHips ? new THREE.Vector3(...kf.posicaoHips) : undefined,
          }
        })
        bytes = exportarVrma(vrm, null, nomeId, animFrames)
      } else {
        bytes = exportarVrma(vrm, null, nomeId)
      }

      if (!bytes) {
        throw new Error("Falha ao gerar GLB VRMA a partir do esqueleto.")
      }

      // 2. Converte para base64 e envia ao Hub com dados faciais
      const b64 = uint8ArrayToBase64(bytes)
      const res = await fetch("/api/gesto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nomeId,
          vrma: b64,
          intencao: intencaoGesto.trim() || "Gesto gerado via Pose Studio",
          gatilhos: gatilhosGesto.trim() || `[ANIM:${nomeId}]`,
          expressao: estadoFacialAtivo || undefined,
          morphs: Object.keys(valoresMorphs).length > 0 ? valoresMorphs : undefined,
        }),
      })

      if (!res.ok) {
        const erroJson = await res.json().catch(() => ({}))
        throw new Error(erroJson.error || `Erro HTTP ${res.status}`)
      }

      // 3. Atualiza catálogo e seleciona a nova pose
      await atualizarCatalogo()
      setPoseSelecionada(nomeId)
      setSucessoMsg(`✨ Gesto '${nomeId}' cristalizado na memória da Raven com postura e face!`)
    } catch (err) {
      console.error("Erro ao cristalizar gesto:", err)
      setErroMsg(`Falha ao cristalizar: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setSalvando(false)
    }
  }

  const baixarArquivoVrma = () => {
    const vrm = vrmRef.current
    if (!vrm) return
    const nomeId = higienizarNomeGesto(nomeGesto) || "pose_studio"
    let bytes: Uint8Array | null = null
    const kfs = keyframesTimeline
    if (kfs.length >= 2) {
      const animFrames: KeyframeAnim[] = kfs.map((kf) => {
        const rotMap = new Map<string, THREE.Quaternion>()
        for (const [boneId, q] of Object.entries(kf.rotacoes)) {
          const no = vrm.humanoid.getNormalizedBoneNode(boneId as VRMHumanBoneName)
          const nomeTrack = no?.name ?? boneId
          rotMap.set(nomeTrack, new THREE.Quaternion(q[0], q[1], q[2], q[3]))
        }
        return {
          tempo: kf.tempo,
          rotacoes: rotMap,
          posicaoHips: kf.posicaoHips ? new THREE.Vector3(...kf.posicaoHips) : undefined,
        }
      })
      bytes = exportarVrma(vrm, null, nomeId, animFrames)
    } else {
      bytes = exportarVrma(vrm, null, nomeId)
    }
    if (!bytes) return

    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "model/gltf-binary" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${nomeId}.vrma`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── FASE 5: AUXILIARES DE FÍSICA & VENTO DO VAZIO ────────────────────────
  const aplicarPresetVento = (chave: keyof typeof PRESETS_VENTO) => {
    setPresetVentoEscolhido(chave)
    const p = PRESETS_VENTO[chave]
    setConfigVento({
      ativo: p.ativo,
      intensidade: p.intensidade,
      azimuteGraus: p.azimuteGraus,
      elevacaoGraus: p.elevacaoGraus,
      turbulencia: p.turbulencia,
      congelado: p.congelado,
    })
  }

  const congelarFisica = () => {
    if (!vrmRef.current) return
    const congeladas = congelarFisicaSpringBones(vrmRef.current)
    rotacoesCongeladasRef.current = congeladas
    setFisicaCongelada(true)
    setSucessoMsg(`❄️ Dinâmica de SpringBones congelada (${congeladas.size} nós de física assados na pose).`)
  }

  const descongelarFisica = () => {
    rotacoesCongeladasRef.current.clear()
    setFisicaCongelada(false)
    setSucessoMsg("🔄 Dinâmica de tecidos e cabelos reativada ao fluxo natural.")
  }

  // ── FASE 6: AUXILIARES DE ENSAIO DE PALCO VIVO (TTS & FALA) ──────────────
  const executarEnsaioDePalco = async () => {
    if (!textoEnsaio.trim()) return
    setFalandoAoVivo(true)
    try {
      // 1. Detecta [ANIM:tag] e dispara
      const animMatch = textoEnsaio.match(/\[ANIM:\s*([a-zA-Z0-9_\-]+)\]/i)
      if (animMatch) {
        const tag = animMatch[1].toLowerCase()
        if (CLIPES[tag] || posesCatalogo.includes(tag)) {
          void carregarPoseDoCatalogo(tag)
        }
      }

      // 2. Detecta [POSTURA: ...] e aplica via síntese motora
      const posturaMatch = textoEnsaio.match(/\[POSTURA:\s*([^\]]+)\]/i)
      if (posturaMatch && vrmRef.current) {
        const man = sintetizarPoseSemantica(posturaMatch[0])
        aplicarManifestacaoNoVrm(vrmRef.current, man)
        sincronizarRotacoesDoModelo()
      }

      // 3. Limpa o texto das marcações e envia ao TTS
      const textoLimpo = textoEnsaio
        .replace(/\[ANIM:[^\]]+\]/gi, "")
        .replace(/\[POSTURA:[^\]]+\]/gi, "")
        .replace(/\[SOUND:[^\]]+\]/gi, "")
        .trim()

      if (textoLimpo) {
        await AudioRaven.reproduzirVozDora(textoLimpo)
      }
    } catch (e) {
      console.error("Falha no ensaio de palco vivo:", e)
      setErroMsg("Erro ao ensaiar fala ao vivo.")
    } finally {
      setFalandoAoVivo(false)
    }
  }

  const interromperEnsaioDePalco = () => {
    AudioRaven.interromperFala()
    setFalandoAoVivo(false)
  }

  // ── FASE 7: SÍNTESE MOTORA GENERATIVA (TEXT-TO-POSE) ─────────────────────
  const executarSinteseMotora = (promptTexto?: string) => {
    const alvo = promptTexto || promptSintese
    if (!alvo.trim() || !vrmRef.current) return
    setSintetizando(true)
    try {
      const manifestacao = sintetizarPoseSemantica(alvo)
      setUltimaManifestacao(manifestacao)
      aplicarManifestacaoNoVrm(
        vrmRef.current,
        manifestacao,
        undefined,
        (morph, peso) => {
          aplicarMorphIndividual(morph, peso)
        },
      )
      sincronizarRotacoesDoModelo()

      if (Object.keys(manifestacao.morphs).length > 0) {
        setValoresMorphs((prev) => ({ ...prev, ...manifestacao.morphs }))
      }

      if (manifestacao.expressao) {
        setEstadoFacialAtivo(manifestacao.expressao)
      }

      vrmRef.current.update(0)
      setSucessoMsg(`⚡ Síntese: ${manifestacao.descricao}`)
    } catch (e) {
      console.error("Erro na síntese motora:", e)
      setErroMsg("Erro ao sintetizar pose gerada.")
    } finally {
      setSintetizando(false)
    }
  }

  return (
    <div className="pose-studio-container">
      {/* ────────────────── 1. BARRA SUPERIOR (HEADER) ────────────────── */}
      <header className="studio-header">
        <div className="studio-header-esq">
          <a href="#/" className="studio-btn-voltar">
            ← Voltar à Consola
          </a>
          <button
            type="button"
            className="studio-btn-voltar"
            onClick={() => setModalAparencia(true)}
            title="Personalizar tema, cores e contraste"
          >
            🎨 Tema
          </button>
          <div className="studio-titulo">
            🪶 Raven Pose Studio
            <span className="versao-tag">v1.5.1</span>
          </div>
        </div>

        <div className="studio-header-centro">
          {/* Seletor de Modelo VRM (Oficial vs Teste vs Custom) */}
          <div className="studio-seletor-grupo">
            <span>Modelo:</span>
            <select
              className="studio-select-poses"
              style={{ color: "#00f3ff", borderColor: "rgba(0, 243, 255, 0.4)" }}
              value={modeloVrmAtivo.startsWith("/") ? modeloVrmAtivo : "custom"}
              disabled={carregandoModelo}
              onChange={(e) => aoTrocarModeloSelect(e.target.value)}
            >
              <option value="/assets/raven_oficial.vrm">🪶 Raven Oficial (com as 24 expressões)</option>
              <option value="/assets/raven.vrm">🪨 Base VRoid (raven.vrm)</option>
              <option value="/assets/raven_teste.vrm">🧪 Raven Teste (raven_teste.vrm)</option>
              <option value="custom">📁 Carregar .VRM Local...</option>
            </select>
            <input
              type="file"
              ref={vrmFileInputRef}
              accept=".vrm"
              style={{ display: "none" }}
              onChange={aoCarregarVrmLocal}
            />
          </div>

          <div className="studio-seletor-grupo">
            <span>Poses & Animações:</span>
            <select
              className="studio-select-poses"
              value={poseSelecionada}
              onChange={(e) => void carregarPoseDoCatalogo(e.target.value)}
            >
              <option value="">-- Escolha uma Pose / Animação --</option>
              {posesCatalogo.map((p) => {
                const info = catalogoInfo[p]
                const dur = info?.duracao ?? CLIPES[p]?.duracao ?? 1
                const ehAnim = dur > 2
                const tag = ehAnim ? `[ANIM ${dur.toFixed(1)}s]` : `[POSE]`
                const rotulo = info?.intencao ? `${tag} ${p} — ${info.intencao}` : `${tag} ${p}`
                return (
                  <option key={p} value={p}>
                    {rotulo}
                  </option>
                )
              })}
            </select>
          </div>

          {/* FASE 7: Barra de Síntese Motora Generativa (Text-to-Pose) */}
          <div className="studio-sintese-header-grupo">
            <input
              type="text"
              className="studio-sintese-input"
              placeholder="Sintetizar pose (ex: soberana na cintura)..."
              value={promptSintese}
              onChange={(e) => setPromptSintese(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") executarSinteseMotora()
              }}
            />
            <button
              className="studio-sintese-btn"
              onClick={() => executarSinteseMotora()}
              disabled={sintetizando || !promptSintese.trim()}
              title="Sintetizar manifestação motora via NLP semântico"
            >
              {sintetizando ? "⚡..." : "⚡ Sintetizar"}
            </button>
          </div>
        </div>

        <div className="studio-header-dir">
          <div className="studio-status-presenca">
            <span className="ponto-vivo" />
            Raven Ativa
          </div>
        </div>
      </header>

      {/* ────────────────── 2. CORPO PRINCIPAL (3 COLUNAS) ────────────────── */}
      <div className="studio-corpo">
        {/* ── PAINEL ESQUERDO: VISÃO & CAPTURA (FOTO & LIVE MOCAP) ── */}
        <aside className="studio-painel-esq">
          <div className="studio-painel-secao">
            {/* Seletor de Modo de Visão: Imagem vs Webcam */}
            <div className="studio-modo-visao-tabs">
              <button
                className={`studio-modo-visao-btn ${modoVisao === "imagem" ? "ativo" : ""}`}
                onClick={() => {
                  if (webcamAtiva) pararWebcam()
                  setModoVisao("imagem")
                }}
              >
                🖼️ Imagem
              </button>
              <button
                className={`studio-modo-visao-btn ${modoVisao === "webcam" ? "ativo" : ""}`}
                onClick={() => setModoVisao("webcam")}
              >
                📹 Webcam Ao Vivo
              </button>
            </div>

            {modoVisao === "imagem" ? (
              <>
                <div className="studio-painel-secao-titulo">
                  <span>Imagem de Referência</span>
                </div>

                {/* Dropzone / Preview */}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={aoCarregarArquivoImagem}
                />

                {!imgRefUrl ? (
                  <div
                    className="studio-dropzone"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const file = e.dataTransfer.files?.[0]
                      if (file) {
                        if (imgRefUrl && imgRefUrl.startsWith("blob:")) {
                          URL.revokeObjectURL(imgRefUrl)
                        }
                        const url = URL.createObjectURL(file)
                        setImgRefUrl(url)
                        desenharImagemNoCanvas(url)
                      }
                    }}
                  >
                    <div className="studio-dropzone-icone">📷</div>
                    <div className="studio-dropzone-texto">Arraste uma foto aqui</div>
                    <div className="studio-dropzone-sub">ou clique para procurar no disco</div>
                  </div>
                ) : (
                  <div>
                    <div className="studio-preview-imagem-caixa">
                      <canvas ref={canvasRef} className="studio-preview-canvas" />
                    </div>
                    <button
                      className="studio-btn-secundario"
                      style={{ marginBottom: 10 }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Substituir Imagem
                    </button>
                  </div>
                )}

                <button
                  className="studio-btn-acao-primaria"
                  style={{ marginTop: 10 }}
                  disabled={!imgRefUrl || detectando}
                  onClick={() => void executarDetecaoPose()}
                >
                  {detectando ? "Detectando Pose..." : "⚡ Detectar Pose"}
                </button>
              </>
            ) : (
              <>
                <div className="studio-painel-secao-titulo">
                  <span>Rastreamento em Tempo Real</span>
                </div>

                {/* Elementos da Webcam (Vídeo oculto + Canvas de Overlay 2D) */}
                <video
                  ref={videoWebcamRef}
                  playsInline
                  muted
                  width="640"
                  height="480"
                  style={{ display: "none" }}
                />

                <div className={`studio-webcam-preview-caixa ${espelharWebcam ? "espelhado" : ""}`}>
                  {!webcamAtiva ? (
                    <div className="studio-webcam-vazio">
                      <div className="studio-webcam-vazio-icone">📹</div>
                      <div>Câmera desativada</div>
                      <div style={{ fontSize: 10, color: "#9ca3af" }}>
                        Conecte a webcam para capturar sua postura em tempo real
                      </div>
                    </div>
                  ) : (
                    <>
                      <canvas
                        ref={canvasWebcamRef}
                        width="640"
                        height="480"
                        className="studio-preview-canvas"
                      />
                      <div className="studio-webcam-status-overlay">
                        <div className={`studio-webcam-badge ${rastreandoMoCap ? "mocap-ativo" : ""}`}>
                          <span className="ponto-vivo" />
                          <span>{fpsWebcam} FPS</span>
                        </div>
                        {gravandoMocap && (
                          <div className="studio-rec-badge">
                            <span className="studio-rec-ponto" />
                            <span>REC {tempoDecorridoGravacao.toFixed(1)}s / {duracaoGravacaoMocap.toFixed(1)}s</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {contagemRegressiva !== null && (
                    <div className="studio-contagem-overlay">
                      <div className="studio-contagem-numero">{contagemRegressiva}</div>
                    </div>
                  )}
                </div>

                {/* Botões de Ação de Webcam */}
                {!webcamAtiva ? (
                  <button
                    className="studio-btn-acao-primaria"
                    onClick={() => void iniciarWebcam()}
                  >
                    ▶ Ligar Webcam
                  </button>
                ) : (
                  <>
                    <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                      <button
                        className="studio-btn-secundario"
                        style={{ flex: 1 }}
                        onClick={() => setRastreandoMoCap(!rastreandoMoCap)}
                      >
                        {rastreandoMoCap ? "⏸ Pausar MoCap" : "▶ Reanudar MoCap"}
                      </button>
                      <button
                        className="studio-btn-secundario"
                        style={{ color: "#f87171" }}
                        onClick={pararWebcam}
                      >
                        ⏹ Desligar
                      </button>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <span style={{ fontSize: 10, color: "#9ca3af", flex: 1 }}>Duração do Take:</span>
                      <select
                        className="studio-timeline-duracao-select"
                        value={duracaoGravacaoMocap}
                        onChange={(e) => setDuracaoGravacaoMocap(parseFloat(e.target.value))}
                        disabled={gravandoMocap}
                      >
                        <option value={2.0}>2.0 segundos</option>
                        <option value={3.0}>3.0 segundos</option>
                        <option value={5.0}>5.0 segundos</option>
                      </select>
                    </div>

                    <button
                      className={`studio-btn-gravar-mocap ${gravandoMocap ? "gravando" : ""}`}
                      disabled={!rastreandoMoCap || contagemRegressiva !== null}
                      onClick={gravandoMocap ? finalizarGravacaoMocap : dispararGravacaoMocap}
                    >
                      {gravandoMocap ? "⏹ Interromper Gravação" : "● Gravar Take para Dope Sheet"}
                    </button>

                    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                      <label className="studio-checkbox-rotulo">
                        <input
                          type="checkbox"
                          className="studio-checkbox"
                          checked={conduzirAvatarComWebcam}
                          onChange={(e) => setConduzirAvatarComWebcam(e.target.checked)}
                        />
                        Conduzir Avatar 3D com a Câmera
                      </label>
                      <label className="studio-checkbox-rotulo">
                        <input
                          type="checkbox"
                          className="studio-checkbox"
                          checked={usarFiltroOneEuro}
                          onChange={(e) => setUsarFiltroOneEuro(e.target.checked)}
                        />
                        Filtro 1€ (One-Euro Anti-Jitter)
                      </label>
                      <label className="studio-checkbox-rotulo">
                        <input
                          type="checkbox"
                          className="studio-checkbox"
                          checked={espelharWebcam}
                          onChange={(e) => setEspelharWebcam(e.target.checked)}
                        />
                        Espelhar Câmera (Modo Espelho)
                      </label>
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* Segmentação Multi-Ator (Exibida apenas na análise de imagem estática) */}
          {modoVisao === "imagem" && (
            <div className="studio-painel-secao">
              <div className="studio-painel-secao-titulo">
                <span>Segmentação de Atores</span>
              </div>

              <div className="studio-atores-lista">
                {atores.map((ator) => (
                  <button
                    key={ator}
                    className={`studio-ator-chip ${atorAtivo === ator ? "ativo" : ""}`}
                    onClick={() => setAtorAtivo(ator)}
                  >
                    {ator}
                  </button>
                ))}
                <button
                  className="studio-ator-add-btn"
                  onClick={() => {
                    const proximo = `Pessoa ${atores.length + 1}`
                    setAtores([...atores, proximo])
                    setAtorAtivo(proximo)
                  }}
                >
                  + Adicionar Pessoa
                </button>
              </div>

              <div className="studio-ferramentas-mascara">
                <button
                  className={`studio-tool-btn ${ferramentaMascara === "caixa" ? "ativo" : ""}`}
                  onClick={() => setFerramentaMascara("caixa")}
                >
                  Retângulo
                </button>
                <button
                  className={`studio-tool-btn ${ferramentaMascara === "pincel" ? "ativo" : ""}`}
                  onClick={() => setFerramentaMascara("pincel")}
                >
                  Pincel
                </button>
                <button
                  className={`studio-tool-btn ${ferramentaMascara === "borracha" ? "ativo" : ""}`}
                  onClick={() => setFerramentaMascara("borracha")}
                >
                  Borracha
                </button>
              </div>

              <div className="studio-campo-slider">
                <div className="studio-campo-slider-topo">
                  <span>Tolerância de Corte</span>
                  <span>{Math.round(toleranciaCorte * 100)}%</span>
                </div>
                <input
                  type="range"
                  className="studio-slider"
                  min="0.2"
                  max="0.95"
                  step="0.05"
                  value={toleranciaCorte}
                  onChange={(e) => setToleranciaCorte(parseFloat(e.target.value))}
                />
              </div>

              <label className="studio-checkbox-rotulo">
                <input
                  type="checkbox"
                  className="studio-checkbox"
                  checked={espelharPose}
                  onChange={(e) => setEspelharPose(e.target.checked)}
                />
                Espelhar Pose (Esq / Dir)
              </label>
            </div>
          )}
        </aside>

        {/* ── VIEWPORT 3D CENTRAL ── */}
        <main className="studio-viewport-coluna">
          {/* Toolbar Superior do Viewport */}
          <div className="studio-viewport-topo">
            <div className="studio-grupo-controles-3d">
              <button
                className={`studio-btn-3d ${exibirOssos ? "ativo" : ""}`}
                onClick={() => setExibirOssos(!exibirOssos)}
              >
                {exibirOssos ? "☑ Exibir Ossos" : "☐ Exibir Ossos"}
              </button>
              <button className="studio-btn-3d" onClick={() => aplicarRepousoCanonico()}>
                Restaurar Canônico
              </button>
              <button
                className={`studio-btn-3d ${timelineAtiva ? "ativo" : ""}`}
                onClick={() => setTimelineAtiva(!timelineAtiva)}
              >
                {timelineAtiva ? "☑ Dope Sheet" : "☐ Dope Sheet"}
              </button>
              <button
                className={`studio-btn-3d ${cenarioCasaAtivo ? "ativo" : ""}`}
                onClick={() => setCenarioCasaAtivo(!cenarioCasaAtivo)}
                title="Alterna o fundo entre a Casa da Raven (com hora do dia e iluminação) e o estúdio neutro"
              >
                {cenarioCasaAtivo ? "🏡 Casa ON" : "⬛ Casa OFF"}
              </button>
            </div>

            {/* Cubo de Navegação Angular */}
            <div className="studio-cubo-navegacao">
              <button className="studio-cubo-btn" onClick={() => posicionarCamera([0, 1.15, 2.35], [0, 0.95, 0])}>
                F
              </button>
              <button className="studio-cubo-btn" onClick={() => posicionarCamera([0, 2.4, 0.01], [0, 0.95, 0])}>
                T
              </button>
              <button className="studio-cubo-btn" onClick={() => posicionarCamera([2.35, 1.15, 0], [0, 0.95, 0])}>
                D
              </button>
              <button className="studio-cubo-btn" onClick={() => posicionarCamera([-2.35, 1.15, 0], [0, 0.95, 0])}>
                E
              </button>
              <button className="studio-cubo-btn" onClick={() => posicionarCamera([0, 1.15, -2.35], [0, 0.95, 0])}>
                C
              </button>
              <button className="studio-cubo-btn" onClick={() => posicionarCamera([1.4, 1.5, 1.8], [0, 0.95, 0])}>
                3D
              </button>
            </div>
          </div>

          {/* Barra Flutuante de Reprodução de Animações (Player) */}
          {clipCarregado?.animada && (
            <div className="studio-player-barra">
              <button
                className="studio-player-btn"
                onClick={alternarReproducaoAnimacao}
                title={animando ? "Pausar para esculpir pose" : "Reproduzir animação"}
              >
                {animando ? "⏸" : "▶"}
              </button>
              <div className="studio-player-info">
                <span className="studio-player-tag">ANIM {clipCarregado.duracao.toFixed(1)}s</span>
                <span>{clipCarregado.nome}</span>
              </div>
              <button
                className="studio-player-btn"
                style={{ width: 22, height: 22, fontSize: 10 }}
                onClick={() => {
                  pararAnimacaoParaAjusteManual()
                  setClipCarregado(null)
                  aplicarRepousoCanonico()
                }}
                title="Parar e voltar ao repouso"
              >
                ⏹
              </button>
            </div>
          )}

          {/* Canvas WebGL Three.js */}
          <div
            ref={container3dRef}
            className={"studio-viewport-canvas-container" + (cenarioCasaAtivo ? " avatar" : "")}
            style={cenarioCasaAtivo ? estiloFundoStudio : undefined}
          />

          {/* ────────────────── FASE 2: DOPE SHEET TÁTICA / LINHA DO TEMPO ────────────────── */}
          {timelineAtiva && (
            <div className="studio-timeline-dock">
              {/* Linha 1: Controles de Transporte e Ações */}
              <div className="studio-timeline-topo">
                <div className="studio-timeline-transport">
                  <button
                    className="studio-transport-btn"
                    title="Voltar ao início (0.0s)"
                    onClick={() => pularParaTempo(0)}
                  >
                    ⏮
                  </button>
                  <button
                    className="studio-transport-btn"
                    title="Keyframe anterior"
                    onClick={() => pularParaKeyframeVizinho("anterior")}
                  >
                    ◀
                  </button>
                  <button
                    className={`studio-transport-btn play-btn ${reproduzindoTimeline ? "ativo" : ""}`}
                    title={reproduzindoTimeline ? "Pausar (Espaço)" : "Reproduzir (Espaço)"}
                    onClick={alternarReproducaoTimeline}
                  >
                    {reproduzindoTimeline ? "⏸" : "▶"}
                  </button>
                  <button
                    className="studio-transport-btn"
                    title="Próximo keyframe"
                    onClick={() => pularParaKeyframeVizinho("proximo")}
                  >
                    ▶
                  </button>
                  <button
                    className={`studio-transport-btn ${loopTimeline ? "ativo" : ""}`}
                    title={loopTimeline ? "Loop ativado" : "Loop desativado"}
                    onClick={() => setLoopTimeline(!loopTimeline)}
                  >
                    🔁
                  </button>

                  <div className="studio-timeline-tempo-display">
                    {tempoAtualTimeline.toFixed(2)}s / {duracaoTimeline.toFixed(1)}s
                  </div>
                </div>

                <div className="studio-timeline-acoes">
                  <button
                    className="studio-btn-keyframe-gravar"
                    title="Gravar pose e face atuais neste instante (Atalho: K)"
                    onClick={gravarKeyframeNoTempoAtual}
                  >
                    ◆ Gravar Keyframe
                  </button>
                  <button
                    className="studio-btn-keyframe-del"
                    disabled={!keyframeSelecionadoId}
                    title="Excluir keyframe selecionado"
                    onClick={removerKeyframeSelecionado}
                  >
                    Excluir
                  </button>
                  <button
                    className="studio-transport-btn"
                    style={{ width: "auto", padding: "0 8px", fontSize: 10 }}
                    title="Limpar todos os keyframes da timeline"
                    onClick={limparTimeline}
                  >
                    Limpar
                  </button>
                  <select
                    className="studio-timeline-duracao-select"
                    value={duracaoTimeline}
                    onChange={(e) => setDuracaoTimeline(parseFloat(e.target.value))}
                    title="Duração total da animação"
                  >
                    <option value={1.0}>1.0s</option>
                    <option value={2.0}>2.0s</option>
                    <option value={3.0}>3.0s</option>
                    <option value={4.0}>4.0s</option>
                    <option value={5.0}>5.0s</option>
                    <option value={8.0}>8.0s</option>
                    <option value={10.0}>10.0s</option>
                  </select>
                </div>
              </div>

              {/* Linha 2: Régua e Pista com Agulha e Diamantes */}
              <div
                ref={trackCaixaRef}
                className="studio-timeline-track-caixa"
                onClick={aoClicarNaPistaTimeline}
              >
                {/* Régua graduada */}
                <div className="studio-timeline-regua">
                  <span>0.0s</span>
                  <span>{(duracaoTimeline * 0.25).toFixed(1)}s</span>
                  <span>{(duracaoTimeline * 0.5).toFixed(1)}s</span>
                  <span>{(duracaoTimeline * 0.75).toFixed(1)}s</span>
                  <span>{duracaoTimeline.toFixed(1)}s</span>
                </div>

                {/* Pista e Marcadores */}
                <div className="studio-timeline-corpo-pista">
                  {keyframesTimeline.map((kf) => {
                    const pct = Math.max(0, Math.min(100, (kf.tempo / duracaoTimeline) * 100))
                    const sel = kf.id === keyframeSelecionadoId
                    return (
                      <div
                        key={kf.id}
                        className={`studio-keyframe-marcador ${sel ? "selecionado" : ""}`}
                        style={{ left: `${pct}%` }}
                        title={`Keyframe em ${kf.tempo.toFixed(2)}s`}
                        onClick={(e) => {
                          e.stopPropagation()
                          selecionarKeyframe(kf)
                        }}
                      />
                    )
                  })}

                  {/* Agulha de Scrubber */}
                  <div
                    className="studio-timeline-agulha"
                    style={{ left: `${Math.max(0, Math.min(100, (tempoAtualTimeline / duracaoTimeline) * 100))}%` }}
                  >
                    <div className="studio-timeline-agulha-cabeca" />
                  </div>
                </div>
              </div>

              {/* Linha 3: Chips de Acesso Rápido a Keyframes gravados */}
              {keyframesTimeline.length > 0 && (
                <div className="studio-keyframes-chips-faixa">
                  {keyframesTimeline.map((kf, i) => (
                    <button
                      key={kf.id}
                      className={`studio-kf-chip ${kf.id === keyframeSelecionadoId ? "ativo" : ""}`}
                      onClick={() => selecionarKeyframe(kf)}
                    >
                      <span className="studio-kf-chip-icone">◆</span>
                      <span>K{i + 1}: {kf.tempo.toFixed(2)}s</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Atalhos Rápidos de Enquadramento */}
          <div className="studio-viewport-rodape-atalhos">
            <button
              className="studio-btn-3d"
              onClick={() => posicionarCamera([0, 1.35, 0.75], [0, 1.32, 0])}
            >
              Rosto
            </button>
            <button
              className="studio-btn-3d"
              onClick={() => posicionarCamera([0, 1.15, 1.5], [0, 1.05, 0])}
            >
              Torso
            </button>
            <button
              className="studio-btn-3d"
              onClick={() => posicionarCamera([0, 1.0, 2.4], [0, 0.9, 0])}
            >
              Corpo Inteiro
            </button>
          </div>
        </main>

        {/* ── PAINEL DIREITO: ABAS & CONTROLES DE POSING ── */}
        <aside className="studio-painel-dir">
          <div className="studio-abas-cabecalho">
            <button
              className={`studio-aba-btn ${abaAtiva === "predefinicoes" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("predefinicoes")}
            >
              Predefinições
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "juntas" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("juntas")}
            >
              Juntas
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "expressoes" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("expressoes")}
            >
              Face & FACS
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "fisica" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("fisica")}
            >
              Física & Vento
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "palco" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("palco")}
            >
              Palco & Voz
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "exportar" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("exportar")}
            >
              Exportar
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "curadoria" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("curadoria")}
            >
              Curadoria
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "atelier" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("atelier")}
              title="Atelier VRM: Roupas, Moldes UV (Camiseta/Shorts), Pele Limpa e Reinjeção RGBA"
            >
              🧵 Atelier
            </button>
            <button
              className={`studio-aba-btn ${abaAtiva === "fundo" ? "ativa" : ""}`}
              onClick={() => setAbaAtiva("fundo")}
              title="Cenário & Fundo: Atmosferas das 4 Horas, Parallax de Câmara e Upload de Imagens"
            >
              🖼️ Fundo
            </button>
          </div>

          <div className="studio-aba-conteudo">
            {/* ── ABA 1: PREDEFINIÇÕES ── */}
            {abaAtiva === "predefinicoes" && (
              <>
                <div>
                  <div className="studio-painel-secao-titulo">Simetria de Aplicação</div>
                  <div className="studio-seletor-lado">
                    <button
                      className={`studio-seletor-lado-btn ${ladoSimetria === "left" ? "ativo" : ""}`}
                      onClick={() => setLadoSimetria("left")}
                    >
                      Esquerda
                    </button>
                    <button
                      className={`studio-seletor-lado-btn ${ladoSimetria === "right" ? "ativo" : ""}`}
                      onClick={() => setLadoSimetria("right")}
                    >
                      Direita
                    </button>
                    <button
                      className={`studio-seletor-lado-btn ${ladoSimetria === "both" ? "ativo" : ""}`}
                      onClick={() => setLadoSimetria("both")}
                    >
                      Ambos
                    </button>
                  </div>
                </div>

                {/* Gestos das Mãos */}
                <div>
                  <div className="studio-painel-secao-titulo">Gesto das Mãos</div>
                  <div className="studio-grade-botoes">
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("relaxed")}>
                      <span className="preset-icone">✋</span>
                      <span>Relaxada</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("fist")}>
                      <span className="preset-icone">✊</span>
                      <span>Punho Fechado</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("open")}>
                      <span className="preset-icone">🖐</span>
                      <span>Mão Aberta</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("peace")}>
                      <span className="preset-icone">✌</span>
                      <span>Paz e Amor (V)</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("point")}>
                      <span className="preset-icone">☝</span>
                      <span>Apontar</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("ok")}>
                      <span className="preset-icone">👌</span>
                      <span>OK</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("catpaw")}>
                      <span className="preset-icone">🐾</span>
                      <span>Patinha Felina</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetMaoUI("heart")}>
                      <span className="preset-icone">🫰</span>
                      <span>Coração com Dedos</span>
                    </button>
                  </div>
                </div>

                {/* Poses dos Braços */}
                <div>
                  <div className="studio-painel-secao-titulo">Posição dos Braços</div>
                  <div className="studio-grade-botoes">
                    <button className="studio-preset-card" onClick={() => aplicarPresetBracos("chinRest")}>
                      <span className="preset-icone">🤔</span>
                      <span>Mão no Queixo</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetBracos("faceSide")}>
                      <span className="preset-icone">✌</span>
                      <span>Paz no Rosto</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetBracos("handOnHip")}>
                      <span className="preset-icone">🥋</span>
                      <span>Mãos na Cintura</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetBracos("handOnChest")}>
                      <span className="preset-icone">💖</span>
                      <span>Mão no Peito</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetBracos("cruzados")}>
                      <span className="preset-icone">🙅</span>
                      <span>Braços Cruzados</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetBracos("reverencia")}>
                      <span className="preset-icone">🙇</span>
                      <span>Reverência</span>
                    </button>
                  </div>
                </div>

                {/* Cabeça & Tronco */}
                <div>
                  <div className="studio-painel-secao-titulo">Cabeça & Tronco</div>
                  <div className="studio-grade-botoes">
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("inclinar_esq")}>
                      <span>Inclinar Cabeça (E)</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("inclinar_dir")}>
                      <span>Inclinar Cabeça (D)</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("olhar_cima")}>
                      <span>Olhar para Cima</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("olhar_baixo")}>
                      <span>Olhar para Baixo</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("lookBack")}>
                      <span>Olhar para Trás</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("estufar_peito")}>
                      <span>Estufar Peito</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("dar_ombros")}>
                      <span>Dar de Ombros</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("curvar_ombros")}>
                      <span>Curvar Ombros</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetCabecaTronco("lean")}>
                      <span>Inclinar Tronco</span>
                    </button>
                  </div>
                </div>

                {/* Pernas & Postura */}
                <div>
                  <div className="studio-painel-secao-titulo">Pernas & Postura</div>
                  <div className="studio-grade-botoes">
                    <button className="studio-preset-card" onClick={() => aplicarPresetPernas("contrapposto")}>
                      <span>Peso numa Perna</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetPernas("kneesIn")}>
                      <span>Joelhos para Dentro</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetPernas("kneeBend")}>
                      <span>Joelhos Dobrados</span>
                    </button>
                    <button className="studio-preset-card" onClick={() => aplicarPresetPernas("tiptoe")}>
                      <span>Ponta dos Pés</span>
                    </button>
                  </div>
                </div>

                {/* ── FASE 4: ANCORAGEM DE SOLO & PERNAS (FOOT IK) ── */}
                <div style={{ marginTop: 14 }}>
                  <div className="studio-painel-secao-titulo">
                    <span>Ancoragem de Solo & Pernas (Foot IK)</span>
                  </div>

                  <label className="studio-checkbox-rotulo" style={{ marginBottom: 10 }}>
                    <input
                      type="checkbox"
                      className="studio-checkbox"
                      checked={footIKAtivo}
                      onChange={(e) => {
                        setFootIKAtivo(e.target.checked)
                        if (e.target.checked) aplicarOffsetHips(alturaHipsOffset)
                      }}
                    />
                    Ativar Foot Snapping (Trava de Solo)
                  </label>

                  {/* Slider de Altura do Quadril */}
                  <div className="studio-campo-slider">
                    <div className="studio-campo-slider-topo">
                      <span>Altura do Quadril (Hips)</span>
                      <span>
                        {alturaHipsOffset >= 0
                          ? `+${alturaHipsOffset.toFixed(2)}m`
                          : `${alturaHipsOffset.toFixed(2)}m`}
                      </span>
                    </div>
                    <input
                      type="range"
                      className="studio-slider"
                      min="-0.45"
                      max="0.05"
                      step="0.01"
                      value={alturaHipsOffset}
                      onChange={(e) => aplicarOffsetHips(parseFloat(e.target.value))}
                    />
                  </div>

                  {/* Posturas Rápidas de Base */}
                  <div className="studio-grade-botoes" style={{ marginTop: 8 }}>
                    <button
                      className={`studio-preset-card ${Math.abs(alturaHipsOffset) < 0.02 ? "ativo" : ""}`}
                      onClick={() => aplicarOffsetHips(0.0)}
                    >
                      <span>🧍 Em Pé</span>
                    </button>
                    <button
                      className={`studio-preset-card ${Math.abs(alturaHipsOffset - -0.12) < 0.03 ? "ativo" : ""}`}
                      onClick={() => aplicarOffsetHips(-0.12)}
                    >
                      <span>🥋 Prontidão</span>
                    </button>
                    <button
                      className={`studio-preset-card ${Math.abs(alturaHipsOffset - -0.25) < 0.03 ? "ativo" : ""}`}
                      onClick={() => aplicarOffsetHips(-0.25)}
                    >
                      <span>🧎 Semi-Agachada</span>
                    </button>
                    <button
                      className={`studio-preset-card ${Math.abs(alturaHipsOffset - -0.42) < 0.03 ? "ativo" : ""}`}
                      onClick={() => aplicarOffsetHips(-0.42)}
                    >
                      <span>🧘 Reverência</span>
                    </button>
                  </div>

                  {/* Toggles de Pés Individuais */}
                  <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
                    <label className="studio-checkbox-rotulo" style={{ fontSize: 10 }}>
                      <input
                        type="checkbox"
                        className="studio-checkbox"
                        checked={travarPeEsq}
                        onChange={(e) => {
                          setTravarPeEsq(e.target.checked)
                          aplicarOffsetHips(alturaHipsOffset)
                        }}
                      />
                      Travar Pé (E)
                    </label>
                    <label className="studio-checkbox-rotulo" style={{ fontSize: 10 }}>
                      <input
                        type="checkbox"
                        className="studio-checkbox"
                        checked={travarPeDir}
                        onChange={(e) => {
                          setTravarPeDir(e.target.checked)
                          aplicarOffsetHips(alturaHipsOffset)
                        }}
                      />
                      Travar Pé (D)
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* ── ABA 2: AJUSTAR JUNTAS (BONE LOCKING) ── */}
            {abaAtiva === "juntas" && (
              <div className="studio-juntas-lista">
                {JUNTAS_STUDIO.map((j) => {
                  const rot = rotacoesJuntas[j.id] || { x: 0, y: 0, z: 0 }
                  const trancada = !!juntasTrancadas[j.id]
                  const selecionada = juntaSelecionada === j.id

                  return (
                    <div
                      key={j.id}
                      className={`studio-junta-card ${selecionada ? "selecionada" : ""}`}
                    >
                      <div className="studio-junta-topo">
                        <span className="studio-junta-nome">{j.nomePt}</span>
                        <div className="studio-junta-acoes">
                          <button
                            className={`studio-btn-cadeado ${trancada ? "trancado" : ""}`}
                            title={trancada ? "Junta Trancada (ignora IA)" : "Junta Livre"}
                            onClick={() => alternarTravaJunta(j.id)}
                          >
                            {trancada ? "🔒" : "🔓"}
                          </button>
                          <button
                            className={`studio-btn-selecionar-junta ${selecionada ? "ativo" : ""}`}
                            onClick={() => selecionarJunta(j.id)}
                          >
                            {selecionada ? "Gizmo 3D Ativo" : "Selecionar"}
                          </button>
                        </div>
                      </div>

                      {/* Sliders X, Y, Z */}
                      <div className="studio-eixos-grid">
                        <div className="studio-eixo-item">
                          <div className="studio-eixo-rotulo">
                            <span>X</span>
                            <span>{rot.x}°</span>
                          </div>
                          <input
                            type="range"
                            className="studio-slider"
                            min="-180"
                            max="180"
                            value={rot.x}
                            disabled={trancada}
                            onChange={(e) => aplicarRotacaoSlider(j.id, "x", parseInt(e.target.value))}
                          />
                        </div>
                        <div className="studio-eixo-item">
                          <div className="studio-eixo-rotulo">
                            <span>Y</span>
                            <span>{rot.y}°</span>
                          </div>
                          <input
                            type="range"
                            className="studio-slider"
                            min="-180"
                            max="180"
                            value={rot.y}
                            disabled={trancada}
                            onChange={(e) => aplicarRotacaoSlider(j.id, "y", parseInt(e.target.value))}
                          />
                        </div>
                        <div className="studio-eixo-item">
                          <div className="studio-eixo-rotulo">
                            <span>Z</span>
                            <span>{rot.z}°</span>
                          </div>
                          <input
                            type="range"
                            className="studio-slider"
                            min="-180"
                            max="180"
                            value={rot.z}
                            disabled={trancada}
                            onChange={(e) => aplicarRotacaoSlider(j.id, "z", parseInt(e.target.value))}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* ── ABA 3: FASE 1: FACE & MORPHS FACS ── */}
            {abaAtiva === "expressoes" && (
              <div className="studio-expressao-secao">
                <div className="studio-expressao-atalhos">
                  <button
                    className="studio-btn-secundario"
                    style={{ flex: 1 }}
                    onClick={() => posicionarCamera([0, 1.35, 0.75], [0, 1.32, 0])}
                  >
                    🔍 Focar no Rosto
                  </button>
                  <button
                    className="studio-btn-secundario"
                    style={{ flex: 1, borderColor: "#d9383a" }}
                    onClick={resetarFace}
                  >
                    Face Neutra
                  </button>
                  <button
                    className="studio-btn-secundario"
                    style={{ flex: 1, borderColor: "#c9a227" }}
                    onClick={exportarExpressoes}
                    title="Descarrega as expressões do estúdio em JSON; o injetor funde-as no VRM"
                  >
                    Exportar Expressões
                  </button>
                </div>

                {/* 1. O que o VRoid realmente tem: seis presets. */}
                <div>
                  <div className="studio-painel-secao-titulo">
                    <span>Presets do VRoid (6) — edita-se no VRoid</span>
                  </div>
                  <div className="studio-grid-expressoes">
                    {PRESETS_EMOCIONAIS.map((preset) => {
                      const { rotulo, icone } = ROTULOS_PRESET[preset] ?? {
                        rotulo: preset,
                        icone: "•",
                      }
                      return (
                        <button
                          key={preset}
                          className={`studio-expressao-card ${estadoFacialAtivo === preset ? "ativa" : ""}`}
                          onClick={() => aplicarPresetDoVroid(preset)}
                          title={`preset ${preset} do VRM`}
                        >
                          <span className="exp-icone">{icone}</span>
                          <span>{rotulo}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 2. As 24 expressões da Raven, injetadas no VRM. */}
                <div>
                  <div className="studio-painel-secao-titulo">
                    <span>Expressões da Raven ({NOMES_ESTADO_VRM.length}) — vivem no VRM</span>
                  </div>
                  <div className="studio-grid-expressoes">
                    {NOMES_ESTADO_VRM.map((id) => {
                      const { rotulo, icone } = rotuloDoEstado(id)
                      const editada = Boolean(expressoesCustom[id])
                      return (
                        <button
                          key={id}
                          className={`studio-expressao-card ${estadoFacialAtivo === id ? "ativa" : ""}`}
                          onClick={() => aplicarEstadoFacial(id)}
                          title={`preset de origem: ${presetDoEstado(id)}${editada ? " · alterações por guardar no VRM" : ""}`}
                        >
                          <span className="exp-icone">{icone}</span>
                          <span>
                            {rotulo}
                            {editada ? " •" : ""}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 2b. O que o VRM traz além dos 24 — a gaveta "ensaio" da
                    consola lista isto; o estúdio também, para ser o espelho. */}
                {extrasVrm.length ? (
                  <div>
                    <div className="studio-painel-secao-titulo">
                      <span>Do VRM ({extrasVrm.length})</span>
                    </div>
                    <div className="studio-grid-expressoes">
                      {extrasVrm.map((id) => (
                        <button
                          key={id}
                          className={`studio-expressao-card ${estadoFacialAtivo === id ? "ativa" : ""}`}
                          onClick={() => aplicarEstadoFacial(id)}
                          title="expressão própria do VRM (não é um dos 24 canónicos)"
                        >
                          <span className="exp-icone">◆</span>
                          <span>{id}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* 3. Guardar: vazio = sobre a expressão ativa; com nome = nova. */}
                <div>
                  <div className="studio-painel-secao-titulo">
                    <span>Guardar alterações</span>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <input
                      type="text"
                      value={nomeNovaExpressao}
                      onChange={(e) => setNomeNovaExpressao(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") guardarExpressaoAtual()
                      }}
                      placeholder={`vazio = guardar em ${estadoFacialAtivo || "…"} · ou nome novo`}
                      maxLength={40}
                      style={{
                        flex: "1 1 220px",
                        minWidth: 160,
                        padding: "7px 9px",
                        borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.16)",
                        background: "#0c0b09",
                        color: "inherit",
                        font: "inherit",
                      }}
                    />
                    <button className="studio-btn-secundario" onClick={guardarExpressaoAtual}>
                      Guardar
                    </button>
                  </div>
                  {avisoExpressao ? (
                    <p style={{ margin: "4px 0 0", fontSize: 12, opacity: 0.8 }}>
                      {avisoExpressao}
                    </p>
                  ) : null}
                  {(() => {
                    const minhas = Object.keys(expressoesCustom)
                      .filter((n) => !NOMES_ESTADO_VRM.includes(n))
                      .sort()
                    if (!minhas.length) return null
                    return (
                      <div className="studio-grid-expressoes" style={{ marginTop: 8 }}>
                        {minhas.map((nome) => (
                          <button
                            key={nome}
                            className={`studio-expressao-card ${estadoFacialAtivo === nome ? "ativa" : ""}`}
                            onClick={() => aplicarExpressaoCustom(nome, expressoesCustom[nome])}
                            onDoubleClick={() => {
                              setExpressoesCustom((prev) => {
                                const copia = { ...prev }
                                delete copia[nome]
                                return copia
                              })
                              setAvisoExpressao(`removida: ${nome}`)
                            }}
                            title="clique para aplicar; duplo clique remove"
                          >
                            <span className="exp-icone">✚</span>
                            <span>{nome}</span>
                          </button>
                        ))}
                      </div>
                    )
                  })()}
                </div>

                {/* Controles Finos FACS */}
                <div className="studio-painel-secao-titulo" style={{ marginTop: 6 }}>
                  <span>Controles Finos FACS</span>
                </div>

                {/* Sobrancelhas */}
                <div className="studio-morph-grupo">
                  <div className="studio-morph-grupo-titulo">Sobrancelhas</div>
                  {MORPHS_FACS_FINOS.sobrancelhas.map((m) => {
                    const val = valoresMorphs[m.id] ?? 0
                    return (
                      <div key={m.id} className="studio-morph-item">
                        <div className="studio-morph-item-topo">
                          <span>{m.rotulo}</span>
                          <span>{Math.round(val * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          className="studio-slider"
                          min="0"
                          max="1"
                          step="0.05"
                          value={val}
                          onChange={(e) => aplicarMorphIndividual(m.id, parseFloat(e.target.value))}
                        />
                      </div>
                    )
                  })}
                </div>

                {/* Olhos */}
                <div className="studio-morph-grupo">
                  <div className="studio-morph-grupo-titulo">Olhos & Olhar</div>
                  {MORPHS_FACS_FINOS.olhos.map((m) => {
                    const val = valoresMorphs[m.id] ?? 0
                    return (
                      <div key={m.id} className="studio-morph-item">
                        <div className="studio-morph-item-topo">
                          <span>{m.rotulo}</span>
                          <span>{Math.round(val * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          className="studio-slider"
                          min="0"
                          max="1"
                          step="0.05"
                          value={val}
                          onChange={(e) => aplicarMorphIndividual(m.id, parseFloat(e.target.value))}
                        />
                      </div>
                    )
                  })}
                </div>

                {/* Boca */}
                <div className="studio-morph-grupo">
                  <div className="studio-morph-grupo-titulo">Boca & Lábios</div>
                  {MORPHS_FACS_FINOS.boca.map((m) => {
                    const val = valoresMorphs[m.id] ?? 0
                    return (
                      <div key={m.id} className="studio-morph-item">
                        <div className="studio-morph-item-topo">
                          <span>{m.rotulo}</span>
                          <span>{Math.round(val * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          className="studio-slider"
                          min="0"
                          max="1"
                          step="0.05"
                          value={val}
                          onChange={(e) => aplicarMorphIndividual(m.id, parseFloat(e.target.value))}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ── ABA: FÍSICA & VENTO DO VAZIO (FASE 5) ── */}
            {abaAtiva === "fisica" && (
              <div>
                <div className="studio-painel-secao-titulo">Vento Dinâmico do Vazio</div>
                <label className="studio-checkbox-rotulo" style={{ marginBottom: 12 }}>
                  <input
                    type="checkbox"
                    className="studio-checkbox"
                    checked={configVento.ativo}
                    onChange={(e) => setConfigVento((prev) => ({ ...prev, ativo: e.target.checked }))}
                  />
                  <span>Ativar Vento Dinâmico nos Cabelos e Tecidos</span>
                </label>

                <div className="studio-painel-secao-subtitulo">Predefinições de Vento</div>
                <div className="studio-vento-grid">
                  {(["calmaria", "brisa", "frontal", "tempestade", "ascensao"] as const).map((preset) => (
                    <button
                      key={preset}
                      className={`studio-vento-preset-btn ${presetVentoEscolhido === preset ? "ativo" : ""}`}
                      onClick={() => aplicarPresetVento(preset)}
                    >
                      {preset === "calmaria" && "🍃 Calmaria"}
                      {preset === "brisa" && "💨 Brisa Suave"}
                      {preset === "frontal" && "🌪️ Vento Frontal"}
                      {preset === "tempestade" && "⚡ Tempestade"}
                      {preset === "ascensao" && "🌌 Ascensão"}
                    </button>
                  ))}
                </div>

                <div className="studio-painel-secao-subtitulo" style={{ marginTop: 14 }}>
                  Parâmetros de Ventania
                </div>
                <div className="studio-sliders-lista">
                  <div className="studio-slider-item">
                    <div className="studio-slider-topo">
                      <span>Direção Polar (Azimute):</span>
                      <span className="valor">{configVento.azimuteGraus.toFixed(0)}°</span>
                    </div>
                    <input
                      type="range"
                      className="studio-slider"
                      min="-180"
                      max="180"
                      step="5"
                      value={configVento.azimuteGraus}
                      onChange={(e) => {
                        setPresetVentoEscolhido("custom")
                        setConfigVento((prev) => ({ ...prev, azimuteGraus: parseFloat(e.target.value) }))
                      }}
                    />
                  </div>

                  <div className="studio-slider-item">
                    <div className="studio-slider-topo">
                      <span>Elevação Vertical:</span>
                      <span className="valor">{configVento.elevacaoGraus.toFixed(0)}°</span>
                    </div>
                    <input
                      type="range"
                      className="studio-slider"
                      min="-60"
                      max="60"
                      step="5"
                      value={configVento.elevacaoGraus}
                      onChange={(e) => {
                        setPresetVentoEscolhido("custom")
                        setConfigVento((prev) => ({ ...prev, elevacaoGraus: parseFloat(e.target.value) }))
                      }}
                    />
                  </div>

                  <div className="studio-slider-item">
                    <div className="studio-slider-topo">
                      <span>Intensidade do Vento:</span>
                      <span className="valor">{configVento.intensidade.toFixed(1)} m/s</span>
                    </div>
                    <input
                      type="range"
                      className="studio-slider"
                      min="0"
                      max="5"
                      step="0.1"
                      value={configVento.intensidade}
                      onChange={(e) => {
                        setPresetVentoEscolhido("custom")
                        setConfigVento((prev) => ({ ...prev, intensidade: parseFloat(e.target.value) }))
                      }}
                    />
                  </div>

                  <div className="studio-slider-item">
                    <div className="studio-slider-topo">
                      <span>Turbulência / Rajadas:</span>
                      <span className="valor">{configVento.turbulencia.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      className="studio-slider"
                      min="0"
                      max="1"
                      step="0.05"
                      value={configVento.turbulencia}
                      onChange={(e) => {
                        setPresetVentoEscolhido("custom")
                        setConfigVento((prev) => ({ ...prev, turbulencia: parseFloat(e.target.value) }))
                      }}
                    />
                  </div>
                </div>

                {/* Congelamento / Bake da Física */}
                <div className="studio-congelar-caixa">
                  <div className="studio-congelar-status">
                    <span>{fisicaCongelada ? "❄️ Física Congelada (Bake Ativo)" : "🌊 Dinâmica Livre"}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      className="studio-btn-secundario"
                      style={{ flex: 1, borderColor: "#38bdf8", color: "#38bdf8" }}
                      onClick={congelarFisica}
                    >
                      ❄️ Congelar Física (Bake)
                    </button>
                    <button
                      className="studio-btn-secundario"
                      style={{ flex: 1 }}
                      onClick={descongelarFisica}
                      disabled={!fisicaCongelada}
                    >
                      🔄 Descongelar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── ABA: PALCO VIVO & VOZ SINCRONIZADA (FASE 6 & 7) ── */}
            {abaAtiva === "palco" && (
              <div>
                <div className="studio-painel-secao-titulo">Ensaio de Palco Vivo (TTS & Visemas)</div>
                <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>
                  Insira o texto para que a Raven declame com voz neural Dora e sincronização labial (FFT).
                  Suporta gatilhos como <code style={{ color: "#00f3ff" }}>[ANIM:saudacao]</code> ou <code style={{ color: "#c9a227" }}>[POSTURA:...]</code>.
                </div>

                <textarea
                  className="studio-palco-textarea"
                  value={textoEnsaio}
                  onChange={(e) => setTextoEnsaio(e.target.value)}
                  placeholder="Escreva a fala de ensaio..."
                />

                <div className="studio-palco-acoes">
                  <button
                    className="studio-btn-falar"
                    onClick={() => void executarEnsaioDePalco()}
                    disabled={falandoAoVivo || !textoEnsaio.trim()}
                  >
                    {falandoAoVivo ? "🗣️ Declamando..." : "🗣️ Ensaiar Fala (TTS + Visemas)"}
                  </button>
                  <button
                    className="studio-btn-parar-fala"
                    onClick={interromperEnsaioDePalco}
                    disabled={!falandoAoVivo}
                  >
                    ⏹️ Parar
                  </button>
                </div>

                <div className="studio-visemas-meter">
                  <span style={{ fontSize: 10, color: "#9ca3af" }}>Visemas (FFT):</span>
                  <div className="studio-meter-barra">
                    <div
                      ref={medidorVozRef}
                      className="studio-meter-progresso"
                      style={{ width: "0%" }}
                    />
                  </div>
                  <label className="studio-checkbox-rotulo" style={{ margin: 0, fontSize: 10 }}>
                    <input
                      type="checkbox"
                      className="studio-checkbox"
                      checked={visemasAtivos}
                      onChange={(e) => setVisemasAtivos(e.target.checked)}
                    />
                    Lip-Sync
                  </label>
                </div>

                {/* Síntese Motora Generativa (Fase 7) */}
                <div className="studio-painel-secao-titulo" style={{ marginTop: 18 }}>
                  ⚡ Síntese Motora Generativa (Text-to-Pose)
                </div>
                <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>
                  Manifeste posturas complexas no esqueleto 3D a partir de linguagem natural descritiva.
                </div>

                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  <input
                    type="text"
                    className="studio-input-texto"
                    style={{ flex: 1 }}
                    placeholder="ex: Raven confiante de mãos na cintura"
                    value={promptSintese}
                    onChange={(e) => setPromptSintese(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") executarSinteseMotora()
                    }}
                  />
                  <button
                    className="studio-btn-primario"
                    style={{ padding: "0 14px", height: 32 }}
                    onClick={() => executarSinteseMotora()}
                    disabled={sintetizando || !promptSintese.trim()}
                  >
                    {sintetizando ? "⚡..." : "⚡ Sintetizar"}
                  </button>
                </div>

                <div className="studio-painel-secao-subtitulo">Arquétipos Rápidos</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 4 }}>
                  <button
                    className="studio-btn-secundario"
                    onClick={() => executarSinteseMotora("Raven soberana com as mãos na cintura e cabeça erguida")}
                  >
                    👑 Soberana
                  </button>
                  <button
                    className="studio-btn-secundario"
                    onClick={() => executarSinteseMotora("Raven pensativa com a mão no queixo e olhar baixo")}
                  >
                    🤔 Pensativa
                  </button>
                  <button
                    className="studio-btn-secundario"
                    onClick={() => executarSinteseMotora("Guarda tática de combate em alerta pronta para lutar")}
                  >
                    ⚔️ Guarda Tática
                  </button>
                  <button
                    className="studio-btn-secundario"
                    onClick={() => executarSinteseMotora("Reverência solene e respeitosa perante a corte")}
                  >
                    🙇 Reverência
                  </button>
                  <button
                    className="studio-btn-secundario"
                    onClick={() => executarSinteseMotora("Agonia visceral e horror perante a imensidão do Vazio")}
                  >
                    😱 Horror Cósmico
                  </button>
                  <button
                    className="studio-btn-secundario"
                    onClick={() => executarSinteseMotora("Vitória com sinal da paz e sorriso sereno")}
                  >
                    ✌️ Vitória
                  </button>
                </div>

                {ultimaManifestacao && (
                  <div
                    className="studio-alerta-sucesso"
                    style={{ marginTop: 10, background: "rgba(0, 243, 255, 0.08)", borderColor: "#00f3ff", color: "#67e8f9" }}
                  >
                    <strong>{ultimaManifestacao.intencaoDetectada}:</strong> {ultimaManifestacao.descricao}
                  </div>
                )}
              </div>
            )}

            {/* ── ABA 4: EXPORTAR (BATISMO COGNITIVO COM FACE) ── */}
            {abaAtiva === "exportar" && (
              <div className="studio-exportar-bloco">
                <div className="studio-campo-texto">
                  <label>Identificador Técnico (ID)</label>
                  <input
                    type="text"
                    className="studio-input-texto"
                    placeholder="ex: pose_reverencia"
                    value={nomeGesto}
                    onChange={(e) => setNomeGesto(e.target.value)}
                  />
                </div>

                <div className="studio-campo-texto">
                  <label>Intenção / Alma do Movimento</label>
                  <textarea
                    className="studio-textarea-texto"
                    placeholder="ex: Reverência solene ao soberano"
                    value={intencaoGesto}
                    onChange={(e) => setIntencaoGesto(e.target.value)}
                  />
                </div>

                <div className="studio-campo-texto">
                  <label>Gatilhos de Diálogo</label>
                  <input
                    type="text"
                    className="studio-input-texto"
                    placeholder="ex: [ANIM:pose_reverencia], honra, respeito"
                    value={gatilhosGesto}
                    onChange={(e) => setGatilhosGesto(e.target.value)}
                  />
                </div>

                {estadoFacialAtivo && (
                  <div className="studio-alerta-sucesso" style={{ background: "rgba(201, 162, 39, 0.12)", borderColor: "#c9a227", color: "#facc15" }}>
                    🎭 Expressão Facial Ativa: <strong>{estadoFacialAtivo}</strong>
                  </div>
                )}

                {sucessoMsg && <div className="studio-alerta-sucesso">{sucessoMsg}</div>}
                {erroMsg && <div className="studio-alerta-sucesso" style={{ borderColor: "#ef4444", color: "#fca5a5", background: "rgba(239,68,68,0.15)" }}>{erroMsg}</div>}

                <button
                  className="studio-btn-cristalizar"
                  disabled={salvando}
                  onClick={() => void cristalizarNaRaven()}
                >
                  {salvando ? "Cristalizando..." : "✨ Cristalizar na Raven"}
                </button>

                <button className="studio-btn-secundario" onClick={baixarArquivoVrma}>
                  ⬇ Baixar Arquivo .vrma
                </button>
              </div>
            )}

            {/* ── ABA 7: CURADORIA (editar, renomear, apagar) ── */}
            {abaAtiva === "curadoria" && (
              <div className="studio-exportar-bloco">
                <p style={{ marginTop: 0, opacity: 0.8, fontSize: "0.88em" }}>
                  O que já existe: editar a intenção e os gatilhos, renomear ou apagar.
                  A telemetria (usos e maestria) sobrevive a qualquer edição.
                </p>

                <div className="studio-campo-texto">
                  <label>Filtrar gestos</label>
                  <input
                    className="studio-input-texto"
                    placeholder="tag, intenção ou gatilho…"
                    value={filtroCuradoria}
                    onChange={(e) => setFiltroCuradoria(e.target.value)}
                  />
                </div>

                <div
                  style={{
                    maxHeight: 220,
                    overflowY: "auto",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                  }}
                >
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84em" }}>
                    <thead>
                      <tr style={{ textAlign: "left", opacity: 0.7 }}>
                        <th style={{ padding: "6px 8px" }}>Gesto</th>
                        <th style={{ padding: "6px 8px" }}>Intenção</th>
                        <th style={{ padding: "6px 8px" }}>Dur.</th>
                        <th style={{ padding: "6px 8px" }} />
                      </tr>
                    </thead>
                    <tbody>
                      {gestosCuradoria.map((nome) => {
                        const info = catalogoInfo[nome]
                        return (
                          <tr
                            key={nome}
                            style={{
                              borderTop: "1px solid rgba(255,255,255,0.06)",
                              background:
                                gestoEmCuradoria === nome
                                  ? "rgba(0,243,255,0.06)"
                                  : "transparent",
                            }}
                          >
                            <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                              <code>{nome}</code>
                            </td>
                            <td style={{ padding: "6px 8px", opacity: 0.85 }}>
                              {info?.intencao || "—"}
                            </td>
                            <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>
                              {Number(info?.duracao ?? 1).toFixed(2)}s
                            </td>
                            <td style={{ padding: "6px 8px" }}>
                              <button
                                className="studio-btn-secundario"
                                onClick={() => abrirCuradoria(nome)}
                              >
                                Editar
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {gestosCuradoria.length === 0 && (
                    <p style={{ padding: "10px", opacity: 0.7 }}>
                      nenhum gesto corresponde ao filtro.
                    </p>
                  )}
                </div>

                {gestoEmCuradoria && (
                  <>
                    <div className="studio-campo-texto">
                      <label>
                        Identificador (tag) — <code>[ANIM:…]</code>
                      </label>
                      <input
                        className="studio-input-texto"
                        value={curNovoNome}
                        onChange={(e) => setCurNovoNome(e.target.value)}
                      />
                    </div>
                    <div className="studio-campo-texto">
                      <label>Intenção / Significado</label>
                      <textarea
                        className="studio-textarea-texto"
                        rows={2}
                        value={curIntencao}
                        onChange={(e) => setCurIntencao(e.target.value)}
                      />
                    </div>
                    <div className="studio-campo-texto">
                      <label>Gatilhos de Conversa</label>
                      <input
                        className="studio-input-texto"
                        value={curGatilhos}
                        onChange={(e) => setCurGatilhos(e.target.value)}
                      />
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <div className="studio-campo-texto" style={{ flex: 1 }}>
                        <label>Duração (s)</label>
                        <input
                          className="studio-input-texto"
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={curDuracao}
                          onChange={(e) => setCurDuracao(Number(e.target.value))}
                        />
                      </div>
                      <div className="studio-campo-texto" style={{ flex: 1 }}>
                        <label>Hold (s)</label>
                        <input
                          className="studio-input-texto"
                          type="number"
                          step="0.1"
                          min="0"
                          value={curHold}
                          onChange={(e) => setCurHold(Number(e.target.value))}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        className="studio-btn-secundario"
                        onClick={() => void carregarPoseDoCatalogo(gestoEmCuradoria)}
                      >
                        Carregar no corpo
                      </button>
                      <button
                        className="studio-btn-cristalizar"
                        disabled={salvandoCuradoria}
                        onClick={() => void guardarCuradoria()}
                      >
                        {salvandoCuradoria ? "A guardar…" : "Guardar alterações"}
                      </button>
                      <button
                        className="studio-btn-secundario"
                        style={{ borderColor: "#ef4444", color: "#fca5a5" }}
                        disabled={salvandoCuradoria}
                        onClick={() => void apagarCuradoria()}
                      >
                        Apagar
                      </button>
                    </div>
                  </>
                )}

                {feedbackCuradoria && (
                  <div className="studio-alerta-sucesso">{feedbackCuradoria}</div>
                )}
              </div>
            )}

            {/* ── ABA 8: ATELIER VRM (TRAJES, MOLDES UV, PELE LIMPA & RGBA) ── */}
            {abaAtiva === "atelier" && (
              <PainelAtelierVrm vrmRef={vrmRef} modeloVrmAtivo={modeloVrmAtivo} />
            )}

            {/* ── ABA 9: CENÁRIO & FUNDO DA CASA (HORA DO DIA + UPLOAD) ── */}
            {abaAtiva === "fundo" && <PainelFundoCasa />}
          </div>
        </aside>
      </div>

      {/* ────────────────── 3. RODAPÉ TÁTICO ────────────────── */}
      <footer className="studio-rodape">
        <div className="studio-rodape-grupo">
          <div className="studio-rodape-item">
            <span>Sistema:</span>
            <span className="valor-destaque">Raven Studio v1.5.1 (Fase 1 FACS)</span>
          </div>
          <div className="studio-rodape-item">
            <span>Servidor:</span>
            <span className={servidorOnline ? "valor-verde" : "valor-destaque"}>
              {servidorOnline ? "● ON (:8770)" : "○ OFF"}
            </span>
          </div>
        </div>

        <div className="studio-rodape-grupo">
          <div className="studio-rodape-item">
            <span>Junta Ativa:</span>
            <span className="valor-ciano">{juntaSelecionada || "Nenhuma"}</span>
          </div>
          <div className="studio-rodape-item">
            <span>Face:</span>
            <span className="valor-destaque">{estadoFacialAtivo || (Object.keys(valoresMorphs).length > 0 ? "Personalizada" : "Neutra")}</span>
          </div>
          <div className="studio-rodape-item">
            <span>Travas Ativas:</span>
            <span className="valor-destaque">
              {Object.values(juntasTrancadas).filter(Boolean).length}
            </span>
          </div>
          <div className="studio-rodape-item">
            <span>Taxa de Quadros:</span>
            <span className="valor-verde">{fps} FPS</span>
          </div>
        </div>
      </footer>

      <ModalAparencia aberto={modalAparencia} aoFechar={() => setModalAparencia(false)} />
    </div>
  )
}
