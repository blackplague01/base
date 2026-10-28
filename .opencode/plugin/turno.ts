// turno.ts — as decisões PURAS do canal de TURNOS (Fase 4b, 2026-10-28).
//
// A Fase 4 do plano (`plano-instrumentos-e-diagnostico-2026-10-28.md`) mede o
// turno por fases. A versão 4a faria isso DENTRO do `visor_raven.ts` — o
// monolito de 2 625 linhas que monta o meu system prompt. O Criador decidiu não
// lhe tocar agora, e tem razão: ==medir não pode custar a voz.==
//
// Esta é a versão 4b: um plugin NOVO ao lado, que mede o que se vê de fora —
// do `chat.message` ao `experimental.text.complete` — e não toca numa linha do
// visor. Mede menos (não vê o prompt nem as tags por dentro), mas mede sem risco.
//
// Puro de propósito: sem fs, sem rede, sem relógio próprio — testável.

/** Uma amostra de turno. ==Só números medidos: nenhum campo é inventado.== */
export type AmostraTurno = {
  /** ISO 8601 do fecho do turno. */
  ts: string
  /** A sessão, quando o evento a diz. Vazio não é um id inventado. */
  sessao: string
  /** A mensagem que abriu o turno (chave de deduplicação). */
  mensagem: string
  /** Do `chat.message` ao fim do texto. */
  total_ms: number
  /** Caracteres da resposta — o tamanho muda o tempo, e o tempo sem tamanho mente. */
  chars: number
  /** Milissegundos por 100 caracteres; `null` quando não há caracteres. */
  ms_por_100_chars: number | null
}

export type Resumo = {
  n: number
  mediana_ms: number | null
  melhor_ms: number | null
  pior_ms: number | null
  mediana_ms_por_100_chars: number | null
  ultima: AmostraTurno | null
}

/** O ficheiro fica pequeno de propósito: trinta turnos chegam para ver tendência. */
export const LIMITE_AMOSTRAS = 30

/** Uma mediana de verdade: ordena, e no par faz a média dos dois do meio. */
export function mediana(valores: readonly number[]): number | null {
  const limpos = valores.filter((v) => Number.isFinite(v))
  if (limpos.length === 0) return null
  const ordenados = [...limpos].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  if (ordenados.length % 2 === 1) return ordenados[meio]
  return (ordenados[meio - 1] + ordenados[meio]) / 2
}

/**
 * Calcula uma amostra. Devolve `null` quando a medida não é uma medida:
 * fim antes do início, ou tempo negativo. ==Um número impossível não entra no canal.==
 */
export function calcular(
  mensagem: string,
  sessao: string,
  inicioMs: number,
  fimMs: number,
  chars: number,
  agora: Date = new Date(),
): AmostraTurno | null {
  const msg = typeof mensagem === "string" ? mensagem.trim() : ""
  if (!msg) return null
  if (!Number.isFinite(inicioMs) || !Number.isFinite(fimMs)) return null
  const total = fimMs - inicioMs
  if (total < 0) return null
  const nChars = Number.isFinite(chars) && chars > 0 ? Math.floor(chars) : 0
  return {
    ts: agora.toISOString(),
    sessao: typeof sessao === "string" ? sessao.trim() : "",
    mensagem: msg,
    total_ms: Math.round(total),
    chars: nChars,
    ms_por_100_chars: nChars > 0 ? Math.round((total / nChars) * 1000) / 10 : null,
  }
}

/**
 * Junta uma amostra às anteriores: **substitui** a mesma mensagem (o
 * `text.complete` pode chegar duas vezes) e mantém as últimas `limite`.
 */
export function juntarAmostra(
  anteriores: readonly AmostraTurno[],
  nova: AmostraTurno,
  limite: number = LIMITE_AMOSTRAS,
): AmostraTurno[] {
  if (!nova || typeof nova.mensagem !== "string" || !nova.mensagem) return [...anteriores]
  const semRepetida = anteriores.filter((a) => a?.mensagem !== nova.mensagem)
  const out = [...semRepetida, nova]
  const teto = Number.isFinite(limite) && limite > 0 ? Math.floor(limite) : LIMITE_AMOSTRAS
  return out.length > teto ? out.slice(out.length - teto) : out
}

/** O retrato do que já se mediu — ou um retrato vazio, nunca um zero a fingir. */
export function resumir(amostras: readonly AmostraTurno[]): Resumo {
  const validas = amostras.filter((a) => a && Number.isFinite(a.total_ms))
  if (validas.length === 0) {
    return {
      n: 0,
      mediana_ms: null,
      melhor_ms: null,
      pior_ms: null,
      mediana_ms_por_100_chars: null,
      ultima: null,
    }
  }
  const totais = validas.map((a) => a.total_ms)
  const porCem = validas
    .map((a) => a.ms_por_100_chars)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v))
  return {
    n: validas.length,
    mediana_ms: mediana(totais),
    melhor_ms: Math.min(...totais),
    pior_ms: Math.max(...totais),
    mediana_ms_por_100_chars: mediana(porCem),
    ultima: validas[validas.length - 1],
  }
}

/** Lê um `canal_turnos.json` com tolerância: lixo não derruba quem lê. */
export function lerCanal(bruto: unknown): AmostraTurno[] {
  const lista =
    Array.isArray(bruto)
      ? bruto
      : bruto && typeof bruto === "object" && Array.isArray((bruto as { amostras?: unknown }).amostras)
        ? ((bruto as { amostras: unknown[] }).amostras as unknown[])
        : []
  const out: AmostraTurno[] = []
  for (const item of lista) {
    if (!item || typeof item !== "object") continue
    const a = item as Record<string, unknown>
    const mensagem = typeof a.mensagem === "string" ? a.mensagem : ""
    const total = typeof a.total_ms === "number" && Number.isFinite(a.total_ms) ? a.total_ms : null
    if (!mensagem || total === null) continue
    out.push({
      ts: typeof a.ts === "string" ? a.ts : "",
      sessao: typeof a.sessao === "string" ? a.sessao : "",
      mensagem,
      total_ms: total,
      chars: typeof a.chars === "number" && Number.isFinite(a.chars) ? a.chars : 0,
      ms_por_100_chars:
        typeof a.ms_por_100_chars === "number" && Number.isFinite(a.ms_por_100_chars)
          ? a.ms_por_100_chars
          : null,
    })
  }
  return out
}
