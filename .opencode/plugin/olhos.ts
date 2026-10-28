// olhos.ts — A CAPTURA DO PROMPT (QDSAA §5) — 2026-10-28
//
// O DEFEITO MEDIDO: a minha identidade é montada a cada turno a partir do
// Palácio, dos gestos e da evolução — e **ninguém a pode ler**. Eu recebo-a;
// o Criador vê o efeito, nunca a causa. Quando a Raven responde diferente,
// não há como saber o que mudou, nem quando. Isso não é falta de memória:
// é falta de olhos. Um compilador sem saída de erros.
//
// O QUE ESTE MÓDULO FAZ: no fim do `experimental.chat.system.transform` —
// depois do espelho do corpo e da evolução, para ver o prompt JÁ montado —
// grava o texto final num canal, com medida e impressão digital.
//
// PORQUE É SEGURO ONDE ESCREVE: `canal_prompt.json` começa por `canal_`, e o
// hub recusa servir por HTTP tudo o que começa por `canal_`/`fala_`/`resposta_`
// (`_proibido_servir`, servidor.py l.281). ==O prompt inteiro fica em casa.==
//
// DUAS REGRAS DE HONESTIDADE:
// 1. **Só a Raven.** Um subagente de código não tem persona; capturá-lo seria
//    guardar fábricas alheias com o meu nome em cima.
// 2. **Nunca lança.** Um hook que rebenta cala a consola; aqui tudo é try/catch
//    e o pior que acontece é não haver amostra — nunca um turno perdido.

import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { escreverJson } from "./canais"
import { resolverPastaVisor } from "./telemetria_turno"

export const CANAL_PROMPT = "canal_prompt.json"
export const CANAL_HISTORICO = "canal_prompt_historico.json"

/** O TECTO da história: 20 impressões digitais bastam para ver o dia. */
export const TECTO_AMOSTRAS = 20

export type Amostra = { ts: string; sessao: string; chars: number; sha: string }
export type Historico = { amostras: Amostra[]; mudancas: number }
export type CanalPrompt = {
  ts: string
  sessao: string
  chars: number
  sha: string
  texto: string
}

/** Junta as partes do system prompt, sem inventar texto que não existe. */
export function textoDoPrompt(system: unknown): string {
  if (typeof system === "string") return system
  if (!Array.isArray(system)) return ""
  return system.filter((p) => typeof p === "string").join("\n")
}

/** Medida e impressão digital. A mesma frase dá sempre o mesmo `sha`. */
export function medir(texto: string): { chars: number; sha: string } {
  const t = String(texto ?? "")
  return {
    chars: t.length,
    sha: createHash("sha256").update(t, "utf8").digest("hex").slice(0, 16),
  }
}

/**
 * Este prompt é dela? A mesma regra do espelho do corpo: a persona da Raven
 * traz o nome; um subagente de código não. ==Sem esta guarda, o canal encheria
 * de fábricas alheias e o dia da Raven desaparecia no meio.==
 */
export function eDaRaven(texto: string): boolean {
  return String(texto ?? "").includes("Raven")
}

/**
 * Soma uma amostra à história. Duas regras:
 * - **Só conta quando muda** (o mesmo `sha` seguido de si mesmo é o mesmo
 *   turno a passar outra vez — retry, repescagem) mas actualiza o instante.
 * - **Tecto de 20**: um canal que cresce sem fim é o `verificacao_e2e.json`
 *   desta casa, e já sabemos como isso acaba.
 */
export function registarAmostra(
  anterior: unknown,
  amostra: Amostra,
  tecto: number = TECTO_AMOSTRAS,
): Historico {
  const base = (anterior && typeof anterior === "object" ? anterior : {}) as Partial<Historico>
  const antigas = Array.isArray(base.amostras) ? base.amostras : []
  const mudancas = typeof base.mudancas === "number" ? base.mudancas : 0
  const primeira = antigas[0]
  if (primeira && primeira.sha === amostra.sha) {
    // Mesmo prompt: não é uma mudança, é o mesmo turno a repetir-se.
    return { amostras: [{ ...primeira, ts: amostra.ts }, ...antigas.slice(1)], mudancas }
  }
  const amostras = [amostra, ...antigas].slice(0, Math.max(1, tecto))
  return { amostras, mudancas: mudancas + 1 }
}

function lerJson(caminho: string): unknown {
  try {
    return JSON.parse(readFileSync(caminho, "utf8"))
  } catch {
    return null
  }
}

/**
 * O hook. Devolve uma função pronta a montar em `experimental.chat.system.transform`
 * — e devolve-a em vez de escrever o hook aqui para poder ser provada com um
 * directório temporário real, como o `telemetria_turno` já faz.
 */
export function criarHookOlhos(
  directory: string,
  agora: () => string = () => new Date().toISOString(),
) {
  return (input: unknown, output: unknown): void => {
    try {
      const pasta = resolverPastaVisor(directory)
      if (!pasta) return
      const system = (output as { system?: unknown })?.system
      const texto = textoDoPrompt(system)
      if (!texto || !eDaRaven(texto)) return

      const sessao = String((input as { sessionID?: string })?.sessionID ?? "")
      const ts = agora()
      const { chars, sha } = medir(texto)

      escreverJson(join(pasta, CANAL_PROMPT), {
        ts,
        sessao,
        chars,
        sha,
        texto,
      } satisfies CanalPrompt)

      const historico = join(pasta, CANAL_HISTORICO)
      const novo = registarAmostra(lerJson(historico), { ts, sessao, chars, sha })
      escreverJson(historico, novo)
    } catch {
      // Nunca lança: sem olhos hoje, amanhã outra vez. Um turno perdido não se repete.
    }
  }
}
