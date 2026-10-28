// falas.test.ts — as regras do drenador, uma a uma (Degrau 4, 2026-10-28).
//
// Cada caso aqui nasceu de um defeito real. ==Não são casos inventados para
// encher um teste: são as cicatrizes.== O `fumo_falas.test.ts` prova o caminho
// inteiro com o visor a sério; este prova as decisões com o disco isolado.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"

import { criarDrenarFalas } from "./falas.ts"

type Entrega = { texto: string; sessao?: string; modelo?: string; interrompida?: boolean; ouvidoAte?: string }

function bancada(extra: Partial<Parameters<typeof criarDrenarFalas>[0]> = {}) {
  const raiz = mkdtempSync(join(tmpdir(), "raven-dreno-"))
  const falaDir = join(raiz, "falas")
  mkdirSync(falaDir, { recursive: true })
  const entregas: Entrega[] = []
  const filas = new Map<string, Promise<void>>()
  const fila: string[] = []
  const drenar = criarDrenarFalas({
    falaDir,
    sessaoAtual: () => "ses_viva",
    pidVivo: () => false,
    reclamarEm: (caminho, prefixo, id) => {
      // cadeado simples: cria um ficheiro, falha se já existe
      const c = join(dirname(caminho), `${prefixo}_${id}.claim`)
      if (existsSync(c)) return false
      writeFileSync(c, "", "utf8")
      return true
    },
    entregarFala: async (texto, sessao, modelo, interrompida, ouvidoAte) => {
      entregas.push({ texto, sessao, modelo, interrompida, ouvidoAte })
      return true
    },
    filasPorSessao: filas,
    enfileirarPorSessao: (chave, tarefa) => {
      fila.push(chave)
      void tarefa()
    },
    mudarFila: () => {},
    ...extra,
  })

  const escrever = (id: string, corpo: Record<string, unknown>) => {
    const p = join(falaDir, `fala_${id}.json`)
    writeFileSync(p, JSON.stringify({ id, ...corpo }), "utf8")
    return p
  }
  return { raiz, falaDir, entregas, fila, drenar, escrever, limpar: () => rmSync(raiz, { recursive: true, force: true }) }
}

const esperarMicro = () => new Promise((r) => setTimeout(r, 10))

test("uma fala boa é entregue com o motor que trouxe", async () => {
  const b = bancada()
  try {
    const p = b.escrever("a", { texto: "olá", sessao: "ses_1", modelo: "p/m" })
    b.drenar()
    await esperarMicro()
    assert.deepEqual(b.entregas, [
      { texto: "olá", sessao: "ses_1", modelo: "p/m", interrompida: false, ouvidoAte: "" },
    ])
    assert.equal(existsSync(p), false, "entregue = sai da fila")
  } finally {
    b.limpar()
  }
})

test("fala sem texto é deitada fora sem entrega", async () => {
  const b = bancada()
  try {
    const p = b.escrever("vazia", { texto: "   " })
    b.drenar()
    await esperarMicro()
    assert.equal(b.entregas.length, 0)
    assert.equal(existsSync(p), false)
  } finally {
    b.limpar()
  }
})

test("fala com mais de 10 minutos é abandonada", async () => {
  const b = bancada()
  try {
    const p = b.escrever("velha", { texto: "de ontem", sessao: "ses_1" })
    const antigo = new Date(Date.now() - 11 * 60_000)
    utimesSync(p, antigo, antigo)
    b.drenar()
    await esperarMicro()
    assert.equal(b.entregas.length, 0, "não se entrega uma fala de 11 minutos como se fosse agora")
    assert.equal(existsSync(p), false)
  } finally {
    b.limpar()
  }
})

test("cadeado existente = em voo, não se toca", async () => {
  const b = bancada()
  try {
    const p = b.escrever("emvoo", { texto: "a caminho", sessao: "ses_1" })
    writeFileSync(join(b.falaDir, "fala_emvoo.claim"), "", "utf8")
    b.drenar()
    await esperarMicro()
    assert.equal(b.entregas.length, 0, "apagar uma mensagem a caminho só porque o turno demora é perder a fala")
    assert.ok(existsSync(p), "o pedido fica à espera")
  } finally {
    b.limpar()
  }
})

test("fala de um pid morto é retirada (não fica em voo para sempre)", async () => {
  const b = bancada()
  try {
    const p = b.escrever("orfa", { texto: "para ninguém", alvo: "999999" })
    b.drenar()
    await esperarMicro()
    assert.equal(b.entregas.length, 0)
    assert.equal(existsSync(p), false, "sem dono vivo, a fala sai da fila")
  } finally {
    b.limpar()
  }
})

test("fala de outro pid VIVO é respeitada", async () => {
  const b = bancada({ pidVivo: () => true })
  try {
    const p = b.escrever("doutro", { texto: "é do vizinho", alvo: "999999" })
    b.drenar()
    await esperarMicro()
    assert.equal(b.entregas.length, 0)
    assert.ok(existsSync(p), "o outro plugin ainda vive: a fala é dele")
  } finally {
    b.limpar()
  }
})

test("cadeados órfãos são limpos no arranque da passagem", async () => {
  const b = bancada()
  try {
    const orfao = join(b.falaDir, "fala_fantasma.claim")
    writeFileSync(orfao, "", "utf8")
    b.drenar()
    assert.equal(existsSync(orfao), false, "um cadeado sem pedido bloqueia uma sessão para sempre")
  } finally {
    b.limpar()
  }
})

test("falha de entrega solta os cadeados (para tentar de novo)", async () => {
  const b = bancada({
    entregarFala: async () => false,
  })
  try {
    const p = b.escrever("falha", { texto: "sem cliente", sessao: "ses_1" })
    b.drenar()
    await esperarMicro()
    assert.ok(existsSync(p), "a fala não se perde")
    assert.equal(existsSync(join(b.falaDir, "fala_falha.claim")), false, "o cadeado novo é solto")
  } finally {
    b.limpar()
  }
})

test("fala sem sessão cai na conversa viva", async () => {
  const b = bancada()
  try {
    b.escrever("sem_ses", { texto: "onde estou?" })
    b.drenar()
    await esperarMicro()
    assert.equal(b.fila[0], "ses_viva", "o destino é a viva quando a fala não diz outra coisa")
  } finally {
    b.limpar()
  }
})

test("uma fala em fila conta-se e desconta-se", async () => {
  const contagem: Array<[string, number]> = []
  const filas = new Map<string, Promise<void>>()
  const b = bancada({
    filasPorSessao: filas,
    mudarFila: (ses, d) => contagem.push([ses, d]),
    enfileirarPorSessao: (_c, tarefa) => void tarefa(),
  })
  try {
    filas.set("ses_1", Promise.resolve())
    b.escrever("atras", { texto: "à espera", sessao: "ses_1" })
    b.drenar()
    await esperarMicro()
    assert.deepEqual(contagem, [
      ["ses_1", 1],
      ["ses_1", -1],
    ])
  } finally {
    b.limpar()
  }
})
