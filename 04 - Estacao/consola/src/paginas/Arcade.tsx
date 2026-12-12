// ───────────────────────────────────────────────────────────────────────────
//  A SALA DAS MÁQUINAS (#/arcade) — O Gabinete Arcade Cyber-Gótico da Consola.
//
//  O corpo é UM só: a página `corpo.html` do relé (:7801).
//  Esta janela envolve o motor numa moldura Cyber-Gótica de alta visibilidade,
//  obedecendo estritamente ao Design System dinâmico (variáveis CSS globais),
//  proporcionando escalonamento 4:3 maximizado, modo Tela Cheia Imersivo (onde
//  tudo é ocultado para deixar apenas o ecrã puro com HUD flutuante dinâmico),
//  filtro retrô CRT scanlines opcional, prateleira tátil de acesso a cartuchos,
//  captura de teclado na consola mãe, suporte a controles externos (Xbox /
//  Gamepad API nativo / USB / Bluetooth), mapeador de teclas e telemetria MCP.
// ───────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import {
  obterUrlSala,
  comandoSala,
  lerRomsSala,
  lerSala,
  tamanhoLegivel,
  type EstadoSala,
  type MaquinaSala,
  type RomsSala,
} from "./salaMaquinas"
import {
  MAQUINAS,
  fraseDePausa,
  listaDaMaquina,
  podeCarregar,
  recadoDaSala,
  romEscolhida,
} from "./arcade/escolha"
import {
  ArcadeController,
  TECLAS_REMOTO_CONHECIDAS,
  traduzirTeclaParaEmulador,
  carregarMapaStorage,
  salvarMapaStorage,
  MAPA_ARCADE_PADRAO,
  type MapeamentoControle,
} from "./arcade/ArcadeController"
import {
  ArcadeTouchController,
  type ConfiguracaoTouch,
  carregarConfigTouchStorage,
  salvarConfigTouchStorage,
} from "./arcade/ArcadeTouchController"

const POLIMENTO_MS = 3000
const CHAVE_SCANLINES = "raven.arcade.scanlines"
const CHAVE_TOUCH = "raven.arcade.touch_controller"

const detectarDispositivoTouch = () => {
  if (typeof window === "undefined") return false
  const salvo = localStorage.getItem(CHAVE_TOUCH)
  if (salvo !== null) return salvo === "true"
  return Boolean(
    navigator.maxTouchPoints > 0 ||
      "ontouchstart" in window ||
      /iPad|iPhone|Android|Tablet/i.test(navigator.userAgent)
  )
}

type Recado = { tom: "bom" | "mau"; texto: string }

type AbaDispositivo = "pc" | "ipad"
type PerfilConsole = "todos" | "snes" | "mega" | "gba" | "n64" | "ps1" | "nes"
type CategoriaAcao = "dpad" | "acao" | "gatilhos" | "sistema"

interface ItemAcaoControle {
  id: keyof MapeamentoControle
  categoria: CategoriaAcao
  glifo: string
  padrao: string
  rotuloUniversal: string
  descUniversal: string
  nomesPorConsole: Record<
    Exclude<PerfilConsole, "todos">,
    { rotulo: string; desc: string; relevante: boolean }
  >
}

const CATEGORIAS_ACOES: { id: CategoriaAcao; rotulo: string; icone: string }[] = [
  { id: "dpad", rotulo: "Direcionais (D-Pad & Analógico)", icone: "🧭" },
  { id: "acao", rotulo: "Botões de Ação Frontais", icone: "🎯" },
  { id: "gatilhos", rotulo: "Gatilhos & Ombros", icone: "🛡️" },
  { id: "sistema", rotulo: "Sistema & Navegação", icone: "⏸️" },
]

const PERFIS_CONSOLE: { id: PerfilConsole; rotulo: string; icone: string }[] = [
  { id: "todos", rotulo: "Todos", icone: "✨" },
  { id: "snes", rotulo: "SNES", icone: "🎮" },
  { id: "mega", rotulo: "Mega Drive", icone: "🕹️" },
  { id: "gba", rotulo: "GBA", icone: "👾" },
  { id: "n64", rotulo: "N64", icone: "⚡" },
  { id: "ps1", rotulo: "PS1", icone: "⚔️" },
  { id: "nes", rotulo: "NES", icone: "📜" },
]

