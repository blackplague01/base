// ───────────────────────────────────────────────────────────────────────────
//  O ESPELHO DO CORPO — a Raven vê a sua própria fluência (só leitura)
//
//  Lê `04 - Estacao/consola/public/assets/anims/catalogo.json` e injeta no
//  system prompt um bloco curto: gesto, maestria e usos. ==O sistema mostra; a
//  Raven decide.== Nada aqui escolhe, dispara ou escreve — um casador de
//  palavras foi medido e rejeitado a 2026-10-24 (tirava a autonomia à Raven).
//
//  Regras: cache por mtime · tecto de caracteres · degradação silenciosa.
// ───────────────────────────────────────────────────────────────────────────

import { readFileSync, statSync } from "node:fs"
import { join } from "node:path"

export type EntradaCorpo = {
  url?: string
  duracao?: number
  hold?: number
  intencao?: string
  gatilhos?: string
  usos?: number
  maestria?: number
  ultimo_uso?: string | null
}

export type ManifestoCorpo = Record<string, EntradaCorpo>

export type EvolucaoDados = {
  affinity_points?: number
  insight_level?: number
  milestones?: Record<string, string> | null
  dev_milestones?: Record<string, string> | null
  unlocked_abilities?: string[] | null
  total_llm_turns?: number
  total_files_written?: number
  total_scripts_executed?: number
  total_researches_completed?: number
  updated_at?: string
}

export const LIMITE_GESTOS = 12
export const LIMITE_CHARS = 700
export const LIMITE_CHARS_EVOLUCAO = 600
/** Acima disto, a lista vira resumo por nível (o prompt não é um catálogo). */
export const LIMITE_RESUMO = 20

const ICONES = ["", "🌱", "⚡", "🔥", "👑"]
const NOMES_NIVEL = ["", "hesitante", "praticado", "hábito", "assinatura"]

export function iconeMaestria(maestria: number): string {
  const n = Math.min(4, Math.max(1, Math.trunc(Number(maestria) || 1)))
  return ICONES[n]
}

function nivelValido(maestria: number | undefined): number {
  return Math.min(4, Math.max(1, Math.trunc(Number(maestria) || 1)))
}

function usosValidos(usos: number | undefined): number {
  const n = Math.trunc(Number(usos) || 0)
  return n > 0 ? n : 0
}

/**
 * O bloco de system prompt. `""` quando não há nada a dizer (o chamador não
 * injeta nada). Puro: sem fs, sem tempo — testável.
 */
export function formatarEspelho(
  manifesto: ManifestoCorpo | null | undefined,
  opcoes: { limiteGestos?: number; limiteChars?: number } = {},
): string {
  const entradas = Object.entries(manifesto ?? {})
    .filter(([nome, info]) => nome && info && typeof info === "object")
    .map(([nome, info]) => ({
      nome,
      maestria: nivelValido(info.maestria),
      usos: usosValidos(info.usos),
    }))
  if (entradas.length === 0) return ""

  const limiteGestos = Math.max(1, opcoes.limiteGestos ?? LIMITE_GESTOS)
  const limiteChars = Math.max(200, opcoes.limiteChars ?? LIMITE_CHARS)

  // Mais fluência primeiro; desempate por uso; por fim o nome (determinístico).
  entradas.sort(
    (a, b) =>
      b.maestria - a.maestria ||
      b.usos - a.usos ||
      (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0),
  )

  const cabeca = "## O TEU CORPO AGORA"
  const legenda =
    "Maestria: 🌱 hesitante · ⚡ praticado · 🔥 hábito · 👑 assinatura. " +
    "O número é fluência, não ordem."
  const escolha =
    "Escolhe pelo gatilho da ficha (`memoria/gestos/`) e pelo teu gosto " +
    "(`corpo_vivo.md`). Sem intenção, nenhuma tag."

  let lista: string
  let omitidos = 0

  if (entradas.length > LIMITE_RESUMO) {
    const porNivel = [0, 0, 0, 0, 0]
    for (const e of entradas) porNivel[e.maestria]++
    lista =
      "Resumo: " +
      [4, 3, 2, 1]
        .filter((n) => porNivel[n] > 0)
        .map((n) => `${porNivel[n]} ${ICONES[n]} ${NOMES_NIVEL[n]}`)
        .join(" · ") +
      ` (${entradas.length} gestos)`
  } else {
    const visiveis = entradas.slice(0, limiteGestos)
    omitidos = entradas.length - visiveis.length
    lista =
      visiveis.map((e) => `${e.nome} ${ICONES[e.maestria]}${e.usos}`).join(" · ") +
      (omitidos > 0 ? ` · +${omitidos}` : "")
  }

  let bloco = [cabeca, lista, legenda, escolha].join("\n")

  // Tecto duro: corta a lista (nunca a legenda) se ainda não couber.
  if (bloco.length > limiteChars) {
    bloco = [cabeca, lista.slice(0, Math.max(40, limiteChars - cabeca.length - legenda.length - escolha.length - 8)) + "…", legenda, escolha].join("\n")
  }
  return bloco
}

