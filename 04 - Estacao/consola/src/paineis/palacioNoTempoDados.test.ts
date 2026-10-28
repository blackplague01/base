// O PALÁCIO NO TEMPO — a Fase 1 (R5) provada sem browser (2026-10-28).
//   node --test src/paineis/palacioNoTempoDados.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. A resposta real do hub (`/api/memoria/resumo` + `/api/gesto/listar`) vira a vista certa.
// 2. Hub em baixo, resposta vazia ou torta: `disponivel:false` com razão — ==nunca zero inventado==.
// 3. A lista de notas vem capada a 12; o `total` é que conta (não se confunde «couberam» com «há»).
// 4. A telemetria do corpo vive DENTRO do manifesto (usos/maestria), e é daí que se soma.
import { test } from "node:test"
import assert from "node:assert/strict"

import {
  carregarPalacioNoTempo,
  formatarBytes,
  glifoMaestria,
  haQuanto,
  montarVista,
} from "./palacioNoTempoDados.ts"

const NOTA = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  titulo: `Título de ${id}`,
  pasta: "memoria",
  mtime: 1_790_000_000,
  bytes: 2048,
  ...extra,
})

const RESUMO = {
  gerado: 1_790_003_600,
  total: { notas: 57, bytes: 3_145_728 },
  por_pasta: { memoria: 40, contextos_diversos: 9, gestos: 8 },
  fresco: { desde: 1_790_000_000, notas: [NOTA("a"), NOTA("b")], total: 2 },
  fronteira: { desde: 1_790_003_000, notas: [NOTA("a")], total: 1 },
  peso: [NOTA("grande", { bytes: 900_000 })],
}

const CATALOGO = {
  saudacao: { usos: 8, maestria: 2, ultimo_uso: "2026-10-27T10:00:00" },
  forca: { usos: 3, maestria: 1, ultimo_uso: "2026-10-26T10:00:00" },
  guitarra: { usos: 0, maestria: 0 },
}

test("a resposta real do hub vira a vista do Palácio", () => {
  const v = montarVista(RESUMO, CATALOGO)
  assert.equal(v.disponivel, true)
  assert.equal(v.notas, 57)
  assert.equal(v.bytes, 3_145_728)
  assert.equal(v.fresco.total, 2)
  assert.equal(v.fronteira.total, 1)
  assert.equal(v.peso[0].id, "grande")
  assert.deepEqual(
    v.porPasta.map((p) => p.pasta),
    ["memoria", "contextos_diversos", "gestos"],
  )
})

test("o corpo soma a telemetria que vive dentro do manifesto", () => {
  const v = montarVista(RESUMO, CATALOGO)
  assert.equal(v.gestos.total, 3)
  assert.equal(v.gestos.execucoes, 11)
  assert.equal(v.gestos.semUso, 1)
  assert.deepEqual(
    v.gestos.maisUsados.map((g) => g.id),
    ["saudacao", "forca", "guitarra"],
  )
  assert.equal(v.gestos.maisUsados[0].maestria, 2)
})

test("a lista capada não mente sobre o total", () => {
  const muitos = Array.from({ length: 12 }, (_, i) => NOTA(`n${i}`))
  const v = montarVista({ total: { notas: 57 }, fresco: { notas: muitos, total: 40 } }, {})
  assert.equal(v.fresco.notas.length, 12)
  assert.equal(v.fresco.total, 40)
})

test("sem medida não há número: hub mudo devolve indisponível", () => {
  for (const entrada of [{}, null, undefined, { total: {} }, { total: { notas: "muitas" } }]) {
    const v = montarVista(entrada, CATALOGO)
    assert.equal(v.disponivel, false)
    assert.equal(v.notas, 0)
    assert.ok(v.motivo.length > 0)
  }
})

test("notas tortas são ignoradas uma a uma, sem derrubar as boas", () => {
  const v = montarVista(
    {
      total: { notas: 2 },
      fresco: { notas: [NOTA("boa"), { titulo: "sem id" }, null, 42, NOTA("outra", { bytes: "x" })] },
      peso: "não é lista",
    },
    {},
  )
  assert.equal(v.disponivel, true)
  assert.deepEqual(
    v.fresco.notas.map((n) => n.id),
    ["boa", "outra"],
  )
  assert.equal(v.fresco.notas[1].bytes, 0)
  assert.deepEqual(v.peso, [])
})

test("catálogo ausente não inventa gestos", () => {
  const v = montarVista(RESUMO, null)
  assert.equal(v.gestos.total, 0)
  assert.equal(v.gestos.execucoes, 0)
})

test("formatarBytes lê-se em KB e MB, com vírgula portuguesa", () => {
  assert.equal(formatarBytes(512), "512 B")
  assert.equal(formatarBytes(2048), "2,0 KB")
  assert.equal(formatarBytes(3_145_728), "3,0 MB")
  assert.equal(formatarBytes(Number.NaN), "0 B")
})

test("o glifo da maestria segue a escala do espelho do corpo", () => {
  assert.equal(glifoMaestria(0), "·")
  assert.equal(glifoMaestria(1), "🌱")
  assert.equal(glifoMaestria(2), "⚡")
  assert.equal(glifoMaestria(3), "🔥")
  assert.equal(glifoMaestria(9), "👑")
  assert.equal(glifoMaestria(Number.NaN), "·")
})

test("haQuanto diz a idade em palavras e não inventa tempo", () => {
  const agora = 1_790_003_600
  assert.equal(haQuanto(agora - 30, agora), "agora mesmo")
  assert.equal(haQuanto(agora - 300, agora), "há 5 min")
  assert.equal(haQuanto(agora - 7200, agora), "há 2 h")
  assert.equal(haQuanto(agora - 86_400, agora), "há 1 dia")
  assert.equal(haQuanto(agora - 3 * 86_400, agora), "há 3 dias")
  assert.equal(haQuanto(0, agora), "idade desconhecida")
})

test("carregarPalacioNoTempo distingue o hub em baixo de uma resposta torta", async () => {
  const bom = (async (url: string) =>
    url.includes("memoria")
      ? ({ ok: true, status: 200, json: async () => RESUMO } as unknown as Response)
      : ({ ok: true, status: 200, json: async () => ({ ok: true, catalogo: CATALOGO }) } as unknown as Response)) as typeof fetch

  const vista = await carregarPalacioNoTempo(bom)
  assert.equal(vista.disponivel, true)
  assert.equal(vista.notas, 57)
  assert.equal(vista.gestos.execucoes, 11)

  const semHub = (async () => {
    throw new Error("ECONNREFUSED")
  }) as unknown as typeof fetch
  const caida = await carregarPalacioNoTempo(semHub)
  assert.equal(caida.disponivel, false)
  assert.equal(caida.motivo, "o hub não responde")

  const torta = (async () =>
    ({ ok: true, status: 200, json: async () => ({}) }) as unknown as Response) as typeof fetch
  const vazia = await carregarPalacioNoTempo(torta)
  assert.equal(vazia.disponivel, false)
  assert.equal(vazia.motivo, "o hub respondeu, mas sem medida")

  const erro500 = (async () =>
    ({ ok: false, status: 500, json: async () => ({}) }) as unknown as Response) as typeof fetch
  const cinco = await carregarPalacioNoTempo(erro500)
  assert.equal(cinco.disponivel, false)
  assert.equal(cinco.motivo, "o hub respondeu 500")
})
