// correr.mjs — UM comando para provar o plugin inteiro (2026-10-28).
//
//   node .opencode/testes_plugin/correr.mjs
//
// Porque existe: os módulos do plugin importam-se **sem extensão** (`./canais`),
// como o opencode (Bun) exige. O `node --test` sozinho não resolve isso, e andar
// a colar `--import` + `--test-force-exit` à mão é a maneira mais fácil de um dia
// correr os testes sem a rede de segurança e não dar por isso.
//
// ==Um comando, todos os ficheiros, exit != 0 se algo cair.== A lista é lida do
// disco, não escrita à mão: um teste novo entra sozinho.
import { readdirSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const aqui = dirname(fileURLToPath(import.meta.url))
const raiz = resolve(aqui, "../..")
const pastaPlugin = join(raiz, ".opencode", "plugin")

const testes = [
  ...readdirSync(pastaPlugin)
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => join(pastaPlugin, f)),
  ...readdirSync(aqui)
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => join(aqui, f)),
]
  // O `node --test` no Windows não aceita `C:\...` como URL de módulo; relativo
  // resolve-se contra o `cwd` que já é a raiz. ==Sem isto, tudo cai com um erro
  // de esquema que não tem nada a ver com o código.==
  .map((f) => relative(raiz, f))
  .sort()

if (!testes.length) {
  console.error("nenhum teste encontrado — isto não é sucesso, é ausência")
  process.exit(1)
}

console.log(`Raven · provas do plugin: ${testes.length} ficheiro(s)\n`)

const r = spawnSync(
  process.execPath,
  [
    "--import",
    pathToFileURL(join(aqui, "resolver_ts.mjs")).href,
    "--test",
    // O visor arranca `setInterval` (o bater do coração dos canais). Sem isto,
    // o processo fica preso à espera de si próprio e a prova nunca fecha.
    "--test-force-exit",
    ...testes,
  ],
  { stdio: "inherit", cwd: raiz },
)

process.exit(r.status ?? 1)
