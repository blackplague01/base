// ───────────────────────────────────────────────────────────────────────────
//  A CARA — O Busto Cinematográfico V3 Titanium da Raven em R3F
//
//  Portado com paridade absoluta do antigo `visor/rosto3d.js` (removido a
//  2026-10-23 com o visor antigo — este ficheiro é agora a única cara):
//  - Cirurgia de materiais PBR (cabelo, pestanas, lágrimas e reflexos úmidos)
//  - Articulação mandibular unificada (osso lowerjaw + lowerteeth + queixo)
//  - Rastreamento ocular anatômico (eixo Z yaw / eixo X pitch / sem roll)
//  - Piscar procedural assimétrico (Doutrina do BlinkSubsystem)
//  - Respiração e postura orgânica com micro-vida contínua
//  - Modulação fonética em tempo real (Lip-Sync via FFT de áudio e fallback 3.2 Hz)
//  - Suporte ao modo captura (?captura)
//  - Integração com a gaveta de sliders manuais FACS
// ───────────────────────────────────────────────────────────────────────────

import { Suspense, lazy, useEffect, useMemo, useRef, Component, type ReactNode } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import * as THREE from "three"
import { PADRAO } from "./estados"
import { presetsDe } from "./avatar/contrato"
import { usarLoja } from "../estado/loja"
import { useHoraDaCasa } from "./hora"

// ==O VRM CARREGA A SEU TEMPO==: o `three-vrm` pesa ~1,2 MB. Entra no bundle
// só quando o corpo VRM é pedido — quem fica no GLB não o paga.
const VRMBusto = lazy(() =>
  import("./avatar/VRMBusto").then((m) => ({ default: m.VRMBusto })),
)

export const PRESETS_CAMERA = {
  close: {
    pos: new THREE.Vector3(0, 1.55, 0.65),
    target: new THREE.Vector3(0, 1.55, 0),
    fov: 32,
  },
  torso: {
    pos: new THREE.Vector3(0, 1.35, 1.35),
    target: new THREE.Vector3(0, 1.32, 0),
    fov: 36,
  },
  inteiro: {
    pos: new THREE.Vector3(0, 0.92, 2.75),
    target: new THREE.Vector3(0, 0.88, 0),
    fov: 38,
  },
} as const

// ── Controlador Dinâmico de Câmera e Presets ──────────────────────────────
function ControladorCamera() {
  const cameraModo = usarLoja((s) => s.cameraModo)
  const moldura = usarLoja((s) => s.moldura)
  const { camera } = useThree()
  const alvoAtual = useRef(new THREE.Vector3(0, 1.54, 0))

  // As câmaras derivam do corpo carregado (altura e alvo), não de números
  // fixos: assim nenhum modelo fica cortado nem perdido ao longe.
  const presets = useMemo(() => {
    if (!moldura) return PRESETS_CAMERA
    const p = presetsDe(moldura)
    const feito = {} as Record<"close" | "torso" | "inteiro", { pos: THREE.Vector3; target: THREE.Vector3; fov: number }>
    for (const modo of ["close", "torso", "inteiro"] as const) {
      const c = p[modo]
      feito[modo] = {
        pos: new THREE.Vector3(0, c.alvoY, c.distancia),
        target: new THREE.Vector3(0, c.alvoY, 0),
        fov: c.fov,
      }
    }
    return feito
  }, [moldura])

  // (DEV) a câmara viva, para medir o enquadramento no browser.
  useEffect(() => {
    if (import.meta.env.DEV) {
      ;(window as unknown as { __RAVEN_CAM__?: unknown }).__RAVEN_CAM__ = camera
    }
  }, [camera])

  useFrame((_, dtRaw) => {
    const dt = Math.min(Math.max(dtRaw, 0.016), 0.1)
    const k = 1 - Math.exp(-dt / 0.45)
    const preset = presets[cameraModo] || presets.close

    camera.position.lerp(preset.pos, k)
    alvoAtual.current.lerp(preset.target, k)
    camera.lookAt(alvoAtual.current)

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov += (preset.fov - camera.fov) * k
      camera.updateProjectionMatrix()
    }
  })

  return null
}

// ── Ambiente (RoomEnvironment HDR via PMREM) ───────────────────────────────
// O mapa é gerado UMA vez; só a intensidade acompanha a hora. Recriar o PMREM a
// cada mudança de preset seria trabalho deitado fora.
function Ambiente({ intensidade }: { intensidade: number }) {
  const gl = useThree((s) => s.gl)
  const cena = useThree((s) => s.scene)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const textura = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    cena.environment = textura
    return () => {
      textura.dispose()
      pmrem.dispose()
    }
  }, [gl, cena])
  useEffect(() => {
    cena.environmentIntensity = intensidade
  }, [cena, intensidade])
  return null
}

// ── Exposição ──────────────────────────────────────────────────────────────
function Exposicao({ valor }: { valor: number }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.toneMappingExposure = valor
  }, [gl, valor])
  return null
}

