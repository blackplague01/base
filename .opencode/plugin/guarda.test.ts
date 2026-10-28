// guarda.test.ts — a fechadura provada (2026-10-28).
//   node .opencode/testes_plugin/correr.mjs
//
// O que se prova: que a guarda lê as regras do FICHEIRO REAL (não de uma cópia
// que envelhece), que uma zona livre passa, que o núcleo fecha, que o prefixo
// não engana (`paginas2` não é `paginas/`), e que o interruptor do Criador
// funciona.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import {
  avaliarEscrita,
  caminhoDasZonas,
  caminhosDoPedido,
  carregarZonas,
  interpretarTupla,
  interpretarZonas,
  modoDaGuarda,
  normalizar,
  registarRecusa,
  veredicto,
} from "./guarda.ts"

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const fonteReal = readFileSync(caminhoDasZonas(raiz), "utf8")
const zonas = interpretarZonas(fonteReal)

test("as regras vêm do evolucao.py real, não de uma cópia", () => {
  assert.ok(zonas, "não consegui ler as zonas do ficheiro que as define")
  assert.equal(zonas!.livres.length, 5)
  assert.equal(zonas!.protegidas.length, 5)
  assert.ok(zonas!.livres.includes("04 - Estacao/consola/src/paginas/"))
  assert.ok(zonas!.protegidas.includes("04 - Estacao/visor/servidor.py"))
})

test("uma tupla ausente devolve null em vez de inventar lista vazia", () => {
  assert.equal(interpretarTupla("nada aqui", "SANDBOX_ZONAS_LIVRES"), null)
  assert.deepEqual(interpretarTupla('X = (\n  "a",\n  "b",\n)', "X"), ["a", "b"])
})

test("zona livre passa", () => {
  const v = avaliarEscrita("04 - Estacao/consola/src/paginas/Diagnostico.tsx", zonas, raiz)
  assert.equal(v.permitido, true)
  assert.equal(v.zona, "livre")
})

test("ficheiro exacto da zona livre passa (index.css)", () => {
  assert.equal(avaliarEscrita("04 - Estacao/consola/src/index.css", zonas, raiz).permitido, true)
})

test("o núcleo protegido fecha: servidor.py", () => {
  const v = avaliarEscrita("04 - Estacao/visor/servidor.py", zonas, raiz)
  assert.equal(v.permitido, false)
  assert.equal(v.zona, "protegida")
  assert.match(v.motivo, /NÚCLEO PROTEGIDO/)
})

test("o núcleo protegido fecha: loja.ts e a memória do Palácio", () => {
  assert.equal(avaliarEscrita("04 - Estacao/consola/src/estado/loja.ts", zonas, raiz).permitido, false)
  assert.equal(avaliarEscrita("01 - Raven/memoria/raven_diario.md", zonas, raiz).permitido, false)
  assert.equal(avaliarEscrita("AGENTS.md", zonas, raiz).permitido, false)
})

test("fora de zona livre fecha — mesmo não sendo núcleo", () => {
  const v = avaliarEscrita("04 - Estacao/consola/src/App.tsx", zonas, raiz)
  assert.equal(v.permitido, false)
  assert.equal(v.zona, "fora")
  assert.match(v.motivo, /fora das zonas livres/)
})

test("o prefixo não engana: paginas2 não é paginas/", () => {
  assert.equal(avaliarEscrita("04 - Estacao/consola/src/paginas2/x.ts", zonas, raiz).permitido, false)
  assert.equal(avaliarEscrita("04 - Estacao/consola/src/caravana/x.ts", zonas, raiz).permitido, false)
})

test("caminho absoluto do Windows normaliza antes de decidir", () => {
  const absoluto = "C:\\Users\\marcu\\Raven\\04 - Estacao\\consola\\src\\paginas\\RavenPagina.tsx"
  assert.equal(avaliarEscrita(absoluto, zonas, raiz).permitido, true)
  assert.equal(
    avaliarEscrita("C:\\Users\\marcu\\Raven\\04 - Estacao\\visor\\servidor.py", zonas, raiz).permitido,
    false,
  )
})