function chaveOrdenacaoMarco(valor: string): string {
  const m = valor.match(/\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2})?/)
  const revogado = /^revogado\b/i.test(valor.trim()) ? "0_" : "1_"
  return m ? `${revogado}${m[0]}_${valor}` : `${revogado}${valor}`
}

/**
 * O bloco de evolução da Raven (`01 - Raven/raven_evolucao.json`).
 * Puro: sem fs, sem tempo — testável.
 */
export function formatarEspelhoEvolucao(
  evo: EvolucaoDados | null | undefined,
  opcoes: { limiteChars?: number } = {},
): string {
  if (!evo || typeof evo !== "object" || Array.isArray(evo)) return ""
  if (Object.keys(evo).length === 0) return ""

  const limiteChars = Math.max(120, opcoes.limiteChars ?? LIMITE_CHARS_EVOLUCAO)

  const marcosEntries =
    evo.milestones && typeof evo.milestones === "object" && !Array.isArray(evo.milestones)
      ? Object.entries(evo.milestones).filter(
          ([k, v]) => Boolean(k) && typeof v === "string" && v.trim().length > 0,
        )
      : []

  const numMarcos = marcosEntries.length
  const insightDecl = Math.max(1, Math.trunc(Number(evo.insight_level) || 1))
  const insightDeriv = Math.min(10, 1 + Math.floor(numMarcos / 4))
  const lucidez = Math.min(10, Math.max(insightDecl, insightDeriv))
  const afinidade = Math.min(100, Math.max(0, Math.trunc(Number(evo.affinity_points) || 0)))

  const cabeca = "## A TUA EVOLUÇÃO AGORA"
  const linha1 = `Lucidez: Nível ${lucidez} · Afinidade: ${afinidade}/100 · Marcos: ${numMarcos}`

  const habilidades = Array.isArray(evo.unlocked_abilities)
    ? evo.unlocked_abilities
        .filter((h): h is string => typeof h === "string" && h.trim().length > 0)
        .map((h) => h.trim())
    : []
  const linha2 = habilidades.length > 0 ? `Habilidades ativas: ${habilidades.join(" · ")}` : ""

  const turnos = Math.max(0, Math.trunc(Number(evo.total_llm_turns) || 0))
  const ficheiros = Math.max(0, Math.trunc(Number(evo.total_files_written) || 0))
  const scripts = Math.max(0, Math.trunc(Number(evo.total_scripts_executed) || 0))
  const pesquisas = Math.max(0, Math.trunc(Number(evo.total_researches_completed) || 0))
  const linha3 = `Mérito: ${turnos} turnos · ${ficheiros} ficheiros · ${scripts} scripts · ${pesquisas} pesquisas`

  let linha4 = ""
  if (marcosEntries.length > 0) {
    const ordenados = [...marcosEntries].sort((a, b) => {
      const ca = chaveOrdenacaoMarco(a[1])
      const cb = chaveOrdenacaoMarco(b[1])
      if (cb !== ca) return cb > ca ? 1 : -1
      return b[0] > a[0] ? 1 : b[0] < a[0] ? -1 : 0
    })
    const ultimoRaw = ordenados[0][1].trim().replace(/\s+/g, " ")
    const ultimoTrunc = ultimoRaw.length > 160 ? ultimoRaw.slice(0, 159) + "…" : ultimoRaw
    linha4 = `Último marco: ${ultimoTrunc}`
  }

  const linhas = [cabeca, linha1, linha2, linha3, linha4].filter(Boolean)
  let bloco = linhas.join("\n")

  if (bloco.length > limiteChars) {
    bloco = bloco.slice(0, limiteChars - 1) + "…"
  }
  return bloco
}

