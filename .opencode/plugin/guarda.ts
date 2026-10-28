// guarda.ts — A FECHADURA (QDSAA §5, a última letra) — 2026-10-28
//
// O DEFEITO MEDIDO: `avaliar_escopo_sandbox` decide no momento da DECLARAÇÃO
// (um POST em `/api/evolucao/vontade`) e nunca no momento da ESCRITA. Nada
// impedia um agente de editar `servidor.py` ou `loja.ts` e seguir em frente.
// Aconteceu em 28/10: a cerca avisou e não fechou.
//
// Esta guarda corre em `tool.execute.before`, vê a ferramenta e o caminho, e
// LANÇA quando o destino não é zona livre. ==Não avisa: fecha.== É a única
// diferença entre uma regra e um desejo.
//
// A FONTE É UMA SÓ: as listas vivem em `04 - Estacao/visor/evolucao.py`. O
// plugin não as copia — lê-as. Uma segunda cópia divergiria em silêncio, e a
// guarda passaria a proteger uma casa que já não é esta. Se o formato mudar,
// `guarda.test.ts` cai ANTES da produção: o teste compara com o ficheiro real.
//
// LIMITE DECLARADO: a guarda cobre as ferramentas de escrita de ficheiros
// (`write`, `edit`, `patch`). Não cobre `bash` — um `Set-Content` dentro de um
// comando continua a passar. Fechar essa porta exige ler shell, e ler shell
// com regex é a mentira seguinte; fica escrito, não fingido.

import { readFileSync } from "node:fs"
import { join } from "node:path"

export type Zonas = { livres: string[]; protegidas: string[] }

export type Veredicto = {
  permitido: boolean
  zona: "livre" | "protegida" | "fora" | "cega"
  alvo: string
  motivo: string
}

/** Ferramentas que escrevem ficheiros. `read`/`grep`/`glob` não são da guarda. */
const FERRAMENTAS_DE_ESCRITA = new Set(["write", "edit", "patch", "apply_patch", "multiedit"])

/** Chaves onde o opencode põe o caminho, por ordem de confiança. */
const CHAVES_DE_CAMINHO = ["filePath", "file_path", "path", "file"]

/**
 * Lê uma tupla de strings do Python: `NOME = (\n  "a",\n  "b",\n)`.
 * Devolve `null` se não a encontrar — quem chama decide o que fazer com a cegueira.
 */
export function interpretarTupla(fonte: string, nome: string): string[] | null {
  const inicio = fonte.indexOf(`${nome} = (`)
  if (inicio < 0) return null
  const fim = fonte.indexOf("\n)", inicio)
  if (fim < 0) return null
  const corpo = fonte.slice(inicio, fim)
  const achados = [...corpo.matchAll(/"([^"\n]+)"/g)].map((m) => m[1])
  return achados.length ? achados : null
}

/** As duas listas do hub, lidas do ficheiro que as define. */
export function interpretarZonas(fonte: string): Zonas | null {
  const livres = interpretarTupla(fonte, "SANDBOX_ZONAS_LIVRES")
  const protegidas = interpretarTupla(fonte, "SANDBOX_NUCLEO_PROTEGIDO")
  if (!livres && !protegidas) return null
  return { livres: livres ?? [], protegidas: protegidas ?? [] }
}

/** Caminho do `evolucao.py` a partir da raiz da casa. */
export function caminhoDasZonas(raiz: string): string {
  return join(raiz, "04 - Estacao", "visor", "evolucao.py")
}

/** Lê as zonas do disco. `null` = guarda cega (e diz-se, não se esconde). */
export function carregarZonas(raiz: string): Zonas | null {
  try {
    return interpretarZonas(readFileSync(caminhoDasZonas(raiz), "utf8"))
  } catch {
    return null
  }
}

/**
 * Normaliza um caminho para comparação: `/`, minúsculas, sem a raiz da casa,
 * sem `./`, sem barras finais.
 *
 * ==Case-insensitive de propósito:== no Windows `C:\Users\Marcu` e
 * `c:\users\marcu` são a mesma pasta, e uma guarda que distinga maiúsculas
 * protege a casa errada.
 */
