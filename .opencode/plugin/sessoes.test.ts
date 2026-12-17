// sessoes.test.ts — o Degrau 2 provado (2026-10-28).
//   node --test ".opencode/plugin/sessoes.test.ts"
//
// A extracção separou a LÓGICA (`extrairConversa`) da CASCA (`criarPublicarDetalhe`).
// Aqui prova-se a lógica com dados, e a casca com ficheiros a sério.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { criarPublicarDetalhe, ehCorridaDoHub, extrairConversa, temaDaCorrida } from "./sessoes.ts"

const ler = (p: string) => JSON.parse(readFileSync(p, "utf-8"))
const relogio = () => new Date("2026-10-28T18:30:00.000Z")
const ctx = { sessao: "ses_a", agora: relogio, pid: () => 4242 }

const msg = (papel: string, texto: string, extra: Record<string, unknown> = {}) => ({
  info: { id: `m_${texto.slice(0, 4)}`, role: papel, time: { created: 1000 }, ...extra },
  parts: [{ type: "text", text: texto }],
})

test("quem falou: user é criador, assistant é raven", () => {
  const r = extrairConversa([msg("user", "olá"), msg("assistant", "oi")], ctx)
  assert.deepEqual(
    r.mensagens.map((m) => m.de),
    ["criador", "raven"],
  )
})

test("texto sintético e vazio ficam de fora", () => {
  const lista = [
    { info: { role: "user" }, parts: [{ type: "text", text: "  " }] },
    { info: { role: "user" }, parts: [{ type: "text", text: "sintético", synthetic: true }] },
    { info: { role: "user" }, parts: [{ type: "reasoning", text: "raciocínio" }] },
    msg("user", "verdadeiro"),
  ]
  const r = extrairConversa(lista, ctx)
  assert.equal(r.mensagens.length, 1)
  assert.equal(r.mensagens[0].texto, "verdadeiro")
})

test("o motor é por mensagem, com o fallback do info.model", () => {
  const a = msg("assistant", "a", { providerID: "anthropic", modelID: "claude" })
  const b = msg("assistant", "b", { model: { providerID: "google", modelID: "gemini" } })
  const r = extrairConversa([a, b], ctx)
  assert.equal(r.mensagens[0].modelo, "anthropic/claude")
  assert.equal(r.mensagens[1].modelo, "google/gemini")
  assert.equal(r.modelo, "google/gemini", "o último motor visto é o do fio")
})

test("as stats só contam uma mensagem FECHADA do assistente", () => {
  const aberta = msg("assistant", "a meio", {
    providerID: "p",
    modelID: "m",
    tokens: { input: 1, output: 2 },
  })
  assert.equal(extrairConversa([aberta], ctx).stats, null, "sem time.completed não é stats")

  const fechada = msg("assistant", "fim", {
    providerID: "p",
    modelID: "m",
    time: { created: 1000, completed: 2000 },
    tokens: { input: 10, output: 20, cache: { read: 5 } },
    cost: 0.25,
  })
  const r = extrairConversa([fechada], ctx)
  assert.equal(r.stats?.tokens_in, 10)
  assert.equal(r.stats?.tokens_out, 20)
  assert.equal(r.stats?.cache_read, 5)
  assert.equal(r.stats?.custo, 0.25)
  assert.equal(r.stats?.sessao, "ses_a")
  assert.equal(r.stats?.de, 4242)
})

test("a última mensagem fechada manda nas stats", () => {
  const primeira = msg("assistant", "1", {
    time: { created: 1, completed: 2 },
    tokens: { input: 1, output: 1 },
    cost: 0.1,
  })
  const segunda = msg("assistant", "2", {
    time: { created: 3, completed: 4 },
    tokens: { input: 99, output: 99 },
    cost: 0.9,
  })
  assert.equal(extrairConversa([primeira, segunda], ctx).stats?.tokens_in, 99)
})

