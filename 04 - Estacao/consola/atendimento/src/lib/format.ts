// Formatacao espelhando o que o painel antigo faz, para os numeros nao
// mudarem de jeito entre a tela velha e a nova.

const brl = (n: number): string =>
  (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/**
 * Texto de valor quando nao ha numero, ex.: "a combinar".
 * Sem isso a tela mostraria "R$ 0,00" para quem nao anotou preco --
 * que e mentira pior do que campo em branco.
 */
export const valorTexto = (c: {
  valor_total: string
  valor_pago: string
  total_num: number | null
}): string => {
  if (c.total_num !== null) return brl(c.total_num)
  const bruto = c.valor_total.trim()
  return bruto || 'sem valor'
}

export const dinheiro = brl

/** "R$ 1.200,00" sem o cents, para tag compacta em tabela. */
export const dinheiroCurto = (n: number | null): string => {
  if (n === null) return '--'
  return n.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })
}

const NUMERO = String.raw`\d+(?:[.,]\d+)*`

/**
 * Converte um numero escrito para float, respeitando milhar e decimal.
 * Espelha `clientes._numero` do backend: "1.200" e' milhar, "700.50" e'
 * decimal, "1.200,50" tem os dois. Quando so' ha' um separador, o formato
 * decide: ponto com grupos de tres e' milhar, qualquer outro caso e' decimal.
 */
function numeroDe(bruto: string): number | null {
  let texto = bruto.trim()
  if (!texto) return null
  if (texto.includes(',') && texto.includes('.')) {
    if (texto.lastIndexOf(',') > texto.lastIndexOf('.')) {
      texto = texto.replace(/\./g, '').replace(',', '.')
    } else {
      texto = texto.replace(/,/g, '')
    }
  } else if (texto.includes(',')) {
    texto = texto.replace(',', '.')
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(texto)) {
    texto = texto.replace(/\./g, '')
  }
  const numero = Number(texto)
  return Number.isFinite(numero) ? numero : null
}

/**
 * Valor de um texto de dinheiro, igual ao backend (`clientes.valor_numerico`).
 * Aceita "700", "R$ 1.200", "700,50", "1.200,50" e parcelas como "2x350"
 * (2 vezes 350 = 700). Devolve null quando nao ha numero nenhum.
 */
export function valorNumerico(texto: string): number | null {
  const limpo = String(texto ?? '')
  const parcelado = limpo.match(
    new RegExp(`(${NUMERO})\\s*[xX×]\\s*(${NUMERO})`),
  )
  if (parcelado) {
    const vezes = numeroDe(parcelado[1])
    const valor = numeroDe(parcelado[2])
    if (vezes !== null && valor !== null) {
      return Math.round(vezes * valor * 100) / 100
    }
  }
  const achado = limpo.match(new RegExp(NUMERO))
  return achado ? numeroDe(achado[0]) : null
}

export const primeiroNome = (nome: string): string =>
  nome.trim().split(/\s+/)[0] ?? nome

/** Data ISO -> "14/08/2026". Vazio quando nao anotada. */
export function dataBr(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('pt-BR')
}

/** Telefone/handle para link, sem prefixo de protocolo. */
export const soDigitos = (v: string): string => v.replace(/\D/g, '')

export const initials = (nome: string): string => {
  const partes = nome.trim().split(/\s+/)
  if (!partes[0]) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
}

// --- tempo -------------------------------------------------------------

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']
const MESES = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
]

/**
 * ISO -> texto curto de quando: "agora", "em 2h", "ha 3d", "14/10 14:30".
 * A distancia e o que importa no topo; a data exata so quando passa de 2 dias.
 */
export function quando(iso: string): string {
  if (!iso) return '--'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const min = Math.round((d.getTime() - Date.now()) / 60000)
  if (Math.abs(min) < 1) return 'agora'
  if (Math.abs(min) < 60) return min > 0 ? `em ${min}min` : `ha ${-min}min`
  const horas = Math.round(min / 60)
  if (Math.abs(horas) < 24) return horas > 0 ? `em ${horas}h` : `ha ${-horas}h`
  const dias = Math.round(horas / 24)
  if (Math.abs(dias) < 7) return dias > 0 ? `em ${dias}d` : `ha ${-dias}d`
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

/** 'YYYY-MM-DD' (ou ISO) -> "seg 14". Usado no cabecalho da coluna-dia. */
export function diaCurto(dia: string): string {
  if (!dia) return ''
  const d = new Date(`${dia.slice(0, 10)}T12:00:00`)
  if (Number.isNaN(d.getTime())) return dia
  return `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}`
}

/** 'YYYY-MM-DD' -> "14 out". Para o cabecalho do mes. */
export function diaMes(dia: string): string {
  if (!dia) return ''
  const d = new Date(`${dia.slice(0, 10)}T12:00:00`)
  if (Number.isNaN(d.getTime())) return dia
  return `${d.getDate()} ${MESES[d.getMonth()]}`
}

/** Date -> 'YYYY-MM-DD' no fuso local (nao usar toISOString: ele e UTC). */
export function isoDia(d: Date): string {
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

export function hoje(): string {
  return isoDia(new Date())
}

/** Segunda-feira da semana de `d`. */
export function segundaDe(d: Date): Date {
  const copia = new Date(d)
  const diaSemana = (copia.getDay() + 6) % 7 // 0 = segunda
  copia.setDate(copia.getDate() - diaSemana)
  copia.setHours(12, 0, 0, 0)
  return copia
}

/** Soma dias a um 'YYYY-MM-DD'. */
export function maisDias(dia: string, n: number): string {
  const d = new Date(`${dia.slice(0, 10)}T12:00:00`)
  d.setDate(d.getDate() + n)
  return isoDia(d)
}

/** ISO com hora -> "14/10 14:30". Para a timeline. */
export function dataHora(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}