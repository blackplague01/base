// fumo_olhos.test.ts — a ORDEM dos hooks, provada de ponta a ponta (2026-10-28).
//
//   node --import ./.opencode/testes_plugin/resolver_ts.mjs --test --test-force-exit \
//        .opencode/testes_plugin/fumo_olhos.test.ts
//
// O QUE ESTE TESTE PEGA E OS OUTROS NÃO: os testes de `olhos.ts` provam que o
// hook grava; os de `espelho_corpo` provam que o espelho acrescenta. ==Nenhum
// prova a ORDEM.== Se a captura corresse antes do espelho, o canal ficaria com
// um prompt que o modelo nunca viu — e a bancada compararia ficções.
//
// Por isso este teste constrói o plugin VERDADEIRO (como o `fumo_visor`), chama
// o hook composto que ele devolve, e exige que o texto gravado **já traga** o
// bloco do corpo.
import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { VisorRaven } from "../plugin/visor_raven.ts"
import { CANAL_PROMPT } from "../plugin/olhos.ts"

type HookTransforme = (input: unknown, output: { system: string[] }) => Promise<void> | void

function raizComCorpo(): string {
  const raiz = mkdtempSync(join(tmpdir(), "raven-olhos-"))
  const visor = join(raiz, "04 - Estacao", "visor")
  const anims = join(raiz, "04 - Estacao", "consola", "public", "assets", "anims")
  mkdirSync(visor, { recursive: true })
  mkdirSync(anims, { recursive: true })
  // Um manifesto mínimo: basta um gesto para o espelho ter o que dizer.
  writeFileSync(
    join(anims, "catalogo.json"),
    JSON.stringify({ saudacao: { maestria: "praticado", usos: 8 } }),
    "utf-8",
  )
  return raiz
}

async function semRavenHome<T>(fn: () => Promise<T>): Promise<T> {
  const antes = process.env.RAVEN_HOME
  delete process.env.RAVEN_HOME
  try {
    return await fn()
  } finally {
    if (antes !== undefined) process.env.RAVEN_HOME = antes
  }
}

test("o prompt gravado é o prompt FINAL — o espelho já lá está", async () => {
  const raiz = raizComCorpo()
  try {
    await semRavenHome(async () => {
      const hooks = (await VisorRaven({ directory: raiz })) as Record<string, HookTransforme>
      const transforme = hooks["experimental.chat.system.transform"]
      assert.equal(typeof transforme, "function", "falta o hook composto")

      const output = { system: ["Eu sou a Raven, arauto do Vazio."] }
      await transforme({ sessionID: "ses_ordem" }, output)

      // 1. O espelho entrou no prompt que o modelo recebe.
      const junto = output.system.join("\n")
      assert.ok(junto.includes("O TEU CORPO AGORA"), "o espelho do corpo não foi acrescentado")

      // 2. E o canal tem ESSE prompt, não o anterior. É a prova da ordem.
      const canal = JSON.parse(readFileSync(join(raiz, "04 - Estacao", "visor", CANAL_PROMPT), "utf-8"))
      assert.equal(canal.sessao, "ses_ordem")
      assert.ok(
        canal.texto.includes("O TEU CORPO AGORA"),
        "o canal gravou o prompt antes do espelho — compararia um prompt que o modelo nunca viu",
      )
      assert.ok(canal.texto.includes("saudacao"), "o gesto do manifesto não chegou ao canal")
      assert.equal(canal.texto, junto, "o canal e o prompt vivo têm de ser o mesmo texto")
      assert.equal(canal.chars, junto.length)
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test("dois turnos iguais não fazem duas amostras no canal real do dia", async () => {
  const raiz = raizComCorpo()
  try {
    await semRavenHome(async () => {
      const hooks = (await VisorRaven({ directory: raiz })) as Record<string, HookTransforme>
      const transforme = hooks["experimental.chat.system.transform"]
      await transforme({ sessionID: "s" }, { system: ["Eu sou a Raven."] })
      await transforme({ sessionID: "s" }, { system: ["Eu sou a Raven."] })

      const hist = JSON.parse(
        readFileSync(join(raiz, "04 - Estacao", "visor", "canal_prompt_historico.json"), "utf-8"),
      )
      assert.equal(hist.amostras.length, 1, "o mesmo turno passou duas vezes e contou duas")
      assert.equal(hist.mudancas, 1)
    })
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})
