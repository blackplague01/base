// governo.test.ts — o Degrau 3 provado (2026-10-28).
//   node .opencode/testes_plugin/correr.mjs
//
// O que se prova: cada acção chama a rota CERTA com o corpo certo, e o que não
// pode acontecer não acontece. ==A promessa «nada é simulado» deixa de ser um
// comentário e passa a ser uma asserção:== se a rota falhar, o erro sobe.
import { test } from "node:test"
import assert from "node:assert/strict"

import { criarGovernoSessao, criarModeloDaSessao, partesModelo } from "./governo.ts"

type Chamada = { rota: string; pedido: any }

function bancada(extra: Record<string, unknown> = {}) {
  const chamadas: Chamada[] = []
  const registar =
    (rota: string, resposta: unknown = { data: {} }) =>
    async (pedido: any) => {
      chamadas.push({ rota, pedido })
      return typeof resposta === "function" ? (resposta as any)(pedido) : resposta
    }
  const api: any = {
    create: registar("create", { data: { id: "ses_nova", title: "Nova" } }),
    update: registar("update"),
    delete: registar("delete"),
    share: registar("share", { data: { share: { url: "https://x" } } }),
    unshare: registar("unshare"),
    summarize: registar("summarize"),
    revert: registar("revert"),
    unrevert: registar("unrevert"),
    fork: registar("fork", { data: { id: "ses_filha" } }),
    abort: registar("abort"),
    messages: registar("messages", { data: [] }),
    ...extra,
  }
  const atividades: string[] = []
  const recomputadas: string[] = []
  const governar = criarGovernoSessao({
    sessaoApi: () => api,
    modeloDaSessao: async () => "",
    modelosVivos: new Map(),
    sessaoAtual: () => "ses_viva",
    lerModeloAtual: async () => "",
    publicarAtividade: (_a, oQue, ses) => atividades.push(`${oQue}:${ses ?? ""}`),
    recomputarAtividade: (ses) => recomputadas.push(ses ?? ""),
    agora: () => 1_700_000_000_000,
  })
  return { api, chamadas, atividades, recomputadas, governar }
}

test("partesModelo: só há modelo onde há barra", () => {
  assert.deepEqual(partesModelo("anthropic/claude"), { providerID: "anthropic", modelID: "claude" })
  assert.equal(partesModelo("sem-barra"), null)
  assert.equal(partesModelo("/comeca"), null)
  assert.equal(partesModelo("acaba/"), null)
  assert.equal(partesModelo(""), null)
})

test("nova: sem create, recusa em vez de fingir", async () => {
  const b = bancada({ create: undefined })
  const r = await b.governar({ acao: "nova" })
  assert.equal(r.ok, false)
  assert.equal(r.erro, "cliente sem session.create")
})

test("nova: leva pai e titulo, e devolve o id da fonte", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "nova", args: { pai: "pai_1", titulo: "  Conversa  " } })
  assert.equal(r.ok, true)
  assert.deepEqual(r.dados, { id: "ses_nova", titulo: "Nova" })
  assert.deepEqual(b.chamadas[0].pedido.body, { parentID: "pai_1", title: "Conversa" })
})

test("nova: sem id na resposta, recusa", async () => {
  const b = bancada({ create: async () => ({ data: {} }) })
  const r = await b.governar({ acao: "nova" })
  assert.equal(r.ok, false)
  assert.equal(r.erro, "o opencode nao devolveu id")
})

test("sem sessão-alvo, nada é tocado", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "renomear", args: { titulo: "x" } })
  assert.equal(r.erro, "sessao em falta")
  assert.equal(b.chamadas.length, 0, "nenhuma rota antes de haver alvo")
})

test("renomear exige título", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "renomear", sessao: "ses_1", args: {} })
  assert.equal(r.erro, "titulo em falta")
  assert.equal(b.chamadas.length, 0)
})

test("arquivar é esconder (time.archived); desarquivar é zero", async () => {
  const b = bancada()
  const a = await b.governar({ acao: "arquivar", sessao: "ses_1" })
  assert.equal(a.ok, true)
  assert.deepEqual(b.chamadas[0].pedido, { path: { id: "ses_1" }, body: { time: { archived: 1_700_000_000_000 } } })
  await b.governar({ acao: "desarquivar", sessao: "ses_1" })
  assert.deepEqual(b.chamadas[1].pedido.body, { time: { archived: 0 } })
})

