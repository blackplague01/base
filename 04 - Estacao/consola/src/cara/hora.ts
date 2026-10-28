// ───────────────────────────────────────────────────────────────────────────
//  A HORA DA CASA & CENÁRIO DINÂMICO DO VISOR
//
//  A sala NÃO inventa que horas são: lê o relógio de quem trabalha. Quatro
//  presets discretos, escolhidos para nunca competirem com a cara. A hora muda
//  as cores, a força da luz e a fotografia de fundo — nunca a geometria, nunca
//  a emoção.
//
//  ==A casa tem tempo próprio; não tem espelho.==
//
//  Puro (sem three, sem DOM obrigatório) para poder ser medido: `hora.test.ts`.
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react"

type Fonte = { cor: string; forca: number }

export type NomeHoraCasa = "madrugada" | "amanhecer" | "dia" | "noite"
export type ModoFundoCasa = "hora" | "fixo" | "gradiente"
export type ModoCameraFundo = "close" | "torso" | "inteiro"

export type CasaHora = {
  nome: NomeHoraCasa
  rotulo: string
  chave: Fonte
  preenchimento: Fonte
  contraluz: Fonte
  acento: Fonte
  hemisferica: Fonte
  ambiente: number
  exposicao: number
  /** URL pública da imagem de fundo padrão desta hora da casa. */
  imagem: string
  /** As cores e imagem do fundo, entregues ao CSS pelo `App` (variáveis). */
  css: Record<string, string>
}

export type ConfigFundoCasa = {
  modo: ModoFundoCasa
  imagemFixa: string
  imagensPorHora: Partial<Record<NomeHoraCasa, string>>
  opacidade: number
  parallaxCamera: boolean
  horaForcada?: NomeHoraCasa | null
}

export const CHAVE_FUNDO_CASA = "raven_fundo_casa_v1"

export const IMAGENS_PADRAO_HORA: Record<NomeHoraCasa, string> = {
  amanhecer: "/assets/fundos/fundo_amanhecer.png",
  dia: "/assets/fundos/fundo_dia.png",
  noite: "/assets/fundos/fundo_noite.png",
  madrugada: "/assets/fundos/fundo_madrugada.png",
}

export const CONFIG_FUNDO_PADRAO: ConfigFundoCasa = {
  modo: "hora",
  imagemFixa: IMAGENS_PADRAO_HORA.noite,
  imagensPorHora: {},
  opacidade: 0.48,
  parallaxCamera: true,
  horaForcada: null,
}

/**
 * Enquadramento dinâmico do fundo conforme o modo de câmara (Close / Torso / Inteiro).
 * Em `close` foca suavemente a parte alta da sala com ligeiro zoom (bokeh íntimo);
 * em `torso` mostra o meio do santuário; em `inteiro` revela a sala até ao chão.
 */
export const ENQUADRAMENTO_FUNDO_CAMERA: Record<
  ModoCameraFundo,
  { pos: string; escala: number }
> = {
  close: { pos: "50% 20%", escala: 1.15 },
  torso: { pos: "50% 32%", escala: 1.06 },
  inteiro: { pos: "50% 48%", escala: 1.0 },
}

