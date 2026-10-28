// ───────────────────────────────────────────────────────────────────────────
//  TESTES DA LOJA ZUSTAND — Cache por Aba, Fila Otimista, Remoção e Anti-Blink
// ───────────────────────────────────────────────────────────────────────────

import test from "node:test"
import assert from "node:assert/strict"
import { usarLoja } from "./loja.ts"

test("loja: definirFioAba guarda cache por sessão e limpa carregandoFioPorAba", () => {
  const s = usarLoja.getState()
  s.definirCarregandoFioAba("ses_teste1", true)
  assert.equal(usarLoja.getState().carregandoFioPorAba["ses_teste1"], true)

  s.definirFioAba(
    "ses_teste1",
    [{ id: "msg_1", quem: "voce", texto: "Olá Raven", hora: "12:00" }],
    2,
  )

  const novo = usarLoja.getState()
  assert.equal(novo.carregandoFioPorAba["ses_teste1"], false)
  assert.equal(novo.fiosPorAba["ses_teste1"]?.length, 1)
  assert.equal(novo.fiosPorAba["ses_teste1"]?.[0]?.texto, "Olá Raven")
  assert.equal(novo.ocultasPorAba["ses_teste1"], 2)
})

test("loja: acrescentar cria pendente otimista na aba e definirFioAba reconcilia sem duplicar", () => {
  const s = usarLoja.getState()
  s.definirFioAba("ses_opt", [{ id: "m1", quem: "raven", texto: "Pronta.", hora: "12:00" }], 0)

  s.acrescentar({ quem: "voce", texto: "Executa o protocolo", hora: "12:01" }, "ses_opt")
  assert.equal(usarLoja.getState().pendentesPorAba["ses_opt"]?.length, 1)

  // Quando o poll traz a mensagem oficial do servidor (mesmo com prefixo [visão: ...]),
  // a pendente desaparece sem duplicar.
  s.definirFioAba(
    "ses_opt",
    [
      { id: "m1", quem: "raven", texto: "Pronta.", hora: "12:00" },
      {
        id: "m2",
        quem: "voce",
        texto: "[visão: Marcus · expressão: focado]\nExecuta o protocolo",
        hora: "12:01",
      },
    ],
    0,
  )
  assert.equal(usarLoja.getState().pendentesPorAba["ses_opt"]?.length ?? 0, 0)
  assert.equal(usarLoja.getState().fiosPorAba["ses_opt"]?.length, 2)

  // Falas da Raven via acrescentar (SSE) nunca entram em pendentesPorAba para não duplicar com fio.json
  s.acrescentar({ quem: "raven", texto: "Protocolo executado.", hora: "12:02" }, "ses_opt")
  assert.equal(usarLoja.getState().pendentesPorAba["ses_opt"]?.length ?? 0, 0)
})

test("loja: removerMensagemFioAba remove mensagem do cache e incrementa ocultasPorAba", () => {
  const s = usarLoja.getState()
  s.definirFioAba(
    "ses_del",
    [
      { id: "msg_a", quem: "voce", texto: "Um", hora: "10:00" },
      { id: "msg_b", quem: "raven", texto: "Dois", hora: "10:01" },
    ],
    0,
  )

  s.removerMensagemFioAba("ses_del", "msg_a")
  const apos = usarLoja.getState()
  assert.equal(apos.fiosPorAba["ses_del"]?.length, 1)
  assert.equal(apos.fiosPorAba["ses_del"]?.[0]?.id, "msg_b")
  assert.equal(apos.ocultasPorAba["ses_del"], 1)
})

test("loja: statsPorAba restaura tokens imediatamente ao trocar de aba (zero piscadas)", () => {
  const s = usarLoja.getState()
  s.definirStatsAba({
    disponivel: true,
    sessao: "ses_alfa",
    tokens_in: 1200,
    tokens_out: 450,
  })
  s.definirStatsAba({
    disponivel: true,
    sessao: "ses_beta",
    tokens_in: 8400,
    tokens_out: 920,
  })

  // Trocar de volta para ses_alfa restaura imediatamente statsAba do cache statsPorAba
  s.definirAbaAtiva("ses_alfa")
  assert.equal(usarLoja.getState().statsAba?.sessao, "ses_alfa")
  assert.equal(usarLoja.getState().statsAba?.tokens_in, 1200)
})

test("loja: comparadores rasos evitam mutação de estado quando pulso/medida/evolucao não mudam", () => {
  const s = usarLoja.getState()
  s.definirEvolucaoEstacao({
    disponivel: true,
    lucidez: 2,
    derivada: 2,
    afinidade: 75,
    marcos: 5,
    turnos: 40,
    ficheiros: 12,
    scripts: 8,
    pesquisas: 3,
    autocuras: 1,
    habilidades: ["visao_profunda"],
    idade_dias: 10,
    ultimo_marco: "2026-10-26 — Marco teste",
  })
  const refAntes = usarLoja.getState().evolucaoEstacao
  s.definirEvolucaoEstacao({
    disponivel: true,
    lucidez: 2,
    derivada: 2,
    afinidade: 75,
    marcos: 5,
    turnos: 40,
    ficheiros: 12,
    scripts: 8,
    pesquisas: 3,
    autocuras: 1,
    habilidades: ["visao_profunda"],
    idade_dias: 10,
    ultimo_marco: "2026-10-26 — Marco teste",
  })
  const refDepois = usarLoja.getState().evolucaoEstacao
  assert.strictEqual(refAntes, refDepois)
})
