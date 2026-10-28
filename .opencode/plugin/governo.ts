// governo.ts — as acções de governo de uma sessão (Degrau 3, 2026-10-28).
//
// Cada acção mapeia para uma ROTA REAL do opencode: `create` · `update` · `delete`
// · `share`/`unshare` · `summarize` · `revert`/`unrevert` · `fork` · `abort`.
//
// ==Nada é simulado: se a rota falhar, o ERRO sobe — não se finge um governo que
// não aconteceu.== É essa a promessa que aqui se torna testável: em vez de um
// `switch` enterrado dentro de um closure de 2 400 linhas, uma tabela que se lê
// e um teste que a prende.
//
// Duas regras herdadas que parecem detalhe:
// - ==não se adivinha um modelo== — sem `provider/modelo` legível, o `compactar`
//   recusa-se em vez de inventar;
// - ==o clique tem de acontecer já== — o `interromper` diz «a parar» ANTES do
//   abort (que espera pelo passo corrente), senão o botão parece morto.

export type PartesModelo = { providerID: string; modelID: string }

/** Parte `provider/modelo`. Sem barra não há modelo — devolve-se `null`. */
export function partesModelo(ref: string): PartesModelo | null {
  const s = (ref ?? "").trim()
  const c = s.indexOf("/")
  if (c <= 0 || c === s.length - 1) return null
  return { providerID: s.slice(0, c), modelID: s.slice(c + 1) }
}

export type PedidoGoverno = {
  acao?: string
  sessao?: string
  args?: Record<string, unknown>
}

export type RespostaGoverno = {
  ok: boolean
  erro: string
  dados: Record<string, unknown>
}

export type ContextoGoverno = {
  /** A API da sessão (`client.session`), lida na chamada. */
  sessaoApi: () => any
  /** O último modelo usado por uma sessão, lido da FONTE ("" se não houver). */
  modeloDaSessao: (id: string) => Promise<string>
  /** O modelo vivo por sessão (o que a mensagem do assistente disse). */
  modelosVivos: Map<string, string>
  /** A conversa à vista. */
  sessaoAtual: () => string
  /** O modelo do config, como última reserva. */
  lerModeloAtual: () => Promise<string>
  /** Diz na barra que está a parar (antes do abort). */
  publicarAtividade: (ativo: boolean, oQue: string, sessao?: string) => void
  /** Recalcula a barra quando o abort falha. */
  recomputarAtividade: (sessao?: string) => void
  /** O relógio (injectável para provar em teste). */
  agora?: () => number
}

/**
 * O ÚLTIMO modelo de uma sessão, lido da FONTE. É o que o `summarize` exige.
 * Se a leitura falhar, devolve `""` — quem chama decide recusar.
 */
export function criarModeloDaSessao(sessaoApi: () => any) {
  return async function modeloDaSessao(id: string): Promise<string> {
    const s = sessaoApi()
    if (typeof s?.messages !== "function") return ""
    try {
      const r = await s.messages({ path: { id }, query: { limit: 40 } })
      const lista = r?.data ?? r
      if (!Array.isArray(lista)) return ""
      let modelo = ""
      for (const m of lista) {
        const info = m?.info ?? {}
        if (String(info.role ?? "") !== "assistant") continue
        if (info.providerID && info.modelID) modelo = `${info.providerID}/${info.modelID}`
        else if (info.model?.providerID && info.model?.modelID) {
          modelo = `${info.model.providerID}/${info.model.modelID}`
        }
      }
      return modelo
    } catch {
      return ""
    }
  }
}