export const PRESETS_HORA: Record<NomeHoraCasa, CasaHora> = {
  madrugada: {
    nome: "madrugada",
    rotulo: "🌌 Madrugada (22h–05h)",
    chave: { cor: "#cfdcf5", forca: 1.25 },
    preenchimento: { cor: "#6d86ad", forca: 0.28 },
    contraluz: { cor: "#8a7fd0", forca: 0.7 },
    acento: { cor: "#c9a227", forca: 0.08 },
    hemisferica: { cor: "#8798b8", forca: 0.06 },
    ambiente: 0.16,
    exposicao: 0.92,
    imagem: IMAGENS_PADRAO_HORA.madrugada,
    css: {
      "--casa-topo": "#141824",
      "--casa-base": "#090a0f",
      "--casa-lampada": "rgba(168, 196, 255, 0.07)",
      "--casa-parede": "rgba(120, 150, 220, 0.05)",
      "--casa-imagem": `url("${IMAGENS_PADRAO_HORA.madrugada}")`,
    },
  },
  amanhecer: {
    nome: "amanhecer",
    rotulo: "🌅 Amanhecer (05h–08h)",
    chave: { cor: "#ffe6cf", forca: 1.3 },
    preenchimento: { cor: "#a3b0bd", forca: 0.28 },
    contraluz: { cor: "#b5a3e6", forca: 0.6 },
    acento: { cor: "#c9a227", forca: 0.1 },
    hemisferica: { cor: "#b8bcc8", forca: 0.08 },
    ambiente: 0.18,
    exposicao: 0.94,
    imagem: IMAGENS_PADRAO_HORA.amanhecer,
    css: {
      "--casa-topo": "#1f2026",
      "--casa-base": "#0d0e12",
      "--casa-lampada": "rgba(255, 226, 196, 0.12)",
      "--casa-parede": "rgba(200, 190, 210, 0.05)",
      "--casa-imagem": `url("${IMAGENS_PADRAO_HORA.amanhecer}")`,
    },
  },
  dia: {
    nome: "dia",
    rotulo: "☀️ Dia (08h–17h)",
    chave: { cor: "#fff0e0", forca: 1.2 },
    preenchimento: { cor: "#b3bfca", forca: 0.35 },
    contraluz: { cor: "#a388e6", forca: 0.5 },
    acento: { cor: "#c9a227", forca: 0.08 },
    hemisferica: { cor: "#c8ccd8", forca: 0.1 },
    ambiente: 0.22,
    exposicao: 0.95,
    imagem: IMAGENS_PADRAO_HORA.dia,
    css: {
      "--casa-topo": "#23252e",
      "--casa-base": "#101118",
      "--casa-lampada": "rgba(255, 240, 220, 0.10)",
      "--casa-parede": "rgba(163, 136, 230, 0.05)",
      "--casa-imagem": `url("${IMAGENS_PADRAO_HORA.dia}")`,
    },
  },
  noite: {
    nome: "noite",
    rotulo: "🌙 Noite (17h–22h)",
    chave: { cor: "#ffe3cb", forca: 1.28 },
    preenchimento: { cor: "#9fadbb", forca: 0.25 },
    contraluz: { cor: "#a388e6", forca: 0.75 },
    acento: { cor: "#c9a227", forca: 0.1 },
    hemisferica: { cor: "#a0b0c8", forca: 0.08 },
    ambiente: 0.18,
    exposicao: 0.95,
    imagem: IMAGENS_PADRAO_HORA.noite,
    css: {
      "--casa-topo": "#1a1c26",
      "--casa-base": "#0c0d13",
      "--casa-lampada": "rgba(255, 214, 170, 0.10)",
      "--casa-parede": "rgba(163, 136, 230, 0.06)",
      "--casa-imagem": `url("${IMAGENS_PADRAO_HORA.noite}")`,
    },
  },
}

/** A hora do Criador decide a hora da casa. */
export function presetDaHora(h: number): CasaHora {
  if (h >= 5 && h < 8) return PRESETS_HORA.amanhecer
  if (h >= 8 && h < 17) return PRESETS_HORA.dia
  if (h >= 17 && h < 22) return PRESETS_HORA.noite
  return PRESETS_HORA.madrugada
}

/**
 * Resolve as variáveis CSS finais do fundo da casa combinando:
 * 1. O preset da hora (ou hora forçada no Studio);
 * 2. O modo de fundo (`hora`, `fixo` ou `gradiente`) e overrides por hora;
 * 3. O enquadramento dinâmico da câmara (`close`, `torso`, `inteiro`).
 */
export function resolverCssFundoCasa(
  casa: CasaHora,
  cameraModo: ModoCameraFundo = "close",
  config: ConfigFundoCasa = CONFIG_FUNDO_PADRAO,
): Record<string, string> {
  const casaEfetiva =
    config.horaForcada && config.horaForcada in PRESETS_HORA
      ? PRESETS_HORA[config.horaForcada]
      : casa

  let urlCss = "none"
  if (config.modo === "hora") {
    const imgHora =
      config.imagensPorHora?.[casaEfetiva.nome] || casaEfetiva.imagem
    urlCss = imgHora ? `url("${imgHora}")` : "none"
  } else if (config.modo === "fixo") {
    urlCss = config.imagemFixa ? `url("${config.imagemFixa}")` : "none"
  } else {
    urlCss = "none"
  }

  const enq = config.parallaxCamera
    ? ENQUADRAMENTO_FUNDO_CAMERA[cameraModo] || ENQUADRAMENTO_FUNDO_CAMERA.close
    : { pos: "50% 30%", escala: 1.0 }

  const op = Math.max(0.05, Math.min(1.0, Number(config.opacidade ?? 0.48)))

  return {
    ...casaEfetiva.css,
    "--casa-imagem": urlCss,
    "--casa-img-opacidade": op.toFixed(2),
    "--casa-img-pos": enq.pos,
    "--casa-img-escala": enq.escala.toFixed(2),
  }
}

