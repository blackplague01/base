// ───────────────────────────────────────────────────────────────────────────
//  ArcadeController — Gerenciador Soberano de Controles da Sala das Máquinas
//  Suporta Gamepad API nativa (Xbox, PlayStation, Nintendo, USB/BT padrão),
//  mapeamento flexível de teclado e eventos virtuais.
// ───────────────────────────────────────────────────────────────────────────

export interface EventoControleDados {
  raw: number[]
  hex: string
  timestamp: number
  botao?: string
  acao?: "premir" | "largar"
}

export type StatusCallback = (
  mensagem: string,
  conectado: boolean,
  tipo?: "gamepad" | "teclado" | "nenhum",
  nome?: string
) => void

export type TeclaCallback = (code: string, acao: "premir" | "largar", botaoNome: string) => void
export type DadosCallback = (dados: EventoControleDados) => void

export interface MapeamentoControle {
  up: string
  down: string
  left: string
  right: string
  a: string
  b: string
  start: string
  select: string
  x: string
  y: string
  l: string
  r: string
  z?: string
  l2?: string
  r2?: string
}

export const MAPA_ARCADE_PADRAO: MapeamentoControle = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  a: "KeyX",            // Botão A (Pulo / Ação primária)
  b: "KeyZ",            // Botão B (Ataque / Correr)
  start: "Enter",       // Start / Menu
  select: "ShiftRight", // Select / View
  x: "KeyS",            // Ação X
  y: "KeyA",            // Ação Y
  l: "KeyQ",            // Gatilho L (LB)
  r: "KeyW",            // Gatilho R (RB)
  z: "KeyC",            // Gatilho Z (N64)
  l2: "KeyE",           // Gatilho L2 (LT)
  r2: "KeyR",           // Gatilho R2 (RT)
}

export const CHAVE_STORAGE_MAPA = "raven_arcade_mapa_controle"

export function carregarMapaStorage(): MapeamentoControle {
  if (typeof localStorage === "undefined") return { ...MAPA_ARCADE_PADRAO }
  try {
    const s = localStorage.getItem(CHAVE_STORAGE_MAPA)
    if (!s) return { ...MAPA_ARCADE_PADRAO }
    const obj = JSON.parse(s)
    return { ...MAPA_ARCADE_PADRAO, ...obj }
  } catch {
    return { ...MAPA_ARCADE_PADRAO }
  }
}

export function salvarMapaStorage(mapa: MapeamentoControle) {
  if (typeof localStorage === "undefined") return
  try {
    localStorage.setItem(CHAVE_STORAGE_MAPA, JSON.stringify(mapa))
  } catch {}
}

/** Conjunto de teclas de mídia e navegação que podem ser interceptadas */
export const TECLAS_REMOTO_CONHECIDAS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Enter",
  "Select",
  "MediaSelect",
  "BrowserBack",
  "GoBack",
  "Escape",
  "Backspace",
  "MediaPlayPause",
  "MediaPlay",
  "MediaPause",
  "Play",
  "Pause",
  "MediaTrackNext",
  "MediaTrackPrevious",
  "MediaStop",
  "AudioVolumeUp",
  "AudioVolumeDown",
  "AudioVolumeMute",
  "ChannelUp",
  "ChannelDown",
  "BrowserHome",
  "Home",
  "NumpadEnter",
  "Space",
  // Teclas canônicas de teclado
  "KeyZ",
  "KeyX",
  "KeyA",
  "KeyS",
  "KeyQ",
  "KeyW",
  "KeyE",
  "KeyR",
  "KeyC",
  "KeyJ",
  "KeyK",
  "ShiftRight",
  "ShiftLeft",
])

