// Testes do ESPELHO DO CORPO — o bloco que ensina a Raven a sua fluência.
//   node --test .opencode/plugin/espelho_corpo.test.ts
//
// O que se prova:
// 1. Vazio/inválido → nenhum bloco (o prompt não ganha ruído).
// 2. Ordena por maestria, depois usos, depois nome.
// 3. Respeita o tecto de caracteres e de gestos visíveis.
// 4. Acima de 20 gestos, vira resumo por nível.
// 5. O hook não rebenta com manifesto ausente.
import { test } from "node:test"
import assert from "node:assert/strict"
import {
  formatarEspelho,
  formatarEspelhoEvolucao,
  formatarEspelhoVontade,
  iconeMaestria,
  LIMITE_CHARS,
  LIMITE_CHARS_EVOLUCAO,
  LIMITE_CHARS_VONTADE,
  lerEvolucao,
  caminhoEvolucao,
  esquecerCache,
} from "./espelho_corpo.ts"

test("sem manifesto não há bloco", () => {
  assert.equal(formatarEspelho(null), "")
  assert.equal(formatarEspelho({}), "")
})

test("entradas inválidas não contam", () => {
  const bloco = formatarEspelho({
    bom: { usos: 2, maestria: 1 },
    // @ts-expect-error entrada nula de propósito
    mau: null,
  })
  assert.match(bloco, /bom/)
  assert.doesNotMatch(bloco, /mau/)
})

test("ícones de maestria: 1 a 4, fora dos limites cai no 1", () => {
  assert.equal(iconeMaestria(1), "🌱")
  assert.equal(iconeMaestria(2), "⚡")
  assert.equal(iconeMaestria(3), "🔥")
  assert.equal(iconeMaestria(4), "👑")
  assert.equal(iconeMaestria(0), "🌱")
  assert.equal(iconeMaestria(9), "👑")
})

test("ordena por maestria, depois usos, depois nome", () => {
  const bloco = formatarEspelho({
    antigo: { usos: 40, maestria: 4 },
    medio: { usos: 8, maestria: 2 },
    zero_b: { usos: 0, maestria: 1 },
    zero_a: { usos: 0, maestria: 1 },
  })
  const lista = bloco.split("\n")[1]
  assert.ok(lista.indexOf("antigo") < lista.indexOf("medio"), "maestria manda")
  assert.ok(lista.indexOf("medio") < lista.indexOf("zero_a"), "usos desempatam")
  assert.ok(lista.indexOf("zero_a") < lista.indexOf("zero_b"), "nome desempata")
})

test("respeita o tecto de caracteres", () => {
  const manifesto: Record<string, { usos: number; maestria: number }> = {}
  for (let i = 0; i < 18; i++) manifesto[`gesto_${i}`] = { usos: i, maestria: 1 + (i % 4) }
  const bloco = formatarEspelho(manifesto)
  assert.ok(bloco.length <= LIMITE_CHARS, `bloco tem ${bloco.length} chars (tecto ${LIMITE_CHARS})`)
})

test("acima de 20 gestos vira resumo por nível", () => {
  const manifesto: Record<string, { usos: number; maestria: number }> = {}
  for (let i = 0; i < 25; i++) manifesto[`g${i}`] = { usos: 0, maestria: 4 }
  const bloco = formatarEspelho(manifesto)
  assert.match(bloco, /^Resumo:/m)
  assert.match(bloco, /25 gestos/)
})

test("o bloco ensina a ler a maestria e a decidir", () => {
  const bloco = formatarEspelho({ pose_raven: { usos: 3, maestria: 1 } })
  assert.match(bloco, /O TEU CORPO AGORA/)
  assert.match(bloco, /pose_raven 🌱3/)
  assert.match(bloco, /fluência, não ordem/)
})

test("o hook injeta uma só vez (corpo + evolução), mesmo que o turno seja transformado duas vezes", async () => {
  const dir = "C:\\Users\\marcu\\Raven"
  const { existsSync } = await import("node:fs")
  const { criarHookEspelho, caminhoManifesto, caminhoEvolucao } = await import("./espelho_corpo.ts")
  if (!existsSync(caminhoManifesto(dir))) return // sem casa (CI): nada a provar
  const output = { system: ["Você é a Raven."] as string[] }
  const hook = criarHookEspelho(dir)
  await hook({}, output)
  const depoisDoPrimeiro = output.system.length
  assert.ok(depoisDoPrimeiro > 1, "o espelho não entrou")
  await hook({}, output)
  assert.equal(output.system.length, depoisDoPrimeiro, "o espelho duplicou-se")
  assert.equal(output.system.filter((s) => s.includes("O TEU CORPO AGORA")).length, 1)
  if (existsSync(caminhoEvolucao(dir))) {
    assert.equal(output.system.filter((s) => s.includes("A TUA EVOLUÇÃO AGORA")).length, 1)
  }
})

