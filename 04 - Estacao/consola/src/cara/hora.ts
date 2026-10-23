// ───────────────────────────────────────────────────────────────────────────
//  A HORA DA CASA
//
//  A sala NÃO inventa que horas são: lê o relógio de quem trabalha. Quatro
//  presets discretos, escolhidos para nunca competirem com a cara. A hora muda
//  as cores e a força da luz — nunca a geometria, nunca a emoção.
//
//  ==A casa tem tempo próprio; não tem espelho.==
//
//  Puro (sem three, sem DOM) para poder ser medido: `hora.test.ts`.
// ───────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react"

type Fonte = { cor: string; forca: number }

export type CasaHora = {
  nome: string
  chave: Fonte
  preenchimento: Fonte
  contraluz: Fonte
  acento: Fonte
  hemisferica: Fonte
  ambiente: number
  exposicao: number
  /** As cores do fundo, entregues ao CSS pelo `App` (variáveis). */
  css: Record<string, string>
}

export const PRESETS_HORA: Record<"madrugada" | "amanhecer" | "dia" | "noite", CasaHora> = {
  madrugada: {
    nome: "madrugada",
    chave: { cor: "#cfdcf5", forca: 1.25 },
    preenchimento: { cor: "#6d86ad", forca: 0.28 },
    contraluz: { cor: "#8a7fd0", forca: 0.7 },
    acento: { cor: "#c9a227", forca: 0.08 },
    hemisferica: { cor: "#8798b8", forca: 0.06 },
    ambiente: 0.16,
    exposicao: 0.92,
    css: {
      "--casa-topo": "#141824",
      "--casa-base": "#090a0f",
      "--casa-lampada": "rgba(168, 196, 255, 0.07)",
      "--casa-parede": "rgba(120, 150, 220, 0.05)",
    },
  },
  amanhecer: {
    nome: "amanhecer",
    chave: { cor: "#ffe6cf", forca: 1.3 },
    preenchimento: { cor: "#a3b0bd", forca: 0.28 },
    contraluz: { cor: "#b5a3e6", forca: 0.6 },
    acento: { cor: "#c9a227", forca: 0.1 },
    hemisferica: { cor: "#b8bcc8", forca: 0.08 },
    ambiente: 0.18,
    exposicao: 0.94,
    css: {
      "--casa-topo": "#1f2026",
      "--casa-base": "#0d0e12",
      "--casa-lampada": "rgba(255, 226, 196, 0.12)",
      "--casa-parede": "rgba(200, 190, 210, 0.05)",
    },
  },
  dia: {
    nome: "dia",
    chave: { cor: "#fff0e0", forca: 1.2 },
    preenchimento: { cor: "#b3bfca", forca: 0.35 },
    contraluz: { cor: "#a388e6", forca: 0.5 },
    acento: { cor: "#c9a227", forca: 0.08 },
    hemisferica: { cor: "#c8ccd8", forca: 0.1 },
    ambiente: 0.22,
    exposicao: 0.95,
    css: {
      "--casa-topo": "#23252e",
      "--casa-base": "#101118",
      "--casa-lampada": "rgba(255, 240, 220, 0.10)",
      "--casa-parede": "rgba(163, 136, 230, 0.05)",
    },
  },
  noite: {
    nome: "noite",
    chave: { cor: "#ffe3cb", forca: 1.28 },
    preenchimento: { cor: "#9fadbb", forca: 0.25 },
    contraluz: { cor: "#a388e6", forca: 0.75 },
    acento: { cor: "#c9a227", forca: 0.1 },
    hemisferica: { cor: "#a0b0c8", forca: 0.08 },
    ambiente: 0.18,
    exposicao: 0.95,
    css: {
      "--casa-topo": "#1a1c26",
      "--casa-base": "#0c0d13",
      "--casa-lampada": "rgba(255, 214, 170, 0.10)",
      "--casa-parede": "rgba(163, 136, 230, 0.06)",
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

/** Relógio da casa — reavaliado a cada minuto, sem custo perceptível. */
export function useHoraDaCasa(): CasaHora {
  const [casa, setCasa] = useState(() => presetDaHora(new Date().getHours()))
  useEffect(() => {
    const id = window.setInterval(() => setCasa(presetDaHora(new Date().getHours())), 60_000)
    return () => window.clearInterval(id)
  }, [])
  return casa
}
