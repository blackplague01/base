// canais.test.ts — o Degrau 1 provado com ficheiros a sério (2026-10-28).
//   node --test ".opencode/plugin/canais.test.ts"
//
// O que se prova aqui:
// 1. `escreverJson` escreve, cria pastas e nunca lança (nem com um caminho impossível).
// 2. O caminho de sessão não escapa da pasta (sanitização).
// 3. Os cinco publicadores mantêm o CONTRATO: mesmos canais, mesmos nomes de campo.
//    ==Mudar um nome aqui é cegar a consola.==
// 4. O global só espelha a sessão VIVA; a fila só aparece quando existe.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { caminhoDaSessao, criarPublicadores, escreverJson } from "./canais.ts"

const ler = (p: string) => JSON.parse(readFileSync(p, "utf-8"))

function bancada() {
  const raiz = mkdtempSync(join(tmpdir(), "raven-canais-"))
  const pastaSessoes = join(raiz, "sessoes")
  const caminhos = {
    canal: join(raiz, "canal_tui.json"),
    falaParcial: join(raiz, "canal_fala_parcial.json"),
    pensamento: join(raiz, "canal_pensamento.json"),
    atividade: join(raiz, "canal_atividade.json"),
    memoria: join(raiz, "canal_memoria.json"),
  }
  const pensamentos = new Map<string, { id: string; texto: string; fim: boolean }>()
  const fila = new Map<string, number>()
  let viva = "ses_a"
  const publicadores = criarPublicadores({
    ...caminhos,
    pastaSessoes: () => pastaSessoes,
    sessaoAtual: () => viva,
    filaDaSessao: (s) => fila.get(s) ?? 0,
    guardarPensamento: (s, v) => pensamentos.set(s, v),
    pid: () => 4242,
    agora: () => new Date("2026-10-28T18:30:00.000Z"),
  })
  return {
    raiz,
    pastaSessoes,
    caminhos,
    pensamentos,
    fila,
    publicadores,
    viva: (s: string) => {
      viva = s
    },
    limpar: () => rmSync(raiz, { recursive: true, force: true }),
  }
}

test("escreverJson escreve, cria pastas e devolve true", () => {
  const raiz = mkdtempSync(join(tmpdir(), "raven-json-"))
  try {
    const alvo = join(raiz, "a", "b", "canal.json")
    assert.equal(escreverJson(alvo, { ok: true }), true)
    assert.deepEqual(ler(alvo), { ok: true })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("escreverJson nunca lança com um caminho impossível", () => {
  assert.equal(escreverJson("", { a: 1 }), false)
})

test("o caminho de sessão não escapa da pasta", () => {
  const p = caminhoDaSessao("C:/vis/sessoes", "../../etc", "atividade")
  assert.ok(!p.includes(".."), `escapou: ${p}`)
  assert.ok(p.endsWith("etc/atividade.json") || p.endsWith("etc\\atividade.json"))
})

test("publicar mantém o contrato do canal da fala", () => {
  const b = bancada()
  try {
    b.publicadores.publicar("  olá mundo  ", "part_1")
    const d = ler(b.caminhos.canal)
    assert.equal(d.texto, "olá mundo")
    assert.equal(d.part_id, "part_1")
    assert.equal(d.de, 4242)
    // `toTimeString` é hora LOCAL (o canal sempre foi assim) — compara-se com a
    // mesma conversão, não com uma string fixa que depende do fuso.
    assert.equal(d.ts, new Date("2026-10-28T18:30:00.000Z").toTimeString().slice(0, 8))
    assert.equal(typeof d.id, "string")
  } finally {
    b.limpar()
  }
})

test("publicar sem texto não escreve nada", () => {
  const b = bancada()
  try {
    b.publicadores.publicar("   ")
    assert.equal(existsSync(b.caminhos.canal), false)
  } finally {
    b.limpar()
  }
})

test("publicarFalaParcial exige um partId", () => {
  const b = bancada()
  try {
    b.publicadores.publicarFalaParcial("texto", "", false)
    assert.equal(existsSync(b.caminhos.falaParcial), false)
    b.publicadores.publicarFalaParcial("texto", "part_2", true)
    const d = ler(b.caminhos.falaParcial)
    assert.equal(d.id, "part_2")
    assert.equal(d.fim, true)
    assert.equal(d.texto, "texto")
  } finally {
    b.limpar()
  }
})

test("o pensamento vai para a sessão e o global só espelha a viva", () => {
  const b = bancada()
  try {
    b.publicadores.publicarPensamento("a pensar", "p1", false, "ses_b")
    assert.ok(existsSync(join(b.pastaSessoes, "ses_b", "pensamento.json")))
    assert.equal(existsSync(b.caminhos.pensamento), false, "não devia espelhar uma sessão não-viva")
    assert.equal(b.pensamentos.get("ses_b")?.texto, "a pensar")

    b.viva("ses_b")
    b.publicadores.publicarPensamento("a pensar", "p1", true, "ses_b")
    assert.equal(ler(b.caminhos.pensamento).fim, true)
  } finally {
    b.limpar()
  }
})

test("a atividade só leva fila quando há fila", () => {
  const b = bancada()
  try {
    b.publicadores.publicarAtividade(true, "ferramenta", "ses_a")
    const semFila = ler(join(b.pastaSessoes, "ses_a", "atividade.json"))
    assert.equal(semFila.ativo, true)
    assert.equal(semFila.o_que, "ferramenta")
    assert.equal("fila" in semFila, false)

    b.fila.set("ses_a", 3)
    b.publicadores.publicarAtividade(true, "ferramenta", "ses_a")
    assert.equal(ler(join(b.pastaSessoes, "ses_a", "atividade.json")).fila, 3)
  } finally {
    b.limpar()
  }
})

test("a memória ignora o que está fora do Palácio e o que não é .md", () => {
  const b = bancada()
  try {
    b.publicadores.publicarMemoria("C:/outro/sitio/nota.md", "change")
    assert.equal(existsSync(b.caminhos.memoria), false)

    b.publicadores.publicarMemoria("C:/Raven/01 - Raven/memoria/raven_diario.md", "add")
    const d = ler(b.caminhos.memoria)
    assert.equal(d.caminho, "memoria/raven_diario.md")
    assert.equal(d.id, "raven_diario")
    assert.equal(d.tipo, "add")
    assert.equal(d.ativo, true)
  } finally {
    b.limpar()
  }
})
