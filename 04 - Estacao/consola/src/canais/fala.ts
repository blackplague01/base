// ───────────────────────────────────────────────────────────────────────────
//  FALA — as contas puras do texto que a Raven diz
//
//  Tudo o que aqui está é PURO (sem DOM, sem áudio): por isso pode ser
//  testado fora do browser e reutilizado pelo TTS e pela consola.
//
//  Duas limpezas, dois destinos:
//   - `limparParaVoz`  → o que é DITO (sem tags, sem marcação, sem símbolos)
//   - o `texto` cru    → o que é EXIBIDO (o chat trata do Markdown)
//
//  E duas formas de cortar em frases:
//   - `dividirFrases`  → frases completas + resto (para a fala em fluxo)
//   - `picarEmFrases`  → pedaços de tamanho fixo (o Kokoro trunca aos 800)
// ───────────────────────────────────────────────────────────────────────────

/** Tira a marcação de prosa do Palácio para a voz não a ler como símbolos:
 *  `**termo**`, `==frase==`, `[[wikilink|texto]]`, títulos `#` e blocos `` ` ``. */
export function limparParaVoz(texto: string): string {
  return texto
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2") // [[alvo|texto]] -> texto
    .replace(/\[\[([^\]]+)\]\]/g, "$1") // [[alvo]] -> alvo
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1") // código inline/bloco -> conteúdo
    .replace(/[*_~=]/g, "") // ênfase e destaque (==frase==)
    .replace(/^\s{0,3}#{1,6}\s*/gm, "") // títulos
    .replace(/^\s*>\s?/gm, "") // citações
    .replace(/\|/g, " ") // tabelas
    .replace(/\[[^\]]*\]/g, " ") // [INTENCAO:x], [SOUND:x], [ANIM:x]
    .replace(/\s+/g, " ")
    .trim()
}

/** A FALA EM CADEIA: o Kokoro não sintetiza além dos 800 caracteres, então
 *  picamos a resposta em frases curtas. Agrupa até `limite` caracteres, mantém a
 *  pontuação e ==nunca corta a meio de uma palavra==. */
export function picarEmFrases(texto: string, limite = 380): string[] {
  const limpo = texto.replace(/\s+/g, " ").trim()
  if (!limpo) return []
  const blocos = limpo.match(/[^.!?…;:]+[.!?…;:]*/g) || [limpo]
  const frases: string[] = []
  let atual = ""
  const empurrar = (s: string) => {
    const t = s.trim()
    if (t) frases.push(t)
  }
  for (const bloco of blocos) {
    const p = bloco.trim()
    if (!p) continue
    if (p.length > limite) {
      // Bloco sozinho já excede o limite: parte por palavras (nunca a meio).
      empurrar(atual)
      atual = ""
      let parte = ""
      for (const palavra of p.split(" ")) {
        if (parte && parte.length + 1 + palavra.length > limite) {
          empurrar(parte)
          parte = palavra
        } else {
          parte = parte ? `${parte} ${palavra}` : palavra
        }
      }
      atual = parte
      continue
    }
    if (atual && atual.length + 1 + p.length > limite) {
      empurrar(atual)
      atual = p
    } else {
      atual = atual ? `${atual} ${p}` : p
    }
  }
  empurrar(atual)
  return frases
}

/** Separa frases completas do resto — para a fala em fluxo começar cedo. */
export function dividirFrases(texto: string): { completas: string[]; resto: string } {
  const limpo = texto.replace(/\s+/g, " ").trim()
  if (!limpo) return { completas: [], resto: "" }

  const completas: string[] = []
  const re = /[^.!?…]+[.!?…]+["')\]]?\s*/g
  let achado: RegExpExecArray | null
  let fim = 0
  while ((achado = re.exec(limpo))) {
    const frase = achado[0].trim()
    if (frase) completas.push(frase)
    fim = re.lastIndex
  }
  return { completas, resto: limpo.slice(fim).trim() }
}

/** Normaliza para comparar textos (minúsculas, só letras e números). */
export function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}
