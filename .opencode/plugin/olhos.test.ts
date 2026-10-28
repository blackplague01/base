// olhos.test.ts — a captura do prompt provada (2026-10-28).
//   node .opencode/testes_plugin/correr.mjs
//
// O que se prova: que o texto sai do `system` tal como o modelo o recebe, que
// dois turnos iguais NÃO contam como mudança, que um prompt de subagente (sem
// a persona) não suja o canal, e que nada disto pode derrubar um turno.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import {
  CANAL_HISTORICO,
  CANAL_PROMPT,
  criarHookOlhos,
  eDaRaven,
  medir,
  registarAmostra,
  textoDoPrompt,
} from "./olhos.ts"

function bancada() {
  const raiz = mkdtempSync(join(tmpdir(), "olhos-"))
  mkdirSync(join(raiz, "04 - Estacao", "visor"), { recursive: true })
  return raiz
}

function ler(caminho: string) {
  return JSON.parse(readFileSync(caminho, "utf8"))
}

// O `resolverPastaVisor` prefere `RAVEN_HOME`: se ele estiver no ambiente, o
// teste escreveria no canal REAL da casa. ==Isola-se antes de tocar em disco.==
function semRavenHome(fn: () => void) {
  const guardado = process.env.RAVEN_HOME
  delete process.env.RAVEN_HOME
  try {
    fn()
  } finally {
    if (guardado !== undefined) process.env.RAVEN_HOME = guardado
  }
}

test("o texto do prompt sai inteiro, sem inventar partes", () => {
  assert.equal(textoDoPrompt(["a", "b"]), "a\nb")
  assert.equal(textoDoPrompt("sozinho"), "sozinho")
  assert.equal(textoDoPrompt([1, null, "bom"]), "bom")
  assert.equal(textoDoPrompt(undefined), "")
  assert.equal(textoDoPrompt({ system: "x" }), "")
})

test("a impressão digital é estável e distingue", () => {
  const a = medir("Raven, guardiã")
  const b = medir("Raven, guardiã")
  const c = medir("Raven, guardiã.")
  assert.equal(a.sha, b.sha)
  assert.notEqual(a.sha, c.sha)
  assert.equal(a.chars, 14)
  assert.equal(a.sha.length, 16)
})

test("só a persona da Raven é capturada", () => {
  assert.equal(eDaRaven("Eu sou a Raven"), true)
  assert.equal(eDaRaven("subagente de código"), false)
  assert.equal(eDaRaven(""), false)
})

test("história: o mesmo prompt repetido não é mudança", () => {
  const a = registarAmostra(null, { ts: "t1", sessao: "s", chars: 10, sha: "abc" })
  assert.equal(a.mudancas, 1)
  const b = registarAmostra(a, { ts: "t2", sessao: "s", chars: 10, sha: "abc" })
  assert.equal(b.mudancas, 1, "o mesmo sha não conta como mudança")
  assert.equal(b.amostras.length, 1)
  assert.equal(b.amostras[0].ts, "t2", "mas o instante é o mais recente")
  const c = registarAmostra(b, { ts: "t3", sessao: "s", chars: 12, sha: "def" })
  assert.equal(c.mudancas, 2)
  assert.equal(c.amostras.length, 2)
})

test("história: tecto de 20, e um canal torto não a derruba", () => {
  let h = registarAmostra("lixo", { ts: "t0", sessao: "s", chars: 1, sha: "s0" })
  for (let i = 1; i < 40; i++) h = registarAmostra(h, { ts: `t${i}`, sessao: "s", chars: i, sha: `s${i}` })
  assert.equal(h.amostras.length, 20)
  assert.equal(h.amostras[0].sha, "s39")
  assert.equal(h.mudancas, 40)
})

test("o hook grava o prompt montado, com medida", () => {
  semRavenHome(() => {
    const raiz = bancada()
    try {
      const hook = criarHookOlhos(raiz, () => "2026-10-28T19:00:00")
      hook({ sessionID: "ses_1" }, { system: ["Eu sou a Raven.", "Corpo: saudacao"] })
      const canal = ler(join(raiz, "04 - Estacao", "visor", CANAL_PROMPT))
      assert.equal(canal.sessao, "ses_1")
      assert.equal(canal.ts, "2026-10-28T19:00:00")
      assert.equal(canal.texto, "Eu sou a Raven.\nCorpo: saudacao")
      assert.equal(canal.chars, canal.texto.length)
      assert.equal(canal.sha, medir(canal.texto).sha)
      const h = ler(join(raiz, "04 - Estacao", "visor", CANAL_HISTORICO))
      assert.equal(h.mudancas, 1)
      assert.equal(h.amostras.length, 1)
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})

test("um subagente não escreve nada", () => {
  semRavenHome(() => {
    const raiz = bancada()
    try {
      criarHookOlhos(raiz)({ sessionID: "ses_x" }, { system: ["és um agente de código"] })
      assert.equal(existsSync(join(raiz, "04 - Estacao", "visor", CANAL_PROMPT)), false)
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})

test("dois turnos iguais deixam uma amostra; dois diferentes deixam duas", () => {
  semRavenHome(() => {
    const raiz = bancada()
    try {
      const hook = criarHookOlhos(raiz)
      hook({ sessionID: "s" }, { system: ["Raven A"] })
      hook({ sessionID: "s" }, { system: ["Raven A"] })
      let h = ler(join(raiz, "04 - Estacao", "visor", CANAL_HISTORICO))
      assert.equal(h.amostras.length, 1)
      assert.equal(h.mudancas, 1)
      hook({ sessionID: "s" }, { system: ["Raven B"] })
      h = ler(join(raiz, "04 - Estacao", "visor", CANAL_HISTORICO))
      assert.equal(h.amostras.length, 2)
      assert.equal(h.mudancas, 2)
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})

test("sem pasta do visor o plugin fica inerte, sem lançar", () => {
  semRavenHome(() => {
    const raiz = mkdtempSync(join(tmpdir(), "olhos-vazio-"))
    try {
      assert.doesNotThrow(() => criarHookOlhos(raiz)({ sessionID: "s" }, { system: ["Raven"] }))
      assert.deepEqual(
        // nada foi criado fora do sítio
        existsSync(join(raiz, "04 - Estacao", "visor")),
        false,
      )
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})

test("um output torto não derruba o turno", () => {
  semRavenHome(() => {
    const raiz = bancada()
    try {
      const hook = criarHookOlhos(raiz)
      assert.doesNotThrow(() => hook(undefined, undefined))
      assert.doesNotThrow(() => hook({}, { system: [] }))
      assert.doesNotThrow(() => hook({}, { system: null }))
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })
})
