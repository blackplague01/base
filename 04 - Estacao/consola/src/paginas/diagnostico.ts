/**
 * O DIAGNÓSTICO — Fase 3 da R2 (2026-10-28).
 *
 * Origem: a tabela «o que vês → o que fazes» do `JustVugg/colibri`, com o comando
 * exacto, e o `coli doctor` como verificação só-de-leitura. A nossa versão existe
 * porque hoje, quando algo morre, o Criador pergunta e eu investigo do zero.
 *
 * Regras da casa:
 * - **Só se lê.** Nenhuma linha deste módulo corrige nada — diz o que medir e o que fazer.
 * - **Sem medida, sem número:** um sinal ausente é `desconhecido`, nunca `ok`.
 * - **Hub em baixo contamina:** se o hub não responde, tudo o que depende dele é
 *   `desconhecido` com a razão certa — ==não se finge saúde numa casa sem luz.==
 *
 * Puro de propósito: sem React, sem rede — testável com `node --test`.
 */

export type EstadoSinal = "ok" | "aviso" | "falha" | "desconhecido"

export type Linha = {
  id: string
  /** O que se vê. */
  sintoma: string
  /** O que se mede (endpoint ou ficheiro). */
  verificacao: string
  estado: EstadoSinal
  /** O número ou a razão, em português. */
  detalhe: string
  /** O que fazer — só faz sentido quando o estado não é `ok`. */
  acao: string
}

export type Sinais = {
  hub: boolean
  sistema: { cpu_pct?: number; ram_pct?: number; ram_usada_gib?: number; ram_total_gib?: number } | null
  voz: { viva?: boolean; backend?: string | null; vozes?: string[] } | null
  evolucao: { idade_dias?: number; marcos?: number; habilidades_fantasmas?: string[] } | null
  catalogo: Record<string, unknown> | null
  manifestoCarregado: boolean
  clipsFalhados: string[]
  recusas: number
  /** A cache do chat, já contada por `analisarCache`. `null` = não se conseguiu ler. */
  cache: ResumoCache | null
}

/**
 * O retrato da cache do chat (`localStorage → consola_chat_v2`).
 *
 * ==Porque isto é um sinal e não um detalhe (28/10):== o Criador ouviu a mesma
 * resposta duas vezes e eu acusei o plugin e o áudio, por plausibilidade. A
 * verdade estava aqui — 119 falas numa gaveta única, 11 repetidas, nenhuma com
 * sessão. Uma cache doente tem de ser tão visível como uma RAM cheia.
 */
export type FalaOrfa = {
  quem: string
  hora: string
  trecho: string
}

export type ResumoCache = {
  total: number
  repetidas: number
  semSessao: number
  conversas: number
  /** As primeiras órfãs, para o alerta dizer QUEM as escreveu sem `ses`. */
  orfas: FalaOrfa[]
}

export function analisarCache(
  falas: Array<{ quem?: string; texto?: string; hora?: string; sessao?: string }> | null | undefined,
): ResumoCache {
  const lista = Array.isArray(falas) ? falas : []
  const vistas = new Set<string>()
  const conversas = new Set<string>()
  const orfas: FalaOrfa[] = []
  let repetidas = 0
  let semSessao = 0
  for (const f of lista) {
    // `""` não é uma conversa: é uma fala que nasceu sem dono.
    const sessao = typeof f?.sessao === "string" && f.sessao.trim() ? f.sessao : null
    if (sessao === null) {
      semSessao++
      // Guarda as primeiras para o diagnóstico: o alerta deixa de dizer
      // «6 sem sessão» e passa a dizer quem as escreveu e quando.
      if (orfas.length < 5) {
        orfas.push({
          quem: String(f?.quem ?? "?"),
          hora: String(f?.hora ?? "?"),
          trecho: (f?.texto ?? "").replace(/\s+/g, " ").trim().slice(0, 60),
        })
      }
    } else conversas.add(sessao)
    const chave = `${sessao ?? "?"}|${f?.quem ?? ""}|${f?.hora ?? ""}|${(f?.texto ?? "").trim()}`
    if (vistas.has(chave)) repetidas++
    else vistas.add(chave)
  }
  return { total: lista.length, repetidas, semSessao, conversas: conversas.size, orfas }
}

/**
 * «quem» escreveu as órfãs, sem inventar. Se não houver amostra (cache antiga
 * já migrada), o texto volta ao conselho genérico em vez de mentir vazio.
 */
function descreverOrfas(orfas: FalaOrfa[]): string {
  if (!orfas || orfas.length === 0) return "ver quem a escreveu sem `ses`"
  return (
    "quem a escreveu sem `ses`: " +
    orfas.map((o) => `${o.quem} ${o.hora} «${o.trecho}»`).join(" · ")
  )
}

