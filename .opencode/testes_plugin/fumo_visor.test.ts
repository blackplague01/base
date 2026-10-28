// fumo_visor.test.ts — a REDE DE SEGURANÇA dos degraus de extracção (2026-10-28).
//
//   node --import ./.opencode/testes_plugin/resolver_ts.mjs --test --test-force-exit \
//        .opencode/testes_plugin/fumo_visor.test.ts
//
// Antes de partir um ficheiro de 2 625 linhas em módulos, é preciso saber que ele
// **carrega e constrói**. Este teste é o canário: constrói o plugin de verdade,
// num directório temporário (para não sujar os canais reais nem mentir no
// `canal_plugin.json`), e verifica que os hooks que fazem a voz existem.
//
// Se este teste ficar vermelho, ==nenhum degrau avança==.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { VisorRaven } from "../plugin/visor_raven.ts"

function raizTemporaria(): string {
  const raiz = mkdtempSync(join(tmpdir(), "raven-visor-"))
  mkdirSync(join(raiz, "04 - Estacao", "visor"), { recursive: true })
  return raiz
}

/** O `RAVEN_HOME` do ambiente desviaria o teste para os canais reais. */
async function semRavenHome<T>(fn: () => Promise<T>): Promise<T> {
  const antes = process.env.RAVEN_HOME
  delete process.env.RAVEN_HOME
  try {
    return await fn()
  } finally {
    if (antes !== undefined) process.env.RAVEN_HOME = antes
  }
}

test("o visor carrega e constrói com os hooks que fazem a voz", async () => {
  const raiz = raizTemporaria()
  try {
    await semRavenHome(async () => {
      const hooks = (await VisorRaven({ directory: raiz })) as Record<string, unknown>

      // Os três hooks que já existiam a 2026-10-28. Se algum desaparecer, a
      // consola fica cega — e é melhor sabê-lo aqui do que às escuras.
      assert.equal(typeof hooks["chat.message"], "function", "falta o chat.message")
      assert.equal(typeof hooks["experimental.text.complete"], "function", "falta o text.complete")
      assert.equal(
        typeof hooks["experimental.chat.system.transform"],
        "function",
        "falta o espelho do system prompt",
      )

      // O marcador de carga: prova que o construtor correu até ao fim.
      const marcador = join(raiz, "04 - Estacao", "visor", "canal_plugin.json")
      assert.ok(existsSync(marcador), "o visor não escreveu o marcador de carga")
      const conteudo = JSON.parse(readFileSync(marcador, "utf-8"))
      assert.equal(conteudo.memoria_viva, true)
      assert.equal(typeof conteudo.pid, "number")
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})
