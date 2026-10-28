// O DIAGNÓSTICO — Fase 3 da R2 provada sem browser (2026-10-28).
//   node --test src/paginas/diagnostico.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. Casa saudável: todas as linhas `ok`, e o estado geral é `ok`.
// 2. Cada ferida tem o seu estado: voz morta = falha, evolução parada = aviso/falha,
//    manifesto ausente = falha, fantasma = falha, RAM no limite = aviso.
// 3. Hub em baixo contamina: nada que dependa dele se declara saudável.
// 4. Sem medida é `desconhecido`, nunca `ok`.
import { test } from "node:test"
import assert from "node:assert/strict"

import { diagnosticar, estadoGeral, type Sinais } from "./diagnostico.ts"

const SAUDAVEL: Sinais = {
  hub: true,
  sistema: { cpu_pct: 12, ram_pct: 40, ram_usada_gib: 4.8, ram_total_gib: 11.9 },
  voz: { viva: true, backend: "kokoro", vozes: ["dora", "maria"] },
  evolucao: { idade_dias: 0, marcos: 17, habilidades_fantasmas: [] },
  catalogo: { saudacao: {}, forca: {} },
  manifestoCarregado: true,
  clipsFalhados: [],
  recusas: 0,
}

const porId = (linhas: ReturnType<typeof diagnosticar>, id: string) => {
  const l = linhas.find((x) => x.id === id)
  assert.ok(l, `a linha ${id} tem de existir`)
  return l
}

test("casa saudável: tudo ok e estado geral ok", () => {
  const linhas = diagnosticar(SAUDAVEL)
  assert.equal(linhas.length, 7)
  assert.deepEqual(
    linhas.filter((l) => l.estado !== "ok").map((l) => l.id),
    [],
  )
  assert.equal(estadoGeral(linhas), "ok")
})

test("hub em baixo contamina tudo o que depende dele", () => {
  const linhas = diagnosticar({ ...SAUDAVEL, hub: false, sistema: null, voz: null, evolucao: null })
  assert.equal(porId(linhas, "hub").estado, "falha")
  assert.equal(porId(linhas, "voz").estado, "desconhecido")
  assert.equal(porId(linhas, "maquina").estado, "desconhecido")
  assert.equal(porId(linhas, "evolucao").estado, "desconhecido")
  assert.equal(estadoGeral(linhas), "falha")
})

test("voz morta é falha e diz onde ir", () => {
  const linhas = diagnosticar({ ...SAUDAVEL, voz: { viva: false } })
  const l = porId(linhas, "voz")
  assert.equal(l.estado, "falha")
  assert.match(l.detalhe, /8123/)
  assert.match(l.acao, /tts_bridge/)
})

test("evolução parada: aviso aos 7 dias, falha aos 30", () => {
  const sete = porId(diagnosticar({ ...SAUDAVEL, evolucao: { idade_dias: 7 } }), "evolucao")
  assert.equal(sete.estado, "aviso")
  assert.match(sete.detalhe, /7 dia/)

  const trinta = porId(diagnosticar({ ...SAUDAVEL, evolucao: { idade_dias: 31 } }), "evolucao")
  assert.equal(trinta.estado, "falha")
  assert.match(trinta.acao, /opencode/)
})

test("manifesto ausente é falha; clips falhados são aviso com nome", () => {
  const sem = porId(diagnosticar({ ...SAUDAVEL, manifestoCarregado: false }), "manifesto")
  assert.equal(sem.estado, "falha")

  const falhados = porId(
    diagnosticar({ ...SAUDAVEL, clipsFalhados: ["guitarra", "mira"] }),
    "manifesto",
  )
  assert.equal(falhados.estado, "aviso")
  assert.match(falhados.detalhe, /guitarra/)
})

test("recusas do corpo aparecem como aviso", () => {
  const l = porId(diagnosticar({ ...SAUDAVEL, recusas: 3 }), "recusas")
  assert.equal(l.estado, "aviso")
  assert.match(l.detalhe, /3/)
})

test("habilidade fantasma é falha (a regra de 25/10)", () => {
  const l = porId(
    diagnosticar({ ...SAUDAVEL, evolucao: { idade_dias: 0, habilidades_fantasmas: ["voo"] } }),
    "fantasmas",
  )
  assert.equal(l.estado, "falha")
  assert.match(l.detalhe, /voo/)
})

test("RAM no limite: aviso aos 80, falha aos 92", () => {
  const oitenta = porId(diagnosticar({ ...SAUDAVEL, sistema: { ram_pct: 82 } }), "maquina")
  assert.equal(oitenta.estado, "aviso")
  const noventa = porId(diagnosticar({ ...SAUDAVEL, sistema: { ram_pct: 95 } }), "maquina")
  assert.equal(noventa.estado, "falha")
})

test("sem medida é desconhecido, nunca ok", () => {
  const linhas = diagnosticar({ ...SAUDAVEL, sistema: null, evolucao: null, voz: null })
  assert.equal(porId(linhas, "maquina").estado, "desconhecido")
  assert.equal(porId(linhas, "evolucao").estado, "desconhecido")
  assert.equal(porId(linhas, "voz").estado, "desconhecido")
  assert.equal(estadoGeral(linhas), "desconhecido")
})

test("o estado geral é sempre o pior sinal", () => {
  const linhas = diagnosticar({ ...SAUDAVEL, sistema: { ram_pct: 95 } })
  assert.equal(estadoGeral(linhas), "falha")
  assert.equal(estadoGeral([]), "ok")
})