export function normalizar(caminho: string, raiz: string): string {
  let c = String(caminho ?? "").trim().replace(/^["']|["']$/g, "").replace(/\\/g, "/")
  const raizLimpa = String(raiz ?? "").replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase()
  c = c.replace(/^\.\//, "").toLowerCase()
  if (raizLimpa && c.startsWith(raizLimpa)) c = c.slice(raizLimpa.length)
  c = c.replace(/^\/+/, "").replace(/\/+$/, "")
  return c
}

/** Uma zona casa com o caminho? Diretório termina em `/`; ficheiro é exacto. */
function casa(caminho: string, zona: string): boolean {
  const z = zona.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase()
  if (!z) return false
  if (caminho === z) return true
  // `.../paginas/` casa `.../paginas/x.ts` mas NUNCA `.../paginas2/x.ts`.
  return caminho.startsWith(`${z}/`)
}

/**
 * O veredicto. Protector ganha a livre; desconhecida fica FORA (a casa só é
 * livre onde o Criador a declarou livre). `zonas === null` devolve `cega` e
 * deixa passar — falhar aberto é mau, mas travar tudo com a guarda avariada é
 * pior: o dia seguinte seria a casa parada sem ninguém saber porquê.
 */
export function avaliarEscrita(caminho: string, zonas: Zonas | null, raiz: string): Veredicto {
  const alvo = normalizar(caminho, raiz)
  if (zonas === null) {
    return {
      permitido: true,
      zona: "cega",
      alvo,
      motivo: "guarda sem regras: `evolucao.py` não foi lido — escrita permitida e assinalada",
    }
  }
  if (zonas.protegidas.some((z) => casa(alvo, z))) {
    return {
      permitido: false,
      zona: "protegida",
      alvo,
      motivo:
        `A fechadura: "${alvo}" é NÚCLEO PROTEGIDO. ` +
        "Escrever aqui exige o Criador — declara a intenção e pede aprovação.",
    }
  }
  if (zonas.livres.some((z) => casa(alvo, z))) {
    return { permitido: true, zona: "livre", alvo, motivo: "zona livre: passa com o portão de testes" }
  }
  return {
    permitido: false,
    zona: "fora",
    alvo,
    motivo:
      `A fechadura: "${alvo}" está fora das zonas livres (` +
      `${zonas.livres.length} declaradas). ` +
      "Ou se declara uma vontade com escopo, ou se pede ao Criador.",
  }
}

/** Caminhos citados num patch unificado do opencode (`*** Update File: ...`). */
function caminhosDoPatch(texto: string): string[] {
  return [...String(texto ?? "").matchAll(/^\*\*\* (?:Add|Update|Delete) File:\s*(.+)$/gm)].map((m) =>
    m[1].trim(),
  )
}

/** Os caminhos que uma chamada de ferramenta vai tocar (vazio = não é escrita). */
export function caminhosDoPedido(ferramenta: string, args: Record<string, unknown>): string[] {
  const nome = String(ferramenta ?? "").toLowerCase()
  if (!FERRAMENTAS_DE_ESCRITA.has(nome)) return []
  const patch = args?.patchText ?? args?.patch
  if (typeof patch === "string" && patch.includes("*** ")) return caminhosDoPatch(patch)
  for (const chave of CHAVES_DE_CAMINHO) {
    const valor = args?.[chave]
    if (typeof valor === "string" && valor.trim()) return [valor.trim()]
  }
  return []
}

/**
 * O que o hook `tool.execute.before` deve fazer, decidido fora do hook para
 * poder ser provado: devolve o primeiro veredicto que recusa.
 */
export function veredicto(
  ferramenta: string,
  args: Record<string, unknown>,
  zonas: Zonas | null,
  raiz: string,
  ambiente: Record<string, string | undefined> = process.env,
): Veredicto | null {
  // O interruptor: se a guarda estiver a estorvar o Criador, `RAVEN_GUARDA=off`
  // desliga-a sem editar código. Desligar não é esquecer: fica escrito no §5.
  if (String(ambiente?.RAVEN_GUARDA ?? "").toLowerCase() === "off") return null
  for (const caminho of caminhosDoPedido(ferramenta, args)) {
    const v = avaliarEscrita(caminho, zonas, raiz)
    if (!v.permitido) return v
  }
  return null
}

// ───────────────────────────── O modo ─────────────────────────────
//
// MEDIDO EM 28/10 (o dia em que a fechadura nasceu): das 11 escritas da cura,
// **9 seriam recusadas** — a do plano, a do mapa, a do estado, a do manifesto,
// a dos canais e a do próprio plugin. Só duas (o redesenho do Criador) passam.
// A cerca foi desenhada para o CORPO (gestos, painéis, páginas); a cura é feita
// de INSTRUMENTOS.
//
// Por isso a guarda nasce em três modos, e o modo é escolha do Criador — não
// minha:
//   * `sombra` (omissão) — avalia, REGISTA num canal, não trava. Passa a haver
//     número onde hoje há silêncio.
//   * `on` — arma: fora das zonas livres a escrita não acontece.
//   * `off` — desliga sem registar (para um dia de obra larga).
//
// ==Modo sombra é confissão, não solução:== está escrito no Plano Master §5 que
// ele tem prazo — arma-se quando as zonas incluírem os instrumentos, ou quando
// o Criador disser.

export type Modo = "sombra" | "armada" | "off"

export function modoDaGuarda(ambiente: Record<string, string | undefined> = process.env): Modo {
  const v = String(ambiente?.RAVEN_GUARDA ?? "").trim().toLowerCase()
  if (v === "off") return "off"
  if (v === "on" || v === "armada" || v === "armar" || v === "1" || v === "true") return "armada"
  return "sombra"
}

export type Registo = {
  ts: string
  modo: Modo
  recusadas: number
  ultimas: Array<{ ts: string; zona: string; alvo: string }>
}

const TECTO_DE_REGISTO = 20

/**
 * O canal da guarda: soma a recusa ao registo anterior. Um tecto de 20 impede
 * que o canal cresça até virar o `verificacao_e2e.json` desta casa.
 */
export function registarRecusa(anterior: unknown, v: Veredicto, agora: string, modo: Modo): Registo {
  const base = (anterior && typeof anterior === "object" ? anterior : {}) as Partial<Registo>
  const anteriores = Array.isArray(base.ultimas) ? base.ultimas : []
  const ultimas = [{ ts: agora, zona: v.zona, alvo: v.alvo }, ...anteriores].slice(0, TECTO_DE_REGISTO)
  return {
    ts: agora,
    modo,
    recusadas: (typeof base.recusadas === "number" ? base.recusadas : 0) + 1,
    ultimas,
  }
}
