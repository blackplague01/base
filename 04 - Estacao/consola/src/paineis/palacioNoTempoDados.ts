/**
 * O PALÁCIO NO TEMPO — a lógica pura da Fase 1 (R5, 2026-10-28).
 *
 * Origem: a referência do `JustVugg/colibri` que mostra o *trabalho* e não o
 * resultado (o atlas de experts, o routing a acender). A nossa versão é mais
 * modesta e mais honesta: ==mostrar o que a memória **é** e o que ela **mexeu**==
 * — nunca o que ela "entrou no prompt", porque essa fonte não existe hoje
 * (ver §7 do plano `plano-instrumentos-e-diagnostico-2026-10-28.md`).
 *
 * Regras da casa que este módulo obedece:
 * - **Uma leitura, uma forma:** o hub devolve o que devolve; aqui só se molda.
 * - **Sem medida, sem número:** resposta vazia ou inválida dá `disponivel:false`,
 *   e a página diz «à espera do hub» em vez de inventar um zero.
 * - **Zero React:** a lógica vive aqui e testa-se com `node --test`; o `.tsx` só desenha.
 */

export type NotaPalacio = {
  id: string
  titulo: string
  pasta: string
  mtime: number
  bytes: number
}

export type GestoUsado = {
  id: string
  usos: number
  maestria: number
  ultimoUso: string | null
}

export type VistaPalacio = {
  /** `false` quando o hub não respondeu ou não trouxe a forma esperada. */
  disponivel: boolean
  /** Mensagem curta para a página quando `disponivel` é falso. */
  motivo: string
  gerado: number | null
  notas: number
  bytes: number
  porPasta: Array<{ pasta: string; notas: number }>
  fresco: { total: number; notas: NotaPalacio[] }
  fronteira: { total: number; notas: NotaPalacio[] }
  peso: NotaPalacio[]
  gestos: { total: number; execucoes: number; semUso: number; maisUsados: GestoUsado[] }
}

const VAZIA: VistaPalacio = {
  disponivel: false,
  motivo: "à espera do hub…",
  gerado: null,
  notas: 0,
  bytes: 0,
  porPasta: [],
  fresco: { total: 0, notas: [] },
  fronteira: { total: 0, notas: [] },
  peso: [],
  gestos: { total: 0, execucoes: 0, semUso: 0, maisUsados: [] },
}

/** Um número de verdade, ou `null`. ==Nunca `NaN`, nunca uma string a fingir de número.== */
function numero(valor: unknown): number | null {
  const n = typeof valor === "number" ? valor : Number(valor)
  return Number.isFinite(n) ? n : null
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor : ""
}

/** Uma nota só existe se tiver um `id` legível; o resto é tolerado a faltar. */
function nota(bruto: unknown): NotaPalacio | null {
  if (!bruto || typeof bruto !== "object") return null
  const d = bruto as Record<string, unknown>
  const id = texto(d.id)
  if (!id) return null
  return {
    id,
    titulo: texto(d.titulo) || id,
    pasta: texto(d.pasta) || "(raiz)",
    mtime: numero(d.mtime) ?? 0,
    bytes: numero(d.bytes) ?? 0,
  }
}

function listaDeNotas(bruto: unknown): NotaPalacio[] {
  if (!Array.isArray(bruto)) return []
  const out: NotaPalacio[] = []
  for (const item of bruto) {
    const n = nota(item)
    if (n) out.push(n)
  }
  return out
}

/**
 * Molda a resposta de `GET /api/memoria/resumo` e de `GET /api/gesto/listar`
 * numa vista só. Não lança: ==um hub estranho não derruba a página==.
 */
