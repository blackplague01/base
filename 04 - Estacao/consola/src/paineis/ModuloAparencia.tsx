// ───────────────────────────────────────────────────────────────────────────
//  PAINEL DE APARÊNCIA & TEMAS DA CONSOLA
//
//  Interface visual conforme a especificação de design:
//  - Seleção de tema: Sistema | Claro | Escuro
//  - Seleção de contraste: Padrão | Forte
//  - Presets de Dark Theme com seletor e botão de restaurar (↺)
//  - Seletores de cor de Background, Foreground (texto) e Accent (destaque)
//  - Aplicação imediata em tempo real no DOM e persistência em localStorage
//  - Modal flutuante para não quebrar o layout das páginas
// ───────────────────────────────────────────────────────────────────────────

import { useState, useCallback, useEffect, type ChangeEvent } from "react"
import {
  carregarAparencia,
  guardarAparencia,
  aplicarTema,
  PRESETS_DARK,
  CONFIGURACAO_PADRAO,
  normalizarHex,
  type ConfiguracaoAparencia,
  type ModoTema,
  type Contraste,
  type IdPreset,
} from "../lib/tema"

export function ModuloAparencia() {
  const [config, setConfig] = useState<ConfiguracaoAparencia>(() => carregarAparencia())

  const atualizar = useCallback((nova: ConfiguracaoAparencia) => {
    setConfig(nova)
    guardarAparencia(nova)
    aplicarTema(nova)
  }, [])

  const aoMudarModo = useCallback(
    (modo: ModoTema) => {
      atualizar({ ...config, modo })
    },
    [config, atualizar],
  )

  const aoMudarContraste = useCallback(
    (contraste: Contraste) => {
      atualizar({ ...config, contraste })
    },
    [config, atualizar],
  )

  const aoMudarPreset = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      const id = e.target.value as IdPreset
      if (id in PRESETS_DARK) {
        const p = PRESETS_DARK[id]
        atualizar({
          ...config,
          preset: id,
          cores: { ...p.cores },
        })
      }
    },
    [config, atualizar],
  )

  const aoRestaurarPreset = useCallback(() => {
    const p = PRESETS_DARK[config.preset] || PRESETS_DARK["default-dark"]
    atualizar({
      ...config,
      cores: { ...p.cores },
    })
  }, [config, atualizar])

  const aoRestaurarPadraoGeral = useCallback(() => {
    atualizar({ ...CONFIGURACAO_PADRAO })
  }, [atualizar])

  const aoMudarCor = useCallback(
    (campo: "fundo" | "texto" | "acento", valor: string) => {
      const hex = normalizarHex(valor, config.cores[campo])
      atualizar({
        ...config,
        preset: "personalizado",
        cores: {
          ...config.cores,
          [campo]: hex,
        },
      })
    },
    [config, atualizar],
  )

  return (
    <div className="aparencia-modulo">
      {/* ── 1. BLOCO APARÊNCIA GERAL ────────────────────────────────────────── */}
      <div className="aparencia-bloco">
        <div className="aparencia-linha">
          <span className="aparencia-rotulo">Theme</span>
          <div className="aparencia-segmentado" role="radiogroup" aria-label="Theme">
            <button
              type="button"
              className={"aparencia-seg-btn" + (config.modo === "sistema" ? " ativo" : "")}
              onClick={() => aoMudarModo("sistema")}
              title="Seguir o tema do sistema operacional"
            >
              <span aria-hidden="true">🖥️</span>
            </button>
            <button
              type="button"
              className={"aparencia-seg-btn" + (config.modo === "claro" ? " ativo" : "")}
              onClick={() => aoMudarModo("claro")}
              title="Modo Claro"
            >
              <span aria-hidden="true">☀️</span>
            </button>
            <button
              type="button"
              className={"aparencia-seg-btn" + (config.modo === "escuro" ? " ativo" : "")}
              onClick={() => aoMudarModo("escuro")}
              title="Modo Escuro"
            >
              <span aria-hidden="true">🌙</span>
            </button>
          </div>
        </div>

        <div className="aparencia-linha">
          <span className="aparencia-rotulo">Contrast</span>
          <div className="aparencia-segmentado" role="radiogroup" aria-label="Contrast">
            <button
              type="button"
              className={"aparencia-seg-btn texto" + (config.contraste === "padrao" ? " ativo" : "")}
              onClick={() => aoMudarContraste("padrao")}
            >
              Default
            </button>
            <button
              type="button"
              className={"aparencia-seg-btn texto" + (config.contraste === "forte" ? " ativo" : "")}
              onClick={() => aoMudarContraste("forte")}
            >
              Strong
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. BLOCO DARK THEME ────────────────────────────────────────────── */}
      <div className="aparencia-secao-tit">Dark Theme</div>

      <div className="aparencia-bloco">
        {/* Preset selector com botão de restaurar */}
        <div className="aparencia-linha">
          <span className="aparencia-rotulo">Preset</span>
          <div className="aparencia-preset-grupo">
            <button
              type="button"
              className="aparencia-btn-reverter"
              onClick={aoRestaurarPreset}
              title="Restaurar valores do preset atual"
              aria-label="Restaurar valores originais do preset"
            >
              ↺
            </button>
            <div className="aparencia-select-caixa">
              <select
                className="aparencia-select"
                value={config.preset}
                onChange={aoMudarPreset}
              >
                {Object.values(PRESETS_DARK).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Background */}
        <div className="aparencia-linha">
          <span className="aparencia-rotulo">Background</span>
          <div className="aparencia-cor-grupo">
            <label
              className="aparencia-swatch"
              style={{ backgroundColor: config.cores.fundo }}
              title="Escolher cor de fundo"
            >
              <input
                type="color"
                className="aparencia-input-color-oculto"
                value={config.cores.fundo}
                onChange={(e) => aoMudarCor("fundo", e.target.value)}
              />
            </label>
            <div className="aparencia-hex-caixa">
              <span className="aparencia-hex-hash">#</span>
              <input
                type="text"
                className="aparencia-hex-input"
                value={config.cores.fundo.replace(/^#/, "").toUpperCase()}
                onChange={(e) => aoMudarCor("fundo", "#" + e.target.value)}
                maxLength={6}
                spellCheck={false}
              />
            </div>
          </div>
        </div>

        {/* Foreground */}
        <div className="aparencia-linha">
          <span className="aparencia-rotulo">Foreground</span>
          <div className="aparencia-cor-grupo">
            <label
              className="aparencia-swatch"
              style={{ backgroundColor: config.cores.texto }}
              title="Escolher cor de texto"
            >
              <input
                type="color"
                className="aparencia-input-color-oculto"
                value={config.cores.texto}
                onChange={(e) => aoMudarCor("texto", e.target.value)}
              />
            </label>
            <div className="aparencia-hex-caixa">
              <span className="aparencia-hex-hash">#</span>
              <input
                type="text"
                className="aparencia-hex-input"
                value={config.cores.texto.replace(/^#/, "").toUpperCase()}
                onChange={(e) => aoMudarCor("texto", "#" + e.target.value)}
                maxLength={6}
                spellCheck={false}
              />
            </div>
          </div>
        </div>

        {/* Accent */}
        <div className="aparencia-linha">
          <span className="aparencia-rotulo">Accent</span>
          <div className="aparencia-cor-grupo">
            <label
              className="aparencia-swatch"
              style={{ backgroundColor: config.cores.acento }}
              title="Escolher cor de destaque"
            >
              <input
                type="color"
                className="aparencia-input-color-oculto"
                value={config.cores.acento}
                onChange={(e) => aoMudarCor("acento", e.target.value)}
              />
            </label>
            <div className="aparencia-hex-caixa">
              <span className="aparencia-hex-hash">#</span>
              <input
                type="text"
                className="aparencia-hex-input"
                value={config.cores.acento.replace(/^#/, "").toUpperCase()}
                onChange={(e) => aoMudarCor("acento", "#" + e.target.value)}
                maxLength={6}
                spellCheck={false}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. RODAPÉ DE CONTROLO / AMORTIZAÇÃO ────────────────────────────── */}
      <div className="aparencia-rodape">
        <span className="aparencia-descricao-preset">
          {PRESETS_DARK[config.preset]?.descricao || "Paleta de cores ativa"}
        </span>
        <button
          type="button"
          className="aparencia-btn-reset-geral"
          onClick={aoRestaurarPadraoGeral}
          title="Restaurar configuração de fábrica"
        >
          Reset de fábrica
        </button>
      </div>
    </div>
  )
}

/** Modal de Aparência sobreposto para não quebrar o layout das páginas. */
export function ModalAparencia({
  aberto,
  aoFechar,
}: {
  aberto: boolean
  aoFechar: () => void
}) {
  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar()
    }
    window.addEventListener("keydown", aoTeclar)
    return () => window.removeEventListener("keydown", aoTeclar)
  }, [aberto, aoFechar])

  if (!aberto) return null

  return (
    <div
      className="modal-aparencia-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-aparencia-tit"
    >
      <div className="modal-aparencia-card">
        <div className="modal-aparencia-topo">
          <div className="modal-aparencia-tit-bloco">
            <h2 id="modal-aparencia-tit" className="modal-aparencia-titulo">
              Appearance
            </h2>
            <p className="modal-aparencia-sub">
              Configure the agent's visual theme and display preferences.
            </p>
          </div>
          <button
            type="button"
            className="modal-aparencia-btn-fechar"
            onClick={aoFechar}
            aria-label="Fechar modal de aparência"
          >
            ✕
          </button>
        </div>

        <div className="modal-aparencia-corpo">
          <ModuloAparencia />
        </div>
      </div>
    </div>
  )
}
