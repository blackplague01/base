// Testes de integridade do catálogo de gestos e ficheiros .vrma.
//   node --test src/cara/avatar/catalogo.test.ts   (ou: npm run test)
//
// O que se prova aqui:
// 1. catalogo.json é um JSON válido e não está vazio.
// 2. Todos os IDs seguem o padrão canónico /^[a-z0-9_]+$/.
// 3. Todo URL aponta para um .vrma existente fisicamente no disco com header glTF válido.
// 4. Todo gesto tem métricas de telemetria válidas (usos >= 0, maestria entre 1 e 4).
// 5. Zero órfãos: não existe nenhum .vrma no disco que não esteja registado no catálogo.
// 6. Zero duplicatas: nenhum par de ficheiros .vrma tem SHA-256 idêntico.
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { createHash } from "node:crypto"

const __dirname = dirname(fileURLToPath(import.meta.url))
const PASTA_ANIMS = resolve(__dirname, "../../../public/assets/anims")
const FICHEIRO_CATALOGO = resolve(PASTA_ANIMS, "catalogo.json")

interface EntradaGesto {
  url: string
  duracao: number
  hold: number
  origem?: string
  intencao: string
  gatilhos: string
  ts?: string
  usos?: number
  maestria?: number
  ultimo_uso?: string | null
}

function lerCatalogo(): Record<string, EntradaGesto> {
  assert.ok(existsSync(FICHEIRO_CATALOGO), `catalogo.json não encontrado em ${FICHEIRO_CATALOGO}`)
  const conteudo = readFileSync(FICHEIRO_CATALOGO, "utf-8")
  const dados = JSON.parse(conteudo) as Record<string, EntradaGesto>
  assert.ok(typeof dados === "object" && dados !== null, "catalogo.json tem de ser um objeto")
  return dados
}

test("catalogo.json existe e contém gestos registados", () => {
  const catalogo = lerCatalogo()
  const chaves = Object.keys(catalogo)
  assert.ok(chaves.length > 0, "O catálogo não pode estar vazio")
})

test("todas as chaves do catálogo seguem snake_case estrito", () => {
  const catalogo = lerCatalogo()
  const regexId = /^[a-z0-9_]+$/
  for (const chave of Object.keys(catalogo)) {
    assert.match(
      chave,
      regexId,
      `Chave '${chave}' inválida. Deve conter apenas letras minúsculas, dígitos e sublinhados`,
    )
  }
})

test("todas as entradas têm campos obrigatórios válidos e telemetria íntegra", () => {
  const catalogo = lerCatalogo()
  for (const [chave, entrada] of Object.entries(catalogo)) {
    assert.ok(entrada.url, `${chave}: campo 'url' é obrigatório`)
    assert.ok(entrada.url.startsWith("/assets/anims/"), `${chave}: url deve começar com /assets/anims/`)
    assert.ok(entrada.url.endsWith(".vrma"), `${chave}: url deve ter extensão .vrma`)

    assert.ok(typeof entrada.duracao === "number" && entrada.duracao > 0, `${chave}: duracao deve ser número positivo`)
    assert.ok(typeof entrada.hold === "number" && entrada.hold >= 0, `${chave}: hold deve ser número não negativo`)
    assert.ok(typeof entrada.intencao === "string" && entrada.intencao.trim().length > 0, `${chave}: intencao não pode estar vazia`)
    assert.ok(typeof entrada.gatilhos === "string" && entrada.gatilhos.trim().length > 0, `${chave}: gatilhos não pode estar vazio`)

    // Telemetria (usos, maestria, ultimo_uso)
    if (entrada.usos !== undefined) {
      assert.ok(Number.isInteger(entrada.usos) && entrada.usos >= 0, `${chave}: usos deve ser inteiro >= 0`)
    }
    if (entrada.maestria !== undefined) {
      assert.ok(
        Number.isInteger(entrada.maestria) && entrada.maestria >= 1 && entrada.maestria <= 4,
        `${chave}: maestria deve ser nível 1, 2, 3 ou 4`,
      )
    }
    if (entrada.ultimo_uso !== undefined && entrada.ultimo_uso !== null) {
      assert.ok(typeof entrada.ultimo_uso === "string", `${chave}: ultimo_uso deve ser string ISO ou null`)
    }
  }
})

test("cada url no catálogo aponta para um ficheiro .vrma existente e válido em disco", () => {
  const catalogo = lerCatalogo()
  for (const [chave, entrada] of Object.entries(catalogo)) {
    const nomeFicheiro = entrada.url.replace(/^\/assets\/anims\//, "")
    const caminhoFisico = resolve(PASTA_ANIMS, nomeFicheiro)

    assert.ok(
      existsSync(caminhoFisico),
      `Gesto '${chave}' aponta para ficheiro inexistente: ${caminhoFisico} (url: ${entrada.url})`,
    )

    const st = statSync(caminhoFisico)
    assert.ok(st.size > 1024, `Ficheiro ${nomeFicheiro} tem tamanho suspeito (${st.size} bytes)`)

    // Validar cabeçalho mágico glTF ('glTF' = 0x46546C67)
    const fd = readFileSync(caminhoFisico)
    const magic = fd.subarray(0, 4).toString("ascii")
    assert.equal(magic, "glTF", `Ficheiro ${nomeFicheiro} não possui assinatura binária glTF válida`)
  }
})

test("detector de ficheiros órfãos: todo .vrma na pasta deve estar catalogado", () => {
  const catalogo = lerCatalogo()
  const urlsCatalogadas = new Set(
    Object.values(catalogo).map((g) => g.url.replace(/^\/assets\/anims\//, "")),
  )

  const ficheirosNaPasta = readdirSync(PASTA_ANIMS)
  const ficheirosVrma = ficheirosNaPasta.filter((f) => f.endsWith(".vrma"))

  for (const vrma of ficheirosVrma) {
    assert.ok(
      urlsCatalogadas.has(vrma),
      `Ficheiro órfão encontrado em public/assets/anims/${vrma} sem registo no catalogo.json`,
    )
  }
})

test("detector de duplicatas: nenhum par de ficheiros .vrma partilha o mesmo hash SHA-256", () => {
  const ficheirosNaPasta = readdirSync(PASTA_ANIMS)
  const ficheirosVrma = ficheirosNaPasta.filter((f) => f.endsWith(".vrma"))

  const hashes: Map<string, string> = new Map() // hash -> nome do ficheiro

  for (const vrma of ficheirosVrma) {
    const conteudo = readFileSync(resolve(PASTA_ANIMS, vrma))
    const hash = createHash("sha256").update(conteudo).digest("hex")

    const duplicadoCom = hashes.get(hash)
    assert.ok(
      !duplicadoCom,
      `Ficheiro duplicado detetado: '${vrma}' tem hash SHA-256 idêntico a '${duplicadoCom}' (${hash})`,
    )
    hashes.set(hash, vrma)
  }
})
