/**
 * A RECUSA EXPLICADA — Fase 2 da R1 (2026-10-28).
 *
 * Origem: o `--list` do `JustVugg/colibri` não diz «não cabe» — diz **porque** não
 * cabe, modelo a modelo. A nossa versão resolve o pior silêncio da consola: se a
 * Raven emite `[ANIM:<id>]` e o id não existe, ==o corpo não se move e ninguém
 * sabe porquê==. Não há rede de segurança, não há fallback, não há aviso.
 *
 * Este módulo não escolhe nada por ninguém — a regra de 24/10 mantém-se («nenhuma
 * regra automática escolhe por mim»). Ele só **informa**: qual foi o id, por que
 * razão morreu, e qual seria o gesto mais próximo se houver.
 *
 * Puro de propósito: sem React, sem rede, sem áudio — testável com `node --test`.
 */

export type MotivoRecusa = "manifesto_ausente" | "desconhecido" | "clip_falhou"

export type Recusa = {
  /** O id que o corpo pediu, já normalizado. */
  id: string
  motivo: MotivoRecusa
  /** A razão em português, para se ler num painel. */
  texto: string
  /** O gesto mais próximo do manifesto, ou `null` quando não há parecido. */
  sugestao: string | null
}

export type ContextoCorpo = {
  /** O manifesto (`catalogo.json`) chegou alguma vez nesta sessão? */
  manifestoCarregado: boolean
  /** Os ids que o corpo conhece (o que `gestosDisponiveis` tem). */
  disponiveis: readonly string[]
  /** Os gestos resolvidos em código, sem ficheiro `.vrma`. */
  procedurais?: readonly string[]
  /** Os ids cujo `.vrma` falhou a carregar nesta sessão. */
  falhados?: readonly string[]
}

/** Minúsculas, sem espaços nas pontas, sem acentos — a forma em que o corpo compara. */
export function normalizarId(id: unknown): string {
  if (typeof id !== "string") return ""
  return id
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_")
}

/** Distância de Levenshtein, só para sugerir — nunca para decidir. */
function distancia(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const atual = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1
      atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + custo)
    }
    anterior = atual
  }
  return anterior[b.length]
}

/**
 * O gesto mais parecido do manifesto: primeiro por prefixo (3+ letras), depois
 * por distância curta. ==Uma sugestão não é uma substituição== — quem decide é
 * sempre quem fala.
 */
export function sugerir(id: string, candidatos: readonly string[]): string | null {
  const alvo = normalizarId(id)
  if (!alvo || candidatos.length === 0) return null
  const limpos = candidatos.map(normalizarId).filter((c) => c.length > 0)

  const porPrefixo = limpos
    .filter((c) => {
      const minimo = Math.min(3, alvo.length)
      return alvo.length >= minimo && c.length >= minimo && (c.startsWith(alvo) || alvo.startsWith(c))
    })
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
  if (porPrefixo.length > 0) return porPrefixo[0]

  const porDistancia = limpos
    .map((c) => ({ c, d: distancia(alvo, c) }))
    .filter((x) => x.d <= 2 && x.d > 0)
    .sort((a, b) => a.d - b.d || a.c.localeCompare(b.c))
  return porDistancia.length > 0 ? porDistancia[0].c : null
}

/**
 * A pergunta inteira: «este gesto vai tocar? se não, porquê?»
 *
 * Devolve `null` quando toca (ou quando não havia gesto nenhum para tocar — o
 * corpo parado também fala, e isso não é uma falha).
 */
export function explicarRecusa(id: unknown, contexto: ContextoCorpo): Recusa | null {
  const alvo = normalizarId(id)
  if (!alvo) return null

  const procedurais = (contexto.procedurais ?? []).map(normalizarId)
  const disponiveis = contexto.disponiveis.map(normalizarId)
  const falhados = (contexto.falhados ?? []).map(normalizarId)

  const eProcedural = procedurais.includes(alvo)
  const estaNoManifesto = disponiveis.includes(alvo)

  if (falhados.includes(alvo)) {
    return {
      id: alvo,
      motivo: "clip_falhou",
      texto: "está no manifesto, mas o clip não carregou",
      sugestao: null,
    }
  }

  if (eProcedural || estaNoManifesto) return null

  if (!contexto.manifestoCarregado) {
    return {
      id: alvo,
      motivo: "manifesto_ausente",
      texto: "o manifesto do corpo não chegou — só os clips fixos respondem",
      sugestao: null,
    }
  }

  return {
    id: alvo,
    motivo: "desconhecido",
    texto: "não está no manifesto do corpo",
    sugestao: sugerir(alvo, [...disponiveis, ...procedurais]),
  }
}
