// Testes do cadeado tri-estado (2026-10-23): «trancado» ≠ «sem hub».
//   node --test src/lib/bloqueio.test.ts   (ou: npm run test)
import { test } from "node:test"
import assert from "node:assert/strict"
import { estadoBloqueio } from "./bloqueio.ts"

async function comFetch(
  impl: () => Promise<unknown>,
  corpo: () => Promise<void>,
): Promise<void> {
  const antes = globalThis.fetch
  globalThis.fetch = impl as unknown as typeof fetch
  try {
    await corpo()
  } finally {
    globalThis.fetch = antes
  }
}

const resposta = (bloqueado: boolean) =>
  Promise.resolve({ ok: true, json: () => Promise.resolve({ bloqueado }) })

test("o hub aberto diz-se aberto", async () => {
  await comFetch(
    () => resposta(false),
    async () => assert.equal(await estadoBloqueio(), "aberto"),
  )
})

test("o hub trancado diz-se trancado", async () => {
  await comFetch(
    () => resposta(true),
    async () => assert.equal(await estadoBloqueio(), "trancado"),
  )
})

test("proxy em baixo (502) NÃO é tranca — é ausência", async () => {
  let pedidos = 0
  await comFetch(
    () => {
      pedidos++
      return Promise.resolve({ ok: false, json: () => Promise.resolve({}) })
    },
    async () => {
      assert.equal(await estadoBloqueio(), "sem-hub")
      assert.equal(pedidos, 4) // tentou quatro vezes antes de desistir
    },
  )
})

test("uma falha passageira não tranca a porta: a segunda tentativa abre", async () => {
  let pedidos = 0
  await comFetch(
    () => {
      pedidos++
      if (pedidos === 1) return Promise.reject(new Error("hub a reiniciar"))
      return resposta(false)
    },
    async () => {
      assert.equal(await estadoBloqueio(), "aberto")
      assert.equal(pedidos, 2)
    },
  )
})