const ACOES_CONTROLE: ItemAcaoControle[] = [
  // ── 1. DIRECIONAIS ────────────────────────────────────────────────────────
  {
    id: "up",
    categoria: "dpad",
    glifo: "▲",
    padrao: "ArrowUp",
    rotuloUniversal: "D-Pad Cima",
    descUniversal: "Mover para cima / Avançar",
    nomesPorConsole: {
      snes: { rotulo: "D-Pad Cima", desc: "Mover para cima", relevante: true },
      mega: { rotulo: "D-Pad Cima", desc: "Mover para cima", relevante: true },
      gba: { rotulo: "D-Pad Cima", desc: "Mover para cima", relevante: true },
      n64: { rotulo: "D-Pad / Stick Cima", desc: "Mover para frente", relevante: true },
      ps1: { rotulo: "D-Pad Cima", desc: "Mover para cima", relevante: true },
      nes: { rotulo: "D-Pad Cima", desc: "Mover para cima", relevante: true },
    },
  },
  {
    id: "down",
    categoria: "dpad",
    glifo: "▼",
    padrao: "ArrowDown",
    rotuloUniversal: "D-Pad Baixo",
    descUniversal: "Mover para baixo / Agachar",
    nomesPorConsole: {
      snes: { rotulo: "D-Pad Baixo", desc: "Mover para baixo / Agachar", relevante: true },
      mega: { rotulo: "D-Pad Baixo", desc: "Mover para baixo / Agachar", relevante: true },
      gba: { rotulo: "D-Pad Baixo", desc: "Mover para baixo / Agachar", relevante: true },
      n64: { rotulo: "D-Pad / Stick Baixo", desc: "Mover para trás", relevante: true },
      ps1: { rotulo: "D-Pad Baixo", desc: "Mover para baixo / Agachar", relevante: true },
      nes: { rotulo: "D-Pad Baixo", desc: "Mover para baixo / Agachar", relevante: true },
    },
  },
  {
    id: "left",
    categoria: "dpad",
    glifo: "◄",
    padrao: "ArrowLeft",
    rotuloUniversal: "D-Pad Esquerda",
    descUniversal: "Mover para a esquerda",
    nomesPorConsole: {
      snes: { rotulo: "D-Pad Esquerda", desc: "Mover para a esquerda", relevante: true },
      mega: { rotulo: "D-Pad Esquerda", desc: "Mover para a esquerda", relevante: true },
      gba: { rotulo: "D-Pad Esquerda", desc: "Mover para a esquerda", relevante: true },
      n64: { rotulo: "D-Pad / Stick Esquerda", desc: "Mover para a esquerda", relevante: true },
      ps1: { rotulo: "D-Pad Esquerda", desc: "Mover para a esquerda", relevante: true },
      nes: { rotulo: "D-Pad Esquerda", desc: "Mover para a esquerda", relevante: true },
    },
  },
  {
    id: "right",
    categoria: "dpad",
    glifo: "►",
    padrao: "ArrowRight",
    rotuloUniversal: "D-Pad Direita",
    descUniversal: "Mover para a direita",
    nomesPorConsole: {
      snes: { rotulo: "D-Pad Direita", desc: "Mover para a direita", relevante: true },
      mega: { rotulo: "D-Pad Direita", desc: "Mover para a direita", relevante: true },
      gba: { rotulo: "D-Pad Direita", desc: "Mover para a direita", relevante: true },
      n64: { rotulo: "D-Pad / Stick Direita", desc: "Mover para a direita", relevante: true },
      ps1: { rotulo: "D-Pad Direita", desc: "Mover para a direita", relevante: true },
      nes: { rotulo: "D-Pad Direita", desc: "Mover para a direita", relevante: true },
    },
  },

  // ── 2. BOTÕES DE AÇÃO FRONTAIS ─────────────────────────────────────────────
  {
    id: "a",
    categoria: "acao",
    glifo: "A",
    padrao: "KeyX",
    rotuloUniversal: "Ação A (Pulo / Confirmar)",
    descUniversal: "Ação primária universal (SNES B · GBA A · PS1 Cruz)",
    nomesPorConsole: {
      snes: { rotulo: "Botão B (SNES)", desc: "Pulo / Confirmar (Ação principal)", relevante: true },
      mega: { rotulo: "Botão B (Mega Drive)", desc: "Pulo / Ação central", relevante: true },
      gba: { rotulo: "Botão A (GBA)", desc: "Pulo / Confirmar / Ação principal", relevante: true },
      n64: { rotulo: "Botão A (N64 Azul)", desc: "Pulo / Ação principal", relevante: true },
      ps1: { rotulo: "Botão ✕ Cruz (PS1)", desc: "Confirmar / Pulo", relevante: true },
      nes: { rotulo: "Botão A (NES)", desc: "Pulo / Confirmar", relevante: true },
    },
  },
  {
    id: "b",
    categoria: "acao",
    glifo: "B",
    padrao: "KeyZ",
    rotuloUniversal: "Ação B (Ataque / Correr)",
    descUniversal: "Ação secundária universal (SNES Y · GBA B · PS1 Quadrado)",
    nomesPorConsole: {
      snes: { rotulo: "Botão Y (SNES)", desc: "Ataque / Correr / Tiro", relevante: true },
      mega: { rotulo: "Botão A (Mega Drive)", desc: "Ataque / Golpe esquerdo", relevante: true },
      gba: { rotulo: "Botão B (GBA)", desc: "Ataque / Correr / Cancelar", relevante: true },
      n64: { rotulo: "Botão B (N64 Verde)", desc: "Ataque / Ação secundária", relevante: true },
      ps1: { rotulo: "Botão ◼ Quadrado (PS1)", desc: "Ataque / Correr / Ação", relevante: true },
      nes: { rotulo: "Botão B (NES)", desc: "Ataque / Tiro", relevante: true },
    },
  },
  {
    id: "x",
    categoria: "acao",
    glifo: "X",
    padrao: "KeyS",
    rotuloUniversal: "Ação X (Superior / Especial)",
    descUniversal: "Ação terciária superior (SNES X · PS1 Triângulo)",
    nomesPorConsole: {
      snes: { rotulo: "Botão X (SNES)", desc: "Ação superior / Troca de item", relevante: true },
      mega: { rotulo: "Botão X (Mega 6-Botões)", desc: "Golpe superior esquerdo", relevante: true },
      gba: { rotulo: "Botão X (Não usado)", desc: "GBA possui apenas 2 botões frontais", relevante: false },
      n64: { rotulo: "Botão C-Cima (N64)", desc: "Câmera / Ação C-Up", relevante: true },
      ps1: { rotulo: "Botão ▲ Triângulo (PS1)", desc: "Menu / Especial / Câmera", relevante: true },
      nes: { rotulo: "Botão X (Não usado)", desc: "NES possui apenas 2 botões frontais", relevante: false },
    },
  },
  {
    id: "y",
    categoria: "acao",
    glifo: "Y",
    padrao: "KeyA",
    rotuloUniversal: "Ação Y (Lateral / Auxiliar)",
    descUniversal: "Ação quaternária lateral (SNES A · PS1 Círculo)",
    nomesPorConsole: {
      snes: { rotulo: "Botão A (SNES)", desc: "Ação lateral / Girar / Dash", relevante: true },
      mega: { rotulo: "Botão C (Mega Drive)", desc: "Pulo / Golpe direito", relevante: true },
      gba: { rotulo: "Botão Y (Não usado)", desc: "GBA possui apenas 2 botões frontais", relevante: false },
      n64: { rotulo: "Botão C-Esquerda (N64)", desc: "Câmera / Ação C-Left", relevante: true },
      ps1: { rotulo: "Botão ◯ Círculo (PS1)", desc: "Cancelar / Ação lateral", relevante: true },
      nes: { rotulo: "Botão Y (Não usado)", desc: "NES possui apenas 2 botões frontais", relevante: false },
    },
  },

  // ── 3. GATILHOS E OMBROS ──────────────────────────────────────────────────
  {
    id: "l",
    categoria: "gatilhos",
    glifo: "L",
    padrao: "KeyQ",
    rotuloUniversal: "Gatilho L (Ombro Esquerdo)",
    descUniversal: "Ombro superior esquerdo (L / LB / L1)",
    nomesPorConsole: {
      snes: { rotulo: "Ombro L (SNES)", desc: "Ombro superior esquerdo", relevante: true },
      mega: { rotulo: "Botão Y (Mega 6-Botões)", desc: "Golpe superior central", relevante: true },
      gba: { rotulo: "Ombro L (GBA)", desc: "Gatilho superior esquerdo", relevante: true },
      n64: { rotulo: "Ombro L (N64)", desc: "Gatilho superior esquerdo", relevante: true },
      ps1: { rotulo: "Gatilho L1 (PS1)", desc: "Ombro superior esquerdo", relevante: true },
      nes: { rotulo: "Gatilho L (Não usado)", desc: "NES não possui gatilhos", relevante: false },
    },
  },
  {
    id: "r",
    categoria: "gatilhos",
    glifo: "R",
    padrao: "KeyW",
    rotuloUniversal: "Gatilho R (Ombro Direito)",
    descUniversal: "Ombro superior direito (R / RB / R1)",
    nomesPorConsole: {
      snes: { rotulo: "Ombro R (SNES)", desc: "Ombro superior direito", relevante: true },
      mega: { rotulo: "Botão Z (Mega 6-Botões)", desc: "Golpe superior direito", relevante: true },
      gba: { rotulo: "Ombro R (GBA)", desc: "Gatilho superior direito", relevante: true },
      n64: { rotulo: "Ombro R (N64)", desc: "Escudo / Gatilho direito", relevante: true },
      ps1: { rotulo: "Gatilho R1 (PS1)", desc: "Ombro superior direito", relevante: true },
      nes: { rotulo: "Gatilho R (Não usado)", desc: "NES não possui gatilhos", relevante: false },
    },
  },
  {
    id: "z",
    categoria: "gatilhos",
    glifo: "Z",
    padrao: "KeyC",
    rotuloUniversal: "Gatilho Z (N64 Traseiro)",
    descUniversal: "Gatilho traseiro central (Z / LT)",
    nomesPorConsole: {
      snes: { rotulo: "Gatilho Z (Extra)", desc: "Não utilizado no SNES", relevante: false },
      mega: { rotulo: "Gatilho Z (Extra)", desc: "Não utilizado no Mega Drive", relevante: false },
      gba: { rotulo: "Gatilho Z (Extra)", desc: "Não utilizado no GBA", relevante: false },
      n64: { rotulo: "Gatilho Z (N64 Traseiro)", desc: "Mira / Agachar / Ação Z", relevante: true },
      ps1: { rotulo: "Gatilho Z (Extra)", desc: "Não utilizado no PS1", relevante: false },
      nes: { rotulo: "Gatilho Z (Extra)", desc: "Não utilizado no NES", relevante: false },
    },
  },
  {
    id: "l2",
    categoria: "gatilhos",
    glifo: "L2",
    padrao: "KeyE",
    rotuloUniversal: "Gatilho L2 (Gatilho Inferior Esq)",
    descUniversal: "Gatilho analógico inferior esquerdo (LT / L2)",
    nomesPorConsole: {
      snes: { rotulo: "Gatilho L2 (Extra)", desc: "Não utilizado no SNES", relevante: false },
      mega: { rotulo: "Gatilho L2 (Extra)", desc: "Não utilizado no Mega Drive", relevante: false },
      gba: { rotulo: "Gatilho L2 (Extra)", desc: "Não utilizado no GBA", relevante: false },
      n64: { rotulo: "C-Baixo (N64)", desc: "Câmera / Ação C-Down", relevante: true },
      ps1: { rotulo: "Gatilho L2 (PS1)", desc: "Gatilho inferior esquerdo", relevante: true },
      nes: { rotulo: "Gatilho L2 (Extra)", desc: "Não utilizado no NES", relevante: false },
    },
  },
  {
    id: "r2",
    categoria: "gatilhos",
    glifo: "R2",
    padrao: "KeyR",
    rotuloUniversal: "Gatilho R2 (Gatilho Inferior Dir)",
    descUniversal: "Gatilho analógico inferior direito (RT / R2)",
    nomesPorConsole: {
      snes: { rotulo: "Gatilho R2 (Extra)", desc: "Não utilizado no SNES", relevante: false },
      mega: { rotulo: "Gatilho R2 (Extra)", desc: "Não utilizado no Mega Drive", relevante: false },
      gba: { rotulo: "Gatilho R2 (Extra)", desc: "Não utilizado no GBA", relevante: false },
      n64: { rotulo: "C-Direita (N64)", desc: "Câmera / Ação C-Right", relevante: true },
      ps1: { rotulo: "Gatilho R2 (PS1)", desc: "Gatilho inferior direito", relevante: true },
      nes: { rotulo: "Gatilho R2 (Extra)", desc: "Não utilizado no NES", relevante: false },
    },
  },

  // ── 4. SISTEMA E MENUS ────────────────────────────────────────────────────
  {
    id: "start",
    categoria: "sistema",
    glifo: "▶",
    padrao: "Enter",
    rotuloUniversal: "Start (Iniciar / Pausa)",
    descUniversal: "Pausa no jogo e acesso a menus",
    nomesPorConsole: {
      snes: { rotulo: "Start (SNES)", desc: "Iniciar / Pausa", relevante: true },
      mega: { rotulo: "Start (Mega Drive)", desc: "Iniciar / Pausa", relevante: true },
      gba: { rotulo: "Start (GBA)", desc: "Iniciar / Pausa", relevante: true },
      n64: { rotulo: "Start (N64 Vermelho)", desc: "Iniciar / Pausa", relevante: true },
      ps1: { rotulo: "Start (PS1)", desc: "Iniciar / Pausa", relevante: true },
      nes: { rotulo: "Start (NES)", desc: "Iniciar / Pausa", relevante: true },
    },
  },
  {
    id: "select",
    categoria: "sistema",
    glifo: "⎋",
    padrao: "ShiftRight",
    rotuloUniversal: "Select (Trocar / Menu)",
    descUniversal: "Seleção secundária (Select / Back / Share)",
    nomesPorConsole: {
      snes: { rotulo: "Select (SNES)", desc: "Selecionar / Trocar item", relevante: true },
      mega: { rotulo: "Mode (Mega Drive)", desc: "Alternar modo 3/6 botões", relevante: true },
      gba: { rotulo: "Select (GBA)", desc: "Selecionar opção", relevante: true },
      n64: { rotulo: "Select / View (N64)", desc: "Mudar visão / mapa", relevante: true },
      ps1: { rotulo: "Select (PS1)", desc: "Selecionar / Menu secundário", relevante: true },
      nes: { rotulo: "Select (NES)", desc: "Selecionar 1/2 Jogadores", relevante: true },
    },
  },
]