/** Traduz um código de tecla para o código canônico esperado pelo emulador */
export function traduzirTeclaParaEmulador(
  code: string,
  mapa: MapeamentoControle = MAPA_ARCADE_PADRAO,
  _maquina: string = "snes"
): { code: string; acaoCanonica: string } | null {
  // 1. Direcionais
  if (code === mapa.up || code === "ArrowUp") return { code: "ArrowUp", acaoCanonica: "D-Pad Cima" }
  if (code === mapa.down || code === "ArrowDown") return { code: "ArrowDown", acaoCanonica: "D-Pad Baixo" }
  if (code === mapa.left || code === "ArrowLeft") return { code: "ArrowLeft", acaoCanonica: "D-Pad Esquerda" }
  if (code === mapa.right || code === "ArrowRight") return { code: "ArrowRight", acaoCanonica: "D-Pad Direita" }

  // 2. Ação A (Pulo / Confirmar)
  if (
    code === mapa.a ||
    code === "KeyX" ||
    code === "Select" ||
    code === "MediaSelect" ||
    (mapa.a === "Enter" && code === "Enter") ||
    (mapa.a === "NumpadEnter" && code === "NumpadEnter")
  ) {
    return { code: "KeyX", acaoCanonica: "Ação A (Pulo / Confirmar)" }
  }

  // 3. Ação B (Correr / Ataque)
  if (
    code === mapa.b ||
    code === "KeyZ" ||
    code === "BrowserBack" ||
    code === "GoBack" ||
    code === "Escape" ||
    code === "Backspace"
  ) {
    return { code: "KeyZ", acaoCanonica: "Ação B (Correr / Ataque)" }
  }

  // 4. Start
  if (
    code === mapa.start ||
    (mapa.start === "Enter" && code === "Enter") ||
    code === "MediaPlayPause" ||
    code === "MediaPlay" ||
    code === "MediaPause" ||
    code === "Play" ||
    code === "Pause"
  ) {
    return { code: "Enter", acaoCanonica: "Start" }
  }

  // 5. Select
  if (
    code === mapa.select ||
    code === "ShiftRight" ||
    code === "ShiftLeft" ||
    code === "BrowserHome" ||
    code === "Home" ||
    code === "Space"
  ) {
    return { code: "ShiftRight", acaoCanonica: "Select" }
  }

  // 6. Ação X
  if (code === mapa.x || code === "KeyS" || code === "AudioVolumeUp" || code === "ChannelUp") {
    return { code: "KeyS", acaoCanonica: "Ação X" }
  }

  // 7. Ação Y
  if (code === mapa.y || code === "KeyA" || code === "AudioVolumeDown" || code === "ChannelDown") {
    return { code: "KeyA", acaoCanonica: "Ação Y" }
  }

  // 8. Gatilho L
  if (code === mapa.l || code === "KeyQ") {
    return { code: "KeyQ", acaoCanonica: "Gatilho L" }
  }

  // 9. Gatilho R
  if (code === mapa.r || code === "KeyW") {
    return { code: "KeyW", acaoCanonica: "Gatilho R" }
  }

  // 10. Gatilho Z (N64)
  if (code === mapa.z || code === "KeyC") {
    return { code: "KeyC", acaoCanonica: "Gatilho Z (N64)" }
  }

  // 11. Gatilhos L2 / R2 (PS1)
  if (code === mapa.l2 || code === "KeyE") {
    return { code: "KeyE", acaoCanonica: "Gatilho L2 (PS1)" }
  }
  if (code === mapa.r2 || code === "KeyR") {
    return { code: "KeyR", acaoCanonica: "Gatilho R2 (PS1)" }
  }

  return null
}

export class ArcadeController {
  private statusCallback: StatusCallback | null = null
  private teclaCallback: TeclaCallback | null = null
  private dadosCallback: DadosCallback | null = null
  private loopGamepadId: number | null = null
  private onGamepadConnectedHandler: ((e: GamepadEvent) => void) | null = null
  private onGamepadDisconnectedHandler: ((e: GamepadEvent) => void) | null = null
  private gamepadConectado: boolean = false
  private gamepadNome: string = ""

  get nomeGamepad(): string {
    return this.gamepadNome
  }

  onStatusChange(cb: StatusCallback) {
    this.statusCallback = cb
  }

  onTecla(cb: TeclaCallback) {
    this.teclaCallback = cb
  }

  onDadosBrutos(cb: DadosCallback) {
    this.dadosCallback = cb
  }

  private _atualizarStatus(
    mensagem: string,
    conectado: boolean,
    tipo: "gamepad" | "teclado" | "nenhum" = "gamepad",
    nome?: string
  ) {
    if (this.statusCallback) this.statusCallback(mensagem, conectado, tipo, nome)
    console.log(`[ArcadeController] ${mensagem}`)
  }