test("sem a persona Raven, o espelho não entra (subagente não tem corpo)", async () => {
  const dir = "C:\\Users\\marcu\\Raven"
  const { existsSync } = await import("node:fs")
  const { criarHookEspelho, caminhoManifesto } = await import("./espelho_corpo.ts")
  if (!existsSync(caminhoManifesto(dir))) return
  const output = { system: ["You are a coding agent."] as string[] }
  await criarHookEspelho(dir)({}, output)
  assert.equal(output.system.length, 1, "o espelho entrou num agente sem corpo")
})

test("o hook nunca rebenta com output inválido", async () => {
  const { criarHookEspelho } = await import("./espelho_corpo.ts")
  const hook = criarHookEspelho("C:\\nao\\existe")
  await hook({}, { system: ["Você é a Raven."] })
  // @ts-expect-error output sem system de propósito
  await hook({}, {})
})

test("evolução: sem dados não há bloco", () => {
  assert.equal(formatarEspelhoEvolucao(null), "")
  assert.equal(formatarEspelhoEvolucao(undefined), "")
  assert.equal(formatarEspelhoEvolucao({}), "")
})

test("evolução: formata lucidez derivada, afinidade, habilidades, mérito e último marco", () => {
  const bloco = formatarEspelhoEvolucao({
    insight_level: 2,
    affinity_points: 80,
    unlocked_abilities: ["fala_visceral", "movimento_3d", "sandbox_criativo"],
    total_llm_turns: 1227,
    total_files_written: 185,
    total_scripts_executed: 441,
    total_researches_completed: 64,
    milestones: {
      m1: "2026-09-13T00:32:12",
      m2: "2026-09-24 (D — 5 ghosts curados)",
      m3: "2026-10-06 (BATIDA — 101/100)",
      m4: "2026-10-25 (o gesto deixou de depender da voz)",
      m5: "2026-09-14T20:16:24",
      m6: "2026-09-17T15:00:00",
      m7: "2026-09-24T12:52:32",
      m8: "REVOGADO 2026-10-06 (modelo antigo)",
    },
  })
  const linhas = bloco.split("\n")
  assert.equal(linhas[0], "## A TUA EVOLUÇÃO AGORA")
  // 8 marcos -> 1 + floor(8/4) = 3, max(2, 3) = 3
  assert.equal(linhas[1], "Lucidez: Nível 3 · Afinidade: 80/100 · Marcos: 8")
  assert.equal(linhas[2], "Habilidades ativas: fala_visceral · movimento_3d · sandbox_criativo")
  assert.equal(linhas[3], "Mérito: 1227 turnos · 185 ficheiros · 441 scripts · 64 pesquisas")
  assert.match(linhas[4], /^Último marco: 2026-10-25 \(o gesto deixou de depender da voz\)$/)
})

test("evolução: respeita teto duro de caracteres e trunca último marco a 160 chars", () => {
  const marcoLongo = "2026-10-26 (" + "x".repeat(220) + ")"
  const bloco = formatarEspelhoEvolucao(
    {
      insight_level: 3,
      affinity_points: 90,
      unlocked_abilities: ["a1", "a2", "a3", "a4", "a5", "a6"],
      total_llm_turns: 100,
      milestones: { longo: marcoLongo },
    },
    { limiteChars: 240 },
  )
  assert.ok(bloco.length <= 240, `bloco excedeu limite: ${bloco.length}`)

  const blocoPadrao = formatarEspelhoEvolucao({
    insight_level: 3,
    affinity_points: 90,
    milestones: { longo: marcoLongo },
  })
  assert.ok(blocoPadrao.length <= LIMITE_CHARS_EVOLUCAO)
  const linhaMarco = blocoPadrao.split("\n").find((l) => l.startsWith("Último marco: "))!
  const valorMarco = linhaMarco.slice("Último marco: ".length)
  assert.equal(valorMarco.length, 160)
  assert.ok(valorMarco.endsWith("…"))
})

test("evolução: lerEvolucao lê do disco com cache e degrada silenciosamente se ausente", () => {
  esquecerCache()
  assert.equal(lerEvolucao("C:\\nao\\existe\\raven_evolucao.json"), null)
  const real = caminhoEvolucao("C:\\Users\\marcu\\Raven")
  const lido = lerEvolucao(real)
  if (lido) {
    assert.equal(typeof lido.affinity_points, "number")
    const lidoCache = lerEvolucao(real)
    assert.equal(lidoCache, lido, "segunda leitura com mesmo mtime deve vir do cache")
  }
})

test("vontade e sandbox: formata mandato dos 6 eixos e iniciativas vivas dentro do limite", () => {
  const bloco = formatarEspelhoVontade({
    iniciativas: [
      { eixo: "corpo", titulo: "Despertar gestos dormentes", estado: "viva" },
      { eixo: "instrumentos", titulo: "Ja feita", estado: "provada" },
    ],
  })
  assert.match(bloco, /A TUA VONTADE E AUTONOMIA \(SANDBOX\)/)
  assert.match(bloco, /\[corpo\] Despertar gestos dormentes/)
  assert.doesNotMatch(bloco, /Ja feita/)
  assert.ok(bloco.length <= LIMITE_CHARS_VONTADE)
})
