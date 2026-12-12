// ───────────────────────────────────────────────────────────────────────────
//  ARCADE TOUCH CONTROLLER — Controle Glassmorphism para iPad e Tablets
//
//  Design ergonômico visceral:
//  - Adaptação Dinâmica por Console:
//    * GBA: 2 botões grandes autênticos (B e A diagonais) + L/R.
//    * N64: Botões A (azul), B (verde), Gatilho Z e cluster de Botões C (amarelos).
//    * PS1: 4 símbolos geométricos (✕, ◯, ◼, ▲) + gatilhos L1, L2, R1, R2.
//    * SNES: Diamante clássico (Y, X, B, A) + L/R.
//    * NES: Dois botões de ação (B e A).
//  - Direcional Hexagonal / Octogonal de 8 Direções com Rastreamento Contínuo.
//  - Sensibilidade e zona morta calibráveis (Alta, Normal, Suave).
//  - Bloqueio integral de arrastes e duplos cliques no iPadOS Safari.
// ───────────────────────────────────────────────────────────────────────────

import React, { useCallback, useEffect, useRef, useState } from "react"
import {
  calcularDirecoesHexagonais,
  calcularDiferencaDirecoes,
  obterRaioMortoPorSensibilidade,
  type DirecaoCardeal,
  type SensibilidadeDpad,
  SETORES_8_DIRECOES,
} from "./direcionalHexagonal"

export interface ConfiguracaoTouch {
  modoDpad: "hexagonal" | "cruzeta"
  posicaoMao: "invertido" | "classico"
  estiloBotoes: "snes" | "ps1" | "xbox"
  escala: "compacto" | "normal" | "ampliado"
  sensibilidade: SensibilidadeDpad
}

export const CONFIG_TOUCH_PADRAO: ConfiguracaoTouch = {
  modoDpad: "hexagonal",
  posicaoMao: "invertido",
  estiloBotoes: "snes",
  escala: "normal",
  sensibilidade: "normal",
}

export const CHAVE_STORAGE_TOUCH_PREFS = "raven_arcade_touch_prefs"

export function carregarConfigTouchStorage(): ConfiguracaoTouch {
  if (typeof localStorage === "undefined") return { ...CONFIG_TOUCH_PADRAO }
  try {
    const s = localStorage.getItem(CHAVE_STORAGE_TOUCH_PREFS)
    if (!s) return { ...CONFIG_TOUCH_PADRAO }
    return { ...CONFIG_TOUCH_PADRAO, ...JSON.parse(s) }
  } catch {
    return { ...CONFIG_TOUCH_PADRAO }
  }
}

export function salvarConfigTouchStorage(cfg: ConfiguracaoTouch) {
  if (typeof localStorage === "undefined") return
  try {
    localStorage.setItem(CHAVE_STORAGE_TOUCH_PREFS, JSON.stringify(cfg))
  } catch {}
}

export interface ArcadeTouchControllerProps {
  aoPressionarBotao: (botao: string, acao: "premir" | "largar") => void
  visivel?: boolean
  emEcraCheio?: boolean
  aoAlternarVisibilidade?: () => void
  aoAbrirConfiguracoes?: () => void
  configuracao?: ConfiguracaoTouch
  maquina?: string
}