// ── Leitura com cache por mtime (nunca um read por turno) ──────────────────
// O cache é PRESO ao caminho: o opencode pode abrir vários projectos no mesmo
// processo, e servir o corpo de outro workspace seria um vazamento silencioso.
let cache: { caminho: string; mtimeMs: number; manifesto: ManifestoCorpo } | null = null
let cacheEvo: { caminho: string; mtimeMs: number; evolucao: EvolucaoDados } | null = null

export function lerManifesto(caminho: string): ManifestoCorpo | null {
  try {
    const st = statSync(caminho)
    if (cache && cache.caminho === caminho && cache.mtimeMs === st.mtimeMs) {
      return cache.manifesto
    }
    const manifesto = JSON.parse(readFileSync(caminho, "utf8")) as ManifestoCorpo
    if (!manifesto || typeof manifesto !== "object") return cache?.caminho === caminho ? cache.manifesto : null
    cache = { caminho, mtimeMs: st.mtimeMs, manifesto }
    return manifesto
  } catch {
    // O hub escreve com lock atómico, mas um read a meio de uma escrita alheia
    // pode apanhar JSON truncado. ==Um número de um turno atrás é melhor do que
    // um corpo invisível.== E de outro caminho, nunca: o cache é por ficheiro.
    return cache?.caminho === caminho ? cache.manifesto : null
  }
}

export function lerEvolucao(caminho: string): EvolucaoDados | null {
  try {
    const st = statSync(caminho)
    if (cacheEvo && cacheEvo.caminho === caminho && cacheEvo.mtimeMs === st.mtimeMs) {
      return cacheEvo.evolucao
    }
    const evolucao = JSON.parse(readFileSync(caminho, "utf8")) as EvolucaoDados
    if (!evolucao || typeof evolucao !== "object" || Array.isArray(evolucao)) {
      return cacheEvo?.caminho === caminho ? cacheEvo.evolucao : null
    }
    cacheEvo = { caminho, mtimeMs: st.mtimeMs, evolucao }
    return evolucao
  } catch {
    return cacheEvo?.caminho === caminho ? cacheEvo.evolucao : null
  }
}

/** Esquece o cache (testes e recarregamento duro). */
export function esquecerCache(): void {
  cache = null
  cacheEvo = null
}

/** O caminho do manifesto dentro da casa soberana. */
export function caminhoManifesto(directory: string): string {
  return join(directory, "04 - Estacao", "consola", "public", "assets", "anims", "catalogo.json")
}

/** O caminho da evolução dentro da casa soberana. */
export function caminhoEvolucao(directory: string): string {
  return join(directory, "01 - Raven", "raven_evolucao.json")
}

export type IniciativaVontade = {
  id?: string
  eixo?: string
  tipo?: string
  titulo?: string
  alvo?: string
  estado?: string
  escopo_sandbox?: string
}

export type VontadeDados = {
  iniciativas?: IniciativaVontade[]
}

export const LIMITE_CHARS_VONTADE = 520