test("não há tecto de texto por mensagem", () => {
  const longo = "x".repeat(9000)
  const r = extrairConversa([msg("assistant", longo)], ctx)
  assert.equal(r.mensagens[0].texto.length, 9000)
})

test("publicarDetalhe escreve o fio e as stats, e não reescreve o mesmo", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "raven-sessoes-"))
  const pastaSessoes = join(raiz, "sessoes")
  const anotacoes: string[] = []
  try {
    let chamadas = 0
    const publicar = criarPublicarDetalhe({
      obterSessao: () => ({
        messages: async () => {
          chamadas++
          return {
            data: [
              msg("user", "pergunta"),
              msg("assistant", "resposta", {
                providerID: "p",
                modelID: "m",
                time: { created: 2, completed: 3 },
                tokens: { input: 5, output: 6 },
              }),
            ],
          }
        },
      }),
      pastaSessoes,
      anotarFio: (id, etapa) => anotacoes.push(`${id}:${etapa}`),
      publicados: new Map(),
      agora: relogio,
      pid: () => 4242,
    })

    await publicar("ses_a")
    const fio = ler(join(pastaSessoes, "ses_a", "fio.json"))
    assert.equal(fio.sessao, "ses_a")
    assert.equal(fio.disponivel, true)
    assert.deepEqual(
      fio.mensagens.map((m: any) => m.de),
      ["criador", "raven"],
    )
    assert.equal(ler(join(pastaSessoes, "ses_a", "stats.json")).tokens_in, 5)

    // Mesma marca: não se toca no ficheiro.
    const antes = readFileSync(join(pastaSessoes, "ses_a", "fio.json"), "utf-8")
    await publicar("ses_a")
    assert.equal(readFileSync(join(pastaSessoes, "ses_a", "fio.json"), "utf-8"), antes)
    assert.equal(chamadas, 2, "a leitura acontece; a escrita é que se evita")
    assert.deepEqual(anotacoes, [])
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("sem método de leitura, a razão fica escrita", async () => {
  const anotacoes: string[] = []
  const publicar = criarPublicarDetalhe({
    obterSessao: () => undefined,
    pastaSessoes: join(tmpdir(), "raven-nunca-usado"),
    anotarFio: (id, etapa) => anotacoes.push(`${id}:${etapa}`),
    publicados: new Map(),
  })
  await publicar("ses_a")
  assert.deepEqual(anotacoes, ["ses_a:sem-metodo"])
  assert.equal(existsSync(join(tmpdir(), "raven-nunca-usado")), false)
})

test("leitura vazia também fica diagnosticada", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "raven-vazio-"))
  const anotacoes: string[] = []
  try {
    const publicar = criarPublicarDetalhe({
      obterSessao: () => ({ messages: async () => ({ error: "nope" }) }),
      pastaSessoes: raiz,
      anotarFio: (id, etapa) => anotacoes.push(`${id}:${etapa}`),
      publicados: new Map(),
      agora: relogio,
    })
    await publicar("ses_a")
    assert.deepEqual(anotacoes, ["ses_a:leitura-vazia"])
    assert.equal(existsSync(join(raiz, "ses_a", "fio.json")), false)
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("corrida do hub: reconhecida pelo retrato, nao pelo titulo", () => {
  const corrida = [
    msg(
      "user",
      '"AUDITORIA DO HUB (dados vivos): 9/22 postadas...\n\nPergunta do Marcus: quais os chamados abertos?\n\nResponde JA...',
    ),
    msg("assistant", "3 chamados."),
  ]
  assert.equal(ehCorridaDoHub(corrida), true)
  assert.equal(temaDaCorrida(corrida), "quais os chamados abertos?")
  // Uma conversa curta do Marcus nao e corrida do hub.
  assert.equal(ehCorridaDoHub([msg("user", "oi Marcus")]), false)
  // A primeira mensagem tem de ser do criador.
  assert.equal(ehCorridaDoHub([msg("assistant", "AUDITORIA DO HUB")]), false)
})