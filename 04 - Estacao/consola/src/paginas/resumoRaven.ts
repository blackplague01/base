/**
 * O RESUMO DO ALTAR — a leitura honesta da telemetria da Raven (2026-10-28).
 *
 * Origem: o Criador perguntou «a página informa o estado correcto?» e a resposta
 * era não — durante os primeiros segundos (o VRM tem 20 MB) o altar afirmava
 * `Nível 0`, `0 marcos`, `Homeostase 100%` e «sem caderneta em disco». Nada
 * disso era medido: era o valor inicial de um `useState`, vestido de medida.
 *
 * A regra é a mesma do `diagnostico.ts`: ==sem medida, sem número.==
 * Um campo ausente é `null` — a página mostra «—», nunca zero nem 100%.
 * Se o hub não responder, o resumo não finge saúde: fica sem medida ou guarda
 * a última medida verdadeira, e o `idade_dias` diz ao altar que ela envelheceu.
 *
 * Puro de propósito: sem React, sem rede — testável com `node --test`.
 */

export type Resumo = {
  /** Nº de gestos no manifesto. `null` = o manifesto não foi lido. */
  gestos: number | null
  /** Soma dos usos de todos os gestos. `null` = idem. */
  execucoes: number | null
  lucidez: number | null
  /** A derivada do insight é um delta positivo; ausente lê-se 0 sem vergonha. */
  derivada: number
  afinidade: number | null
  marcos: number | null
  idade: number | null
  integridade: number | null
  estadoVital: string | null
  iniciativasVivas: number | null
}

/** O altar antes de haver uma única medida. Nada aqui é um zero: é ausência. */
export const SEM_MEDIDA: Resumo = {
  gestos: null,
  execucoes: null,
  lucidez: null,
  derivada: 0,
  afinidade: null,
  marcos: null,
  idade: null,
  integridade: null,
  estadoVital: null,
  iniciativasVivas: null,
}

/** Número ou `null`. Ao contrário de `Number(x)`, o vazio NÃO vira zero. */
export function numero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null
  const n = typeof valor === "number" ? valor : Number(valor)
  return Number.isFinite(n) ? n : null
}

/** O valor para a tela: `—` quando não houve medida. */
export function mostrar(valor: number | null): string {
  return valor === null ? "—" : String(valor)
}

/** A largura de uma barra: uma medida ausente não enche nada. */
export function barra(valor: number | null): number {
  if (valor === null) return 0
  return Math.max(5, Math.min(100, valor))
}

/** A frescura da caderneta — e o silêncio quando não se sabe. */
export function frescura(idade: number | null): string {
  if (idade === null) return "sem medida"
  if (idade < 1) return "atualizada hoje"
  return `parada há ${idade.toFixed(0)} dia(s)`
}

type CorpoResposta = { catalogo?: Record<string, { usos?: number } | undefined> }
type EvoResposta = {
  evolucao?: Record<string, unknown>
  evolucao_real?: Record<string, unknown>
  marcos?: unknown
  idade_dias?: unknown
  insight_derivado?: unknown
}

/**
 * Traduz as duas respostas do hub num `Resumo`.
 *
 * Cada metade é medida por si: se o manifesto falhou mas a caderneta respondeu,
 * os gestos ficam `null` e a lucidez é verdadeira. Não se derruba o que se sabe
 * por causa do que se perdeu — nem se inventa o que não se leu.
 */
export function resumoDe(corpo: unknown, resposta: unknown): Resumo {
  const semCorpo =
    corpo === null || typeof corpo !== "object"
  const semEvo = resposta === null || typeof resposta !== "object"

  const resumo: Resumo = { ...SEM_MEDIDA }

  if (!semCorpo) {
    // O cast alargava o tipo para incluir `undefined`; o `?? {}` já estava
    // aplicado ao valor, mas não ao TIPO — daí o `Object.keys` recusar.
    const catalogo = ((corpo as CorpoResposta).catalogo ?? {}) as NonNullable<CorpoResposta["catalogo"]>
    const chaves = Object.keys(catalogo)
    let usos = 0
    for (const chave of chaves) usos += numero(catalogo?.[chave]?.usos) ?? 0
    resumo.gestos = chaves.length
    resumo.execucoes = usos
  }

  if (!semEvo) {
    const evo = resposta as EvoResposta
    const evolucao = (evo.evolucao ?? {}) as Record<string, unknown>
    const evoReal = (evo.evolucao_real ?? {}) as Record<string, unknown>
    const homeo = (evoReal.homeostase ?? {}) as Record<string, unknown>
    const von = (evoReal.vontade ?? {}) as { iniciativas?: Array<{ estado?: string } | undefined> }

    resumo.lucidez = numero(evolucao.insight_level)
    resumo.derivada = numero(evo.insight_derivado) ?? 0
    resumo.afinidade = numero(evolucao.affinity_points)
    resumo.marcos = numero(evo.marcos)
    resumo.idade = numero(evo.idade_dias)
    resumo.integridade = numero(homeo.integridade)
    resumo.estadoVital =
      typeof homeo.estado_vital === "string" && homeo.estado_vital.trim() !== ""
        ? homeo.estado_vital
        : null
    resumo.iniciativasVivas = Array.isArray(von.iniciativas)
      ? von.iniciativas.filter((i) => i?.estado === "viva" || i?.estado === "em_sandbox").length
      : null
  }

  return resumo
}

/** Houve pelo menos uma medida? Serve para o altar não pintar zeros. */
export function temMedida(r: Resumo): boolean {
  return (
    r.gestos !== null ||
    r.lucidez !== null ||
    r.afinidade !== null ||
    r.marcos !== null ||
    r.integridade !== null
  )
}