export function montarVista(resumo: unknown, catalogo: unknown): VistaPalacio {
  const r = (resumo && typeof resumo === "object" ? resumo : {}) as Record<string, unknown>
  const total = (r.total && typeof r.total === "object" ? r.total : {}) as Record<string, unknown>
  const notas = numero(total.notas)

  // Sem `total.notas` não há medida: é a assinatura de um hub que não respondeu.
  if (notas === null) return { ...VAZIA }

  const porPastaBruto = (r.por_pasta && typeof r.por_pasta === "object" ? r.por_pasta : {}) as Record<
    string,
    unknown
  >
  const porPasta = Object.entries(porPastaBruto)
    .map(([pasta, n]) => ({ pasta, notas: numero(n) ?? 0 }))
    .filter((p) => p.notas > 0)
    .sort((a, b) => b.notas - a.notas || a.pasta.localeCompare(b.pasta))

  const frescoBruto = (r.fresco && typeof r.fresco === "object" ? r.fresco : {}) as Record<string, unknown>
  const fronteiraBruto = (r.fronteira && typeof r.fronteira === "object" ? r.fronteira : {}) as Record<
    string,
    unknown
  >

  // A lista vem capada a 12 pelo hub; o `total` é a verdade. ==Não se confunde
  // «as que couberam» com «as que há».==
  const frescoNotas = listaDeNotas(frescoBruto.notas)
  const fronteiraNotas = listaDeNotas(fronteiraBruto.notas)

  const cat = (catalogo && typeof catalogo === "object" ? catalogo : {}) as Record<string, unknown>
  const gestos: GestoUsado[] = []
  let execucoes = 0
  let semUso = 0
  for (const [id, bruto] of Object.entries(cat)) {
    if (!bruto || typeof bruto !== "object") continue
    const g = bruto as Record<string, unknown>
    const usos = numero(g.usos) ?? 0
    execucoes += usos
    if (usos === 0) semUso += 1
    gestos.push({
      id,
      usos,
      maestria: numero(g.maestria) ?? 0,
      ultimoUso: texto(g.ultimo_uso) || null,
    })
  }
  gestos.sort((a, b) => b.usos - a.usos || b.maestria - a.maestria || a.id.localeCompare(b.id))

  return {
    disponivel: true,
    motivo: "",
    gerado: numero(r.gerado),
    notas,
    bytes: numero(total.bytes) ?? 0,
    porPasta,
    fresco: { total: numero(frescoBruto.total) ?? frescoNotas.length, notas: frescoNotas },
    fronteira: { total: numero(fronteiraBruto.total) ?? fronteiraNotas.length, notas: fronteiraNotas },
    peso: listaDeNotas(r.peso),
    gestos: { total: gestos.length, execucoes, semUso, maisUsados: gestos.slice(0, 5) },
  }
}

/** `1 234 567` bytes → `1,2 MB`. Para ler, não para somar. */
export function formatarBytes(bytes: number): string {
  const n = numero(bytes) ?? 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(".", ",")} KB`
  return `${(n / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
}

/**
 * A maestria em glifo, igual ao espelho do corpo: 1 🌱 hesitante · 2 ⚡ praticado
 * · 3 🔥 hábito · 4+ 👑 assinatura. ==O número é fluência, não ordem.==
 */
export function glifoMaestria(maestria: number): string {
  const n = numero(maestria) ?? 0
  if (n >= 4) return "👑"
  if (n === 3) return "🔥"
  if (n === 2) return "⚡"
  if (n === 1) return "🌱"
  return "·"
}

/** «há 3 h» — a idade de uma nota, dita em palavras. */
export function haQuanto(mtimeSegundos: number, agoraSegundos: number): string {
  const m = numero(mtimeSegundos) ?? 0
  const a = numero(agoraSegundos) ?? 0
  if (!m || !a) return "idade desconhecida"
  const seg = a - m
  if (seg < 0) return "agora"
  if (seg < 60) return "agora mesmo"
  const min = Math.floor(seg / 60)
  if (min < 60) return `há ${min} min`
  const horas = Math.floor(min / 60)
  if (horas < 24) return `há ${horas} h`
  const dias = Math.floor(horas / 24)
  return dias === 1 ? "há 1 dia" : `há ${dias} dias`
}

/**
 * Lê o Palácio e o corpo de uma vez. Falha em silêncio **com razão**: quem
 * desenha precisa de saber se o problema é o hub em baixo ou uma resposta torta.
 */
export async function carregarPalacioNoTempo(
  buscar: typeof fetch = fetch,
): Promise<VistaPalacio> {
  try {
    const [resumoR, catalogoR] = await Promise.all([
      buscar("/api/memoria/resumo", { cache: "no-store" }),
      buscar("/api/gesto/listar", { cache: "no-store" }),
    ])
    if (!resumoR.ok) {
      return { ...VAZIA, motivo: `o hub respondeu ${resumoR.status}` }
    }
    const resumo = await resumoR.json()
    const catalogo = catalogoR.ok ? await catalogoR.json() : null
    const vista = montarVista(resumo, (catalogo as { catalogo?: unknown } | null)?.catalogo ?? catalogo)
    return vista.disponivel ? vista : { ...vista, motivo: "o hub respondeu, mas sem medida" }
  } catch {
    return { ...VAZIA, motivo: "o hub não responde" }
  }
}