test("normalizar remove raiz, barras finais e maiúsculas", () => {
  assert.equal(normalizar("C:\\Users\\Marcu\\Raven\\AGENTS.md", raiz), "agents.md")
  assert.equal(normalizar("./04 - Estacao/visor/servidor.py", raiz), "04 - estacao/visor/servidor.py")
  assert.equal(normalizar("04 - Estacao/consola/src/cara/", raiz), "04 - estacao/consola/src/cara")
})

test("ferramenta de leitura não interessa à guarda", () => {
  assert.deepEqual(caminhosDoPedido("read", { filePath: "AGENTS.md" }), [])
  assert.deepEqual(caminhosDoPedido("grep", { path: "AGENTS.md" }), [])
  assert.deepEqual(caminhosDoPedido("write", { filePath: "AGENTS.md" }), ["AGENTS.md"])
})

test("um patch com dois ficheiros é recusado se UM for protegido", () => {
  const patch = [
    "*** Begin Patch",
    "*** Update File: 04 - Estacao/consola/src/paginas/Admin.tsx",
    "*** Update File: 04 - Estacao/visor/servidor.py",
    "*** End Patch",
  ].join("\n")
  const v = veredicto("patch", { patchText: patch }, zonas, raiz)
  assert.ok(v, "devia recusar por causa do servidor.py")
  assert.equal(v!.zona, "protegida")
})

test("um patch só em zona livre passa", () => {
  const patch = "*** Update File: 04 - Estacao/consola/src/paineis/ChatPainel.tsx"
  assert.equal(veredicto("patch", { patchText: patch }, zonas, raiz), null)
})

test("o interruptor do Criador desliga a guarda", () => {
  const bloqueado = veredicto("write", { filePath: "AGENTS.md" }, zonas, raiz, {})
  assert.ok(bloqueado, "sem interruptor devia fechar")
  assert.equal(veredicto("write", { filePath: "AGENTS.md" }, zonas, raiz, { RAVEN_GUARDA: "off" }), null)
})

test("guarda cega deixa passar e diz que está cega", () => {
  const v = avaliarEscrita("AGENTS.md", null, raiz)
  assert.equal(v.permitido, true)
  assert.equal(v.zona, "cega")
  assert.match(v.motivo, /guarda sem regras/)
})

test("carregarZonas lê do disco e cai para null sem ficheiro", () => {
  assert.ok(carregarZonas(raiz))
  assert.equal(carregarZonas(resolve(raiz, "pasta_que_nao_existe")), null)
})

test("escrita nova dentro de zona livre passa", () => {
  assert.equal(avaliarEscrita("04 - Estacao/consola/src/cara/nova_expressao.ts", zonas, raiz).permitido, true)
})

test("o modo é escolha do Criador: omissão é sombra, `on` arma, `off` desliga", () => {
  assert.equal(modoDaGuarda({}), "sombra")
  assert.equal(modoDaGuarda({ RAVEN_GUARDA: "on" }), "armada")
  assert.equal(modoDaGuarda({ RAVEN_GUARDA: "1" }), "armada")
  assert.equal(modoDaGuarda({ RAVEN_GUARDA: "armada" }), "armada")
  assert.equal(modoDaGuarda({ RAVEN_GUARDA: "off" }), "off")
  assert.equal(modoDaGuarda({ RAVEN_GUARDA: "talvez" }), "sombra")
})

test("o registo soma e não cresce sem tecto", () => {
  const v = avaliarEscrita("AGENTS.md", zonas, raiz)
  let r = registarRecusa(null, v, "2026-10-28T18:00:00", "sombra")
  assert.equal(r.recusadas, 1)
  assert.equal(r.ultimas.length, 1)
  assert.equal(r.ultimas[0].zona, "protegida")
  for (let i = 0; i < 30; i++) r = registarRecusa(r, v, `2026-10-28T18:00:${i}`, "sombra")
  assert.equal(r.recusadas, 31)
  assert.equal(r.ultimas.length, 20)
  assert.equal(r.ultimas[0].ts, "2026-10-28T18:00:29")
})

test("um registo torto não derruba a guarda", () => {
  const v = avaliarEscrita("AGENTS.md", zonas, raiz)
  const r = registarRecusa("lixo", v, "agora", "armada")
  assert.equal(r.recusadas, 1)
  assert.equal(r.modo, "armada")
})
