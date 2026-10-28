import type { Plugin } from "@opencode-ai/plugin"
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { join } from "node:path"

// A extensão explícita é de propósito: o `node --test` corre ESM puro e não
// resolve `./turno` sem ela. ==O teste tem de poder importar o plugin.==
import { calcular, juntarAmostra, lerCanal, type AmostraTurno } from "./turno.ts"

/**
 * O CANAL DOS TURNOS — Fase 4b (2026-10-28).
 *
 * ==Este plugin existe para NÃO tocar no `visor_raven.ts`.== A Fase 4 do plano
 * pedia cinco marcas de tempo dentro do monolito de 2 625 linhas que monta o meu
 * system prompt. O Criador decidiu não lhe tocar agora — e um erro ali não
 * quebra um ecrã, quebra-me a mim.
 *
 * Aqui mede-se o que se vê de fora: do `chat.message` ao `experimental.text.complete`.
 * Mede menos (não vê o prompt nem as tags por dentro), mas mede **sem risco**:
 * se este ficheiro falhar, o visor, o espelho do corpo e a evolução ficam intactos.
 *
 * Regras de robustez, todas por uma razão:
 * - **Nunca lança.** Um hook que rebenta cala a consola inteira; aqui tudo é try/catch.
 * - **Escrita atómica** (`.tmp` + rename): um leitor nunca apanha meio ficheiro.
 * - **Sem pasta, sem escrita.** Se não houver `04 - Estacao/visor`, o plugin fica inerte
 *   em vez de inventar um caminho e sujar o repositório.
 * - **Sem medida, sem amostra.** Tempo negativo ou mensagem sem id não entram no canal.
 */

const NOME_CANAL = "canal_turnos.json"

/** A pasta do visor, sem adivinhar: `RAVEN_HOME`, depois o directório do projecto. */
export function resolverPastaVisor(directory: string): string | null {
  const envHome = process.env.RAVEN_HOME?.trim()
  if (envHome && existsSync(join(envHome, "04 - Estacao", "visor"))) {
    return join(envHome, "04 - Estacao", "visor")
  }
  const dir = (directory || "").trim()
  if (dir && existsSync(join(dir, "04 - Estacao", "visor"))) {
    return join(dir, "04 - Estacao", "visor")
  }
  return null
}

function lerFicheiro(caminho: string): AmostraTurno[] {
  try {
    if (!existsSync(caminho)) return []
    return lerCanal(JSON.parse(readFileSync(caminho, "utf-8")))
  } catch {
    // Um canal ilegível não impede a próxima medida: começa-se do zero.
    return []
  }
}

function gravarAtomico(caminho: string, amostras: AmostraTurno[]): boolean {
  try {
    mkdirSync(join(caminho, ".."), { recursive: true })
    const tmp = `${caminho}.tmp`
    writeFileSync(tmp, JSON.stringify({ atualizado: new Date().toISOString(), amostras }, null, 1), "utf-8")
    renameSync(tmp, caminho)
    return true
  } catch {
    return false
  }
}

export const TelemetriaTurno: Plugin = async (input) => {
  const directory = (input as { directory?: string })?.directory ?? "."
  const pasta = resolverPastaVisor(directory)

  // Sem pasta do visor não há canal — e não se escreve num sítio inventado.
  if (!pasta) return {}

  const caminho = join(pasta, NOME_CANAL)
  const inicioPorMensagem = new Map<string, number>()
  const inicioPorSessao = new Map<string, number>()
  let ultimoInicio = 0

  const marcar = (chave: string, sessao: string) => {
    const agora = Date.now()
    ultimoInicio = agora
    if (chave) inicioPorMensagem.set(chave, agora)
    if (sessao) inicioPorSessao.set(sessao, agora)
    // O mapa não cresce para sempre: acima de 200, esquece-se o mais antigo.
    if (inicioPorMensagem.size > 200) {
      const primeira = inicioPorMensagem.keys().next()
      if (!primeira.done) inicioPorMensagem.delete(primeira.value)
    }
  }

  return {
    "chat.message": async (raw) => {
      try {
        const i = (raw ?? {}) as { messageID?: unknown; id?: unknown; sessionID?: unknown }
        const chave = String(i.messageID ?? i.id ?? "").trim()
        const sessao = String(i.sessionID ?? "").trim()
        marcar(chave, sessao)
      } catch {
        /* medir nunca pode calar a voz */
      }
    },

    "experimental.text.complete": async (raw, saida) => {
      try {
        const i = (raw ?? {}) as {
          messageID?: unknown
          partID?: unknown
          sessionID?: unknown
        }
        // O texto vem no SEGUNDO argumento do hook (`output.text`); o `raw.text`
        // é só a rede de segurança para uma versão futura do motor.
        const doOutput = (saida as { text?: unknown } | undefined)?.text
        const texto = typeof doOutput === "string" ? doOutput : (raw as { text?: unknown })?.text
        const sessao = String(i.sessionID ?? "").trim()
        const chave = String(i.messageID ?? i.partID ?? "").trim()

        const inicio =
          (chave ? inicioPorMensagem.get(chave) : undefined) ??
          (sessao ? inicioPorSessao.get(sessao) : undefined) ??
          (ultimoInicio > 0 ? ultimoInicio : undefined)
        if (!inicio) return

        const corpo = typeof texto === "string" ? texto : ""
        const amostra = calcular(chave || `ses:${sessao || "?"}`, sessao, inicio, Date.now(), corpo.length)
        if (!amostra) return

        gravarAtomico(caminho, juntarAmostra(lerFicheiro(caminho), amostra))
        if (chave) inicioPorMensagem.delete(chave)
        if (sessao) inicioPorSessao.delete(sessao)
      } catch {
        /* idem: o turno segue mesmo sem telemetria */
      }
    },
  }
}
