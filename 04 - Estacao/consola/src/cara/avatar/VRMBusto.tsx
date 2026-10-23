// Avatar VRM da consola.
//
// O modelo é um VRM 1.0 (VRoid Studio) de corpo inteiro. Este componente:
// - carrega com `VRMLoaderPlugin`;
// - registra, em runtime, 24 custom expressions `Raven_<Estado>` a partir dos
//   morphs `Fcl_*` do modelo (sem editar o arquivo);
// - dirige visemas (`aa`/`oh`), blink, lookAt e uma pose de idle procedural;
// - respeita o toggle de roupa (Traje/Livre) e a telemetria da loja.
//
// O fallback GLB continua em `Face.tsx` (`Busto`).

import { useEffect, useMemo, useRef } from "react"
import { useFrame, useLoader } from "@react-three/fiber"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import {
  VRMExpression,
  VRMExpressionMorphTargetBind,
  VRMLoaderPlugin,
  VRMUtils,
  type VRM,
} from "@pixiv/three-vrm"
import * as THREE from "three"
import { AudioRaven } from "../../canais/audio"
import { usarLoja } from "../../estado/loja"
import { ESTADOS_VRM, FACS_PARA_VROID, NOMES_ESTADO_VRM } from "./estadosVrm"
import { aberturaPara, medidasDoVrm, type Medidas } from "./contrato"
import { aplicarMaos, type PresetMao } from "./maos"
import { ehRoupa } from "./roupa"
import { alvosDaPostura, parsearPostura } from "./postura"
import { exportarVrma } from "./vrmaExport"
import { carregarCatalogoAnims } from "./vrmaCatalogo"
import { detetarPose, type Landmark } from "./visao/pose"
import { detetarMaos } from "./visao/maosVisao"
import { dedosDaMao, poseDosLandmarks } from "./visao/solucionador"
import { carregarVrma, ehAnimada, poseDoClip } from "./vrma"
import {
  clipParaAnim,
  criarClip,
  CLIPES,
  OSSOS_VIVOS,
  reposeInicial,
  reporRepouso,
  q,
  type RigComOssos,
  type ClipRaven,
} from "./clipes"
import { avatarCtl } from "./avatarCtl"
import { PADRAO } from "../estados"

const VRM_PADRAO = "/assets/raven.vrm"
const VRM_TESTE = "/assets/raven_teste.vrm"

/** O `?vrm=` ainda manda (ensaio pontual); sem ele, a LOJA decide o corpo. */
function urlVrm(modelo: "oficial" | "teste"): string {
  if (typeof window === "undefined") return VRM_PADRAO
  const daQuery = new URLSearchParams(window.location.search).get("vrm")
  if (daQuery) return daQuery
  return modelo === "teste" ? VRM_TESTE : VRM_PADRAO
}
const PREFIXO = "Raven_"

type AlvoMorph = { malha: THREE.Mesh; indice: number }

type SetupVrm = {
  alvos: Map<string, AlvoMorph[]>
  faltam: string[]
  expressoes: Set<string>
  presets: Set<string>
  lookTarget: THREE.Object3D
  roupas: THREE.Material[]
  maosRepouso: { left?: THREE.Quaternion; right?: THREE.Quaternion }
  mixer: THREE.AnimationMixer
  /** As medidas do corpo carregado (ombro, coxa, braço, olhos, altura). */
  medidas: Medidas
  /** A abertura derivada para este corpo (graus). */
  abertura: number
  acoes: Map<string, THREE.AnimationAction>
  /** A pose de repouso do rig normalizado (delta neutro por osso). */
  repouso: Map<string, THREE.Quaternion>
}

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))

/** Quaternion identidade partilhado (não mutar). */
const IDENTIDADE = new THREE.Quaternion()

/** Quaternion de rascunho (evita alocar no loop). */
const _q = new THREE.Quaternion()

