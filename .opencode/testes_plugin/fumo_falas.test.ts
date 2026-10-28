// fumo_falas.test.ts — a PROVA PONTA A PONTA da voz (2026-10-28).
//
//   node .opencode/testes_plugin/correr.mjs
//
// Porque existe: antes de mexer nas 840 linhas de `drenarFalas` (o coração da
// voz), é preciso provar que o caminho inteiro funciona — do ficheiro que a
// consola escreve até à chamada ao agente. ==Sem esta prova, mover aquelas
// linhas é apostar a voz a um teste que só diz «constrói».==
//
// O que se monta: um visor REAL, num directorio temporário, com um cliente
// FALSO que apenas anota os pedidos. Depois deixa-se cair uma fala e espera-se.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { VisorRaven } from "../plugin/visor_raven.ts"

type Pedido = { rota: string; pedido: any }

async function semRavenHome<T>(fn: () => Promise<T>): Promise<T> {
  const antes = process.env.RAVEN_HOME
  delete process.env.RAVEN_HOME
  try {
    return await fn()
  } finally {
    if (antes !== undefined) process.env.RAVEN_HOME = antes
  }
}

function esperar(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function ate(condicao: () => boolean, limiteMs = 4000): Promise<boolean> {
  const fim = Date.now() + limiteMs
  while (Date.now() < fim) {
    if (condicao()) return true
    await esperar(50)
  }
  return condicao()
}

test("uma fala escrita pela consola chega ao agente e o ficheiro desaparece", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "raven-falas-"))
  const visor = join(raiz, "04 - Estacao", "visor")
  const falas = join(visor, "falas")
  mkdirSync(falas, { recursive: true })

  const pedidos: Pedido[] = []
  const client = {
    session: {
      prompt: async (p: any) => {
        pedidos.push({ rota: "session.prompt", pedido: p })
        return { data: {} }
      },
      list: async () => ({ data: [] }),
    },
    tui: {
      submitPrompt: async (p: any) => {
        pedidos.push({ rota: "tui.submitPrompt", pedido: p })
        return {}
      },
    },
  }

  try {
    await semRavenHome(async () => {
      await VisorRaven({ directory: raiz, client } as any)

      const id = "t1"
      const caminho = join(falas, `fala_${id}.json`)
      writeFileSync(
        caminho,
        JSON.stringify({
          id,
          texto: "acordei, Marcus.",
          sessao: "ses_teste",
          modelo: "anthropic/claude",
        }),
        "utf8",
      )

      assert.ok(await ate(() => pedidos.length > 0), "a fala não chegou ao agente")
      assert.equal(pedidos[0].rota, "session.prompt")
      assert.equal(pedidos[0].pedido.path.id, "ses_teste")
      const texto = pedidos[0].pedido.body.parts[0].text
      assert.equal(texto, "acordei, Marcus.")
      // ==O motor viaja na fala== — a escolha da aba activa manda.
      assert.deepEqual(pedidos[0].pedido.body.model, { providerID: "anthropic", modelID: "claude" })

      // Entregue: o pedido desaparece da fila e o cadeado também.
      assert.ok(await ate(() => !existsSync(caminho)), "a fala entregue devia sair da fila")
      assert.equal(existsSync(join(falas, `fala_${id}.claim`)), false, "o cadeado ficou para trás")
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("uma fala ilegível não trava a fila: é deitada fora", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "raven-falas-torto-"))
  const visor = join(raiz, "04 - Estacao", "visor")
  const falas = join(visor, "falas")
  mkdirSync(falas, { recursive: true })
  const pedidos: Pedido[] = []
  const client = {
    session: { prompt: async (p: any) => (pedidos.push({ rota: "session.prompt", pedido: p }), { data: {} }), list: async () => ({ data: [] }) },
  }

  try {
    await semRavenHome(async () => {
      await VisorRaven({ directory: raiz, client } as any)
      const torto = join(falas, "fala_mau.json")
      writeFileSync(torto, "{ isto nao e json", "utf8")

      assert.ok(await ate(() => !existsSync(torto)), "o ficheiro torto devia ser removido")
      assert.equal(pedidos.length, 0, "nada devia ser entregue")
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("uma fala endereçada a um pid morto é retirada, não fica em voo", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "raven-falas-morto-"))
  const visor = join(raiz, "04 - Estacao", "visor")
  const falas = join(visor, "falas")
  mkdirSync(falas, { recursive: true })
  const pedidos: Pedido[] = []
  const client = {
    session: { prompt: async (p: any) => (pedidos.push({ rota: "session.prompt", pedido: p }), { data: {} }), list: async () => ({ data: [] }) },
  }

  try {
    await semRavenHome(async () => {
      await VisorRaven({ directory: raiz, client } as any)
      const orfa = join(falas, "fala_orfa.json")
      // 999999: um pid que não existe neste sistema.
      writeFileSync(
        orfa,
        JSON.stringify({ id: "orfa", texto: "para ninguém", sessao: "ses_teste", alvo: "999999" }),
        "utf8",
      )

      assert.ok(await ate(() => !existsSync(orfa)), "a fala de um pid morto devia sair da fila")
      assert.equal(pedidos.length, 0, "não se entrega a fala de outro processo")
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})
