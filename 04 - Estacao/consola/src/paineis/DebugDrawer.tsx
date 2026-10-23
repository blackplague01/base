// ───────────────────────────────────────────────────────────────────────────
//  PAINEL DE DEBUG & GAVETA FACS RETRÁTIL
//
//  - Botões de estados emocionais rápidos
//  - Sliders táteis de morph targets FACS / ARKit em tempo real
//  - Botão de reset de morphs
//  - Atalho de acionamento: Tecla D
// ───────────────────────────────────────────────────────────────────────────

import { usarLoja } from "../estado/loja"
import { AudioRaven } from "../canais/audio"
import { ModulosStatus } from "./ModulosStatus"

const EXPRESSOES_RAPIDAS = [
  "Foco",
  "BocaAberta",
  "Conversa",
  "Alegria",
  "Divertida",
  "Desejo",
  "Intimo",
  "Afeto",
  "Tristeza",
  "Dor",
  "Surpresa",
  "Duvida",
  "Raiva",
]

const SLIDERS_FACS = [
  { id: "jawOpen", label: "Mandíbula (jawOpen)" },
  { id: "mouthSmileLeft", label: "Sorriso Esq (mouthSmileL)" },
  { id: "mouthSmileRight", label: "Sorriso Dir (mouthSmileR)" },
  { id: "mouthFrownLeft", label: "Tristeza Esq (mouthFrownL)" },
  { id: "mouthFrownRight", label: "Tristeza Dir (mouthFrownR)" },
  { id: "mouthClose", label: "Fechar/Bico (mouthClose)" },
  { id: "browInnerUp", label: "Sobran. Centro (browInnerUp)" },
  { id: "eyeSquintLeft", label: "Olhar Cerrado (eyeSquintL)" },
]

export function DebugDrawer() {
  const estadoAtual = usarLoja((s) => s.estado)
  const definirEstado = usarLoja((s) => s.definirEstado)
  const pesosManuais = usarLoja((s) => s.pesosManuais)
  const definirPesoManual = usarLoja((s) => s.definirPesoManual)
  const resetarPesosManuais = usarLoja((s) => s.resetarPesosManuais)
  const debugAberto = usarLoja((s) => s.debugAberto)

  if (!debugAberto) return null

  return (
    <div className="painel-debug-drawer">
      {/* Botões Rápidos de Expressão */}
      <div className="botoes-expressoes">
        {EXPRESSOES_RAPIDAS.map((est) => (
          <button
            key={est}
            className={"btn-exp " + (est === estadoAtual ? "ativo" : "")}
            onClick={() => {
              definirEstado(est)
              AudioRaven.tocarSomContextual(est)
            }}
          >
            {est}
          </button>
        ))}
      </div>

      {/* Gaveta de Sliders FACS */}
      <div className="gaveta-facs">
        <div className="facs-header">
          <span>Controle Direto FACS / ARKit</span>
          <button
            type="button"
            className="btn-reset"
            onClick={() => {
              resetarPesosManuais()
              definirEstado("Foco")
            }}
          >
            Reset
          </button>
        </div>
        <div className="facs-grid">
          {SLIDERS_FACS.map((s) => {
            const val = pesosManuais[s.id] !== undefined ? pesosManuais[s.id] : 0
            return (
              <label key={s.id} className="facs-slider-item">
                <span className="slider-label">{s.label}: {val.toFixed(2)}</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={val}
                  onChange={(e) => definirPesoManual(s.id, parseFloat(e.target.value))}
                />
              </label>
            )
          })}
        </div>
      </div>

      {/* Telemetria honesta dos módulos (latência real, medida no browser) */}
      <ModulosStatus />
    </div>
  )
}