export function VRMBusto({ estado }: { estado: string }) {
  const modeloAvatar = usarLoja((s) => s.modeloAvatar)
  const VRM_URL = urlVrm(modeloAvatar)
  const gltf = useLoader(GLTFLoader, VRM_URL, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser))
  })
  const vrm = gltf.userData.vrm as VRM | undefined

  const definirTelemetria = usarLoja((s) => s.definirTelemetria)
  const definirMoldura = usarLoja((s) => s.definirMoldura)
  const roupaAtiva = usarLoja((s) => s.roupaAtiva)
  const dadosVisao = usarLoja((s) => s.dadosVisao)

  const pesos = useRef<Map<string, number>>(new Map())
  const aaAtual = useRef(0)
  const ohAtual = useRef(0)
  const gaze = useRef({ x: 0, y: 0 })
  const mouse = useRef({ x: 0, y: 0 })
  const sacada = useRef({ x: 0, y: 0, prox: 0 })
  const blink = useRef({ inicio: 0, prox: 0, duplo: false, peso: 0 })
  const quadro = useRef({ t: 0, n: 0 })
  /** Alvos da postura sustentada (null = sem postura). */
  const posturaAlvo = useRef<Map<string, THREE.Quaternion> | null>(null)
  /** O valor CORRENTE da postura (o repouso é reposto a cada frame;
   *  sem isto o slerp recomeçava sempre de 5% e nunca convergia). */
  const posturaAtual = useRef<Map<string, THREE.Quaternion>>(new Map())
  /** A base (repouso/identidade) de cada osso da postura, para o fade-out. */
  const posturaBase = useRef<Map<string, THREE.Quaternion>>(new Map())
  /** Forma da mão em cena (preset). */
  const maoAtual = useRef<PresetMao>("relaxed")
  /** Mixer DEDICADO aos .vrma animados (o mixer dos gestos é partilhado). */
  const mixerVrmaRef = useRef<THREE.AnimationMixer | null>(null)
  const animacaoVrmaAtiva = useRef(false)
  /** A pose .vrma em cena (aplicada por cima do mixer, com fade). */
  const poseAtiva = useRef<{
    ossos: Map<string, THREE.Quaternion>
    /** Base de cada osso: o repouso (se o tiver) ou identidade. */
    bases: Map<string, THREE.Quaternion>
    inicio: number
    segurar: number
    entrada: number
    saida: number
  } | null>(null)

  // ── Carga, morphs e expressões ─────────────────────────────────
  const setup = useMemo<SetupVrm | null>(() => {
    if (!vrm) return null

    const marcado = vrm as unknown as {
      __ravenOtimizado?: boolean
      __ravenExpressoes?: boolean
      __ravenRodado?: boolean
    }

    // ==VRM 0.x==: o VRoid também exporta neste formato antigo, e nesse os
    // modelos olham para −Z. Sem esta rotação, a Raven aparece de costas.
    // (O normal é exportares VRM 1.0; isto é a rede de segurança.)
    if (!marcado.__ravenRodado) {
      const versao = (vrm.meta as { metaVersion?: string } | undefined)?.metaVersion
      if (versao === "0") {
        VRMUtils.rotateVRM0(vrm)
        console.warn("[VRM] modelo VRM 0.x — rodado 180°. Exporta em VRM 1.0 no VRoid.")
      }
      marcado.__ravenRodado = true
    }

    if (!marcado.__ravenOtimizado) {
      VRMUtils.combineSkeletons(vrm.scene)
      VRMUtils.removeUnnecessaryVertices(vrm.scene)
      marcado.__ravenOtimizado = true
    }

    const alvos = new Map<string, AlvoMorph[]>()
    const roupas: THREE.Material[] = []
    // ==O REPOUSO DAS MÃOS==: a orientação de mundo de cada mão no momento da
    // carga (o VRM chega na pose de repouso). O solver precisa dela para
    // converter a rotação da palma (mundo) para a rotação local do punho.
    const maosRepouso: { left?: THREE.Quaternion; right?: THREE.Quaternion } = {}
    for (const lado of ["left", "right"] as const) {
      const no = vrm.humanoid.getRawBoneNode(`${lado}Hand`)
      if (!no) continue
      // O solver assume o T-POSE (identidade nos braços). A pose de carga é a
      // A-pose: zeramos a cadeia do braço só para ler a mão nesse referencial.
      const cadeia = [`${lado}Shoulder`, `${lado}UpperArm`, `${lado}LowerArm`]
      const guardados = cadeia.map((n) => {
        const b = vrm.humanoid.getNormalizedBoneNode(n as never)
        return b ? b.quaternion.clone() : null
      })
      cadeia.forEach((n) => vrm.humanoid.getNormalizedBoneNode(n as never)?.quaternion.identity())
      vrm.scene.updateMatrixWorld(true)
      const q = new THREE.Quaternion()
      no.getWorldQuaternion(q)
      maosRepouso[lado] = q
      cadeia.forEach((n, i) => {
        const b = vrm.humanoid.getNormalizedBoneNode(n as never)
        if (b && guardados[i]) b.quaternion.copy(guardados[i]!)
      })
    }
    vrm.scene.updateMatrixWorld(true)

    vrm.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.frustumCulled = false
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      // ==MANIFESTO, NÃO HEURÍSTICA (plano §9.2)==: o export do VRoid funde as
      // malhas (corpo + cabelo + roupa no mesmo mesh), por isso a roupa é
      // identificada por MATERIAL. Esconder a malha esconderia a pele.
      for (const mat of mats) {
        if (mat && ehRoupa(mat.name)) roupas.push(mat)
      }


      const dic = m.morphTargetDictionary
      if (!dic) return
      for (const [nome, indice] of Object.entries(dic)) {
        if (!alvos.has(nome)) alvos.set(nome, [])
        alvos.get(nome)!.push({ malha: m, indice })
      }
    })

    const mgr = vrm.expressionManager
    if (!mgr) return null
    const faltam = new Set<string>()
    const expressoes = new Set<string>()
    const presets = new Set<string>()

    if (!marcado.__ravenExpressoes) {
      marcado.__ravenExpressoes = true

      for (const nome of [
        "aa", "ih", "ou", "ee", "oh", "blink",
        "blinkLeft", "blinkRight", "happy", "angry",
        "sad", "relaxed", "surprised", "neutral",
      ]) {
        if (mgr.getExpression(nome)) presets.add(nome)
      }

      // Garante que visemas e piscar cobrem TODAS as primitivas da malha (Face, Lips, etc.)
      const presetsMapeados: Record<string, string> = {
        blink: "Fcl_EYE_Close",
        blinkLeft: "Fcl_EYE_Close_L",
        blinkRight: "Fcl_EYE_Close_R",
        aa: "Fcl_MTH_A",
        oh: "Fcl_MTH_O",
      }
      for (const [presetNome, morphNome] of Object.entries(presetsMapeados)) {
        const lista = alvos.get(morphNome)
        if (!lista || lista.length === 0) continue
        let exp = mgr.getExpression(presetNome)
        if (!exp) {
          exp = new VRMExpression(presetNome)
          mgr.registerExpression(exp)
        }
        ;(exp as unknown as { _binds: unknown[] })._binds = []
        for (const { malha, indice } of lista) {
          exp.addBind(
            new VRMExpressionMorphTargetBind({
              primitives: [malha],
              index: indice,
              weight: 1.0,
            }),
          )
        }
        presets.add(presetNome)
      }

      for (const [estadoNome, pesosEstado] of Object.entries(ESTADOS_VRM)) {
        const nomeExp = PREFIXO + estadoNome
        if (mgr.getExpression(nomeExp)) {
          expressoes.add(nomeExp)
          continue
        }
        const exp = new VRMExpression(nomeExp)
        for (const [morph, peso] of Object.entries(pesosEstado)) {
          const lista = alvos.get(morph)
          if (!lista || lista.length === 0) {
            faltam.add(morph)
            continue
          }
          for (const { malha, indice } of lista) {
            exp.addBind(
              new VRMExpressionMorphTargetBind({
                primitives: [malha],
                index: indice,
                weight: peso,
              }),
            )
          }
        }
        mgr.registerExpression(exp)
        expressoes.add(nomeExp)
      }

      console.info(
        `[VRM] ${NOMES_ESTADO_VRM.length} estados, ${expressoes.size} expressões, ` +
          `${alvos.size} morphs, ${faltam.size} morphs ausentes.`,
      )
    } else {
      for (const nome of Object.keys(ESTADOS_VRM)) expressoes.add(PREFIXO + nome)
      for (const nome of ["aa", "ih", "ou", "ee", "oh", "blink", "happy", "angry", "sad", "relaxed", "surprised", "neutral"]) {
        if (mgr.getExpression(nome)) presets.add(nome)
      }
    }

    // ==O CONTRATO DO MODELO==: medir o corpo ANTES de o posar.
    const medidas = medidasDoVrm(vrm as VRM)
    let lookTarget = vrm.scene.getObjectByName("RavenLookTarget") as THREE.Object3D | undefined
    if (!lookTarget) {
      lookTarget = new THREE.Object3D()
      lookTarget.name = "RavenLookTarget"
      lookTarget.position.set(0, medidas.olhoY, 1.2)
      vrm.scene.add(lookTarget)
    }
    if (vrm.lookAt) vrm.lookAt.target = lookTarget

    // ── O MIXER ───────────────────────────────────────────────────────────
    // O mixer escreve o rig NORMALIZADO (`Normalized_<osso>`), que o
    // `vrm.update()` leva depois para os ossos verdadeiros. Por isso o clip de
    // base (o idle) e os gestos vivem aqui — e a camada viva soma-se por cima.
    const mixer = new THREE.AnimationMixer(vrm.scene)
    const acoes = new Map<string, THREE.AnimationAction>()

    // ==A POSE DE REPOUSO==: DEFINIDA, não lida do rig. O rig normalizado nasce
    // em identidade (T-pose) e não é uma pose para herdar: pode ter lixo de uma
    // montagem anterior. Aplicamos o repouso em absoluto — repetir é inofensivo.
    // A abertura vem do corpo, não de um número mágico.
    const abertura = aberturaPara(medidas)
    const repouso = reposeInicial(abertura, medidas.inclinacaoBraco)
    for (const osso of OSSOS_VIVOS) reporRepouso(vrm as unknown as RigComOssos, osso, repouso)

    const base = criarClip(vrm as VRM, CLIPES.idle, repouso)
    if (base) {
      const acao = mixer.clipAction(base)
      acao.setLoop(THREE.LoopRepeat, Infinity)
      acao.play()
      acoes.set("idle", acao)
    }

    return {
      alvos,
      faltam: Array.from(faltam),
      expressoes,
      presets,
      lookTarget,
      roupas,
      maosRepouso,
      mixer,
      acoes,
      medidas,
      abertura,
      repouso,
    }
  }, [vrm])

  // Mantém a roupa sincronizada sem recriar o setup.
  useEffect(() => {
    if (!setup) return
    for (const mat of setup.roupas) {
      // `colorWrite`/`depthWrite` escondem só os grupos desse material,
      // deixando a pele e o cabelo (que partilham a malha) intactos.
      mat.colorWrite = roupaAtiva
      mat.depthWrite = roupaAtiva
    }
  }, [setup, roupaAtiva])


  // ── Os gestos (o `anim` das frases) ───────────────────────────────────
  // Um gesto é um clip de uma vez: entra a cruzar com o idle e, quando acaba,
  // o idle volta. O `anim` chega pelo `onAcaoFrase` (App.tsx) → `avatarCtl`.
  const tocarClip = useRef<(nome: string) => void>(() => {})

  useEffect(() => {
    if (!setup) return
    const { mixer, acoes } = setup
    const corpo = vrm as VRM

    const voltarAoIdle = () => {
      if (mixerVrmaRef.current) {
        mixerVrmaRef.current.stopAllAction()
      }
      animacaoVrmaAtiva.current = false
      const gesto = [...acoes.entries()].find(([nome, a]) => nome !== "idle" && a.isRunning())
      if (gesto) {
        gesto[1].fadeOut(0.35)
      }
      maoAtual.current = "relaxed"
      const idle = acoes.get("idle")
      if (idle) {
        idle.reset().setEffectiveWeight(1).fadeIn(0.35).play()
      }
    }

    // ==UM .vrma PODE SER POSE OU ANIMAÇÃO==
    //   · pose      (2 chaves) → aplicada directamente, com fade (repouso → pose → repouso);
    //   · animação  (N chaves) → mixer DEDICADO, porque o mixer dos gestos é
    //     partilhado com o idle e não ligava as tracks de um clip tardio.
    const tocarVrma = async (definicao: ClipRaven) => {
      if (!definicao.url) return
      let clip: THREE.AnimationClip | null = null
      try {
        clip = await carregarVrma(definicao.url, corpo)
      } catch (erro) {
        console.warn("[VRM] falhou a carregar o .vrma:", definicao.url, erro)
        return
      }
      if (!clip) return
      if (ehAnimada(clip)) {
        tocarAnimacao(clip)
        return
      }

      const ossos = poseDoClip(clip)
      if (!ossos) return
      // A BASE de cada osso: o repouso (braços) ou a identidade (resto do rig).
      // Sem isto, um osso que o repouso não cobre — ex.: o ombro que o .vrma
      // também anima — ficava preso na pose para sempre.
      const bases = new Map<string, THREE.Quaternion>()
      for (const [osso, q] of setup.repouso) {
        const no = corpo.humanoid.getNormalizedBoneNode(osso as never)
        if (no) bases.set(no.name, q)
      }
      for (const nome of ossos.keys()) {
        if (!bases.has(nome)) {
          const no = corpo.scene.getObjectByName(nome)
          if (no) bases.set(nome, no.quaternion.clone())
        }
      }
      poseAtiva.current = {
        ossos,
        bases,
        inicio: performance.now(),
        segurar: (definicao.hold ?? 2.5) * 1000,
        entrada: 280,
        saida: 480,
      }
    }

    /** Um .vrma com movimento corre num mixer próprio, com o idle em silêncio. */
    const tocarAnimacao = (clip: THREE.AnimationClip) => {
      let mix = mixerVrmaRef.current
      if (!mix) {
        mix = new THREE.AnimationMixer(corpo.scene)
        mixerVrmaRef.current = mix
      }
      mix.stopAllAction()
      const idle = acoes.get("idle")
      idle?.setEffectiveWeight(0)

      const acao = mix.clipAction(clip)
      acao.setLoop(THREE.LoopOnce, 1)
      acao.clampWhenFinished = false
      animacaoVrmaAtiva.current = true
      acao.reset().setEffectiveWeight(1).play()

      const aoTerminar = (evento: { action?: THREE.AnimationAction }) => {
        if (evento.action !== acao) return
        mix!.removeEventListener("finished", aoTerminar as never)
        mix!.stopAllAction()
        animacaoVrmaAtiva.current = false
        idle?.setEffectiveWeight(1)
      }
      mix.addEventListener("finished", aoTerminar as never)
    }

    const tocar = (nome: string) => {
      const definicao = clipParaAnim(nome)
      if (!definicao) return
      maoAtual.current = definicao.mao ?? "relaxed"
      if (!definicao) return
      if (definicao.fonte === "vrma") {
        void tocarVrma(definicao)
        return
      }
      let acao = acoes.get(definicao.anim)
      if (!acao) {
        const clip = criarClip(vrm as VRM, definicao, setup.repouso)
        if (!clip) return
        acao = mixer.clipAction(clip)
        if (definicao.loop) acao.setLoop(THREE.LoopRepeat, Infinity)
        acoes.set(definicao.anim, acao)
      }
      // O gesto entra por cima do idle; o idle continua a correr por baixo.
      const idle = acoes.get("idle")
      if (idle && definicao.anim !== "idle") idle.setEffectiveWeight(0.35)
      acao.reset()
      acao.setEffectiveWeight(definicao.peso ?? 1)
      acao.fadeIn(0.18)
      acao.play()
      if (!definicao.loop) {
        // Quando o gesto acaba, o idle retoma o peso inteiro.
        const fim = setTimeout(() => {
          acao?.fadeOut(0.35)
          if (idle) idle.setEffectiveWeight(1)
        }, (definicao.duracao ?? 2) * 1000 + 200)
        return () => clearTimeout(fim)
      }
    }

    // A POSTURA é uma base sustentada: alvos por osso, convergidos no loop.

    const aplicarPostura = (texto: string) => {

      if (!texto || !texto.trim()) {

        posturaAlvo.current = null

        return

      }

      const p = parsearPostura(texto)
      const alvos = p ? alvosDaPostura(corpo, p, setup.repouso) : null
      posturaAlvo.current = alvos
      if (alvos) {
        posturaBase.current = new Map()
        for (const nome of alvos.keys()) {
          let base = IDENTIDADE
          for (const [osso, q] of setup.repouso) {
            const no = corpo.humanoid.getNormalizedBoneNode(osso as never)
            if (no?.name === nome) { base = q; break }
          }
          posturaBase.current.set(nome, base)
        }
      }

    }

    // ==GRAVAR O QUE ESTÁ EM CENA==: o console monta o GLB (tem o VRM) e o hub
    // grava o `.vrma` + a memória. O browser não pode escrever em docs/.
    const guardarGesto = async (nome: string, intencao?: string, gatilhos?: string): Promise<boolean> => {
      const pose = new Map<string, THREE.Quaternion>()
      for (const osso of Object.keys(corpo.humanoid.humanBones)) {
        const no = corpo.humanoid.getNormalizedBoneNode(osso as never)
        if (no) pose.set(no.name, no.quaternion.clone())
      }
      const bytes = exportarVrma(corpo, pose, nome)
      if (!bytes) return false
      let s = ""
      for (let i = 0; i < bytes.length; i += 0x8000) {
        s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      }
      // ==A FICHA MEDE O QUE ESTÁ EM CENA==: os ossos ativos e as mãos, para
      // a memória do gesto dizer mais do que o nome (plano Fase 5).
      const v = new THREE.Vector3()
      const mao = (lado: "left" | "right") => {
        const no = corpo.humanoid.getRawBoneNode(`${lado}Hand`)
        if (!no) return null
        no.getWorldPosition(v)
        return [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]
      }
      // O número que interessa é o de ossos que SAÍRAM do repouso (a foto
      // resolveu 6 do corpo + 30 das mãos = 36), não os 54 da hierarquia.
      const bases = new Map<string, THREE.Quaternion>()
      for (const [osso, q] of setup.repouso) {
        const no = corpo.humanoid.getNormalizedBoneNode(osso as never)
        if (no) bases.set(no.name, q)
      }
      const identidade = new THREE.Quaternion()
      let ativos = 0
      for (const [nomeOsso, q] of pose) {
        // 0,05 rad (~2,9°): a camada viva (respiração/anca) mexe ~1° no tronco
        // e não deve contar como "osso ativo".
        if (q.angleTo(bases.get(nomeOsso) ?? identidade) > 0.05) ativos++
      }
      const medidas = {
        ossos: ativos,
        mao_esquerda: mao("left"),
        mao_direita: mao("right"),
      }
      try {
        const r = await fetch("/api/gesto", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nome, intencao, gatilhos, medidas, vrma: btoa(s) }),
        })
        return r.ok
      } catch {
        return false
      }
    }

    const cancelarPose = () => {
      if (mixerVrmaRef.current) {
        mixerVrmaRef.current.stopAllAction()
      }
      animacaoVrmaAtiva.current = false
      poseAtiva.current = null
      voltarAoIdle()
    }

    // ==APRENDER DE UMA IMAGEM==: MediaPipe (a pedido) → landmarks → solver →
    // a pose entra pelo mesmo caminho do .vrma (poseAtiva). Depois é só gravar.
    const aprenderDeImagem = async (file: File): Promise<number | null> => {
      const url = URL.createObjectURL(file)
      try {
        const lida = await detetarPose(url)
        if (!lida) return null
        // ==AS MÃOS PRIMEIRO==: o punho precisa do frame da palma (é ele que
        // vira a mão para o lado da foto) e só depois os dedos dobram. Sem mão
        // detetada fica o preset ("relaxed") — nunca se inventa um punho.
        const maos: { left?: Landmark[]; right?: Landmark[] } = {}
        const pares: { lado: "left" | "right"; mundo: Landmark[] }[] = []
        try {
          const punhoE = lida.imagem[15]
          const punhoD = lida.imagem[16]
          if (punhoE && punhoD) {
            for (const mao of await detetarMaos(url)) {
              const p = mao.imagem[0]
              if (!p) continue
              const dE = Math.hypot(p.x - punhoE.x, p.y - punhoE.y)
              const dD = Math.hypot(p.x - punhoD.x, p.y - punhoD.y)
              if (Math.min(dE, dD) > 0.25) continue
              const lado = dE <= dD ? "left" : "right"
              maos[lado] = mao.mundo
              pares.push({ lado, mundo: mao.mundo })
            }
          }
        } catch {
          // Sem o modelo das mãos (rede/GPU): a pose do corpo fica válida.
        }
        const ossos = poseDosLandmarks(corpo, lida.mundo, maos, setup.maosRepouso)
        if (!ossos) return null
        for (const { lado, mundo } of pares) {
          for (const [nome, q] of dedosDaMao(corpo, lado, mundo)) ossos.set(nome, q)
        }
        const bases = new Map<string, THREE.Quaternion>()
        for (const [osso, q] of setup.repouso) {
          const no = corpo.humanoid.getNormalizedBoneNode(osso as never)
          if (no) bases.set(no.name, q)
        }
        poseAtiva.current = {
          ossos,
          bases,
          inicio: performance.now(),
          segurar: 600_000,
          entrada: 250,
          saida: 480,
        }
        return ossos.size
      } finally {
        URL.revokeObjectURL(url)
      }
    }

    tocarClip.current = tocar
    avatarCtl.registar(tocar, voltarAoIdle, aplicarPostura, guardarGesto, aprenderDeImagem, cancelarPose)
    return () => {
      avatarCtl.soltar()
      tocarClip.current = () => {}
      // ==NÃO se destrói o mixer aqui==: ele pertence ao `setup` (useMemo), que
      // sobrevive a este efeito. `uncacheRoot` no cleanup deixava o mixer vivo
      // mas SEM bindings — e a partir daí nenhum clip escrevia nos ossos (a pose
      // .vrma "não pegava"). Quem troca de modelo troca de setup, e o mixer vai
      // com ele.
    }
  }, [setup, vrm])

  // (DEV) aprender de imagem, para testar o MediaPipe sem UI.
  useEffect(() => {
    if (!import.meta.env?.DEV || !setup) return
    ;(window as unknown as { __RAVEN_APRENDER__?: unknown }).__RAVEN_APRENDER__ = (f: File) =>
      avatarCtl.aprenderDeImagem(f)
  }, [setup])

  // (DEV) gravar a pose em cena, para testar o ciclo completo.
  useEffect(() => {
    if (!import.meta.env?.DEV || !setup) return
    ;(window as unknown as { __RAVEN_GUARDAR__?: unknown }).__RAVEN_GUARDAR__ = (nome: string) =>
      avatarCtl.guardarGesto(nome)
  }, [setup])

  // (DEV) forma da mão, para medir os presets no browser.
  useEffect(() => {
    if (!import.meta.env?.DEV) return
    ;(window as unknown as { __RAVEN_MAO__?: unknown }).__RAVEN_MAO__ = (p: PresetMao) => {
      maoAtual.current = p
    }
  }, [])

  // Os gestos que o hub gravou entram no catálogo ao arrancar.
  useEffect(() => {
    void carregarCatalogoAnims().then((nomes) => {
      if (nomes.length && import.meta.env?.DEV) console.log("[VRM] catálogo dinâmico:", nomes.join(", "))
    })
  }, [])

  // Diagnóstico e telemetria (fora do render).
  useEffect(() => {
    if (!setup || !vrm) return
    const corpo = vrm
    definirTelemetria({
      glb: true,
      morphs: setup.alvos.size,
      faltam: setup.faltam.length,
    })
    definirMoldura({
      base: setup.medidas.base,
      topo: setup.medidas.topo,
      altura: setup.medidas.altura,
    })
    ;(window as unknown as { __RAVEN_VRM__?: unknown }).__RAVEN_VRM__ = {
      ok: true,
      modelo: VRM_URL,
      morphs: setup.alvos.size,
      faltam: setup.faltam,
      expressoes: setup.expressoes.size,
      presets: Array.from(setup.presets),
      estados: NOMES_ESTADO_VRM.length,
    }
    // A instância viva, para sondar o rig no browser (medir eixos, etc.).
    // Só em desenvolvimento: em produção é só ruído.
    if (import.meta.env.DEV) {
      ;(window as unknown as { __RAVEN_VRM_OBJ__?: unknown }).__RAVEN_VRM_OBJ__ = vrm

      // ==DIAGNÓSTICO DA POSE==: a direcção REAL dos braços, em coordenadas de
      // mundo. `(0, -1, 0)` = braços ao lado do corpo; `(±0.7, -0.7, 0)` = 45°,
      // a A-pose. Se o log não aparecer, o componente não está montado (estás
      // no GLB). Corre uma vez, depois do repouso aplicado.
      const direcao = (lado: "left" | "right"): number[] | null => {
        const no = corpo.humanoid.getNormalizedBoneNode(
          lado === "left" ? "leftLowerArm" : "rightLowerArm",
        )
        if (!no) return null
        corpo.scene.updateMatrixWorld(true)
        const q = new THREE.Quaternion()
        no.getWorldQuaternion(q)
        const local = lado === "left" ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-1, 0, 0)
        const d = local.applyQuaternion(q).normalize()
        return [d.x, d.y, d.z].map((v) => +v.toFixed(3))
      }
      console.log("[VRM] direcção dos braços (0,-1,0 = ao lado do corpo):", {
        esquerdo: direcao("left"),
        direito: direcao("right"),
      })

      // O contrato: o que este corpo tem e o que dele se derivou.
      console.log("[VRM] contrato do modelo:", {
        altura: +setup.medidas.altura.toFixed(3),
        ombroX: +setup.medidas.ombroX.toFixed(3),
        coxaX: +setup.medidas.coxaX.toFixed(3),
        braco: +setup.medidas.braco.toFixed(3),
        olhoY: +setup.medidas.olhoY.toFixed(3),
        abertura: +setup.abertura.toFixed(1),
      })
    }
  }, [setup, definirTelemetria, definirMoldura])

  // Mouse → gaze (mesma normalização do Face.tsx).
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      mouse.current = {
        x: Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1)),
        y: Math.max(-1, Math.min(1, (-(e.clientY / h) * 2 + 1) * 0.75)),
      }
    }
    window.addEventListener("mousemove", onMove, { passive: true })
    return () => window.removeEventListener("mousemove", onMove)
  }, [])

  // ── Loop ──────────────────────────────────────────────────────────────
  useFrame((state, dtRaw) => {
    if (!vrm || !setup) return

    const dt = Math.min(Math.max(dtRaw, 0.016), 0.1)
    const agora = performance.now()
    const t = state.clock.elapsedTime
    const falando = agora < AudioRaven.falandoAte
    const mgr = vrm.expressionManager
    if (!mgr) return

    // 1. Estado emocional → custom expressions (crossfade curto).
    const alvoEstado = ESTADOS_VRM[estado] ? estado : PADRAO
    const kExp = 1 - Math.exp(-dt / 0.18)
    for (const nome of NOMES_ESTADO_VRM) {
      const alvo = nome === alvoEstado ? 1 : 0
      const atual = pesos.current.get(nome) ?? 0
      const novo = Math.abs(alvo - atual) < 0.001 ? alvo : atual + (alvo - atual) * kExp
      pesos.current.set(nome, novo)
      const nomeExp = PREFIXO + nome
      if (setup.expressoes.has(nomeExp)) mgr.setValue(nomeExp, novo)
    }

    // 2. Blink procedural assimétrico.
    const b = blink.current
    if (agora > b.prox && b.inicio === 0) {
      b.inicio = agora
      b.duplo = Math.random() < 0.15
    }
    if (b.inicio > 0) {
      const d = agora - b.inicio
      if (d < 60) b.peso = d / 60
      else if (d < 90) b.peso = 1
      else if (d < 210) b.peso = 1 - (d - 90) / 120
      else {
        b.inicio = 0
        b.peso = 0
        let intervalo = 2000 + Math.random() * 4000
        intervalo *= 1 + (Math.random() * 2 - 1) * 0.2
        if (b.duplo) {
          b.duplo = false
          intervalo *= 0.35
        }
        b.prox = agora + Math.max(500, intervalo)
      }
    } else {
      b.peso = 0
    }
    const overrideBlink = (window as unknown as { __RAVEN_OVERRIDE_BLINK__?: number }).__RAVEN_OVERRIDE_BLINK__
    const pesoBlinkFinal = typeof overrideBlink === "number" ? overrideBlink : b.peso
    if (setup.presets.has("blink")) mgr.setValue("blink", pesoBlinkFinal)

    // Suporte para fixação de expressões em testes e depuração
    const overrideExpr = (window as unknown as { __RAVEN_OVERRIDE_EXPR__?: Record<string, number> }).__RAVEN_OVERRIDE_EXPR__
    if (overrideExpr) {
      for (const [k, v] of Object.entries(overrideExpr)) {
        if (setup.presets.has(k) || setup.expressoes.has(k)) {
          mgr.setValue(k, v)
        }
      }
    }

    // 3. Visemas (voz Dora via FFT; fallback fonético quando o TTS falha).
    let alvoAa = 0
    if (falando) {
      const amp = AudioRaven.obterAmplitudeInstantanea()
      if (AudioRaven.vozAtiva && amp > 0.01) {
        alvoAa = clamp(amp * 1.9, 0.08, 0.95)
      } else {
        const onda = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 3.2)
        alvoAa = 0.14 + 0.10 * onda
      }
    }
    const kLip = 1 - Math.exp(-dt / 0.06)
    aaAtual.current += (alvoAa - aaAtual.current) * kLip
    ohAtual.current += (alvoAa * 0.22 - ohAtual.current) * kLip
    if (typeof overrideExpr?.aa === "number") {
      mgr.setValue("aa", overrideExpr.aa)
    } else if (setup.presets.has("aa")) {
      mgr.setValue("aa", aaAtual.current)
    }
    if (typeof overrideExpr?.oh === "number") {
      mgr.setValue("oh", overrideExpr.oh)
    } else if (setup.presets.has("oh")) {
      mgr.setValue("oh", ohAtual.current)
    }

    // 4. Gaze (mouse ou visão) + sacadas.
    const s = sacada.current
    if (agora > s.prox) {
      s.x = (Math.random() - 0.5) * 0.08
      s.y = (Math.random() - 0.5) * 0.05
      s.prox = agora + 2200 + Math.random() * 2400
    }
    const kGaze = 1 - Math.exp(-dt / 0.3)
    const alvoGazeX = dadosVisao && dadosVisao.detectado ? dadosVisao.gazeX : mouse.current.x + s.x
    const alvoGazeY = dadosVisao && dadosVisao.detectado ? dadosVisao.gazeY : mouse.current.y + s.y
    gaze.current.x += (alvoGazeX - gaze.current.x) * kGaze
    gaze.current.y += (alvoGazeY - gaze.current.y) * kGaze

    setup.lookTarget.position.set(
      gaze.current.x * 0.75,
      setup.medidas.olhoY + gaze.current.y * 0.5,
      1.2,
    )

    // 5. O CORPO: o clip de base (mixer) + a camada viva (olhar, respiração,
    //    postura emocional) por cima.
    //
    //    ==A ORDEM IMPORTA==: (1) repor o repouso do rig — o que se escreve
    //    nele acumula; (2) o mixer escreve o clip; (3) a camada viva soma-se
    //    por cima; (4) o `vrm.update()` leva tudo do rig normalizado para os
    //    ossos verdadeiros.
    for (const osso of OSSOS_VIVOS) reporRepouso(vrm as unknown as RigComOssos, osso, setup.repouso)

    

    // ==A POSTURA==: um ESTADO próprio que converge (o repouso é reposto a
    // cada frame; copiar o valor corrente é o que faz a postura "pegar").
    // Fica ANTES do mixer — um gesto (clip) ainda ganha por cima.
    const alvosPostura = posturaAlvo.current
    if (alvosPostura || posturaAtual.current.size) {
      const kPostura = 1 - Math.exp(-dt / 0.35)
      const nomes = alvosPostura ? [...alvosPostura.keys()] : [...posturaAtual.current.keys()]
      for (const nome of nomes) {
        const no = vrm.scene.getObjectByName(nome)
        if (!no) continue
        const alvo = alvosPostura?.get(nome) ?? posturaBase.current.get(nome) ?? IDENTIDADE
        const atual = posturaAtual.current.get(nome) ?? no.quaternion.clone()
        atual.slerp(alvo, kPostura)
        posturaAtual.current.set(nome, atual)
        no.quaternion.copy(atual)
        if (!alvosPostura && atual.angleTo(alvo) < 0.01) posturaAtual.current.delete(nome)
      }
    }

    setup.mixer.update(dt)
    mixerVrmaRef.current?.update(dt)

    const respira = Math.sin(t * 2 * Math.PI * 0.22)
    const sway = Math.sin(t * 2 * Math.PI * 0.11)
    const arfar = falando
      ? Math.sin(t * 2 * Math.PI * 1.5) * 0.012 + Math.sin(t * 2 * Math.PI * 2.8) * 0.005
      : 0

    let posturaX = 0
    let posturaZ = 0
    if (estado === "Tristeza" || estado === "Dor") {
      posturaX = 0.06
      posturaZ = 0.02
    } else if (estado === "Alegria" || estado === "Divertida") {
      posturaX = -0.035
    } else if (estado === "Medo") {
      posturaX = -0.03
    } else if (estado === "Desejo" || estado === "Intimo") {
      posturaX = 0.025
    }

    const extraYaw = dadosVisao && dadosVisao.detectado ? dadosVisao.headYaw * 0.25 : 0
    const extraPitch = dadosVisao && dadosVisao.detectado ? dadosVisao.headPitch * 0.2 : 0
    const extraRoll = dadosVisao && dadosVisao.detectado ? dadosVisao.headRoll * 0.28 : 0

    // ==A CAMADA VIVA É ADITIVA==: soma-se ao que o clip deixou, em vez de o
    // substituir. É o que permite um clip de gesto e o olhar vivo coexistirem.
    // Os braços não entram na camada viva: o repouso já os põe ao corpo.
    // parte de cima dela.
    const delta: Record<string, [number, number, number, number]> = {
      // O peso do corpo é uma INCLINAÇÃO lateral (Z), nunca um Y: o Y é yaw e
      // fazia o corpo "rodar" de um lado para o outro.
      hips: q(0, 0, sway * 0.010),
      // O tronco contrabalança a anca (S-curve), também só em Z.
      spine: q(respira * 0.005, 0, -sway * 0.004),
      chest: q(respira * 0.016 + arfar, 0, -sway * 0.003),
      neck: q(
        -gaze.current.y * 0.10 + respira * 0.004 + posturaX * 0.4 - extraPitch * 0.5,
        gaze.current.x * 0.12 + extraYaw * 0.5,
        posturaZ * 0.4 + extraRoll * 0.4,
      ),
      head: q(
        -gaze.current.y * 0.22 + posturaX - extraPitch,
        gaze.current.x * 0.28 + extraYaw * 0.5,
        posturaZ + extraRoll,
      ),
    }

    for (const [osso, rot] of Object.entries(delta)) {
      const no = vrm.humanoid.getNormalizedBoneNode(osso as never)
      if (!no) continue
      no.quaternion.multiply(_q.set(rot[0], rot[1], rot[2], rot[3]))
    }

    // (o repouso foi reposto acima; os braços não são tocados aqui.)
    // ==AS MÃOS==: quando uma animação VRMA está a correr (ou uma pose estática com dedos),
    // o .vrma governa os dedos com as suas próprias trilhas esqueléticas (ex.: mira, paz, saudação).
    // O preset manual/relaxed só intervém no repouso ou em gestos procedurais sem dedos.
    const poseTemDedos = poseAtiva.current
      ? [...poseAtiva.current.ossos.keys()].some((k) => /Thumb|Index|Middle|Ring|Little/.test(k))
      : false

    if (!animacaoVrmaAtiva.current && !poseTemDedos) {
      aplicarMaos(vrm, maoAtual.current)
    }

    // ==A POSE .vrma (se houver)==: aplicada DEPOIS do mixer e da camada viva,
    // por isso vence os ossos que traz. Entra e sai por slerp.
    const pose = poseAtiva.current
    if (pose) {
      const decorrido = performance.now() - pose.inicio
      const total = pose.entrada + pose.segurar + pose.saida
      let alfa = 1
      if (decorrido < pose.entrada) alfa = decorrido / pose.entrada
      else if (decorrido > pose.entrada + pose.segurar) {
        alfa = Math.max(0, 1 - (decorrido - pose.entrada - pose.segurar) / pose.saida)
      }
      if (decorrido >= total) {
        poseAtiva.current = null
      }
      for (const [nome, alvo] of pose.ossos) {
        const no = vrm.scene.getObjectByName(nome)
        if (!no) continue
        // Parte SEMPRE da base: sem isto o slerp com alfa=0 não devolvia nada
        // (e os ossos fora do repouso — ombros — ficavam presos na pose).
        no.quaternion.copy(pose.bases.get(nome) ?? IDENTIDADE).slerp(alvo, alfa)
      }
    }

    vrm.update(dt)

    // ==PRIORIDADE DA BOCA (plano §5.3)==: durante a fala o VISEMA vence o
    // estado. As expressões somam-se (BocaAberta 0,65 + aa 0,9 = 1,55), por
    // isso o morph da boca é escrito à mão com o valor do visema. Quando não se
    // fala, não se toca — o estado (BocaAberta) fica como está.
    if (aaAtual.current > 0.01) {
      for (const { malha, indice } of setup.alvos.get("Fcl_MTH_A") ?? []) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = aaAtual.current
      }
    }
    if (ohAtual.current > 0.01) {
      for (const { malha, indice } of setup.alvos.get("Fcl_MTH_O") ?? []) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = ohAtual.current
      }
    }

    // ==MICRO-ESPELHAMENTO EMPÁTICO (Córtex Visual Fase 4)==: quando o Criador
    // sorri para a câmara e a Raven está em repouso/escuta (sem falar nem em
    // estado de dor/raiva/tristeza), ela retribui visivelmente o sorriso.
    const sinalSorriso = dadosVisao?.sinais?.sorriso ?? 0
    if (
      aaAtual.current <= 0.01 &&
      ohAtual.current <= 0.01 &&
      dadosVisao?.detectado &&
      sinalSorriso > 0.15 &&
      !["Tristeza", "Dor", "Raiva", "Medo", "Frustracao"].includes(estado)
    ) {
      const intensidade = Math.min(0.70, (sinalSorriso - 0.12) * 1.35)
      for (const { malha, indice } of setup.alvos.get("Fcl_MTH_Joy") ?? []) {
        if (malha.morphTargetInfluences) {
          malha.morphTargetInfluences[indice] = Math.max(
            malha.morphTargetInfluences[indice] ?? 0,
            intensidade,
          )
        }
      }
      for (const { malha, indice } of setup.alvos.get("Fcl_EYE_Joy") ?? []) {
        if (malha.morphTargetInfluences) {
          malha.morphTargetInfluences[indice] = Math.max(
            malha.morphTargetInfluences[indice] ?? 0,
            intensidade * 0.6,
          )
        }
      }
      for (const { malha, indice } of setup.alvos.get("Fcl_BRW_Joy") ?? []) {
        if (malha.morphTargetInfluences) {
          malha.morphTargetInfluences[indice] = Math.max(
            malha.morphTargetInfluences[indice] ?? 0,
            intensidade * 0.5,
          )
        }
      }
    }

    // ==ENSAIO (sliders FACS)==: o VRM não conhece nomes ARKit, por isso os
    // pesos manuais são aplicados AQUI, depois do vrm.update — o que o ensaio
    // manda ganha ao estado, e é assim que se testa um morph isolado.
    const manuais = usarLoja.getState().pesosManuais
    for (const [arkit, peso] of Object.entries(manuais)) {
      const alvoMorph = FACS_PARA_VROID[arkit]
      if (!alvoMorph) continue
      for (const { malha, indice } of setup.alvos.get(alvoMorph) ?? []) {
        if (malha.morphTargetInfluences) malha.morphTargetInfluences[indice] = peso
      }
    }

    // 6. Telemetria de FPS.
    quadro.current.t += dt
    quadro.current.n += 1
    if (quadro.current.t >= 0.5) {
      definirTelemetria({ fps: Math.round(quadro.current.n / quadro.current.t) })
      quadro.current = { t: 0, n: 0 }
    }
  })

  if (!vrm) return null
  return <primitive object={vrm.scene} position={[0, 0, 0]} />
}