const PESO: Record<EstadoSinal, number> = { ok: 0, desconhecido: 1, aviso: 2, falha: 3 }
/** O estado da casa é o do pior sinal: uma falha esconde-se mal. */
export function estadoGeral(linhas: Linha[]): EstadoSinal {
  return linhas.reduce<EstadoSinal>(
    (pior, l) => (PESO[l.estado] > PESO[pior] ? l.estado : pior),
    "ok",
  )
}

function numero(valor: unknown): number | null {
  const n = typeof valor === "number" ? valor : Number(valor)
  return Number.isFinite(n) ? n : null
}

/** A tabela inteira: oito perguntas, cada uma com a sua prova. */
export function diagnosticar(s: Sinais): Linha[] {
  const linhas: Linha[] = []

  // 1 · O hub — a raiz de tudo o que se segue.
  linhas.push(
    s.hub
      ? {
          id: "hub",
          sintoma: "a consola fala com o hub",
          verificacao: "GET /health",
          estado: "ok",
          detalhe: "200 · o hub responde",
          acao: "",
        }
      : {
          id: "hub",
          sintoma: "a consola abre, o hub não",
          verificacao: "GET /health",
          estado: "falha",
          detalhe: "sem resposta",
          acao: "subir o hub: python \"04 - Estacao/visor/servidor.py\" (ou gerir_visor.ps1 -Acao reiniciar)",
        },
  )

  // 2 · A voz — o Kokoro, que o hub espelha em /api/voz.
  if (!s.hub) {
    linhas.push({
      id: "voz",
      sintoma: "a voz não sai",
      verificacao: "GET /api/voz",
      estado: "desconhecido",
      detalhe: "o hub está em baixo — não há quem espelhe a ponte",
      acao: "resolver o hub primeiro",
    })
  } else if (!s.voz) {
    linhas.push({
      id: "voz",
      sintoma: "a voz não sai",
      verificacao: "GET /api/voz",
      estado: "desconhecido",
      detalhe: "o hub não devolveu o estado da ponte",
      acao: "ver o log do tts_bridge",
    })
  } else if (s.voz.viva) {
    linhas.push({
      id: "voz",
      sintoma: "a voz sai",
      verificacao: "GET /api/voz",
      estado: "ok",
      detalhe: `${s.voz.backend ?? "ponte"} · ${(s.voz.vozes ?? []).length} vozes`,
      acao: "",
    })
  } else {
    linhas.push({
      id: "voz",
      sintoma: "a voz não sai",
      verificacao: "GET /api/voz",
      estado: "falha",
      detalhe: "a ponte TTS (:8123) não responde",
      acao: "reiniciar o tts_bridge (porta 8123) e voltar a medir",
    })
  }

  // 3 · A caderneta — a evolução que o plugin alimenta.
  if (!s.evolucao) {
    linhas.push({
      id: "evolucao",
      sintoma: "a evolução não se move",
      verificacao: "GET /api/evolucao",
      estado: s.hub ? "desconhecido" : "desconhecido",
      detalhe: s.hub ? "sem retrato da caderneta" : "o hub está em baixo",
      acao: "ver o plugin do opencode",
    })
  } else {
    const idade = numero(s.evolucao.idade_dias)
    const marcos = numero(s.evolucao.marcos) ?? 0
    if (idade === null) {
      linhas.push({
        id: "evolucao",
        sintoma: "a evolução não se move",
        verificacao: "GET /api/evolucao",
        estado: "desconhecido",
        detalhe: "a caderneta não diz a idade do dado",
        acao: "ver `updated_at` em raven_evolucao.json",
      })
    } else {
      const estado: EstadoSinal = idade >= 30 ? "falha" : idade >= 7 ? "aviso" : "ok"
      linhas.push({
        id: "evolucao",
        sintoma: "a evolução não se move",
        verificacao: "GET /api/evolucao",
        estado,
        detalhe:
          estado === "ok"
            ? `atualizada hoje · ${marcos} marcos`
            : `parada há ${idade.toFixed(0)} dia(s) · ${marcos} marcos`,
        acao:
          estado === "ok"
            ? ""
            : "o plugin não recarregou — reiniciar o opencode (o escritor é ele)",
      })
    }
  }

  // 4 · O manifesto do corpo.
  if (!s.manifestoCarregado) {
    linhas.push({
      id: "manifesto",
      sintoma: "o corpo não reage",
      verificacao: "GET /api/gesto/listar",
      estado: "falha",
      detalhe: "o manifesto do corpo não chegou",
      acao: "ver `public/assets/anims/catalogo.json` e recarregar a consola",
    })
  } else {
    const total = s.catalogo ? Object.keys(s.catalogo).length : 0
    const falhados = s.clipsFalhados.length
    linhas.push({
      id: "manifesto",
      sintoma: "o corpo não reage",
      verificacao: "GET /api/gesto/listar",
      estado: falhados > 0 ? "aviso" : "ok",
      detalhe:
        falhados > 0
          ? `${total} gestos · ${falhados} clip(s) falharam: ${s.clipsFalhados.join(", ")}`
          : `${total} gestos no manifesto`,
      acao: falhados > 0 ? "ver os `.vrma` desses gestos em public/assets/anims/" : "",
    })
  }

  // 5 · As recusas do corpo (R1) — o que a Raven pediu e o corpo não fez.
  linhas.push(
    s.recusas > 0
      ? {
          id: "recusas",
          sintoma: "a Raven pediu um gesto que não tocou",
          verificacao: "loja · recusasCorpo",
          estado: "aviso",
          detalhe: `${s.recusas} recusa(s) nesta sessão`,
          acao: "ver a razão no Palácio no tempo, acima; corrigir o id ou gravar o clip",
        }
      : {
          id: "recusas",
          sintoma: "a Raven pediu um gesto que não tocou",
          verificacao: "loja · recusasCorpo",
          estado: "ok",
          detalhe: "nenhuma recusa nesta sessão",
          acao: "",
        },
  )

  // 6 · A coerência lucidez ↔ habilidades (a regra de 25/10).
  const fantasmas = s.evolucao?.habilidades_fantasmas ?? []
  linhas.push({
    id: "fantasmas",
    sintoma: "a Raven tem habilidades que o nível não concede",
    verificacao: "GET /api/evolucao · habilidades_fantasmas",
    estado: !s.evolucao ? "desconhecido" : fantasmas.length > 0 ? "falha" : "ok",
    detalhe: !s.evolucao
      ? "sem retrato da caderneta"
      : fantasmas.length > 0
        ? `${fantasmas.length} fantasma(s): ${fantasmas.join(", ")}`
        : "nenhuma habilidade fantasma",
    acao: fantasmas.length > 0 ? "o escritor da evolução retira-a com nota no diário" : "",
  })

  // 7 · A máquina — a RAM, que já nos mordeu.
  const ram = numero(s.sistema?.ram_pct)
  if (ram === null) {
    linhas.push({
      id: "maquina",
      sintoma: "a máquina está no limite",
      verificacao: "GET /api/sistema",
      estado: "desconhecido",
      detalhe: s.hub ? "o hub não devolveu a telemetria" : "o hub está em baixo",
      acao: "",
    })
  } else {
    linhas.push({
      id: "maquina",
      sintoma: "a máquina está no limite",
      verificacao: "GET /api/sistema",
      estado: ram >= 92 ? "falha" : ram >= 80 ? "aviso" : "ok",
      detalhe: `RAM ${ram}% (${s.sistema?.ram_usada_gib ?? "?"}/${s.sistema?.ram_total_gib ?? "?"} GiB)`,
      acao: ram >= 80 ? "fechar o que não está a ser usado antes de abrir mais um motor" : "",
    })
  }

  // 8 — A CACHE DA CONVERSA (a lição de 28/10). O sintoma que o Criador viu com
  // os olhos vivia no browser, e não em nenhum dos sítios que eu acusei.
  const cache = s.cache
  if (!cache) {
    linhas.push({
      id: "cache",
      sintoma: "a cache do chat pode mostrar a conversa dobrada",
      verificacao: "localStorage → consola_chat_v2 (loja)",
      estado: "desconhecido",
      detalhe: "sem leitura da cache",
      acao: "",
    })
  } else {
    const estado: EstadoSinal =
      cache.repetidas > 0 ? "falha" : cache.semSessao > 0 ? "aviso" : "ok"
    linhas.push({
      id: "cache",
      sintoma: "a cache do chat pode mostrar a conversa dobrada",
      verificacao: "localStorage → consola_chat_v2 (loja)",
      estado,
      detalhe: `${cache.total} fala(s) · ${cache.repetidas} repetida(s) · ${cache.semSessao} sem sessão · ${cache.conversas} conversa(s)`,
      acao:
        cache.repetidas > 0
          ? "a repetição tem de ser explicada antes de se limpar: ver a hora das duas entradas e o evento que as trouxe"
          : cache.semSessao > 0
            ? `uma fala sem sessão não aparece em aba nenhuma; ${descreverOrfas(cache.orfas)}`
            : "",
    })
  }

  return linhas
}
