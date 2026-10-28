// telemetria_turno.test.ts — a Fase 4b provada a sério (2026-10-28).
//   node --test ".opencode/plugin/telemetria_turno.test.ts"
//
// O que se prova aqui, com um directório temporário de verdade:
// 1. Um turno completo (chat.message → text.complete) vira UMA amostra no canal.
// 2. O texto vem do segundo argumento do hook (`output.text`), não do primeiro.
// 3. A mesma mensagem medida duas vezes não duplica a amostra.
// 4. Sem `04 - Estacao/visor` o plugin fica INERTE — não escreve num sítio inventado.
// 5. Um canal ilegível não impede a próxima medida.
import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { TelemetriaTurno, resolverPastaVisor } from "./telemetria_turno.ts"

function raizTemporaria(): string {
  return mkdtempSync(join(tmpdir(), "raven-turno-"))
}

/** O `RAVEN_HOME` do ambiente desviaria o teste para o repositório real. */
function semRavenHome<T>(fn: () => Promise<T>): Promise<T> {
  const antes = process.env.RAVEN_HOME
  delete process.env.RAVEN_HOME
  return fn().finally(() => {
    if (antes !== undefined) process.env.RAVEN_HOME = antes
  })
}

test("um turno completo vira uma amostra no canal", async () => {
  const raiz = raizTemporaria()
  const visor = join(raiz, "04 - Estacao", "visor")
  mkdirSync(visor, { recursive: true })
  try {
    await semRavenHome(async () => {
      const hooks = await TelemetriaTurno({ directory: raiz })
      await hooks["chat.message"]({ messageID: "msg_1", sessionID: "ses_1" })
      await new Promise((r) => setTimeout(r, 25))
      await hooks["experimental.text.complete"](
        { messageID: "msg_1", sessionID: "ses_1" },
        { text: "olá mundo" },
      )
      const bruto = JSON.parse(readFileSync(join(visor, "canal_turnos.json"), "utf-8"))
      assert.equal(bruto.amostras.length, 1)
      const a = bruto.amostras[0]
      assert.equal(a.mensagem, "msg_1")
      assert.equal(a.sessao, "ses_1")
      assert.equal(a.chars, 9)
      assert.ok(a.total_ms >= 20, `esperava >= 20 ms, veio ${a.total_ms}`)
      assert.equal(typeof a.ms_por_100_chars, "number")
      assert.ok(a.ts.includes("T"))
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("a mesma mensagem não duplica a amostra", async () => {
  const raiz = raizTemporaria()
  const visor = join(raiz, "04 - Estacao", "visor")
  mkdirSync(visor, { recursive: true })
  try {
    await semRavenHome(async () => {
      const hooks = await TelemetriaTurno({ directory: raiz })
      await hooks["chat.message"]({ messageID: "msg_9", sessionID: "s" })
      await hooks["experimental.text.complete"]({ messageID: "msg_9", sessionID: "s" }, { text: "a" })
      await hooks["chat.message"]({ messageID: "msg_9", sessionID: "s" })
      await hooks["experimental.text.complete"]({ messageID: "msg_9", sessionID: "s" }, { text: "ab" })
      const bruto = JSON.parse(readFileSync(join(visor, "canal_turnos.json"), "utf-8"))
      assert.equal(bruto.amostras.length, 1)
      assert.equal(bruto.amostras[0].chars, 2)
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("sem a pasta do visor o plugin fica inerte", async () => {
  const raiz = raizTemporaria()
  try {
    await semRavenHome(async () => {
      assert.equal(resolverPastaVisor(raiz), null)
      const hooks = await TelemetriaTurno({ directory: raiz })
      assert.deepEqual(hooks, {})
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("um canal ilegível não impede a próxima medida", async () => {
  const raiz = raizTemporaria()
  const visor = join(raiz, "04 - Estacao", "visor")
  mkdirSync(visor, { recursive: true })
  try {
    await semRavenHome(async () => {
      writeFileSync(join(visor, "canal_turnos.json"), "{ isto não é json", "utf-8")
      const hooks = await TelemetriaTurno({ directory: raiz })
      await hooks["chat.message"]({ messageID: "m", sessionID: "s" })
      await hooks["experimental.text.complete"]({ messageID: "m", sessionID: "s" }, { text: "x" })
      const bruto = JSON.parse(readFileSync(join(visor, "canal_turnos.json"), "utf-8"))
      assert.equal(bruto.amostras.length, 1)
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("um hook torto não lança (a voz nunca é calada por telemetria)", async () => {
  const raiz = raizTemporaria()
  mkdirSync(join(raiz, "04 - Estacao", "visor"), { recursive: true })
  try {
    await semRavenHome(async () => {
      const hooks = await TelemetriaTurno({ directory: raiz })
      await assert.doesNotReject(async () => {
        await hooks["chat.message"](null)
        await hooks["experimental.text.complete"](null, null)
        await hooks["experimental.text.complete"]({}, {})
      })
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})