export function formatarEspelhoVontade(
  vontade: VontadeDados | null | undefined,
  opcoes: { limiteChars?: number } = {},
): string {
  const limiteChars = Math.max(160, opcoes.limiteChars ?? LIMITE_CHARS_VONTADE)
  const cabeca = "## A TUA VONTADE E AUTONOMIA (SANDBOX)"
  const mandato =
    "Eixos reais: Memória · Corpo · Julgamento · Autonomia · Voz · Instrumentos. " +
    "Tens mandato de Auto-Crítica e Sandbox (`anims/`, `cara/`, `paineis/`, `paginas/`) " +
    "se 100% dos testes passarem; núcleo (`servidor.py`, `loja.ts`, `memoria/`) pede aprovação."

  const vivas = Array.isArray(vontade?.iniciativas)
    ? vontade!.iniciativas.filter(
        (i) => i && typeof i === "object" && i.titulo && (i.estado === "viva" || i.estado === "em_sandbox"),
      )
    : []

  const linhaIniciativas =
    vivas.length > 0
      ? "Iniciativas vivas: " +
        vivas
          .slice(0, 3)
          .map((i) => `[${i.eixo || "autonomia"}] ${String(i.titulo).trim()}`)
          .join(" · ")
      : "Iniciativas: podes declarar novas auto-críticas ou desejos em POST /api/evolucao/vontade."

  let bloco = [cabeca, mandato, linhaIniciativas].join("\n")
  if (bloco.length > limiteChars) {
    bloco = bloco.slice(0, limiteChars - 1) + "…"
  }
  return bloco
}

let cacheVontade: { caminho: string; mtimeMs: number; vontade: VontadeDados } | null = null

export function caminhoVontade(directory: string): string {
  return join(directory, "04 - Estacao", "visor", "evolucao_vontade.json")
}

export function lerVontade(caminho: string): VontadeDados | null {
  try {
    const st = statSync(caminho)
    if (cacheVontade && cacheVontade.caminho === caminho && cacheVontade.mtimeMs === st.mtimeMs) {
      return cacheVontade.vontade
    }
    const vontade = JSON.parse(readFileSync(caminho, "utf8")) as VontadeDados
    if (!vontade || typeof vontade !== "object" || Array.isArray(vontade)) {
      return cacheVontade?.caminho === caminho ? cacheVontade.vontade : null
    }
    cacheVontade = { caminho, mtimeMs: st.mtimeMs, vontade }
    return vontade
  } catch {
    return cacheVontade?.caminho === caminho ? cacheVontade.vontade : null
  }
}

/**
 * O hook do opencode (`experimental.chat.system.transform`). Silencioso por
 * contrato: qualquer falha = nenhum bloco injetado, o turno segue.
 */
const MARCADOR = "## O TEU CORPO AGORA"
const MARCADOR_EVOLUCAO = "## A TUA EVOLUÇÃO AGORA"
const MARCADOR_VONTADE = "## A TUA VONTADE E AUTONOMIA (SANDBOX)"

export function criarHookEspelho(directory: string) {
  const caminho = caminhoManifesto(directory)
  const caminhoEvo = caminhoEvolucao(directory)
  const caminhoVon = caminhoVontade(directory)
  return async (_input: unknown, output: { system: string[] }): Promise<void> => {
    try {
      if (!Array.isArray(output?.system)) return
      // SÓ na Raven: um subagente de código não tem corpo. O system do agente
      // Raven carrega a persona; sem ela, o espelho seria ruído em fábricas alheias.
      const systemAtual = output.system.filter((p) => typeof p === "string").join("\n")
      if (!systemAtual.includes("Raven")) return
      // O mesmo turno pode ser transformado mais de uma vez (repescagem,
      // retry): o bloco entra UMA vez — um espelho duplicado é ruído pago duas vezes.
      if (!systemAtual.includes(MARCADOR)) {
        const bloco = formatarEspelho(lerManifesto(caminho))
        if (bloco) output.system.push(bloco)
      }
      if (!systemAtual.includes(MARCADOR_EVOLUCAO)) {
        const blocoEvo = formatarEspelhoEvolucao(lerEvolucao(caminhoEvo))
        if (blocoEvo) output.system.push(blocoEvo)
      }
      if (!systemAtual.includes(MARCADOR_VONTADE)) {
        const blocoVon = formatarEspelhoVontade(lerVontade(caminhoVon))
        if (blocoVon) output.system.push(blocoVon)
      }
    } catch {
      /* o corpo não derruba a fala */
    }
  }
}
