// Combinatoria local do Goblin (zero-token, sem LLM): helpers puros da
// gramatica por slots — sorteio sem repetir a ultima frase da intencao,
// acordo singular/plural, intervalos de IDs e placar da governanca.
// Testavel: scratch/test_resposta_local.mjs (Node com type stripping).

export interface ArmazenamentoSimples {
  getItem: (chave: string) => string | null
  setItem: (chave: string, valor: string) => void
}

const memoriaFallback = new Map<string, string>()

function armazenamentoPadrao(): ArmazenamentoSimples {
  try {
    if (typeof localStorage !== 'undefined') return localStorage
  } catch {
    /* sem localStorage (testes/SSR) */
  }
  return {
    getItem: (k) => memoriaFallback.get(k) ?? null,
    setItem: (k, v) => {
      memoriaFallback.set(k, v)
    },
  }
}

/**
 * Sorteia um fragmento evitando repetir a ultima escolha da mesma chave.
 * O estado vive no armazenamento (localStorage no browser, chave unica).
 */
export function criarSorteioSemRepetir(armazenamento?: ArmazenamentoSimples) {
  const store = armazenamento ?? armazenamentoPadrao()
  const chaveStore = 'auditor-palacio-frases-v1'
  return (chave: string, opcoes: readonly string[]): string => {
    if (!opcoes.length) return ''
    try {
      const mapa = JSON.parse(store.getItem(chaveStore) || '{}') as Record<string, number>
      let idx = Math.floor(Math.random() * opcoes.length)
      if (opcoes.length > 1 && mapa[chave] === idx) idx = (idx + 1) % opcoes.length
      mapa[chave] = idx
      store.setItem(chaveStore, JSON.stringify(mapa))
      return opcoes[idx]
    } catch {
      return opcoes[Math.floor(Math.random() * opcoes.length)]
    }
  }
}

export const sortearSemRepetir = criarSorteioSemRepetir()

export function itemN(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}

/** "#81–#83, #98 e #102" — intervalos consecutivos de 3+ viram faixa. */
export function listarIdsCompacto(ids: readonly number[]): string {
  const unicos = [...new Set(ids)].filter((n) => Number.isFinite(n)).sort((a, b) => a - b)
  if (!unicos.length) return ''
  const partes: string[] = []
  let inicio = unicos[0]
  let anterior = unicos[0]
  const fechar = (fim: number) => {
    partes.push(fim > inicio ? `#${inicio}–#${fim}` : `#${inicio}`)
  }
  for (let i = 1; i < unicos.length; i++) {
    if (unicos[i] === anterior + 1) {
      anterior = unicos[i]
      continue
    }
    fechar(anterior)
    inicio = unicos[i]
    anterior = unicos[i]
  }
  fechar(anterior)
  if (partes.length === 1) return partes[0]
  return `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`
}

export interface PlacarLocal {
  texto: string
  lider: string | null
}

/** Placar global (abertas com dono) vindo do hub; null sem dados. */
export function contarPlacar(
  governanca?: { Marcus?: number; Raven?: number; Mercurio?: number } | null,
): PlacarLocal | null {
  if (!governanca) return null
  const ordem = ['Marcus', 'Raven', 'Mercurio'] as const
  const valores = ordem.map((d) => governanca[d] ?? 0)
  const maximo = Math.max(...valores)
  const lideres = ordem.filter((_, i) => valores[i] === maximo && maximo > 0)
  const rotulos: Record<string, string> = { Marcus: 'Marcus', Raven: 'Raven', Mercurio: 'Mercúrio' }
  return {
    texto: ordem.map((d, i) => `${rotulos[d]} ${valores[i]}`).join(' · '),
    lider: lideres.length === 1 ? lideres[0] : null,
  }
}
