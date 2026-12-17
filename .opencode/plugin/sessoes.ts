// sessoes.ts — a leitura da conversa da FONTE (Degrau 2, 2026-10-28).
//
// `publicarDetalhe` tinha 119 linhas e era o sítio onde a lógica de verdade
// vivia: pegar na lista de mensagens do opencode e transformá-la no fio que a
// consola lê. Aqui parte-se em duas camadas:
//
//   `extrairConversa`  — PURA: lista de mensagens -> { modelo, mensagens, stats }.
//                        Sem disco, sem cliente, sem relógio escondido.
//   `criarPublicarDetalhe` — a casca: pede as mensagens, decide se mudou, escreve.
//
// ==A extracção não mudou uma vírgula do contrato:== mesmas chaves, mesmas
// regras (nada de texto sintético, nada de tecto por mensagem, as stats só da
// última mensagem FECHADA do assistente).
import { existsSync } from "node:fs"
import { join } from "node:path"

import { escreverJson } from "./canais"

export type MensagemFio = {
  id: string
  ts: number
  de: string
  texto: string
  modelo: string
}

export type Conversa = {
  modelo: string
  mensagens: MensagemFio[]
  stats: Record<string, unknown> | null
}

export type ContextoExtracao = {
  /** A sessão a que o fio pertence (já sanitizada). */
  sessao: string
  /** O relógio (injectável para provar em teste). */
  agora?: () => Date
  /** O pid que assina (injectável para provar em teste). */
  pid?: () => number
}

/**
 * A conversa lida da FONTE. Duas regras que parecem detalhe e não são:
 * - ==o motor de CADA mensagem== (`providerID`/`modelID`): uma mensagem de outro
 *   modelo passa a ver-se, em vez de herdar o último visto;
 * - ==as stats só contam uma mensagem FECHADA== (`time.completed` + `tokens`),
 *   senão o custo lido era o de uma resposta a meio.
 */
export function extrairConversa(lista: any[], ctx: ContextoExtracao): Conversa {
  const agora = ctx.agora ?? (() => new Date())
  const pid = ctx.pid ?? (() => process.pid)

  const mensagens: MensagemFio[] = []
  let modelo = ""
  let stats: Record<string, unknown> | null = null

  for (const m of lista) {
    const info = m?.info ?? {}
    const papel = String(info.role ?? "")

    // ==O MOTOR DE CADA MENSAGEM:== o opencode diz-e no `providerID`/`modelID`
    // (só os assistentes o têm). Uma mensagem de outro motor passa a ver-se.
    let modeloMsg = ""
    if (info.providerID && info.modelID) {
      modeloMsg = `${info.providerID}/${info.modelID}`
    } else if (info.model?.providerID && info.model?.modelID) {
      modeloMsg = `${info.model.providerID}/${info.model.modelID}`
    }
    if (modeloMsg) modelo = modeloMsg

    // As stats: a ÚLTIMA mensagem do assistente que FECHOU (tokens finais).
    if (papel === "assistant" && info.time?.completed && info.tokens) {
      stats = {
        id: `${agora().getTime()}`,
        ts: agora().toTimeString().slice(0, 8),
        disponivel: true,
        sessao: ctx.sessao,
        modelo,
        tokens_in: Number(info.tokens?.input ?? 0),
        tokens_out: Number(info.tokens?.output ?? 0),
        cache_read: Number(info.tokens?.cache?.read ?? 0),
        custo: Number(info.cost ?? 0),
        de: pid(),
      }
    }

    const texto = (Array.isArray(m?.parts) ? m.parts : [])
      .filter((p: any) => p?.type === "text" && !p?.synthetic && p?.text)
      .map((p: any) => String(p.text))
      .join("\n")
      .trim()
    if (!texto) continue

    mensagens.push({
      id: String(info.id ?? ""),
      ts: Number(info.time?.created ?? 0),
      de: papel === "user" ? "criador" : "raven",
      // ==SEM TECTO POR MENSAGEM:== o fio é a conversa da FONTE. Um corte aos
      // 4000 caracteres partia respostas longas a meio ("Testes automat").
      // O tecto da pasta é o número de mensagens (60), não o texto.
      texto,
      modelo: modeloMsg,
    })
  }

  return { modelo, mensagens, stats }
}