  private _formatarNomeGamepad(id: string): string {
    const limpo = id || "Gamepad USB"
    if (/xbox|x-box|xinput/i.test(limpo)) {
      return "Controle Xbox (XInput)"
    }
    if (/playstation|dualshock|dualsense|ps[345]/i.test(limpo)) {
      return "Controle PlayStation"
    }
    if (/nintendo|pro controller|joy-con/i.test(limpo)) {
      return "Controle Nintendo"
    }
    const semVendor = limpo
      .replace(/\s*\(vendor:[^)]*\)/i, "")
      .replace(/\s*\(standard gamepad\)/i, "")
      .trim()
    return semVendor || "Gamepad Padrão"
  }

  /** Monitoramento contínuo de Gamepad nativo (Xbox, PlayStation, etc) */
  iniciarLoopGamepad() {
    if (typeof window === "undefined" || !("getGamepads" in navigator)) return

    if (this.onGamepadConnectedHandler) {
      window.removeEventListener("gamepadconnected", this.onGamepadConnectedHandler)
    }
    if (this.onGamepadDisconnectedHandler) {
      window.removeEventListener("gamepaddisconnected", this.onGamepadDisconnectedHandler)
    }

    this.onGamepadConnectedHandler = (e: GamepadEvent) => {
      const gp = e.gamepad
      if (gp) {
        const nome = this._formatarNomeGamepad(gp.id)
        this.gamepadConectado = true
        this.gamepadNome = nome
        this._atualizarStatus(`Gamepad conectado: ${nome}`, true, "gamepad", nome)
      }
    }

    this.onGamepadDisconnectedHandler = () => {
      const gamepads = navigator.getGamepads()
      const gpRestante = gamepads ? Array.from(gamepads).find((g) => g && g.connected) : null
      if (gpRestante) {
        const nome = this._formatarNomeGamepad(gpRestante.id)
        this.gamepadConectado = true
        this.gamepadNome = nome
        this._atualizarStatus(`Gamepad ativo: ${nome}`, true, "gamepad", nome)
      } else {
        this.gamepadConectado = false
        this.gamepadNome = ""
        this._atualizarStatus("Nenhum controle externo", false, "nenhum")
      }
    }

    window.addEventListener("gamepadconnected", this.onGamepadConnectedHandler)
    window.addEventListener("gamepaddisconnected", this.onGamepadDisconnectedHandler)

    let ultimoEstadoBotoes: boolean[] = []
    let ultimoEixoCima = false
    let ultimoEixoBaixo = false
    let ultimoEixoEsquerda = false
    let ultimoEixoDireita = false

    const loop = () => {
      const gamepads = navigator.getGamepads()
      const gp = gamepads ? Array.from(gamepads).find((g) => g && g.connected) : null

      if (gp) {
        if (!this.gamepadConectado) {
          const nome = this._formatarNomeGamepad(gp.id)
          this.gamepadConectado = true
          this.gamepadNome = nome
          this._atualizarStatus(`Gamepad ativo: ${nome}`, true, "gamepad", nome)
        }

        const botoesAtuais = gp.buttons.map((b) => b.pressed)
        botoesAtuais.forEach((pressionado, idx) => {
          if (pressionado !== ultimoEstadoBotoes[idx]) {
            const acao = pressionado ? "premir" : "largar"
            this._mapearBotaoGamepad(idx, acao)
          }
        })

        // Eixos analógicos (Left Stick) com transição limpa de deadzone
        const [eixoX = 0, eixoY = 0] = gp.axes
        const eixoCima = eixoY < -0.5
        const eixoBaixo = eixoY > 0.5
        const eixoEsquerda = eixoX < -0.5
        const eixoDireita = eixoX > 0.5

        if (eixoCima !== ultimoEixoCima) {
          this._despacharTecla("ArrowUp", eixoCima ? "premir" : "largar", "Analógico Cima")
          ultimoEixoCima = eixoCima
        }
        if (eixoBaixo !== ultimoEixoBaixo) {
          this._despacharTecla("ArrowDown", eixoBaixo ? "premir" : "largar", "Analógico Baixo")
          ultimoEixoBaixo = eixoBaixo
        }
        if (eixoEsquerda !== ultimoEixoEsquerda) {
          this._despacharTecla("ArrowLeft", eixoEsquerda ? "premir" : "largar", "Analógico Esquerda")
          ultimoEixoEsquerda = eixoEsquerda
        }
        if (eixoDireita !== ultimoEixoDireita) {
          this._despacharTecla("ArrowRight", eixoDireita ? "premir" : "largar", "Analógico Direita")
          ultimoEixoDireita = eixoDireita
        }

        ultimoEstadoBotoes = botoesAtuais
      } else if (this.gamepadConectado) {
        this.gamepadConectado = false
        this.gamepadNome = ""
        this._atualizarStatus("Nenhum controle externo", false, "nenhum")
      }

      this.loopGamepadId = requestAnimationFrame(loop)
    }

    this.loopGamepadId = requestAnimationFrame(loop)
  }

  private _mapearBotaoGamepad(index: number, acao: "premir" | "largar") {
    switch (index) {
      case 0:
        // Botão A (Xbox) -> Pulo / Confirmar
        this._despacharTecla("KeyX", acao, "Botão A (Xbox)")
        break
      case 1:
        // Botão B (Xbox) -> Voltar / Cancelar
        this._despacharTecla("KeyZ", acao, "Botão B (Xbox)")
        break
      case 2:
        // Botão X (Xbox) -> Ação X
        this._despacharTecla("KeyS", acao, "Botão X (Xbox)")
        break
      case 3:
        // Botão Y (Xbox) -> Ação Y
        this._despacharTecla("KeyA", acao, "Botão Y (Xbox)")
        break
      case 4:
        // LB (Left Bumper)
        this._despacharTecla("KeyQ", acao, "LB (Gatilho L)")
        break
      case 5:
        // RB (Right Bumper)
        this._despacharTecla("KeyW", acao, "RB (Gatilho R)")
        break
      case 6:
        // LT (Left Trigger)
        this._despacharTecla("KeyE", acao, "LT (Gatilho L2)")
        break
      case 7:
        // RT (Right Trigger)
        this._despacharTecla("KeyR", acao, "RT (Gatilho R2)")
        break
      case 8:
        // Back / View (Select)
        this._despacharTecla("ShiftRight", acao, "View (Select)")
        break
      case 9:
        // Start / Menu
        this._despacharTecla("Enter", acao, "Menu (Start)")
        break
      case 10:
        // L3 (Click analógico)
        this._despacharTecla("KeyC", acao, "L3 (Analógico)")
        break
      case 11:
        // R3 (Click analógico)
        this._despacharTecla("KeyC", acao, "R3 (Analógico)")
        break
      case 12:
        // D-Pad Up
        this._despacharTecla("ArrowUp", acao, "D-Pad Cima")
        break
      case 13:
        // D-Pad Down
        this._despacharTecla("ArrowDown", acao, "D-Pad Baixo")
        break
      case 14:
        // D-Pad Left
        this._despacharTecla("ArrowLeft", acao, "D-Pad Esquerda")
        break
      case 15:
        // D-Pad Right
        this._despacharTecla("ArrowRight", acao, "D-Pad Direita")
        break
    }
  }

  private _despacharTecla(code: string, acao: "premir" | "largar", nome: string) {
    if (this.teclaCallback) {
      this.teclaCallback(code, acao, nome)
    }
    if (this.dadosCallback) {
      this.dadosCallback({
        raw: [],
        hex: `${code}:${acao}`,
        timestamp: Date.now(),
        botao: nome,
        acao,
      })
    }
  }

  desconectar() {
    if (this.loopGamepadId) {
      cancelAnimationFrame(this.loopGamepadId)
      this.loopGamepadId = null
    }

    if (this.onGamepadConnectedHandler && typeof window !== "undefined") {
      window.removeEventListener("gamepadconnected", this.onGamepadConnectedHandler)
      this.onGamepadConnectedHandler = null
    }
    if (this.onGamepadDisconnectedHandler && typeof window !== "undefined") {
      window.removeEventListener("gamepaddisconnected", this.onGamepadDisconnectedHandler)
      this.onGamepadDisconnectedHandler = null
    }

    this.gamepadConectado = false
    this.gamepadNome = ""
    this._atualizarStatus("Desconectado.", false, "nenhum")
  }
}
