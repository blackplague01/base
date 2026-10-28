// Guarda das FICHAS DO PALÁCIO — o que o digest lê tem de ser legível.
//   node --test src/cara/avatar/fichas.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. Cada ficha em `01 - Raven/memoria/gestos/` tem o cabeçalho `# Gesto: <id>`.
// 2. Não há `\n` literais (o bug do hub que escrevia a ficha numa só linha).
// 3. Nenhuma linha é absurda (uma ficha numa linha só tem milhares de chars).
// 4. Os sete campos do padrão estão presentes (Identificador, Ficheiro, Origem,
//    Intenção, Gatilhos, Tag de Evocação, Duração/Bytes).
//
// A pasta do Palácio vive FORA do repo da consola: quando não existe (CI, outra
// máquina), o teste salta — nunca falha por ausência da casa.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const PASTA_GESTOS = resolve(__dirname, "../../../../../01 - Raven/memoria/gestos")

const CAMPOS = [
  "Identificador:",
  "Ficheiro:",
  "Origem:",
  "Intenção / Significado:",
  "Gatilhos de Conversa:",
  "Tag de Evocação:",
] as const

// Documentação da pasta (não são fichas de gesto): ficam fora da varredura.
const DOCUMENTACAO = new Set(["catalogo_gestos.md", "posturas.md", "corpo_vivo.md"])

function fichas(): string[] {
  if (!existsSync(PASTA_GESTOS)) return []
  return readdirSync(PASTA_GESTOS).filter((f) => f.endsWith(".md") && !DOCUMENTACAO.has(f))
}

test("as fichas do Palácio existem e são legíveis", (t) => {
  const lista = fichas()
  if (lista.length === 0) {
    t.skip(`sem Palácio em ${PASTA_GESTOS}`)
    return
  }
  assert.ok(lista.length > 0)
})

test("nenhuma ficha tem '\\n' literais (bug do hub: ficha numa só linha)", (t) => {
  const lista = fichas()
  if (lista.length === 0) return t.skip("sem Palácio")
  for (const nome of lista) {
    const texto = readFileSync(resolve(PASTA_GESTOS, nome), "utf-8")
    // Code spans podem CITAR o bug (`\n`); o defeito é a sequência crua no corpo.
    const semCodigo = texto.replace(/`[^`]*`/g, "")
    assert.ok(
      !semCodigo.includes("\\n"),
      `${nome}: contém '\\n' literais — o hub gravou a ficha numa só linha`,
    )
  }
})

test("nenhuma linha de ficha é absurda (>400 chars)", (t) => {
  const lista = fichas()
  if (lista.length === 0) return t.skip("sem Palácio")
  for (const nome of lista) {
    const texto = readFileSync(resolve(PASTA_GESTOS, nome), "utf-8")
    for (const [i, linha] of texto.split("\n").entries()) {
      assert.ok(
        linha.length <= 400,
        `${nome}:${i + 1} tem ${linha.length} chars — uma ficha deve ter quebras reais`,
      )
    }
  }
})

test("cada ficha tem cabeçalho e os campos do padrão", (t) => {
  const lista = fichas()
  if (lista.length === 0) return t.skip("sem Palácio")
  for (const nome of lista) {
    const texto = readFileSync(resolve(PASTA_GESTOS, nome), "utf-8")
    const id = nome.replace(/\.md$/, "")
    assert.match(texto, new RegExp(`^# Gesto: ${id}\\b`, "m"), `${nome}: falta o cabeçalho '# Gesto: ${id}'`)
    for (const campo of CAMPOS) {
      assert.ok(texto.includes(campo), `${nome}: falta o campo '${campo}'`)
    }
    // Duração/Bytes: o padrão pede um dos dois (curada → duração; aprendida → bytes).
    assert.ok(
      texto.includes("Duração:") || texto.includes("Bytes:"),
      `${nome}: falta Duração ou Bytes`,
    )
  }
})