export function lerConfigFundoCasa(): ConfigFundoCasa {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return { ...CONFIG_FUNDO_PADRAO }
  }
  try {
    const cru = localStorage.getItem(CHAVE_FUNDO_CASA)
    if (!cru) return { ...CONFIG_FUNDO_PADRAO }
    const d = JSON.parse(cru) as Partial<ConfigFundoCasa>
    return {
      modo: d.modo === "fixo" || d.modo === "gradiente" ? d.modo : "hora",
      imagemFixa:
        typeof d.imagemFixa === "string" && d.imagemFixa.trim()
          ? d.imagemFixa
          : CONFIG_FUNDO_PADRAO.imagemFixa,
      imagensPorHora:
        d.imagensPorHora && typeof d.imagensPorHora === "object"
          ? d.imagensPorHora
          : {},
      opacidade:
        typeof d.opacidade === "number" && !Number.isNaN(d.opacidade)
          ? Math.max(0.05, Math.min(1.0, d.opacidade))
          : CONFIG_FUNDO_PADRAO.opacidade,
      parallaxCamera:
        typeof d.parallaxCamera === "boolean" ? d.parallaxCamera : true,
      horaForcada:
        d.horaForcada && d.horaForcada in PRESETS_HORA ? d.horaForcada : null,
    }
  } catch {
    return { ...CONFIG_FUNDO_PADRAO }
  }
}

export function guardarConfigFundoCasa(config: ConfigFundoCasa): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return
  try {
    localStorage.setItem(CHAVE_FUNDO_CASA, JSON.stringify(config))
    window.dispatchEvent(new CustomEvent("raven:fundo-casa", { detail: config }))
  } catch {
    /* sem persistência não interrompe a sessão */
  }
}

/** Relógio da casa — reavaliado a cada minuto e sincronizado com a configuração do Atelier. */
export function useHoraDaCasa(): CasaHora {
  const [casaRelogio, setCasaRelogio] = useState(() =>
    presetDaHora(new Date().getHours()),
  )
  const [horaForcada, setHoraForcada] = useState<NomeHoraCasa | null>(
    () => lerConfigFundoCasa().horaForcada ?? null,
  )

  useEffect(() => {
    const id = window.setInterval(
      () => setCasaRelogio(presetDaHora(new Date().getHours())),
      60_000,
    )
    const sincronizar = () => {
      setHoraForcada(lerConfigFundoCasa().horaForcada ?? null)
    }
    window.addEventListener("raven:fundo-casa", sincronizar)
    window.addEventListener("storage", sincronizar)
    return () => {
      window.clearInterval(id)
      window.removeEventListener("raven:fundo-casa", sincronizar)
      window.removeEventListener("storage", sincronizar)
    }
  }, [])

  return horaForcada && horaForcada in PRESETS_HORA
    ? PRESETS_HORA[horaForcada]
    : casaRelogio
}

/** Hook reativo para ler e atualizar a configuração de fundo da Casa da Raven. */
export function useConfigFundoCasa(): [
  ConfigFundoCasa,
  (nova: ConfigFundoCasa) => void,
] {
  const [config, setConfig] = useState<ConfigFundoCasa>(() =>
    lerConfigFundoCasa(),
  )

  useEffect(() => {
    const aoAtualizar = () => setConfig(lerConfigFundoCasa())
    window.addEventListener("raven:fundo-casa", aoAtualizar)
    window.addEventListener("storage", aoAtualizar)
    return () => {
      window.removeEventListener("raven:fundo-casa", aoAtualizar)
      window.removeEventListener("storage", aoAtualizar)
    }
  }, [])

  const atualizar = (nova: ConfigFundoCasa) => {
    setConfig(nova)
    guardarConfigFundoCasa(nova)
  }

  return [config, atualizar]
}
