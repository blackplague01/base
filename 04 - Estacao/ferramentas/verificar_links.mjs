// ─────────────────────────────────────────────────────────────────────────────
//  VERIFICADOR DE LINKS DO VAULT — a prova da F2 (organizar antes do commit)
//
//  Varre todas as notas `.md` do RAVEN_HOME e confirma duas coisas:
//    1. os links de caminho (`[texto](ficheiro.md)`, `file:///...`) apontam para
//       ficheiros que EXISTEM (relativo à nota, nunca ao cwd);
//    2. os wikilinks (`[[nota]]`) têm uma nota ou anexo com esse nome EM QUALQUER
//       lugar do vault — incluindo o arquivo morto (==o que está arquivado não
//       está perdido==) e as imagens das notas (`img/`).
//
//  O que NÃO conta como quebra (e é dito, não escondido):
//    • rotas internas da consola (`/palacio`, `#/admin`), URLs e âncoras puras;
//    • placeholders de doutrina (`[[alvo]]`, `[[nome]]`, `[[...]]`, `[[a]]`);
//    • referências EXTERNAS declaradas: um livro (`House of Leaves`) e nomes de
//      código do jogo (`narrativa_procedural`, `SanctumChestController`) — não são
//      notas do vault, e fingir que são seria pior;
//    • `node_modules`, `.venv`, `dist`, `.git`, `.obsidian` (código de terceiros).
//
//  Uso:
//    node "04 - Estacao/ferramentas/verificar_links.mjs"
//    node "04 - Estacao/ferramentas/verificar_links.mjs" --json
//
//  Saída: uma linha de veredicto; lista das quebras; exit 1 se houver alguma.
// ─────────────────────────────────────────────────────────────────────────────

import { readdirSync, readFileSync, statSync } from "node:fs"
import { basename, dirname, extname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")
const JSON_SAIDA = process.argv.includes("--json")

const IGNORAR_PASTA = /\\node_modules\\|\\\.git\\|\\dist\\|\\\.venv\\|\\\.obsidian\\/i
const PLACEHOLDER = /^(alvo|nome|texto|link|exemplo|\.\.\.?|…|\^|[a-z]|wikilinks?|wiki|ax[oó]nios?|arquivo|ficha_\.\.\.)$/i
// Referências que NÃO são notas (livro, nomes de código do jogo). Declaradas à mão.
const EXTERNOS = new Set(["house of leaves", "narrativa_procedural", "sanctumchestcontroller"])

/** Todo o vault: notas `.md` e anexos (para os `![[imagem.png]]`). */
function varrer(pasta, notas, anexos) {
  for (const e of readdirSync(pasta, { withFileTypes: true })) {
    const p = join(pasta, e.name)
    if (e.isDirectory()) {
      if (!IGNORAR_PASTA.test(p + "\\")) varrer(p, notas, anexos)
      continue
    }
    if (extname(e.name).toLowerCase() === ".md") notas.push(p)
    else anexos.add(e.name.toLowerCase())
  }
}

const notas = []
const anexos = new Set()
varrer(RAIZ, notas, anexos)

const nomes = new Set(notas.map((n) => basename(n, ".md").toLowerCase()))
const caminhosDeNota = new Set(
  notas.map((n) => relative(RAIZ, n).replace(/\\/g, "/").replace(/\.md$/i, "").toLowerCase()),
)

const caminhosQuebrados = []
const wikiQuebrados = []
let linksVistos = 0
let wikiVistos = 0

for (const nota of notas) {
  // ==CODIGO NAO E' LINK:== um exemplo dentro de ``` ``` nao se resolve no Obsidian.

  const texto = readFileSync(nota, "utf8").replace(/```[\s\S]*?```/g, "")
  const rel = relative(RAIZ, nota)

  for (const m of texto.matchAll(/\]\(([^)\s]+)\)/g)) {
    let alvo = m[1]
    if (/^(https?:|mailto:|tel:|data:|#)/i.test(alvo)) continue
    if (alvo.startsWith("/")) continue // rota da consola, não ficheiro
    linksVistos++

    let caminho = alvo.split("#")[0]
    if (/^file:\/\//i.test(caminho)) {
      caminho = decodeURIComponent(caminho.replace(/^file:\/\/\/?/i, ""))
    } else {
      caminho = decodeURI(caminho)
    }
    if (!caminho) continue

    const alvoAbs = /^[a-zA-Z]:[\\/]/.test(caminho)
      ? caminho
      : resolve(dirname(nota), caminho)

    let existe = false
    try {
      existe = statSync(alvoAbs).isFile()
    } catch {
      /* não existe */
    }
    // tolera outra extensão com o mesmo radical (PDF/imagem referidos pelo nome)
    if (!existe && !extname(alvoAbs)) {
      try {
        const dir = dirname(alvoAbs)
        const base = basename(alvoAbs)
        existe = readdirSync(dir).some((n) => basename(n, extname(n)) === base)
      } catch {
        /* sem pasta */
      }
    }
    if (!existe) caminhosQuebrados.push({ nota: rel, alvo: m[1] })
  }

  for (const m of texto.matchAll(/\[\[([^\]|#]+)/g)) {
    const bruto = m[1].trim().replace(/\\+$/, "") // `[[x\]]` = wikilink escapado
    const chave = bruto.toLowerCase().replace(/\.md$/, "")
    if (!chave || PLACEHOLDER.test(chave) || /["`<>]/.test(chave)) continue
    if (EXTERNOS.has(chave)) continue
    wikiVistos++
    const folha = chave.split("/").pop() ?? chave
    if (!nomes.has(chave) && !nomes.has(folha) && !caminhosDeNota.has(chave) && !anexos.has(chave)) {
      wikiQuebrados.push({ nota: rel, alvo: bruto })
    }
  }
}

const resultado = {
  notas: notas.length,
  anexos: anexos.size,
  linksDeCaminho: linksVistos,
  wikilinks: wikiVistos,
  caminhosQuebrados,
  wikiQuebrados,
  ok: caminhosQuebrados.length === 0 && wikiQuebrados.length === 0,
}

if (JSON_SAIDA) {
  console.log(JSON.stringify(resultado, null, 2))
} else {
  console.log(`notas=${resultado.notas} anexos=${resultado.anexos} links=${linksVistos} wikilinks=${wikiVistos}`)
  console.log(`caminhos_quebrados=${caminhosQuebrados.length} wiki_quebrados=${wikiQuebrados.length}`)
  for (const q of caminhosQuebrados) console.log(`  CAMINHO  ${q.nota}  ->  ${q.alvo}`)
  for (const q of wikiQuebrados) console.log(`  WIKI     ${q.nota}  ->  [[${q.alvo}]]`)
  console.log(resultado.ok ? "VEREDICTO: OK" : "VEREDICTO: FALHOU")
}

process.exit(resultado.ok ? 0 : 1)