// ── O CHÃO ─────────────────────────────────────────────────────────────────
// Uma sombra de contacto falsa: plano não-iluminado com alfa radial, uma draw
// call, sem shadow map. ==Pisar é a primeira prova de que se está em algum
// sítio.== Sem isto, o corpo flutua — e um corpo que flutua está projetado.
function Chao() {
  const moldura = usarLoja((s) => s.moldura)
  const textura = useMemo(() => {
    const tela = document.createElement("canvas")
    tela.width = tela.height = 128
    const ctx = tela.getContext("2d")
    if (ctx) {
      // ==Uma sombra negra sobre o vazio negro não se vê.== O chão precisa da
      // luz da lâmpada para a sombra existir: um halo quente (a lâmpada cai
      // alta à esquerda) com o núcleo escuro dos pés por cima.
      const halo = ctx.createRadialGradient(56, 64, 4, 56, 64, 62)
      halo.addColorStop(0, "rgba(255, 226, 190, 0.16)")
      halo.addColorStop(0.45, "rgba(255, 226, 190, 0.06)")
      halo.addColorStop(1, "rgba(255, 226, 190, 0)")
      ctx.fillStyle = halo
      ctx.fillRect(0, 0, 128, 128)

      const sombra = ctx.createRadialGradient(66, 64, 2, 66, 64, 44)
      sombra.addColorStop(0, "rgba(0, 0, 0, 0.42)")
      sombra.addColorStop(0.55, "rgba(0, 0, 0, 0.16)")
      sombra.addColorStop(1, "rgba(0, 0, 0, 0)")
      ctx.fillStyle = sombra
      ctx.fillRect(0, 0, 128, 128)
    }
    const t = new THREE.CanvasTexture(tela)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  useEffect(() => () => textura.dispose(), [textura])

  if (!moldura) return null
  const largura = Math.max(0.8, moldura.altura * 0.95)
  const profundidade = Math.max(0.5, moldura.altura * 0.6)
  return (
    <mesh position={[0, moldura.base + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[largura, profundidade]} />
      <meshBasicMaterial map={textura} transparent depthWrite={false} opacity={0.85} toneMapped={false} />
    </mesh>
  )
}

class CanvasErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    console.error("CANVAS ERROR CAUGHT:", error)
    if (typeof window !== "undefined") {
      ;(window as unknown as { __CANVAS_ERROR__?: unknown }).__CANVAS_ERROR__ = {
        message: error.message,
        stack: error.stack,
      }
    }
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ color: "#ff5555", padding: "20px", fontFamily: "monospace" }}>
          Erro no Canvas 3D: {(this.state.error as Error).message}
        </div>
      )
    }
    return this.props.children
  }
}

// ── O Palco WebGL com Preservação de Buffer para Captura ─────────────────────
export function Cara({ estado = PADRAO, versao }: { estado?: string; versao?: number }) {
  const alvo = new THREE.Vector3(0, 1.55, 0)
  const pedeCaptura =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("captura")
  const casa = useHoraDaCasa()

  return (
    <CanvasErrorBoundary>
    <Canvas
      camera={{ position: [0, 1.55, 0.65], fov: 32, near: 0.05, far: 10 }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(alvo)
        // ACES puxa os altos para o branco e come a cor da pele. O Neutral
        // (Khronos) preserva o matiz: a Raven deixa de parecer pálida sem que
        // se mexa numa única luz. Custo: zero — é uma uniform.
        gl.toneMapping = THREE.NeutralToneMapping
      }}
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: pedeCaptura,
        powerPreference: "high-performance",
      }}
      style={{ background: "transparent" }}
    >
      <Ambiente intensidade={casa.ambiente} />
      <Exposicao valor={casa.exposicao} />
      <ControladorCamera />
      <directionalLight color={casa.chave.cor} intensity={casa.chave.forca} position={[0.5, 2.4, 1.2]} />
      <directionalLight color={casa.preenchimento.cor} intensity={casa.preenchimento.forca} position={[-0.8, 1.4, 1.2]} />
      <directionalLight color={casa.contraluz.cor} intensity={casa.contraluz.forca} position={[0, 2.2, -1.0]} />
      <directionalLight color={casa.acento.cor} intensity={casa.acento.forca} position={[0.6, 0.4, 0.8]} />
      <hemisphereLight color={casa.hemisferica.cor} groundColor="#12131a" intensity={casa.hemisferica.forca} />
      <Chao />
      <Suspense fallback={null}>
        <VRMBusto estado={estado} versao={versao} />
      </Suspense>
    </Canvas>
    </CanvasErrorBoundary>
  )
}

// Sem preload no arranque: o GLB só é pedido quando o busto é montado
// («Mostrar corpo» / aba ROSTO). A consola abre leve; o custo paga-se quando
// o Criador pede a cara.