export function ArcadeTouchController({
  aoPressionarBotao,
  visivel = true,
  emEcraCheio = false,
  aoAlternarVisibilidade,
  aoAbrirConfiguracoes,
  configuracao = CONFIG_TOUCH_PADRAO,
  maquina = "snes",
}: ArcadeTouchControllerProps) {
  const [botoesAtivos, setBotoesAtivos] = useState<Record<string, boolean>>({})
  const [setorAtivoId, setSetorAtivoId] = useState<string | null>(null)
  const [nubOffset, setNubOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [hexPressionado, setHexPressionado] = useState(false)

  const padRef = useRef<HTMLDivElement | null>(null)
  const pointerIdRef = useRef<number | null>(null)
  const direcoesHexAtivasRef = useRef<DirecaoCardeal[]>([])

  const disparar = useCallback(
    (botao: string, acao: "premir" | "largar") => {
      setBotoesAtivos((prev) => ({
        ...prev,
        [botao]: acao === "premir",
      }))
      aoPressionarBotao(botao, acao)

      // Feedback háptico leve se suportado
      if (acao === "premir" && typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate?.(12)
        } catch {
          // Silencioso
        }
      }
    },
    [aoPressionarBotao],
  )

  // Trava absoluta de rolagem ou pinça em toda a área de toques
  useEffect(() => {
    const bloquearGesto = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest(".arcade-touch-overlay")) {
        if (e.cancelable) {
          e.preventDefault()
        }
      }
    }
    document.addEventListener("touchmove", bloquearGesto, { passive: false })
    return () => document.removeEventListener("touchmove", bloquearGesto)
  }, [])

  // ── TRATAMENTO DO DIRECIONAL HEXAGONAL CONTÍNUO (THUMB ROLL) ─────────────
  const atualizarPosicaoHexagonal = useCallback(
    (clientX: number, clientY: number) => {
      if (!padRef.current) return
      const rect = padRef.current.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = clientX - cx
      const dy = clientY - cy

      const raioMorto = obterRaioMortoPorSensibilidade(configuracao.sensibilidade || "normal")
      const { direcoes: novasDirecoes, setorId, dist } = calcularDirecoesHexagonais(dx, dy, raioMorto)

      // Deslocamento visual do nub central (limitado a 36px)
      const maxNub = rect.width * 0.28
      const distNub = Math.min(dist, maxNub)
      const anguloRad = Math.atan2(dy, dx)
      const nx = Math.cos(anguloRad) * distNub
      const ny = Math.sin(anguloRad) * distNub
      setNubOffset({ x: nx, y: ny })

      setSetorAtivoId(setorId)

      // Calcula a transição entre direções ativas
      const atuais = direcoesHexAtivasRef.current
      const { entrar, sair } = calcularDiferencaDirecoes(atuais, novasDirecoes)
      for (const s of sair) {
        disparar(s, "largar")
      }
      for (const e of entrar) {
        disparar(e, "premir")
      }
      direcoesHexAtivasRef.current = novasDirecoes
    },
    [disparar, configuracao.sensibilidade],
  )

  const aoPointerDownHex = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    pointerIdRef.current = e.pointerId
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
    setHexPressionado(true)
    atualizarPosicaoHexagonal(e.clientX, e.clientY)
  }

  const aoPointerMoveHex = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hexPressionado || pointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    e.stopPropagation()
    atualizarPosicaoHexagonal(e.clientX, e.clientY)
  }

  const aoPointerUpHex = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId && !hexPressionado) return
    e.preventDefault()
    e.stopPropagation()
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
    pointerIdRef.current = null
    setHexPressionado(false)
    setNubOffset({ x: 0, y: 0 })
    setSetorAtivoId(null)

    // Libera todas as direções ativas
    const anteriores = direcoesHexAtivasRef.current
    for (const d of anteriores) {
      disparar(d, "largar")
    }
    direcoesHexAtivasRef.current = []
  }

  if (!visivel) return null

  const criarTratadores = (botao: string) => {
    return {
      onPointerDown: (e: React.PointerEvent) => {
        e.preventDefault()
        e.stopPropagation()
        disparar(botao, "premir")
      },
      onPointerUp: (e: React.PointerEvent) => {
        e.preventDefault()
        e.stopPropagation()
        disparar(botao, "largar")
      },
      onPointerLeave: (e: React.PointerEvent) => {
        e.preventDefault()
        e.stopPropagation()
        if (botoesAtivos[botao]) {
          disparar(botao, "largar")
        }
      },
      onPointerCancel: (e: React.PointerEvent) => {
        e.preventDefault()
        e.stopPropagation()
        if (botoesAtivos[botao]) {
          disparar(botao, "largar")
        }
      },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    }
  }

  const maq = String(maquina || "snes").toLowerCase().trim()

  // ── ASA DE BOTÕES DE AÇÃO: ADAPTAÇÃO DINÂMICA POR CONSOLE ─────────────────
  const renderizarBotoesAcao = () => {
    // 1. GBA: Apenas 2 botões de ação na diagonal (B e A)
    if (maq === "gba") {
      return (
        <div className="arcade-touch-gba-container">
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-gba btn-b" + (botoesAtivos["b"] ? " ativo" : "")}
            {...criarTratadores("b")}
            title="GBA B (Ataque / Corrida)"
          >
            B
          </button>
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-gba btn-a" + (botoesAtivos["a"] ? " ativo" : "")}
            {...criarTratadores("a")}
            title="GBA A (Pulo / Ação)"
          >
            A
          </button>
        </div>
      )
    }

    // 2. N64: A (azul), B (verde), Gatilho Z proeminente e C-Pad (amarelos)
    if (maq === "n64") {
      return (
        <div className="arcade-touch-n64-container">
          {/* Linha Superior: Botão Z (Gatilho Principal) */}
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-n64-z" + (botoesAtivos["z"] ? " ativo" : "")}
            {...criarTratadores("z")}
            title="N64 Gatilho Z (Abaixar / Travar Mira / Disparo)"
          >
            Z TRIGGER
          </button>

          {/* Área Central: Botões A e B + Cluster C-Buttons */}
          <div className="arcade-touch-n64-corpo">
            <div className="arcade-touch-n64-ab">
              <button
                type="button"
                className={"arcade-touch-btn arcade-touch-btn-n64-b" + (botoesAtivos["b"] ? " ativo" : "")}
                {...criarTratadores("b")}
                title="N64 B (Ataque)"
              >
                B
              </button>
              <button
                type="button"
                className={"arcade-touch-btn arcade-touch-btn-n64-a" + (botoesAtivos["a"] ? " ativo" : "")}
                {...criarTratadores("a")}
                title="N64 A (Pulo / Confirma)"
              >
                A
              </button>
            </div>

            {/* Cluster de C-Buttons */}
            <div className="arcade-touch-cpad-box" title="Botões C (Câmera / Inventário)">
              <button
                type="button"
                className={"arcade-touch-btn arcade-touch-btn-c btn-c-up" + (botoesAtivos["c_up"] ? " ativo" : "")}
                {...criarTratadores("c_up")}
              >
                ▲
              </button>
              <div className="arcade-touch-cpad-meio">
                <button
                  type="button"
                  className={"arcade-touch-btn arcade-touch-btn-c btn-c-left" + (botoesAtivos["c_left"] ? " ativo" : "")}
                  {...criarTratadores("c_left")}
                >
                  ◀
                </button>
                <span className="arcade-touch-c-label">C</span>
                <button
                  type="button"
                  className={"arcade-touch-btn arcade-touch-btn-c btn-c-right" + (botoesAtivos["c_right"] ? " ativo" : "")}
                  {...criarTratadores("c_right")}
                >
                  ▶
                </button>
              </div>
              <button
                type="button"
                className={"arcade-touch-btn arcade-touch-btn-c btn-c-down" + (botoesAtivos["c_down"] ? " ativo" : "")}
                {...criarTratadores("c_down")}
              >
                ▼
              </button>
            </div>
          </div>
        </div>
      )
    }

    // 3. PS1: Símbolos geométricos oficiais (✕, ◯, ◼, ▲)
    if (maq === "ps1") {
      return (
        <div className="arcade-touch-diamond-container">
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-acao btn-ps1-triangulo" + (botoesAtivos["x"] ? " ativo" : "")}
            {...criarTratadores("x")}
            title="PS1 Triângulo (Menu / Especial)"
          >
            ▲
          </button>
          <div className="arcade-touch-diamond-meio">
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-acao btn-ps1-quadrado" + (botoesAtivos["y"] ? " ativo" : "")}
              {...criarTratadores("y")}
              title="PS1 Quadrado (Ataque)"
            >
              ◼
            </button>
            <div className="arcade-touch-centro-miolo" />
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-acao btn-ps1-circulo" + (botoesAtivos["a"] ? " ativo" : "")}
              {...criarTratadores("a")}
              title="PS1 Círculo (Cancelar / Especial)"
            >
              ◯
            </button>
          </div>
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-acao btn-ps1-cruz" + (botoesAtivos["b"] ? " ativo" : "")}
            {...criarTratadores("b")}
            title="PS1 Cruz (Pulo / Confirmar)"
          >
            ✕
          </button>
        </div>
      )
    }

    // 4. NES: B e A
    if (maq === "nes") {
      return (
        <div className="arcade-touch-gba-container">
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-gba btn-b" + (botoesAtivos["b"] ? " ativo" : "")}
            {...criarTratadores("b")}
            title="NES B (Ataque / Corrida)"
          >
            B
          </button>
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-gba btn-a" + (botoesAtivos["a"] ? " ativo" : "")}
            {...criarTratadores("a")}
            title="NES A (Pulo)"
          >
            A
          </button>
        </div>
      )
    }

    // 5. SNES / Padrão: Diamante clássico (Y, X, B, A)
    const rotulos = {
      snes: { topo: "X", esq: "Y", dir: "A", baixo: "B" },
      ps1: { topo: "▲", esq: "◼", dir: "◯", baixo: "✕" },
      xbox: { topo: "Y", esq: "X", dir: "B", baixo: "A" },
    }[configuracao.estiloBotoes] || { topo: "X", esq: "Y", dir: "A", baixo: "B" }

    return (
      <div className="arcade-touch-diamond-container">
        <button
          type="button"
          className={"arcade-touch-btn arcade-touch-btn-acao btn-x" + (botoesAtivos["x"] ? " ativo" : "")}
          {...criarTratadores("x")}
        >
          {rotulos.topo}
        </button>
        <div className="arcade-touch-diamond-meio">
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-acao btn-y" + (botoesAtivos["y"] ? " ativo" : "")}
            {...criarTratadores("y")}
          >
            {rotulos.esq}
          </button>
          <div className="arcade-touch-centro-miolo" />
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-acao btn-a" + (botoesAtivos["a"] ? " ativo" : "")}
            {...criarTratadores("a")}
          >
            {rotulos.dir}
          </button>
        </div>
        <button
          type="button"
          className={"arcade-touch-btn arcade-touch-btn-acao btn-b" + (botoesAtivos["b"] ? " ativo" : "")}
          {...criarTratadores("b")}
        >
          {rotulos.baixo}
        </button>
      </div>
    )
  }

  // ── ASA ESQUERDA (OU DIREITA CONFORME INVERSÃO) ───────────────────────────
  const AsaAcoes = (
    <div className="arcade-touch-asa arcade-touch-asa-acoes">
      {/* Gatilhos de Ombro por Máquina */}
      <div className="arcade-touch-ombro-linha">
        {maq === "ps1" ? (
          <>
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-ombro" + (botoesAtivos["l"] ? " ativo" : "")}
              {...criarTratadores("l")}
            >
              L1
            </button>
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-ombro" + (botoesAtivos["l2"] ? " ativo" : "")}
              {...criarTratadores("l2")}
            >
              L2
            </button>
          </>
        ) : (
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-ombro" + (botoesAtivos["l"] ? " ativo" : "")}
            {...criarTratadores("l")}
          >
            L
          </button>
        )}

        <button
          type="button"
          className={"arcade-touch-btn arcade-touch-btn-sistema" + (botoesAtivos["select"] ? " ativo" : "")}
          {...criarTratadores("select")}
        >
          SELECT
        </button>

        {aoAbrirConfiguracoes && (
          <button
            type="button"
            className="arcade-touch-btn arcade-touch-btn-ombro"
            style={{ width: "38px", padding: 0 }}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              aoAbrirConfiguracoes()
            }}
            title="Configurar botões do controle"
          >
            ⚙️
          </button>
        )}
      </div>

      {renderizarBotoesAcao()}
    </div>
  )

  // ── ASA DE DIRECIONAIS ───────────────────────────────────────────────────
  const AsaDirecionais = (
    <div className="arcade-touch-asa arcade-touch-asa-direcionais">
      {/* Botões de Ombro Direito + START */}
      <div className="arcade-touch-ombro-linha">
        <button
          type="button"
          className={"arcade-touch-btn arcade-touch-btn-sistema" + (botoesAtivos["start"] ? " ativo" : "")}
          {...criarTratadores("start")}
        >
          START
        </button>
        {maq === "ps1" ? (
          <>
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-ombro" + (botoesAtivos["r2"] ? " ativo" : "")}
              {...criarTratadores("r2")}
            >
              R2
            </button>
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-ombro" + (botoesAtivos["r"] ? " ativo" : "")}
              {...criarTratadores("r")}
            >
              R1
            </button>
          </>
        ) : (
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-ombro" + (botoesAtivos["r"] ? " ativo" : "")}
            {...criarTratadores("r")}
          >
            R
          </button>
        )}
      </div>

      {/* DIRECIONAL HEXAGONAL CONTÍNUO OU CRUZETA */}
      {configuracao.modoDpad === "hexagonal" ? (
        <div
          ref={padRef}
          className={"arcade-touch-hexagonal-pad" + (hexPressionado ? " ativo" : "")}
          onPointerDown={aoPointerDownHex}
          onPointerMove={aoPointerMoveHex}
          onPointerUp={aoPointerUpHex}
          onPointerCancel={aoPointerUpHex}
          onContextMenu={(e) => e.preventDefault()}
          title="Direcional Hexagonal 8-Direções: Arraste o polegar suavemente em qualquer ângulo"
        >
          {/* Anel de glifos das 8 facetas */}
          <div className="arcade-touch-setores-anel">
            {SETORES_8_DIRECOES.map((setor) => {
              const rad = (setor.anguloCentralDeg * Math.PI) / 180
              const raioGlifo = 62
              const gx = 86 + Math.cos(rad) * raioGlifo
              const gy = 86 + Math.sin(rad) * raioGlifo
              const estaAtivo = setorAtivoId === setor.id
              return (
                <span
                  key={setor.id}
                  className={"arcade-touch-setor-glifo" + (estaAtivo ? " ativo" : "")}
                  style={{ left: `${gx}px`, top: `${gy}px` }}
                >
                  {setor.glifo}
                </span>
              )
            })}
          </div>

          {/* Nub flutuante central que acompanha o polegar */}
          <div
            className="arcade-touch-hexagonal-nub"
            style={{
              transform: `translate(${nubOffset.x}px, ${nubOffset.y}px)`,
            }}
          >
            {setorAtivoId
              ? SETORES_8_DIRECOES.find((s) => s.id === setorAtivoId)?.glifo ?? "✦"
              : "✦"}
          </div>
        </div>
      ) : (
        /* Cruzeta Clássica com diagonais de apoio */
        <div className="arcade-touch-dpad-container">
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-dpad dpad-up" + (botoesAtivos["up"] ? " ativo" : "")}
            {...criarTratadores("up")}
            aria-label="Cima"
          >
            ▲
          </button>
          <div className="arcade-touch-dpad-meio">
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-dpad dpad-left" + (botoesAtivos["left"] ? " ativo" : "")}
              {...criarTratadores("left")}
              aria-label="Esquerda"
            >
              ◀
            </button>
            <div className="arcade-touch-dpad-centro" />
            <button
              type="button"
              className={"arcade-touch-btn arcade-touch-btn-dpad dpad-right" + (botoesAtivos["right"] ? " ativo" : "")}
              {...criarTratadores("right")}
              aria-label="Direita"
            >
              ▶
            </button>
          </div>
          <button
            type="button"
            className={"arcade-touch-btn arcade-touch-btn-dpad dpad-down" + (botoesAtivos["down"] ? " ativo" : "")}
            {...criarTratadores("down")}
            aria-label="Baixo"
          >
            ▼
          </button>
        </div>
      )}
    </div>
  )

  const inverterMãos = configuracao.posicaoMao === "classico"

  return (
    <div
      className={
        "arcade-touch-overlay" +
        (emEcraCheio ? " touch-em-ecra-cheio" : "") +
        (inverterMãos ? " mao-classico" : "") +
        ` escala-${configuracao.escala}`
      }
      aria-label="Controle Touch Glassmorphism para iPad"
    >
      {/* Lado Esquerdo da Tela: por padrão Ações (ou Direcional se clássico) */}
      {inverterMãos ? AsaDirecionais : AsaAcoes}

      {/* Botão Central de Recolher / Ocultar Controle */}
      {aoAlternarVisibilidade && (
        <button
          type="button"
          className="arcade-touch-btn-toggle-hud"
          onClick={aoAlternarVisibilidade}
          title="Ocultar controle na tela"
        >
          ✕
        </button>
      )}

      {/* Lado Direito da Tela: por padrão Direcionais (ou Ações se clássico) */}
      {inverterMãos ? AsaAcoes : AsaDirecionais}
    </div>
  )
}
