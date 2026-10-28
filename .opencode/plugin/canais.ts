// canais.ts — a escrita dos canais, fora do monolito (Degrau 1, 2026-10-28).
//
// O `visor_raven.ts` tinha 2 625 linhas numa única função exportada, com 48
// funções dentro. Estas seis (o escritor e os cinco publicadores) somavam 129
// linhas — pouco em tamanho, mas ==muito em importância: são a boca da Raven.==
// Aqui ficam testáveis, sem tocar no resto do visor.
//
// O desenho: uma **fábrica** recebe os caminhos e os acessores de estado. Não se
// importa estado do visor (isso seria acoplar de novo); passa-se por parâmetro,
// e o que pode estar em TDZ vai como função (`() => valor`), avaliada só na
// chamada. ==Quem chama continua a mandar; este módulo só escreve.==
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

/** O prefixo do Palácio: só o que está dentro dele acende o canal da memória. */
export const MEMORIA_PREFIXO = "01 - Raven/"

/**
 * Escreve um JSON de forma atómica (`.tmp` + `rename`).
 *
 * No Windows, trocar o nome falha se um leitor tiver o ficheiro aberto nesse
 * instante. ==Nunca se perde a actualização por causa disso:== cai-se na escrita
 * directa (o leitor pode apanhar o instante, mas o canal fica certo) e o
 * temporário não fica para trás. Um canal nunca derruba a sessão.
 */
export function escreverJson(caminho: string, obj: unknown): boolean {
  try {
    mkdirSync(dirname(caminho), { recursive: true })
    const texto = JSON.stringify(obj)
    const temporario = `${caminho}.${process.pid}.tmp`
    writeFileSync(temporario, texto, "utf8")
    try {
      renameSync(temporario, caminho)
      return true
    } catch {
      rmSync(temporario, { force: true })
    }
    writeFileSync(caminho, texto, "utf8")
    return true
  } catch {
    return false
  }
}

/** O caminho de um canal de sessão: `sessoes/<ses>/<canal>.json`, sem escapar a pasta. */
export function caminhoDaSessao(pastaSessoes: string, ses: string, canal: string): string {
  const seguro = String(ses ?? "").replace(/[^A-Za-z0-9_-]/g, "")
  return join(pastaSessoes, seguro, `${canal}.json`)
}

export type ContextoCanais = {
  /** Canais globais (o espelho da conversa viva). */
  canal: string
  falaParcial: string
  pensamento: string
  atividade: string
  memoria: string
  /** A pasta das sessões (pode estar em TDZ no visor: por isso é função). */
  pastaSessoes: () => string
  /** Qual conversa está à vista. */
  sessaoAtual: () => string
  /** Quantas falas do Criador esperam nesta sessão. */
  filaDaSessao: (ses: string) => number
  /** Guarda o último pensamento de uma sessão (o visor reespelha-o depois). */
  guardarPensamento: (ses: string, valor: { id: string; texto: string; fim: boolean }) => void
  /** O pid que assina o canal (por omissão, o do processo). */
  pid?: () => number
  /** O relógio (por omissão, o real — injectável para provar em teste). */
  agora?: () => Date
}

export type Publicadores = {
  publicar: (texto: string, partId?: string) => void
  publicarFalaParcial: (texto: string, partId: string, fim: boolean) => void
  publicarPensamento: (texto: string, id: string, fim: boolean, sessao?: string) => void
  publicarAtividade: (ativo: boolean, oQue: string, sessao?: string) => void
  publicarMemoria: (arquivo: string, tipo: string) => void
}

/**
 * Os cinco publicadores, com o mesmo contrato de antes — mesmos nomes de campo,
 * mesmas chaves, mesmos canais. ==Mudar um nome de campo aqui é cegar a consola.==
 */
export function criarPublicadores(ctx: ContextoCanais): Publicadores {
  const pid = () => (ctx.pid ? ctx.pid() : process.pid)
  const agora = () => (ctx.agora ? ctx.agora() : new Date())
  const hora = () => agora().toTimeString().slice(0, 8)
  const ses = (sessao?: string) => String(sessao ?? ctx.sessaoAtual() ?? "")

  return {
    publicar(texto, partId) {
      const limpo = (texto ?? "").trim()
      if (!limpo) return
      const agora_ = agora()
      const payload: Record<string, unknown> = {
        id: `${agora_.getTime()}`,
        ts: agora_.toTimeString().slice(0, 8),
        texto: limpo,
        // Quem falou: a consola mostra de qual execução veio (multi-consola).
        de: pid(),
      }
      // A fala final carrega o id do texto parcial — a consola fecha a mesma
      // sessão de voz em vez de a repetir.
      if (partId) payload.part_id = partId
      escreverJson(ctx.canal, payload)
    },

    publicarFalaParcial(texto, partId, fim) {
      if (!partId) return
      const limpo = (texto ?? "").trim()
      if (!limpo) return
      escreverJson(ctx.falaParcial, {
        id: partId,
        ts: hora(),
        texto: limpo,
        fim,
        de: pid(),
      })
    },

    publicarPensamento(texto, id, fim, sessao) {
      const limpo = (texto ?? "").trim()
      if (!limpo) return
      const s = ses(sessao)
      if (s) ctx.guardarPensamento(s, { id, texto: limpo, fim })
      const payload = {
        id,
        ts: hora(),
        texto: limpo,
        fim,
        sessao: s,
        de: pid(),
      }
      // O canal é da SESSÃO; o global só espelha a viva.
      if (s) escreverJson(caminhoDaSessao(ctx.pastaSessoes(), s, "pensamento"), payload)
      if (s && s === ctx.sessaoAtual()) escreverJson(ctx.pensamento, payload)
    },

    publicarAtividade(ativo, oQue, sessao) {
      const s = ses(sessao)
      const fila = ctx.filaDaSessao(s) ?? 0
      const payload = {
        ativo,
        o_que: oQue || "",
        ...(fila > 0 ? { fila } : {}),
        ts: hora(),
        sessao: s,
        de: pid(),
      }
      if (s) escreverJson(caminhoDaSessao(ctx.pastaSessoes(), s, "atividade"), payload)
      if (s && s === ctx.sessaoAtual()) escreverJson(ctx.atividade, payload)
    },

    publicarMemoria(arquivo, tipo) {
      const rel = String(arquivo).replace(/\\/g, "/")
      const i = rel.indexOf(MEMORIA_PREFIXO)
      if (i < 0) return
      const dentro = rel.slice(i + MEMORIA_PREFIXO.length)
      if (!dentro.endsWith(".md")) return
      const partes = dentro.split("/")
      escreverJson(ctx.memoria, {
        ativo: true,
        caminho: dentro,
        id: String(partes[partes.length - 1]).replace(/\.md$/, ""),
        tipo,
        ts: agora().toISOString(),
        de: pid(),
      })
    },
  }
}