export default function Arcade() {
  const [sala, setSala] = useState<EstadoSala | null>(null)
  const [roms, setRoms] = useState<RomsSala | null>(null)
  const [maquina, setMaquina] = useState<MaquinaSala>("snes")
  const [rom, setRom] = useState("")
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [recado, setRecado] = useState<Recado | null>(null)
  const [geracao, setGeracao] = useState(0)
  const [ecraCheio, setEcraCheio] = useState(false)
  const [hudFlutuanteVisivel, setHudFlutuanteVisivel] = useState(false)
  const [filtroRom, setFiltroRom] = useState("")

  const timerHudRef = useRef<number | null>(null)
  const sectionRef = useRef<HTMLElement | null>(null)
  const corpo = useRef<HTMLIFrameElement | null>(null)

  // Preferência de Scanlines CRT
  const [scanlinesAtivas, setScanlinesAtivas] = useState(() => {
    if (typeof localStorage === "undefined") return true
    return localStorage.getItem(CHAVE_SCANLINES) !== "false"
  })

  // Controle Touch Glassmorphism para iPad / Tablets
  const [controleTouchAtivo, setControleTouchAtivo] = useState<boolean>(detectarDispositivoTouch)

  const alternarControleTouch = useCallback(() => {
    setControleTouchAtivo((prev) => {
      const prox = !prev
      try {
        localStorage.setItem(CHAVE_TOUCH, String(prox))
      } catch {}
      return prox
    })
  }, [])

  const alternarScanlines = () => {
    setScanlinesAtivas((prev) => {
      const proximo = !prev
      try {
        localStorage.setItem(CHAVE_SCANLINES, String(proximo))
      } catch {
        /* storage indisponível */
      }
      return proximo
    })
  }

  // Controle Externo (Xbox / Gamepad API / Teclado) & Mapeador
  const controllerRef = useRef<ArcadeController | null>(null)
  const [controleInfo, setControleInfo] = useState<{
    conectado: boolean
    tipo: "gamepad" | "teclado" | "nenhum"
    status: string
    nome?: string
    ultimoBotao: string | null
    ultimoHex: string | null
  }>({
    conectado: false,
    tipo: "nenhum",
    status: "Nenhum controle externo",
    ultimoBotao: null,
    ultimoHex: null,
  })

  // Modal de Configuração & Mapeamento de Teclas
  const [modalConfigAberto, setModalConfigAberto] = useState(false)
  const [abaDispositivo, setAbaDispositivo] = useState<AbaDispositivo>("pc")
  const [perfilConsole, setPerfilConsole] = useState<PerfilConsole>("todos")
  const [mapaControle, setMapaControle] = useState<MapeamentoControle>(carregarMapaStorage)
  const [configTouch, setConfigTouch] = useState<ConfiguracaoTouch>(carregarConfigTouchStorage)
  const [capturandoAcao, setCapturandoAcao] = useState<keyof MapeamentoControle | null>(null)
  const [sniffedKey, setSniffedKey] = useState<{ code: string; key: string } | null>(null)

  const abrirModalConfig = useCallback((disp?: AbaDispositivo) => {
    if (disp) setAbaDispositivo(disp)
    if (maquina === "snes" || maquina === "gba" || maquina === "n64" || maquina === "ps1") {
      setPerfilConsole(maquina)
    }
    setModalConfigAberto(true)
  }, [maquina])

  const aplicarPreset = useCallback((tipo: "setas" | "wasd" | "padrao") => {
    let novo: MapeamentoControle
    if (tipo === "wasd") {
      novo = {
        up: "KeyW",
        down: "KeyS",
        left: "KeyA",
        right: "KeyD",
        a: "KeyK",
        b: "KeyJ",
        x: "KeyI",
        y: "KeyU",
        l: "KeyL",
        r: "KeyO",
        z: "KeyN",
        l2: "KeyH",
        r2: "KeyY",
        start: "Enter",
        select: "Space",
      }
    } else if (tipo === "setas") {
      novo = {
        up: "ArrowUp",
        down: "ArrowDown",
        left: "ArrowLeft",
        right: "ArrowRight",
        a: "KeyX",
        b: "KeyZ",
        x: "KeyS",
        y: "KeyA",
        l: "KeyQ",
        r: "KeyW",
        z: "KeyC",
        l2: "KeyE",
        r2: "KeyR",
        start: "Enter",
        select: "ShiftRight",
      }
    } else {
      novo = { ...MAPA_ARCADE_PADRAO }
    }
    setMapaControle(novo)
    salvarMapaStorage(novo)
  }, [])

  const mapaControleRef = useRef(mapaControle)
  mapaControleRef.current = mapaControle

  const maquinaRef = useRef(maquina)
  maquinaRef.current = maquina

  const capturandoAcaoRef = useRef(capturandoAcao)
  capturandoAcaoRef.current = capturandoAcao

  const modalConfigAbertoRef = useRef(modalConfigAberto)
  modalConfigAbertoRef.current = modalConfigAberto

  const atualizarConfigTouch = useCallback((parcial: Partial<ConfiguracaoTouch>) => {
    setConfigTouch((prev) => {
      const novo = { ...prev, ...parcial }
      salvarConfigTouchStorage(novo)
      return novo
    })
  }, [])

  const ler = useCallback(async () => {
    const [estado, catalogo] = await Promise.all([lerSala(), lerRomsSala()])
    setSala(estado)
    if (catalogo) setRoms(catalogo)
    return { estado, catalogo }
  }, [])

  const despacharBotaoTouch = useCallback(
    (botao: string, acao: "premir" | "largar") => {
      // 1. Envia comando tátil direto ao corpo emulador
      corpo.current?.contentWindow?.postMessage(
        {
          tipo: "botao_touch",
          botao,
          acao,
        },
        "*",
      )

      // 2. Mapeia para KeyboardEvent correspondente para cobertura de todos os emuladores
      const codigoMapeado = mapaControle[botao as keyof MapeamentoControle]
      if (codigoMapeado) {
        corpo.current?.contentWindow?.postMessage(
          {
            tipo: "tecla_evento",
            tipoEvento: acao === "premir" ? "keydown" : "keyup",
            code: codigoMapeado,
          },
          "*",
        )
      }
    },
    [mapaControle],
  )

  useEffect(() => {
    void ler()
  }, [ler])

  // Polimento periódico: a cada 3s atualiza a telemetria do relé
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void lerSala().then(setSala)
    }, POLIMENTO_MS)
    return () => clearInterval(t)
  }, [])

  const listaCompleta = useMemo(() => listaDaMaquina(roms, maquina), [roms, maquina])

  const lista = useMemo(() => {
    if (!filtroRom.trim()) return listaCompleta
    const termo = filtroRom.toLowerCase()
    return listaCompleta.filter((r) => r.nome.toLowerCase().includes(termo))
  }, [listaCompleta, filtroRom])

  // Ao trocar de máquina, escolhe o primeiro cartucho válido
  useEffect(() => {
    setRom((actual) => romEscolhida(listaCompleta, actual))
  }, [listaCompleta])

  // Inicializa o gerenciador de controles Arcade (Gamepad API / Xbox / Teclado)
  useEffect(() => {
    const ctrl = new ArcadeController()
    controllerRef.current = ctrl

    ctrl.onStatusChange((msg, conectado, tipo, nome) => {
      setControleInfo((prev) => ({
        ...prev,
        status: msg,
        conectado,
        tipo: tipo || (conectado ? "gamepad" : "nenhum"),
        nome: nome || msg,
      }))
    })

    ctrl.onTecla((code, acao, botaoNome) => {
      setControleInfo((prev) => ({
        ...prev,
        ultimoBotao: `${botaoNome} (${acao === "premir" ? "pressionado" : "solto"})`,
      }))

      // Se o modal de configuração de teclas estiver capturando:
      if (modalConfigAbertoRef.current && capturandoAcaoRef.current && acao === "premir") {
        const acaoAlvo = capturandoAcaoRef.current
        setMapaControle((antigo) => {
          const novo = { ...antigo, [acaoAlvo]: code }
          salvarMapaStorage(novo)
          return novo
        })
        setCapturandoAcao(null)
        setSniffedKey({ code, key: botaoNome })
        return
      }

      // Traduz e despacha
      const trad = traduzirTeclaParaEmulador(code, mapaControleRef.current, maquinaRef.current)
      const codeAlvo = trad ? trad.code : code

      corpo.current?.contentWindow?.postMessage(
        {
          tipo: "tecla_evento",
          tipoEvento: acao === "premir" ? "keydown" : "keyup",
          code: codeAlvo,
        },
        "*",
      )
    })

    ctrl.onDadosBrutos((dados) => {
      setControleInfo((prev) => ({
        ...prev,
        ultimoHex: dados.hex,
      }))
    })

    ctrl.iniciarLoopGamepad()

    return () => {
      ctrl.desconectar()
      controllerRef.current = null
    }
  }, [])

  // Encaminha teclas do teclado e atalhos de controle remoto para o emulador
  useEffect(() => {
    const aoTeclar = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement)?.tagName
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return

      // Sniffer do modal de configuração ativo
      if (modalConfigAberto) {
        setSniffedKey({ code: ev.code, key: ev.key })
        if (capturandoAcao) {
          ev.preventDefault()
          const novo = { ...mapaControle, [capturandoAcao]: ev.code }
          setMapaControle(novo)
          salvarMapaStorage(novo)
          setCapturandoAcao(null)
          return
        }
      }

      const chaveDetectada = ev.code || ev.key
      if (TECLAS_REMOTO_CONHECIDAS.has(ev.code) || TECLAS_REMOTO_CONHECIDAS.has(ev.key)) {
        ev.preventDefault()

        const trad = traduzirTeclaParaEmulador(chaveDetectada, mapaControle, maquina)
        if (trad) {
          setControleInfo((prev) => ({
            ...prev,
            conectado: true,
            status: "Controle Remoto / Teclado Ativo",
            ultimoBotao: `${trad.acaoCanonica} (${chaveDetectada})`,
          }))

          corpo.current?.contentWindow?.postMessage(
            {
              tipo: "tecla_evento",
              tipoEvento: ev.type,
              code: trad.code,
              key: ev.key,
            },
            "*",
          )
        }
      }
    }

    window.addEventListener("keydown", aoTeclar)
    window.addEventListener("keyup", aoTeclar)
    return () => {
      window.removeEventListener("keydown", aoTeclar)
      window.removeEventListener("keyup", aoTeclar)
    }
  }, [modalConfigAberto, capturandoAcao, mapaControle, maquina])

  // Detecta alteração de estado de ecrã inteiro nativo
  useEffect(() => {
    const aoMudarFullscreen = () => {
      const estaCheio = Boolean(document.fullscreenElement)
      setEcraCheio(estaCheio)
      setTimeout(() => {
        corpo.current?.focus()
        corpo.current?.contentWindow?.postMessage({ tipo: "acordar_audio" }, "*")
      }, 150)
    }
    document.addEventListener("fullscreenchange", aoMudarFullscreen)
    return () => document.removeEventListener("fullscreenchange", aoMudarFullscreen)
  }, [])

  // Trava de rolagem / movimentação / zoom do iPad em Tela Cheia
  useEffect(() => {
    if (!ecraCheio) return

    // Bloqueia QUALQUER rolagem, deslocamento ou arraste da janela
    const travarMovimento = (e: TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault()
      }
    }

    let ultimoToqueConsola = 0
    const travarDuploToque = (e: TouchEvent) => {
      const agora = Date.now()
      if (agora - ultimoToqueConsola < 320) {
        if (e.cancelable) e.preventDefault()
      }
      ultimoToqueConsola = agora
    }

    const travarDblClick = (e: MouseEvent) => {
      e.preventDefault()
    }

    const travarGesto = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault()
      }
    }

    const prevOverflow = document.body.style.overflow
    const prevPos = document.body.style.position
    const prevWidth = document.body.style.width
    const prevHeight = document.body.style.height

    document.body.style.overflow = "hidden"
    document.body.style.position = "fixed"
    document.body.style.width = "100%"
    document.body.style.height = "100%"
    document.documentElement.style.overflow = "hidden"

    window.addEventListener("touchmove", travarMovimento, { passive: false })
    document.addEventListener("touchmove", travarMovimento, { passive: false })
    document.addEventListener("touchend", travarDuploToque, { passive: false })
    document.addEventListener("dblclick", travarDblClick, { capture: true })
    document.addEventListener("gesturestart", travarGesto, { passive: false })
    document.addEventListener("gesturechange", travarGesto, { passive: false })

    return () => {
      window.removeEventListener("touchmove", travarMovimento)
      document.removeEventListener("touchmove", travarMovimento)
      document.removeEventListener("touchend", travarDuploToque)
      document.removeEventListener("dblclick", travarDblClick, { capture: true })
      document.removeEventListener("gesturestart", travarGesto)
      document.removeEventListener("gesturechange", travarGesto)
      document.body.style.overflow = prevOverflow
      document.body.style.position = prevPos
      document.body.style.width = prevWidth
      document.body.style.height = prevHeight
      document.documentElement.style.overflow = ""
    }
  }, [ecraCheio])

  // Comportamento do HUD flutuante no modo Tela Cheia
  const registrarMovimentoMouse = useCallback(() => {
    if (!ecraCheio) return
    setHudFlutuanteVisivel(true)
    if (timerHudRef.current) clearTimeout(timerHudRef.current)
    timerHudRef.current = window.setTimeout(() => {
      setHudFlutuanteVisivel(false)
    }, 2500)
  }, [ecraCheio])

  useEffect(() => {
    if (!ecraCheio) {
      setHudFlutuanteVisivel(false)
      if (timerHudRef.current) clearTimeout(timerHudRef.current)
      return
    }
    registrarMovimentoMouse()
    window.addEventListener("mousemove", registrarMovimentoMouse)
    return () => {
      window.removeEventListener("mousemove", registrarMovimentoMouse)
      if (timerHudRef.current) clearTimeout(timerHudRef.current)
    }
  }, [ecraCheio, registrarMovimentoMouse])

  const estado = recado ?? recadoDaSala(sala)
  const aceso = sala?.corpo === "aberto"
  const pode = podeCarregar(sala, maquina, rom)

  const carregarCartuchoEspecifico = async (nomeRom: string) => {
    setRom(nomeRom)
    setOcupado("carregar")
    setRecado({ tom: "bom", texto: `A transferir ${nomeRom} para a máquina…` })
    const r = await comandoSala("carregar", { maquina, rom: nomeRom }, 20_000)
    setOcupado(null)
    if (r.ok) {
      setRecado({ tom: "bom", texto: `${maquina.toUpperCase()} · ${nomeRom} — a correr` })
      void ler()
      setTimeout(() => {
        corpo.current?.focus()
        corpo.current?.contentWindow?.postMessage({ tipo: "acordar_audio" }, "*")
      }, 150)
    } else {
      setRecado({ tom: "mau", texto: `Falha ao carregar: ${r.erro ?? "o corpo não respondeu"}` })
    }
  }

  const carregar = async () => {
    if (!rom) return
    await carregarCartuchoEspecifico(rom)
  }

  const pausar = async () => {
    setOcupado("pausa")
    const r = await comandoSala("pausa", { valor: !sala?.pausado })
    setOcupado(null)
    if (!r.ok) setRecado({ tom: "mau", texto: `Não foi possível pausar: ${r.erro ?? "—"}` })
    else setRecado(null)
    void ler()
  }

  const fotografar = () => {
    window.open(`${obterUrlSala()}/ecra.png?t=${Date.now()}`, "_blank", "noopener")
  }

  const alternarTelaCheia = async () => {
    try {
      if (!document.fullscreenElement) {
        await sectionRef.current?.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Fallback para toggle de classe se a API do browser falhar
      setEcraCheio((prev) => !prev)
    }
  }

  const recomecar = () => {
    setGeracao((g) => g + 1)
    setRecado({ tom: "bom", texto: "A reiniciar o corpo do motor…" })
  }

  return (
    <section ref={sectionRef} className={"arcade" + (ecraCheio ? " em-ecra-cheio" : "")}>
      {/* ── BOTÕES SUPERIORES DE TELA CHEIA (✕ SAIR & ⚙️ CONFIGURAR) ─────────── */}
      {ecraCheio && (
        <>
          <button
            type="button"
            className="arcade-btn-fechar-ecra-cheio"
            onClick={alternarTelaCheia}
            title="Sair da Tela Cheia (✕)"
            aria-label="Sair da Tela Cheia"
          >
            ✕
          </button>
          <button
            type="button"
            className="arcade-btn-config-ecra-cheio"
            onClick={() => abrirModalConfig()}
            title="Configurar Controles e Botões (⚙️)"
            aria-label="Configurar Botões"
          >
            ⚙️
          </button>
        </>
      )}

      {/* ── MODO TELA CHEIA: HUD FLUTUANTE DISCRETO (AUTO-FADE) ──────────────── */}
      {ecraCheio && (
        <aside
          className={"arcade-cinema-hud" + (hudFlutuanteVisivel ? " visivel" : "")}
          aria-label="Controles Flutuantes da Tela Cheia"
        >
          <div className="arcade-cinema-hud-conteudo">
            <span className="arcade-cinema-jogo">
              <b>{maquina.toUpperCase()}</b> · {rom ? rom.replace(/\.(nes|sfc|smc|gba|gb|gbc|z64|n64|v64|iso|chd|cue|pbp|bin)$/i, "") : "Sem cartucho"}
            </span>
            <button
              type="button"
              className="arcade-cinema-btn"
              onClick={pausar}
              title="Pausar ou retomar jogo"
            >
              {fraseDePausa(sala) === "pausar" ? "⏸ Pausa" : "▶ Retomar"}
            </button>
            <button
              type="button"
              className={"arcade-cinema-btn" + (scanlinesAtivas ? " ativo" : "")}
              onClick={alternarScanlines}
              title="Alternar Scanlines CRT"
            >
              📺 CRT {scanlinesAtivas ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              className={"arcade-cinema-btn" + (controleTouchAtivo ? " ativo" : "")}
              onClick={alternarControleTouch}
              title="Alternar Controle Touch Glassmorphism para iPad"
            >
              📱 Touch {controleTouchAtivo ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              className="arcade-cinema-btn sair"
              onClick={alternarTelaCheia}
              title="Sair do modo Tela Cheia (Esc)"
            >
              🗗 Sair da Tela Cheia
            </button>
          </div>
        </aside>
      )}

      {/* ── CABEÇALHO SUPERIOR (Oculto em Tela Cheia) ───────────────────────── */}
      {!ecraCheio && (
        <header className="arcade-topo">
          <div className="arcade-topo-esq">
            <a href="#" className="arcade-btn-voltar" title="Voltar à Consola da Raven">
              ← Consola
            </a>
            <a href="#/admin" className="arcade-btn-voltar" title="Voltar ao Painel Geral da Administração">
              Administração
            </a>
            <div className="arcade-titulo">
              <h1>
                <span className="arcade-titulo-icone">🕹️</span> A Sala das Máquinas
              </h1>
            </div>
            <div className={"arcade-status-badge " + (aceso ? "on" : "off")}>
              <span className={"ponto " + (aceso ? "on" : "off")} />
              <span>{estado.texto}</span>
            </div>
          </div>

          <div className="arcade-accoes">
            {/* Alternar Scanlines CRT */}
            <button
              type="button"
              className={"arcade-btn-acao" + (scanlinesAtivas ? " ativo" : "")}
              onClick={alternarScanlines}
              title={scanlinesAtivas ? "Desativar efeito scanlines CRT" : "Ativar efeito scanlines CRT retrô"}
            >
              📺 Scanlines: {scanlinesAtivas ? "ON" : "OFF"}
            </button>

            {/* Conexão e Configuração do Controle (Xbox / Gamepad / Teclado) */}
            {controleInfo.conectado ? (
              <div className="arcade-controle-ativo" title={controleInfo.status}>
                <span className="ponto on" />
                <span className="arcade-controle-nome">
                  🎮 {controleInfo.nome || "Controle Xbox / Gamepad"}
                </span>
                <button
                  type="button"
                  className="arcade-btn-config-controle"
                  onClick={() => abrirModalConfig("pc")}
                  title="Configurar e mapear botões do controle"
                >
                  ⚙️ Mapear
                </button>
              </div>
            ) : (
              <div className="arcade-controle-botoes">
                <span
                  className="arcade-badge-gamepad-espera"
                  style={{
                    fontSize: "11px",
                    color: "rgba(235, 235, 245, 0.65)",
                    padding: "4px 8px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                  title="Conecte seu controle Xbox, PlayStation ou USB e pressione qualquer botão para ativar"
                >
                  🎮 Xbox: Pressione um botão
                </span>
                <button
                  type="button"
                  className="arcade-btn-acao"
                  onClick={() => abrirModalConfig("pc")}
                  title="Abrir mapeador de botões do controle"
                >
                  ⚙️ Mapear
                </button>
              </div>
            )}

            <button
              type="button"
              className={"arcade-btn-acao" + (controleTouchAtivo ? " ativo" : "")}
              onClick={alternarControleTouch}
              title="Alternar Controle Touch Glassmorphism para iPad / Tablets"
            >
              📱 Touch {controleTouchAtivo ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              className="arcade-btn-acao arcade-btn-destaque-tela"
              onClick={alternarTelaCheia}
              title="Maximizar jogo: oculta todas as barras e deixa apenas o ecrã puro (Tela Cheia)"
            >
              ⛶ Tela Cheia Imersiva
            </button>
            <button
              type="button"
              className="arcade-btn-acao"
              onClick={recomecar}
              title="Recarrega a instância do emulador mantendo o relé ativo"
            >
              ↻ Reiniciar
            </button>
          </div>
        </header>
      )}

      {/* ── BARRA DE CONTROLE TÁTICA (Oculta em Tela Cheia) ──────────────────── */}
      {!ecraCheio && (
        <div className="arcade-barra">
          {/* Toggle Pills Modernos de Seleção de Máquina */}
          <div className="arcade-maquinas" role="tablist" aria-label="Seleção da Plataforma">
            {MAQUINAS.map((m) => {
              const contagem = roms ? (roms[m.id]?.length ?? 0) : 0
              const selecionado = maquina === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={selecionado}
                  className={selecionado ? "on" : ""}
                  onClick={() => {
                    setMaquina(m.id)
                    setFiltroRom("")
                  }}
                >
                  {m.nome} <span className="arcade-contagem-pill">{contagem}</span>
                </button>
              )
            })}
          </div>

          {/* Seletor Estilizado de Cartuchos com Busca Rápida */}
          <div className="arcade-cartucho-container">
            <span className="arcade-cartucho-rotulo">Cartucho:</span>
            {listaCompleta.length > 5 ? (
              <input
                type="search"
                className="arcade-filtro-input"
                placeholder="Filtrar jogo…"
                value={filtroRom}
                onChange={(e) => setFiltroRom(e.target.value)}
              />
            ) : null}
            <div className="arcade-cartucho">
              <select
                className="arcade-select"
                value={rom}
                onChange={(e) => setRom(e.target.value)}
                disabled={!lista.length || ocupado === "carregar"}
              >
                {lista.length === 0 ? (
                  <option value="">(sem cartuchos disponíveis no disco)</option>
                ) : (
                  lista.map((r) => (
                    <option key={r.nome} value={r.nome}>
                      {r.nome.replace(/\.(nes|sfc|smc|gba|gb|gbc|z64|n64|v64|iso|chd|cue|pbp|bin)$/i, "")} — {tamanhoLegivel(r.bytes)}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Grupo de Ações de Alta Visibilidade */}
          <div className="arcade-botoes-grupo">
            <button
              type="button"
              className="arcade-btn-primario"
              disabled={!pode || ocupado === "carregar"}
              onClick={carregar}
              title={
                !aceso
                  ? "Aguarde a inicialização do motor"
                  : pode
                    ? "Carrega e executa imediatamente o cartucho selecionado"
                    : "Cartucho já carregado ou inválido"
              }
            >
              {ocupado === "carregar" ? "A Carregar…" : "▶ Carregar Cartucho"}
            </button>

            <button
              type="button"
              className="arcade-btn-secundario"
              disabled={!sala?.rom || ocupado === "pausa"}
              onClick={pausar}
              title="Pausa ou retoma a execução do jogo atual"
            >
              {fraseDePausa(sala) === "pausar" ? "⏸ Pausar" : "▶ Retomar"}
            </button>

            <button
              type="button"
              className="arcade-btn-secundario"
              disabled={!sala?.rom}
              onClick={fotografar}
              title="Captura o framebuffer atual em alta resolução"
            >
              📸 Captura
            </button>
          </div>
        </div>
      )}

      {/* ── PRATELEIRA VISUAL DE CARTUCHOS (Oculta em Tela Cheia) ───────────── */}
      {listaCompleta.length > 0 && !ecraCheio && (
        <div className="arcade-prateleira-roms">
          <span className="arcade-prateleira-rotulo">COLEÇÃO {maquina.toUpperCase()}:</span>
          <div className="arcade-prateleira-chips">
            {listaCompleta.map((r) => {
              const estaAtivo = sala?.rom === r.nome
              const estaSelecionado = rom === r.nome
              return (
                <button
                  key={r.nome}
                  type="button"
                  className={
                    "arcade-chip-rom" +
                    (estaAtivo ? " rodando" : "") +
                    (estaSelecionado ? " selecionado" : "")
                  }
                  onClick={() => void carregarCartuchoEspecifico(r.nome)}
                  title={`${r.nome} (${tamanhoLegivel(r.bytes)}) — Clica para carregar e jogar`}
                >
                  <span className="arcade-chip-indicador">{estaAtivo ? "●" : "▷"}</span>
                  <span className="arcade-chip-nome">{r.nome.replace(/\.(nes|sfc|smc|gba|gb|gbc|z64|n64|v64|iso|chd|cue|pbp|bin)$/i, "")}</span>
                  <span className="arcade-chip-peso">{tamanhoLegivel(r.bytes)}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── GABINETE DO ECRÃ (ÁREA CENTRAL MAXIMIZADA / TELA CHEIA) ──────────── */}
      <div
        className="arcade-ecra-moldura"
        onClick={() => {
          corpo.current?.focus()
          corpo.current?.contentWindow?.postMessage({ tipo: "acordar_audio" }, "*")
        }}
      >
        {/* Camada Opcional de Scanlines CRT */}
        {scanlinesAtivas && <div className="arcade-crt-scanlines" />}

        <iframe
          key={geracao}
          ref={corpo}
          src={`${obterUrlSala()}/corpo.html?dentro=1&assumir=1&v=20261029_universal`}
          title="Gabinete da Sala das Máquinas — Emulação Retro"
          onLoad={() => corpo.current?.focus()}
          allow="autoplay; bluetooth; hid; gamepad"
        />

        {!aceso ? (
          <div className="arcade-veu">
            <p>O corpo emulador ainda não se conectou ao relé.</p>
            <p className="fino">
              Se o serviço não estiver em execução, inicie-o com: <code>npm run arrancar</code> em{" "}
              <code>04 - Estacao/arcade</code>.
            </p>
            <button type="button" onClick={() => void ler()}>
              Tentar Novamente
            </button>
          </div>
        ) : null}

        {/* Controle Touch Glassmorphism para iPad / Tablets */}
        <ArcadeTouchController
          visivel={controleTouchAtivo}
          emEcraCheio={ecraCheio}
          aoPressionarBotao={despacharBotaoTouch}
          aoAlternarVisibilidade={alternarControleTouch}
          aoAbrirConfiguracoes={() => abrirModalConfig("ipad")}
          configuracao={configTouch}
          maquina={maquina}
        />
      </div>

      {/* ── HUD INFERIOR: CONTROLES E TELEMETRIA (Oculto em Tela Cheia) ──────── */}
      {!ecraCheio && (
        <footer className="arcade-hud">
          <div className="arcade-hud-teclas">
            <span className="arcade-hud-rotulo">Comandos:</span>
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> Mover
            </span>
            {maquina === "gba" ? (
              <span>
                <kbd>Z</kbd> B · <kbd>X</kbd> A · <kbd>A</kbd> L · <kbd>S</kbd> R
              </span>
            ) : maquina === "snes" ? (
              <span>
                <kbd>Z</kbd> Y · <kbd>X</kbd> B · <kbd>A</kbd> X · <kbd>S</kbd> A · <kbd>Q</kbd>/<kbd>W</kbd> L/R
              </span>
            ) : (
              <span>
                <kbd>Z</kbd>/<kbd>X</kbd> Ações · <kbd>A</kbd>/<kbd>S</kbd> Gatilhos
              </span>
            )}
            <span>
              <kbd>Enter</kbd> Start · <kbd>Shift</kbd>/<kbd>Space</kbd> Select
            </span>
          </div>

          {/* Telemetria do Controle (Xbox / Gamepad API / Teclado) */}
          {controleInfo.conectado || controleInfo.ultimoBotao ? (
            <div className="arcade-hud-controle">
              <span className="arcade-hud-rotulo">Controle:</span>
              <span className={"arcade-hud-controle-status " + (controleInfo.conectado ? "on" : "detectado")}>
                {controleInfo.conectado ? `🟢 ${controleInfo.nome || "Ativo"}` : "⚪ Entrada Ativa"}
              </span>
              {controleInfo.ultimoBotao && (
                <span className="arcade-hud-ultimo-comando">
                  Botão: <b>{controleInfo.ultimoBotao}</b>
                </span>
              )}
              {controleInfo.ultimoHex && (
                <span className="arcade-hud-hex" title="Dados brutos recebidos">
                  HEX: <code>{controleInfo.ultimoHex}</code>
                </span>
              )}
            </div>
          ) : null}

          <div className="arcade-hud-telemetria">
            <span>
              Relé: <b>:{sala?.porta ?? 7801}</b>
            </span>
            <span>
              Ritmo: <b>{typeof sala?.fps === "number" ? `${sala.fps} FPS` : "60 FPS"}</b>
            </span>
            <span>
              Áudio: <b>Estéreo 48 kHz</b>
            </span>
            <span title="Servidor MCP activo em 04 - Estacao/arcade/mcp.mjs com 9 ferramentas para os agentes">
              MCP: <b>sala-das-maquinas (9 ferramentas)</b>
            </span>
          </div>
        </footer>
      )}

      {/* ── MODAL DE CONFIGURAÇÃO / MAPEAMENTO DE CONTROLE ─────────────────── */}
      {modalConfigAberto && (
        <div className="arcade-modal-overlay" onClick={() => setModalConfigAberto(false)}>
          <div className="arcade-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="arcade-modal-topo">
              <h2>
                <span>⚙️</span> Configuração de Controles & Telas
              </h2>
              <button
                type="button"
                className="arcade-modal-fechar"
                onClick={() => setModalConfigAberto(false)}
                title="Fechar janela"
              >
                ✕
              </button>
            </div>

            {/* Segmentos de Dispositivo / Tela (PC vs iPad) */}
            <div className="arcade-dispositivo-tabs" role="tablist" aria-label="Dispositivo / Tela">
              <button
                type="button"
                role="tab"
                aria-selected={abaDispositivo === "pc"}
                className={"arcade-dispositivo-tab" + (abaDispositivo === "pc" ? " ativa" : "")}
                onClick={() => setAbaDispositivo("pc")}
              >
                🖥️ PC & Controles Físicos (Xbox / Teclado)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={abaDispositivo === "ipad"}
                className={"arcade-dispositivo-tab" + (abaDispositivo === "ipad" ? " ativa" : "")}
                onClick={() => setAbaDispositivo("ipad")}
              >
                📱 iPad & Ecrã Tátil (Glassmorphism)
              </button>
            </div>

            {/* Corpo Rolável do Modal */}
            <div className="arcade-modal-corpo">
              {abaDispositivo === "pc" ? (
                <>
                  {/* Seletor de Perfil por Tipo de Console */}
                  <div className="arcade-console-seletor-container">
                    <div className="arcade-console-seletor-topo">
                      <span className="arcade-console-seletor-titulo">
                        🎮 Layout por Console:
                      </span>
                      <div className="arcade-consoles-filtro" role="tablist" aria-label="Perfil do Console">
                        {PERFIS_CONSOLE.map((p) => {
                          const ativa = perfilConsole === p.id
                          return (
                            <button
                              key={p.id}
                              type="button"
                              role="tab"
                              aria-selected={ativa}
                              className={"arcade-console-pill" + (ativa ? " ativa" : "")}
                              onClick={() => setPerfilConsole(p.id)}
                            >
                              <span>{p.icone}</span> {p.rotulo}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Presets Rápidos de Teclado & Gamepad */}
                    <div className="arcade-presets-linha">
                      <span className="arcade-presets-rotulo">⚡ Presets Imediatos:</span>
                      <div className="arcade-presets-botoes">
                        <button
                          type="button"
                          className="arcade-btn-preset"
                          onClick={() => aplicarPreset("setas")}
                          title="Setas no teclado + Z (B) / X (A) / S (X) / A (Y) + Enter/Shift"
                        >
                          ⌨️ Setas + ZXAS (Clássico)
                        </button>
                        <button
                          type="button"
                          className="arcade-btn-preset"
                          onClick={() => aplicarPreset("wasd")}
                          title="WASD para mover + J (B) / K (A) / I (X) / U (Y) + Enter/Space"
                        >
                          ⌨️ WASD + JKIU (Gamer)
                        </button>
                        <button
                          type="button"
                          className="arcade-btn-preset"
                          onClick={() => aplicarPreset("padrao")}
                          title="Restaura os padrões universais do Xbox Gamepad e Teclado"
                        >
                          🎮 Xbox / Padrão Universal
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Detector em Tempo Real / Sniffer e Hardware Status */}
                  <div className="arcade-sniffer-box">
                    <div className="arcade-sniffer-esq">
                      <span className="arcade-sniffer-rotulo">Detector de Entradas em Tempo Real:</span>
                      {sniffedKey ? (
                        <div className="arcade-sniffer-resultado">
                          Último botão detectado: <code>{sniffedKey.code}</code> (Nome: <b>{sniffedKey.key}</b>)
                        </div>
                      ) : (
                        <div className="arcade-sniffer-vazio">
                          Pressione qualquer tecla ou botão no controle Xbox para testar…
                        </div>
                      )}
                    </div>
                    <span className="arcade-sniffer-status-controle">
                      {controleInfo.conectado ? `🟢 ${controleInfo.nome || "Controle Xbox Ativo"}` : "⚪ Teclado Ativo"}
                    </span>
                  </div>

                  {/* Grupos Categorizados de Teclas */}
                  <div className="arcade-grupos-container">
                    {CATEGORIAS_ACOES.map((cat) => {
                      const itens = ACOES_CONTROLE.filter((item) => {
                        if (item.categoria !== cat.id) return false
                        if (perfilConsole === "todos") return true
                        return item.nomesPorConsole[perfilConsole]?.relevante !== false
                      })

                      if (itens.length === 0) return null

                      return (
                        <div key={cat.id} className="arcade-grupo-secao">
                          <div className="arcade-grupo-secao-topo">
                            <span>{cat.icone}</span>
                            <span>{cat.rotulo}</span>
                            <span className="contagem">({itens.length} {itens.length === 1 ? "ação" : "ações"})</span>
                          </div>

                          <div className="arcade-grupo-secao-grid">
                            {itens.map((item) => {
                              const acaoId = item.id as keyof MapeamentoControle
                              const teclaAtual = mapaControle[acaoId] || item.padrao
                              const emCaptura = capturandoAcao === acaoId

                              const rotulo =
                                perfilConsole === "todos"
                                  ? item.rotuloUniversal
                                  : item.nomesPorConsole[perfilConsole].rotulo
                              const desc =
                                perfilConsole === "todos"
                                  ? item.descUniversal
                                  : item.nomesPorConsole[perfilConsole].desc

                              return (
                                <div
                                  key={item.id}
                                  className={"arcade-mapa-item" + (emCaptura ? " capturando" : "")}
                                >
                                  <div className="arcade-mapa-info">
                                    <div className="arcade-mapa-rotulo-linha">
                                      <span className="arcade-mapa-glifo">{item.glifo}</span>
                                      <span className="arcade-mapa-rotulo">{rotulo}</span>
                                    </div>
                                    <span className="arcade-mapa-desc">{desc}</span>
                                  </div>

                                  <div className="arcade-mapa-direita">
                                    <div className="arcade-mapa-valor">
                                      {emCaptura ? (
                                        <span className="arcade-mapa-aguardando">Aperte a tecla…</span>
                                      ) : (
                                        <code>{teclaAtual}</code>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      className={"arcade-btn-mapear" + (emCaptura ? " ativo" : "")}
                                      onClick={() => setCapturandoAcao(emCaptura ? null : acaoId)}
                                    >
                                      {emCaptura ? "Cancelar" : "Mudar"}
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              ) : (
                /* ABA IPAD & ECRÃ TÁTIL */
                <div className="arcade-touch-config-grid">
                  <div className="arcade-dica-ipad-card">
                    <span style={{ fontSize: "20px" }}>📱</span>
                    <div>
                      <b>Experiência Touch Glassmorphism para iPad / iPadOS:</b>
                      <br />
                      No iPad, ative o modo <b>Tela Cheia Imersiva</b> (botão ⛶ no topo ou HUD flutuante). O sistema
                      aplica automaticamente a trava contra gestos nativos do Safari, eliminando zooms e rolagem acidental
                      para transformar seu tablet em um gabinete arcade dedicado.
                    </div>
                  </div>

                  <div className="arcade-config-linha">
                    <div>
                      <div className="arcade-config-linha-rotulo">🕹️ Modo do Direcional</div>
                      <div className="arcade-config-linha-desc">
                        Hexagonal/Octogonal 8-Direções permite rolagens de polegar suaves e diagonais fluidas.
                      </div>
                    </div>
                    <select
                      className="arcade-config-seletor"
                      value={configTouch.modoDpad}
                      onChange={(e) =>
                        atualizarConfigTouch({ modoDpad: e.target.value as "hexagonal" | "cruzeta" })
                      }
                    >
                      <option value="hexagonal">✨ Hexagonal (8 Direções / Fluido)</option>
                      <option value="cruzeta">✚ Cruzeta Clássica (4 Direções)</option>
                    </select>
                  </div>

                  <div className="arcade-config-linha">
                    <div>
                      <div className="arcade-config-linha-rotulo">⚡ Sensibilidade do Nub Hexagonal</div>
                      <div className="arcade-config-linha-desc">
                        Ajusta o raio da zona morta e a agilidade nas trocas de direção.
                      </div>
                    </div>
                    <select
                      className="arcade-config-seletor"
                      value={configTouch.sensibilidade || "normal"}
                      onChange={(e) =>
                        atualizarConfigTouch({ sensibilidade: e.target.value as "alta" | "normal" | "suave" })
                      }
                    >
                      <option value="alta">⚡ Alta (Zona morta 9px · Resposta Imediata)</option>
                      <option value="normal">🎯 Normal Equilibrada (14px · Padrão)</option>
                      <option value="suave">🛡️ Firme / Suave (22px · Evita toques falsos)</option>
                    </select>
                  </div>

                  <div className="arcade-config-linha">
                    <div>
                      <div className="arcade-config-linha-rotulo">🖐️ Posicionamento das Mãos</div>
                      <div className="arcade-config-linha-desc">
                        Invertido posiciona o D-Pad na direita e botões na esquerda (ergonomia iPad).
                      </div>
                    </div>
                    <select
                      className="arcade-config-seletor"
                      value={configTouch.posicaoMao}
                      onChange={(e) =>
                        atualizarConfigTouch({ posicaoMao: e.target.value as "invertido" | "classico" })
                      }
                    >
                      <option value="invertido">🖐️ D-Pad na Direita · Ações na Esquerda (Invertido)</option>
                      <option value="classico">🎮 D-Pad na Esquerda · Ações na Direita (Clássico)</option>
                    </select>
                  </div>

                  <div className="arcade-config-linha">
                    <div>
                      <div className="arcade-config-linha-rotulo">🎨 Estilo Visual dos Botões</div>
                      <div className="arcade-config-linha-desc">
                        Glifos gravados nos botões frontais do console.
                      </div>
                    </div>
                    <select
                      className="arcade-config-seletor"
                      value={configTouch.estiloBotoes}
                      onChange={(e) =>
                        atualizarConfigTouch({ estiloBotoes: e.target.value as "snes" | "ps1" | "xbox" })
                      }
                    >
                      <option value="snes">SNES / Nintendo (X, Y, A, B)</option>
                      <option value="ps1">PlayStation (▲, ◼, ◯, ✕)</option>
                      <option value="xbox">Xbox / Ocidental (Y, X, B, A)</option>
                    </select>
                  </div>

                  <div className="arcade-config-linha">
                    <div>
                      <div className="arcade-config-linha-rotulo">🔍 Escala dos Botões Táteis</div>
                      <div className="arcade-config-linha-desc">
                        Amplia ou reduz a área de toque dos botões na tela.
                      </div>
                    </div>
                    <select
                      className="arcade-config-seletor"
                      value={configTouch.escala}
                      onChange={(e) =>
                        atualizarConfigTouch({ escala: e.target.value as "compacto" | "normal" | "ampliado" })
                      }
                    >
                      <option value="compacto">Compacto (88%)</option>
                      <option value="normal">Padrão Equilibrado (100%)</option>
                      <option value="ampliado">Ampliado (112%)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Rodapé do Modal */}
            <div className="arcade-modal-rodape">
              <button
                type="button"
                className="arcade-btn-secundario"
                onClick={() => {
                  setMapaControle({ ...MAPA_ARCADE_PADRAO })
                  salvarMapaStorage({ ...MAPA_ARCADE_PADRAO })
                }}
              >
                ↺ Restaurar Padrões de Controle
              </button>
              <button
                type="button"
                className="arcade-btn-primario"
                onClick={() => setModalConfigAberto(false)}
              >
                ✓ Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