test("apagar chama delete com o alvo", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "apagar", sessao: "ses_1" })
  assert.equal(r.ok, true)
  assert.deepEqual(b.chamadas[0], { rota: "delete", pedido: { path: { id: "ses_1" } } })
})

test("partilhar devolve o url; despartilhar não inventa um", async () => {
  const b = bancada()
  const p = await b.governar({ acao: "partilhar", sessao: "ses_1" })
  assert.equal(p.dados.url, "https://x")
  const d = await b.governar({ acao: "despartilhar", sessao: "ses_1" })
  assert.equal(d.dados.url, "")
  assert.equal(b.chamadas[1].rota, "unshare")
})

test("compactar sem modelo conhecido RECUSA (não se adivinha um motor)", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "compactar", sessao: "ses_1" })
  assert.equal(r.ok, false)
  assert.equal(r.erro, "sem modelo conhecido para resumir")
  assert.ok(!b.chamadas.some((c) => c.rota === "summarize"))
})

test("compactar usa o modelo da PRÓPRIA sessão e manda o par partido", async () => {
  const b = bancada()
  const governar = criarGovernoSessao({
    sessaoApi: () => b.api,
    modeloDaSessao: async () => "google/gemini-2",
    modelosVivos: new Map(),
    sessaoAtual: () => "ses_viva",
    lerModeloAtual: async () => "",
    publicarAtividade: () => {},
    recomputarAtividade: () => {},
  })
  const r = await governar({ acao: "compactar", sessao: "ses_1" })
  assert.equal(r.ok, true)
  assert.deepEqual(r.dados, { modelo: "google/gemini-2" })
  assert.deepEqual(b.chamadas.at(-1), {
    rota: "summarize",
    pedido: { path: { id: "ses_1" }, body: { providerID: "google", modelID: "gemini-2" } },
  })
})

test("compactar cai no modelo vivo quando a sessão não diz nada", async () => {
  const b = bancada()
  const governar = criarGovernoSessao({
    sessaoApi: () => b.api,
    modeloDaSessao: async () => "",
    modelosVivos: new Map([["ses_1", "p/m"]]),
    sessaoAtual: () => "ses_viva",
    lerModeloAtual: async () => "",
    publicarAtividade: () => {},
    recomputarAtividade: () => {},
  })
  const r = await governar({ acao: "compactar", sessao: "ses_1" })
  assert.equal(r.dados.modelo, "p/m")
})

test("reverter exige messageID e passa o partID quando existe", async () => {
  const b = bancada()
  const sem = await b.governar({ acao: "reverter", sessao: "ses_1", args: {} })
  assert.equal(sem.erro, "messageID em falta")
  await b.governar({ acao: "reverter", sessao: "ses_1", args: { messageID: "m1", partID: "p1" } })
  assert.deepEqual(b.chamadas.at(-1).pedido.body, { messageID: "m1", partID: "p1" })
})

test("duplicar devolve o id da cópia", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "duplicar", sessao: "ses_1" })
  assert.equal(r.dados.id, "ses_filha")
})

test("interromper diz «a parar» ANTES do abort", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "interromper", sessao: "ses_1" })
  assert.equal(r.ok, true)
  assert.deepEqual(b.atividades, ["a parar:ses_1"])
  assert.equal(b.chamadas.at(-1).rota, "abort")
})

test("se o abort falhar, recomputa a barra e o erro SOBE", async () => {
  const b = bancada({ abort: async () => { throw new Error("servidor ocupado") } })
  const r = await b.governar({ acao: "interromper", sessao: "ses_1" })
  assert.equal(r.ok, false)
  assert.equal(r.erro, "servidor ocupado", "o erro é dito, não escondido")
  assert.deepEqual(b.recomputadas, ["ses_1"])
})

test("acção desconhecida é recusada pelo nome", async () => {
  const b = bancada()
  const r = await b.governar({ acao: "destruir_tudo", sessao: "ses_1" })
  assert.equal(r.ok, false)
  assert.match(r.erro, /desconhecida/)
})

test("o último modelo da sessão sai das mensagens do assistente", async () => {
  const api = {
    messages: async () => ({
      data: [
        { info: { role: "user" } },
        { info: { role: "assistant", providerID: "a", modelID: "1" } },
        { info: { role: "assistant", model: { providerID: "b", modelID: "2" } } },
      ],
    }),
  }
  assert.equal(await criarModeloDaSessao(() => api)("ses_1"), "b/2")
  assert.equal(await criarModeloDaSessao(() => ({}))("ses_1"), "", "sem método, vazio — nunca inventado")
})