export type ContextoDetalhe = {
  /** A API da sessão (`client.session`), lida na chamada (pode mudar). */
  obterSessao: () => { messages?: (pedido: unknown) => Promise<any> } | undefined
  /** A pasta das sessões. */
  pastaSessoes: string
  /** O diagnóstico do fio (quando a leitura falha, a razão fica escrita). */
  anotarFio: (id: string, etapa: string, detalhe: unknown) => void
  /** O cache de "já publiquei isto" — vive no visor, é ele que manda. */
  publicados: Map<string, string>
  agora?: () => Date
  pid?: () => number
}

/** O texto visível de uma mensagem do opencode (partes de texto, sem as sintéticas). */
function textoDaMensagem(m: any): string {
  return (Array.isArray(m?.parts) ? m.parts : [])
    .filter((p: any) => p?.type === "text" && !p?.synthetic && p?.text)
    .map((p: any) => String(p.text))
    .join("\n")
    .trim()
}

/**
 * É uma corrida interna do hub (o Goblin lançado em `opencode run`)?
 *
 * O sinal é o retrato que o hub embute como PRIMEIRA mensagem do criador
 * («AUDITORIA DO HUB…»). ==Não se adivinha pelo título nem pela idade:== uma
 * conversa curta do Marcus também nasce «New session - …».
 */
export function ehCorridaDoHub(lista: any[]): boolean {
  const primeira = Array.isArray(lista) ? lista[0] : null
  if (String(primeira?.info?.role ?? "") !== "user") return false
  return textoDaMensagem(primeira)
    .replace(/^["'\s]+/, "")
    .startsWith("AUDITORIA DO HUB")
}

/** O tema curto da corrida, tirado da pergunta que o hub embutiu no retrato. */
export function temaDaCorrida(lista: any[]): string {
  const texto = textoDaMensagem(Array.isArray(lista) ? lista[0] : null)
  const casou = texto.match(/Pergunta do Marcus:\s*(.+)/)
  const tema = (casou?.[1] ?? "").split("\n")[0].trim() || "corrida do hub"
  return tema.length > 60 ? `${tema.slice(0, 57)}...` : tema
}

/**
 * A casca que escreve o fio e as stats de uma conversa.
 *
 * Regras que vêm de trás e se mantêm:
 * - ==DUAS FORMAS, UMA VERDADE:== pede-se com `limit` e, se não vier lista,
 *   sem `query`. Uma geração do SDK pode recusar o limite — e sem isto o fio
 *   ficava vazio para sempre.
 * - ==escreve-se só quando muda== (nada de reescrever o mesmo a cada 15 s).
 */
export function criarPublicarDetalhe(ctx: ContextoDetalhe) {
  const agora = ctx.agora ?? (() => new Date())
  const pid = ctx.pid ?? (() => process.pid)

  return async function publicarDetalhe(id: string): Promise<void> {
    const seguro = String(id ?? "").replace(/[^A-Za-z0-9_-]/g, "")
    if (!seguro) return
    const s = ctx.obterSessao()
    if (typeof s?.messages !== "function") {
      ctx.anotarFio(seguro, "sem-metodo", Object.keys(s ?? {}).join(","))
      return
    }
    try {
      let lista: any[] | null = null
      let erro: unknown = ""
      for (const pedido of [{ path: { id: seguro }, query: { limit: 60 } }, { path: { id: seguro } }]) {
        try {
          const r = await s.messages(pedido)
          const bruto = r?.data ?? r
          const candidata = Array.isArray(bruto)
            ? bruto
            : Array.isArray(bruto?.messages)
              ? bruto.messages
              : Array.isArray(r?.messages)
                ? r.messages
                : null
          if (candidata) {
            lista = candidata
            break
          }
          erro = r?.error ?? bruto ?? r
        } catch (e) {
          erro = e
        }
      }
      if (!lista) {
        ctx.anotarFio(seguro, "leitura-vazia", erro)
        return
      }

      const { modelo, mensagens, stats } = extrairConversa(lista, { sessao: seguro, agora, pid })

      const fio = {
        id: `${agora().getTime()}`,
        ts: agora().toTimeString().slice(0, 8),
        disponivel: true,
        sessao: seguro,
        modelo,
        mensagens,
        de: pid(),
      }
      const caminhoFio = join(ctx.pastaSessoes, seguro, "fio.json")
      const marca = `${modelo}|${JSON.stringify(mensagens)}`
      if (ctx.publicados.get(seguro) === marca && existsSync(caminhoFio)) return
      ctx.publicados.set(seguro, marca)
      escreverJson(caminhoFio, fio)
      if (stats) escreverJson(join(ctx.pastaSessoes, seguro, "stats.json"), stats)
    } catch {
      /* o fio nunca derruba a sessão */
    }
  }
}
