// Testes do CANAL DA ATIVIDADE — as três decisões que impedem uma conversa de
// parecer travada (ou de ficar travada em silêncio).
//   node --test .opencode/plugin/canal_atividade.test.ts
//
// O que se prova:
// 1. A sessão de uma parte vem do evento, nunca de um palpite.
// 2. Uma testemunha sem carimbo, ou velha, é dada por vencida.
// 3. Um canal `ativo: true` de dono morto é herança — e limpa-se; de dono vivo, não.
import { test } from "node:test"
import assert from "node:assert/strict"
import {
  atividadeHerdada,
  atividadeParada,
  LIMITE_FILA_MS,
  LIMITE_TESTEMUNHA_MS,
  sessaoDaParte,
  testemunhaVencida,
} from "./canal_atividade.ts"

const mapa = new Map<string, string>([
  ["msg_1", "ses_A"],
  ["msg_2", "ses_B"],
])

test("a parte sabe a sua sessão — o evento manda", () => {
  assert.equal(sessaoDaParte({ sessionID: "ses_Z", messageID: "msg_1" }, mapa), "ses_Z")
})

test("sem sessionID, a mensagem resolve a sessão", () => {
  assert.equal(sessaoDaParte({ messageID: "msg_1" }, mapa), "ses_A")
  assert.equal(sessaoDaParte({ messageID: "msg_2" }, mapa), "ses_B")
})

test("sem prova, devolve vazio — nunca a sessão à vista", () => {
  assert.equal(sessaoDaParte({}, mapa), "")
  assert.equal(sessaoDaParte({ messageID: "msg_desconhecida" }, mapa), "")
  // @ts-expect-error parte nula de propósito
  assert.equal(sessaoDaParte(null, mapa), "")
})

test("sessionID em branco não conta como prova", () => {
  assert.equal(sessaoDaParte({ sessionID: "   ", messageID: "msg_1" }, mapa), "ses_A")
})

test("testemunha sem carimbo está vencida", () => {
  assert.equal(testemunhaVencida(undefined, 1_000), true)
  assert.equal(testemunhaVencida(0, 1_000), true)
  assert.equal(testemunhaVencida(Number.NaN, 1_000), true)
})

test("testemunha fresca vale; passado o limite, não", () => {
  const agora = 10_000_000
  assert.equal(testemunhaVencida(agora - 1000, agora), false)
  assert.equal(testemunhaVencida(agora - LIMITE_TESTEMUNHA_MS, agora), false)
  assert.equal(testemunhaVencida(agora - LIMITE_TESTEMUNHA_MS - 1, agora), true)
})

test("o limite do canal e o da fila são os declarados", () => {
  assert.equal(LIMITE_TESTEMUNHA_MS, 30 * 60_000)
  assert.equal(LIMITE_FILA_MS, 10 * 60_000)
})

test("canal ativo de dono morto é herança", () => {
  assert.equal(atividadeHerdada({ ativo: true, de: 111 }, 999, () => false), true)
})

test("canal ativo de dono vivo não se toca (duas TUIs)", () => {
  assert.equal(atividadeHerdada({ ativo: true, de: 111 }, 999, () => true), false)
})

test("no arranque, até o próprio pid é herança (instância nova, sem testemunhas)", () => {
  assert.equal(atividadeHerdada({ ativo: true, de: 999 }, 999, () => true), true)
})

test("canal parado não é herança", () => {
  assert.equal(atividadeHerdada({ ativo: false, de: 111 }, 999, () => false), false)
})

test("ativo sem dono declarado é mentira — limpa-se", () => {
  assert.equal(atividadeHerdada({ ativo: true }, 999, () => true), true)
  assert.equal(atividadeHerdada({ ativo: true, de: "x" }, 999, () => true), true)
})

test("lixo não rebenta", () => {
  assert.equal(atividadeHerdada(null, 1, () => true), false)
  assert.equal(atividadeHerdada("texto", 1, () => true), false)
  assert.equal(atividadeHerdada({}, 1, () => true), false)
})

test("o canal parado mantém forma e dono", () => {
  const c = atividadeParada("ses_A", 42, "09:00:00")
  assert.deepEqual(c, { ativo: false, o_que: "", ts: "09:00:00", sessao: "ses_A", de: 42 })
})
