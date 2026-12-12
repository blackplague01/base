// Teste da combinatoria local do Goblin (sem LLM).
// Uso (raiz do repo): node scratch/test_resposta_local.mjs
import assert from 'node:assert/strict'

const mod = await import(
  new URL(
    '../04%20-%20Estacao/consola/atendimento/src/features/hoje/respostaLocal.ts',
    import.meta.url,
  ).href
)
const { criarSorteioSemRepetir, itemN, listarIdsCompacto, contarPlacar } = mod

// itemN: acordo singular/plural
assert.equal(itemN(1, 'vencida', 'vencidas'), '1 vencida')
assert.equal(itemN(3, 'vencida', 'vencidas'), '3 vencidas')
assert.equal(itemN(0, 'chamado aberto', 'chamados abertos'), '0 chamados abertos')

// listarIdsCompacto: intervalos de 3+ viram faixa; resto lista com "e"
assert.equal(listarIdsCompacto([]), '')
assert.equal(listarIdsCompacto([36]), '#36')
assert.equal(listarIdsCompacto([41, 36]), '#36 e #41')
assert.equal(listarIdsCompacto([81, 82, 83, 98]), '#81–#83 e #98')
assert.equal(listarIdsCompacto([1, 2, 4, 5, 9]), '#1–#2, #4–#5 e #9')
assert.equal(listarIdsCompacto([36, 41, 44, 46, 50, 52, 69]), '#36, #41, #44, #46, #50, #52 e #69')

// sorteio sem repetir a ultima escolha da mesma intencao
const memoria = new Map()
const fake = {
  getItem: (k) => memoria.get(k) ?? null,
  setItem: (k, v) => void memoria.set(k, v),
}
const sortear = criarSorteioSemRepetir(fake)
let anterior = ''
for (let i = 0; i < 40; i++) {
  const atual = sortear('teste', ['alpha', 'beta'])
  assert.notEqual(atual, anterior, `repetiu na volta ${i}`)
  anterior = atual
}
assert.equal(sortear('vazia', []), '')

// contarPlacar: texto ordenado Marcus/Raven/Mercurio + lider/empate
assert.deepEqual(contarPlacar({ Marcus: 9, Raven: 8, Mercurio: 6 }), {
  texto: 'Marcus 9 · Raven 8 · Mercúrio 6',
  lider: 'Marcus',
})
assert.equal(contarPlacar({ Marcus: 0, Raven: 5, Mercurio: 5 }).lider, null)
assert.equal(contarPlacar(undefined), null)
assert.equal(contarPlacar({ Marcus: 0, Raven: 0, Mercurio: 0 }).lider, null)

console.log('respostaLocal: todos os testes passaram')
