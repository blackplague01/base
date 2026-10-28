// resolver_ts.mjs — o carregador que deixa o `node --test` ler o plugin REAL.
//
// O `visor_raven.ts` importa `./espelho_corpo` e `./canal_atividade` **sem
// extensão** — é o que o opencode (Bun) aceita. O Node em ESM puro não: rebenta
// com ERR_MODULE_NOT_FOUND.
//
// Em vez de mudar o monolito só para o poder testar (mexer no import de um
// ficheiro que carrega ao arrancar é risco sem ganho), este hook resolve o que
// falta: se `./x` não existir, tenta `./x.ts`. ==O visor fica intocado e passa a
// ser importável.==
import { registerHooks } from "node:module"
import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (erro) {
      const relativo = specifier.startsWith(".")
      const semTs = !specifier.endsWith(".ts") && !specifier.endsWith(".mjs") && !specifier.endsWith(".js")
      if (relativo && semTs && context.parentURL) {
        const candidato = new URL(`${specifier}.ts`, context.parentURL)
        if (existsSync(fileURLToPath(candidato))) {
          return { url: candidato.href, shortCircuit: true }
        }
      }
      throw erro
    }
  },
})