export function criarGovernoSessao(ctx: ContextoGoverno) {
  const agora = ctx.agora ?? (() => Date.now())
  const seg = (v: unknown) => String(v ?? "").trim()

  return async function governarSessao(pedido: PedidoGoverno): Promise<RespostaGoverno> {
    const s = ctx.sessaoApi()
    const acao = String(pedido?.acao ?? "")
      .trim()
      .toLowerCase()
    const args = pedido?.args ?? {}
    const alvo = String(pedido?.sessao ?? "").trim()
    try {
      if (acao === "nova") {
        if (typeof s?.create !== "function") return { ok: false, erro: "cliente sem session.create", dados: {} }
        const body: Record<string, unknown> = {}
        const pai = seg(args?.pai)
        const titulo = seg(args?.titulo)
        if (pai) body.parentID = pai
        if (titulo) body.title = titulo
        const r = await s.create({ body })
        const d = r?.data ?? r
        const id = String(d?.id ?? "")
        if (!id) return { ok: false, erro: "o opencode nao devolveu id", dados: {} }
        return { ok: true, erro: "", dados: { id, titulo: String(d?.title ?? "") } }
      }
      if (!alvo) return { ok: false, erro: "sessao em falta", dados: {} }

      if (acao === "renomear") {
        const titulo = seg(args?.titulo)
        if (!titulo) return { ok: false, erro: "titulo em falta", dados: {} }
        await s.update({ path: { id: alvo }, body: { title: titulo } })
        return { ok: true, erro: "", dados: { titulo } }
      }

      if (acao === "arquivar" || acao === "desarquivar") {
        // A rota `PATCH /session/{id}` aceita `time.archived` (o cliente v1 não o
        // declara no tipo, mas o corpo passa CRU e a rota é a mesma). ==Arquivar
        // é ESCONDER, não expirar: o histórico fica inteiro.==
        const quando = acao === "arquivar" ? agora() : 0
        await s.update({ path: { id: alvo }, body: { time: { archived: quando } } })
        return { ok: true, erro: "", dados: { arquivada: quando } }
      }

      if (acao === "apagar") {
        await s.delete({ path: { id: alvo } })
        return { ok: true, erro: "", dados: {} }
      }

      if (acao === "partilhar" || acao === "despartilhar") {
        const r =
          acao === "partilhar" ? await s.share({ path: { id: alvo } }) : await s.unshare({ path: { id: alvo } })
        const d = r?.data ?? r
        return { ok: true, erro: "", dados: { url: String(d?.share?.url ?? "") } }
      }

      if (acao === "compactar") {
        // O modelo vem da PRÓPRIA sessão; a viva e o config são a reserva.
        const ref =
          (await ctx.modeloDaSessao(alvo)) ||
          ctx.modelosVivos.get(alvo) ||
          ctx.modelosVivos.get(ctx.sessaoAtual()) ||
          (await ctx.lerModeloAtual())
        const par = partesModelo(ref)
        if (!par) return { ok: false, erro: "sem modelo conhecido para resumir", dados: {} }
        await s.summarize({ path: { id: alvo }, body: par })
        return { ok: true, erro: "", dados: { modelo: ref } }
      }

      if (acao === "reverter") {
        const messageID = seg(args?.messageID)
        if (!messageID) return { ok: false, erro: "messageID em falta", dados: {} }
        const body: Record<string, unknown> = { messageID }
        const partID = seg(args?.partID)
        if (partID) body.partID = partID
        await s.revert({ path: { id: alvo }, body })
        return { ok: true, erro: "", dados: { messageID } }
      }

      if (acao === "restaurar") {
        await s.unrevert({ path: { id: alvo } })
        return { ok: true, erro: "", dados: {} }
      }

      if (acao === "duplicar") {
        const body: Record<string, unknown> = {}
        const messageID = seg(args?.messageID)
        if (messageID) body.messageID = messageID
        const r = await s.fork({ path: { id: alvo }, body })
        const d = r?.data ?? r
        return { ok: true, erro: "", dados: { id: String(d?.id ?? "") } }
      }

      if (acao === "interromper") {
        // ==O CLIQUE TEM DE ACONTECER JÁ:== o abort do opencode espera pelo passo
        // corrente (uma ferramenta longa leva dezenas de segundos). A barra diz
        // «a parar» no instante em que o pedido chega — o veredicto confirma
        // depois. Sem isto, o botão parecia morto enquanto o abort caminhava.
        ctx.publicarAtividade(true, "a parar", alvo)
        try {
          await s.abort({ path: { id: alvo } })
          return { ok: true, erro: "", dados: {} }
        } catch (e) {
          ctx.recomputarAtividade(alvo)
          throw e
        }
      }

      return { ok: false, erro: `acao '${acao}' desconhecida`, dados: {} }
    } catch (e) {
      return { ok: false, erro: String((e as { message?: string })?.message ?? e), dados: {} }
    }
  }
}
